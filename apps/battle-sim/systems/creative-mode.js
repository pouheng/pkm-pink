// @ts-check
/**
 * =============================================
 * CREATIVE MODE - 創造模式核心
 * =============================================
 *
 * 提供一個可選的全域編輯層，讓使用者在不破壞原始資料的前提下：
 *  1. 覆蓋既有寶可夢的種族值 / 屬性 / 特性
 *  2. 覆蓋既有招式的屬性 / 分類 / 威力 / 命中 / PP
 *  3. 新增自訂寶可夢與自訂招式
 *  4. 依「暱稱」套用另一套種族值與特性（特殊型態還原）
 *  5. 將以上設定匯出 / 匯入為單一 JSON 擴充包
 *
 * 設計原則（Brownfield）：
 *  - 預設關閉，關閉時引擎行為與原專案 100% 相同
 *  - 不改動 pokedex-data.js / moves-data.js 原始檔
 *  - 透過執行期覆蓋全域 POKEDEX / MOVES，讓既有查詢函式自然生效
 *  - 原始資料快照保存在記憶體，關閉或重置時可完整還原
 */

const STORAGE_KEY = 'pkm-creative-mode-v1';
const PACK_FORMAT = 'pkm-creative-pack';
const PACK_VERSION = 1;
const DEFAULT_SEED_VERSION = 4;
const RED_PIKACHU_NICKNAME = '赤紅的皮卡丘';

export const STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

export const STAT_LABELS = {
    hp: 'HP',
    atk: '攻擊',
    def: '防禦',
    spa: '特攻',
    spd: '特防',
    spe: '速度'
};

export const MOVE_CATEGORIES = ['Physical', 'Special', 'Status'];

export const POKEMON_TYPES = [
    'Normal', 'Fire', 'Water', 'Electric', 'Grass', 'Ice',
    'Fighting', 'Poison', 'Ground', 'Flying', 'Psychic', 'Bug',
    'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy'
];

// ============================================
// 預設資料包（創造模式首次開啟時自動載入）
// ============================================
export const DEFAULT_CREATIVE_DATA = {
    species: {
        // 烈咬陸鯊雙 Mega 分配（創造模式限定；官方原版數值不受影響）
        garchompmega: {
            baseStats: { hp: 108, atk: 165, def: 115, spa: 105, spd: 95, spe: 112 }
        },
        garchompmegaz: {
            baseStats: { hp: 108, atk: 165, def: 105, spa: 90, spd: 100, spe: 132 }
        }
    },
    customMoves: {
        bouncybubble: {
            num: 0,
            name: '活活氣泡',
            type: 'Water',
            category: 'Special',
            basePower: 90,
            accuracy: 100,
            pp: 15,
            priority: 0,
            target: 'normal',
            flags: { protect: 1, mirror: 1, metronome: 1, heal: 1 },
            drain: [50, 100],
            description: '攻擊目標造成傷害，自身的ＨＰ恢復「造成的傷害×50%」。'
        },
        buzzybuzz: {
            num: 0,
            name: '麻麻電擊',
            type: 'Electric',
            category: 'Special',
            basePower: 90,
            accuracy: 100,
            pp: 15,
            priority: 0,
            target: 'normal',
            flags: { protect: 1, mirror: 1, metronome: 1 },
            secondary: { chance: 100, status: 'par' },
            description: '麻麻電擊有100%的機率使目標陷入麻痺狀態。'
        },
        rainbownebulanova: {
            num: 0,
            name: '虹光星海大爆發',
            type: 'Normal',
            category: 'Special',
            basePower: 195,
            accuracy: true,
            pp: 5,
            priority: 0,
            target: 'normal',
            flags: { protect: 1, mirror: 1, metronome: 1 },
            isZ: '羈絆圍巾',
            zBaseMove: 'lastresort',
            self: { boosts: { def: 1, spd: 1, spe: 1 } },
            description: 'Z 招式（羈絆圍巾）。必中。招式發動後，自己的防禦、特防與速度各提升 1 級（羈絆防護）。'
        },
        pikapapow: {
            num: 732,
            name: '皮卡皮卡必殺擊',
            type: 'Electric',
            category: 'Special',
            basePower: 120,
            accuracy: true,
            pp: 10,
            priority: 0,
            target: 'normal',
            flags: { protect: 1, mirror: 1 },
            description: '搭檔皮卡丘的專屬招式。必中，威力 120。'
        }
    },
    nicknameOverrides: {
        '搭檔伊布': {
            nickname: '搭檔伊布',
            species: 'eevee',
            baseStats: { hp: 65, atk: 75, def: 70, spa: 65, spd: 85, spe: 75 },
            item: '羈絆圍巾',
            mechanic: 'zmove',
            moves: ['bouncybubble', 'buzzybuzz', 'lastresort'],
            note: 'Let\'s Go 搭檔伊布（攜帶伊布Z，珍藏可昇華為九彩昇華齊聚頂）'
        },
        [RED_PIKACHU_NICKNAME]: {
            nickname: RED_PIKACHU_NICKNAME,
            species: 'pikachu',
            baseStats: { hp: 45, atk: 80, def: 50, spa: 75, spd: 60, spe: 120 },
            ability: 'Lightning Rod',
            item: 'Light Ball',
            moves: ['Zippy Zap', 'Splishy Splash', 'Floaty Fall', 'Pika Papow'],
            overrideMoves: true,
            note: '創造模式限定：赤紅的搭檔皮卡丘（Let\'s Go 種族值 + 電氣球 + 專屬招式；對戰赤紅時自動套用）'
        }
    }
};

