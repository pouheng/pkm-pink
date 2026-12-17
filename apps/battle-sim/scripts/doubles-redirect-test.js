#!/usr/bin/env node
/**
 * Doubles redirection / self-target regression tests.
 *
 * Covers Follow Me and Rage Powder redirection, Rage Powder immunities,
 * spread moves being unaffected, and self-target moves resolving to the user.
 */
import './test-shim.js';
import { MOVES } from '../data/moves-data.js';
import { DoublesBattle } from '../battle/doubles-engine.js';
import '../engine/move-effects.js';

globalThis.MOVES = MOVES;
if (globalThis.window !== globalThis) globalThis.window.MOVES = MOVES;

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

function makePokemon(name, extra = {}) {
    return {
        name,
        cnName: name,
        currHp: 100,
        maxHp: 100,
        types: ['Normal'],
        ability: 'Pressure',
        item: null,
        volatile: {},
        boosts: {},
        isAlive() { return this.currHp > 0; },
        ...extra
    };
}

function makeHarness() {
    const inst = new DoublesBattle({});
    const playerParty = [
        makePokemon('Annihilape'),
        makePokemon('Togekiss'),
        makePokemon('Dracovish')
    ];
    const enemyParty = [
        makePokemon('Swanna'),
        makePokemon('Archeops')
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
    return { inst, battle: inst.battle, playerParty, enemyParty };
}

function enemyAction(pokemon, move, targetSlot = 0) {
    return {
        side: 'enemy',
        slot: 0,
        pokemon,
        move: { name: move.name, cn: move.name, target: move.target },
        targetSlot,
        allyTarget: false,
        selfTarget: move.target === 'self'
    };
}

function playerAction(pokemon, move, targetSlot = 0) {
    return {
        side: 'player',
        slot: 0,
        pokemon,
        move: { name: move.name, cn: move.name, target: move.target },
        targetSlot,
        allyTarget: false,
        selfTarget: move.target === 'self'
    };
}

function testFollowMeRedirects() {
    const { inst, battle, playerParty, enemyParty } = makeHarness();
    playerParty[1].volatile.followme = true;
    const action = enemyAction(enemyParty[0], { name: 'Hurricane', target: 'normal' }, 0);
    const target = inst.resolveActionTarget(action);
    assertEqual(target.slot, 1, 'Follow Me redirects a single-target foe move to the Follow Me user');
    assertEqual(target.pokemon.name, 'Togekiss', 'redirected target is the Follow Me user');
}

function testSpreadAndSelfUnaffected() {
    const { inst, battle, playerParty, enemyParty } = makeHarness();
    playerParty[0].volatile.followme = true;
    const spread = enemyAction(enemyParty[0], { name: 'Earthquake', target: 'allAdjacent' }, 1);
    const spreadTarget = inst.resolveActionTarget(spread);
    assertEqual(spreadTarget.slot, 1, 'spread moves are not redirected by Follow Me');

    const bulkUp = playerAction(playerParty[0], { name: 'Bulk Up', target: 'self' }, 1);
    const selfTarget = inst.resolveActionTarget(bulkUp);
    assertEqual(selfTarget.slot, 0, 'self-target move resolves to the user slot');
    assertEqual(selfTarget.pokemon.name, 'Annihilape', 'self-target move resolves to the user Pokémon');
    assert(selfTarget.pokemon === playerParty[0], 'self-target move targets the user object');
}

function testRagePowderRedirectsWithImmunities() {
    const { inst, playerParty, enemyParty } = makeHarness();
    playerParty[1].volatile.ragepowder = true;

    const normal = enemyAction(enemyParty[0], { name: 'Tackle', target: 'normal' }, 0);
    assertEqual(inst.resolveActionTarget(normal).slot, 1, 'Rage Powder redirects a normal foe move');

    enemyParty[0].types = ['Grass', 'Flying'];
    assertEqual(inst.resolveActionTarget(normal).slot, 0, 'Grass-type attacker ignores Rage Powder');
    enemyParty[0].types = ['Normal'];

    enemyParty[0].ability = 'Overcoat';
    assertEqual(inst.resolveActionTarget(normal).slot, 0, 'Overcoat attacker ignores Rage Powder');
    enemyParty[0].ability = 'Pressure';

    enemyParty[0].item = 'Safety Goggles';
    assertEqual(inst.resolveActionTarget(normal).slot, 0, 'Safety Goggles attacker ignores Rage Powder');
}

function testFollowMeVolatile() {
    const { playerParty } = makeHarness();
    const user = playerParty[1];
    const result = globalThis.window.MoveEffects.applyVolatileStatus(user, user, { name: 'Follow Me' });
    assertEqual(result.success, true, 'Follow Me applies successfully');
    assertEqual(user.volatile.followme, true, 'Follow Me sets followme volatile');

    const rageUser = playerParty[0];
    const rageResult = globalThis.window.MoveEffects.applyVolatileStatus(rageUser, rageUser, { name: 'Rage Powder' });
    assertEqual(rageResult.success, true, 'Rage Powder applies successfully');
    assertEqual(rageUser.volatile.ragepowder, true, 'Rage Powder sets ragepowder volatile');
}

testFollowMeRedirects();
testSpreadAndSelfUnaffected();
testRagePowderRedirectsWithImmunities();
testFollowMeVolatile();

console.log(`[${failed === 0 ? 'PASS' : 'FAIL'}] doubles-redirect-test passed: ${passed}/${passed + failed}`);
process.exit(failed === 0 ? 0 : 1);
