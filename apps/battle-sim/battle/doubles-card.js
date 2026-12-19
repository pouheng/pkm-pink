/**
 * ===========================================
 * DOUBLES-CARD.JS - 卡片內雙打介面
 * ===========================================
 *
 * 卡片（battle-sim iframe）收到 `battle_type: "double"` 時使用這一層。
 * 舞台沿用單打的像素戰鬥畫面，只多了另外兩隻寶可夢與 HUD。
 *
 * 指令完全沿用卡片原本的 UI：
 *   FIGHT  → 原本的招式選單（四顆屬性招式按鈕）
 *   POKÉMON → 原本的隊伍選擇畫面
 *   ESCAPE → 原本的撤退流程
 * 選完招式後如果場上有兩個對手，會停在選單並高亮敵人，直接點場上的敵人選目標；
 * 只有一個對手時自動選目標，接著換下一隻寶可夢選行動。
 *
 * 這裡只做「畫面 + 指令」，回合規則全部交給 doubles-engine.js。
 */

import { DoublesBattle, isDoublesData } from './doubles-engine.js?v=20261219-illusion-ace';

const WEATHER_NAMES = {
    rain: '下雨',
    heavyrain: '大雨',
    sun: '晴天',
    harshsun: '大晴天',
    sandstorm: '沙暴',
    snow: '下雪',
    hail: '冰雹',
    smog: '煙霾',
    fog: '濃霧',
    ashfall: '火山灰',
    gale: '狂風',
    deltastream: '亂流'
};

const TERRAIN_NAMES = {
    electric: '電氣場地',
    grassy: '青草場地',
    psychic: '精神場地',
    misty: '薄霧場地'
};

const FIELD_NAMES = {
    trickRoom: '戲法空間',
    gravity: '重力',
    magicRoom: '魔法空間',
    wonderRoom: '奇妙空間',
    fairyLock: '妖精之鎖',
    ionDeluge: '等離子浴'
};

const STATUS_NAMES = {
    brn: '灼傷',
    psn: '中毒',
    tox: '劇毒',
    par: '麻痺',
    slp: '睡眠',
    frz: '冰凍'
};

const BOOST_NAMES = {
    atk: '攻',
    def: '防',
    spa: '特攻',
    spd: '特防',
    spe: '速',
    acc: '命中',
    eva: '閃避'
};

/* 招式的目標分類（對應 moves-data.js 的 target 欄位） */
const FOE_TARGETS = new Set(['normal', 'adjacentFoe', 'any', 'randomNormal']);
const ALLY_TARGETS = new Set(['adjacentAlly', 'adjacentAllyOrSelf', 'allies', 'allySide', 'allyTeam']);

let ui = null;

function makeEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
}

function targetKind(move) {
    const target = move && move.target;
    if (ALLY_TARGETS.has(target)) return 'ally';
    if (FOE_TARGETS.has(target)) return 'foe';
    return 'none';
}

function hpClass(ratio) {
    if (ratio <= 0) return 'is-dead';
    if (ratio <= 0.25) return 'is-critical';
    if (ratio <= 0.5) return 'is-low';
    return 'is-healthy';
}

function hpColor(ratio) {
    if (ratio <= 0) return '#64748b';
    if (ratio <= 0.25) return '#e74c3c';
    if (ratio <= 0.5) return '#f1c40f';
    return '#4cd137';
}

function describeBoosts(boosts) {
    const parts = [];
    for (const [key, value] of Object.entries(boosts || {})) {
        if (!Number.isFinite(value) || value === 0) continue;
        const label = BOOST_NAMES[key] || key;
        parts.push(`${label}${value > 0 ? '+' : ''}${value}`);
    }
    return parts.join(' ');
}

function describeField(state) {
    const chips = [];
    const weatherType = state.weather && state.weather.type;
    if (weatherType) {
        const name = WEATHER_NAMES[weatherType] || weatherType;
        const turns = state.weather.turns;
        chips.push(`天氣：${name}${turns ? `（${turns}）` : ''}`);
    }
    const terrainType = state.terrain && state.terrain.type;
    if (terrainType) {
        const name = TERRAIN_NAMES[terrainType] || terrainType;
        const turns = state.terrain.turns;
        chips.push(`${name}${turns ? `（${turns}）` : ''}`);
    }
    for (const [key, value] of Object.entries(state.field || {})) {
        if (!value) continue;
        const name = FIELD_NAMES[key] || key;
        chips.push(typeof value === 'number' && value > 0 ? `${name}（${value}）` : name);
    }
    return chips;
}

function activeOf(state, side, slot) {
    const actives = side === 'player' ? state.player.actives : state.enemy.actives;
    const party = side === 'player' ? state.player.party : state.enemy.party;
    const index = actives ? actives[slot] : null;
    if (index === null || index === undefined) return null;
    return party[index] || null;
}

function isDoubleAllyState(state) {
    if (state && (state.doubleAlly || state.format === 'double_ally')) return true;
    return !!(ui && ui.battle && ui.battle.isDoubleAlly);
}

function aliveFoes(state) {
    const list = [];
    for (const slot of [0, 1]) {
        const pokemon = activeOf(state, 'enemy', slot);
        if (pokemon && !pokemon.flags.fainted) list.push({ slot, pokemon });
    }
    return list;
}

function ensureLayer() {
    let layer = document.getElementById('doubles-layer');
    if (layer) return layer;
    const stage = document.querySelector('.battle-stage') || document.getElementById('game-view');
    layer = makeEl('div', 'doubles-layer hidden');
    layer.id = 'doubles-layer';
    stage.appendChild(layer);
    return layer;
}

