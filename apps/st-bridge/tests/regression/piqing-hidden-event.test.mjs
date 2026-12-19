import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';
import {
  ST_BRIDGE_ROOT,
  clone,
  createRuntimeSandbox,
  loadCommonRuntime,
  runScript
} from '../helpers/load-pack-runtime.mjs';

async function loadPiqingData() {
  const file = path.resolve(ST_BRIDGE_ROOT, 'packs/pkm-main/data/piqing.mvuz.js');
  const source = await readFile(file, 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(source, sandbox, { filename: 'piqing.mvuz.js' });
  return sandbox.PKM_PIQING_DATA;
}

async function createBattleFrontend(state) {
  const context = createRuntimeSandbox({ messages: [{ message_id: 1, message: '' }] });
  await loadCommonRuntime(context, 'main');
  await runScript(context, 'packs/pkm-main/data/piqing.mvuz.js');
  await runScript(context, 'packs/pkm-common/battle-frontend.mvuz.js');
  const ctx = context.PKMCommonRuntime.createPackContext({
    product: 'main',
    pluginName: '[Piqing Hidden Event Test]',
    version: 'test',
    schemaRuntimeName: 'PKMMainSchemaRuntime',
    pokemonMode: 'avs'
  });
  const stateService = {
    async loadState() {
      return clone(state, {});
    }
  };
  return context.PKMCommonRuntime.createBattleFrontend(ctx, stateService, {});
}

test('Piqing hidden event data defines the double battle team and narrative-only reward', async () => {
  const data = await loadPiqingData();
  assert.ok(data);
  assert.equal(data.id, 'piqing');
  assert.equal(data.name_cn, '皮慶');
  assert.equal(data.location.displayX, -22);
  assert.equal(data.location.displayY, 22);
  assert.equal(data.location.gx, 4);
  assert.equal(data.location.gy, 4);
  assert.equal(data.bgm, 'PIQING_ELEGANT_ILLUSION');
  assert.equal(data.bgmTitle, '決戰，優雅的幻覺！');

  const battle = data.battle;
  assert.equal(battle.battle_type, 'double');
  assert.equal(battle.difficulty, 'expert');
  assert.equal(battle.tier, 3, 'default Piqing battle is Tier 3');
  const entrant = battle.p2.entrants[0];
  assert.equal(entrant.name, '皮慶');
  assert.equal(entrant.id, 'piqing');
  assert.equal(entrant.tier, 3);
  assert.equal(entrant.bgm, 'PIQING_ELEGANT_ILLUSION');
  assert.equal(entrant.party.length, 6);
  assert.equal(entrant.party.map((p) => p.name).join(','), 'Excadrill,Tyranitar,Zoroark,Gyarados,Gardevoir,Corviknight');

  const tier3Party = data.tiers[3].party;
  const tier4Party = data.tiers[4].party;
  assert.equal(tier3Party.length, 6);
  assert.equal(tier4Party.length, 6);
  assert.equal(data.tiers[3].level, 75);
  assert.equal(data.tiers[4].level, 95);
  assert.ok(tier3Party.every((p) => p.lv === 75), 'Tier 3 team is Lv.75');
  assert.ok(tier4Party.every((p) => p.lv === 95), 'Tier 4 team is near max Lv.95');
  assert.equal(tier3Party.map((p) => p.name).join(','), tier4Party.map((p) => p.name).join(','));
  assert.equal(data.battles[3].tier, 3);
  assert.equal(data.battles[4].tier, 4);
  assert.equal(data.battles[4].p2.tier, 4);
  assert.equal(data.battles[4].p2.entrants[0].tier, 4);

  const zoroark = entrant.party.find((p) => p.name === 'Zoroark');
  assert.equal(zoroark.shiny, true);
  assert.equal(zoroark.ability, 'Illusion');
  assert.equal(zoroark.isAce, undefined, 'Zoroark is not the ace');
  assert.equal(tier3Party.filter((p) => p.isAce === true).map((p) => p.name).join(','), 'Gardevoir', 'only Mega Gardevoir is marked ace');
  assert.equal(tier4Party.filter((p) => p.isAce === true).map((p) => p.name).join(','), 'Gardevoir', 'Tier 4 keeps the same ace');
  assert.equal(data.battle.p2.lines.ace, '……去吧，沙奈朵。展現優雅的幻覺——Mega 進化吧。');
  const gardevoir = entrant.party.find((p) => p.name === 'Gardevoir');
  assert.equal(gardevoir.mechanic, 'mega');
  assert.equal(gardevoir.isAce, true, 'Gardevoir is Piqing ace');
  assert.equal(gardevoir.item, 'Gardevoirite');
  assert.equal(entrant.party.filter((p) => p.mechanic === 'mega').length, 1);
  for (const pokemon of [...entrant.party, ...tier4Party]) {
    assert.equal(pokemon.moves.length, 4);
  }

  assert.equal(data.rewardPokemon, undefined, 'reward must be handled by AI narrative, not automatic data');
  assert.equal(data.rewardMarker, undefined, 'no automatic reward marker');
});

test('Piqing battle JSON keeps double format, illusion shiny, Mega Gardevoir and theme music', async () => {
  const data = await loadPiqingData();
  const battleFrontend = await createBattleFrontend({
    settings: {},
    player: { name: 'Tester', unlocks: {}, proficiency: 0, bonds: {} },
    party: {
      slots: [
        {
          slot: 1,
          name: 'Pikachu',
          species: 'Pikachu',
          lv: 75,
          quality: 'high',
          gender: 'M',
          ability: 'Static',
          moves: ['Thunderbolt', 'Quick Attack', 'Iron Tail', 'Protect'],
          stats_meta: { ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }, ev_level: 0 }
        }
      ]
    },
    box: { boxes: [{ id: 'box_01', name: 'Box 1', slots: [] }], indexes: {} },
    world: {},
    npcs: { records: {} }
  });

  const battleJson = await battleFrontend.buildBattleJson(clone(data.battle, {}));
  assert.equal(battleJson.battle_type, 'double');
  assert.equal(battleJson.enemy.name, '皮慶');
  assert.equal(battleJson.enemy.id, 'piqing');
  assert.equal(battleJson.enemy.bgm, 'PIQING_ELEGANT_ILLUSION');
  assert.equal(battleJson.enemy.tier, 3);
  assert.ok(battleJson.party.every((p) => p.lv === 75));
  assert.equal(battleJson.party.length, 6);
  assert.equal(battleJson.party[2].name, 'Zoroark');
  assert.equal(battleJson.party[2].shiny, true);
  assert.equal(battleJson.party[2].isAce, false, 'Zoroark is not ace after frontend normalization');
  assert.equal(battleJson.party[4].name, 'Gardevoir');
  assert.equal(battleJson.party[4].isAce, true, 'frontend preserves ace marker');
  assert.equal(battleJson.party.filter((p) => p.isAce === true).map((p) => p.name).join(','), 'Gardevoir', 'frontend keeps exactly one enemy ace');
  assert.equal(battleJson.party[4].mechanic, 'mega');
  assert.equal(battleJson.enemy.unlocks.enable_mega, true);
  assert.equal(battleJson.player.name, 'Tester');

  const tier4Json = await battleFrontend.buildBattleJson(clone(data.battles[4], {}));
  assert.equal(tier4Json.enemy.id, 'piqing');
  assert.equal(tier4Json.enemy.bgm, 'PIQING_ELEGANT_ILLUSION');
  assert.equal(tier4Json.enemy.tier, 4);
  assert.ok(tier4Json.party.every((p) => p.lv === 95), 'Tier 4 team keeps near max level');
  assert.equal(tier4Json.party.length, 6);
  assert.equal(tier4Json.party[4].mechanic, 'mega');
  assert.equal(tier4Json.enemy.unlocks.enable_mega, true);
});

