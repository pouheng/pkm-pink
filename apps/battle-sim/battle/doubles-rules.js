/**
 * ===========================================
 * DOUBLES-RULES.JS - 雙打純規則
 * ===========================================
 *
 * 這裡只放不需要 DOM / window 的判定，方便在 Node 測試。
 * 實際的回合執行在 doubles-engine.js。
 */

/** 這個招式是否打全場（雙打會波及兩名對手） */
export function isSpreadMove(move) {
    const target = move && move.target;
    return target === 'allAdjacent'
        || target === 'allAdjacentFoes'
        || target === 'all';
}

/** 這個招式是否以隊友為目標 */
export function isAllyTargetMove(move) {
    const target = move && move.target;
    return target === 'adjacentAlly'
        || target === 'adjacentAllyOrSelf'
        || target === 'allySide'
        || target === 'allyTeam'
        || target === 'allies';
}

/** 這個招式是否只影響自己 */
export function isSelfMove(move) {
    return !!move && move.target === 'self';
}

/**
 * 雙打首發：最後選的 lead（isLead）是單打首發，也是雙打第一位；
 * 上一個選的 lead（isSecondLead / party.previousLead）是雙打第二位。
 * 上一個 lead 不存在、倒下或與目前 lead 相同時，依隊伍順序補下一位。
 */
export function pickDoublesStarters(party) {
    const list = (party || []).filter((pokemon) => pokemon && (
        typeof pokemon.isAlive === 'function' ? pokemon.isAlive() : Number(pokemon.currHp) > 0
    ));
    const lead = list.find((pokemon) => pokemon.isLead === true) || list[0] || null;
    const second = list.find((pokemon) => pokemon !== lead && pokemon.isSecondLead === true)
        || list.find((pokemon) => pokemon !== lead)
        || null;
    return [lead, second];
}

/**
 * 取隊伍中前兩隻還能戰鬥的寶可夢（作為雙打首發）。
 * 回傳長度固定為 2，空位是 null。
 */
export function firstTwoAlive(party, isAlive) {
    const alive = typeof isAlive === 'function'
        ? isAlive
        : (pokemon) => !!pokemon && (pokemon.currHp > 0 || (typeof pokemon.isAlive === 'function' && pokemon.isAlive()));
    const result = [];
    for (const pokemon of party || []) {
        if (!alive(pokemon)) continue;
        result.push(pokemon);
        if (result.length === 2) break;
    }
    while (result.length < 2) result.push(null);
    return result;
}

/**
 * 把「想要的目標格」解析成實際可打的目標格。
 * 目標倒下時自動改打另一個還活著的對手。
 * 回傳 0 / 1，兩隻都倒下時回傳 null。
 */
export function resolveTargetSlot(actives, party, wanted) {
    const aliveAt = (slot) => {
        const index = actives ? actives[slot] : null;
        const pokemon = index === null || index === undefined ? null : (party || [])[index];
        if (!pokemon) return false;
        return typeof pokemon.isAlive === 'function' ? pokemon.isAlive() : pokemon.currHp > 0;
    };
    const first = aliveAt(0);
    const second = aliveAt(1);
    if (wanted === 0 || wanted === 1) {
        if (wanted === 0 ? first : second) return wanted;
        return wanted === 0 ? (second ? 1 : null) : (first ? 0 : null);
    }
    if (first) return 0;
    return second ? 1 : null;
}

/**
 * 回合行動排序：先比優先度，再比速度（戲法空間反轉），
 * 同值時用行動格序穩定排序，讓實驗室可以重播。
 */
export function turnOrder(actions, options = {}) {
    const trickRoom = !!options.trickRoom;
    return [...(actions || [])].sort((a, b) => {
        const priorityA = Number(a.priority) || 0;
        const priorityB = Number(b.priority) || 0;
        if (priorityA !== priorityB) return priorityB - priorityA;

        const speedA = Number(a.speed) || 0;
        const speedB = Number(b.speed) || 0;
        if (speedA !== speedB) {
            return trickRoom ? speedA - speedB : speedB - speedA;
        }
        return (Number(a.slot) || 0) - (Number(b.slot) || 0);
    });
}

/** 讓「我方 / 敵方」的隊伍快照可以安全讀取出戰格 */
export function activePokemon(party, actives, slot) {
    const index = actives ? actives[slot] : null;
    if (index === null || index === undefined) return null;
    return (party || [])[index] || null;
}

/**
 * 驗證手動換人的目標。
 * 回傳 { ok: true } 或 { ok: false, reason: 'missing' | 'fainted' | 'active' }。
 */
export function validateSwitchTarget(party, actives, partyIndex) {
    const index = Number(partyIndex);
    if (!Number.isInteger(index)) return { ok: false, reason: 'missing' };
    const pokemon = (party || [])[index];
    if (!pokemon) return { ok: false, reason: 'missing' };
    const alive = typeof pokemon.isAlive === 'function'
        ? pokemon.isAlive()
        : pokemon.currHp > 0;
    if (!alive) return { ok: false, reason: 'fainted' };
    if ((actives || []).includes(index)) return { ok: false, reason: 'active' };
    return { ok: true };
}

export const DOUBLE_FORMAT = 'double';
export const DOUBLE_ALLY_FORMAT = 'double_ally';

function isAlivePokemon(pokemon) {
    return !!pokemon && (typeof pokemon.isAlive === 'function' ? pokemon.isAlive() : Number(pokemon.currHp) > 0);
}

/**
 * 雙打搭檔戰首發：主角與 AI 隊友各派自己的首位（isLead 優先），
 * 其中一方沒有可出戰寶可夢時，才由另一方的下一隻補位。
 */
export function pickDoubleAllyStarters(party) {
    const alive = (party || []).filter(isAlivePokemon);
    const playerList = alive.filter((pokemon) => !pokemon.isAllyTeammate);
    const allyList = alive.filter((pokemon) => pokemon.isAllyTeammate);
    const pickLead = (list) => list.find((pokemon) => pokemon.isLead === true) || list[0] || null;
    let slot0 = pickLead(playerList);
    let slot1 = pickLead(allyList);
    if (!slot0) {
        slot0 = slot1;
        slot1 = null;
    }
    if (!slot1) {
        slot1 = alive.find((pokemon) => pokemon !== slot0) || null;
    }
    return [slot0, slot1];
}
