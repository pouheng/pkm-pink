/**
 * PKM Pink - Map travel planner.
 *
 * Decides how the player actually travels between two map points:
 *   short distance  -> walk
 *   medium + bicycle -> bicycle
 *   long + Fly move  -> Fly
 *   long otherwise   -> public transit (nearest useful board / alight stations)
 *
 * Used by the map iframe prompts before they are sent to the tavern input box.
 */
(function (root) {
    'use strict';

    const GRID_SIZE = 16;
    const MAP_CENTER_X = 26;
    const MAP_CENTER_Y = 26;

    const DEFAULT_THRESHOLDS = {
        walkMax: 3,
        bikeMax: 10,
        flyMin: 10
    };

    const NETWORKS = {
        loop: { label: 'R-Bahn 環線列車', short: '環線列車' },
        sea: { label: 'City-Link 港口航線', short: '港口航線' },
        sky: { label: 'Aero-Taxi 空運', short: '空運' }
    };

    // 地圖 1 格約 0.4 公里；以下為各移動方式的預估時間（分鐘）。
    const TIME_RULES = {
        walkMinutesPerGrid: 6,
        bikeMinutesPerGrid: 2,
        rideMinutesPerGrid: 1.5,
        flyOverheadMinutes: 5,
        flyMinutesPerGrid: 0.5,
        transitWaitMinutes: { loop: 4, sea: 10, sky: 6 },
        transitMinutesPerGrid: { loop: 1, sea: 2, sky: 1 }
    };

    const IDENTIFIER_NETWORK = {
        Transit_Station: 'loop',
        Sea_Route: 'sea',
        Sky_Net: 'sky'
    };

    const STATION_ID_ALIASES = {
        Summit_Dojo_POINT: 'Summit_Dojo_Point',
        Northern_Cemetery: 'Northern_Cemetery_Pad',
        Zenith_HQ: 'Zenith_HQ_Helipad'
    };

    const FLY_MOVE_ALIASES = [
        'fly',
        'hm02',
        '飛翔',
        '飞翔',
        'そらをとぶ'
    ];

    const BICYCLE_ALIASES = [
        'bicycle',
        'bike',
        'acrobike',
        'machbike',
        'rotombike',
        '腳踏車',
        '自行車',
        '自行车',
        '鐵馬'
    ];

    const MODE_LABELS = {
        auto: '系統自動',
        walk: '徒步',
        bike: '腳踏車',
        fly: '飛翔',
        ride: '騎乘寶可夢',
        transit: '大眾運輸'
    };

    const VALID_MODES = ['auto', 'walk', 'bike', 'fly', 'ride', 'transit'];

    const RIDE_MIN_HEIGHT_M = 1.0;
    const RIDE_MIN_WEIGHT_KG = 30;

    // 體型未達門檻但可騎乘的特例（可用英文物種名或中文名）。
    const RIDEABLE_EXCEPTIONS = [
        'drifloon',
        '飄飄球',
        '飘飘球'
    ];

    function toDisplayCoords(gx, gy) {
        let x = gx - MAP_CENTER_X;
        if (x >= 0) x += 1;
        let y = MAP_CENTER_Y - gy - 1;
        if (y >= 0) y += 1;
        return { x, y };
    }

    function normalizeLookup(value) {
        return String(value == null ? '' : value)
            .trim()
            .toLowerCase()
            .replace(/[\s_\-.'’]+/g, '');
    }

    function normalizeStationId(id) {
        const raw = String(id || '').trim();
        return STATION_ID_ALIASES[raw] || raw;
    }

    function stationDisplayName(id) {
        return normalizeStationId(id).replace(/_/g, ' ');
    }

    function finiteNumber(value) {
        const n = Number(value);
        return Number.isFinite(n) ? n : null;
    }

    function pointDisplay(point) {
        const p = point || {};
        const displayX = finiteNumber(p.displayX);
        const displayY = finiteNumber(p.displayY);
        if (displayX != null && displayY != null) return { x: displayX, y: displayY };
        const x = finiteNumber(p.x);
        const y = finiteNumber(p.y);
        if (x != null && y != null) return { x, y };
        const gx = finiteNumber(p.gx);
        const gy = finiteNumber(p.gy);
        if (gx != null && gy != null) return toDisplayCoords(gx, gy);
        return { x: 0, y: 0 };
    }

    function distanceBetween(a, b) {
        const pa = pointDisplay(a);
        const pb = pointDisplay(b);
        return Math.abs(pa.x - pb.x) + Math.abs(pa.y - pb.y);
    }

    function extractStations(levelData) {
        const stations = [];
        const seen = {};
        if (!levelData || !Array.isArray(levelData.layerInstances)) return stations;

        for (const layer of levelData.layerInstances) {
            if (!layer || layer.__type !== 'Entities') continue;
            const entities = Array.isArray(layer.entityInstances) ? layer.entityInstances : [];
            for (const entity of entities) {
                if (!entity) continue;
                const network = IDENTIFIER_NETWORK[entity.__identifier];
                if (!network) continue;
                const id = entity.fieldInstances && entity.fieldInstances[0]
                    ? entity.fieldInstances[0].__value
                    : null;
                if (!id) continue;
                const worldX = finiteNumber(entity.__worldX != null ? entity.__worldX : entity.px && entity.px[0]);
                const worldY = finiteNumber(entity.__worldY != null ? entity.__worldY : entity.px && entity.px[1]);
                if (worldX == null || worldY == null) continue;
                const gx = Math.floor(worldX / GRID_SIZE);
                const gy = Math.floor(worldY / GRID_SIZE);
                const display = toDisplayCoords(gx, gy);
                const key = network + '|' + id + '|' + gx + '|' + gy;
                if (seen[key]) continue;
                seen[key] = true;
                stations.push({
                    id: String(id),
                    name: stationDisplayName(id),
                    network,
                    gx,
                    gy,
                    x: display.x,
                    y: display.y
                });
            }
        }
        return stations;
    }

    function listParty(party) {
        if (Array.isArray(party)) return party.filter(Boolean);
        if (!party || typeof party !== 'object') return [];
        const keys = Object.keys(party);
        keys.sort(function (a, b) {
            const ma = /^slot(\d+)$/i.exec(a);
            const mb = /^slot(\d+)$/i.exec(b);
            if (ma && mb) return Number(ma[1]) - Number(mb[1]);
            if (ma) return -1;
            if (mb) return 1;
            return a.localeCompare(b);
        });
        return keys.map(function (key) { return party[key]; }).filter(Boolean);
    }

    function collectMoveNames(pkm) {
        if (!pkm || typeof pkm !== 'object') return [];
        const raw = pkm.moves;
        const out = [];
        const pushMove = function (move) {
            if (move == null) return;
            if (typeof move === 'string') {
                if (move.trim()) out.push(move.trim());
                return;
            }
            if (typeof move === 'object') {
                const name = move.name || move.cn || move.id || move.move;
                if (name) out.push(String(name));
            }
        };
        if (Array.isArray(raw)) {
            raw.forEach(pushMove);
        } else if (raw && typeof raw === 'object') {
            ['move1', 'move2', 'move3', 'move4'].forEach(function (key) { pushMove(raw[key]); });
        }
        if (Array.isArray(pkm.moveList)) pkm.moveList.forEach(pushMove);
        return out;
    }

    function isFlyMoveName(name) {
        const norm = normalizeLookup(name);
        if (!norm) return false;
        if (FLY_MOVE_ALIASES.indexOf(norm) >= 0) return true;
        return norm.indexOf('hm02') === 0;
    }

    function findFlyUser(party) {
        const list = listParty(party);
        for (const pkm of list) {
            if (!pkm || typeof pkm !== 'object') continue;
            const hp = finiteNumber(pkm.hp != null ? pkm.hp : pkm.currentHp);
            if (hp != null && hp <= 0) continue;
            const move = collectMoveNames(pkm).find(isFlyMoveName);
            if (!move) continue;
            return {
                name: String(pkm.nickname || pkm.name || pkm.species || '寶可夢'),
                move: move
            };
        }
        return null;
    }

    function resolvePokedex(pokedex) {
        if (pokedex && typeof pokedex === 'object') return pokedex;
        if (root && root.POKEDEX && typeof root.POKEDEX === 'object') return root.POKEDEX;
        if (typeof POKEDEX !== 'undefined' && POKEDEX && typeof POKEDEX === 'object') return POKEDEX;
        return null;
    }

    function pokedexCandidateNames(pkm) {
        if (!pkm || typeof pkm !== 'object') return [];
        const primary = [pkm.species, pkm.name, pkm.id]
            .map(function (value) { return String(value == null ? '' : value).trim(); })
            .filter(Boolean);
        if (primary.length) return primary;
        return [pkm.nickname]
            .map(function (value) { return String(value == null ? '' : value).trim(); })
            .filter(Boolean);
    }

    function findPokedexEntry(pkm, pokedex) {
        const dex = resolvePokedex(pokedex);
        if (!dex) return null;
        const candidates = pokedexCandidateNames(pkm);
        for (const candidate of candidates) {
            const raw = candidate.toLowerCase();
            const norm = raw.replace(/[^a-z0-9]/g, '');
            if (norm && dex[norm]) return dex[norm];
            if (dex[raw]) return dex[raw];
        }
        for (const candidate of candidates) {
            const raw = candidate.toLowerCase();
            const norm = raw.replace(/[^a-z0-9]/g, '');
            for (const key of Object.keys(dex)) {
                const entry = dex[key];
                if (!entry || !entry.name) continue;
                const entryName = String(entry.name).toLowerCase();
                if (entryName === raw || entryName.replace(/[^a-z0-9]/g, '') === norm) {
                    return entry;
                }
            }
        }
        return null;
    }

    function isRideablePokemon(pkm, pokedex) {
        if (!pkm || typeof pkm !== 'object') return false;
        const candidateNames = pokedexCandidateNames(pkm);
        if (!candidateNames.length) return false;

        const isException = candidateNames.some(function (name) {
            const norm = normalizeLookup(name);
            return norm && RIDEABLE_EXCEPTIONS.indexOf(norm) >= 0;
        });
        if (isException) return true;

        const dex = resolvePokedex(pokedex);
        if (!dex) return true;
        const entry = findPokedexEntry(pkm, dex);
        if (!entry) return false;
        const heightm = finiteNumber(entry.heightm);
        const weightkg = finiteNumber(entry.weightkg);
        if (heightm == null && weightkg == null) return true;
        if (heightm != null && heightm >= RIDE_MIN_HEIGHT_M) return true;
        if (weightkg != null && weightkg >= RIDE_MIN_WEIGHT_KG) return true;
        return false;
    }

    function findRideUser(party, pokedex) {
        const list = listParty(party);
        for (const pkm of list) {
            if (!pkm || typeof pkm !== 'object') continue;
            const hp = finiteNumber(pkm.hp != null ? pkm.hp : pkm.currentHp);
            if (hp != null && hp <= 0) continue;
            const name = String(pkm.nickname || pkm.name || pkm.species || pkm.id || '').trim();
            if (!name) continue;
            if (!isRideablePokemon(pkm, pokedex)) continue;
            return {
                name,
                species: String(pkm.species || pkm.name || pkm.id || '').trim()
            };
        }
        return null;
    }

    function hasBicycle(bag) {
        if (!bag || typeof bag !== 'object') return false;
        const items = bag.items && typeof bag.items === 'object' ? bag.items : bag;
        return Object.keys(items).some(function (key) {
            if (BICYCLE_ALIASES.indexOf(normalizeLookup(key)) < 0) return false;
            const count = Number(items[key]);
            return Number.isFinite(count) ? count > 0 : Boolean(items[key]);
        });
    }

    function chooseTransit(from, to, stations) {
        const groups = { loop: [], sea: [], sky: [] };
        (Array.isArray(stations) ? stations : []).forEach(function (station) {
            if (!station || !groups[station.network]) return;
            groups[station.network].push(station);
        });

        let best = null;
        ['loop', 'sea', 'sky'].forEach(function (network) {
            const list = groups[network];
            if (list.length < 2) return;
            for (let i = 0; i < list.length; i += 1) {
                for (let j = 0; j < list.length; j += 1) {
                    if (i === j) continue;
                    const board = list[i];
                    const alight = list[j];
                    const accessFrom = distanceBetween(from, board);
                    const rideDistance = distanceBetween(board, alight);
                    const accessTo = distanceBetween(alight, to);
                    const totalDistance = accessFrom + rideDistance + accessTo;
                    const waitMinutes = TIME_RULES.transitWaitMinutes[network] || 0;
                    const rideMinutesPerGrid = TIME_RULES.transitMinutesPerGrid[network] || 1;
                    const totalMinutes = Math.round(
                        accessFrom * TIME_RULES.walkMinutesPerGrid +
                        waitMinutes +
                        rideDistance * rideMinutesPerGrid +
                        accessTo * TIME_RULES.walkMinutesPerGrid
                    );
                    if (!best ||
                        totalMinutes < best.totalMinutes ||
                        (totalMinutes === best.totalMinutes && totalDistance < best.totalDistance)) {
                        best = {
                            network,
                            networkLabel: NETWORKS[network].label,
                            networkShort: NETWORKS[network].short,
                            board,
                            alight,
                            accessFrom,
                            rideDistance,
                            accessTo,
                            totalDistance,
                            totalMinutes
                        };
                    }
                }
            }
        });
        return best;
    }

    function normalizeRequestedMode(mode) {
        const normalized = String(mode == null ? 'auto' : mode).trim().toLowerCase();
        return VALID_MODES.indexOf(normalized) >= 0 ? normalized : 'auto';
    }

    function calculateDurationMinutes(mode, ctx) {
        const context = ctx || {};
        const distance = finiteNumber(context.distance) || 0;
        if (mode === 'walk') {
            return Math.max(distance > 0 ? 1 : 0, Math.round(distance * TIME_RULES.walkMinutesPerGrid));
        }
        if (mode === 'bike') {
            return Math.max(distance > 0 ? 1 : 0, Math.round(distance * TIME_RULES.bikeMinutesPerGrid));
        }
        if (mode === 'ride') {
            return Math.max(distance > 0 ? 1 : 0, Math.round(distance * TIME_RULES.rideMinutesPerGrid));
        }
        if (mode === 'fly') {
            return Math.round(TIME_RULES.flyOverheadMinutes + distance * TIME_RULES.flyMinutesPerGrid);
        }
        if (mode === 'transit' && context.transit) {
            const t = context.transit;
            const preset = finiteNumber(t.totalMinutes);
            if (preset != null) return Math.round(preset);
            const wait = TIME_RULES.transitWaitMinutes[t.network] || 0;
            const rideRate = TIME_RULES.transitMinutesPerGrid[t.network] || 1;
            const accessFrom = finiteNumber(t.accessFrom) || 0;
            const accessTo = finiteNumber(t.accessTo) || 0;
            const rideDistance = finiteNumber(t.rideDistance) || 0;
            return Math.round(
                accessFrom * TIME_RULES.walkMinutesPerGrid +
                wait +
                rideDistance * rideRate +
                accessTo * TIME_RULES.walkMinutesPerGrid
            );
        }
        return Math.max(distance > 0 ? 1 : 0, Math.round(distance * TIME_RULES.walkMinutesPerGrid));
    }

    function formatDurationText(minutes) {
        const total = Math.max(0, Math.round(Number(minutes) || 0));
        if (total < 60) return total + ' 分鐘';
        const hours = Math.floor(total / 60);
        const mins = total % 60;
        return mins > 0 ? hours + ' 小時 ' + mins + ' 分鐘' : hours + ' 小時';
    }

    function planTravel(options) {
        const opts = options || {};
        const from = opts.from || {};
        const to = opts.to || {};
        const thresholds = Object.assign({}, DEFAULT_THRESHOLDS, opts.thresholds || {});
        const distance = distanceBetween(from, to);
        const party = opts.party || {};
        const bag = opts.bag || {};
        const pokedex = resolvePokedex(opts.pokedex);
        const flyUser = findFlyUser(party);
        const rideUser = findRideUser(party, pokedex);
        const bicycle = hasBicycle(bag);
        const stations = Array.isArray(opts.stations) ? opts.stations : extractStations(opts.levelData);
        const requestedMode = normalizeRequestedMode(opts.mode);
        const transitCandidate = chooseTransit(from, to, stations);

        const makeCandidate = function (candidateMode, candidateTransit, label) {
            return {
                mode: candidateMode,
                transit: candidateTransit || null,
                label: label,
                durationMinutes: calculateDurationMinutes(candidateMode, { distance, transit: candidateTransit })
            };
        };

        let autoChoice = null;
        const consider = function (candidate) {
            if (!candidate) return;
            if (!autoChoice || candidate.durationMinutes < autoChoice.durationMinutes) {
                autoChoice = candidate;
            }
        };

        if (distance <= thresholds.walkMax) {
            autoChoice = makeCandidate('walk', null, '徒步');
        } else {
            consider(makeCandidate('walk', null, '徒步'));
            if (bicycle) consider(makeCandidate('bike', null, '騎腳踏車'));
            if (rideUser) consider(makeCandidate('ride', null, '騎乘寶可夢（' + rideUser.name + '）'));
            if (flyUser && distance >= thresholds.flyMin) {
                consider(makeCandidate('fly', null, '飛翔（' + flyUser.name + '）'));
            }
            if (transitCandidate) {
                consider(makeCandidate('transit', transitCandidate, '搭乘' + transitCandidate.networkLabel));
            }
        }
        if (!autoChoice) autoChoice = makeCandidate('walk', null, '徒步');

        const autoMode = autoChoice.mode;
        const autoTransit = autoChoice.transit;
        const autoReason = distance <= thresholds.walkMax
            ? '短程移動，不使用飛翔也不搭乘交通工具，直接徒步前往。'
            : '系統自動演算比較各可用移動方式後，' + autoChoice.label + '耗時最短（約 ' +
                formatDurationText(autoChoice.durationMinutes) + '）。';

        let mode = autoMode;
        let reason = autoReason;
        let transit = autoTransit;
        let fallbackReason = null;

        if (requestedMode !== 'auto') {
            if (requestedMode === 'walk') {
                mode = 'walk';
                transit = null;
                reason = '玩家選擇徒步前往。';
            } else if (requestedMode === 'bike') {
                if (bicycle) {
                    mode = 'bike';
                    transit = null;
                    reason = '玩家選擇騎腳踏車前往。';
                } else {
                    fallbackReason = '背包沒有腳踏車，改用系統自動演算。';
                }
            } else if (requestedMode === 'fly') {
                if (flyUser) {
                    mode = 'fly';
                    transit = null;
                    reason = '玩家選擇飛翔，由 ' + flyUser.name + ' 使用「' + flyUser.move + '」直飛目的地。';
                } else {
                    fallbackReason = '隊伍沒有可用的飛翔招式，改用系統自動演算。';
                }
            } else if (requestedMode === 'ride') {
                if (rideUser) {
                    mode = 'ride';
                    transit = null;
                    reason = '玩家選擇騎乘寶可夢，由 ' + rideUser.name + ' 載著玩家前往。';
                } else {
                    fallbackReason = '隊伍沒有可騎乘的寶可夢，改用系統自動演算。';
                }
            } else if (requestedMode === 'transit') {
                const selectedTransit = transitCandidate;
                if (selectedTransit) {
                    mode = 'transit';
                    transit = selectedTransit;
                    reason = '玩家選擇搭乘' + selectedTransit.networkLabel + '。';
                } else {
                    fallbackReason = '找不到可用的交通路線，改用系統自動演算。';
                }
            }

            if (fallbackReason) {
                mode = autoMode;
                reason = fallbackReason;
                transit = autoTransit;
            }
        }

        const durationMinutes = calculateDurationMinutes(mode, { distance, transit });

        return {
            mode,
            requestedMode,
            autoMode,
            reason,
            fallbackReason,
            distance,
            durationMinutes,
            durationText: formatDurationText(durationMinutes),
            thresholds,
            from: pointDisplay(from),
            to: pointDisplay(to),
            flyAvailable: Boolean(flyUser),
            flyUser,
            rideAvailable: Boolean(rideUser),
            rideUser,
            bicycleAvailable: bicycle,
            transit
        };
    }

    function modeLabelForPlan(plan) {
        if (!plan || !plan.mode) return MODE_LABELS.auto;
        if (plan.mode === 'transit' && plan.transit) return '大眾運輸・' + (plan.transit.networkShort || plan.transit.networkLabel);
        if (plan.mode === 'fly' && plan.flyUser) return '飛翔（' + plan.flyUser.name + '）';
        if (plan.mode === 'ride' && plan.rideUser) return '騎乘寶可夢（' + plan.rideUser.name + '）';
        return MODE_LABELS[plan.mode] || plan.mode;
    }

    function buildTravelOptions(options) {
        const opts = options || {};
        const base = Object.assign({}, opts, { mode: 'auto' });
        const autoPlan = planTravel(base);
        const walkPlan = planTravel(Object.assign({}, opts, { mode: 'walk' }));
        const transitPlan = planTravel(Object.assign({}, opts, { mode: 'transit' }));
        const list = [
            { mode: 'auto', value: 'auto', label: '系統自動演算（' + modeLabelForPlan(autoPlan) + '・約 ' + autoPlan.durationText + '）', available: true },
            { mode: 'walk', value: 'walk', label: '徒步（約 ' + walkPlan.durationText + '）', available: true }
        ];
        if (autoPlan.rideAvailable) {
            const ridePlan = planTravel(Object.assign({}, opts, { mode: 'ride' }));
            list.push({ mode: 'ride', value: 'ride', label: '騎乘寶可夢（' + autoPlan.rideUser.name + '・約 ' + ridePlan.durationText + '）', available: true });
        }
        if (autoPlan.flyAvailable) {
            const flyPlan = planTravel(Object.assign({}, opts, { mode: 'fly' }));
            list.push({ mode: 'fly', value: 'fly', label: '飛翔（' + autoPlan.flyUser.name + '・' + autoPlan.flyUser.move + '・約 ' + flyPlan.durationText + '）', available: true });
        }
        if (autoPlan.bicycleAvailable) {
            const bikePlan = planTravel(Object.assign({}, opts, { mode: 'bike' }));
            list.push({ mode: 'bike', value: 'bike', label: '腳踏車（約 ' + bikePlan.durationText + '）', available: true });
        }
        if (transitPlan.mode === 'transit' && transitPlan.transit) {
            list.push({ mode: 'transit', value: 'transit', label: '大眾運輸（' + transitPlan.transit.networkLabel + '・約 ' + transitPlan.durationText + '）', available: true });
        }
        return list;
    }

    function coordText(point) {
        const p = pointDisplay(point);
        return '[' + p.x + ', ' + p.y + ']';
    }

    function planDurationText(plan) {
        if (plan && plan.durationText) return plan.durationText;
        if (plan && plan.durationMinutes != null) return formatDurationText(plan.durationMinutes);
        if (plan) return formatDurationText(calculateDurationMinutes(plan.mode, plan));
        return '0 分鐘';
    }

    function formatTravelPlanLines(plan) {
        if (!plan || !plan.mode) return [];
        const lines = ['【移動方式】'];
        const durationText = planDurationText(plan);
        if (plan.mode === 'walk') {
            lines.push('徒步：從 ' + coordText(plan.from) + ' 徒步前往 ' + coordText(plan.to) +
                '（距離 ' + plan.distance + ' 格）。');
            lines.push('預估時間：約 ' + durationText + '。');
            lines.push('判定：' + plan.reason);
            return lines;
        }
        if (plan.mode === 'bike') {
            lines.push('騎乘腳踏車：從 ' + coordText(plan.from) + ' 騎腳踏車前往 ' + coordText(plan.to) +
                '（距離 ' + plan.distance + ' 格）。');
            lines.push('預估時間：約 ' + durationText + '。');
            lines.push('判定：' + plan.reason);
            return lines;
        }
        if (plan.mode === 'fly') {
            const user = plan.flyUser || {};
            lines.push('飛翔：' + (user.name || '隊伍寶可夢') + ' 使用「' + (user.move || '飛翔') +
                '」，從 ' + coordText(plan.from) + ' 直飛 ' + coordText(plan.to) +
                '（距離 ' + plan.distance + ' 格）。');
            lines.push('預估時間：約 ' + durationText + '。');
            if (plan.requestedMode && plan.requestedMode !== 'auto') lines.push('選擇：玩家手動指定移動方式。');
            lines.push('判定：' + plan.reason);
            return lines;
        }
        if (plan.mode === 'ride') {
            const user = plan.rideUser || {};
            lines.push('騎乘寶可夢：' + (user.name || '隊伍寶可夢') + ' 載著玩家，從 ' +
                coordText(plan.from) + ' 前往 ' + coordText(plan.to) +
                '（距離 ' + plan.distance + ' 格）。');
            lines.push('預估時間：約 ' + durationText + '。');
            if (plan.requestedMode && plan.requestedMode !== 'auto') lines.push('選擇：玩家手動指定移動方式。');
            lines.push('判定：' + plan.reason);
            return lines;
        }
        if (plan.mode === 'transit' && plan.transit) {
            const t = plan.transit;
            lines.push('交通：搭乘 ' + t.networkLabel + '。');
            lines.push('上車：' + t.board.name + ' [' + t.board.x + ', ' + t.board.y + ']' +
                (t.accessFrom > 0 ? '（從起點步行 ' + t.accessFrom + ' 格前往車站）' : '（已在站內上車）'));
            lines.push('下車：' + t.alight.name + ' [' + t.alight.x + ', ' + t.alight.y + ']' +
                (t.accessTo > 0 ? '（下車後步行 ' + t.accessTo + ' 格前往目的地）' : '（下車即為目的地）'));
            lines.push('路線：' + t.board.name + ' → ' + t.alight.name + '（車程約 ' + t.rideDistance + ' 格）');
            lines.push('預估時間：約 ' + durationText + '（含步行接駁與候車）。');
            if (plan.requestedMode && plan.requestedMode !== 'auto') lines.push('選擇：玩家手動指定移動方式。');
            lines.push('判定：' + plan.reason);
            return lines;
        }
        return [];
    }

    function formatTravelPlan(plan) {
        return formatTravelPlanLines(plan).join('\n');
    }

    const api = {
        DEFAULT_THRESHOLDS,
        NETWORKS,
        TIME_RULES,
        MODE_LABELS,
        RIDE_MIN_HEIGHT_M,
        RIDE_MIN_WEIGHT_KG,
        RIDEABLE_EXCEPTIONS,
        toDisplayCoords,
        extractStations,
        listParty,
        collectMoveNames,
        isFlyMoveName,
        findFlyUser,
        findRideUser,
        isRideablePokemon,
        hasBicycle,
        distanceBetween,
        chooseTransit,
        normalizeRequestedMode,
        calculateDurationMinutes,
        formatDurationText,
        planTravel,
        modeLabelForPlan,
        buildTravelOptions,
        formatTravelPlanLines,
        formatTravelPlan
    };

    if (root) root.PKMMapTransport = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
