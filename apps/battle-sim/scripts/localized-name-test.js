import './test-shim.js';
import '../../shared/pokedex-data.js';
import '../../shared/translations.js';
import { MOVES } from '../data/moves-data.js';
import { FALLBACK_MOVES } from '../data/move-constants.js';
import { getPokemonData, Pokemon } from '../engine/battle-engine.js';

globalThis.MOVES = MOVES;
globalThis.FALLBACK_MOVES = FALLBACK_MOVES;
if (globalThis.window) {
  globalThis.window.MOVES = MOVES;
  globalThis.window.FALLBACK_MOVES = FALLBACK_MOVES;
}

function assert(condition, message) {
  if (!condition) throw new Error(message || 'Assertion failed');
}

const direct = getPokemonData('Happiny');
assert(direct && direct.name === 'Happiny', 'English Happiny resolves');
const localized = getPokemonData('小福蛋');
assert(localized && localized.name === 'Happiny', 'Chinese 小福蛋 resolves to Happiny');
assert(localized.types.includes('Normal'), 'Happiny type is Normal');

const bySpeciesFallback = new Pokemon({ name: '小福蛋', species: 'Happiny', lv: 3, moves: ['Pound', 'Copycat', 'Charm', 'Minimize'] });
assert(bySpeciesFallback.name === 'Happiny', `config.species fallback should resolve Happiny, got ${bySpeciesFallback.name}`);
assert(bySpeciesFallback.baseStats.hp === 100, 'Happiny base HP should be 100 (not Pikachu 35)');
assert(bySpeciesFallback.types.includes('Normal'), 'Happiny should stay Normal type');

const localizedOnly = new Pokemon({ name: '小福蛋', lv: 3, moves: ['Pound', 'Copycat', 'Charm', 'Minimize'] });
assert(localizedOnly.name === 'Happiny', `localized-only name should resolve Happiny, got ${localizedOnly.name}`);
assert(localizedOnly.baseStats.hp === 100, 'localized-only Happiny base HP should be 100');

const unknown = new Pokemon({ name: '不存在的寶可夢', lv: 3, moves: ['Tackle'] });
assert(unknown.name === 'Pikachu', 'unknown species still keeps legacy Pikachu fallback');

console.log('[PASS] localized-name-test passed');
