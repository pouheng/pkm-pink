/**
 * ===========================================
 * DOUBLES-ENGINE.JS - 雙打回合流程
 * ===========================================
 *
 * 卡片與實驗室共用這一顆引擎：
 * - 實驗室：PKMLab.boot({ battle_type: 'double' })
 * - 卡片：<PKM_FRONTEND> 的 JSON 帶 battle_type: 'double'，由 battle-sim 的
 *   doubles-card.js 接手畫面。
 *
 * 做法：
 * - 仍然使用同一顆 BattleState 與同一組招式執行函式
 *   （executePlayerTurn / executeEnemyTurn / applyDamage）。
 * - 每個行動前把 battle.playerActive / enemyActive 指到「出手者 / 目標」，
 *   讓既有招式邏輯（螢幕、特性、道具、天氣）不需要改寫就能運作。
 * - 雙打特有的部分（兩個出戰位、目標選擇、行動排序、換人、補位）由這一層負責。
 *
 * 目前限制（下一階段再補）：
 * - 範圍招的額外目標只結算直接傷害，不重跑附加效果。
 * - 敵方 AI 不會主動換人，只在倒下後自動補位。
 */

import { BattleState, getTypeEffectiveness } from '../engine/battle-engine.js?v=20261225-illusion-log';
import { executePlayerTurn, executeEnemyTurn, getEndTurnStatusLogs } from './battle-turns.js?v=20261225-illusion-log';
import { maybePlayEnemyAceLine } from './battle-switch.js?v=20261225-illusion-log';
import { applyDamage } from './battle-damage.js';
import { getAiAction } from '../engine/ai-engine.js';
import {
    DOUBLE_ALLY_FORMAT,
    DOUBLE_FORMAT,
    activePokemon,
    firstTwoAlive,
    isAllyTargetMove,
    isSelfMove,
    isSpreadMove,
    pickDoubleAllyStarters,
    pickDoublesStarters,
    resolveTargetSlot,
    turnOrder,
    validateSwitchTarget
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

const WEATHER_LABELS = {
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

function escapeRegExp(text) {
    return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getPublicName(pokemon) {
    if (!pokemon) return '???';
    return pokemon.displayCnName || pokemon.cnName || pokemon.name || '???';
}

/** 將公開日誌中仍帶真名的幻覺寶可夢代換成偽裝名稱。 */
function maskIllusionNames(message, battle) {
    let masked = String(message ?? '');
    const state = battle || (typeof window !== 'undefined' ? window.battle : null);
    if (!state) return masked;
    for (const party of [state.playerParty, state.enemyParty]) {
        if (!Array.isArray(party)) continue;
        for (const pokemon of party) {
            if (!pokemon?.illusionActive || !pokemon.displayCnName) continue;
            const realNames = [pokemon.cnName, pokemon.name].filter(Boolean);
            for (const realName of realNames) {
                if (realName === pokemon.displayCnName || realName === pokemon.displayName) continue;
                masked = masked.replace(new RegExp(escapeRegExp(realName), 'g'), pokemon.displayCnName);
            }
        }
    }
    return masked;
}

function primeIllusionDisplay(pokemon, opponent, battle) {
    if (!pokemon || pokemon.ability !== 'Illusion' || pokemon.illusionActive) return;
    const handlers = (typeof AbilityHandlers !== 'undefined' && AbilityHandlers)
        || (typeof window !== 'undefined' ? window.AbilityHandlers : null);
    const handler = handlers && handlers.Illusion;
    if (handler && typeof handler.onStart === 'function') {
        handler.onStart(pokemon, opponent, [], battle || (typeof window !== 'undefined' ? window.battle : null));
    }
}

function logLine(message, battle) {
    const masked = maskIllusionNames(message, battle);
    if (typeof window !== 'undefined' && typeof window.log === 'function') {
        window.log(masked);
    } else {
        console.log(masked);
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

function readBattleType(data) {
    if (!data) return '';
    return String(data.battle_type || data.battleType || data.format || '')
        .trim()
        .toLowerCase()
        .replace(/-/g, '_');
}

function isDoubleAllyFormat(value) {
    return ['double_ally', 'ally_double', 'double_partner', 'partner_double', 'multi_double', 'double_team'].includes(value);
}

export function isDoubleAllyData(data) {
    return isDoubleAllyFormat(readBattleType(data));
}

function isDoublesData(data) {
    const type = readBattleType(data);
    return type === DOUBLE_FORMAT || isDoubleAllyFormat(type);
}

/** 守住類與吸引注意狀態只在使用的回合有效；每回合開始時重設所有出戰位的旗標 */
function resetProtectFlags(pokemon) {
    if (!pokemon || !pokemon.volatile) return;
    pokemon.volatile.protect = false;
    pokemon.volatile.banefulBunker = false;
    pokemon.volatile.spikyShield = false;
    pokemon.volatile.kingsShield = false;
    pokemon.volatile.obstruct = false;
    pokemon.volatile.silkTrap = false;
    pokemon.volatile.burningBulwark = false;
    delete pokemon.volatile.followme;
    delete pokemon.volatile.ragepowder;
}

function pokemonSnapshot(pokemon) {
    if (!pokemon) return null;
    const illusion = pokemon.illusionActive && pokemon.illusionTarget ? pokemon.illusionTarget : null;
    return {
        name: pokemon.displayName || pokemon.name,
        cn: pokemon.displayCnName || pokemon.cnName || pokemon.name,
        species: illusion ? illusion.name : pokemon.name,
        displayName: illusion ? pokemon.displayName : null,
        displaySpriteId: illusion ? (pokemon.displaySpriteId || null) : null,
        displayShiny: illusion ? !!pokemon.displayShiny : null,
        illusion: !!illusion,
        trainer: pokemon.trainerName || null,
        ally: !!pokemon.isAllyTeammate,
        level: pokemon.level,
        hp: pokemon.currHp,
        maxHp: pokemon.maxHp,
        hpPct: pokemon.maxHp > 0 ? Math.round((pokemon.currHp / pokemon.maxHp) * 1000) / 10 : 0,
        status: pokemon.status || null,
        statusTurns: pokemon.statusTurns || 0,
        ability: illusion?.ability || pokemon.ability || null,
        item: illusion?.item || pokemon.item || null,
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
        this.isDoubleAlly = isDoubleAllyData(this.data);
        this.format = this.isDoubleAlly ? DOUBLE_ALLY_FORMAT : DOUBLE_FORMAT;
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
        battle.format = this.format;
        battle.playerAllyName = data.player?.allyName || data.allyName || null;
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
        battle.setPlayerParty(playerData.party || [], battle.playerUnlocks.enable_mega);
        battle.playerName = playerData.name || 'Player';

        battle.loadFromJSON(data);

        if (!battle.playerAllyName) {
            const allyPokemon = (battle.playerParty || []).find((pokemon) => pokemon && pokemon.isAllyTeammate);
            battle.playerAllyName = allyPokemon ? (allyPokemon.trainerName || null) : null;
        }

        const playerActives = this.isDoubleAlly
            ? pickDoubleAllyStarters(battle.playerParty)
            : pickDoublesStarters(battle.playerParty);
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
        this.primeOpeningIllusions();

        const playerNames = this.activeNames('player').join(' & ');
        const enemyNames = this.activeNames('enemy').join(' & ');
        const battleLabel = this.isDoubleAlly ? '雙打搭檔戰' : '雙打對戰';
        logLine(`<b style="color:#4cc9f0">${battleLabel}</b>：${playerNames} vs ${enemyNames}`);
        if (battle.weather) {
            logLine(`<span style="color:#9b59b6">天氣：${WEATHER_LABELS[battle.weather] || battle.weather}</span>`);
        }

        // 與單打對齊：開場顯示對手訓練家台詞（Battle Log + 右上角 Cut-in）
        const trainer = battle.trainer;
        if (trainer && trainer.id !== 'wild') {
            const introLine = trainer.lines?.start || '來吧，讓我見識你的實力！';
            logLine(`<b style="color:#e74c3c">【${trainer.name}】</b> 发起了对战！`);
            logLine(`<i>${trainer.name}: "${introLine}"</i>`);
            if (typeof window !== 'undefined') {
                if (typeof window.updateTrainerHud === 'function') {
                    try { window.updateTrainerHud(); } catch (_) {}
                }
                if (typeof window.playCutIn === 'function') {
                    setTimeout(() => {
                        try { window.playCutIn(introLine, 3500); } catch (_) {}
                    }, 350);
                }
            }
        }

        // 開場入場特性（威嚇會同時壓制兩名對手）；開局不重複播放王牌台詞
        battle._suppressAceLine = true;
        this.triggerEntry('player', 0);
        this.triggerEntry('player', 1);
        this.triggerEntry('enemy', 0);
        this.triggerEntry('enemy', 1);
        battle._suppressAceLine = false;
        if (trainer && trainer.id !== 'wild') {
            const openingAce = [0, 1]
                .map((slot) => activePokemon(battle.enemyParty, battle.enemyActives, slot))
                .find((pokemon) => pokemon && pokemon.isAce === true);
            if (openingAce) maybePlayEnemyAceLine(openingAce, battle, { cutInDelay: 4100 });
        }

        if (typeof window !== 'undefined' && typeof window.updateAllVisuals === 'function') {
            try { window.updateAllVisuals(); } catch (error) { /* 畫面可選 */ }
        }
        return this.snapshot();
    }

    primeIllusionForSide(side, slot) {
        const battle = this.battle;
        const party = side === 'player' ? battle.playerParty : battle.enemyParty;
        const actives = side === 'player' ? battle.playerActives : battle.enemyActives;
        const pokemon = activePokemon(party, actives, slot);
        if (!pokemon) return;
        const foeParty = side === 'player' ? battle.enemyParty : battle.playerParty;
        const foeActives = side === 'player' ? battle.enemyActives : battle.playerActives;
        const opponent = activePokemon(foeParty, foeActives, 0)
            || activePokemon(foeParty, foeActives, 1)
            || null;
        primeIllusionDisplay(pokemon, opponent, battle);
    }

    primeOpeningIllusions() {
        for (const side of ['player', 'enemy']) {
            for (const slot of [0, 1]) this.primeIllusionForSide(side, slot);
        }
    }

    activeNames(side) {
        const actives = side === 'player' ? this.battle.playerActives : this.battle.enemyActives;
        const party = side === 'player' ? this.battle.playerParty : this.battle.enemyParty;
        return [0, 1]
            .map((slot) => activePokemon(party, actives, slot))
            .filter((pokemon) => pokemon && pokemon.isAlive())
            .map((pokemon) => getPublicName(pokemon));
    }

    snapshot() {
        const battle = this.battle;
        const playerParty = battle.playerParty || [];
        const enemyParty = battle.enemyParty || [];
        return {
            format: this.format,
            doubleAlly: !!this.isDoubleAlly,
            allyName: battle.playerAllyName || null,
            ready: this.started,
            seed: null,
            phase: battle.phase,
            locked: !!battle.locked,
            awaitingInput: false,
            awaitingReplacement: !!battle.doublesPendingReplacements,
            pendingReplacementSlots: battle.doublesPendingReplacements
                ? [...battle.doublesPendingReplacements.slots]
                : [],
            pendingReplacementReason: battle.doublesPendingReplacements
                ? (battle.doublesPendingReplacements.reason || null)
                : null,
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

    partyOwner(pokemon) {
        return pokemon && pokemon.isAllyTeammate ? 'ally' : 'player';
    }

    isAllySlot(slot) {
        const pokemon = activePokemon(this.battle.playerParty, this.battle.playerActives, slot);
        return !!pokemon && !!pokemon.isAllyTeammate;
    }

    pickAllyTargetSlot(attacker = null) {
        const battle = this.battle;
        const candidates = [0, 1]
            .map((slot) => ({ slot, pokemon: activePokemon(battle.enemyParty, battle.enemyActives, slot) }))
            .filter((entry) => entry.pokemon && entry.pokemon.isAlive());
        if (!candidates.length) return null;
        const attackMoves = ((attacker && attacker.moves) || []).filter((move) => {
            const category = String(move?.cat || move?.category || '').toLowerCase();
            return category !== 'status' && Number(move?.power || move?.basePower || 0) > 0;
        });
        if (attackMoves.length && typeof getTypeEffectiveness === 'function') {
            for (const candidate of candidates) {
                const types = candidate.pokemon.types || ['Normal'];
                let best = 0;
                for (const move of attackMoves) {
                    const power = Number(move.power || move.basePower || 0);
                    const eff = Number(getTypeEffectiveness(move.type || 'Normal', types, move.name || '')) || 0;
                    if (power * eff > best) best = power * eff;
                }
                candidate.bestDamageScore = best;
            }
            candidates.sort((a, b) => {
                if (b.bestDamageScore !== a.bestDamageScore) return b.bestDamageScore - a.bestDamageScore;
                const ratioA = a.pokemon.maxHp > 0 ? a.pokemon.currHp / a.pokemon.maxHp : 0;
                const ratioB = b.pokemon.maxHp > 0 ? b.pokemon.currHp / b.pokemon.maxHp : 0;
                return ratioA - ratioB;
            });
            return candidates[0].slot;
        }
        candidates.sort((a, b) => {
            const ratioA = a.pokemon.maxHp > 0 ? a.pokemon.currHp / a.pokemon.maxHp : 0;
            const ratioB = b.pokemon.maxHp > 0 ? b.pokemon.currHp / b.pokemon.maxHp : 0;
            return ratioA - ratioB;
        });
        return candidates[0].slot;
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

        // 手動換人：換人優先度 +6，先於所有招式，該格這回合不再出招
        if (request && request.switch !== undefined && request.switch !== null) {
            const partyIndex = Number(request.switch);
            const party = battle.playerParty || [];
            const incoming = party[partyIndex];
            const label = incoming ? getPublicName(incoming) : request.switch;
            const check = validateSwitchTarget(party, battle.playerActives, request.switch);
            if (!check.ok) {
                const reasons = {
                    missing: `換人失敗：隊伍沒有第 ${request.switch} 隻寶可夢`,
                    fainted: `換人失敗：${label} 已經倒下`,
                    active: `換人失敗：${label} 已經在場上`
                };
                throw new Error(reasons[check.reason] || '換人失敗');
            }
            if (this.isDoubleAlly && incoming && this.partyOwner(incoming) !== this.partyOwner(pokemon)) {
                throw new Error('換人失敗：不能更換隊友的寶可夢');
            }
            return {
                type: 'switch',
                side: 'player',
                slot,
                pokemon,
                partyIndex,
                priority: 6,
                speed: this.speedOf(pokemon, 'player')
            };
        }

        const move = this.resolveMove(pokemon, request);
        if (!move) return null;
        const moveIndex = (pokemon.moves || []).indexOf(move);
        const selfTarget = isSelfMove(move);
        const allyTarget = isAllyTargetMove(move);
        const targetSlot = selfTarget
            ? slot
            : allyTarget
                ? (slot === 0 ? 1 : 0)
                : resolveTargetSlot(battle.enemyActives, battle.enemyParty, request && request.target);
        return {
            side: 'player',
            slot,
            pokemon,
            move,
            moveIndex,
            targetSlot,
            allyTarget,
            selfTarget,
            gimmick: request && request.gimmick ? String(request.gimmick).toLowerCase() : null,
            priority: this.movePriority(move, pokemon, activePokemon(battle.enemyParty, battle.enemyActives, targetSlot || 0)),
            speed: this.speedOf(pokemon, 'player')
        };
    }

    buildAllyAction(slot, reservedGimmicks = null) {
        const battle = this.battle;
        const pokemon = activePokemon(battle.playerParty, battle.playerActives, slot);
        if (!pokemon || !pokemon.isAlive()) return null;

        battle.playerActive = battle.playerActives[slot] ?? 0;
        const targetSlot = this.pickAllyTargetSlot(pokemon);
        if (targetSlot === null) return null;
        battle.enemyActive = battle.enemyActives[targetSlot] ?? 0;
        const target = activePokemon(battle.enemyParty, battle.enemyActives, targetSlot);

        const allyParty = (battle.playerParty || []).filter((entry) =>
            !!entry?.isAllyTeammate === !!pokemon.isAllyTeammate);
        let action = null;
        try {
            action = getAiAction(pokemon, target, battle.aiDifficulty || 'normal', allyParty, {
                format: DOUBLE_FORMAT,
                turnCount: battle.doublesTurn || 1
            });
        } catch (error) {
            console.warn('[DOUBLES] Ally AI action failed', error);
        }
        const move = this.resolveMove(pokemon, { move: NaN, name: action && action.move ? action.move.name : undefined });
        if (!move) return null;
        const moveIndex = (pokemon.moves || []).indexOf(move);

        const selfTarget = isSelfMove(move);
        const allyTarget = isAllyTargetMove(move);
        let gimmick = null;
        for (const type of ['dynamax', 'mega', 'tera']) {
            if (reservedGimmicks && reservedGimmicks.has(type)) continue;
            if (this.canUseGimmick('player', pokemon, type)) {
                gimmick = type;
                break;
            }
        }
        return {
            side: 'player',
            controller: 'ally',
            slot,
            pokemon,
            move,
            moveIndex,
            targetSlot: selfTarget ? slot : (allyTarget ? (slot === 0 ? 1 : 0) : targetSlot),
            allyTarget,
            selfTarget,
            gimmick,
            priority: this.movePriority(move, pokemon, target),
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
        const moveIndex = (pokemon.moves || []).indexOf(move);

        const selfTarget = isSelfMove(move);
        const allyTarget = isAllyTargetMove(move);
        return {
            side: 'enemy',
            slot,
            pokemon,
            move,
            moveIndex,
            targetSlot: selfTarget ? slot : (allyTarget ? (slot === 0 ? 1 : 0) : targetSlot),
            allyTarget,
            selfTarget,
            priority: this.movePriority(move, pokemon, target),
            speed: this.speedOf(pokemon, 'enemy')
        };
    }

    /**
     * 特殊系統：查詢某一方目前這隻寶可夢可用的特殊機制。
     * 與單打相同：Mega / Dynamax / Tera / Z招式 都必須有對應的 unlock 與
     * 寶可夢自己的 mechanic 欄位，且一場戰鬥每種機制只能使用一次。
     */
    canUseGimmick(side, pokemon, type) {
        const battle = this.battle;
        if (!pokemon || !pokemon.isAlive || !pokemon.isAlive()) return false;
        const isPlayer = side === 'player';
        const unlocks = (isPlayer ? battle.playerUnlocks : battle.enemyUnlocks) || {};
        const normalized = String(type || '').toLowerCase();
        if (!normalized) return false;

        const canActivate = typeof window !== 'undefined' && typeof window.canActivateMechanic === 'function'
            ? window.canActivateMechanic(pokemon, normalized === 'dynamax' ? 'dynamax' : normalized)
            : true;

        if (normalized === 'mega') {
            if (unlocks.enable_mega !== true) return false;
            if (isPlayer ? battle.playerMegaUsed : battle.enemyMegaUsed) return false;
            const lockedMechanic = String(pokemon.mechanic || '').toLowerCase();
            if (pokemon.isMega || (lockedMechanic && lockedMechanic !== 'mega' && lockedMechanic !== 'any')) return false;
            if (!canActivate) return false;
            return typeof window !== 'undefined' && typeof window.canMegaEvolve === 'function' && window.canMegaEvolve(pokemon);
        }
        if (normalized === 'dynamax') {
            if (unlocks.enable_dynamax !== true) return false;
            if (isPlayer ? battle.playerMaxUsed : battle.enemyMaxUsed) return false;
            if (pokemon.isDynamaxed || pokemon.mechanic !== 'dynamax') return false;
            if (!canActivate) return false;
            const gmax = pokemon.megaTargetId && String(pokemon.megaTargetId).toLowerCase().includes('gmax');
            return Boolean(pokemon.canDynamax || gmax);
        }
        if (normalized === 'tera') {
            if (unlocks.enable_tera !== true) return false;
            if (isPlayer ? battle.playerTeraUsed : battle.enemyTeraUsed) return false;
            if (pokemon.isTerastallized || pokemon.mechanic !== 'tera') return false;
            if (!canActivate) return false;
            return Boolean(pokemon.canTera && pokemon.teraType);
        }
        if (normalized === 'zmove') {
            if (unlocks.enable_z_move !== true) return false;
            if (isPlayer ? battle.playerZUsed : battle.enemyZUsed) return false;
            if (pokemon.isMega || pokemon.isDynamaxed || pokemon.hasBondResonance) return false;
            if (pokemon.mechanic !== 'zmove') return false;
            if (typeof window === 'undefined' || typeof window.getZMoveTarget !== 'function') return false;
            return (pokemon.moves || []).some((move) => {
                const category = move && (move.category || move.cat);
                if (category === 'Status' || category === 'status') return false;
                try { return Boolean(window.getZMoveTarget(move, pokemon)); } catch (_) { return false; }
            });
        }
        return false;
    }

    getGimmickOptions(slot) {
        const battle = this.battle;
        const index = battle.playerActives ? battle.playerActives[slot] : null;
        const pokemon = index === null || index === undefined ? null : battle.playerParty[index];
        if (!pokemon) return [];
        const options = [];
        if (this.canUseGimmick('player', pokemon, 'mega')) {
            options.push({ type: 'mega', label: 'MEGA', sub: 'Mega 进化', description: 'Mega 进化' });
        }
        if (this.canUseGimmick('player', pokemon, 'dynamax')) {
            const gmax = pokemon.megaTargetId && String(pokemon.megaTargetId).toLowerCase().includes('gmax');
            options.push({
                type: 'dynamax',
                label: gmax ? 'G-MAX' : 'DYNAMAX',
                sub: gmax ? '超极巨化' : '极巨化',
                description: gmax ? '超极巨化' : '极巨化'
            });
        }
        if (this.canUseGimmick('player', pokemon, 'tera')) {
            options.push({
                type: 'tera',
                label: 'TERA',
                sub: `太晶化 · ${pokemon.teraType || '?'}`,
                description: '太晶化'
            });
        }
        if (this.canUseGimmick('player', pokemon, 'zmove')) {
            options.push({ type: 'zmove', label: 'Z-POWER', sub: 'Z 招式', description: 'Z 招式' });
        }
        return options;
    }

    /** UI 用：固定列出四種特殊系統按鈕，不可用時標記 available=false。 */
    getGimmickButtons(slot) {
        const battle = this.battle;
        const index = battle.playerActives ? battle.playerActives[slot] : null;
        const pokemon = index === null || index === undefined ? null : battle.playerParty[index];
        if (!pokemon) return [];
        const available = new Set(this.getGimmickOptions(slot).map((option) => option.type));
        const gmax = pokemon.megaTargetId && String(pokemon.megaTargetId).toLowerCase().includes('gmax');
        return [
            { type: 'mega', label: 'MEGA', sub: 'Mega 进化', available: available.has('mega') },
            {
                type: 'dynamax',
                label: gmax ? 'G-MAX' : 'DYNAMAX',
                sub: gmax ? '超极巨化' : '极巨化',
                available: available.has('dynamax')
            },
            {
                type: 'tera',
                label: 'TERA',
                sub: pokemon.teraType ? `太晶化 · ${pokemon.teraType}` : '太晶化',
                available: available.has('tera')
            },
            { type: 'zmove', label: 'Z-POWER', sub: 'Z 招式', available: available.has('zmove') }
        ];
    }

    pickEnemyGimmick(pokemon) {
        if (!pokemon) return null;
        for (const type of ['dynamax', 'mega', 'tera']) {
            if (this.canUseGimmick('enemy', pokemon, type)) return type;
        }
        return null;
    }

    refreshActionMove(action) {
        if (!action || !action.pokemon) return;
        const moves = action.pokemon.moves || [];
        if (Number.isInteger(action.moveIndex) && moves[action.moveIndex]) {
            action.move = { ...moves[action.moveIndex], target: action.move?.target || moves[action.moveIndex].target };
            return;
        }
        const found = moves.find((move) => move && (
            move.name === action.move?.name || move.baseMove === action.move?.name
        ));
        if (found) action.move = { ...found, target: action.move?.target || found.target };
    }

    async applyActionGimmick(action, events) {
        if (!action || !action.gimmick) return;
        const battle = this.battle;
        const pokemon = action.pokemon;
        const side = action.side;
        const isPlayer = side === 'player';
        const prefix = isPlayer ? (action.controller === 'ally' ? '队友的 ' : '') : '对手的 ';
        const type = String(action.gimmick).toLowerCase();

        if (type === 'mega') {
            if (!this.canUseGimmick(side, pokemon, 'mega')) return;
            if (isPlayer) battle.playerMegaUsed = true;
            else battle.enemyMegaUsed = true;
            const oldName = getPublicName(pokemon);
            const result = typeof window !== 'undefined' && typeof window.performMegaEvolution === 'function'
                ? window.performMegaEvolution(pokemon)
                : null;
            if (!result) {
                if (isPlayer) battle.playerMegaUsed = false;
                else battle.enemyMegaUsed = false;
                return;
            }
            logLine(`<b style="color:#d8b4fe">${prefix}${oldName} Mega 进化成了 ${result.newName}！</b>`);
            if (result.typeChanged) {
                logLine(`<span style="font-size:0.9em; color:#64748b;">${prefix}${result.newName} 变成了 ${result.newTypes.join('/')} 属性！</span>`);
            }
            if (result.abilityChanged && result.newAbility) {
                logLine(`<span style="font-size:0.9em; color:#64748b;">${prefix}${result.newName} 获得了特性 <b>${result.newAbility}</b>！</span>`);
            }
            events.push({ type: 'gimmick', side, slot: action.slot, gimmick: 'mega', name: result.newName });
            return;
        }

        if (type === 'dynamax') {
            if (!this.canUseGimmick(side, pokemon, 'dynamax')) return;
            if (isPlayer) battle.playerMaxUsed = true;
            else battle.enemyMaxUsed = true;
            const oldName = getPublicName(pokemon);
            const result = typeof window !== 'undefined' && typeof window.activateDynamax === 'function'
                ? window.activateDynamax(pokemon)
                : null;
            if (!result || !result.success) {
                if (isPlayer) battle.playerMaxUsed = false;
                else battle.enemyMaxUsed = false;
                return;
            }
            logLine(`<b style="color:#e11d48">${prefix}${oldName} 极巨化了！</b>`);
            logLine(`<span style="color:#fb7185">[${isPlayer ? '' : '对手'}极巨化剩余回合: ${pokemon.dynamaxTurns}]</span>`);
            this.refreshActionMove(action);
            events.push({ type: 'gimmick', side, slot: action.slot, gimmick: 'dynamax', name: oldName });
            return;
        }

        if (type === 'tera') {
            if (!this.canUseGimmick(side, pokemon, 'tera')) return;
            if (isPlayer) battle.playerTeraUsed = true;
            else battle.enemyTeraUsed = true;
            const oldName = getPublicName(pokemon);
            const oldTypes = Array.isArray(pokemon.types) ? [...pokemon.types] : [];
            const teraType = pokemon.teraType;
            pokemon.isTerastallized = true;
            pokemon.originalTypes = oldTypes;
            pokemon.types = [teraType];
            if (typeof window !== 'undefined' && window.WeatherEffects && typeof window.WeatherEffects.checkNeuroBacklash === 'function') {
                const neuro = window.WeatherEffects.checkNeuroBacklash(battle.weather || '', 'terastal', pokemon, isPlayer ? null : battle.trainer);
                if (neuro && neuro.shouldTrigger) {
                    pokemon.volatile = pokemon.volatile || {};
                    pokemon.volatile.neuroBacklash = true;
                    if (neuro.message) logLine(neuro.message);
                }
            }
            logLine(`<b style="color:#22d3ee">${prefix}${oldName} 太晶化了！</b>`);
            logLine(`<span style="color:#67e8f9">属性变化: ${oldTypes.join('/')} → <b>${teraType}</b></span>`);
            events.push({ type: 'gimmick', side, slot: action.slot, gimmick: 'tera', name: oldName });
            return;
        }

        if (type === 'zmove') {
            if (!this.canUseGimmick(side, pokemon, 'zmove')) return;
            const baseMove = action.move;
            const zTarget = typeof window !== 'undefined' && typeof window.getZMoveTarget === 'function'
                ? window.getZMoveTarget(baseMove, pokemon)
                : null;
            if (!zTarget) return;
            if (isPlayer) battle.playerZUsed = true;
            else battle.enemyZUsed = true;
            const zMoveId = String(zTarget.id || zTarget.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            const zMoveData = (typeof window !== 'undefined' && window.MOVES && window.MOVES[zMoveId]) ? window.MOVES[zMoveId] : {};
            action.move = {
                id: zMoveId,
                name: zTarget.name,
                cn: zMoveData.cn || zTarget.name,
                type: zTarget.type || baseMove?.type || 'Normal',
                power: zTarget.power || 180,
                basePower: zTarget.power || 180,
                accuracy: 100,
                pp: 1,
                isZ: true,
                priority: zMoveData.priority || 0,
                cat: zMoveData.category === 'Physical' ? 'phys' : 'spec',
                category: zMoveData.category || 'Special',
                baseMove: baseMove?.name,
                target: baseMove?.target || 'normal'
            };
            if (typeof window !== 'undefined' && window.WeatherEffects && typeof window.WeatherEffects.checkNeuroBacklash === 'function') {
                const neuro = window.WeatherEffects.checkNeuroBacklash(battle.weather || '', 'zmove', pokemon, null);
                if (neuro && neuro.shouldTrigger) {
                    pokemon.volatile = pokemon.volatile || {};
                    pokemon.volatile.neuroBacklash = true;
                    if (neuro.message) logLine(neuro.message);
                }
            }
            logLine(`<b style="font-weight:900; color:#f59e0b;">✨ ${prefix}${getPublicName(pokemon)} 释放 Z 招式：${action.move.cn}！</b>`);
            events.push({ type: 'gimmick', side, slot: action.slot, gimmick: 'zmove', name: action.move.name });
        }
    }

    /** 憤怒粉對草系、防塵護目鏡、防塵特性無效 */
    isImmuneToRagePowderRedirection(attacker) {
        if (!attacker) return false;
        const types = Array.isArray(attacker.types) ? attacker.types : [];
        if (types.includes('Grass')) return true;
        const ability = String(attacker.ability || '').toLowerCase().replace(/[^a-z]/g, '');
        if (ability === 'overcoat') return true;
        const item = String(attacker.item || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        if (item === 'safetygoggles') return true;
        return false;
    }

    /** 看我嘛／憤怒粉：把對手的單體招式改指到使用者身上 */
    getRedirectionTarget(action) {
        const battle = this.battle;
        const move = action.move || {};
        if (action.allyTarget || action.selfTarget) return null;
        if (isSpreadMove(move)) return null;
        const targetType = move.target || 'normal';
        if (!['normal', 'any', 'adjacentFoe'].includes(targetType)) return null;

        const targetSide = action.side === 'player' ? 'enemy' : 'player';
        const party = targetSide === 'player' ? battle.playerParty : battle.enemyParty;
        const actives = targetSide === 'player' ? battle.playerActives : battle.enemyActives;
        for (const slot of [0, 1]) {
            const pokemon = activePokemon(party, actives, slot);
            if (!pokemon || !pokemon.isAlive()) continue;
            const volatile = pokemon.volatile || {};
            if (volatile.followme) return { slot, pokemon };
            if (volatile.ragepowder && !this.isImmuneToRagePowderRedirection(action.pokemon)) {
                return { slot, pokemon };
            }
        }
        return null;
    }

    resolveActionTarget(action) {
        const battle = this.battle;
        if (action.selfTarget) {
            const party = action.side === 'player' ? battle.playerParty : battle.enemyParty;
            const actives = action.side === 'player' ? battle.playerActives : battle.enemyActives;
            const pokemon = activePokemon(party, actives, action.slot);
            if (!pokemon || !pokemon.isAlive()) return null;
            return { slot: action.slot, pokemon };
        }
        if (action.allyTarget) {
            const party = action.side === 'player' ? battle.playerParty : battle.enemyParty;
            const actives = action.side === 'player' ? battle.playerActives : battle.enemyActives;
            const allySlot = action.slot === 0 ? 1 : 0;
            const ally = activePokemon(party, actives, allySlot);
            if (ally && ally.isAlive()) {
                return { slot: allySlot, pokemon: ally };
            }
            return { slot: action.slot, pokemon: action.pokemon };
        }
        const redirected = this.getRedirectionTarget(action);
        if (redirected) return redirected;

        if (action.side === 'player') {
            const slot = resolveTargetSlot(battle.enemyActives, battle.enemyParty, action.targetSlot);
            if (slot === null) return null;
            return { slot, pokemon: activePokemon(battle.enemyParty, battle.enemyActives, slot) };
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

    /** 把出戰指標指到某一隻（範圍招打隊友時用） */
    focusOn(pokemon) {
        const battle = this.battle;
        const playerIndex = (battle.playerParty || []).indexOf(pokemon);
        if (playerIndex !== -1) battle.playerActive = playerIndex;
        const enemyIndex = (battle.enemyParty || []).indexOf(pokemon);
        if (enemyIndex !== -1) battle.enemyActive = enemyIndex;
    }

    /** 入場特性（威嚇打兩隻，其他只觸發一次避免重複） */
    triggerEntry(side, slot) {
        if (typeof window === 'undefined' || typeof window.triggerEntryAbilities !== 'function') return;
        const battle = this.battle;
        const party = side === 'player' ? battle.playerParty : battle.enemyParty;
        const actives = side === 'player' ? battle.playerActives : battle.enemyActives;
        const pokemon = activePokemon(party, actives, slot);
        if (!pokemon || !pokemon.isAlive()) return;

        const foeParty = side === 'player' ? battle.enemyParty : battle.playerParty;
        const foeActives = side === 'player' ? battle.enemyActives : battle.playerActives;
        const foes = [0, 1]
            .map((foeSlot) => activePokemon(foeParty, foeActives, foeSlot))
            .filter((foe) => foe && foe.isAlive());
        if (!foes.length) return;

        if (side === 'player') battle.playerActive = actives[slot];
        else battle.enemyActive = actives[slot];

        // 先套上幻覺，後續入場特性與日誌才不會提早洩漏真名。
        this.primeIllusionForSide(side, slot);

        const targets = pokemon.ability === 'Intimidate' ? foes : [foes[0]];
        for (const foe of targets) {
            try {
                window.triggerEntryAbilities(pokemon, foe);
            } catch (error) {
                console.warn('[DOUBLES] entry ability failed', error);
            }
        }
    }

    /**
     * 換人（手動換人或回合結束補位）。
     * 會重設能力／揮發狀態、觸發退場特性、入場釘子與入場特性。
     */
    async switchIn(side, slot, partyIndex, events, options = {}) {
        const battle = this.battle;
        const party = side === 'player' ? battle.playerParty : battle.enemyParty;
        const actives = side === 'player' ? battle.playerActives : battle.enemyActives;
        const incoming = party[partyIndex];
        if (!incoming || !incoming.isAlive()) return false;
        if (actives[0] === partyIndex || actives[1] === partyIndex) return false;

        const oldIndex = actives[slot];
        const outgoing = oldIndex === null || oldIndex === undefined ? null : party[oldIndex];
        const outgoingName = outgoing ? getPublicName(outgoing) : null;

        // 接力棒／破殼接力：退場前先保留能力變化與替身，換入後交給新上場的寶可夢
        const savedBoosts = options.passBoosts && outgoing && outgoing.boosts
            ? { ...outgoing.boosts }
            : null;
        const savedSubstitute = (options.passBoosts || options.passSub) && outgoing && outgoing.volatile
            ? outgoing.volatile.substitute
            : 0;

        if (outgoing && outgoing.isAlive()) {
            logLine(side === 'player' ? `回來吧 ${outgoingName}！` : `敵方收回了 ${outgoingName}！`);
            if (typeof outgoing.resetBoosts === 'function') outgoing.resetBoosts();
            outgoing.volatile = {};
            outgoing.turnsOnField = 0;
            if (typeof window !== 'undefined' && window.AbilityHandlers && outgoing.ability) {
                const handler = window.AbilityHandlers[outgoing.ability];
                if (handler && typeof handler.onSwitchOut === 'function') {
                    try { handler.onSwitchOut(outgoing); } catch (error) { console.warn('[DOUBLES] switch-out ability failed', error); }
                }
            }
        }

        actives[slot] = partyIndex;
        if (side === 'player') battle.playerActive = partyIndex;
        else battle.enemyActive = partyIndex;

        if (savedBoosts && incoming.boosts) {
            incoming.boosts = { ...incoming.boosts, ...savedBoosts };
        }
        if (savedSubstitute) {
            incoming.volatile = { ...(incoming.volatile || {}), substitute: savedSubstitute };
        }

        // Illusion 必須在派出日誌之前先套用，公開日誌才會顯示偽裝對象。
        this.primeIllusionForSide(side, slot);
        const incomingName = getPublicName(incoming);
        logLine(side === 'player'
            ? `去吧！${incomingName}！`
            : `敵方派出了 ${incomingName}！`);
        if (side === 'enemy') maybePlayEnemyAceLine(incoming, battle);

        if (typeof window !== 'undefined' && window.MoveEffects && typeof window.MoveEffects.applyEntryHazards === 'function') {
            try {
                const hazardLogs = window.MoveEffects.applyEntryHazards(incoming, side === 'player', battle) || [];
                hazardLogs.forEach((message) => logLine(message));
            } catch (error) {
                console.warn('[DOUBLES] entry hazards failed', error);
            }
        }

        if (incoming.currHp <= 0) {
            this.noteFaint(incoming, events);
            return true;
        }

        this.triggerEntry(side, slot);
        if (typeof window !== 'undefined' && typeof window.updateAllVisuals === 'function') {
            try { window.updateAllVisuals(); } catch (error) { /* 畫面可選 */ }
        }
        events.push({
            type: 'switch',
            side,
            slot,
            from: outgoing ? outgoingName : null,
            to: incomingName,
            faintedIn: !!options.faintedIn,
            pivot: !!options.pivot
        });
        return true;
    }

    /** 範圍招在雙打會打到的所有目標（不含自己） */
    spreadTargets(action) {
        const move = action.move;
        if (!isSpreadMove(move)) return [];
        const battle = this.battle;
        const isPlayer = action.side === 'player';
        const foeParty = isPlayer ? battle.enemyParty : battle.playerParty;
        const foeActives = isPlayer ? battle.enemyActives : battle.playerActives;
        const ownParty = isPlayer ? battle.playerParty : battle.enemyParty;
        const ownActives = isPlayer ? battle.playerActives : battle.enemyActives;

        const targets = [];
        for (const slot of [0, 1]) {
            const pokemon = activePokemon(foeParty, foeActives, slot);
            if (pokemon && pokemon.isAlive()) targets.push({ slot, pokemon, ally: false });
        }
        if (move.target === 'allAdjacent' || move.target === 'all') {
            const allySlot = action.slot === 0 ? 1 : 0;
            const ally = activePokemon(ownParty, ownActives, allySlot);
            if (ally && ally.isAlive()) targets.push({ slot: allySlot, pokemon: ally, ally: true });
        }
        return targets;
    }

    /** 執行單一行動（含範圍招的其餘目標） */
    async executeAction(action, target, events) {
        const battle = this.battle;
        const isPlayer = action.side === 'player';
        // 先以原始招式的目標分類算出範圍，再套用特殊系統（極巨化會替換招式物件）。
        const spreadTargets = this.spreadTargets(action);
        if (!action.gimmick && action.side === 'enemy') {
            action.gimmick = this.pickEnemyGimmick(action.pokemon);
        }
        if (action.gimmick) {
            await this.applyActionGimmick(action, events);
        }
        const actorName = getPublicName(action.pokemon);
        const primarySlot = target.slot;
        const others = spreadTargets.filter((entry) => {
            if (entry.pokemon === target.pokemon) return false;
            return entry.slot !== primarySlot || entry.ally;
        });
        const multiplier = spreadTargets.length > 1 ? 0.75 : 1;

        if (action.selfTarget) this.focusOn(target.pokemon);
        else this.focus(action, target);
        const move = this.deductPP(action.pokemon, action.move, target.pokemon);
        const hpBefore = target.pokemon.currHp;
        const primaryLabel = getPublicName(target.pokemon);
        const turnOptions = { damageMultiplier: multiplier };
        if (!action.selfTarget) turnOptions.targetLabel = primaryLabel;

        let turnResult = null;
        if (isPlayer) {
            turnResult = await executePlayerTurn(action.pokemon, target.pokemon, move, turnOptions);
        } else {
            turnResult = await executeEnemyTurn(action.pokemon, target.pokemon, move, turnOptions);
        }

        events.push({
            type: 'action',
            side: action.side,
            slot: action.slot,
            actor: actorName,
            move: move.cn || move.name,
            target: primaryLabel,
            targetSlot: target.slot,
            damage: Math.max(0, hpBefore - target.pokemon.currHp)
        });
        this.noteFaint(target.pokemon, events);

        for (const extra of others) {
            if (!extra.pokemon.isAlive()) continue;
            this.focusOn(extra.pokemon);
            const extraName = getPublicName(extra.pokemon);
            logLine(`<span style="color:#9aa7ba">▶ ${extraName}</span>`);
            const extraBefore = extra.pokemon.currHp;
            const sprite = (battle.playerParty || []).includes(extra.pokemon) ? 'player-sprite' : 'enemy-sprite';
            try {
                applyDamage(action.pokemon, extra.pokemon, move, sprite, { damageMultiplier: 0.75 });
            } catch (error) {
                console.warn('[DOUBLES] spread damage failed', error);
            }
            events.push({
                type: 'action',
                side: action.side,
                slot: action.slot,
                actor: getPublicName(action.pokemon),
                move: move.cn || move.name,
                target: extraName,
                targetSlot: extra.slot,
                damage: Math.max(0, extraBefore - extra.pokemon.currHp),
                spread: true
            });
            this.noteFaint(extra.pokemon, events);
        }

        if (others.length && typeof window !== 'undefined' && typeof window.updateAllVisuals === 'function') {
            try { window.updateAllVisuals(); } catch (error) { /* 畫面可選 */ }
        }

        this.noteFaint(action.pokemon, events);
        if (typeof window !== 'undefined' && typeof window.checkCrisisBgm === 'function') {
            try { window.checkCrisisBgm(); } catch (error) { /* BGM 为可选功能 */ }
        }
        return {
            pivot: !!(turnResult && turnResult.pivot),
            passBoosts: !!(turnResult && turnResult.passBoosts),
            passSub: !!(turnResult && turnResult.passSub)
        };
    }

    /**
     * 折返類招式（U-turn／Volt Switch／Parting Shot／Baton Pass 等）行動後的換人。
     * 敵方自動換上第一隻替補；我方暫停回合，讓玩家從替補中選擇，選完再繼續剩餘行動。
     */
    async handlePivot(action, outcome, events, continuation) {
        if (!outcome || !outcome.pivot) return { paused: false };
        const battle = this.battle;
        if (!action.pokemon || !action.pokemon.isAlive()) return { paused: false };

        const allyAction = action.side === 'player'
            && (action.controller === 'ally' || action.pokemon?.isAllyTeammate === true);
        const benchOwner = action.side === 'player' && this.isDoubleAlly
            ? (allyAction ? 'ally' : 'player')
            : null;
        const bench = this.aliveBenchIndexes(action.side, benchOwner);
        if (!bench.length) {
            logLine('<span style="color:#aaa">但是沒有可以替換的寶可夢！</span>');
            return { paused: false };
        }

        const options = {
            pivot: true,
            passBoosts: !!outcome.passBoosts,
            passSub: !!outcome.passSub
        };

        if (action.side === 'enemy' || allyAction) {
            await this.switchIn(action.side, action.slot, bench[0], events, options);
            return { paused: false };
        }

        battle.doublesPivotContinuation = {
            ordered: continuation.ordered,
            nextIndex: continuation.nextIndex,
            events,
            passBoosts: options.passBoosts,
            passSub: options.passSub
        };
        battle.doublesPendingReplacements = { slots: [action.slot], reason: 'pivot' };
        return { paused: true };
    }

    noteFaint(pokemon, events) {
        if (!pokemon || pokemon.currHp > 0) return;
        if (this.faintedThisTurn.has(pokemon)) return;
        this.faintedThisTurn.add(pokemon);
        const displayName = getPublicName(pokemon);
        logLine(`<b style="color:#e11d48">${displayName} 倒下了!</b>`);
        events.push({ type: 'faint', name: displayName });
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
                if (logs.length) events.push({ type: 'status-tick', name: getPublicName(pokemon), count: logs.length });
                if (pokemon.isDynamaxed && pokemon.dynamaxTurns > 0
                    && typeof window !== 'undefined'
                    && typeof window.processDynamaxEndTurn === 'function') {
                    try {
                        const dynaResult = await window.processDynamaxEndTurn(pokemon, lane.side === 'player', logLine);
                        for (const message of (dynaResult && dynaResult.logs) || []) logLine(message);
                        if (dynaResult && dynaResult.ended) {
                            events.push({ type: 'dynamax-ended', side: lane.side, name: getPublicName(pokemon) });
                        }
                    } catch (error) {
                        console.warn('[DOUBLES] dynamax end turn failed', error);
                    }
                }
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

    async replaceFainted(events) {
        await this.autoReplaceSide('player', events, this.isDoubleAlly ? { owner: 'ally' } : {});
        await this.autoReplaceSide('enemy', events);
    }

    aliveBenchIndexes(side, owner = null) {
        const battle = this.battle;
        const party = side === 'player' ? battle.playerParty : battle.enemyParty;
        const actives = side === 'player' ? battle.playerActives : battle.enemyActives;
        const used = new Set((actives || []).filter((index) => index !== null && index !== undefined));
        return (party || [])
            .map((pokemon, index) => ({ pokemon, index }))
            .filter(({ pokemon, index }) => {
                if (!pokemon || !pokemon.isAlive() || used.has(index)) return false;
                if (side !== 'player' || !owner) return true;
                return owner === 'ally' ? pokemon.isAllyTeammate === true : pokemon.isAllyTeammate !== true;
            })
            .map(({ index }) => index);
    }

    /** 該方有哪些出戰位需要補位（且真的還有可上場的替補） */
    pendingReplacementSlots(side, owner = null) {
        const battle = this.battle;
        const party = side === 'player' ? battle.playerParty : battle.enemyParty;
        const actives = side === 'player' ? battle.playerActives : battle.enemyActives;
        if (!this.aliveBenchIndexes(side, owner).length) return [];
        const slots = [];
        for (const slot of [0, 1]) {
            const current = activePokemon(party, actives, slot);
            if (!current) {
                if (side === 'player' && owner) continue;
                slots.push(slot);
                continue;
            }
            if (current.isAlive()) continue;
            if (side === 'player' && owner && this.partyOwner(current) !== owner) continue;
            slots.push(slot);
        }
        return slots;
    }

    /** 敵方、AI 隊友或無需玩家選擇時的自動補位（取隊伍順序第一隻還活著的替補） */
    async autoReplaceSide(side, events, options = {}) {
        const battle = this.battle;
        const actives = side === 'player' ? battle.playerActives : battle.enemyActives;
        const party = side === 'player' ? battle.playerParty : battle.enemyParty;
        const owner = side === 'player' ? (options.owner || null) : null;
        for (const slot of [0, 1]) {
            let guard = 0;
            while (guard++ < 6) {
                const current = activePokemon(party, actives, slot);
                if (current && current.isAlive()) break;
                if (side === 'player' && owner && current && this.partyOwner(current) !== owner) break;
                const candidates = this.aliveBenchIndexes(side, owner);
                if (!candidates.length) {
                    if (side !== 'player' || !owner || !current || this.partyOwner(current) === owner) {
                        actives[slot] = null;
                    }
                    break;
                }
                // 走正常換人流程，入場釘子／入場特性才會生效
                const switched = await this.switchIn(side, slot, candidates[0], events, { faintedIn: true });
                if (!switched) {
                    actives[slot] = null;
                    break;
                }
            }
        }
        if (side === 'player' && battle.playerActives[0] !== null) battle.playerActive = battle.playerActives[0];
        if (side === 'enemy' && battle.enemyActives[0] !== null) battle.enemyActive = battle.enemyActives[0];
        if (typeof window !== 'undefined' && typeof window.updateAllVisuals === 'function') {
            try { window.updateAllVisuals(); } catch (error) { /* 畫面可選 */ }
        }
    }

    /**
     * 玩家替補上場：choices 與 pendingReplacementSlots 對齊，值為隊伍索引（或 null 表示該位無替補）。
     * 全部補完（或仍有下一個空位）後回傳新的結果狀態。
     */
    async applyPlayerReplacements(choices) {
        const battle = this.battle;
        const pending = battle.doublesPendingReplacements;
        if (!pending) {
            return {
                ok: true,
                ended: battle.phase === 'ended',
                result: battle.doublesResult || null,
                turn: battle.doublesTurn,
                awaitingReplacement: false,
                events: [],
                state: this.snapshot()
            };
        }
        const continuation = battle.doublesPivotContinuation || null;
        const isPivotPending = pending.reason === 'pivot';
        const events = continuation && Array.isArray(continuation.events) ? continuation.events : [];
        battle.locked = true;
        battle.doublesPendingReplacements = null;
        try {
            const list = Array.isArray(choices) ? choices : [];
            for (let i = 0; i < pending.slots.length; i += 1) {
                const slot = pending.slots[i];
                const raw = list[i];
                let partyIndex = NaN;
                if (typeof raw === 'number' && Number.isInteger(raw)) partyIndex = raw;
                else if (raw && typeof raw === 'object' && raw.partyIndex !== null && raw.partyIndex !== undefined && Number.isInteger(Number(raw.partyIndex))) partyIndex = Number(raw.partyIndex);
                if (!Number.isInteger(partyIndex)) continue;
                if (this.isDoubleAlly && battle.playerParty[partyIndex] && this.partyOwner(battle.playerParty[partyIndex]) !== 'player') {
                    throw new Error('無法派出隊友的寶可夢');
                }
                const usePivot = isPivotPending && i === 0;
                const switched = await this.switchIn('player', slot, partyIndex, events, {
                    faintedIn: !usePivot,
                    pivot: usePivot,
                    passBoosts: usePivot && continuation ? !!continuation.passBoosts : false,
                    passSub: usePivot && continuation ? !!continuation.passSub : false
                });
                if (!switched) {
                    const incoming = battle.playerParty[partyIndex];
                    const label = incoming ? getPublicName(incoming) : partyIndex;
                    throw new Error(`無法派出 ${label}`);
                }
            }
            const remaining = this.pendingReplacementSlots('player', this.isDoubleAlly ? 'player' : null);
            if (remaining.length) {
                battle.doublesPendingReplacements = { slots: remaining, reason: 'faint' };
                return {
                    ok: true,
                    ended: false,
                    awaitingReplacement: true,
                    pendingSlots: remaining,
                    turn: battle.doublesTurn,
                    events,
                    state: this.snapshot()
                };
            }
            if (continuation) {
                // 折返換人完成：繼續剛才暫停的回合（其他寶可夢的行動與回合結束）
                battle.doublesPivotContinuation = null;
                if (battle.phase !== 'ended') this.checkEnd();
                if (battle.phase !== 'ended') {
                    return await this.runTurnActions(continuation.ordered, continuation.nextIndex, events);
                }
            }
            this.checkEnd();
            return {
                ok: true,
                ended: battle.phase === 'ended',
                result: battle.doublesResult || null,
                awaitingReplacement: false,
                turn: battle.doublesTurn,
                events,
                state: this.snapshot()
            };
        } finally {
            battle.locked = false;
            if (typeof window !== 'undefined' && typeof window.updateAllVisuals === 'function') {
                try { window.updateAllVisuals(); } catch (error) { /* 畫面可選 */ }
            }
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
        if (battle.doublesPendingReplacements) {
            throw new Error('請先選擇要上場的寶可夢');
        }
        if (battle.locked) throw new Error('上一個回合還沒結束');

        battle.locked = true;
        const events = [];

        try {
            // 新回合開始：清掉上一回合留下的守住類狀態
            for (const side of ['player', 'enemy']) {
                const party = side === 'player' ? battle.playerParty : battle.enemyParty;
                const actives = side === 'player' ? battle.playerActives : battle.enemyActives;
                for (const slot of [0, 1]) resetProtectFlags(activePokemon(party, actives, slot));
            }

            const actions = [];
            const reservedGimmicks = new Set();
            for (const slot of [0, 1]) {
                const current = activePokemon(battle.playerParty, battle.playerActives, slot);
                if (this.isDoubleAlly && current && current.isAllyTeammate) continue;
                const request = (playerActions || []).find((entry) => Number((entry && entry.slot) ?? 0) === slot) || null;
                const action = this.buildPlayerAction(slot, request);
                if (action) {
                    actions.push(action);
                    if (action.gimmick) reservedGimmicks.add(action.gimmick);
                }
            }
            if (this.isDoubleAlly) {
                for (const slot of [0, 1]) {
                    const current = activePokemon(battle.playerParty, battle.playerActives, slot);
                    if (!current || !current.isAllyTeammate) continue;
                    const action = this.buildAllyAction(slot, reservedGimmicks);
                    if (action) {
                        actions.push(action);
                        if (action.gimmick) reservedGimmicks.add(action.gimmick);
                    }
                }
            }
            for (const slot of [0, 1]) {
                const action = this.buildEnemyAction(slot);
                if (action) actions.push(action);
            }

            // 指令都合法才推進回合數，避免換人失敗也吃掉一回合
            battle.doublesTurn = (battle.doublesTurn || 0) + 1;
            this.turn = battle.doublesTurn;
            this.faintedThisTurn = new Set();

            const ordered = turnOrder(actions, { trickRoom: (battle.field.trickRoom || 0) > 0 });
            return await this.runTurnActions(ordered, 0, events);
        } finally {
            battle.locked = false;
        }
    }

    /** 依序執行已排序好的行動；玩家折返換人時暫停於此，等 applyPlayerReplacements 接手後再呼叫同一方法 */
    async runTurnActions(ordered, startIndex, events) {
        const battle = this.battle;
        for (let index = startIndex; index < ordered.length; index += 1) {
            if (battle.phase === 'ended') break;
            const action = ordered[index];
            if (action.type === 'switch') {
                const switched = await this.switchIn('player', action.slot, action.partyIndex, events);
                if (!switched) {
                    events.push({ type: 'skip', side: action.side, slot: action.slot, reason: 'switch-failed' });
                }
                this.checkEnd();
                continue;
            }
            if (!action.pokemon.isAlive()) {
                events.push({ type: 'skip', side: action.side, slot: action.slot, reason: 'fainted' });
                continue;
            }
            const target = this.resolveActionTarget(action);
            if (!target || !target.pokemon) {
                events.push({ type: 'skip', side: action.side, slot: action.slot, reason: 'no-target' });
                continue;
            }

            const outcome = await this.executeAction(action, target, events);
            this.checkEnd();
            if (battle.phase === 'ended') break;

            const pivot = await this.handlePivot(action, outcome, events, { ordered, nextIndex: index + 1 });
            if (pivot.paused) {
                return {
                    ok: true,
                    ended: false,
                    awaitingReplacement: true,
                    awaitingPivot: true,
                    pendingSlots: [...battle.doublesPendingReplacements.slots],
                    turn: battle.doublesTurn,
                    events,
                    state: this.snapshot()
                };
            }
            this.checkEnd();
        }

        if (battle.phase !== 'ended') {
            await this.endOfTurn(events);
            this.checkEnd();
        }
        if (battle.phase !== 'ended') {
            await this.autoReplaceSide('enemy', events);
            this.checkEnd();
        }
        if (battle.phase !== 'ended' && this.isDoubleAlly) {
            await this.autoReplaceSide('player', events, { owner: 'ally' });
            this.checkEnd();
        }
        if (battle.phase !== 'ended') {
            const pendingSlots = this.pendingReplacementSlots('player', this.isDoubleAlly ? 'player' : null);
            if (pendingSlots.length) {
                battle.doublesPendingReplacements = { slots: pendingSlots, reason: 'faint' };
                return {
                    ok: true,
                    ended: false,
                    awaitingReplacement: true,
                    pendingSlots,
                    turn: battle.doublesTurn,
                    events,
                    state: this.snapshot()
                };
            }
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
        formats: [DOUBLE_FORMAT, DOUBLE_ALLY_FORMAT],
        current: null,
        isDoublesData,
        isDoubleAllyData,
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