function ensurePrompt() {
    let prompt = document.getElementById('doubles-prompt');
    if (prompt) return prompt;
    const stage = document.querySelector('.battle-stage') || document.getElementById('game-view');
    prompt = makeEl('div', 'doubles-prompt');
    prompt.id = 'doubles-prompt';
    const text = makeEl('span', 'doubles-prompt-text');
    const step = makeEl('span', 'doubles-prompt-step');
    const back = makeEl('button', 'doubles-prompt-back', '返回');
    back.type = 'button';
    back.addEventListener('click', () => goBack());
    prompt.append(text, step, back);
    stage.appendChild(prompt);
    return prompt;
}

function ensureSpecialBar() {
    let trigger = document.getElementById('doubles-special-trigger');
    if (trigger) return trigger;
    const stage = document.querySelector('.battle-stage') || document.getElementById('game-view');
    trigger = makeEl('button', 'doubles-special-trigger');
    trigger.id = 'doubles-special-trigger';
    trigger.type = 'button';
    trigger.setAttribute('aria-label', '打开特殊系统菜单');
    trigger.title = '特殊系统：Mega 进化 / 极巨化 / 太晶化 / Z 招式';
    const icon = makeEl('span', 'special-trigger-icon', '✦');
    const text = makeEl('span', 'special-trigger-text');
    const label = makeEl('span', 'special-trigger-label', '特殊系统');
    const sub = makeEl('span', 'special-trigger-sub', 'SPECIAL');
    text.append(label, sub);
    trigger.append(icon, text);
    trigger.addEventListener('click', () => {
        if (!ui || ui.busy || ui.ended) return;
        const actor = currentActor();
        if (!actor) return;
        if (isSpecialOverlayOpen()) closeSpecialOverlay();
        else openSpecialOverlay(actor);
    });
    stage.appendChild(trigger);
    return trigger;
}

function ensureSpecialOverlay() {
    let overlay = document.getElementById('doubles-special-overlay');
    if (overlay) return overlay;
    const host = document.getElementById('game-view') || document.querySelector('.battle-stage') || document.body;
    overlay = makeEl('div', 'hidden');
    overlay.id = 'doubles-special-overlay';
    overlay.innerHTML = `
        <div class="commander-container">
            <div class="commander-wheel" id="doubles-special-wheel">
                <button class="cmd-btn pos-top theme-mega" type="button" data-gimmick="mega">
                    <div class="cmd-content">
                        <span class="cmd-label">MEGA</span>
                        <span class="cmd-sub">Mega 进化</span>
                    </div>
                </button>
                <button class="cmd-btn pos-right theme-tera" type="button" data-gimmick="tera">
                    <div class="cmd-content">
                        <span class="cmd-label">TERA</span>
                        <span class="cmd-sub">太晶化</span>
                    </div>
                </button>
                <button class="cmd-btn pos-bottom theme-dyna" type="button" data-gimmick="dynamax">
                    <div class="cmd-content">
                        <span class="cmd-label">DYNAMAX</span>
                        <span class="cmd-sub">极巨化</span>
                    </div>
                </button>
                <button class="cmd-btn pos-left theme-zmove" type="button" data-gimmick="zmove">
                    <div class="cmd-content">
                        <span class="cmd-label">Z-POWER</span>
                        <span class="cmd-sub">Z 招式</span>
                    </div>
                </button>
                <div class="cmd-hub">
                    <div class="pulse-ring"></div>
                </div>
            </div>
            <div class="cmd-cancel-hint" id="doubles-special-cancel">
                <span class="key">X</span>
                <span>关闭特殊系统</span>
            </div>
        </div>
    `;
    overlay.addEventListener('click', (event) => {
        if (event.target === overlay) closeSpecialOverlay();
    });
    const cancel = overlay.querySelector('#doubles-special-cancel');
    cancel?.addEventListener('click', closeSpecialOverlay);
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && isSpecialOverlayOpen()) closeSpecialOverlay();
    });
    overlay.querySelectorAll('.cmd-btn[data-gimmick]').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (btn.disabled || !ui || !ui.turn) return;
            const type = btn.dataset.gimmick;
            const actor = currentActor();
            if (!actor) return;
            const option = btn._option || null;
            if (!option || !option.available) return;
            const previous = ui.pendingGimmicks ? ui.pendingGimmicks[actor.slot] : null;
            const next = previous === type ? null : type;
            if (!ui.pendingGimmicks) ui.pendingGimmicks = { 0: null, 1: null };
            ui.pendingGimmicks[actor.slot] = next;
            if (next) {
                gimmickReadyLog(type, actor.pokemon);
            } else if (typeof window !== 'undefined' && typeof window.log === 'function') {
                window.log(`<span style="color:#94a3b8">取消特殊系统预备。</span>`);
            }
            closeSpecialOverlay();
            renderSpecialBar(actor);
        });
    });
    host.appendChild(overlay);
    return overlay;
}

function isSpecialOverlayOpen() {
    const overlay = document.getElementById('doubles-special-overlay');
    return Boolean(overlay && !overlay.classList.contains('hidden'));
}

function closeSpecialOverlay() {
    const overlay = document.getElementById('doubles-special-overlay');
    if (overlay) overlay.classList.add('hidden');
}

function buildHud(side) {
    const hud = makeEl('div', 'doubles-hud sharp-panel');
    const content = makeEl('div', 'panel-content unskew');

    const top = makeEl('div', 'sw-top-row');
    const name = makeEl('span', 'p-name');
    const right = makeEl('div', 'sw-row-right-group');
    const hpNums = makeEl('span', 'hp-v-nums');
    const lv = makeEl('span', 'p-lv');
    const lvNum = makeEl('span');
    lv.append(document.createTextNode('Lv.'), lvNum);
    right.append(hpNums, lv);
    top.append(name, right);

    const track = makeEl('div', 'hp-track-wrappersw');
    const frame = makeEl('div', 'hp-border-frame');
    const fill = makeEl('div', 'hp-fill-colors');
    frame.appendChild(fill);
    track.appendChild(frame);

    const meta = makeEl('div', 'doubles-hud-meta');

    content.append(top, track, meta);
    hud.append(content, makeEl('div', `deco-strip ${side === 'player' ? 'player' : 'enemy'}`));
    return { hud, name, lvNum, hpNums, fill, meta };
}

