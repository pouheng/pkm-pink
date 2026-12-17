/**
 * BGM playlist / opponent theme selection regression test.
 * Runs bgm-system.js in a lightweight VM sandbox so no browser is required.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const code = readFileSync(new URL('../systems/bgm-system.js', import.meta.url), 'utf8');

class FakeAudio {
    constructor(url) {
        this.src = url;
        this.paused = true;
        this.volume = 1;
        this.loop = false;
    }
    addEventListener() {}
    play() {
        this.paused = false;
        return Promise.resolve();
    }
    pause() {
        this.paused = true;
    }
}

const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    Audio: FakeAudio,
    CustomEvent: function CustomEvent(type, init) {
        this.type = type;
        this.detail = init && init.detail;
    },
    document: { createEvent: () => ({ initCustomEvent() {} }) },
    location: { pathname: '/pkm-pink/apps/battle-sim/index.html' },
    GAME_SETTINGS: { enableBGM: true },
    dispatchEvent(event) {
        this.lastEvent = event;
    }
};
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(code, sandbox);

const { BgmPlayer, resolveBattleSelection, playBattleBgm, checkCrisisBgm, playVictoryBgm, stopBgm } = sandbox;

function makeBattle(overrides = {}) {
    const party = overrides.party || [{ name: 'Pikachu', lv: 55, currHp: 100, maxHp: 100 }];
    return {
        trainer: { name: 'Trainer', id: 'generated_enemy', title: 'trainer', ...(overrides.trainer || {}) },
        enemyParty: party.map((p) => ({ currHp: p.currHp ?? 100, maxHp: p.maxHp ?? 100, ...p })),
        phase: overrides.phase || 'battle'
    };
}

// Playlist catalog
const playlist = BgmPlayer.getPlaylist();
assert.equal(playlist.length, 11);
assert.equal(new Set(playlist.map((track) => track.key)).size, 11);
assert.ok(playlist.every((track) => track.title && track.filename && track.group));

// Level based fallback
assert.equal(resolveBattleSelection(makeBattle({ party: [{ name: 'Pikachu', lv: 12 }] })).key, 'TIER_1');
assert.equal(resolveBattleSelection(makeBattle({ party: [{ name: 'Pikachu', lv: 55 }] })).key, 'TIER_3_MAIN');
assert.equal(resolveBattleSelection(makeBattle({ party: [{ name: 'Pikachu', lv: 70 }] })).key, 'TIER_4');
assert.equal(resolveBattleSelection(makeBattle({ party: [{ name: 'Pikachu', lv: 90 }] })).key, 'TIER_5_BOSS');

// Wild
const wild = resolveBattleSelection(makeBattle({
    trainer: { name: 'Wild Pokemon', id: 'wild', title: 'wild' },
    party: [{ name: 'Zubat', lv: 50 }]
}));
assert.equal(wild.isWild, true);
assert.equal(wild.key, 'WILD_MID');

// Opponent themes by English / Chinese / Traditional aliases
const cynthia = resolveBattleSelection(makeBattle({
    trainer: { name: 'Cynthia', id: 'cynthia' },
    party: [{ name: 'Garchomp', lv: 78 }]
}));
assert.equal(cynthia.key, 'TIER_5_BOSS');
assert.equal(cynthia.themeTitle, '竹兰 · 冠军战');
assert.ok(cynthia.label.includes('竹兰'));
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: '竹兰', id: 'generated_enemy' } })).key, 'TIER_5_BOSS');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: 'Raihan', id: 'generated_enemy' } })).themeTitle, '奇巴纳 · 塔顶守关');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: '奇巴納', id: 'generated_enemy' } })).key, 'TIER_4');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: 'Erika', id: 'erika' } })).key, 'TIER_3_MAIN');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: '露莎米奈', id: 'lusamine' } })).key, 'TIER_4');

// Crisis switches gym / elite themes to crisis track
const crisisBattle = makeBattle({
    trainer: { name: 'Erika', id: 'erika' },
    party: [
        { name: 'Vileplume', lv: 55, currHp: 0 },
        { name: 'Tangela', lv: 55, currHp: 0 },
        { name: 'Victreebel', lv: 55, currHp: 40 }
    ]
});
const crisis = resolveBattleSelection(crisisBattle, { isCrisis: true });
assert.equal(crisis.key, 'TIER_3_LAST');
assert.equal(crisis.isCrisis, true);

// Auto start
sandbox.battle = makeBattle({
    trainer: { name: 'Cynthia', id: 'cynthia' },
    party: [{ name: 'Garchomp', lv: 78 }]
});
playBattleBgm();
assert.equal(BgmPlayer.autoMode, true);
assert.equal(BgmPlayer.currentKey, 'TIER_5_BOSS');
assert.equal(BgmPlayer.isPlaying(), true);

// Manual selection and prev/next
BgmPlayer.selectTrack('WILD_LOW');
assert.equal(BgmPlayer.autoMode, false);
assert.equal(BgmPlayer.currentKey, 'WILD_LOW');
assert.equal(BgmPlayer.getState().mode, 'manual');
BgmPlayer.nextTrack();
assert.equal(BgmPlayer.currentKey, 'WILD_MID');
BgmPlayer.previousTrack();
assert.equal(BgmPlayer.currentKey, 'WILD_LOW');

// Manual mode is not overridden by crisis, but auto suggestion updates
sandbox.battle = crisisBattle;
checkCrisisBgm();
assert.equal(BgmPlayer.currentKey, 'WILD_LOW');
assert.equal(BgmPlayer.autoSelection.key, 'TIER_3_LAST');

// Back to auto plays the system recommendation
BgmPlayer.setAutoMode(true);
assert.equal(BgmPlayer.autoMode, true);
assert.equal(BgmPlayer.manualKey, null);
assert.equal(BgmPlayer.currentKey, 'TIER_3_LAST');

// Pause / resume / victory
BgmPlayer.pause();
assert.equal(BgmPlayer.isPlaying(), false);
BgmPlayer.togglePause();
assert.equal(BgmPlayer.isPlaying(), true);

sandbox.battle.phase = 'ended';
playVictoryBgm(true);
assert.equal(BgmPlayer.currentKey, 'WIN_TRAINER');
assert.equal(BgmPlayer.victoryPlaying, true);

// Manual mode keeps the player's chosen track instead of victory jingle
BgmPlayer.setAutoMode(false);
BgmPlayer.selectTrack('TIER_2');
playVictoryBgm(true);
assert.equal(BgmPlayer.currentKey, 'TIER_2');

stopBgm(0);
assert.equal(BgmPlayer.currentKey, null);

console.log('[PASS] bgm-playlist-test passed');
