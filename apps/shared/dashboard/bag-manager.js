/* ============================================================
   PKM PINK - Tactical Bag Manager
   Shared by dashboard-main and dashboard-universal.
   All edits are staged in a client draft; nothing is written to
   MVU until the player presses "結算" (single merged action + one
   Tavern input message).
   ============================================================ */
(function (root) {
    'use strict';

    var STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
    var STAT_LABELS = { hp: 'HP', atk: '攻擊', def: '防禦', spa: '特攻', spd: '特防', spe: '速度' };
    var NATURES = [
        'Adamant', 'Bashful', 'Bold', 'Brave', 'Calm', 'Careful', 'Docile', 'Gentle', 'Hardy',
        'Hasty', 'Impish', 'Jolly', 'Lax', 'Lonely', 'Mild', 'Modest', 'Naive', 'Naughty',
        'Quiet', 'Quirky', 'Rash', 'Relaxed', 'Sassy', 'Serious', 'Timid'
    ];
    var WONDER_TRADE_COOLDOWN_MS = 5 * 60 * 1000;
    var WONDER_TRADE_FX_MS = 3600;
    var IV_CROWN_ICON = '<svg viewBox="0 0 16 12" aria-hidden="true" focusable="false"><path d="M1.5 10.2 2.7 3.4l3 2.6L8 1.4l2.3 4.6 3-2.6 1.2 6.8z" fill="currentColor"/></svg>';
    var WONDER_TRADE_STORAGE_KEY = 'pkm.mvuz.wonderTradeCooldownUntil';
    // 只允許一般形態與地區形態；超極巨化、Mega、原始回歸、換屬性道具形態等特殊形態不進奇蹟交換池。
    var WONDER_TRADE_ALLOWED_FORMES = {
        Alola: true,
        Galar: true,
        Hisui: true,
        Paldea: true
    };

    function install(config) {
        config = config || {};
        var getDb = config.getDb || function () { return root.db; };
        var product = config.product || 'dashboard';
        var inputSource = config.bagInputSource || (product + ':bag');
        var now = typeof config.now === 'function' ? config.now : function () { return Date.now(); };
        var wonderTradeCooldownUntil = 0;

        var draft = null;
        var ui = {
            open: false,
            tab: 'inventory',
            invPanel: 'party',
            selectedBagItem: null,
            selection: null,
            selectedMon: null,
            tradeOfferKey: '',
            tradeCode: '',
            tradePaste: '',
            wonderKey: '',
            mintSelect: '',
            shopId: null,
            shopCurrency: 'C',
            minigameStat: null,
            settling: false,
            pendingCollapsed: null,
            camp: null
        };
        var overlayBound = false;
        var messageBound = false;
        var lastRenderedTab = null;
        var CAMP_PANTRY_STORAGE_KEY = 'pkm.camp.pantry.v1';
        var campPantryWork = null;

        function newCampState() {
            return {
                group: 'curry',
                selected: [],
                focus: null,
                result: null,
                wild: [],
                cookFx: false
            };
        }
        ui.camp = newCampState();

        function clone(v) {
            if (v === undefined || v === null) return v;
            return JSON.parse(JSON.stringify(v));
        }

        function escapeHtml(value) {
            if (typeof root.escapeHtml === 'function') return root.escapeHtml(value);
            return String(value == null ? '' : value)
                .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
        }

        function clamp(n, min, max) {
            n = Number(n);
            if (!Number.isFinite(n)) n = min;
            return Math.max(min, Math.min(max, n));
        }

        function stableStringify(value) {
            if (Array.isArray(value)) return '[' + value.map(stableStringify).join(',') + ']';
            if (value && typeof value === 'object') {
                return '{' + Object.keys(value).sort().filter(function (k) { return value[k] !== undefined; })
                    .map(function (k) { return JSON.stringify(k) + ':' + stableStringify(value[k]); }).join(',') + '}';
            }
            return JSON.stringify(value === undefined ? null : value);
        }

        function sameValue(a, b) {
            return stableStringify(a) === stableStringify(b);
        }

        function stripPosition(mon) {
            if (!mon) return mon;
            var copy = clone(mon);
            delete copy.slot;
            delete copy.isLead;
            return copy;
        }

        function monIdentityKey(mon) {
            if (!mon || !mon.name) return '';
            var species = String(mon.species || mon.name || '').trim().toLowerCase();
            var name = String(mon.name || '').trim().toLowerCase();
            var nickname = String(mon.nickname || '').trim().toLowerCase();
            var gender = String(mon.gender || '').trim().toLowerCase();
            return [species, name, nickname, gender].join('|');
        }

        function notify(message, type) {
            if (typeof root.showMovePoolNotification === 'function') {
                root.showMovePoolNotification(message, type || 'info');
            } else if (typeof root.showDashboardNotice === 'function') {
                root.showDashboardNotice(type === 'error' ? 'ERROR' : 'TACTICAL BAG', message, type !== 'error');
            }
        }

        function catalog() {
            return root.PKM_BAG_CATALOG || null;
        }

        function itemDef(key) {
            var c = catalog();
            if (!c || !key) return null;
            return c.getItem(key);
        }

        function itemId(key) {
            var def = itemDef(key);
            return def ? def.id : String(key || '').trim();
        }

        function itemDisplayName(key) {
            var def = itemDef(key);
            return def ? (def.cn || def.name || def.id) : String(key || '');
        }

        function itemIconUrl(key) {
            var def = itemDef(key);
            var slugSource = def ? (def.name || def.id) : String(key || '');
            if (typeof root.getItemIconUrl === 'function') return root.getItemIconUrl(slugSource);
            return 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/' +
                slugSource.toLowerCase().replace(/[\s_]+/g, '-').replace(/[^a-z0-9-]/g, '') + '.png';
        }

        function itemIconFallback(key) {
            var def = itemDef(key);
            var slugSource = def ? (def.name || def.id) : String(key || '');
            if (typeof root.getItemIconUrlPS === 'function') return root.getItemIconUrlPS(slugSource);
            return 'https://play.pokemonshowdown.com/sprites/itemicons/' +
                slugSource.toLowerCase().replace(/[^a-z0-9]/g, '') + '.png';
        }

        function itemIconFallbackDB(key) {
            var def = itemDef(key);
            var slugSource = def ? (def.name || def.id) : String(key || '');
            if (typeof root.getItemIconUrlDB === 'function') return root.getItemIconUrlDB(slugSource);
            return 'https://img.pokemondb.net/sprites/items/' +
                slugSource.toLowerCase().replace(/[\s_]+/g, '-').replace(/[^a-z0-9-]/g, '') + '.png';
        }

        function itemImgHtml(key, cls) {
            var def = itemDef(key);
            var name = def ? (def.name || def.id) : key;
            var url = itemIconUrl(key);
            var fallback = itemIconFallback(key);
            var fallbackDB = itemIconFallbackDB(key);
            return '<img class="' + (cls || '') + '" src="' + escapeHtml(url) + '" alt="' + escapeHtml(name) +
                '" data-fb-ps="' + escapeHtml(fallback) + '" data-fb-db="' + escapeHtml(fallbackDB) +
                '" onerror="if(!this.dataset.t){this.dataset.t=1;this.src=this.dataset.fbPs;}else if(!this.dataset.t2){this.dataset.t2=1;this.src=this.dataset.fbDb;}else{this.onerror=null;this.style.visibility=\'hidden\';}" />';
        }

        function displayPkmName(pkm) {
            if (!pkm) return '';
            if (pkm.nickname) return pkm.nickname;
            var species = pkm.species || pkm.name || '';
            if (root.Locale && typeof root.Locale.pokemon === 'function') {
                var translated = root.Locale.pokemon(species);
                if (translated) return translated;
            }
            return species;
        }

        function spriteSlugFor(species) {
            if (typeof root.buildSpriteSlug === 'function') {
                try { return root.buildSpriteSlug(species) || ''; } catch (_) {}
            }
            return String(species || '').trim().toLowerCase()
                .replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
        }

        function spriteUrlsFor(pkm) {
            var species = pkm && (pkm.species || pkm.name) || '';
            var urls = [];
            function push(url) {
                if (!url) return;
                url = String(url);
                if (urls.indexOf(url) < 0) urls.push(url);
            }
            var hasCustom = false;
            try {
                if (typeof root.getCustomSpeciesIcon === 'function') {
                    var custom = root.getCustomSpeciesIcon(species);
                    if (custom) { hasCustom = true; push(custom); }
                }
            } catch (_) {}
            if (!hasCustom) {
                try {
                    if (typeof root.getSpriteUrl === 'function') push(root.getSpriteUrl(species));
                } catch (_) {}
                if (typeof root.getSpriteFallbackUrls === 'function') {
                    try {
                        (root.getSpriteFallbackUrls(species) || []).forEach(push);
                    } catch (_) {}
                }
                var slug = spriteSlugFor(species);
                if (slug) {
                    // 主圖缺漏時（例如 SV 未收錄的堅盾劍怪）依序退回 HOME、劍盾與 Showdown 圖鑑圖。
                    push('https://img.pokemondb.net/sprites/home/normal/' + slug + '.png');
                    push('https://img.pokemondb.net/sprites/sword-shield/normal/' + slug + '.png');
                    push('https://play.pokemonshowdown.com/sprites/dex/' + slug + '.png');
                }
            }
            return urls;
        }

        function spriteUrl(pkm) {
            return spriteUrlsFor(pkm)[0] || '';
        }

        function spriteImgHtml(pkm, cls, alt, loading) {
            var urls = spriteUrlsFor(pkm);
            var attrs = ' src="' + escapeHtml(urls[0] || '') + '"';
            if (urls.length > 1) {
                attrs += ' data-sprite-fallbacks="' + escapeHtml(urls.slice(1).join('|')) + '"';
                attrs += ' onerror="if(!this.dataset.spriteFallbacks){this.onerror=null;return;}var q=this.dataset.spriteFallbacks.split(\'|\'),i=Number(this.dataset.spriteIndex||0);if(i<q.length){this.dataset.spriteIndex=String(i+1);this.src=q[i];}else{this.onerror=null;this.style.visibility=\'hidden\';}"';
            }
            return '<img class="' + escapeHtml(cls || '') + '"' + attrs +
                ' alt="' + escapeHtml(alt || '') + '"' +
                (loading ? ' loading="' + escapeHtml(loading) + '"' : '') +
                ' draggable="false" />';
        }

        function emptyEvs() {
            return { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
        }

        function normalizeBag(input) {
            var src = input && typeof input === 'object' ? input : {};
            if (src.items && typeof src.items === 'object') src = src.items;
            var out = {};
            Object.keys(src).forEach(function (key) {
                var raw = src[key];
                var count = raw && typeof raw === 'object' ? (raw.count != null ? raw.count : raw.qty) : raw;
                count = Math.floor(clamp(count, 0, 999));
                if (count <= 0) return;
                var id = itemId(key);
                out[id] = Math.min(999, (out[id] || 0) + count);
            });
            return out;
        }

        function getPlayer(db) {
            return (db && db.player) || {};
        }

        function getLegacyParty(db) {
            var player = getPlayer(db);
            return (player.party || (db && db.party) || {});
        }

        function getLegacyBox(db) {
            var player = getPlayer(db);
            return (player.box || (db && db.box) || {});
        }

        function getBagSource(db) {
            var player = getPlayer(db);
            if (player.bag) return player.bag;
            if (db && db.bag) return db.bag;
            return { items: {} };
        }

        function createSnapshot(db) {
            var player = getPlayer(db);
            var partySrc = getLegacyParty(db);
            var boxSrc = getLegacyBox(db);
            var party = {};
            for (var i = 1; i <= 6; i += 1) {
                var key = 'slot' + i;
                party[key] = clone(partySrc[key] || { slot: i, name: null });
            }
            var box = {};
            Object.keys(boxSrc).filter(function (k) {
                return /^storage_\d+$/i.test(k) && boxSrc[k] && boxSrc[k].name;
            }).sort().forEach(function (k) {
                box[k] = clone(boxSrc[k]);
            });
            Object.keys(party).forEach(function (k) {
                if (party[k] && party[k].name) ensureStatsMeta(party[k]);
            });
            Object.keys(box).forEach(function (k) {
                if (box[k] && box[k].name) ensureStatsMeta(box[k]);
            });
            return {
                credits: Math.max(0, Math.floor(Number(player.credits) || 0)),
                bp: Math.max(0, Math.floor(Number(player.bp) || 0)),
                bag: normalizeBag(getBagSource(db)),
                party: party,
                box: box
            };
        }

        function startDraft() {
            var db = getDb();
            draft = {
                base: createSnapshot(db),
                work: null,
                campLog: []
            };
            draft.work = clone(draft.base);
            ui.invPanel = 'party';
            ui.pendingCollapsed = null;
            ui.selection = null;
            ui.selectedBagItem = null;
            ui.tradeCode = '';
            ui.tradePaste = '';
            ui.selectedMon = null;
            ui.mintSelect = '';
            ui.tradeOfferKey = '';
            ui.wonderKey = '';
            ui.shopId = null;
            ui.shopCurrency = 'C';
            ui.camp = newCampState();
            campPantryWork = loadCampPantry();
            ui.tab = 'inventory';
        }

        function isUnlocked() {
            var db = getDb();
            return Boolean(db && db.player && db.player.unlocks && db.player.unlocks.enable_tactical_bag === true);
        }

        function postBagHostFullscreen(enabled) {
            try {
                if (root.parent && root.parent !== root && typeof root.parent.postMessage === 'function') {
                    root.parent.postMessage({ type: 'PKM_BAG_FULLSCREEN', fullscreen: enabled === true }, '*');
                }
            } catch (_) {}
        }

        function openTacticalBag(el) {
            if (!isUnlocked()) {
                if (typeof root.triggerBagAccessDenied === 'function') root.triggerBagAccessDenied(el);
                return;
            }
            if (!draft || !ui.open) startDraft();
            ui.open = true;
            ui.tab = ui.tab || 'inventory';
            ensurePokedexLoaded();
            postBagHostFullscreen(true);
            render();
        }

        function closeBag(force) {
            if (!force && draft) {
                var diff = computeDiff();
                if (diff.hasChanges) {
                    if (typeof root.confirm === 'function') {
                        var ok = root.confirm('尚有未結算的變更，關閉將放棄這些變更。確定關閉？');
                        if (!ok) return;
                    }
                }
            }
            ui.open = false;
            draft = null;
            ui.selection = null;
            ui.selectedBagItem = null;
            closeMiniGame();
            postBagHostFullscreen(false);
            var el = document.getElementById('pkm-bag-overlay');
            if (el) el.remove();
            overlayBound = false;
            lastRenderedTab = null;
        }

        function updateDbAfterSettle(diff) {
            // Optimistically mirror the settled draft into the local legacy db.
            // The host will also push fresh state from MVU.
            var db = getDb();
            if (!db || !db.player || !draft) return;
            var work = draft.work;
            if (diff.payload.credits !== undefined) db.player.credits = work.credits;
            if (diff.payload.bp !== undefined) db.player.bp = work.bp;
            if (diff.payload.bagItems !== undefined) {
                var bagObj = { items: clone(work.bag) };
                db.player.bag = bagObj;
                if (db.bag) db.bag = clone(bagObj);
            }
            if (diff.payload.partySlots !== undefined) {
                var party = db.player.party || db.party || {};
                for (var i = 1; i <= 6; i += 1) party['slot' + i] = clone(work.party['slot' + i]);
                db.player.party = party;
                if (db.party) db.party = party;
            }
            if (diff.payload.boxSlots !== undefined) {
                var box = {};
                Object.keys(work.box).sort().forEach(function (k, index) {
                    if (work.box[k] && work.box[k].name) {
                        box['storage_' + String(index + 1).padStart(2, '0')] = clone(work.box[k]);
                    }
                });
                db.player.box = box;
                if (db.box) db.box = box;
            }
            if (typeof root.renderDashboard === 'function') root.renderDashboard();
            if (typeof root.renderPartyList === 'function') root.renderPartyList();
            if (typeof root.renderBoxPage === 'function') {
                try { root.renderBoxPage(); } catch (_) {}
            }
        }

        function isEvTrainingLine(line) {
            return /^(?:隊伍 \d+|盒子 #\S+) .*：EV [^：]*$/.test(String(line || ''));
        }

        function escapeRegExp(value) {
            return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        }

        function buildCampSettlementLines(campLog) {
            var out = [];
            (campLog || []).forEach(function (entry) {
                if (!entry) return;
                if (entry.kind === 'cook') {
                    var where = entry.locationName || entry.terrainName || '野外';
                    var line = '在' + where + '做了一頓「' + (entry.dishName || '露營料理') + '」' +
                        (entry.stars ? '（' + entry.stars + ' 星）' : '') +
                        '，和隨行寶可夢一起吃了一餐，大家的羈絆更親近了。';
                    if (entry.wildCount) {
                        line += '香味還吸引了 ' + entry.wildCount + ' 隻野生寶可夢聞香而來。';
                    }
                    out.push(line);
                } else if (entry.kind === 'recruit') {
                    if (entry.dest === 'box') {
                        out.push('收服了野生的' + entry.name + '，透過 Box-Link 送往盒子。');
                    } else {
                        out.push('收服了野生的' + entry.name + '，牠加入了隊伍' +
                            (entry.slot ? ' ' + entry.slot : '') + '。');
                    }
                }
            });
            return out;
        }

        function isCampGeneratedBagLine(line, campLog) {
            var text = String(line || '');
            if (/：羈絆 [^：]*$/.test(text)) return true;
            return (campLog || []).some(function (entry) {
                if (!entry || entry.kind !== 'recruit' || !entry.name) return false;
                var re = new RegExp('：加入 ' + escapeRegExp(entry.name) + '$');
                return re.test(text);
            });
        }

        function buildSettlementNarrative(lines, campLog) {
            var campLines = buildCampSettlementLines(campLog);
            var hasCamp = campLines.length > 0;
            var evLines = [];
            var otherLines = [];
            (lines || []).forEach(function (line) {
                if (hasCamp && isCampGeneratedBagLine(line, campLog)) return;
                if (isEvTrainingLine(line)) evLines.push(line);
                else otherLines.push(line);
            });
            var sections = [];
            if (hasCamp) {
                sections.push('【露營】\n' + campLines.map(function (line) { return '- ' + line; }).join('\n'));
            }
            if (evLines.length) {
                sections.push('【特訓結算】\n' + evLines.map(function (line) { return '- ' + line; }).join('\n'));
            }
            if (otherLines.length || (!evLines.length && !hasCamp)) {
                sections.push('【戰術背包結算】\n' + otherLines.map(function (line) { return '- ' + line; }).join('\n'));
            }
            return sections.join('\n');
        }

        async function settleDraft() {
            if (!draft || ui.settling) return;
            var diff = computeDiff();
            if (!diff.hasChanges) {
                notify('沒有實際變更，無需結算。', 'info');
                closeBag(true);
                return;
            }
            if (typeof root.postPkmAction !== 'function') {
                notify('找不到橋接介面，無法結算。', 'error');
                return;
            }
            ui.settling = true;
            render();
            try {
                await root.postPkmAction('draft.settle', diff.payload);
            } catch (error) {
                console.error('[PKM BAG] settle action failed:', error);
                ui.settling = false;
                notify('結算寫入失敗：' + (error && error.message ? error.message : error), 'error');
                render();
                return;
            }
            var narrative = buildSettlementNarrative(diff.lines, draft.campLog);
            var evTrainingOnly = diff.lines.length > 0 && diff.lines.every(isEvTrainingLine);
            var inputOk = true;
            if (typeof root.postTavernInput === 'function') {
                try {
                    await root.postTavernInput(narrative, { source: inputSource });
                } catch (error2) {
                    inputOk = false;
                    console.error('[PKM BAG] tavern input failed:', error2);
                }
            }
            updateDbAfterSettle(diff);
            if (campPantryWork) saveCampPantry(campPantryWork);
            ui.settling = false;
            closeBag(true);
            if (inputOk) {
                notify(evTrainingOnly ? '特訓已結算，變更已合併送出。' : '戰術背包已結算，變更已合併送出。', 'success');
            } else {
                notify('狀態已寫入，但送出酒館輸入失敗。', 'warning');
            }
        }

        /* ---------------- Draft diff ---------------- */
        function totalEvs(pkm) {
            var meta = pkm && pkm.stats_meta || {};
            var evs = meta.evs;
            if (!evs || typeof evs !== 'object') return Number(meta.ev_level) || 0;
            return STAT_KEYS.reduce(function (sum, k) { return sum + (Number(evs[k]) || 0); }, 0);
        }

        function diffPokemonLine(label, before, after) {
            if (!before || !before.name) {
                if (after && after.name) return label + '：加入 ' + displayPkmName(after);
                return '';
            }
            if (!after || !after.name) return label + '：' + displayPkmName(before) + ' 已移出';
            var nameA = displayPkmName(before);
            var nameB = displayPkmName(after);
            var parts = [];
            var speciesChanged = String(before.species || before.name).toLowerCase() !==
                String(after.species || after.name).toLowerCase() || String(before.name || '').toLowerCase() !== String(after.name || '').toLowerCase();
            if (speciesChanged) {
                parts.push(nameA + ' → ' + nameB);
            }
            if (String(before.item || '') !== String(after.item || '')) {
                parts.push('持有物 ' + (before.item ? itemDisplayName(before.item) : '無') + ' → ' +
                    (after.item ? itemDisplayName(after.item) : '無'));
            }
            var metaA = before.stats_meta || {};
            var metaB = after.stats_meta || {};
            var evA = metaA.evs || {};
            var evB = metaB.evs || {};
            var evParts = [];
            STAT_KEYS.forEach(function (stat) {
                var va = Number(evA[stat]) || 0;
                var vb = Number(evB[stat]) || 0;
                if (va !== vb) evParts.push(STAT_LABELS[stat] + ' ' + va + '→' + vb);
            });
            if (evParts.length) parts.push('EV ' + evParts.join('、'));
            var ivA = metaA.ivs || {};
            var ivB = metaB.ivs || {};
            var ivParts = [];
            STAT_KEYS.forEach(function (stat) {
                var va = Number(ivA[stat]) || 0;
                var vb = Number(ivB[stat]) || 0;
                if (va !== vb) ivParts.push(STAT_LABELS[stat] + ' ' + va + '→' + vb);
            });
            if (ivParts.length) parts.push('IV ' + ivParts.join('、'));
            if (String(before.nature || '') !== String(after.nature || '')) {
                parts.push('性格 ' + (before.nature || '?') + ' → ' + (after.nature || '?'));
            }
            if (String(before.ability || '') !== String(after.ability || '')) {
                parts.push('特性 ' + (before.ability || '?') + ' → ' + (after.ability || '?'));
            }
            if (String(before.gender || '') !== String(after.gender || '')) {
                parts.push('性別 ' + (before.gender || '?') + ' → ' + (after.gender || '?'));
            }
            if (Boolean(before.shiny) !== Boolean(after.shiny)) {
                parts.push(after.shiny ? '變為閃光' : '不再是閃光');
            }
            if (Number(before.lv || 0) !== Number(after.lv || 0)) {
                parts.push('Lv.' + (before.lv || '?') + ' → Lv.' + (after.lv || '?'));
            }
            var avsA = friendshipAvsOf(before);
            var avsB = friendshipAvsOf(after);
            var avsLabels = { trust: '信賴', passion: '熱情', insight: '洞察', devotion: '奉獻' };
            var avsParts = [];
            ['trust', 'passion', 'insight', 'devotion'].forEach(function (k) {
                if (avsA[k] !== avsB[k]) avsParts.push(avsLabels[k] + ' ' + avsA[k] + '→' + avsB[k]);
            });
            if (avsParts.length) parts.push('羈絆 ' + avsParts.join('、'));
            if (!parts.length) {
                // Fallback: if deep comparison says changed but no specific field matched.
                if (!sameValue(before, after)) parts.push('資料更新');
                else return '';
            }
            return label + (speciesChanged ? '' : ' ' + nameA) + '：' + parts.join('、');
        }

        function computeDiff() {
            if (!draft) return { hasChanges: false, payload: {}, lines: [] };
            var base = draft.base;
            var work = draft.work;
            var lines = [];
            var payload = {};

            if (work.credits !== base.credits) {
                payload.credits = work.credits;
                lines.push('C 點：' + base.credits + ' → ' + work.credits);
            }
            if (work.bp !== base.bp) {
                payload.bp = work.bp;
                lines.push('BP：' + base.bp + ' → ' + work.bp);
            }

            var bagChanged = false;
            var bagParts = [];
            var bagKeys = {};
            Object.keys(base.bag).forEach(function (k) { bagKeys[k] = true; });
            Object.keys(work.bag).forEach(function (k) { bagKeys[k] = true; });
            Object.keys(bagKeys).sort().forEach(function (id) {
                var a = base.bag[id] || 0;
                var b = work.bag[id] || 0;
                if (a === b) return;
                bagChanged = true;
                var delta = b - a;
                bagParts.push(itemDisplayName(id) + ' ' + (delta > 0 ? '+' : '') + delta);
            });
            if (bagChanged) {
                payload.bagItems = clone(work.bag);
                lines.push('背包道具：' + bagParts.join('、'));
            }

            var partyChanged = false;
            var partyArray = [];
            var changedPartySlots = [];
            for (var i = 1; i <= 6; i += 1) {
                var key = 'slot' + i;
                var before = base.party[key];
                var after = work.party[key];
                partyArray.push(clone(after));
                if (!sameValue(before, after)) {
                    partyChanged = true;
                    changedPartySlots.push(i);
                }
            }
            if (partyChanged) {
                var handledSlots = {};
                var swapPairs = [];
                function recordSwap(a, b) {
                    if (handledSlots[a] || handledSlots[b]) return;
                    handledSlots[a] = true;
                    handledSlots[b] = true;
                    swapPairs.push([a, b]);
                }
                // Exact position swaps first: the two Pokémon only traded slots (and lead metadata).
                changedPartySlots.forEach(function (a, ai) {
                    if (handledSlots[a]) return;
                    for (var bi = ai + 1; bi < changedPartySlots.length; bi += 1) {
                        var b = changedPartySlots[bi];
                        if (handledSlots[b]) continue;
                        var beforeA = base.party['slot' + a];
                        var beforeB = base.party['slot' + b];
                        var afterA = work.party['slot' + a];
                        var afterB = work.party['slot' + b];
                        if (!beforeA || !beforeA.name || !beforeB || !beforeB.name) continue;
                        if (!afterA || !afterA.name || !afterB || !afterB.name) continue;
                        if (sameValue(stripPosition(beforeA), stripPosition(afterB)) &&
                            sameValue(stripPosition(beforeB), stripPosition(afterA))) {
                            recordSwap(a, b);
                            break;
                        }
                    }
                });
                // Swaps combined with real edits on one of the Pokémon.
                changedPartySlots.forEach(function (a, ai) {
                    if (handledSlots[a]) return;
                    var beforeA = base.party['slot' + a];
                    var afterA = work.party['slot' + a];
                    var idBeforeA = monIdentityKey(beforeA);
                    if (!idBeforeA) return;
                    for (var bi = ai + 1; bi < changedPartySlots.length; bi += 1) {
                        var b = changedPartySlots[bi];
                        if (handledSlots[b]) continue;
                        var beforeB = base.party['slot' + b];
                        var afterB = work.party['slot' + b];
                        var idBeforeB = monIdentityKey(beforeB);
                        if (!idBeforeB || idBeforeA === idBeforeB) continue;
                        if (idBeforeA !== monIdentityKey(afterB) || idBeforeB !== monIdentityKey(afterA)) continue;
                        var uniqueBeforeA = changedPartySlots.filter(function (k) {
                            return monIdentityKey(base.party['slot' + k]) === idBeforeA;
                        }).length === 1;
                        var uniqueBeforeB = changedPartySlots.filter(function (k) {
                            return monIdentityKey(base.party['slot' + k]) === idBeforeB;
                        }).length === 1;
                        var uniqueAfterA = changedPartySlots.filter(function (k) {
                            return monIdentityKey(work.party['slot' + k]) === idBeforeA;
                        }).length === 1;
                        var uniqueAfterB = changedPartySlots.filter(function (k) {
                            return monIdentityKey(work.party['slot' + k]) === idBeforeB;
                        }).length === 1;
                        if (uniqueBeforeA && uniqueBeforeB && uniqueAfterA && uniqueAfterB) {
                            recordSwap(a, b);
                            break;
                        }
                    }
                });
                swapPairs.forEach(function (pair) {
                    var a = pair[0];
                    var b = pair[1];
                    var beforeA = base.party['slot' + a];
                    var beforeB = base.party['slot' + b];
                    var afterA = work.party['slot' + a];
                    var afterB = work.party['slot' + b];
                    lines.push('隊伍 ' + a + ' ↔ 隊伍 ' + b + '：' + displayPkmName(beforeA) + ' ↔ ' +
                        displayPkmName(beforeB) + '（交換位置）');
                    var extraA = diffPokemonLine('隊伍 ' + b, stripPosition(beforeA), stripPosition(afterB));
                    var extraB = diffPokemonLine('隊伍 ' + a, stripPosition(beforeB), stripPosition(afterA));
                    if (extraA) lines.push(extraA);
                    if (extraB) lines.push(extraB);
                });
                changedPartySlots.forEach(function (slotIndex) {
                    if (handledSlots[slotIndex]) return;
                    var before = base.party['slot' + slotIndex];
                    var after = work.party['slot' + slotIndex];
                    var line = diffPokemonLine('隊伍 ' + slotIndex, stripPosition(before), stripPosition(after));
                    if (line) lines.push(line);
                });
                payload.partySlots = partyArray;
            }

            var boxKeys = {};
            Object.keys(base.box).forEach(function (k) { boxKeys[k] = true; });
            Object.keys(work.box).forEach(function (k) { boxKeys[k] = true; });
            var boxChanged = false;
            var boxLines = [];
            Object.keys(boxKeys).sort().forEach(function (k) {
                var before = base.box[k];
                var after = work.box[k];
                if (!sameValue(before, after)) {
                    boxChanged = true;
                    var label = '盒子 #' + (k.replace(/^storage_/i, '') || '?');
                    var line = before && !after ? label + '：' + displayPkmName(before) + ' 已移出'
                        : diffPokemonLine(label, before, after);
                    if (line) boxLines.push(line);
                }
            });
            if (boxChanged) {
                payload.boxSlots = Object.keys(work.box).sort()
                    .map(function (k) { return work.box[k]; })
                    .filter(function (p) { return p && p.name; });
                lines = lines.concat(boxLines);
            }

            var hasChanges = Object.keys(payload).length > 0;
            return { hasChanges: hasChanges, payload: payload, lines: lines };
        }

        /* ---------------- Pokedex ---------------- */
        var pokedexPromise = null;
        function ensurePokedexLoaded() {
            if (root.POKEDEX) return Promise.resolve(root.POKEDEX);
            if (pokedexPromise) return pokedexPromise;
            pokedexPromise = new Promise(function (resolve) {
                try {
                    var script = document.createElement('script');
                    script.src = '../shared/pokedex-data.js?v=20261219-tactical-bag';
                    script.onload = function () { resolve(root.POKEDEX); };
                    script.onerror = function () { resolve(null); };
                    document.head.appendChild(script);
                } catch (_) { resolve(null); }
            });
            return pokedexPromise;
        }

        function findDexEntry(species) {
            var dex = root.POKEDEX;
            if (!dex || !species) return null;
            var raw = String(species).trim().toLowerCase();
            var norm = raw.replace(/[^a-z0-9]/g, '');
            if (dex[norm]) return dex[norm];
            if (dex[raw]) return dex[raw];
            var keys = Object.keys(dex);
            for (var i = 0; i < keys.length; i += 1) {
                var entry = dex[keys[i]];
                if (!entry || !entry.name) continue;
                if (entry.name.toLowerCase() === raw || entry.name.toLowerCase().replace(/[^a-z0-9]/g, '') === norm) {
                    return entry;
                }
            }
            return null;
        }

        function isWonderTradeSpecies(entry) {
            if (!entry || !entry.name || !entry.baseStats) return false;
            if (typeof entry.num !== 'number' || entry.num < 1 || entry.num > 1025) return false;
            if (entry.requiredItem || entry.requiredTeraType) return false;
            if (entry.forme && WONDER_TRADE_ALLOWED_FORMES[entry.forme] !== true) return false;
            if (!entry.forme && entry.baseSpecies) return false;
            return true;
        }

        function pickRandomSpecies(avoid) {
            var dex = root.POKEDEX;
            if (!dex) return null;
            var keys = Object.keys(dex).filter(function (k) {
                var e = dex[k];
                return e && /^[a-z]+$/.test(k) && isWonderTradeSpecies(e);
            });
            if (!keys.length) return null;
            var avoidNorm = String(avoid || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            for (var tries = 0; tries < 8; tries += 1) {
                var key = keys[Math.floor(Math.random() * keys.length)];
                var entry = dex[key];
                var entryNorm = String(entry && entry.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
                if (avoidNorm && (avoidNorm === key || avoidNorm === entryNorm) && tries < 7) continue;
                return entry;
            }
            return dex[keys[Math.floor(Math.random() * keys.length)]];
        }

        function randomIvTable() {
            var ivs = {};
            STAT_KEYS.forEach(function (k) { ivs[k] = Math.floor(Math.random() * 32); });
            return ivs;
        }

        function buildGeneratedPokemon(dexEntry, level, genderHint) {
            var abilityList = dexEntry && dexEntry.abilities
                ? Object.keys(dexEntry.abilities)
                    .filter(function (k) { return k === '0' || k === '1' || k === 'H'; })
                    .map(function (k) { return dexEntry.abilities[k]; })
                    .filter(Boolean)
                : [];
            var ability = abilityList.length ? abilityList[Math.floor(Math.random() * abilityList.length)] : null;
            var gender = 'N';
            if (genderHint) {
                gender = genderHint;
            } else if (dexEntry) {
                var genderSource = dexEntry;
                if (!genderSource.gender && !genderSource.genderRatio && genderSource.baseSpecies) {
                    genderSource = findDexEntry(genderSource.baseSpecies) || genderSource;
                }
                if (genderSource.gender === 'M' || genderSource.gender === 'F' || genderSource.gender === 'N') {
                    gender = genderSource.gender;
                } else if (genderSource.genderRatio) {
                    var ratioM = Number(genderSource.genderRatio.M);
                    var ratioF = Number(genderSource.genderRatio.F);
                    if (ratioM || ratioF) {
                        gender = Math.random() < (ratioM / (ratioM + ratioF)) ? 'M' : 'F';
                    }
                } else {
                    // Showdown 圖鑑未標 gender／genderRatio 時代表一般 50% M／50% F。
                    gender = Math.random() < 0.5 ? 'M' : 'F';
                }
            }
            var ivs = randomIvTable();
            var sum = STAT_KEYS.reduce(function (s, k) { return s + ivs[k]; }, 0);
            var quality = sum >= 160 ? 'high' : (sum >= 110 ? 'medium' : 'low');
            return {
                name: dexEntry ? dexEntry.name : 'Pokemon',
                nickname: null,
                species: dexEntry ? dexEntry.name : 'Pokemon',
                gender: gender,
                lv: clamp(level, 1, 100),
                quality: quality,
                nature: NATURES[Math.floor(Math.random() * NATURES.length)],
                ability: ability,
                shiny: Math.random() < (1 / 64),
                item: null,
                mechanic: null,
                teraType: null,
                isAce: true,
                isLead: false,
                friendship: null,
                moves: { move1: 'Tackle', move2: null, move3: null, move4: null },
                stats_meta: { ivs: ivs, ev_level: 0, evs: emptyEvs() },
                notes: null
            };
        }

        /* ---------------- Draft helpers ---------------- */
        function getMonAt(loc, key) {
            if (!draft) return null;
            if (loc === 'party') return draft.work.party[key] || null;
            if (loc === 'box') return draft.work.box[key] || null;
            return null;
        }

        function setMonAt(loc, key, value) {
            if (!draft) return;
            if (loc === 'party') {
                if (value && value.name) draft.work.party[key] = value;
                else draft.work.party[key] = { slot: Number(key.replace('slot', '')) || 1, name: null };
            } else if (loc === 'box') {
                if (value && value.name) draft.work.box[key] = value;
                else delete draft.work.box[key];
            }
        }

        function nextBoxKey() {
            var max = 0;
            Object.keys(draft.work.box).forEach(function (k) {
                var m = k.match(/^storage_(\d+)$/i);
                if (m) max = Math.max(max, Number(m[1]));
            });
            return 'storage_' + String(max + 1).padStart(2, '0');
        }

        function addItem(id, count) {
            if (!id) return;
            id = itemId(id);
            var next = Math.min(999, (draft.work.bag[id] || 0) + count);
            if (next > 0) draft.work.bag[id] = next;
            else delete draft.work.bag[id];
        }

        function consumeItem(id, count) {
            id = itemId(id);
            var have = draft.work.bag[id] || 0;
            if (have < count) return false;
            if (have === count) delete draft.work.bag[id];
            else draft.work.bag[id] = have - count;
            return true;
        }

        function bagCount(id) {
            return (draft && draft.work.bag[itemId(id)]) || 0;
        }

        function ensureStatsMeta(pkm) {
            if (!pkm) return null;
            if (!pkm.stats_meta || typeof pkm.stats_meta !== 'object') pkm.stats_meta = {};
            var meta = pkm.stats_meta;
            if (!meta.ivs || typeof meta.ivs !== 'object') {
                meta.ivs = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
            } else {
                STAT_KEYS.forEach(function (k) {
                    var v = Number(meta.ivs[k]);
                    meta.ivs[k] = Number.isFinite(v) ? clamp(Math.round(v), 0, 31) : 31;
                });
            }
            if (!meta.evs || typeof meta.evs !== 'object') {
                meta.evs = emptyEvs();
                var legacy = meta.ev_level;
                if (Array.isArray(legacy)) {
                    STAT_KEYS.forEach(function (k, i) { meta.evs[k] = clamp(legacy[i], 0, 252); });
                } else if (legacy && typeof legacy === 'object') {
                    STAT_KEYS.forEach(function (k) { meta.evs[k] = clamp(legacy[k], 0, 252); });
                } else if (Number(legacy) > 0) {
                    var per = Math.min(85, clamp(legacy, 0, 252));
                    STAT_KEYS.forEach(function (k) { meta.evs[k] = per; });
                }
            }
            STAT_KEYS.forEach(function (k) { meta.evs[k] = clamp(Math.floor(Number(meta.evs[k]) || 0), 0, 252); });
            var evTotal = STAT_KEYS.reduce(function (sum, k) { return sum + meta.evs[k]; }, 0);
            while (evTotal > 510) {
                var largest = STAT_KEYS[0];
                for (var s = 1; s < STAT_KEYS.length; s += 1) {
                    if (meta.evs[STAT_KEYS[s]] > meta.evs[largest]) largest = STAT_KEYS[s];
                }
                if (meta.evs[largest] <= 0) break;
                meta.evs[largest] -= 1;
                evTotal -= 1;
            }
            return meta;
        }

        /* ---------------- Inventory actions ---------------- */
        function equipItem(itemKey, loc, key) {
            if (cloudBoxLocBlocked(loc)) return;
            var pkm = getMonAt(loc, key);
            if (!pkm || !pkm.name) { notify('請選擇一隻寶可夢。', 'warning'); return; }
            var id = itemId(itemKey);
            var def = itemDef(id);
            if (!def) { notify('找不到這個道具。', 'warning'); return; }
            if (def.category !== 'held' && def.category !== 'berry') {
                notify(itemDisplayName(id) + ' 不是可攜帶道具。', 'warning'); return;
            }
            if (bagCount(id) <= 0) { notify('背包中已沒有 ' + itemDisplayName(id) + '。', 'warning'); return; }
            if (pkm.item && itemId(pkm.item) === id) {
                notify(displayPkmName(pkm) + ' 已經持有 ' + itemDisplayName(id) + '。', 'info');
                return;
            }
            var oldItem = pkm.item;
            if (oldItem) {
                var oldId = itemId(oldItem);
                if ((draft.work.bag[oldId] || 0) >= 999) {
                    notify('背包中「' + itemDisplayName(oldId) + '」已達 999 上限，無法替換持有物。', 'warning');
                    return;
                }
            }
            consumeItem(id, 1);
            if (oldItem) addItem(itemId(oldItem), 1);
            pkm.item = def.name || id;
            ui.selection = null;
            ui.selectedBagItem = null;
            notify(displayPkmName(pkm) + ' 裝備了 ' + itemDisplayName(id) + '。', 'success');
            render();
        }

        function unequipItem(loc, key) {
            if (cloudBoxLocBlocked(loc)) return;
            var pkm = getMonAt(loc, key);
            if (!pkm || !pkm.name || !pkm.item) { notify('這隻寶可夢沒有持有物。', 'info'); return; }
            var id = itemId(pkm.item);
            if ((draft.work.bag[id] || 0) >= 999) {
                notify('背包中「' + itemDisplayName(id) + '」已達 999 上限，無法收回。', 'warning');
                return;
            }
            addItem(id, 1);
            var name = itemDisplayName(id);
            pkm.item = null;
            ui.selection = null;
            notify(name + ' 已收回背包。', 'success');
            render();
        }

        function swapHeld(fromLoc, fromKey, toLoc, toKey) {
            if (fromLoc !== toLoc || fromKey !== toKey) {
                if (fromLoc === 'box' || toLoc === 'box') {
                    if (cloudBoxUnavailable()) return;
                }
            }
            if (fromLoc === toLoc && fromKey === toKey) { ui.selection = null; render(); return; }
            var from = getMonAt(fromLoc, fromKey);
            var to = getMonAt(toLoc, toKey);
            if (!from || !from.name) { notify('來源沒有寶可夢。', 'warning'); return; }
            if (!to || !to.name) { notify('目標位置是空的。', 'warning'); return; }
            if (!from.item) { notify(displayPkmName(from) + ' 沒有持有物可交換。', 'info'); return; }
            var a = from.item;
            var b = to.item || null;
            from.item = b;
            to.item = a;
            ui.selection = null;
            notify(displayPkmName(from) + ' 與 ' + displayPkmName(to) + ' 交換了持有物。', 'success');
            render();
        }

        function swapPokemon(fromLoc, fromKey, toLoc, toKey) {
            if (fromLoc !== toLoc || fromKey !== toKey) {
                if (fromLoc === 'box' || toLoc === 'box') {
                    if (cloudBoxUnavailable()) return;
                }
            }
            if (fromLoc === toLoc && fromKey === toKey) { ui.selection = null; render(); return; }
            var from = getMonAt(fromLoc, fromKey);
            var to = getMonAt(toLoc, toKey);
            if (!from || !from.name) { notify('來源位置是空的。', 'info'); return; }
            var fromCopy = clone(from);
            var toCopy = to && to.name ? clone(to) : null;
            setMonAt(toLoc, toKey, fromCopy);
            setMonAt(fromLoc, fromKey, toCopy);
            // Normalize slot / lead metadata for display.
            var explicitLead = 0;
            var firstFilled = 0;
            for (var i = 1; i <= 6; i += 1) {
                var p = draft.work.party['slot' + i];
                if (p && p.name) {
                    p.slot = i;
                    if (!firstFilled) firstFilled = i;
                    if (!explicitLead && p.isLead === true) explicitLead = i;
                } else {
                    draft.work.party['slot' + i] = { slot: i, name: null };
                }
            }
            var leadSlot = explicitLead || firstFilled;
            for (var j = 1; j <= 6; j += 1) {
                var partyMon = draft.work.party['slot' + j];
                if (partyMon && partyMon.name) partyMon.isLead = j === leadSlot;
            }
            Object.keys(draft.work.box).forEach(function (k) {
                var p = draft.work.box[k];
                if (p && p.name) { delete p.slot; p.isLead = false; }
            });
            ui.selection = null;
            notify('已交換寶可夢位置。', 'success');
            render();
        }

        function clearSelection() {
            ui.selection = null;
            ui.selectedBagItem = null;
        }

        function selectBagItem(id) {
            id = itemId(id);
            if (ui.selection && ui.selection.kind === 'held') {
                unequipItem(ui.selection.loc, ui.selection.key);
                return;
            }
            if (ui.selectedBagItem === id) ui.selectedBagItem = null;
            else {
                ui.selectedBagItem = id;
                ui.selection = { kind: 'bag', itemId: id };
            }
            render();
        }

        function selectHeld(loc, key) {
            if (cloudBoxLocBlocked(loc)) return;
            var pkm = getMonAt(loc, key);
            if (!pkm || !pkm.item) return;
            if (ui.selection && ui.selection.kind === 'bag') {
                equipItem(ui.selection.itemId, loc, key);
                return;
            }
            if (ui.selectedBagItem) {
                equipItem(ui.selectedBagItem, loc, key);
                return;
            }
            if (ui.selection && ui.selection.kind === 'held') {
                var sel = ui.selection;
                if (sel.loc === loc && sel.key === key) ui.selection = null;
                else swapHeld(sel.loc, sel.key, loc, key);
                render();
                return;
            }
            ui.selection = { kind: 'held', loc: loc, key: key };
            render();
        }

        function clickMonCard(loc, key) {
            if (cloudBoxLocBlocked(loc)) return;
            var pkm = getMonAt(loc, key);
            if (ui.selection && ui.selection.kind === 'bag') {
                equipItem(ui.selection.itemId, loc, key);
                return;
            }
            if (ui.selection && ui.selection.kind === 'held') {
                if (!pkm || !pkm.name) { notify('目標位置是空的。', 'warning'); return; }
                swapHeld(ui.selection.loc, ui.selection.key, loc, key);
                return;
            }
            if (ui.selection && ui.selection.kind === 'mon') {
                swapPokemon(ui.selection.loc, ui.selection.key, loc, key);
                return;
            }
            if (pkm && pkm.name && ui.selectedBagItem) {
                equipItem(ui.selectedBagItem, loc, key);
                return;
            }
            if (pkm && pkm.name) {
                ui.selection = { kind: 'mon', loc: loc, key: key };
                render();
            }
        }

        /* ---------------- Shop ---------------- */
        function buyItem(shopId, currency, id) {
            if (!draft) return;
            var c = catalog();
            var shop = c && c.SHOPS && c.SHOPS[shopId];
            if (!shop) return;
            currency = currency === 'BP' ? 'BP' : 'C';
            var coords = getLocationCoords(getDb());
            var nearby = coords && typeof c.findNearbyShop === 'function'
                ? c.findNearbyShop(coords.x, coords.y)
                : null;
            if (!nearby || !nearby.shop || nearby.shop.id !== shopId) {
                notify('不在這間商店附近，請移動到該地點後再購買。', 'warning');
                return;
            }
            var items = c.listShopItems(shopId, currency);
            var found = null;
            for (var i = 0; i < items.length; i += 1) {
                if (items[i].id === id) { found = items[i]; break; }
            }
            if (!found) { notify('此商店沒有販售這個道具。', 'warning'); return; }
            if (found.buyPrice == null) { notify('此道具尚未開放購買。', 'warning'); return; }
            if ((draft.work.bag[found.id] || 0) >= 999) {
                notify(itemDisplayName(found.id) + ' 已達 999 上限，無法再購買。', 'warning');
                return;
            }
            if (currency === 'BP') {
                if (!shop.acceptsBP) { notify('此商店不接受 BP。', 'warning'); return; }
                if (draft.work.bp < found.buyPrice) { notify('BP 不足（需要 ' + found.buyPrice + ' BP）。', 'error'); return; }
                draft.work.bp -= found.buyPrice;
            } else {
                if (draft.work.credits < found.buyPrice) { notify('C 點不足（需要 ' + found.buyPrice + ' C）。', 'error'); return; }
                draft.work.credits -= found.buyPrice;
            }
            addItem(found.id, 1);
            notify('已購買 ' + (found.cn || found.name) + ' ×1（-' + found.buyPrice + ' ' + currency + '）。', 'success');
            render();
        }

        function getLocationCoords(db) {
            var loc = (db && db.world && db.world.location) ||
                (db && db.world_state && db.world_state.location) || {};
            var x = Number(loc.x);
            var y = Number(loc.y);
            if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
            return { x: x, y: y };
        }

        var cloudSignalWaitStarted = false;

        function cloudSignalApi() {
            return root.PKMCloudBoxSignal || null;
        }

        function ensureCloudSignalLoaded() {
            var api = cloudSignalApi();
            if (!api || typeof api.ensureLoaded !== 'function' || api.isLoaded()) return;
            if (cloudSignalWaitStarted) return;
            cloudSignalWaitStarted = true;
            Promise.resolve(api.ensureLoaded()).then(function () {
                cloudSignalWaitStarted = false;
                if (ui.open && ui.tab === 'inventory') render();
            }).catch(function () {
                cloudSignalWaitStarted = false;
            });
        }

        function getCloudBoxSignal() {
            var api = cloudSignalApi();
            if (!api || typeof api.getStatusForDb !== 'function') {
                return { covered: true, reason: 'NO_PROVIDER' };
            }
            ensureCloudSignalLoaded();
            return api.getStatusForDb(getDb());
        }

        function isCloudBoxLocked() {
            var status = getCloudBoxSignal();
            return Boolean(status && status.covered === false);
        }

        function cloudBoxUnavailable() {
            if (!isCloudBoxLocked()) return false;
            var status = getCloudBoxSignal();
            notify(status && status.reason === 'LOADING'
                ? '正在連線 Box-Link 訊號，請稍候再操作雲端盒子。'
                : '目前不在 Box-Link 訊號範圍內，無法存取雲端盒子。', 'warning');
            return true;
        }

        function cloudBoxLocBlocked(loc) {
            if (loc !== 'box') return false;
            return cloudBoxUnavailable();
        }

        /* ---------------- Trades ---------------- */
        function utf8ToB64(str) {
            return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
        }

        function b64ToUtf8(str) {
            str = String(str).replace(/-/g, '+').replace(/_/g, '/');
            while (str.length % 4) str += '=';
            return decodeURIComponent(escape(atob(str)));
        }

        function simpleHash(str) {
            var h = 2166136261;
            for (var i = 0; i < str.length; i += 1) {
                h ^= str.charCodeAt(i);
                h = Math.imul(h, 16777619);
            }
            return (h >>> 0).toString(36);
        }

        function generateExchangeCode() {
            if (!draft) return;
            var select = document.getElementById('bag-trade-offer');
            var value = select ? select.value : ui.tradeOfferKey;
            if (!value) { notify('請先選擇要交換出去的寶可夢。', 'warning'); return; }
            var parts = value.split('|');
            if (cloudBoxLocBlocked(parts[0])) return;
            var pkm = getMonAt(parts[0], parts[1]);
            if (!pkm || !pkm.name) { notify('選擇的位置是空的。', 'warning'); return; }
            var db = getDb();
            var playerName = (db && db.player && db.player.name) || 'Trainer';
            var payload = {
                v: 1,
                kind: 'pkm-trade',
                trainer: playerName,
                at: new Date().toISOString(),
                offer: clone(pkm)
            };
            delete payload.offer.isLead;
            delete payload.offer.slot;
            var encoded = utf8ToB64(JSON.stringify(payload));
            var code = 'PKM1.' + encoded + '.' + simpleHash(encoded);
            ui.tradeOfferKey = value;
            ui.tradeCode = code;
            ui.tradePaste = '';
            render();
            notify('交換代碼已產生，複製後傳給朋友。', 'success');
        }

        function decodeExchangeCode(code) {
            var text = String(code || '').trim();
            if (!text) return null;
            var parts = text.split('.');
            if (parts.length < 3) return null;
            // Keep checksum as last segment; code body itself never contains '.'
            var hash = parts.pop();
            var prefix = parts.shift();
            var encoded = parts.join('.');
            if (prefix !== 'PKM1') return null;
            if (simpleHash(encoded) !== hash) return null;
            try {
                var payload = JSON.parse(b64ToUtf8(encoded));
                if (!payload || payload.v !== 1 || payload.kind !== 'pkm-trade') return null;
                if (!payload.offer || typeof payload.offer.name !== 'string' || !payload.offer.name.trim()) return null;
                return payload;
            } catch (_) {
                return null;
            }
        }

        function acceptExchangeCode() {
            if (!draft) return;
            var textarea = document.getElementById('bag-trade-paste');
            var text = textarea ? textarea.value : ui.tradePaste;
            var payload = decodeExchangeCode(text);
            if (!payload) { notify('交換代碼無效或已損毀。', 'error'); return; }
            var offerSelect = document.getElementById('bag-trade-offer');
            var offerValue = offerSelect ? offerSelect.value : ui.tradeOfferKey;
            if (!offerValue) { notify('請先選擇要交換出去的寶可夢。', 'warning'); return; }
            var parts = offerValue.split('|');
            var loc = parts[0];
            var key = parts[1];
            if (cloudBoxLocBlocked(loc)) return;
            var mine = getMonAt(loc, key);
            if (!mine || !mine.name) { notify('要交換出去的位置是空的。', 'warning'); return; }
            var incoming = clone(payload.offer);
            incoming.isLead = false;
            if (loc === 'party') incoming.slot = Number(key.replace('slot', '')) || 1;
            else delete incoming.slot;
            ensureStatsMeta(incoming);
            var outgoingName = displayPkmName(mine);
            setMonAt(loc, key, incoming);
            ui.tradePaste = '';
            ui.tradeCode = '';
            notify('已與 ' + (payload.trainer || '朋友') + ' 完成交換：' + outgoingName + ' → ' + displayPkmName(incoming) + '。', 'success');
            render();
        }

        function wonderTradeStorage() {
            try {
                return root.localStorage || null;
            } catch (_) {
                return null;
            }
        }

        function getWonderTradeCooldownRemaining() {
            var storage = wonderTradeStorage();
            if (storage) {
                try {
                    var stored = Number(storage.getItem(WONDER_TRADE_STORAGE_KEY));
                    if (Number.isFinite(stored) && stored > 0) {
                        // 防止被寫入過遠的未來時間；最多只認 5 分鐘。
                        stored = Math.min(stored, now() + WONDER_TRADE_COOLDOWN_MS);
                        if (stored > wonderTradeCooldownUntil) wonderTradeCooldownUntil = stored;
                    }
                } catch (_) {}
            }
            return Math.max(0, wonderTradeCooldownUntil - now());
        }

        function startWonderTradeCooldown() {
            wonderTradeCooldownUntil = now() + WONDER_TRADE_COOLDOWN_MS;
            var storage = wonderTradeStorage();
            if (!storage) return;
            try {
                storage.setItem(WONDER_TRADE_STORAGE_KEY, String(wonderTradeCooldownUntil));
            } catch (_) {}
        }

        function formatWonderTradeCooldown(ms) {
            var totalSeconds = Math.max(0, Math.ceil(Number(ms) / 1000));
            var minutes = Math.floor(totalSeconds / 60);
            var seconds = totalSeconds % 60;
            return minutes + ':' + String(seconds).padStart(2, '0');
        }

        function playWonderTradeAnimation(outgoing, incoming) {
            if (!outgoing || !incoming) return;
            // 只在真正的瀏覽器環境播放；測試用的簡化 DOM 沒有 requestAnimationFrame，直接跳過。
            if (typeof document === 'undefined' || !document.body || typeof document.createElement !== 'function') return;
            if (typeof root.requestAnimationFrame !== 'function') return;

            var previous = typeof document.getElementById === 'function' ? document.getElementById('pkm-wonder-fx') : null;
            if (previous && previous.parentNode) previous.parentNode.removeChild(previous);

            var outgoingSrc = spriteUrl(outgoing);
            var incomingSrc = spriteUrl(incoming);
            var incomingName = displayPkmName(incoming);
            var reduceMotion = false;
            try {
                reduceMotion = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
            } catch (_) {}

            var layer = document.createElement('div');
            layer.id = 'pkm-wonder-fx';
            layer.className = 'pkm-wonder-fx';
            if (typeof layer.setAttribute === 'function') layer.setAttribute('aria-hidden', 'true');
            layer.innerHTML =
                '<div class="pkm-wonder-fx-glow"></div>' +
                '<div class="pkm-wonder-fx-stage">' +
                    (outgoingSrc ? spriteImgHtml(outgoing, 'pkm-wonder-fx-mon pkm-wonder-fx-out', '', '') : '') +
                    (incomingSrc ? spriteImgHtml(incoming, 'pkm-wonder-fx-mon pkm-wonder-fx-in', '', '') : '') +
                '</div>' +
                '<div class="pkm-wonder-fx-text">要好好照顧 <b>' + escapeHtml(incomingName) + '</b> 哦！</div>';

            var started = false;
            var waitTimer = null;
            var removeTimer = null;
            function cleanup() {
                if (waitTimer) { root.clearTimeout(waitTimer); waitTimer = null; }
                if (removeTimer) { root.clearTimeout(removeTimer); removeTimer = null; }
                if (layer.parentNode) layer.parentNode.removeChild(layer);
                else if (typeof layer.remove === 'function') layer.remove();
            }
            function start() {
                if (started) return;
                started = true;
                document.body.appendChild(layer);
                if (typeof layer.addEventListener === 'function') {
                    layer.addEventListener('animationend', function (event) {
                        if (event && event.target === layer) cleanup();
                    });
                }
                removeTimer = root.setTimeout(cleanup, reduceMotion ? 2400 : WONDER_TRADE_FX_MS);
            }

            // 先等兩張圖載入（最多 480ms），動畫開始時才不會看到空白。
            var pending = 0;
            function onImageDone() {
                pending -= 1;
                if (pending > 0) return;
                if (waitTimer) { root.clearTimeout(waitTimer); waitTimer = null; }
                start();
            }
            function preload(src) {
                if (!src || typeof root.Image !== 'function') return;
                pending += 1;
                var img = new root.Image();
                var done = false;
                function finish() {
                    if (done) return;
                    done = true;
                    onImageDone();
                }
                img.onload = finish;
                img.onerror = finish;
                img.src = src;
            }
            preload(outgoingSrc);
            preload(incomingSrc);
            if (pending > 0) {
                waitTimer = root.setTimeout(function () {
                    waitTimer = null;
                    start();
                }, 480);
            } else {
                start();
            }
        }

        function doWonderTrade() {
            if (!draft) return;
            var cooldownRemaining = getWonderTradeCooldownRemaining();
            if (cooldownRemaining > 0) {
                notify('奇蹟交換冷卻中，請等待 ' + formatWonderTradeCooldown(cooldownRemaining) + '。', 'info');
                render();
                return;
            }
            var select = document.getElementById('bag-wonder-select');
            var value = select ? select.value : ui.wonderKey;
            if (!value) { notify('請先選擇要送去奇蹟交換的寶可夢。', 'warning'); return; }
            var parts = value.split('|');
            var loc = parts[0];
            var key = parts[1];
            if (cloudBoxLocBlocked(loc)) return;
            var mine = getMonAt(loc, key);
            if (!mine || !mine.name) { notify('選擇的位置是空的。', 'warning'); return; }
            ensurePokedexLoaded().then(function () {
                if (!draft) return;
                if (loc === 'box' && isCloudBoxLocked()) return;
                var current = getMonAt(loc, key);
                if (!current || !current.name || current !== mine) return;
                var dexEntry = pickRandomSpecies(current.species || current.name);
                if (!dexEntry) { notify('無法載入寶可夢圖鑑資料。', 'error'); return; }
                var lv = clamp(Number(current.lv) || 5, 1, 100);
                var incoming = buildGeneratedPokemon(dexEntry, lv, null);
                if (loc === 'party') incoming.slot = Number(key.replace('slot', '')) || 1;
                else delete incoming.slot;
                var outgoingName = displayPkmName(current);
                var incomingName = displayPkmName(incoming);
                setMonAt(loc, key, incoming);
                startWonderTradeCooldown();
                notify('奇蹟交換：' + outgoingName + ' → ' + incomingName + '！冷卻 5 分鐘後可再交換。', 'success');
                render();
                playWonderTradeAnimation(current, incoming);
            });
        }

        /* ---------------- Camping (demo) ---------------- */
        function campApi() {
            return root.PKM_CAMP || null;
        }

        function campIngredient(id) {
            var api = campApi();
            return api && typeof api.ingredientById === 'function' ? api.ingredientById(id) : null;
        }

        function campIconUrl(ing) {
            if (!ing) return '';
            var icon = String(ing.icon || '');
            if (!icon) return '';
            if (icon.indexOf('../') === 0 || icon.indexOf('http') === 0 || icon.indexOf('/') === 0) return icon;
            return '../shared/dashboard/' + icon;
        }

        function campPantryDefaults() {
            var out = {};
            var api = campApi();
            if (api && api.INGREDIENTS) {
                api.INGREDIENTS.forEach(function (ing) { out[ing.id] = 9; });
            }
            return out;
        }

        function loadCampPantry() {
            var base = campPantryDefaults();
            try {
                var raw = root.localStorage && typeof root.localStorage.getItem === 'function'
                    ? root.localStorage.getItem(CAMP_PANTRY_STORAGE_KEY)
                    : null;
                if (raw) {
                    var parsed = JSON.parse(raw);
                    if (parsed && typeof parsed === 'object') {
                        Object.keys(base).forEach(function (id) {
                            var v = Number(parsed[id]);
                            if (Number.isFinite(v)) base[id] = clamp(Math.floor(v), 0, 99);
                        });
                    }
                }
            } catch (_) {}
            return base;
        }

        function saveCampPantry(pantry) {
            try {
                if (root.localStorage && typeof root.localStorage.setItem === 'function') {
                    root.localStorage.setItem(CAMP_PANTRY_STORAGE_KEY, JSON.stringify(pantry));
                }
            } catch (_) {}
        }

        function ensureCampPantry() {
            if (!campPantryWork) campPantryWork = loadCampPantry();
            return campPantryWork;
        }

        function campStock(id) {
            ensureCampPantry();
            return campPantryWork[id] || 0;
        }

        function consumeCampStock(id) {
            ensureCampPantry();
            var have = campPantryWork[id] || 0;
            if (have <= 0) return false;
            campPantryWork[id] = have - 1;
            return true;
        }

        function clampAvs(value) {
            var n = Number(value);
            if (!Number.isFinite(n)) n = 0;
            return Math.max(0, Math.min(255, Math.round(n)));
        }

        function friendshipAvsOf(pkm) {
            var f = pkm && pkm.friendship;
            var src = f && typeof f === 'object'
                ? (f.avs && typeof f.avs === 'object' ? f.avs : f)
                : {};
            return {
                trust: clampAvs(src.trust),
                passion: clampAvs(src.passion),
                insight: clampAvs(src.insight),
                devotion: clampAvs(src.devotion)
            };
        }

        function ensureFriendshipAvs(pkm) {
            if (!pkm) return null;
            if (!pkm.friendship || typeof pkm.friendship !== 'object') {
                pkm.friendship = { avs: { trust: 0, passion: 0, insight: 0, devotion: 0 } };
            }
            if (!pkm.friendship.avs || typeof pkm.friendship.avs !== 'object') {
                pkm.friendship.avs = { trust: 0, passion: 0, insight: 0, devotion: 0 };
            }
            var avs = pkm.friendship.avs;
            avs.trust = clampAvs(avs.trust);
            avs.passion = clampAvs(avs.passion);
            avs.insight = clampAvs(avs.insight);
            avs.devotion = clampAvs(avs.devotion);
            return avs;
        }

        function campStarsHtml(stars) {
            var n = clamp(stars, 0, 5);
            var out = '<span class="pkm-camp-stars" aria-label="' + n + ' 星">';
            for (var i = 1; i <= 5; i += 1) {
                out += '<i class="' + (i <= n ? 'on' : '') + '">★</i>';
            }
            return out + '</span>';
        }

        function getCampInfo() {
            var api = campApi();
            var db = getDb();
            if (api && typeof api.detectTerrain === 'function') {
                try {
                    return api.detectTerrain(db);
                } catch (error) {
                    console.error('[PKM CAMP] terrain detect failed:', error);
                }
            }
            return {
                terrain: 'meadow',
                terrainName: '草原',
                terrainEn: 'MEADOW',
                terrainDesc: '微風吹過草浪，是最適合露營的地方。',
                label: '未知地區 · 草原',
                locationName: '未知地區',
                period: 'day',
                periodName: '白天',
                periodEn: 'DAY',
                seed: 7
            };
        }

        function campPreviewHtml() {
            var api = campApi();
            var state = ui.camp;
            if (!api || !state) return '';
            var preview = api.dishPreview(state.group, state.selected);
            var picks = preview.items.length
                ? preview.items.map(function (ing, idx) {
                    return '<span class="pkm-camp-pick"><i>' + (idx + 1) + '</i><img src="' +
                        escapeHtml(campIconUrl(ing)) + '" alt="" width="26" height="26" loading="lazy" />' +
                        escapeHtml(ing.name) + '</span>';
                }).join('')
                : '<span class="pkm-camp-pick-empty">尚未選擇食材，點下方食材加入（最多 3 種）</span>';
            return '<div class="pkm-camp-preview-main">' +
                '<div class="pkm-camp-preview-name">' + escapeHtml(preview.name) + '</div>' +
                campStarsHtml(preview.stars) +
                '</div><div class="pkm-camp-picks">' + picks + '</div>';
        }

        function campDetailHtml() {
            var api = campApi();
            var state = ui.camp;
            if (!api || !state) return '';
            var ing = state.focus ? campIngredient(state.focus) : null;
            if (!ing || ing.group !== state.group) {
                var list = api.ingredientsForGroup(state.group);
                ing = list[0] || null;
            }
            if (!ing) return '';
            return '<div class="pkm-camp-detail-media"><img src="' + escapeHtml(campIconUrl(ing)) +
                '" alt="' + escapeHtml(ing.name) + '" width="64" height="64" loading="lazy" /></div>' +
                '<div class="pkm-camp-detail-body"><div class="pkm-camp-detail-title"><b>' + escapeHtml(ing.name) + '</b>' +
                (ing.taste ? '<span class="pkm-camp-taste">' + escapeHtml(ing.taste) + '味</span>' : '') +
                '<span class="pkm-camp-stock">庫存 ×' + campStock(ing.id) + '</span></div>' +
                '<p>' + escapeHtml(ing.desc || '') + '</p></div>';
        }

        function firstEmptyPartySlot() {
            if (!draft) return null;
            for (var i = 1; i <= 6; i += 1) {
                var p = draft.work.party['slot' + i];
                if (!p || !p.name) return { key: 'slot' + i, slot: i };
            }
            return null;
        }

        function campWildLanes() {
            return [
                { left: 4, bottom: 24, x1: 28, y1: -14, x2: -5, y2: 10, depth: 0.9, dur: 13, delay: -3.2, z: 2, breath: 2.4, bdelay: -0.4 },
                { right: 4, bottom: 22, x1: 8, y1: -12, x2: -24, y2: 9, depth: 0.92, dur: 14, delay: -5.8, z: 2, breath: 2.7, bdelay: -1.2 }
            ];
        }

        function renderCampWildLayerHtml() {
            var state = ui.camp;
            var wildHtml = '';
            var wildLanes = campWildLanes();
            var wildList = state && state.wild ? state.wild : [];
            wildList.forEach(function (entry, idx) {
                if (!entry || !entry.pkm) return;
                var lane = wildLanes[idx % wildLanes.length];
                var opts = {};
                Object.keys(lane).forEach(function (k) { opts[k] = lane[k]; });
                opts.wild = true;
                wildHtml += campMonHtml(entry.pkm, opts);
            });
            return wildHtml;
        }

        function renderCampHudCountsHtml() {
            var partyCount = 0;
            if (draft) {
                for (var i = 1; i <= 6; i += 1) {
                    var p = draft.work.party['slot' + i];
                    if (p && p.name) partyCount += 1;
                }
            }
            var wildCount = ui.camp && ui.camp.wild ? ui.camp.wild.length : 0;
            return '<span>隨行 <b>' + partyCount + '</b>/6</span>' +
                (wildCount ? '<span class="wild">野生 <b>' + wildCount + '</b></span>' : '');
        }

        function campMonHtml(pkm, opts) {
            var name = displayPkmName(pkm);
            var pos = opts.right != null ? '--right:' + opts.right + '%;' : '--left:' + opts.left + '%;';
            var x1 = opts.x1 != null ? Number(opts.x1) : 70;
            var y1 = opts.y1 != null ? Number(opts.y1) : -30;
            var x2 = opts.x2 != null ? Number(opts.x2) : -30;
            var y2 = opts.y2 != null ? Number(opts.y2) : 16;
            var depth = opts.depth != null ? Number(opts.depth) : 1;
            function wp(value) { return Math.round(value) + '%'; }
            function mix(a, b, t) { return a + (b - a) * t; }
            var waypoints = '--x1:' + wp(x1) + ';--y1:' + wp(y1) + ';--x2:' + wp(x2) + ';--y2:' + wp(y2) +
                ';--ax1:' + wp(x1 * 0.25) + ';--ay1:' + wp(y1 * 0.25 - 2) +
                ';--ax2:' + wp(x1 * 0.5) + ';--ay2:' + wp(y1 * 0.5) +
                ';--ax3:' + wp(x1 * 0.75) + ';--ay3:' + wp(y1 * 0.75 - 2) +
                ';--bx1:' + wp(mix(x1, x2, 0.25)) + ';--by1:' + wp(mix(y1, y2, 0.25) - 2) +
                ';--bx2:' + wp(mix(x1, x2, 0.5)) + ';--by2:' + wp(mix(y1, y2, 0.5)) +
                ';--bx3:' + wp(mix(x1, x2, 0.75)) + ';--by3:' + wp(mix(y1, y2, 0.75) - 2) +
                ';--cx1:' + wp(x2 * 0.75) + ';--cy1:' + wp(y2 * 0.75 - 2) +
                ';--cx2:' + wp(x2 * 0.5) + ';--cy2:' + wp(y2 * 0.5) +
                ';--cx3:' + wp(x2 * 0.25) + ';--cy3:' + wp(y2 * 0.25 - 2) +
                ';--depth-scale:' + depth.toFixed(2);
            return '<div class="pkm-camp-mon' + (opts.wild ? ' pkm-camp-mon-wild' : '') + '" style="' + pos +
                '--bottom:' + opts.bottom + '%;--z:' + opts.z + ';--breath:' + opts.breath + 's;--breath-delay:' + opts.bdelay +
                's;--walk-dur:' + opts.dur + 's;--walk-delay:' + opts.delay + 's;' + waypoints + ';">' +
                '<div class="pkm-camp-move"><div class="pkm-camp-walk"><span class="pkm-camp-shadow"></span>' +
                '<div class="pkm-camp-breathe">' + spriteImgHtml(pkm, 'pkm-camp-mon-img', name, 'lazy') + '</div></div>' +
                '<span class="pkm-camp-mon-name">' + escapeHtml(name) + (opts.wild ? '<em>野生</em>' : '') + '</span></div></div>';
        }

        function renderCampStage(info) {
            var api = campApi();
            var state = ui.camp;
            var svg = '';
            if (api && typeof api.buildSceneSvg === 'function') {
                try {
                    svg = api.buildSceneSvg(info.terrain, info.seed);
                } catch (error) {
                    console.error('[PKM CAMP] scene build failed:', error);
                }
            }
            var period = String(info.period || 'day').toLowerCase();
            var tone = period === 'night' ? 'night'
                : (/evening|dusk/.test(period) ? 'dusk'
                    : (/morning/.test(period) ? 'dawn' : 'day'));
            var partyCount = 0;
            var partyHtml = '';
            var lanes = [
                { left: 6, bottom: 12, x1: 62, y1: -22, x2: -10, y2: 8, depth: 1.02, dur: 19, delay: -2.4, z: 4, breath: 2.9, bdelay: -0.3 },
                { left: 20, bottom: 20, x1: 42, y1: 8, x2: -30, y2: -24, depth: 0.92, dur: 21, delay: -6.2, z: 3, breath: 3.3, bdelay: -1.1 },
                { left: 32, bottom: 13, x1: 18, y1: -18, x2: -40, y2: 8, depth: 1.04, dur: 20, delay: -10.1, z: 5, breath: 2.6, bdelay: -0.7 },
                { right: 25, bottom: 13, x1: 24, y1: -20, x2: -16, y2: 9, depth: 1.01, dur: 22, delay: -4.7, z: 4, breath: 3.1, bdelay: -1.6 },
                { right: 13, bottom: 20, x1: 24, y1: 8, x2: -28, y2: -22, depth: 0.93, dur: 20, delay: -8.3, z: 3, breath: 3.5, bdelay: -0.5 },
                { right: 4, bottom: 12, x1: 8, y1: -16, x2: -30, y2: 7, depth: 1.03, dur: 23, delay: -12.4, z: 5, breath: 2.8, bdelay: -2.0 }
            ];
            for (var i = 1; i <= 6; i += 1) {
                var p = draft && draft.work.party['slot' + i];
                if (!p || !p.name) continue;
                partyHtml += campMonHtml(p, lanes[partyCount % lanes.length]);
                partyCount += 1;
            }
            var wildList = state && state.wild ? state.wild : [];

            var ambientKind = info.terrain === 'snow' ? 'snow'
                : (info.terrain === 'volcano' ? 'ember'
                    : (info.terrain === 'dunes' || info.terrain === 'badlands' ? 'dust'
                        : (info.terrain === 'cave' ? 'glow' : 'firefly')));
            var rngState = (Number(info.seed) || 7) >>> 0;
            function nextRand() {
                rngState = (Math.imul(rngState, 1664525) + 1013904223) >>> 0;
                return rngState / 4294967296;
            }
            var ambientHtml = '';
            for (var a = 0; a < 10; a += 1) {
                var ax = Math.round(nextRand() * 100);
                var ay = Math.round(nextRand() * 100);
                var adur = (4.5 + nextRand() * 5).toFixed(2);
                var adel = (-nextRand() * 8).toFixed(2);
                var asize = (2 + nextRand() * 3).toFixed(1);
                var adrift = Math.round((nextRand() * 2 - 1) * 40);
                ambientHtml += '<span class="pkm-camp-mote" style="--x:' + ax + '%;--y:' + ay + '%;--dur:' +
                    adur + 's;--delay:' + adel + 's;--size:' + asize + 'px;--drift:' + adrift + 'px;"></span>';
            }

            return '<div class="pkm-camp-stage pkm-camp-tone-' + tone + '" data-terrain="' + escapeHtml(info.terrain) + '">' +
                svg +
                '<div class="pkm-camp-tone"></div>' +
                '<div class="pkm-camp-ambient ambient-' + ambientKind + '" aria-hidden="true">' + ambientHtml + '</div>' +
                '<div class="pkm-camp-hud">' +
                    '<div class="pkm-camp-hud-loc"><span class="pkm-camp-pin"></span><b>' + escapeHtml(info.label) + '</b>' +
                    '<small>' + escapeHtml(info.terrainEn) + ' · ' + escapeHtml(info.periodName) + ' ' + escapeHtml(info.periodEn) + '</small></div>' +
                    '<div class="pkm-camp-hud-counts" id="pkm-camp-hud-counts">' + renderCampHudCountsHtml() + '</div>' +
                '</div>' +
                '<div class="pkm-camp-party">' + partyHtml +
                    '<div class="pkm-camp-wild-layer" id="pkm-camp-wild-layer">' + renderCampWildLayerHtml() + '</div>' +
                '</div>' +
                '<div class="pkm-camp-fire" aria-hidden="true">' +
                    '<span class="pkm-camp-fire-glow"></span>' +
                    '<span class="pkm-camp-log l1"></span><span class="pkm-camp-log l2"></span>' +
                    '<span class="pkm-camp-flame f1"></span><span class="pkm-camp-flame f2"></span><span class="pkm-camp-flame f3"></span>' +
                    '<span class="pkm-camp-pot"><span class="pkm-camp-steam s1"></span><span class="pkm-camp-steam s2"></span><span class="pkm-camp-steam s3"></span></span>' +
                '</div>' +
                (partyCount ? '' : '<div class="pkm-camp-empty-party">隊伍裡還沒有寶可夢，先編入隊伍再一起露營吧。</div>') +
                '</div>';
        }

        function renderCampWildHtml() {
            var state = ui.camp;
            if (!state || !state.wild || !state.wild.length) return '';
            var emptySlot = firstEmptyPartySlot();
            var boxLocked = isCloudBoxLocked();
            var cards = state.wild.map(function (entry, idx) {
                var pkm = entry.pkm;
                var name = displayPkmName(pkm);
                var canRecruit = Boolean(emptySlot) || !boxLocked;
                var dest = emptySlot
                    ? '加入隊伍空位 ' + emptySlot.slot
                    : (boxLocked ? '隊伍已滿，Box-Link 離線中' : '隊伍已滿，收服後送往盒子');
                return '<div class="pkm-camp-wild-card">' +
                    '<div class="pkm-camp-wild-art">' + spriteImgHtml(pkm, 'pkm-camp-wild-img', name, 'lazy') + '</div>' +
                    '<div class="pkm-camp-wild-info"><b>' + escapeHtml(name) + ' <small>Lv.' + (pkm.lv || '?') + '</small></b>' +
                    '<span>' + escapeHtml(pkm.nature || '?') + ' · ' + escapeHtml(pkm.ability || '?') + '</span>' +
                    '<em>' + escapeHtml(dest) + '</em></div>' +
                    '<div class="pkm-camp-wild-actions">' +
                    '<button type="button" class="pkm-camp-recruit-btn" data-camp-recruit="' + idx + '"' +
                    (canRecruit ? '' : ' disabled') + '>' + (emptySlot ? '收服並加入隊伍' : '收服並送往盒子') + '</button>' +
                    '<button type="button" class="pkm-camp-dismiss-btn" data-camp-dismiss="' + idx + '">目送離開</button>' +
                    '</div></div>';
            }).join('');
            return '<div class="pkm-camp-wild-panel"><h4>聞香而來的野生寶可夢 <small>WILD VISITORS</small></h4>' +
                cards + '</div>';
        }

        function renderCampResultPanel() {
            var state = ui.camp;
            var resultHtml = '';
            if (state && state.result) {
                var r = state.result;
                var thumbs = (r.ingredientIds || []).map(function (id) {
                    var ing = campIngredient(id);
                    return ing ? '<img src="' + escapeHtml(campIconUrl(ing)) + '" alt="' + escapeHtml(ing.name) +
                        '" width="34" height="34" loading="lazy" />' : '';
                }).join('');
                var bondHtml = r.bondLines && r.bondLines.length
                    ? r.bondLines.map(function (line) {
                        return '<li><b>' + escapeHtml(line.name) + '</b><span>' + escapeHtml(line.gainText) + '</span></li>';
                    }).join('')
                    : '<li class="empty">沒有隨行寶可夢可以分享料理。</li>';
                resultHtml = '<div class="pkm-camp-result-card' + (state.cookFx ? ' fresh' : '') + '">' +
                    '<div class="pkm-camp-result-kicker">' + (r.group === 'sandwich' ? '現做三明治' : '熱騰騰咖哩') + ' · 完成！</div>' +
                    '<h4>' + escapeHtml(r.dishName) + '</h4>' + campStarsHtml(r.stars) +
                    '<div class="pkm-camp-result-ing">' + thumbs + '</div>' +
                    '<div class="pkm-camp-result-bond"><h5>羈絆提升</h5><ul>' + bondHtml + '</ul></div>' +
                    (r.wildCount
                        ? '<div class="pkm-camp-result-wild-note">香味引來了 ' + r.wildCount + ' 隻野生寶可夢！</div>'
                        : '<div class="pkm-camp-result-wild-note none">這次沒有野生寶可夢被吸引過來。</div>') +
                    '</div>';
            } else {
                resultHtml = '<div class="pkm-camp-intro-card">' +
                    '<div class="pkm-camp-intro-art" aria-hidden="true"><span class="bowl"></span><span class="steam a"></span><span class="steam b"></span></div>' +
                    '<h4>露營時光</h4>' +
                    '<p>把隨行寶可夢放出來透透氣，用露營食材做一頓熱騰騰的料理吧。不同地形會出現不同景色，也會吸引不同種類的野生寶可夢。</p>' +
                    '<ul class="pkm-camp-tips">' +
                    '<li>料理會提升全隊羈絆（信賴／熱情／洞察／奉獻）。</li>' +
                    '<li>星級越高越容易吸引野生寶可夢，有時還會一次來兩隻。</li>' +
                    '<li>收服時隊伍有空位會直接加入；隊伍已滿則透過 Box-Link 送往盒子。</li>' +
                    '</ul></div>';
            }
            var chips = [];
            if (draft) {
                for (var i = 1; i <= 6; i += 1) {
                    var p = draft.work.party['slot' + i];
                    if (!p || !p.name) continue;
                    var avs = friendshipAvsOf(p);
                    chips.push('<span class="pkm-camp-bond-chip">' + spriteImgHtml(p, 'pkm-camp-bond-img', '', 'lazy') +
                        '<b>' + escapeHtml(displayPkmName(p)) + '</b><em>♥ ' + avs.trust + '</em></span>');
                }
            }
            var bondsHtml = chips.length
                ? '<div class="pkm-camp-party-bonds"><h5>隨行羈絆 <small>TRUST</small></h5><div class="pkm-camp-bond-list">' + chips.join('') + '</div></div>'
                : '';
            return resultHtml + renderCampWildHtml() + bondsHtml;
        }

        function renderCampCookPanelInner() {
            var api = campApi();
            var state = ui.camp;
            if (!api || !state) return '';
            var group = state.group === 'sandwich' ? 'sandwich' : 'curry';
            var ingredients = api.ingredientsForGroup(group);
            if (!state.focus || !campIngredient(state.focus)) {
                state.focus = ingredients.length ? ingredients[0].id : null;
            }
            var groupTabs = Object.keys(api.GROUPS).map(function (id) {
                var g = api.GROUPS[id];
                return '<button type="button" class="pkm-camp-group' + (group === id ? ' active' : '') +
                    '" data-camp-group="' + id + '"><b>' + escapeHtml(g.name) + '</b><small>' + escapeHtml(g.en) + '</small></button>';
            }).join('');
            var ingHtml = ingredients.map(function (ing) {
                var idx = state.selected.indexOf(ing.id);
                var stock = campStock(ing.id);
                return '<button type="button" class="pkm-camp-ing' + (idx >= 0 ? ' selected' : '') +
                    (stock <= 0 ? ' empty' : '') + '" data-camp-ing="' + escapeHtml(ing.id) +
                    '" aria-pressed="' + (idx >= 0 ? 'true' : 'false') + '"' + (stock <= 0 ? ' disabled' : '') + '>' +
                    '<span class="pkm-camp-ing-order">' + (idx >= 0 ? idx + 1 : '') + '</span>' +
                    '<img src="' + escapeHtml(campIconUrl(ing)) + '" alt="' + escapeHtml(ing.name) +
                    '" width="44" height="44" loading="lazy" />' +
                    '<span class="pkm-camp-ing-meta"><b>' + escapeHtml(ing.name) + '</b><em>' +
                    (ing.taste ? escapeHtml(ing.taste) + '味 · ' : '') + '庫存 ×' + stock + '</em></span></button>';
            }).join('');
            var cookDisabled = !state.selected.length;
            return '<div class="pkm-camp-panel-head"><h4>露營料理 <small>COOK</small></h4>' +
                '<div class="pkm-camp-groups">' + groupTabs + '</div></div>' +
                '<p class="pkm-camp-panel-desc">' + escapeHtml(api.GROUPS[group].desc) +
                ' 每道料理最多選 3 種食材；料理會增進所有隨行寶可夢的羈絆，還可能吸引野生寶可夢聞香而來。</p>' +
                '<div id="pkm-camp-preview" class="pkm-camp-preview">' + campPreviewHtml() + '</div>' +
                '<div class="pkm-camp-ing-grid">' + ingHtml + '</div>' +
                '<div id="pkm-camp-detail" class="pkm-camp-detail">' + campDetailHtml() + '</div>' +
                '<button type="button" class="pkm-camp-cook-btn" data-camp-cook="1"' +
                (cookDisabled ? ' disabled' : '') + '>' +
                (cookDisabled ? '選擇食材後開始料理' : '開始料理（' + state.selected.length + '/3）') + '</button>';
        }

        function renderCampCookPanel() {
            return '<section class="pkm-camp-panel pkm-camp-cook-panel" id="pkm-camp-cook-panel">' +
                renderCampCookPanelInner() + '</section>';
        }

        function renderCamp() {
            var api = campApi();
            var state = ui.camp;
            if (!api || !state) {
                return '<div class="pkm-bag-empty-text">露營資料載入中，請稍後再試。</div>';
            }
            ensureCampPantry();
            var info = getCampInfo();
            state.group = state.group === 'sandwich' ? 'sandwich' : 'curry';
            if (!Array.isArray(state.selected)) state.selected = [];
            return '<div id="pkm-camp-pending">' + renderPendingBanner(computeDiff()) + '</div>' +
                '<div class="pkm-bag-camp">' +
                renderCampStage(info) +
                '<div class="pkm-camp-sub"><span>' + escapeHtml(info.terrainDesc) + '</span></div>' +
                '<div class="pkm-camp-grid">' +
                    renderCampCookPanel() +
                    '<section class="pkm-camp-panel pkm-camp-result-panel" id="pkm-camp-result-panel">' +
                        renderCampResultPanel() + '</section>' +
                '</div>' +
                '<p class="pkm-bag-hint pkm-camp-hint">料理消耗的食材、寶可夢羈絆與收服的野生寶可夢都會先記在暫存草稿，按右上角「結算」才會正式寫入；離開未結算則整次露營會還原。</p>' +
                '</div>';
        }

        function campQuery(selector) {
            try {
                if (typeof document !== 'undefined' && document && typeof document.querySelector === 'function') {
                    return document.querySelector(selector);
                }
            } catch (_) {}
            return null;
        }

        function updateCampDomNode(selector, html) {
            var el = campQuery(selector);
            if (!el) return false;
            try {
                el.innerHTML = html;
                return true;
            } catch (_) {
                return false;
            }
        }

        function patchBagSettleButton() {
            try {
                var btn = campQuery('.pkm-bag-settle');
                if (!btn) return;
                var diff = computeDiff();
                btn.disabled = !diff.hasChanges || ui.settling;
                btn.textContent = ui.settling ? '結算中...' : ('結算' + (diff.hasChanges ? '（' + diff.lines.length + '）' : ''));
            } catch (_) {}
        }

        function updateCampCookPanelDom() {
            return updateCampDomNode('#pkm-camp-cook-panel', renderCampCookPanelInner());
        }

        function updateCampAfterChange() {
            var ok = true;
            ok = updateCampDomNode('#pkm-camp-wild-layer', renderCampWildLayerHtml()) && ok;
            ok = updateCampDomNode('#pkm-camp-hud-counts', renderCampHudCountsHtml()) && ok;
            ok = updateCampDomNode('#pkm-camp-cook-panel', renderCampCookPanelInner()) && ok;
            ok = updateCampDomNode('#pkm-camp-result-panel', renderCampResultPanel()) && ok;
            ok = updateCampDomNode('#pkm-camp-pending', renderPendingBanner(computeDiff())) && ok;
            patchBagSettleButton();
            if (!ok) render();
        }

        function patchCampSelectionUi() {
            var api = campApi();
            var state = ui.camp;
            if (!api || !state) return;
            try {
                var cards = typeof document.querySelectorAll === 'function' ? document.querySelectorAll('[data-camp-ing]') : null;
                if (!cards || !cards.length) return;
                for (var i = 0; i < cards.length; i += 1) {
                    var el = cards[i];
                    var id = el.getAttribute('data-camp-ing');
                    var idx = state.selected.indexOf(id);
                    if (el.classList) el.classList.toggle('selected', idx >= 0);
                    el.setAttribute('aria-pressed', idx >= 0 ? 'true' : 'false');
                    var order = el.querySelector ? el.querySelector('.pkm-camp-ing-order') : null;
                    if (order) order.textContent = idx >= 0 ? String(idx + 1) : '';
                }
                var prev = document.getElementById('pkm-camp-preview');
                if (prev) prev.innerHTML = campPreviewHtml();
                var detail = document.getElementById('pkm-camp-detail');
                if (detail) detail.innerHTML = campDetailHtml();
                var btn = typeof document.querySelector === 'function' ? document.querySelector('[data-camp-cook]') : null;
                if (btn) {
                    btn.disabled = !state.selected.length;
                    btn.textContent = !state.selected.length
                        ? '選擇食材後開始料理'
                        : '開始料理（' + state.selected.length + '/3）';
                }
            } catch (_) {}
        }

        function setCampGroup(group) {
            if (!draft || !ui.camp) return;
            var api = campApi();
            if (!api || !api.GROUPS[group]) return;
            ui.camp.group = group;
            ui.camp.selected = [];
            ui.camp.focus = null;
            ui.camp.cookFx = false;
            if (!updateCampCookPanelDom()) render();
        }

        function toggleCampIngredient(id) {
            if (!draft || !ui.camp) return;
            var api = campApi();
            if (!api) return;
            var ing = api.ingredientById(id);
            if (!ing || ing.group !== ui.camp.group) return;
            if (campStock(id) <= 0) {
                notify(ing.name + ' 已經用完了。', 'warning');
                return;
            }
            var idx = ui.camp.selected.indexOf(id);
            if (idx >= 0) {
                ui.camp.selected.splice(idx, 1);
            } else if (ui.camp.selected.length >= 3) {
                notify('一道料理最多選 3 種食材。', 'info');
                return;
            } else {
                ui.camp.selected.push(id);
            }
            ui.camp.focus = id;
            ui.camp.cookFx = false;
            patchCampSelectionUi();
        }

        function campWildLevel() {
            var levels = [];
            if (draft) {
                for (var i = 1; i <= 6; i += 1) {
                    var p = draft.work.party['slot' + i];
                    if (p && p.name) levels.push(Number(p.lv) || 5);
                }
            }
            var avg = levels.length ? levels.reduce(function (a, b) { return a + b; }, 0) / levels.length : 5;
            return clamp(Math.round(avg + (Math.floor(Math.random() * 3) - 1)), 1, 100);
        }

        function pickCampWildDexEntry(terrain, usedNames) {
            var dex = root.POKEDEX;
            if (!dex) return null;
            var pool = (terrain && terrain.wildPool ? terrain.wildPool : []).map(function (n) {
                return String(n).toLowerCase();
            });
            var candidates = [];
            Object.keys(dex).forEach(function (key) {
                var e = dex[key];
                if (!e || !e.name || !isWonderTradeSpecies(e)) return;
                var lower = String(e.name).toLowerCase();
                if (pool.indexOf(lower) < 0) return;
                if (usedNames && usedNames[lower]) return;
                candidates.push(e);
            });
            if (candidates.length) {
                return candidates[Math.floor(Math.random() * candidates.length)];
            }
            var fallback = pickRandomSpecies('');
            if (fallback && usedNames && usedNames[String(fallback.name || '').toLowerCase()]) {
                for (var tries = 0; tries < 6; tries += 1) {
                    var alt = pickRandomSpecies('');
                    if (alt && !usedNames[String(alt.name || '').toLowerCase()]) return alt;
                }
            }
            return fallback;
        }

        function finalizeCampCook(group, ids) {
            if (!draft || !ui.camp) return;
            var api = campApi();
            if (!api) return;
            var state = ui.camp;
            var info = getCampInfo();
            ids.forEach(function (id) { consumeCampStock(id); });
            var dish = api.evaluateDish(group, ids);
            var bondLines = [];
            for (var i = 1; i <= 6; i += 1) {
                var p = draft.work.party['slot' + i];
                if (!p || !p.name) continue;
                var avs = ensureFriendshipAvs(p);
                var gainTrust = 2 + dish.stars;
                var gainPassion = dish.stars >= 3 ? 1 : 0;
                var gainInsight = dish.stars >= 5 ? 1 : 0;
                var gainDevotion = dish.stars >= 4 ? 1 : 0;
                avs.trust = clampAvs(avs.trust + gainTrust);
                avs.passion = clampAvs(avs.passion + gainPassion);
                avs.insight = clampAvs(avs.insight + gainInsight);
                avs.devotion = clampAvs(avs.devotion + gainDevotion);
                var parts = ['信賴 +' + gainTrust];
                if (gainPassion) parts.push('熱情 +' + gainPassion);
                if (gainInsight) parts.push('洞察 +' + gainInsight);
                if (gainDevotion) parts.push('奉獻 +' + gainDevotion);
                bondLines.push({ name: displayPkmName(p), gainText: parts.join('、') });
            }
            var terrain = (api.TERRAINS && api.TERRAINS[info.terrain]) || { wildChance: 0.5, wildPool: [] };
            var wildChance = (Number(terrain.wildChance) || 0.5) + dish.stars * 0.06;
            var wildList = [];
            if (Math.random() < wildChance) {
                var count = ((dish.stars >= 4 && Math.random() < 0.55) || Math.random() < 0.15) ? 2 : 1;
                var usedNames = {};
                for (var w = 0; w < count; w += 1) {
                    var entry = pickCampWildDexEntry(terrain, usedNames);
                    if (!entry) continue;
                    usedNames[String(entry.name || '').toLowerCase()] = true;
                    var mon = buildGeneratedPokemon(entry, campWildLevel(), null);
                    mon.isAce = false;
                    mon.isLead = false;
                    delete mon.slot;
                    mon.friendship = { avs: { trust: 8, passion: 0, insight: 0, devotion: 0 } };
                    wildList.push({ key: 'wild_' + Date.now() + '_' + w, pkm: mon });
                }
            }
            state.selected = [];
            state.result = {
                group: dish.group,
                dishName: dish.name,
                stars: dish.stars,
                ingredientIds: ids.slice(),
                bondLines: bondLines,
                wildCount: wildList.length
            };
            state.wild = wildList;
            state.cookFx = true;
            if (draft && Array.isArray(draft.campLog)) {
                draft.campLog.push({
                    kind: 'cook',
                    dishName: dish.name,
                    stars: dish.stars,
                    group: dish.group,
                    locationName: info.locationName || info.label || '',
                    terrainName: info.terrainName || '',
                    wildCount: wildList.length
                });
            }
            notify('露營料理完成：' + dish.name + '（' + dish.stars + ' 星）' +
                (wildList.length ? '，吸引了野生寶可夢！' : '。'), 'success');
            updateCampAfterChange();
        }

        function doCampCook() {
            if (!draft || ui.settling || !ui.camp) return;
            var api = campApi();
            if (!api) {
                notify('露營資料尚未載入。', 'error');
                return;
            }
            var state = ui.camp;
            var group = state.group === 'sandwich' ? 'sandwich' : 'curry';
            var ids = state.selected.slice(0, 3);
            if (!ids.length) {
                notify('先選至少一種食材再開始料理。', 'warning');
                return;
            }
            for (var i = 0; i < ids.length; i += 1) {
                if (campStock(ids[i]) <= 0) {
                    var ing = campIngredient(ids[i]);
                    notify((ing ? ing.name : '食材') + ' 已經用完了。', 'warning');
                    return;
                }
            }
            if (root.POKEDEX) {
                finalizeCampCook(group, ids);
                return;
            }
            ensurePokedexLoaded().then(function () {
                if (!draft) return;
                finalizeCampCook(group, ids);
            });
        }

        function recruitCampWild(index) {
            if (!draft || !ui.camp) return;
            var entry = ui.camp.wild && ui.camp.wild[index];
            if (!entry || !entry.pkm) return;
            var pkm = entry.pkm;
            var name = displayPkmName(pkm);
            var slot = firstEmptyPartySlot();
            if (slot) {
                var partyMon = clone(pkm);
                partyMon.slot = slot.slot;
                partyMon.isLead = false;
                partyMon.isAce = false;
                draft.work.party[slot.key] = partyMon;
                ui.camp.wild.splice(index, 1);
                ui.camp.cookFx = false;
                if (draft && Array.isArray(draft.campLog)) {
                    draft.campLog.push({ kind: 'recruit', name: name, dest: 'party', slot: slot.slot });
                }
                notify('收服了 ' + name + '！已加入隊伍 ' + slot.slot + '。', 'success');
                updateCampAfterChange();
                return;
            }
            if (isCloudBoxLocked()) {
                notify('隊伍已滿，且目前不在 Box-Link 訊號範圍內，無法收服 ' + name + '。', 'warning');
                return;
            }
            var boxKey = nextBoxKey();
            var boxMon = clone(pkm);
            delete boxMon.slot;
            boxMon.isLead = false;
            boxMon.isAce = false;
            draft.work.box[boxKey] = boxMon;
            ui.camp.wild.splice(index, 1);
            ui.camp.cookFx = false;
            if (draft && Array.isArray(draft.campLog)) {
                draft.campLog.push({ kind: 'recruit', name: name, dest: 'box', slot: null });
            }
            notify('隊伍已滿，收服了 ' + name + '！已透過 Box-Link 送往盒子。', 'success');
            updateCampAfterChange();
        }

        function dismissCampWild(index) {
            if (!ui.camp || !ui.camp.wild) return;
            var entry = ui.camp.wild[index];
            if (!entry) return;
            ui.camp.wild.splice(index, 1);
            ui.camp.cookFx = false;
            notify(displayPkmName(entry.pkm) + ' 慢慢走回野外了。', 'info');
            updateCampAfterChange();
        }

        /* ---------------- Training ---------------- */
        function selectedMonRef() {
            if (!draft || !ui.selectedMon) return null;
            if (ui.selectedMon.loc === 'box' && isCloudBoxLocked()) return null;
            var pkm = getMonAt(ui.selectedMon.loc, ui.selectedMon.key);
            if (pkm && pkm.name) return { loc: ui.selectedMon.loc, key: ui.selectedMon.key, pkm: pkm };
            return null;
        }

        function applyEvDelta(pkm, stat, delta) {
            if (STAT_KEYS.indexOf(stat) < 0) return 0;
            var meta = ensureStatsMeta(pkm);
            var cur = meta.evs[stat] || 0;
            var total = STAT_KEYS.reduce(function (s, k) { return s + (meta.evs[k] || 0); }, 0);
            var applied;
            if (delta > 0) {
                var roomStat = 252 - cur;
                var roomTotal = 510 - total;
                applied = Math.max(0, Math.min(delta, roomStat, roomTotal));
            } else {
                applied = Math.max(delta, -cur);
            }
            if (applied !== 0) meta.evs[stat] = cur + applied;
            return applied;
        }

        function useEvItem(itemIdRaw, stat) {
            if (STAT_KEYS.indexOf(stat) < 0) { notify('無效的努力值項目。', 'warning'); return; }
            var ref = selectedMonRef();
            if (!ref) { notify('請先選擇要培育的寶可夢。', 'warning'); return; }
            var id = itemId(itemIdRaw);
            var def = itemDef(id);
            if (!def || !def.effect || (def.effect.kind !== 'ev' && def.effect.kind !== 'evLower') || def.effect.stat !== stat) return;
            if (bagCount(id) <= 0) { notify('背包中已沒有 ' + itemDisplayName(id) + '。', 'warning'); return; }
            var amount = Math.abs(Number(def.effect.amount) || 10);
            var delta = def.effect.kind === 'evLower' ? -amount : amount;
            var applied = applyEvDelta(ref.pkm, stat, delta);
            if (applied === 0) {
                notify(delta > 0 ? '此項努力值已達上限（單項 252 / 總和 510）。' : '此項努力值已是 0。', 'warning');
                return;
            }
            consumeItem(id, 1);
            notify(itemDisplayName(id) + '：' + STAT_LABELS[stat] + ' EV ' + (applied > 0 ? '+' : '') + applied + '。', 'success');
            render();
        }

        function naturalIvsOf(meta) {
            var current = meta && meta.ivs && typeof meta.ivs === 'object' ? meta.ivs : {};
            var recorded = meta && meta.naturalIvs && typeof meta.naturalIvs === 'object' ? meta.naturalIvs : null;
            var out = {};
            STAT_KEYS.forEach(function (k) {
                var cur = Number(current[k]);
                cur = Number.isFinite(cur) ? clamp(Math.round(cur), 0, 31) : 31;
                var nat = recorded ? Number(recorded[k]) : NaN;
                out[k] = Number.isFinite(nat) ? clamp(Math.round(nat), 0, 31) : cur;
            });
            return out;
        }

        function rememberNaturalIvs(meta) {
            var snapshot = naturalIvsOf(meta);
            if (!meta.naturalIvs || typeof meta.naturalIvs !== 'object') meta.naturalIvs = {};
            STAT_KEYS.forEach(function (k) {
                var existing = Number(meta.naturalIvs[k]);
                if (!Number.isFinite(existing)) meta.naturalIvs[k] = snapshot[k];
                else meta.naturalIvs[k] = clamp(Math.round(existing), 0, 31);
            });
        }

        function useBottleCap(stat) {
            if (STAT_KEYS.indexOf(stat) < 0) { notify('無效的個體值項目。', 'warning'); return; }
            var ref = selectedMonRef();
            if (!ref) { notify('請先選擇要培育的寶可夢。', 'warning'); return; }
            if (bagCount('bottlecap') <= 0) { notify('背包中沒有銀色王冠。', 'warning'); return; }
            var meta = ensureStatsMeta(ref.pkm);
            if (meta.ivs[stat] >= 31) { notify(STAT_LABELS[stat] + ' 個體值已經是 31。', 'info'); return; }
            var old = meta.ivs[stat];
            consumeItem('bottlecap', 1);
            rememberNaturalIvs(meta);
            meta.ivs[stat] = 31;
            notify('極限特訓：' + displayPkmName(ref.pkm) + ' 的 ' + STAT_LABELS[stat] + ' IV ' + old + ' → 31（原始天賦 ' + meta.naturalIvs[stat] + ' 已保留）。', 'success');
            render();
        }

        function useGoldBottleCap() {
            var ref = selectedMonRef();
            if (!ref) { notify('請先選擇要培育的寶可夢。', 'warning'); return; }
            if (bagCount('goldbottlecap') <= 0) { notify('背包中沒有金色王冠。', 'warning'); return; }
            var meta = ensureStatsMeta(ref.pkm);
            if (STAT_KEYS.every(function (k) { return meta.ivs[k] >= 31; })) {
                notify('全部個體值已經是 31。', 'info'); return;
            }
            consumeItem('goldbottlecap', 1);
            rememberNaturalIvs(meta);
            STAT_KEYS.forEach(function (k) { meta.ivs[k] = 31; });
            notify('極限特訓：' + displayPkmName(ref.pkm) + ' 全部六項 IV → 31（原始天賦已保留）。', 'success');
            render();
        }

        function useRareCandy() {
            var ref = selectedMonRef();
            if (!ref) { notify('請先選擇要培育的寶可夢。', 'warning'); return; }
            var def = itemDef('rarecandy');
            if (!def || !def.effect || def.effect.kind !== 'level') return;
            if (bagCount('rarecandy') <= 0) { notify('背包中沒有神奇糖果。', 'warning'); return; }
            var oldLv = Number(ref.pkm.lv);
            if (!Number.isFinite(oldLv)) oldLv = 1;
            oldLv = clamp(Math.floor(oldLv), 1, 100);
            if (oldLv >= 100) { notify(displayPkmName(ref.pkm) + ' 已經達到 Lv.100，無法再使用神奇糖果。', 'info'); return; }
            var gain = Math.max(1, Math.floor(Number(def.effect.amount) || 1));
            var newLv = clamp(oldLv + gain, 1, 100);
            if (!consumeItem('rarecandy', 1)) { notify('背包中沒有神奇糖果。', 'warning'); return; }
            ref.pkm.lv = newLv;
            notify('神奇糖果：' + displayPkmName(ref.pkm) + ' Lv.' + oldLv + ' → Lv.' + newLv + '。', 'success');
            render();
        }

        function useMint() {
            var ref = selectedMonRef();
            if (!ref) { notify('請先選擇要培育的寶可夢。', 'warning'); return; }
            var select = document.getElementById('bag-mint-select');
            var id = select ? select.value : ui.mintSelect;
            if (!id) { notify('請先選擇薄荷。', 'warning'); return; }
            id = itemId(id);
            var def = itemDef(id);
            if (!def || !def.effect || def.effect.kind !== 'mint') return;
            if (bagCount(id) <= 0) { notify('背包中沒有這個薄荷。', 'warning'); return; }
            if (String(ref.pkm.nature || '') === String(def.effect.nature)) {
                notify(displayPkmName(ref.pkm) + ' 的性格已經是 ' + def.effect.nature + '。', 'info');
                return;
            }
            consumeItem(id, 1);
            var old = ref.pkm.nature || '?';
            ref.pkm.nature = def.effect.nature;
            notify('薄荷：性格 ' + old + ' → ' + def.effect.nature + '。', 'success');
            render();
        }

        function useAbilityItem(kind) {
            if (kind !== 'patch' && kind !== 'capsule') return;
            var ref = selectedMonRef();
            if (!ref) { notify('請先選擇要培育的寶可夢。', 'warning'); return; }
            var refLoc = ref.loc;
            var refKey = ref.key;
            var itemKey = kind === 'patch' ? 'abilitypatch' : 'abilitycapsule';
            var title = kind === 'patch' ? '特性膏藥' : '特性膠囊';
            if (bagCount(itemKey) <= 0) { notify('背包中沒有' + title + '。', 'warning'); return; }
            ensurePokedexLoaded().then(function () {
                if (!draft) return;
                var nowRef = selectedMonRef();
                if (!nowRef || nowRef.loc !== refLoc || nowRef.key !== refKey) return;
                var dex = findDexEntry(nowRef.pkm.species || nowRef.pkm.name);
                if (!dex || !dex.abilities) { notify('找不到這隻寶可夢的特性資料。', 'error'); return; }
                if (bagCount(itemKey) <= 0) { notify('背包中已沒有' + title + '。', 'warning'); return; }
                var normal = [];
                var hidden = null;
                Object.keys(dex.abilities).forEach(function (k) {
                    var val = dex.abilities[k];
                    if (!val) return;
                    if (String(k).toUpperCase() === 'H') hidden = val;
                    else if (normal.indexOf(val) < 0) normal.push(val);
                });
                var current = String(nowRef.pkm.ability || '');
                var target = null;
                if (kind === 'patch') {
                    if (hidden && current.toLowerCase() !== String(hidden).toLowerCase()) target = hidden;
                    else if (normal.length) target = normal.find(function (n) { return n.toLowerCase() !== current.toLowerCase(); }) || null;
                } else {
                    if (normal.length >= 2) {
                        var idx = normal.findIndex(function (n) { return n.toLowerCase() === current.toLowerCase(); });
                        if (idx < 0) idx = normal.indexOf(current);
                        target = normal[(idx + 1) % normal.length];
                        if (target && target.toLowerCase() === current.toLowerCase()) target = null;
                    }
                }
                if (!target) {
                    notify(kind === 'patch' ? '這隻寶可夢已擁有隱藏特性或無可切換特性。' : '這隻寶可夢沒有可切換的普通特性。', 'info');
                    return;
                }
                if (!consumeItem(itemKey, 1)) { notify('背包中已沒有' + title + '。', 'warning'); return; }
                var old = nowRef.pkm.ability || '?';
                nowRef.pkm.ability = target;
                notify(title + '：特性 ' + old + ' → ' + target + '。', 'success');
                render();
            });
        }

        /* ---------------- Super Training minigame ---------------- */
        function openSuperTraining(stat) {
            var ref = selectedMonRef();
            if (!ref) { notify('請先選擇要培育的寶可夢。', 'warning'); return; }
            if (STAT_KEYS.indexOf(stat) < 0) stat = 'hp';
            ui.minigameStat = stat;
            closeMiniGame();
            var wrap = document.createElement('div');
            wrap.id = 'pkm-bag-minigame';
            wrap.className = 'pkm-bag-minigame';
            wrap.innerHTML = '<div class="pkm-bag-minigame-box">' +
                '<button type="button" class="pkm-bag-minigame-close" data-close-minigame="1">關閉</button>' +
                '<iframe id="pkm-super-training-frame" src="../shared/minigames/super-training.html?stat=' +
                encodeURIComponent(stat) + '&v=20261219-training-1" title="訓練"></iframe></div>';
            wrap.addEventListener('click', function (event) {
                if (event.target === wrap) closeMiniGame();
                if (event.target && event.target.closest && event.target.closest('[data-close-minigame]')) {
                    closeMiniGame();
                }
            });
            document.body.appendChild(wrap);
        }

        function closeMiniGame() {
            var wrap = document.getElementById('pkm-bag-minigame');
            if (wrap) wrap.remove();
        }

        function handleMessage(event) {
            var data = event && event.data;
            if (!data || typeof data !== 'object') return;
            var type = String(data.type || data.event || '');
            if (type !== 'super-training-result' && type !== 'pkm-super-training-result') return;
            if (!document.getElementById('pkm-bag-minigame')) return;
            var detail = data.detail || data.payload || data.result || data;
            if (!detail || typeof detail !== 'object') return;
            var ref = selectedMonRef();
            if (!ref) { closeMiniGame(); return; }
            var stat = STAT_KEYS.indexOf(detail.stat) >= 0 ? detail.stat : ui.minigameStat;
            if (STAT_KEYS.indexOf(stat) < 0) stat = 'hp';
            var gained = clamp(Math.round(Number(detail.gained) || 0), 0, 120);
            var applied = applyEvDelta(ref.pkm, stat, gained);
            closeMiniGame();
            if (applied > 0) {
                notify('訓練完成：' + displayPkmName(ref.pkm) + ' ' + STAT_LABELS[stat] + ' EV +' + applied +
                    '（總分 ' + (Number(detail.score) || 0) + '）。', 'success');
            } else {
                notify('訓練完成，但 ' + STAT_LABELS[stat] + ' EV 已達上限，未增加。', 'warning');
            }
            render();
        }

        /* ---------------- Rendering ---------------- */
        function renderMonCard(loc, key, pkm, label) {
            var has = pkm && pkm.name;
            if (!has) {
                return '<div class="pkm-bag-mon empty" data-mon-card="1" data-mon-loc="' + loc + '" data-mon-key="' +
                    key + '" data-drop-mon="1">空位 · ' + escapeHtml(label) + '</div>';
            }
            var isSelected = ui.selectedMon && ui.selectedMon.loc === loc && ui.selectedMon.key === key;
            var moveSelected = ui.selection && ui.selection.kind === 'mon' &&
                ui.selection.loc === loc && ui.selection.key === key;
            var heldSelected = ui.selection && ui.selection.kind === 'held' &&
                ui.selection.loc === loc && ui.selection.key === key;
            var heldHtml;
            if (pkm.item) {
                var itemName = itemDisplayName(pkm.item);
                heldHtml = '<span class="pkm-bag-held' + (heldSelected ? ' selected' : '') +
                    '" draggable="true" data-drag-kind="held" data-loc="' + loc +
                    '" data-key="' + key + '" data-held-mon="' + loc + '" data-held-key="' + key + '">' +
                    itemImgHtml(pkm.item, '') + '<span>' + escapeHtml(itemName) + '</span></span>';
            } else {
                heldHtml = '<span class="pkm-bag-held none">無持有物</span>';
            }
            var isLead = loc === 'party' && pkm.isLead === true;
            return '<div class="pkm-bag-mon' + (isSelected ? ' selected' : '') +
                (moveSelected ? ' move-selected' : '') + '" data-mon-card="1" draggable="true" ' +
                'data-drag-kind="mon" data-loc="' + loc + '" data-key="' + key + '" data-mon-loc="' + loc +
                '" data-mon-key="' + key + '" data-drop-mon="1">' +
                '<span class="pkm-bag-slot-tag">' + escapeHtml(isLead ? label + ' ★' : label) + '</span>' +
                spriteImgHtml(pkm, 'pkm-bag-sprite', displayPkmName(pkm), 'lazy') +
                '<div class="pkm-bag-mon-info">' +
                '<div class="pkm-bag-mon-name">' + escapeHtml(displayPkmName(pkm)) + ' <small>Lv.' + escapeHtml(pkm.lv || '?') + '</small></div>' +
                '<div class="pkm-bag-mon-sub">EV ' + totalEvs(pkm) + ' / 510</div>' +
                heldHtml +
                '</div>' +
                '<button type="button" class="pkm-bag-train-btn" data-train-mon="' + loc + '|' + key + '">培育</button>' +
                '</div>';
        }

        function isCompactPendingViewport() {
            try {
                return typeof root.matchMedia === 'function' &&
                    root.matchMedia('(max-width: 980px)').matches === true;
            } catch (_) {
                return false;
            }
        }

        function isPendingCollapsed(diff) {
            if (ui.pendingCollapsed === true || ui.pendingCollapsed === false) return ui.pendingCollapsed;
            return isCompactPendingViewport() || diff.lines.length > 6;
        }

        function renderPendingBanner(diff) {
            if (!diff.hasChanges) return '';
            var collapsed = isPendingCollapsed(diff);
            var linesHtml = diff.lines.map(function (l) { return '・' + escapeHtml(l); }).join('<br>');
            return '<div class="pkm-bag-pending' + (collapsed ? ' collapsed' : '') + '">' +
                '<button type="button" class="pkm-bag-pending-toggle" data-toggle-pending="1" aria-expanded="' +
                (collapsed ? 'false' : 'true') + '">' +
                '<span class="pkm-bag-pending-title"><b>待結算變更（' + diff.lines.length + ' 項）</b>' +
                '<small>尚未寫入世界狀態</small></span>' +
                '<span class="pkm-bag-pending-action">' + (collapsed ? '展開 ▾' : '折疊 ▴') + '</span>' +
                '</button>' +
                (collapsed ? '' : '<div class="pkm-bag-pending-list">' + linesHtml + '</div>') +
                '</div>';
        }

        function renderSelectionBar() {
            var sel = ui.selection;
            if (!sel) return '';
            if (sel.kind === 'bag') {
                var bagText = '<b>已選取道具：' + escapeHtml(itemDisplayName(sel.itemId)) + ' ×' + bagCount(sel.itemId) +
                    '</b> — 切換到「隊伍」或「盒子」分頁，點擊寶可夢即可裝備／替換持有物。';
                return '<div class="pkm-bag-selection-bar"><span>' + bagText +
                    '</span><button type="button" class="pkm-bag-mini-btn" data-clear-selection="1">取消選取</button></div>';
            }
            if (sel.kind === 'held') {
                if (sel.loc === 'box' && isCloudBoxLocked()) return '';
                var heldMon = getMonAt(sel.loc, sel.key);
                if (!heldMon || !heldMon.item) return '';
                var heldText = '<b>已選取持有物：' + escapeHtml(itemDisplayName(heldMon.item)) + '（' +
                    escapeHtml(displayPkmName(heldMon)) + '）</b> — 點擊另一隻寶可夢交換持有物，或切換到「背包」分頁收回。';
                return '<div class="pkm-bag-selection-bar"><span>' + heldText +
                    '</span><button type="button" class="pkm-bag-mini-btn" data-clear-selection="1">取消選取</button></div>';
            }
            if (sel.kind === 'mon') {
                if (sel.loc === 'box' && isCloudBoxLocked()) return '';
                var moveMon = getMonAt(sel.loc, sel.key);
                if (!moveMon || !moveMon.name) return '';
                var monText = '<b>已選取寶可夢：' + escapeHtml(displayPkmName(moveMon)) +
                    '</b> — 切換到「隊伍」或「盒子」分頁，點擊目標位置即可交換；點擊空位可移動。';
                return '<div class="pkm-bag-selection-bar"><span>' + monText +
                    '</span><button type="button" class="pkm-bag-mini-btn" data-clear-selection="1">取消選取</button></div>';
            }
            return '';
        }

        function renderInventory() {
            var work = draft.work;
            var invPanel = ui.invPanel === 'box' || ui.invPanel === 'bag' ? ui.invPanel : 'party';
            var signalStatus = getCloudBoxSignal();
            var boxLocked = Boolean(signalStatus && signalStatus.covered === false);
            var boxLoading = boxLocked && signalStatus.reason === 'LOADING';
            var currentDb = getDb();
            var signalCoords = cloudSignalApi() && typeof cloudSignalApi().getDbLocation === 'function'
                ? cloudSignalApi().getDbLocation(currentDb)
                : (getLocationCoords(currentDb) || { x: 0, y: 0 });
            var partyHtml = '';
            var partyCount = 0;
            for (var i = 1; i <= 6; i += 1) {
                var key = 'slot' + i;
                if (work.party[key] && work.party[key].name) partyCount += 1;
                partyHtml += renderMonCard('party', key, work.party[key], '隊伍 ' + i);
            }
            var boxKeys = Object.keys(work.box).filter(function (k) {
                return work.box[k] && work.box[k].name;
            }).sort();
            var boxHtml = '';
            if (boxLocked) {
                var api = cloudSignalApi();
                boxHtml = api && typeof api.buildBagOfflineNotice === 'function'
                    ? api.buildBagOfflineNotice(signalStatus, signalCoords.x, signalCoords.y)
                    : '<div class="pkm-bag-box-offline" data-box-offline="1"><strong>Box-Link 訊號中斷</strong><span>目前無法存取雲端盒子。</span></div>';
            } else {
                // Show a few trailing empty slots to make drop targets obvious.
                boxKeys.forEach(function (k, idx) {
                    boxHtml += renderMonCard('box', k, work.box[k], 'BOX ' + (idx + 1));
                });
                if (!boxKeys.length) {
                    boxHtml = '<div class="pkm-bag-empty-text">雲端盒子目前沒有寶可夢<br>可把隊伍寶可夢拖曳到下方空位，或透過交換放入</div>';
                }
                var maxBoxIndex = 0;
                boxKeys.forEach(function (k) {
                    var m = k.match(/^storage_(\d+)$/i);
                    if (m) maxBoxIndex = Math.max(maxBoxIndex, Number(m[1]));
                });
                var emptyBoxCount = Math.min(6, Math.max(0, 30 - boxKeys.length));
                for (var e = 1; e <= emptyBoxCount; e += 1) {
                    var emptyKey = 'storage_' + String(maxBoxIndex + e).padStart(2, '0');
                    boxHtml += renderMonCard('box', emptyKey, null, 'BOX ' + (boxKeys.length + e));
                }
            }
            var bagIds = Object.keys(work.bag).filter(function (id) { return work.bag[id] > 0; }).sort(function (a, b) {
                var catOrder = { key: 0, held: 1, berry: 2, ball: 3, ev: 4, crown: 5, ability: 6, mint: 7, pp: 8, medicine: 9 };
                var da = itemDef(a) || {};
                var db = itemDef(b) || {};
                var ca = catOrder[da.category] != null ? catOrder[da.category] : 99;
                var cb = catOrder[db.category] != null ? catOrder[db.category] : 99;
                return (ca - cb) || itemDisplayName(a).localeCompare(itemDisplayName(b));
            });
            var bagHtml = bagIds.map(function (id) {
                var def = itemDef(id) || { id: id, cn: id, name: id, desc: '' };
                var selected = ui.selectedBagItem === id;
                return '<div class="pkm-bag-item' + (selected ? ' selected' : '') + '" draggable="true" data-drag-kind="bag" ' +
                    'data-item-id="' + escapeHtml(id) + '" data-bag-item="' + escapeHtml(id) + '" title="' +
                    escapeHtml(def.cn || def.name || id) + '：' + escapeHtml(def.desc || '') + '">' +
                    '<span class="pkm-bag-item-count">×' + work.bag[id] + '</span>' +
                    itemImgHtml(id, '') +
                    '<span class="pkm-bag-item-name">' + escapeHtml(def.cn || def.name || id) + '</span>' +
                    '</div>';
            }).join('');
            if (!bagHtml) bagHtml = '<div class="pkm-bag-empty-text">背包是空的。前往商店購買道具，或進行培育與交換吧。</div>';

            var invTabs = [
                ['party', '隊伍', partyCount],
                ['box', '盒子', boxLocked ? '離線' : boxKeys.length],
                ['bag', '背包', bagIds.length]
            ].map(function (t) {
                return '<button type="button" class="pkm-bag-inv-tab' + (invPanel === t[0] ? ' active' : '') +
                    '" data-inv-switch="' + t[0] + '">' + t[1] + ' <b>' + t[2] + '</b></button>';
            }).join('');

            return '<div class="pkm-bag-inventory-shell">' +
                renderPendingBanner(computeDiff()) +
                '<p class="pkm-bag-hint pkm-bag-hint-desktop">三欄整理：左「隊伍」、中「雲端盒子」、右「背包」。拖曳操作：背包道具 → 寶可夢（裝備／替換）；持有物 → 其他寶可夢（交換）或 → 背包（收回）；寶可夢卡片 → 其他位置（交換位置）。也可以點選來源後點擊目標，再按「結算」一次合併送出。</p>' +
                '<p class="pkm-bag-hint pkm-bag-hint-mobile">手機版改用上方「隊伍 / 盒子 / 背包」分頁切換：先點選道具或寶可夢，再切換分頁點擊目標位置即可搬運，不需要拖曳；每次操作後按「結算」合併送出。</p>' +
                '<div class="pkm-bag-inv-tabs">' + invTabs + '</div>' +
                renderSelectionBar() +
                '<div class="pkm-bag-inventory-layout">' +
                '<section class="pkm-bag-inv-panel pkm-bag-inv-party' + (invPanel === 'party' ? ' mobile-active' : '') +
                '" data-inv-panel="party">' +
                '<div class="pkm-bag-section-head"><h4>隊伍 / PARTY</h4><small>6 隻 · 點「培育」進行努力值與極限特訓</small></div>' +
                '<div class="pkm-bag-inv-scroll"><div class="pkm-bag-party-grid">' + partyHtml + '</div></div>' +
                '</section>' +
                '<section class="pkm-bag-inv-panel pkm-bag-inv-box' + (invPanel === 'box' ? ' mobile-active' : '') +
                '" data-inv-panel="box">' +
                '<div class="pkm-bag-section-head"><h4>雲端盒子 / BOX</h4><small>' +
                (boxLocked
                    ? (boxLoading ? '正在連線 Box-Link…' : 'Box-Link 訊號中斷 · 無法存取雲端盒子')
                    : (boxKeys.length + ' 隻 · 同樣可整理持有物與培育')) + '</small></div>' +
                '<div class="pkm-bag-inv-scroll"><div class="pkm-bag-box-grid">' + boxHtml + '</div></div>' +
                '</section>' +
                '<section class="pkm-bag-inv-panel pkm-bag-inv-bag' + (invPanel === 'bag' ? ' mobile-active' : '') +
                '" data-inv-panel="bag">' +
                '<div class="pkm-bag-section-head"><h4>背包 / BAG</h4><small>點擊道具選取；點擊此區可收回已選取的持有物</small></div>' +
                '<div class="pkm-bag-inv-scroll"><div class="pkm-bag-bag-grid" data-drop-bag="1">' + bagHtml + '</div></div>' +
                '</section>' +
                '</div>' +
                '</div>';
        }

        function renderShop() {
            var c = catalog();
            if (!c) return '<div class="pkm-bag-empty-text">商店資料載入失敗。</div>';
            var db = getDb();
            var coords = getLocationCoords(db);
            var nearby = coords ? c.findNearbyShop(coords.x, coords.y) : null;
            if (nearby && nearby.shop && !ui.shopId) ui.shopId = nearby.shop.id;
            if (ui.shopId && (!nearby || nearby.shop.id !== ui.shopId)) {
                // Keep selection only if user explicitly picked a nearby shop.
            }
            var shopList = Object.values(c.SHOPS).map(function (shop) {
                var isNear = nearby && nearby.shop && nearby.shop.id === shop.id;
                var isActive = ui.shopId === shop.id && isNear;
                return '<button type="button" class="pkm-bag-shop-card' + (isActive ? ' active' : '') + (isNear ? '' : ' locked') +
                    '" data-shop="' + escapeHtml(shop.id) + '">' +
                    '<strong>' + escapeHtml(shop.name) + '</strong>' +
                    '<small>' + escapeHtml(shop.subtitle || '') + (isNear ? ' · 可進入' : ' · 不在附近') + '</small>' +
                    '</button>';
            }).join('');
            var body = '';
            if (!coords) {
                body = '<div class="pkm-bag-empty-text">尚未取得目前地圖座標，無法判斷附近商店。</div>';
            } else if (!nearby) {
                body = '<div class="pkm-bag-empty-text">目前座標 [' + coords.x + ', ' + coords.y +
                    '] 附近沒有商店。<br>請移動到各區商店或對戰塔補給櫃檯後再打開戰術背包。</div>';
            } else {
                var shop = nearby.shop;
                if (ui.shopCurrency === 'BP' && !shop.acceptsBP) ui.shopCurrency = 'C';
                var currency = ui.shopCurrency === 'BP' ? 'BP' : 'C';
                var items = c.listShopItems(shop.id, currency);
                var toolbar = '<div class="pkm-bag-shop-toolbar">' +
                    '<span class="pkm-bag-sub">目前位置 [' + coords.x + ', ' + coords.y + '] · 距離 ' + nearby.distance + ' 格</span>' +
                    (shop.acceptsBP ? ('<button type="button" class="pkm-bag-currency-btn' + (currency === 'C' ? ' active' : '') + '" data-currency="C">C 點</button>' +
                        '<button type="button" class="pkm-bag-currency-btn' + (currency === 'BP' ? ' active' : '') + '" data-currency="BP">BP</button>') : '') +
                    '</div>';
                var itemsHtml = items.map(function (item) {
                    var price = item.buyPrice;
                    var balance = currency === 'BP' ? draft.work.bp : draft.work.credits;
                    var canAfford = price != null && balance >= price;
                    return '<div class="pkm-bag-shop-item">' +
                        itemImgHtml(item.id, '') +
                        '<div class="pkm-bag-shop-item-info">' +
                        '<div class="pkm-bag-shop-item-name">' + escapeHtml(item.cn || item.name) +
                        '<small class="pkm-bag-shop-item-en">' + escapeHtml(item.name || '') + '</small></div>' +
                        '<div class="pkm-bag-shop-item-desc">' + escapeHtml(item.desc || '') + '</div>' +
                        '</div>' +
                        '<button type="button" class="pkm-bag-buy-btn" data-buy="' + escapeHtml(shop.id) + '|' +
                        currency + '|' + escapeHtml(item.id) + '"' + (canAfford ? '' : ' disabled') + '>' +
                        (price == null ? '未定價' : price + ' ' + currency) + '</button>' +
                        '</div>';
                }).join('');
                if (!itemsHtml) itemsHtml = '<div class="pkm-bag-empty-text">此分類目前沒有商品。</div>';
                body = '<div class="pkm-bag-shop-main">' +
                    '<div class="pkm-bag-shop-sub">' + escapeHtml(shop.subtitle || '') + '</div>' +
                    '<h3>' + escapeHtml(shop.name) + '</h3>' +
                    '<p class="pkm-bag-shop-desc">' + escapeHtml(shop.desc || '') +
                    (shop.acceptsBP ? '<br>C 點可購買所有商品；BP 可兌換神奇糖果、皇冠、特性膠囊／膏藥、薄荷與 PP 提升道具。' : '') + '</p>' +
                    toolbar +
                    '<div class="pkm-bag-shop-grid">' + itemsHtml + '</div>' +
                    '</div>';
            }
            return renderPendingBanner(computeDiff()) +
                '<p class="pkm-bag-hint">商店依所在地點開放；購買會先計入暫存草稿，按「結算」才正式扣款與入袋。</p>' +
                '<div class="pkm-bag-shop-layout">' +
                '<div class="pkm-bag-shop-list">' + shopList + '</div>' +
                body +
                '</div>';
        }

        function pokemonOptionsHtml(selected, includeEmpty) {
            var work = draft.work;
            var options = [];
            if (includeEmpty) options.push('<option value="">— 請選擇寶可夢 —</option>');
            for (var i = 1; i <= 6; i += 1) {
                var key = 'slot' + i;
                var pkm = work.party[key];
                if (pkm && pkm.name) {
                    var val = 'party|' + key;
                    options.push('<option value="' + val + '"' + (selected === val ? ' selected' : '') + '>隊伍 ' + i +
                        ' · ' + escapeHtml(displayPkmName(pkm)) + ' Lv.' + (pkm.lv || '?') + '</option>');
                }
            }
            if (!isCloudBoxLocked()) {
                Object.keys(work.box).sort().forEach(function (k, idx) {
                    var pkm = work.box[k];
                    if (pkm && pkm.name) {
                        var val = 'box|' + k;
                        options.push('<option value="' + val + '"' + (selected === val ? ' selected' : '') + '>BOX ' + (idx + 1) +
                            ' · ' + escapeHtml(displayPkmName(pkm)) + ' Lv.' + (pkm.lv || '?') + '</option>');
                    }
                });
            }
            if (options.length === (includeEmpty ? 1 : 0)) {
                options.push('<option value="">沒有可選擇的寶可夢</option>');
            }
            return options.join('');
        }

        function renderTrade() {
            var tradeOfferValue = ui.tradeOfferKey;
            var selectOffer = document.getElementById('bag-trade-offer');
            if (selectOffer && selectOffer.value) tradeOfferValue = selectOffer.value;
            var wonderValue = ui.wonderKey;
            var selectWonder = document.getElementById('bag-wonder-select');
            if (selectWonder && selectWonder.value) wonderValue = selectWonder.value;
            var codeText = ui.tradeCode || '';
            var pasteText = ui.tradePaste || '';
            var codeReadonly = codeText ? '' : ' readonly';
            var copyBtn = '<button type="button" class="pkm-bag-btn alt" data-copy-code="1"' + (codeText ? '' : ' disabled') + '>複製</button>';
            var boxOfflineHint = isCloudBoxLocked()
                ? '<p class="pkm-bag-hint">目前不在 Box-Link 訊號範圍內，雲端盒子暫時無法用於交換；隊伍寶可夢仍可交換。</p>'
                : '';
            var wonderRemaining = getWonderTradeCooldownRemaining();
            var wonderCooling = wonderRemaining > 0;
            var wonderButtonLabel = wonderCooling
                ? '冷卻中 ' + formatWonderTradeCooldown(wonderRemaining)
                : '開始奇蹟交換';
            return renderPendingBanner(computeDiff()) +
                boxOfflineHint +
                '<p class="pkm-bag-hint">奇蹟交換每次完成後需等待 5 分鐘冷卻，會用一隻合法的一般／地區形態寶可夢替換你選定的寶可夢；朋友交換採交換代碼（非同步）：上方產生並複製你的代碼傳給朋友，朋友把代碼貼到下方即可完成交換。</p>' +
                '<div class="pkm-bag-trade-grid">' +
                '<div class="pkm-bag-card">' +
                '<h4>奇蹟交換 / WONDER TRADE</h4>' +
                '<p>選一隻寶可夢送出，隨機換回一隻野生寶可夢（等級相近、隨機個體與性格）。每次完成後需等待 5 分鐘才能再次交換。</p>' +
                '<select id="bag-wonder-select" class="pkm-bag-select">' + pokemonOptionsHtml(wonderValue, true) + '</select>' +
                '<button type="button" class="pkm-bag-btn' + (wonderCooling ? ' cooling' : '') +
                '" data-wonder="1" aria-disabled="' + (wonderCooling ? 'true' : 'false') + '">' +
                wonderButtonLabel + '</button>' +
                '</div>' +
                '<div class="pkm-bag-card">' +
                '<h4>交換代碼 / EXCHANGE CODE</h4>' +
                '<p>先選定要交換出去的寶可夢，再產生代碼。對方貼上你的代碼後，你就會收到對方選定的寶可夢（對方也會收到你的）。</p>' +
                '<select id="bag-trade-offer" class="pkm-bag-select">' + pokemonOptionsHtml(tradeOfferValue, true) + '</select>' +
                '<div class="pkm-bag-code-row"><button type="button" class="pkm-bag-btn alt" data-gen-code="1">產生我的交換代碼</button>' + copyBtn + '</div>' +
                '<textarea id="bag-trade-code" class="pkm-bag-textarea" readonly placeholder="產生的交換代碼會顯示在這裡">' + escapeHtml(codeText) + '</textarea>' +
                '</div>' +
                '<div class="pkm-bag-card pkm-bag-trade-full">' +
                '<h4>貼上朋友的交換代碼</h4>' +
                '<p>在下方貼上朋友給的 PKM1 交換代碼，並確認上方「要交換出去的寶可夢」選擇正確，再按確認交換。</p>' +
                '<textarea id="bag-trade-paste" class="pkm-bag-textarea" placeholder="貼上朋友的交換代碼：PKM1.XXXXX.XXXX">' + escapeHtml(pasteText) + '</textarea>' +
                '<button type="button" class="pkm-bag-btn" data-paste-trade="1">確認交換</button>' +
                '</div>' +
                '</div>';
        }

        function renderTraining() {
            var work = draft.work;
            var boxLocked = isCloudBoxLocked();
            if (ui.selectedMon && ui.selectedMon.loc === 'box' && boxLocked) ui.selectedMon = null;
            if (!ui.selectedMon) {
                for (var i = 1; i <= 6 && !ui.selectedMon; i += 1) {
                    if (work.party['slot' + i] && work.party['slot' + i].name) {
                        ui.selectedMon = { loc: 'party', key: 'slot' + i };
                    }
                }
                if (!ui.selectedMon && !boxLocked) {
                    var firstBox = Object.keys(work.box).sort()[0];
                    if (firstBox) ui.selectedMon = { loc: 'box', key: firstBox };
                }
            }
            var ref = selectedMonRef();
            var selectorHtml = '';
            for (var j = 1; j <= 6; j += 1) {
                var p = work.party['slot' + j];
                if (p && p.name) {
                    var active = ui.selectedMon && ui.selectedMon.loc === 'party' && ui.selectedMon.key === ('slot' + j);
                    selectorHtml += '<button type="button" class="pkm-bag-train-chip' + (active ? ' active' : '') +
                        '" data-train-mon="party|slot' + j + '">' + spriteImgHtml(p, '', '', '') +
                        escapeHtml(displayPkmName(p)) + '</button>';
                }
            }
            if (!boxLocked) {
                Object.keys(work.box).sort().forEach(function (k) {
                    var p = work.box[k];
                    if (!p || !p.name) return;
                    var active = ui.selectedMon && ui.selectedMon.loc === 'box' && ui.selectedMon.key === k;
                    selectorHtml += '<button type="button" class="pkm-bag-train-chip' + (active ? ' active' : '') +
                        '" data-train-mon="box|' + k + '">' + spriteImgHtml(p, '', '', '') +
                        escapeHtml(displayPkmName(p)) + '</button>';
                });
            }
            if (!selectorHtml) selectorHtml = '<div class="pkm-bag-empty-text">沒有可培育的寶可夢。</div>';
            var trainingBoxHint = boxLocked
                ? '<p class="pkm-bag-hint">目前不在 Box-Link 訊號範圍內，雲端盒子暫時無法用於培育；隊伍寶可夢仍可培育。</p>'
                : '';
            if (!ref) {
                return renderPendingBanner(computeDiff()) +
                    trainingBoxHint +
                    '<div class="pkm-bag-train-selector">' + selectorHtml + '</div>' +
                    '<div class="pkm-bag-empty-text">請選擇要培育的寶可夢。</div>';
            }
            var meta = ensureStatsMeta(ref.pkm);
            var evRows = STAT_KEYS.map(function (stat) {
                var val = meta.evs[stat] || 0;
                var pct = Math.min(100, Math.round(val / 252 * 100));
                var toolHtml = [];
                Object.keys(work.bag).sort().forEach(function (id) {
                    var count = work.bag[id];
                    if (count <= 0) return;
                    var def = itemDef(id);
                    if (!def || !def.effect) return;
                    if ((def.effect.kind === 'ev' || def.effect.kind === 'evLower') && def.effect.stat === stat) {
                        var amount = Math.abs(Number(def.effect.amount) || 10);
                        var label = (def.effect.kind === 'evLower' ? '-' : '+') + amount;
                        toolHtml.push('<button type="button" class="pkm-bag-mini-btn" data-use-ev="' + escapeHtml(id) +
                            '|' + stat + '">' + escapeHtml(def.cn || def.name) + ' ×' + count + ' (' + label + ')</button>');
                    }
                });
                return '<div class="pkm-bag-ev-row">' +
                    '<span class="pkm-bag-ev-label">' + STAT_LABELS[stat] + '</span>' +
                    '<div class="pkm-bag-ev-bar"><div class="pkm-bag-ev-fill' + (val >= 252 ? ' max' : '') +
                    '" style="width:' + pct + '%"></div></div>' +
                    '<span class="pkm-bag-ev-val">' + val + '/252</span>' +
                    '</div>' +
                    '<div class="pkm-bag-ev-tools"><button type="button" class="pkm-bag-mini-btn primary" data-super-train="' +
                    stat + '">訓練</button>' + toolHtml.join('') + '</div>';
            }).join('');
            var total = totalEvs(ref.pkm);
            var naturalIvs = naturalIvsOf(meta);
            var ivHtml = STAT_KEYS.map(function (stat) {
                var iv = meta.ivs[stat] || 0;
                var naturalIv = naturalIvs[stat];
                var trained = iv >= 31 && naturalIv < 31;
                var naturalMax = iv >= 31 && naturalIv >= 31;
                var canCap = bagCount('bottlecap') > 0 && iv < 31;
                var chipClass = 'pkm-bag-iv-chip' + (naturalMax ? ' max' : '') + (trained ? ' trained' : '');
                var chipTitle = trained
                    ? '目前個體值 31（王冠極限特訓）；原始天賦 ' + naturalIv
                    : '目前個體值 ' + iv + (naturalMax ? '（天生滿值）' : '（天生）');
                return '<div class="' + chipClass + '" title="' + escapeHtml(chipTitle) + '">' +
                    '<span class="pkm-bag-iv-stat">' + STAT_LABELS[stat] + '</span>' +
                    '<span class="pkm-bag-iv-value"><b>' + iv + '</b>' +
                    (naturalMax
                        ? '<span class="pkm-bag-iv-mark natural">★</span>'
                        : (trained ? '<span class="pkm-bag-iv-mark trained">' + IV_CROWN_ICON + '</span>' : '')) +
                    '</span>' +
                    (trained ? '<span class="pkm-bag-iv-origin">天賦 ' + naturalIv + '</span>' : '') +
                    (canCap ? '<button type="button" class="pkm-bag-mini-btn" data-bottle-cap="' + stat + '">王冠→31</button>' : '') +
                    '</div>';
            }).join('');
            var mintIds = Object.keys(work.bag).filter(function (id) {
                var def = itemDef(id);
                return def && def.category === 'mint' && work.bag[id] > 0;
            }).sort();
            var mintHtml = '';
            if (mintIds.length) {
                mintHtml = '<div class="pkm-bag-mint-row">' +
                    '<select id="bag-mint-select" class="pkm-bag-select">' + mintIds.map(function (id) {
                        var def = itemDef(id);
                        return '<option value="' + escapeHtml(id) + '"' + (ui.mintSelect === id ? ' selected' : '') + '>' +
                            escapeHtml(def.cn || def.name) + ' ×' + work.bag[id] + '</option>';
                    }).join('') + '</select>' +
                    '<button type="button" class="pkm-bag-btn alt" data-use-mint="1">使用薄荷</button>' +
                    '</div>';
            }
            var abilityHtml = '';
            if (bagCount('abilitycapsule') > 0) {
                abilityHtml += '<button type="button" class="pkm-bag-btn alt" data-use-ability="capsule">特性膠囊 ×' + bagCount('abilitycapsule') + '</button>';
            }
            if (bagCount('abilitypatch') > 0) {
                abilityHtml += '<button type="button" class="pkm-bag-btn alt" data-use-ability="patch">特性膏藥 ×' + bagCount('abilitypatch') + '</button>';
            }
            return renderPendingBanner(computeDiff()) +
                trainingBoxHint +
                '<div class="pkm-bag-train-selector">' + selectorHtml + '</div>' +
                '<div class="pkm-bag-train-panel">' +
                '<div class="pkm-bag-card">' +
                '<h4>' + escapeHtml(displayPkmName(ref.pkm)) + ' · 努力值 EVs <small>' + total + ' / 510</small></h4>' +
                '<p>單項上限 252、六項總和上限 510。可使用背包中的努力值藥劑／羽毛／降努力值樹果，或遊玩訓練踢球小遊戲直接增加努力值。</p>' +
                evRows +
                '</div>' +
                '<div class="pkm-bag-card">' +
                '<h4>極限特訓 · 個體值 IVs</h4>' +
                '<p>銀色王冠可把一項個體值提升到 31；金色王冠一次把全部六項提升到 31。金色 ★ 代表原始就滿值的個體；藍色皇冠符號代表後天極限特訓補上的 31，下方會保留並顯示原本的天賦數值。</p>' +
                '<div class="pkm-bag-iv-legend">' +
                '<span class="natural"><em class="pkm-bag-iv-mark natural">★</em>天生 31（原始滿值）</span>' +
                '<span class="trained"><em class="pkm-bag-iv-mark trained">' + IV_CROWN_ICON + '</em>王冠特訓（顯示原始天賦）</span>' +
                '</div>' +
                '<div class="pkm-bag-iv-grid">' + ivHtml + '</div>' +
                '<button type="button" class="pkm-bag-btn" data-gold-cap="1"' + (bagCount('goldbottlecap') > 0 ? '' : ' disabled') + '>' +
                '使用金色王冠（×' + bagCount('goldbottlecap') + '）全部 → 31</button>' +
                '<h4 class="pkm-bag-card-subhead">性格與特性</h4>' +
                '<p>目前性格：<b>' + escapeHtml(ref.pkm.nature || '未知') + '</b>　目前特性：<b>' + escapeHtml(ref.pkm.ability || '未知') + '</b></p>' +
                mintHtml +
                (abilityHtml ? '<div class="pkm-bag-ability-row">' + abilityHtml + '</div>' : '') +
                '<h4 class="pkm-bag-card-subhead">等級・神奇糖果</h4>' +
                '<p>神奇糖果可在對戰塔補給櫃檯以 25 BP 兌換，或透過劇情、探索、活動與強敵獎勵取得；每顆讓所選寶可夢提升 1 級（最高 Lv.100）。升級後請依劇情檢查新招式與進化。</p>' +
                '<div class="pkm-bag-ability-row">' +
                '<button type="button" class="pkm-bag-btn alt" data-use-rarecandy="1"' +
                (bagCount('rarecandy') > 0 && Number(ref.pkm.lv || 1) < 100 ? '' : ' disabled') + '>' +
                (bagCount('rarecandy') > 0
                    ? '使用神奇糖果 ×' + bagCount('rarecandy') + '（Lv.+1）'
                    : '神奇糖果 ×0（BP 兌換／劇情取得）') + '</button>' +
                '</div>' +
                '</div>' +
                '</div>';
        }

        function captureBagScrollState() {
            var state = {
                tab: lastRenderedTab,
                body: null,
                invScroll: [],
                shopList: [],
                activeBuy: null
            };
            try {
                var active = document.activeElement;
                if (active && typeof active.getAttribute === 'function') {
                    state.activeBuy = active.getAttribute('data-buy');
                }
                var body = document.querySelector('.pkm-bag-body');
                if (body) state.body = { top: body.scrollTop || 0, left: body.scrollLeft || 0 };
                var inv = document.querySelectorAll('.pkm-bag-inv-scroll');
                for (var i = 0; i < inv.length; i += 1) {
                    state.invScroll.push({ top: inv[i].scrollTop || 0, left: inv[i].scrollLeft || 0 });
                }
                var shopLists = document.querySelectorAll('.pkm-bag-shop-list');
                for (var j = 0; j < shopLists.length; j += 1) {
                    state.shopList.push({ top: shopLists[j].scrollTop || 0, left: shopLists[j].scrollLeft || 0 });
                }
            } catch (_) {}
            return state;
        }

        function restoreBagScrollState(state) {
            if (!state || state.tab !== ui.tab) return;
            try {
                var body = document.querySelector('.pkm-bag-body');
                if (body && state.body) {
                    body.scrollTop = state.body.top;
                    body.scrollLeft = state.body.left;
                }
                var inv = document.querySelectorAll('.pkm-bag-inv-scroll');
                for (var i = 0; i < inv.length; i += 1) {
                    var invPos = state.invScroll[i];
                    if (invPos) {
                        inv[i].scrollTop = invPos.top;
                        inv[i].scrollLeft = invPos.left;
                    }
                }
                var shopLists = document.querySelectorAll('.pkm-bag-shop-list');
                for (var j = 0; j < shopLists.length; j += 1) {
                    var shopPos = state.shopList[j];
                    if (shopPos) {
                        shopLists[j].scrollTop = shopPos.top;
                        shopLists[j].scrollLeft = shopPos.left;
                    }
                }
                if (state.activeBuy) {
                    var buttons = document.querySelectorAll('[data-buy]');
                    for (var k = 0; k < buttons.length; k += 1) {
                        if (buttons[k].getAttribute('data-buy') === state.activeBuy && !buttons[k].disabled) {
                            if (typeof buttons[k].focus === 'function') {
                                try { buttons[k].focus({ preventScroll: true }); }
                                catch (_) { buttons[k].focus(); }
                            }
                            break;
                        }
                    }
                }
            } catch (_) {}
        }

        function render() {
            if (!ui.open || !draft) return;
            var overlay = ensureOverlay();
            var scrollState = captureBagScrollState();
            var diff = computeDiff();
            var player = getPlayer(getDb());
            var unlockHint = isUnlocked() ? '' : '';
            var tabs = [
                ['inventory', '背包整理'],
                ['shop', '商店'],
                ['trade', '交換'],
                ['training', '培育 / 極限特訓'],
                ['camp', '露營']
            ].map(function (t) {
                return '<button type="button" class="pkm-bag-tab' + (ui.tab === t[0] ? ' active' : '') +
                    '" data-tab="' + t[0] + '">' + t[1] + '</button>';
            }).join('');
            var body;
            if (ui.tab === 'shop') body = renderShop();
            else if (ui.tab === 'trade') body = renderTrade();
            else if (ui.tab === 'training') body = renderTraining();
            else if (ui.tab === 'camp') body = renderCamp();
            else body = renderInventory();
            overlay.innerHTML = '<div class="pkm-bag-panel" role="dialog" aria-modal="true" aria-label="戰術背包">' +
                '<div class="pkm-bag-header">' +
                '<div class="pkm-bag-title"><strong>戰術背包 · TACTICAL BAG</strong><span>' + escapeHtml(unlockHint || 'PKM PINK FIELD KIT') + '</span></div>' +
                '<div class="pkm-bag-wallet">' +
                '<span class="pkm-bag-chip">C 點 <b>' + draft.work.credits + '</b></span>' +
                '<span class="pkm-bag-chip">BP <b>' + draft.work.bp + '</b></span>' +
                '</div>' +
                '<button type="button" class="pkm-bag-settle" data-settle="1"' +
                (!diff.hasChanges || ui.settling ? ' disabled' : '') + '>' +
                (ui.settling ? '結算中...' : '結算' + (diff.hasChanges ? '（' + diff.lines.length + '）' : '')) + '</button>' +
                '<button type="button" class="pkm-bag-close" data-bag-close="1">關閉</button>' +
                '</div>' +
                '<div class="pkm-bag-tabs">' + tabs + '</div>' +
                '<div class="pkm-bag-body' + (ui.tab === 'inventory' ? ' pkm-bag-body-inventory' : '') +
                (ui.tab === 'camp' ? ' pkm-bag-body-camp' : '') + '">' + body + '</div>' +
                '</div>';
            lastRenderedTab = ui.tab;
            restoreBagScrollState(scrollState);
        }

        /* ---------------- Events ---------------- */
        function ensureOverlay() {
            var overlay = document.getElementById('pkm-bag-overlay');
            if (!overlay) {
                overlay = document.createElement('div');
                overlay.id = 'pkm-bag-overlay';
                overlay.className = 'pkm-bag-overlay';
                document.body.appendChild(overlay);
            }
            if (!overlayBound) {
                overlayBound = true;
                overlay.addEventListener('click', handleClick);
                overlay.addEventListener('change', handleChange);
                overlay.addEventListener('input', handleInput);
                overlay.addEventListener('dragstart', handleDragStart);
                overlay.addEventListener('dragover', handleDragOver);
                overlay.addEventListener('dragleave', handleDragLeave);
                overlay.addEventListener('drop', handleDrop);
                overlay.addEventListener('dragend', handleDragEnd);
            }
            if (!messageBound) {
                messageBound = true;
                root.addEventListener('message', handleMessage);
            }
            return overlay;
        }

        function handleClick(event) {
            var t = event.target;
            if (!t || !t.closest) return;
            if (t.closest('[data-close-minigame]')) {
                closeMiniGame();
                return;
            }
            if (t.closest('[data-bag-close]')) {
                closeBag(false);
                return;
            }
            if (t.closest('[data-settle]')) {
                settleDraft();
                return;
            }
            var tab = t.closest('[data-tab]');
            if (tab) {
                ui.tab = tab.getAttribute('data-tab') || 'inventory';
                render();
                return;
            }
            var campGroupBtn = t.closest('[data-camp-group]');
            if (campGroupBtn) {
                setCampGroup(campGroupBtn.getAttribute('data-camp-group'));
                return;
            }
            var campIngBtn = t.closest('[data-camp-ing]');
            if (campIngBtn) {
                event.stopPropagation();
                toggleCampIngredient(campIngBtn.getAttribute('data-camp-ing'));
                return;
            }
            if (t.closest('[data-camp-cook]')) {
                doCampCook();
                return;
            }
            var campRecruitBtn = t.closest('[data-camp-recruit]');
            if (campRecruitBtn) {
                recruitCampWild(Number(campRecruitBtn.getAttribute('data-camp-recruit')));
                return;
            }
            var campDismissBtn = t.closest('[data-camp-dismiss]');
            if (campDismissBtn) {
                dismissCampWild(Number(campDismissBtn.getAttribute('data-camp-dismiss')));
                return;
            }
            var invSwitch = t.closest('[data-inv-switch]');
            if (invSwitch) {
                var nextPanel = invSwitch.getAttribute('data-inv-switch');
                if (nextPanel === 'party' || nextPanel === 'box' || nextPanel === 'bag') {
                    ui.invPanel = nextPanel;
                    render();
                }
                return;
            }
            if (t.closest('[data-clear-selection]')) {
                clearSelection();
                render();
                return;
            }
            if (t.closest('[data-toggle-pending]')) {
                var pendingDiff = computeDiff();
                ui.pendingCollapsed = !isPendingCollapsed(pendingDiff);
                render();
                return;
            }
            var train = t.closest('[data-train-mon]');
            if (train) {
                event.stopPropagation();
                var parts = String(train.getAttribute('data-train-mon') || '').split('|');
                if (parts.length === 2) {
                    if (cloudBoxLocBlocked(parts[0])) return;
                    if (getMonAt(parts[0], parts[1])?.name) {
                        ui.selectedMon = { loc: parts[0], key: parts[1] };
                    }
                }
                ui.tab = 'training';
                render();
                return;
            }
            var shopBtn = t.closest('[data-shop]');
            if (shopBtn) {
                var db = getDb();
                var coords = getLocationCoords(db);
                var c = catalog();
                var nearby = coords && c ? c.findNearbyShop(coords.x, coords.y) : null;
                var wanted = shopBtn.getAttribute('data-shop');
                if (nearby && nearby.shop && nearby.shop.id === wanted) {
                    ui.shopId = wanted;
                    ui.shopCurrency = 'C';
                    render();
                } else {
                    notify('不在這間商店附近，請移動到該地點後再進入。', 'warning');
                }
                return;
            }
            var currencyBtn = t.closest('[data-currency]');
            if (currencyBtn) {
                ui.shopCurrency = currencyBtn.getAttribute('data-currency') === 'BP' ? 'BP' : 'C';
                render();
                return;
            }
            var buyBtn = t.closest('[data-buy]');
            if (buyBtn) {
                var bparts = String(buyBtn.getAttribute('data-buy') || '').split('|');
                if (bparts.length === 3) buyItem(bparts[0], bparts[1], bparts[2]);
                return;
            }
            if (t.closest('[data-copy-code]')) {
                var codeArea = document.getElementById('bag-trade-code');
                var codeVal = (codeArea && codeArea.value) || ui.tradeCode || '';
                if (!codeVal) return;
                var done = function () { notify('交換代碼已複製。', 'success'); };
                if (root.navigator && root.navigator.clipboard && root.navigator.clipboard.writeText) {
                    root.navigator.clipboard.writeText(codeVal).then(done).catch(function () {
                        if (codeArea) { codeArea.select(); document.execCommand && document.execCommand('copy'); }
                        done();
                    });
                } else if (codeArea) {
                    codeArea.select();
                    try { document.execCommand && document.execCommand('copy'); } catch (_) {}
                    done();
                }
                return;
            }
            if (t.closest('[data-gen-code]')) { generateExchangeCode(); return; }
            if (t.closest('[data-paste-trade]')) { acceptExchangeCode(); return; }
            if (t.closest('[data-wonder]')) { doWonderTrade(); return; }
            var evBtn = t.closest('[data-use-ev]');
            if (evBtn) {
                var eparts = String(evBtn.getAttribute('data-use-ev') || '').split('|');
                if (eparts.length === 2) useEvItem(eparts[0], eparts[1]);
                return;
            }
            var bottle = t.closest('[data-bottle-cap]');
            if (bottle) { useBottleCap(bottle.getAttribute('data-bottle-cap')); return; }
            if (t.closest('[data-gold-cap]')) { useGoldBottleCap(); return; }
            var stBtn = t.closest('[data-super-train]');
            if (stBtn) { openSuperTraining(stBtn.getAttribute('data-super-train')); return; }
            if (t.closest('[data-use-mint]')) { useMint(); return; }
            if (t.closest('[data-use-rarecandy]')) { useRareCandy(); return; }
            var abBtn = t.closest('[data-use-ability]');
            if (abBtn) { useAbilityItem(abBtn.getAttribute('data-use-ability')); return; }

            var monCard = t.closest('[data-mon-card]');
            if (monCard) {
                // Held chip inside card has its own handler first.
                var held = t.closest('[data-held-mon]');
                if (held) {
                    event.stopPropagation();
                    selectHeld(held.getAttribute('data-held-mon'), held.getAttribute('data-held-key'));
                    return;
                }
                clickMonCard(monCard.getAttribute('data-mon-loc'), monCard.getAttribute('data-mon-key'));
                // If the click selected a mon for swapping, remember it.
                if (ui.selection === null && draft && getMonAt(monCard.getAttribute('data-mon-loc'), monCard.getAttribute('data-mon-key'))?.name) {
                    // no-op; click on mon without a selection does not change state
                }
                return;
            }
            var bagItem = t.closest('[data-bag-item]');
            if (bagItem) {
                selectBagItem(bagItem.getAttribute('data-item-id'));
                return;
            }
            if (t.closest('[data-drop-bag]')) {
                if (ui.selection && ui.selection.kind === 'held') {
                    unequipItem(ui.selection.loc, ui.selection.key);
                }
                return;
            }
        }

        function handleChange(event) {
            var t = event.target;
            if (!t || !t.id) return;
            if (t.id === 'bag-trade-offer') {
                ui.tradeOfferKey = t.value;
                ui.tradeCode = '';
                render();
            } else if (t.id === 'bag-wonder-select') {
                ui.wonderKey = t.value;
            } else if (t.id === 'bag-mint-select') {
                ui.mintSelect = t.value;
            }
        }

        function handleInput(event) {
            var t = event.target;
            if (!t || !t.id) return;
            if (t.id === 'bag-trade-paste') ui.tradePaste = t.value;
        }

        function handleDragStart(event) {
            var source = event.target && event.target.closest && event.target.closest('[data-drag-kind]');
            if (!source) return;
            var kind = source.getAttribute('data-drag-kind');
            var spec = { kind: kind };
            if (kind === 'bag') {
                spec.itemId = source.getAttribute('data-item-id');
            } else if (kind === 'held') {
                spec.loc = source.getAttribute('data-loc');
                spec.key = source.getAttribute('data-key');
            } else if (kind === 'mon') {
                spec.loc = source.getAttribute('data-loc');
                spec.key = source.getAttribute('data-key');
            }
            ui.dragSpec = spec;
            try {
                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData('text/plain', JSON.stringify(spec));
            } catch (_) {}
        }

        function handleDragOver(event) {
            var target = event.target && event.target.closest && event.target.closest('[data-drop-mon],[data-drop-bag]');
            if (!target) return;
            event.preventDefault();
            clearDropHighlights();
            target.classList.add('drop-hot');
            try { event.dataTransfer.dropEffect = 'move'; } catch (_) {}
        }

        function handleDragLeave(event) {
            var target = event.target && event.target.closest && event.target.closest('[data-drop-mon],[data-drop-bag]');
            if (target) target.classList.remove('drop-hot');
        }

        function clearDropHighlights() {
            document.querySelectorAll('.drop-hot').forEach(function (el) { el.classList.remove('drop-hot'); });
        }

        function handleDragEnd() {
            ui.dragSpec = null;
            clearDropHighlights();
        }

        function handleDrop(event) {
            var target = event.target && event.target.closest && event.target.closest('[data-drop-mon],[data-drop-bag]');
            if (!target) return;
            event.preventDefault();
            clearDropHighlights();
            var spec = ui.dragSpec || null;
            if (!spec) {
                try { spec = JSON.parse(event.dataTransfer.getData('text/plain') || 'null'); } catch (_) {}
            }
            if (!spec || !spec.kind) return;
            var dropMon = target.hasAttribute('data-drop-mon');
            var dropBag = target.hasAttribute('data-drop-bag');
            if (dropMon) {
                var loc = target.getAttribute('data-mon-loc');
                var key = target.getAttribute('data-mon-key');
                if (spec.kind === 'bag') equipItem(spec.itemId, loc, key);
                else if (spec.kind === 'held') swapHeld(spec.loc, spec.key, loc, key);
                else if (spec.kind === 'mon') swapPokemon(spec.loc, spec.key, loc, key);
            } else if (dropBag) {
                if (spec.kind === 'held') unequipItem(spec.loc, spec.key);
                else notify('只有寶可夢持有的道具可以收回背包。', 'info');
            }
            ui.dragSpec = null;
        }

        Object.assign(root, {
            openTacticalBag: openTacticalBag,
            refreshTacticalBag: function () { if (ui.open) render(); }
        });
    }

    root.DashboardBagManager = { install: install };
})(typeof globalThis !== 'undefined' ? globalThis : window);
