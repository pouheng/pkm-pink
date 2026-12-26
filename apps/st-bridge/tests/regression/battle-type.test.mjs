import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  clone,
  createRuntimeSandbox,
  loadCommonRuntime,
  runScript
} from '../helpers/load-pack-runtime.mjs';

async function createBattleFrontend(options = {}) {
  const context = createRuntimeSandbox({
    messages: [{ message_id: 1, message: '' }]
  });
  await loadCommonRuntime(context, 'main');
  await runScript(context, 'packs/pkm-common/battle-frontend.mvuz.js');

  const ctx = context.PKMCommonRuntime.createPackContext({
    product: 'main',
    pluginName: '[Battle Type Test]',
    version: 'test',
    schemaRuntimeName: 'PKMMainSchemaRuntime',
    pokemonMode: 'avs'
  });

  const state = {
    settings: {},
    player: { name: 'Tester', unlocks: {}, proficiency: 0, bonds: {}, ...(options.player || {}) },
    party: {
      slots: options.partySlots || [
        {
          slot: 1,
          name: 'Pikachu',
          species: 'Pikachu',
          lv: 50,
          quality: 'high',
          gender: 'M',
          ability: 'Static',
          moves: ['Thunderbolt'],
          stats_meta: {
            ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
            ev_level: 0
          }
        }
      ]
    },
    box: { boxes: [{ id: 'box_01', name: 'Box 1', slots: [] }], indexes: {} },
    world: {},
    npcs: { records: {} }
  };

  const stateService = {
    async loadState() {
      return clone(state, {});
    }
  };

  return context.PKMCommonRuntime.createBattleFrontend(ctx, stateService, {});
}

function battleMessage(battleJson) {
  return `Story text.\n\n<PKM_BATTLE>\n${JSON.stringify(battleJson)}\n</PKM_BATTLE>`;
}

const wildBattle = {
  difficulty: 'normal',
  p1: { entrants: [{ name: 'player' }] },
  p2: {
    entrants: [
      {
        name: 'Gligar',
        type: 'wild',
        party: [
          {
            name: 'Gligar',
            lv: 56,
            gender: 'M',
            quality: 'medium',
            nature: 'Impish',
            ability: 'Hyper Cutter',
            moves: ['Earthquake', 'X-Scissor', 'Knock Off', 'Roost']
          }
        ]
      }
    ],
    lines: { start: 'hi', win: 'win', lose: 'lose' }
  }
};

const doubleBattle = {
  ...wildBattle,
  battle_type: 'double'
};

test('player held mega stone aliases and localized names are canonicalized for battle', async () => {
  for (const rawItem of ['Garchompite', 'garchompit', '烈咬陆鲨进化石']) {
    const battle = await createBattleFrontend({
      partySlots: [
        {
          slot: 1,
          name: 'Garchomp',
          species: 'Garchomp',
          lv: 100,
          quality: 'high',
          gender: 'M',
          ability: 'Rough Skin',
          item: rawItem,
          mechanic: null,
          moves: ['Earthquake'],
          stats_meta: {
            ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
            ev_level: 0
          }
        }
      ]
    });
    const result = await battle.processBattleContent(battleMessage(wildBattle));
    assert.equal(result.battleJson.player.party[0].item, 'Garchompite', `${rawItem} normalizes to canonical mega stone`);
  }
});

test('a wild PKM_BATTLE without battle_type stays single', async () => {
  const battle = await createBattleFrontend();
  const result = await battle.processBattleContent(battleMessage(wildBattle));
  assert.equal(result.changed, true);
  assert.equal(result.battleJson.battle_type, undefined);
  assert.equal(result.battleJson.enemy.type, 'wild');
  assert.equal(result.battleJson.party.length, 1);
});

test('an explicit battle_type double is forwarded', async () => {
  const battle = await createBattleFrontend();
  const result = await battle.processBattleContent(battleMessage(doubleBattle));
  assert.equal(result.changed, true);
  assert.equal(result.battleJson.battle_type, 'double');
});

const trainerSingleBattle = {
  difficulty: 'easy',
  p1: { entrants: [{ name: 'player' }] },
  p2: {
    entrants: [
      {
        name: 'Rain Challenger',
        type: 'trainer',
        party: [
          { name: 'Luxray', lv: 34, ability: 'Intimidate', moves: ['Crunch', 'Spark'] },
          { name: 'Mismagius', lv: 33, ability: 'Levitate', moves: ['Shadow Ball'] },
          { name: 'Honchkrow', lv: 35, ability: 'Super Luck', moves: ['Night Slash'] }
        ]
      }
    ],
    lines: { start: 'hi', win: 'win', lose: 'lose' }
  }
};

test('a 3v3 trainer PKM_BATTLE without battle_type stays single', async () => {
  const battle = await createBattleFrontend();
  const result = await battle.processBattleContent(battleMessage(trainerSingleBattle));
  assert.equal(result.changed, true);
  assert.equal(result.battleJson.battle_type, undefined);
  assert.equal(result.battleJson.enemy.type, 'trainer');
  assert.equal(result.battleJson.party.length, 3);
});

test('reprocessing repairs a legacy injected double battle frontend', async () => {
  const battle = await createBattleFrontend();
  const stale = `${battleMessage(trainerSingleBattle)}\n\n<PKM_FRONTEND>\n${JSON.stringify({ battle_type: 'double' })}\n</PKM_FRONTEND>`;
  const result = await battle.processBattleContent(stale);
  assert.equal(result.changed, true);
  assert.equal(result.battleJson.battle_type, undefined);
  assert.match(result.content, /<PKM_FRONTEND>\n/);
  assert.doesNotMatch(result.content, /"battle_type":"double"/);
});