test('Piqing frontend restores Mega Gardevoir ace and preset ace line when AI omits them', async () => {
  const data = await loadPiqingData();
  const battleFrontend = await createBattleFrontend({
    settings: {},
    player: { name: 'Tester', unlocks: {}, proficiency: 0, bonds: {} },
    party: {
      slots: [{
        slot: 1,
        name: 'Pikachu',
        species: 'Pikachu',
        lv: 75,
        quality: 'high',
        gender: 'M',
        ability: 'Static',
        moves: ['Thunderbolt', 'Quick Attack', 'Iron Tail', 'Protect'],
        stats_meta: { ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }, ev_level: 0 }
      }]
    },
    box: { boxes: [{ id: 'box_01', name: 'Box 1', slots: [] }], indexes: {} },
    world: {},
    npcs: { records: {} }
  });
  const aiBattle = clone(data.battle, {});
  delete aiBattle.p2.lines.ace;
  aiBattle.p2.lines.start = 'AI 自訂開場';
  for (const pokemon of aiBattle.p2.entrants[0].party) delete pokemon.isAce;
  const battleJson = await battleFrontend.buildBattleJson(aiBattle);
  assert.equal(battleJson.enemy.lines.start, 'AI 自訂開場', 'AI custom line kept');
  assert.equal(battleJson.enemy.lines.ace, data.battle.p2.lines.ace, 'missing ace line filled from Piqing preset');
  assert.equal(battleJson.party.filter((p) => p.isAce === true).map((p) => p.name).join(','), 'Gardevoir', 'missing enemy ace restored to Mega Gardevoir');
});

