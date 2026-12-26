/**
 * =============================================================
 * PKM PINK UNIVERSAL MVU-ZOD SCHEMA
 * =============================================================
 *
 * Role:
 *   1. Defines stat_data.pkm for the Universal content pack.
 *   2. Keeps numeric fields clamp-safe after MVU JSONPatch delta:
 *      - player.proficiency
 *      - party.slots[].stats_meta.ev_level
 *      - party.slots[].bonds
 *   3. Registers with MVU-zod.
 *
 * Storage:
 *   message variables -> stat_data.pkm
 *
 * AI writes through <UpdateVariable> and targets pkm.* paths.
 */

import { registerMvuSchema } from 'https://testingcf.jsdelivr.net/gh/StageDog/tavern_resource/dist/util/mvu_zod.js';

const PRODUCT = 'universal';
const CORE = globalThis.PKMPackCore || null;
const MAX_PARTY_SIZE = 6;
if (!CORE) throw new Error('[PKM-Universal-Schema] requires PKMPackCore. Load pkm-core.js before this module.');

const DEFAULT_SETTINGS = CORE.getDefaultSettings(PRODUCT);
const DEFAULT_UNLOCKS = CORE.getDefaultUnlocks();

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
 * Convert `delta`/`replace` love commands for an NPC missing from
 * `npcs.records` into an insert of the whole record so MVU / MVU-Zod does not
 * fail with "不能对非数字类型 'undefined' 进行加减运算".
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

function makeEmptySlot(slot) {
  return CORE.createEmptySlot(slot);
}

function normalizeBag(value) {
  return typeof CORE.normalizeBagItems === 'function'
    ? CORE.normalizeBagItems(value)
    : { items: {} };
}

function normalizeMoves(value) {
  return CORE.normalizeMovesArray(value);
}

function normalizeWorld(value) {
  const src = isObject(value) ? clone(value, {}) : {};
  const location = isObject(src.location) ? src.location : {};
  return {
    location: {
      region: normalizeString(location.region, ''),
      location: normalizeString(location.location, '')
    },
    time: {
      day: clampNumber(src.time?.day, 1, 99999, 1),
      period: normalizeString(src.time?.period, 'morning'),
      day_advance: src.time?.day_advance || null,
      period_set: src.time?.period_set || null
    }
  };
}

function deriveNpcStage(love) {
  if (love <= 31) return -2;
  if (love <= 63) return -1;
  if (love <= 127) return 0;
  if (love <= 159) return 1;
  if (love <= 191) return 2;
  if (love <= 223) return 3;
  return 4;
}

function normalizeNpcRecord(value) {
  if (!isObject(value)) return null;
  const love = clampNumber(value.love, 0, 255, 0);
  return {
    love,
    stage: deriveNpcStage(love)
  };
}

function normalizeNpcs(value) {
  const src = isObject(value) ? value : {};
  const recordsSrc = isObject(src.records) ? src.records : {};
  const records = {};
  Object.entries(recordsSrc).forEach(([key, record]) => {
    const normalizedKey = String(key || '').trim();
    const normalizedRecord = normalizeNpcRecord(record);
    if (normalizedKey && normalizedRecord) {
      records[normalizedKey] = normalizedRecord;
    }
  });
  return { records };
}

function normalizePokemon(raw, slot = null) {
  if (!isObject(raw)) return makeEmptySlot(slot || 0);
  const rawName = normalizeString(raw.name || raw.species || raw.nickname, '');
  if (!rawName) return makeEmptySlot(slot || 0);
  const completed = typeof CORE.completeLazyPokemon === 'function'
    ? CORE.completeLazyPokemon(raw)
    : raw;
  const name = normalizeString(completed.name || completed.species || completed.nickname, rawName);
  const next = {
    ...clone(completed, {}),
    slot: slot || clampNumber(completed.slot, 1, 999, 0) || null,
    name,
    nickname: completed.nickname || null,
    species: completed.species || name,
    gender: completed.gender || null,
    lv: completed.lv ?? completed.level ?? null,
    quality: completed.quality || null,
    nature: completed.nature || null,
    ability: completed.ability || null,
    shiny: completed.shiny === true,
    item: typeof CORE.normalizeHeldItemName === 'function'
      ? CORE.normalizeHeldItemName(completed.item)
      : (completed.item || null),
    isAce: true,
    isLead: completed.isLead === true,
    bonds: clampNumber(completed.bonds, 0, 255, 0),
    moves: normalizeMoves(completed.moves),
    stats_meta: CORE.normalizeStatsMeta(completed.stats_meta, completed)
  };
  if (next.lv !== null) next.lv = clampNumber(next.lv, 1, 100, 5);
  return next;
}

