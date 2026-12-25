import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import {
  createBagHarness,
  createMemoryStorage,
  loadRealPokedexSubset,
  makeTestDb,
  makeTestPokemon
} from '../helpers/bag-ui-harness.mjs';

function itemLabel(harness, id) {
  const item = harness.context.PKM_BAG_CATALOG.getItem(id);
  return item ? (item.cn || item.name || item.id) : id;
}

function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

function stealEventData(h, target) {
  return h.dragStart(target);
}

function fnvHash(str) {
  let hash = 2166136261;
  for (let index = 0; index < str.length; index += 1) {
    hash ^= str.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function craftExchangeCode(payload) {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return `PKM1.${encoded}.${fnvHash(encoded)}`;
}

test('tactical bag stays locked until unlocked and opens without mutating state', () => {
  const locked = createBagHarness({ db: makeTestDb({ unlocked: false }) });
  locked.open();
  assert.equal(locked.denied.length, 1);
  assert.equal(locked.overlay, null);
  assert.equal(locked.html, '');

  const unlocked = createBagHarness({ db: makeTestDb({ party: { 1: makeTestPokemon('Bulbasaur', 1) } }) });
  unlocked.open();
  assert.ok(unlocked.overlay);
  assert.ok(unlocked.html.includes('戰術背包'));
  assert.equal(unlocked.actions.length, 0);
  assert.equal(unlocked.tavernInputs.length, 0);
});

test('opening the bag asks the host for a wide desktop overlay and closing restores it', () => {
  const posted = [];
  const h = createBagHarness({
    db: makeTestDb({ party: { 1: makeTestPokemon('Bulbasaur', 1) } }),
    parent: { postMessage(message) { posted.push(message); } }
  });
  h.open();
  assert.deepEqual(plain(posted[0]), { type: 'PKM_BAG_FULLSCREEN', fullscreen: true });
  h.click(h.buttonTarget('data-bag-close', '1'));
  assert.deepEqual(plain(posted[posted.length - 1]), { type: 'PKM_BAG_FULLSCREEN', fullscreen: false });
});

test('closing with unsaved changes asks for confirmation and discards draft when accepted', () => {
  let answer = false;
  const h = createBagHarness({
    db: makeTestDb({
      party: { 1: makeTestPokemon('Bulbasaur', 1) },
      items: { leftovers: 1 }
    }),
    confirm: () => answer
  });
  h.open();
  h.click(h.buttonTarget('data-bag-close', '1'));
  assert.equal(h.overlay, null);
  assert.equal(h.confirms.length, 0, 'clean draft closes without confirmation');

  h.open();
  h.click(h.bagItemTarget('leftovers'));
  h.click(h.monCardTarget('party', 'slot1'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.html.includes('待結算變更'));

  h.click(h.buttonTarget('data-bag-close', '1'));
  assert.equal(h.confirms.length, 1);
  assert.ok(h.overlay, 'cancelling confirmation keeps the bag open');
  assert.ok(h.html.includes('待結算變更'));

  answer = true;
  h.click(h.buttonTarget('data-bag-close', '1'));
  assert.equal(h.confirms.length, 2);
  assert.equal(h.overlay, null);
  assert.equal(h.actions.length, 0);
  assert.equal(h.tavernInputs.length, 0);
  assert.equal(h.db.party.slot1.item, null, 'discarded draft did not edit db');

  h.open();
  assert.ok(!h.html.includes('待結算變更'), 'reopening starts a fresh snapshot');
  assert.ok(!h.html.includes(`data-held-mon="party" data-held-key="slot1"`));
});

test('settling with no effective changes closes without action or tavern input', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      credits: 5000,
      bp: 50,
      party: { 1: makeTestPokemon('Bulbasaur', 1) },
      items: { leftovers: 1 }
    })
  });
  h.open();
  await h.settleAndWait();
  assert.equal(h.lastNotice().type, 'info');
  assert.ok(h.lastNotice().message.includes('沒有實際變更'));
  assert.equal(h.overlay, null);
  assert.equal(h.actions.length, 0);
  assert.equal(h.tavernInputs.length, 0);

  h.open();
  stealEventData(h, h.bagItemTarget('leftovers'));
  h.drop(h.monCardTarget('party', 'slot1'));
  assert.ok(h.html.includes('待結算變更'));
  h.click(h.heldTarget('party', 'slot1'));
  h.click(h.bagGridTarget());
  assert.ok(!h.html.includes('待結算變更'), 'equip then unequip restores baseline');
  await h.settleAndWait();
  assert.equal(h.lastNotice().type, 'info');
  assert.equal(h.actions.length, 0);
  assert.equal(h.tavernInputs.length, 0);
});

test('shop gates by location, supports C and BP currencies and rejects invalid purchases', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      credits: 5000,
      bp: 80,
      party: { 1: makeTestPokemon('Bulbasaur', 1) },
      location: { x: 1, y: 1 }
    })
  });
  h.open();
  h.click(h.buttonTarget('data-tab', 'shop'));
  assert.ok(h.html.includes('对战塔 · 补给柜台'));
  assert.ok(h.html.includes('data-currency="C"'));
  assert.ok(h.html.includes('data-currency="BP"'));
  assert.ok(h.html.includes('data-buy="battle_tower|C|bottlecap"'));

  h.click(h.buttonTarget('data-buy', 'battle_tower|C|bottlecap'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.html.includes('2000'), 'C balance updates in header');
  assert.ok(h.notices.some((n) => String(n.message).includes(itemLabel(h, 'bottlecap'))));

  h.click(h.buttonTarget('data-currency', 'BP'));
  assert.ok(h.html.includes('data-currency="BP"'));
  assert.ok(h.html.includes('data-buy="battle_tower|BP|bottlecap"'));
  h.click(h.buttonTarget('data-buy', 'battle_tower|BP|bottlecap'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.html.includes('55'), 'BP balance 80 -> 55');

  h.click(h.buttonTarget('data-buy', 'battle_tower|BP|goldbottlecap'));
  assert.equal(h.lastNotice().type, 'error');
  assert.ok(h.lastNotice().message.includes('BP 不足'));

  h.clearNotices();
  h.click(h.buttonTarget('data-buy', 'battle_tower|BP|leftovers'));
  assert.equal(h.lastNotice().type, 'warning');

  h.clearNotices();
  h.click(h.buttonTarget('data-buy', 'battle_tower|C|masterball'));
  assert.equal(h.lastNotice().type, 'warning');

  h.clearNotices();
  h.click(h.buttonTarget('data-buy', 'battle_tower|C|abilitypatch'));
  assert.equal(h.lastNotice().type, 'error');
  assert.ok(h.lastNotice().message.includes('C 點不足'));

  await h.settleAndWait();
  assert.equal(h.actions.length, 1);
  assert.equal(h.tavernInputs.length, 1);
  const payload = h.actions[0].payload;
  assert.deepEqual(Object.keys(payload).sort(), ['bagItems', 'bp', 'credits']);
  assert.equal(payload.credits, 2000);
  assert.equal(payload.bp, 55);
  assert.deepEqual(payload.bagItems, { bottlecap: 2 });
  assert.equal(payload.partySlots, undefined);
  assert.equal(payload.boxSlots, undefined);
  assert.equal(h.tavernInputs[0].text.split('\n- ').length, 4, 'three change lines');
  assert.equal(h.tavernInputs[0].meta.source, 'test:bag');
  assert.equal(h.db.player.credits, 2000);
  assert.equal(h.db.player.bp, 55);
  assert.deepEqual(plain(h.db.player.bag.items), { bottlecap: 2 });
});

test('buying multiple items keeps the shop scroll position instead of jumping to the top', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      credits: 10000,
      party: { 1: makeTestPokemon('Bulbasaur', 1) },
      location: { x: 1, y: 1 }
    })
  });
  h.open();
  h.click(h.buttonTarget('data-tab', 'shop'));
  const body = h.scrollable('.pkm-bag-body');
  body.scrollTop = 480;
  h.click(h.buttonTarget('data-buy', 'battle_tower|C|bottlecap'));
  assert.equal(body.scrollTop, 480, 'shop scroll position survives a purchase re-render');
  h.click(h.buttonTarget('data-buy', 'battle_tower|C|bottlecap'));
  assert.equal(body.scrollTop, 480, 'repeated purchases stay in place');
  assert.equal(h.lastNotice().type, 'success');
  await h.settleAndWait();
  assert.deepEqual(plain(h.actions[0].payload.bagItems), { bottlecap: 2 });
  assert.equal(h.actions[0].payload.credits, 4000);
});

test('non-tower shop applies multiplier, blocks BP and rejects remote purchases', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      credits: 5000,
      bp: 100,
      party: { 1: makeTestPokemon('Bulbasaur', 1) },
      location: { x: 1, y: 16 }
    })
  });
  h.open();
  h.click(h.buttonTarget('data-tab', 'shop'));
  assert.ok(h.html.includes('银杏商会流动摊车'));
  assert.ok(!h.html.includes('data-currency="BP"'), 'non-tower shop hides BP toggle');

  h.click(h.buttonTarget('data-buy', 'ginkgo_cart|C|leftovers'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('4320'), '3200 * 1.35 rounded');

  h.clearNotices();
  h.click(h.buttonTarget('data-buy', 'ginkgo_cart|C|leftovers'));
  assert.equal(h.lastNotice().type, 'error');
  assert.ok(h.lastNotice().message.includes('C 點不足'));

  h.clearNotices();
  h.click(h.buttonTarget('data-buy', 'ginkgo_cart|BP|bottlecap'));
  assert.equal(h.lastNotice().type, 'warning');

  h.clearNotices();
  h.click(h.buttonTarget('data-buy', 'battle_tower|C|bottlecap'));
  assert.equal(h.lastNotice().type, 'warning');
  assert.ok(h.lastNotice().message.includes('不在這間商店附近'));

  h.clearNotices();
  h.click(h.buttonTarget('data-shop', 'battle_tower'));
  assert.equal(h.lastNotice().type, 'warning');

  await h.settleAndWait();
  assert.equal(h.actions.length, 1);
  assert.deepEqual(h.actions[0].payload, {
    credits: 680,
    bagItems: { leftovers: 1 }
  });
});

test('shop handles far and missing coordinates without allowing purchases', async () => {
  const far = createBagHarness({
    db: makeTestDb({
      party: { 1: makeTestPokemon('Bulbasaur', 1) },
      location: { x: 99, y: 99 }
    })
  });
  far.open();
  far.click(far.buttonTarget('data-tab', 'shop'));
  assert.ok(far.html.includes('附近沒有商店'));
  far.click(far.buttonTarget('data-buy', 'battle_tower|C|bottlecap'));
  assert.equal(far.lastNotice().type, 'warning');
  assert.equal(far.actions.length, 0);

  const missing = createBagHarness({
    db: makeTestDb({
      party: { 1: makeTestPokemon('Bulbasaur', 1) },
      location: {}
    })
  });
  missing.open();
  missing.click(missing.buttonTarget('data-tab', 'shop'));
  assert.ok(missing.html.includes('尚未取得目前地圖座標'));

  const invalid = createBagHarness({
    db: makeTestDb({
      party: { 1: makeTestPokemon('Bulbasaur', 1) },
      location: { x: 'abc', y: 1 }
    })
  });
  invalid.open();
  invalid.click(invalid.buttonTarget('data-tab', 'shop'));
  assert.ok(invalid.html.includes('尚未取得目前地圖座標'));
});

test('shop stops purchases at the 999 bag stack limit', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      credits: 5000,
      party: { 1: makeTestPokemon('Bulbasaur', 1) },
      items: { leftovers: 999 },
      location: { x: 2, y: -2 }
    })
  });
  h.open();
  h.click(h.buttonTarget('data-tab', 'shop'));
  h.click(h.buttonTarget('data-buy', 'wares_general|C|leftovers'));
  assert.equal(h.lastNotice().type, 'warning');
  assert.ok(h.lastNotice().message.includes('999'));
  assert.ok(h.html.includes('5000'), 'credits not deducted when bag is full');

  h.click(h.buttonTarget('data-buy', 'wares_general|C|hpup'));
  assert.equal(h.lastNotice().type, 'success');
  await h.settleAndWait();
  const payload = h.actions[0].payload;
  assert.equal(payload.credits, 5000 - h.context.PKM_BAG_CATALOG.getItem('hpup').price);
  assert.deepEqual(payload.bagItems, { leftovers: 999, hpup: 1 });
});

