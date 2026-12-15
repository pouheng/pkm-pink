/**
 * ===========================================
 * LAB SCENARIOS - 對戰實驗室的預設場景
 * ===========================================
 *
 * 這裡的每個場景都是「卡片會注入給戰鬥 iframe 的同一份 JSON」。
 * 格式與 ST/STver.html 的 #pkm-json、globalBattleData 完全一致，
 * 因此實驗室跑的資料路徑與卡片相同。
 */

/** 實驗室預設的戰鬥設定：關掉音效與演出，只保留判定邏輯。 */
const SETTINGS = {
    enableAVS: false,
    enableCommander: false,
    enableEVO: false,
    enableBGM: false,
    enableSFX: false,
    enableClash: false,
    enableEnvironment: false,
    enableBattlePerformanceMode: true,
    enableBattlePortraitMode: false,
    enableEnemyStrategicSwitching: false
};

const UNLOCKS_OFF = {
    enable_bond: false,
    enable_styles: false,
    enable_insight: false,
    enable_mega: false,
    enable_z_move: false,
    enable_dynamax: false,
    enable_tera: false,
    enable_proficiency_cap: true
};

const IV31 = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };

function ev(hp = 0, atk = 0, def = 0, spa = 0, spd = 0, spe = 0) {
    return { hp, atk, def, spa, spd, spe };
}

function mon(name, lv, options = {}) {
    const {
        isLead = false,
        ability,
        nature,
        item,
        moves,
        evs = ev(),
        ivs = IV31,
        extra = {}
    } = options;

    const entry = {
        name,
        lv,
        moves,
        stats_meta: { ivs, ev_level: evs },
        ...extra
    };
    if (isLead) entry.isLead = true;
    if (ability) entry.ability = ability;
    if (nature) entry.nature = nature;
    if (item) entry.item = item;
    return entry;
}

function player(name, party, unlocks = UNLOCKS_OFF, extra = {}) {
    return { name, trainerProficiency: 0, unlocks, party, ...extra };
}

function enemy(name, party, extra = {}) {
    return { name, type: 'TRAINER', trainerProficiency: 0, unlocks: UNLOCKS_OFF, party, ...extra };
}

const sandbox = {
    settings: SETTINGS,
    difficulty: 'normal',
    player: player('Lab Tester', [
        mon('Pikachu', 50, {
            isLead: true,
            ability: 'Static',
            nature: 'Timid',
            item: 'Light Ball',
            moves: ['Thunderbolt', 'Quick Attack', 'Iron Tail', 'Thunder Wave'],
            evs: ev(0, 0, 0, 252, 4, 252)
        }),
        mon('Raichu', 50, {
            ability: 'Static',
            nature: 'Jolly',
            item: 'Life Orb',
            moves: ['Thunderbolt', 'Brick Break', 'Quick Attack', 'Iron Tail'],
            evs: ev(0, 252, 0, 0, 4, 252)
        })
    ]),
    enemy: enemy('Lab Rival', [
        mon('Bulbasaur', 50, {
            isLead: true,
            ability: 'Overgrow',
            nature: 'Modest',
            item: 'Leftovers',
            moves: ['Vine Whip', 'Sleep Powder', 'Leech Seed', 'Synthesis'],
            evs: ev(252, 0, 0, 252, 4, 0)
        }),
        mon('Ivysaur', 50, {
            ability: 'Overgrow',
            nature: 'Modest',
            item: 'Leftovers',
            moves: ['Razor Leaf', 'Sludge Bomb', 'Sleep Powder', 'Synthesis'],
            evs: ev(252, 0, 0, 252, 4, 0)
        })
    ]),
    environment: { weather: 'none' }
};

const switchDrill = {
    settings: SETTINGS,
    difficulty: 'easy',
    player: player('Switch Drill', [
        mon('Magikarp', 5, { isLead: true, ability: 'Swift Swim', moves: ['Splash', 'Tackle'] }),
        mon('Feebas', 5, { ability: 'Swift Swim', moves: ['Splash', 'Tackle'] }),
        mon('Caterpie', 5, { ability: 'Shield Dust', moves: ['Tackle', 'String Shot'] })
    ]),
    enemy: enemy('Route Trainer', [
        mon('Rattata', 20, { isLead: true, ability: 'Run Away', moves: ['Tackle', 'Quick Attack'] }),
        mon('Zigzagoon', 20, { ability: 'Pickup', moves: ['Tackle', 'Growl'] }),
        mon('Bidoof', 20, { ability: 'Simple', moves: ['Tackle', 'Growl'] })
    ])
};

