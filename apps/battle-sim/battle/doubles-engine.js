/**
 * ===========================================
 * DOUBLES-ENGINE.JS - 雙打回合流程（實驗室用）
 * ===========================================
 *
 * 目標：在 Battle Lab 裡先跑真正的 2v2，卡片流程維持單打。
 *
 * 做法：
 * - 仍然使用同一顆 BattleState 與同一組招式執行函式
 *   （executePlayerTurn / executeEnemyTurn / applyDamage）。
 * - 每個行動前把 battle.playerActive / enemyActive 指到「出手者 / 目標」，
 *   讓既有招式邏輯（螢幕、特性、道具、天氣）不需要改寫就能運作。
 * - 雙打特有的部分（兩個出戰位、目標選擇、行動排序、倒下補位）由這一層負責。
 *
 * v0 已知限制（下一階段再補）：
 * - 範圍招式目前只打選定的那一個目標，尚未 0.75× 全體結算。
 * - 換人只能等回合結束自動補位，還沒有人工換人／入場釘子。
 * - 天氣傷害、場地回合遞減之外的環境效果尚未逐項移植。
 */

import { BattleState } from '../engine/battle-engine.js';
import { executePlayerTurn, executeEnemyTurn, getEndTurnStatusLogs } from './battle-turns.js';
import { getAiAction } from '../engine/ai-engine.js';
import {
    DOUBLE_FORMAT,
    activePokemon,
    firstTwoAlive,
    isAllyTargetMove,
    resolveTargetSlot,
    turnOrder
} from './doubles-rules.js';

const DEFAULT_UNLOCKS = {
    enable_bond: false,
    enable_styles: false,
    enable_insight: false,
    enable_mega: false,
    enable_z_move: false,
    enable_dynamax: false,
    enable_tera: false,
    enable_proficiency_cap: true
};

function logLine(message) {
    if (typeof window !== 'undefined' && typeof window.log === 'function') {
        window.log(message);
    } else {
        console.log(message);
    }
}

function parseUnlocks(source) {
    const unlocks = source || {};
    return {
        ...DEFAULT_UNLOCKS,
        enable_bond: unlocks.enable_bond === true,
        enable_styles: unlocks.enable_styles === true,
        enable_insight: unlocks.enable_insight === true,
        enable_mega: unlocks.enable_mega === true,
        enable_z_move: unlocks.enable_z_move === true,
        enable_dynamax: unlocks.enable_dynamax === true,
        enable_tera: unlocks.enable_tera === true,
        enable_proficiency_cap: unlocks.enable_proficiency_cap === true
    };
}

function isDoublesData(data) {
    if (!data) return false;
    return data.battle_type === DOUBLE_FORMAT
        || data.battleType === DOUBLE_FORMAT
        || data.format === DOUBLE_FORMAT;
}

function pokemonSnapshot(pokemon) {
    if (!pokemon) return null;
    return {
        name: pokemon.displayName || pokemon.name,
        cn: pokemon.displayCnName || pokemon.cnName || pokemon.name,
        species: pokemon.name,
        level: pokemon.level,
        hp: pokemon.currHp,
        maxHp: pokemon.maxHp,
        hpPct: pokemon.maxHp > 0 ? Math.round((pokemon.currHp / pokemon.maxHp) * 1000) / 10 : 0,
        status: pokemon.status || null,
        statusTurns: pokemon.statusTurns || 0,
        ability: pokemon.ability || null,
        item: pokemon.item || null,
        types: Array.isArray(pokemon.types) ? [...pokemon.types] : [],
        boosts: { ...(pokemon.boosts || {}) },
        volatile: Object.keys(pokemon.volatile || {}),
        moves: (pokemon.moves || []).map((move) => ({
            name: move.name,
            cn: move.cn || move.name,
            type: move.type,
            category: move.category || move.cat || null,
            power: move.power ?? move.basePower ?? 0,
            pp: move.pp,
            maxPp: move.maxPp,
            target: move.target || null
        })),
        flags: {
            fainted: !(pokemon.isAlive ? pokemon.isAlive() : pokemon.currHp > 0),
            mega: !!pokemon.isMega,
            dynamax: !!pokemon.isDynamaxed,
            tera: !!pokemon.isTerastallized
        }
    };
}