test('dialogue-obtained mega stone with legacy garchompit key can be equipped and settled', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      party: { 1: makeTestPokemon('Garchomp', 1) },
      items: { garchompit: 1 }
    })
  });
  h.open();
  const def = h.context.PKM_BAG_CATALOG.getItem('garchompit');
  assert.equal(def.id, 'garchompite');
  assert.ok(h.html.includes(def.cn), 'bag shows the canonical Chinese name');
  assert.ok(h.html.includes('data-bag-item="garchompite"'), 'legacy bag key normalizes to catalog id');

  h.click(h.bagItemTarget('garchompite'));
  h.click(h.monCardTarget('party', 'slot1'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes(def.cn));
  assert.ok(!h.lastNotice().message.includes('找不到這個道具'));
  assert.ok(h.html.includes('待結算變更'));

  await h.settleAndWait();
  assert.equal(h.actions.length, 1);
  const payload = h.actions[0].payload;
  assert.equal(payload.partySlots[0].item, 'Garchompite');
  assert.deepEqual(payload.bagItems, {});
});

test('bag notifications layer above the tactical bag overlay', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const uiSource = readFileSync(path.resolve(root, 'shared/dashboard/ui-common.js'), 'utf8');
  const cssSource = readFileSync(path.resolve(root, 'shared/dashboard/bag-manager.css'), 'utf8');
  const notifZ = Number((uiSource.match(/notif\.className\s*=\s*['"]mpm-notification['"][\s\S]*?z-index:\s*(\d+)/) || [])[1]);
  const overlayZ = Number((cssSource.match(/\.pkm-bag-overlay\s*\{[\s\S]*?z-index:\s*(\d+)/) || [])[1]);
  assert.ok(Number.isFinite(notifZ) && Number.isFinite(overlayZ));
  assert.ok(notifZ > overlayZ, `notification z-index ${notifZ} must exceed overlay z-index ${overlayZ}`);
  assert.ok(uiSource.includes("document.querySelectorAll('.mpm-notification').forEach((el) => el.remove())"));
});

test('inventory drag equips, swaps held items and unequips into the bag', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      party: {
        1: makeTestPokemon('Bulbasaur', 1, { item: 'Leftovers' }),
        2: makeTestPokemon('Rattata', 2)
      },
      items: { leftovers: 2, choiceband: 2, hpup: 1 }
    })
  });
  h.open();

  const equipTransfer = h.dragStart(h.bagItemTarget('choiceband'));
  h.drop(h.monCardTarget('party', 'slot1'), equipTransfer);
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes(itemLabel(h, 'choiceband')));
  assert.ok(h.html.includes('待結算變更'));

  const swapTransfer = h.dragStart(h.heldTarget('party', 'slot1'));
  h.drop(h.monCardTarget('party', 'slot2'), swapTransfer);
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('交換了持有物'));

  const unequipTransfer = h.dragStart(h.heldTarget('party', 'slot2'));
  h.drop(h.bagGridTarget(), unequipTransfer);
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('已收回背包'));

  await h.settleAndWait();
  assert.equal(h.actions.length, 1);
  const payload = h.actions[0].payload;
  assert.deepEqual(payload.bagItems, { leftovers: 3, choiceband: 2, hpup: 1 });
  assert.equal(payload.partySlots[0].item, null);
  assert.equal(payload.partySlots[1].item, null);
  assert.ok(h.tavernInputs[0].text.includes('持有物'));
});

test('inventory click flow equips and unequips and rejects invalid held items', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      party: { 1: makeTestPokemon('Bulbasaur', 1) },
      items: { leftovers: 1, hpup: 1 }
    })
  });
  h.open();
  h.click(h.bagItemTarget('hpup'));
  h.click(h.monCardTarget('party', 'slot1'));
  assert.equal(h.lastNotice().type, 'warning');
  assert.ok(h.lastNotice().message.includes('不是可攜帶道具'));
  assert.ok(!h.html.includes('待結算變更'));

  h.click(h.bagItemTarget('leftovers'));
  h.click(h.monCardTarget('party', 'slot1'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.html.includes('待結算變更'));

  h.click(h.heldTarget('party', 'slot1'));
  h.click(h.monCardTarget('party', 'slot3', true));
  assert.equal(h.lastNotice().type, 'warning');
  assert.ok(h.lastNotice().message.includes('目標位置是空的'));

  h.click(h.bagGridTarget());
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(!h.html.includes('待結算變更'), 'item returned to its original bag slot');

  h.clearNotices();
  h.click(h.bagItemTarget('leftovers'));
  h.click(h.monCardTarget('party', 'slot1'));
  h.click(h.heldTarget('party', 'slot1'));
  h.click(h.bagItemTarget('hpup'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(!h.html.includes('待結算變更'), 'clicking a bag item while holding an item returns it');
});

test('inventory validates swap targets, duplicate holds and 999 bag limits', async () => {
  const duplicate = createBagHarness({
    db: makeTestDb({
      party: {
        1: makeTestPokemon('Bulbasaur', 1, { item: 'Leftovers' }),
        2: { slot: 2, name: null }
      },
      items: { leftovers: 1 }
    })
  });
  duplicate.open();
  const sameTransfer = duplicate.dragStart(duplicate.bagItemTarget('leftovers'));
  duplicate.drop(duplicate.monCardTarget('party', 'slot1'), sameTransfer);
  assert.equal(duplicate.lastNotice().type, 'info');
  assert.ok(!duplicate.html.includes('待結算變更'), 'equipping the same held item is a no-op');

  duplicate.clearNotices();
  const emptyTransfer = duplicate.dragStart(duplicate.heldTarget('party', 'slot1'));
  duplicate.drop(duplicate.monCardTarget('party', 'slot2', true), emptyTransfer);
  assert.equal(duplicate.lastNotice().type, 'warning');
  assert.ok(duplicate.lastNotice().message.includes('目標位置是空的'));

  duplicate.clearNotices();
  const bagTransfer = duplicate.dragStart(duplicate.bagItemTarget('leftovers'));
  duplicate.drop(duplicate.bagGridTarget(), bagTransfer);
  assert.equal(duplicate.lastNotice().type, 'info');
  assert.ok(duplicate.lastNotice().message.includes('只有寶可夢持有'));

  const fullBag = createBagHarness({
    db: makeTestDb({
      party: {
        1: makeTestPokemon('Bulbasaur', 1, { item: 'Leftovers' }),
        2: makeTestPokemon('Rattata', 2)
      },
      items: { leftovers: 999, choiceband: 1 }
    })
  });
  fullBag.open();
  const returnTransfer = fullBag.dragStart(fullBag.heldTarget('party', 'slot1'));
  fullBag.drop(fullBag.bagGridTarget(), returnTransfer);
  assert.equal(fullBag.lastNotice().type, 'warning');
  assert.equal(fullBag.db.party.slot1.item, 'Leftovers');

  fullBag.clearNotices();
  const replaceTransfer = fullBag.dragStart(fullBag.bagItemTarget('choiceband'));
  fullBag.drop(fullBag.monCardTarget('party', 'slot1'), replaceTransfer);
  assert.equal(fullBag.lastNotice().type, 'warning');
  assert.ok(!fullBag.html.includes('待結算變更'), 'full bag prevents replacing held item');
  await fullBag.settleAndWait();
  assert.equal(fullBag.actions.length, 0);
  assert.equal(fullBag.tavernInputs.length, 0);

  await duplicate.settleAndWait();
  assert.equal(duplicate.actions.length, 0);
});

test('party and box drag targets move Pokémon, swap positions and normalize lead flags', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      party: {
        1: makeTestPokemon('Bulbasaur', 1),
        2: makeTestPokemon('Rattata', 2, { isLead: false })
      },
      box: {
        storage_01: makeTestPokemon('Pidgey', 0, { slot: undefined, isLead: false })
      }
    })
  });
  h.open();
  assert.ok(h.html.includes('data-mon-key="storage_02"'), 'empty cloud box slot is a drop target');
  assert.ok(h.html.includes('空位 · BOX 2'));

  const toBox = h.dragStart(h.monCardTarget('party', 'slot1'));
  h.drop(h.monCardTarget('box', 'storage_02', true), toBox);
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('交換寶可夢位置'));

  await h.settleAndWait();
  assert.equal(h.actions.length, 1);
  const payload = h.actions[0].payload;
  assert.deepEqual(Object.keys(payload).sort(), ['boxSlots', 'partySlots']);
  assert.equal(payload.partySlots[0].name, null);
  assert.equal(payload.partySlots[1].name, 'Rattata');
  assert.equal(payload.partySlots[1].isLead, true);
  assert.deepEqual(payload.boxSlots.map((pokemon) => pokemon.name), ['Pidgey', 'Bulbasaur']);
  assert.equal(payload.boxSlots[0].isLead, false);
  assert.equal(payload.boxSlots[1].isLead, false);
  assert.equal(payload.boxSlots[1].slot, undefined);
  assert.ok(h.db.party.slot1.name === null);

  h.open();
  assert.ok(!h.html.includes('待結算變更'), 'settled state becomes the new snapshot');
  assert.ok(h.html.includes('Rattata'));

  const toParty = h.dragStart(h.monCardTarget('box', 'storage_01'));
  h.drop(h.monCardTarget('party', 'slot1', true), toParty);
  await h.settleAndWait();
  const secondPayload = h.actions[1].payload;
  assert.equal(secondPayload.partySlots[0].name, 'Pidgey');
  assert.equal(secondPayload.partySlots[0].isLead, false);
  assert.equal(secondPayload.partySlots[1].name, 'Rattata');
  assert.equal(secondPayload.partySlots[1].isLead, true, 'existing lead remains lead');
  assert.deepEqual(secondPayload.boxSlots.map((pokemon) => pokemon.name), ['Bulbasaur']);

  const swapped = createBagHarness({
    db: makeTestDb({
      party: { 1: makeTestPokemon('Bulbasaur', 1) },
      box: { storage_01: makeTestPokemon('Pidgey', 0, { slot: undefined, isLead: false }) }
    })
  });
  swapped.open();
  const transfer = swapped.dragStart(swapped.monCardTarget('party', 'slot1'));
  swapped.drop(swapped.monCardTarget('box', 'storage_01'), transfer);
  await swapped.settleAndWait();
  const swapPayload = swapped.actions[0].payload;
  assert.equal(swapPayload.partySlots[0].name, 'Pidgey');
  assert.equal(swapPayload.partySlots[0].isLead, true);
  assert.equal(swapPayload.boxSlots[0].name, 'Bulbasaur');
});

test('dragend clears stale drag state and dragover highlights targets', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      party: {
        1: makeTestPokemon('Bulbasaur', 1),
        2: makeTestPokemon('Rattata', 2, { isLead: false })
      }
    })
  });
  h.open();
  const target = h.monCardTarget('party', 'slot2');
  h.dragOver(target);
  assert.equal(target.classList.contains('drop-hot'), true);
  h.dragLeave(target);
  assert.equal(target.classList.contains('drop-hot'), false);

  h.dragStart(h.monCardTarget('party', 'slot1'));
  h.dragEnd();
  h.drop(h.monCardTarget('party', 'slot2'));
  assert.ok(!h.html.includes('待結算變更'), 'cancelled drag must not leave stale dragSpec');
  assert.equal(h.actions.length, 0);
});