// ============================================
// 內部工具
// ============================================

function clone(obj) {
    return obj === undefined ? obj : JSON.parse(JSON.stringify(obj));
}

function normalizeId(name) {
    return String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function normalizeNickname(nickname) {
    return String(nickname || '').trim().toLowerCase();
}

function normalizeBaseStats(raw) {
    return Object.assign(
        { hp: 50, atk: 50, def: 50, spa: 50, spd: 50, spe: 50 },
        clone(raw || {})
    );
}

function normalizeSpeciesEntry(raw) {
    if (!raw || !raw.name) return null;
    const entry = {
        num: raw.num || 0,
        name: String(raw.name),
        types: Array.isArray(raw.types) && raw.types.length ? raw.types.slice(0, 2) : ['Normal'],
        baseStats: normalizeBaseStats(raw.baseStats),
        abilities: clone(raw.abilities && typeof raw.abilities === 'object' ? raw.abilities : { 0: 'Overgrow' })
    };
    if (raw.sprite) entry.sprite = String(raw.sprite);
    if (raw.backSprite) entry.backSprite = String(raw.backSprite);
    if (raw.icon) entry.icon = String(raw.icon);
    if (raw.cry) entry.cry = String(raw.cry);
    if (raw.note) entry.note = String(raw.note);
    if (Array.isArray(raw.moves)) {
        const list = raw.moves.map((m) => String(m || '').trim()).filter(Boolean);
        if (list.length) entry.moves = list;
    }
    return entry;
}

function getPokedex() {
    if (typeof globalThis !== 'undefined' && globalThis.POKEDEX) return globalThis.POKEDEX;
    if (typeof window !== 'undefined' && window.POKEDEX) return window.POKEDEX;
    return null;
}

function getMoves() {
    if (typeof globalThis !== 'undefined' && globalThis.MOVES) return globalThis.MOVES;
    if (typeof window !== 'undefined' && window.MOVES) return window.MOVES;
    return null;
}

function hasStorage() {
    try {
        return typeof localStorage !== 'undefined' && localStorage !== null;
    } catch (e) {
        return false;
    }
}

// ============================================
// 狀態
// ============================================

const state = {
    enabled: false,
    defaultSeedVersion: 0,
    species: {},          // id -> { name?, types?, baseStats?, abilities? }
    moves: {},            // id -> { name?, type?, category?, basePower?, accuracy?, pp? }
    customSpecies: {},    // id -> 完整 POKEDEX 條目
    customMoves: {},      // id -> 完整 MOVES 條目
    nicknameOverrides: {} // 暱稱(小寫) -> { nickname, species?, types?, baseStats?, ability?, note? }
};

// 原始資料快照（僅存在於記憶體）
const originals = {
    species: {},
    moves: {}
};

const listeners = [];

function emitChange() {
    const detail = { enabled: state.enabled };
    for (const cb of listeners) {
        try {
            cb(detail);
        } catch (e) {
            console.warn('[CREATIVE] listener error:', e);
        }
    }
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
        try {
            window.dispatchEvent(new CustomEvent('creative-mode-change', { detail }));
        } catch (e) {
            // 忽略：非瀏覽器環境
        }
    }
}

// ============================================
// 執行期覆蓋 / 還原
// ============================================

function snapshotSpecies(id) {
    if (Object.prototype.hasOwnProperty.call(originals.species, id)) return;
    const dex = getPokedex();
    originals.species[id] = (dex && dex[id]) ? clone(dex[id]) : null;
}

function snapshotMove(id) {
    if (Object.prototype.hasOwnProperty.call(originals.moves, id)) return;
    const moves = getMoves();
    originals.moves[id] = (moves && moves[id]) ? clone(moves[id]) : null;
}

