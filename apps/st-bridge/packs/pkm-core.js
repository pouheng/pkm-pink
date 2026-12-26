/**
 * PKM pack core.
 *
 * Shared helpers for PKM packs. This file is intentionally pack-level business
 * code, not part of the generic ST bridge.
 */
(function () {
  'use strict';

  const ROOT = typeof window !== 'undefined' ? window : globalThis;
  const CORE_NAME = '[PKM Pack Core]';
  const DEFAULT_STATE_ROOT = 'stat_data';
  const DEFAULT_STATE_KEY = 'pkm';
  const MAX_PARTY_SIZE = 6;
  const STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

  if (ROOT.PKMPackCore?.version) return;

  const DEFAULT_SETTINGS = {
    universal: {
      enableAVS: true,
      enableCommander: true,
      enableEVO: true,
      enableBGM: true,
      enableSFX: true,
      enableClash: false,
      enableEnvironment: true,
      enableBattlePerformanceMode: false,
      enableBattlePortraitMode: false,
      enableEnemyStrategicSwitching: true
    },
    main: {
      enableAVS: true,
      enableCommander: true,
      enableEVO: true,
      enableBGM: true,
      enableSFX: true,
      enableClash: false,
      enableEnvironment: true,
      enableBattleEnvironment: true,
      enableBattlePerformanceMode: false,
      enableBattlePortraitMode: false,
      enableEnemyStrategicSwitching: true
    }
  };

  const DEFAULT_UNLOCKS = {
    enable_bond: false,
    enable_styles: false,
    enable_insight: false,
    enable_mega: false,
    enable_z_move: false,
    enable_dynamax: false,
    enable_tera: false,
    enable_proficiency_cap: false,
    enable_tactical_bag: false
  };

  function clone(value, fallback = null) {
    if (value === undefined || value === null) return fallback;
    try {
      return JSON.parse(JSON.stringify(value));
    } catch (_) {
      return fallback;
    }
  }

  function isObject(value) {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
  }

  function clampNumber(value, min, max, fallback = 0) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, Math.round(n)));
  }

  function normalizeString(value, fallback = '') {
    return typeof value === 'string' && value.trim() ? value.trim() : fallback;
  }

  function getDefaultSettings(product = 'universal') {
    return clone(DEFAULT_SETTINGS[product] || DEFAULT_SETTINGS.universal, {});
  }

  function getDefaultUnlocks() {
    return clone(DEFAULT_UNLOCKS, {});
  }

  function normalizeMovesArray(moves) {
    if (Array.isArray(moves)) {
      return Array.from({ length: 4 }, (_, index) => moves[index] || null);
    }
    if (isObject(moves)) {
      return [moves.move1, moves.move2, moves.move3, moves.move4].map((move) => move || null);
    }
    return [null, null, null, null];
  }

  function normalizeMovesObject(moves) {
    const normalized = normalizeMovesArray(moves);
    return {
      move1: normalized[0],
      move2: normalized[1],
      move3: normalized[2],
      move4: normalized[3]
    };
  }

  function normalizeIvs(ivs) {
    const src = isObject(ivs) ? ivs : {};
    const next = {};
    for (const key of STAT_KEYS) {
      next[key] = src[key] === null || src[key] === undefined
        ? null
        : clampNumber(src[key], 0, 31, null);
    }
    return next;
  }

  function isValidIvs(ivs) {
    return isObject(ivs) && STAT_KEYS.every((key) => (
      typeof ivs[key] === 'number' && ivs[key] >= 0 && ivs[key] <= 31
    ));
  }

  function generateIvsByQuality(quality) {
    const normalized = normalizeString(quality, 'low').toLowerCase();
    if (normalized === 'perfect') {
      return { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
    }

    const targets = { low: 90, medium: 120, high: 150, perfect: 186 };
    const targetSum = targets[normalized] || targets.low;
    const ivs = {};
    let remaining = targetSum;

    for (let i = 0; i < STAT_KEYS.length; i += 1) {
      const stat = STAT_KEYS[i];
      if (i === STAT_KEYS.length - 1) {
        ivs[stat] = Math.min(31, Math.max(0, remaining));
        break;
      }
      const maxForThis = Math.min(31, remaining);
      const minForThis = Math.max(0, remaining - (STAT_KEYS.length - i - 1) * 31);
      ivs[stat] = Math.floor(Math.random() * (maxForThis - minForThis + 1)) + minForThis;
      remaining -= ivs[stat];
    }

    return ivs;
  }

  function randomIvQuality(rng = Math.random) {
    const roll = rng();
    if (roll < 0.30) return 'low';
    if (roll < 0.70) return 'medium';
    if (roll < 0.95) return 'high';
    return 'perfect';
  }

  const POKEMON_NATURES = [
    'Hardy', 'Lonely', 'Brave', 'Adamant', 'Naughty',
    'Bold', 'Docile', 'Relaxed', 'Impish', 'Lax',
    'Timid', 'Hasty', 'Serious', 'Jolly', 'Naive',
    'Modest', 'Mild', 'Quiet', 'Bashful', 'Rash',
    'Calm', 'Gentle', 'Sassy', 'Careful', 'Quirky'
  ];
  const POKEMON_QUALITIES = ['low', 'medium', 'high', 'perfect'];
  const RANDOM_ITEM_POOL = [
    'Leftovers', 'Life Orb', 'Focus Sash', 'Choice Band', 'Choice Scarf',
    'Choice Specs', 'Assault Vest', 'Eviolite', 'Expert Belt', 'Rocky Helmet',
    'Weakness Policy', 'Air Balloon', 'Safety Goggles', 'Heavy-Duty Boots',
    'Sitrus Berry', 'Lum Berry', 'Figy Berry', 'Wiki Berry', 'Mago Berry',
    'Aguav Berry', 'Iapapa Berry', 'Cheri Berry', 'Chesto Berry', 'Pecha Berry',
    'Rawst Berry', 'Aspear Berry', 'Flame Orb', 'Toxic Orb', 'White Herb',
    'Light Clay', 'Black Sludge', 'Silk Scarf', 'Charcoal', 'Mystic Water',
    'Miracle Seed', 'Magnet', 'Never-Melt Ice', 'Black Belt', 'Poison Barb',
    'Soft Sand', 'Sharp Beak', 'Twisted Spoon', 'Silver Powder', 'Hard Stone',
    'Spell Tag', 'Dragon Fang', 'Black Glasses', 'Metal Coat'
  ];
  const FALLBACK_ABILITY_POOL = [
    'Intimidate', 'Levitate', 'Sturdy', 'Inner Focus', 'Synchronize',
    'Technician', 'Swift Swim', 'Chlorophyll', 'Flash Fire', 'Water Absorb',
    'Volt Absorb', 'Natural Cure', 'Serene Grace', 'Shed Skin'
  ];
  const FALLBACK_MOVE_POOLS = {
    Normal: ['Body Slam', 'Hyper Voice', 'Take Down', 'Quick Attack', 'Headbutt', 'Facade'],
    Fire: ['Flamethrower', 'Fire Blast', 'Heat Wave', 'Flare Blitz', 'Fire Punch'],
    Water: ['Surf', 'Hydro Pump', 'Scald', 'Waterfall', 'Aqua Tail'],
    Electric: ['Thunderbolt', 'Thunder', 'Discharge', 'Thunder Punch', 'Wild Charge'],
    Grass: ['Energy Ball', 'Giga Drain', 'Leaf Blade', 'Seed Bomb', 'Petal Blizzard'],
    Ice: ['Ice Beam', 'Blizzard', 'Ice Punch', 'Ice Fang', 'Icicle Crash'],
    Fighting: ['Close Combat', 'Aura Sphere', 'Drain Punch', 'Brick Break', 'Superpower'],
    Poison: ['Sludge Bomb', 'Poison Jab', 'Sludge Wave', 'Gunk Shot', 'Cross Poison'],
    Ground: ['Earthquake', 'Earth Power', 'Dig', 'Bulldoze', 'Drill Run'],
    Flying: ['Air Slash', 'Hurricane', 'Brave Bird', 'Aerial Ace', 'Wing Attack'],
    Psychic: ['Psychic', 'Psyshock', 'Zen Headbutt', 'Extrasensory', 'Future Sight'],
    Bug: ['Bug Buzz', 'X-Scissor', 'Bug Bite', 'Leech Life', 'U-turn'],
    Rock: ['Rock Slide', 'Stone Edge', 'Power Gem', 'Rock Blast', 'Rock Tomb'],
    Ghost: ['Shadow Ball', 'Shadow Claw', 'Phantom Force', 'Hex', 'Poltergeist'],
    Dragon: ['Dragon Pulse', 'Dragon Claw', 'Outrage', 'Dragon Rush', 'Breaking Swipe'],
    Dark: ['Dark Pulse', 'Crunch', 'Night Slash', 'Knock Off', 'Foul Play'],
    Steel: ['Flash Cannon', 'Iron Head', 'Meteor Mash', 'Iron Tail', 'Steel Wing'],
    Fairy: ['Dazzling Gleam', 'Moonblast', 'Play Rough', 'Draining Kiss', 'Fairy Wind']
  };
  const FALLBACK_UTILITY_MOVES = [
    'Protect', 'Swords Dance', 'Calm Mind', 'Dragon Dance', 'Nasty Plot',
    'Bulk Up', 'Agility', 'Iron Defense', 'Thunder Wave', 'Will-O-Wisp',
    'Toxic', 'Spore', 'Stealth Rock', 'Substitute', 'Recover', 'Roost',
    'Rest', 'Taunt', 'Encore', 'Haze', 'Light Screen', 'Reflect', 'Tailwind'
  ];
  // 懶人補全只使用常見招式，避免把其他屬性或傳說專屬招式（例如泡影的詠嘆調、
  // 棘藤棒）隨機塞給剛拿到的寶可夢。
  const LAZY_AUTOFILL_MOVE_POOLS = {
    Normal: ['Tackle', 'Scratch', 'Quick Attack', 'Headbutt', 'Take Down', 'Body Slam', 'Facade', 'Hyper Voice', 'Protect', 'Rest', 'Substitute'],
    Grass: ['Vine Whip', 'Razor Leaf', 'Mega Drain', 'Magical Leaf', 'Giga Drain', 'Leaf Blade', 'Seed Bomb', 'Energy Ball', 'Sleep Powder', 'Leech Seed'],
    Fire: ['Ember', 'Flame Charge', 'Fire Fang', 'Flame Wheel', 'Flamethrower', 'Fire Punch', 'Heat Wave', 'Will-O-Wisp', 'Lava Plume'],
    Water: ['Water Gun', 'Bubble Beam', 'Aqua Jet', 'Water Pulse', 'Brine', 'Scald', 'Surf', 'Waterfall', 'Liquidation'],
    Flying: ['Wing Attack', 'Aerial Ace', 'Air Cutter', 'Air Slash', 'Drill Peck', 'Acrobatics', 'Brave Bird', 'Tailwind'],
    Electric: ['Thunder Shock', 'Spark', 'Thunder Fang', 'Volt Switch', 'Thunder Wave', 'Discharge', 'Thunderbolt', 'Thunder Punch'],
    Ice: ['Icy Wind', 'Ice Fang', 'Aurora Beam', 'Ice Punch', 'Ice Beam', 'Icicle Crash', 'Frost Breath'],
    Fighting: ['Karate Chop', 'Low Sweep', 'Brick Break', 'Drain Punch', 'Aura Sphere', 'Body Press', 'Close Combat', 'Bulk Up'],
    Poison: ['Poison Sting', 'Acid', 'Poison Jab', 'Sludge', 'Venoshock', 'Sludge Bomb', 'Toxic', 'Cross Poison'],
    Ground: ['Mud Shot', 'Bulldoze', 'Dig', 'Stomping Tantrum', 'Drill Run', 'Earthquake', 'Earth Power', 'Sand Tomb'],
    Psychic: ['Confusion', 'Psybeam', 'Psyshock', 'Zen Headbutt', 'Psychic', 'Extrasensory', 'Calm Mind', 'Reflect', 'Light Screen'],
    Bug: ['Bug Bite', 'Silver Wind', 'Struggle Bug', 'X-Scissor', 'Signal Beam', 'Bug Buzz', 'U-turn', 'Leech Life'],
    Rock: ['Rock Throw', 'Rock Tomb', 'Rock Blast', 'Rock Slide', 'Ancient Power', 'Power Gem', 'Stone Edge', 'Stealth Rock'],
    Ghost: ['Lick', 'Shadow Claw', 'Hex', 'Shadow Ball', 'Ominous Wind', 'Phantom Force', 'Will-O-Wisp', 'Confuse Ray'],
    Dragon: ['Dragon Breath', 'Dragon Tail', 'Dragon Claw', 'Dragon Pulse', 'Breaking Swipe', 'Dragon Hammer', 'Outrage'],
    Dark: ['Bite', 'Assurance', 'Snarl', 'Night Slash', 'Crunch', 'Foul Play', 'Dark Pulse', 'Nasty Plot', 'Knock Off'],
    Steel: ['Metal Claw', 'Bullet Punch', 'Iron Head', 'Mirror Shot', 'Flash Cannon', 'Smart Strike', 'Iron Defense'],
    Fairy: ['Fairy Wind', 'Draining Kiss', 'Dazzling Gleam', 'Play Rough', 'Moonblast', 'Charm', 'Baby-Doll Eyes']
  };

  function getPokemonAutofillData() {
    return isObject(ROOT.PKM_POKEMON_DATA) ? ROOT.PKM_POKEMON_DATA : null;
  }

  function getLearnsetData() {
    return isObject(ROOT.PKM_LEARNSETS) ? ROOT.PKM_LEARNSETS : null;
  }

  function lookupSpeciesLearnset(name) {
    const data = getLearnsetData();
    if (!data || !isObject(data.species)) return null;
    const localizedAlias = resolveLocalizedSpeciesAlias(name);
    const rawKey = normalizeSpeciesLookupKey(name);
    if (!localizedAlias && !rawKey) return null;
    let key = localizedAlias && data.species[localizedAlias]
      ? localizedAlias
      : (data.species[rawKey] ? rawKey : resolveSpeciesAliasKey(rawKey));
    let entry = data.species[key] || null;
    if (!entry && isObject(data.aliases) && data.aliases[key]) {
      entry = data.species[data.aliases[key]] || null;
    }
    if (!entry || !Array.isArray(entry.all)) return null;
    return {
      all: entry.all.filter((id) => typeof id === 'string' && id),
      levels: isObject(entry.levels) ? entry.levels : {},
      moveNames: isObject(data.moves) ? data.moves : {}
    };
  }

  function normalizeSpeciesLookupKey(value) {
    return normalizeString(value, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  }

  function normalizeLocalizedSpeciesKey(value) {
    return String(value == null ? '' : value).trim().toLowerCase().replace(/[\s_\-.'’]+/g, '');
  }

  function resolveLocalizedSpeciesAlias(name) {
    const data = getLearnsetData();
    if (!data || !isObject(data.zh)) return '';
    const localizedKey = normalizeLocalizedSpeciesKey(name);
    return localizedKey && typeof data.zh[localizedKey] === 'string' ? data.zh[localizedKey] : '';
  }

  function resolveSpeciesAliasKey(key) {
    const data = getLearnsetData();
    if (!data || !key) return key;
    if (isObject(data.aliases) && typeof data.aliases[key] === 'string' && data.aliases[key]) return data.aliases[key];
    return key;
  }

  function resolveSpeciesDataKey(name) {
    const data = getLearnsetData();
    if (!data || !isObject(data.species)) return '';
    const localizedAlias = resolveLocalizedSpeciesAlias(name);
    const rawKey = normalizeSpeciesLookupKey(name);
    if (!localizedAlias && !rawKey) return '';
    let key = localizedAlias && data.species[localizedAlias]
      ? localizedAlias
      : (data.species[rawKey] ? rawKey : resolveSpeciesAliasKey(rawKey));
    if (!key || !data.species[key]) {
      const aliasKey = key ? resolveSpeciesAliasKey(key) : '';
      if (aliasKey && data.species[aliasKey]) key = aliasKey;
    }
    return key && data.species[key] ? key : '';
  }

  function resolveCanonicalSpeciesName(value) {
    const text = normalizeString(value, '');
    if (!text) return '';
    const data = getLearnsetData();
    const key = resolveSpeciesDataKey(text);
    if (!key) return '';
    const names = isObject(data?.names) ? data.names : null;
    if (names && typeof names[key] === 'string' && names[key]) return names[key];
    if (/^[A-Za-z][A-Za-z0-9 .'-]*$/.test(text)) return text;
    return key.charAt(0).toUpperCase() + key.slice(1);
  }

  function evolvesInto(fromKey, toKey) {
    const data = getLearnsetData();
    if (!data || !isObject(data.evos) || !fromKey || !toKey) return false;
    const seen = new Set();
    const queue = [fromKey];
    while (queue.length) {
      const current = queue.shift();
      if (!current || seen.has(current)) continue;
      seen.add(current);
      const nextList = Array.isArray(data.evos[current]) ? data.evos[current] : [];
      for (const nextName of nextList) {
        const nextKey = normalizeSpeciesLookupKey(nextName);
        if (!nextKey) continue;
        if (nextKey === toKey) return true;
        queue.push(nextKey);
      }
    }
    return false;
  }

  function reconcileSpeciesFields(pokemon) {
    if (!isObject(pokemon)) return false;
    const rawName = normalizeString(pokemon.name, '');
    const rawSpecies = normalizeString(pokemon.species, '');
    const nameKey = rawName ? resolveSpeciesDataKey(rawName) : '';
    const speciesKey = rawSpecies ? resolveSpeciesDataKey(rawSpecies) : '';
    const canonicalName = nameKey ? resolveCanonicalSpeciesName(rawName) : '';
    const canonicalSpecies = speciesKey ? resolveCanonicalSpeciesName(rawSpecies) : '';
    let chosen = '';
    let nameIsSpecies = false;
    if (canonicalName && canonicalSpecies) {
      nameIsSpecies = true;
      if (nameKey === speciesKey) chosen = canonicalName;
      else if (evolvesInto(speciesKey, nameKey)) chosen = canonicalName;
      else if (evolvesInto(nameKey, speciesKey)) chosen = canonicalSpecies;
      else chosen = canonicalName;
    } else if (canonicalName) {
      nameIsSpecies = true;
      chosen = canonicalName;
    } else if (canonicalSpecies) {
      chosen = canonicalSpecies;
    }
    if (!chosen) return false;
    let changed = false;
    if (nameIsSpecies) {
      if (pokemon.name !== chosen) {
        pokemon.name = chosen;
        changed = true;
      }
      if (pokemon.species !== chosen) {
        pokemon.species = chosen;
        changed = true;
      }
    } else {
      if (pokemon.species !== chosen) {
        pokemon.species = chosen;
        changed = true;
      }
      if (isBlankValue(pokemon.name)) {
        pokemon.name = chosen;
        changed = true;
      }
    }
    return changed;
  }

  function lookupSpeciesData(name) {
    const data = getPokemonAutofillData();
    const species = isObject(data?.species) ? data.species : null;
    if (!species) return null;
    const localizedAlias = resolveLocalizedSpeciesAlias(name);
    if (localizedAlias && species[localizedAlias]) return species[localizedAlias];
    const key = normalizeSpeciesLookupKey(name);
    if (!key) return null;
    if (species[key]) return species[key];
    const aliasKey = resolveSpeciesAliasKey(key);
    if (aliasKey && species[aliasKey]) return species[aliasKey];
    const prefixMap = [
      [/^(?:alolan|alola)/, 'alola'],
      [/^(?:galarian|galar)/, 'galar'],
      [/^(?:hisuian|hisui)/, 'hisui'],
      [/^(?:paldean|paldea)/, 'paldea']
    ];
    for (const [pattern, suffix] of prefixMap) {
      if (!pattern.test(key)) continue;
      const base = key.replace(pattern, '');
      if (species[`${base}${suffix}`]) return species[`${base}${suffix}`];
    }
    return null;
  }

  function randomPick(list, rng = Math.random) {
    if (!Array.isArray(list) || !list.length) return null;
    const roll = Number(rng());
    const index = Math.floor((Number.isFinite(roll) ? Math.min(Math.max(roll, 0), 0.999999) : 0) * list.length);
    return list[index];
  }

  function isBlankValue(value) {
    return value === undefined || value === null || (typeof value === 'string' && !value.trim());
  }

  function hasAnyMoveValue(moves) {
    return normalizeMovesArray(moves).some((move) => typeof move === 'string' && move.trim());
  }

  function getSpeciesTypes(name) {
    const info = lookupSpeciesData(name);
    const types = Array.isArray(info?.[2]) ? info[2].filter(Boolean) : [];
    return types.length ? types : ['Normal'];
  }

  function pickGenderForSpecies(name, rng = Math.random) {
    const info = lookupSpeciesData(name);
    const genderData = info?.[1];
    if (genderData === 'N' || genderData === 'M' || genderData === 'F') return genderData;
    if (isObject(genderData)) {
      const m = Number(genderData.M);
      const f = Number(genderData.F);
      if (Number.isFinite(m) && Number.isFinite(f) && m + f > 0) {
        return rng() * (m + f) < m ? 'M' : 'F';
      }
    }
    return rng() < 0.5 ? 'M' : 'F';
  }

  function pickAbilityForSpecies(name, rng = Math.random) {
    const info = lookupSpeciesData(name);
    const abilities = Array.isArray(info?.[0]) ? info[0].filter(Boolean) : [];
    return randomPick(abilities, rng) || randomPick(FALLBACK_ABILITY_POOL, rng) || 'Inner Focus';
  }

  function generateRandomMoves(name, level = 5, rng = Math.random) {
    const picked = [];
    const addFrom = (pool) => {
      if (!Array.isArray(pool) || !pool.length) return false;
      const available = pool.filter((move) => typeof move === 'string' && move && !picked.includes(move));
      if (!available.length) return false;
      picked.push(randomPick(available, rng));
      return true;
    };

    // Prefer the species' own legal learnset (level-up first, then any legal move).
    const learnset = lookupSpeciesLearnset(name);
    if (learnset) {
      const targetLevel = clampNumber(level, 1, 100, 5);
      const legalNames = [];
      const levelNames = [];
      for (const moveId of learnset.all) {
        const moveName = learnset.moveNames[moveId] || moveId;
        if (moveName && !legalNames.includes(moveName)) legalNames.push(moveName);
        const learnLevel = Number(learnset.levels[moveId]);
        if (Number.isFinite(learnLevel) && learnLevel <= targetLevel && moveName && !levelNames.includes(moveName)) {
          levelNames.push(moveName);
        }
      }
      if (legalNames.length >= 4) {
        while (picked.length < 4 && addFrom(levelNames)) { /* pick level-up moves first */ }
        while (picked.length < 4 && addFrom(legalNames)) { /* fill with other legal moves */ }
        if (picked.length >= 4) return picked.slice(0, 4);
      } else if (legalNames.length > 0) {
        // Rare edge case (e.g. Ditto): keep all moves legal instead of inventing off-species moves.
        let guard = 0;
        while (picked.length < 4 && guard < 20) {
          guard += 1;
          const candidate = randomPick(legalNames, rng);
          if (candidate) picked.push(candidate);
        }
        if (picked.length >= 4) return picked.slice(0, 4);
      }
    }

    const data = getPokemonAutofillData();
    const fallbackPools = FALLBACK_MOVE_POOLS;
    const utility = Array.isArray(data?.utilityMoves) && data.utilityMoves.length
      ? data.utilityMoves
      : FALLBACK_UTILITY_MOVES;
    const types = getSpeciesTypes(name);
    const primary = types[0] || 'Normal';
    const secondary = types[1] || primary;

    const getPool = (type) => {
      if (Array.isArray(LAZY_AUTOFILL_MOVE_POOLS[type])) return LAZY_AUTOFILL_MOVE_POOLS[type];
      if (isObject(data?.moves) && Array.isArray(data.moves[type])) return data.moves[type];
      return fallbackPools[type] || [];
    };

    addFrom(getPool(primary));
    addFrom(getPool(secondary));
    if (!addFrom(getPool('Normal'))) addFrom(utility);
    addFrom(utility);

    const allowedPools = [getPool(primary), getPool(secondary), getPool('Normal'), utility];
    let guard = 0;
    while (picked.length < 4 && guard < 40) {
      guard += 1;
      addFrom(allowedPools[guard % allowedPools.length]);
    }
    const fallback = ['Tackle', 'Quick Attack', 'Ember', 'Water Gun'];
    while (picked.length < 4) {
      const candidate = fallback[picked.length % fallback.length];
      if (!picked.includes(candidate)) picked.push(candidate);
      else picked.push(`Move ${picked.length + 1}`);
    }
    return picked.slice(0, 4);
  }

  function needsLazyPokemonCompletion(raw) {
    if (!isObject(raw)) return false;
    const name = normalizeString(raw.name || raw.species || raw.nickname, '');
    if (!name) return false;
    return ['gender', 'quality', 'nature', 'ability'].some((key) => isBlankValue(raw[key]));
  }

  function completeLazyPokemon(raw, options = {}) {
    if (!isObject(raw)) return raw;
    const initialName = normalizeString(raw.name || raw.species || raw.nickname, '');
    if (!initialName) return raw;
    const next = clone(raw, {});
    const speciesReconciled = reconcileSpeciesFields(next);
    if (!needsLazyPokemonCompletion(raw)) return speciesReconciled ? next : raw;

    const rng = typeof options.rng === 'function' ? options.rng : Math.random;
    const rngValue = () => {
      const value = Number(rng());
      return Number.isFinite(value) ? Math.min(Math.max(value, 0), 0.999999) : 0;
    };
    const name = normalizeString(next.name || next.species || next.nickname, initialName);

    if (isBlankValue(next.name)) next.name = name;
    if (isBlankValue(next.species)) next.species = name;

    const gender = normalizeString(next.gender, '').toUpperCase();
    next.gender = ['M', 'F', 'N'].includes(gender) ? gender : pickGenderForSpecies(name, rngValue);

    const quality = normalizeString(next.quality, '').toLowerCase();
    next.quality = POKEMON_QUALITIES.includes(quality) ? quality : randomIvQuality(rngValue);

    if (isBlankValue(next.nature)) {
      next.nature = randomPick(POKEMON_NATURES, rngValue);
    }
    if (isBlankValue(next.ability)) {
      next.ability = pickAbilityForSpecies(name, rngValue);
    }
    if (isBlankValue(next.item)) {
      next.item = randomPick(RANDOM_ITEM_POOL, rngValue);
    }
    if (typeof next.shiny !== 'boolean') {
      next.shiny = rngValue() < (1 / 64);
    }
    if (!hasAnyMoveValue(next.moves)) {
      next.moves = generateRandomMoves(name, next.lv ?? next.level, rngValue);
    }

    return next;
  }

  function createEmptyEvs() {
    return { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
  }

  function normalizeEvs(value, legacyEvLevel) {
    let src = null;
    const readStatTable = (input) => {
      if (Array.isArray(input)) {
        return { hp: input[0], atk: input[1], def: input[2], spa: input[3], spd: input[4], spe: input[5] };
      }
      return isObject(input) ? input : null;
    };
    src = readStatTable(value);
    if (!src) src = readStatTable(legacyEvLevel);
    if (!src && typeof legacyEvLevel === 'number' && legacyEvLevel > 0) {
      // Legacy uniform ev_level value: migrate to a legal 510-total spread.
      const per = Math.min(85, clampNumber(legacyEvLevel, 0, 252, 0));
      src = { hp: per, atk: per, def: per, spa: per, spd: per, spe: per };
    }
    const evs = createEmptyEvs();
    if (src) {
      for (const stat of STAT_KEYS) {
        evs[stat] = clampNumber(src[stat], 0, 252, 0);
      }
    }
    let total = STAT_KEYS.reduce((sum, stat) => sum + evs[stat], 0);
    while (total > 510) {
      let target = STAT_KEYS[0];
      for (const stat of STAT_KEYS) {
        if (evs[stat] > evs[target] || (evs[stat] === evs[target] && STAT_KEYS.indexOf(stat) > STAT_KEYS.indexOf(target))) {
          target = stat;
        }
      }
      if (evs[target] <= 0) break;
      evs[target] -= 1;
      total -= 1;
    }
    return evs;
  }

  function normalizeHeldItemName(value) {
    if (isBlankValue(value)) return null;
    const raw = normalizeString(value, '');
    if (!raw) return null;
    const catalog = ROOT.PKM_BAG_CATALOG;
    const entry = catalog && typeof catalog.getItem === 'function' ? catalog.getItem(raw) : null;
    if (entry) return entry.name || entry.id || raw;
    return raw;
  }

  function normalizeBagItems(value) {
    const catalog = ROOT.PKM_BAG_CATALOG;
    const src = isObject(value)
      ? (isObject(value.items) ? value.items : value)
      : {};
    const items = {};
    Object.entries(src).forEach(([rawKey, rawCount]) => {
      const countValue = isObject(rawCount) ? (rawCount.count ?? rawCount.qty ?? 0) : rawCount;
      const count = clampNumber(countValue, 0, 999, 0);
      if (count <= 0) return;
      const key = normalizeString(rawKey, '');
      if (!key) return;
      const item = typeof catalog?.getItem === 'function' ? catalog.getItem(key) : null;
      const id = item?.id || key;
      items[id] = Math.min(999, (items[id] || 0) + count);
    });
    return { items };
  }

  function normalizeStatsMeta(statsMeta, pokemon) {
    const src = isObject(statsMeta) ? clone(statsMeta, {}) : {};
    const hasPokemon = isObject(pokemon) && Boolean(pokemon.name || pokemon.species || pokemon.nickname);
    const lv = clampNumber(pokemon?.lv ?? pokemon?.level, 1, 100, 5);
    const calculatedEv = hasPokemon ? Math.min(252, Math.floor(lv * 2.5)) : 0;
    const evLevel = isObject(src.ev_level)
      ? clone(src.ev_level, {})
      : (src.ev_level === null || src.ev_level === undefined
        ? calculatedEv
        : Math.max(clampNumber(src.ev_level, 0, 252, 0), calculatedEv));
    const quality = normalizeString(pokemon?.quality, '').toLowerCase();
    const normalizedIvs = normalizeIvs(src.ivs);
    const validQualities = ['low', 'medium', 'high', 'perfect'];
    const generatedQuality = hasPokemon && !isValidIvs(normalizedIvs)
      ? (validQualities.includes(quality) ? quality : randomIvQuality())
      : '';
    const shouldGenerateIvs = Boolean(generatedQuality);
    const evsSource = src.evs !== undefined && src.evs !== null ? src.evs : src.ev;
    const evs = normalizeEvs(evsSource, evLevel);
    const normalizedNaturalIvs = isObject(src.naturalIvs) ? normalizeIvs(src.naturalIvs) : null;
    const next = {
      ...src,
      ivs: shouldGenerateIvs ? generateIvsByQuality(generatedQuality) : normalizedIvs,
      ev_level: evLevel,
      evs
    };
    if (normalizedNaturalIvs && STAT_KEYS.every((key) => typeof normalizedNaturalIvs[key] === 'number')) {
      next.naturalIvs = normalizedNaturalIvs;
    } else {
      delete next.naturalIvs;
    }
    delete next.iv_quality;
    delete next.ev;
    return next;
  }

  function autofillPokemonStatsPatches(patches) {
    if (!Array.isArray(patches)) return [];
    const added = [];
    const seen = new Set();
    const hasStatsPatch = (basePath) => patches.some((patch) => {
      const path = String(patch?.path || '');
      return path === `${basePath}/stats_meta` || path.startsWith(`${basePath}/stats_meta/`);
    });

    for (const patch of patches) {
      const op = String(patch?.op || '').toLowerCase();
      const path = String(patch?.path || '');
      const basePath = /^\/pkm\/party\/slots\/\d+$/.test(path)
        || path === '/pkm/party/transferBuffer'
        || path === '/pkm/party/transfer_buffer'
        ? path
        : '';
      if ((op !== 'add' && op !== 'replace') || !basePath || seen.has(basePath) || hasStatsPatch(basePath)) continue;
      if (!isObject(patch.value) || !(patch.value.name || patch.value.species || patch.value.nickname)) continue;
      if (isValidIvs(patch.value.stats_meta?.ivs)) continue;
      const statsMeta = normalizeStatsMeta(patch.value.stats_meta, patch.value);
      if (!isValidIvs(statsMeta.ivs)) continue;
      added.push({ op: 'add', path: `${basePath}/stats_meta`, value: statsMeta });
      seen.add(basePath);
    }
    return added;
  }

  function autofillPokemonStatsInText(content) {
    const source = String(content || '');
    let changed = false;
    const nextContent = source.replace(/<UpdateVariable\b[\s\S]*?<\/UpdateVariable>/gi, (block) => {
      const match = block.match(/<JSONPatch>([\s\S]*?)<\/JSONPatch>/i);
      if (!match) return block;
      try {
        const patches = JSON.parse(match[1].trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, ''));
        const added = autofillPokemonStatsPatches(patches);
        if (!added.length) return block;
        changed = true;
        return block.slice(0, match.index)
          + `<JSONPatch>${JSON.stringify(patches.concat(added))}</JSONPatch>`
          + block.slice(match.index + match[0].length);
      } catch (error) {
        console.warn(`${CORE_NAME} stats autofill skipped:`, error);
        return block;
      }
    });
    return { changed, content: nextContent };
  }

  function createEmptySlot(slot, options = {}) {
    const moves = options.moves === 'object'
      ? normalizeMovesObject(null)
      : normalizeMovesArray(null);
    return {
      slot,
      name: null,
      nickname: null,
      species: null,
      gender: null,
      lv: null,
      quality: null,
      nature: null,
      ability: null,
      shiny: false,
      item: null,
      mechanic: null,
      teraType: null,
      isAce: false,
      isLead: false,
      bonds: 0,
      moves,
      stats_meta: {
        ivs: normalizeIvs(null),
        ev_level: 0,
        evs: createEmptyEvs()
      },
      notes: null
    };
  }

  function toLegacyPokemon(pokemon, fallback = {}) {
    const next = clone(pokemon, fallback);
    next.moves = normalizeMovesObject(next.moves);
    return next;
  }

  function pickTransferBuffer(party) {
    return isObject(party?.transferBuffer) && party.transferBuffer.name
      ? party.transferBuffer
      : (isObject(party?.transfer_buffer) && party.transfer_buffer.name
        ? party.transfer_buffer
        : null);
  }

  function legacyDashboardShape(state, options = {}) {
    const emptySlot = options.emptySlot || ((slot) => createEmptySlot(slot, { moves: 'object' }));
    const slots = Array.isArray(state?.party?.slots) ? state.party.slots : [];
    const party = {};

    for (let i = 0; i < MAX_PARTY_SIZE; i += 1) {
      party[`slot${i + 1}`] = toLegacyPokemon(slots[i], emptySlot(i + 1));
    }
    party.transfer_buffer = toLegacyPokemon(
      pickTransferBuffer(state?.party),
      emptySlot(MAX_PARTY_SIZE + 1)
    );

    const box = {};
    let index = 1;
    for (const boxEntry of state?.box?.boxes || []) {
      for (const pokemon of boxEntry.slots || []) {
        box[`storage_${String(index).padStart(2, '0')}`] = toLegacyPokemon(pokemon, {});
        index += 1;
      }
    }

    return {
      player: {
        ...clone(state?.player, {}),
        party,
        box,
        bag: clone(state?.bag, { items: {} }),
        settings: clone(state?.settings, {})
      },
      party,
      box,
      bag: clone(state?.bag, { items: {} }),
      settings: clone(state?.settings, {}),
      world_state: clone(state?.world, {}),
      world: clone(state?.world, {})
    };
  }

  async function readVariables(options = {}) {
    if (ROOT.STBridge?.mvu?.readVariables) {
      return ROOT.STBridge.mvu.readVariables(options);
    }
    if (typeof ROOT.getVariables !== 'function') return {};
    try {
      const vars = await ROOT.getVariables({ type: options.type || 'message' });
      return isObject(vars) ? vars : {};
    } catch (error) {
      console.warn(`${CORE_NAME} readVariables failed:`, error);
      return {};
    }
  }

  async function writeVariables(data, options = {}) {
    if (ROOT.STBridge?.mvu?.writeVariables) {
      return ROOT.STBridge.mvu.writeVariables(data, options);
    }
    if (typeof ROOT.insertOrAssignVariables === 'function') {
      await ROOT.insertOrAssignVariables(data, { type: options.type || 'message' });
      return data;
    }
    if (typeof ROOT.updateVariablesWith === 'function') {
      return ROOT.updateVariablesWith((vars) => ({ ...(isObject(vars) ? vars : {}), ...data }), {
        type: options.type || 'message'
      });
    }
    if (typeof ROOT.replaceVariables === 'function') {
      const current = await readVariables(options);
      const next = { ...current, ...data };
      ROOT.replaceVariables(next, { type: options.type || 'message' });
      return next;
    }
    throw new Error('MVU variable write API is unavailable');
  }

  async function readStatData(rootKey = DEFAULT_STATE_ROOT, options = {}) {
    const vars = await readVariables(options);
    return isObject(vars?.[rootKey]) ? vars[rootKey] : {};
  }

  async function writeStatData(statData, rootKey = DEFAULT_STATE_ROOT, options = {}) {
    return writeVariables({ [rootKey]: isObject(statData) ? statData : {} }, options);
  }

  async function readState(rootKey = DEFAULT_STATE_ROOT, stateKey = DEFAULT_STATE_KEY, options = {}) {
    if (ROOT.STBridge?.mvu?.readState) {
      return ROOT.STBridge.mvu.readState(rootKey, stateKey, options);
    }
    const statData = await readStatData(rootKey, options);
    return isObject(statData?.[stateKey]) ? statData[stateKey] : null;
  }

  async function writeState(rootKey = DEFAULT_STATE_ROOT, stateKey = DEFAULT_STATE_KEY, state, options = {}) {
    if (ROOT.STBridge?.mvu?.writeState) {
      return ROOT.STBridge.mvu.writeState(rootKey, stateKey, state, options);
    }
    const statData = await readStatData(rootKey, options);
    await writeStatData({ ...statData, [stateKey]: state }, rootKey, options);
    return state;
  }

  ROOT.PKMPackCore = {
    version: '0.1.0',
    constants: {
      DEFAULT_STATE_ROOT,
      DEFAULT_STATE_KEY,
      MAX_PARTY_SIZE
    },
    DEFAULT_SETTINGS,
    DEFAULT_UNLOCKS,
    clone,
    isObject,
    clampNumber,
    normalizeString,
    getDefaultSettings,
    getDefaultUnlocks,
    normalizeMovesArray,
    normalizeMovesObject,
    normalizeIvs,
    isValidIvs,
    generateIvsByQuality,
    randomIvQuality,
    POKEMON_NATURES,
    POKEMON_QUALITIES,
    RANDOM_ITEM_POOL,
    lookupSpeciesData,
    resolveCanonicalSpeciesName,
    generateRandomMoves,
    needsLazyPokemonCompletion,
    completeLazyPokemon,
    normalizeStatsMeta,
    createEmptyEvs,
    normalizeEvs,
    normalizeHeldItemName,
    normalizeBagItems,
    autofillPokemonStatsPatches,
    autofillPokemonStatsInText,
    createEmptySlot,
    legacyDashboardShape,
    mvu: {
      readVariables,
      writeVariables,
      readStatData,
      writeStatData,
      readState,
      writeState
    }
  };
})();