test('Piqing is gated behind the exact northwest map tile and hidden NPC record', async () => {
  const mapData = JSON.parse(await readFile(path.resolve(ST_BRIDGE_ROOT, '../dashboard-main/map/data/mapdata.json'), 'utf8'));
  const level = mapData.levels[0];
  assert.ok(level.pxWid >= 52 * 16 && level.pxHei >= 52 * 16);
  // (4,4) is a real far-northwest land tile (Rocky_Mountain), not a facility or route.
  const surfaceLayer = level.layerInstances.find((layer) => layer.__identifier === 'Surface');
  assert.equal(surfaceLayer.intGridCsv[4 * 52 + 4], 26);

  const mainSchema = await readFile(path.resolve(ST_BRIDGE_ROOT, 'packs/pkm-main/pkm-main-schema.js'), 'utf8');
  const defaultRecords = mainSchema.slice(mainSchema.indexOf('const DEFAULT_NPC_RECORDS'), mainSchema.indexOf('};', mainSchema.indexOf('const DEFAULT_NPC_RECORDS')));
  assert.ok(!/piqing/i.test(defaultRecords), 'piqing must not be in the default NPC records');
  for (const variant of ['v-mian', 'v-universal']) {
    const initvar = await readFile(path.resolve(ST_BRIDGE_ROOT, `../../ST/${variant}/init/initvar.txt`), 'utf8');
    assert.ok(!/piqing|皮慶|皮庆/i.test(initvar), `${variant} initvar must not preload piqing`);
  }

  const npcData = await readFile(path.resolve(ST_BRIDGE_ROOT, 'packs/pkm-main/data/npc-data.mvuz.js'), 'utf8');
  assert.match(npcData, /'piqing':\s*\[/);
  const piqingAddon = npcData.slice(npcData.indexOf('piqing: {', npcData.indexOf('const NPC_ADDON_DATA')));
  assert.ok(piqingAddon.length > 0);
  const addonBlock = piqingAddon.slice(0, piqingAddon.indexOf('love_thresholds'));
  assert.ok(!/^\s*zone_affinity\s*:/m.test(addonBlock), 'piqing must not join zone NPC lists');

  const manifest = JSON.parse(await readFile(path.resolve(ST_BRIDGE_ROOT, 'manifest.json'), 'utf8'));
  const mainScripts = manifest.packs['pkm-main'].scripts.map((script) => script.url);
  const dataIndex = mainScripts.indexOf('./packs/pkm-main/data/piqing.mvuz.js');
  const pluginIndex = mainScripts.indexOf('./packs/pkm-main/pkm-tavern-plugin.mvuz.js');
  assert.ok(dataIndex >= 0 && dataIndex < pluginIndex);

  const game = await readFile(path.resolve(ST_BRIDGE_ROOT, '../dashboard-main/map/game.js'), 'utf8');
  assert.match(game, /window\.PKM_HIDDEN_MAP_EVENTS/);
  assert.match(game, /displayX:\s*-22,\s*displayY:\s*22/);
  assert.match(game, /window\.getHiddenMapEventAt = function/);
  assert.match(game, /hiddenEvent:\s*hiddenEvent \? hiddenEvent\.id : undefined/);

  const tactical = await readFile(path.resolve(ST_BRIDGE_ROOT, '../dashboard-main/map/tacticalView.js'), 'utf8');
  assert.match(tactical, /window\.getHiddenMapEventAt\(toInfo\)/);
  assert.match(tactical, /hiddenEvent:\s*hiddenEvent && hiddenEvent\.id/);

  const app = await readFile(path.resolve(ST_BRIDGE_ROOT, '../dashboard-main/app.js'), 'utf8');
  assert.match(app, /data\?\.hiddenEvent === 'piqing'/);
  assert.match(app, /function buildPiqingEncounterPrompt\(/);
  assert.match(app, /const triggerText = buildPiqingEncounterPrompt\(location\)/);
  assert.match(app, /const promptText = \[relocationPrompt, triggerText\]\.filter\(Boolean\)\.join\('\\n\\n'\)/);
  assert.match(app, /postTavernInput\(promptText, \{ source \}\)/);
  assert.ok(!app.includes("event.piqingEncounter"), 'arrival must only inject encounter keyword');
  assert.ok(!app.includes('postTavernInput(buildPiqingEncounterPrompt(location), { source })'), 'hidden encounter must append keyword to relocation prompt instead of replacing it');
  assert.match(app, /崖邊似乎有人在這裡等待已久/);
  assert.ok(!app.includes('Zoroark 索羅亞克'), 'full encounter outline must not be injected as visible prompt');
  assert.ok(!app.includes('對戰主題曲'), 'theme song line removed from injected prompt');
  assert.ok(!app.includes('此遭遇只在這個點位出現'), 'redundant location restriction removed');
  assert.match(app, /LocalTrainerSprites[\s\S]*piqing/);

  const worldbook = JSON.parse(await readFile(
    path.resolve(ST_BRIDGE_ROOT, '../../ST/worldbook/piqing-hidden-encounter.json'),
    'utf8'
  ));
  assert.deepEqual(worldbook.keys, ['崖邊似乎有人在這裡等待已久', '皮慶', '皮庆'], 'keyword trigger remains reusable after encounter');
  assert.equal(worldbook.constant, false);
  assert.equal(worldbook.extensions.exclude_recursion, true);
  assert.equal(worldbook.extensions.prevent_recursion, true);
  assert.ok(worldbook.content.includes('崖邊似乎有人在這裡等待已久'));
  assert.ok(!worldbook.content.includes('平時空無一人'));
  assert.ok(!worldbook.content.includes('對戰主題曲'));
  assert.ok(!worldbook.content.includes('PIQING_ELEGANT_ILLUSION'));
  assert.ok(!worldbook.content.includes('此遭遇只在這個點位出現'));
  assert.match(worldbook.content, /battle_type 必須是 "double"/);
  assert.match(worldbook.content, /p2 訓練家：name「皮慶」、id「piqing」、type「trainer」、difficulty「expert」、tier 3 或 4/);
  assert.match(worldbook.content, /Tier 3 全隊 Lv\.75/);
  assert.match(worldbook.content, /Tier 4（最高 Tier）全隊 Lv\.95/);
  assert.match(worldbook.content, /Zoroark 索羅亞克（perfect、shiny:true/);
  assert.match(worldbook.content, /Gardevoir 沙奈朵（perfect、isAce:true、mechanic "mega"/);
  assert.match(worldbook.content, /王牌：只有 Gardevoir（Mega 沙奈朵）標記 isAce:true/);
  assert.match(worldbook.content, /p2 lines：start/);
  assert.match(worldbook.content, /ace「……去吧，沙奈朵/);
  assert.match(worldbook.content, /shiny:true/);
  assert.match(worldbook.content, /mechanic "mega"/);
  assert.match(worldbook.content, /玩家尚未選擇對戰時，不要自行輸出 <PKM_BATTLE>/);
});

test('Piqing runtime is encounter-only and leaves battle, reward and affection to AI narrative', async () => {
  const plugin = await readFile(path.resolve(ST_BRIDGE_ROOT, 'packs/pkm-main/pkm-tavern-plugin.mvuz.js'), 'utf8');
  assert.ok(!plugin.includes("'event.piqingEncounter'"), 'map arrival must not trigger battle through plugin action');
  assert.ok(!plugin.includes("'event.piqingReward'"), 'no automatic reward action');
  assert.ok(!plugin.includes('ensurePiqingRecord'), 'no automatic affinity or NPC record mutation');

  const bootstrap = await readFile(path.resolve(ST_BRIDGE_ROOT, 'packs/pkm-common/bootstrap.mvuz.js'), 'utf8');
  assert.match(bootstrap, /async triggerBattle\(aiBattleData\)/);
  assert.match(bootstrap, /createChatMessages/);

  const host = await readFile(path.resolve(ST_BRIDGE_ROOT, 'packs/pkm-common/dashboard-host.mvuz.js'), 'utf8');
  assert.ok(!host.includes('PKM_HIDDEN_REWARD'), 'no automatic hidden reward bridge');
  assert.ok(!host.includes('event.piqingReward'), 'no automatic reward action dispatch');

  const logFilter = await readFile(path.resolve(ST_BRIDGE_ROOT, '../battle-sim/systems/log-filter.js'), 'utf8');
  assert.ok(!logFilter.includes('maybeSendPiqingReward'), 'battle log must not auto-send rewards');

  const battleIndex = await readFile(path.resolve(ST_BRIDGE_ROOT, '../battle-sim/index.js'), 'utf8');
  assert.match(battleIndex, /隐藏彩蛋剧情提示/);
  assert.match(battleIndex, /<UpdateVariable>/);
  assert.match(battleIndex, /皮慶的謝禮/);
  assert.match(battleIndex, /stats_meta\.ivs 六項全 31/);
  assert.match(battleIndex, /不要無故硬設固定數值/);
  assert.ok(!battleIndex.includes('maybeSendPiqingReward'), 'battle end must not auto-grant');

  for (const file of ['ST/regex/BATTLE.html', 'ST/regex/local/BATTLE.local.html']) {
    const wrapper = await readFile(path.resolve(ST_BRIDGE_ROOT, '../..', file), 'utf8');
    assert.ok(!wrapper.includes('PKM_HIDDEN_REWARD'), 'wrapper needs no automatic reward forwarding');
  }

  const bgm = await readFile(path.resolve(ST_BRIDGE_ROOT, '../battle-sim/systems/bgm-system.js'), 'utf8');
  assert.match(bgm, /PIQING_ELEGANT_ILLUSION/);
  assert.match(bgm, /決戰，優雅的幻覺！/);
  await access(path.resolve(ST_BRIDGE_ROOT, '../battle-sim/data/bgm/opp_piqing_elegant_illusion.mp3'));
  await access(path.resolve(ST_BRIDGE_ROOT, '../battle-sim/data/avatar/piqing.png'));
  await access(path.resolve(ST_BRIDGE_ROOT, '../shared/avatars/piqing.png'));
});
