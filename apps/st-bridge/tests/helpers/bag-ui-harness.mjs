import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(HERE, '../../..');
const BAG_CATALOG_SOURCE = readFileSync(path.join(APP_ROOT, 'st-bridge/packs/pkm-common/bag-catalog.js'), 'utf8');
const CLOUD_BOX_SIGNAL_SOURCE = readFileSync(path.join(APP_ROOT, 'shared/dashboard/cloud-box-signal.js'), 'utf8');
const CAMP_DATA_SOURCE = readFileSync(path.join(APP_ROOT, 'shared/dashboard/camp-data.js'), 'utf8');
const BAG_MANAGER_SOURCE = readFileSync(path.join(APP_ROOT, 'shared/dashboard/bag-manager.js'), 'utf8');
const POKEDEX_SOURCE = readFileSync(path.join(APP_ROOT, 'shared/pokedex-data.js'), 'utf8');
let cachedRealPokedex = null;

export function loadRealPokedexSubset(keys) {
  if (!cachedRealPokedex) {
    const sandbox = {};
    vm.createContext(sandbox);
    vm.runInContext(POKEDEX_SOURCE, sandbox, { filename: 'pokedex-data.js' });
    cachedRealPokedex = sandbox.POKEDEX || {};
  }
  const subset = {};
  for (const key of keys) {
    if (cachedRealPokedex[key]) subset[key] = clone(cachedRealPokedex[key]);
  }
  return subset;
}

export function createMemoryStorage() {
  const data = new Map();
  return {
    getItem(key) {
      const k = String(key);
      return data.has(k) ? data.get(k) : null;
    },
    setItem(key, value) {
      data.set(String(key), String(value));
    },
    removeItem(key) {
      data.delete(String(key));
    },
    clear() {
      data.clear();
    }
  };
}

export function clone(value) {
  if (value === undefined || value === null) return value;
  return JSON.parse(JSON.stringify(value));
}

export function makeTestPokemon(name, index = 1, extra = {}) {
  const base = {
    slot: index,
    name,
    nickname: null,
    species: name,
    gender: 'M',
    lv: 20 + index,
    quality: 'medium',
    nature: 'Adamant',
    ability: 'Overgrow',
    shiny: false,
    item: null,
    mechanic: null,
    teraType: null,
    isAce: true,
    isLead: index === 1,
    friendship: { avs: { trust: 0, passion: 0, insight: 0, devotion: 0 } },
    moves: { move1: 'Tackle', move2: null, move3: null, move4: null },
    stats_meta: {
      ivs: { hp: 15, atk: 20, def: 25, spa: 10, spd: 30, spe: 5 },
      ev_level: 0,
      evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }
    },
    notes: null
  };
  const merged = { ...base, ...extra };
  if (extra.stats_meta) {
    merged.stats_meta = {
      ...base.stats_meta,
      ...extra.stats_meta
    };
    if (extra.stats_meta.evs) merged.stats_meta.evs = { ...base.stats_meta.evs, ...extra.stats_meta.evs };
    if (extra.stats_meta.ivs) merged.stats_meta.ivs = { ...base.stats_meta.ivs, ...extra.stats_meta.ivs };
  }
  return merged;
}

export function makeEmptyPartySlot(index) {
  return { slot: index, name: null };
}

export function makeTestDb(options = {}) {
  const party = {};
  for (let index = 1; index <= 6; index += 1) {
    const provided = options.party && options.party[index];
    party[`slot${index}`] = provided || makeEmptyPartySlot(index);
  }
  const box = {};
  Object.entries(options.box || {}).forEach(([key, pokemon]) => {
    if (pokemon) box[key] = pokemon;
  });
  const bag = { items: clone(options.items || {}) };
  const db = {
    player: {
      name: options.trainer || 'Ash',
      credits: options.credits === undefined ? 5000 : options.credits,
      bp: options.bp === undefined ? 120 : options.bp,
      unlocks: { enable_tactical_bag: options.unlocked !== false },
      party,
      box,
      bag,
      settings: {}
    },
    party,
    box,
    bag,
    world: { location: options.location || { x: 1, y: 1 } },
    settings: {}
  };
  return db;
}

