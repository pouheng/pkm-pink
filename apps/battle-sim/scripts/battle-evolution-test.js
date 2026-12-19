import './test-shim.js';
import '../../shared/pokedex-data.js';
import { MOVES } from '../data/moves-data.js';
import { FALLBACK_MOVES } from '../data/move-constants.js';
import { Pokemon, getBioEvolutionEligibility, resolveEvolutionTarget } from '../engine/battle-engine.js';

globalThis.MOVES = MOVES;
globalThis.FALLBACK_MOVES = FALLBACK_MOVES;
if (globalThis.window) {
    globalThis.window.MOVES = MOVES;
    globalThis.window.FALLBACK_MOVES = FALLBACK_MOVES;
}

let passed = 0;
let failed = 0;
function assert(condition, message) {
    if (condition) { passed += 1; return; }
    failed += 1;
    console.error(`[FAIL] ${message}`);
}

function makePokemon(name, level, hpPercent, avs = {}, extra = {}) {
    return {
        name,
        species: name,
        cnName: name,
        level,
        currHp: Math.round(100 * hpPercent),
        maxHp: 100,
        isAce: false,
        isMega: false,
        isTransformed: false,
        avs,
        getEffectiveAVs(key) { return Number(this.avs[key]) || 0; },
        ...extra
    };
}

const target = resolveEvolutionTarget('Gabite');
assert(target && target.nextFormName === 'Garchomp', 'Gabite resolves next evolution Garchomp');

const overleveledCrisis = getBioEvolutionEligibility(makePokemon('Gabite', 52, 0.4));
assert(overleveledCrisis && overleveledCrisis.type === 'bio', 'overleveled Gabite evolves in crisis even with 0 AVs');
assert(overleveledCrisis.levelEligible === true && overleveledCrisis.bypassAVs === true, 'overleveled evolution bypasses AV threshold');
assert(overleveledCrisis.targetName === 'Garchomp', 'overleveled target is Garchomp');

const overleveledHealthy = getBioEvolutionEligibility(makePokemon('Gabite', 52, 1.0));
assert(overleveledHealthy === null, 'overleveled Gabite still needs crisis/ace moment');

const overleveledAce = getBioEvolutionEligibility(makePokemon('Gabite', 52, 0.55, {}, { isAce: true }));
assert(overleveledAce && overleveledAce.type === 'bio', 'overleveled Ace triggers at 55% HP');

const underleveledCrisis = getBioEvolutionEligibility(makePokemon('Gabite', 10, 0.4, { trust: 140 }));
assert(underleveledCrisis && underleveledCrisis.type === 'bio', 'underleveled Gabite can breakthrough with AVs and crisis');
assert(underleveledCrisis.levelEligible === false && underleveledCrisis.bypassAVs === false, 'underleveled evolution still checks AVs');

const underleveledNoAvs = getBioEvolutionEligibility(makePokemon('Gabite', 10, 0.4));
assert(underleveledNoAvs === null, 'underleveled Gabite without AVs cannot evolve');

const itemEvo = getBioEvolutionEligibility(makePokemon('Pikachu', 50, 0.4, { trust: 255 }));
assert(itemEvo === null, 'item evolution Pikachu still does not trigger battle bio evolution');

const bondPoke = Object.create(Pokemon.prototype);
Object.assign(bondPoke, {
    name: 'Gabite',
    species: 'Gabite',
    cnName: 'Gabite',
    level: 52,
    currHp: 40,
    maxHp: 100,
    isAce: true,
    isMega: false,
    isTransformed: false,
    avs: { trust: 0, passion: 0, insight: 0, devotion: 0 },
    getEffectiveAVs(key) { return Number(this.avs[key]) || 0; }
});
globalThis.window.battle = { playerParty: [bondPoke] };
assert(bondPoke._checkBondEndureEligibility() === true, 'Bond Endure also allows overleveled evolution without AVs');

if (failed > 0) {
    console.error(`[FAIL] battle-evolution-test ${passed} passed, ${failed} failed`);
    process.exit(1);
}
console.log(`[PASS] battle-evolution-test passed (${passed} assertions)`);
