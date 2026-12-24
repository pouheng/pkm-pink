import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';
import { ST_BRIDGE_ROOT } from '../helpers/load-pack-runtime.mjs';

async function loadPlanner() {
  const file = path.resolve(ST_BRIDGE_ROOT, '../dashboard-main/map/transport-planner.js');
  const pokedexFile = path.resolve(ST_BRIDGE_ROOT, '../shared/pokedex-data.js');
  const [source, pokedexSource] = await Promise.all([readFile(file, 'utf8'), readFile(pokedexFile, 'utf8')]);
  const sandbox = { window: {} };
  vm.runInNewContext(pokedexSource, sandbox, { filename: 'pokedex-data.js' });
  sandbox.window.POKEDEX = sandbox.POKEDEX;
  vm.runInNewContext(source, sandbox, { filename: 'transport-planner.js' });
  return sandbox.window.PKMMapTransport;
}

async function loadMapLevel() {
  const file = path.resolve(ST_BRIDGE_ROOT, '../dashboard-main/map/data/mapdata.json');
  const mapData = JSON.parse(await readFile(file, 'utf8'));
  return mapData.levels[0];
}

function point(x, y) {
  return { displayX: x, displayY: y };
}

function partyWithMoves(moves, extra = {}) {
  return {
    slot1: {
      name: 'Pidgeot',
      moves,
      ...extra
    }
  };
}

test('travel planner extracts real map transit stations by network', async () => {
  const planner = await loadPlanner();
  const level = await loadMapLevel();
  const stations = planner.extractStations(level);
  const byId = Object.fromEntries(stations.map((station) => [station.id, station]));
  assert.equal(stations.filter((station) => station.network === 'loop').length, 5);
  assert.equal(stations.filter((station) => station.network === 'sea').length, 3);
  assert.equal(stations.filter((station) => station.network === 'sky').length, 3);
  assert.equal(byId.Central_Hub.x, 1);
  assert.equal(byId.Central_Hub.y, -4);
  assert.equal(byId.Electro_Avenue.x, 15);
  assert.equal(byId.Electro_Avenue.y, -19);
  assert.equal(byId.Summit_Dojo_POINT.name, 'Summit Dojo Point');
});

test('short map moves always walk even with Fly and bicycle', async () => {
  const planner = await loadPlanner();
  const plan = planner.planTravel({
    from: point(0, 0),
    to: point(2, 1),
    party: partyWithMoves(['Tackle', 'Fly', null, null]),
    bag: { items: { bicycle: 1 } },
    stations: []
  });
  assert.equal(plan.distance, 3);
  assert.equal(plan.mode, 'walk');
  assert.equal(plan.transit, null);
  assert.equal(plan.durationMinutes, 18);
  assert.equal(plan.durationText, '18 分鐘');
  assert.equal(plan.flyAvailable, true);
  assert.equal(plan.bicycleAvailable, true);
  assert.match(planner.formatTravelPlan(plan), /預估時間：約 18 分鐘/);
});

test('medium map moves use the bicycle when no Pokémon can be ridden', async () => {
  const planner = await loadPlanner();
  const plan = planner.planTravel({
    from: point(0, 0),
    to: point(5, 2),
    party: partyWithMoves({ move1: 'Tackle', move2: 'Fly' }, { hp: 0 }),
    bag: { items: { bicycle: 1 } },
    stations: []
  });
  assert.equal(plan.distance, 7);
  assert.equal(plan.mode, 'bike');
  assert.equal(plan.durationMinutes, 14);
  assert.equal(plan.durationText, '14 分鐘');
  assert.equal(plan.transit, null);
});

