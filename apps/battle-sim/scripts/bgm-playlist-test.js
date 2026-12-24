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

// Playlist catalog (11 original + 19 opponent theme tracks)
const playlist = BgmPlayer.getPlaylist();
assert.equal(playlist.length, 30);
assert.equal(new Set(playlist.map((track) => track.key)).size, 30);
assert.ok(playlist.every((track) => track.title && track.filename && track.group));
for (const key of ['LUSAMINE', 'CYNTHIA_BW', 'CYNTHIA_DP', 'RED_GSC', 'RED_HGSS', 'BLUE_FRLG', 'STEVEN_ORAS', 'LEON_SWSH', 'MARNIE', 'MARNIE_FINAL', 'DIANTHA', 'NEMONA', 'NEMONA_FINAL', 'IONO', 'KIERAN', 'LACEY_BLUEBERRY', 'N_BW', 'BLUEBERRY_ELITE_FOUR', 'PIQING_ELEGANT_ILLUSION']) {
    assert.ok(sandbox.BGM_TRACK_BY_KEY[key], `missing track ${key}`);
}
assert.equal(Object.keys(sandbox.BGM_VOLUME_CONFIG).length, 30);
assert.ok(Object.values(sandbox.BGM_VOLUME_CONFIG).every((volume) => volume === 0.55));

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
const cynthiaBattle = makeBattle({
    trainer: { name: 'Cynthia', id: 'cynthia' },
    party: [{ name: 'Garchomp', lv: 78 }]
});
const cynthia = resolveBattleSelection(cynthiaBattle);
assert.ok(['CYNTHIA_BW', 'CYNTHIA_DP'].includes(cynthia.key));
assert.equal(cynthia.themeTitle, '竹兰 · 冠军战');
assert.ok(cynthia.label.includes('竹兰'));
assert.equal(resolveBattleSelection(cynthiaBattle, { previousTrack: 'CYNTHIA_BW' }).key, 'CYNTHIA_DP');
assert.equal(resolveBattleSelection(cynthiaBattle, { previousTrack: 'CYNTHIA_DP' }).key, 'CYNTHIA_BW');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: '竹兰', id: 'generated_enemy' } })).themeTitle, '竹兰 · 冠军战');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: 'Raihan', id: 'generated_enemy' } })).themeTitle, '奇巴纳 · 塔顶守关');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: '奇巴納', id: 'generated_enemy' } })).key, 'TIER_4');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: 'Erika', id: 'erika' } })).key, 'TIER_3_MAIN');

// Paldea / Blueberry opponent themes
const nemonaNormal = resolveBattleSelection(makeBattle({
    trainer: { name: 'Nemona', id: 'nemona' },
    party: [{ name: 'Pawmot', lv: 55 }]
}));
assert.equal(nemonaNormal.key, 'NEMONA');
assert.equal(nemonaNormal.themeTitle, '妮莫 · 三皇战');
const nemonaFinal = resolveBattleSelection(makeBattle({
    trainer: { name: 'Nemona', id: 'nemona', tier: 4 },
    party: [{ name: 'Pawmot', lv: 90 }]
}));
assert.equal(nemonaFinal.key, 'NEMONA_FINAL');
assert.equal(nemonaFinal.themeTitle, '妮莫 · 最终对战');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: '奇树', id: 'iono' } })).key, 'IONO');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: '奇树', id: 'generated_enemy' } })).key, 'IONO');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: 'Kieran', id: 'kieran' } })).key, 'KIERAN');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: '乌栗', id: 'generated_enemy' } })).key, 'KIERAN');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: 'Lacey', id: 'lacey' } })).key, 'LACEY_BLUEBERRY');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: '紫芋', id: 'generated_enemy' } })).key, 'LACEY_BLUEBERRY');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: '紫竽', id: 'generated_enemy' } })).key, 'LACEY_BLUEBERRY');
const laceyFinal = resolveBattleSelection(makeBattle({
    trainer: { name: '紫竽', id: 'lacey', tier: 4 },
    party: [{ name: 'Whimsicott', lv: 92 }]
}));
assert.equal(laceyFinal.key, 'BLUEBERRY_ELITE_FOUR');
assert.equal(laceyFinal.themeTitle, '紫竽 · 四天王决战');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: '蓝莓四天王', id: 'generated_enemy' } })).key, 'BLUEBERRY_ELITE_FOUR');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: 'N', id: 'generated_enemy' } })).key, 'N_BW');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: 'Natural Harmonia Gropius', id: 'generated_enemy' } })).key, 'N_BW');

