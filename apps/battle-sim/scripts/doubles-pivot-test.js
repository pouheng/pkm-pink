#!/usr/bin/env node
/**
 * Doubles pivot regression tests.
 *
 * Boots the real DoublesBattle turn loop with stubbed move execution so we can
 * check that pivot moves (U-turn / Volt Switch / Parting Shot / Baton Pass ...)
 * pause the turn for a player replacement and resume the remaining actions,
 * while enemy pivots auto-switch on the spot.
 */
import './test-shim.js';
import { DoublesBattle } from '../battle/doubles-engine.js';

let passed = 0;
let failed = 0;

function assert(condition, label) {
    if (condition) {
        passed += 1;
        return;
    }
    failed += 1;
    console.error(`[FAIL] ${label}`);
}

function assertEqual(actual, expected, label) {
    const ok = JSON.stringify(actual) === JSON.stringify(expected);
    if (!ok) {
        console.error(`[FAIL] ${label} - expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
        failed += 1;
        return;
    }
    passed += 1;
}

function makePokemon(name, hp = 100) {
    return {
        name,
        cnName: name,
        currHp: hp,
        maxHp: hp,
        isAlive() { return this.currHp > 0; },
        boosts: { atk: 2 },
        volatile: { substitute: 10 },
        resetBoosts() { this.boosts = {}; },
        ability: null
    };
}

function makeBattle() {
    const playerParty = [makePokemon('Grimmsnarl'), makePokemon('Regieleki'), makePokemon('Dracovish')];
    const enemyParty = [makePokemon('Gligar'), makePokemon('Gligar2'), makePokemon('Gligar3')];
    return {
        playerParty,
        enemyParty,
        playerActives: [0, 1],
        enemyActives: [0, 1],
        playerActive: 0,
        enemyActive: 0,
        phase: 'battle',
        locked: false,
        field: {},
        playerSide: {},
        enemySide: {},
        doublesTurn: 0
    };
}

function createHarness(options = {}) {
    const inst = new DoublesBattle({});
    const battle = makeBattle();
    inst.battle = battle;
    inst.started = true;
    inst.snapshot = () => ({ phase: battle.phase });
    inst.checkEnd = () => false;
    inst.endOfTurn = async () => { inst.log.push('endOfTurn'); };
    inst.autoReplaceSide = async (side) => { inst.log.push(`autoReplace:${side}`); };
    inst.resolveActionTarget = (action) => ({
        slot: 0,
        pokemon: action.side === 'player' ? battle.enemyParty[action.targetSlot || 0] : battle.playerParty[action.targetSlot || 0]
    });
    inst.executeAction = async (action, target, events) => {
        inst.log.push(`action:${action.pokemon.name}:${action.move.name}`);
        events.push({ type: 'action', side: action.side, slot: action.slot, move: action.move.name });
        const flags = (options.flags && options.flags[action.pokemon.name]) || {};
        return { pivot: false, passBoosts: false, passSub: false, ...flags };
    };
    inst.log = [];
    return { inst, battle, party: battle.playerParty, enemies: battle.enemyParty };
}

function moveAction(side, slot, pokemon, name) {
    return {
        side,
        slot,
        pokemon,
        move: { name, cn: name, target: 'normal', power: 0 },
        targetSlot: 0,
        priority: 0,
        speed: 100 - slot
    };
}

async function testPlayerPivotPausesAndResumes() {
    const { inst, battle, party, enemies } = createHarness({
        flags: { Grimmsnarl: { pivot: true, passBoosts: true } }
    });
    const ordered = [
        moveAction('player', 0, party[0], 'Parting Shot'),
        moveAction('enemy', 0, enemies[0], 'Earthquake'),
        moveAction('player', 1, party[1], 'Thunderbolt')
    ];

    const paused = await inst.runTurnActions(ordered, 0, []);
    assertEqual(paused.awaitingReplacement, true, 'player pivot pauses the turn for replacement');
    assertEqual(paused.awaitingPivot, true, 'paused result is marked as a pivot');
    assertEqual(paused.pendingSlots, [0], 'pivot asks to replace slot 0');
    assertEqual(battle.doublesPendingReplacements && battle.doublesPendingReplacements.reason, 'pivot', 'pending replacement reason is pivot');
    assertEqual(inst.log, ['action:Grimmsnarl:Parting Shot'], 'remaining actions wait until the player picks a replacement');

    const resumed = await inst.applyPlayerReplacements([2]);
    assert(!resumed.awaitingReplacement, 'after picking a replacement the turn resumes and finishes');
    assertEqual(resumed.ended, false, 'resumed turn is not ended while the battle is still going');
    assertEqual(battle.playerActives, [2, 1], 'bench Pokemon takes the pivoted slot');
    assertEqual(inst.log, [
        'action:Grimmsnarl:Parting Shot',
        'action:Gligar:Earthquake',
        'action:Regieleki:Thunderbolt',
        'endOfTurn',
        'autoReplace:enemy'
    ], 'remaining actions and end of turn run after the pivot replacement');
    assertEqual(party[2].boosts, { atk: 2 }, 'Baton Pass-style pivot passes stat boosts to the replacement');
    assertEqual(party[0].boosts, {}, 'pivoted-out Pokemon loses its boosts');
    assertEqual(party[2].volatile.substitute, 10, 'Baton Pass-style pivot passes substitute');
}

async function testEnemyPivotSwitchesImmediately() {
    const { inst, battle, party, enemies } = createHarness({
        flags: { Gligar: { pivot: true } }
    });
    const ordered = [
        moveAction('enemy', 0, enemies[0], 'U-turn'),
        moveAction('player', 0, party[0], 'Thunderbolt')
    ];

    const result = await inst.runTurnActions(ordered, 0, []);
    assertEqual(result.awaitingReplacement, undefined, 'enemy pivot does not prompt the player');
    assertEqual(battle.enemyActives, [2, 1], 'enemy pivot brings in its first healthy bench Pokemon');
    assertEqual(inst.log, [
        'action:Gligar:U-turn',
        'action:Grimmsnarl:Thunderbolt',
        'endOfTurn',
        'autoReplace:enemy'
    ], 'enemy pivot continues the turn right after switching');
}

async function testPivotWithoutBenchDoesNotPause() {
    const { inst, party, enemies } = createHarness({
        flags: { Grimmsnarl: { pivot: true } }
    });
    inst.battle.playerParty = [party[0], party[1]];
    const ordered = [
        moveAction('player', 0, party[0], 'Volt Switch'),
        moveAction('enemy', 0, enemies[0], 'Tackle')
    ];
    const result = await inst.runTurnActions(ordered, 0, []);
    assertEqual(result.awaitingReplacement, undefined, 'pivot with no bench does not pause');
    assertEqual(inst.log, [
        'action:Grimmsnarl:Volt Switch',
        'action:Gligar:Tackle',
        'endOfTurn',
        'autoReplace:enemy'
    ], 'turn continues normally when there is nobody to switch to');
}

function testPivotMoveDetection() {
    // The doubles card prompt only changes wording; engine pending reason must be exposed by snapshot.
    const inst = new DoublesBattle({});
    inst.battle = makeBattle();
    inst.battle.doublesPendingReplacements = { slots: [0], reason: 'pivot' };
    const snap = inst.snapshot();
    assertEqual(snap.pendingReplacementReason, 'pivot', 'snapshot exposes pivot reason to the card UI');
}

await testPlayerPivotPausesAndResumes();
await testEnemyPivotSwitchesImmediately();
await testPivotWithoutBenchDoesNotPause();
testPivotMoveDetection();

console.log(`[${failed === 0 ? 'PASS' : 'FAIL'}] doubles-pivot-test passed: ${passed}/${passed + failed}`);
process.exit(failed === 0 ? 0 : 1);