test('double_ally marks the AI teammate party and caps the player side at six', async () => {
  const makeSlot = (slot, name) => ({
    slot,
    name,
    species: name,
    lv: 60,
    quality: 'high',
    gender: 'M',
    ability: 'Pressure',
    moves: ['Tackle'],
    stats_meta: {
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      ev_level: 0
    }
  });
  const battle = await createBattleFrontend({
    partySlots: [makeSlot(1, 'Pikachu'), makeSlot(2, 'Charizard')]
  });
  const doubleAllyBattle = {
    difficulty: 'hard',
    battle_type: 'double_ally',
    p1: {
      entrants: [
        { name: 'player', party: ['Pikachu', 'Charizard'] },
        {
          name: 'Dawn',
          type: 'ally',
          party: [
            { name: 'Togekiss', lv: 60, moves: ['Air Slash'] },
            { name: 'Mamoswine', lv: 60, moves: ['Icicle Crash'] },
            { name: 'Milotic', lv: 60, moves: ['Scald'] },
            { name: 'Lucario', lv: 60, moves: ['Aura Sphere'] },
            { name: 'Roserade', lv: 60, moves: ['Energy Ball'] }
          ]
        }
      ]
    },
    p2: {
      entrants: [
        {
          name: 'Veteran A',
          type: 'trainer',
          party: [{ name: 'Garchomp', lv: 60, moves: ['Earthquake'] }]
        },
        {
          name: 'Veteran B',
          type: 'trainer',
          party: [{ name: 'Gyarados', lv: 60, moves: ['Waterfall'] }]
        }
      ],
      lines: { start: '...', win: '...', lose: '...', escape: '...' }
    }
  };
  const result = await battle.processBattleContent(battleMessage(doubleAllyBattle));
  assert.equal(result.changed, true);
  assert.equal(result.battleJson.battle_type, 'double_ally');
  assert.equal(result.battleJson.player.allyName, 'Dawn');
  assert.ok(result.battleJson.player.party.length <= 6, 'combined player side stays at 6 or fewer');
  const allyPokemon = result.battleJson.player.party.filter((pokemon) => pokemon.ally === true);
  const ownPokemon = result.battleJson.player.party.filter((pokemon) => pokemon.ally === false);
  assert.equal(allyPokemon.length, 4, 'ally allocation is preserved after trimming to six');
  assert.equal(ownPokemon.length, 2, 'player allocation is preserved');
  assert.ok(allyPokemon.every((pokemon) => pokemon.trainer === 'Dawn'), 'ally Pokemon keep ally trainer metadata');
  assert.ok(ownPokemon.every((pokemon) => pokemon.trainer === 'player'), 'own Pokemon keep player trainer metadata');
});

test('a double_ally alias is normalized to double_ally', async () => {
  const battle = await createBattleFrontend();
  const aliased = {
    ...doubleBattle,
    battle_type: 'partner-double'
  };
  const result = await battle.processBattleContent(battleMessage(aliased));
  assert.equal(result.battleJson.battle_type, 'double_ally');
});

test('Steven named Metagross preset always marks it shiny and mega', async () => {
  const battle = await createBattleFrontend();
  const stevenBattle = {
    difficulty: 'expert',
    battle_type: 'double',
    p1: { entrants: [{ name: 'player' }] },
    p2: {
      entrants: [
        {
          name: 'Steven',
          type: 'trainer',
          tier: 4,
          party: ['Metagross', 'Skarmory']
        }
      ],
      lines: { start: '...', win: '...', lose: '...', escape: '...' }
    }
  };
  const result = await battle.processBattleContent(battleMessage(stevenBattle));
  assert.equal(result.changed, true);
  const metagross = result.battleJson.party.find((pokemon) => pokemon.name === 'Metagross');
  assert.ok(metagross, 'Metagross exists in Steven party');
  assert.equal(metagross.shiny, true);
  assert.equal(metagross.mechanic, 'mega');
  assert.equal(metagross.mega_target, 'metagrossmega');
  assert.equal(metagross.item, 'Metagrossite');
});

test('a lazy named Battle Tower opponent still gets its ace gimmick preset', async () => {
  const battle = await createBattleFrontend();
  const lazyRedBattle = {
    difficulty: 'expert',
    battle_type: 'double',
    p1: { entrants: [{ name: 'player' }] },
    p2: {
      entrants: [
        {
          name: 'Red',
          type: 'trainer',
          tier: 4,
          party: ['Pikachu', 'Charizard', 'Blastoise', 'Venusaur', 'Snorlax', 'Lapras']
        }
      ],
      lines: { start: '...', win: '...', lose: '...', escape: '...' }
    }
  };
  const result = await battle.processBattleContent(battleMessage(lazyRedBattle));
  assert.equal(result.changed, true);
  const charizard = result.battleJson.party.find((pokemon) => pokemon.name === 'Charizard');
  assert.ok(charizard, 'Charizard exists in Red party');
  assert.equal(charizard.mechanic, 'mega');
  assert.equal(charizard.mega_target, 'charizardmegax');
  assert.equal(charizard.item, 'Charizardite X');
  assert.equal(result.battleJson.enemy.unlocks.enable_mega, true);
  const pikachu = result.battleJson.party.find((pokemon) => pokemon.name === 'Pikachu');
  assert.equal(pikachu.mechanic, undefined);
});
