import './test-shim.js';
import '../../shared/pokedex-data.js';
import { MOVES } from '../data/moves-data.js';
import { FALLBACK_MOVES } from '../data/move-constants.js';
import { BattleState } from '../engine/battle-engine.js';
import { DoublesBattle } from '../battle/doubles-engine.js';
import { maybePlayEnemyAceLine, triggerEntryAbilities } from '../battle/battle-switch.js';

globalThis.MOVES = MOVES;
globalThis.FALLBACK_MOVES = FALLBACK_MOVES;
if (globalThis.window) {
    globalThis.window.MOVES = MOVES;
    globalThis.window.FALLBACK_MOVES = FALLBACK_MOVES;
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

function mon(name, lv, extra = {}) {
    return {
        name,
        species: name,
        lv,
        level: lv,
        gender: 'M',
        quality: 'perfect',
        nature: 'Adamant',
        ability: 'Static',
        moves: ['Thunder Shock', 'Quick Attack'],
        stats_meta: { ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }, ev_level: 0 },
        ...extra
    };
}

const logs = [];
const cutins = [];
globalThis.window.log = (message) => logs.push(String(message));
globalThis.window.playCutIn = (text) => cutins.push(text);
globalThis.window.updateTrainerHud = () => {};
globalThis.window.triggerEntryAbilities = () => {};
globalThis.window.updateAllVisuals = () => {};

// BattleState parses custom trainer lines and fills the default start line.
const state = new BattleState();
state.loadFromJSON({
    enemy: {
        name: 'Rival',
        id: 'rival',
        type: 'trainer',
        lines: {
            start: '開場台詞',
            ace: '王牌台詞',
            win: '勝利台詞',
            lose: '落敗台詞',
            escape: '離場台詞'
        }
    },
    party: [
        mon('Pikachu', 50),
        mon('Bulbasaur', 50, { isAce: true })
    ]
});
assertEqual(state.trainer.lines.start, '開場台詞', 'custom start line parsed');
assertEqual(state.trainer.lines.ace, '王牌台詞', 'custom ace line parsed');
assertEqual(state.trainer.lines.win, '勝利台詞', 'custom win line parsed');
assertEqual(state.trainer.lines.lose, '落敗台詞', 'custom lose line parsed');
assertEqual(state.trainer.lines.escape, '離場台詞', 'custom escape line parsed');
assertEqual(state.enemyParty.map((p) => p.isAce), [false, true], 'explicit enemy ace flags preserved');

// Missing ace marker defaults to the last enemy Pokémon.
const fallbackState = new BattleState();
fallbackState.loadFromJSON({
    enemy: { name: 'Passerby', id: 'passerby', type: 'trainer' },
    party: [mon('Pikachu', 20), mon('Rattata', 20)]
});
assertEqual(fallbackState.enemyParty.map((p) => p.isAce), [false, true], 'fallback ace marks last enemy Pokémon');
assertEqual(fallbackState.trainer.lines.start, '來吧，讓我見識你的實力！', 'default start line filled when missing');
assertEqual(fallbackState.trainer.lines.ace, '', 'no default ace line filled when missing');
logs.length = 0;
cutins.length = 0;
assertEqual(maybePlayEnemyAceLine(fallbackState.enemyParty[1], fallbackState), false, 'unset ace line is skipped');
assertEqual(logs.length, 0, 'unset ace line does not write battle log');
assertEqual(cutins.length, 0, 'unset ace line does not show cut-in');
assertEqual(fallbackState.enemyAceLinePlayed, undefined, 'unset ace line stays unplayed');

const megaFallbackState = new BattleState();
megaFallbackState.loadFromJSON({
    enemy: { name: 'Wally', id: 'wally', type: 'trainer' },
    party: [mon('Gallade', 75), mon('Gardevoir', 75, { mechanic: 'mega' }), mon('Corviknight', 75)]
});
assertEqual(megaFallbackState.enemyParty.map((p) => p.isAce), [false, true, false], 'fallback ace prefers a Mega-capable party member over the last slot');

