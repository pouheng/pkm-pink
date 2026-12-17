#!/usr/bin/env node
/**
 * Doubles rules regression tests.
 *
 * These only cover the pure helpers (no DOM / battle engine), so they run fast:
 * turn order, active slots, target fallback, and move target classification.
 */
import {
    firstTwoAlive,
    isAllyTargetMove,
    isSelfMove,
    isSpreadMove,
    pickDoublesStarters,
    resolveTargetSlot,
    turnOrder,
    validateSwitchTarget
} from '../battle/doubles-rules.js';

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
        console.error(`[FAIL] ${label} — expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
        failed += 1;
        return;
    }
    passed += 1;
}

function alive(name) {
    return { name, currHp: 10, maxHp: 10, isAlive: () => true };
}

function dead(name) {
    return { name, currHp: 0, maxHp: 10, isAlive: () => false };
}

function testTurnOrder() {
    const fast = { slot: 0, priority: 0, speed: 120 };
    const slow = { slot: 1, priority: 0, speed: 80 };
    assertEqual(turnOrder([slow, fast]), [fast, slow], 'faster action goes first');

    const quick = { slot: 1, priority: 1, speed: 10 };
    assertEqual(turnOrder([fast, quick]), [quick, fast], 'priority beats speed');

    assertEqual(turnOrder([slow, fast], { trickRoom: true }), [slow, fast], 'trick room reverses speed order');

    const tieA = { slot: 0, priority: 0, speed: 100 };
    const tieB = { slot: 1, priority: 0, speed: 100 };
    assertEqual(turnOrder([tieB, tieA]), [tieA, tieB], 'ties are stable by slot for replay');
}

function testActives() {
    const a = alive('A');
    const b = alive('B');
    const c = alive('C');
    assertEqual(firstTwoAlive([a, dead('X'), b, c]), [a, b], 'first two alive skip fainted party members');
    assertEqual(firstTwoAlive([a]), [a, null], 'single alive party pads the second slot');
    assertEqual(firstTwoAlive([]), [null, null], 'empty party gives two empty slots');

    const lead = { ...alive('Lead'), isLead: true };
    const second = { ...alive('Second'), isSecondLead: true };
    const other = alive('Other');
    assertEqual(pickDoublesStarters([other, lead, second]), [lead, second], 'doubles starters use current lead and previous lead');
    assertEqual(pickDoublesStarters([other, second, lead]), [lead, second], 'second lead is remembered even if it sits in a later slot');
    assertEqual(pickDoublesStarters([other, lead]), [lead, other], 'no previous lead falls back to the first other alive');
    assertEqual(pickDoublesStarters([dead('X'), lead, { ...second, isAlive: () => false, currHp: 0 }, other]), [lead, other], 'fainted previous lead falls back to the next alive');
    assertEqual(pickDoublesStarters([second]), [second, null], 'single previous lead fills the first slot when no current lead exists');
}

function testTargetFallback() {
    const a = alive('A');
    const b = alive('B');
    const party = [a, b];
    const actives = [0, 1];

    assertEqual(resolveTargetSlot(actives, party, 1), 1, 'requested target slot is honoured');
    assertEqual(resolveTargetSlot(actives, party, 0), 0, 'slot 0 is honoured');

    const faintedFirst = [dead('A'), b];
    assertEqual(resolveTargetSlot(actives, faintedFirst, 0), 1, 'fainted target falls back to the other slot');

    const bothDead = [dead('A'), dead('B')];
    assertEqual(resolveTargetSlot(actives, bothDead, 1), null, 'no alive target returns null');

    assertEqual(resolveTargetSlot([0, null], [a], undefined), 0, 'empty second slot is skipped');
}

function testMoveTargets() {
    assert(isSpreadMove({ target: 'allAdjacent' }), 'allAdjacent is a spread move');
    assert(isSpreadMove({ target: 'allAdjacentFoes' }), 'allAdjacentFoes is a spread move');
    assert(!isSpreadMove({ target: 'normal' }), 'normal is not a spread move');

    assert(isAllyTargetMove({ target: 'adjacentAlly' }), 'adjacentAlly targets an ally');
    assert(isAllyTargetMove({ target: 'allySide' }), 'allySide targets the ally side');
    assert(!isAllyTargetMove({ target: 'adjacentFoe' }), 'adjacentFoe is not an ally target');

    assert(isSelfMove({ target: 'self' }), 'self target detected');
    assert(!isSelfMove({ target: 'normal' }), 'normal is not self');
}

function testSwitchTargets() {
    const party = [alive('A'), alive('B'), dead('C')];
    const actives = [0, 1];
    assertEqual(validateSwitchTarget(party, actives, 2), { ok: false, reason: 'fainted' }, 'cannot switch in a fainted pokemon');
    assertEqual(validateSwitchTarget(party, actives, 0), { ok: false, reason: 'active' }, 'cannot switch in an already active pokemon');
    assertEqual(validateSwitchTarget(party, actives, 9), { ok: false, reason: 'missing' }, 'missing party index is rejected');
    assertEqual(validateSwitchTarget(party, actives, 'x'), { ok: false, reason: 'missing' }, 'non-numeric party index is rejected');

    const benchParty = [alive('A'), alive('B'), alive('C')];
    assertEqual(validateSwitchTarget(benchParty, actives, 2), { ok: true }, 'healthy bench pokemon can switch in');
    assertEqual(validateSwitchTarget(benchParty, [0, null], 1), { ok: true }, 'empty second slot accepts a switch');
}

testTurnOrder();
testActives();
testTargetFallback();
testMoveTargets();
testSwitchTargets();

console.log(`[${failed === 0 ? 'PASS' : 'FAIL'}] doubles-rules-test passed: ${passed}/${passed + failed}`);
process.exit(failed === 0 ? 0 : 1);
