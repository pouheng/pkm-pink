import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';
import { ST_BRIDGE_ROOT } from '../helpers/load-pack-runtime.mjs';

async function loadHelper() {
  const source = await readFile(path.resolve(ST_BRIDGE_ROOT, '../shared/dashboard/map-relocation-pokemon.js'), 'utf8');
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename: 'map-relocation-pokemon.js' });
  return sandbox.PKMMapRelocationPokemon;
}

test('world map relocation prompt includes destination spawns after environment refresh', async () => {
  const helper = await loadHelper();
  const state = {
    world: {
      location: { x: -13, y: 6 },
      pokemonSpawns: {
        '13_20': {
          p1: { id: 'nymble', level: 12, rarity: 'common' },
          p2: { id: 'kangaskhan', level: 14, rarity: 'rare' },
          p3: { id: 'houndour', level: 17, rarity: 'uncommon' }
        }
      }
    }
  };
  const prompt = [
    '[System Event: Map relocation confirmed]',
    '',
    '【位置移动】玩家从 [-21, -1] 移动到了 [-13, 6]。',
    '',
    '【环境变化】',
    '★ 生态区变更: 从「Savanna Outlands」进入「Scorched Dunes」'
  ].join('\n');
  const merged = helper.mergeDestinationPokemonSection(prompt, state, { x: -13, y: 6 });
  assert.ok(merged.includes('【目标区域宝可梦】'));
  assert.ok(merged.includes('  • nymble Lv.12 (common)'));
  assert.ok(merged.includes('  • kangaskhan Lv.14 (rare)'));
  assert.ok(merged.includes('  • houndour Lv.17 (uncommon)'));
});

test('destination section is replaced instead of duplicated when prompt preview already had spawns', async () => {
  const helper = await loadHelper();
  const state = {
    world: {
      pokemonSpawns: {
        '13_20': {
          p1: { id: 'nymble', level: 12, rarity: 'common' }
        }
      }
    }
  };
  const oldPrompt = [
    '【位置移动】玩家移动到了 [-13, 6]。',
    '',
    '【目标区域宝可梦】',
    '  • oldmon Lv.1 (common)'
  ].join('\n');
  const merged = helper.mergeDestinationPokemonSection(oldPrompt, state, { x: -13, y: 6 });
  assert.equal((merged.match(/【目标区域宝可梦】/g) || []).length, 1);
  assert.ok(!merged.includes('oldmon'));
  assert.ok(merged.includes('nymble Lv.12 (common)'));
});

test('dashboard relocation prompts keep UpdateVariable allowed in later turns', async () => {
  const sources = await Promise.all([
    readFile(path.resolve(ST_BRIDGE_ROOT, '../dashboard-main/map/game.js'), 'utf8'),
    readFile(path.resolve(ST_BRIDGE_ROOT, '../dashboard-main/map/tacticalView.js'), 'utf8'),
    readFile(path.resolve(ST_BRIDGE_ROOT, '../shared/dashboard/ui-common.js'), 'utf8')
  ]);
  for (const source of sources) {
    assert.ok(!source.includes('Do not output any variable update block'), 'prompts must not forbid variable updates');
    assert.ok(!source.includes('Variables have already been updated in the current message MVU state'), 'stale update guard wording removed');
    assert.match(source, /Follow the normal reply rule and include <UpdateVariable>/, 'prompts explicitly keep normal UpdateVariable rule');
  }
  assert.equal((sources[0].match(/Follow the normal reply rule and include <UpdateVariable>/g) || []).length, 2, 'both journey and relocation prompts updated');
});

test('relocation helper leaves prompt unchanged when destination grid has no spawn data', async () => {
  const helper = await loadHelper();
  const prompt = '【位置移动】玩家移动到了 [-13, 6]。';
  assert.equal(helper.mergeDestinationPokemonSection(prompt, { world: { pokemonSpawns: {} } }, { x: -13, y: 6 }), prompt);
});