function pickNonZero(source) {
    const out = {};
    for (const [key, value] of Object.entries(source || {})) {
        if (value === 0 || value === false || value === null || value === undefined) continue;
        out[key] = value;
    }
    return out;
}

export class DoublesBattle {
    constructor(data) {
        this.data = data || {};
        this.turn = 0;
        this.started = false;
        this.battle = new BattleState();
        this.faintedThisTurn = new Set();
    }

    start() {
        if (this.started) return this.snapshot();
        const data = this.data;
        const battle = this.battle;

        if (typeof window !== 'undefined') {
            // 讓既有招式 / 特性 / 道具邏輯看到的是這一場雙打
            window.battle = battle;
        }
        battle.format = DOUBLE_FORMAT;
        battle.doublesResult = null;
        battle.doublesTurn = 0;

        if (typeof window !== 'undefined' && typeof window.applyBattleSettings === 'function') {
            try {
                window.applyBattleSettings(data.settings || {});
            } catch (error) {
                console.warn('[DOUBLES] applyBattleSettings failed', error);
            }
        }

        const playerData = data.player || {};
        battle.playerUnlocks = parseUnlocks(playerData.unlocks);
        battle.setPlayerParty(playerData.party || [], false);
        battle.playerName = playerData.name || 'Player';

        battle.loadFromJSON(data);

        const playerActives = firstTwoAlive(battle.playerParty);
        const enemyActives = firstTwoAlive(battle.enemyParty);
        battle.playerActives = playerActives.map((pokemon) => {
            const index = battle.playerParty.indexOf(pokemon);
            return index === -1 ? null : index;
        });
        battle.enemyActives = enemyActives.map((pokemon) => {
            const index = battle.enemyParty.indexOf(pokemon);
            return index === -1 ? null : index;
        });
        battle.playerActive = battle.playerActives[0] ?? 0;
        battle.enemyActive = battle.enemyActives[0] ?? 0;

        if (data.environment && data.environment.weather && data.environment.weather !== 'none') {
            battle.environmentWeather = data.environment.weather;
            battle.weather = data.environment.weather;
            battle.weatherTurns = data.environment.weatherTurns || 0;
        }

        battle.phase = 'battle';
        battle.locked = false;
        this.started = true;

        const playerNames = this.activeNames('player').join(' & ');
        const enemyNames = this.activeNames('enemy').join(' & ');
        logLine(`<b style="color:#4cc9f0">雙打對戰</b>：${playerNames} vs ${enemyNames}`);
        if (battle.weather) {
            logLine(`<span style="color:#9b59b6">天氣：${battle.weather}</span>`);
        }
        if (typeof window !== 'undefined' && typeof window.updateAllVisuals === 'function') {
            try { window.updateAllVisuals(); } catch (error) { /* 畫面可選 */ }
        }
        return this.snapshot();
    }

    activeNames(side) {
        const actives = side === 'player' ? this.battle.playerActives : this.battle.enemyActives;
        const party = side === 'player' ? this.battle.playerParty : this.battle.enemyParty;
        return [0, 1]
            .map((slot) => activePokemon(party, actives, slot))
            .filter((pokemon) => pokemon && pokemon.isAlive())
            .map((pokemon) => pokemon.cnName || pokemon.name);
    }

