import './test-shim.js';
import fs from 'node:fs';
import '../systems/growth-system.js';

let passed = 0;
let failed = 0;
function assert(condition, label) {
    if (condition) { passed += 1; return; }
    failed += 1;
    console.error(`[FAIL] ${label}`);
}

function makeBattle(trainer, enemyLevels, playerLevels = [75, 76, 72, 74, 76, 76], difficulty = 'expert') {
    return {
        trainer,
        tier: trainer?.tier,
        aiDifficulty: difficulty,
        playerParty: playerLevels.map((lv, i) => ({ name: `P${i}`, cnName: `P${i}`, level: lv, lv })),
        enemyParty: enemyLevels.map((lv, i) => ({ name: `E${i}`, cnName: `E${i}`, level: lv, lv }))
    };
}

globalThis.window.battle = makeBattle({ id: 'morikawa', name: '森川', tier: 3, title: 'trainer' }, [76, 76, 75, 74, 75, 75]);
const winReward = window.calculateBattleReward({ rank: 'C (苦戰)' }, 'win');
assert(winReward.credits > 0 && winReward.credits % 10 === 0, 'trainer victory grants positive C points');
assert(winReward.bp === 0, 'ordinary tier 3 challenger does not grant BP');
const rewardRows = window.formatBattleRewardReport(winReward).join('\n');
assert(rewardRows.includes('<REWARD_SUGGESTION>'), 'reward suggestion block exists');
assert(rewardRows.includes(`"path": "/pkm/player/credits"`), 'reward block gives credits JSONPatch path');
assert(rewardRows.includes(`"value": ${winReward.credits}`), 'reward block includes computed C point value');
assert(rewardRows.includes('不可省略'), 'reward block tells AI it must write the update');
assert(!rewardRows.includes('/pkm/player/bp'), 'ordinary reward has no BP delta');

globalThis.window.battle = makeBattle({ id: 'red', name: '赤紅', tier: 4, title: 'Champion' }, [90, 91, 90, 92, 91, 93], [80, 80, 80, 80, 80, 80]);
const bossReward = window.calculateBattleReward({ rank: 'S' }, 'win');
assert(bossReward.credits > winReward.credits, 'higher tier and rank give more C points');
assert(bossReward.bp > 0, 'tier 4 champion gives BP');
const bossRows = window.formatBattleRewardReport(bossReward).join('\n');
assert(bossRows.includes('"path": "/pkm/player/bp"'), 'prestige reward includes BP delta');

globalThis.window.battle = makeBattle({ id: 'wild', name: '野生寶可夢' }, [10, 10], [10, 10], 'easy');
const wildReward = window.calculateBattleReward({ rank: 'A' }, 'win');
assert(wildReward.credits > 0 && wildReward.bp === 0, 'wild victory grants small C points only');
const lossReward = window.calculateBattleReward({ rank: 'D' }, 'loss');
assert(lossReward.credits === 0 && lossReward.bp === 0, 'loss grants no money');
const lossRows = window.formatBattleRewardReport(lossReward).join('\n');
assert(lossRows.includes('本場無金錢／BP 獎勵'), 'loss reward block explicitly says no reward');

const indexSource = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
assert(indexSource.includes('window.calculateBattleReward'), 'battle report calls calculateBattleReward');
assert(indexSource.includes('window.formatBattleRewardReport'), 'battle report appends reward suggestion block');

if (failed > 0) {
    console.error(`[FAIL] battle-reward-test ${passed} passed, ${failed} failed`);
    process.exit(1);
}
console.log(`[PASS] battle-reward-test passed (${passed} assertions)`);