export function createStubPokedex() {
  return {
    bulbasaur: {
      num: 1,
      name: 'Bulbasaur',
      baseStats: { hp: 45, atk: 49, def: 49, spa: 65, spd: 65, spe: 45 },
      abilities: { 0: 'Overgrow', H: 'Chlorophyll' },
      genderRatio: { M: 0.875, F: 0.125 }
    },
    pidgey: {
      num: 16,
      name: 'Pidgey',
      baseStats: { hp: 40, atk: 45, def: 40, spa: 35, spd: 35, spe: 56 },
      abilities: { 0: 'Keen Eye', 1: 'Tangled Feet', H: 'Big Pecks' },
      genderRatio: { M: 0.5, F: 0.5 }
    },
    rattata: {
      num: 19,
      name: 'Rattata',
      baseStats: { hp: 30, atk: 56, def: 35, spa: 25, spd: 35, spe: 72 },
      abilities: { 0: 'Run Away', 1: 'Guts', H: 'Hustle' }
    },
    pikachu: {
      num: 25,
      name: 'Pikachu',
      baseStats: { hp: 35, atk: 55, def: 40, spa: 50, spd: 50, spe: 90 },
      abilities: { 0: 'Static', H: 'Lightning Rod' }
    }
  };
}

function createFakeElement(tagName, registry) {
  const listeners = new Map();
  let innerHtml = '';
  const element = {
    tagName: String(tagName || '').toUpperCase(),
    id: '',
    className: '',
    value: '',
    src: '',
    style: {},
    get innerHTML() {
      return innerHtml;
    },
    set innerHTML(next) {
      innerHtml = String(next == null ? '' : next);
      if (typeof registry.onInnerHtml === 'function') registry.onInnerHtml(this);
    },
    classList: {
      add() {},
      remove() {},
      toggle() {},
      contains() { return false; }
    },
    addEventListener(type, listener) {
      const key = String(type || '');
      if (!listeners.has(key)) listeners.set(key, []);
      listeners.get(key).push(listener);
    },
    dispatch(type, event) {
      for (const listener of listeners.get(String(type)) || []) listener(event);
    },
    appendChild() {},
    remove() {
      if (this.id) registry.unregister(this.id, this);
    },
    select() {},
    focus() {}
  };
  return element;
}