    snapshot() {
        const battle = this.battle;
        const playerParty = battle.playerParty || [];
        const enemyParty = battle.enemyParty || [];
        return {
            format: DOUBLE_FORMAT,
            ready: this.started,
            seed: null,
            phase: battle.phase,
            locked: !!battle.locked,
            awaitingInput: false,
            turn: battle.doublesTurn || 0,
            trainer: battle.trainer
                ? { name: battle.trainer.name, id: battle.trainer.id, aiDifficulty: battle.aiDifficulty }
                : null,
            weather: {
                type: battle.weather || null,
                turns: battle.weatherTurns || 0,
                environment: battle.environmentWeather || null
            },
            terrain: { type: battle.terrain || null, turns: battle.terrainTurns || 0 },
            field: pickNonZero(battle.field),
            player: {
                active: battle.playerActive,
                actives: [...(battle.playerActives || [])],
                side: pickNonZero(battle.playerSide),
                party: playerParty.map(pokemonSnapshot)
            },
            enemy: {
                active: battle.enemyActive,
                actives: [...(battle.enemyActives || [])],
                side: pickNonZero(battle.enemySide),
                party: enemyParty.map(pokemonSnapshot)
            },
            result: battle.doublesResult ? { outcome: battle.doublesResult } : null,
            decided: battle.phase === 'ended'
        };
    }

    resolveMove(pokemon, request) {
        const moves = pokemon.moves || [];
        if (!moves.length) return null;
        const wanted = request || {};
        let move = null;
        if (Number.isInteger(wanted.move)) {
            move = moves[wanted.move] || null;
        } else if (typeof wanted.name === 'string') {
            const key = wanted.name.trim().toLowerCase();
            move = moves.find((entry) => String(entry.name || '').toLowerCase() === key
                || String(entry.cn || '').toLowerCase() === key) || null;
        }
        if (!move) move = moves[0];
        if (move && move.pp !== undefined && move.pp <= 0) {
            return this.struggle();
        }
        return move;
    }

    struggle() {
        if (typeof window !== 'undefined' && window.PPSystem && typeof window.PPSystem.createStruggle === 'function') {
            return window.PPSystem.createStruggle();
        }
        return { name: 'Struggle', cn: '掙扎', type: 'Normal', power: 50, accuracy: 100, pp: undefined };
    }

    deductPP(pokemon, move, target) {
        if (!move || move.pp === undefined) return move;
        if (typeof window === 'undefined' || !window.PPSystem) return move;
        if (move.pp <= 0) return this.struggle();
        const result = window.PPSystem.deductPP(pokemon, move, target);
        if (result && result.success === false) return this.struggle();
        return move;
    }

    movePriority(move, user, target) {
        if (typeof window !== 'undefined' && typeof window.getMovePriority === 'function') {
            try {
                const value = window.getMovePriority(move, user, target);
                if (Number.isFinite(value)) return value;
            } catch (error) { /* fall through */ }
        }
        return Number(move && move.priority) || 0;
    }

    speedOf(pokemon, side) {
        let speed = 0;
        if (typeof pokemon.getStat === 'function') {
            speed = pokemon.getStat('spe') || 0;
        } else {
            speed = pokemon.spe || 0;
        }
        const battle = this.battle;
        const tailwind = side === 'player'
            ? (battle.playerSide && battle.playerSide.tailwind)
            : (battle.enemySide && battle.enemySide.tailwind);
        if (tailwind > 0) speed *= 2;
        if (pokemon.status === 'par') speed = Math.floor(speed * 0.5);
        return speed;
    }

    pickEnemyTargetSlot() {
        const battle = this.battle;
        const candidates = [0, 1]
            .map((slot) => ({ slot, pokemon: activePokemon(battle.playerParty, battle.playerActives, slot) }))
            .filter((entry) => entry.pokemon && entry.pokemon.isAlive());
        if (!candidates.length) return null;
        candidates.sort((a, b) => {
            const ratioA = a.pokemon.maxHp > 0 ? a.pokemon.currHp / a.pokemon.maxHp : 0;
            const ratioB = b.pokemon.maxHp > 0 ? b.pokemon.currHp / b.pokemon.maxHp : 0;
            return ratioA - ratioB;
        });
        return candidates[0].slot;
    }

