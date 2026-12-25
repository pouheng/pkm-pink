import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(HERE, '../../..');
const BRIDGE_SOURCE = readFileSync(path.join(APP_ROOT, 'st-bridge/bridge.js'), 'utf8');

function createBridgeSandbox(options = {}) {
  const fetchCalls = [];
  const toastCalls = [];
  const errors = [];
  let active = 0;
  let maxActive = 0;
  let resolveLoaded;
  const loadedPromise = new Promise((resolve) => { resolveLoaded = resolve; });

  const manifest = options.manifest || {
    version: '0.1.0',
    activePack: 'test',
    packs: {
      test: {
        label: 'Test Pack',
        product: 'universal',
        scripts: options.scripts || []
      }
    }
  };

  const sandbox = {
    console: {
      log() {},
      warn() {},
      error(...args) { errors.push(args.map(String).join(' ')); }
    },
    URL,
    setTimeout,
    clearTimeout,
    performance: { now: () => Date.now(), getEntriesByType: () => [] },
    toastr: {
      info(message, title) { toastCalls.push({ level: 'info', message, title }); return {}; },
      success(message, title) { toastCalls.push({ level: 'success', message, title }); return {}; },
      warning(message, title) { toastCalls.push({ level: 'warning', message, title }); return {}; },
      error(message, title) { toastCalls.push({ level: 'error', message, title }); return {}; },
      clear() {}
    },
    document: {
      currentScript: { src: options.url || 'https://example.test/apps/st-bridge/bridge.js?pack=test' },
      getElementsByTagName: () => []
    },
    CustomEvent: class CustomEvent {
      constructor(type, init) {
        this.type = type;
        this.detail = init && init.detail;
      }
    },
    dispatchEvent(event) {
      if (event && event.type === 'st-bridge:loaded') resolveLoaded(event.detail);
    },
    __order: []
  };

  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.fetch = async (rawUrl, init = {}) => {
    const url = String(rawUrl);
    const isManifest = url.includes('manifest.json');
    fetchCalls.push({ url, cache: init.cache });
    if (isManifest) {
      return {
        ok: true,
        status: 200,
        async json() {
          await new Promise((resolve) => setTimeout(resolve, options.manifestDelayMs || 0));
          return manifest;
        }
      };
    }
    if (Array.isArray(options.failUrls) && options.failUrls.some((part) => url.includes(part))) {
      return { ok: false, status: 404, async text() { return ''; } };
    }
    active += 1;
    maxActive = Math.max(maxActive, active);
    await new Promise((resolve) => setTimeout(resolve, options.scriptDelayMs || 20));
    active -= 1;
    const source = (options.sources && options.sources[url]) || `globalThis.__order.push(${JSON.stringify(url)});`;
    return {
      ok: true,
      status: 200,
      async text() { return source; }
    };
  };

  const context = vm.createContext(sandbox);
  vm.runInContext(BRIDGE_SOURCE, context, { filename: 'bridge.js' });
  return { sandbox, fetchCalls, toastCalls, errors, loadedPromise, getMaxActive: () => maxActive };
}

test('bridge fetches classic pack scripts in parallel but evaluates them in manifest order', async () => {
  const scripts = Array.from({ length: 6 }, (_, index) => ({
    id: `script-${index + 1}`,
    type: 'script',
    url: `./packs/s${index + 1}.js`
  }));
  const harness = createBridgeSandbox({ scripts, scriptDelayMs: 30 });
  const state = await harness.loadedPromise;

  assert.equal(harness.getMaxActive(), 6, 'all classic scripts should be fetched concurrently');
  assert.deepEqual(Array.from(state.loaded, (entry) => entry.id), scripts.map((entry) => entry.id));
  assert.deepEqual(Array.from(harness.sandbox.__order), scripts.map((entry) => `https://example.test/apps/st-bridge/packs/s${entry.id.split('-')[1]}.js`));
  assert.ok(state.loadDurationMs < scripts.length * 30, 'parallel loading should finish faster than sequential fetching');
  const scriptCalls = harness.fetchCalls.filter((call) => call.url.endsWith('.js'));
  assert.equal(scriptCalls.length, 6, 'each classic script is fetched exactly once');
  assert.ok(scriptCalls.every((call) => call.cache === 'default'), 'normal loads use the browser HTTP cache');
  assert.ok(harness.toastCalls.some((call) => call.level === 'success'), 'loading toast is replaced by success');
});

test('bridge force reload bypasses browser cache and optional failures do not abort loading', async () => {
  const harness = createBridgeSandbox({
    url: 'https://example.test/apps/st-bridge/bridge.js?pack=test&force=1',
    scripts: [
      { id: 'optional-missing', type: 'script', url: './packs/missing.js', required: false },
      { id: 'after-missing', type: 'script', url: './packs/ok.js' }
    ],
    failUrls: ['missing.js']
  });
  const state = await harness.loadedPromise;

  assert.equal(state.failedOptional.length, 1);
  assert.deepEqual(Array.from(state.loaded, (entry) => entry.id), ['after-missing']);
  const scriptCalls = harness.fetchCalls.filter((call) => call.url.endsWith('.js'));
  assert.equal(scriptCalls.length, 2);
  assert.ok(scriptCalls.every((call) => call.cache === 'reload'), 'force=1 uses reload cache mode');
  assert.ok(harness.toastCalls.some((call) => call.level === 'warning'), 'partial failure reports a warning toast');
});