function buildArena(layer) {
    layer.innerHTML = '';
    const arena = makeEl('div', 'doubles-arena');
    layer.appendChild(arena);

    const banner = makeEl('div', 'doubles-banner');
    const tag = makeEl('span', 'doubles-tag', 'DOUBLE BATTLE');
    const matchup = makeEl('span', 'doubles-matchup');
    const chips = makeEl('div', 'doubles-chips');
    banner.append(tag, matchup, chips);
    layer.appendChild(banner);

    const units = { enemy: [], player: [] };
    for (const side of ['enemy', 'player']) {
        for (const slot of [0, 1]) {
            const unit = makeEl('div', `doubles-unit is-${side} is-slot-${slot}`);
            unit.dataset.side = side;
            unit.dataset.slot = String(slot);

            const spriteWrap = makeEl('div', 'doubles-sprite-wrap');
            const img = document.createElement('img');
            img.className = 'doubles-stage-sprite p-sprite';
            img.alt = '';
            const ground = makeEl('div', 'doubles-ground');
            spriteWrap.append(ground, img);

            const hudParts = buildHud(side);
            unit.append(hudParts.hud, spriteWrap);

            unit.addEventListener('click', () => {
                if (side === 'enemy') onEnemyClick(slot);
            });

            arena.appendChild(unit);
            units[side].push({ unit, img, ...hudParts });
        }
    }
    ui.arena = arena;
    ui.units = units;
    ui.tag = tag;
    ui.matchup = matchup;
    ui.chips = chips;
}

function spriteUrlFor(side, index, isBack) {
    const battle = ui.battle.battle;
    const party = side === 'player' ? battle.playerParty : battle.enemyParty;
    const rawPokemon = index === null || index === undefined ? null : party[index];
    if (!rawPokemon || typeof rawPokemon.getSprite !== 'function') return '';
    try {
        const back = isBack === undefined ? side === 'player' : isBack;
        if (rawPokemon.isDynamaxed && rawPokemon.gmaxSpriteUrl) {
            return back
                ? rawPokemon.gmaxSpriteUrl.replace('/ani/', '/ani-back/')
                : rawPokemon.gmaxSpriteUrl;
        }
        if (rawPokemon.illusionActive && rawPokemon.displaySpriteId) {
            const folder = back
                ? (rawPokemon.displayShiny ? 'ani-back-shiny' : 'ani-back')
                : (rawPokemon.displayShiny ? 'ani-shiny' : 'ani');
            return `https://play.pokemonshowdown.com/sprites/${folder}/${rawPokemon.displaySpriteId}.gif`;
        }
        const url = rawPokemon.getSprite(back) || '';
        // Showdown 的喷火龙／超梦双 Mega 文件名是 charizard-megax.gif，
        // 不是 charizard-mega-x.gif；双打直接设置 img.src，必须在请求前修正。
        return url.replace(/-mega-([xy])\.gif(\?.*)?$/i, '-mega$1.gif$2');
    } catch (error) {
        return '';
    }
}

function renderUnit(side, slot, state) {
    const unit = ui.units[side][slot];
    if (!unit) return;
    const actives = side === 'player' ? state.player.actives : state.enemy.actives;
    const index = actives ? actives[slot] : null;
    const pokemon = index === null || index === undefined
        ? null
        : (side === 'player' ? state.player.party[index] : state.enemy.party[index]);

    unit.unit.classList.toggle('is-empty', !pokemon);
    unit.unit.classList.toggle('is-ally', !!pokemon && !!pokemon.ally);
    unit.unit.classList.toggle('is-fainted', !!pokemon && !!pokemon.flags.fainted);
    unit.unit.classList.toggle('is-gimmick-mega', !!pokemon && !!pokemon.flags.mega);
    unit.unit.classList.toggle('is-gimmick-dynamax', !!pokemon && !!pokemon.flags.dynamax);
    unit.unit.classList.toggle('is-gimmick-tera', !!pokemon && !!pokemon.flags.tera);

    if (!pokemon) {
        unit.hud.style.visibility = 'hidden';
        unit.img.style.visibility = 'hidden';
        return;
    }
    unit.hud.style.visibility = '';
    unit.img.style.visibility = '';

    const url = spriteUrlFor(side, index);
    if (url && unit.img.dataset.src !== url) {
        unit.img.dataset.src = url;
        unit.img.classList.remove('loaded');
        unit.img.onload = () => unit.img.classList.add('loaded');
        unit.img.onerror = () => unit.img.classList.remove('loaded');
        unit.img.src = url;
    } else if (!url) {
        unit.img.removeAttribute('src');
        unit.img.classList.remove('loaded');
    }

    unit.name.textContent = pokemon.cn;
    unit.lvNum.textContent = String(pokemon.level ?? '?');

    const ratio = pokemon.maxHp > 0 ? pokemon.hp / pokemon.maxHp : 0;
    unit.fill.style.width = `${Math.max(0, Math.min(100, ratio * 100))}%`;
    unit.fill.style.background = hpColor(ratio);
    unit.fill.className = `hp-fill-colors ${hpClass(ratio)}`;
    unit.hpNums.textContent = `${pokemon.hp}/${pokemon.maxHp}`;

    const parts = [];
    if (pokemon.ally) parts.push('隊友');
    if (pokemon.flags?.mega) parts.push('MEGA');
    if (pokemon.flags?.dynamax) parts.push('极巨化');
    if (pokemon.flags?.tera) parts.push('太晶化');
    if (pokemon.status) parts.push(STATUS_NAMES[pokemon.status] || pokemon.status);
    if (pokemon.ability) parts.push(pokemon.ability);
    if (pokemon.item) parts.push(pokemon.item);
    const boosts = describeBoosts(pokemon.boosts);
    if (boosts) parts.push(boosts);
    unit.meta.textContent = parts.join(' · ');
}