test('inventory renders party, box and bag in three-column order with mobile panel tabs', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      party: { 1: makeTestPokemon('Bulbasaur', 1) },
      box: { storage_01: makeTestPokemon('Pidgey', 0, { slot: undefined, isLead: false }) },
      items: { leftovers: 1 }
    })
  });
  h.open();
  const partyIndex = h.html.indexOf('data-inv-panel="party"');
  const boxIndex = h.html.indexOf('data-inv-panel="box"');
  const bagIndex = h.html.indexOf('data-inv-panel="bag"');
  assert.ok(partyIndex >= 0 && boxIndex > partyIndex && bagIndex > boxIndex,
    'desktop columns are ordered party -> box -> bag');
  assert.ok(h.html.includes('class="pkm-bag-inventory-layout"'));
  assert.ok(h.html.includes('data-inv-switch="party"'));
  assert.ok(h.html.includes('data-inv-switch="box"'));
  assert.ok(h.html.includes('data-inv-switch="bag"'));
  assert.match(h.html, /pkm-bag-inv-party mobile-active/);
  assert.doesNotMatch(h.html, /pkm-bag-inv-box mobile-active/);
  assert.doesNotMatch(h.html, /pkm-bag-inv-bag mobile-active/);
  assert.ok(h.html.includes('pkm-bag-hint-desktop'));
  assert.ok(h.html.includes('pkm-bag-hint-mobile'));

  h.click(h.buttonTarget('data-inv-switch', 'box'));
  assert.match(h.html, /pkm-bag-inv-box mobile-active/);
  assert.doesNotMatch(h.html, /pkm-bag-inv-party mobile-active/);
  assert.doesNotMatch(h.html, /pkm-bag-inv-bag mobile-active/);

  h.click(h.buttonTarget('data-inv-switch', 'bag'));
  assert.match(h.html, /pkm-bag-inv-bag mobile-active/);
  assert.doesNotMatch(h.html, /pkm-bag-inv-box mobile-active/);
});

test('click-based Pokémon movement swaps and moves across party and box without dragging', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      party: {
        1: makeTestPokemon('Bulbasaur', 1),
        2: makeTestPokemon('Rattata', 2, { isLead: false })
      },
      box: {
        storage_01: makeTestPokemon('Pidgey', 0, { slot: undefined, isLead: false })
      }
    })
  });
  h.open();

  h.click(h.monCardTarget('party', 'slot1'));
  assert.ok(h.html.includes('已選取寶可夢：Bulbasaur'));
  assert.ok(h.html.includes('pkm-bag-mon move-selected'));

  h.click(h.monCardTarget('party', 'slot1'));
  assert.ok(!h.html.includes('pkm-bag-selection-bar'), 'tapping the selected mon again cancels selection');
  assert.ok(!h.html.includes('待結算變更'));

  h.click(h.monCardTarget('party', 'slot1'));
  h.click(h.monCardTarget('box', 'storage_02', true));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('交換寶可夢位置'));
  assert.ok(!h.html.includes('pkm-bag-selection-bar'));
  assert.ok(h.html.includes('待結算變更'));

  h.click(h.monCardTarget('box', 'storage_01'));
  assert.ok(h.html.includes('已選取寶可夢：Pidgey'));
  h.click(h.monCardTarget('party', 'slot2'));
  assert.equal(h.lastNotice().type, 'success');

  await h.settleAndWait();
  assert.equal(h.actions.length, 1);
  const payload = h.actions[0].payload;
  assert.equal(payload.partySlots[0].name, null);
  assert.equal(payload.partySlots[1].name, 'Pidgey');
  assert.equal(payload.partySlots[1].isLead, true, 'first filled party slot becomes lead');
  assert.deepEqual(payload.boxSlots.map((pokemon) => pokemon.name), ['Rattata', 'Bulbasaur']);
});

test('swapping party slots narrates a concise swap instead of every field difference', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      party: {
        1: makeTestPokemon('Bulbasaur', 1, {
          item: 'Choice Scarf',
          lv: 7,
          nature: 'Serious',
          ability: 'Overgrow',
          gender: 'M',
          stats_meta: {
            evs: { hp: 12, atk: 12, def: 12, spa: 12, spd: 12, spe: 56 },
            ivs: { hp: 1, atk: 13, def: 26, spa: 24, spd: 25, spe: 31 }
          }
        }),
        3: makeTestPokemon('Pidgey', 3, {
          item: 'Poison Barb',
          lv: 13,
          nature: 'Docile',
          ability: 'Serene Grace',
          gender: 'N',
          isLead: false,
          stats_meta: {
            evs: { hp: 32, atk: 32, def: 32, spa: 32, spd: 32, spe: 32 },
            ivs: { hp: 8, atk: 4, def: 0, spa: 27, spd: 27, spe: 24 }
          }
        })
      }
    })
  });
  h.open();
  h.click(h.monCardTarget('party', 'slot1'));
  h.click(h.monCardTarget('party', 'slot3'));
  await h.settleAndWait();

  assert.equal(h.actions.length, 1);
  const slots = h.actions[0].payload.partySlots;
  assert.equal(slots[0].name, 'Pidgey');
  assert.equal(slots[2].name, 'Bulbasaur');
  const narrative = h.tavernInputs[0].text;
  assert.ok(narrative.includes('隊伍 1 ↔ 隊伍 3：Bulbasaur ↔ Pidgey（交換位置）'));
  assert.ok(!narrative.includes('持有物'));
  assert.ok(!narrative.includes('性格'));
  assert.ok(!narrative.includes('特性'));
  assert.ok(!narrative.includes('IV'));
  assert.ok(!narrative.includes('EV'));
  assert.equal(narrative.split('\n- ').length - 1, 1, 'only one swap line is narrated');
});

test('swapping party slots still reports real EV edits on the moved Pokémon once', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      party: {
        1: makeTestPokemon('Bulbasaur', 1),
        3: makeTestPokemon('Pidgey', 3, { isLead: false })
      },
      items: { hpup: 1 }
    })
  });
  h.open();
  h.click(h.buttonTarget('data-tab', 'training'));
  h.click(h.buttonTarget('data-train-mon', 'party|slot3'));
  h.click(h.buttonTarget('data-use-ev', 'hpup|hp'));
  assert.equal(h.lastNotice().type, 'success');

  h.click(h.buttonTarget('data-tab', 'inventory'));
  h.click(h.monCardTarget('party', 'slot1'));
  h.click(h.monCardTarget('party', 'slot3'));
  await h.settleAndWait();

  assert.equal(h.actions.length, 1);
  const slots = h.actions[0].payload.partySlots;
  assert.equal(slots[0].name, 'Pidgey');
  assert.equal(slots[0].stats_meta.evs.hp, 10);
  assert.equal(slots[2].name, 'Bulbasaur');
  const narrative = h.tavernInputs[0].text;
  assert.ok(narrative.includes('隊伍 1 ↔ 隊伍 3：Bulbasaur ↔ Pidgey（交換位置）'));
  assert.ok(narrative.includes('隊伍 1 Pidgey：EV HP 0→10'));
  assert.equal((narrative.match(/EV HP/g) || []).length, 1, 'EV edit is narrated once');
  assert.ok(!narrative.includes('性格'));
  assert.ok(!narrative.includes('特性'));
  assert.ok(!narrative.includes('IV'));
});

test('mobile tab flow keeps selection and cancel clears held selection without changes', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      party: { 1: makeTestPokemon('Bulbasaur', 1, { item: null }) },
      items: { leftovers: 1 }
    })
  });
  h.open();
  h.click(h.buttonTarget('data-inv-switch', 'bag'));
  h.click(h.bagItemTarget('leftovers'));
  assert.ok(h.html.includes('已選取道具：'));
  assert.ok(h.html.includes('pkm-bag-item selected'));

  h.click(h.buttonTarget('data-inv-switch', 'party'));
  assert.match(h.html, /pkm-bag-inv-party mobile-active/);
  assert.ok(h.html.includes('已選取道具：'), 'selection survives switching mobile panels');
  h.click(h.monCardTarget('party', 'slot1'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(!h.html.includes('pkm-bag-selection-bar'));
  assert.ok(h.html.includes('待結算變更'));

  h.click(h.heldTarget('party', 'slot1'));
  assert.ok(h.html.includes('已選取持有物：'));
  assert.ok(h.html.includes('pkm-bag-held selected'));
  h.click(h.buttonTarget('data-clear-selection', '1'));
  assert.ok(!h.html.includes('pkm-bag-selection-bar'));
  h.click(h.bagGridTarget());
  assert.ok(h.html.includes('待結算變更'), 'cancelled held selection does not unequip on bag tap');

  await h.settleAndWait();
  const payload = h.actions[0].payload;
  assert.equal(payload.partySlots[0].item, 'Leftovers');
});

test('tactical bag locks cloud box interactions when outside Box-Link signal coverage', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      location: { x: 20, y: 20 },
      party: { 1: makeTestPokemon('Bulbasaur', 1) },
      box: { storage_01: makeTestPokemon('Pidgey', 0, { slot: undefined, isLead: false }) },
      items: { leftovers: 1 }
    })
  });
  h.setSignalTerminals([]);
  h.open();

  assert.ok(h.html.includes('pkm-bag-box-offline'));
  assert.ok(h.html.includes('SIGNAL LOST'));
  assert.ok(h.html.includes('雲端盒子暫時無法存取'));
  assert.ok(!h.html.includes('data-mon-loc="box"'), 'cloud box slots are hidden while offline');
  assert.ok(h.html.includes('data-mon-loc="party"'), 'party remains usable');
  assert.ok(h.html.includes('data-inv-switch="box">盒子 <b>離線</b>'));

  h.click(h.monCardTarget('box', 'storage_01'));
  assert.equal(h.lastNotice().type, 'warning');
  assert.ok(h.lastNotice().message.includes('不在 Box-Link 訊號範圍內'));

  h.click(h.bagItemTarget('leftovers'));
  h.click(h.monCardTarget('box', 'storage_01'));
  assert.equal(h.lastNotice().type, 'warning');
  assert.ok(!h.html.includes('待結算變更'), 'cannot equip an item into a boxed pokemon while offline');

  h.click(h.buttonTarget('data-clear-selection', '1'));
  h.clearNotices();
  const transfer = h.dragStart(h.bagItemTarget('leftovers'));
  h.drop(h.monCardTarget('box', 'storage_01'), transfer);
  assert.equal(h.lastNotice().type, 'warning');
  assert.ok(!h.html.includes('待結算變更'), 'drag/drop to box is rejected while offline');

  h.click(h.buttonTarget('data-tab', 'training'));
  assert.ok(h.html.includes('雲端盒子暫時無法用於培育'));
  assert.ok(!h.html.includes('data-train-mon="box|storage_01"'));
  assert.ok(h.html.includes('data-train-mon="party|slot1"'));

  h.click(h.buttonTarget('data-tab', 'trade'));
  assert.ok(h.html.includes('雲端盒子暫時無法用於交換'));
  assert.ok(!h.html.includes('value="box|storage_01"'));
  assert.ok(h.html.includes('value="party|slot1"'));

  await h.settleAndWait();
  assert.equal(h.actions.length, 0);
  assert.equal(h.tavernInputs.length, 0);
});

test('cloud box coverage follows PC terminals, Z zone and refreshes after moving', async () => {
  const terminal = { gx: 0, gy: 0, x: 10, y: -10, region: 'N' };
  const h = createBagHarness({
    db: makeTestDb({
      location: { x: 14, y: -10 },
      party: { 1: makeTestPokemon('Bulbasaur', 1) },
      box: { storage_01: makeTestPokemon('Pidgey', 0, { slot: undefined, isLead: false }) }
    })
  });
  h.setSignalTerminals([terminal]);
  h.open();
  assert.ok(h.html.includes('pkm-bag-box-offline'));
  assert.ok(h.html.includes('最近訊號塔：[10, -10]（1.6 km）'));
  assert.ok(h.html.includes('訊號覆蓋半徑：1.2 km'));

  h.db.world.location = { x: 10, y: -10 };
  h.context.refreshTacticalBag();
  assert.ok(!h.html.includes('pkm-bag-box-offline'));
  assert.ok(h.html.includes('data-mon-loc="box"'));
  assert.ok(h.html.includes('Pidgey'));

  h.db.world.location = { x: 30, y: 30 };
  h.context.refreshTacticalBag();
  assert.ok(h.html.includes('pkm-bag-box-offline'));
  assert.ok(!h.html.includes('data-mon-loc="box"'));

  const z = createBagHarness({
    db: makeTestDb({
      location: { x: 0, y: 0 },
      box: { storage_01: makeTestPokemon('Pidgey', 0, { slot: undefined, isLead: false }) }
    })
  });
  z.setSignalTerminals([]);
  z.open();
  assert.ok(!z.html.includes('pkm-bag-box-offline'), 'Z zone has full Box-Link coverage');
  assert.ok(z.html.includes('data-mon-loc="box"'));
});