function applySpeciesOverride(id) {
    const dex = getPokedex();
    const override = state.species[id];
    if (!dex || !dex[id] || !override) return false;

    snapshotSpecies(id);
    const base = originals.species[id] || dex[id];
    const next = clone(base);

    if (override.name) next.name = override.name;
    if (Array.isArray(override.types) && override.types.length) next.types = clone(override.types);
    if (override.baseStats) next.baseStats = Object.assign({}, base.baseStats, clone(override.baseStats));
    if (override.abilities) next.abilities = Object.assign({}, base.abilities, clone(override.abilities));

    dex[id] = next;
    return true;
}

function applyCustomSpecies(id) {
    const dex = getPokedex();
    const entry = state.customSpecies[id];
    if (!dex || !entry) return false;

    snapshotSpecies(id);
    dex[id] = clone(entry);
    return true;
}

function restoreSpecies(id) {
    const dex = getPokedex();
    if (!dex || !Object.prototype.hasOwnProperty.call(originals.species, id)) return;
    const snapshot = originals.species[id];
    if (snapshot === null) delete dex[id];
    else dex[id] = snapshot;
    delete originals.species[id];
}

function applyMoveOverride(id) {
    const moves = getMoves();
    const override = state.moves[id];
    if (!moves || !moves[id] || !override) return false;

    snapshotMove(id);
    const next = Object.assign({}, moves[id]);
    for (const key of Object.keys(override)) {
        if (override[key] === undefined || override[key] === null) continue;
        next[key] = clone(override[key]);
    }
    moves[id] = next;
    return true;
}

function applyCustomMove(id) {
    const moves = getMoves();
    const entry = state.customMoves[id];
    if (!moves || !entry) return false;

    snapshotMove(id);
    moves[id] = clone(entry);
    return true;
}

function restoreMove(id) {
    const moves = getMoves();
    if (!moves || !Object.prototype.hasOwnProperty.call(originals.moves, id)) return;
    const snapshot = originals.moves[id];
    if (snapshot === null) delete moves[id];
    else moves[id] = snapshot;
    delete originals.moves[id];
}

/**
 * 將目前所有設定套用到全域 POKEDEX / MOVES。
 */
function applyAll() {
    for (const id of Object.keys(state.customSpecies)) applyCustomSpecies(id);
    for (const id of Object.keys(state.species)) applySpeciesOverride(id);
    for (const id of Object.keys(state.customMoves)) applyCustomMove(id);
    for (const id of Object.keys(state.moves)) applyMoveOverride(id);
}

/**
 * 還原所有執行期覆蓋，回到原始資料。
 */
function restoreAll() {
    for (const id of Object.keys(originals.species)) restoreSpecies(id);
    for (const id of Object.keys(originals.moves)) restoreMove(id);
}

// ============================================
// 持久化
// ============================================

function serialize() {
    return {
        enabled: state.enabled,
        defaultSeedVersion: state.defaultSeedVersion,
        species: clone(state.species),
        moves: clone(state.moves),
        customSpecies: clone(state.customSpecies),
        customMoves: clone(state.customMoves),
        nicknameOverrides: clone(state.nicknameOverrides)
    };
}

function loadFromStorage() {
    if (!hasStorage()) return;
    let raw = null;
    try {
        raw = localStorage.getItem(STORAGE_KEY);
    } catch (e) {
        console.warn('[CREATIVE] localStorage 讀取失敗:', e);
        return;
    }
    if (!raw) {
        seedDefaults();
        return;
    }
    try {
        const parsed = JSON.parse(raw);
        state.enabled = !!parsed.enabled;
        state.defaultSeedVersion = Number(parsed.defaultSeedVersion) || 1;
        state.species = parsed.species || {};
        state.moves = parsed.moves || {};
        state.customSpecies = parsed.customSpecies || {};
        state.customMoves = parsed.customMoves || {};
        state.nicknameOverrides = parsed.nicknameOverrides || {};
        if (!Object.keys(state.customMoves).length && !Object.keys(state.nicknameOverrides).length) {
            seedDefaults();
        } else if (state.defaultSeedVersion < DEFAULT_SEED_VERSION) {
            mergeMissingDefaults();
            saveToStorage();
        }
    } catch (e) {
        console.warn('[CREATIVE] 存檔解析失敗，已忽略:', e);
    }
}

/**
 * 將預設資料包（搭檔伊布、赤紅的皮卡丘）併入目前設定。
 */
function seedDefaults() {
    state.species = Object.assign({}, state.species, clone(DEFAULT_CREATIVE_DATA.species || {}));
    state.customMoves = Object.assign({}, state.customMoves, clone(DEFAULT_CREATIVE_DATA.customMoves));
    state.nicknameOverrides = Object.assign({}, state.nicknameOverrides, clone(DEFAULT_CREATIVE_DATA.nicknameOverrides));
    state.defaultSeedVersion = DEFAULT_SEED_VERSION;
}