/* ===========================================
 * 指令流程（沿用原本的 main-menu / moves-menu / switch screen）
 * =========================================== */

function currentActor() {
    if (!ui || !ui.turn || !ui.state) return null;
    const slot = ui.turn.order[ui.turn.index];
    if (slot === undefined) return null;
    const index = ui.state.player.actives ? ui.state.player.actives[slot] : null;
    if (index === null || index === undefined) return null;
    const pokemon = ui.state.player.party[index];
    return pokemon ? { slot, index, pokemon } : null;
}

function beginTurn() {
    if (!ui || !ui.state) return;
    const order = [];
    for (const slot of [0, 1]) {
        const pokemon = activeOf(ui.state, 'player', slot);
        if (pokemon && !pokemon.flags.fainted && !pokemon.ally) order.push(slot);
    }
    ui.turn = { order, index: 0, phase: 'menu' };
    ui.selections = { 0: null, 1: null };
    ui.pendingGimmicks = { 0: null, 1: null };
    if (!order.length && isDoubleAllyState(ui.state) && !ui.ended) {
        if (ui.promptText) ui.promptText.textContent = '隊友行動中…';
        if (ui.promptStep) ui.promptStep.textContent = '';
        if (ui.prompt) ui.prompt.classList.remove('hidden');
        if (ui.mainMenu) ui.mainMenu.classList.add('hidden');
        if (ui.movesMenu) ui.movesMenu.classList.add('hidden');
        if (ui.specialBar) ui.specialBar.classList.add('is-hidden');
        if (ui.autoTurnPending) return;
        ui.autoTurnPending = true;
        window.setTimeout(() => {
            if (!ui) return;
            ui.autoTurnPending = false;
            if (!ui.ended && !ui.busy) void runTurn();
        }, 300);
        return;
    }
    renderCommands();
}

function advance() {
    if (!ui || !ui.turn) return;
    ui.turn.index += 1;
    ui.turn.phase = 'menu';
    if (ui.turn.index >= ui.turn.order.length) {
        ui.turn.index = ui.turn.order.length - 1;
        void runTurn();
        return;
    }
    renderCommands();
}

function goBack() {
    if (!ui || !ui.turn || ui.busy) return;
    if (ui.turn.phase === 'switch') {
        closeSwitchOverlay();
        ui.turn.phase = 'menu';
        renderCommands();
        return;
    }
    if (ui.turn.phase !== 'menu') {
        ui.turn.phase = 'menu';
        renderCommands();
        return;
    }
    if (ui.turn.index > 0) {
        ui.turn.index -= 1;
        const previousSlot = ui.turn.order[ui.turn.index];
        ui.selections[previousSlot] = null;
        if (ui.pendingGimmicks) ui.pendingGimmicks[previousSlot] = null;
        renderCommands();
    }
}

function chooseFight() {
    if (!ui || !ui.turn || ui.busy) return;
    ui.turn.phase = 'moves';
    renderCommands();
}

function chooseMove(moveIndex) {
    if (!ui || !ui.turn || ui.busy) return;
    const actor = currentActor();
    if (!actor) return;
    const move = actor.pokemon.moves[moveIndex];
    if (!move) return;
    if (typeof move.pp === 'number' && move.pp <= 0) return;

    const kind = targetKind(move);
    if (kind === 'foe') {
        const foes = aliveFoes(ui.state);
        if (foes.length > 1) {
            ui.turn.phase = 'target';
            ui.turn.moveIndex = moveIndex;
            renderCommands();
            return;
        }
        commitAction({ moveIndex, target: foes.length ? foes[0].slot : 0 });
        return;
    }
    if (kind === 'ally') {
        commitAction({ moveIndex, target: 'ally' });
        return;
    }
    commitAction({ moveIndex, target: 0 });
}

function chooseSwitch(partyIndex) {
    if (!ui || !ui.turn || ui.busy) return;
    closeSwitchOverlay();
    commitAction({ switchIndex: partyIndex });
}

function commitAction(selection) {
    if (!ui || !ui.turn) return;
    const slot = ui.turn.order[ui.turn.index];
    const committed = { ...(selection || {}) };
    if (committed.switchIndex === undefined) {
        const pending = ui.pendingGimmicks ? ui.pendingGimmicks[slot] : null;
        if (pending) committed.gimmick = pending;
    } else if (ui.pendingGimmicks) {
        ui.pendingGimmicks[slot] = null;
    }
    ui.selections[slot] = committed;
    advance();
}

function onEnemyClick(slot) {
    if (!ui || !ui.turn || ui.busy) return;
    if (ui.turn.phase !== 'target') return;
    const foe = activeOf(ui.state, 'enemy', slot);
    if (!foe || foe.flags.fainted) return;
    commitAction({ moveIndex: ui.turn.moveIndex, target: slot });
}

