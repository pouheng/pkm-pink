#!/usr/bin/env node
/**
 * Doubles special-system (Mega / Dynamax / Tera / Z-Move) regression test.
 */
import './test-shim.js';
import { DoublesBattle } from '../battle/doubles-engine.js';

const logs = [];
globalThis.window.log = (message) => logs.push(String(message));
globalThis.log = globalThis.window.log;
globalThis.window.canActivateMechanic = () => true;
globalThis.window.canMegaEvolve = (pokemon) => Boolean(pokemon && pokemon.canMegaEvolve && !pokemon.isMega && pokemon.megaTargetId);
globalThis.window.performMegaEvolution = (pokemon) => {
    pokemon.isMega = true;
    pokemon.name = 'Charizard-Mega-X';
    pokemon.cnName = '超级喷火龙X';
    pokemon.types = ['Fire', 'Dragon'];
    return { oldName: '喷火龙', newName: pokemon.cnName, oldTypes: ['Fire', 'Flying'], newTypes: pokemon.types, oldAbility: 'Blaze', newAbility: 'Tough Claws', typeChanged: true, abilityChanged: true };
};
globalThis.window.activateDynamax = (pokemon) => {
    pokemon.isDynamaxed = true;
    pokemon.dynamaxTurns = 3;
    return { success: true };
};
globalThis.window.getZMoveTarget = (move) => (move && move.name === 'Flamethrower' ? { name: 'Inferno Overdrive', type: 'Fire', power: 185 } : null);
globalThis.window.MOVES = { infernooverdrive: { name: 'Inferno Overdrive', category: 'Special' } };

let passed = 0;
let failed = 0;
function assert(condition, label) {
    if (condition) { passed += 1; return; }
    failed += 1;
    console.error(`[FAIL] ${label}`);
}
function assertEqual(actual, expected, label) {
    const ok = JSON.stringify(actual) === JSON.stringify(expected);
    if (ok) { passed += 1; return; }
    failed += 1;
    console.error(`[FAIL] ${label} — expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}
function mon(overrides = {}) {
    return {
        name: 'Charizard',
        cnName: '喷火龙',
        level: 50,
        currHp: 150,
        maxHp: 150,
        types: ['Fire', 'Flying'],
        ability: 'Blaze',
        item: 'Charizardite X',
        volatile: {},
        boosts: {},
        moves: [{ name: 'Flamethrower', type: 'Fire', category: 'Special', pp: 15 }],
        isAlive() { return this.currHp > 0; },
        ...overrides
    };
}

const instance = new DoublesBattle({});
instance.started = true;
const battle = instance.battle;
battle.playerUnlocks = { enable_mega: true, enable_dynamax: true, enable_tera: true, enable_z_move: true };
const charizard = mon({ mechanic: 'mega', canMegaEvolve: true, megaTargetId: 'charizardmegax' });
const gardevoir = mon({ name: 'Gardevoir', cnName: '沙奈朵', types: ['Psychic', 'Fairy'], mechanic: 'tera', canTera: true, teraType: 'Fairy', item: 'Choice Scarf' });
const duraludon = mon({ name: 'Duraludon', cnName: '铝钢龙', types: ['Steel', 'Dragon'], mechanic: 'dynamax', canDynamax: true, megaTargetId: 'duraludongmax', item: null });
const zardZ = mon({ name: 'Incineroar', cnName: '炽焰咆哮虎', types: ['Fire', 'Dark'], mechanic: 'zmove', item: 'Incinium Z', moves: [{ name: 'Flamethrower', type: 'Fire', category: 'Special', pp: 15 }] });
battle.playerParty = [charizard, gardevoir, duraludon, zardZ];
battle.playerActives = [0, 1];

// Mega option for slot 0, Tera for slot 1
assertEqual(instance.getGimmickOptions(0).map((o) => o.type), ['mega'], 'slot 0 offers MEGA');
assertEqual(instance.getGimmickOptions(1).map((o) => o.type), ['tera'], 'slot 1 offers TERA');
const buttons0 = instance.getGimmickButtons(0);
assertEqual(buttons0.map((o) => `${o.type}:${o.available}`), ['mega:true', 'dynamax:false', 'tera:false', 'zmove:false'], 'UI always lists all four special-system buttons');

const events = [];
(async () => {
    await instance.applyActionGimmick({ side: 'player', slot: 0, pokemon: charizard, gimmick: 'mega', move: charizard.moves[0], moveIndex: 0 }, events);
    assertEqual(battle.playerMegaUsed, true, 'Mega marks playerMegaUsed');
    assertEqual(charizard.isMega, true, 'Mega changes the Pokémon');
    assertEqual(charizard.name, 'Charizard-Mega-X', 'Mega form name applied');
    assertEqual(instance.getGimmickOptions(0), [], 'Mega button disappears after use');

    await instance.applyActionGimmick({ side: 'player', slot: 1, pokemon: gardevoir, gimmick: 'tera', move: gardevoir.moves[0], moveIndex: 0 }, events);
    assertEqual(battle.playerTeraUsed, true, 'Tera marks playerTeraUsed');
    assertEqual(gardevoir.isTerastallized, true, 'Tera changes the Pokémon');
    assertEqual(gardevoir.types, ['Fairy'], 'Tera changes types to Tera type');

    battle.playerActives = [2, 3];
    assertEqual(instance.getGimmickOptions(0).map((o) => o.type), ['dynamax'], 'Dynamax mon offers DYNAMAX');
    assertEqual(instance.getGimmickOptions(1).map((o) => o.type), ['zmove'], 'Z-move mon offers Z-POWER');

    await instance.applyActionGimmick({ side: 'player', slot: 0, pokemon: duraludon, gimmick: 'dynamax', move: duraludon.moves[0], moveIndex: 0 }, events);
    assertEqual(battle.playerMaxUsed, true, 'Dynamax marks playerMaxUsed');
    assertEqual(duraludon.isDynamaxed, true, 'Dynamax changes the Pokémon');
    assertEqual(instance.getGimmickOptions(0), [], 'Dynamax button disappears after use');

    const zAction = { side: 'player', slot: 1, pokemon: zardZ, gimmick: 'zmove', move: zardZ.moves[0], moveIndex: 0 };
    await instance.applyActionGimmick(zAction, events);
    assertEqual(battle.playerZUsed, true, 'Z-move marks playerZUsed');
    assertEqual(zAction.move.name, 'Inferno Overdrive', 'Z-move converts the selected move');

    // Enemy auto gimmick pick
    battle.enemyUnlocks = { enable_mega: true };
    battle.enemyMegaUsed = false;
    const enemyCharizard = mon({ side: 'enemy', mechanic: 'mega', canMegaEvolve: true, megaTargetId: 'charizardmegax' });
    assertEqual(instance.pickEnemyGimmick(enemyCharizard), 'mega', 'enemy auto-picks Mega when available');

    if (failed > 0) {
        console.error(`[FAIL] doubles-gimmick-test: ${passed} passed, ${failed} failed`);
        process.exit(1);
    }
    console.log(`[PASS] doubles-gimmick-test passed: ${passed}/${passed}`);
})();
