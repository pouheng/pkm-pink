import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';
import {
  ST_BRIDGE_ROOT,
  clone,
  createRuntimeSandbox,
  loadCommonRuntime,
  loadCore,
  loadSchema
} from '../helpers/load-pack-runtime.mjs';

const STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

function schemaRuntimeName(product) {
  return product === 'universal' ? 'PKMUniversalSchemaRuntime' : 'PKMMainSchemaRuntime';
}

function pokemonMode(product) {
  return product === 'universal' ? 'bonds' : 'avs';
}

function makePokemon(name, index = 1, extra = {}) {
  const base = {
    slot: index,
    name,
    species: name,
    lv: 20 + index,
    gender: 'M',
    quality: 'medium',
    nature: 'Adamant',
    ability: 'Overgrow',
    item: null,
    moves: ['Tackle', 'Growl', null, null],
    stats_meta: {
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      ev_level: 0,
      evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }
    }
  };
  const merged = { ...base, ...extra };
  if (extra.stats_meta) {
    merged.stats_meta = {
      ...base.stats_meta,
      ...extra.stats_meta
    };
    if (extra.stats_meta.ivs) merged.stats_meta.ivs = { ...base.stats_meta.ivs, ...extra.stats_meta.ivs };
    if (extra.stats_meta.evs) merged.stats_meta.evs = { ...base.stats_meta.evs, ...extra.stats_meta.evs };
  }
  return merged;
}

function createMemoryStateService(ctx, initialState) {
  let state = clone(initialState, {});
  return {
    getState() {
      return clone(state, {});
    },
    async loadState() {
      return clone(state, {});
    },
    async saveState(nextState) {
      state = clone(nextState, {});
      return clone(state, {});
    },
    async patchState(patcher) {
      const draft = clone(state, {});
      const result = await patcher(draft);
      state = clone(result || draft, {});
      return clone(state, {});
    }
  };
}

async function createMainActionRuntime(initialInput) {
  const context = createRuntimeSandbox();
  const { common } = await loadCommonRuntime(context, 'main');
  const ctx = common.createPackContext({
    product: 'main',
    schemaRuntimeName: schemaRuntimeName('main'),
    pokemonMode: pokemonMode('main')
  });
  const initial = ctx.util.normalizePkmState(initialInput);
  const stateService = createMemoryStateService(ctx, initial);
  const actions = common.createActionsApi(ctx, stateService);
  return { context, actions, stateService, initial };
}

function sumEvs(evs) {
  return STAT_KEYS.reduce((sum, key) => sum + (Number(evs[key]) || 0), 0);
}

function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

