import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRuntimeSandbox, loadDashboardRuntime } from '../helpers/load-pack-runtime.mjs';

function decodeSetInputCommand(command) {
  assert.ok(command.startsWith('/setinput "'), `unexpected slash command: ${command}`);
  assert.ok(command.endsWith('"'), `unterminated slash command: ${command}`);
  const raw = command.slice('/setinput "'.length, -1);
  return raw.replace(/\\(["\\|{}])/g, '$1');
}

async function createHostHarness() {
  const context = createRuntimeSandbox({
    manualTimers: true,
    messages: [{ message_id: 1, message: 'latest' }]
  });
  await loadDashboardRuntime(context, 'main');

  const textarea = context.document.createElement('textarea');
  textarea.setAttribute('id', 'send_textarea');
  textarea.value = '';
  const slashCommands = [];
  context.triggerSlash = async (command) => {
    slashCommands.push(String(command));
    await new Promise((resolve) => setTimeout(resolve, 5));
    textarea.value = decodeSetInputCommand(String(command));
    return true;
  };

  const helpers = context.PKMCommonRuntime.startDashboardHost({
    product: 'main',
    version: 'test',
    pluginName: '[PKM Dashboard Test]'
  });
  await context.__memory.timers.tick(0);

  return { context, helpers, textarea, slashCommands };
}

test('dashboard actions append to the tavern input instead of overwriting each other', async () => {
  const harness = await createHostHarness();
  const bagNarrative = '【露營】\n- 在湖畔做了一頓咖哩飯，和隨行寶可夢一起吃了一餐。';
  const moveNarrative = [
    '[System Event: Tactical relocation confirmed]',
    "The dashboard has already applied this event's variable updates to the current message MVU state (stat_data.pkm).",
    "Follow the normal reply rule and include <UpdateVariable> (with <JSONPatch>[] when there are no other changes).",
    '',
    '[Narrative Request]',
    '【位置移動】玩家從 [1, 1] 移動到了 [2, 2]。'
  ].join('\n');

  const [first, second] = await Promise.all([
    harness.helpers.writeTavernInput(bagNarrative),
    harness.helpers.writeTavernInput(moveNarrative)
  ]);

  assert.equal(first.appended, false);
  assert.equal(second.appended, true);
  assert.equal(harness.textarea.value, `${bagNarrative}\n\n${moveNarrative}`);
  assert.equal(harness.slashCommands.length, 2);
  assert.equal(decodeSetInputCommand(harness.slashCommands[0]), bagNarrative);
  assert.equal(decodeSetInputCommand(harness.slashCommands[1]), `${bagNarrative}\n\n${moveNarrative}`);
});

test('repeated identical action is not duplicated and greeting replace still clears old input', async () => {
  const harness = await createHostHarness();

  await harness.helpers.writeTavernInput('步驟一');
  await harness.helpers.writeTavernInput('步驟二');
  const commandsBefore = harness.slashCommands.length;

  const duplicate = await harness.helpers.writeTavernInput('步驟二');
  assert.equal(duplicate.duplicate, true);
  assert.equal(duplicate.appended, false);
  assert.equal(harness.textarea.value, '步驟一\n\n步驟二');
  assert.equal(harness.slashCommands.length, commandsBefore);

  await harness.helpers.writeTavernInput('開場敘事', { mode: 'replace' });
  assert.equal(harness.textarea.value, '開場敘事');
});

test('existing manual input is preserved and special characters survive the slash command', async () => {
  const harness = await createHostHarness();
  harness.textarea.value = '玩家自己打的一句話';

  const payload = '【戰術背包結算】\n- 使用了 "好傷藥" | 剩下 {1} 個 \\ 路徑';
  await harness.helpers.writeTavernInput(payload);

  assert.equal(harness.textarea.value, `玩家自己打的一句話\n\n${payload}`);
  assert.equal(decodeSetInputCommand(harness.slashCommands.at(-1)), harness.textarea.value);
});

test('PKM_SET_TAVERN_INPUT messages from bag and map combine in one turn', async () => {
  const harness = await createHostHarness();
  const results = [];
  const source = {
    postMessage(message) {
      results.push(message);
    }
  };
  const sendMessage = (message) => {
    harness.context.dispatchEvent({
      type: 'message',
      data: message,
      source
    });
  };

  sendMessage({
    type: 'PKM_SET_TAVERN_INPUT',
    requestId: 'bag-1',
    source: 'dashboard-main:bag',
    text: '【露營】吃了一餐。'
  });
  sendMessage({
    type: 'PKM_SET_TAVERN_INPUT',
    requestId: 'map-1',
    source: 'dashboard-main:map-tactical',
    text: '【位置移動】往東走了一步。'
  });

  await new Promise((resolve) => setTimeout(resolve, 60));

  assert.equal(harness.textarea.value, '【露營】吃了一餐。\n\n【位置移動】往東走了一步。');
  const resultByRequest = new Map(results.filter((item) => item?.type === 'PKM_SET_TAVERN_INPUT_RESULT').map((item) => [item.requestId, item]));
  assert.equal(resultByRequest.get('bag-1')?.combined, false);
  assert.equal(resultByRequest.get('map-1')?.combined, true);
});