// Dedicated opponent songs
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: 'Lusamine', id: 'lusamine' } })).key, 'LUSAMINE');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: '露莎米奈', id: 'generated_enemy' } })).key, 'LUSAMINE');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: 'Diantha', id: 'generated_enemy' } })).key, 'DIANTHA');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: 'Leon', id: 'generated_enemy' } })).key, 'LEON_SWSH');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: 'Steven', id: 'generated_enemy' } })).key, 'STEVEN_ORAS');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: 'Red', id: 'generated_enemy' } }), { previousTrack: 'RED_GSC' }).key, 'RED_HGSS');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: 'Red', id: 'generated_enemy' } }), { previousTrack: 'RED_HGSS' }).key, 'RED_GSC');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: 'Piqing', id: 'piqing' } })).key, 'PIQING_ELEGANT_ILLUSION');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: 'Passerby', id: 'generated_enemy', bgm: 'PIQING_ELEGANT_ILLUSION' } })).key, 'PIQING_ELEGANT_ILLUSION');
const blue = resolveBattleSelection(makeBattle({ trainer: { name: 'Blue', id: 'blue' } }));
assert.equal(blue.key, 'BLUE_FRLG');
assert.equal(blue.themeTitle, '青绿 · 宿敌决战');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: '青綠', id: 'generated_enemy' } })).key, 'BLUE_FRLG');
assert.equal(resolveBattleSelection(makeBattle({ trainer: { name: '小茂', id: 'generated_enemy' } })).key, 'BLUE_FRLG');

// Marnie: normal battle song for lower tiers, final battle song at Tier 4
const marnieNormal = resolveBattleSelection(makeBattle({
    trainer: { name: 'Marnie', id: 'generated_enemy' },
    party: [{ name: 'Morpeko', lv: 50 }]
}));
assert.equal(marnieNormal.key, 'MARNIE');
assert.equal(marnieNormal.opponentTier, 2);
assert.equal(marnieNormal.themeTitle, '玛俐 · 馆主战');
const marnieFinal = resolveBattleSelection(makeBattle({
    trainer: { name: 'Marnie', id: 'generated_enemy' },
    party: [{ name: 'Grimmsnarl', lv: 90 }]
}));
assert.equal(marnieFinal.key, 'MARNIE_FINAL');
assert.equal(marnieFinal.opponentTier, 4);
assert.equal(marnieFinal.themeTitle, '玛俐 · 最终决战');
const marnieExplicitTier = resolveBattleSelection(makeBattle({
    trainer: { name: '玛俐', id: 'generated_enemy', tier: 4 },
    party: [{ name: 'Morpeko', lv: 50 }]
}));
assert.equal(marnieExplicitTier.key, 'MARNIE_FINAL');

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
assert.ok(['CYNTHIA_BW', 'CYNTHIA_DP'].includes(BgmPlayer.currentKey));
assert.equal(BgmPlayer.isPlaying(), true);
assert.equal(BgmPlayer.getState().currentTrack.volume, 0.55);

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
assert.equal(BgmPlayer.currentAudio.volume, 0, 'pause fades volume to zero');
assert.equal(BgmPlayer.currentAudio.paused, true);
BgmPlayer.togglePause();
assert.equal(BgmPlayer.isPlaying(), true);
assert.equal(BgmPlayer.currentAudio.volume, 0.55, 'resume fades volume back to the track level');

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

// With requestAnimationFrame available, pause fades out before pausing and resume fades back in.
{
    const frames = [];
    let fakeNow = 1000;
    const fadeSandbox = {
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
        dispatchEvent() {},
        requestAnimationFrame(callback) {
            frames.push(callback);
            return frames.length;
        },
        Date: { now: () => fakeNow }
    };
    fadeSandbox.window = fadeSandbox;
    vm.createContext(fadeSandbox);
    vm.runInContext(code, fadeSandbox);
    const player = fadeSandbox.BgmPlayer;
    player.play('TIER_1', true, 0, { force: true });
    const audio = player.currentAudio;
    assert.equal(audio.volume, 0.55, 'play without fade duration sets target volume immediately');

    player.pause(300);
    assert.equal(player.isPlaying(), false, 'pause state flips immediately while fading out');
    assert.equal(audio.paused, false, 'audio keeps playing during fade-out');
    assert.ok(frames.length > 0, 'pause schedules a fade-out frame');
    fakeNow += 150;
    frames.shift()();
    assert.ok(Math.abs(audio.volume - 0.275) < 0.001, 'pause fades volume partway');
    assert.equal(audio.paused, false, 'audio pauses only after fade-out completes');
    fakeNow += 150;
    frames.shift()();
    assert.equal(audio.volume, 0, 'pause reaches zero volume');
    assert.equal(audio.paused, true, 'audio pauses after fade-out');

    player.togglePause();
    assert.equal(player.isPlaying(), true, 'resume state flips immediately');
    assert.equal(audio.paused, false, 'audio starts playing for fade-in');
    assert.ok(frames.length > 0, 'resume schedules a fade-in frame');
    fakeNow += 175;
    frames.shift()();
    assert.ok(Math.abs(audio.volume - 0.275) < 0.001, 'resume fades volume partway');
    fakeNow += 175;
    frames.shift()();
    assert.equal(audio.volume, 0.55, 'resume reaches target volume');
}

console.log('[PASS] bgm-playlist-test passed');
