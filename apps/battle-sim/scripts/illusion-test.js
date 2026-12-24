import './test-shim.js';
import fs from 'node:fs';
import '../../shared/pokedex-data.js';
import '../../shared/translations.js';
import { MOVES } from '../data/moves-data.js';
import { AbilityHandlers } from '../engine/ability-handlers.js';
import { DoublesBattle } from '../battle/doubles-engine.js';
import { triggerEntryAbilities } from '../battle/battle-switch.js';

globalThis.MOVES = MOVES;
globalThis.AbilityHandlers = AbilityHandlers;
if (globalThis.window) {
    globalThis.window.MOVES = MOVES;
    globalThis.window.AbilityHandlers = AbilityHandlers;
    globalThis.window.POKEDEX = globalThis.POKEDEX;
    globalThis.window.Locale = globalThis.Locale;
    globalThis.window.triggerEntryAbilities = triggerEntryAbilities;
    globalThis.window.updateAllVisuals = () => {};
    globalThis.window.playCutIn = () => {};
    globalThis.window.updateTrainerHud = () => {};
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

function makeTestMon(name, lv = 75, extra = {}) {
    return {
        name,
        species: name,
        lv,
        level: lv,
        gender: 'M',
        quality: 'perfect',
        nature: 'Adamant',
        ability: 'Pressure',
        moves: ['Tackle'],
        stats_meta: {
            ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
            ev_level: 0
        },
        ...extra
    };
}

function makeDoublesData(enemyParty) {
    return {
        battle_type: 'double',
        player: {
            name: 'Tester',
            unlocks: {},
            party: [makeTestMon('Pikachu', 75), makeTestMon('Eevee', 75)]
        },
        enemy: { name: 'Wild', id: 'wild', type: 'wild' },
        party: enemyParty
    };
}

// 開場就在場上的幻覺：公開對戰橫幅只顯示偽裝對象。
const capturedLogs = [];
globalThis.window.log = (message) => capturedLogs.push(String(message));
globalThis.log = globalThis.window.log;

const openingBattle = new DoublesBattle(makeDoublesData([
    makeTestMon('Zoroark', 75, { ability: 'Illusion', moves: ['Night Daze'], shiny: true }),
    makeTestMon('Excadrill', 75),
    makeTestMon('Corviknight', 75, { ability: 'Mirror Armor' })
]));
capturedLogs.length = 0;
openingBattle.start();
const openingZoroark = openingBattle.battle.enemyParty[0];
const openingLogText = capturedLogs.join('\n');
assertEqual(openingZoroark.illusionActive, true, 'opening doubles Zoroark activates Illusion before logs');
assertEqual(openingZoroark.displayCnName, '钢铠鸦', 'opening doubles Zoroark disguises as last party member');
assert(openingLogText.includes('钢铠鸦'), 'opening doubles banner shows disguised name');
assert(!openingLogText.includes('索罗亚克'), 'opening doubles banner does not reveal Zoroark');
assertEqual(openingBattle.activeNames('enemy')[0], '钢铠鸦', 'activeNames uses disguised name');

// 替補上場的幻覺：派出日誌、事件與後續目標都先顯示偽裝對象。
const switchBattle = new DoublesBattle(makeDoublesData([
    makeTestMon('Excadrill', 75),
    makeTestMon('Gyarados', 75),
    makeTestMon('Zoroark', 75, { ability: 'Illusion', moves: ['Night Daze'], shiny: true }),
    makeTestMon('Corviknight', 75, { ability: 'Mirror Armor' })
]));
capturedLogs.length = 0;
switchBattle.start();
const benchZoroark = switchBattle.battle.enemyParty[2];
assertEqual(benchZoroark.illusionActive, undefined, 'bench Zoroark has no Illusion yet');
capturedLogs.length = 0;
const switchEvents = [];
await switchBattle.switchIn('enemy', 0, 2, switchEvents, { faintedIn: true });
const switchLogText = capturedLogs.join('\n');
assertEqual(benchZoroark.illusionActive, true, 'switch-in Zoroark activates Illusion');
assertEqual(benchZoroark.displayCnName, '钢铠鸦', 'switch-in Zoroark disguises as Corviknight');
assert(switchLogText.includes('敵方派出了 钢铠鸦！'), 'switch-in log shows disguised name');
assert(!switchLogText.includes('索罗亚克'), 'switch-in log does not reveal Zoroark');
const switchEvent = switchEvents.find((entry) => entry.type === 'switch');
assertEqual(switchEvent && switchEvent.to, '钢铠鸦', 'switch event exposes disguised name');

// 受到直接傷害破解幻覺後才公開真名。
capturedLogs.length = 0;
AbilityHandlers.Illusion.onDamageTaken(benchZoroark, 10, null, []);
benchZoroark.currHp = 0;
switchBattle.noteFaint(benchZoroark, switchEvents);
const faintLogText = capturedLogs.join('\n');
assert(!benchZoroark.illusionActive, 'damage breaks Illusion before faint log');
assert(faintLogText.includes('索罗亚克 倒下了!'), 'broken Illusion reveals real name on faint');

if (failed > 0) {
    console.error(`[FAIL] illusion-test ${passed} passed, ${failed} failed`);
    process.exit(1);
}
console.log(`[PASS] illusion-test passed (${passed} assertions)`);