function renderPartyOverlay(options) {
    const { subtitle, selectableIndexes, onSelect, onCancel } = options || {};
    const layer = document.getElementById('switch-menu-layer');
    if (!layer) return;
    layer.className = 'overlay-modal modern-layer';
    layer.classList.remove('hidden');
    layer.style.display = 'flex';
    layer.innerHTML = '';

    const container = document.createElement('div');
    container.className = 'switch-container-modern';

    const header = document.createElement('div');
    header.className = 'switch-header-modern';
    header.innerHTML = `
        <div style="width:6px; height:40px; background:var(--accent-blue); border-radius:10px;"></div>
        <div>
            <h2>pokémon</h2>
            <div class="switch-header-subtitle">${subtitle || ''}</div>
        </div>
    `;

    const grid = document.createElement('div');
    grid.className = 'party-grid-modern';

    const party = ui.state.player.party || [];
    const actives = ui.state.player.actives || [];
    const selectable = new Set(Array.isArray(selectableIndexes) ? selectableIndexes : []);
    party.forEach((pokemon, index) => {
        const isCurrent = actives.includes(index);
        const isDead = !!pokemon.flags.fainted || pokemon.hp <= 0;
        const ratio = pokemon.maxHp > 0 ? pokemon.hp / pokemon.maxHp : 0;
        let color = '#4fd1c5';
        if (ratio < 0.5) color = '#fbc63e';
        if (ratio <= 0.2) color = '#ff6b6b';

        const card = document.createElement('div');
        card.className = 'party-card-modern';
        card.style.animationDelay = `${index * 0.05}s`;
        if (isCurrent) card.classList.add('current');
        if (isDead) card.classList.add('dead');
        const canPick = selectable.has(index) && !isDead;
        if (!canPick) card.classList.add('disabled');

        card.innerHTML = `
            <div class="card-icon-modern">
                <img src="${spriteUrlFor('player', index, false)}" alt="">
            </div>
            <div class="card-info-modern">
                <div class="card-top-row">
                    <span class="card-name">${pokemon.cn}</span>
                    <span class="card-lv">Lv.<span style="color:#2d3436;margin-left:2px">${pokemon.level ?? '?'}</span></span>
                </div>
                <div class="card-hp-nums">
                    ${pokemon.hp} <span style="color:#b2bec3;font-weight:400">/ ${pokemon.maxHp}</span>
                </div>
                <div class="modern-hp-track">
                    <div class="modern-hp-fill" style="width:${Math.max(0, Math.min(100, ratio * 100))}%; background:${color}"></div>
                </div>
            </div>
            ${isDead ? '<div class="status-tag">FANT</div>' : ''}
        `;

        if (canPick && typeof onSelect === 'function') {
            card.addEventListener('click', () => onSelect(index));
        }
        grid.appendChild(card);
    });

    container.append(header, grid);
    if (typeof onCancel === 'function') {
        const footer = document.createElement('div');
        footer.className = 'switch-footer';
        const cancel = document.createElement('button');
        cancel.className = 'btn-close-modern';
        cancel.innerHTML = '<span class="key-hint">×</span> CANCEL';
        cancel.addEventListener('click', () => onCancel());
        footer.appendChild(cancel);
        container.appendChild(footer);
    }
    layer.appendChild(container);
}

function benchIndexesForSwitch(state, actorOrSlot) {
    const party = state.player.party || [];
    const actives = state.player.actives || [];
    let actor = actorOrSlot;
    if (typeof actorOrSlot === 'number') actor = activeOf(state, 'player', actorOrSlot);
    else if (actor && actor.pokemon) actor = actor.pokemon;
    const ownerKnown = !!(actor && typeof actor === 'object' && 'ally' in actor);
    const ownerAlly = !!(actor && actor.ally);
    return party
        .map((pokemon, index) => ({ pokemon, index }))
        .filter(({ pokemon, index }) => {
            if (pokemon.flags.fainted || pokemon.hp <= 0 || actives.includes(index)) return false;
            if (!ownerKnown) return true;
            return !!pokemon.ally === ownerAlly;
        })
        .map(({ index }) => index);
}

function openSwitchOverlay(actor) {
    renderPartyOverlay({
        subtitle: `替 ${actor.pokemon.cn} 選擇要換上場的夥伴`,
        selectableIndexes: benchIndexesForSwitch(ui.state, actor),
        onSelect: (index) => chooseSwitch(index),
        onCancel: () => goBack()
    });
}

function closeSwitchOverlay() {
    const layer = document.getElementById('switch-menu-layer');
    if (!layer) return;
    layer.className = 'overlay-modal hidden';
    layer.style.display = '';
    layer.innerHTML = '';
}

function openSwitchPhase() {
    if (!ui || !ui.turn || ui.busy) return;
    ui.turn.phase = 'switch';
    renderCommands();
}

function applyDisabled() {
    if (!ui) return;
    const busy = !!ui.busy || !!ui.ended;
    for (const btn of [ui.fightBtn, ui.pokemonBtn, ui.runBtn, ui.backBtn]) {
        if (btn) btn.disabled = busy;
    }
    for (const btn of ui.moveButtons || []) {
        if (btn) btn.disabled = busy || btn.dataset.ppZero === '1';
    }
    if (ui.promptBack) ui.promptBack.disabled = busy;
    if (ui.specialBar) ui.specialBar.disabled = busy;
    if (busy) closeSpecialOverlay();
    if (ui.switchLayer) {
        ui.switchLayer.querySelectorAll('.party-card-modern').forEach((card) => {
            card.classList.toggle('is-locked', busy);
        });
    }
}

function renderPrompt() {
    if (!ui || !ui.turn) return;
    const actor = currentActor();
    if (!actor) return;
    const askByPhase = {
        menu: '該做什麼？',
        moves: '要用哪一招？',
        target: '選擇要攻擊的對手',
        switch: '要換上哪一隻？'
    };
    ui.promptText.textContent = `${actor.pokemon.cn}　${askByPhase[ui.turn.phase] || askByPhase.menu}`;
    ui.promptStep.textContent = `${ui.turn.index + 1}/${ui.turn.order.length}`;
    ui.promptBack.hidden = !(ui.turn.index > 0 || ui.turn.phase !== 'menu');
}

