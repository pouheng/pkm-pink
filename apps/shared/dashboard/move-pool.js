/* Shared Pokemon move pool editor. Plain global script. */
(function(root) {
    'use strict';

    function installMovePool(config = {}) {
        const product = config.product || 'dashboard';
        const getDb = config.getDb || (() => root.db);
        const actionSource = config.actionSource || `${product}:move-pool`;
        const title = config.narrativeTitle || 'Move configuration updated';
        const narrativeLine = config.narrativeLine || ((displayName) => `请简短描写 ${displayName} 调整技能、训练家确认配置的场景。`);
        const actionPayload = config.actionPayload || ((slot, slotKey, moves) => ({ slot, moves }));
        const movePoolCache = {};
        let pendingMoveChanges = {};
        let learnsetPromise = null;

        function ensureLearnsetsLoaded() {
            if (root.PKM_LEARNSETS && root.PKM_LEARNSETS.species) {
                return Promise.resolve(root.PKM_LEARNSETS);
            }
            if (learnsetPromise) return learnsetPromise;
            if (typeof document === 'undefined' || !document.head) {
                return Promise.resolve(null);
            }
            learnsetPromise = new Promise((resolve) => {
                let settled = false;
                const finish = (value) => {
                    if (settled) return;
                    settled = true;
                    resolve(value);
                };
                try {
                    const script = document.createElement('script');
                    script.src = '../st-bridge/packs/pkm-common/learnsets.js?v=20261225-move-pool';
                    script.onload = () => {
                        const loaded = root.PKM_LEARNSETS && root.PKM_LEARNSETS.species ? root.PKM_LEARNSETS : null;
                        if (!loaded) learnsetPromise = null;
                        finish(loaded);
                    };
                    script.onerror = () => {
                        learnsetPromise = null;
                        finish(null);
                    };
                    document.head.appendChild(script);
                } catch (error) {
                    learnsetPromise = null;
                    finish(null);
                }
            });
            return learnsetPromise;
        }

        function normalizeLearnsetSpeciesKey(value) {
            return String(value == null ? '' : value).trim().toLowerCase().replace(/[\s_\-.'’]+/g, '');
        }

        function resolveLearnsetEntry(species) {
            const data = root.PKM_LEARNSETS;
            if (!data || !data.species) return null;
            const localizedKey = normalizeLearnsetSpeciesKey(species);
            const localizedId = data.zh && typeof data.zh[localizedKey] === 'string' ? data.zh[localizedKey] : '';
            const rawKey = String(species == null ? '' : species).toLowerCase().replace(/[^a-z0-9]+/g, '');
            if (!localizedId && !rawKey) return null;
            let key = localizedId && data.species[localizedId] ? localizedId : rawKey;
            if (!data.species[key] && data.aliases && typeof data.aliases[key] === 'string') {
                key = data.aliases[key];
            }
            return data.species[key] || null;
        }

        function getLocalLevelUpMoves(species, currentLv) {
            const data = root.PKM_LEARNSETS;
            const entry = resolveLearnsetEntry(species);
            if (!entry) return null;
            const maxLevel = Math.max(1, Number(currentLv) || 1);
            const moves = [];
            const seen = new Set();
            const levels = entry.levels && typeof entry.levels === 'object' ? entry.levels : {};
            for (const moveId of Object.keys(levels)) {
                const level = Number(levels[moveId]);
                if (!Number.isFinite(level) || level > maxLevel) continue;
                const moveName = (data.moves && data.moves[moveId]) || moveId;
                const moveKey = String(moveName).toLowerCase().replace(/[^a-z0-9]+/g, '');
                if (!moveName || seen.has(moveKey)) continue;
                seen.add(moveKey);
                const spacedName = String(moveName).replace(/-/g, ' ');
                moves.push({
                    name: moveName,
                    level,
                    displayName: typeof root.translateMoveName === 'function'
                        ? root.translateMoveName(spacedName)
                        : spacedName
                });
            }
            moves.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
            return moves;
        }

        async function fetchMovePool(species, currentLv) {
            const speciesName = String(species == null ? '' : species).trim();
            if (!speciesName) return [];
            const normalizedSpecies = speciesName.toLowerCase().replace(/\s+/g, '-');
            const cacheKey = `${normalizedSpecies}_${currentLv}`;
            if (movePoolCache[cacheKey]) return movePoolCache[cacheKey];
            await ensureLearnsetsLoaded();
            const localMoves = getLocalLevelUpMoves(speciesName, currentLv);
            if (localMoves) {
                movePoolCache[cacheKey] = localMoves;
                return localMoves;
            }
            try {
                const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${encodeURIComponent(normalizedSpecies)}`);
                if (!response.ok) return [];
                const data = await response.json();
                const availableMoves = [];
                for (const moveEntry of data.moves || []) {
                    const moveName = moveEntry.move.name;
                    for (const vgd of moveEntry.version_group_details || []) {
                        if (vgd.move_learn_method.name === 'level-up' && vgd.level_learned_at <= currentLv) {
                            if (!availableMoves.find(m => m.name === moveName)) {
                                availableMoves.push({
                                    name: moveName,
                                    level: vgd.level_learned_at,
                                    displayName: root.translateMoveName(moveName.replace(/-/g, ' '))
                                });
                            }
                            break;
                        }
                    }
                }
                availableMoves.sort((a, b) => a.level - b.level);
                movePoolCache[cacheKey] = availableMoves;
                return availableMoves;
            } catch (error) {
                console.error('[MOVE_POOL] 获取技能池失败:', error);
                return [];
            }
        }

        function getCreativeOverrideMoves(pkm) {
            try {
                const cm = root.CreativeMode;
                if (!cm || typeof cm.resolveNickname !== 'function') return [];
                const override = cm.resolveNickname(pkm && pkm.nickname);
                if (!override || !Array.isArray(override.moves)) return [];
                return override.moves
                    .map((move) => String(move || '').trim())
                    .filter(Boolean)
                    .map((move) => ({ name: move, level: 0, displayName: move, override: true }));
            } catch (error) {
                return [];
            }
        }

        async function buildMovePool(pkm, species, currentLv) {
            const base = await fetchMovePool(species, currentLv);
            const extra = getCreativeOverrideMoves(pkm);
            if (!extra.length) return base;
            const normalize = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            const seen = new Set(base.map((move) => normalize(move.name)));
            const merged = base.slice();
            for (const move of extra) {
                const key = normalize(move.name);
                if (!key || seen.has(key)) continue;
                seen.add(key);
                merged.push(move);
            }
            return merged;
        }

        function escapeHtml(value) {
            return String(value == null ? '' : value)
                .replace(/&/g, '&amp;')
                .replace(/"/g, '&quot;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;');
        }

        function showMovePoolModal(slotKey, species, lv, currentMoves, movePool, isLoading) {            const existingPanel = document.getElementById('move-pool-modal');
            if (existingPanel) existingPanel.remove();
            const displayName = root.translatePokemonNameApp(species);
            const moveKeys = ['move1', 'move2', 'move3', 'move4'];
            const currentMoveNames = moveKeys.map(k => currentMoves[k] || null);
            const currentMovesHtml = currentMoveNames.map((moveName, idx) => {
                const displayMove = moveName ? root.translateMoveName(moveName.replace(/-/g, ' ')) : '—';
                const isEmpty = !moveName;
                return `
                    <div class="mpm-current-move ${isEmpty ? 'empty' : ''}" data-slot="${idx}" data-move="${escapeHtml(moveName || '')}">
                        <span class="mpm-move-idx">${idx + 1}</span>
                        <span class="mpm-move-name">${escapeHtml(displayMove)}</span>
                        ${!isEmpty ? `<button class="mpm-remove-btn" onclick="removeMoveFromSlot('${slotKey}', ${idx})">✕</button>` : ''}
                    </div>
                `;
            }).join('');

            let poolHtml = '';
            if (isLoading) {
                poolHtml = '<div class="mpm-loading"><span class="mpm-spinner"></span>Loading Move Pool...</div>';
            } else if (!movePool || movePool.length === 0) {
                poolHtml = '<div class="mpm-empty">No available moves found.</div>';
            } else {
                const equippedMoves = currentMoveNames.filter(Boolean).map(m => m.toLowerCase());
                const unequippedMoves = movePool.filter(m => !equippedMoves.includes(m.name.toLowerCase()));
                poolHtml = unequippedMoves.map(move => `
                    <div class="mpm-pool-move" data-slot="${escapeHtml(slotKey)}" data-move="${escapeHtml(move.name)}" onclick="selectMoveFromPool(this.dataset.slot, this.dataset.move)">
                        <span class="mpm-pool-lv">${move.override ? '★' : 'Lv.' + move.level}</span>
                        <span class="mpm-pool-name">${escapeHtml(move.displayName)}</span>
                    </div>
                `).join('');
                if (unequippedMoves.length === 0) {
                    poolHtml = '<div class="mpm-empty">All available moves are equipped.</div>';
                }
            }

            document.body.insertAdjacentHTML('beforeend', `
                <div id="move-pool-modal" class="mpm-overlay" onclick="closeMovePoolModal(event)">
                    <div class="mpm-container" onclick="event.stopPropagation()">
                        <div class="mpm-header">
                            <div class="mpm-title"><span class="mpm-species">${escapeHtml(displayName)}</span><span class="mpm-lv">Lv.${lv}</span></div>
                            <button class="mpm-close" onclick="closeMovePoolModal()">✕</button>
                        </div>
                        <div class="mpm-body">
                            <div class="mpm-section mpm-current"><div class="mpm-section-title">EQUIPPED MOVES</div><div class="mpm-current-list">${currentMovesHtml}</div></div>
                            <div class="mpm-section mpm-pool"><div class="mpm-section-title">AVAILABLE POOL <small>(Lv.1 ~ Lv.${lv})</small></div><div class="mpm-pool-list">${poolHtml}</div></div>
                        </div>
                        <div class="mpm-footer"><button class="mpm-save-btn" onclick="saveMoveChanges('${slotKey}')">SAVE CHANGES</button></div>
                    </div>
                </div>
            `);
        }

        function normalizeMoveName(moveName) {
            if (!moveName) return null;
            return moveName
                .replace(/-/g, ' ')
                .split(' ')
                .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
                .join(' ');
        }

        async function refreshMovePoolPanel(slotKey) {
            const pkm = getDb()?.player?.party?.[slotKey];
            if (!pkm) return;
            const species = pkm.species || pkm.name;
            const currentLv = pkm.lv || 1;
            const currentMoves = pendingMoveChanges[slotKey] || pkm.moves || {};
            const movePool = await buildMovePool(pkm, species, currentLv);
            showMovePoolModal(slotKey, species, currentLv, currentMoves, movePool, false);
        }

        function generateMoveChangeNarrative(slotKey, moves, pkm, changedMoves) {
            const species = pkm?.species || pkm?.name || 'Pokemon';
            const displayName = pkm?.nickname || root.translatePokemonNameApp(species);
            const lv = pkm?.lv || '?';
            const changedKeys = Object.keys(changedMoves || {});
            if (changedKeys.length === 0) {
                return root.buildNarrativeInputText('Move configuration unchanged', [
                    `${displayName} 的技能配置未发生变化。请只做一句轻描写，不要更新变量。`
                ]);
            }
            const changeDescriptions = changedKeys.map(key => {
                const change = changedMoves[key];
                const fromName = change.from ? root.translateMoveName(change.from.replace(/-/g, ' ')) : '空槽';
                const toName = change.to ? root.translateMoveName(change.to.replace(/-/g, ' ')) : '空槽';
                return `${fromName} → ${toName}`;
            });
            return root.buildNarrativeInputText(title, [
                `目标: ${displayName} (Lv.${lv})`,
                `技能已重组: ${changeDescriptions.join('、')}`,
                narrativeLine(displayName, pkm, changedMoves)
            ]);
        }

        function sendMoveChangeToTavern(slotKey, moves) {
            const slot = Number(String(slotKey).replace('slot', '')) || 1;
            return root.postPkmAction('party.updateMoves', actionPayload(slot, slotKey, moves));
        }

        root.openMovePoolPanel = async function openMovePoolPanel(slotKey) {
            const pkm = getDb()?.player?.party?.[slotKey];
            if (!pkm || !pkm.name) return;
            const species = pkm.species || pkm.name;
            const currentLv = pkm.lv || 1;
            const currentMoves = pkm.moves || {};
            showMovePoolModal(slotKey, species, currentLv, currentMoves, null, true);
            const movePool = await buildMovePool(pkm, species, currentLv);
            showMovePoolModal(slotKey, species, currentLv, currentMoves, movePool, false);
        };

        root.closeMovePoolModal = function closeMovePoolModal(event) {
            if (event && event.target.id !== 'move-pool-modal') return;
            const modal = document.getElementById('move-pool-modal');
            if (modal) modal.remove();
        };

        root.selectMoveFromPool = function selectMoveFromPool(slotKey, moveName) {
            if (!pendingMoveChanges[slotKey]) {
                const pkm = getDb()?.player?.party?.[slotKey];
                pendingMoveChanges[slotKey] = { ...pkm?.moves };
            }
            const moveKeys = ['move1', 'move2', 'move3', 'move4'];
            const targetSlot = moveKeys.find(key => !pendingMoveChanges[slotKey][key]);
            if (!targetSlot) {
                root.showMovePoolNotification('All move slots are full. Remove a move first.', 'warning');
                return;
            }
            pendingMoveChanges[slotKey][targetSlot] = normalizeMoveName(moveName);
            refreshMovePoolPanel(slotKey);
        };

        root.removeMoveFromSlot = function removeMoveFromSlot(slotKey, slotIdx) {
            if (!pendingMoveChanges[slotKey]) {
                const pkm = getDb()?.player?.party?.[slotKey];
                pendingMoveChanges[slotKey] = { ...pkm?.moves };
            }
            pendingMoveChanges[slotKey][`move${slotIdx + 1}`] = null;
            refreshMovePoolPanel(slotKey);
        };

        root.saveMoveChanges = async function saveMoveChanges(slotKey) {
            const changes = pendingMoveChanges[slotKey];
            if (!changes) {
                root.closeMovePoolModal();
                return;
            }
            const pkm = getDb()?.player?.party?.[slotKey];
            const originalMoves = pkm?.moves || {};
            const changedMoves = {};
            for (const key of ['move1', 'move2', 'move3', 'move4']) {
                const oldMove = originalMoves[key] || null;
                const newMove = changes[key] || null;
                if (oldMove !== newMove) changedMoves[key] = { from: oldMove, to: newMove };
            }
            const displayName = root.translatePokemonNameApp(pkm?.species || pkm?.name || 'pokemon');
            if (Object.keys(changedMoves).length === 0) {
                delete pendingMoveChanges[slotKey];
                root.closeMovePoolModal();
                root.showMovePoolNotification(`${displayName} 技能配置未变化`, 'info');
                return;
            }
            try {
                await sendMoveChangeToTavern(slotKey, changes);
                await root.postTavernInput(generateMoveChangeNarrative(slotKey, changes, pkm, changedMoves), { source: actionSource });
            } catch (error) {
                console.error('[MOVE_POOL] 技能变更写入失败:', error);
                root.showPkmActionFailure(`技能写入失败：${error.message}`);
                return;
            }
            delete pendingMoveChanges[slotKey];
            root.closeMovePoolModal();
            root.showMovePoolNotification(`${displayName} 技能已更新！演绎提示已写入酒馆输入栏`, 'success');
        };

        root.fetchMovePool = fetchMovePool;
        root.showMovePoolModal = showMovePoolModal;
        root.normalizeMoveName = normalizeMoveName;
        root.refreshMovePoolPanel = refreshMovePoolPanel;
        root.generateMoveChangeNarrative = generateMoveChangeNarrative;
        root.sendMoveChangeToTavern = sendMoveChangeToTavern;
    }

    root.DashboardMovePool = { install: installMovePool };
})(typeof globalThis !== 'undefined' ? globalThis : window);