test('cloud box shows a loading state until terminal map data resolves', async () => {
  const mapData = {
    levels: [{
      layerInstances: [{
        __type: 'Entities',
        entityInstances: [{ __identifier: 'PC_Terminal', __worldX: 720, __worldY: 96 }]
      }]
    }]
  };
  const h = createBagHarness({
    db: makeTestDb({
      location: { x: 20, y: 20 },
      party: { 1: makeTestPokemon('Bulbasaur', 1) },
      box: { storage_01: makeTestPokemon('Pidgey', 0, { slot: undefined, isLead: false }) }
    }),
    fetch: async () => ({ ok: true, json: async () => mapData })
  });
  h.open();
  assert.ok(h.html.includes('正在連線 Box-Link'));
  assert.ok(!h.html.includes('data-mon-loc="box"'));
  await h.flushMicrotasks(40);
  assert.ok(!h.html.includes('pkm-bag-box-offline'));
  assert.ok(h.html.includes('data-mon-loc="box"'));
  assert.ok(h.html.includes('Pidgey'));
});

test('pending changes banner collapses and expands with one click', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      party: { 1: makeTestPokemon('Bulbasaur', 1) },
      items: { leftovers: 1, choiceband: 1 }
    })
  });
  h.open();
  h.click(h.bagItemTarget('leftovers'));
  h.click(h.monCardTarget('party', 'slot1'));
  assert.ok(h.html.includes('data-toggle-pending="1"'));
  assert.ok(h.html.includes('aria-expanded="true"'));
  assert.ok(h.html.includes('pkm-bag-pending-list'));
  assert.ok(h.html.includes('折疊 ▴'));

  h.click(h.buttonTarget('data-toggle-pending', '1'));
  assert.ok(h.html.includes('pkm-bag-pending collapsed'));
  assert.ok(h.html.includes('aria-expanded="false"'));
  assert.ok(!h.html.includes('pkm-bag-pending-list'), 'collapsed banner hides the changed-lines list');
  assert.match(h.html, /待結算變更（\d+ 項）/);
  assert.ok(h.html.includes('展開 ▾'));

  h.click(h.buttonTarget('data-toggle-pending', '1'));
  assert.ok(h.html.includes('pkm-bag-pending-list'));
  assert.ok(h.html.includes('aria-expanded="true"'));
  assert.ok(h.html.includes('待結算變更'));

  await h.settleAndWait();
  assert.equal(h.actions.length, 1);
});

test('compact mobile viewport starts with the pending banner collapsed', async () => {
  const h = createBagHarness({
    compactViewport: true,
    db: makeTestDb({
      party: { 1: makeTestPokemon('Bulbasaur', 1) },
      items: { leftovers: 1 }
    })
  });
  h.open();
  h.click(h.bagItemTarget('leftovers'));
  h.click(h.monCardTarget('party', 'slot1'));
  assert.ok(h.html.includes('pkm-bag-pending collapsed'));
  assert.ok(!h.html.includes('pkm-bag-pending-list'));
  assert.ok(h.html.includes('展開 ▾'));
  h.click(h.buttonTarget('data-toggle-pending', '1'));
  assert.ok(h.html.includes('pkm-bag-pending-list'));
  assert.ok(h.html.includes('折疊 ▴'));
});

test('EV vitamins, feathers and berries obey per-stat and total caps', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      party: {
        1: makeTestPokemon('Bulbasaur', 1, {
          stats_meta: {
            evs: { hp: 0, atk: 250, def: 0, spa: 0, spd: 0, spe: 0 }
          }
        }),
        2: makeTestPokemon('Rattata', 2, {
          stats_meta: {
            evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 0, spe: 6 }
          }
        })
      },
      items: {
        protein: 2,
        hpup: 1,
        kelpsyberry: 1,
        pomegberry: 1,
        healthfeather: 1,
        adamantmint: 1
      }
    })
  });
  h.open();
  h.click(h.buttonTarget('data-tab', 'training'));

  h.click(h.buttonTarget('data-use-ev', 'protein|atk'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('+2'), '250 -> 252 only applies +2');

  h.click(h.buttonTarget('data-use-ev', 'protein|atk'));
  assert.equal(h.lastNotice().type, 'warning');
  assert.ok(h.lastNotice().message.includes('上限'));

  const noticesBeforeUnknownItem = h.notices.length;
  h.click(h.buttonTarget('data-use-ev', 'kgarbage|atk'));
  assert.equal(h.notices.length, noticesBeforeUnknownItem, 'unknown EV item is ignored');

  h.click(h.buttonTarget('data-use-ev', 'protein|foo'));
  assert.equal(h.lastNotice().type, 'warning');
  assert.ok(h.lastNotice().message.includes('無效'));

  h.click(h.buttonTarget('data-use-ev', 'adamantmint|atk'));
  assert.notEqual(h.notices.at(-1).type, 'success');
  h.click(h.buttonTarget('data-train-mon', 'party|slot2'));
  h.click(h.buttonTarget('data-use-ev', 'hpup|hp'));
  assert.equal(h.lastNotice().type, 'warning');
  assert.ok(h.lastNotice().message.includes('總和 510'));
  h.click(h.buttonTarget('data-use-ev', 'kelpsyberry|atk'));
  assert.equal(h.lastNotice().type, 'warning');
  assert.ok(h.lastNotice().message.includes('已是 0'));

  h.click(h.buttonTarget('data-train-mon', 'party|slot1'));
  h.click(h.buttonTarget('data-use-ev', 'healthfeather|hp'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('+1'));
  h.click(h.buttonTarget('data-use-ev', 'kelpsyberry|atk'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('-10'));
  h.click(h.buttonTarget('data-use-ev', 'pomegberry|hp'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('-1'), 'berry only removes remaining 1 EV');

  await h.settleAndWait();
  assert.equal(h.actions.length, 1);
  const payload = h.actions[0].payload;
  assert.deepEqual(Object.keys(payload).sort(), ['bagItems', 'partySlots']);
  assert.deepEqual(payload.bagItems, { protein: 1, hpup: 1, adamantmint: 1 });
  assert.deepEqual(
    { ...payload.partySlots[0].stats_meta.evs },
    { hp: 0, atk: 242, def: 0, spa: 0, spd: 0, spe: 0 }
  );
  assert.deepEqual(
    { ...payload.partySlots[1].stats_meta.evs },
    { hp: 252, atk: 0, def: 252, spa: 0, spd: 0, spe: 6 }
  );
  assert.ok(h.tavernInputs[0].text.includes('隊伍 1'));
  assert.ok(!h.tavernInputs[0].text.includes('隊伍 2'), 'unchanged party slot is not narrated');
});

test('silver and gold bottle caps raise IVs to 31 and reject wasted items', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      party: {
        1: makeTestPokemon('Bulbasaur', 1, {
          stats_meta: {
            ivs: { hp: 15, atk: 31, def: 20, spa: 5, spd: 30, spe: 10 }
          }
        }),
        2: makeTestPokemon('Rattata', 2, {
          stats_meta: {
            ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }
          }
        })
      },
      items: { bottlecap: 2, goldbottlecap: 2 }
    })
  });
  h.open();
  h.click(h.buttonTarget('data-tab', 'training'));

  h.click(h.buttonTarget('data-bottle-cap', 'hp'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('15 → 31'));

  h.click(h.buttonTarget('data-bottle-cap', 'hp'));
  assert.equal(h.lastNotice().type, 'info');
  assert.ok(h.lastNotice().message.includes('已經是 31'));

  h.click(h.buttonTarget('data-bottle-cap', 'atk'));
  assert.equal(h.lastNotice().type, 'info');

  h.click(h.buttonTarget('data-bottle-cap', 'foo'));
  assert.equal(h.lastNotice().type, 'warning');
  assert.ok(h.lastNotice().message.includes('無效'));

  h.click(h.buttonTarget('data-gold-cap', '1'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('全部六項'));

  h.click(h.buttonTarget('data-train-mon', 'party|slot2'));
  h.click(h.buttonTarget('data-gold-cap', '1'));
  assert.equal(h.lastNotice().type, 'info');
  assert.ok(h.lastNotice().message.includes('全部個體值已經是 31'));

  await h.settleAndWait();
  const payload = h.actions[0].payload;
  assert.deepEqual(payload.bagItems, { bottlecap: 1, goldbottlecap: 1 });
  assert.deepEqual({ ...payload.partySlots[0].stats_meta.ivs }, {
    hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31
  });
  assert.deepEqual({ ...payload.partySlots[0].stats_meta.naturalIvs }, {
    hp: 15, atk: 31, def: 20, spa: 5, spd: 30, spe: 10
  }, 'bottle caps preserve the original innate IVs');
  assert.equal(payload.partySlots[1].stats_meta.naturalIvs, undefined, 'untouched Pokémon has no training snapshot');
  assert.equal(h.actions.length, 1);
  assert.ok(!h.tavernInputs[0].text.includes('隊伍 2'));
});

test('IV chips distinguish natural 31 from bottle-cap trained IVs and keep original talent visible', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      party: {
        1: makeTestPokemon('Bulbasaur', 1, {
          stats_meta: {
            ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
            naturalIvs: { hp: 15, atk: 31, def: 20, spa: 31, spd: 31, spe: 31 }
          }
        }),
        2: makeTestPokemon('Rattata', 2, {
          stats_meta: {
            ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }
          }
        })
      },
      items: { bottlecap: 1 }
    })
  });
  h.open();
  h.click(h.buttonTarget('data-tab', 'training'));
  const html = h.html;
  assert.ok(html.includes('pkm-bag-iv-legend'));
  assert.ok(html.includes('天生 31（原始滿值）'));
  assert.ok(html.includes('王冠特訓（顯示原始天賦）'));
  assert.equal((html.match(/pkm-bag-iv-chip trained/g) || []).length, 2, 'two stats were hypertrained');
  assert.ok(html.includes('pkm-bag-iv-badge trained') === false, 'trained IV uses a crown icon instead of a text badge');
  assert.equal((html.match(/pkm-bag-iv-chip max/g) || []).length, 4, 'four stats stay natural max');
  assert.ok(html.includes('pkm-bag-iv-mark trained'));
  assert.ok(html.includes('<svg viewBox="0 0 16 12"'));
  assert.ok(html.includes('天賦 15'));
  assert.ok(html.includes('天賦 20'));
  assert.ok(html.includes('pkm-bag-iv-mark natural'));
  assert.ok(html.includes('★'));
  assert.ok(!html.includes('待結算變更'), 'just viewing the training panel does not dirty the draft');

  h.click(h.buttonTarget('data-train-mon', 'party|slot2'));
  const naturalHtml = h.html;
  assert.ok(!naturalHtml.includes('pkm-bag-iv-chip trained'), 'all-natural 6V uses only natural styling');
  assert.ok(!naturalHtml.includes('天賦 '));
  assert.equal((naturalHtml.match(/pkm-bag-iv-chip max/g) || []).length, 6);
  assert.ok(!naturalHtml.includes('待結算變更'));

  const capHarness = createBagHarness({
    db: makeTestDb({
      party: {
        1: makeTestPokemon('Bulbasaur', 1, {
          stats_meta: {
            ivs: { hp: 12, atk: 31, def: 24, spa: 31, spd: 31, spe: 31 }
          }
        })
      },
      items: { bottlecap: 1 }
    })
  });
  capHarness.open();
  capHarness.click(capHarness.buttonTarget('data-tab', 'training'));
  assert.ok(!capHarness.html.includes('pkm-bag-iv-chip trained'));
  capHarness.click(capHarness.buttonTarget('data-bottle-cap', 'hp'));
  assert.ok(capHarness.html.includes('pkm-bag-iv-chip trained'));
  assert.ok(capHarness.html.includes('pkm-bag-iv-mark trained'));
  assert.ok(capHarness.html.includes('<svg viewBox="0 0 16 12"'));
  assert.ok(capHarness.html.includes('天賦 12'));
  await capHarness.settleAndWait();
  assert.deepEqual(plain(capHarness.actions[0].payload.partySlots[0].stats_meta.naturalIvs), {
    hp: 12, atk: 31, def: 24, spa: 31, spd: 31, spe: 31
  });
  assert.equal(capHarness.actions[0].payload.partySlots[0].stats_meta.ivs.hp, 31);
  assert.ok(capHarness.tavernInputs[0].text.includes('隊伍 1'));
});