test('automatic planning picks the shortest estimated duration', async () => {
  const planner = await loadPlanner();
  const stations = [
    { id: 'Far_A', name: 'Far A', network: 'loop', x: 20, y: 0 },
    { id: 'Far_B', name: 'Far B', network: 'loop', x: 27, y: 0 }
  ];
  const plan = planner.planTravel({
    from: point(0, 0),
    to: point(7, 0),
    party: { slot1: { name: 'Groudon', hp: 120, moves: ['Earthquake'] } },
    bag: {},
    stations
  });
  // 徒步 42 分、騎乘 Groudon 11 分、大眾運輸 251 分 → 自動選騎乘寶可夢
  assert.equal(plan.autoMode, 'ride');
  assert.equal(plan.mode, 'ride');
  assert.equal(plan.durationMinutes, 11);
  assert.match(plan.reason, /耗時最短/);
  assert.match(plan.reason, /約 11 分鐘/);
});

test('long map moves use Fly when a party Pokémon knows the move', async () => {
  const planner = await loadPlanner();
  const plan = planner.planTravel({
    from: point(1, -4),
    to: point(15, -19),
    party: partyWithMoves({ move1: 'Tackle', move2: '飛翔' }),
    bag: {},
    stations: []
  });
  assert.equal(plan.mode, 'fly');
  assert.equal(plan.flyUser.name, 'Pidgeot');
  assert.equal(plan.flyUser.move, '飛翔');
  assert.equal(plan.transit, null);
  assert.equal(plan.durationMinutes, 20);
  assert.equal(plan.durationText, '20 分鐘');
  const text = planner.formatTravelPlan(plan);
  assert.match(text, /【移動方式】/);
  assert.match(text, /Pidgeot 使用「飛翔」/);
  assert.match(text, /預估時間：約 20 分鐘/);
});

test('fainted Fly users are ignored', async () => {
  const planner = await loadPlanner();
  const level = await loadMapLevel();
  const plan = planner.planTravel({
    from: point(1, -4),
    to: point(15, -19),
    party: partyWithMoves(['Fly', null, null, null], { hp: 0 }),
    bag: {},
    levelData: level
  });
  assert.equal(plan.mode, 'transit');
});

test('long map moves without Fly or bicycle compute board and alight stations', async () => {
  const planner = await loadPlanner();
  const level = await loadMapLevel();
  const plan = planner.planTravel({
    from: point(1, -4),
    to: point(15, -19),
    party: { slot1: { name: 'Bulbasaur', moves: ['Tackle', 'Growl', null, null] } },
    bag: {},
    levelData: level
  });
  assert.equal(plan.mode, 'transit');
  assert.equal(plan.transit.network, 'loop');
  assert.equal(plan.transit.networkLabel, 'R-Bahn 環線列車');
  assert.equal(plan.transit.board.id, 'Central_Hub');
  assert.equal(plan.transit.alight.id, 'Electro_Avenue');
  assert.equal(plan.transit.accessFrom, 0);
  assert.equal(plan.transit.accessTo, 0);
  assert.equal(plan.durationMinutes, 33);
  assert.equal(plan.durationText, '33 分鐘');
  const text = planner.formatTravelPlan(plan);
  assert.match(text, /交通：搭乘 R-Bahn 環線列車/);
  assert.match(text, /上車：Central Hub \[1, -4\]/);
  assert.match(text, /下車：Electro Avenue \[15, -19\]/);
  assert.match(text, /路線：Central Hub → Electro Avenue/);
  assert.match(text, /預估時間：約 33 分鐘（含步行接駁與候車）/);
});

test('owning a bicycle does not replace transit beyond bicycle range', async () => {
  const planner = await loadPlanner();
  const level = await loadMapLevel();
  const plan = planner.planTravel({
    from: point(1, -4),
    to: point(15, -19),
    party: { slot1: { name: 'Bulbasaur', moves: ['Tackle'] } },
    bag: { bicycle: 1 },
    levelData: level
  });
  assert.equal(plan.mode, 'transit');
  assert.match(plan.reason, /耗時最短/);
  assert.match(plan.reason, /搭乘R-Bahn/);
});

test('bicycle item lookup accepts bag wrappers, aliases and zero-count stacks', async () => {
  const planner = await loadPlanner();
  assert.equal(planner.hasBicycle({ items: { bicycle: 1 } }), true);
  assert.equal(planner.hasBicycle({ 腳踏車: 2 }), true);
  assert.equal(planner.hasBicycle({ Bike: 1 }), true);
  assert.equal(planner.hasBicycle({ bicycle: 0 }), false);
  assert.equal(planner.hasBicycle({}), false);
});

