import './test-shim.js';
import fs from 'node:fs';
import { MOVES } from '../data/moves-data.js';
import { AbilityHandlers } from '../engine/ability-handlers.js';
import { DoublesBattle } from '../battle/doubles-engine.js';

globalThis.MOVES = MOVES;
globalThis.AbilityHandlers = AbilityHandlers;
if (globalThis.window) {
    globalThis.window.MOVES = MOVES;
    globalThis.window.AbilityHandlers = AbilityHandlers;
}

let passed = 0;
let failed = 0;
function assert(condition, label) {
    if (condition) { passed += 1; return; }
    failed += 1;
    console.error(`[FAIL] ${label}`);
}
function assertEqual(actual, expected, label) {
    if (JSON.stringify(actual) === JSON.stringify(expected)) { passed += 1; return; }
    failed += 1;
    console.error(`[FAIL] ${label} — expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

const zoroark = {
    name: 'Zoroark',
    cnName: '索羅亞克',
    ability: 'Illusion',
    item: 'Life Orb',
    shiny: true,
    currHp: 100,
    maxHp: 100,
    getSprite(back) { return `zoroark-${back ? 'back' : 'front'}`; }
};
const corviknight = {
    name: 'Corviknight',
    cnName: '鋼鎧鴉',
    ability: 'Mirror Armor',
    item: 'Leftovers',
    shiny: false,
    currHp: 100,
    maxHp: 100,
    getSprite(back) { return `corviknight-${back ? 'back' : 'front'}`; }
};
const battle = { enemyParty: [zoroark, corviknight], enemyActive: 0 };
AbilityHandlers.Illusion.onStart(zoroark, null, [], battle);
assertEqual(zoroark.displayName, 'Corviknight', 'Illusion displays target name');
assertEqual(zoroark.displayCnName, '鋼鎧鴉', 'Illusion displays target Chinese name');
assertEqual(zoroark.displaySpriteId, 'corviknight', 'Illusion displays target sprite id');
assertEqual(zoroark.displayShiny, false, 'Illusion uses target shiny status, not Zoroark shiny');
assertEqual(zoroark.illusionTarget.ability, 'Mirror Armor', 'Illusion stores target ability');
assertEqual(zoroark.illusionTarget.item, 'Leftovers', 'Illusion stores target item');

const instance = new DoublesBattle({});
instance.battle.enemyParty = [zoroark, corviknight];
instance.battle.enemyActives = [0, 1];
instance.battle.playerParty = [];
instance.battle.playerActives = [null, null];
const snap = instance.snapshot();
const zSnap = snap.enemy.party[0];
assertEqual(zSnap.cn, '鋼鎧鴉', 'doubles snapshot uses target display name');
assertEqual(zSnap.ability, 'Mirror Armor', 'doubles snapshot hides Illusion ability while disguised');
assertEqual(zSnap.item, 'Leftovers', 'doubles snapshot hides holding item while disguised');
assertEqual(zSnap.displaySpriteId, 'corviknight', 'doubles snapshot exposes disguised sprite id');
assertEqual(zSnap.displayShiny, false, 'doubles snapshot exposes disguised shiny flag');
assertEqual(zSnap.illusion, true, 'doubles snapshot marks active illusion');

AbilityHandlers.Illusion.onDamageTaken(zoroark, 10, null, []);
assertEqual(zoroark.displayName, null, 'Illusion clears display name after damage');
assertEqual(zoroark.displaySpriteId, null, 'Illusion clears disguised sprite after damage');
assertEqual(zoroark.displayShiny, null, 'Illusion clears disguised shiny after damage');
assertEqual(zoroark.illusionActive, false, 'Illusion deactivates after damage');

const doublesCard = fs.readFileSync(new URL('../battle/doubles-card.js', import.meta.url), 'utf8');
assert(doublesCard.includes('rawPokemon.illusionActive && rawPokemon.displaySpriteId'), 'doubles card uses disguised sprite id');
assert(doublesCard.includes('rawPokemon.displayShiny'), 'doubles card respects disguised shiny status');

if (failed > 0) {
    console.error(`[FAIL] illusion-test ${passed} passed, ${failed} failed`);
    process.exit(1);
}
console.log(`[PASS] illusion-test passed (${passed} assertions)`);