/**
 * 舊存檔升級：只補上尚未存在的預設項目，不覆蓋玩家已修改的設定。
 */
function mergeMissingDefaults() {
    for (const id of Object.keys(DEFAULT_CREATIVE_DATA.species || {})) {
        if (!Object.prototype.hasOwnProperty.call(state.species, id)) {
            state.species[id] = clone(DEFAULT_CREATIVE_DATA.species[id]);
        }
    }
    for (const id of Object.keys(DEFAULT_CREATIVE_DATA.customMoves)) {
        if (!Object.prototype.hasOwnProperty.call(state.customMoves, id)) {
            state.customMoves[id] = clone(DEFAULT_CREATIVE_DATA.customMoves[id]);
        }
    }
    for (const key of Object.keys(DEFAULT_CREATIVE_DATA.nicknameOverrides)) {
        const normalized = normalizeNickname(key);
        if (!Object.prototype.hasOwnProperty.call(state.nicknameOverrides, normalized)) {
            state.nicknameOverrides[normalized] = clone(DEFAULT_CREATIVE_DATA.nicknameOverrides[key]);
        }
    }
    if (state.customMoves.pikapapow && state.customMoves.pikapapow.name === '皮卡皮卡必殺') {
        state.customMoves.pikapapow.name = '皮卡皮卡必殺擊';
    }
    state.defaultSeedVersion = DEFAULT_SEED_VERSION;
}

function saveToStorage() {
    if (!hasStorage()) return;
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(serialize()));
    } catch (e) {
        console.warn('[CREATIVE] localStorage 寫入失敗:', e);
    }
}

// ============================================
// 暱稱覆蓋
// ============================================

function normalizeNicknameEntry(raw, fallbackSpecies) {
    if (!raw || !raw.nickname) return null;
    const out = { nickname: String(raw.nickname) };
    const species = raw.species || raw.speciesId || fallbackSpecies;
    if (species) out.species = String(species);
    const stats = raw.baseStats || raw.customStats;
    if (stats) out.baseStats = clone(stats);
    if (Array.isArray(raw.types) && raw.types.length) out.types = clone(raw.types);
    const ability = raw.ability || raw.customAbility;
    if (ability) out.ability = ability;
    if (raw.item) out.item = String(raw.item);
    if (raw.mechanic) out.mechanic = String(raw.mechanic);
    if (raw.overrideMoves === true) out.overrideMoves = true;
    const moves = raw.moves || raw.customMoves;
    if (Array.isArray(moves)) {
        const list = moves.map((move) => String(move || '').trim()).filter(Boolean).slice(0, 4);
        if (list.length) out.moves = list;
    }
    if (raw.note) out.note = raw.note;
    return out;
}

// ============================================
// 公開 API
// ============================================

