#!/usr/bin/env node
/**
 * =============================================
 * CREATIVE MODE 測試
 * =============================================
 *
 * 用法: node scripts/creative-mode-test.js
 *
 * 驗證創造模式的資料覆蓋、暱稱覆蓋、開關還原與匯入匯出，
 * 並確認關閉時引擎行為與原始資料一致。
 */

// 0. Window shim 必須第一個 import
import './test-shim.js';

// 1. 載入全域資料
import '../../shared/pokedex-data.js';
import { MOVES } from '../data/moves-data.js';
import { BattleState, getPokemonData, getMoveData, Pokemon } from '../engine/battle-engine.js';
import CreativeMode from '../systems/creative-mode.js';

// 讓引擎以裸全域變數找到資料
globalThis.MOVES = MOVES;
globalThis.window.MOVES = MOVES;
globalThis.FALLBACK_MOVES = ['Tackle'];

let totalTests = 0;
let passedTests = 0;
const failures = [];

function assert(condition, testName, detail = '') {
    totalTests++;
    if (condition) {
        passedTests++;
    } else {
        failures.push({ testName, detail });
    }
}

function assertEqual(actual, expected, testName) {
    assert(actual === expected, testName, `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

function testBaseline() {
    const bulba = getPokemonData('Bulbasaur');
    assertEqual(bulba.baseStats.hp, 45, 'baseline bulbasaur HP is 45');
    assertEqual(getMoveData('Thunderbolt').power, 90, 'baseline thunderbolt power is 90');
    assertEqual(CreativeMode.isEnabled(), false, 'creative mode starts disabled');
}

function testSpeciesOverride() {
    CreativeMode.enable();
    assertEqual(CreativeMode.isEnabled(), true, 'creative mode enables');

    CreativeMode.setSpeciesOverride('bulbasaur', { baseStats: { hp: 200, atk: 150 } });
    const bulba = getPokemonData('Bulbasaur');
    assertEqual(bulba.baseStats.hp, 200, 'species HP override applies');
    assertEqual(bulba.baseStats.atk, 150, 'species atk override applies');
    assertEqual(bulba.baseStats.def, 49, 'untouched stat keeps original value');

    CreativeMode.setSpeciesOverride('bulbasaur', { types: ['Fire'], abilities: { 0: 'Blaze' } });
    const bulba2 = getPokemonData('Bulbasaur');
    assertEqual(bulba2.types[0], 'Fire', 'species type override applies');
    assertEqual(bulba2.types.length, 1, 'species type override replaces list');

    CreativeMode.disable();
    const restored = getPokemonData('Bulbasaur');
    assertEqual(restored.baseStats.hp, 45, 'disable restores species HP');
    assertEqual(restored.types[0], 'Grass', 'disable restores species type');
    CreativeMode.enable();
}

function testMoveOverride() {
    CreativeMode.setMoveOverride('thunderbolt', { basePower: 120, type: 'Electric', pp: 20 });
    const tb = getMoveData('Thunderbolt');
    assertEqual(tb.power, 120, 'move power override applies');
    assertEqual(tb.pp, 20, 'move PP override applies');

    CreativeMode.clearMoveOverride('thunderbolt');
    assertEqual(getMoveData('Thunderbolt').power, 90, 'clearing move override restores power');
}

function testCustomSpecies() {
    CreativeMode.addCustomSpecies({
        id: 'testmon',
        name: 'Testmon',
        types: ['Normal'],
        baseStats: { hp: 120, atk: 130, def: 100, spa: 80, spd: 90, spe: 110 },
        abilities: { 0: 'TestPower' }
    });
    const data = getPokemonData('Testmon');
    assert(data !== null, 'custom species is discoverable');
    assertEqual(data.baseStats.atk, 130, 'custom species stats apply');
    assertEqual(CreativeMode.calcBST(data.baseStats), 630, 'custom species BST calculated');

    const pkm = new Pokemon({ name: 'Testmon', lv: 50, moves: ['Tackle'] });
    assertEqual(pkm.ability, 'TestPower', 'custom species ability resolves');

    CreativeMode.removeCustomSpecies('testmon');
    assertEqual(getPokemonData('Testmon'), null, 'custom species removal restores absence');
}

function testNicknameOverride() {
    CreativeMode.setNicknameOverride('小智版甲賀忍蛙', {
        species: 'greninja',
        baseStats: { hp: 72, atk: 145, def: 67, spa: 153, spd: 71, spe: 132 },
        ability: 'Battle Bond',
        item: 'Eevium Z',
        mechanic: 'zmove',
        moves: ['Water Shuriken', 'Night Slash', 'Extrasensory'],
        note: '原作動畫形態還原'
    });

    const resolved = CreativeMode.resolveNickname('小智版甲賀忍蛙');
    assert(resolved !== null, 'nickname override resolves when enabled');

    const pkm = new Pokemon({
        name: 'Greninja',
        nickname: '小智版甲賀忍蛙',
        lv: 50,
        moves: ['Water Shuriken']
    });
    assertEqual(pkm.baseStats.atk, 145, 'nickname override atk applies');
    assertEqual(pkm.baseStats.spa, 153, 'nickname override spa applies');
    assertEqual(pkm.baseStats.spe, 132, 'nickname override spe applies');
    assertEqual(pkm.ability, 'Battle Bond', 'nickname override ability applies');
    assertEqual(pkm.item, 'Eevium Z', 'nickname override item applies');
    assertEqual(pkm.mechanic, 'zmove', 'nickname override mechanic applies');
    assertEqual(pkm.nickname, '小智版甲賀忍蛙', 'nickname is preserved on instance');
    const rule = CreativeMode.resolveNickname('小智版甲賀忍蛙');
    assert(Array.isArray(rule.moves) && rule.moves.length === 3, 'nickname override stores extra pool moves');
    assertEqual(pkm.moves[0].name, 'Water Shuriken', 'nickname override does not replace battle moves');

    const normal = new Pokemon({ name: 'Greninja', lv: 50, moves: ['Water Shuriken'] });
    assertEqual(normal.baseStats.atk, 95, 'non-matching nickname keeps original stats');
    assertEqual(normal.ability, 'Torrent', 'non-matching nickname keeps original ability');

    CreativeMode.disable();
    assertEqual(CreativeMode.resolveNickname('小智版甲賀忍蛙'), null, 'nickname override ignored when disabled');
    const disabled = new Pokemon({ name: 'Greninja', nickname: '小智版甲賀忍蛙', lv: 50, moves: ['Water Shuriken'] });
    assertEqual(disabled.baseStats.atk, 95, 'disabled mode ignores nickname override');
    CreativeMode.enable();
}

function testExportImport() {
    const pack = CreativeMode.exportPack();
    assertEqual(pack.format, 'pkm-creative-pack', 'export pack has correct format');
    assert(pack.data.nicknameOverrides['小智版甲賀忍蛙'], 'export includes nickname override');

    const json = JSON.stringify(pack);
    CreativeMode.resetAll();
    assertEqual(CreativeMode.getNicknameOverrides()['小智版甲賀忍蛙'], undefined, 'reset clears overrides');

    const result = CreativeMode.importPack(json);
    assertEqual(result.ok, true, 'import succeeds');
    assertEqual(result.summary.nicknameOverrides, 1, 'import restores nickname override');
    assert(CreativeMode.getNicknameOverrides()['小智版甲賀忍蛙'], 'imported nickname override present');
}

function testLegacyNicknameFormat() {
    CreativeMode.resetAll();
    const legacy = [{
        speciesId: 658,
        defaultName: '甲賀忍蛙',
        baseStats: { hp: 72, atk: 95, def: 67, spa: 103, spd: 71, spe: 122 },
        nicknameOverrides: [{
            nickname: 'Ash-Greninja',
            customStats: { hp: 72, atk: 145, def: 67, spa: 153, spd: 71, spe: 132 },
            customAbility: 'Battle Bond',
            note: 'legacy format'
        }]
    }];
    const result = CreativeMode.importPack(legacy);
    assertEqual(result.ok, true, 'legacy array format imports');
    const entry = CreativeMode.resolveNickname('Ash-Greninja');
    assert(entry !== null, 'legacy nickname resolves');
    assertEqual(entry.baseStats.atk, 145, 'legacy customStats normalized');
    assertEqual(entry.ability, 'Battle Bond', 'legacy customAbility normalized');
}

function testCustomMoveEffects() {
    CreativeMode.addCustomMove({
        id: 'bouncybubble',
        name: '活活氣泡',
        type: 'Water',
        category: 'Special',
        basePower: 60,
        accuracy: 100,
        pp: 20,
        drain: [1, 2],
        description: '回復造成傷害的50%'
    });
    const md = getMoveData('Bouncy Bubble');
    assertEqual(md.name, '活活氣泡', 'custom move resolves by id despite non-ascii name');
    assert(Array.isArray(md.drain) && md.drain[0] === 1 && md.drain[1] === 2, 'custom move drain effect preserved');
    assertEqual(md.power, 60, 'custom move power');
    const pkm = new Pokemon({ name: 'Eevee', lv: 50, moves: ['Bouncy Bubble'] });
    assertEqual(pkm.moves[0].name, '活活氣泡', 'pokemon can use custom move with effect');
    assertEqual(pkm.moves[0].id, 'bouncybubble', 'custom move keeps lookup id for effect resolution');
    CreativeMode.removeCustomMove('bouncybubble');

    CreativeMode.addCustomMove({
        id: 'testboost',
        name: '九彩昇華',
        type: 'Normal',
        category: 'Status',
        basePower: 0,
        accuracy: true,
        pp: 1,
        boosts: { atk: 2, def: 2, spa: 2, spd: 2, spe: 2 },
        description: '全能力+2'
    });
    const boostMove = getMoveData('Test Boost');
    assert(boostMove.boosts && boostMove.boosts.atk === 2 && boostMove.boosts.spe === 2, 'custom move boosts preserved');
    CreativeMode.removeCustomMove('testboost');
}

function testMediaAndKindResolvers() {
    CreativeMode.addCustomSpecies({
        id: 'mediamon',
        name: 'MediaMon',
        types: ['Normal'],
        baseStats: { hp: 100, atk: 100, def: 100, spa: 100, spd: 100, spe: 100 },
        sprite: 'https://example.com/front.gif',
        backSprite: 'https://example.com/back.gif',
        icon: 'https://example.com/icon.png',
        cry: 'https://example.com/cry.mp3'
    });
    const media = CreativeMode.resolveMedia('MediaMon');
    assert(media !== null, 'resolveMedia finds custom species by display name');
    assertEqual(media.sprite, 'https://example.com/front.gif', 'resolveMedia returns front sprite');
    assertEqual(media.backSprite, 'https://example.com/back.gif', 'resolveMedia returns back sprite');
    assertEqual(media.icon, 'https://example.com/icon.png', 'resolveMedia returns icon');
    assertEqual(media.cry, 'https://example.com/cry.mp3', 'resolveMedia returns cry');
    assertEqual(CreativeMode.resolveMedia('Bulbasaur'), null, 'resolveMedia ignores base species');
    CreativeMode.removeCustomSpecies('mediamon');

    CreativeMode.addCustomMove({
        id: 'testz',
        name: 'Test Z',
        type: 'Normal',
        category: 'Special',
        basePower: 180,
        accuracy: true,
        pp: 1,
        isZ: 'Test Crystal',
        zBaseMove: 'lastresort'
    });
    const z = CreativeMode.resolveCustomZMove({ id: 'lastresort', name: 'Last Resort' }, 'Test Crystal');
    assert(z !== null, 'resolveCustomZMove matches item and base move');
    assertEqual(z.id, 'testz', 'custom Z move keeps id');
    assertEqual(z.power, 180, 'custom Z move power');
    assertEqual(z.isExclusive, true, 'custom Z move is exclusive');
    assertEqual(CreativeMode.resolveCustomZMove({ id: 'lastresort' }, 'Other Item'), null, 'custom Z move ignores wrong item');
    CreativeMode.removeCustomMove('testz');

    CreativeMode.addCustomMove({
        id: 'testmax',
        name: 'Test Max',
        type: 'Fire',
        category: 'Physical',
        basePower: 140,
        accuracy: true,
        pp: 1,
        isMax: 'Charizard'
    });
    const max = CreativeMode.resolveCustomMaxMove('Fire', 'Charizard');
    assert(max !== null, 'resolveCustomMaxMove matches species and type');
    assertEqual(max.id, 'testmax', 'custom Max move keeps id');
    assertEqual(max.power, 140, 'custom Max move power');
    assertEqual(max.isGMax, true, 'species-locked Max move reports G-Max');
    assertEqual(CreativeMode.resolveCustomMaxMove('Water', 'Charizard'), null, 'custom Max move ignores wrong type');
    assertEqual(CreativeMode.resolveCustomMaxMove('Fire', 'Pikachu'), null, 'custom Max move ignores wrong species');
    CreativeMode.removeCustomMove('testmax');
}

function testListSelectors() {
    CreativeMode.enable();
    CreativeMode.addCustomSpecies({
        id: 'listmon',
        name: 'ListMon',
        types: ['Normal'],
        baseStats: { hp: 60, atk: 60, def: 60, spa: 60, spd: 60, spe: 60 }
    });
    CreativeMode.addCustomMove({
        id: 'listmove',
        name: 'List Move',
        type: 'Normal',
        category: 'Physical',
        basePower: 40,
        accuracy: 100,
        pp: 10
    });

    const speciesRow = CreativeMode.listCustomSpecies().find((row) => row.id === 'listmon');
    assert(speciesRow !== undefined, 'listCustomSpecies returns a row per species');
    speciesRow.entry.name = 'Mutated';
    assertEqual(CreativeMode.getSpecies('listmon').name, 'ListMon', 'listCustomSpecies returns copies');

    const moveRow = CreativeMode.listCustomMoves().find((row) => row.id === 'listmove');
    assert(moveRow !== undefined, 'listCustomMoves returns a row per move');
    moveRow.entry.basePower = 999;
    assertEqual(CreativeMode.getMove('listmove').basePower, 40, 'listCustomMoves returns copies');

    CreativeMode.removeCustomSpecies('listmon');
    CreativeMode.removeCustomMove('listmove');
}

function testDefaultPack() {
    CreativeMode.resetAll();
    CreativeMode.loadDefaults();
    const overrides = CreativeMode.getNicknameOverrides();
    assert(overrides['搭檔伊布'], 'default nickname override loaded');
    assert(overrides['赤紅的皮卡丘'], 'default Red Pikachu override loaded');
    const moves = {};
    for (const row of CreativeMode.listCustomMoves()) moves[row.id] = row.entry;
    assert(moves.bouncybubble && moves.buzzybuzz, 'default custom moves loaded');
    assertEqual(moves.bouncybubble.drain[0], 50, 'default bouncy bubble drain preserved');
    assertEqual(overrides['搭檔伊布'].moves.length, 3, 'default partner eevee pool moves');
    assertEqual(overrides['搭檔伊布'].item, '羈絆圍巾', 'default partner eevee holds Bond Scarf');
    assert(moves.rainbownebulanova && moves.rainbownebulanova.self && moves.rainbownebulanova.self.boosts.def === 1, 'default rainbow nebula nova self boosts');
    assertEqual(moves.rainbownebulanova.accuracy, true, 'default rainbow nebula nova is sure-hit');
    assertEqual(moves.rainbownebulanova.isZ, '羈絆圍巾', 'default rainbow nebula nova is a Z move');
    assertEqual(moves.rainbownebulanova.zBaseMove, 'lastresort', 'default rainbow nebula nova base move');
    assertEqual(overrides['搭檔伊布'].mechanic, 'zmove', 'default partner eevee is set to Z-move');
    assertEqual(overrides['搭檔伊布'].baseStats.atk, 75, 'default partner eevee stats');
    assertEqual(moves.pikapapow.name, '皮卡皮卡必殺擊', 'default Pika Papow uses the full Chinese move name');
    assertEqual(moves.pikapapow.basePower, 120, 'default Pika Papow has 120 power');
    assertEqual(overrides['赤紅的皮卡丘'].overrideMoves, true, 'default Red Pikachu replaces battle moves');
    assertEqual(overrides['赤紅的皮卡丘'].baseStats.spe, 120, 'default Red Pikachu partner speed');
    const mega1 = CreativeMode.getSpeciesOverride('garchompmega');
    const mega2 = CreativeMode.getSpeciesOverride('garchompmegaz');
    assert(mega1 && mega2, 'default Garchomp Mega 1 / Mega 2 overrides loaded');
    assertEqual(mega1.baseStats.hp, 108, 'default Garchomp Mega 1 HP');
    assertEqual(mega1.baseStats.atk, 165, 'default Garchomp Mega 1 Atk');
    assertEqual(mega1.baseStats.def, 115, 'default Garchomp Mega 1 Def');
    assertEqual(mega1.baseStats.spa, 105, 'default Garchomp Mega 1 SpA');
    assertEqual(mega1.baseStats.spd, 95, 'default Garchomp Mega 1 SpD');
    assertEqual(mega1.baseStats.spe, 112, 'default Garchomp Mega 1 Spe');
    assertEqual(mega2.baseStats.hp, 108, 'default Garchomp Mega 2 HP');
    assertEqual(mega2.baseStats.atk, 165, 'default Garchomp Mega 2 Atk');
    assertEqual(mega2.baseStats.def, 105, 'default Garchomp Mega 2 Def');
    assertEqual(mega2.baseStats.spa, 90, 'default Garchomp Mega 2 SpA');
    assertEqual(mega2.baseStats.spd, 100, 'default Garchomp Mega 2 SpD');
    assertEqual(mega2.baseStats.spe, 132, 'default Garchomp Mega 2 Spe');
    assertEqual(CreativeMode.calcBST(mega1.baseStats), 700, 'Garchomp Mega 1 BST is 700');
    assertEqual(CreativeMode.calcBST(mega2.baseStats), 700, 'Garchomp Mega 2 BST is 700');
    CreativeMode.resetAll();
}

function testGarchompMegaOverridesApply() {
    CreativeMode.resetAll();
    CreativeMode.loadDefaults();
    CreativeMode.enable();
    assertEqual(getPokemonData('Garchomp-Mega').baseStats.atk, 165, 'creative Garchomp Mega 1 atk applied');
    assertEqual(getPokemonData('Garchomp-Mega').baseStats.spe, 112, 'creative Garchomp Mega 1 speed applied');
    assertEqual(getPokemonData('Garchomp-Mega-Z').baseStats.atk, 165, 'creative Garchomp Mega 2 atk applied');
    assertEqual(getPokemonData('Garchomp-Mega-Z').baseStats.spe, 132, 'creative Garchomp Mega 2 speed applied');
    CreativeMode.disable();
    assertEqual(getPokemonData('Garchomp-Mega').baseStats.atk, 170, 'disabled creative mode restores official Mega 1 atk');
    assertEqual(getPokemonData('Garchomp-Mega-Z').baseStats.atk, 130, 'disabled creative mode restores official Mega 2 atk');
    CreativeMode.resetAll();
}

function testRedPikachuCreativeBuff() {
    if (typeof globalThis.autoDetectMegaEligibility !== 'function') {
        globalThis.autoDetectMegaEligibility = () => {};
        globalThis.window.autoDetectMegaEligibility = globalThis.autoDetectMegaEligibility;
    }
    CreativeMode.resetAll();
    CreativeMode.loadDefaults();
    CreativeMode.enable();

    const encounter = (trainerName) => {
        const battle = new BattleState();
        battle.loadFromJSON({
            enemy: { name: trainerName, id: trainerName.toLowerCase(), type: 'trainer' },
            party: [{ name: 'Pikachu', lv: 50, moves: ['Thunderbolt'] }]
        });
        return battle.enemyParty[0];
    };

    const redPikachu = encounter('Red');
    assertEqual(redPikachu.baseStats.hp, 45, 'Red Pikachu gets partner HP');
    assertEqual(redPikachu.baseStats.atk, 80, 'Red Pikachu gets partner Atk');
    assertEqual(redPikachu.baseStats.spe, 120, 'Red Pikachu gets partner Spe');
    assertEqual(redPikachu.ability, 'Lightning Rod', 'Red Pikachu gets Lightning Rod');
    assertEqual(redPikachu.item, 'Light Ball', 'Red Pikachu holds Light Ball');
    assertEqual(redPikachu.moves.length, 4, 'Red Pikachu gets four signature moves');
    assert(redPikachu.moves.some((move) => move.id === 'zippyzap'), 'Red Pikachu knows Zippy Zap');
    const papow = redPikachu.moves.find((move) => move.id === 'pikapapow');
    assert(papow && papow.power === 120 && getMoveData('Pika Papow').accuracy === true, 'Pika Papow uses creative 120 sure-hit data');

    const bluePikachu = encounter('Blue');
    assertEqual(bluePikachu.baseStats.hp, 35, 'non-Red Pikachu stays normal');
    assertEqual(bluePikachu.ability, 'Static', 'non-Red Pikachu keeps Static');
    assertEqual(bluePikachu.moves[0].name, 'Thunderbolt', 'non-Red Pikachu keeps original moves');

    CreativeMode.disable();
    const redDisabled = encounter('Red');
    assertEqual(redDisabled.baseStats.hp, 35, 'disabled creative mode leaves Red Pikachu normal');
    assertEqual(redDisabled.moves[0].name, 'Thunderbolt', 'disabled creative mode keeps original moves');
    CreativeMode.resetAll();
}

async function main() {
    testBaseline();
    testSpeciesOverride();
    testMoveOverride();
    testCustomSpecies();
    testNicknameOverride();
    testCustomMoveEffects();
    testExportImport();
    testLegacyNicknameFormat();
    testMediaAndKindResolvers();
    testListSelectors();
    testDefaultPack();
    testGarchompMegaOverridesApply();
    testRedPikachuCreativeBuff();

    if (failures.length > 0) {
        console.error(`\n[FAIL] creative-mode-test failed: ${passedTests}/${totalTests} passed`);
        failures.forEach((failure, idx) => {
            console.error(`  ${idx + 1}. ${failure.testName}${failure.detail ? ` -- ${failure.detail}` : ''}`);
        });
        process.exitCode = 1;
        return;
    }

    console.log(`[PASS] creative-mode-test passed: ${passedTests}/${totalTests}`);
}

await main();
