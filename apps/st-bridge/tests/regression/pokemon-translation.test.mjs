import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';
import { ST_BRIDGE_ROOT } from '../helpers/load-pack-runtime.mjs';

async function loadTranslationsAndDex() {
  const [translationsSource, pokedexSource] = await Promise.all([
    readFile(path.resolve(ST_BRIDGE_ROOT, '../shared/translations.js'), 'utf8'),
    readFile(path.resolve(ST_BRIDGE_ROOT, '../shared/pokedex-data.js'), 'utf8')
  ]);
  const sandbox = { console };
  vm.createContext(sandbox);
  vm.runInContext(translationsSource, sandbox, { filename: 'translations.js' });
  vm.runInContext(pokedexSource, sandbox, { filename: 'pokedex-data.js' });
  return sandbox;
}

test('every official Pokedex species has a Chinese encounter name', async () => {
  const sandbox = await loadTranslationsAndDex();
  const missing = [];
  for (const [id, entry] of Object.entries(sandbox.POKEDEX)) {
    if (!entry || !entry.name || !(entry.num > 0)) continue;
    const translated = sandbox.Locale.pokemon(entry.name);
    if (translated === entry.name || translated === entry.name.replace(/-/g, ' ')) {
      missing.push(`${id}:${entry.name}`);
    }
  }
  assert.deepEqual(missing, [], 'official species should resolve to Chinese names');
  assert.equal(sandbox.Locale.pokemon('nymble'), '豆蟋蟀');
  assert.equal(sandbox.Locale.pokemon('lokix'), '烈腿蝗');
  assert.equal(sandbox.Locale.pokemon('tarountula'), '团珠蛛');
  assert.equal(sandbox.Locale.pokemon('spidops'), '操陷蛛');
  assert.equal(sandbox.Locale.pokemon('kubfu'), '熊徒弟');
  assert.equal(sandbox.Locale.pokemon('calyrexice'), '蕾冠王-骑白马的样子');
});