const weather = {
    settings: SETTINGS,
    difficulty: 'normal',
    player: player('Weather Tester', [
        mon('Charizard', 50, {
            isLead: true,
            ability: 'Solar Power',
            nature: 'Timid',
            item: 'Choice Specs',
            moves: ['Flamethrower', 'Air Slash', 'Solar Beam', 'Roost'],
            evs: ev(0, 0, 0, 252, 4, 252)
        })
    ]),
    enemy: enemy('Sun Team', [
        mon('Venusaur', 50, {
            isLead: true,
            ability: 'Chlorophyll',
            nature: 'Modest',
            item: 'Life Orb',
            moves: ['Giga Drain', 'Sludge Bomb', 'Sleep Powder', 'Growth'],
            evs: ev(0, 0, 0, 252, 4, 252)
        })
    ]),
    environment: { weather: 'sun', weatherTurns: 0 }
};

const statusWar = {
    settings: SETTINGS,
    difficulty: 'normal',
    player: player('Stall Tester', [
        mon('Blissey', 50, {
            isLead: true,
            ability: 'Natural Cure',
            nature: 'Calm',
            item: 'Leftovers',
            moves: ['Toxic', 'Protect', 'Recover', 'Seismic Toss'],
            evs: ev(252, 0, 252, 0, 4, 0)
        })
    ]),
    enemy: enemy('Poison Wall', [
        mon('Toxapex', 50, {
            isLead: true,
            ability: 'Regenerator',
            nature: 'Bold',
            item: 'Leftovers',
            moves: ['Toxic', 'Scald', 'Recover', 'Haze'],
            evs: ev(252, 0, 252, 0, 4, 0)
        })
    ])
};

const mechanics = {
    settings: SETTINGS,
    difficulty: 'hard',
    player: player('Mechanic Tester', [
        mon('Greninja', 50, {
            isLead: true,
            ability: 'Protean',
            nature: 'Naive',
            item: 'Expert Belt',
            moves: ['Hydro Pump', 'Dark Pulse', 'Ice Beam', 'U-turn'],
            evs: ev(0, 4, 0, 252, 0, 252),
            extra: { mechanic: 'tera', tera_type: 'Water' }
        }),
        mon('Charizard', 50, {
            ability: 'Blaze',
            nature: 'Timid',
            item: 'Charizardite X',
            moves: ['Flamethrower', 'Dragon Claw', 'Dragon Dance', 'Roost'],
            evs: ev(0, 0, 0, 252, 4, 252),
            extra: { mega: true }
        })
    ], {
        ...UNLOCKS_OFF,
        enable_tera: true,
        enable_mega: true,
        enable_z_move: true
    }),
    enemy: enemy('Dragon Tamer', [
        mon('Dragonite', 50, {
            isLead: true,
            ability: 'Multiscale',
            nature: 'Adamant',
            item: 'Lum Berry',
            moves: ['Dragon Dance', 'Outrage', 'Extreme Speed', 'Earthquake'],
            evs: ev(0, 252, 0, 0, 4, 252)
        })
    ])
};

const illusion = {
    settings: SETTINGS,
    difficulty: 'normal',
    player: player('Illusion Tester', [
        mon('Zoroark-Hisui', 50, {
            isLead: true,
            ability: 'Illusion',
            nature: 'Timid',
            item: 'Focus Sash',
            moves: ['Shadow Ball', 'Night Daze', 'U-turn', 'Nasty Plot'],
            evs: ev(0, 0, 0, 252, 4, 252)
        }),
        mon('Lucario', 50, {
            ability: 'Inner Focus',
            nature: 'Jolly',
            item: 'Life Orb',
            moves: ['Close Combat', 'Meteor Mash', 'Extreme Speed', 'Swords Dance'],
            evs: ev(0, 252, 0, 0, 4, 252)
        })
    ]),
    enemy: enemy('Ghost Tester', [
        mon('Gengar', 50, {
            isLead: true,
            ability: 'Cursed Body',
            nature: 'Timid',
            item: 'Focus Sash',
            moves: ['Shadow Ball', 'Sludge Bomb', 'Thunderbolt', 'Taunt'],
            evs: ev(0, 0, 0, 252, 4, 252)
        })
    ])
};

