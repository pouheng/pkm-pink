import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  clone,
  createRuntimeSandbox,
  loadCommonRuntime
} from '../helpers/load-pack-runtime.mjs';

function setPath(root, path, value) {
  const parts = String(path).split('.');
  let current = root;
  for (const part of parts.slice(0, -1)) {
    if (!current[part] || typeof current[part] !== 'object') current[part] = {};
    current = current[part];
  }
  current[parts[parts.length - 1]] = value;
}

async function createSchemaWithEvents(product = 'main') {
  const context = createRuntimeSandbox({
    variables: {
      stat_data: {
        pkm: {
          npcs: {
            records: {
              gloria: { love: 10 }
            }
          }
        }
      }
    }
  });
  const listeners = new Map();
  context.eventOn = (eventName, listener) => {
    if (!listeners.has(eventName)) listeners.set(eventName, new Set());
    listeners.get(eventName).add(listener);
    return { stop: () => listeners.get(eventName)?.delete(listener) };
  };
  context.eventRemoveListener = (eventName, listener) => {
    listeners.get(eventName)?.delete(listener);
  };
  await loadCommonRuntime(context, product);
  return { context, listeners };
}

function emitMagicCommandParsed(listeners, variables, commands) {
  for (const listener of Array.from(listeners.get('mag_command_parsed') || [])) {
    listener(variables, commands);
  }
}

test('delta love for an NPC missing from records becomes an insert record', async () => {
  const { context, listeners } = await createSchemaWithEvents('main');
  const variables = {
    stat_data: {
      pkm: {
        npcs: {
          records: {
            gloria: { love: 10 }
          }
        }
      }
    }
  };
  const commands = [
    {
      type: 'add',
      args: ['pkm.npcs.records.raihan.love', '5'],
      full_match: '{"op":"delta","path":"/pkm/npcs/records/raihan/love","value":5}',
      reason: 'json_patch'
    }
  ];

  emitMagicCommandParsed(listeners, variables, commands);

  assert.equal(commands.length, 1);
  assert.equal(commands[0].type, 'insert');
  assert.deepEqual(Array.from(commands[0].args), ['pkm.npcs.records.raihan', '{"love":5}']);

  const value = JSON.parse(commands[0].args[1]);
  setPath(variables.stat_data, commands[0].args[0], value);
  const normalized = context.PKMMainSchemaRuntime.normalizePkmState(variables.stat_data.pkm);
  assert.equal(normalized.npcs.records.raihan.love, 5);
  assert.equal(normalized.npcs.records.gloria.love, 10);
});

test('newer MagVarUpdate bracket paths are repaired too', async () => {
  const { context, listeners } = await createSchemaWithEvents('main');
  const variables = {
    stat_data: {
      pkm: {
        npcs: {
          records: {
            gloria: { love: 10 }
          }
        }
      }
    }
  };
  const commands = [
    {
      type: 'add',
      args: ['["pkm"]["npcs"]["records"]["steven"]["love"]', '2'],
      full_match: '{"op":"delta","path":"/pkm/npcs/records/steven/love","value":2}',
      reason: 'json_patch'
    }
  ];

  emitMagicCommandParsed(listeners, variables, commands);

  assert.equal(commands.length, 1);
  assert.equal(commands[0].type, 'insert');
  assert.deepEqual(Array.from(commands[0].args), ['pkm.npcs.records.steven', '{"love":2}']);

  const value = JSON.parse(commands[0].args[1]);
  setPath(variables.stat_data, commands[0].args[0], value);
  const normalized = context.PKMMainSchemaRuntime.normalizePkmState(variables.stat_data.pkm);
  assert.equal(normalized.npcs.records.steven.love, 2);
  assert.equal(normalized.npcs.records.gloria.love, 10);
});

test('delta love for an existing NPC stays a plain delta', async () => {
  const { context, listeners } = await createSchemaWithEvents('main');
  const variables = {
    stat_data: { pkm: { npcs: { records: { gloria: { love: 10 } } } } }
  };
  const commands = [
    { type: 'add', args: ['pkm.npcs.records.gloria.love', '3'], reason: 'json_patch' }
  ];

  emitMagicCommandParsed(listeners, variables, commands);

  assert.equal(commands[0].type, 'add');
  assert.deepEqual(Array.from(commands[0].args), ['pkm.npcs.records.gloria.love', '3']);
});

test('repeated deltas for a missing NPC are combined into one insert', async () => {
  const { listeners } = await createSchemaWithEvents('main');
  const variables = { stat_data: { pkm: { npcs: { records: {} } } } };
  const commands = [
    { type: 'add', args: ['pkm.npcs.records.raihan.love', '5'], reason: 'json_patch' },
    { type: 'add', args: ['pkm.npcs.records.raihan.love', '2'], reason: 'json_patch' }
  ];

  emitMagicCommandParsed(listeners, variables, commands);

  assert.equal(commands.length, 1);
  assert.equal(commands[0].type, 'insert');
  assert.deepEqual(Array.from(commands[0].args), ['pkm.npcs.records.raihan', '{"love":7}']);
});

test('replace love for a missing NPC becomes an insert with the final value', async () => {
  const { listeners } = await createSchemaWithEvents('main');
  const variables = { stat_data: { pkm: { npcs: { records: {} } } } };
  const commands = [
    { type: 'set', args: ['pkm.npcs.records.kieran.love', '30'], reason: 'json_patch' }
  ];

  emitMagicCommandParsed(listeners, variables, commands);

  assert.equal(commands[0].type, 'insert');
  assert.deepEqual(Array.from(commands[0].args), ['pkm.npcs.records.kieran', '{"love":30}']);
});

test('non-NPC-love paths are left untouched', async () => {
  const { listeners } = await createSchemaWithEvents('main');
  const variables = { stat_data: { pkm: { npcs: { records: {} }, player: { proficiency: 0 } } } };
  const commands = [
    { type: 'add', args: ['pkm.player.proficiency', '5'], reason: 'json_patch' }
  ];

  emitMagicCommandParsed(listeners, variables, commands);

  assert.equal(commands[0].type, 'add');
  assert.deepEqual(Array.from(commands[0].args), ['pkm.player.proficiency', '5']);
});

test('universal schema also repairs missing NPC love deltas', async () => {
  const { listeners } = await createSchemaWithEvents('universal');
  const variables = { stat_data: { pkm: { npcs: { records: {} } } } };
  const commands = [
    { type: 'add', args: ['pkm.npcs.records.raihan.love', '5'], reason: 'json_patch' }
  ];

  emitMagicCommandParsed(listeners, variables, commands);

  assert.equal(commands[0].type, 'insert');
  assert.deepEqual(Array.from(commands[0].args), ['pkm.npcs.records.raihan', '{"love":5}']);
});

test('universal schema repairs newer bracket paths', async () => {
  const { listeners } = await createSchemaWithEvents('universal');
  const variables = { stat_data: { pkm: { npcs: { records: {} } } } };
  const commands = [
    { type: 'add', args: ['["pkm"]["npcs"]["records"]["steven"]["love"]', '2'], reason: 'json_patch' }
  ];

  emitMagicCommandParsed(listeners, variables, commands);

  assert.equal(commands[0].type, 'insert');
  assert.deepEqual(Array.from(commands[0].args), ['pkm.npcs.records.steven', '{"love":2}']);
});