test('mints and ability items change nature/ability, cycle abilities and handle missing dex data', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      party: {
        1: makeTestPokemon('Rattata', 1, { nature: 'Bold', ability: 'Run Away' }),
        2: makeTestPokemon('Pikachu', 2, { ability: 'Static' }),
        3: makeTestPokemon('Blankmon', 3, { ability: 'Mystery' })
      },
      items: {
        adamantmint: 2,
        abilitycapsule: 3,
        abilitypatch: 2
      }
    })
  });
  h.open();
  h.click(h.buttonTarget('data-tab', 'training'));

  h.click(h.buttonTarget('data-use-mint', '1'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('Adamant'));
  h.click(h.buttonTarget('data-use-mint', '1'));
  assert.equal(h.lastNotice().type, 'info');
  assert.ok(h.lastNotice().message.includes('已經是 Adamant'));

  h.click(h.buttonTarget('data-use-ability', 'capsule'));
  await h.flushMicrotasks();
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('Run Away → Guts'));

  h.click(h.buttonTarget('data-use-ability', 'capsule'));
  await h.flushMicrotasks();
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('Guts → Run Away'));

  h.click(h.buttonTarget('data-use-ability', 'patch'));
  await h.flushMicrotasks();
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('Run Away → Hustle'));

  h.click(h.buttonTarget('data-train-mon', 'party|slot2'));
  h.click(h.buttonTarget('data-use-ability', 'capsule'));
  await h.flushMicrotasks();
  assert.equal(h.lastNotice().type, 'info');
  assert.ok(h.lastNotice().message.includes('沒有可切換的普通特性'));

  h.click(h.buttonTarget('data-use-ability', 'patch'));
  await h.flushMicrotasks();
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('Static → Lightning Rod'));

  h.click(h.buttonTarget('data-train-mon', 'party|slot3'));
  h.click(h.buttonTarget('data-use-ability', 'capsule'));
  await h.flushMicrotasks();
  assert.equal(h.lastNotice().type, 'error');
  assert.ok(h.lastNotice().message.includes('找不到'));

  h.click(h.buttonTarget('data-use-ability', 'bogus'));
  await h.flushMicrotasks();
  assert.equal(h.notices.at(-1).type, 'error');

  await h.settleAndWait();
  const payload = h.actions[0].payload;
  assert.deepEqual(payload.bagItems, { adamantmint: 1, abilitycapsule: 1 });
  assert.equal(payload.partySlots[0].nature, 'Adamant');
  assert.equal(payload.partySlots[0].ability, 'Hustle');
  assert.equal(payload.partySlots[1].ability, 'Lightning Rod');
  assert.equal(payload.partySlots[2].ability, 'Mystery');
  assert.equal(h.actions.length, 1);
});

test('rare candy levels up the selected Pokemon by one and stops at Lv.100', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      party: {
        1: makeTestPokemon('Bulbasaur', 1, { lv: 20 }),
        2: makeTestPokemon('Rattata', 2, { lv: 100 })
      },
      items: { rarecandy: 3 }
    })
  });
  h.open();
  h.click(h.buttonTarget('data-tab', 'training'));
  assert.ok(h.html.includes('神奇糖果'));
  assert.ok(h.html.includes('以 25 BP 兌換'));

  h.click(h.buttonTarget('data-use-rarecandy', '1'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('Lv.20 → Lv.21'));
  h.click(h.buttonTarget('data-use-rarecandy', '1'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('Lv.21 → Lv.22'));
  assert.ok(h.html.includes('神奇糖果 ×1'));

  h.click(h.buttonTarget('data-train-mon', 'party|slot2'));
  h.click(h.buttonTarget('data-use-rarecandy', '1'));
  assert.equal(h.lastNotice().type, 'info');
  assert.ok(h.lastNotice().message.includes('Lv.100'));
  assert.ok(h.html.includes('神奇糖果 ×1'), 'failing at Lv.100 does not consume the candy');

  await h.settleAndWait();
  assert.equal(h.actions.length, 1);
  const payload = h.actions[0].payload;
  assert.deepEqual(payload.bagItems, { rarecandy: 1 });
  assert.equal(payload.partySlots[0].lv, 22);
  assert.equal(payload.partySlots[1].lv, 100);
  const narrative = h.tavernInputs[0].text;
  assert.ok(narrative.includes('Lv.20 → Lv.22'));
  assert.ok(narrative.includes('神奇糖果'));
  assert.ok(!narrative.includes('已達 Lv.100'), 'no failed candy use is narrated');
});

test('battle tower sells rare candy for BP and the bought candy can level up a Pokemon in one settlement', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      bp: 80,
      party: { 1: makeTestPokemon('Bulbasaur', 1, { lv: 20 }) },
      location: { x: 1, y: 1 }
    })
  });
  h.open();
  h.click(h.buttonTarget('data-tab', 'shop'));
  h.click(h.buttonTarget('data-currency', 'BP'));
  assert.ok(h.html.includes('data-buy="battle_tower|BP|rarecandy"'));
  assert.ok(!h.html.includes('data-buy="battle_tower|C|rarecandy"'), 'rare candy is BP-only, not a C shop item');
  assert.ok(h.html.includes('BP 可兌換神奇糖果'));

  h.click(h.buttonTarget('data-buy', 'battle_tower|BP|rarecandy'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('25 BP'));
  h.click(h.buttonTarget('data-buy', 'battle_tower|BP|rarecandy'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.html.includes('30'), 'BP balance 80 -> 30');

  h.click(h.buttonTarget('data-tab', 'training'));
  assert.ok(h.html.includes('神奇糖果 ×2'));
  h.click(h.buttonTarget('data-use-rarecandy', '1'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('Lv.20 → Lv.21'));
  assert.ok(h.html.includes('神奇糖果 ×1'));

  await h.settleAndWait();
  assert.equal(h.actions.length, 1);
  const payload = h.actions[0].payload;
  assert.equal(payload.bp, 30);
  assert.deepEqual(payload.bagItems, { rarecandy: 1 });
  assert.equal(payload.partySlots[0].lv, 21);
  assert.equal(h.db.player.bp, 30);
});

test('super training iframe applies results, enforces caps and ignores stray messages', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      party: {
        1: makeTestPokemon('Bulbasaur', 1, {
          stats_meta: {
            evs: { hp: 0, atk: 245, def: 0, spa: 0, spd: 0, spe: 0 }
          }
        })
      }
    })
  });
  h.open();
  h.click(h.buttonTarget('data-tab', 'training'));
  assert.ok(h.html.includes('data-super-train="atk">訓練</button>'));
  assert.ok(!h.html.includes('XY 超級訓練'));

  h.postWindowMessage({ type: 'super-training-result', detail: { stat: 'atk', gained: 50, score: 1 } });
  assert.ok(!h.html.includes('待結算變更'), 'message without open frame is ignored');

  h.click(h.buttonTarget('data-super-train', 'atk'));
  let frame = h.elementById('pkm-bag-minigame');
  assert.ok(frame);
  assert.ok(frame.innerHTML.includes('super-training.html?stat=atk'));

  h.clickMinigameClose();
  assert.equal(h.elementById('pkm-bag-minigame'), null);
  assert.ok(!h.html.includes('待結算變更'));

  h.click(h.buttonTarget('data-super-train', 'atk'));
  h.postWindowMessage({ type: 'other-event', detail: { stat: 'atk', gained: 50 } });
  assert.ok(h.elementById('pkm-bag-minigame'));

  h.postWindowMessage({ type: 'super-training-result', detail: { stat: 'atk', gained: 12, score: 600 } });
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('+7'), '245 + 12 clips at 252');
  assert.ok(h.lastNotice().message.includes('600'));
  assert.equal(h.elementById('pkm-bag-minigame'), null);

  h.click(h.buttonTarget('data-super-train', 'atk'));
  h.postWindowMessage({ type: 'super-training-result', detail: { stat: 'atk', gained: 10, score: 0 } });
  assert.equal(h.lastNotice().type, 'warning');
  assert.ok(h.lastNotice().message.includes('上限'));
  assert.equal(h.elementById('pkm-bag-minigame'), null);

  h.click(h.buttonTarget('data-super-train', 'foo'));
  frame = h.elementById('pkm-bag-minigame');
  assert.ok(frame.innerHTML.includes('super-training.html?stat=hp'), 'invalid stat falls back to hp');
  h.clickMinigameClose();

  h.click(h.buttonTarget('data-super-train', 'def'));
  h.postWindowMessage({
    type: 'pkm-super-training-result',
    detail: { stat: 'not-a-stat', gained: 999, score: 123 }
  });
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('+120'), 'per-round gain is clamped to 120');

  await h.settleAndWait();
  assert.equal(h.actions.length, 1);
  const payload = h.actions[0].payload;
  assert.deepEqual(Object.keys(payload), ['partySlots']);
  assert.deepEqual(
    { ...payload.partySlots[0].stats_meta.evs },
    { hp: 0, atk: 252, def: 120, spa: 0, spd: 0, spe: 0 }
  );
  const trainingNarrative = h.tavernInputs[0].text;
  assert.equal(trainingNarrative.split('\n- ').length, 2);
  assert.ok(trainingNarrative.startsWith('【特訓結算】'), 'EV-only training settlement uses training header');
  assert.ok(!trainingNarrative.includes('【戰術背包結算】'));
  assert.equal(h.lastNotice().message, '特訓已結算，變更已合併送出。');
});

