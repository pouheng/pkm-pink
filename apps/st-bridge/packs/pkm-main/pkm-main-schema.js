/**
 * PKM Pink Main MVU-ZOD schema.
 *
 * Defines and normalizes stat_data.pkm for the main content pack. Main keeps
 * dashboard-main specific world fields while using the same MVUZ state shape
 * as the universal pack.
 */

import { registerMvuSchema } from 'https://testingcf.jsdelivr.net/gh/StageDog/tavern_resource/dist/util/mvu_zod.js';

const PRODUCT = 'main';
const CORE = globalThis.PKMPackCore || null;
const MAX_PARTY_SIZE = 6;
if (!CORE) throw new Error('[PKM-Main-Schema] requires PKMPackCore. Load pkm-core.js before this module.');

const DEFAULT_SETTINGS = CORE.getDefaultSettings(PRODUCT);
const DEFAULT_UNLOCKS = CORE.getDefaultUnlocks();
const PERIODS = ['dawn', 'morning', 'noon', 'afternoon', 'evening', 'night', 'midnight'];
const DEFAULT_NPC_RECORDS = {
  gloria: { love: 0 },
  rosa: { love: 0 },
  dawn: { love: 0 },
  akari: { love: 0 },
  serena: { love: 0 },
  may: { love: 0 },
  selene: { love: 0 },
  juliana: { love: 0 },
  lusamine: { love: 0 },
  lillie: { love: 0 },
  mallow: { love: 0 },
  lana: { love: 0 },
  irida: { love: 0 },
  lacey: { love: 0 },
  misty: { love: 0 },
  sonia: { love: 0 },
  hex: { love: 0 },
  roxie: { love: 0 },
  iono: { love: 0 },
  erika: { love: 0 },
  nessa: { love: 0 },
  marnie: { love: 0 },
  acerola: { love: 0 },
  bea: { love: 0 },
  skyla: { love: 0 },
  iris: { love: 0 },
  nemona: { love: 0 },
  cynthia: { love: 0 }
};

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function clone(value, fallback = null) {
  if (value === undefined || value === null) return fallback;
  try {
    return JSON.parse(JSON.stringify(value));
  } catch (_) {
    return fallback;
  }
}

function clampNumber(value, min, max, fallback = 0) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function normalizeString(value, fallback = '') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function readPathValue(root, path) {
  let current = root;
  for (const part of String(path || '').split('.')) {
    if (current === undefined || current === null) return undefined;
    current = current[part];
  }
  return current;
}