function renderMoveButtons(actor) {
    const moves = actor.pokemon.moves || [];
    ui.moveButtons.forEach((btn, index) => {
        if (!btn) return;
        btn.className = 'action-btn';
        btn.style.visibility = 'visible';
        btn.dataset.ppZero = '0';
        btn.onclick = null;
        const move = moves[index];
        if (!move) {
            btn.disabled = true;
            btn.style.visibility = 'hidden';
            btn.innerHTML = '<span class="move-name">---</span><span class="move-type">---</span>';
            return;
        }

        const displayName = move.cn || move.name;
        const displayType = move.type || 'Normal';
        const typeKey = String(displayType).toLowerCase();
        const typeSvgPath = `./data/svg/${typeKey}.svg`;
        const ppCur = move.pp !== undefined ? move.pp : '?';
        const ppMax = move.maxPp !== undefined ? move.maxPp : '?';
        const ppRatio = (typeof ppCur === 'number' && typeof ppMax === 'number' && ppMax > 0) ? ppCur / ppMax : 1;
        const ppColorClass = ppCur === 0 ? 'pp-zero' : ppRatio <= 0.25 ? 'pp-critical' : ppRatio <= 0.5 ? 'pp-low' : '';

        btn.setAttribute('data-type', typeKey);
        btn.innerHTML = `
            <div class="deco-bar"></div>
            <div class="content-unskew">
                <div class="icon-circle">
                    <img src="${typeSvgPath}" alt="${typeKey}">
                </div>
                <div class="text-group">
                    <span class="move-name">${displayName}</span>
                    <span class="move-type-name">${String(displayType).toUpperCase()}</span>
                </div>
                <div class="bg-watermark">
                    <img src="${typeSvgPath}">
                </div>
            </div>
            <span class="pp-badge ${ppColorClass}">${ppCur}/${ppMax}</span>
        `;

        btn.dataset.ppZero = typeof ppCur === 'number' && ppCur <= 0 ? '1' : '0';
        btn.disabled = btn.dataset.ppZero === '1';
        btn.onclick = () => chooseMove(index);
        if (ui.turn.phase === 'target' && ui.turn.moveIndex === index) {
            btn.classList.add('is-active');
        }
    });
    if (ui.backBtn) ui.backBtn.onclick = () => goBack();
}

function renderCommands() {
    if (!ui || !ui.turn) return;
    const actor = currentActor();
    if (!actor) return;

    renderPrompt();

    const phase = ui.turn.phase;
    const inMoves = phase === 'moves' || phase === 'target';
    if (ui.mainMenu) ui.mainMenu.classList.toggle('hidden', inMoves);
    if (ui.movesMenu) ui.movesMenu.classList.toggle('hidden', !inMoves);

    if (inMoves) renderMoveButtons(actor);
    if (ui.backBtn) ui.backBtn.onclick = () => goBack();
    renderSpecialBar(actor);

    if (phase === 'switch') openSwitchOverlay(actor);
    else closeSwitchOverlay();

    applyTargetHighlight();
    applyDisabled();
}

function gimmickReadyLog(type, pokemon) {
    if (typeof window === 'undefined' || typeof window.log !== 'function') return;
    const name = pokemon ? (pokemon.cn || pokemon.name || '') : '';
    if (type === 'mega') {
        window.log(`<span style="color:#a855f7">✦ ${name} Mega 进化就绪！选择招式后将进行 Mega 进化！</span>`);
    } else if (type === 'dynamax') {
        window.log(`<span style="color:#e11d48">✦ ${name} 极巨化就绪！选择招式后将进行极巨化！</span>`);
    } else if (type === 'tera') {
        window.log(`<span style="color:#22d3ee">💎 ${name} 太晶化就绪！选择招式后将进行太晶化！</span>`);
    } else if (type === 'zmove') {
        window.log(`<span style="color:#f59e0b">✨ ${name} Z 招式就绪！选择招式后将释放 Z 力量！</span>`);
    }
}

function openSpecialOverlay(actor) {
    if (!ui || !actor) return;
    const overlay = ensureSpecialOverlay();
    const buttons = ui.battle && typeof ui.battle.getGimmickButtons === 'function'
        ? ui.battle.getGimmickButtons(actor.slot)
        : [];
    const byType = new Map(buttons.map((option) => [option.type, option]));
    const pending = ui.pendingGimmicks ? ui.pendingGimmicks[actor.slot] : null;
    overlay.querySelectorAll('.cmd-btn[data-gimmick]').forEach((btn) => {
        const type = btn.dataset.gimmick;
        const option = byType.get(type) || { type, available: false, label: '', sub: '' };
        const available = option.available !== false;
        const armed = available && pending === type;
        btn._option = option;
        btn.disabled = !available;
        btn.setAttribute('aria-pressed', armed ? 'true' : 'false');
        btn.classList.toggle('is-armed', armed);
        const labelEl = btn.querySelector('.cmd-label');
        const subEl = btn.querySelector('.cmd-sub');
        if (labelEl && option.label) labelEl.textContent = option.label;
        if (subEl) subEl.textContent = option.sub || option.description || '';
    });
    overlay.classList.remove('hidden');
    ui.specialOverlayOpen = true;
}