test('exchange codes round-trip Unicode trainers and reject malformed offers', async () => {
  const source = createBagHarness({
    db: makeTestDb({
      trainer: '小智',
      party: {
        1: makeTestPokemon('Pikachu', 1, {
          nickname: '皮卡丘',
          item: 'Leftovers',
          nature: 'Timid'
        }),
        2: makeTestPokemon('Rattata', 2)
      }
    })
  });
  source.open();
  source.click(source.buttonTarget('data-tab', 'trade'));
  source.click(source.buttonTarget('data-gen-code', '1'));
  assert.equal(source.lastNotice().type, 'warning');

  source.changeField('bag-trade-offer', 'party|slot1');
  source.click(source.buttonTarget('data-gen-code', '1'));
  const code = source.fieldValue('bag-trade-code');
  assert.match(code, /^PKM1\.[A-Za-z0-9_-]+\.[a-z0-9]+$/);
  assert.ok(source.html.includes('data-copy-code="1"'));
  source.click(source.buttonTarget('data-copy-code', '1'));
  await source.flushMicrotasks(4);
  assert.equal(source.clipboard[0], code);
  assert.ok(source.lastNotice().message.includes('已複製'));

  source.changeField('bag-trade-offer', 'party|slot2');
  assert.equal(source.fieldValue('bag-trade-code'), '');
  assert.ok(source.html.includes('data-copy-code="1" disabled'));

  const target = createBagHarness({
    db: makeTestDb({
      party: {
        1: makeTestPokemon('Bulbasaur', 1),
        2: makeTestPokemon('Rattata', 2)
      }
    })
  });
  target.open();
  target.click(target.buttonTarget('data-tab', 'trade'));

  target.inputField('bag-trade-paste', code);
  target.click(target.buttonTarget('data-paste-trade', '1'));
  assert.equal(target.lastNotice().type, 'warning');
  assert.ok(target.lastNotice().message.includes('請先選擇'));

  target.changeField('bag-trade-offer', 'party|slot2');
  for (const bad of [
    '',
    'not-a-code',
    'PKM2.' + code.split('.').slice(1).join('.'),
    code.slice(0, -1) + (code.endsWith('a') ? 'b' : 'a'),
    craftExchangeCode({ v: 1, kind: 'not-trade', trainer: 'X', offer: { name: 'Pikachu' } }),
    craftExchangeCode({ v: 1, kind: 'pkm-trade', trainer: 'X', offer: { name: '   ' } })
  ]) {
    target.clearNotices();
    target.inputField('bag-trade-paste', bad);
    target.click(target.buttonTarget('data-paste-trade', '1'));
    assert.equal(target.lastNotice().type, 'error', `rejects invalid code: ${bad}`);
  }
  assert.ok(!target.html.includes('待結算變更'));

  target.clearNotices();
  target.inputField('bag-trade-paste', code);
  target.click(target.buttonTarget('data-paste-trade', '1'));
  assert.equal(target.lastNotice().type, 'success');
  assert.ok(target.lastNotice().message.includes('小智'));
  assert.ok(target.lastNotice().message.includes('皮卡丘'));
  assert.ok(target.html.includes('皮卡丘'));
  assert.equal(target.fieldValue('bag-trade-paste'), '');
  assert.ok(target.html.includes('待結算變更'));

  await target.settleAndWait();
  assert.equal(target.actions.length, 1);
  const slot2 = target.actions[0].payload.partySlots[1];
  assert.equal(slot2.name, 'Pikachu');
  assert.equal(slot2.nickname, '皮卡丘');
  assert.equal(slot2.item, 'Leftovers');
  assert.equal(slot2.nature, 'Timid');
  assert.equal(slot2.isLead, false);
  assert.equal(slot2.slot, 2);
  assert.equal(target.tavernInputs[0].text.split('\n- ').length, 2);

  const boxTarget = createBagHarness({
    db: makeTestDb({
      box: {
        storage_01: makeTestPokemon('Pidgey', 0, { slot: undefined, isLead: false })
      }
    })
  });
  boxTarget.open();
  boxTarget.click(boxTarget.buttonTarget('data-tab', 'trade'));
  boxTarget.changeField('bag-trade-offer', 'box|storage_01');
  boxTarget.inputField('bag-trade-paste', code);
  boxTarget.click(boxTarget.buttonTarget('data-paste-trade', '1'));
  assert.equal(boxTarget.lastNotice().type, 'success');
  await boxTarget.settleAndWait();
  const boxed = boxTarget.actions[0].payload.boxSlots[0];
  assert.equal(boxed.name, 'Pikachu');
  assert.equal(boxed.nickname, '皮卡丘');
  assert.equal(boxed.slot, undefined);
  assert.equal(boxed.isLead, false);
});

test('exchange code acceptance sanitizes oversized EV tables and out-of-range IVs', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      party: { 1: makeTestPokemon('Bulbasaur', 1) }
    })
  });
  h.open();
  h.click(h.buttonTarget('data-tab', 'trade'));
  const crafted = craftExchangeCode({
    v: 1,
    kind: 'pkm-trade',
    trainer: 'Mallory',
    at: new Date().toISOString(),
    offer: {
      name: 'Pikachu',
      species: 'Pikachu',
      lv: 20,
      nickname: null,
      gender: 'F',
      quality: 'medium',
      nature: 'Timid',
      ability: 'Static',
      shiny: false,
      item: 'Leftovers',
      moves: { move1: 'Thunderbolt', move2: null, move3: null, move4: null },
      stats_meta: {
        ivs: { hp: 99, atk: -5, def: 31, spa: 31, spd: 31, spe: 31 },
        ev_level: 0,
        evs: { hp: 252, atk: 252, def: 252, spa: 252, spd: 252, spe: 252 }
      }
    }
  });
  h.changeField('bag-trade-offer', 'party|slot1');
  h.inputField('bag-trade-paste', crafted);
  h.click(h.buttonTarget('data-paste-trade', '1'));
  assert.equal(h.lastNotice().type, 'success');
  await h.settleAndWait();
  const accepted = h.actions[0].payload.partySlots[0];
  assert.equal(accepted.name, 'Pikachu');
  assert.equal(accepted.stats_meta.ivs.hp, 31);
  assert.equal(accepted.stats_meta.ivs.atk, 0);
  assert.equal(accepted.stats_meta.ivs.def, 31);
  const evs = accepted.stats_meta.evs;
  const total = ['hp', 'atk', 'def', 'spa', 'spd', 'spe']
    .reduce((sum, key) => sum + evs[key], 0);
  assert.equal(total, 510, 'accepted offer EV table is trimmed immediately');
  assert.ok(['hp', 'atk', 'def', 'spa', 'spd', 'spe'].every((key) => evs[key] >= 0 && evs[key] <= 252));
});

test('wonder trade replaces party and box Pokémon with generated legal data', async () => {
  let boxPhase = false;
  let now = 1000000;
  const h = createBagHarness({
    db: makeTestDb({
      party: {
        1: makeTestPokemon('Bulbasaur', 1, { lv: 25 }),
        2: makeTestPokemon('Rattata', 2)
      },
      box: {
        storage_01: makeTestPokemon('Pidgey', 0, { slot: undefined, isLead: false, lv: 150 })
      }
    }),
    random: () => (boxPhase ? 0.6 : 0.3),
    now: () => now
  });
  h.open();
  h.click(h.buttonTarget('data-tab', 'trade'));
  h.changeField('bag-wonder-select', 'party|slot1');
  h.click(h.buttonTarget('data-wonder', '1'));
  await h.flushMicrotasks();
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('Pidgey'));
  assert.ok(h.lastNotice().message.includes('冷卻 5 分鐘'));
  assert.ok(h.html.includes('Pidgey'));
  assert.ok(h.html.includes('待結算變更'));

  boxPhase = true;
  now += 5 * 60 * 1000;
  h.changeField('bag-wonder-select', 'box|storage_01');
  h.click(h.buttonTarget('data-wonder', '1'));
  await h.flushMicrotasks();
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('Pidgey') && h.lastNotice().message.includes('Rattata'));

  await h.settleAndWait();
  assert.equal(h.actions.length, 1);
  const payload = h.actions[0].payload;
  const partyMon = payload.partySlots[0];
  assert.equal(partyMon.name, 'Pidgey');
  assert.equal(partyMon.species, 'Pidgey');
  assert.equal(partyMon.lv, 25);
  assert.equal(partyMon.nickname, null);
  assert.equal(partyMon.item, null);
  assert.equal(partyMon.slot, 1);
  for (const stat of ['hp', 'atk', 'def', 'spa', 'spd', 'spe']) {
    assert.equal(partyMon.stats_meta.ivs[stat], 9);
    assert.equal(partyMon.stats_meta.evs[stat], 0);
  }
  assert.equal(partyMon.moves.move1, 'Tackle');
  assert.equal(payload.partySlots[1].name, 'Rattata');

  const boxMon = payload.boxSlots[0];
  assert.equal(boxMon.name, 'Rattata');
  assert.equal(boxMon.lv, 100, 'wonder trade level is clamped to 100');
  assert.equal(boxMon.slot, undefined);
  assert.equal(boxMon.isLead, false);
  for (const stat of ['hp', 'atk', 'def', 'spa', 'spd', 'spe']) {
    assert.equal(boxMon.stats_meta.ivs[stat], 19);
    assert.equal(boxMon.stats_meta.evs[stat], 0);
  }

  const noDexHarness = createBagHarness({
    db: makeTestDb({ party: { 1: makeTestPokemon('Bulbasaur', 1) } }),
    pokedex: {}
  });
  noDexHarness.open();
  noDexHarness.click(noDexHarness.buttonTarget('data-tab', 'trade'));
  noDexHarness.changeField('bag-wonder-select', 'party|slot1');
  noDexHarness.click(noDexHarness.buttonTarget('data-wonder', '1'));
  await noDexHarness.flushMicrotasks();
  assert.equal(noDexHarness.lastNotice().type, 'error');
  assert.ok(noDexHarness.lastNotice().message.includes('無法載入'));
  assert.ok(!noDexHarness.html.includes('待結算變更'));
});

test('wonder trade allows normal forms of legendary, mythical, Ultra Beast and Paradox Pokémon', async () => {
  const cases = [
    ['arceus', 'Arceus'],
    ['mewtwo', 'Mewtwo'],
    ['mew', 'Mew'],
    ['nihilego', 'Nihilego'],
    ['greattusk', 'Great Tusk'],
    ['gougingfire', 'Gouging Fire'],
    ['ragingbolt', 'Raging Bolt'],
    ['ironboulder', 'Iron Boulder'],
    ['ironcrown', 'Iron Crown']
  ];
  for (const [key, expectedName] of cases) {
    const h = createBagHarness({
      db: makeTestDb({ party: { 1: makeTestPokemon('Bulbasaur', 1) } }),
      pokedex: loadRealPokedexSubset([key]),
      random: () => 0
    });
    h.open();
    h.click(h.buttonTarget('data-tab', 'trade'));
    h.changeField('bag-wonder-select', 'party|slot1');
    h.click(h.buttonTarget('data-wonder', '1'));
    await h.flushMicrotasks();
    assert.equal(h.lastNotice().type, 'success', `${expectedName} normal form is tradeable`);
    assert.ok(h.lastNotice().message.includes(`→ ${expectedName}`), `${expectedName} normal form appears as the result`);
    assert.ok(h.html.includes('待結算變更'));
  }
});

test('wonder trade excludes broken alternate forms and rejects an all-broken pool', async () => {
  const brokenKeys = [
    'arceusgrass', 'gengargmax', 'gengarmega', 'pikachugmax',
    'charizardmegax', 'kyogreprimal', 'giratinaorigin', 'shayminsky'
  ];
  const h = createBagHarness({
    db: makeTestDb({ party: { 1: makeTestPokemon('Bulbasaur', 1) } }),
    pokedex: loadRealPokedexSubset([...brokenKeys, 'pikachu']),
    random: () => 0
  });
  h.open();
  h.click(h.buttonTarget('data-tab', 'trade'));
  h.changeField('bag-wonder-select', 'party|slot1');
  h.click(h.buttonTarget('data-wonder', '1'));
  await h.flushMicrotasks();
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('→ Pikachu'), 'only the legal base species is drawn');
  for (const badName of ['Arceus-Grass', 'Gengar-Gmax', 'Gengar-Mega', 'Pikachu-Gmax', 'Charizard-Mega-X', 'Kyogre-Primal', 'Giratina-Origin', 'Shaymin-Sky']) {
    assert.ok(!h.lastNotice().message.includes(badName), `${badName} broken form is excluded`);
  }

  const badOnly = createBagHarness({
    db: makeTestDb({ party: { 1: makeTestPokemon('Bulbasaur', 1) } }),
    pokedex: loadRealPokedexSubset(['arceusgrass', 'gengargmax']),
    random: () => 0
  });
  badOnly.open();
  badOnly.click(badOnly.buttonTarget('data-tab', 'trade'));
  badOnly.changeField('bag-wonder-select', 'party|slot1');
  badOnly.click(badOnly.buttonTarget('data-wonder', '1'));
  await badOnly.flushMicrotasks();
  assert.equal(badOnly.lastNotice().type, 'error');
  assert.ok(!badOnly.html.includes('待結算變更'));
  assert.ok(badOnly.html.includes('Bulbasaur'), 'party member is untouched when no legal species exists');

  const regional = createBagHarness({
    db: makeTestDb({ party: { 1: makeTestPokemon('Bulbasaur', 1) } }),
    pokedex: loadRealPokedexSubset(['gengargmax', 'raichualola']),
    random: () => 0
  });
  regional.open();
  regional.click(regional.buttonTarget('data-tab', 'trade'));
  regional.changeField('bag-wonder-select', 'party|slot1');
  regional.click(regional.buttonTarget('data-wonder', '1'));
  await regional.flushMicrotasks();
  assert.equal(regional.lastNotice().type, 'success');
  assert.ok(regional.lastNotice().message.includes('Raichu-Alola'), 'legal regional forms stay in the pool');

  const baseGengar = createBagHarness({
    db: makeTestDb({ party: { 1: makeTestPokemon('Bulbasaur', 1) } }),
    pokedex: loadRealPokedexSubset(['gengargmax', 'gengar']),
    random: () => 0
  });
  baseGengar.open();
  baseGengar.click(baseGengar.buttonTarget('data-tab', 'trade'));
  baseGengar.changeField('bag-wonder-select', 'party|slot1');
  baseGengar.click(baseGengar.buttonTarget('data-wonder', '1'));
  await baseGengar.flushMicrotasks();
  assert.equal(baseGengar.lastNotice().type, 'success');
  assert.ok(baseGengar.lastNotice().message.includes('→ Gengar'), 'normal Gengar is legal while Gmax form is excluded');
});

