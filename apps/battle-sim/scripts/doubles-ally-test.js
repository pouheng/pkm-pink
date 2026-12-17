#!/usr/bin/env node
/**
 * Doubles ally (player + AI teammate vs AI opponents) regression test.
 */
import './test-shim.js';
import {
    DoublesBattle,
    isDoubleAllyData,
    isDoublesData
} from '../battle/doubles-engine.js';
import { pickDoubleAllyStarters } from '../battle/doubles-rules.js';

const logs = [];
if (typeof globalThis.window !== 'object' || !globalThis.window) globalThis.window = globalThis;
globalThis.window.log = (message) => logs.push(String(message));
globalThis.log = globalThis.window.log;

let passed = 0;
let failed = 0;
function assert(condition, label) {
    if (condition) { passed += 1; return; }
    failed += 1;
    console.error(`[FAIL] ${label}`);
}
function assertEqual(actual, expected, label) {
    const ok = JSON.stringify(actual) === JSON.stringify(expected);
    if (ok) { passed += 1; return; }
    failed += 1;
    console.error(`[FAIL] ${label} — expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

function mon(name, overrides = {}) {
    const moves = overrides.moves || [
        { name: 'Tackle', cn: '撞击', type: 'Normal', category: 'Physical', power: 40, pp: 35, priority: 0, target: 'normal' },
        { name: 'Protect', cn: '守住', type: 'Normal', category: 'Status', power: 0, pp: 10, priority: 4, target: 'self' }
    ];
    return {
        name,
        cnName: name,
        level: 50,
        currHp: 100,
        maxHp: 100,
        types: ['Normal'],
        ability: 'Pressure',
        item: null,
        volatile: {},
        boosts: {},
        moves,
        spe: 80,
        isAlive() { return this.currHp > 0; },
        ...overrides
    };
}

function makeBattle() {
    const playerParty = [
        mon('PlayerLead', { isLead: true }),
        mon('AllyLead', { isAllyTeammate: true, trainerName: 'Ally', isLead: true }),
        mon('PlayerBench'),
        mon('AllyBench', { isAllyTeammate: true, trainerName: 'Ally' })
    ];
    const enemyParty = [mon('EnemyA'), mon('EnemyB')];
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
        doublesTurn: 0,
        aiDifficulty: 'normal',
        playerUnlocks: {},
        enemyUnlocks: {}
    };
}

function testAllyTargetsBestMatchup() {
    const inst = new DoublesBattle({ battle_type: 'double_ally' });
    const battle = makeBattle();
    battle.enemyParty = [
        mon('Skarmory', { types: ['Steel', 'Flying'] }),
        mon('Aggron', { types: ['Steel', 'Rock'] })
    ];
    inst.battle = battle;
    const excadrill = mon('Excadrill', {
        types: ['Ground', 'Steel'],
        moves: [
            { name: 'Earthquake', cn: '地震', type: 'Ground', category: 'Physical', power: 100, pp: 10, target: 'allAdjacent' },
            { name: 'Megahorn', cn: '超级角击', type: 'Bug', category: 'Physical', power: 120, pp: 10, target: 'normal' }
        ]
    });
    assertEqual(inst.pickAllyTargetSlot(excadrill), 1, 'ally AI targets the foe weak to its available moves (Aggron over Skarmory)');
}

function testFormatDetection() {
    assert(isDoubleAllyData({ battle_type: 'double_ally' }), 'double_ally is detected');
    assert(isDoubleAllyData({ battleType: 'partner-double' }), 'partner-double alias is detected');
    assert(isDoublesData({ battle_type: 'double_ally' }), 'double_ally is routed to doubles');
    assert(isDoublesData({ battle_type: 'double' }), 'normal double is still routed to doubles');
    assert(!isDoubleAllyData({ battle_type: 'double' }), 'normal double is not ally mode');
    assertEqual(pickDoubleAllyStarters(makeBattle().playerParty).map((p) => p.name), ['PlayerLead', 'AllyLead'], 'starters are one player lead and one ally lead');
}

async function testTakeTurnBuildsAllyAiAction() {
    const inst = new DoublesBattle({ battle_type: 'double_ally' });
    const battle = makeBattle();
    inst.battle = battle;
    inst.started = true;
    inst.isDoubleAlly = true;
    inst.format = 'double_ally';
    inst.log = [];
    inst.checkEnd = () => false;
    inst.endOfTurn = async () => { inst.log.push('endOfTurn'); };
    inst.autoReplaceSide = async (side, events, options) => { inst.log.push(`autoReplace:${side}:${options && options.owner || ''}`); };
    inst.buildEnemyAction = () => null;
    inst.buildAllyAction = (slot) => {
        inst.log.push(`buildAlly:${slot}`);
        return {
            side: 'player',
            controller: 'ally',
            slot,
            pokemon: battle.playerParty[1],
            move: { name: 'Tackle', cn: '撞击', target: 'normal', power: 40 },
            targetSlot: 0,
            priority: 0,
            speed: 70
        };
    };
    inst.resolveActionTarget = (action) => ({
        slot: 0,
        pokemon: action.side === 'player' ? battle.enemyParty[0] : battle.playerParty[0]
    });
    inst.executeAction = async (action, target, events) => {
        inst.log.push(`action:${action.side}:${action.controller || 'player'}:${action.pokemon.name}`);
        events.push({ type: 'action', side: action.side, slot: action.slot });
        return { pivot: false, passBoosts: false, passSub: false };
    };

    const result = await inst.takeTurn([
        { slot: 0, move: 0, target: 0 },
        { slot: 1, move: 1, target: 0 }
    ]);
    assertEqual(result.ok, true, 'turn completes');
    assert(inst.log.includes('buildAlly:1'), 'ally slot is built by AI instead of using player request');
    assert(inst.log.includes('action:player:player:PlayerLead'), 'player slot executes player command');
    assert(inst.log.includes('action:player:ally:AllyLead'), 'ally slot executes AI action on player side');
    assert(!inst.log.includes('action:player:player:AllyLead'), 'player cannot command ally Pokemon');
}

async function testAllyAutoReplaceUsesOwnBench() {
    const inst = new DoublesBattle({ battle_type: 'double_ally' });
    const battle = makeBattle();
    battle.playerParty[1].currHp = 0;
    inst.battle = battle;
    inst.started = true;
    inst.isDoubleAlly = true;
    inst.format = 'double_ally';
    const events = [];

    await inst.autoReplaceSide('player', events, { owner: 'ally' });
    assertEqual(battle.playerActives, [0, 3], 'ally fainted slot is replaced by ally bench Pokemon');
    assert(!battle.playerActives.includes(2), 'player bench is not used for ally replacement');

    battle.playerParty[0].currHp = 0;
    const pending = inst.pendingReplacementSlots('player', 'player');
    assertEqual(pending, [0], 'only player fainted slot waits for player replacement');
}

async function testAllyPivotAutoSwitches() {
    const inst = new DoublesBattle({ battle_type: 'double_ally' });
    const battle = makeBattle();
    inst.battle = battle;
    inst.started = true;
    inst.isDoubleAlly = true;
    inst.format = 'double_ally';
    inst.log = [];
    inst.checkEnd = () => false;
    inst.endOfTurn = async () => { inst.log.push('endOfTurn'); };
    inst.autoReplaceSide = async (side, events, options) => { inst.log.push(`autoReplace:${side}:${options && options.owner || ''}`); };
    inst.resolveActionTarget = (action) => ({
        slot: 0,
        pokemon: action.side === 'player' ? battle.enemyParty[0] : battle.playerParty[0]
    });
    inst.executeAction = async (action, target, events) => {
        inst.log.push(`action:${action.pokemon.name}:${action.move.name}`);
        return { pivot: action.pokemon.name === 'AllyLead', passBoosts: false, passSub: false };
    };

    const ordered = [
        {
            side: 'player',
            controller: 'ally',
            slot: 1,
            pokemon: battle.playerParty[1],
            move: { name: 'U-turn', cn: '急速折返', target: 'normal', power: 70 },
            targetSlot: 0,
            priority: 0,
            speed: 70
        },
        {
            side: 'enemy',
            slot: 0,
            pokemon: battle.enemyParty[0],
            move: { name: 'Tackle', cn: '撞击', target: 'normal', power: 40 },
            targetSlot: 0,
            priority: 0,
            speed: 60
        }
    ];
    const result = await inst.runTurnActions(ordered, 0, []);
    assertEqual(result.awaitingReplacement, undefined, 'ally pivot does not prompt the player');
    assertEqual(battle.playerActives, [0, 3], 'ally pivot switches to ally bench immediately');
    assert(inst.log.includes('action:EnemyA:Tackle'), 'turn continues after ally pivot');
}

await testTakeTurnBuildsAllyAiAction();
await testAllyAutoReplaceUsesOwnBench();
await testAllyPivotAutoSwitches();
testFormatDetection();
testAllyTargetsBestMatchup();

if (failed > 0) {
    console.error(`[FAIL] doubles-ally-test: ${passed} passed, ${failed} failed`);
    process.exit(1);
}
console.log(`[PASS] doubles-ally-test passed: ${passed}/${passed}`);
