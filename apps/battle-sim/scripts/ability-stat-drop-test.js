#!/usr/bin/env node
/**
 * Ability stat-drop regression tests.
 *
 * Covers Intimidate vs Defiant / Competitive / Clear Body / Guard Dog,
 * self-inflicted drops (Close Combat) not triggering Defiant, and
 * move-induced stat drops (Growl) triggering Defiant.
 */
import './test-shim.js';
import { MOVES } from '../data/moves-data.js';
import { AbilityHandlers } from '../engine/ability-handlers.js';
import { DoublesBattle } from '../battle/doubles-engine.js';
import '../battle/battle-switch.js';
import { applyMoveSecondaryEffects } from '../battle/battle-effects.js';

globalThis.MOVES = MOVES;
globalThis.AbilityHandlers = AbilityHandlers;
globalThis.updateAllVisuals = () => {};
globalThis.window.MOVES = MOVES;
globalThis.window.AbilityHandlers = AbilityHandlers;
globalThis.window.updateAllVisuals = () => {};

let passed = 0;
let failed = 0;
let capturedLogs = [];
globalThis.window.log = (message) => capturedLogs.push(String(message));
globalThis.log = globalThis.window.log;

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

function makePokemon(name, ability) {
    return {
        name,
        cnName: name,
        currHp: 100,
        maxHp: 100,
        types: ['Normal'],
        ability,
        item: null,
        volatile: {},
        boosts: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0, accuracy: 0, evasion: 0 },
        isAlive() { return this.currHp > 0; },
        applyBoost(stat, stages) {
            const oldValue = this.boosts[stat] || 0;
            this.boosts[stat] = Math.max(-6, Math.min(6, oldValue + stages));
            return this.boosts[stat] - oldValue;
        }
    };
}

function makeEntryHarness(targetAbility) {
    const inst = new DoublesBattle({});
    const playerParty = [
        makePokemon('Grimmsnarl', 'Prankster'),
        makePokemon('Target', targetAbility)
    ];
    const enemyParty = [
        makePokemon('Luxray', 'Intimidate'),
        makePokemon('Mismagius', 'Levitate')
    ];
    inst.battle = {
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
    globalThis.window.battle = inst.battle;
    capturedLogs = [];
    return { inst, playerParty, enemyParty };
}

function testIntimidateDefiant() {
    const { inst, playerParty } = makeEntryHarness('Defiant');
    inst.triggerEntry('enemy', 0);
    const target = playerParty[1];
    assertEqual(target.boosts.atk, 1, 'Defiant: Intimidate -1 then Defiant +2 nets +1 Attack');
    assertEqual(playerParty[0].boosts.atk, -1, 'other ally still gets Intimidate -1 Attack');
    assert(capturedLogs.some((line) => line.includes('不服输')), 'Defiant: trigger log is emitted');
}

function testIntimidateCompetitive() {
    const { inst, playerParty } = makeEntryHarness('Competitive');
    inst.triggerEntry('enemy', 0);
    const target = playerParty[1];
    assertEqual(target.boosts.atk, -1, 'Competitive: still loses 1 Attack from Intimidate');
    assertEqual(target.boosts.spa, 2, 'Competitive: raises Special Attack by 2');
    assert(capturedLogs.some((line) => line.includes('竞争心')), 'Competitive: trigger log is emitted');
}

function testIntimidateClearBody() {
    const { inst, playerParty } = makeEntryHarness('Clear Body');
    inst.triggerEntry('enemy', 0);
    assertEqual(playerParty[1].boosts.atk, 0, 'Clear Body blocks the Attack drop');
}

function testIntimidateGuardDog() {
    const { inst, playerParty } = makeEntryHarness('Guard Dog');
    inst.triggerEntry('enemy', 0);
    assertEqual(playerParty[1].boosts.atk, 1, 'Guard Dog raises Attack by 1 instead of lowering');
    assert(capturedLogs.some((line) => line.includes('看门犬')), 'Guard Dog: trigger log is emitted');
}

function testIntimidateAtFloorDoesNotTriggerDefiant() {
    const { inst, playerParty } = makeEntryHarness('Defiant');
    playerParty[1].boosts.atk = -6;
    inst.triggerEntry('enemy', 0);
    assertEqual(playerParty[1].boosts.atk, -6, 'Defiant does not trigger when Attack is already at -6');
}

function testSelfInflictedDropDoesNotTriggerDefiant() {
    const user = makePokemon('Annihilape', 'Defiant');
    user.types = ['Fighting', 'Ghost'];
    const target = makePokemon('Snorlax', 'Thick Fat');
    const battle = { playerParty: [user], enemyParty: [target], playerSide: {}, enemySide: {} };
    capturedLogs = [];
    applyMoveSecondaryEffects(user, target, { name: 'Close Combat' }, 30, battle, true);
    assertEqual(user.boosts.def, -1, 'Close Combat lowers user Defense');
    assertEqual(user.boosts.spd, -1, 'Close Combat lowers user Special Defense');
    assertEqual(user.boosts.atk, 0, 'Defiant does not trigger from self-inflicted stat drops');
}

function testMoveDropTriggersDefiant() {
    const user = makePokemon('Grimmsnarl', 'Prankster');
    const target = makePokemon('Annihilape', 'Defiant');
    const battle = { playerParty: [user], enemyParty: [target], playerSide: {}, enemySide: {} };
    const result = applyMoveSecondaryEffects(user, target, { name: 'Growl' }, 0, battle, true);
    assertEqual(target.boosts.atk, 1, 'Growl -1 Attack then Defiant +2 nets +1 Attack');
    assert((result.logs || []).some((line) => line.includes('不服输')), 'Defiant: trigger log is emitted for move drop');
}

testIntimidateDefiant();
testIntimidateCompetitive();
testIntimidateClearBody();
testIntimidateGuardDog();
testIntimidateAtFloorDoesNotTriggerDefiant();
testSelfInflictedDropDoesNotTriggerDefiant();
testMoveDropTriggersDefiant();

console.log(`[${failed === 0 ? 'PASS' : 'FAIL'}] ability-stat-drop-test passed: ${passed}/${passed + failed}`);
process.exit(failed === 0 ? 0 : 1);