test('wonder trade generated Pokémon use legal gender and standard abilities', async () => {
  const cases = [
    { key: 'pikachu', gender: 'M', ability: 'Static' },
    { key: 'chansey', gender: 'F', ability: 'Natural Cure' },
    { key: 'magnemite', gender: 'N', ability: 'Magnet Pull' }
  ];
  for (const entry of cases) {
    const h = createBagHarness({
      db: makeTestDb({ party: { 1: makeTestPokemon('Bulbasaur', 1) } }),
      pokedex: loadRealPokedexSubset([entry.key]),
      random: () => 0
    });
    h.open();
    h.click(h.buttonTarget('data-tab', 'trade'));
    h.changeField('bag-wonder-select', 'party|slot1');
    h.click(h.buttonTarget('data-wonder', '1'));
    await h.flushMicrotasks();
    assert.equal(h.lastNotice().type, 'success');
    await h.settleAndWait();
    const mon = h.actions[0].payload.partySlots[0];
    assert.equal(mon.name.toLowerCase(), entry.key, `${entry.key} wonder trade result`);
    assert.equal(mon.gender, entry.gender, `${entry.key} gender is legal`);
    assert.equal(mon.ability, entry.ability, `${entry.key} ability comes from standard slots`);
  }
});

test('camping demo renders terrain scenes, cooks from local ingredients and recruits wild visitors', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      party: { 1: makeTestPokemon('Bulbasaur', 1) },
      location: { region: 'A', location: '焦痕沙丘', x: -15, y: 7 }
    }),
    random: () => 0.01
  });
  h.open();
  h.click(h.buttonTarget('data-tab', 'camp'));
  assert.ok(h.html.includes('pkm-camp-stage'));
  assert.ok(h.html.includes('data-terrain="dunes"'));
  assert.ok(h.html.includes('焦痕沙丘'));
  assert.ok(h.html.includes('pkm-camp-mon-img'));
  assert.ok(h.html.includes('camp-assets/ingredients/c01.webp'));
  assert.ok(h.html.includes('data-camp-group="sandwich"'));
  assert.ok(h.html.includes('pkm-camp-fire'));
  assert.ok(h.html.includes('pkm-camp-move'));
  assert.ok(h.html.includes('--ax1:'));
  assert.ok(h.html.includes('--y1:'));
  assert.ok(h.html.includes('--depth-scale:'));
  assert.ok(h.html.includes('--walk-dur:19s'));
  assert.ok(!h.html.includes('食材美術與介紹'));

  h.click(h.buttonTarget('data-camp-group', 'sandwich'));
  assert.ok(h.html.includes('camp-assets/ingredients/s01.webp'));
  h.click(h.buttonTarget('data-camp-ing', 's01'));
  h.click(h.buttonTarget('data-camp-ing', 's02'));
  h.click(h.buttonTarget('data-camp-ing', 's03'));
  h.click(h.buttonTarget('data-camp-ing', 's04'));
  assert.equal(h.context.PKM_CAMP.ingredientById('s01').name, '生菜');

  h.click(h.buttonTarget('data-camp-cook', '1'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.html.includes('生菜＋番茄片＋小番茄塊三明治'));
  assert.ok(h.html.includes('pkm-camp-wild-card'));
  assert.ok(h.html.includes('data-camp-recruit="0"'));
  assert.ok(h.html.includes('data-camp-dismiss="0"'));
  assert.ok(h.html.includes('信賴 +'));

  const wildCountBefore = (h.html.match(/pkm-camp-wild-card/g) || []).length;
  assert.ok(wildCountBefore >= 1);
  h.click(h.buttonTarget('data-camp-recruit', '0'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('加入隊伍'));
  if (h.html.includes('data-camp-recruit="0"')) {
    h.click(h.buttonTarget('data-camp-recruit', '0'));
  }
  assert.ok(h.html.includes('待結算變更'));

  await h.settleAndWait();
  assert.equal(h.actions.length, 1);
  const payload = h.actions[0].payload;
  assert.ok(payload.partySlots, 'camp changes are written through the normal draft settle');
  assert.equal(payload.partySlots[0].friendship.avs.trust, 6);
  assert.equal(payload.partySlots[0].friendship.avs.passion, 1);
  assert.equal(payload.partySlots[0].friendship.avs.devotion, 1);
  assert.ok(payload.partySlots[1].name);
  assert.equal(payload.partySlots[1].isAce, false);
  assert.ok(h.tavernInputs[0].text.includes('羈絆'));
  assert.ok(h.tavernInputs[0].text.includes('【露營】'));
  assert.ok(h.tavernInputs[0].text.includes('吃了一餐'));
  assert.ok(h.tavernInputs[0].text.includes('生菜＋番茄片＋小番茄塊三明治'));
  const pantry = JSON.parse(h.storage.getItem('pkm.camp.pantry.v1'));
  assert.equal(pantry.s01, 8);
  assert.equal(pantry.s02, 8);
  assert.equal(pantry.s03, 8);
  assert.equal(pantry.s04, 9, 'cooking only selects up to three ingredients');

  h.open();
  h.click(h.buttonTarget('data-tab', 'camp'));
  h.click(h.buttonTarget('data-camp-group', 'sandwich'));
  assert.ok(h.html.includes('庫存 ×8'));
});

test('camping recruit sends wild pokemon to the box when the party is full', async () => {
  const party = {};
  for (let index = 1; index <= 6; index += 1) {
    party[index] = makeTestPokemon('Bulbasaur', index);
  }
  const h = createBagHarness({
    db: makeTestDb({
      party,
      location: { location: 'Arcadia_Lawns', x: 1, y: -1 }
    }),
    random: () => 0.01
  });
  h.open();
  h.click(h.buttonTarget('data-tab', 'camp'));
  assert.ok(h.html.includes('data-terrain="meadow"'));
  h.click(h.buttonTarget('data-camp-ing', 'c01'));
  h.click(h.buttonTarget('data-camp-cook', '1'));
  assert.ok(h.html.includes('收服並送往盒子'));
  h.click(h.buttonTarget('data-camp-recruit', '0'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('送往盒子'));
  await h.settleAndWait();
  const payload = h.actions[0].payload;
  assert.equal(payload.partySlots.length, 6);
  assert.ok(Array.isArray(payload.boxSlots));
  assert.ok(payload.boxSlots.length >= 1);
  assert.ok(h.tavernInputs[0].text.includes('盒子'));
  assert.ok(h.tavernInputs[0].text.includes('【露營】'));
});

test('camp terrain detection maps map biomes to procedural scenes', () => {
  const h = createBagHarness({ db: makeTestDb() });
  const camp = h.context.PKM_CAMP;
  assert.equal(camp.INGREDIENTS.length, 60);
  assert.equal(camp.ingredientsForGroup('curry').length, 25);
  assert.equal(camp.ingredientsForGroup('sandwich').length, 35);
  assert.equal(camp.detectTerrain({ world: { location: { x: -15, y: 7 } } }).terrain, 'dunes');
  assert.equal(camp.detectTerrain({ world: { location: { location: 'Jade_Canopy', x: -15, y: -4 } } }).terrain, 'forest');
  assert.equal(camp.detectTerrain({ world: { location: { location: 'Frostbite_Slope' } } }).terrain, 'snow');
  assert.equal(camp.detectTerrain({ world: { location: { location: '大森林' } } }).terrain, 'forest');
  const forestSvg = camp.buildSceneSvg('forest', 1);
  const dunesSvg = camp.buildSceneSvg('dunes', 1);
  const caveSvg = camp.buildSceneSvg('cave', 1);
  assert.ok(forestSvg.startsWith('<svg') && forestSvg.endsWith('</svg>'));
  assert.ok(forestSvg.includes('preserveAspectRatio="xMidYMax slice"'));
  assert.ok(dunesSvg.includes('pkmCampGround'));
  assert.notEqual(forestSvg, dunesSvg);
  assert.notEqual(forestSvg, caveSvg);
});

test('sprites and item icons fall back when the primary source is missing', () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const helpers = readFileSync(path.resolve(here, '../../../shared/dashboard/data-helpers.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(helpers, sandbox);
  assert.ok(sandbox.getItemIconUrl('Eevium Z').endsWith('/eevium-z--held.png'));
  assert.ok(sandbox.getItemIconUrl('eeviumz').endsWith('/eevium-z--held.png'));
  assert.ok(sandbox.getItemIconUrlDB('Eevium Z').endsWith('/eevium-z.png'));
  const aegislash = sandbox.getSpriteFallbackUrls('Aegislash');
  assert.ok(aegislash[0].includes('/scarlet-violet/normal/aegislash.png'));
  assert.ok(aegislash.some((url) => url.includes('/home/normal/aegislash.png')));
  assert.ok(aegislash.some((url) => url.includes('play.pokemonshowdown.com/sprites/dex/aegislash.png')));
  const raichu = sandbox.getSpriteFallbackUrls('Raichu-Alola');
  assert.ok(raichu.includes('https://play.pokemonshowdown.com/sprites/dex/raichu-alola.png'));

  const h = createBagHarness({
    db: makeTestDb({
      party: {
        1: makeTestPokemon('Aegislash', 1, { item: 'Eevium Z' })
      },
      items: { eeviumz: 1 }
    })
  });
  h.open();
  assert.ok(h.html.includes('data-sprite-fallbacks'));
  assert.ok(h.html.includes('img.pokemondb.net/sprites/home/normal/aegislash.png'));
  assert.ok(h.html.includes('play.pokemonshowdown.com/sprites/dex/aegislash.png'));
  assert.ok(h.html.includes('data-fb-db="https://img.pokemondb.net/sprites/items/eevium-z.png"'));
  assert.ok(h.html.includes('this.dataset.fbDb'));

  h.click(h.buttonTarget('data-tab', 'training'));
  assert.ok(h.html.includes('data-sprite-fallbacks'));
  assert.ok(h.html.includes('img.pokemondb.net/sprites/home/normal/aegislash.png'));
});

test('wonder trade plays a lightweight flight animation with a care message', () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const bagJs = readFileSync(path.resolve(here, '../../../shared/dashboard/bag-manager.js'), 'utf8');
  const bagCss = readFileSync(path.resolve(here, '../../../shared/dashboard/bag-manager.css'), 'utf8');
  assert.ok(bagJs.includes('function playWonderTradeAnimation(outgoing, incoming)'));
  assert.ok(bagJs.includes('playWonderTradeAnimation(current, incoming)'));
  assert.ok(bagJs.includes('要好好照顧 <b>'));
  assert.ok(bagJs.includes('pkm-wonder-fx-out'));
  assert.ok(bagJs.includes('pkm-wonder-fx-in'));
  assert.ok(bagJs.includes('root.requestAnimationFrame'));
  assert.ok(bagJs.includes('animationend'));
  assert.ok(bagJs.includes('root.setTimeout(cleanup'));
  assert.ok(bagCss.includes('@keyframes pkmWonderOut'));
  assert.ok(bagCss.includes('@keyframes pkmWonderIn'));
  assert.ok(bagCss.includes('@keyframes pkmWonderLayer'));
  assert.ok(bagCss.includes('@keyframes pkmWonderText'));
  assert.ok(bagCss.includes('@media (prefers-reduced-motion: reduce)'));
  assert.ok(bagCss.includes('pointer-events: none'));
  const fxStart = bagCss.indexOf('.pkm-wonder-fx {');
  const fxEnd = bagCss.indexOf('/* ---------- Responsive ---------- */');
  const fxCss = bagCss.slice(fxStart, fxEnd);
  assert.ok(fxCss.includes('translate3d('), 'flight uses compositor-friendly transform');
  assert.ok(!fxCss.includes('backdrop-filter'), 'flight effect avoids expensive backdrop blur');
  assert.ok(!fxCss.includes('filter:'), 'flight effect avoids animated filters');
});

test('wonder trade enforces a 5 minute cooldown across clicks, reopen and reload', async () => {
  let now = 2000000;
  const storage = createMemoryStorage();
  const h = createBagHarness({
    db: makeTestDb({ party: { 1: makeTestPokemon('Bulbasaur', 1) } }),
    random: () => 0.3,
    now: () => now,
    localStorage: storage
  });
  h.open();
  h.click(h.buttonTarget('data-tab', 'trade'));
  h.changeField('bag-wonder-select', 'party|slot1');
  h.click(h.buttonTarget('data-wonder', '1'));
  await h.flushMicrotasks();
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.html.includes('冷卻中 5:00'));
  assert.ok(h.html.includes('aria-disabled="true"'));

  h.clearNotices();
  h.click(h.buttonTarget('data-wonder', '1'));
  await h.flushMicrotasks();
  assert.equal(h.lastNotice().type, 'info');
  assert.ok(h.lastNotice().message.includes('冷卻'));
  assert.ok(h.lastNotice().message.includes('5:00'));

  // Reopen keeps the cooldown.
  h.click(h.buttonTarget('data-bag-close', '1'));
  assert.equal(h.overlay, null);
  h.open();
  h.click(h.buttonTarget('data-tab', 'trade'));
  assert.ok(h.html.includes('冷卻中'));

  // A fresh page load sharing localStorage also keeps the cooldown.
  const reloaded = createBagHarness({
    db: makeTestDb({ party: { 1: makeTestPokemon('Bulbasaur', 1) } }),
    random: () => 0.3,
    now: () => now,
    localStorage: storage
  });
  reloaded.open();
  reloaded.click(reloaded.buttonTarget('data-tab', 'trade'));
  assert.ok(reloaded.html.includes('冷卻中'));
  reloaded.changeField('bag-wonder-select', 'party|slot1');
  reloaded.click(reloaded.buttonTarget('data-wonder', '1'));
  await reloaded.flushMicrotasks();
  assert.equal(reloaded.lastNotice().type, 'info');
  assert.ok(reloaded.lastNotice().message.includes('冷卻'));

  // 4:59 after the first trade is still blocked.
  now += 4 * 60 * 1000 + 59 * 1000;
  h.clearNotices();
  h.changeField('bag-wonder-select', 'party|slot1');
  h.click(h.buttonTarget('data-wonder', '1'));
  await h.flushMicrotasks();
  assert.equal(h.lastNotice().type, 'info');
  assert.ok(h.lastNotice().message.includes('0:01'));

  // Exactly 5:00 is allowed again.
  now += 1000;
  h.clearNotices();
  h.changeField('bag-wonder-select', 'party|slot1');
  h.click(h.buttonTarget('data-wonder', '1'));
  await h.flushMicrotasks();
  assert.equal(h.lastNotice().type, 'success');
});