test('normalizeEvs handles objects, arrays, legacy values and enforces 252/510 caps', async () => {
  const context = createRuntimeSandbox();
  const core = await loadCore(context);

  assert.deepEqual(plain(core.normalizeEvs(undefined)), { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 });
  assert.deepEqual(plain(core.normalizeEvs(null, 0)), { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 });
  assert.deepEqual(
    plain(core.normalizeEvs({ hp: 10, atk: 20, def: 30, spa: 40, spd: 50, spe: 60 })),
    { hp: 10, atk: 20, def: 30, spa: 40, spd: 50, spe: 60 }
  );
  assert.deepEqual(
    plain(core.normalizeEvs([10, 20, 30, 40, 50, 60])),
    { hp: 10, atk: 20, def: 30, spa: 40, spd: 50, spe: 60 }
  );
  assert.deepEqual(
    plain(core.normalizeEvs(undefined, [1, 2, 3, 4, 5, 6])),
    { hp: 1, atk: 2, def: 3, spa: 4, spd: 5, spe: 6 }
  );
  assert.deepEqual(
    plain(core.normalizeEvs({ hp: 300, atk: -10, def: 12.6, spa: 'bad', spd: null, spe: undefined })),
    { hp: 252, atk: 0, def: 13, spa: 0, spd: 0, spe: 0 }
  );
  assert.deepEqual(
    plain(core.normalizeEvs({}, 252)),
    { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    'explicit evs object wins over legacy ev_level'
  );
  assert.deepEqual(
    plain(core.normalizeEvs(undefined, 30)),
    { hp: 30, atk: 30, def: 30, spa: 30, spd: 30, spe: 30 }
  );
  assert.deepEqual(
    plain(core.normalizeEvs(undefined, 252)),
    { hp: 85, atk: 85, def: 85, spa: 85, spd: 85, spe: 85 }
  );

  for (const input of [
    { hp: 252, atk: 252, def: 252, spa: 0, spd: 0, spe: 0 },
    { hp: 252, atk: 252, def: 252, spa: 252, spd: 252, spe: 252 },
    [252, 252, 252, 252, 100, 100]
  ]) {
    const evs = core.normalizeEvs(input);
    assert.equal(sumEvs(evs), 510, 'overflow is trimmed to 510');
    assert.ok(STAT_KEYS.every((key) => evs[key] >= 0 && evs[key] <= 252));
    assert.ok(STAT_KEYS.every((key) => Number.isInteger(evs[key])));
  }
  assert.deepEqual(
    plain(core.normalizeEvs({ hp: 252, atk: 252, def: 252 })),
    { hp: 170, atk: 170, def: 170, spa: 0, spd: 0, spe: 0 }
  );
});

test('normalizeBagItems resolves aliases, sums stacks, drops invalid entries and caps at 999', async () => {
  const context = createRuntimeSandbox();
  const core = await loadCore(context);
  const catalog = context.PKM_BAG_CATALOG;

  const bottleCapCn = catalog.getItem('bottlecap').cn;
  const result = core.normalizeBagItems({
    items: {
      'Bottle Cap': 2,
      bottlecap: 3,
      [bottleCapCn]: 1,
      'Choice-Band': '2',
      leftovers: { count: 4 },
      hpup: { qty: 2 },
      adamantmint: -1,
      pomegberry: 0,
      unknown_item: 1.6,
      huge: 2000,
      '   ': 5
    }
  });
  assert.deepEqual(plain(result.items), {
    bottlecap: 6,
    choiceband: 2,
    leftovers: 4,
    hpup: 2,
    unknown_item: 2,
    huge: 999
  });
  assert.deepEqual(plain(core.normalizeBagItems(null)), { items: {} });
  assert.deepEqual(plain(core.normalizeBagItems('bad')), { items: {} });
  assert.deepEqual(plain(core.normalizeBagItems({ items: { hpup: 999, 'HP Up': 10 } })), { items: { hpup: 999 } });
});

test('both schemas normalize wallets, bag aliases, unlock flag and legal EVs', async () => {
  for (const product of ['main', 'universal']) {
    const context = createRuntimeSandbox();
    const core = await loadCore(context);
    const runtime = await loadSchema(context, product);

    const defaults = runtime.normalizePkmState({});
    assert.equal(defaults.player.credits, 0);
    assert.equal(defaults.player.bp, 0);
    assert.deepEqual(plain(defaults.bag.items), {});
    assert.equal(defaults.player.unlocks.enable_tactical_bag, false);
    assert.deepEqual(plain(defaults.party.slots[0].stats_meta.evs), {
      hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0
    });

    const normalized = runtime.normalizePkmState({
      player: {
        credit: '1234',
        battle_points: 77,
        unlocks: { enable_tactical_bag: true }
      },
      bag: {
        items: {
          'Bottle Cap': 2,
          leftovers: 1,
          hpup: 3
        }
      },
      party: {
        slots: [
          makePokemon('Bulbasaur', 1, {
            stats_meta: {
              ivs: { hp: 0, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
              naturalIvs: { hp: 15, atk: '31', def: 31, spa: 31, spd: 31, spe: 31 },
              ev_level: 0,
              evs: { hp: 252, atk: 300, def: 100, spa: 40, spd: 70, spe: 90 }
            }
          })
        ]
      }
    });

    assert.equal(normalized.player.credits, 1234);
    assert.equal(normalized.player.bp, 77);
    assert.equal(normalized.player.unlocks.enable_tactical_bag, true);
    assert.deepEqual(plain(normalized.bag.items), { bottlecap: 2, leftovers: 1, hpup: 3 });
    const meta = normalized.party.slots[0].stats_meta;
    assert.equal(meta.ivs.hp, 0, 'IV 0 must be preserved');
    assert.equal(meta.ivs.atk, 31);
    assert.deepEqual(plain(meta.naturalIvs), {
      hp: 15, atk: 31, def: 31, spa: 31, spd: 31, spe: 31
    }, 'original innate IV snapshot survives schema normalization');
    assert.ok(STAT_KEYS.every((key) => meta.evs[key] >= 0 && meta.evs[key] <= 252));
    assert.equal(sumEvs(meta.evs), 510);

    const invalidNatural = runtime.normalizePkmState({
      party: {
        slots: [
          makePokemon('Bulbasaur', 1, {
            stats_meta: {
              ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
              naturalIvs: { hp: 12 }
            }
          })
        ]
      }
    });
    assert.equal(invalidNatural.party.slots[0].stats_meta.naturalIvs, undefined,
      'incomplete natural IV snapshots are discarded');

    const clamped = runtime.normalizePkmState({
      player: { credits: -5, bp: 999999999 }
    });
    assert.equal(clamped.player.credits, 0);
    assert.equal(clamped.player.bp, 99999999);

    const multiBox = runtime.normalizePkmState({
      box: {
        boxes: [
          { id: 'box_a', name: 'Alpha', slots: [makePokemon('Pidgey', 0)] },
          { id: 'box_b', name: 'Beta', slots: [makePokemon('Rattata', 0)] }
        ]
      }
    });
    assert.equal(multiBox.box.boxes.length, 2);
    assert.equal(multiBox.box.boxes[0].name, 'Alpha');
    assert.equal(multiBox.box.boxes[1].name, 'Beta');
    assert.equal(multiBox.box.boxes[1].slots[0].name, 'Rattata');
    assert.equal(core.constants.MAX_PARTY_SIZE, 6);
  }
});

test('draft.settle partial payload leaves unrelated state untouched', async () => {
  const { actions, stateService } = await createMainActionRuntime({
    player: { credits: 1000, bp: 10, unlocks: { enable_tactical_bag: true } },
    bag: { items: { leftovers: 1 } },
    party: { slots: [makePokemon('Bulbasaur', 1)] },
    box: {
      boxes: [
        { id: 'box_01', name: 'Box 1', slots: [makePokemon('Pidgey', 0)] },
        { id: 'box_02', name: 'Box 2', slots: [makePokemon('Eevee', 0)] }
      ]
    }
  });

  await actions.dispatchAction('draft.settle', {
    credits: 123,
    bagItems: { 'Bottle Cap': 2, leftovers: 1 }
  });

  const state = stateService.getState();
  assert.equal(state.player.credits, 123);
  assert.equal(state.player.bp, 10);
  assert.deepEqual(state.bag.items, { bottlecap: 2, leftovers: 1 });
  assert.equal(state.party.slots[0].name, 'Bulbasaur');
  assert.equal(state.box.boxes.length, 2);
  assert.equal(state.box.boxes[0].slots[0].name, 'Pidgey');
  assert.equal(state.box.boxes[1].slots[0].name, 'Eevee');
});

test('draft.settle clamps numbers, ignores malformed sections and normalizes party/box', async () => {
  const { actions, stateService } = await createMainActionRuntime({
    player: { credits: 100, bp: 5 },
    bag: { items: { leftovers: 1 } },
    party: { slots: [makePokemon('Bulbasaur', 1)] },
    box: { boxes: [{ id: 'box_01', name: 'Box 1', slots: [] }] }
  });

  await actions.dispatchAction('draft.settle', {
    credits: -50,
    bp: 999999999,
    bagItems: { 'HP Up': 2, negative: -4 },
    partySlots: [
      null,
      makePokemon('Pikachu', 2, {
        lv: 999,
        item: 'Leftovers',
        stats_meta: {
          evs: { hp: 300, atk: 300, def: 300, spa: 0, spd: 0, spe: 0 }
        }
      })
    ],
    boxSlots: [null, { name: '' }, makePokemon('Abra', 3)]
  });

  const state = stateService.getState();
  assert.equal(state.player.credits, 0);
  assert.equal(state.player.bp, 99999999);
  assert.deepEqual(state.bag.items, { hpup: 2 });
  assert.equal(state.party.slots.length, 6);
  assert.equal(state.party.slots[0].name, null);
  assert.equal(state.party.slots[1].name, 'Pikachu');
  assert.equal(state.party.slots[1].lv, 100);
  assert.equal(state.party.slots[1].item, 'Leftovers');
  assert.equal(state.party.slots[1].isLead, true);
  assert.equal(sumEvs(state.party.slots[1].stats_meta.evs), 510);
  assert.equal(state.box.boxes.length, 1);
  assert.deepEqual(state.box.boxes[0].slots.map((pokemon) => pokemon.name), ['Abra']);

  const before = clone(state, {});
  await actions.dispatchAction('draft.settle', {
    credits: null,
    bp: undefined,
    bagItems: 'not-an-object',
    partySlots: 'nope',
    boxSlots: { keys: [] }
  });
  assert.deepEqual(stateService.getState(), before);
});

test('draft.settle replaces flattened box list instead of duplicating later boxes', async () => {
  const { actions, stateService } = await createMainActionRuntime({
    box: {
      boxes: [
        { id: 'box_01', name: 'Box 1', slots: [makePokemon('Pidgey', 0)] },
        { id: 'box_02', name: 'Box 2', slots: [makePokemon('Eevee', 0), makePokemon('Rattata', 0)] }
      ]
    }
  });

  await actions.dispatchAction('draft.settle', {
    boxSlots: [
      makePokemon('Pidgey', 0, { item: 'Leftovers' }),
      makePokemon('Eevee', 0),
      makePokemon('Rattata', 0),
      makePokemon('Abra', 0)
    ]
  });

  const state = stateService.getState();
  assert.equal(state.box.boxes.length, 1, 'flattened legacy view collapses to a single merged box');
  assert.equal(state.box.boxes[0].id, 'box_01');
  assert.deepEqual(
    state.box.boxes[0].slots.map((pokemon) => pokemon.name),
    ['Pidgey', 'Eevee', 'Rattata', 'Abra']
  );
  assert.equal(state.box.boxes[0].slots[0].item, 'Leftovers');
  assert.equal(state.box.boxes[0].slots.filter((pokemon) => pokemon.name === 'Eevee').length, 1);
});

test('bag catalog keeps item lookups unique and maps Chinese aliases correctly', async () => {
  const context = createRuntimeSandbox();
  const core = await loadCore(context);
  const catalog = context.PKM_BAG_CATALOG;
  assert.ok(core);
  assert.ok(catalog);

  const items = Object.values(catalog.ITEMS);
  assert.equal(items.length, 368);
  const lookup = new Map();
  for (const item of items) {
    assert.equal(item.id, item.id.toLowerCase());
    assert.ok(item.name && item.cn);
    for (const raw of [item.id, item.name, item.cn]) {
      const norm = String(raw).trim().toLowerCase().replace(/[\s_-]+/g, '');
      if (lookup.has(norm)) {
        assert.equal(lookup.get(norm), item.id, `duplicate item lookup "${raw}" (${lookup.get(norm)} vs ${item.id})`);
      } else {
        lookup.set(norm, item.id);
      }
    }
    if (item.price != null) assert.ok(Number.isFinite(item.price) && item.price > 0);
    if (item.bpPrice != null) assert.ok(Number.isFinite(item.bpPrice) && item.bpPrice > 0);
  }

  assert.equal(catalog.getItem('Bottle Cap').id, 'bottlecap');
  assert.equal(catalog.getItem('bottle-cap').id, 'bottlecap');
  assert.equal(catalog.getItem('银色王冠').id, 'bottlecap');
  assert.equal(catalog.getItem('妖怪石板').id, 'spookyplate');
  assert.equal(catalog.getItem('妖精石板').id, 'pixieplate');
  assert.equal(catalog.getItem('莓榴果').id, 'habanberry');
  assert.equal(catalog.getItem('哈密果').id, 'hondewberry');
  assert.equal(catalog.getItem('bicycle').category, 'key');
  assert.equal(catalog.getItem('腳踏車').id, 'bicycle');
  assert.equal(catalog.getItem('自行车').id, 'bicycle');
  assert.equal(catalog.normalizeItemId('Bike'), 'bicycle');
  assert.equal(catalog.normalizeItemId(' leftovers '), 'leftovers');
  assert.equal(catalog.normalizeItemId('不存在'), '不存在');
  assert.equal(catalog.getItem('不存在'), null);

  for (const name of ['Garchompite', 'Garchompite Z', 'Charizardite X', 'Lucarionite Z', 'Firium Z', 'Ultranecrozium Z', 'Ghost Memory', 'Hearthflame Mask']) {
    const item = catalog.getItem(name);
    assert.ok(item, `catalog recognizes ${name}`);
    assert.equal(item.category, 'held');
    assert.equal(item.price, null, `${name} is not sold in C shops`);
  }
  assert.equal(catalog.getItem('Rusted Sword').id, 'rustedsword');
  assert.equal(catalog.getItem('garchompit').id, 'garchompite', 'legacy shortened mega stone key resolves');
  assert.equal(catalog.getItem('garchompitez').id, 'garchompitez');
  assert.equal(catalog.getItem('烈咬陆鲨进化石').id, 'garchompite');
  assert.equal(catalog.normalizeItemId('garchompit'), 'garchompite');
  assert.deepEqual(
    plain(core.normalizeBagItems({ items: { garchompit: 1, Garchompite: 2 } })),
    { items: { garchompite: 3 } }
  );
  assert.equal(core.normalizeHeldItemName('garchompit'), 'Garchompite');
  assert.equal(core.normalizeHeldItemName('烈咬陆鲨进化石'), 'Garchompite');
  assert.equal(core.normalizeHeldItemName(' Garchompite Z '), 'Garchompite Z');
  assert.equal(core.normalizeHeldItemName('Leftovers'), 'Leftovers');
  assert.equal(core.normalizeHeldItemName(null), null);
});

test('schema normalization canonicalizes legacy or localized held items in party slots', async () => {
  for (const product of ['main', 'universal']) {
    const context = createRuntimeSandbox();
    const { schema } = await loadCommonRuntime(context, product);
    const state = schema.normalizePkmState({
      party: {
        slots: [
          makePokemon('Garchomp', 1, { item: '烈咬陆鲨进化石' }),
          makePokemon('Garchomp', 2, { item: 'garchompit' })
        ]
      }
    });
    assert.equal(state.party.slots[0].item, 'Garchompite', `${product} localized item normalizes`);
    assert.equal(state.party.slots[1].item, 'Garchompite', `${product} legacy item normalizes`);
  }
});

test('rare candy and bicycle acquisition guidance stay in ST rules and planning prompts', async () => {
  for (const variant of ['v-mian', 'v-universal']) {
    const rules = await readFile(path.resolve(ST_BRIDGE_ROOT, `../../ST/${variant}/rules/变量规则.txt`), 'utf8');
    const planning = await readFile(path.resolve(ST_BRIDGE_ROOT, `../../ST/${variant}/prompts/planning.txt`), 'utf8');
    assert.ok(rules.includes('/pkm/bag/items/rarecandy'), `${variant} rules document rare candy path`);
    assert.ok(rules.includes('神奇糖果'), `${variant} rules explain rare candy use`);
    assert.ok(rules.includes('/pkm/bag/items/bicycle'), `${variant} rules document bicycle path`);
    assert.ok(rules.includes('取得引導'), `${variant} rules include bicycle acquisition guidance`);
    assert.ok(planning.includes('rarecandy'), `${variant} planning includes rare candy acquisition`);
    assert.ok(rules.includes('以 25 BP 兑换'), `${variant} rules document Battle Tower BP exchange for rare candy`);
    assert.ok(planning.includes('以 25 BP 兑换'), `${variant} planning documents Battle Tower BP exchange for rare candy`);
    assert.ok(!rules.includes('不贩售的剧情奖励道具'), `${variant} rules no longer claim rare candy cannot be bought`);
    assert.ok(planning.includes('/pkm/bag/items/bicycle'), `${variant} planning includes bicycle acquisition`);
    assert.ok(planning.includes('不要无铺垫直接发放'), `${variant} planning prevents unprompted bicycle grants`);
  }
});

test('shop catalog only exposes priced items and restricts BP to the battle tower', async () => {
  const context = createRuntimeSandbox();
  await loadCore(context);
  const catalog = context.PKM_BAG_CATALOG;
  const shopIds = Object.keys(catalog.SHOPS);
  assert.equal(shopIds.length, 8);

  for (const shopId of shopIds) {
    const shop = catalog.SHOPS[shopId];
    assert.equal(shop.id, shopId);
    assert.ok(shop.name && shop.subtitle && shop.desc);
    assert.ok(Array.isArray(shop.points) && shop.points.length > 0);
    assert.ok(shop.priceMultiplier >= 1);
    for (const point of shop.points) {
      assert.ok(Number.isFinite(point.x) && Number.isFinite(point.y));
      assert.ok(point.radius >= 0);
      const found = catalog.findNearbyShop(point.x, point.y);
      assert.ok(found, `point ${shopId} resolves a shop`);
      assert.equal(found.shop.id, shopId);
    }
    const cItems = catalog.listShopItems(shopId, 'C');
    assert.ok(Array.isArray(cItems));
    for (const item of cItems) {
      assert.ok(shop.cCategories.includes(item.category));
      assert.ok(Number.isFinite(item.buyPrice) && item.buyPrice > 0);
      assert.equal(item.currency, 'C');
      assert.equal(item.buyPrice, Math.round(item.price * shop.priceMultiplier));
    }
    const bpItems = catalog.listShopItems(shopId, 'BP');
    if (!shop.acceptsBP) {
      assert.equal(bpItems.length, 0, `${shopId} must not sell BP items`);
    } else {
      assert.equal(shopId, 'battle_tower');
      assert.ok(bpItems.length > 0);
      for (const item of bpItems) {
        assert.ok(item.bpOnly);
        assert.ok(shop.bpCategories.includes(item.category));
        assert.equal(item.buyPrice, item.bpPrice);
        assert.equal(item.currency, 'BP');
        assert.ok(!['held', 'berry', 'ball', 'ev', 'key'].includes(item.category));
        if (item.category === 'medicine') assert.equal(item.id, 'rarecandy');
      }
    }
  }
  assert.equal(catalog.listShopItems('unknown_shop', 'C').length, 0);
  assert.equal(catalog.listShopItems('unknown_shop', 'BP').length, 0);

  const battleTower = catalog.SHOPS.battle_tower;
  const towerC = catalog.listShopItems('battle_tower', 'C');
  const towerIds = towerC.map((item) => item.id);
  assert.equal(towerIds.length, 208, 'battle tower sells every priced non-key item by C');
  const expectedTowerIds = Object.values(catalog.ITEMS)
    .filter((item) => item.price != null && battleTower.cCategories.includes(item.category))
    .map((item) => item.id);
  assert.deepEqual([...towerIds].sort(), [...expectedTowerIds].sort());
  assert.ok(!towerIds.includes('masterball'), 'unpriced items must not be sold');
  const rareCandy = catalog.getItem('神奇糖果');
  assert.equal(rareCandy.id, 'rarecandy');
  assert.equal(rareCandy.category, 'medicine');
  assert.equal(rareCandy.price, null);
  assert.equal(rareCandy.bpPrice, 25);
  assert.equal(rareCandy.bpOnly, true);
  assert.equal(rareCandy.effect.kind, 'level');
  assert.equal(rareCandy.effect.amount, 1);
  assert.ok(!towerIds.includes('rarecandy'), 'unpriced items must not be sold for C');
  assert.ok(!towerIds.includes('teraorb'), 'key items are not in shop categories');
  assert.equal(catalog.listShopItems('battle_tower', 'C').find((item) => item.id === 'bottlecap').buyPrice, 3000);
  assert.equal(catalog.listShopItems('battle_tower', 'C').find((item) => item.id === 'goldbottlecap').buyPrice, 12000);

  const towerBP = catalog.listShopItems('battle_tower', 'BP');
  const towerBPIds = towerBP.map((item) => item.id);
  assert.equal(towerBPIds.length, 31);
  for (const required of [
    'bottlecap', 'goldbottlecap', 'abilitycapsule', 'abilitypatch', 'ppup', 'ppmax', 'rarecandy', 'adamantmint', 'timidmint'
  ]) {
    assert.ok(towerBPIds.includes(required), `BP shop includes ${required}`);
  }
  assert.ok(towerBPIds.filter((id) => id.endsWith('mint')).length === 24);
  for (const item of towerBP) {
    assert.equal(item.buyPrice, catalog.ITEMS[item.id].bpPrice);
  }
  assert.equal(catalog.listShopItems('battle_tower', 'BP').find((item) => item.id === 'bottlecap').buyPrice, 25);
  assert.equal(catalog.listShopItems('battle_tower', 'BP').find((item) => item.id === 'rarecandy').buyPrice, 25);

  assert.equal(catalog.listShopItems('ginkgo_cart', 'C').find((item) => item.id === 'leftovers').buyPrice, 4320);
  assert.equal(catalog.listShopItems('shop_special_z', 'C').find((item) => item.id === 'leftovers').buyPrice, 3520);
  assert.equal(catalog.listShopItems('shop_special_s', 'C').find((item) => item.id === 'leftovers').buyPrice, 3840);
  assert.ok(!catalog.listShopItems('wares_general', 'C').some((item) => item.id === 'bottlecap'));

  assert.equal(catalog.findNearbyShop(1, 1).shop.id, 'battle_tower');
  assert.equal(catalog.findNearbyShop(1, 1).distance, 0);
  assert.equal(catalog.findNearbyShop(4, 1).shop.id, 'battle_tower');
  assert.equal(catalog.findNearbyShop(5, 1), null);
  assert.equal(catalog.findNearbyShop(2, -2).shop.id, 'wares_general');
  assert.equal(catalog.findNearbyShop(2, -4).shop.id, 'wares_general');
  assert.equal(catalog.findNearbyShop(2, -5), null);
  assert.equal(catalog.findNearbyShop('2', '-2').shop.id, 'wares_general');
  assert.equal(catalog.findNearbyShop(99, 99), null);
  assert.equal(catalog.findNearbyShop(NaN, 1), null);
  assert.equal(catalog.findNearbyShop(1, Infinity), null);
  assert.equal(catalog.findNearbyShop(undefined, undefined), null);
});

test('manifest, dashboards and initvar include tactical bag wiring', async () => {
  const manifest = JSON.parse(await readFile(path.join(ST_BRIDGE_ROOT, 'manifest.json'), 'utf8'));
  for (const packName of ['pkm-main', 'pkm-universal']) {
    const scripts = manifest.packs[packName].scripts;
    const catalogIndex = scripts.findIndex((script) => script.url === './packs/pkm-common/bag-catalog.js');
    const coreIndex = scripts.findIndex((script) => script.url === './packs/pkm-core.js');
    assert.ok(catalogIndex >= 0, `${packName} loads bag catalog`);
    assert.ok(coreIndex > catalogIndex, `${packName} loads bag catalog before pkm-core`);
  }

  for (const dashboard of ['dashboard-main', 'dashboard-universal']) {
    const html = await readFile(path.resolve(ST_BRIDGE_ROOT, `../${dashboard}/index.html`), 'utf8');
    assert.match(html, /bag-manager\.css/);
    assert.match(html, /bag-manager\.js/);
    assert.match(html, /bag-catalog\.js/);
    const appIndex = html.indexOf('app.js?');
    assert.ok(html.indexOf('bag-manager.js?') < appIndex, `${dashboard} loads bag manager before app.js`);
  }

  for (const variant of ['v-mian', 'v-universal']) {
    const initvar = await readFile(path.resolve(ST_BRIDGE_ROOT, `../../ST/${variant}/init/initvar.txt`), 'utf8');
    assert.match(initvar, /credits:\s*0/);
    assert.match(initvar, /bp:\s*0/);
    assert.match(initvar, /enable_tactical_bag:\s*false/);
    assert.match(initvar, /bag:\s*\r?\n\s*items:\s*\{\s*\}/);
    const evMatches = initvar.match(/evs:/g) || [];
    assert.ok(evMatches.length >= 6, `${variant} initvar defines six EV tables`);
  }
});

test('inventory stylesheet keeps desktop three columns and mobile panel switching', async () => {
  const css = await readFile(path.resolve(ST_BRIDGE_ROOT, '../shared/dashboard/bag-manager.css'), 'utf8');
  assert.match(css, /\.pkm-bag-inventory-layout\s*\{[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\)\s+minmax\(0,\s*1\.25fr\)\s+minmax\(0,\s*1fr\)/);
  assert.match(css, /\.pkm-bag-body-inventory\s*\{[\s\S]*?overflow:\s*hidden/);
  assert.match(css, /@media\s*\(max-width:\s*980px\)\s*\{[\s\S]*?\.pkm-bag-inv-tabs\s*\{[\s\S]*?display:\s*flex/);
  assert.match(css, /@media\s*\(max-width:\s*980px\)\s*\{[\s\S]*?\.pkm-bag-inv-panel\s*\{[^}]*display:\s*none/);
  assert.match(css, /\.pkm-bag-inv-panel\.mobile-active\s*\{[^}]*display:\s*flex/);
  assert.match(css, /\.pkm-bag-hint-mobile\s*\{[^}]*display:\s*none/);
  assert.match(css, /\.pkm-bag-box-offline\s*\{[^}]*grid-column:\s*1\s*\/\s*-1/);
  assert.match(css, /\.pkm-bag-pending-list\s*\{[^}]*max-height:\s*min\(28vh,\s*180px\)[^}]*overflow:\s*auto/);
  assert.match(css, /\.pkm-bag-settle:disabled\s*\{[^}]*opacity:\s*1[^}]*color:\s*#8395a7/);

  const bagSource = await readFile(path.resolve(ST_BRIDGE_ROOT, '../shared/dashboard/bag-manager.js'), 'utf8');
  assert.match(bagSource, /PKM_BAG_FULLSCREEN/);
  const hostSource = await readFile(path.resolve(ST_BRIDGE_ROOT, 'packs/pkm-common/dashboard-host.mvuz.js'), 'utf8');
  assert.match(hostSource, /data\.type === 'PKM_BAG_FULLSCREEN'/);
  assert.match(hostSource, /function getViewportWidth\(\)/);
  assert.match(hostSource, /const wideViewport = getViewportWidth\(\) > 980;/);
  assert.match(hostSource, /ROOT\.parent/);
  assert.match(hostSource, /activeFullscreenReasons/);
  assert.doesNotMatch(css, /scrollbar-width:\s*thin/);
  assert.match(css, /::-webkit-scrollbar-button\s*\{[^}]*display:\s*none/);
  assert.match(css, /\.pkm-bag-tabs\s*\{[^}]*overflow-y:\s*hidden/);
});

test('shared cloud box signal enforces PC BOX coverage rules for both dashboards', async () => {
  const source = await readFile(path.resolve(ST_BRIDGE_ROOT, '../shared/dashboard/cloud-box-signal.js'), 'utf8');
  const sandbox = { console, URL };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  const context = vm.createContext(sandbox);
  new vm.Script(source, { filename: 'cloud-box-signal.js' }).runInContext(context);
  const signal = context.PKMCloudBoxSignal;
  assert.ok(signal);

  assert.equal(signal.getStatus(0, 0).covered, true);
  assert.equal(signal.getStatus(0, 0).reason, 'ZENITH_FULL_COVERAGE');
  const loading = signal.getStatus(20, 20);
  assert.equal(loading.covered, false);
  assert.equal(loading.reason, 'LOADING');

  signal.setTerminals([{ gx: 0, gy: 0, x: 10, y: -10, region: 'N' }]);
  const covered = signal.getStatus(10, -10);
  assert.equal(covered.covered, true);
  assert.equal(covered.reason, 'PC_TERMINAL_RANGE');
  const out = signal.getStatus(14, -10);
  assert.equal(out.covered, false);
  assert.equal(out.nearestDistance, 4);
  assert.equal(out.nearestTerminal.x, 10);

  const overlay = signal.buildOfflineOverlay(out, 14, -10);
  assert.match(overlay, /SIGNAL LOST/);
  assert.match(overlay, /\[10, -10\]/);
  assert.match(overlay, /1\.6 km/);
  assert.match(overlay, /1\.2 km/);
  const bagNotice = signal.buildBagOfflineNotice(out, 14, -10);
  assert.match(bagNotice, /pkm-bag-box-offline/);
  assert.match(bagNotice, /Box-Link/);
  assert.match(bagNotice, /1\.2 km/);

  assert.equal(signal.getStatusForDb({ world: { location: { x: 10, y: -10 } } }).covered, true);
  assert.equal(signal.getStatusForDb({ world_state: { location: { x: 10, y: -10 } } }).covered, true);
  assert.equal(signal.getStatusForDb({ world_state: { location: { x: 14, y: -10 } } }).covered, false);

  const mapData = JSON.parse(await readFile(path.resolve(ST_BRIDGE_ROOT, '../dashboard-main/map/data/mapdata.json'), 'utf8'));
  const terminals = signal.extractTerminals(mapData);
  assert.ok(terminals.length >= 20, 'extracts PC_Terminal entities from mapdata');
  assert.ok(terminals.every((t) => Number.isFinite(t.x) && Number.isFinite(t.y)));

  const failSandbox = { console, URL, fetch: async () => ({ ok: false }) };
  failSandbox.window = failSandbox;
  failSandbox.globalThis = failSandbox;
  failSandbox.self = failSandbox;
  const failContext = vm.createContext(failSandbox);
  new vm.Script(source, { filename: 'cloud-box-signal.js' }).runInContext(failContext);
  const loaded = await failContext.PKMCloudBoxSignal.ensureLoaded();
  assert.equal(loaded, false);
  assert.equal(failContext.PKMCloudBoxSignal.getStatus(20, 20).covered, false);
  assert.equal(failContext.PKMCloudBoxSignal.getStatus(20, 20).reason, 'OUT_OF_RANGE');
});

test('dashboards load the shared cloud box signal before box and bag managers', async () => {
  for (const dashboard of ['dashboard-main', 'dashboard-universal']) {
    const html = await readFile(path.resolve(ST_BRIDGE_ROOT, `../${dashboard}/index.html`), 'utf8');
    const signalIndex = html.indexOf('cloud-box-signal.js');
    const boxManagerIndex = html.indexOf('box-manager.js');
    const bagManagerIndex = html.indexOf('bag-manager.js');
    assert.ok(signalIndex >= 0, `${dashboard} loads cloud-box-signal.js`);
    assert.ok(signalIndex < boxManagerIndex, `${dashboard} loads cloud-box-signal before box-manager`);
    assert.ok(signalIndex < bagManagerIndex, `${dashboard} loads cloud-box-signal before bag-manager`);
  }
  const mainApp = await readFile(path.resolve(ST_BRIDGE_ROOT, '../dashboard-main/app.js'), 'utf8');
  assert.match(mainApp, /PKMCloudBoxSignal\.setTerminals/);
  assert.match(mainApp, /PKMCloudBoxSignal\.buildOfflineOverlay/);
  assert.match(mainApp, /isInSignalCoverage/);
  const universalApp = await readFile(path.resolve(ST_BRIDGE_ROOT, '../dashboard-universal/app.js'), 'utf8');
  assert.match(universalApp, /PKMCloudBoxSignal/);
  assert.match(universalApp, /await signal\.ensureLoaded\(\)/);
  assert.match(universalApp, /signal\.buildOfflineOverlay/);
  assert.match(mainApp, /refreshTacticalBag/);
  assert.match(mainApp, /refreshAfterLocalLocationChange/);
  assert.match(universalApp, /refreshTacticalBag/);
  const bagSource = await readFile(path.resolve(ST_BRIDGE_ROOT, '../shared/dashboard/bag-manager.js'), 'utf8');
  assert.match(bagSource, /PKMCloudBoxSignal/);
  assert.match(bagSource, /buildBagOfflineNotice/);
});

test('super training preview HTML keeps its inline script valid and integration hook intact', async () => {
  const html = await readFile(path.resolve(ST_BRIDGE_ROOT, '../shared/minigames/super-training.html'), 'utf8');
  const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length >= 1);
  for (const match of scripts) {
    assert.doesNotThrow(() => new vm.Script(match[1], { filename: 'super-training.inline.js' }));
  }
  assert.match(html, /const SHOTS\s*=\s*5;/);
  assert.match(html, /const STAT_MAX\s*=\s*252;/);
  assert.match(html, /const TOTAL_MAX\s*=\s*510;/);
  assert.match(html, /URLSearchParams\(window\.location\.search\)\.get\('stat'\)/);
  assert.match(html, /window\.SuperTrainingPreview\s*=/);
  assert.match(html, /window\.dispatchEvent\(new CustomEvent\('super-training-result'/);
  assert.match(html, /window\.parent\.postMessage\(\{\s*type:\s*'super-training-result'/);
  assert.match(html, /IS_EMBEDDED/);
  assert.match(html, /訓練結果已連動戰術背包，結算後寫入存檔/);
  assert.doesNotMatch(html, /SUPER TRAINING PREVIEW/);
  const bagSource = await readFile(path.resolve(ST_BRIDGE_ROOT, '../shared/dashboard/bag-manager.js'), 'utf8');
  assert.match(bagSource, /data-super-train="' \+\s*stat \+ '">訓練<\/button>/);
  assert.doesNotMatch(bagSource, /XY 超級訓練/);
});