    buildPlayerAction(slot, request) {
        const battle = this.battle;
        const pokemon = activePokemon(battle.playerParty, battle.playerActives, slot);
        if (!pokemon || !pokemon.isAlive()) return null;
        const move = this.resolveMove(pokemon, request);
        if (!move) return null;
        const targetSlot = isAllyTargetMove(move)
            ? (slot === 0 ? 1 : 0)
            : resolveTargetSlot(battle.enemyActives, battle.enemyParty, request && request.target);
        return {
            side: 'player',
            slot,
            pokemon,
            move,
            targetSlot,
            allyTarget: isAllyTargetMove(move),
            priority: this.movePriority(move, pokemon, activePokemon(battle.enemyParty, battle.enemyActives, targetSlot || 0)),
            speed: this.speedOf(pokemon, 'player')
        };
    }

    buildEnemyAction(slot) {
        const battle = this.battle;
        const pokemon = activePokemon(battle.enemyParty, battle.enemyActives, slot);
        if (!pokemon || !pokemon.isAlive()) return null;

        battle.enemyActive = battle.enemyActives[slot] ?? 0;
        const targetSlot = this.pickEnemyTargetSlot();
        if (targetSlot === null) return null;
        battle.playerActive = battle.playerActives[targetSlot] ?? 0;
        const target = activePokemon(battle.playerParty, battle.playerActives, targetSlot);

        let action = null;
        try {
            action = getAiAction(pokemon, target, battle.aiDifficulty || 'normal', battle.enemyParty, { format: DOUBLE_FORMAT });
        } catch (error) {
            console.warn('[DOUBLES] AI action failed', error);
        }
        const move = this.resolveMove(pokemon, { move: NaN, name: action && action.move ? action.move.name : undefined });
        if (!move) return null;

        const allyTarget = isAllyTargetMove(move);
        return {
            side: 'enemy',
            slot,
            pokemon,
            move,
            targetSlot: allyTarget ? (slot === 0 ? 1 : 0) : targetSlot,
            allyTarget,
            priority: this.movePriority(move, pokemon, target),
            speed: this.speedOf(pokemon, 'enemy')
        };
    }

    resolveActionTarget(action) {
        const battle = this.battle;
        if (action.side === 'player') {
            if (action.allyTarget) {
                const allySlot = action.slot === 0 ? 1 : 0;
                const ally = activePokemon(battle.playerParty, battle.playerActives, allySlot);
                if (ally && ally.isAlive()) {
                    return { slot: allySlot, pokemon: ally };
                }
                return { slot: action.slot, pokemon: action.pokemon };
            }
            const slot = resolveTargetSlot(battle.enemyActives, battle.enemyParty, action.targetSlot);
            if (slot === null) return null;
            return { slot, pokemon: activePokemon(battle.enemyParty, battle.enemyActives, slot) };
        }

        if (action.allyTarget) {
            const allySlot = action.slot === 0 ? 1 : 0;
            const ally = activePokemon(battle.enemyParty, battle.enemyActives, allySlot);
            if (ally && ally.isAlive()) {
                return { slot: allySlot, pokemon: ally };
            }
            return { slot: action.slot, pokemon: action.pokemon };
        }
        const slot = resolveTargetSlot(battle.playerActives, battle.playerParty, action.targetSlot);
        if (slot === null) return null;
        return { slot, pokemon: activePokemon(battle.playerParty, battle.playerActives, slot) };
    }

    focus(action, target) {
        const battle = this.battle;
        if (action.side === 'player') {
            battle.playerActive = battle.playerActives[action.slot] ?? 0;
            battle.enemyActive = battle.enemyActives[target.slot] ?? 0;
        } else {
            battle.enemyActive = battle.enemyActives[action.slot] ?? 0;
            battle.playerActive = battle.playerActives[target.slot] ?? 0;
        }
    }

