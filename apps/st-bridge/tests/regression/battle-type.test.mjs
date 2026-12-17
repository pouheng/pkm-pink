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
