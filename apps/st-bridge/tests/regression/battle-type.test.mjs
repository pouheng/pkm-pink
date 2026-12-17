import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  clone,
  createRuntimeSandbox,
  loadCommonRuntime,
  runScript
} from '../helpers/load-pack-runtime.mjs';

async function createBattleFrontend() {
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
    player: { name: 'Tester', unlocks: {}, proficiency: 0, bonds: {} },
    party: {
      slots: [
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
