import assert from 'node:assert/strict';
import { test } from 'node:test';

if (!globalThis.window) globalThis.window = globalThis;
const { calcStats } = await import(new URL('../../../battle-sim/engine/battle-engine.js', import.meta.url).href);

const BASE_STATS = { hp: 100, atk: 100, def: 100, spa: 100, spd: 100, spe: 100 };
const PERFECT_IVS = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
const ZERO_EVS = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };

test('calcStats prioritizes six-stat evs and applies 252 EV correctly', () => {
  const hpBuild = calcStats(BASE_STATS, 50, {
    ivs: PERFECT_IVS,
    evs: { ...ZERO_EVS, hp: 252 },
    ev_level: 0,
    nature: 'Adamant'
  });
  assert.deepEqual(hpBuild, { hp: 207, atk: 132, def: 120, spa: 108, spd: 120, spe: 120 });

  const spaBuild = calcStats(BASE_STATS, 50, {
    ivs: PERFECT_IVS,
    evs: { ...ZERO_EVS, spa: 252 },
    ev_level: 252,
    nature: 'Modest'
  });
  assert.equal(spaBuild.hp, 175);
  assert.equal(spaBuild.atk, 108, 'Modest lowers Attack');
  assert.equal(spaBuild.spa, 167, 'Modest raises Special Attack with 252 EV');
  assert.equal(spaBuild.def, 120);
  assert.equal(spaBuild.spd, 120);
  assert.equal(spaBuild.spe, 120);
});

test('calcStats supports all legacy ev_level formats when evs is absent', () => {
  const numericLegacy = calcStats(BASE_STATS, 50, {
    ivs: PERFECT_IVS,
    ev_level: 100,
    nature: 'Hardy'
  });
  const numericTable = calcStats(BASE_STATS, 50, {
    ivs: PERFECT_IVS,
    evs: { hp: 100, atk: 100, def: 100, spa: 100, spd: 100, spe: 100 },
    nature: 'Hardy'
  });
  assert.deepEqual(numericLegacy, numericTable);

  const arrayTable = calcStats(BASE_STATS, 50, {
    ivs: PERFECT_IVS,
    ev_level: [252, 0, 4, 100, 0, 6],
    nature: 'Hardy'
  });
  const objectTable = calcStats(BASE_STATS, 50, {
    ivs: PERFECT_IVS,
    evs: { hp: 252, atk: 0, def: 4, spa: 100, spd: 0, spe: 6 },
    nature: 'Hardy'
  });
  assert.deepEqual(arrayTable, objectTable);
  assert.ok(arrayTable.hp > numericLegacy.hp);
  assert.ok(arrayTable.atk < numericLegacy.atk);
  assert.equal(arrayTable.def, 121, '4 DEF EV adds one stat point at level 50');
});

test('calcStats treats IV 0 as a real value instead of falling back to 31', () => {
  const zeroIvs = calcStats(BASE_STATS, 50, {
    ivs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    evs: ZERO_EVS,
    ev_level: 0
  });
  const perfectIvs = calcStats(BASE_STATS, 50, {
    ivs: PERFECT_IVS,
    evs: ZERO_EVS,
    ev_level: 0
  });
  assert.deepEqual(zeroIvs, { hp: 160, atk: 105, def: 105, spa: 105, spd: 105, spe: 105 });
  assert.deepEqual(perfectIvs, { hp: 175, atk: 120, def: 120, spa: 120, spd: 120, spe: 120 });

  const partialIvs = calcStats(BASE_STATS, 50, {
    ivs: { hp: 0 },
    evs: ZERO_EVS,
    ev_level: 0
  });
  assert.equal(partialIvs.hp, 160);
  assert.equal(partialIvs.atk, 120, 'missing IV entries still fall back to 31');
});

test('calcStats keeps the legacy (base, level, iv, ev) call signature working', () => {
  const legacy = calcStats(BASE_STATS, 50, 31, 252);
  assert.equal(legacy.hp, 207);
  assert.equal(legacy.atk, 152);
  assert.equal(legacy.def, 152);
  assert.equal(legacy.spa, 152);
  assert.equal(legacy.spd, 152);
  assert.equal(legacy.spe, 152);
});
