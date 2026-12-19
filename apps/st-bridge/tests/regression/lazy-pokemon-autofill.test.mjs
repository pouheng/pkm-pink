import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  clone,
  createRuntimeSandbox,
  loadCommonRuntime,
  loadCore,
  loadSchema,
  runScript
} from '../helpers/load-pack-runtime.mjs';

function schemaRuntimeName(product) {
  return product === 'universal' ? 'PKMUniversalSchemaRuntime' : 'PKMMainSchemaRuntime';
}

function pokemonMode(product) {
  return product === 'universal' ? 'bonds' : 'avs';
}

function assertCompletedPokemon(pokemon, context, product, expectedName) {
  const core = context.PKMPackCore;
  assert.equal(pokemon.name, expectedName);
  assert.equal(pokemon.species, expectedName);
  assert.ok(['M', 'F', 'N'].includes(pokemon.gender), 'gender filled');
  assert.ok(core.POKEMON_QUALITIES.includes(pokemon.quality), 'quality filled');
  assert.ok(core.POKEMON_NATURES.includes(pokemon.nature), 'nature filled');
  assert.ok(typeof pokemon.ability === 'string' && pokemon.ability.length > 0, 'ability filled');
  assert.ok(core.RANDOM_ITEM_POOL.includes(pokemon.item), 'item filled');
  assert.equal(typeof pokemon.shiny, 'boolean', 'shiny is boolean');
  assert.ok(Array.isArray(pokemon.moves) && pokemon.moves.length === 4, 'moves are 4 slots');
  assert.ok(pokemon.moves.every((move) => typeof move === 'string' && move.length > 0), 'moves filled');
  for (const stat of ['hp', 'atk', 'def', 'spa', 'spd', 'spe']) {
    assert.ok(Number.isInteger(pokemon.stats_meta.ivs[stat]), `iv ${stat} filled`);
    assert.ok(pokemon.stats_meta.ivs[stat] >= 0 && pokemon.stats_meta.ivs[stat] <= 31);
  }
  if (product === 'universal') {
    assert.ok(Number.isFinite(pokemon.bonds));
  } else {
    assert.ok(pokemon.friendship && pokemon.friendship.avs);
  }
}

test('lazy autofill only rolls moves from the species own legal learnset', async () => {
  const context = createRuntimeSandbox();
  const core = await loadCore(context);
  const learnsets = context.PKM_LEARNSETS;
  assert.ok(learnsets && learnsets.species && learnsets.moves);

  for (const name of ['Sprigatito', 'Poliwag', 'Pikachu', 'Ogerpon']) {
    const entry = learnsets.species[name.toLowerCase()];
    const legalMoves = new Set(entry.all.map((id) => learnsets.moves[id]));
    for (const roll of [0.01, 0.25, 0.5, 0.75, 0.99]) {
      const moves = core.generateRandomMoves(name, 5, () => roll);
      assert.equal(moves.length, 4);
      for (const move of moves) {
        assert.ok(legalMoves.has(move), `${name} move ${move} must be in its legal learnset`);
      }
    }
  }

  const sprigatitoMoves = core.generateRandomMoves('Sprigatito', 5, () => 0.99);
  assert.ok(!sprigatitoMoves.includes('Sparkling Aria'));
  assert.ok(!sprigatitoMoves.includes('Ivy Cudgel'));
  for (const move of ['Scratch', 'Leafage', 'Tail Whip']) {
    assert.ok(sprigatitoMoves.includes(move), `level 5 Sprigatito should include level-up move ${move}`);
  }
});

test('localized Chinese species names resolve legal abilities and learnsets (小福蛋)', async () => {
  const context = createRuntimeSandbox();
  const core = await loadCore(context);
  const learnsets = context.PKM_LEARNSETS;
  assert.equal(learnsets.zh['小福蛋'], 'happiny');

  const completed = core.completeLazyPokemon({ name: '小福蛋', lv: 3 });
  assert.ok(['Natural Cure', 'Serene Grace', 'Friend Guard'].includes(completed.ability), `ability ${completed.ability} must be legal for Happiny`);
  assert.notEqual(completed.ability, 'Water Absorb');
  assert.equal(completed.gender, 'F');
  const legalMoves = new Set(learnsets.species.happiny.all.map((id) => learnsets.moves[id]));
  for (const move of completed.moves) {
    assert.ok(legalMoves.has(move), `Happiny move ${move} must be in its legal learnset`);
  }
  assert.ok(!completed.moves.includes('Judgment'));
  assert.ok(!completed.moves.includes('Haze'));
  for (const levelUpMove of ['Pound', 'Copycat', 'Charm']) {
    assert.ok(completed.moves.includes(levelUpMove), `Lv.3 Happiny should include level-up move ${levelUpMove}`);
  }
});