function renderSpecialBar(actor) {
    if (!ui || !ui.specialBar) return;
    const trigger = ui.specialBar;
    if (!actor || ui.busy || ui.ended || (ui.turn && ui.turn.phase === 'switch')) {
        trigger.disabled = true;
        trigger.classList.add('is-hidden');
        closeSpecialOverlay();
        return;
    }
    const battleInstance = ui.battle;
    const options = battleInstance && typeof battleInstance.getGimmickButtons === 'function'
        ? battleInstance.getGimmickButtons(actor.slot)
        : [];
    if (!ui.pendingGimmicks) ui.pendingGimmicks = { 0: null, 1: null };
    const pending = ui.pendingGimmicks[actor.slot];
    if (pending && !options.some((option) => option.type === pending && option.available)) {
        ui.pendingGimmicks[actor.slot] = null;
    }
    const activeType = ui.pendingGimmicks[actor.slot];
    const activeOption = activeType ? options.find((option) => option.type === activeType) : null;
    const availableOptions = options.filter((option) => option.available);
    trigger.disabled = Boolean(ui.busy || ui.ended);
    trigger.classList.remove('is-hidden');
    trigger.classList.toggle('is-armed', Boolean(activeOption));
    trigger.classList.toggle('has-options', availableOptions.length > 0);
    trigger.setAttribute('aria-expanded', isSpecialOverlayOpen() ? 'true' : 'false');
    const labelEl = trigger.querySelector('.special-trigger-label');
    const subEl = trigger.querySelector('.special-trigger-sub');
    if (labelEl) labelEl.textContent = activeOption ? activeOption.label : '特殊系统';
    if (subEl) subEl.textContent = activeOption ? `${activeOption.sub || activeOption.description || ''} 就绪` : (availableOptions.length ? 'SPECIAL' : '不可用');
    trigger.title = activeOption
        ? `${activeOption.description || activeOption.label}已就绪，选择招式后发动`
        : (availableOptions.length ? '打开特殊系统菜单' : '当前宝可梦没有可用的特殊系统');
    if (isSpecialOverlayOpen()) openSpecialOverlay(actor);
}

function applyTargetHighlight() {
    if (!ui || !ui.units) return;
    const targeting = ui.turn && ui.turn.phase === 'target' && !ui.busy && !ui.ended;
    for (const slot of [0, 1]) {
        const unit = ui.units.enemy[slot];
        if (!unit) continue;
        const foe = ui.state ? activeOf(ui.state, 'enemy', slot) : null;
        const alive = !!foe && !foe.flags.fainted;
        unit.unit.classList.toggle('is-targetable', !!(targeting && alive));
    }
}

function setBusy(busy) {
    if (!ui) return;
    ui.busy = busy;
    applyDisabled();
    applyTargetHighlight();
}

function renderHud(snapshot) {
    if (!ui) return;
    if (ui.tag) {
        ui.tag.textContent = snapshot.doubleAlly ? 'DOUBLE BATTLE · 搭檔戰' : 'DOUBLE BATTLE';
    }
    if (ui.matchup) {
        const playerName = ui.battle.battle.playerName || '我方';
        const trainerName = (snapshot.trainer && snapshot.trainer.name) || '對手';
        ui.matchup.textContent = `${playerName} vs ${trainerName}`;
    }
    if (ui.chips) {
        ui.chips.innerHTML = '';
        const chips = describeField(snapshot);
        for (const text of chips) ui.chips.appendChild(makeEl('span', 'doubles-chip', text));
    }

    for (const side of ['enemy', 'player']) {
        for (const slot of [0, 1]) renderUnit(side, slot, snapshot);
    }
}

// 戰鬥途中（每隻寶可夢行動完）即時刷新四隻血量／狀態；不動指令面板。
function refreshDoublesHudLive() {
    if (!ui || !ui.battle || ui.ended) return;
    const gameView = document.getElementById('game-view');
    if (!gameView || !gameView.classList.contains('doubles-mode')) return;
    try {
        renderHud(ui.battle.snapshot());
    } catch (error) {
        console.warn('[DOUBLES-CARD] live hud refresh failed', error);
    }
}

let originalUpdateAllVisuals = null;
let updateAllVisualsWrapped = false;

function installLiveHudHook() {
    if (updateAllVisualsWrapped) return;
    originalUpdateAllVisuals = typeof window.updateAllVisuals === 'function' ? window.updateAllVisuals : null;
    window.updateAllVisuals = function doublesAwareUpdateAllVisuals(...args) {
        if (originalUpdateAllVisuals) {
            try { originalUpdateAllVisuals.apply(this, args); } catch (error) { /* 單打 HUD 失敗不影響雙打 */ }
        }
        refreshDoublesHudLive();
    };
    updateAllVisualsWrapped = true;
}

function uninstallLiveHudHook() {
    if (!updateAllVisualsWrapped) return;
    if (originalUpdateAllVisuals) window.updateAllVisuals = originalUpdateAllVisuals;
    else delete window.updateAllVisuals;
    originalUpdateAllVisuals = null;
    updateAllVisualsWrapped = false;
}

function render(state) {
    if (!ui) return;
    const snapshot = state || ui.battle.snapshot();
    ui.state = snapshot;

    renderHud(snapshot);

    renderCommands();
    setBusy(ui.busy);
}

function promptReplacementChoice(slot, candidates, state) {
    return new Promise((resolve) => {
        const fainted = activeOf(state, 'player', slot);
        const faintedName = fainted ? fainted.cn : `第 ${slot + 1} 位`;
        const isPivot = state && state.pendingReplacementReason === 'pivot';
        renderPartyOverlay({
            subtitle: isPivot
                ? `${faintedName} 要換下場，選擇接著上場的寶可夢`
                : `${faintedName} 倒下了，選擇接著上場的寶可夢`,
            selectableIndexes: candidates,
            onSelect: (index) => {
                closeSwitchOverlay();
                resolve(index);
            }
        });
    });
}

async function resolvePlayerReplacements(initial) {
    let current = initial;
    while (current && current.awaitingReplacement && ui && !ui.ended) {
        const state = current.state || ui.battle.snapshot();
        render(state);
        const pending = current.pendingSlots || [];
        const chosen = [];
        const used = new Set();
        for (const slot of pending) {
            const faintedActor = activeOf(state, 'player', slot);
            const candidates = benchIndexesForSwitch(state, faintedActor).filter((index) => !used.has(index));
            if (!candidates.length) {
                chosen.push(null);
                continue;
            }
            const picked = await promptReplacementChoice(slot, candidates, state);
            used.add(picked);
            chosen.push(picked);
        }
        closeSwitchOverlay();
        current = await ui.battle.applyPlayerReplacements(chosen);
        render(current.state || ui.battle.snapshot());
        if (current.awaitingReplacement) continue;
        if (current.ended) {
            finish(current.result);
            return;
        }
    }
    if (ui && !ui.ended) beginTurn();
}

