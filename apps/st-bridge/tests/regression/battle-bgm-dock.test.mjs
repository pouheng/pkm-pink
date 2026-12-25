import assert from 'node:assert/strict';
import { access, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(HERE, '../../..');

test('Tavern host injects a floating battle BGM ball and dock overlay', async () => {
  const host = await readFile(path.join(APP_ROOT, 'st-bridge/packs/pkm-common/dashboard-host.mvuz.js'), 'utf8');
  assert.match(host, /BGM_BALL_ID/);
  assert.match(host, /BGM_OVERLAY_ID/);
  assert.match(host, /BGM_IFRAME_ID/);
  assert.match(host, /pkm\.mvuz\.bgmBallCollapsed/);
  assert.match(host, /`\$\{appBase\}\/apps\/battle-sim\/bgm\.html`/);
  assert.match(host, /\.attr\('src', BGM_DOCK_URL\)/, 'dock iframe is preloaded so battle can share its player');
  assert.match(host, /pkm-bgm-dock-close/);
  assert.match(host, /type: 'pkm-bgm-open'/);
  assert.match(host, /#\$\{BGM_BALL_ID\}/);
});

test('dedicated BGM dock page reuses the battle playlist UI and system', async () => {
  const html = await readFile(path.join(APP_ROOT, 'battle-sim/bgm.html'), 'utf8');
  assert.match(html, /window\.PKM_BGM_DOCK\s*=\s*true/);
  assert.match(html, /systems\/bgm-system\.js/);
  assert.match(html, /ui\/bgm-playlist\.js/);
  assert.match(html, /bgm-playlist\.css/);
  for (const id of ['bgm-now-title', 'bgm-now-mode', 'bgm-toggle', 'bgm-prev', 'bgm-next', 'bgm-auto-btn', 'bgm-track-list', 'bgm-panel-close']) {
    assert.ok(html.includes(`id="${id}"`), `dock page contains ${id}`);
  }
  const playlistUi = await readFile(path.join(APP_ROOT, 'battle-sim/ui/bgm-playlist.js'), 'utf8');
  assert.match(playlistUi, /window\.PKM_BGM_DOCK/);
  assert.match(playlistUi, /type: 'pkm-bgm-dock-close'/);
  assert.match(playlistUi, /type === 'pkm-bgm-open'/);
  const system = await readFile(path.join(APP_ROOT, 'battle-sim/systems/bgm-system.js'), 'utf8');
  assert.match(system, /PKM_BGM_DOCK/);
  assert.match(system, /BroadcastChannel/);
  assert.match(system, /GYM_LEADER_SWSH/);
  assert.match(system, /LANCE_BW2/);
  assert.ok(system.includes('opp_gym_leader_swsh.mp3'));
  assert.ok(system.includes('opp_lance_bw2.mp3'));
});

test('new Galar gym leader and Lance tracks are bundled locally', async () => {
  for (const [name, minSize] of [['opp_gym_leader_swsh.mp3', 1000000], ['opp_lance_bw2.mp3', 1000000]]) {
    const file = path.join(APP_ROOT, 'battle-sim/data/bgm', name);
    await access(file);
    const info = await stat(file);
    assert.ok(info.size >= minSize, `${name} exists with audio data`);
  }
  const preloader = await readFile(path.join(APP_ROOT, 'battle-sim/systems/preloader.js'), 'utf8');
  assert.ok(preloader.includes("'opp_gym_leader_swsh'"));
  assert.ok(preloader.includes("'opp_lance_bw2'"));
  const index = await readFile(path.join(APP_ROOT, 'battle-sim/index.html'), 'utf8');
  assert.ok(index.includes('bgm-playlist.css?v=20261225-bgm-victory'));
  assert.ok(index.includes('src/main.js?v=20261225-bgm-victory'), 'entry module cache version must be bumped so new BGM imports load');
  const main = await readFile(path.join(APP_ROOT, 'battle-sim/src/main.js'), 'utf8');
  assert.ok(main.includes('bgm-system.js?v=20261225-bgm-victory'));
  assert.ok(main.includes('bgm-playlist.js?v=20261225-bgm-victory'));
});