test('localized Chinese Gen 9 species names resolve legal learnsets (豆蟋蟀)', async () => {
  const context = createRuntimeSandbox();
  const core = await loadCore(context);
  const learnsets = context.PKM_LEARNSETS;
  assert.equal(learnsets.zh['豆蟋蟀'], 'nymble');
  assert.equal(learnsets.zh['烈腿蝗'], 'lokix');

  const completed = core.completeLazyPokemon({ name: '豆蟋蟀', lv: 12 });
  assert.ok(['Swarm', 'Tinted Lens'].includes(completed.ability), `ability ${completed.ability} must be legal for Nymble`);
  const legalMoves = new Set(learnsets.species.nymble.all.map((id) => learnsets.moves[id]));
  for (const move of completed.moves) {
    assert.ok(legalMoves.has(move), `Nymble move ${move} must be in its legal learnset`);
  }
});

for (const product of ['main', 'universal']) {
  test(`${product} schema completes lazy party pokemon with only name and lv`, async () => {
    const context = createRuntimeSandbox();
    await loadCore(context);
    const runtime = await loadSchema(context, product);
    const normalized = runtime.normalizePkmState({
      party: {
        slots: [{ name: 'Cyclizar', lv: 30 }]
      }
    });
    const cyclizar = normalized.party.slots[0];
    assertCompletedPokemon(cyclizar, context, product, 'Cyclizar');
    assert.equal(cyclizar.lv, 30);
    const abilities = context.PKMPackCore.lookupSpeciesData('Cyclizar')[0];
    assert.ok(abilities.includes(cyclizar.ability));
  });

  test(`${product} schema completes AI-shaped null fields without leaving blanks`, async () => {
    const context = createRuntimeSandbox();
    await loadCore(context);
    const runtime = await loadSchema(context, product);
    const normalized = runtime.normalizePkmState({
      party: {
        slots: [{
          slot: 1,
          name: 'Mudsdale',
          species: 'Mudsdale',
          lv: 28,
          gender: null,
          quality: null,
          nature: null,
          ability: null,
          shiny: null,
          item: null,
          mechanic: null,
          teraType: null,
          isAce: false,
          isLead: false,
          moves: null,
          friendship: null,
          stats_meta: null,
          notes: null
        }]
      }
    });
    assertCompletedPokemon(normalized.party.slots[0], context, product, 'Mudsdale');
  });

  test(`${product} schema uses species gender and ability data`, async () => {
    const context = createRuntimeSandbox();
    await loadCore(context);
    const runtime = await loadSchema(context, product);
    const normalized = runtime.normalizePkmState({
      party: {
        slots: [{ name: 'Pheromosa', lv: 100 }]
      }
    });
    const pheromosa = normalized.party.slots[0];
    assertCompletedPokemon(pheromosa, context, product, 'Pheromosa');
    assert.equal(pheromosa.gender, 'N');
    assert.equal(pheromosa.ability, 'Beast Boost');
  });

  test(`${product} schema completes lazy box slots and legacy storage map`, async () => {
    const context = createRuntimeSandbox();
    await loadCore(context);
    const runtime = await loadSchema(context, product);
    const normalized = runtime.normalizePkmState({
      box: {
        boxes: [{
          id: 'box_01',
          name: 'Box 1',
          slots: [{ name: 'Vanilluxe', lv: 40 }, { name: 'Stonjourner', lv: 42 }]
        }]
      }
    });
    assert.equal(normalized.box.boxes[0].slots.length, 2);
    assertCompletedPokemon(normalized.box.boxes[0].slots[0], context, product, 'Vanilluxe');
    assertCompletedPokemon(normalized.box.boxes[0].slots[1], context, product, 'Stonjourner');

    const storageNormalized = runtime.normalizePkmState({
      box: {
        storage_01: { name: 'Pincurchin', lv: 38 },
        storage_02: { name: 'Cramorant', lv: 36 }
      }
    });
    assert.equal(storageNormalized.box.boxes[0].slots.length, 2);
    assertCompletedPokemon(storageNormalized.box.boxes[0].slots[0], context, product, 'Pincurchin');
    assertCompletedPokemon(storageNormalized.box.boxes[0].slots[1], context, product, 'Cramorant');
  });

  test(`${product} schema keeps explicit fields and allows item removal on complete pokemon`, async () => {
    const context = createRuntimeSandbox();
    await loadCore(context);
    const runtime = await loadSchema(context, product);
    const explicit = runtime.normalizePkmState({
      party: {
        slots: [{
          name: 'Pikachu',
          lv: 50,
          gender: 'F',
          quality: 'perfect',
          nature: 'Timid',
          ability: 'Static',
          shiny: true,
          item: 'Light Ball',
          moves: ['Thunderbolt']
        }]
      }
    }).party.slots[0];
    assert.equal(explicit.gender, 'F');
    assert.equal(explicit.quality, 'perfect');
    assert.equal(explicit.nature, 'Timid');
    assert.equal(explicit.ability, 'Static');
    assert.equal(explicit.shiny, true);
    assert.equal(explicit.item, 'Light Ball');
    assert.deepEqual(Array.from(explicit.moves), ['Thunderbolt', null, null, null]);

    const removedItem = runtime.normalizePkmState({
      party: {
        slots: [{
          name: 'Pikachu',
          lv: 50,
          gender: 'F',
          quality: 'perfect',
          nature: 'Timid',
          ability: 'Static',
          shiny: false,
          item: null,
          moves: ['Thunderbolt']
        }]
      }
    }).party.slots[0];
    assert.equal(removedItem.item, null, 'explicitly removed item is not rerolled');
  });
}