async function runTurn() {
    if (!ui || ui.busy || ui.ended) return;
    const actions = [];
    for (const slot of [0, 1]) {
        const pokemon = ui.state ? activeOf(ui.state, 'player', slot) : null;
        if (!pokemon || pokemon.flags.fainted) continue;
        const selection = ui.selections ? ui.selections[slot] : null;
        if (!selection) continue;
        if (Number.isInteger(selection.switchIndex)) {
            actions.push({ slot, switch: selection.switchIndex });
        } else {
            actions.push({
                slot,
                move: Number.isInteger(selection.moveIndex) ? selection.moveIndex : 0,
                target: selection.target === 'ally' ? 'ally' : Number(selection.target ?? 0),
                gimmick: selection.gimmick || null
            });
        }
    }
    if (!actions.length && !isDoubleAllyState(ui.state)) {
        beginTurn();
        return;
    }

    ui.busy = true;
    setBusy(true);
    try {
        const result = await ui.battle.takeTurn(actions);
        if (result.awaitingReplacement) {
            render(result.state);
            await resolvePlayerReplacements(result);
            return;
        }
        if (result.ended) {
            render(result.state);
            finish(result.result);
            return;
        }
        render(result.state);
        beginTurn();
    } catch (error) {
        console.error('[DOUBLES-CARD] turn failed', error);
        ui.selections = { 0: null, 1: null };
        beginTurn();
        if (typeof window.log === 'function') {
            window.log(`<span style="color:#ef4444">雙打指令失敗：${error && error.message ? error.message : error}</span>`);
        }
    } finally {
        ui.busy = false;
        if (!ui.ended) setBusy(false);
    }
}

function finish(outcome) {
    if (!ui || ui.ended) return;
    ui.ended = true;
    uninstallLiveHudHook();
    closeSwitchOverlay();
    setBusy(true);
    if (ui.prompt) ui.prompt.classList.add('hidden');
    if (ui.specialBar) ui.specialBar.classList.add('is-hidden');
    closeSpecialOverlay();
    const label = outcome === 'win' ? '勝利' : outcome === 'loss' ? '失敗' : String(outcome || '結束');
    if (typeof window.log === 'function') {
        window.log(`<b style="color:#4cc9f0">雙打對戰結束：${label}</b>`);
    }
    window.setTimeout(() => {
        if (typeof window.battleEndSequence === 'function') {
            window.battleEndSequence(outcome);
        } else {
            console.warn('[DOUBLES-CARD] battleEndSequence is unavailable');
        }
    }, 900);
}

/**
 * 卡片入口：建立雙打、掛上介面，回傳 DoublesBattle 實例。
 * 呼叫端（index.js）負責把模組內的 battle 變數指向 instance.battle。
 */
export function startDoublesCard(data) {
    const instance = new DoublesBattle(data);
    instance.start();
    if (window.DoublesBattle) window.DoublesBattle.current = instance;
    window.battle = instance.battle;

    const gameView = document.getElementById('game-view');
    if (gameView) gameView.classList.add('doubles-mode');

    const layer = ensureLayer();
    layer.classList.remove('hidden');
    layer.classList.remove('is-busy');
    closeSwitchOverlay();

    const prompt = ensurePrompt();
    prompt.classList.remove('hidden');
    const specialBar = ensureSpecialBar();
    specialBar.classList.remove('is-hidden');
    closeSpecialOverlay();

    ui = {
        battle: instance,
        layer,
        prompt,
        specialBar,
        promptText: prompt.querySelector('.doubles-prompt-text'),
        promptStep: prompt.querySelector('.doubles-prompt-step'),
        promptBack: prompt.querySelector('.doubles-prompt-back'),
        mainMenu: document.getElementById('main-menu'),
        movesMenu: document.getElementById('moves-menu'),
        fightBtn: document.getElementById('btn-fight'),
        pokemonBtn: document.getElementById('btn-pokemon'),
        runBtn: document.getElementById('btn-run'),
        backBtn: document.getElementById('btn-back'),
        moveButtons: [0, 1, 2, 3].map((i) => document.getElementById(`btn-m${i}`)),
        switchLayer: document.getElementById('switch-menu-layer'),
        units: { enemy: [], player: [] },
        arena: null,
        matchup: null,
        chips: null,
        state: null,
        turn: { order: [], index: 0, phase: 'menu' },
        selections: { 0: null, 1: null },
        pendingGimmicks: { 0: null, 1: null },
        busy: false,
        ended: false,
        autoTurnPending: false
    };

    // 指令按鈕改接雙打流程（覆蓋 HTML 上的單打 onclick）
    if (ui.fightBtn) ui.fightBtn.onclick = () => chooseFight();
    if (ui.pokemonBtn) ui.pokemonBtn.onclick = () => openSwitchPhase();
    if (ui.runBtn) ui.runBtn.onclick = () => { if (typeof window.tryRun === 'function') window.tryRun(); };
    if (ui.backBtn) ui.backBtn.onclick = () => goBack();

    buildArena(layer);
    if (typeof window.syncBattleState === 'function') {
        window.syncBattleState(instance.battle);
    }
    installLiveHudHook();
    render();
    beginTurn();
    return instance;
}

if (typeof window !== 'undefined') {
    window.startDoublesCard = startDoublesCard;
    window.DoublesCard = {
        isDoublesData,
        start: startDoublesCard,
        get current() {
            return ui ? ui.battle : null;
        }
    };
}
