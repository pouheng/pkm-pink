/**
 * ===========================================
 * BATTLE LAB - 對戰實驗室的驅動層
 * ===========================================
 *
 * 目的：在「和卡片完全相同的戰鬥環境」裡重複跑同一場戰鬥，方便除錯。
 *
 * 環境一致性的做法：
 * - 實驗室不重新實作戰鬥，而是把真正的 apps/battle-sim/index.html
 *   放進 iframe（卡片也是用 iframe 載入它）。同一份 HTML、同一份
 *   src/main.js 載入順序、同一組全域變數。
 * - 戰鬥資料用卡片相同的 postMessage 契約（{type:'pkm-battle-data'}）注入。
 * - 驅動用 UI 自己用的入口：initGame / handleAttack / performSwitch /
 *   tryRun / tryCatch / toggleMega，不另外開後門。
 *
 * 唯一的刻意差異：預設略過圖片/音效預載（見 skipPreload），
 * 因為那只是資源載入，不影響戰鬥判定；需要完整一致時可關掉。
 */

import { SCENARIOS, DEFAULT_SCENARIO_ID } from './scenarios.js';

const FRAME_URL = new URL('../index.html', window.location.href);
const TURN_TIMEOUT_MS = 120000;
const BOOT_TIMEOUT_MS = 60000;

const els = {
    frame: document.getElementById('battle-frame'),
    stage: document.querySelector('.lab-stage'),
    status: document.getElementById('lab-status'),
    seed: document.getElementById('lab-seed'),
    skipPreload: document.getElementById('lab-skip-preload'),
    scenarioSelect: document.getElementById('lab-scenario'),
    scenarioJson: document.getElementById('lab-scenario-json'),
    apply: document.getElementById('lab-apply'),
    reload: document.getElementById('lab-reload'),
    loadRegression: document.getElementById('lab-load-regression'),
    moves: document.getElementById('lab-moves'),
    singleControls: document.getElementById('lab-single-controls'),
    party: document.getElementById('lab-party'),
    partyTitle: document.getElementById('lab-party-title'),
    runBtn: document.getElementById('lab-run'),
    catchRow: document.getElementById('lab-catch-row'),
    doublesControls: document.getElementById('lab-doubles-controls'),
    doubleSlots: document.getElementById('lab-double-slots'),
    doubleRun: document.getElementById('lab-double-run'),
    doublesBoard: document.getElementById('lab-doubles'),
    doubleEnemy: document.getElementById('lab-double-enemy'),
    doublePlayer: document.getElementById('lab-double-player'),
    state: document.getElementById('lab-state'),
    log: document.getElementById('lab-log'),
    script: document.getElementById('lab-script'),
    scriptRun: document.getElementById('lab-script-run'),
    autoSwitch: document.getElementById('lab-auto-switch'),
    replayOut: document.getElementById('lab-replay-out'),
    exportRun: document.getElementById('lab-export-run'),
    error: document.getElementById('lab-error')
};

const lab = {
    frameReady: false,
    booting: false,
    bootPending: null,
    scenario: null,
    scenarioId: DEFAULT_SCENARIO_ID,
    seed: 20261216,
    skipPreload: true,
    pendingTurn: null,
    lastLogCount: 0,
    history: [],
    errors: [],
    busy: false,
    doubleSelection: [{}, {}],
    doubleSignature: '',
    scriptTouched: false
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function clone(value) {
    return JSON.parse(JSON.stringify(value));
}

function frameWindow() {
    return els.frame.contentWindow;
}

function frameDocument() {
    return els.frame.contentDocument;
}

function battle() {
    const win = frameWindow();
    return win && win.battle ? win.battle : null;
}

function doublesBattle() {
    const win = frameWindow();
    return win && win.DoublesBattle ? win.DoublesBattle.current : null;
}

function isDoublesData(data) {
    const win = frameWindow();
    if (win && win.DoublesBattle && typeof win.DoublesBattle.isDoublesData === 'function') {
        return win.DoublesBattle.isDoublesData(data);
    }
    const type = String(data && (data.battle_type || data.battleType || data.format) || '').toLowerCase().replace(/-/g, '_');
    return type === 'double' || ['double_ally', 'ally_double', 'double_partner', 'partner_double', 'multi_double', 'double_team'].includes(type);
}

function needsInput(state) {
    if (!state) return false;
    return state.phase === 'force_switch'
        || state.phase === 'pivot_switch'
        || state.phase === 'revival_choice';
}

function needsRevival(state) {
    return !!state && state.phase === 'revival_choice';
}

async function waitFor(predicate, timeoutMs, label) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
        try {
            if (predicate()) return true;
        } catch (error) {
            // iframe 還在前一個 document 時忽略
        }
        await sleep(50);
    }
    throw new Error(`等待逾時：${label || '條件未成立'}`);
}

