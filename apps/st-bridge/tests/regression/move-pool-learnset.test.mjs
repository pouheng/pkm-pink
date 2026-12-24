import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';
import { ST_BRIDGE_ROOT } from '../helpers/load-pack-runtime.mjs';

const APP_ROOT = path.resolve(ST_BRIDGE_ROOT, '..');
const LEARNSETS_PATH = path.resolve(ST_BRIDGE_ROOT, 'packs/pkm-common/learnsets.js');
const MOVE_POOL_PATH = path.resolve(APP_ROOT, 'shared/dashboard/move-pool.js');

const learnsetsSource = await readFile(LEARNSETS_PATH, 'utf8');
const movePoolSource = await readFile(MOVE_POOL_PATH, 'utf8');

function plain(value) {
    return JSON.parse(JSON.stringify(value));
}

function createMovePoolContext({ loadMode = 'preload', fetchImpl } = {}) {
    const context = { console, setTimeout, clearTimeout };
    context.globalThis = context;
    context.window = context;
    context.translateMoveName = (name) => `译:${name}`;
    context.translatePokemonNameApp = (name) => `译种:${name}`;
    let fetchCalls = 0;
    let appendedScriptSrc = '';
    context.fetch = fetchImpl || (async () => {
        fetchCalls += 1;
        return { ok: false, status: 404, json: async () => ({}) };
    });

    if (loadMode === 'preload') {
        vm.runInNewContext(learnsetsSource, context, { filename: 'learnsets.js' });
    } else if (loadMode === 'lazy') {
        context.document = {
            createElement() {
                return {};
            },
            head: {
                appendChild(script) {
                    appendedScriptSrc = script.src;
                    vm.runInNewContext(learnsetsSource, context, { filename: 'learnsets.js' });
                    if (typeof script.onload === 'function') script.onload();
                }
            }
        };
    }

    vm.runInNewContext(movePoolSource, context, { filename: 'move-pool.js' });
    context.DashboardMovePool.install({ getDb: () => ({}) });
    return {
        context,
        getFetchCalls: () => fetchCalls,
        getAppendedScriptSrc: () => appendedScriptSrc
    };
}

test('move pool loads bundled learnsets on demand and fixes Aegislash with no PokeAPI call', async () => {
    const { context, getFetchCalls, getAppendedScriptSrc } = createMovePoolContext({ loadMode: 'lazy' });
    const moves = await context.fetchMovePool('Aegislash', 100);

    assert.equal(getFetchCalls(), 0);
    assert.equal(getAppendedScriptSrc(), '../st-bridge/packs/pkm-common/learnsets.js?v=20261225-move-pool');
    assert.equal(moves.length, 17);
    const names = moves.map((move) => move.name);
    for (const required of ['Tackle', 'Shadow Sneak', 'Iron Head', 'Slash', "King's Shield", 'Sacred Sword', 'Swords Dance']) {
        assert.ok(names.includes(required), `Aegislash pool includes ${required}`);
    }
    assert.ok(moves.every((move) => move.level === 1));
    assert.equal(moves.find((move) => move.name === "King's Shield").displayName, "译:King's Shield");
});

test("move pool buttons safely select apostrophe moves like King's Shield", () => {
    const { context } = createMovePoolContext();
    let markup = '';
    context.document = {
        getElementById: () => null,
        body: {
            insertAdjacentHTML(position, html) {
                markup = html;
            }
        }
    };
    context.showMovePoolModal('slot1', 'Aegislash', 100, {
        move1: 'Double-Edge',
        move2: 'Iron Head',
        move3: null,
        move4: null
    }, [
        { name: 'Double-Edge', displayName: '双刃头锤', level: 1 },
        { name: "King's Shield", displayName: '王者盾牌', level: 1 },
        { name: 'Iron Head', displayName: '铁头', level: 1 }
    ], false);

    assert.ok(markup.includes('data-slot="slot1" data-move="King\'s Shield"'));
    assert.ok(markup.includes('onclick="selectMoveFromPool(this.dataset.slot, this.dataset.move)"'));
    assert.ok(!markup.includes("selectMoveFromPool('slot1', 'King's Shield')"));
    assert.ok(markup.includes('王者盾牌'));
    assert.equal(context.normalizeMoveName("King's Shield"), "King's Shield");
});

test('move pool resolves Chinese names and alternate Aegislash forms through bundled learnsets', async () => {
    const { context, getFetchCalls } = createMovePoolContext();
    const english = await context.fetchMovePool('Aegislash', 100);
    const chinese = await context.fetchMovePool('坚盾剑怪', 100);
    const blade = await context.fetchMovePool('Aegislash-Blade', 100);

    assert.equal(getFetchCalls(), 0);
    assert.deepEqual(plain(chinese), plain(english));
    assert.deepEqual(plain(blade), plain(english));
    assert.deepEqual(plain(await context.fetchMovePool('Aegislash-Blade', 100)), plain(blade), 'same species/level is served from cache');
});

test('bundled move pool honors the current level cutoff', async () => {
    const { context } = createMovePoolContext();
    const all = await context.fetchMovePool('Charizard', 100);
    const mid = await context.fetchMovePool('Charizard', 50);

    assert.equal(all.length, 21);
    assert.equal(mid.length, 20);
    assert.ok(all.some((move) => move.name === 'Inferno' && move.level === 54));
    assert.ok(!mid.some((move) => move.name === 'Inferno'));
    assert.ok(mid.every((move) => move.level <= 50));
});

test('move pool keeps PokeAPI as a fallback for species missing from local learnsets', async () => {
    let requestedUrl = '';
    const { context } = createMovePoolContext({
        loadMode: 'none',
        fetchImpl: async (url) => {
            requestedUrl = url;
            return {
                ok: true,
                json: async () => ({
                    moves: [{
                        move: { name: 'ember' },
                        version_group_details: [{
                            move_learn_method: { name: 'level-up' },
                            level_learned_at: 7
                        }]
                    }]
                })
            };
        }
    });
    const moves = await context.fetchMovePool('Custommon', 10);

    assert.match(requestedUrl, /pokeapi\.co\/api\/v2\/pokemon\/custommon$/);
    assert.deepEqual(plain(moves), [{ name: 'ember', level: 7, displayName: '译:ember' }]);
});

test('both dashboards cache-bust the local move pool loader', async () => {
    assert.match(movePoolSource, /learnsets\.js\?v=20261225-move-pool/);
    for (const dashboard of ['dashboard-main', 'dashboard-universal']) {
        const html = await readFile(path.join(APP_ROOT, dashboard, 'index.html'), 'utf8');
        assert.ok(html.includes('move-pool.js?v=20261225-move-pool-apostrophe'), `${dashboard} busts move-pool cache`);
    }
});