test('manual travel modes override the automatic choice', async () => {
  const planner = await loadPlanner();
  const level = await loadMapLevel();
  const base = {
    from: point(1, -4),
    to: point(15, -19),
    party: partyWithMoves(['Tackle', 'Fly', null, null]),
    bag: { items: { bicycle: 1 } },
    levelData: level
  };
  const auto = planner.planTravel(base);
  assert.equal(auto.mode, 'fly');
  assert.equal(auto.autoMode, 'fly');
  assert.equal(auto.requestedMode, 'auto');

  const walk = planner.planTravel({ ...base, mode: 'walk' });
  assert.equal(walk.mode, 'walk');
  assert.equal(walk.requestedMode, 'walk');
  assert.equal(walk.transit, null);
  assert.match(walk.reason, /玩家選擇徒步/);

  const ride = planner.planTravel({ ...base, mode: 'ride' });
  assert.equal(ride.mode, 'ride');
  assert.equal(ride.rideUser.name, 'Pidgeot');
  assert.equal(ride.transit, null);
  assert.equal(ride.durationMinutes, 44);
  assert.match(planner.formatTravelPlan(ride), /騎乘寶可夢：Pidgeot/);
  assert.match(planner.formatTravelPlan(ride), /預估時間：約 44 分鐘/);
  assert.match(planner.formatTravelPlan(ride), /選擇：玩家手動指定移動方式/);

  const fly = planner.planTravel({ ...base, mode: 'fly' });
  assert.equal(fly.mode, 'fly');
  assert.match(fly.reason, /玩家選擇飛翔/);

  const bike = planner.planTravel({ ...base, mode: 'bike' });
  assert.equal(bike.mode, 'bike');
  assert.match(bike.reason, /玩家選擇騎腳踏車/);

  const transit = planner.planTravel({ ...base, mode: 'transit' });
  assert.equal(transit.mode, 'transit');
  assert.equal(transit.transit.board.id, 'Central_Hub');
  assert.equal(transit.transit.alight.id, 'Electro_Avenue');
  assert.match(transit.reason, /玩家選擇搭乘/);

  const noBike = planner.planTravel({ from: base.from, to: base.to, party: { slot1: { name: 'Bulbasaur', moves: ['Tackle'] } }, bag: {}, levelData: level, mode: 'bike' });
  assert.equal(noBike.requestedMode, 'bike');
  assert.equal(noBike.mode, 'transit');
  assert.equal(noBike.autoMode, 'transit');
  assert.match(noBike.fallbackReason, /背包沒有腳踏車/);

  const noFly = planner.planTravel({ from: base.from, to: base.to, party: { slot1: { name: 'Bulbasaur', moves: ['Tackle'] } }, bag: {}, levelData: level, mode: 'fly' });
  assert.equal(noFly.mode, 'transit');
  assert.match(noFly.fallbackReason, /沒有可用的飛翔招式/);

  const noRide = planner.planTravel({ from: base.from, to: base.to, party: { slot1: { name: 'Pidgeot', moves: ['Fly'], hp: 0 } }, bag: {}, levelData: level, mode: 'ride' });
  assert.equal(noRide.mode, 'transit');
  assert.match(noRide.fallbackReason, /沒有可騎乘的寶可夢/);
});