// Doubles start logs intro line and plays top-right cut-in, matching singles.
(async () => {
    logs.length = 0;
    cutins.length = 0;
    const data = {
        battle_type: 'double',
        player: {
            name: 'Tester',
            unlocks: {},
            party: [mon('Pikachu', 50), mon('Eevee', 50)]
        },
        enemy: {
            name: 'Rival',
            id: 'rival',
            type: 'trainer',
            tier: 3,
            lines: {
                start: '雙打開場台詞',
                ace: '去吧，我的王牌！'
            }
        },
        party: [
            mon('Pidgey', 50),
            mon('Rattata', 50),
            mon('Zoroark', 50, { isAce: true })
        ]
    };
    const instance = new DoublesBattle(data);
    instance.start();
    assert(logs.some((line) => line.includes('Rival: "雙打開場台詞"')), 'doubles start logs trainer intro line');
    await new Promise((resolve) => setTimeout(resolve, 420));
    assert(cutins.includes('雙打開場台詞'), 'doubles start plays intro cut-in');
    assertEqual(instance.battle.enemyParty.map((p) => p.isAce), [false, false, true], 'doubles enemy keeps a single ace marker');
    assert(!instance.battle.enemyAceLinePlayed, 'ace line is not duplicated on battle start');

    const events = [];
    await instance.switchIn('enemy', 0, 2, events, {});
    assert(logs.some((line) => line.includes('敵方派出了') && line.includes('Zoroark')), 'enemy ace switches in');
    assert(logs.some((line) => line.includes('Rival: "去吧，我的王牌！"')), 'ace switch-in logs trainer ace line');
    assert(cutins.includes('去吧，我的王牌！'), 'ace switch-in plays cut-in');
    assert(instance.battle.enemyAceLinePlayed === true, 'ace line marked as played');

    const cutinCount = cutins.length;
    const logCount = logs.length;
    assert(instance.battle.enemyParty[2].isAce === true && maybePlayEnemyAceLine(instance.battle.enemyParty[2], instance.battle) === false, 'ace line only plays once per battle');
    assertEqual(cutins.length, cutinCount, 'ace cut-in is not repeated');
    assertEqual(logs.length, logCount, 'ace log is not repeated');

    // Mega evolution refreshes entry abilities; it must not replay the ace line.
    instance.battle.enemyAceLinePlayed = false;
    logs.length = 0;
    cutins.length = 0;
    window.battle = instance.battle;
    triggerEntryAbilities(instance.battle.enemyParty[2], instance.battle.enemyParty[0]);
    assert(!logs.some((line) => line.includes('去吧，我的王牌') || line.includes('交給你了，我的王牌')), 'entry ability refresh does not trigger ace line');
    assertEqual(cutins.length, 0, 'entry ability refresh does not trigger ace cut-in');

    // Opening ace still receives its ace line at battle start (without waiting for Mega evolution).
    const openingAceBattle = new DoublesBattle({
        battle_type: 'double',
        player: { name: 'Tester', unlocks: {}, party: [mon('Pikachu', 50), mon('Eevee', 50)] },
        enemy: {
            name: 'Wally',
            id: 'wally',
            type: 'trainer',
            tier: 3,
            lines: { start: '開場', ace: '我的王牌！' }
        },
        party: [mon('Gallade', 50, { isAce: true }), mon('Altaria', 50)]
    });
    logs.length = 0;
    openingAceBattle.start();
    assert(logs.some((line) => line.includes('Wally: "我的王牌！"')), 'opening ace line is shown at battle start');
    assert(openingAceBattle.battle.enemyAceLinePlayed === true, 'opening ace line marked as played');

    if (failed > 0) {
        console.error(`[FAIL] trainer-lines-test ${passed} passed, ${failed} failed`);
        process.exit(1);
    }
    console.log(`[PASS] trainer-lines-test passed (${passed} assertions)`);
})();
