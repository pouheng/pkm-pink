/**
 * ===========================================
 * BGM-SYSTEM.JS - 背景音乐 / 战斗歌单系统
 * ===========================================
 *
 * 洛迪亚特区 BGM 管理系统
 *
 * 职责:
 * - 战斗 BGM 选择 (根据对手主题 / 等级 / 训练家类型)
 * - 玩家手动切歌 (上一首 / 下一首 / 点击歌单 / 暂停)
 * - 自动模式与手动模式切换
 * - 胜利音乐播放 (野生/训练家)
 * - 动态切歌 (危机时刻)
 * - 音频淡入淡出
 */

// ============================================
// BGM 资源索引表
// ============================================

// 获取基础路径 (兼容 GitHub Pages)
function getBgmBasePath() {
    // 优先使用全局 getBasePath（由 index.js 定义）
    if (typeof window !== 'undefined' && typeof window.getBasePath === 'function') {
        return window.getBasePath();
    }
    const path = window.location.pathname;
    // GitHub Pages: /pkm33/
    if (path.includes('/pkm33/')) {
        return path.substring(0, path.indexOf('/pkm33/') + 7);
    }
    return './';
}

const BGM_IS_DOCK_WINDOW = typeof window !== 'undefined' && window.PKM_BGM_DOCK === true;
const BGM_DOCK_HEARTBEAT_KEY = 'pkm-bgm-dock-ready-v1';
const BGM_SYNC_CHANNEL = 'pkm-pink-bgm-sync-v1';
const BGM_INSTANCE_ID = `bgm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function getBgmSyncStorage() {
    try {
        return typeof localStorage !== 'undefined' ? localStorage : null;
    } catch (_) {
        return null;
    }
}

function isBgmDockAlive() {
    const storage = getBgmSyncStorage();
    if (!storage) return false;
    try {
        const raw = storage.getItem(BGM_DOCK_HEARTBEAT_KEY);
        if (!raw) return false;
        let at = Number(raw);
        if (!Number.isFinite(at)) {
            const parsed = JSON.parse(raw);
            at = Number(parsed && parsed.at);
        }
        return Number.isFinite(at) && at > 0 && Date.now() - at < 10000;
    } catch (_) {
        return false;
    }
}

function captureBgmSyncFields(player) {
    return {
        autoMode: player.autoMode,
        manualKey: player.manualKey,
        autoSelection: player.autoSelection,
        victoryPlaying: player.victoryPlaying,
        _lastThemeTrack: player._lastThemeTrack,
        defaultVolume: player.defaultVolume
    };
}

function applyBgmSyncFields(player, fields) {
    if (!fields || typeof fields !== 'object') return;
    if (typeof fields.autoMode === 'boolean') player.autoMode = fields.autoMode;
    if (fields.manualKey !== undefined) player.manualKey = fields.manualKey;
    if (fields.autoSelection !== undefined) player.autoSelection = fields.autoSelection;
    if (typeof fields.victoryPlaying === 'boolean') player.victoryPlaying = fields.victoryPlaying;
    if (fields._lastThemeTrack !== undefined) player._lastThemeTrack = fields._lastThemeTrack;
    if (fields.defaultVolume !== undefined && Number.isFinite(Number(fields.defaultVolume))) {
        player.defaultVolume = Math.max(0, Math.min(1, Number(fields.defaultVolume)));
    }
}

let BgmSync = null;

// 歌单目录（顺序即歌单显示顺序，也是上一首/下一首的顺序）
// 所有音频已统一做响度平衡（约 -16 LUFS / TP <= -1.5 dBTP）。
const BGM_TRACK_LIST = [
    {
        key: 'LUSAMINE',
        filename: 'opp_lusamine.mp3',
        title: '露莎米奈 · 以太理事长',
        subtitle: 'Aether President Lusamine',
        group: 'opponent',
        groupLabel: '对手主题',
        accent: '#f472b6'
    },
    {
        key: 'CYNTHIA_BW',
        filename: 'opp_cynthia_bw.mp3',
        title: '竹兰 · 合众冠军战',
        subtitle: 'Champion Cynthia (BW)',
        group: 'opponent',
        groupLabel: '对手主题',
        accent: '#fde047'
    },
    {
        key: 'CYNTHIA_DP',
        filename: 'opp_cynthia_dp.mp3',
        title: '竹兰 · 神奥冠军战',
        subtitle: 'Champion Cynthia (DPPt)',
        group: 'opponent',
        groupLabel: '对手主题',
        accent: '#facc15'
    },
    {
        key: 'RED_GSC',
        filename: 'opp_red_gsc.mp3',
        title: '赤红 · 金银冠军战',
        subtitle: 'Champion Red (GSC)',
        group: 'opponent',
        groupLabel: '对手主题',
        accent: '#f87171'
    },
    {
        key: 'RED_HGSS',
        filename: 'opp_red_hgss.mp3',
        title: '赤红 · 心金魂银',
        subtitle: 'Champion Red (HGSS)',
        group: 'opponent',
        groupLabel: '对手主题',
        accent: '#ef4444'
    },
    {
        key: 'BLUE_FRLG',
        filename: 'opp_blue_frlg.mp3',
        title: '青绿 · 火红叶绿冠军战',
        subtitle: 'Champion Blue (FRLG)',
        group: 'opponent',
        groupLabel: '对手主题',
        accent: '#3b82f6'
    },
    {
        key: 'STEVEN_ORAS',
        filename: 'opp_steven_oras.mp3',
        title: '大吾 · 丰缘冠军战',
        subtitle: 'Champion Steven (ORAS)',
        group: 'opponent',
        groupLabel: '对手主题',
        accent: '#60a5fa'
    },
    {
        key: 'LEON_SWSH',
        filename: 'opp_leon_swsh.mp3',
        title: '丹帝 · 伽勒尔冠军战',
        subtitle: 'Champion Leon (SwSh)',
        group: 'opponent',
        groupLabel: '对手主题',
        accent: '#a78bfa'
    },
    {
        key: 'GYM_LEADER_SWSH',
        filename: 'opp_gym_leader_swsh.mp3',
        title: '伽勒尔道馆馆主 · 道馆战',
        subtitle: 'Gym Leader Battle (SwSh)',
        group: 'opponent',
        groupLabel: '对手主题',
        accent: '#f472b6'
    },
    {
        key: 'LANCE_BW2',
        filename: 'opp_lance_bw2.mp3',
        title: '阿渡 · 黑2白2冠军战',
        subtitle: 'Champion Lance (B2W2)',
        group: 'opponent',
        groupLabel: '对手主题',
        accent: '#ef4444'
    },
    {
        key: 'MARNIE',
        filename: 'opp_marnie.mp3',
        title: '玛俐 · 尖钉镇之战',
        subtitle: 'Marnie Battle (SwSh)',
        group: 'opponent',
        groupLabel: '对手主题',
        accent: '#ec4899'
    },
    {
        key: 'MARNIE_FINAL',
        filename: 'opp_marnie_final.mp3',
        title: '玛俐 · 最终决战',
        subtitle: 'Marnie Final Battle (SwSh)',
        group: 'opponent',
        groupLabel: '对手主题',
        accent: '#f43f5e'
    },
    {
        key: 'DIANTHA',
        filename: 'opp_diantha.mp3',
        title: '卡露妮 · 卡洛斯冠军战',
        subtitle: 'Champion Diantha (XY)',
        group: 'opponent',
        groupLabel: '对手主题',
        accent: '#fb7185'
    },
    {
        key: 'NEMONA',
        filename: 'opp_nemona.mp3',
        title: '妮莫 · 主题曲',
        subtitle: 'Nemona Theme (SV)',
        group: 'opponent',
        groupLabel: '对手主题',
        accent: '#fb923c'
    },
    {
        key: 'NEMONA_FINAL',
        filename: 'opp_nemona_final.mp3',
        title: '妮莫 · 最终对战',
        subtitle: 'Nemona Final Battle (SV)',
        group: 'opponent',
        groupLabel: '对手主题',
        accent: '#f97316'
    },
    {
        key: 'IONO',
        filename: 'opp_iono.mp3',
        title: '奇树 · 酿光道馆',
        subtitle: 'Iono (SV)',
        group: 'opponent',
        groupLabel: '对手主题',
        accent: '#e879f9'
    },
    {
        key: 'KIERAN',
        filename: 'opp_kieran.mp3',
        title: '乌栗 · 冠军战',
        subtitle: 'Champion Kieran (SV)',
        group: 'opponent',
        groupLabel: '对手主题',
        accent: '#6366f1'
    },
    {
        key: 'LACEY_BLUEBERRY',
        filename: 'opp_lacey_blueberry.mp3',
        title: '紫竽 · 蓝莓学园战',
        subtitle: 'Blueberry Academy (SV)',
        group: 'opponent',
        groupLabel: '对手主题',
        accent: '#f472b6'
    },
    {
        key: 'N_BW',
        filename: 'opp_n_bw.mp3',
        title: 'N · 合众宿敌战',
        subtitle: 'N Battle Theme (BW Remix)',
        group: 'opponent',
        groupLabel: '对手主题',
        accent: '#4ade80'
    },
    {
        key: 'BLUEBERRY_ELITE_FOUR',
        filename: 'opp_blueberry_elite_four.mp3',
        title: '蓝莓四天王 · 决战',
        subtitle: 'Blueberry Elite Four (SV)',
        group: 'opponent',
        groupLabel: '对手主题',
        accent: '#a855f7'
    },
    {
        key: 'PIQING_ELEGANT_ILLUSION',
        filename: 'opp_piqing_elegant_illusion.mp3',
        title: '決戰，優雅的幻覺！',
        subtitle: 'Piqing · Elegant Illusion',
        group: 'opponent',
        groupLabel: '对手主题',
        accent: '#2dd4bf'
    },
    {
        key: 'WILD_LOW',
        filename: 'wild_01_low_unova.mp3',
        title: '旷野 · 初阶',
        subtitle: 'Unova Wild',
        group: 'wild',
        groupLabel: '野外战',
        accent: '#4ade80'
    },
    {
        key: 'WILD_MID',
        filename: 'wild_02_mid_sinnoh.mp3',
        title: '旷野 · 中阶',
        subtitle: 'Sinnoh Wild',
        group: 'wild',
        groupLabel: '野外战',
        accent: '#38bdf8'
    },
    {
        key: 'WILD_HIGH',
        filename: 'wild_03_ex_areazero.mp3',
        title: '旷野 · 高阶',
        subtitle: 'Area Zero Wild',
        group: 'wild',
        groupLabel: '野外战',
        accent: '#a78bfa'
    },
    {
        key: 'TIER_1',
        filename: 'battle_01_raw.mp3',
        title: '训练家战 · 初阶',
        subtitle: 'Raw Battle',
        group: 'trainer',
        groupLabel: '训练家战',
        accent: '#fbbf24'
    },
    {
        key: 'TIER_2',
        filename: 'battle_02_standard.mp3',
        title: '训练家战 · 标准',
        subtitle: 'Standard Battle',
        group: 'trainer',
        groupLabel: '训练家战',
        accent: '#fb923c'
    },
    {
        key: 'TIER_3_MAIN',
        filename: 'battle_03_gym_main.mp3',
        title: '馆主战 · 主旋律',
        subtitle: 'Gym Leader',
        group: 'trainer',
        groupLabel: '训练家战',
        accent: '#ff5e78'
    },
    {
        key: 'TIER_3_LAST',
        filename: 'battle_03_gym_crisis.mp3',
        title: '馆主战 · 绝境',
        subtitle: 'Gym Crisis',
        group: 'trainer',
        groupLabel: '训练家战',
        accent: '#f43f5e'
    },
    {
        key: 'TIER_4',
        filename: 'battle_04_elite.mp3',
        title: '四天王战 · 高阶层',
        subtitle: 'Elite Four',
        group: 'trainer',
        groupLabel: '训练家战',
        accent: '#818cf8'
    },
    {
        key: 'TIER_5_BOSS',
        filename: 'battle_05_legend.mp3',
        title: '冠军战 · 传说',
        subtitle: 'Champion / Legend',
        group: 'trainer',
        groupLabel: '训练家战',
        accent: '#facc15'
    },
    {
        key: 'WIN_WILD',
        filename: 'win_01_wild.mp3',
        title: '胜利 · 野外',
        subtitle: 'Victory Wild',
        group: 'victory',
        groupLabel: '胜利曲',
        accent: '#4ade80'
    },
    {
        key: 'WIN_TRAINER',
        filename: 'win_02_trainer.mp3',
        title: '胜利 · 训练家',
        subtitle: 'Victory Trainer',
        group: 'victory',
        groupLabel: '胜利曲',
        accent: '#facc15'
    }
];

// 兼容旧代码：BGM_FILES / BGM_INDEX / BGM_VOLUME_CONFIG
const BGM_FILES = {};
const BGM_INDEX = {};
const BGM_TRACK_BY_KEY = {};

BGM_TRACK_LIST.forEach((track) => {
    BGM_FILES[track.key] = track.filename;
    BGM_INDEX[track.key] = track.key;
    BGM_TRACK_BY_KEY[track.key] = track;
});

// BGM 音量配置表 (0.0 - 1.0)
// 全部曲目已统一做响度平衡（约 -16 LUFS），因此使用相同播放音量即可保持一致响度。
const BGM_MASTER_VOLUME = 0.55;
const BGM_VOLUME_CONFIG = {};
BGM_TRACK_LIST.forEach((track) => {
    BGM_VOLUME_CONFIG[track.key] = BGM_MASTER_VOLUME;
});

// ============================================
// 对手主题曲配置
// ============================================
// 命中时系统会优先播放对手专属主题（按名字 / 别名匹配）。
// 同一角色有多首主题曲时用 `tracks` 随机抽取；想按 Tier 指定（例如玛俐
// 普通战 / 最终决战）就用 `tierTracks` / `tierTitles`。
// 以后要新增曲目，只要把 mp3 放进 data/bgm、登记进 BGM_TRACK_LIST，
// 再把这里的 tracks 或 track 改成新 key 即可。

const OPPONENT_THEMES = [
    { tracks: ['RED_HGSS', 'RED_GSC'], title: '赤红 · 塔顶最终试炼', aliases: ['red', '赤红', '赤紅', 'redchampion'] },
    { track: 'BLUE_FRLG', title: '青绿 · 宿敌决战', aliases: ['blue', 'green', '青绿', '青綠', 'oakrival', '小茂'] },
    { tracks: ['CYNTHIA_BW', 'CYNTHIA_DP'], title: '竹兰 · 冠军战', aliases: ['cynthia', 'shirona', '竹兰', '竹蘭', '希罗娜', '希羅娜', '辛西娅'] },
    { tracks: ['STEVEN_ORAS'], title: '大吾 · 冠军战', aliases: ['steven', 'stevenstone', '大吾', 'daigo'] },
    { tracks: ['LEON_SWSH'], title: '丹帝 · 冠军战', aliases: ['leon', '丹帝'] },
    { track: 'TIER_5_BOSS', title: '小优 · 冠军战', aliases: ['gloria', '小优', '小優', 'yuuri'] },
    { tracks: ['NEMONA'], tierTracks: { 4: ['NEMONA_FINAL'] }, title: '妮莫 · 三皇战', tierTitles: { 4: '妮莫 · 最终对战' }, aliases: ['nemona', '妮莫', 'ネモ'] },
    { track: 'KIERAN', title: '乌栗 · 蓝之圆盘', aliases: ['kieran', '乌栗', '烏栗'] },
    { track: 'N_BW', title: 'N · 合众宿敌战', aliases: ['n', 'natural harmonia gropius', 'harmonia', 'n·哈尔摩尼亚', 'n·哈爾摩尼亞'] },
    { track: 'LANCE_BW2', title: '阿渡 · 龙之冠军', aliases: ['lance', '阿渡', 'wataru'] },
    { tracks: ['DIANTHA'], title: '卡露妮 · 冠军战', aliases: ['diantha', '卡露妮', '卡露乃', 'carnet'] },
    { track: 'TIER_4', title: '艾莉丝 · 三皇战', aliases: ['iris', '艾莉丝', '艾莉絲', '爱丽丝', '愛麗絲'] },
    { tracks: ['LUSAMINE'], title: '露莎米奈 · 理事长战', aliases: ['lusamine', '露莎米奈', '露莎米那', '露莎米恩', '卢莎米奈', 'ルザミーネ'] },
    { track: 'GYM_LEADER_SWSH', title: '奇巴纳 · 伽勒尔道馆战', aliases: ['raihan', '奇巴纳', '奇巴納', 'kibana'] },
    { track: 'TIER_4', title: '梨花 · 四天王战', aliases: ['karen', '梨花'] },
    { track: 'TIER_4', title: '小光 · 神奥冠军', aliases: ['dawn', '小光', 'ヒカリ'] },
    { track: 'TIER_4', title: '瑟蕾娜 · 卡洛斯冠军', aliases: ['serena', '瑟蕾娜', '莎莉娜', 'セレナ'] },
    { track: 'TIER_4', title: '美月 · 阿罗拉冠军', aliases: ['selene', '美月', 'ミヅキ'] },
    { track: 'TIER_4', title: '小青 · 帕底亚冠军', aliases: ['juliana', '小青', 'アオイ'] },
    { track: 'TIER_4', title: '小照 · 洗翠战', aliases: ['akari', '小照', 'ショウ'] },
    { track: 'TIER_4', title: '鸣依 · 合众冠军', aliases: ['rosa', '鸣依', '鳴依', 'mei', 'メイ'] },
    { track: 'TIER_3_MAIN', title: '莉佳 · 馆主战', aliases: ['erika', '莉佳', '艾莉嘉', 'エリカ'] },
    { track: 'IONO', title: '奇树 · 馆主战', aliases: ['iono', '奇树', '奇樹', 'ナンジャモ'] },
    { track: 'TIER_3_MAIN', title: '霍米加 · 馆主战', aliases: ['roxie', 'homika', '霍米加', '霍米卡', 'ホミカ'] },
    { track: 'GYM_LEADER_SWSH', title: '露璃娜 · 伽勒尔道馆战', aliases: ['nessa', '露璃娜', 'ルリナ'] },
    { tracks: ['MARNIE'], tierTracks: { 4: ['MARNIE_FINAL'] }, title: '玛俐 · 馆主战', tierTitles: { 4: '玛俐 · 最终决战' }, aliases: ['marnie', '玛俐', '瑪俐', '真俐', 'マリィ'] },
    { track: 'GYM_LEADER_SWSH', title: '彩豆 · 伽勒尔道馆战', aliases: ['bea', 'saito', '彩豆', 'サイトウ'] },
    { track: 'GYM_LEADER_SWSH', title: '亚洛 · 伽勒尔道馆战', aliases: ['milo', '亚洛', '亞洛', 'ヤロー'] },
    { track: 'GYM_LEADER_SWSH', title: '卡芜 · 伽勒尔道馆战', aliases: ['kabu', '卡芜', '卡蕪', 'カブ'] },
    { track: 'GYM_LEADER_SWSH', title: '欧尼奥 · 伽勒尔道馆战', aliases: ['allister', '欧尼奥', '歐尼奧', 'オニオン'] },
    { track: 'GYM_LEADER_SWSH', title: '波普菈 · 伽勒尔道馆战', aliases: ['opal', '波普菈', 'ポプラ'] },
    { track: 'GYM_LEADER_SWSH', title: '玛瓜 · 伽勒尔道馆战', aliases: ['gordie', '玛瓜', '瑪瓜', 'マクワ'] },
    { track: 'GYM_LEADER_SWSH', title: '美蓉 · 伽勒尔道馆战', aliases: ['melony', '美蓉', 'メロン'] },
    { track: 'GYM_LEADER_SWSH', title: '聂梓 · 伽勒尔道馆战', aliases: ['piers', '聂梓', '聶梓', 'ネズ'] },
    { track: 'GYM_LEADER_SWSH', title: '克拉拉 · 伽勒尔道馆战', aliases: ['klara', '克拉拉', 'クララ'] },
    { track: 'GYM_LEADER_SWSH', title: '赛宝利 · 伽勒尔道馆战', aliases: ['avery', '赛宝利', '賽寶利', 'セイボリー'] },
    { track: 'TIER_3_MAIN', title: '风露 · 馆主战', aliases: ['skyla', '风露', '風露', 'フウロ'] },
    { track: 'TIER_3_MAIN', title: '阿塞萝拉 · 馆主战', aliases: ['acerola', '阿塞萝拉', '阿塞蘿拉', 'アセロラ'] },
    { track: 'BLUEBERRY_ELITE_FOUR', title: '蓝莓四天王 · 决战', aliases: ['blueberry elite four', 'blueberryelitefour', '蓝莓四天王', '藍莓四天王'] },
    { tracks: ['LACEY_BLUEBERRY'], tierTracks: { 4: ['BLUEBERRY_ELITE_FOUR'] }, title: '紫竽 · 蓝莓学园战', tierTitles: { 4: '紫竽 · 四天王决战' }, aliases: ['lacey', '紫竽', '紫芋', '紫玉', 'nerine', 'ネリネ', 'タロ'] },
    { track: 'TIER_3_MAIN', title: '小霞 · 馆主战', aliases: ['misty', '小霞', 'カスミ'] },
    { track: 'TIER_3_MAIN', title: '小遥 · 协调战', aliases: ['may', '小遥', '小遙', 'ハルカ'] },
    { track: 'TIER_3_MAIN', title: '珠贝 · 场长战', aliases: ['irida', '珠贝', '珠貝', 'カイ'] },
    { track: 'TIER_3_MAIN', title: '玛奥 · 场长战', aliases: ['mallow', '玛奥', '瑪奧', 'マオ'] },
    { track: 'TIER_3_MAIN', title: '水莲 · 场长战', aliases: ['lana', '水莲', '水蓮', 'スイレン'] },
    { track: 'TIER_3_MAIN', title: '满充 · 宿命战', aliases: ['wally', '满充', '滿充'] },
    { track: 'TIER_2', title: '索妮亚 · 研究员战', aliases: ['sonia', '索妮亚', '索妮亞', 'ソニア'] },
    { track: 'TIER_2', title: '莉莉艾 · 同行战', aliases: ['lillie', '莉莉艾', '莉莉安', '莉莉爱', 'リーリエ'] },
    { track: 'TIER_2', title: '灵异迷 · 幽灵战', aliases: ['hex', 'hexmaniac', '灵异迷', '靈異迷', '海可丝', 'オカルトマニア'] },
    { track: 'PIQING_ELEGANT_ILLUSION', title: '皮慶 · 決戰，優雅的幻覺！', aliases: ['piqing', 'piqing_elegant_illusion', '皮慶', '皮庆'] }
];

// 玩家/旧代码里可能使用的显式主题名或 track key
function resolveExplicitTrack(value) {
    if (!value) return null;
    const raw = String(value).trim();
    if (!raw) return null;
    const upper = raw.toUpperCase().replace(/[\s-]+/g, '_');
    if (BGM_TRACK_BY_KEY[upper]) return upper;
    // 直接 key 或常见别名
    const keyAliases = {
        WILD: 'WILD_LOW',
        WILD_LOW: 'WILD_LOW',
        WILD_MID: 'WILD_MID',
        WILD_HIGH: 'WILD_HIGH',
        TIER_1: 'TIER_1',
        TIER_2: 'TIER_2',
        TIER_3: 'TIER_3_MAIN',
        TIER_3_MAIN: 'TIER_3_MAIN',
        TIER_3_LAST: 'TIER_3_LAST',
        CRISIS: 'TIER_3_LAST',
        TIER_4: 'TIER_4',
        ELITE: 'TIER_4',
        TIER_5: 'TIER_5_BOSS',
        TIER_5_BOSS: 'TIER_5_BOSS',
        BOSS: 'TIER_5_BOSS',
        CHAMPION: 'TIER_5_BOSS',
        LEGEND: 'TIER_5_BOSS',
        WIN_WILD: 'WIN_WILD',
        WIN_TRAINER: 'WIN_TRAINER'
    };
    if (keyAliases[upper] && BGM_TRACK_BY_KEY[keyAliases[upper]]) return keyAliases[upper];
    const lower = raw.toLowerCase();
    for (const theme of OPPONENT_THEMES) {
        if (opponentMatchesAlias(lower, raw, theme.aliases)) {
            const tracks = theme.tracks || (theme.track ? [theme.track] : []);
            return tracks.length ? tracks[0] : null;
        }
    }
    return null;
}

function inferOpponentTier(avgLevel, trainer = {}) {
    const explicitTier = Number(trainer && trainer.tier);
    if (Number.isFinite(explicitTier) && explicitTier >= 1) {
        return Math.max(1, Math.min(4, Math.round(explicitTier)));
    }
    if (avgLevel >= 85) return 4;
    if (avgLevel >= 65) return 3;
    if (avgLevel >= 40) return 2;
    return 1;
}

function pickThemeTrack(theme, tier = null, options = {}) {
    const tierKey = tier === null || tier === undefined ? null : String(tier);
    let candidates = [];
    if (theme && theme.tierTracks) {
        if (tierKey && Array.isArray(theme.tierTracks[tierKey])) {
            candidates = theme.tierTracks[tierKey];
        } else if (Array.isArray(theme.tierTracks.default)) {
            candidates = theme.tierTracks.default;
        }
    }
    if (!candidates.length) {
        candidates = Array.isArray(theme && theme.tracks)
            ? theme.tracks
            : (theme && theme.track ? [theme.track] : []);
    }
    let pool = candidates.filter((key) => Boolean(BGM_TRACK_BY_KEY[key]));
    if (!pool.length) return null;
    if (pool.length > 1 && options.previousTrack && pool.includes(options.previousTrack)) {
        const filtered = pool.filter((key) => key !== options.previousTrack);
        if (filtered.length) pool = filtered;
    }
    return pool[Math.floor(Math.random() * pool.length)];
}

function normalizeSourceForms(text) {
    const raw = String(text || '').trim().toLowerCase();
    const keep = '[^a-z0-9\\u3040-\\u30ff\\u3400-\\u9fff]';
    return {
        raw,
        compact: raw.replace(new RegExp(keep, 'g'), ''),
        tokens: raw.split(new RegExp(`${keep}+`)).filter(Boolean)
    };
}

function opponentMatchesAlias(lowerRaw, original, aliases) {
    const forms = normalizeSourceForms(lowerRaw || original);
    if (!forms.raw) return false;
    const keep = '[^a-z0-9\\u3040-\\u30ff\\u3400-\\u9fff]';
    for (const alias of aliases || []) {
        const normalizedAlias = String(alias || '').trim().toLowerCase();
        if (!normalizedAlias) continue;
        if (/^[a-z0-9]+$/.test(normalizedAlias)) {
            if (forms.tokens.includes(normalizedAlias)) return true;
        } else {
            const compactAlias = normalizedAlias.replace(new RegExp(keep, 'g'), '');
            if (compactAlias && forms.compact.includes(compactAlias)) return true;
        }
    }
    return false;
}

function findOpponentTheme(...sources) {
    for (const source of sources) {
        if (!source) continue;
        const text = String(source);
        for (const theme of OPPONENT_THEMES) {
            if (opponentMatchesAlias(text, text, theme.aliases)) return theme;
        }
    }
    return null;
}

// 动态获取 BGM 完整路径
function getBgmPath(key) {
    const basePath = getBgmBasePath();
    const filename = BGM_FILES[key];
    return filename ? `${basePath}data/bgm/${filename}` : null;
}

function getTrackMeta(key) {
    const meta = BGM_TRACK_BY_KEY[key];
    return meta ? {
        ...meta,
        volume: BGM_VOLUME_CONFIG[key] ?? 0.25
    } : null;
}

function getPlaylistTracks() {
    return BGM_TRACK_LIST.map((track) => ({ ...track }));
}

// ============================================
// BGM 播放器状态
// ============================================

const BgmPlayer = {
    currentAudio: null,
    currentKey: null,
    defaultVolume: 0.55,
    _lastThemeTrack: null,
    paused: false,
    loop: true,
    autoMode: true,
    manualKey: null,
    autoSelection: null,
    victoryPlaying: false,
    autoplayBlocked: false,

    play(key, loop = true, fadeInDuration = 500, options = {}) {
        const force = options.force === true;
        // 【全局开关】BGM 系统关闭时不自动播放；玩家手动点歌可强制播放
        if (!force && typeof window !== 'undefined' && window.GAME_SETTINGS && !window.GAME_SETTINGS.enableBGM) {
            console.log('[BGM] Disabled by GAME_SETTINGS');
            return false;
        }

        const url = getBgmPath(key);
        if (!url) {
            console.warn('[BGM] Unknown key:', key);
            return false;
        }

        // 如果正在播放相同的 BGM 且未暂停，跳过
        if (this.currentAudio && this.currentKey === key && !this.currentAudio.paused && !this.paused && !options.restart) {
            console.log('[BGM] Already playing:', key);
            return true;
        }

        // 停止当前播放的 BGM (立即停止旧 audio，避免淡出误停新曲)
        this._disposeCurrentAudio(0);

        console.log('[BGM] Starting playback:', key, '->', url);

        try {
            const audio = new Audio(url);
            audio.loop = loop;
            audio.volume = 0;
            audio.preload = 'auto';
            this.currentAudio = audio;
            this.currentKey = key;
            this.paused = false;
            this.loop = loop;
            this.autoplayBlocked = false;

            audio.addEventListener('ended', () => {
                if (this.currentAudio !== audio) return;
                this.paused = true;
                this._notify();
            });

            const playPromise = audio.play();
            if (playPromise !== undefined) {
                playPromise.then(() => {
                    if (this.currentAudio === audio) {
                        this.autoplayBlocked = false;
                        this.paused = false;
                        this._notify();
                    }
                    console.log('[BGM] Playback started successfully');
                }).catch((err) => {
                    if (this.currentAudio === audio) {
                        this.paused = true;
                        this.autoplayBlocked = true;
                        this._notify();
                    }
                    console.warn('[BGM] Autoplay blocked:', err);
                });
            }

            const targetVolume = options.volume ?? BGM_VOLUME_CONFIG[key] ?? this.defaultVolume;
            this._fadeIn(fadeInDuration, targetVolume);
            this._notify();
            return true;
        } catch (err) {
            console.error('[BGM] Play error:', err);
            return false;
        }
    },

    stop(fadeOutDuration = 300) {
        this._disposeCurrentAudio(fadeOutDuration);
        this.paused = false;
        this.victoryPlaying = false;
        this._notify();
    },

    _disposeCurrentAudio(fadeOutDuration = 0) {
        const audio = this.currentAudio;
        this.currentAudio = null;
        this.currentKey = null;
        this.paused = false;
        if (!audio) return;
        this._cancelFade(audio);
        if (fadeOutDuration > 0 && typeof requestAnimationFrame === 'function') {
            this._fadeOutAudio(audio, fadeOutDuration, () => {
                try { audio.pause(); } catch (_) {}
            });
        } else {
            try { audio.pause(); } catch (_) {}
        }
    },

    crossFade(key, loop = true) {
        if (this.currentKey === key && this.currentAudio && !this.currentAudio.paused && !this.paused) return true;

        const url = getBgmPath(key);
        if (!url) {
            console.warn('[BGM] Unknown key for crossFade:', key);
            return false;
        }
        if (typeof window !== 'undefined' && window.GAME_SETTINGS && !window.GAME_SETTINGS.enableBGM) {
            return false;
        }

        const oldAudio = this.currentAudio;
        try {
            const newAudio = new Audio(url);
            newAudio.loop = loop;
            newAudio.volume = 0;
            newAudio.preload = 'auto';

            this.currentAudio = newAudio;
            this.currentKey = key;
            this.paused = false;
            this.loop = loop;
            this.autoplayBlocked = false;

            newAudio.addEventListener('ended', () => {
                if (this.currentAudio !== newAudio) return;
                this.paused = true;
                this._notify();
            });

            const targetVolume = BGM_VOLUME_CONFIG[key] ?? this.defaultVolume;
            newAudio.play().then(() => {
                if (this.currentAudio === newAudio) {
                    this.paused = false;
                    this.autoplayBlocked = false;
                    this._notify();
                }
                if (oldAudio && oldAudio !== newAudio) {
                    this._fadeOutAudio(oldAudio, 800, () => {
                        try { oldAudio.pause(); } catch (_) {}
                    });
                }
                this._fadeInAudio(newAudio, 800, targetVolume);
                this._notify();
            }).catch((err) => {
                if (this.currentAudio === newAudio) {
                    this.paused = true;
                    this.autoplayBlocked = true;
                    this._notify();
                }
                console.warn('[BGM] 切换失败:', err && err.message ? err.message : err);
            });
            return true;
        } catch (e) {
            console.warn('[BGM] 切换音频失败:', e && e.message ? e.message : e);
            return false;
        }
    },

    pause(fadeOutDuration = 350) {
        const audio = this.currentAudio;
        if (!audio) return;
        this.paused = true;
        const finishPause = () => {
            if (this.currentAudio !== audio || !this.paused) return;
            try { audio.pause(); } catch (_) {}
        };
        try {
            this._fadeOutAudio(audio, fadeOutDuration, finishPause);
        } catch (_) {
            try { audio.pause(); } catch (_) {}
        }
        this._notify();
    },

    resume(fadeInDuration = 350) {
        const audio = this.currentAudio;
        if (!audio) return false;
        try {
            this.paused = false;
            this.autoplayBlocked = false;
            const targetVolume = BGM_VOLUME_CONFIG[this.currentKey] ?? this.defaultVolume;
            const result = audio.play();
            this._fadeInAudio(audio, fadeInDuration, targetVolume);
            if (result && typeof result.then === 'function') {
                result.then(() => {
                    if (this.currentAudio !== audio) return;
                    this.paused = false;
                    this.autoplayBlocked = false;
                    this._notify();
                }).catch((err) => {
                    if (this.currentAudio !== audio) return;
                    this.paused = true;
                    this._cancelFade(audio);
                    console.warn('[BGM] Resume blocked:', err);
                    this._notify();
                });
            }
            this._notify();
            return true;
        } catch (err) {
            this.paused = true;
            console.warn('[BGM] Resume error:', err);
            return false;
        }
    },

    togglePause() {
        if (!this.currentAudio) {
            const fallbackKey = this.manualKey
                || (this.autoSelection && this.autoSelection.key)
                || 'TIER_1';
            const played = this.play(fallbackKey, true, 250, { force: true });
            if (played && this.autoMode) {
                this.victoryPlaying = false;
            }
            this._notify();
            return played;
        }
        if (this.paused || this.currentAudio.paused) return this.resume();
        this.pause();
        return true;
    },

    isPlaying() {
        if (BgmSync && BgmSync.enabled && BgmSync.state) return Boolean(BgmSync.state.playing);
        return Boolean(this.currentAudio && !this.currentAudio.paused && !this.paused);
    },

    /** 玩家点选歌单：进入手动模式并播放该曲 */
    selectTrack(key) {
        if (!BGM_TRACK_BY_KEY[key]) {
            console.warn('[BGM] Unknown playlist key:', key);
            return false;
        }
        this.autoMode = false;
        this.manualKey = key;
        this.victoryPlaying = false;

        if (this.currentKey === key && this.currentAudio) {
            if (this.currentAudio.paused || this.paused) this.resume();
            else this._notify();
            return true;
        }
        return this.play(key, true, 250, { force: true, restart: true });
    },

    selectAdjacent(step) {
        const keys = BGM_TRACK_LIST.map((track) => track.key);
        if (!keys.length) return false;
        const anchor = this.currentKey
            || this.manualKey
            || (this.autoSelection && this.autoSelection.key)
            || keys[0];
        let index = keys.indexOf(anchor);
        if (index < 0) index = 0;
        const nextIndex = (index + step + keys.length) % keys.length;
        return this.selectTrack(keys[nextIndex]);
    },

    previousTrack() {
        return this.selectAdjacent(-1);
    },

    nextTrack() {
        return this.selectAdjacent(1);
    },

    /** 回到系统自动选曲 */
    setAutoMode(enabled = true) {
        if (!enabled) {
            this.autoMode = false;
            this.manualKey = this.currentKey;
            this._notify();
            return;
        }
        this.autoMode = true;
        this.manualKey = null;
        this.victoryPlaying = false;
        if (typeof window !== 'undefined' && window.GAME_SETTINGS && !window.GAME_SETTINGS.enableBGM) {
            this._disposeCurrentAudio(200);
            this._notify();
            return;
        }
        const battleObj = getBattleObject();
        if (battleObj) {
            const wasCrisis = Boolean(this.autoSelection && this.autoSelection.isCrisis);
            if (this.autoSelection && !this.autoSelection.victory && !wasCrisis) {
                // 同一场战斗保留一开始抽到的对手主题，避免切回 AUTO 时重抽
                this.play(this.autoSelection.key, true, 400);
            } else {
                this.autoSelection = resolveBattleSelection(battleObj, {
                    isCrisis: wasCrisis,
                    previousTrack: this._lastThemeTrack
                });
                this.play(this.autoSelection.key, true, 400);
            }
        } else if (this.currentAudio && !this.isPlaying()) {
            this.resume();
        }
        this._notify();
    },

    setVolume(vol) {
        this.defaultVolume = Math.max(0, Math.min(1, vol));
        if (this.currentAudio) {
            this.currentAudio.volume = this.defaultVolume;
        }
        this._notify();
    },

    setAutoSelection(selection) {
        this.autoSelection = selection || null;
        this._notify();
    },

    _cancelFade(audio) {
        if (!audio || typeof audio._bgmFadeCancel !== 'function') return;
        try { audio._bgmFadeCancel(); } catch (_) {}
    },

    _fadeToVolume(audio, targetVolume, duration, callback) {
        if (!audio) {
            if (callback) callback();
            return;
        }
        this._cancelFade(audio);
        const target = Math.max(0, Math.min(1, Number(targetVolume) || 0));
        if (typeof requestAnimationFrame !== 'function' || !(duration > 0)) {
            audio.volume = target;
            if (callback) callback();
            return;
        }
        const startTime = Date.now();
        const rawStart = Number(audio.volume);
        const startVolume = Number.isFinite(rawStart) ? Math.max(0, Math.min(1, rawStart)) : 0;
        let cancelled = false;
        const cancel = () => {
            cancelled = true;
            if (audio._bgmFadeCancel === cancel) audio._bgmFadeCancel = null;
        };
        audio._bgmFadeCancel = cancel;
        const step = () => {
            if (cancelled) return;
            const elapsed = Date.now() - startTime;
            const progress = Math.max(0, Math.min(1, elapsed / duration));
            audio.volume = startVolume + (target - startVolume) * progress;
            if (progress < 1) {
                requestAnimationFrame(step);
            } else {
                audio.volume = target;
                if (audio._bgmFadeCancel === cancel) audio._bgmFadeCancel = null;
                if (callback) callback();
            }
        };
        requestAnimationFrame(step);
    },

    _fadeIn(duration, targetVolume = null) {
        if (!this.currentAudio) return;
        const volume = targetVolume !== null ? targetVolume : this.defaultVolume;
        this._fadeInAudio(this.currentAudio, duration, volume);
    },

    _fadeInAudio(audio, duration, targetVolume = null) {
        if (!audio) return;
        const volume = targetVolume !== null ? targetVolume : this.defaultVolume;
        this._fadeToVolume(audio, volume, duration);
    },

    _fadeOut(duration, callback) {
        const audio = this.currentAudio;
        if (!audio) {
            if (callback) callback();
            return;
        }
        this._fadeOutAudio(audio, duration, callback);
    },

    _fadeOutAudio(audio, duration, callback) {
        if (!audio) {
            if (callback) callback();
            return;
        }
        this._fadeToVolume(audio, 0, duration, callback);
    },

    getPlaylist() {
        return getPlaylistTracks();
    },

    getState() {
        if (BgmSync && BgmSync.enabled && BgmSync.state) {
            const state = BgmSync.state;
            return {
                ...state,
                currentTrack: getTrackMeta(state.currentKey) || state.currentTrack || null,
                mode: state.autoMode ? 'auto' : 'manual'
            };
        }
        return {
            currentKey: this.currentKey,
            currentTrack: getTrackMeta(this.currentKey),
            playing: this.isPlaying(),
            paused: Boolean(this.paused || (this.currentAudio && this.currentAudio.paused)),
            mode: this.autoMode ? 'auto' : 'manual',
            autoMode: this.autoMode,
            manualKey: this.manualKey,
            autoSelection: this.autoSelection,
            victoryPlaying: this.victoryPlaying,
            autoplayBlocked: this.autoplayBlocked,
            volume: this.defaultVolume
        };
    },

    _notify() {
        if (BgmSync) BgmSync.onLocalStateChange(this);
        if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
        try {
            const detail = this.getState();
            if (typeof CustomEvent === 'function') {
                window.dispatchEvent(new CustomEvent('pkm-bgm-change', { detail }));
            } else {
                const event = document.createEvent('CustomEvent');
                event.initCustomEvent('pkm-bgm-change', false, false, detail);
                window.dispatchEvent(event);
            }
        } catch (_) {}
    }
};

// ============================================
// 悬浮窗与战斗引擎共用的 BGM 同步桥
// ============================================

const BGM_PROXY_ACTIONS = [
    'play', 'stop', 'crossFade', 'pause', 'resume', 'togglePause',
    'selectTrack', 'previousTrack', 'nextTrack', 'setAutoMode', 'setVolume', 'setAutoSelection'
];
const BGM_SYNC_AVAILABLE = !BGM_IS_DOCK_WINDOW
    && typeof BroadcastChannel === 'function'
    && Boolean(getBgmSyncStorage());

if (BGM_SYNC_AVAILABLE) {
    BGM_PROXY_ACTIONS.forEach((action) => {
        const original = BgmPlayer[action];
        if (typeof original !== 'function') return;
        BgmPlayer[`_orig_${action}`] = original;
        BgmPlayer[action] = function (...args) {
            if (BgmSync && BgmSync.enabled) return BgmSync.dispatch(action, args, this);
            return original.apply(this, args);
        };
    });
}

BgmSync = {
    enabled: false,
    channel: null,
    state: null,
    applying: false,
    seq: 0,
    issuedCommand: false,
    heartbeatTimer: null,

    init() {
        if (BGM_IS_DOCK_WINDOW) {
            const mark = () => {
                const storage = getBgmSyncStorage();
                if (!storage) return;
                try {
                    storage.setItem(BGM_DOCK_HEARTBEAT_KEY, JSON.stringify({ at: Date.now(), id: BGM_INSTANCE_ID }));
                } catch (_) {}
            };
            mark();
            try {
                this.heartbeatTimer = setInterval(mark, 2000);
            } catch (_) {}
            if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
                window.addEventListener('pagehide', () => {
                    try { clearInterval(this.heartbeatTimer); } catch (_) {}
                    const storage = getBgmSyncStorage();
                    if (!storage) return;
                    try {
                        const raw = storage.getItem(BGM_DOCK_HEARTBEAT_KEY);
                        const parsed = raw ? JSON.parse(raw) : null;
                        if (!parsed || parsed.id === BGM_INSTANCE_ID) storage.removeItem(BGM_DOCK_HEARTBEAT_KEY);
                    } catch (_) {
                        try { storage.removeItem(BGM_DOCK_HEARTBEAT_KEY); } catch (_) {}
                    }
                });
            }
            if (typeof BroadcastChannel === 'function') {
                this.channel = new BroadcastChannel(BGM_SYNC_CHANNEL);
                this.channel.onmessage = (event) => this.onDockMessage(event && event.data);
            }
            return;
        }
        if (!BGM_SYNC_AVAILABLE) return;
        if (isBgmDockAlive()) {
            this.enable();
            return;
        }
        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
            window.addEventListener('storage', (event) => {
                if (!event || event.key !== BGM_DOCK_HEARTBEAT_KEY) return;
                if (!this.enabled && isBgmDockAlive()) this.enable();
            });
        }
    },

    enable() {
        if (this.enabled) return;
        const previousState = BgmPlayer.getState();
        const previousLoop = BgmPlayer.loop;
        this.enabled = true;
        this.channel = new BroadcastChannel(BGM_SYNC_CHANNEL);
        this.channel.onmessage = (event) => this.onBattleMessage(event && event.data);
        if (BgmPlayer.currentAudio) {
            BgmPlayer._cancelFade(BgmPlayer.currentAudio);
            BgmPlayer._disposeCurrentAudio(0);
        }
        BgmPlayer.paused = false;
        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
            const stopOnLeave = () => this.stopForBattleLeave();
            window.addEventListener('pagehide', stopOnLeave);
            window.addEventListener('beforeunload', stopOnLeave);
        }
        try {
            this.channel.postMessage({ type: 'bgm-state-request', senderId: BGM_INSTANCE_ID });
            if (previousState && previousState.currentKey) {
                this.issuedCommand = true;
                this.channel.postMessage({
                    type: 'bgm-command',
                    senderId: BGM_INSTANCE_ID,
                    action: 'play',
                    args: [previousState.currentKey, previousLoop, 0, { force: true, restart: true }],
                    sync: captureBgmSyncFields(BgmPlayer)
                });
            }
        } catch (_) {}
    },

    sendState() {
        if (!this.channel) return;
        try {
            this.channel.postMessage({
                type: 'bgm-state',
                senderId: BGM_INSTANCE_ID,
                state: BgmPlayer.getState()
            });
        } catch (_) {}
    },

    onLocalStateChange(player) {
        if (!this.channel) return;
        if (BGM_IS_DOCK_WINDOW) {
            this.sendState();
            return;
        }
        if (!this.enabled || this.applying) return;
        try {
            this.channel.postMessage({
                type: 'bgm-sync-fields',
                senderId: BGM_INSTANCE_ID,
                sync: captureBgmSyncFields(player)
            });
        } catch (_) {}
    },

    onDockMessage(msg) {
        if (!msg || msg.senderId === BGM_INSTANCE_ID) return;
        if (msg.type === 'bgm-command') {
            const action = String(msg.action || '');
            const args = Array.isArray(msg.args) ? msg.args : [];
            applyBgmSyncFields(BgmPlayer, msg.sync);
            if (action === 'setAutoMode' && args[0] !== false && msg.battleAutoSelection && msg.battleAutoSelection.key) {
                BgmPlayer.autoMode = true;
                BgmPlayer.manualKey = null;
                BgmPlayer.victoryPlaying = false;
                BgmPlayer.autoSelection = msg.battleAutoSelection;
                if (msg.bgmDisabled) {
                    BgmPlayer._disposeCurrentAudio(200);
                    BgmPlayer._notify();
                    return;
                }
                BgmPlayer.play(msg.battleAutoSelection.key, true, 400);
                BgmPlayer._notify();
                return;
            }
            const fn = BgmPlayer[action];
            if (typeof fn === 'function') fn.apply(BgmPlayer, args);
            return;
        }
        if (msg.type === 'bgm-sync-fields') {
            applyBgmSyncFields(BgmPlayer, msg.sync);
            BgmPlayer._notify();
            return;
        }
        if (msg.type === 'bgm-state-request') {
            this.sendState();
        }
    },

    onBattleMessage(msg) {
        if (!msg || msg.senderId === BGM_INSTANCE_ID) return;
        if (msg.type !== 'bgm-state' || !msg.state) return;
        this.state = msg.state;
        const state = this.state;
        this.applying = true;
        try {
            BgmPlayer.currentKey = state.currentKey || null;
            BgmPlayer.autoMode = state.autoMode !== false;
            BgmPlayer.manualKey = state.manualKey || null;
            BgmPlayer.autoSelection = state.autoSelection || null;
            BgmPlayer.victoryPlaying = state.victoryPlaying === true;
            BgmPlayer.paused = Boolean(state.paused);
            BgmPlayer.autoplayBlocked = Boolean(state.autoplayBlocked);
            if (state.volume !== undefined && Number.isFinite(Number(state.volume))) {
                BgmPlayer.defaultVolume = Math.max(0, Math.min(1, Number(state.volume)));
            }
            BgmPlayer._notify();
        } finally {
            this.applying = false;
        }
    },

    dispatch(action, args, player) {
        const list = Array.isArray(args) ? args : [];
        const gameSettings = typeof window !== 'undefined' ? window.GAME_SETTINGS : null;
        const bgmDisabled = Boolean(gameSettings && !gameSettings.enableBGM);
        if (action === 'play') {
            const options = list[3] || {};
            if (options.force !== true && bgmDisabled) return false;
        }
        if (action === 'crossFade' && bgmDisabled) return false;
        const message = {
            type: 'bgm-command',
            requestId: `bgm-cmd-${++this.seq}`,
            senderId: BGM_INSTANCE_ID,
            action,
            args: list,
            sync: captureBgmSyncFields(player),
            bgmDisabled
        };
        if (action === 'setAutoMode' && list[0] !== false) {
            const battleObj = getBattleObject();
            if (battleObj) {
                const wasCrisis = Boolean(player.autoSelection && player.autoSelection.isCrisis);
                const selection = (!player.autoSelection || player.autoSelection.victory || wasCrisis)
                    ? resolveBattleSelection(battleObj, {
                        isCrisis: wasCrisis,
                        previousTrack: player._lastThemeTrack
                    })
                    : player.autoSelection;
                if (selection && selection.key) message.battleAutoSelection = selection;
            }
        }
        this.issuedCommand = true;
        try {
            this.channel.postMessage(message);
            return true;
        } catch (_) {
            return false;
        }
    },

    stopForBattleLeave() {
        if (!this.enabled || !this.channel) return;
        if (this.issuedCommand) {
            try {
                this.channel.postMessage({
                    type: 'bgm-command',
                    senderId: BGM_INSTANCE_ID,
                    action: 'stop',
                    args: [0],
                    sync: captureBgmSyncFields(BgmPlayer)
                });
            } catch (_) {}
        }
        this.enabled = false;
        this.state = null;
    }
};

if (BGM_SYNC_AVAILABLE || BGM_IS_DOCK_WINDOW) {
    BgmSync.init();
}

// ============================================
// BGM 选择逻辑
// ============================================

function getBattleObject() {
    if (typeof window !== 'undefined' && window.battle) return window.battle;
    if (typeof battle !== 'undefined' && battle) return battle;
    return null;
}

function getBattleBgm(avgLevel, isTrainer, isCrisis = false) {
    if (!isTrainer) {
        if (avgLevel >= 70) return BGM_INDEX.WILD_HIGH;
        if (avgLevel >= 40) return BGM_INDEX.WILD_MID;
        return BGM_INDEX.WILD_LOW;
    } else {
        if (avgLevel >= 85) return BGM_INDEX.TIER_5_BOSS;
        // Tier 4 (70-84级) 也支持危机 BGM
        if (avgLevel >= 70) return isCrisis ? BGM_INDEX.TIER_3_LAST : BGM_INDEX.TIER_4;
        // Tier 3 (50-69级) 支持危机 BGM
        if (avgLevel >= 50) return isCrisis ? BGM_INDEX.TIER_3_LAST : BGM_INDEX.TIER_3_MAIN;
        if (avgLevel >= 25) return BGM_INDEX.TIER_2;
        return BGM_INDEX.TIER_1;
    }
}

function getPartyAvgLevel(party) {
    if (!party || party.length === 0) return 1;
    const total = party.reduce((sum, p) => sum + (p.level || p.lv || 1), 0);
    return Math.round(total / party.length);
}

function isCrisisMoment(battleObj, trainer, enemyParty) {
    if (!battleObj || !trainer || trainer.id === 'wild') return false;
    if (!Array.isArray(enemyParty) || enemyParty.length === 0) return false;
    const totalEnemies = enemyParty.length;
    const aliveCount = enemyParty.filter((p) => (p.currHp ?? p.hp ?? 1) > 0).length;
    if (totalEnemies <= 2) return false;
    if (totalEnemies >= 3 && totalEnemies <= 5) return aliveCount === 1;
    if (totalEnemies === 6) return aliveCount <= 2;
    return false;
}

/**
 * 依当前战斗情况决定自动播放的曲目。
 * 判定顺序：对手主题 -> 显式指定 bgm -> 等级 / 训练家类型 -> 危机时刻
 */
function resolveBattleSelection(battleObj, options = {}) {
    const trainer = battleObj && battleObj.trainer ? battleObj.trainer : {};
    const enemyParty = Array.isArray(battleObj?.enemyParty) ? battleObj.enemyParty : [];
    const avgLevel = getPartyAvgLevel(enemyParty);
    const trainerTitle = String(trainer.title || '').toLowerCase();
    const isWild = !battleObj || !trainer.id || trainer.id === 'wild' || trainerTitle === 'wild';
    const opponentName = trainer.name || trainer.title || 'Unknown';
    const opponentTier = inferOpponentTier(avgLevel, trainer);

    if (isWild) {
        const key = getBattleBgm(avgLevel, false, false);
        const meta = getTrackMeta(key);
        return {
            key,
            title: meta ? meta.title : key,
            label: `野外遭遇 · 平均 Lv.${avgLevel}`,
            themeTitle: null,
            reason: 'wild',
            isWild: true,
            isCrisis: false,
            opponentName,
            opponentTier: null,
            avgLevel
        };
    }

    const explicitKey = resolveExplicitTrack(trainer.bgm || trainer.music || trainer.theme || trainer.bgmKey);
    const matchedTheme = findOpponentTheme(trainer.name, trainer.id);
    let key;
    let themeTitle = null;
    let reason = 'level';

    if (explicitKey) {
        key = explicitKey;
        reason = 'explicit';
    } else if (matchedTheme) {
        key = pickThemeTrack(matchedTheme, opponentTier, { previousTrack: options.previousTrack });
        if (!key) key = getBattleBgm(avgLevel, true, false);
        const tierKey = String(opponentTier);
        themeTitle = (matchedTheme.tierTitles && matchedTheme.tierTitles[tierKey]) || matchedTheme.title;
        reason = 'theme';
    } else {
        key = getBattleBgm(avgLevel, true, false);
        reason = 'level';
    }

    let isCrisis = options.isCrisis === true;
    let label;
    if (themeTitle) {
        label = `对手主题：${themeTitle}`;
    } else if (reason === 'explicit') {
        const meta = getTrackMeta(key);
        label = `指定曲目：${meta ? meta.title : key}`;
    } else if (avgLevel >= 85) {
        label = `冠军级对手 · 平均 Lv.${avgLevel}`;
    } else if (avgLevel >= 70) {
        label = `高阶层对手 · 平均 Lv.${avgLevel}`;
    } else if (avgLevel >= 50) {
        label = `馆主级对手 · 平均 Lv.${avgLevel}`;
    } else if (avgLevel >= 25) {
        label = `标准训练家战 · 平均 Lv.${avgLevel}`;
    } else {
        label = `初阶训练家战 · 平均 Lv.${avgLevel}`;
    }

    if (isCrisis && (key === 'TIER_3_MAIN' || key === 'TIER_4')) {
        key = 'TIER_3_LAST';
        isCrisis = true;
        label = `${label} · 绝境反击`;
    } else {
        isCrisis = false;
    }

    const meta = getTrackMeta(key);
    return {
        key,
        title: meta ? meta.title : key,
        label,
        themeTitle,
        reason,
        isWild: false,
        isCrisis,
        opponentName,
        opponentTier,
        avgLevel
    };
}

function playBattleBgm() {
    const battleObj = getBattleObject();
    if (!battleObj) {
        console.warn('[BGM] battle 对象未定义');
        return;
    }

    const enemyParty = battleObj.enemyParty || [];
    if (enemyParty.length === 0) {
        console.warn('[BGM] 敌方队伍为空，延迟 100ms 重试');
        setTimeout(playBattleBgm, 100);
        return;
    }

    BgmPlayer.autoMode = true;
    BgmPlayer.manualKey = null;
    BgmPlayer.victoryPlaying = false;
    const selection = resolveBattleSelection(battleObj, {
        isCrisis: false,
        previousTrack: BgmPlayer._lastThemeTrack
    });
    BgmPlayer.autoSelection = selection;
    if (selection.reason === 'theme' || selection.reason === 'explicit') {
        BgmPlayer._lastThemeTrack = selection.key;
    }

    const isTrainer = !selection.isWild;
    console.log(`[BGM] 战斗开始 - 平均等级: ${selection.avgLevel}, 训练家: ${isTrainer}, 队伍数: ${enemyParty.length}, 选中: ${selection.key} (${selection.label})`);
    BgmPlayer.play(selection.key, true, 500);
}

function checkCrisisBgm() {
    const battleObj = getBattleObject();
    if (!battleObj) return;
    if (battleObj.phase === 'ended') return;
    if (BgmPlayer.victoryPlaying) return;

    const trainer = battleObj.trainer;
    const enemyParty = battleObj.enemyParty || [];
    if (!trainer || trainer.id === 'wild') return;

    const shouldTriggerCrisis = isCrisisMoment(battleObj, trainer, enemyParty);
    if (!shouldTriggerCrisis) return;

    const selection = resolveBattleSelection(battleObj, { isCrisis: true });
    if (!selection.isCrisis) return;
    BgmPlayer.autoSelection = selection;
    if (BgmPlayer.autoMode) {
        if (BgmPlayer.currentKey !== selection.key) {
            console.log(`[BGM] 危机时刻！切换BGM -> ${selection.key}`);
            BgmPlayer.crossFade(selection.key, true);
        } else {
            BgmPlayer._notify();
        }
    } else {
        BgmPlayer._notify();
    }
}

function playVictoryBgm(isTrainerBattle) {
    const key = isTrainerBattle ? BGM_INDEX.WIN_TRAINER : BGM_INDEX.WIN_WILD;
    const meta = getTrackMeta(key);
    if (!BgmPlayer.autoMode) {
        // 手动选曲时尊重玩家选择，只记录推荐胜利曲
        BgmPlayer._notify();
        return;
    }
    BgmPlayer.victoryPlaying = true;
    if (BgmPlayer.autoSelection) {
        BgmPlayer.autoSelection = {
            ...BgmPlayer.autoSelection,
            key,
            title: meta ? meta.title : key,
            label: '战斗胜利',
            isCrisis: false,
            victory: true
        };
    }
    BgmPlayer.play(key, false, 300);
    BgmPlayer._notify();
}

function stopBgm(fadeOut = 500) {
    BgmPlayer.stop(fadeOut);
}

// ============================================
// 导出
// ============================================

if (typeof window !== 'undefined') {
    window.BGM_INDEX = BGM_INDEX;
    window.BGM_TRACK_LIST = BGM_TRACK_LIST;
    window.BGM_TRACK_BY_KEY = BGM_TRACK_BY_KEY;
    window.BGM_VOLUME_CONFIG = BGM_VOLUME_CONFIG;
    window.BgmPlayer = BgmPlayer;
    window.getBattleBgm = getBattleBgm;
    window.getPartyAvgLevel = getPartyAvgLevel;
    window.resolveBattleSelection = resolveBattleSelection;
    window.resolveExplicitTrack = resolveExplicitTrack;
    window.findOpponentTheme = findOpponentTheme;
    window.inferOpponentTier = inferOpponentTier;
    window.pickThemeTrack = pickThemeTrack;
    window.playBattleBgm = playBattleBgm;
    window.checkCrisisBgm = checkCrisisBgm;
    window.playVictoryBgm = playVictoryBgm;
    window.stopBgm = stopBgm;
}