function mulberry32(seed) {
    let a = seed >>> 0;
    return function random() {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// ===========================================
// 快照
// ===========================================

function pickNonZero(source) {
    const out = {};
    if (!source) return out;
    for (const [key, value] of Object.entries(source)) {
        if (value === 0 || value === false || value === null || value === undefined) continue;
        out[key] = value;
    }
    return out;
}

function pokemonSnapshot(pokemon) {
    if (!pokemon) return null;
    const hpPct = pokemon.maxHp > 0
        ? Math.round((pokemon.currHp / pokemon.maxHp) * 1000) / 10
        : 0;
    return {
        name: pokemon.displayName || pokemon.name,
        cn: pokemon.displayCnName || pokemon.cnName || pokemon.name,
        species: pokemon.name,
        level: pokemon.level,
        hp: pokemon.currHp,
        maxHp: pokemon.maxHp,
        hpPct,
        status: pokemon.status || null,
        statusTurns: pokemon.statusTurns || 0,
        ability: pokemon.ability || null,
        item: pokemon.item || null,
        types: Array.isArray(pokemon.types) ? [...pokemon.types] : [],
        teraType: pokemon.isTerastallized ? pokemon.teraType : null,
        boosts: pickNonZero(pokemon.boosts),
        volatile: Object.keys(pokemon.volatile || {}),
        moves: (pokemon.moves || []).map((move) => ({
            name: move.name,
            cn: move.cn || move.name,
            type: move.type,
            category: move.category || move.cat || null,
            power: move.power ?? move.basePower ?? 0,
            pp: move.pp,
            maxPp: move.maxPp
        })),
        flags: {
            fainted: !(pokemon.isAlive ? pokemon.isAlive() : pokemon.currHp > 0),
            mega: !!pokemon.isMega,
            dynamax: !!pokemon.isDynamaxed,
            tera: !!pokemon.isTerastallized,
            illusion: !!pokemon.illusionActive
        }
    };
}

function sideSnapshot(party, activeIndex) {
    return {
        active: activeIndex,
        party: (party || []).map(pokemonSnapshot),
        side: null
    };
}

function readResult() {
    const state = battle();
    if (!state || state.phase !== 'ended') return null;
    const doc = frameDocument();
    const title = doc && doc.getElementById('res-title')
        ? doc.getElementById('res-title').textContent.trim()
        : '';
    const map = { VICTORY: 'win', DEFEATED: 'loss', ESCAPED: 'escape', CAPTURED: 'caught' };
    const output = doc && doc.getElementById('res-output-text');
    return {
        outcome: map[title.toUpperCase()] || null,
        title,
        report: output && typeof output.value === 'string' ? output.value.trim() : ''
    };
}

function readAllLogs() {
    const doc = frameDocument();
    if (!doc) return [];
    return Array.from(doc.querySelectorAll('#log-box .log-entry'))
        .map((node) => (node.textContent || '').trim())
        .filter(Boolean);
}

function drainLogs() {
    const all = readAllLogs();
    const fresh = all.slice(lab.lastLogCount);
    lab.lastLogCount = all.length;
    return fresh;
}

function switchChoices(state) {
    if (!needsInput(state)) return [];
    const revival = needsRevival(state);
    const eligible = revival && state.pendingRevival && Array.isArray(state.pendingRevival.eligibleIndexes)
        ? state.pendingRevival.eligibleIndexes
        : null;
    return (state.playerParty || []).map((pokemon, index) => {
        const alive = pokemon.isAlive ? pokemon.isAlive() : pokemon.currHp > 0;
        let canPick;
        if (revival) {
            canPick = eligible
                ? eligible.includes(index)
                : (!alive && index !== state.playerActive);
        } else {
            canPick = alive && index !== state.playerActive;
        }
        return {
            index,
            name: pokemon.displayCnName || pokemon.cnName || pokemon.name,
            hp: pokemon.currHp,
            maxHp: pokemon.maxHp,
            canPick
        };
    });
}

function snapshot() {
    const doubles = doublesBattle();
    if (doubles) {
        const state = doubles.snapshot();
        return {
            ...state,
            seed: lab.seed,
            busy: lab.busy,
            errors: lab.errors.slice(-5)
        };
    }

    const state = battle();
    if (!state) {
        return { ready: false, frameLoaded: !!frameWindow(), seed: lab.seed, format: 'single' };
    }
    const player = sideSnapshot(state.playerParty, state.playerActive);
    const enemy = sideSnapshot(state.enemyParty, state.enemyActive);
    player.side = pickNonZero(state.playerSide);
    enemy.side = pickNonZero(state.enemySide);
    return {
        format: 'single',
        ready: lab.frameReady,
        seed: lab.seed,
        phase: state.phase,
        locked: !!state.locked,
        awaitingInput: needsInput(state),
        busy: !!lab.pendingTurn,
        trainer: state.trainer
            ? { name: state.trainer.name, id: state.trainer.id, aiDifficulty: state.aiDifficulty }
            : null,
        weather: {
            type: state.weather || null,
            turns: state.weatherTurns || 0,
            environment: state.environmentWeather || null
        },
        terrain: { type: state.terrain || null, turns: state.terrainTurns || 0 },
        field: pickNonZero(state.field),
        player,
        enemy,
        result: readResult(),
        decided: !!state.battleEndDetermined,
        errors: lab.errors.slice(-5)
    };
}

// ===========================================
// 啟動 / 重載
// ===========================================

function installErrorCapture(win) {
    try {
        win.addEventListener('error', (event) => {
            lab.errors.push(String(event.message || event.error || 'error'));
            if (lab.errors.length > 50) lab.errors.shift();
        });
        win.addEventListener('unhandledrejection', (event) => {
            const reason = event.reason && event.reason.message
                ? event.reason.message
                : String(event.reason);
            lab.errors.push(`unhandled rejection: ${reason}`);
            if (lab.errors.length > 50) lab.errors.shift();
        });
    } catch (error) {
        console.warn('[LAB] 無法安裝 iframe 錯誤攔截', error);
    }
}

async function bootIntoFrame(win, data, seed) {
    win.Math.random = mulberry32(seed);

    // 與卡片相同的注入契約：postMessage {type:'pkm-battle-data'}
    win.postMessage({ type: 'pkm-battle-data', payload: data }, '*');
    await sleep(80);

    if (!win.globalBattleData) {
        // 保險：postMessage 沒送到時直接放進同一個全域（同源）
        win.globalBattleData = data;
    }

    const doubles = isDoublesData(data);
    if (doubles) {
        await waitFor(() => typeof win.startDoublesBattle === 'function', BOOT_TIMEOUT_MS, '雙打引擎');
        win.startDoublesBattle(data);
        await waitFor(() => {
            const state = win.battle;
            return state
                && (state.format === 'double' || state.format === 'double_ally')
                && Array.isArray(state.playerParty) && state.playerParty.length > 0
                && Array.isArray(state.enemyParty) && state.enemyParty.length > 0;
        }, BOOT_TIMEOUT_MS, '雙打開場');
        return;
    }

    if (lab.skipPreload && typeof win.preloadBattleResources === 'function') {
        win.preloadBattleResources = async () => {};
    }

    // 從雙打切回單打時，window.battle 還指向雙打；restartBattle 會重建單打 BattleState。
    if (win.DoublesBattle) win.DoublesBattle.current = null;
    const needsSingleReset = !!(win.battle && win.battle.format === 'double');

    if (typeof win.initGame !== 'function') {
        throw new Error('battle-sim 尚未載入 initGame');
    }

    if (needsSingleReset && typeof win.restartBattle === 'function') {
        win.restartBattle();
    } else {
        await win.initGame();
    }

    await waitFor(() => {
        const state = win.battle;
        return state
            && state.phase !== 'intro'
            && Array.isArray(state.playerParty)
            && state.playerParty.length > 0
            && Array.isArray(state.enemyParty)
            && state.enemyParty.length > 0;
    }, BOOT_TIMEOUT_MS, '戰鬥初始化');

    await waitFor(() => win.battle && win.battle.locked === false, BOOT_TIMEOUT_MS, '戰鬥解鎖');
}

function onFrameLoad() {
    const win = frameWindow();
    installErrorCapture(win);
    lab.frameReady = false;

    const pending = lab.bootPending;
    if (!pending) {
        lab.frameReady = true;
        return;
    }

    bootIntoFrame(win, pending.data, pending.seed)
        .then(() => {
            lab.frameReady = true;
            lab.booting = false;
            lab.lastLogCount = 0;
            pending.resolve(snapshot());
        })
        .catch((error) => {
            lab.booting = false;
            lab.frameReady = false;
            lab.errors.push(String(error && error.message ? error.message : error));
            pending.reject(error);
        })
        .finally(() => {
            // 只清掉「這次載入」的 pending；若期間又排了下一次 boot，不要把它抹掉
            if (lab.bootPending === pending) lab.bootPending = null;
        });
}

const DEFAULT_SCRIPT = [
    { type: 'move', index: 0 },
    { type: 'move', index: 0 }
];

const DEFAULT_DOUBLES_SCRIPT = [
    {
        type: 'turn',
        actions: [
            { slot: 0, move: 0, target: 0 },
            { slot: 1, move: 0, target: 0 }
        ]
    }
];

function syncScenarioEditor(data) {
    if (!data) return;
    try {
        const match = Object.values(SCENARIOS).find((scenario) => {
            return JSON.stringify(scenario.data) === JSON.stringify(data);
        });
        lab.scenarioId = match ? match.id : '__custom__';
        if (els.scenarioSelect) {
            let custom = Array.from(els.scenarioSelect.options).find((option) => option.value === '__custom__');
            if (!custom) {
                custom = document.createElement('option');
                custom.value = '__custom__';
                custom.textContent = '自訂場景';
                els.scenarioSelect.appendChild(custom);
            }
            els.scenarioSelect.value = lab.scenarioId;
        }
        if (els.scenarioJson) {
            els.scenarioJson.value = JSON.stringify(data, null, 2);
        }
        if (els.script && !lab.scriptTouched) {
            const doubles = isDoublesData(data);
            els.script.value = JSON.stringify(doubles ? DEFAULT_DOUBLES_SCRIPT : DEFAULT_SCRIPT, null, 2);
        }
    } catch (error) {
        console.warn('[LAB] 無法同步場景編輯器', error);
    }
}

function boot(data, options = {}) {
    lab.scenario = clone(data);
    syncScenarioEditor(lab.scenario);
    lab.seed = Number.isFinite(options.seed) ? options.seed : lab.seed;
    lab.skipPreload = options.skipPreload !== undefined ? !!options.skipPreload : lab.skipPreload;
    lab.pendingTurn = null;
    lab.lastLogCount = 0;
    lab.history = [];
    lab.errors = [];
    lab.booting = true;
    lab.frameReady = false;

    els.frame.src = `${FRAME_URL.href}?lab=${Date.now()}`;

    return new Promise((resolve, reject) => {
        lab.bootPending = { data: clone(data), seed: lab.seed, resolve, reject };
    });
}

// ===========================================
// 動作
// ===========================================

function normalizeAction(action) {
    if (typeof action === 'number') return { type: 'move', index: action };
    if (typeof action === 'string') {
        const key = action.trim().toLowerCase();
        if (key === 'run' || key === 'escape') return { type: 'run' };
        return { type: 'move', name: action };
    }
    if (!action || typeof action !== 'object') {
        throw new Error('無法解讀動作，請傳 {type:\'move\'|\'switch\'|\'turn\'|\'run\'|\'catch\'|\'wait\', ...}');
    }
    if (action.type) return { ...action };
    if (Array.isArray(action.actions)) return { type: 'turn', actions: action.actions };
    if (action.move !== undefined) return { type: 'move', index: action.move };
    if (action.switch !== undefined) return { type: 'switch', index: action.switch };
    if (action.catch !== undefined) return { type: 'catch', ball: action.catch };
    throw new Error('動作缺少 type / move / switch / catch');
}

function resolveMoveIndex(pokemon, action) {
    if (!pokemon) throw new Error('目前沒有出戰寶可夢');
    if (Number.isInteger(action.index)) return action.index;
    const wanted = String(action.name || '').trim().toLowerCase();
    if (!wanted) throw new Error('move 需要 index 或 name');
    const index = (pokemon.moves || []).findIndex((move) => {
        return String(move.name || '').toLowerCase() === wanted
            || String(move.cn || '').toLowerCase() === wanted;
    });
    if (index === -1) {
        const names = (pokemon.moves || []).map((move) => move.name).join(', ');
        throw new Error(`找不到招式「${action.name}」，目前招式：${names}`);
    }
    return index;
}

function resolvePartyIndex(party, action) {
    if (Number.isInteger(action.index)) return action.index;
    const wanted = String(action.name || '').trim().toLowerCase();
    if (!wanted) throw new Error('switch 需要 index 或 name');
    const index = (party || []).findIndex((pokemon) => {
        return String(pokemon.name || '').toLowerCase().includes(wanted)
            || String(pokemon.cnName || '').toLowerCase().includes(wanted);
    });
    if (index === -1) throw new Error(`隊伍裡找不到「${action.name}」`);
    return index;
}

/**
 * 等一個動作真正結束。
 * 戰鬥可能在回合中途停下來等玩家換人（force_switch / pivot_switch /
 * revival_choice），這時 handleAttack 的 Promise 還不會 resolve，
 * 所以不能單純 await，要輪詢階段。
 */
async function drive(promise) {
    let settled = false;
    let failure = null;
    promise.then(
        () => { settled = true; },
        (error) => { settled = true; failure = error; }
    );

    const start = Date.now();
    while (!settled) {
        const state = battle();
        if (!state) break;
        if (needsInput(state)) return { status: 'awaiting-input', phase: state.phase };
        if (state.phase === 'ended') return { status: 'ended' };
        if (Date.now() - start > TURN_TIMEOUT_MS) {
            return { status: 'timeout' };
        }
        await sleep(80);
    }

    if (failure) throw failure;

    const state = battle();
    if (state && needsInput(state)) return { status: 'awaiting-input', phase: state.phase };
    if (state && state.phase === 'ended') return { status: 'ended' };
    return { status: 'ready' };
}

/**
 * 引擎判定勝負後，battleEndSequence 會晚約 2 秒才把 phase 設成 ended。
 * 這段空窗期如果再送下一個動作，回合會在半途被鎖住，所以先等它收尾。
 */
async function finishTurn(result) {
    const state = battle();
    if (!state) return result;
    if (state.phase === 'ended' || state.battleEndDetermined) {
        try {
            await waitFor(() => battle() && battle().phase === 'ended', 8000, '戰鬥結束');
        } catch (error) {
            // 已經有勝負但仍未結束：回報 ended，避免再送動作
        }
        return { status: 'ended' };
    }
    return result;
}

async function waitWhileLocked() {
    const state = battle();
    if (!state || !state.locked) return;
    try {
        await waitFor(() => {
            const current = battle();
            return current && (!current.locked || needsInput(current) || current.phase === 'ended');
        }, 5000, '戰鬥解鎖');
    } catch (error) {
        const current = battle();
        throw new Error(`戰鬥忙碌中（phase=${current ? current.phase : '?'}, locked=true）`);
    }
}

function response(status, extra = {}) {
    lab.busy = false;
    return {
        ok: status.status !== 'timeout',
        status: status.status,
        phase: status.phase,
        choices: switchChoices(battle()),
        state: snapshot(),
        logs: drainLogs(),
        ...extra
    };
}

async function startTurn(promise, record) {
    lab.history.push(record);
    lab.pendingTurn = promise;
    const result = await finishTurn(await drive(promise));
    if (result.status !== 'awaiting-input') {
        lab.pendingTurn = null;
    }
    return response(result);
}

async function runMove(action) {
    await waitWhileLocked();
    const current = battle();
    if (needsInput(current)) return response({ status: 'awaiting-input', phase: current.phase });
    if (current.phase === 'ended') return response({ status: 'ended' });
    if (current.locked) throw new Error('戰鬥忙碌中');
    const win = frameWindow();
    const index = resolveMoveIndex(current.getPlayer(), action);
    const options = {};

    if (action.useZ) options.useZ = true;
    if (action.style) win.currentMoveStyle = action.style;
    if (action.arm && typeof win.toggleMega === 'function') win.toggleMega();

    const pokemon = current.getPlayer();
    const move = pokemon && pokemon.moves ? pokemon.moves[index] : null;

    return startTurn(
        win.handleAttack(index, options),
        {
            type: 'move',
            index,
            name: move ? move.name : null,
            useZ: !!action.useZ,
            arm: !!action.arm,
            style: action.style || null
        }
    );
}

async function runSwitch(action) {
    const win = frameWindow();
    const pending = lab.pendingTurn;

    if (!pending && !needsInput(battle())) {
        await waitWhileLocked();
    }

    const state = battle();
    if (state.locked && !needsInput(state) && !pending) throw new Error('戰鬥忙碌中');
    const index = resolvePartyIndex(state.playerParty, action);
    lab.history.push({ type: 'switch', index });
    const switched = win.performSwitch(index);

    if (pending) {
        // 先把換人做完，再看原本那個回合還要不要繼續等
        await switched;
        const result = await finishTurn(await drive(pending));
        if (result.status !== 'awaiting-input') lab.pendingTurn = null;
        return response(result);
    }

    return startTurn(switched, { type: 'switch', index, standalone: true });
}

async function runEscape() {
    const win = frameWindow();
    if (typeof win.tryRun !== 'function') throw new Error('tryRun 不可用');
    lab.history.push({ type: 'run' });
    win.tryRun();
    await waitFor(() => battle() && battle().phase === 'ended', 15000, '逃跑結算');
    lab.busy = false;
    return response({ status: 'ended' });
}

async function runCatch(action) {
    const win = frameWindow();
    if (typeof win.tryCatch !== 'function') throw new Error('tryCatch 不可用');
    const ball = Number.isFinite(action.ball) ? action.ball : 1;
    lab.history.push({ type: 'catch', ball });
    return startTurn(win.tryCatch(ball), { type: 'catch', ball });
}

async function act(action) {
    if (!lab.frameReady) throw new Error('戰鬥還沒準備好');
    if (lab.booting) throw new Error('戰鬥正在重新載入');
    const normalized = normalizeAction(action);
    const state = battle();
    if (!state) throw new Error('找不到 battle 物件');

    lab.busy = true;
    try {
        if (normalized.type === 'wait') {
            const ms = Number.isFinite(normalized.ms) ? normalized.ms : 500;
            await sleep(ms);
            lab.busy = false;
            return response({ status: 'ready' });
        }

        if (normalized.type === 'turn') {
            const doubles = doublesBattle();
            if (!doubles) throw new Error('目前不是雙打戰鬥，請用 move / switch');
            lab.history.push({ type: 'turn', actions: normalized.actions || [] });
            let report = await doubles.takeTurn(normalized.actions || []);
            let replaceGuard = 0;
            while (report && report.awaitingReplacement && replaceGuard++ < 4) {
                const pending = report.pendingSlots || [];
                const bench = typeof doubles.aliveBenchIndexes === 'function'
                    ? doubles.aliveBenchIndexes('player')
                    : [];
                const usedIndexes = new Set();
                const choices = pending.map(() => {
                    const pick = bench.find((index) => !usedIndexes.has(index));
                    if (pick === undefined) return null;
                    usedIndexes.add(pick);
                    return pick;
                });
                report = await doubles.applyPlayerReplacements(choices);
            }
            lab.busy = false;
            return {
                ok: true,
                status: report.ended ? 'ended' : 'ready',
                phase: report.state.phase,
                choices: [],
                state: snapshot(),
                logs: drainLogs(),
                report
            };
        }

        if (doublesBattle()) {
            throw new Error('雙打要用 {type:\'turn\', actions:[{slot, move, target}, ...]}');
        }

        if (state.phase === 'ended') {
            lab.busy = false;
            return response({ status: 'ended' });
        }

        if (lab.pendingTurn || needsInput(state)) {
            if (normalized.type !== 'switch') {
                lab.busy = false;
                const error = new Error(
                    `現在要換人（${state.phase}），請用 {type:'switch', index}`
                );
                error.choices = switchChoices(state);
                throw error;
            }
            return await runSwitch(normalized);
        }

        switch (normalized.type) {
            case 'move':
                return await runMove(normalized);
            case 'switch':
                return await runSwitch(normalized);
            case 'run':
                return await runEscape();
            case 'catch':
                return await runCatch(normalized);
            default:
                throw new Error(`未知動作：${normalized.type}`);
        }
    } catch (error) {
        lab.busy = false;
        throw error;
    }
}

function autoChoice(result) {
    if (!result || !Array.isArray(result.choices)) return null;
    const pick = result.choices.find((choice) => choice.canPick);
    return pick ? pick.index : null;
}

async function runScript(actions, options = {}) {
    const steps = [];
    for (const action of actions) {
        const result = await act(action);
        steps.push({ action, status: result.status, phase: result.phase, log: result.logs });
        if (result.status === 'ended' || result.status === 'timeout') break;
        if (result.status === 'awaiting-input') {
            if (!options.autoSwitch) break;
            const index = autoChoice(result);
            if (index === null) break;
            const follow = await act({ type: 'switch', index });
            steps.push({
                action: { type: 'switch', index, auto: true },
                status: follow.status,
                phase: follow.phase,
                log: follow.logs
            });
            if (follow.status === 'ended' || follow.status === 'timeout') break;
        }
    }
    return { steps, state: snapshot() };
}

function evaluate(script) {
    const win = frameWindow();
    if (!win) throw new Error('iframe 尚未載入');
    // 同源、本機除錯用：在戰鬥 iframe 內執行，方便臨時改狀態重現 bug
    return win.eval(script);
}

function defaultBattleScenario() {
    const win = frameWindow();
    if (win && typeof win.getDefaultBattleData === 'function') {
        return win.getDefaultBattleData();
    }
    return null;
}

// ===========================================
// 對外 API
// ===========================================

window.PKMLab = {
    version: '1.0.0',
    scenarios: SCENARIOS,
    frame: els.frame,
    get seed() { return lab.seed; },
    get scenario() { return lab.scenario; },
    async boot(scenario, options = {}) { return boot(scenario, options); },
    async reload(options = {}) {
        if (!lab.scenario) throw new Error('還沒有載入任何場景');
        return boot(lab.scenario, { seed: options.seed ?? lab.seed, skipPreload: options.skipPreload ?? lab.skipPreload });
    },
    act,
    run: runScript,
    snapshot,
    logs: readAllLogs,
    drainLogs,
    evaluate,
    defaultScenario: defaultBattleScenario,
    exportRun() {
        return { seed: lab.seed, scenario: lab.scenario, actions: lab.history };
    }
};

// ===========================================
// 介面
// ===========================================

function showError(error) {
    const text = error && error.message ? error.message : String(error);
    if (els.error) {
        els.error.textContent = text;
        els.error.hidden = false;
    }
    console.error('[LAB]', error);
}

function clearError() {
    if (els.error) {
        els.error.textContent = '';
        els.error.hidden = true;
    }
}

function setStatus(text, tone = 'idle') {
    if (!els.status) return;
    els.status.textContent = text;
    els.status.dataset.tone = tone;
}

/** 把 1280×860 的戰鬥畫面等比縮放到可用空間，避免被瀏覽器自行縮成奇怪比例。 */
function fitFrame() {
    if (els.stage && els.stage.classList.contains('is-doubles')) return;
    const stage = els.frame.parentElement;
    if (!stage) return;
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    const scale = Math.min(width / 1280, height / 860);
    els.frame.style.transform = `translate(-50%, -50%) scale(${scale})`;
}

function renderScenarioOptions() {
    if (!els.scenarioSelect) return;
    els.scenarioSelect.innerHTML = '';
    for (const scenario of Object.values(SCENARIOS)) {
        const option = document.createElement('option');
        option.value = scenario.id;
        option.textContent = scenario.label;
        els.scenarioSelect.appendChild(option);
    }
    const regression = document.createElement('option');
    regression.value = '__regression__';
    regression.textContent = '內建回歸場景（data-loader 預設）';
    els.scenarioSelect.appendChild(regression);
    els.scenarioSelect.value = lab.scenarioId;
}

function renderScenarioJson() {
    if (!els.scenarioJson) return;
    const scenario = SCENARIOS[lab.scenarioId];
    if (scenario) {
        els.scenarioJson.value = JSON.stringify(scenario.data, null, 2);
    }
}

function renderMoves(state) {
    if (!els.moves) return;
    els.moves.innerHTML = '';
    const player = state && state.player ? state.player.party[state.player.active] : null;
    if (!player) {
        els.moves.textContent = '尚未開始';
        return;
    }
    for (const [index, move] of player.moves.entries()) {
        const button = document.createElement('button');
        button.className = 'lab-move';
        button.type = 'button';
        button.innerHTML = `<b>${move.cn || move.name}</b><span>${move.type || ''} · PP ${move.pp ?? '-'}${move.power ? ` · ${move.power}` : ''}</span>`;
        button.disabled = lab.busy || state.awaitingInput || state.phase === 'ended';
        button.addEventListener('click', () => {
            void doAct({ type: 'move', index });
        });
        els.moves.appendChild(button);
    }
}

function renderParty(state) {
    if (!els.party) return;
    els.party.innerHTML = '';
    if (!state || !state.player) return;
    const doubles = state.format === 'double';
    if (els.partyTitle) {
        els.partyTitle.textContent = doubles ? '隊伍（用上方「換人」指令）' : '隊伍（點擊換人）';
    }
    const actives = doubles ? (state.player.actives || []) : [state.player.active];
    const choices = !doubles && state.awaitingInput ? switchChoices(battle()) : [];
    state.player.party.forEach((pokemon, index) => {
        const active = actives.includes(index);
        const choice = choices.find((item) => item.index === index);
        const row = document.createElement('button');
        row.type = 'button';
        row.className = `lab-party-row${active ? ' is-active' : ''}${pokemon.flags.fainted ? ' is-fainted' : ''}`;
        row.innerHTML = `<span class="lab-party-name">${pokemon.cn}</span>
            <span class="lab-party-hp">${pokemon.hp}/${pokemon.maxHp}</span>
            <span class="lab-party-note">${pokemon.status ? pokemon.status : ''}</span>`;
        const canSwitchNow = doubles
            ? false
            : (choice
                ? choice.canPick
                : !lab.busy && state.phase !== 'ended' && !active && !pokemon.flags.fainted);
        row.disabled = !canSwitchNow;
        row.addEventListener('click', () => {
            void doAct({ type: 'switch', index });
        });
        els.party.appendChild(row);
    });
}

function renderState(state) {
    if (!els.state) return;
    if (!state || !state.ready) {
        els.state.textContent = '尚未開始';
        return;
    }
    if (state.format === 'double') {
        renderDoublesState(state);
        return;
    }
    const activePlayer = state.player.party[state.player.active];
    const activeEnemy = state.enemy.party[state.enemy.active];
    const lines = [
        `階段 ${state.phase}${state.locked ? '（鎖定）' : ''}${state.awaitingInput ? ' ← 等待換人' : ''}`,
        `天氣 ${state.weather.type || '-'}${state.weather.turns ? ` / ${state.weather.turns}` : ''}　場地 ${state.terrain.type || '-'}`,
        state.field && Object.keys(state.field).length
            ? `全場 ${Object.entries(state.field).map(([k, v]) => `${k}:${v}`).join(', ')}`
            : '全場 -',
        `我方 ${activePlayer ? `${activePlayer.cn} ${activePlayer.hp}/${activePlayer.maxHp}` : '-'}`,
        `${activePlayer && activePlayer.boosts ? `能力 ${Object.entries(activePlayer.boosts).map(([k, v]) => `${k}${v > 0 ? '+' : ''}${v}`).join(' ')}` : ''}`,
        `敵方 ${activeEnemy ? `${activeEnemy.cn} ${activeEnemy.hp}/${activeEnemy.maxHp}` : '-'}`,
        state.result ? `結果 ${state.result.outcome || state.result.title}` : '結果 -'
    ].filter(Boolean);
    els.state.textContent = lines.join('\n');
}

function renderDoublesState(state) {
    const names = (side) => (side.actives || [])
        .map((index) => (index === null || index === undefined ? null : side.party[index]))
        .filter(Boolean)
        .map((pokemon) => `${pokemon.cn} ${pokemon.hp}/${pokemon.maxHp}`)
        .join(' · ') || '-';
    const lines = [
        `階段 ${state.phase}${state.locked ? '（鎖定）' : ''}　回合 ${state.turn}`,
        `天氣 ${state.weather.type || '-'}　場地 ${state.terrain.type || '-'}`,
        state.field && Object.keys(state.field).length
            ? `全場 ${Object.entries(state.field).map(([k, v]) => `${k}:${v}`).join(', ')}`
            : '全場 -',
        `我方 ${names(state.player)}`,
        `敵方 ${names(state.enemy)}`,
        state.result ? `結果 ${state.result.outcome}` : '結果 -'
    ];
    els.state.textContent = lines.join('\n');
}

function boardCard(side, slot, options = {}) {
    const index = side.actives ? side.actives[slot] : null;
    const pokemon = index === null || index === undefined ? null : side.party[index];
    const card = document.createElement('div');
    card.className = 'lab-board-card';

    if (!pokemon) {
        card.classList.add('is-fainted');
        const empty = document.createElement('div');
        empty.className = 'lab-board-name';
        empty.textContent = '（空位）';
        card.appendChild(empty);
        return card;
    }

    if (pokemon.flags.fainted) card.classList.add('is-fainted');
    if (pokemon.hpPct <= 30) card.classList.add('is-low');
    if (options.selected) card.classList.add('is-selected');

    const head = document.createElement('div');
    head.className = 'lab-board-head';
    const name = document.createElement('span');
    name.className = 'lab-board-name';
    name.textContent = pokemon.cn;
    const level = document.createElement('span');
    level.className = 'lab-board-level';
    level.textContent = `Lv.${pokemon.level}`;
    head.appendChild(name);
    head.appendChild(level);
    card.appendChild(head);

    const hp = document.createElement('div');
    hp.className = 'lab-board-hp';
    const fill = document.createElement('span');
    fill.style.width = `${Math.max(0, Math.min(100, pokemon.hpPct))}%`;
    hp.appendChild(fill);
    card.appendChild(hp);

    const meta = document.createElement('div');
    meta.className = 'lab-board-meta';
    const hpText = document.createElement('span');
    hpText.textContent = `${pokemon.hp}/${pokemon.maxHp}`;
    meta.appendChild(hpText);
    if (pokemon.status) {
        const tag = document.createElement('span');
        tag.className = 'lab-board-tag';
        tag.textContent = pokemon.status;
        meta.appendChild(tag);
    }
    if (pokemon.item) {
        const tag = document.createElement('span');
        tag.className = 'lab-board-tag';
        tag.textContent = pokemon.item;
        meta.appendChild(tag);
    }
    if (pokemon.ability) {
        const tag = document.createElement('span');
        tag.className = 'lab-board-tag';
        tag.textContent = pokemon.ability;
        meta.appendChild(tag);
    }
    const boosts = Object.entries(pokemon.boosts || {}).filter(([, value]) => value);
    if (boosts.length) {
        const tag = document.createElement('span');
        tag.className = 'lab-board-tag';
        tag.textContent = boosts.map(([key, value]) => `${key}${value > 0 ? '+' : ''}${value}`).join(' ');
        meta.appendChild(tag);
    }
    if (pokemon.volatile.length) {
        const tag = document.createElement('span');
        tag.className = 'lab-board-tag';
        tag.textContent = pokemon.volatile.join(', ');
        meta.appendChild(tag);
    }
    card.appendChild(meta);

    if (options.selected) {
        const tag = document.createElement('span');
        tag.className = 'lab-board-tag is-target';
        tag.textContent = '目標';
        card.appendChild(tag);
    }
    return card;
}

function renderDoublesBoard(state) {
    if (!els.doublesBoard) return;
    const doubles = !!state && state.format === 'double';
    els.doublesBoard.hidden = !doubles;
    if (els.stage) els.stage.classList.toggle('is-doubles', doubles);
    if (!doubles) {
        if (els.doubleEnemy) els.doubleEnemy.innerHTML = '';
        if (els.doublePlayer) els.doublePlayer.innerHTML = '';
        return;
    }

    const selectedTargets = new Set(
        lab.doubleSelection.map((selection) => selection && selection.target)
    );
    if (els.doubleEnemy) {
        els.doubleEnemy.innerHTML = '';
        for (const slot of [0, 1]) {
            const selected = selectedTargets.has(slot);
            els.doubleEnemy.appendChild(boardCard(state.enemy, slot, { selected }));
        }
    }
    if (els.doublePlayer) {
        els.doublePlayer.innerHTML = '';
        for (const slot of [0, 1]) {
            els.doublePlayer.appendChild(boardCard(state.player, slot));
        }
    }
}

function isAllyMove(move) {
    const target = move && move.target;
    return target === 'adjacentAlly'
        || target === 'adjacentAllyOrSelf'
        || target === 'allySide'
        || target === 'allyTeam'
        || target === 'allies';
}

function selectionSignature(state) {
    return JSON.stringify({
        turn: state.turn,
        phase: state.phase,
        actives: state.player.actives,
        enemyActives: state.enemy.actives,
        player: state.player.party.map((pokemon) => [pokemon.hp, pokemon.moves.map((move) => move.pp)]),
        enemy: state.enemy.party.map((pokemon) => [pokemon.hp, pokemon.flags.fainted])
    });
}

function renderDoublesControls(state) {
    const doubles = !!state && state.format === 'double';
    if (els.singleControls) els.singleControls.hidden = doubles;
    if (els.doublesControls) els.doublesControls.hidden = !doubles;
    if (!doubles || !els.doubleSlots) return;

    const signature = selectionSignature(state);
    if (signature === lab.doubleSignature) return;
    lab.doubleSignature = signature;
    els.doubleSlots.innerHTML = '';

    for (const slot of [0, 1]) {
        const index = state.player.actives ? state.player.actives[slot] : null;
        const pokemon = index === null || index === undefined ? null : state.player.party[index];
        const previous = lab.doubleSelection[slot] || {};
        const row = document.createElement('div');
        row.className = `lab-double-slot${!pokemon || pokemon.flags.fainted ? ' is-empty' : ''}`;

        const head = document.createElement('div');
        head.className = 'lab-double-slot-head';
        const name = document.createElement('b');
        name.textContent = pokemon ? pokemon.cn : '（空位）';
        const hint = document.createElement('span');
        hint.textContent = `位置 ${slot + 1}`;
        head.appendChild(name);
        head.appendChild(hint);
        row.appendChild(head);

        if (!pokemon || pokemon.flags.fainted) {
            lab.doubleSelection[slot] = {};
            els.doubleSlots.appendChild(row);
            continue;
        }

        const bench = state.player.party
            .map((entry, index) => ({ entry, index }))
            .filter(({ entry, index }) => !entry.flags.fainted && !(state.player.actives || []).includes(index));

        const actionSelect = document.createElement('select');
        actionSelect.className = 'lab-double-action';
        const attackOption = document.createElement('option');
        attackOption.value = 'move';
        attackOption.textContent = '出招';
        actionSelect.appendChild(attackOption);
        for (const { entry, index } of bench) {
            const option = document.createElement('option');
            option.value = `switch:${index}`;
            option.textContent = `換上 ${entry.cn}（HP ${entry.hp}/${entry.maxHp}）`;
            actionSelect.appendChild(option);
        }
        const wantedAction = Number.isInteger(previous.switchIndex) && bench.some(({ index }) => index === previous.switchIndex)
            ? `switch:${previous.switchIndex}`
            : 'move';
        actionSelect.value = wantedAction;

        const selects = document.createElement('div');
        selects.className = 'lab-double-slot-row';

        const moveSelect = document.createElement('select');
        pokemon.moves.forEach((move, moveIndex) => {
            const option = document.createElement('option');
            option.value = String(moveIndex);
            option.textContent = `${move.cn || move.name} · PP ${move.pp ?? '-'}`;
            moveSelect.appendChild(option);
        });
        const wantedMove = Number.isInteger(previous.moveIndex) && previous.moveIndex < pokemon.moves.length
            ? previous.moveIndex
            : 0;
        moveSelect.value = String(wantedMove);

        const targetSelect = document.createElement('select');
        for (const slotIndex of [0, 1]) {
            const enemyIndex = state.enemy.actives ? state.enemy.actives[slotIndex] : null;
            const enemyPokemon = enemyIndex === null || enemyIndex === undefined ? null : state.enemy.party[enemyIndex];
            if (!enemyPokemon || enemyPokemon.flags.fainted) continue;
            const option = document.createElement('option');
            option.value = String(slotIndex);
            option.textContent = `→ ${enemyPokemon.cn}`;
            targetSelect.appendChild(option);
        }
        if (!targetSelect.options.length) {
            const option = document.createElement('option');
            option.value = '0';
            option.textContent = '（無目標）';
            targetSelect.appendChild(option);
        }
        const allyOption = document.createElement('option');
        allyOption.value = 'ally';
        allyOption.textContent = '→ 隊友';
        targetSelect.appendChild(allyOption);

        const wantedTarget = previous.target !== undefined ? String(previous.target) : targetSelect.options[0].value;
        const hasTarget = Array.from(targetSelect.options).some((option) => option.value === wantedTarget);
        targetSelect.value = hasTarget ? wantedTarget : targetSelect.options[0].value;

        const applySelection = () => {
            if (actionSelect.value.startsWith('switch:')) {
                const switchIndex = Number(actionSelect.value.slice('switch:'.length));
                lab.doubleSelection[slot] = { switchIndex };
                moveSelect.disabled = true;
                targetSelect.disabled = true;
                return;
            }
            moveSelect.disabled = false;
            targetSelect.disabled = false;
            lab.doubleSelection[slot] = {
                moveIndex: Number(moveSelect.value),
                target: targetSelect.value === 'ally' ? 'ally' : Number(targetSelect.value)
            };
        };

        moveSelect.addEventListener('change', () => {
            const move = pokemon.moves[Number(moveSelect.value)];
            if (isAllyMove(move)) {
                targetSelect.value = 'ally';
            }
            applySelection();
        });
        targetSelect.addEventListener('change', applySelection);
        actionSelect.addEventListener('change', applySelection);

        selects.appendChild(moveSelect);
        selects.appendChild(targetSelect);
        row.appendChild(actionSelect);
        row.appendChild(selects);
        applySelection();
        els.doubleSlots.appendChild(row);
    }
}

function doubleActionsFromSelection() {
    const state = snapshot();
    if (!state || state.format !== 'double') return [];
    const actions = [];
    for (const slot of [0, 1]) {
        const index = state.player.actives ? state.player.actives[slot] : null;
        const pokemon = index === null || index === undefined ? null : state.player.party[index];
        if (!pokemon || pokemon.flags.fainted) continue;
        const selection = lab.doubleSelection[slot] || {};
        if (Number.isInteger(selection.switchIndex)) {
            actions.push({ slot, switch: selection.switchIndex });
            continue;
        }
        actions.push({
            slot,
            move: Number.isInteger(selection.moveIndex) ? selection.moveIndex : 0,
            target: selection.target === 'ally' ? 'ally' : Number(selection.target ?? 0)
        });
    }
    return actions;
}

function renderLog() {
    if (!els.log) return;
    const logs = readAllLogs();
    const recent = logs.slice(-60);
    els.log.innerHTML = '';
    for (const line of recent) {
        const row = document.createElement('div');
        row.className = 'lab-log-row';
        row.textContent = line;
        els.log.appendChild(row);
    }
    els.log.scrollTop = els.log.scrollHeight;
}

function refresh() {
    const state = lab.frameReady ? snapshot() : null;
    const doubles = !!state && state.format === 'double';
    fitFrame();

    if (doubles) {
        renderDoublesControls(state);
        renderDoublesBoard(state);
    } else {
        renderDoublesBoard(null);
        if (els.doublesControls) els.doublesControls.hidden = true;
        if (els.singleControls) els.singleControls.hidden = false;
        if (els.doubleSlots) els.doubleSlots.innerHTML = '';
        lab.doubleSignature = '';
    }

    if (state && state.ready) {
        const result = state.result ? `｜${state.result.outcome || state.result.title}` : '';
        setStatus(
            lab.busy || state.busy
                ? '執行中…'
                : doubles
                    ? `雙打 · 回合 ${state.turn}${state.phase === 'ended' ? '｜結束' : ''}${result}`
                    : state.awaitingInput
                        ? `等待換人（${state.phase}）`
                        : `就緒 · ${state.phase}${result}`,
            state.awaitingInput ? 'warn' : state.phase === 'ended' ? 'done' : 'ok'
        );
    } else if (lab.booting) {
        setStatus('載入戰鬥中…', 'warn');
    } else {
        setStatus('尚未開始', 'idle');
    }

    if (!doubles) renderMoves(state);
    else if (els.moves) els.moves.innerHTML = '';
    renderParty(state);
    renderState(state);
    renderLog();

    if (els.catchRow) {
        const wild = state && state.ready && state.trainer && state.trainer.id === 'wild';
        els.catchRow.hidden = !wild;
    }
    if (els.runBtn) els.runBtn.disabled = lab.busy || !lab.frameReady || doubles;
    if (els.doubleRun) {
        els.doubleRun.disabled = lab.busy || !doubles || !state || state.phase === 'ended';
    }
}

async function doAct(action) {
    if (lab.busy) return;
    clearError();
    lab.busy = true;
    refresh();
    try {
        await act(action);
    } catch (error) {
        showError(error);
    } finally {
        lab.busy = false;
        refresh();
    }
}

async function doBoot(data, options) {
    if (lab.booting) return;
    if (lab.pendingTurn) {
        showError(new Error('目前有回合正在等換人，請先完成換人再重開場景'));
        return;
    }
    clearError();
    lab.busy = true;
    refresh();
    try {
        await boot(data, options);
    } catch (error) {
        showError(error);
    } finally {
        lab.busy = false;
        refresh();
    }
}

function readScenarioFromEditor() {
    try {
        return JSON.parse(els.scenarioJson.value);
    } catch (error) {
        throw new Error(`場景 JSON 解析失敗：${error.message}`);
    }
}

function currentSeed() {
    const value = Number(els.seed.value);
    return Number.isFinite(value) ? value : lab.seed;
}

function wireUi() {
    renderScenarioOptions();
    renderScenarioJson();

    els.scenarioSelect.addEventListener('change', () => {
        lab.scenarioId = els.scenarioSelect.value;
        if (SCENARIOS[lab.scenarioId]) renderScenarioJson();
    });

    els.apply.addEventListener('click', () => {
        try {
            const data = readScenarioFromEditor();
            void doBoot(data, { seed: currentSeed(), skipPreload: els.skipPreload.checked });
        } catch (error) {
            showError(error);
        }
    });

    els.reload.addEventListener('click', () => {
        try {
            const data = readScenarioFromEditor();
            void doBoot(data, { seed: currentSeed(), skipPreload: els.skipPreload.checked });
        } catch (error) {
            showError(error);
        }
    });

    els.loadRegression.addEventListener('click', () => {
        const data = defaultBattleScenario();
        if (!data) {
            showError(new Error('iframe 尚未載入，請先按「套用並開戰」'));
            return;
        }
        lab.scenarioId = '__regression__';
        els.scenarioJson.value = JSON.stringify(data, null, 2);
        void doBoot(data, { seed: currentSeed(), skipPreload: els.skipPreload.checked });
    });

    els.runBtn.addEventListener('click', () => {
        void doAct({ type: 'run' });
    });

    els.doubleRun.addEventListener('click', () => {
        const actions = doubleActionsFromSelection();
        if (!actions.length) {
            showError(new Error('目前沒有可以出招的寶可夢'));
            return;
        }
        void doAct({ type: 'turn', actions });
    });

    els.catchRow.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-ball]');
        if (!button) return;
        void doAct({ type: 'catch', ball: Number(button.dataset.ball) });
    });

    els.script.addEventListener('input', () => {
        lab.scriptTouched = true;
    });

    els.scriptRun.addEventListener('click', async () => {
        if (lab.busy) return;
        clearError();
        let actions;
        try {
            actions = JSON.parse(els.script.value);
            if (!Array.isArray(actions)) throw new Error('script 必須是動作陣列');
        } catch (error) {
            showError(new Error(`script 解析失敗：${error.message}`));
            return;
        }
        lab.busy = true;
        refresh();
        try {
            const result = await runScript(actions, { autoSwitch: els.autoSwitch.checked });
            if (els.replayOut) els.replayOut.value = JSON.stringify(result, null, 2);
        } catch (error) {
            showError(error);
        } finally {
            lab.busy = false;
            refresh();
        }
    });

    els.exportRun.addEventListener('click', () => {
        const run = window.PKMLab.exportRun();
        const payload = JSON.stringify(run, null, 2);
        if (els.replayOut) els.replayOut.value = payload;
        console.log('[LAB] replay', run);
    });

    els.frame.addEventListener('load', onFrameLoad);
    window.addEventListener('resize', fitFrame);

    setInterval(refresh, 350);
}

window.addEventListener('DOMContentLoaded', () => {
    wireUi();
    els.seed.value = String(lab.seed);
    els.skipPreload.checked = lab.skipPreload;
    els.script.value = JSON.stringify(DEFAULT_SCRIPT, null, 2);

    const first = SCENARIOS[DEFAULT_SCENARIO_ID];
    void doBoot(first.data, { seed: lab.seed, skipPreload: lab.skipPreload });
});