function makeCompleteTestPokemon(name, species, lv = 52) {
  return {
    slot: 1,
    name,
    species,
    lv,
    gender: 'F',
    quality: 'medium',
    nature: 'Adamant',
    ability: 'Sand Veil',
    shiny: false,
    item: null,
    moves: { move1: 'Dragon Claw', move2: 'Earthquake', move3: 'Fire Fang', move4: 'Swords Dance' },
    stats_meta: {
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      ev_level: 0,
      evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }
    }
  };
}

for (const product of ['main', 'universal']) {
  test(`${product} schema syncs species when an evolution patch changes only name or species`, async () => {
    const context = createRuntimeSandbox();
    await loadCore(context);
    const runtime = await loadSchema(context, product);

    const nameOnlyEvo = runtime.normalizePkmState({
      party: { slots: [makeCompleteTestPokemon('Garchomp', 'Gabite')] }
    }).party.slots[0];
    assert.equal(nameOnlyEvo.name, 'Garchomp');
    assert.equal(nameOnlyEvo.species, 'Garchomp');

    const speciesOnlyEvo = runtime.normalizePkmState({
      party: { slots: [makeCompleteTestPokemon('Gabite', 'Garchomp')] }
    }).party.slots[0];
    assert.equal(speciesOnlyEvo.name, 'Garchomp');
    assert.equal(speciesOnlyEvo.species, 'Garchomp');

    const chineseEvo = runtime.normalizePkmState({
      party: { slots: [makeCompleteTestPokemon('烈腿蝗', '豆蟋蟀')] }
    }).party.slots[0];
    assert.equal(chineseEvo.name, 'Lokix');
    assert.equal(chineseEvo.species, 'Lokix');

    const localizedSame = runtime.normalizePkmState({
      party: { slots: [makeCompleteTestPokemon('小福蛋', 'Happiny', 5)] }
    }).party.slots[0];
    assert.equal(localizedSame.name, 'Happiny');
    assert.equal(localizedSame.species, 'Happiny');
  });
}

function createMemoryStateService(ctx, initialState) {
  let state = ctx.util.normalizePkmState(initialState);
  return {
    getState() {
      return clone(state, {});
    },
    async loadState() {
      return clone(state, {});
    },
    async saveState(nextState) {
      state = ctx.util.normalizePkmState(nextState);
      return clone(state, {});
    },
    async patchState(patcher) {
      const draft = clone(state, {});
      const result = await patcher(draft);
      state = ctx.util.normalizePkmState(result || draft);
      return clone(state, {});
    }
  };
}

test('actions API lazy party and box gifts are completed before save', async () => {
  const context = createRuntimeSandbox();
  const { common } = await loadCommonRuntime(context, 'main');
  const ctx = common.createPackContext({
    product: 'main',
    schemaRuntimeName: schemaRuntimeName('main'),
    pokemonMode: pokemonMode('main')
  });
  const stateService = createMemoryStateService(ctx, {});
  const actions = common.createActionsApi(ctx, stateService);

  await actions.dispatchAction('party.addPokemon', {
    pokemon: { name: 'Vanilluxe', lv: 40 }
  });
  await actions.dispatchAction('box.addPokemon', {
    pokemon: { name: 'Stonjourner', lv: 42 }
  });

  const state = stateService.getState();
  assertCompletedPokemon(state.party.slots[0], context, 'main', 'Vanilluxe');
  assertCompletedPokemon(state.box.boxes[0].slots[0], context, 'main', 'Stonjourner');
});

test('message autofill normalizes lazy pokemon inside MVU event variables before persistence', async () => {
  const context = createRuntimeSandbox();
  const { common } = await loadCommonRuntime(context, 'main');
  await runScript(context, 'packs/pkm-common/message-autofill.mvuz.js');
  const ctx = common.createPackContext({
    product: 'main',
    schemaRuntimeName: schemaRuntimeName('main'),
    pokemonMode: pokemonMode('main')
  });
  const autofill = common.createMessageAutofill(ctx);
  const event = {
    message_content: '',
    variables: {
      stat_data: {
        pkm: {
          party: {
            slots: [{
              slot: 1,
              name: 'Mudsdale',
              species: 'Mudsdale',
              lv: 28,
              gender: null,
              quality: null,
              nature: null,
              ability: null,
              item: null,
              shiny: null,
              moves: null,
              stats_meta: null
            }]
          }
        }
      }
    }
  };
  const result = await autofill.handleBeforeMessageUpdate(event);
  assert.equal(result.stateChanged, true);
  assertCompletedPokemon(event.variables.stat_data.pkm.party.slots[0], context, 'main', 'Mudsdale');
});