test('travel choice options list available modes and gate bicycle on ownership', async () => {
  const planner = await loadPlanner();
  const level = await loadMapLevel();
  const withoutBike = planner.buildTravelOptions({
    from: point(1, -4),
    to: point(15, -19),
    party: partyWithMoves(['Tackle', 'Fly', null, null]),
    bag: {},
    levelData: level
  });
  const withoutBikeModes = Array.from(withoutBike, (item) => String(item.mode));
  assert.equal(withoutBikeModes.join(','), 'auto,walk,ride,fly,transit');
  assert.equal(withoutBike[0].value, 'auto');
  assert.match(withoutBike[0].label, /系統自動演算/);
  assert.match(withoutBike[0].label, /飛翔/);
  assert.match(withoutBike[0].label, /約 20 分鐘/);
  assert.equal(withoutBike.some((item) => item.mode === 'bike'), false);
  assert.ok(withoutBike.some((item) => item.mode === 'fly' && /約 20 分鐘/.test(item.label)));

  const withBike = planner.buildTravelOptions({
    from: point(1, -4),
    to: point(15, -19),
    party: partyWithMoves(['Tackle', 'Fly', null, null]),
    bag: { items: { bicycle: 1 } },
    levelData: level
  });
  const withBikeModes = Array.from(withBike, (item) => String(item.mode));
  assert.equal(withBikeModes.join(','), 'auto,walk,ride,fly,bike,transit');
  assert.ok(withBike.some((item) => item.mode === 'bike' && /^腳踏車（約 58 分鐘）/.test(item.label)));

  const bare = planner.buildTravelOptions({
    from: point(0, 0),
    to: point(2, 1),
    party: {},
    bag: {},
    stations: [{ id: 'A', name: 'A', network: 'loop', x: 0, y: 0 }, { id: 'B', name: 'B', network: 'loop', x: 3, y: 1 }]
  });
  const bareModes = Array.from(bare, (item) => String(item.mode));
  assert.equal(bareModes.join(','), 'auto,walk,transit');
});

test('rideable Pokémon use size thresholds with explicit small exceptions', async () => {
  const planner = await loadPlanner();
  assert.equal(planner.RIDE_MIN_HEIGHT_M, 1.0);
  assert.equal(planner.RIDE_MIN_WEIGHT_KG, 30);
  assert.equal(planner.isRideablePokemon({ name: 'Groudon' }), true);
  assert.equal(planner.isRideablePokemon({ name: 'Charizard' }), true);
  assert.equal(planner.isRideablePokemon({ name: 'Snorlax' }), true);
  assert.equal(planner.isRideablePokemon({ name: 'Ivysaur' }), true);
  assert.equal(planner.isRideablePokemon({ name: 'Bulbasaur' }), false);
  assert.equal(planner.isRideablePokemon({ name: 'Pikachu' }), false);
  assert.equal(planner.isRideablePokemon({ name: 'Pidgey' }), false);
  assert.equal(planner.isRideablePokemon({ name: 'Drifloon' }), true);
  assert.equal(planner.isRideablePokemon({ name: '飄飄球' }), true);
  assert.equal(planner.isRideablePokemon({ species: 'Drifloon', nickname: '小飄' }), true);

  const party = {
    slot1: { name: 'Pikachu', species: 'Pikachu' },
    slot2: { name: 'Drifloon', species: 'Drifloon' },
    slot3: { name: 'Groudon', species: 'Groudon' }
  };
  assert.equal(planner.findRideUser(party).name, 'Drifloon');
  assert.equal(planner.findRideUser({
    slot1: { name: 'Groudon', species: 'Groudon', hp: 0 },
    slot2: { name: 'Pikachu', species: 'Pikachu' },
    slot3: { name: 'Charizard', species: 'Charizard' }
  }).name, 'Charizard');
  assert.equal(planner.findRideUser({ slot1: { name: 'Pikachu', species: 'Pikachu' } }), null);

  const smallOnly = planner.planTravel({
    from: point(0, 0),
    to: point(6, 0),
    party: { slot1: { name: 'Pikachu', species: 'Pikachu' } },
    bag: {},
    stations: []
  });
  assert.equal(smallOnly.rideAvailable, false);
  assert.equal(smallOnly.mode, 'walk');

  const options = planner.buildTravelOptions({
    from: point(0, 0),
    to: point(6, 0),
    party: { slot1: { name: 'Pikachu', species: 'Pikachu' } },
    bag: {},
    stations: []
  });
  assert.equal(Array.from(options, (item) => String(item.mode)).join(','), 'auto,walk');
});