    noteFaint(pokemon, events) {
        if (!pokemon || pokemon.currHp > 0) return;
        if (this.faintedThisTurn.has(pokemon)) return;
        this.faintedThisTurn.add(pokemon);
        logLine(`<b style="color:#e11d48">${pokemon.cnName || pokemon.name} 倒下了!</b>`);
        events.push({ type: 'faint', name: pokemon.cnName || pokemon.name });
        if (typeof window !== 'undefined' && typeof window.updateAllVisuals === 'function') {
            try { window.updateAllVisuals(); } catch (error) { /* 畫面可選 */ }
        }
    }

    checkEnd() {
        const battle = this.battle;
        const playerAlive = (battle.playerParty || []).some((pokemon) => pokemon.isAlive());
        const enemyAlive = (battle.enemyParty || []).some((pokemon) => pokemon.isAlive());
        if (!enemyAlive && !playerAlive) {
            battle.doublesResult = 'loss';
            battle.phase = 'ended';
            logLine(`<b style="color:#e11d48">雙方全滅，判定為失敗。</b>`);
            return true;
        }
        if (!enemyAlive) {
            battle.doublesResult = 'win';
            battle.phase = 'ended';
            logLine(`<b style="color:#27ae60">敵方全部倒下，你贏了！</b>`);
            return true;
        }
        if (!playerAlive) {
            battle.doublesResult = 'loss';
            battle.phase = 'ended';
            logLine(`<b style="color:#e11d48">我方全部倒下，戰鬥結束。</b>`);
            return true;
        }
        return false;
    }

    async endOfTurn(events) {
        const battle = this.battle;
        const lanes = [
            { side: 'player', actives: battle.playerActives, party: battle.playerParty, foeActives: battle.enemyActives, foeParty: battle.enemyParty },
            { side: 'enemy', actives: battle.enemyActives, party: battle.enemyParty, foeActives: battle.playerActives, foeParty: battle.playerParty }
        ];

        for (const lane of lanes) {
            for (const slot of [0, 1]) {
                const pokemon = activePokemon(lane.party, lane.actives, slot);
                if (!pokemon || !pokemon.isAlive()) continue;
                const opponent = activePokemon(lane.foeParty, lane.foeActives, 0)
                    || activePokemon(lane.foeParty, lane.foeActives, 1);
                let logs = [];
                try {
                    logs = getEndTurnStatusLogs(pokemon, opponent, lane.side === 'player') || [];
                } catch (error) {
                    console.warn('[DOUBLES] end turn status failed', error);
                }
                for (const message of logs) logLine(message);
                if (logs.length) events.push({ type: 'status-tick', name: pokemon.cnName, count: logs.length });
                this.noteFaint(pokemon, events);
            }
        }

        if (typeof battle.tickFieldConditions === 'function') {
            try {
                const fieldLogs = battle.tickFieldConditions() || [];
                fieldLogs.forEach((message) => logLine(message));
            } catch (error) {
                console.warn('[DOUBLES] field tick failed', error);
            }
        }
    }

    replaceFainted(events) {
        const battle = this.battle;
        const lanes = [
            { side: 'player', actives: battle.playerActives, party: battle.playerParty, label: '去吧' },
            { side: 'enemy', actives: battle.enemyActives, party: battle.enemyParty, label: '敵方派出了' }
        ];

        for (const lane of lanes) {
            for (const slot of [0, 1]) {
                const current = activePokemon(lane.party, lane.actives, slot);
                if (current && current.isAlive()) continue;
                const used = new Set(lane.actives.filter((index) => index !== null && index !== undefined));
                const replacementIndex = lane.party.findIndex((pokemon, index) => {
                    if (used.has(index)) return false;
                    return pokemon.isAlive();
                });
                if (replacementIndex === -1) {
                    lane.actives[slot] = null;
                    continue;
                }
                lane.actives[slot] = replacementIndex;
                const replacement = lane.party[replacementIndex];
                logLine(lane.side === 'player'
                    ? `去吧！${replacement.cnName || replacement.name}！`
                    : `敵方派出了 ${replacement.cnName || replacement.name}！`);
                events.push({ type: 'replace', side: lane.side, slot, name: replacement.cnName || replacement.name });
            }
        }
        if (battle.playerActives[0] !== null) battle.playerActive = battle.playerActives[0];
        if (battle.enemyActives[0] !== null) battle.enemyActive = battle.enemyActives[0];
        if (typeof window !== 'undefined' && typeof window.updateAllVisuals === 'function') {
            try { window.updateAllVisuals(); } catch (error) { /* 畫面可選 */ }
        }
    }