test('settlement merges multi-tab changes and omits no-op bag deltas from narration', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      credits: 5000,
      bp: 100,
      party: { 1: makeTestPokemon('Bulbasaur', 1, { item: null }) },
      items: { leftovers: 1, hpup: 1, bottlecap: 1 },
      location: { x: 1, y: 1 }
    })
  });
  h.open();
  const catalog = h.context.PKM_BAG_CATALOG;
  const hpupPrice = catalog.getItem('hpup').price;

  h.click(h.buttonTarget('data-tab', 'shop'));
  h.click(h.buttonTarget('data-buy', 'battle_tower|C|bottlecap'));
  h.click(h.buttonTarget('data-buy', 'battle_tower|C|hpup'));
  assert.ok(h.html.includes(String(5000 - 3000 - hpupPrice)));

  h.click(h.buttonTarget('data-tab', 'inventory'));
  h.click(h.bagItemTarget('leftovers'));
  h.click(h.monCardTarget('party', 'slot1'));

  h.click(h.buttonTarget('data-tab', 'training'));
  h.click(h.buttonTarget('data-bottle-cap', 'hp'));
  h.click(h.buttonTarget('data-use-ev', 'hpup|hp'));
  assert.equal(h.lastNotice().type, 'success');
  assert.ok(h.lastNotice().message.includes('HP EV +10'));
  assert.ok(h.html.includes('待結算變更'));

  await h.settleAndWait();
  assert.equal(h.actions.length, 1, 'single merged action');
  assert.equal(h.tavernInputs.length, 1, 'single tavern input');
  assert.equal(h.actions[0].action, 'draft.settle');
  const payload = h.actions[0].payload;
  assert.deepEqual(Object.keys(payload).sort(), ['bagItems', 'credits', 'partySlots']);
  assert.equal(payload.credits, 5000 - 3000 - hpupPrice);
  assert.equal(payload.bp, undefined);
  assert.deepEqual(payload.bagItems, { hpup: 1, bottlecap: 1 });
  assert.equal(payload.partySlots[0].item, 'Leftovers');
  assert.equal(payload.partySlots[0].stats_meta.ivs.hp, 31);
  assert.equal(payload.partySlots[0].stats_meta.evs.hp, 10);
  assert.equal(payload.partySlots[0].stats_meta.evs.atk, 0);

  const narrative = h.tavernInputs[0].text;
  assert.ok(narrative.startsWith('【戰術背包結算】'));
  assert.equal(narrative.split('\n- ').length - 1, 3, 'credits, bag net delta and party only');
  assert.ok(narrative.includes('C 點'));
  assert.ok(narrative.includes('背包道具'));
  assert.ok(narrative.includes('隊伍 1'));
  assert.ok(!narrative.includes('BP'));
  assert.ok(!narrative.includes('HP Up'));
  assert.equal(h.overlay, null);
  assert.ok(h.renderCalls.dashboard >= 1);
  assert.equal(h.lastNotice().type, 'success');
});

test('settlement failure keeps draft for retry, blocks double submit and reports tavern failure', async () => {
  let mode = 'fail';
  const retry = createBagHarness({
    db: makeTestDb({
      party: { 1: makeTestPokemon('Bulbasaur', 1) },
      items: { leftovers: 1 }
    }),
    quietErrors: true,
    postPkmAction: async () => {
      if (mode === 'fail') throw new Error('network down');
      return { ok: true };
    }
  });
  retry.open();
  retry.click(retry.bagItemTarget('leftovers'));
  retry.click(retry.monCardTarget('party', 'slot1'));
  await retry.settleAndWait();
  assert.equal(retry.lastNotice().type, 'error');
  assert.ok(retry.lastNotice().message.includes('network down'));
  assert.ok(retry.overlay, 'overlay stays open on action failure');
  assert.ok(retry.html.includes('待結算變更'));
  assert.equal(retry.tavernInputs.length, 0);
  assert.equal(retry.db.party.slot1.item, null);

  mode = 'ok';
  await retry.settleAndWait();
  assert.equal(retry.actions.length, 2);
  assert.equal(retry.tavernInputs.length, 1);
  assert.equal(retry.overlay, null);
  assert.equal(retry.db.party.slot1.item, 'Leftovers');

  let resolvePending;
  const pending = new Promise((resolve) => { resolvePending = resolve; });
  const slow = createBagHarness({
    db: makeTestDb({
      party: { 1: makeTestPokemon('Bulbasaur', 1) },
      items: { leftovers: 1 }
    }),
    postPkmAction: () => pending
  });
  slow.open();
  slow.click(slow.bagItemTarget('leftovers'));
  slow.click(slow.monCardTarget('party', 'slot1'));
  slow.click(slow.buttonTarget('data-settle', '1'));
  slow.click(slow.buttonTarget('data-settle', '1'));
  assert.equal(slow.actions.length, 1, 'second settle click ignored while pending');
  assert.ok(slow.html.includes('結算中'));
  resolvePending({ ok: true });
  await slow.flushMicrotasks();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(slow.tavernInputs.length, 1);
  assert.equal(slow.overlay, null);

  const tavernFail = createBagHarness({
    db: makeTestDb({
      party: { 1: makeTestPokemon('Bulbasaur', 1) },
      items: { leftovers: 1 }
    }),
    quietErrors: true,
    postTavernInput: async () => { throw new Error('tavern down'); }
  });
  tavernFail.open();
  tavernFail.click(tavernFail.bagItemTarget('leftovers'));
  tavernFail.click(tavernFail.monCardTarget('party', 'slot1'));
  await tavernFail.settleAndWait();
  assert.equal(tavernFail.actions.length, 1);
  assert.equal(tavernFail.tavernInputs.length, 1);
  assert.equal(tavernFail.overlay, null);
  assert.equal(tavernFail.lastNotice().type, 'warning');
  assert.ok(tavernFail.lastNotice().message.includes('狀態已寫入'));
  assert.equal(tavernFail.db.party.slot1.item, 'Leftovers');
});

test('optimistic db update mirrors settled credits, bag, party and box on reopen', async () => {
  const h = createBagHarness({
    db: makeTestDb({
      credits: 5000,
      bp: 100,
      party: {
        1: makeTestPokemon('Bulbasaur', 1, { item: null }),
        2: makeTestPokemon('Rattata', 2, { isLead: false })
      },
      box: {
        storage_01: makeTestPokemon('Pidgey', 0, { slot: undefined, isLead: false })
      },
      items: { leftovers: 1 },
      location: { x: 1, y: 1 }
    })
  });
  h.open();
  h.click(h.buttonTarget('data-tab', 'shop'));
  h.click(h.buttonTarget('data-buy', 'battle_tower|BP|bottlecap'));
  h.click(h.buttonTarget('data-tab', 'inventory'));
  h.click(h.bagItemTarget('leftovers'));
  h.click(h.monCardTarget('party', 'slot1'));
  const swapTransfer = h.dragStart(h.monCardTarget('party', 'slot2'));
  h.drop(h.monCardTarget('box', 'storage_01'), swapTransfer);
  await h.settleAndWait();

  assert.equal(h.actions.length, 1);
  assert.equal(h.tavernInputs.length, 1);
  const payload = h.actions[0].payload;
  assert.deepEqual(Object.keys(payload).sort(), ['bagItems', 'boxSlots', 'bp', 'partySlots']);
  assert.equal(payload.bp, 75);
  assert.deepEqual(payload.bagItems, { bottlecap: 1 });
  assert.equal(payload.partySlots[0].item, 'Leftovers');
  assert.equal(payload.partySlots[1].name, 'Pidgey');
  assert.deepEqual(payload.boxSlots.map((pokemon) => pokemon.name), ['Rattata']);

  assert.equal(h.db.player.bp, 75);
  assert.deepEqual(plain(h.db.player.bag.items), { bottlecap: 1 });
  assert.deepEqual(plain(h.db.bag.items), { bottlecap: 1 });
  assert.equal(h.db.player.party.slot1.item, 'Leftovers');
  assert.equal(h.db.player.party.slot2.name, 'Pidgey');
  assert.equal(h.db.player.box.storage_01.name, 'Rattata');
  assert.equal(h.db.box.storage_01.name, 'Rattata');

  h.open();
  assert.ok(!h.html.includes('待結算變更'));
  assert.ok(h.html.includes('Pidgey'));
  const actionCount = h.actions.length;
  await h.settleAndWait();
  assert.equal(h.actions.length, actionCount, 'reopened settled state has no changes');
  assert.equal(h.lastNotice().type, 'info');
});