test('travel time estimates include transit access walking and waiting', async () => {
  const planner = await loadPlanner();
  assert.equal(planner.formatDurationText(0), '0 分鐘');
  assert.equal(planner.formatDurationText(45), '45 分鐘');
  assert.equal(planner.formatDurationText(60), '1 小時');
  assert.equal(planner.formatDurationText(125), '2 小時 5 分鐘');

  const stations = [
    { id: 'A', name: 'A', network: 'loop', x: 0, y: 0 },
    { id: 'B', name: 'B', network: 'loop', x: 10, y: 0 }
  ];
  const transit = planner.planTravel({
    from: point(2, 0),
    to: point(8, 0),
    party: {},
    bag: {},
    stations,
    mode: 'transit'
  });
  assert.equal(transit.mode, 'transit');
  assert.equal(transit.transit.accessFrom, 2);
  assert.equal(transit.transit.accessTo, 2);
  // 步行接駁 2 格＋2 格＝24 分鐘，候車 4 分鐘，車程 10 格＝10 分鐘
  assert.equal(transit.durationMinutes, 38);
  assert.equal(transit.durationText, '38 分鐘');

  const walkTen = planner.planTravel({ from: point(0, 0), to: point(10, 0), party: {}, bag: {}, stations: [], mode: 'walk' });
  assert.equal(walkTen.durationMinutes, 60);
  assert.equal(walkTen.durationText, '1 小時');
  const flyTen = planner.planTravel({ from: point(0, 0), to: point(10, 0), party: partyWithMoves(['Fly']), bag: {}, stations: [], mode: 'fly' });
  assert.equal(flyTen.durationMinutes, 10);
  assert.equal(flyTen.durationText, '10 分鐘');
});

test('map prompts include the travel plan and receive party and bag state', async () => {
  const planner = await loadPlanner();
  assert.ok(planner.planTravel);
  const mapIndex = await readFile(path.resolve(ST_BRIDGE_ROOT, '../dashboard-main/map/index.html'), 'utf8');
  const plannerIndex = mapIndex.indexOf('transport-planner.js');
  assert.ok(plannerIndex >= 0);
  assert.ok(plannerIndex < mapIndex.indexOf('game.js'));
  assert.match(mapIndex, /id="travel-choice-modal"/);
  assert.match(mapIndex, /id="travel-choice-select"/);
  assert.match(mapIndex, /transport-planner\.js\?v=20261219-rideable/);

  const game = await readFile(path.resolve(ST_BRIDGE_ROOT, '../dashboard-main/map/game.js'), 'utf8');
  assert.match(game, /appendMapTravelPlan\(lines, fromCtx, toCtx, travelMode\)/);
  assert.match(game, /appendMapTravelPlan\(lines,/);
  assert.match(game, /window\.pkmMapPlayerState = \{/);
  assert.match(game, /window\.PKMMapTransport/);
  assert.match(game, /window\.openMapTravelChoiceDialog = function/);
  assert.match(game, /buildTravelOptions/);
  assert.match(game, /選擇移動方式/);
  assert.match(game, /generateJourneyNarrative\(travelMode\)/);
  assert.match(game, /generateMovePrompt\(fromCtx, toCtx, travelMode\)/);
  assert.match(game, /await window\.openMapTravelChoiceDialog/);
  assert.match(game, /pokedex: window\.POKEDEX/);

  const tactical = await readFile(path.resolve(ST_BRIDGE_ROOT, '../dashboard-main/map/tacticalView.js'), 'utf8');
  assert.match(tactical, /window\.buildMapTravelPlan\(fromInfo, toInfo, travelMode\)/);
  assert.match(tactical, /formatTravelPlanLines/);
  assert.match(tactical, /await window\.openMapTravelChoiceDialog/);

  const app = await readFile(path.resolve(ST_BRIDGE_ROOT, '../dashboard-main/app.js'), 'utf8');
  assert.match(app, /party,/);
  assert.match(app, /bag: bagItems/);
  assert.match(app, /map\/index\.html\?v=20261224-relocation-updatevariable/);
});