test('long-distance relocation refresh returns fresh destination spawns even with a stale stateChanged snapshot', async () => {
  const repoRoot = path.resolve(ST_BRIDGE_ROOT, '../..');
  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    Date,
    Math,
    JSON,
    Promise,
    URL,
    URLSearchParams,
    document: {
      head: { appendChild() {} },
      querySelectorAll() { return []; },
      createElement() { return {}; }
    },
    location: { href: 'http://localhost/' },
    fetch: async (url) => {
      const match = String(url).match(/map\/data\/([^?]+)/);
      if (!match) throw new Error(`unexpected fetch ${url}`);
      const text = await readFile(path.join(repoRoot, 'apps/dashboard-main/map/data', match[1]), 'utf8');
      return {
        ok: true,
        status: 200,
        json: async () => JSON.parse(text),
        text: async () => text
      };
    }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  sandbox.parent = sandbox;
  sandbox.top = sandbox;
  const context = vm.createContext(sandbox);
  const requireText = (relativePath) => readFileSync(path.join(repoRoot, relativePath), 'utf8');
  const run = (relativePath) => vm.runInContext(
    requireText(relativePath),
    context,
    { filename: relativePath }
  );
  const u = {
    isObject: (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value),
    clone: (value, fallback) => {
      try { return JSON.parse(JSON.stringify(value)); } catch { return fallback ?? null; }
    },
    normalizeString: (value, fallback = '') => typeof value === 'string' ? value.trim() : fallback,
    wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms))
  };

  run('apps/st-bridge/packs/pkm-common/scheduler.mvuz.js');
  run('apps/dashboard-main/map/data/pkmdata.js');
  for (const moduleName of ['shared', 'weather', 'spawns', 'phenomenon', 'location-context', 'events']) {
    run(`apps/st-bridge/packs/pkm-main/map/${moduleName}.mvuz.js`);
  }

  let state = {
    world: {
      location: { x: 1, y: 1, region: 'Region_Zenith' },
      time: { day: 3, period: 'morning' },
      weatherGrid: {},
      pokemonSpawns: {},
      phenomenon: { active_type: 'clear', active_region: 'none' }
    }
  };
  const stateService = {
    async loadState() { return u.clone(state); },
    makeMessageFloorKey(id) { return `message:${id}`; }
  };
  const actionsApi = {
    async dispatchAction(action, payload) {
      if (action !== 'world.refreshMapEnvironment') throw new Error(`unexpected action ${action}`);
      const next = u.clone(state);
      if (payload.location) next.world.location = { ...(next.world.location || {}), ...payload.location };
      if (payload.phenomenon) next.world.phenomenon = payload.phenomenon;
      if (payload.weatherGrid) next.world.weatherGrid = { ...(next.world.weatherGrid || {}), ...payload.weatherGrid };
      if (payload.pokemonSpawns) next.world.pokemonSpawns = { ...(next.world.pokemonSpawns || {}), ...payload.pokemonSpawns };
      state = next;
      return u.clone(state);
    }
  };
  const mapRuntime = context.PKMMainPluginRuntime.createMapRuntime(
    { ROOT: sandbox, PLUGIN_NAME: '[test]', PRODUCT: 'main', util: u },
    stateService,
    actionsApi
  );

  await mapRuntime.refreshEnvironment({ reason: 'init', inject: false });
  // Simulate the dashboard's world.updateLocation write: persisted state moves,
  // while an event listener captured the snapshot before spawns exist.
  state.world.location = { x: 16, y: 15, region: 'Region_Shadow' };
  const staleSnapshot = u.clone(state);
  const first = mapRuntime.refreshEnvironment({ reason: 'mapJourney', inject: false });
  const second = mapRuntime.refreshEnvironment({ state: staleSnapshot, reason: 'stateChanged', inject: false });
  const [firstResult, secondResult] = await Promise.all([first, second]);

  assert.equal(firstResult.ok, true);
  assert.ok(firstResult.state?.world?.pokemonSpawns?.['41_11'], 'first refresh result must expose destination spawns');
  assert.ok(secondResult.state?.world?.pokemonSpawns?.['41_11'], 'coalesced refresh must not return stale spawn-less state');
  assert.ok(state.world.pokemonSpawns['41_11'], 'destination spawns must be persisted in MVU state');

  const eventsSource = await readFile(path.join(ST_BRIDGE_ROOT, 'packs/pkm-main/map/events.mvuz.js'), 'utf8');
  assert.match(eventsSource, /loadStateForMap\(\{ \.\.\.refreshOptions, state: undefined \}\)/);
  assert.doesNotMatch(eventsSource, /scheduleRefresh\('stateChanged',\s*\{\s*state,/);
});

test('dashboard applies fresh relocation spawns after environment update', async () => {
  const app = await readFile(path.resolve(ST_BRIDGE_ROOT, '../dashboard-main/app.js'), 'utf8');
  assert.match(app, /environmentResult = await requestMapEnvironmentUpdate\(/);
  assert.match(app, /PKMMapRelocationPokemon\.mergeDestinationPokemonSection\(inputText, environmentResult\.state, location\)/);
  assert.match(app, /postTavernInput\(promptText, \{ source \}\)/);

  const html = await readFile(path.resolve(ST_BRIDGE_ROOT, '../dashboard-main/index.html'), 'utf8');
  const helperIndex = html.indexOf('map-relocation-pokemon.js');
  const appIndex = html.indexOf('app.js?v=');
  assert.ok(helperIndex >= 0, 'dashboard loads relocation helper');
  assert.ok(appIndex > helperIndex, 'relocation helper loads before app.js');
});