export function createBagHarness(options = {}) {
  const notices = [];
  const actions = [];
  const tavernInputs = [];
  const confirms = [];
  const denied = [];
  const clipboard = [];
  const renderCalls = { dashboard: 0, party: 0, box: 0 };
  const rootListeners = new Map();
  const registeredIds = new Map();
  let overlay = null;
  const fieldOverrides = new Map();

  const db = options.db || makeTestDb(options);
  const confirmImpl = options.confirm || (() => true);
  const postActionImpl = options.postPkmAction || null;
  const postTavernImpl = options.postTavernInput || null;

  const scrollableElements = {
    '.pkm-bag-body': [{ scrollTop: 0, scrollLeft: 0 }],
    '.pkm-bag-inv-scroll': [{ scrollTop: 0, scrollLeft: 0 }, { scrollTop: 0, scrollLeft: 0 }, { scrollTop: 0, scrollLeft: 0 }],
    '.pkm-bag-shop-list': [{ scrollTop: 0, scrollLeft: 0 }]
  };

  const registry = {
    register(id, element) {
      if (id) registeredIds.set(String(id), element);
      if (id === 'pkm-bag-overlay') overlay = element;
    },
    unregister(id, element) {
      if (registeredIds.get(String(id)) === element) registeredIds.delete(String(id));
      if (id === 'pkm-bag-overlay' && overlay === element) overlay = null;
      if (id === 'pkm-bag-minigame' && registeredIds.get(String(id)) === element) registeredIds.delete(String(id));
    },
    onInnerHtml(element) {
      if (element === overlay) {
        fieldOverrides.clear();
        Object.values(scrollableElements).forEach((list) => {
          list.forEach((node) => {
            node.scrollTop = 0;
            node.scrollLeft = 0;
          });
        });
      }
    }
  };

  function parseFieldValue(id) {
    const html = overlay ? String(overlay.innerHTML || '') : '';
    const selectRe = new RegExp(`<select[^>]*id="${id}"[^>]*>([\\s\\S]*?)</select>`);
    const selectMatch = html.match(selectRe);
    if (selectMatch) {
      const optionsHtml = selectMatch[1];
      const optionRe = /<option\s+value="([^"]*)"([^>]*)>([\s\S]*?)<\/option>/g;
      let firstValue = null;
      let selectedValue = null;
      let match = null;
      while ((match = optionRe.exec(optionsHtml))) {
        if (firstValue === null) firstValue = match[1];
        if (/\bselected\b/.test(match[2])) selectedValue = match[1];
      }
      if (selectedValue !== null) return selectedValue;
      return firstValue === null ? '' : firstValue;
    }
    const textareaRe = new RegExp(`<textarea[^>]*id="${id}"[^>]*>([\\s\\S]*?)</textarea>`);
    const textareaMatch = html.match(textareaRe);
    if (textareaMatch) {
      return textareaMatch[1]
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&');
    }
    return '';
  }

  function fieldElement(id) {
    const html = overlay ? String(overlay.innerHTML || '') : '';
    if (!html.includes(`id="${id}"`)) return null;
    const element = {
      id,
      get value() {
        if (fieldOverrides.has(id)) return fieldOverrides.get(id);
        return parseFieldValue(id);
      },
      set value(next) {
        fieldOverrides.set(id, String(next));
      },
      select() {},
      focus() {}
    };
    return element;
  }

  const document = {
    body: {
      appendChild(element) {
        registry.register(element.id, element);
        return element;
      }
    },
    head: {
      appendChild(element) {
        return element;
      }
    },
    createElement(tagName) {
      return createFakeElement(tagName, registry);
    },
    getElementById(id) {
      const key = String(id);
      if (key === 'pkm-bag-overlay') return overlay;
      if (registeredIds.has(key)) return registeredIds.get(key);
      return fieldElement(key);
    },
    querySelector(selector) {
      const list = scrollableElements[String(selector)];
      return list && list.length ? list[0] : null;
    },
    querySelectorAll(selector) {
      return scrollableElements[String(selector)] || [];
    },
    addEventListener() {},
    removeEventListener() {}
  };

  const sandbox = {
    console: options.quietErrors
      ? { log: console.log, info: console.info, warn: console.warn, error() {} }
      : console,
    document,
    btoa: globalThis.btoa,
    atob: globalThis.atob,
    navigator: {
      userAgent: 'node:test',
      clipboard: {
        writeText(text) {
          clipboard.push(String(text));
          return Promise.resolve();
        }
      }
    },
    addEventListener(type, listener) {
      const key = String(type || '');
      if (!rootListeners.has(key)) rootListeners.set(key, new Set());
      rootListeners.get(key).add(listener);
    },
    removeEventListener(type, listener) {
      rootListeners.get(String(type))?.delete(listener);
    },
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    confirm(message) {
      confirms.push(message);
      return confirmImpl(message);
    },
    showMovePoolNotification(message, type) {
      notices.push({ message, type: type || 'info' });
    },
    showDashboardNotice() {},
    triggerBagAccessDenied(element) {
      denied.push(element || true);
    },
    renderDashboard() {
      renderCalls.dashboard += 1;
    },
    renderPartyList() {
      renderCalls.party += 1;
    },
    renderBoxPage() {
      renderCalls.box += 1;
    },
    getSpriteUrl(species) {
      return `icons/${species}.png`;
    },
    getItemIconUrl(slug) {
      return `items/${slug}.png`;
    },
    getItemIconUrlPS(slug) {
      return `ps/${slug}.png`;
    },
    Locale: {
      pokemon(species) {
        return species;
      }
    },
    postPkmAction: async (action, payload) => {
      actions.push({ action, payload: clone(payload) });
      if (postActionImpl) return postActionImpl(action, payload);
      return { ok: true };
    },
    postTavernInput: async (text, meta) => {
      tavernInputs.push({ text, meta: clone(meta) });
      if (postTavernImpl) return postTavernImpl(text, meta);
      return { ok: true };
    }
  };
  if (typeof options.fetch === 'function') sandbox.fetch = options.fetch;
  sandbox.matchMedia = typeof options.matchMedia === 'function'
    ? options.matchMedia
    : (query) => ({
      matches: options.compactViewport === true && /max-width/.test(String(query || '')),
      media: String(query || ''),
      addEventListener() {},
      removeEventListener() {}
    });
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  sandbox.parent = options.parent || sandbox;
  sandbox.top = sandbox;
  sandbox.unsafeWindow = sandbox;
  sandbox.__testRandom = typeof options.random === 'function' ? options.random : Math.random;
  sandbox.POKEDEX = options.pokedex || createStubPokedex();
  sandbox.localStorage = options.localStorage || createMemoryStorage();

  const context = vm.createContext(sandbox);
  vm.runInContext('Math.random = function () { return globalThis.__testRandom(); };', context);
  new vm.Script(BAG_CATALOG_SOURCE, { filename: 'bag-catalog.js' }).runInContext(context);
  new vm.Script(CLOUD_BOX_SIGNAL_SOURCE, { filename: 'cloud-box-signal.js' }).runInContext(context);
  new vm.Script(CAMP_DATA_SOURCE, { filename: 'camp-data.js' }).runInContext(context);
  new vm.Script(BAG_MANAGER_SOURCE, { filename: 'bag-manager.js' }).runInContext(context);
  context.DashboardBagManager.install({
    product: 'test',
    getDb: () => db,
    bagInputSource: 'test:bag',
    now: typeof options.now === 'function' ? options.now : undefined
  });

  function makeTarget(attrs = {}, parent = null) {
    const classes = new Set();
    const target = {
      attrs,
      parent,
      classList: {
        add(name) { classes.add(name); },
        remove(name) { classes.delete(name); },
        toggle(name) { if (classes.has(name)) classes.delete(name); else classes.add(name); },
        contains(name) { return classes.has(name); }
      },
      closest(selector) {
        const parts = String(selector || '').split(',').map((part) => part.trim()).filter(Boolean);
        for (let node = target; node; node = node.parent) {
          for (const part of parts) {
            const match = part.match(/^\[([\w-]+)\]$/);
            if (match && Object.prototype.hasOwnProperty.call(node.attrs, match[1])) return node;
          }
        }
        return null;
      },
      getAttribute(name) {
        return Object.prototype.hasOwnProperty.call(attrs, name) && attrs[name] !== undefined && attrs[name] !== null
          ? String(attrs[name])
          : null;
      },
      hasAttribute(name) {
        return Object.prototype.hasOwnProperty.call(attrs, name) && attrs[name] !== undefined && attrs[name] !== null;
      },
      stopPropagation() {},
      preventDefault() {}
    };
    return target;
  }

  const bagGridTarget = () => makeTarget({ 'data-drop-bag': '1' });
  function monCardTarget(loc, key, empty = false) {
    if (empty) {
      return makeTarget({
        'data-mon-card': '1',
        'data-mon-loc': loc,
        'data-mon-key': key,
        'data-drop-mon': '1'
      });
    }
    return makeTarget({
      'data-mon-card': '1',
      'data-drag-kind': 'mon',
      'data-loc': loc,
      'data-key': key,
      'data-mon-loc': loc,
      'data-mon-key': key,
      'data-drop-mon': '1'
    });
  }
  function heldTarget(loc, key) {
    return makeTarget({
      'data-held-mon': loc,
      'data-held-key': key,
      'data-drag-kind': 'held',
      'data-loc': loc,
      'data-key': key
    }, monCardTarget(loc, key));
  }
  function bagItemTarget(id) {
    return makeTarget({
      'data-bag-item': id,
      'data-item-id': id,
      'data-drag-kind': 'bag'
    }, bagGridTarget());
  }
  function trainTarget(loc, key) {
    return makeTarget({ 'data-train-mon': `${loc}|${key}` }, monCardTarget(loc, key));
  }
  function buttonTarget(attr, value) {
    return makeTarget({ [attr]: value === undefined ? '1' : value });
  }

  function click(target) {
    if (!overlay) throw new Error('overlay is not open');
    overlay.dispatch('click', { target, stopPropagation() {}, preventDefault() {} });
  }
  function changeField(id, value) {
    fieldOverrides.set(id, String(value));
    if (!overlay) throw new Error('overlay is not open');
    const element = fieldElement(id);
    overlay.dispatch('change', { target: element });
  }
  function inputField(id, value) {
    fieldOverrides.set(id, String(value));
    if (!overlay) throw new Error('overlay is not open');
    const element = fieldElement(id);
    overlay.dispatch('input', { target: element });
  }
  function makeDataTransfer() {
    const store = new Map();
    return {
      effectAllowed: '',
      dropEffect: '',
      setData(type, value) { store.set(type, String(value)); },
      getData(type) { return store.has(type) ? store.get(type) : ''; }
    };
  }
  function dragStart(target) {
    if (!overlay) throw new Error('overlay is not open');
    const dataTransfer = makeDataTransfer();
    overlay.dispatch('dragstart', { target, dataTransfer, preventDefault() {} });
    return dataTransfer;
  }
  function dragOver(target) {
    if (!overlay) throw new Error('overlay is not open');
    const dataTransfer = makeDataTransfer();
    overlay.dispatch('dragover', { target, dataTransfer, preventDefault() {} });
    return dataTransfer;
  }
  function dragLeave(target) {
    if (!overlay) throw new Error('overlay is not open');
    overlay.dispatch('dragleave', { target });
  }
  function drop(target, dataTransfer) {
    if (!overlay) throw new Error('overlay is not open');
    overlay.dispatch('drop', { target, dataTransfer: dataTransfer || makeDataTransfer(), preventDefault() {} });
  }
  function dragEnd() {
    if (!overlay) return;
    overlay.dispatch('dragend', { target: null });
  }
  function postWindowMessage(data) {
    for (const listener of rootListeners.get('message') || []) {
      listener.call(sandbox, { data });
    }
  }
  function renderHtml() {
    return overlay ? String(overlay.innerHTML || '') : '';
  }
  function open() {
    context.openTacticalBag(null);
  }

  return {
    context,
    db,
    notices,
    actions,
    tavernInputs,
    confirms,
    denied,
    clipboard,
    renderCalls,
    open,
    click,
    changeField,
    inputField,
    dragStart,
    dragOver,
    dragLeave,
    drop,
    dragEnd,
    postWindowMessage,
    makeTarget,
    bagGridTarget,
    monCardTarget,
    heldTarget,
    bagItemTarget,
    trainTarget,
    buttonTarget,
    get html() { return renderHtml(); },
    get overlay() { return overlay; },
    lastNotice() { return notices[notices.length - 1] || null; },
    clearNotices() { notices.length = 0; },
    fieldValue(id) {
      if (fieldOverrides.has(id)) return fieldOverrides.get(id);
      return parseFieldValue(id);
    },
    elementById(id) {
      return document.getElementById(id);
    },
    storage: sandbox.localStorage,
    scrollable(selector, index = 0) {
      const list = scrollableElements[String(selector)];
      return list ? list[index] : null;
    },
    async flushMicrotasks(count = 16) {
      for (let index = 0; index < count; index += 1) await Promise.resolve();
    },
    async settleAndWait() {
      click(buttonTarget('data-settle', '1'));
      await this.flushMicrotasks();
      await new Promise((resolve) => setTimeout(resolve, 0));
      await this.flushMicrotasks();
    },
    clickMinigameClose() {
      const wrap = document.getElementById('pkm-bag-minigame');
      if (!wrap) return;
      const close = makeTarget({ 'data-close-minigame': '1' });
      wrap.dispatch('click', { target: close });
    },
    setSignalTerminals(terminals) {
      context.PKMCloudBoxSignal.setTerminals(terminals);
    }
  };
}
