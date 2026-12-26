#!/usr/bin/env node
/**
 * Mega evolution auto-detection regression test.
 * Ensures a player Pokemon holding a Mega Stone can use Mega even when the
 * party slot does not explicitly carry mechanic: "mega".
 */
import './test-shim.js';

globalThis.document = globalThis.document || {
    readyState: 'loading',
    addEventListener() {},
    getElementById() { return null; }
};

import '../mechanics/mechanic-checker.js';
import '../../shared/pokedex-data.js';
import { MOVES } from '../data/moves-data.js';
import { Pokemon, getPokemonData, calcStats, normalizePokemonName } from '../engine/battle-engine.js';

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
await import('../cmd/mechanics.js');
const { DoublesBattle } = await import('../battle/doubles-engine.js');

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
    console.error(`[FAIL] ${label} - expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

const resolveGimmick = globalThis.window.PKMResolveCommanderGimmickType;
assert(typeof resolveGimmick === 'function', 'commander exposes gimmick resolver');

function makePokemon(config) {
    const poke = new Pokemon({
        lv: 100,
        moves: ['Earthquake'],
        stats_meta: { ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }, ev_level: 0 },
        ...config
    });
    globalThis.window.autoDetectMegaEligibility(poke);
    return poke;
}
function battleWith(poke, unlocks = { enable_mega: true }) {
    return { getPlayer: () => poke, playerUnlocks: unlocks, playerMegaUsed: false };
}

const garchompAuto = makePokemon({ name: 'Garchomp', item: 'Garchompite' });
assertEqual(garchompAuto.mechanic, null, 'player party mega Pokemon may have no explicit mechanic');
assert(garchompAuto.canMegaEvolve, 'Garchompite enables Mega eligibility');
assertEqual(resolveGimmick(battleWith(garchompAuto)), 'mega', 'commander offers Mega for item-eligible Pokemon without mechanic');

const garchompLockedMega = makePokemon({ name: 'Garchomp', item: 'Garchompite', mechanic: 'mega' });
assertEqual(resolveGimmick(battleWith(garchompLockedMega)), 'mega', 'explicit mechanic mega still works');

const noStone = makePokemon({ name: 'Garchomp', item: 'Leftovers' });
assertEqual(resolveGimmick(battleWith(noStone)), 'none', 'Pokemon without Mega Stone gets no Mega offer');

const megaLockedOff = makePokemon({ name: 'Garchomp', item: 'Garchompite', mechanic: 'tera', teraType: 'Dragon' });
assertEqual(
    resolveGimmick(battleWith(megaLockedOff, { enable_mega: true, enable_tera: true })),
    'tera',
    'tera-locked Pokemon keeps tera instead of Mega'
);

const dynamaxLocked = makePokemon({ name: 'Metagross', item: 'Metagrossite', mechanic: 'dynamax' });
assertEqual(
    resolveGimmick(battleWith(dynamaxLocked, { enable_mega: true, enable_dynamax: true })),
    'dyna',
    'dynamax-locked Pokemon keeps dynamax'
);

assertEqual(
    resolveGimmick(battleWith(garchompAuto, { enable_mega: false })),
    'none',
    'disabled enable_mega hides Mega offer'
);

assertEqual(
    globalThis.window.canActivateMechanic(garchompAuto, 'mega'),
    true,
    'mechanic checker allows auto-detected Mega without explicit mechanic'
);
const anyLocked = { ...garchompAuto, mechanic: 'any' };
assertEqual(
    globalThis.window.canActivateMechanic(anyLocked, 'mega'),
    true,
    'mechanic checker treats mechanic "any" as unlocked'
);

const doubles = new DoublesBattle({});
doubles.started = true;
doubles.battle.playerUnlocks = { enable_mega: true, enable_dynamax: true, enable_tera: true, enable_z_move: true };
doubles.battle.playerParty = [garchompAuto];
doubles.battle.playerActives = [0];
assertEqual(
    doubles.getGimmickOptions(0).map((option) => option.type),
    ['mega'],
    'doubles battle offers Mega for item-eligible Pokemon without explicit mechanic'
);

if (failed > 0) {
    console.error(`[FAIL] mega-auto-test: ${passed} passed, ${failed} failed`);
    process.exit(1);
}
console.log(`[PASS] mega-auto-test passed: ${passed}/${passed}`);