    /**
     * 執行一個雙打回合。
     * @param {Array<{slot?:number, move?:number|string, name?:string, target?:number}>} playerActions
     */
    async takeTurn(playerActions) {
        if (!this.started) throw new Error('雙打戰鬥尚未開始');
        const battle = this.battle;
        if (battle.doublesResult) {
            return { ok: true, ended: true, result: battle.doublesResult, events: [], state: this.snapshot() };
        }
        if (battle.locked) throw new Error('上一個回合還沒結束');

        battle.locked = true;
        battle.doublesTurn = (battle.doublesTurn || 0) + 1;
        this.turn = battle.doublesTurn;
        this.faintedThisTurn = new Set();
        const events = [];

        try {
            const actions = [];
            for (const slot of [0, 1]) {
                const request = (playerActions || []).find((entry) => Number((entry && entry.slot) ?? 0) === slot) || null;
                const action = this.buildPlayerAction(slot, request);
                if (action) actions.push(action);
            }
            for (const slot of [0, 1]) {
                const action = this.buildEnemyAction(slot);
                if (action) actions.push(action);
            }

            const ordered = turnOrder(actions, { trickRoom: (battle.field.trickRoom || 0) > 0 });

            for (const action of ordered) {
                if (battle.phase === 'ended') break;
                if (!action.pokemon.isAlive()) {
                    events.push({ type: 'skip', side: action.side, slot: action.slot, reason: 'fainted' });
                    continue;
                }
                const target = this.resolveActionTarget(action);
                if (!target || !target.pokemon) {
                    events.push({ type: 'skip', side: action.side, slot: action.slot, reason: 'no-target' });
                    continue;
                }

                this.focus(action, target);
                const move = this.deductPP(action.pokemon, action.move, target.pokemon);
                const hpBefore = target.pokemon.currHp;

                if (action.side === 'player') {
                    await executePlayerTurn(action.pokemon, target.pokemon, move);
                } else {
                    await executeEnemyTurn(action.pokemon, target.pokemon, move);
                }

                events.push({
                    type: 'action',
                    side: action.side,
                    slot: action.slot,
                    actor: action.pokemon.cnName || action.pokemon.name,
                    move: move.cn || move.name,
                    target: target.pokemon.cnName || target.pokemon.name,
                    targetSlot: target.slot,
                    damage: Math.max(0, hpBefore - target.pokemon.currHp)
                });

                this.noteFaint(target.pokemon, events);
                this.noteFaint(action.pokemon, events);
                this.checkEnd();
            }

            if (battle.phase !== 'ended') {
                await this.endOfTurn(events);
                this.checkEnd();
            }
            if (battle.phase !== 'ended') {
                this.replaceFainted(events);
            }
        } finally {
            battle.locked = false;
        }

        return {
            ok: true,
            ended: battle.phase === 'ended',
            result: battle.doublesResult || null,
            turn: battle.doublesTurn,
            events,
            state: this.snapshot()
        };
    }
}

// ===========================================
// 掛到全域，讓實驗室與之後的卡片流程呼叫
// ===========================================

if (typeof window !== 'undefined') {
    window.DoublesBattle = {
        format: DOUBLE_FORMAT,
        current: null,
        isDoublesData,
        create(data) {
            const battle = new DoublesBattle(data);
            battle.start();
            window.DoublesBattle.current = battle;
            return battle;
        }
    };
    window.startDoublesBattle = (data) => {
        const battle = window.DoublesBattle.create(data);
        return battle.snapshot();
    };
}

export { isDoublesData };
