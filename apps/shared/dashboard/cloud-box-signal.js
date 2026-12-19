/* ============================================================
   PKM PINK - Box-Link Cloud Box signal coverage
   Shared by PC BOX page and Tactical Bag so both agree on
   whether the cloud box is reachable at the current location.
   ============================================================ */
(function (root) {
    'use strict';

    var PC_SIGNAL_RADIUS = 3;
    var KM_PER_GRID = 0.4;
    var MAP_CENTER_X = 26;
    var MAP_CENTER_Y = 26;
    var GRID_SIZE = 16;

    var scriptSrc = '';
    try {
        if (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) {
            scriptSrc = document.currentScript.src;
        }
    } catch (_) {}

    var state = {
        ready: false,
        loading: null,
        loadFailed: false,
        terminals: []
    };

    function toDisplayCoords(gx, gy) {
        var displayX = gx - MAP_CENTER_X;
        if (displayX >= 0) displayX += 1;
        var displayY = MAP_CENTER_Y - gy - 1;
        if (displayY >= 0) displayY += 1;
        return { x: displayX, y: displayY };
    }

    function getRegionByCoords(x, y) {
        if (Math.abs(x) <= 6 && Math.abs(y) <= 6) return 'Z';
        if (x > 0 && y < 0) return 'N';
        if (x < 0 && y < 0) return 'B';
        if (x > 0 && y > 0) return 'S';
        if (x < 0 && y > 0) return 'A';
        return 'Z';
    }

    function calcDistance(x1, y1, x2, y2) {
        return Math.abs(x1 - x2) + Math.abs(y1 - y2);
    }

    function extractTerminals(mapData) {
        var terminals = [];
        if (!mapData || !Array.isArray(mapData.levels) || !mapData.levels[0]) return terminals;
        var levelData = mapData.levels[0];
        for (var i = 0; i < (levelData.layerInstances || []).length; i += 1) {
            var layer = levelData.layerInstances[i];
            if (!layer || layer.__type !== 'Entities') continue;
            for (var j = 0; j < (layer.entityInstances || []).length; j += 1) {
                var entity = layer.entityInstances[j];
                if (!entity || entity.__identifier !== 'PC_Terminal') continue;
                var px = Array.isArray(entity.px) ? entity.px : [0, 0];
                var worldX = entity.__worldX || px[0] || 0;
                var worldY = entity.__worldY || px[1] || 0;
                var gx = Math.floor(worldX / GRID_SIZE);
                var gy = Math.floor(worldY / GRID_SIZE);
                var display = toDisplayCoords(gx, gy);
                terminals.push({
                    gx: gx,
                    gy: gy,
                    x: display.x,
                    y: display.y,
                    region: getRegionByCoords(display.x, display.y)
                });
            }
        }
        return terminals;
    }

    function setTerminals(terminals) {
        state.terminals = Array.isArray(terminals) ? terminals.slice() : [];
        state.ready = true;
        state.loadFailed = false;
        state.loading = null;
        return state.terminals.slice();
    }

    function setMapData(mapData) {
        return setTerminals(extractTerminals(mapData));
    }

    function resolveMapUrl(options) {
        if (options && options.url) return options.url;
        if (root.PKM_CLOUD_BOX_MAP_URL) return root.PKM_CLOUD_BOX_MAP_URL;
        if (scriptSrc) {
            try {
                return new URL('../../dashboard-main/map/data/mapdata.json?v=20261219-cloud-box-signal', scriptSrc).href;
            } catch (_) {}
        }
        var baseUrl = root.PKM_URL || './';
        return baseUrl + 'map/data/mapdata.json?v=20261219-cloud-box-signal';
    }

    function ensureLoaded(options) {
        if (state.ready) return Promise.resolve(!state.loadFailed);
        if (state.loading) return state.loading;
        var fetchFn = root.fetch || (typeof fetch === 'function' ? fetch : null);
        if (typeof fetchFn !== 'function') {
            state.ready = true;
            state.loadFailed = true;
            state.terminals = [];
            return Promise.resolve(false);
        }
        var url = resolveMapUrl(options);
        var loading = Promise.resolve()
            .then(function () { return fetchFn(url); })
            .then(function (response) {
                if (!response || !response.ok) throw new Error('Box-Link map data unavailable');
                return response.json();
            })
            .then(function (mapData) {
                setMapData(mapData);
                return true;
            })
            .catch(function () {
                state.ready = true;
                state.loadFailed = true;
                state.terminals = [];
                state.loading = null;
                return false;
            });
        state.loading = loading;
        return loading;
    }

    function isLoaded() {
        return state.ready === true;
    }

    function getTerminalCount() {
        return state.terminals.length;
    }

    function getStatus(playerX, playerY) {
        var x = Number(playerX);
        var y = Number(playerY);
        if (!Number.isFinite(x)) x = 0;
        if (!Number.isFinite(y)) y = 0;

        var playerRegion = getRegionByCoords(x, y);
        if (playerRegion === 'Z') {
            return { covered: true, reason: 'ZENITH_FULL_COVERAGE', region: 'Z' };
        }

        if (!state.ready) {
            return {
                covered: false,
                reason: 'LOADING',
                region: playerRegion,
                nearestTerminal: null,
                nearestDistance: Infinity
            };
        }

        for (var i = 0; i < state.terminals.length; i += 1) {
            var terminal = state.terminals[i];
            var dist = calcDistance(x, y, terminal.x, terminal.y);
            if (dist <= PC_SIGNAL_RADIUS) {
                return {
                    covered: true,
                    reason: 'PC_TERMINAL_RANGE',
                    terminal: terminal,
                    nearestTerminal: terminal,
                    nearestDistance: dist,
                    distance: dist,
                    region: playerRegion
                };
            }
        }

        var nearestDist = Infinity;
        var nearestTerminal = null;
        for (var j = 0; j < state.terminals.length; j += 1) {
            var item = state.terminals[j];
            var candidate = calcDistance(x, y, item.x, item.y);
            if (candidate < nearestDist) {
                nearestDist = candidate;
                nearestTerminal = item;
            }
        }

        return {
            covered: false,
            reason: 'OUT_OF_RANGE',
            region: playerRegion,
            nearestTerminal: nearestTerminal,
            nearestDistance: nearestDist
        };
    }

    function getDbLocation(db) {
        var loc = (db && db.world_state && db.world_state.location) ||
            (db && db.world && db.world.location) || {};
        var x = Number(loc.x);
        var y = Number(loc.y);
        if (!Number.isFinite(x)) x = 0;
        if (!Number.isFinite(y)) y = 0;
        return { x: x, y: y };
    }

    function getStatusForDb(db) {
        var loc = getDbLocation(db);
        return getStatus(loc.x, loc.y);
    }

    function buildOfflineOverlay(status, playerX, playerY) {
        var info = status || {};
        var nearestDist = info.nearestDistance !== Infinity && Number.isFinite(Number(info.nearestDistance))
            ? (Number(info.nearestDistance) * KM_PER_GRID).toFixed(1)
            : '???';
        var nearestCoords = info.nearestTerminal
            ? '[' + info.nearestTerminal.x + ', ' + info.nearestTerminal.y + ']'
            : '[N/A]';
        var radiusKm = (PC_SIGNAL_RADIUS * KM_PER_GRID).toFixed(1);
        return `
            <div class="box-offline-overlay">
                <div class="boo-bg-deco">SIGNAL LOST</div>
                <div class="boo-content">
                    <div class="boo-icon-wrap"><svg class="boo-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10" stroke-opacity="0.2"></circle><path d="M1 1l22 22" class="slash-line"></path><path d="M4.93 4.93L19.07 19.07" stroke-width="8" stroke="#fff"></path><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55" opacity="0.6"></path><path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"></path><path d="M10.71 5.05A16 16 0 0 1 22.58 9"></path><path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"></path><path d="M8.53 16.11a6 6 0 0 1 6.95 0"></path></svg></div>
                    <div class="boo-title">SIGNAL LOST</div><span class="boo-code">/// 0x0000_OUT_OF_RANGE ///</span>
                    <div class="boo-alert-box"><div class="boo-main-reason">Box-Link 信号塔超出覆盖范围</div><div class="boo-hint">当前位置 [${playerX}, ${playerY}] 不在任何 PC_Terminal 信号范围内<br>最近信号塔: ${nearestCoords} (${nearestDist} km)<br>信号覆盖半径: ${radiusKm} km</div></div>
                </div>
                <div class="boo-terminal"><span>> Scanning for Box-Link terminals... [${getTerminalCount()}] found.</span><span>> Nearest signal: ${nearestDist} km away. Required: ≤${radiusKm} km.</span><span>> Connection failed: ERR_SIGNAL_WEAK</span></div>
            </div>`;
    }

    function buildBagOfflineNotice(status, playerX, playerY) {
        var info = status || {};
        var loading = info.reason === 'LOADING';
        if (loading) {
            return '<div class="pkm-bag-box-offline is-loading" data-box-offline="1">' +
                '<div class="pkm-bag-box-offline-code">BOX-LINK // SCANNING</div>' +
                '<strong>正在連線 Box-Link 訊號…</strong>' +
                '<span>正在確認目前位置是否在 PC_Terminal 訊號範圍內，請稍候。</span>' +
                '</div>';
        }
        var nearestDist = info.nearestDistance !== Infinity && Number.isFinite(Number(info.nearestDistance))
            ? (Number(info.nearestDistance) * KM_PER_GRID).toFixed(1)
            : '???';
        var nearestCoords = info.nearestTerminal
            ? '[' + info.nearestTerminal.x + ', ' + info.nearestTerminal.y + ']'
            : '[N/A]';
        var radiusKm = (PC_SIGNAL_RADIUS * KM_PER_GRID).toFixed(1);
        return '<div class="pkm-bag-box-offline" data-box-offline="1">' +
            '<div class="pkm-bag-box-offline-code">SIGNAL LOST // ERR_SIGNAL_WEAK</div>' +
            '<strong>Box-Link 訊號塔超出覆蓋範圍</strong>' +
            '<span>目前位置 [' + playerX + ', ' + playerY + '] 不在任何 PC_Terminal 訊號範圍內，雲端盒子暫時無法存取。</span>' +
            '<span>最近訊號塔：' + nearestCoords + '（' + nearestDist + ' km）· 訊號覆蓋半徑：' + radiusKm + ' km</span>' +
            '<span>請移動到 Z 區或靠近 PC_Terminal 終端塔後再試；隊伍與背包仍可正常使用。</span>' +
            '</div>';
    }

    root.PKMCloudBoxSignal = {
        PC_SIGNAL_RADIUS: PC_SIGNAL_RADIUS,
        KM_PER_GRID: KM_PER_GRID,
        toDisplayCoords: toDisplayCoords,
        getRegionByCoords: getRegionByCoords,
        calcDistance: calcDistance,
        extractTerminals: extractTerminals,
        setTerminals: setTerminals,
        setMapData: setMapData,
        ensureLoaded: ensureLoaded,
        isLoaded: isLoaded,
        getTerminalCount: getTerminalCount,
        getStatus: getStatus,
        getDbLocation: getDbLocation,
        getStatusForDb: getStatusForDb,
        buildOfflineOverlay: buildOfflineOverlay,
        buildBagOfflineNotice: buildBagOfflineNotice
    };
})(typeof globalThis !== 'undefined' ? globalThis : window);