function parseCommandNumber(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  if (typeof raw !== 'string') return null;
  const text = raw.trim();
  if (!text) return null;
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (_) {
    parsed = text.replace(/^['"]|['"]$/g, '');
  }
  const number = Number(parsed);
  return Number.isFinite(number) ? number : null;
}

function normalizeCommandPath(raw) {
  let path = String(raw || '').trim();
  if (!path) return '';
  // Newer MagVarUpdate versions emit bracket paths like ["pkm"]["npcs"][...]
  // for json_patch commands, while older versions emitted pkm.npcs...
  path = path.replace(/\[\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'|(\d+))\s*\]/g, (_, doubleQuoted, singleQuoted, index) => {
    const segment = doubleQuoted !== undefined
      ? doubleQuoted
      : singleQuoted !== undefined
        ? singleQuoted
        : index;
    return '.' + segment.replace(/\\(["'\\])/g, '$1');
  });
  return path
    .replace(/^\./, '')
    .replace(/^\/+/, '')
    .replace(/\//g, '.')
    .replace(/^(?:stat_data|status_current_variables)\./, '');
}

/**
 * MVU / MVU-Zod only supports `delta` on an existing number, so an AI trying
 * to raise the love of an NPC that is not in the fixed records triggers a
 * non-blocking "不能对非数字类型 'undefined' 进行加减运算" error. Convert
 * such commands into an insert/merge of the record before MVU applies them.
 */
function repairNpcLovePatchCommands(variables, commands) {
  if (!Array.isArray(commands)) return 0;
  const statData = isObject(variables?.stat_data) ? variables.stat_data : null;
  if (!statData || !isObject(statData.pkm)) return 0;

  const nextCommands = [];
  const pendingDeltas = new Map();
  let changed = 0;

  for (const command of commands) {
    if (!isObject(command) || !Array.isArray(command.args)) {
      nextCommands.push(command);
      continue;
    }
    const path = normalizeCommandPath(command.args[0]);
    const match = path.match(/^pkm\.npcs\.records\.([^.]+)\.love$/);
    if (!match) {
      nextCommands.push(command);
      continue;
    }

    const current = readPathValue(statData, path);
    if (typeof current === 'number' && Number.isFinite(current)) {
      nextCommands.push(command);
      continue;
    }

    const npcKey = match[1];
    const recordPath = `pkm.npcs.records.${npcKey}`;

    if (command.type === 'add') {
      const delta = parseCommandNumber(command.args[1]);
      if (delta === null) {
        nextCommands.push(command);
        continue;
      }
      const pending = pendingDeltas.get(npcKey);
      if (pending) {
        pending.total += delta;
        pending.command.args[1] = JSON.stringify({ love: pending.total });
        changed += 1;
        continue;
      }
      const converted = {
        ...command,
        type: 'insert',
        args: [recordPath, JSON.stringify({ love: delta })]
      };
      pendingDeltas.set(npcKey, { command: converted, total: delta });
      nextCommands.push(converted);
      changed += 1;
      continue;
    }

    if (command.type === 'set') {
      const value = parseCommandNumber(command.args[command.args.length - 1]);
      if (value === null) {
        nextCommands.push(command);
        continue;
      }
      nextCommands.push({
        ...command,
        type: 'insert',
        args: [recordPath, JSON.stringify({ love: value })]
      });
      changed += 1;
      continue;
    }

    nextCommands.push(command);
  }

  if (changed > 0) {
    commands.splice(0, commands.length, ...nextCommands);
  }
  return changed;
}

function installNpcLovePatchRepair(attempt = 0) {
  const host = typeof window !== 'undefined' ? window : globalThis;
  if (typeof host.eventOn !== 'function') {
    if (attempt < 30 && typeof host.setTimeout === 'function') {
      host.setTimeout(() => installNpcLovePatchRepair(attempt + 1), 100);
    }
    return false;
  }
  const previous = host.__PKM_NPC_LOVE_PATCH_REPAIR__;
  if (previous?.listener && typeof host.eventRemoveListener === 'function') {
    try {
      host.eventRemoveListener('mag_command_parsed', previous.listener);
    } catch (_) {}
  }
  const listener = (variables, commands) => {
    repairNpcLovePatchCommands(variables, commands);
  };
  host.eventOn('mag_command_parsed', listener);
  host.__PKM_NPC_LOVE_PATCH_REPAIR__ = { listener };
  return true;
}

function calculateDerivedTime(day) {
  const normalizedDay = Math.max(1, Math.round(Number(day) || 1));
  const dayOfYear = ((normalizedDay - 1) % 365) + 1;
  return {
    year: Math.floor((normalizedDay - 1) / 365) + 1,
    dayOfYear,
    month: Math.floor((dayOfYear - 1) / 30) + 1,
    dayOfMonth: ((dayOfYear - 1) % 30) + 1,
    week: Math.floor((normalizedDay - 1) / 7) + 1,
    dayOfWeek: (normalizedDay - 1) % 7
  };
}

function parseTimeAdvance(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') return { days: value };
  const text = String(value).trim().toLowerCase();
  if (text === 'next_period' || text === 'next period' || text === 'nextperiod') return { periods: 1 };
  if (text === 'nextday' || text === 'next_day' || text === 'next day') return { nextDay: true };
  const compoundMatch = text.match(/^(\d+)\s*(day|days|week|weeks|month|months)[_\s]+(\w+)$/);
  if (compoundMatch && PERIODS.includes(compoundMatch[3])) {
    const valueNumber = Number(compoundMatch[1]);
    const unit = compoundMatch[2];
    const days = unit.startsWith('week')
      ? valueNumber * 7
      : unit.startsWith('month')
        ? valueNumber * 30
        : valueNumber;
    return { days, toPeriod: compoundMatch[3] };
  }
  const periodMatch = text.match(/^(\d+)\s*periods?$/);
  if (periodMatch) return { periods: Number(periodMatch[1]) };
  const dayMatch = text.match(/^(\d+)\s*(day|days|week|weeks|month|months)$/);
  if (dayMatch) {
    const valueNumber = Number(dayMatch[1]);
    const unit = dayMatch[2];
    return {
      days: unit.startsWith('week')
        ? valueNumber * 7
        : unit.startsWith('month')
          ? valueNumber * 30
          : valueNumber
    };
  }
  const skipMatch = text.match(/^skip[_\s]?to[_\s]?(\w+)$/);
  if (skipMatch && PERIODS.includes(skipMatch[1])) return { skipTo: skipMatch[1] };
  return null;
}

function applyTimeAdvance(time, advance) {
  let day = Math.max(1, Math.round(Number(time?.day) || 1));
  let period = PERIODS.includes(time?.period) ? time.period : 'morning';
  if (!advance) return { day, period, derived: calculateDerivedTime(day), day_advance: null, period_set: null };
  if (advance.nextDay) {
    day += 1;
    period = 'morning';
    return { day, period, derived: calculateDerivedTime(day), day_advance: null, period_set: null };
  }
  if (advance.days) {
    day += Math.max(0, Math.round(advance.days));
    if (PERIODS.includes(advance.toPeriod)) period = advance.toPeriod;
  }
  if (advance.periods) {
    const total = PERIODS.indexOf(period) + Math.max(0, Math.round(advance.periods));
    day += Math.floor(total / PERIODS.length);
    period = PERIODS[total % PERIODS.length];
  }
  if (advance.skipTo) {
    const current = PERIODS.indexOf(period);
    const target = PERIODS.indexOf(advance.skipTo);
    if (target <= current) day += 1;
    period = advance.skipTo;
  }
  return { day, period, derived: calculateDerivedTime(day), day_advance: null, period_set: null };
}

function applyPeriodSet(time, targetPeriod) {
  let day = Math.max(1, Math.round(Number(time?.day) || 1));
  let period = PERIODS.includes(time?.period) ? time.period : 'morning';
  const target = String(targetPeriod || '').toLowerCase();
  if (!PERIODS.includes(target)) return { day, period };
  const currentIndex = PERIODS.indexOf(period);
  const targetIndex = PERIODS.indexOf(target);
  if (targetIndex < currentIndex) day += 1;
  period = target;
  return { day, period };
}

function normalizeTime(value) {
  const raw = isObject(value) ? clone(value, {}) : {};
  let next = {
    ...raw,
    day: clampNumber(raw.day, 1, 99999, 1),
    period: PERIODS.includes(raw.period) ? raw.period : 'morning'
  };
  if (raw.day_advance) next = { ...next, ...applyTimeAdvance(next, parseTimeAdvance(raw.day_advance)) };
  if (raw.period_set && PERIODS.includes(String(raw.period_set).toLowerCase())) {
    next = { ...next, ...applyPeriodSet(next, raw.period_set) };
    next.period_set = null;
  }
  next.derived = calculateDerivedTime(next.day);
  next.day_advance = null;
  next.period_set = null;
  return next;
}

function normalizeMoves(value) {
  return CORE.normalizeMovesArray(value);
}

function normalizeFriendship(value) {
  const src = isObject(value) ? value : {};
  const avsRaw = isObject(src.avs) ? src.avs : src;
  return {
    avs: {
      trust: clampNumber(avsRaw.trust || 0, 0, 255, 0),
      passion: clampNumber(avsRaw.passion || 0, 0, 255, 0),
      insight: clampNumber(avsRaw.insight || 0, 0, 255, 0),
      devotion: clampNumber(avsRaw.devotion || 0, 0, 255, 0)
    }
  };
}

function makeEmptySlot(slot) {
  const empty = {
    ...CORE.createEmptySlot(slot),
    friendship: normalizeFriendship(null),
    moves: normalizeMoves(null),
    stats_meta: CORE.normalizeStatsMeta(null, null)
  };
  delete empty.bonds;
  return empty;
}

function normalizeBag(value) {
  return typeof CORE.normalizeBagItems === 'function'
    ? CORE.normalizeBagItems(value)
    : { items: {} };
}

function normalizePokemon(raw, slot = null) {
  if (!isObject(raw)) return makeEmptySlot(slot || 0);
  const rawName = normalizeString(raw.name || raw.species || raw.nickname, '');
  if (!rawName) return makeEmptySlot(slot || clampNumber(raw.slot, 1, 999, 0) || 0);
  const completed = typeof CORE.completeLazyPokemon === 'function'
    ? CORE.completeLazyPokemon(raw)
    : raw;
  const name = normalizeString(completed.name || completed.species || completed.nickname, rawName);
  const next = {
    ...clone(completed, {}),
    slot: slot || clampNumber(completed.slot, 1, 999, 0) || null,
    name,
    nickname: completed.nickname || null,
    species: normalizeString(completed.species, name),
    gender: completed.gender || null,
    lv: clampNumber(completed.lv ?? completed.level, 1, 100, 5),
    quality: completed.quality || null,
    nature: completed.nature || null,
    ability: completed.ability || null,
    shiny: completed.shiny === true,
    item: typeof CORE.normalizeHeldItemName === 'function'
      ? CORE.normalizeHeldItemName(completed.item)
      : (completed.item || null),
    mechanic: completed.mechanic || null,
    teraType: completed.teraType || null,
    isAce: true,
    isLead: raw.isLead === true,
    friendship: normalizeFriendship(completed.friendship || completed.avs),
    moves: normalizeMoves(completed.moves),
    stats_meta: CORE.normalizeStatsMeta(completed.stats_meta, completed),
    notes: completed.notes || null
  };
  delete next.bonds;
  return next;
}

function normalizeParty(value) {
  const src = isObject(value) ? value : {};
  const rawSlots = Array.isArray(src.slots)
    ? src.slots
    : [src.slot1, src.slot2, src.slot3, src.slot4, src.slot5, src.slot6];
  const slots = Array.from({ length: MAX_PARTY_SIZE }, (_, index) => {
    const slotNumber = index + 1;
    return normalizePokemon(rawSlots[index] || makeEmptySlot(slotNumber), slotNumber);
  });
  const explicitLead = slots.findIndex((pokemon) => pokemon.name && pokemon.isLead);
  const firstFilled = slots.findIndex((pokemon) => pokemon.name);
  const leadIndex = explicitLead >= 0 ? explicitLead : firstFilled;
  slots.forEach((pokemon, index) => {
    pokemon.slot = index + 1;
    pokemon.isAce = Boolean(pokemon.name);
    pokemon.isLead = Boolean(pokemon.name) && index === leadIndex;
  });
  const leadSlot = leadIndex >= 0 ? leadIndex + 1 : null;
  let previousLead = clampNumber(src.previousLead ?? src.previous_lead, 0, MAX_PARTY_SIZE, 0) || null;
  if (previousLead && (previousLead === leadSlot || !slots[previousLead - 1]?.name)) {
    previousLead = null;
  }
  if (!previousLead) {
    const fallback = slots.findIndex((pokemon, index) => pokemon.name && index !== leadIndex);
    previousLead = fallback >= 0 ? fallback + 1 : null;
  }
  return {
    slots,
    transferBuffer: pickTransferBuffer(src),
    previousLead
  };
}

function normalizeTransferBuffer(value) {
  if (!isObject(value) || !(value.name || value.species || value.nickname)) return null;
  const normalized = normalizePokemon(value, null);
  if (!normalized?.name) return null;
  delete normalized.slot;
  normalized.isLead = false;
  return normalized;
}

function pickTransferBuffer(src) {
  return normalizeTransferBuffer(src?.transferBuffer)
    || normalizeTransferBuffer(src?.transfer_buffer);
}

function normalizeBox(value) {
  const src = isObject(value) ? value : {};
  if (Array.isArray(src.boxes)) {
    const boxes = src.boxes.map((box, index) => ({
      id: normalizeString(box?.id, `box_${String(index + 1).padStart(2, '0')}`),
      name: normalizeString(box?.name, `Box ${index + 1}`),
      slots: Array.isArray(box?.slots)
        ? box.slots.map((pokemon) => normalizeTransferBuffer(pokemon)).filter(Boolean)
        : []
    }));
    return {
      boxes: boxes.length ? boxes : [{ id: 'box_01', name: 'Box 1', slots: [] }],
      indexes: isObject(src.indexes) ? clone(src.indexes, {}) : {}
    };
  }
  const slots = Object.entries(src)
    .filter(([key, pokemon]) => key.startsWith('storage_') && isObject(pokemon) && (pokemon.name || pokemon.species || pokemon.nickname))
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([, pokemon]) => normalizeTransferBuffer(pokemon))
    .filter(Boolean);
  return {
    boxes: [{ id: 'box_01', name: 'Box 1', slots }],
    indexes: {}
  };
}

function deriveNpcStage(npcIdOrLove, recordOrFallback = {}, playerBonds = {}) {
  const npcData = globalThis.PKMMainPluginRuntime?.data?.npc || globalThis.PKM_MAIN_NPC_DATA || null;
  if ((typeof npcIdOrLove === 'string' || isObject(recordOrFallback)) && typeof npcData?.deriveNpcStage === 'function') {
    return npcData.deriveNpcStage(npcIdOrLove, recordOrFallback, playerBonds);
  }
  const fallback = typeof recordOrFallback === 'number' ? recordOrFallback : 0;
  const value = clampNumber(isObject(recordOrFallback) ? recordOrFallback.love : npcIdOrLove, -100, 100, 0);
  if (value <= -40) return -2;
  if (value <= -20) return -1;
  if (value < 20) return 0;
  if (value < 40) return 1;
  if (value < 60) return 2;
  if (value < 80) return 3;
  if (value <= 100) return 4;
  return fallback;
}

function normalizeNpcRecords(records) {
  const src = isObject(records) ? records : {};
  const output = {};
  Object.entries({ ...clone(DEFAULT_NPC_RECORDS, {}), ...src }).forEach(([key, record]) => {
    if (!key) return;
    const sourceLove = isObject(record) ? record.love : record;
    output[key] = { love: clampNumber(sourceLove, -100, 100, 0) };
  });
  return output;
}

function normalizeWeatherGrid(value) {
  const src = isObject(value) ? value : {};
  const output = {};
  Object.entries(src).forEach(([key, cell]) => {
    if (!key) return;
    if (typeof cell === 'string' && cell.trim()) {
      output[key] = cell.trim();
      return;
    }
    if (isObject(cell) && typeof cell.weather === 'string' && cell.weather.trim()) {
      output[key] = cell.weather.trim();
    }
  });
  return output;
}

function normalizeWorld(value) {
  const src = isObject(value) ? clone(value, {}) : {};
  const weatherGrid = src.weatherGrid ?? src.weather_grid;
  const pokemonSpawns = src.pokemonSpawns ?? src.pokemon_spawns;
  return {
    ...src,
    location: isObject(src.location) ? clone(src.location, {}) : {},
    time: normalizeTime(src.time),
    weatherGrid: normalizeWeatherGrid(weatherGrid),
    pokemonSpawns: isObject(pokemonSpawns) ? clone(pokemonSpawns, {}) : {},
    phenomenon: isObject(src.phenomenon)
      ? clone(src.phenomenon, {})
      : { active_type: 'clear', active_region: 'none' }
  };
}

function makeDefaultPkmState() {
  return {
    player: {
      name: '{{user}}',
      trainerProficiency: 0,
      proficiency: 0,
      credits: 0,
      bp: 0,
      unlocks: clone(DEFAULT_UNLOCKS, {}),
      bonds: {}
    },
    bag: {
      items: {}
    },
    party: {
      slots: Array.from({ length: MAX_PARTY_SIZE }, (_, index) => makeEmptySlot(index + 1)),
      transferBuffer: null,
      previousLead: null
    },
    box: {
      boxes: [{ id: 'box_01', name: 'Box 1', slots: [] }],
      indexes: {}
    },
    world: {
      location: {},
      time: normalizeTime({ day: 1, period: 'morning' }),
      weatherGrid: {},
      pokemonSpawns: {},
      phenomenon: { active_type: 'clear', active_region: 'none' }
    },
    npcs: {
      records: clone(DEFAULT_NPC_RECORDS, {})
    },
    battle: {
      lastConfig: null,
      lastResult: null,
      pendingNarrative: null
    },
    settings: clone(DEFAULT_SETTINGS, {})
  };
}

export function normalizePkmState(value = {}, product = PRODUCT) {
  const source = isObject(value) ? clone(value, {}) : {};
  const base = makeDefaultPkmState(product);
  const player = isObject(source.player) ? source.player : {};
  const trainerProficiency = clampNumber(
    player.trainerProficiency ?? player.proficiency ?? 0,
    0,
    255,
    0
  );
  const playerBonds = isObject(player.bonds) ? clone(player.bonds, {}) : {};
  const world = normalizeWorld(source.world || source.world_state);
  const npcSource = isObject(source.npcs?.records)
    ? source.npcs.records
    : (isObject(world.npcs) ? world.npcs : {});

  return {
    ...base,
    ...source,
    player: {
      ...base.player,
      ...player,
      name: normalizeString(player.name, base.player.name),
      trainerProficiency,
      proficiency: trainerProficiency,
      credits: clampNumber(player.credits ?? player.credit ?? player.c_points, 0, 99999999, 0),
      bp: clampNumber(player.bp ?? player.battle_points, 0, 99999999, 0),
      unlocks: { ...DEFAULT_UNLOCKS, ...(isObject(player.unlocks) ? player.unlocks : {}) },
      bonds: playerBonds
    },
    bag: normalizeBag(source.bag || player.bag),
    party: normalizeParty(source.party || player.party),
    box: normalizeBox(source.box || player.box),
    world,
    npcs: {
      records: normalizeNpcRecords(npcSource)
    },
    battle: {
      ...base.battle,
      ...(isObject(source.battle) ? source.battle : {})
    },
    settings: {
      ...DEFAULT_SETTINGS,
      ...(isObject(source.settings) ? source.settings : {}),
      ...(isObject(player.settings) ? player.settings : {})
    }
  };
}

export function migrateEraToPkmState(eraVars = {}, product = PRODUCT) {
  const era = isObject(eraVars) ? eraVars : {};
  return normalizePkmState({
    player: era.player || {},
    party: era.player?.party || {},
    box: era.player?.box || {},
    world: era.world_state || {},
    npcs: { records: era.world_state?.npcs || {} },
    settings: era.settings || {}
  }, product);
}

export const PKMMainSchema = z.any()
  .default({})
  .transform((value) => normalizePkmState(value));

export const PKMMainStatDataSchema = z.object({
  pkm: z.any().default({}).transform((value) => normalizePkmState(value))
}).passthrough().transform((statData) => ({
  ...statData,
  pkm: normalizePkmState(statData.pkm)
}));

function registerSchemaWhenReady() {
  installNpcLovePatchRepair();
  if (typeof registerMvuSchema !== 'function') {
    console.warn('[PKM-Main-Schema] registerMvuSchema unavailable');
    return;
  }
  registerMvuSchema(PKMMainStatDataSchema);
  console.info('[PKM-Main-Schema] MVU-zod schema registered: stat_data.pkm');
}

const host = typeof window !== 'undefined' ? window : globalThis;
host.PKMMainSchemaRuntime = {
  product: PRODUCT,
  makeDefaultPkmState,
  deriveNpcStage,
  normalizePkmState,
  migrateEraToPkmState,
  repairNpcLovePatchCommands,
  PKMMainSchema,
  PKMMainStatDataSchema
};

if (typeof $ === 'function') {
  $(() => registerSchemaWhenReady());
} else {
  registerSchemaWhenReady();
}
