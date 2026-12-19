import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  clone,
  createRuntimeSandbox,
  loadCommonRuntime,
  loadCore,
  loadSchema
} from '../helpers/load-pack-runtime.mjs';

function schemaRuntimeName(product) {
  return product === 'universal' ? 'PKMUniversalSchemaRuntime' : 'PKMMainSchemaRuntime';
}

function pokemonMode(product) {
  return product === 'universal' ? 'bonds' : 'avs';
}

function makePokemon(name, index = 1, extra = {}) {
  return {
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
    ...extra
  };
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

test('main and universal schemas normalize bag, credits, BP, unlock flag and six EVs', async () => {
  for (const product of ['main', 'universal']) {
    const context = createRuntimeSandbox();
    await loadCore(context);
    const runtime = await loadSchema(context, product);
    const normalized = runtime.normalizePkmState({
      player: {
        credits: 4200,
        bp: 35,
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
        slots: [makePokemon('Bulbasaur', 1, {
          stats_meta: {
            ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
            ev_level: 0,
            evs: { hp: 252, atk: 300, def: 100, spa: 0, spd: 0, spe: 0 }
          }
        })]
      }
    });

    assert.equal(normalized.player.credits, 4200);
    assert.equal(normalized.player.bp, 35);
    assert.equal(normalized.player.unlocks.enable_tactical_bag, true);
    assert.equal(normalized.bag.items.bottlecap, 2);
    assert.equal(normalized.bag.items.leftovers, 1);
    assert.equal(normalized.bag.items.hpup, 3);

    const evs = normalized.party.slots[0].stats_meta.evs;
    assert.ok(evs.atk <= 252, 'single stat EV capped at 252');
    const total = Object.values(evs).reduce((sum, value) => sum + value, 0);
    assert.equal(total, 510, 'total EV trimmed to 510');
    assert.ok(evs.hp > 0 && evs.atk > 0);
  }
});

test('legacy ev_level number migrates to a legal six-stat EV table', async () => {
  const context = createRuntimeSandbox();
  await loadCore(context);
  const runtime = await loadSchema(context, 'main');
  const normalized = runtime.normalizePkmState({
    party: {
      slots: [makePokemon('Pikachu', 1, {
        stats_meta: {
          ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
          ev_level: 252
        }
      })]
    }
  });
  const evs = normalized.party.slots[0].stats_meta.evs;
  const total = Object.values(evs).reduce((sum, value) => sum + value, 0);
  assert.equal(total, 510);
  assert.ok(Object.values(evs).every((value) => value <= 252));
});

test('draft.settle writes credits, BP, bag, party and box in one merged action', async () => {
  const context = createRuntimeSandbox();
  const { common } = await loadCommonRuntime(context, 'main');
  const ctx = common.createPackContext({
    product: 'main',
    schemaRuntimeName: schemaRuntimeName('main'),
    pokemonMode: pokemonMode('main')
  });
  const initial = ctx.util.normalizePkmState({
    player: { credits: 1000, bp: 10, unlocks: { enable_tactical_bag: true } },
    bag: { items: { leftovers: 1 } },
    party: {
      slots: [makePokemon('Bulbasaur', 1,     {
        item: null,
        stats_meta: {
          ivs: { hp: 10, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
          ev_level: 0,
          evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }
        }
      })]
    },
    box: {
      boxes: [{ id: 'box_01', name: 'Box 1', slots: [makePokemon('Pidgey', 2)] }]
    }
  });
  const stateService = createMemoryStateService(ctx, initial);
  const actions = common.createActionsApi(ctx, stateService);

  const settledParty = clone(initial.party.slots);
  settledParty[0].item = 'Leftovers';
  settledParty[0].stats_meta.evs.atk = 252;
  settledParty[0].stats_meta.evs.spe = 6;
  settledParty[0].stats_meta.ivs.hp = 31;

  const settledBox = clone(initial.box.boxes[0].slots);
  settledBox.push(makePokemon('Abra', 3));

  await actions.dispatchAction('draft.settle', {
    credits: 800,
    bp: 10,
    bagItems: { hpup: 1 },
    partySlots: settledParty,
    boxSlots: settledBox
  });

  const state = stateService.getState();
  assert.equal(state.player.credits, 800);
  assert.equal(state.player.bp, 10);
  assert.deepEqual(state.bag.items, { hpup: 1 });
  assert.equal(state.party.slots[0].item, 'Leftovers');
  assert.equal(state.party.slots[0].stats_meta.evs.atk, 252);
  assert.equal(state.party.slots[0].stats_meta.evs.spe, 6);
  assert.equal(state.party.slots[0].stats_meta.ivs.hp, 31);
  assert.equal(state.box.boxes[0].slots.length, 2);
  assert.equal(state.box.boxes[0].slots[1].name, 'Abra');
});

test('bag catalog exposes shops, BP-only crown items and nearby shop lookup', async () => {
  const context = createRuntimeSandbox();
  await loadCore(context);
  const catalog = context.PKM_BAG_CATALOG;
  assert.ok(catalog);
  assert.equal(catalog.getItem('Bottle Cap').id, 'bottlecap');
  assert.equal(catalog.getItem('bottlecap').bpPrice, 25);
  assert.equal(catalog.listShopItems('battle_tower', 'BP').length > 0, true);
  const battleTowerC = catalog.listShopItems('battle_tower', 'C').map((item) => item.id);
  assert.ok(battleTowerC.includes('bottlecap'), 'C points can buy bottle cap');
  assert.ok(battleTowerC.includes('adamantmint'), 'C points can buy mints');
  assert.equal(catalog.findNearbyShop(1, 1).shop.id, 'battle_tower');
  assert.equal(catalog.findNearbyShop(2, -2).shop.id, 'wares_general');
  assert.equal(catalog.findNearbyShop(99, 99), null);
});