const doubles = {
    battle_type: 'double',
    settings: SETTINGS,
    difficulty: 'normal',
    player: player('Double Tester', [
        mon('Pikachu', 50, {
            isLead: true,
            ability: 'Static',
            nature: 'Timid',
            item: 'Light Ball',
            moves: ['Thunderbolt', 'Quick Attack', 'Protect', 'Fake Out'],
            evs: ev(0, 0, 0, 252, 4, 252)
        }),
        mon('Venusaur', 50, {
            isLead: true,
            ability: 'Overgrow',
            nature: 'Modest',
            item: 'Leftovers',
            moves: ['Giga Drain', 'Sludge Bomb', 'Protect', 'Sleep Powder'],
            evs: ev(252, 0, 0, 252, 4, 0)
        }),
        mon('Charizard', 50, {
            ability: 'Blaze',
            nature: 'Timid',
            item: 'Life Orb',
            moves: ['Flamethrower', 'Air Slash', 'Protect', 'Dragon Dance'],
            evs: ev(0, 0, 0, 252, 4, 252)
        }),
        mon('Blastoise', 50, {
            ability: 'Torrent',
            nature: 'Modest',
            item: 'Leftovers',
            moves: ['Surf', 'Ice Beam', 'Protect', 'Aqua Jet'],
            evs: ev(252, 0, 0, 252, 4, 0)
        })
    ]),
    enemy: enemy('Double Rival', [
        mon('Gengar', 50, {
            isLead: true,
            ability: 'Cursed Body',
            nature: 'Timid',
            item: 'Focus Sash',
            moves: ['Shadow Ball', 'Sludge Bomb', 'Protect', 'Taunt'],
            evs: ev(0, 0, 0, 252, 4, 252)
        }),
        mon('Machamp', 50, {
            isLead: true,
            ability: 'Guts',
            nature: 'Adamant',
            item: 'Leftovers',
            moves: ['Close Combat', 'Rock Slide', 'Protect', 'Bullet Punch'],
            evs: ev(252, 252, 0, 0, 4, 0)
        }),
        mon('Snorlax', 50, {
            ability: 'Thick Fat',
            nature: 'Careful',
            item: 'Leftovers',
            moves: ['Body Slam', 'Earthquake', 'Protect', 'Rest'],
            evs: ev(252, 0, 252, 0, 4, 0)
        }),
        mon('Alakazam', 50, {
            ability: 'Synchronize',
            nature: 'Timid',
            item: 'Life Orb',
            moves: ['Psychic', 'Shadow Ball', 'Protect', 'Recover'],
            evs: ev(0, 0, 0, 252, 4, 252)
        })
    ])
};

export const SCENARIOS = {
    sandbox: {
        id: 'sandbox',
        label: '基本對戰（皮卡丘 vs 妙蛙種子）',
        data: sandbox
    },
    doubles: {
        id: 'doubles',
        label: '雙打（2v2，實驗中）',
        data: doubles
    },
    switchDrill: {
        id: 'switchDrill',
        label: '換人練習（3v3，容易倒下）',
        data: switchDrill
    },
    weather: {
        id: 'weather',
        label: '天氣（晴天 + 葉綠素）',
        data: weather
    },
    statusWar: {
        id: 'statusWar',
        label: '狀態戰（劇毒 / 保護 / 回復）',
        data: statusWar
    },
    mechanics: {
        id: 'mechanics',
        label: '機制（太晶 / Mega / Z）',
        data: mechanics
    },
    illusion: {
        id: 'illusion',
        label: '幻象（索羅亞克）',
        data: illusion
    }
};

export const DEFAULT_SCENARIO_ID = 'sandbox';