const CreativeMode = {
    STORAGE_KEY,
    PACK_FORMAT,
    PACK_VERSION,

    // ---- 開關 ----
    isEnabled() {
        return state.enabled;
    },

    enable() {
        if (state.enabled) return;
        state.enabled = true;
        applyAll();
        saveToStorage();
        emitChange();
    },

    disable() {
        if (!state.enabled) return;
        state.enabled = false;
        restoreAll();
        saveToStorage();
        emitChange();
    },

    toggle() {
        if (state.enabled) this.disable();
        else this.enable();
    },

    /**
     * 若目前已開啟，重新套用所有覆蓋（用於資料來源稍後才載入的情境）
     */
    applyNow() {
        if (state.enabled) applyAll();
        return state.enabled;
    },

    onChange(cb) {
        if (typeof cb === 'function') listeners.push(cb);
    },

    // ---- 查詢 ----
    getSpecies(id) {
        const dex = getPokedex();
        if (!dex) return null;
        const key = normalizeId(id);
        return dex[key] || null;
    },

    getMove(id) {
        const moves = getMoves();
        if (!moves) return null;
        const key = normalizeId(id);
        return moves[key] || null;
    },

    listSpeciesIds() {
        const dex = getPokedex();
        return dex ? Object.keys(dex).sort() : [];
    },

    listMoveIds() {
        const moves = getMoves();
        return moves ? Object.keys(moves).sort() : [];
    },

    hasSpeciesOverride(id) {
        return !!state.species[normalizeId(id)];
    },

    hasMoveOverride(id) {
        return !!state.moves[normalizeId(id)];
    },

    getSpeciesOverride(id) {
        return state.species[normalizeId(id)] || null;
    },

    getMoveOverride(id) {
        return state.moves[normalizeId(id)] || null;
    },

    // ---- 種族值編輯 ----
    setSpeciesOverride(id, patch) {
        const key = normalizeId(id);
        if (!key || !patch) return false;
        const current = state.species[key] || {};
        const next = Object.assign({}, current);

        if (patch.name !== undefined) next.name = patch.name;
        if (Array.isArray(patch.types)) next.types = clone(patch.types);
        if (patch.baseStats) next.baseStats = Object.assign({}, current.baseStats || {}, clone(patch.baseStats));
        if (patch.abilities) next.abilities = Object.assign({}, current.abilities || {}, clone(patch.abilities));

        state.species[key] = next;
        if (state.enabled) applySpeciesOverride(key);
        saveToStorage();
        emitChange();
        return true;
    },

    clearSpeciesOverride(id) {
        const key = normalizeId(id);
        if (!state.species[key]) return false;
        delete state.species[key];
        if (state.enabled) restoreSpecies(key);
        saveToStorage();
        emitChange();
        return true;
    },

    // ---- 招式編輯 ----
    setMoveOverride(id, patch) {
        const key = normalizeId(id);
        if (!key || !patch) return false;
        const current = state.moves[key] || {};
        const next = Object.assign({}, current, clone(patch));
        state.moves[key] = next;
        if (state.enabled) applyMoveOverride(key);
        saveToStorage();
        emitChange();
        return true;
    },

    clearMoveOverride(id) {
        const key = normalizeId(id);
        if (!state.moves[key]) return false;
        delete state.moves[key];
        if (state.enabled) restoreMove(key);
        saveToStorage();
        emitChange();
        return true;
    },

    // ---- 新增寶可夢 ----
    addCustomSpecies(entry) {
        if (!entry || !entry.name) return false;
        const id = normalizeId(entry.id || entry.name);
        if (!id) return false;
        const normalized = normalizeSpeciesEntry(entry);
        if (!normalized) return false;

        // 先清除此基礎形態所有既有的形態條目
        for (const key of Object.keys(state.customSpecies)) {
            if (key !== id && state.customSpecies[key] && state.customSpecies[key]._formOf === id) {
                delete state.customSpecies[key];
                if (state.enabled) restoreSpecies(key);
            }
        }

        state.customSpecies[id] = normalized;

        // 形態：每一個都獨立註冊為 POKEDEX 條目（key = baseId + formId）
        const forms = Array.isArray(entry.forms) ? entry.forms : [];
        for (const form of forms) {
            const fid = normalizeId(form.id || form.name);
            if (!fid) continue;
            const formEntry = clone(normalized);
            formEntry.name = String(form.name || (normalized.name + '-' + fid));
            if (Array.isArray(form.types) && form.types.length) formEntry.types = form.types.slice(0, 2);
            if (form.baseStats) formEntry.baseStats = normalizeBaseStats(form.baseStats);
            if (form.abilities) formEntry.abilities = clone(form.abilities);
            if (form.sprite) formEntry.sprite = String(form.sprite);
            if (form.backSprite) formEntry.backSprite = String(form.backSprite);
            if (form.icon) formEntry.icon = String(form.icon);
            if (form.cry) formEntry.cry = String(form.cry);
            if (Array.isArray(form.moves)) {
                const list = form.moves.map((m) => String(m || '').trim()).filter(Boolean);
                if (list.length) formEntry.moves = list;
            }
            if (form.note) formEntry.note = String(form.note);
            formEntry._formOf = id;
            state.customSpecies[id + fid] = formEntry;
            if (state.enabled) applyCustomSpecies(id + fid);
        }

        if (state.enabled) applyCustomSpecies(id);
        saveToStorage();
        emitChange();
        return true;
    },

    removeCustomSpecies(id) {
        const key = normalizeId(id);
        if (!state.customSpecies[key]) return false;
        const baseOf = state.customSpecies[key]._formOf || key;
        const ids = Object.keys(state.customSpecies).filter(
            (k) => k === baseOf || (state.customSpecies[k] && state.customSpecies[k]._formOf === baseOf)
        );
        for (const k of ids) {
            delete state.customSpecies[k];
            if (state.enabled) restoreSpecies(k);
        }
        saveToStorage();
        emitChange();
        return true;
    },

    isCustomSpecies(id) {
        return !!state.customSpecies[normalizeId(id)];
    },

    /**
     * 列出所有自訂物種（含形態），每筆為 { id, entry } 的副本。
     * 供 UI 列表使用；呼叫端不得修改回傳物件。
     */
    listCustomSpecies() {
        return Object.keys(state.customSpecies).map((id) => ({
            id,
            entry: clone(state.customSpecies[id])
        }));
    },

    /**
     * 依「物種 id」或「顯示名稱」找出對應的自訂寶可夢 id（含形態）。
     * 戰鬥時寶可夢可能以英文 id 或中文名建構，兩種都試著對上。
     * @param {string} nameOrId
     * @returns {string|null}
     */
    findCustomSpeciesId(nameOrId) {
        const raw = String(nameOrId || '').trim().toLowerCase();
        if (!raw) return null;
        if (state.customSpecies[raw]) return raw;
        const rawNorm = raw.replace(/[^a-z0-9-]/g, '');
        for (const id of Object.keys(state.customSpecies)) {
            const e = state.customSpecies[id];
            if (!e) continue;
            const n = String(e.name || '').trim().toLowerCase();
            if (n === raw) return id;
            if (rawNorm && n.replace(/[^a-z0-9-]/g, '') === rawNorm) return id;
            if (normalizeId(e.name) && !rawNorm && normalizeId(e.name) === raw) return id;
        }
        return null;
    },

    /**
     * 取得自訂寶可夢的圖像 / 叫聲素材（供引擎與 UI 使用）。
     * @param {string} nameOrId
     * @returns {{id: string, sprite: string|null, backSprite: string|null, icon: string|null, cry: string|null}|null}
     */
    getSpeciesMedia(nameOrId) {
        const id = this.findCustomSpeciesId(nameOrId);
        if (!id) return null;
        const e = state.customSpecies[id];
        return {
            id,
            sprite: e.sprite || null,
            backSprite: e.backSprite || null,
            icon: e.icon || null,
            cry: e.cry || null
        };
    },

    /**
     * 讀取端唯一入口：物種媒體素材（前端精靈圖 / 背面 / 圖標 / 叫聲）。
     * 非自訂物種回傳 null，呼叫端據此回退到官方素材。
     * @param {string} nameOrId
     */
    resolveMedia(nameOrId) {
        return this.getSpeciesMedia(nameOrId);
    },

    /**
     * 依「Z 結晶道具 + 基底招式」解析自訂 Z 招式。
     * 讓 mechanics/z-moves.js 不必再讀取私有 state。
     * @param {{id?: string, name?: string}} baseMoveObj
     * @param {string} itemName
     * @returns {{name: string, id: string, type: string, power: number, isExclusive: boolean, custom: boolean, cn: string}|null}
     */
    resolveCustomZMove(baseMoveObj, itemName) {
        if (!state.enabled) return null;
        const itemRaw = String(itemName || '').trim().toLowerCase();
        const itemNorm = itemRaw.replace(/[^a-z0-9]/g, '');
        const baseRaw = String((baseMoveObj && (baseMoveObj.id || baseMoveObj.name)) || '').trim().toLowerCase();
        const baseNorm = baseRaw.replace(/[^a-z0-9]/g, '');
        if (!baseRaw) return null;

        for (const id of Object.keys(state.customMoves)) {
            const m = state.customMoves[id];
            if (!m || !m.isZ) continue;
            const zBaseRaw = String(m.zBaseMove || '').trim().toLowerCase();
            const zBaseNorm = zBaseRaw.replace(/[^a-z0-9]/g, '');
            if (!(zBaseRaw === baseRaw || (zBaseNorm && zBaseNorm === baseNorm))) continue;
            const zItemRaw = String(m.isZ || '').trim().toLowerCase();
            const zItemNorm = zItemRaw.replace(/[^a-z0-9]/g, '');
            if (zItemRaw === itemRaw || (zItemNorm && zItemNorm === itemNorm)) {
                return {
                    name: m.name,
                    id,
                    type: m.type || 'Normal',
                    power: m.basePower || 0,
                    isExclusive: true,
                    custom: true,
                    cn: m.name
                };
            }
        }
        return null;
    },

    /**
     * 依「屬性 + 物種」解析自訂極巨化招式。
     * 讓 mechanics/dynamax.js 不必再讀取私有 state。
     * @param {string} moveType
     * @param {string} speciesName
     * @returns {{name: string, id: string, type: string, power: number, isGMax: boolean, custom: boolean, cn: string}|null}
     */
    resolveCustomMaxMove(moveType, speciesName) {
        if (!state.enabled) return null;
        const speciesRaw = String(speciesName || '').trim().toLowerCase();
        const speciesNorm = speciesRaw.replace(/[^a-z0-9]/g, '');

        for (const id of Object.keys(state.customMoves)) {
            const m = state.customMoves[id];
            if (!m || !m.isMax) continue;
            if ((m.type || 'Normal') !== moveType) continue;
            if (typeof m.isMax === 'string') {
                const targetRaw = String(m.isMax).trim().toLowerCase();
                const targetNorm = targetRaw.replace(/[^a-z0-9]/g, '');
                if (!(targetRaw === speciesRaw || (targetNorm && targetNorm === speciesNorm))) continue;
            }
            return {
                name: m.name,
                id,
                type: moveType,
                power: m.basePower || 130,
                isGMax: typeof m.isMax === 'string',
                custom: true,
                cn: m.name
            };
        }
        return null;
    },

    // ---- 新增招式 ----
    addCustomMove(entry) {
        if (!entry || !entry.name) return false;
        const id = normalizeId(entry.id || entry.name);
        if (!id) return false;
        const normalized = {
            num: entry.num || 0,
            name: entry.name,
            type: entry.type || 'Normal',
            category: MOVE_CATEGORIES.indexOf(entry.category) >= 0 ? entry.category : 'Physical',
            basePower: Number(entry.basePower) || 0,
            accuracy: entry.accuracy === true ? true : (Number(entry.accuracy) || 100),
            pp: Number(entry.pp) || 10,
            priority: Number(entry.priority) || 0,
            target: entry.target || 'normal',
            flags: (entry.flags && typeof entry.flags === 'object') ? clone(entry.flags) : { protect: 1, mirror: 1, metronome: 1 }
        };
        if (Array.isArray(entry.drain) && entry.drain.length >= 2) {
            normalized.drain = [Number(entry.drain[0]) || 0, Number(entry.drain[1]) || 1];
            normalized.flags.heal = 1;
        }
        if (Array.isArray(entry.recoil) && entry.recoil.length >= 2) {
            normalized.recoil = [Number(entry.recoil[0]) || 0, Number(entry.recoil[1]) || 1];
        }
        if (entry.secondary && typeof entry.secondary === 'object') {
            normalized.secondary = clone(entry.secondary);
        }
        if (entry.boosts && typeof entry.boosts === 'object') {
            normalized.boosts = clone(entry.boosts);
        }
        if (entry.self && typeof entry.self === 'object') {
            normalized.self = clone(entry.self);
        }
        if (entry.isZ) normalized.isZ = String(entry.isZ);
        if (entry.zBaseMove) normalized.zBaseMove = String(entry.zBaseMove);
        if (entry.isMax !== undefined && entry.isMax !== null) normalized.isMax = entry.isMax;
        if (entry.description) normalized.description = String(entry.description);
        state.customMoves[id] = normalized;
        if (state.enabled) applyCustomMove(id);
        saveToStorage();
        emitChange();
        return true;
    },

    removeCustomMove(id) {
        const key = normalizeId(id);
        if (!state.customMoves[key]) return false;
        delete state.customMoves[key];
        if (state.enabled) restoreMove(key);
        saveToStorage();
        emitChange();
        return true;
    },

    isCustomMove(id) {
        return !!state.customMoves[normalizeId(id)];
    },

    /**
     * 列出所有自訂招式，每筆為 { id, entry } 的副本。
     * 供 UI 列表使用；呼叫端不得修改回傳物件。
     */
    listCustomMoves() {
        return Object.keys(state.customMoves).map((id) => ({
            id,
            entry: clone(state.customMoves[id])
        }));
    },

    // ---- 暱稱覆蓋 ----
    /**
     * 依暱稱解析覆蓋設定（供引擎於建立寶可夢時呼叫）
     * @param {string} nickname
     * @returns {object|null}
     */
    resolveNickname(nickname) {
        if (!state.enabled || !nickname) return null;
        return state.nicknameOverrides[normalizeNickname(nickname)] || null;
    },

    setNicknameOverride(nickname, data) {
        if (!nickname) return false;
        const key = normalizeNickname(nickname);
        const entry = normalizeNicknameEntry(Object.assign({}, data, { nickname: String(nickname) }));
        if (!entry) return false;
        state.nicknameOverrides[key] = entry;
        saveToStorage();
        emitChange();
        return true;
    },

    removeNicknameOverride(nickname) {
        const key = normalizeNickname(nickname);
        if (!state.nicknameOverrides[key]) return false;
        delete state.nicknameOverrides[key];
        saveToStorage();
        emitChange();
        return true;
    },

    getNicknameOverrides() {
        return clone(state.nicknameOverrides);
    },

    // ---- BST ----
    calcBST(baseStats) {
        if (!baseStats) return 0;
        return STAT_KEYS.reduce((sum, key) => sum + (Number(baseStats[key]) || 0), 0);
    },

    // ---- 匯出 / 匯入 ----
    exportPack() {
        return {
            format: PACK_FORMAT,
            version: PACK_VERSION,
            exportedAt: new Date().toISOString(),
            data: clone({
                species: state.species,
                moves: state.moves,
                customSpecies: state.customSpecies,
                customMoves: state.customMoves,
                nicknameOverrides: state.nicknameOverrides
            })
        };
    },

    /**
     * 匯入擴充包（接受本模組格式，或使用者提供的簡易格式）
     * @param {string|object} input
     * @returns {{ok: boolean, error?: string, summary?: object}}
     */
    importPack(input) {
        let parsed = input;
        try {
            if (typeof input === 'string') parsed = JSON.parse(input);
        } catch (e) {
            return { ok: false, error: 'JSON 解析失敗: ' + e.message };
        }
        if (!parsed || typeof parsed !== 'object') {
            return { ok: false, error: '擴充包格式無效' };
        }

        const data = parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;

        const nextSpecies = Object.assign({}, state.species, data.species || {});
        const nextMoves = Object.assign({}, state.moves, data.moves || {});
        const nextCustomSpecies = Object.assign({}, state.customSpecies, data.customSpecies || {});
        const nextCustomMoves = Object.assign({}, state.customMoves, data.customMoves || {});

        // 暱稱覆蓋：支援物件 map、陣列，以及使用者範例的「物種包」格式
        const nextNicknames = Object.assign({}, state.nicknameOverrides);
        const rawNick = data.nicknameOverrides;
        const topFallback = data.defaultName || data.species || data.speciesId || null;

        if (Array.isArray(parsed) || Array.isArray(data)) {
            // 物種包陣列：[{ speciesId, defaultName, nicknameOverrides: [...] }, ...]
            const packs = Array.isArray(parsed) ? parsed : data;
            for (const item of packs) {
                if (!item || typeof item !== 'object') continue;
                const fallback = item.defaultName || item.species || item.speciesId || null;
                if (Array.isArray(item.nicknameOverrides)) {
                    for (const n of item.nicknameOverrides) {
                        const entry = normalizeNicknameEntry(n, fallback);
                        if (entry) nextNicknames[normalizeNickname(entry.nickname)] = entry;
                    }
                }
            }
        } else if (Array.isArray(rawNick)) {
            for (const item of rawNick) {
                const entry = normalizeNicknameEntry(item, topFallback);
                if (entry) nextNicknames[normalizeNickname(entry.nickname)] = entry;
            }
        } else if (rawNick && typeof rawNick === 'object') {
            for (const key of Object.keys(rawNick)) {
                const entry = normalizeNicknameEntry(rawNick[key], rawNick[key].species || topFallback);
                if (entry) nextNicknames[normalizeNickname(entry.nickname || key)] = entry;
            }
        }

        state.species = nextSpecies;
        state.moves = nextMoves;
        state.customSpecies = nextCustomSpecies;
        state.customMoves = nextCustomMoves;
        state.nicknameOverrides = nextNicknames;

        if (state.enabled) applyAll();
        saveToStorage();
        emitChange();

        return {
            ok: true,
            summary: {
                species: Object.keys(nextSpecies).length,
                moves: Object.keys(nextMoves).length,
                customSpecies: Object.keys(nextCustomSpecies).length,
                customMoves: Object.keys(nextCustomMoves).length,
                nicknameOverrides: Object.keys(nextNicknames).length
            }
        };
    },

    /**
     * 匯出成使用者範例中的「物種 + 暱稱覆蓋」格式，方便分享。
     */
    exportSpeciesWithNicknames() {
        const result = [];
        for (const key of Object.keys(state.nicknameOverrides)) {
            const entry = state.nicknameOverrides[key];
            const speciesId = entry.species;
            if (!speciesId) continue;
            const species = this.getSpecies(speciesId);
            if (!species) continue;
            result.push({
                speciesId: species.num || 0,
                defaultName: species.name,
                baseStats: clone(species.baseStats),
                nicknameOverrides: [
                    {
                        nickname: entry.nickname,
                        customStats: clone(entry.baseStats || species.baseStats),
                        customAbility: entry.ability || undefined,
                        customMoves: Array.isArray(entry.moves) && entry.moves.length ? clone(entry.moves) : undefined,
                        overrideMoves: entry.overrideMoves === true ? true : undefined,
                        note: entry.note || undefined
                    }
                ]
            });
        }
        return result;
    },

    // ---- 重置 ----
    loadDefaults() {
        seedDefaults();
        if (state.enabled) applyAll();
        saveToStorage();
        emitChange();
        return true;
    },

    resetAll() {
        restoreAll();
        state.species = {};
        state.moves = {};
        state.customSpecies = {};
        state.customMoves = {};
        state.nicknameOverrides = {};
        state.defaultSeedVersion = 0;
        saveToStorage();
        emitChange();
    }
};

// ============================================
// 初始化
// ============================================

loadFromStorage();
if (state.enabled) {
    applyAll();
}

// 跨頁 / 跨 iframe 同步：同一來源（origin）下其他頁面修改設定時即時重套用
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('storage', (event) => {
        if (event.key !== STORAGE_KEY) return;
        loadFromStorage();
        restoreAll();
        if (state.enabled) applyAll();
        emitChange();
    });
}

if (typeof window !== 'undefined') {
    window.CreativeMode = CreativeMode;
}
if (typeof globalThis !== 'undefined') {
    globalThis.CreativeMode = CreativeMode;
}

export default CreativeMode;
