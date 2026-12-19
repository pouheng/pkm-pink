import assert from 'node:assert/strict';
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

test('relocation helper leaves prompt unchanged when destination grid has no spawn data', async () => {
  const helper = await loadHelper();
  const prompt = '【位置移动】玩家移动到了 [-13, 6]。';
  assert.equal(helper.mergeDestinationPokemonSection(prompt, { world: { pokemonSpawns: {} } }, { x: -13, y: 6 }), prompt);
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