function normalizePartySlots(value) {
  const rawSlots = Array.isArray(value) ? value.slice(0, MAX_PARTY_SIZE) : [];
  const slots = Array.from({ length: MAX_PARTY_SIZE }, (_, index) => {
    const slotNumber = index + 1;
    return normalizePokemon(rawSlots[index] || makeEmptySlot(slotNumber), slotNumber);
  });

  const explicitLead = slots.findIndex((pokemon) => pokemon.name && pokemon.isLead);
  const firstFilled = slots.findIndex((pokemon) => pokemon.name);
  slots.forEach((pokemon, index) => {
    pokemon.slot = index + 1;
    pokemon.isAce = Boolean(pokemon.name);
    pokemon.isLead = Boolean(pokemon.name) && index === (explicitLead >= 0 ? explicitLead : firstFilled);
  });
  return slots;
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
    return {
      boxes: src.boxes.map((box, index) => ({
        id: normalizeString(box?.id, `box_${String(index + 1).padStart(2, '0')}`),
        name: normalizeString(box?.name, `Box ${index + 1}`),
        slots: Array.isArray(box?.slots)
          ? box.slots
            .filter((pokemon) => pokemon && (pokemon.name || pokemon.species || pokemon.nickname))
            .map((pokemon) => normalizePokemon(pokemon, null))
          : []
      }))
    };
  }
  const slots = Object.entries(src)
    .filter(([key, pokemon]) => key.startsWith('storage_') && isObject(pokemon) && (pokemon.name || pokemon.species || pokemon.nickname))
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([, pokemon]) => normalizePokemon(pokemon, null))
    .filter((pokemon) => pokemon?.name);
  return { boxes: [{ id: 'box_01', name: 'Box 1', slots }] };
}

function normalizeFinalNumbers(pkm) {
  const next = clone(pkm, {});

  next.player.proficiency = clampNumber(
    next.player.proficiency,
    0,
    255,
    0
  );

  next.party.slots = next.party.slots.map((pokemon) => {
    if (!pokemon?.name) return pokemon;
    const slot = clone(pokemon, pokemon);
    slot.bonds = clampNumber(slot.bonds, 0, 255, 0);
    if (slot.stats_meta) {
      slot.stats_meta.ev_level = clampNumber(slot.stats_meta.ev_level, 0, 252, 0);
    }
    slot.isAce = true;
    return slot;
  });

  return next;
}

export function normalizePkmState(value = {}) {
  const source = isObject(value) ? clone(value, {}) : {};
  const player = isObject(source.player) ? source.player : {};
  const party = isObject(source.party) ? source.party : {};

  const partySlots = normalizePartySlots(party.slots);
  const leadIndex = partySlots.findIndex((pokemon) => pokemon.name && pokemon.isLead);
  const leadSlot = leadIndex >= 0 ? leadIndex + 1 : null;
  let previousLead = clampNumber(party.previousLead ?? party.previous_lead, 0, MAX_PARTY_SIZE, 0) || null;
  if (previousLead && (previousLead === leadSlot || !partySlots[previousLead - 1]?.name)) {
    previousLead = null;
  }
  if (!previousLead) {
    const fallback = partySlots.findIndex((pokemon, index) => pokemon.name && index !== leadIndex);
    previousLead = fallback >= 0 ? fallback + 1 : null;
  }

  const pkm = {
    player: {
      name: normalizeString(player.name, '{{user}}'),
      proficiency: clampNumber(player.proficiency, 0, 255, 0),
      credits: clampNumber(player.credits ?? player.credit ?? player.c_points, 0, 99999999, 0),
      bp: clampNumber(player.bp ?? player.battle_points, 0, 99999999, 0),
      unlocks: { ...DEFAULT_UNLOCKS, ...(isObject(player.unlocks) ? player.unlocks : {}) }
    },
    bag: normalizeBag(source.bag || player.bag),
    party: {
      slots: partySlots,
      transferBuffer: pickTransferBuffer(party),
      previousLead
    },
    box: normalizeBox(source.box || player.box),
    world: normalizeWorld(source.world),
    npcs: normalizeNpcs(source.npcs),
    settings: { ...DEFAULT_SETTINGS, ...(isObject(source.settings) ? source.settings : {}) }
  };

  return normalizeFinalNumbers(pkm);
}

export const PKMUniversalSchema = z.any()
  .default({})
  .transform((value) => normalizePkmState(value));

export const PKMUniversalStatDataSchema = z.object({
  pkm: z.any().default({}).transform((value) => normalizePkmState(value))
}).passthrough().transform((statData) => ({
  ...statData,
  pkm: normalizePkmState(statData.pkm)
}));

function registerSchemaWhenReady() {
  installNpcLovePatchRepair();
  if (typeof registerMvuSchema !== 'function') {
    console.warn('[PKM-Universal-Schema] registerMvuSchema 不可用');
    return;
  }
  registerMvuSchema(PKMUniversalStatDataSchema);
  console.info('[PKM-Universal-Schema] MVU-zod 变量结构注册完成: stat_data.pkm');
}

const host = typeof window !== 'undefined' ? window : globalThis;
host.PKMUniversalSchemaRuntime = {
  product: PRODUCT,
  normalizePkmState,
  repairNpcLovePatchCommands,
  PKMUniversalSchema,
  PKMUniversalStatDataSchema
};

if (typeof $ === 'function') {
  $(() => registerSchemaWhenReady());
} else {
  registerSchemaWhenReady();
}
