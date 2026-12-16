/**
 * ===========================================
 * DOUBLES-CARD.JS - 卡片內雙打介面
 * ===========================================
 *
 * 卡片（battle-sim iframe）收到 `battle_type: "double"` 時使用這一層。
 * 這裡只做「畫面 + 指令」，回合規則全部交給 doubles-engine.js，
 * 所以實驗室與卡片跑的是同一份雙打邏輯。
 */

import { DoublesBattle, isDoublesData } from './doubles-engine.js';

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

const SIDE_META = {
    player: { label: '我方', className: 'is-player' },
    enemy: { label: '對手', className: 'is-enemy' }
};

let ui = null;

function makeEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
}

function isAllyTarget(move) {
    const target = move && move.target;
    return target === 'adjacentAlly'
        || target === 'adjacentAllyOrSelf'
        || target === 'allySide'
        || target === 'allyTeam'
        || target === 'allies';
}

function hpClass(ratio) {
    if (ratio <= 0) return 'is-dead';
    if (ratio <= 0.25) return 'is-critical';
    if (ratio <= 0.5) return 'is-low';
    return 'is-healthy';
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

function ensureLayer() {
    let layer = document.getElementById('doubles-layer');
    if (layer) return layer;
    const stage = document.querySelector('.battle-stage') || document.getElementById('game-view');
    layer = makeEl('div', 'doubles-layer hidden');
    layer.id = 'doubles-layer';
    stage.appendChild(layer);
    return layer;
}

function buildSkeleton(layer) {
    layer.innerHTML = '';

    const header = makeEl('div', 'doubles-header');
    const title = makeEl('div', 'doubles-title');
    title.append(makeEl('span', 'doubles-tag', 'DOUBLE BATTLE'));
    title.append(makeEl('b', null, '雙打對戰'));
    const matchup = makeEl('span', 'doubles-matchup');
    title.append(matchup);
    const chips = makeEl('div', 'doubles-chips');
    const hint = makeEl('div', 'doubles-hint', '兩隻寶可夢各自選一個行動，按「執行回合」。');
    header.append(title, chips, hint);
    layer.appendChild(header);

    const body = makeEl('div', 'doubles-body');
    for (const side of ['enemy', 'player']) {
        const meta = SIDE_META[side];
        const row = makeEl('section', `doubles-side ${meta.className}`);
        const label = makeEl('div', 'doubles-side-label', meta.label);
        const cards = makeEl('div', 'doubles-cards');
        cards.dataset.side = side;
        row.append(label, cards);
        body.appendChild(row);
    }
    layer.appendChild(body);

    const footer = makeEl('div', 'doubles-footer');
    const error = makeEl('div', 'doubles-error');
    const run = makeEl('button', 'doubles-run', '執行回合');
    run.type = 'button';
    run.addEventListener('click', () => { void runTurn(); });
    footer.append(error, run);
    layer.appendChild(footer);

    ui.layer = layer;
    ui.chips = chips;
    ui.matchup = matchup;
    ui.cards = {
        enemy: layer.querySelector('.doubles-cards[data-side="enemy"]'),
        player: layer.querySelector('.doubles-cards[data-side="player"]')
    };
    ui.error = error;
    ui.run = run;
}

function showError(message) {
    if (!ui || !ui.error) return;
    ui.error.textContent = message || '';
    ui.error.classList.toggle('is-visible', !!message);
}

function setBusy(busy) {
    if (!ui) return;
    ui.busy = busy;
    if (ui.run) {
        ui.run.disabled = busy || ui.ended;
        ui.run.textContent = busy ? '行動中…' : '執行回合';
    }
    if (ui.layer) {
        ui.layer.classList.toggle('is-busy', busy);
        ui.layer.querySelectorAll('select, button').forEach((node) => {
            if (node === ui.run) return;
            node.disabled = busy || ui.ended || node.dataset.locked === '1';
        });
    }
}

function pickDefaultTarget(state, slot, move) {
    if (isAllyTarget(move)) return 'ally';
    const slots = [0, 1];
    const alive = slots.filter((targetSlot) => {
        const index = state.enemy.actives ? state.enemy.actives[targetSlot] : null;
        const pokemon = index === null || index === undefined ? null : state.enemy.party[index];
        return pokemon && !pokemon.flags.fainted;
    });
    return alive.length ? alive[0] : 0;
}

function renderControls(card, state, slot, pokemon) {
    const previous = ui.selections[slot] || {};
    const controls = makeEl('div', 'doubles-controls');

    const moveSelect = document.createElement('select');
    moveSelect.className = 'doubles-move';
    const wantedMove = Number.isInteger(previous.moveIndex) && previous.moveIndex < pokemon.moves.length
        ? previous.moveIndex
        : 0;
    pokemon.moves.forEach((move, index) => {
        const option = document.createElement('option');
        option.value = String(index);
        option.textContent = `${move.cn || move.name} · ${move.pp ?? '-'}/${move.maxPp ?? '-'}`;
        option.disabled = typeof move.pp === 'number' && move.pp <= 0;
        moveSelect.appendChild(option);
    });
    if (pokemon.moves.length) moveSelect.value = String(wantedMove);

    const targetSelect = document.createElement('select');
    targetSelect.className = 'doubles-target';
    for (const targetSlot of [0, 1]) {
        const index = state.enemy.actives ? state.enemy.actives[targetSlot] : null;
        const targetPokemon = index === null || index === undefined ? null : state.enemy.party[index];
        if (!targetPokemon || targetPokemon.flags.fainted) continue;
        const option = document.createElement('option');
        option.value = String(targetSlot);
        option.textContent = `→ ${targetPokemon.cn}`;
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

    const bench = state.player.party
        .map((entry, index) => ({ entry, index }))
        .filter(({ entry, index }) => !entry.flags.fainted && !(state.player.actives || []).includes(index));
    const switchSelect = document.createElement('select');
    switchSelect.className = 'doubles-switch';
    const stayOption = document.createElement('option');
    stayOption.value = '';
    stayOption.textContent = '不換人';
    switchSelect.appendChild(stayOption);
    for (const { entry, index } of bench) {
        const option = document.createElement('option');
        option.value = `switch:${index}`;
        option.textContent = `換上 ${entry.cn}（${entry.hp}/${entry.maxHp}）`;
        switchSelect.appendChild(option);
    }
    if (Number.isInteger(previous.switchIndex) && bench.some(({ index }) => index === previous.switchIndex)) {
        switchSelect.value = `switch:${previous.switchIndex}`;
    } else {
        switchSelect.value = '';
    }

    const applyMoveDefaults = () => {
        const move = pokemon.moves[Number(moveSelect.value)] || pokemon.moves[0];
        if (isAllyTarget(move)) {
            targetSelect.value = 'ally';
        } else if (targetSelect.value === 'ally' && !isAllyTarget(move)) {
            targetSelect.value = targetSelect.options[0].value;
        }
    };

    const updateSelection = () => {
        if (switchSelect.value.startsWith('switch:')) {
            ui.selections[slot] = { switchIndex: Number(switchSelect.value.slice('switch:'.length)) };
            moveSelect.disabled = true;
            targetSelect.disabled = true;
            moveSelect.dataset.locked = '1';
            targetSelect.dataset.locked = '1';
            return;
        }
        moveSelect.disabled = false;
        targetSelect.disabled = false;
        delete moveSelect.dataset.locked;
        delete targetSelect.dataset.locked;
        const move = pokemon.moves[Number(moveSelect.value)] || pokemon.moves[0];
        if (isAllyTarget(move)) targetSelect.value = 'ally';
        ui.selections[slot] = {
            moveIndex: Number(moveSelect.value) || 0,
            target: targetSelect.value === 'ally' ? 'ally' : Number(targetSelect.value)
        };
    };

    moveSelect.addEventListener('change', () => {
        applyMoveDefaults();
        updateSelection();
    });
    targetSelect.addEventListener('change', updateSelection);
    switchSelect.addEventListener('change', updateSelection);

    // 初始值：沿用上一回合的選擇，沒有就挑第一個對手
    const chosenMove = pokemon.moves[Number(moveSelect.value)] || pokemon.moves[0];
    const wantedTarget = previous.target !== undefined ? String(previous.target) : String(pickDefaultTarget(state, slot, chosenMove));
    if (Array.from(targetSelect.options).some((option) => option.value === wantedTarget)) {
        targetSelect.value = wantedTarget;
    }
    if (isAllyTarget(chosenMove)) {
        targetSelect.value = 'ally';
    } else if (targetSelect.value === 'ally') {
        targetSelect.value = targetSelect.options[0].value;
    }

    controls.append(moveSelect, targetSelect, switchSelect);
    card.appendChild(controls);
    updateSelection();
}

function renderCard(side, state, slot) {
    const meta = SIDE_META[side];
    const actives = side === 'player' ? state.player.actives : state.enemy.actives;
    const index = actives ? actives[slot] : null;
    const pokemon = index === null || index === undefined ? null : (side === 'player' ? state.player.party[index] : state.enemy.party[index]);

    const card = makeEl('article', `doubles-card ${meta.className}`);
    if (!pokemon) {
        card.classList.add('is-empty');
        card.append(makeEl('div', 'doubles-card-head', '（空位）'));
        return card;
    }
    if (pokemon.flags.fainted) card.classList.add('is-fainted');

    const rawParty = side === 'player' ? ui.battle.battle.playerParty : ui.battle.battle.enemyParty;
    const rawPokemon = index === null || index === undefined ? null : rawParty[index];
    let spriteUrl = '';
    if (rawPokemon && typeof rawPokemon.getSprite === 'function') {
        try {
            spriteUrl = rawPokemon.getSprite(side === 'player');
        } catch (error) {
            spriteUrl = '';
        }
    }

    const top = makeEl('div', 'doubles-card-top');
    if (spriteUrl) {
        const sprite = document.createElement('img');
        sprite.className = 'doubles-sprite';
        sprite.alt = '';
        sprite.loading = 'lazy';
        sprite.src = spriteUrl;
        sprite.addEventListener('error', () => sprite.remove());
        top.appendChild(sprite);
    }

    const info = makeEl('div', 'doubles-card-info');
    const head = makeEl('div', 'doubles-card-head');
    const name = makeEl('b', null, pokemon.cn);
    const lv = makeEl('span', 'doubles-lv', `Lv.${pokemon.level ?? '?'}`);
    head.append(name, lv);
    info.appendChild(head);

    const ratio = pokemon.maxHp > 0 ? pokemon.hp / pokemon.maxHp : 0;
    const hp = makeEl('div', 'doubles-hp');
    const fill = makeEl('div', `doubles-hp-fill ${hpClass(ratio)}`);
    fill.style.width = `${Math.max(0, Math.min(100, ratio * 100))}%`;
    hp.appendChild(fill);
    info.appendChild(hp);

    const metaRow = makeEl('div', 'doubles-meta');
    const parts = [`${pokemon.hp}/${pokemon.maxHp}`];
    if (pokemon.status) parts.push(STATUS_NAMES[pokemon.status] || pokemon.status);
    if (pokemon.ability) parts.push(pokemon.ability);
    if (pokemon.item) parts.push(pokemon.item);
    metaRow.textContent = parts.join(' · ');
    info.appendChild(metaRow);

    const boostText = describeBoosts(pokemon.boosts);
    if (boostText) info.appendChild(makeEl('div', 'doubles-boost', boostText));

    top.appendChild(info);
    card.appendChild(top);

    if (pokemon.flags.fainted) {
        card.appendChild(makeEl('div', 'doubles-fainted-tag', '倒下'));
    } else if (side === 'player' && !ui.ended) {
        renderControls(card, state, slot, pokemon);
    }
    return card;
}

function render(state) {
    if (!ui) return;
    const snapshot = state || ui.battle.snapshot();
    if (ui.matchup) {
        const playerName = ui.battle.battle.playerName || '我方';
        const trainerName = (snapshot.trainer && snapshot.trainer.name) || '對手';
        ui.matchup.textContent = `${playerName} vs ${trainerName}`;
    }
    if (ui.chips) {
        ui.chips.innerHTML = '';
        const chips = describeField(snapshot);
        if (!chips.length) chips.push('場地：普通');
        for (const text of chips) ui.chips.appendChild(makeEl('span', 'doubles-chip', text));
    }
    for (const side of ['enemy', 'player']) {
        const container = ui.cards[side];
        if (!container) continue;
        container.innerHTML = '';
        for (const slot of [0, 1]) {
            container.appendChild(renderCard(side, snapshot, slot));
        }
    }
    setBusy(ui.busy);
}

async function runTurn() {
    if (!ui || ui.busy || ui.ended) return;
    const state = ui.battle.snapshot();
    const actions = [];
    for (const slot of [0, 1]) {
        const index = state.player.actives ? state.player.actives[slot] : null;
        const pokemon = index === null || index === undefined ? null : state.player.party[index];
        if (!pokemon || pokemon.flags.fainted) continue;
        const selection = ui.selections[slot] || {};
        if (Number.isInteger(selection.switchIndex)) {
            actions.push({ slot, switch: selection.switchIndex });
        } else {
            actions.push({
                slot,
                move: Number.isInteger(selection.moveIndex) ? selection.moveIndex : 0,
                target: selection.target === 'ally' ? 'ally' : Number(selection.target ?? 0)
            });
        }
    }
    if (!actions.length) {
        showError('目前沒有可以行動的寶可夢');
        return;
    }

    ui.busy = true;
    showError('');
    setBusy(true);
    try {
        const result = await ui.battle.takeTurn(actions);
        ui.selections = [{ moveIndex: 0, target: 0 }, { moveIndex: 0, target: 0 }];
        render(result.state);
        if (result.ended) finish(result.result);
    } catch (error) {
        console.error('[DOUBLES-CARD] turn failed', error);
        render();
        showError(error && error.message ? error.message : '回合執行失敗');
    } finally {
        ui.busy = false;
        if (!ui.ended) setBusy(false);
    }
}

function finish(outcome) {
    if (!ui || ui.ended) return;
    ui.ended = true;
    setBusy(true);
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

    ui = {
        battle: instance,
        layer,
        cards: { enemy: null, player: null },
        chips: null,
        error: null,
        run: null,
        selections: [{ moveIndex: 0, target: 0 }, { moveIndex: 0, target: 0 }],
        busy: false,
        ended: false
    };

    buildSkeleton(layer);
    if (typeof window.syncBattleState === 'function') {
        window.syncBattleState(instance.battle);
    }
    render();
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
