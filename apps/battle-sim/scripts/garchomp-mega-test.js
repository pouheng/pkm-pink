#!/usr/bin/env node
/**
 * Creative-mode Garchomp Mega 1 / Mega 2 allocation regression test.
 */
import './test-shim.js';
import '../../shared/pokedex-data.js';
import { MOVES } from '../data/moves-data.js';
import { Pokemon, getPokemonData, calcStats, normalizePokemonName } from '../engine/battle-engine.js';
import CreativeMode from '../systems/creative-mode.js';

globalThis.MOVES = MOVES;
globalThis.window.MOVES = MOVES;
globalThis.calcStats = calcStats;
globalThis.window.calcStats = calcStats;
globalThis.getPokemonData = getPokemonData;
globalThis.window.getPokemonData = getPokemonData;
globalThis.normalizePokemonName = normalizePokemonName;
globalThis.window.normalizePokemonName = normalizePokemonName;
globalThis.window.POKEDEX = globalThis.POKEDEX;
await import('../mechanics/mega-evolution.js');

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

CreativeMode.resetAll();
CreativeMode.loadDefaults();
CreativeMode.enable();
assertEqual(getPokemonData('Garchomp-Mega').baseStats, { hp: 108, atk: 165, def: 115, spa: 105, spd: 95, spe: 112 }, 'Mega 1 allocation applied in creative mode');
assertEqual(getPokemonData('Garchomp-Mega-Z').baseStats, { hp: 108, atk: 165, def: 105, spa: 90, spd: 100, spe: 132 }, 'Mega 2 allocation applied in creative mode');

const garchomp = new Pokemon({
    name: 'Garchomp',
    lv: 100,
    item: 'Garchompite',
    mechanic: 'mega',
    moves: ['Earthquake'],
    stats_meta: { ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }, ev_level: 0 }
});
window.autoDetectMegaEligibility(garchomp);
assertEqual(garchomp.hasDualMega, undefined, 'normal Garchompite only gives Mega 1 route');
assertEqual(garchomp.megaTargetId, 'garchompmega', 'Garchompite selects Mega 1');

const garchompNoStone = new Pokemon({
    name: 'Garchomp',
    lv: 100,
    item: null,
    mechanic: 'mega',
    moves: ['Earthquake'],
    stats_meta: { ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }, ev_level: 0 }
});
window.autoDetectMegaEligibility(garchompNoStone);
assertEqual(garchompNoStone.hasDualMega, true, 'creative Garchomp without a Mega stone can choose both forms');
assertEqual(garchompNoStone.megaFormsAvailable, ['garchompmega', 'garchompmegaz'], 'both Mega forms are selectable in creative mode');
assertEqual(garchompNoStone.megaTargetId, 'garchompmega', 'Mega 1 is the default when no stone is set');

const explicitMega2 = new Pokemon({
    name: 'Garchomp',
    lv: 100,
    item: 'Garchompite Z',
    mechanic: 'mega',
    mega_target: 'garchompmegaz',
    moves: ['Earthquake'],
    stats_meta: { ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }, ev_level: 0 }
});
window.autoDetectMegaEligibility(explicitMega2);
assertEqual(explicitMega2.megaTargetId, 'garchompmegaz', 'Garchompite Z selects the Mega 2 / Z route');
assertEqual(window.performMegaEvolution(explicitMega2)?.newName, 'Garchomp-Mega-Z', 'Mega 2 / Z route evolution resolves');
assertEqual(explicitMega2.types, ['Dragon'], 'Mega 2 / Z route becomes Dragon type');
assertEqual(explicitMega2.baseStats, { hp: 108, atk: 165, def: 105, spa: 90, spd: 100, spe: 132 }, 'Mega 2 uses the creative allocation');

CreativeMode.disable();
assertEqual(getPokemonData('Garchomp-Mega').baseStats.atk, 170, 'disabling creative mode restores official Mega 1 stats');
assertEqual(getPokemonData('Garchomp-Mega-Z').baseStats.atk, 130, 'disabling creative mode restores official Mega 2 stats');
const normalGarchomp = new Pokemon({ name: 'Garchomp', lv: 100, item: 'Garchompite', mechanic: 'mega', moves: ['Earthquake'] });
window.autoDetectMegaEligibility(normalGarchomp);
assert(!normalGarchomp.hasDualMega, 'Mega 2 is not enabled outside creative mode');
assertEqual(normalGarchomp.megaFormsAvailable, undefined, 'normal mode has no dual Mega list');

CreativeMode.resetAll();
if (failed > 0) {
    console.error(`[FAIL] garchomp-mega-test: ${passed} passed, ${failed} failed`);
    process.exit(1);
}
console.log(`[PASS] garchomp-mega-test passed: ${passed}/${passed}`);
