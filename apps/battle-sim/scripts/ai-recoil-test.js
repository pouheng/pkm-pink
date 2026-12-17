#!/usr/bin/env node
/**
 * AI recoil scoring regression test.
 *
 * Steel Beam / Mind Blown recoil is 50% of the user's MAX HP, not 50% of
 * damage dealt. AI must not self-KO with a non-lethal Steel Beam.
 */
import './test-shim.js';
import { MOVES } from '../data/moves-data.js';
import { getHardAiMove } from '../engine/ai-engine.js';

globalThis.MOVES = MOVES;
globalThis.window.MOVES = MOVES;
globalThis.window.calcDamage = undefined;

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
    return {
        name,
        cnName: name,
        level: 100,
        maxHp: 300,
        currHp: 150,
        atk: 250,
        def: 200,
        spa: 250,
        spd: 200,
        spe: 120,
        types: ['Steel', 'Psychic'],
        ability: 'Clear Body',
        item: null,
        boosts: {},
        volatile: {},
        moves: [],
        getStat(stat) { return this[stat]; },
        isAlive() { return this.currHp > 0; },
        ...overrides
    };
}

const metagross = mon('Metagross', {
    currHp: 150,
    maxHp: 300,
    moves: [
        { name: 'Steel Beam', cn: '铁蹄光线', type: 'Steel', power: 140, cat: 'spec', pp: 5, target: 'normal' },
        { name: 'Psychic', cn: '精神强念', type: 'Psychic', power: 90, cat: 'spec', pp: 10, target: 'normal' }
    ]
});
const blissey = mon('Blissey', {
    types: ['Normal'],
    maxHp: 800,
    currHp: 800,
    atk: 50,
    def: 300,
    spd: 300,
    ability: 'Natural Cure'
});

const chosen = getHardAiMove(metagross, blissey, []);
assert(chosen && chosen.name !== 'Steel Beam', 'AI avoids non-lethal Steel Beam when its 50% max-HP recoil is lethal');
assertEqual(chosen && chosen.name, 'Psychic', 'AI falls back to the safe attacking move');

console.log(`[${failed === 0 ? 'PASS' : 'FAIL'}] ai-recoil-test passed: ${passed}/${passed + failed}`);
if (failed > 0) process.exit(1);
