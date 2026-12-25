/**
 * ===========================================
 * BGM-PLAYLIST.JS - 战斗歌单界面
 * ===========================================
 *
 * 职责:
 * - 绑定战斗界面的歌单按钮与歌单面板
 * - 显示当前曲目 / 自动选曲判定 / 手动切歌
 * - 与 BgmPlayer 状态双向同步
 */

const PLAYLIST_ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.53.85l10-6.5a1 1 0 0 0 0-1.7l-10-6.5A1 1 0 0 0 8 5.5z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4.5" height="14" rx="1.5" fill="currentColor"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.5" fill="currentColor"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5a1 1 0 0 1 2 0v5.2l9.4-5.9A1 1 0 0 1 19 5.2v13.6a1 1 0 0 1-1.6.8L8 13.8V19a1 1 0 0 1-2 0V5z" fill="currentColor"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 5a1 1 0 0 0-2 0v5.2L6.6 4.3A1 1 0 0 0 5 5.2v13.6a1 1 0 0 0 1.6.8L16 13.8V19a1 1 0 0 0 2 0V5z" fill="currentColor"/></svg>',
    note: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5.2v9.1a3.2 3.2 0 1 0 1.8 2.9V9.1l7.2-1.8v5.2a3.2 3.2 0 1 0 1.8 2.9V4.2a1 1 0 0 0-1.2-.98L10 4.4A1 1 0 0 0 9 5.2z" fill="currentColor"/></svg>'
};

const BGMPlaylistUI = (() => {
    let initialized = false;
    let els = null;

    function getPlayer() {
        return typeof window !== 'undefined' ? window.BgmPlayer : null;
    }

    function playUiSfx(type) {
        try {
            if (typeof window.playSFX === 'function') window.playSFX(type);
        } catch (_) {}
    }

    function escapeHtml(value) {
        return String(value ?? '')
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
            .replaceAll('"', '&quot;')
            .replaceAll("'", '&#39;');
    }

    function cacheElements() {
        return {
            fab: document.getElementById('btn-bgm-playlist'),
            fabTrack: document.getElementById('bgm-fab-track'),
            layer: document.getElementById('bgm-playlist-layer'),
            close: document.getElementById('bgm-panel-close'),
            nowTitle: document.getElementById('bgm-now-title'),
            nowSub: document.getElementById('bgm-now-sub'),
            nowMode: document.getElementById('bgm-now-mode'),
            toggle: document.getElementById('bgm-toggle'),
            prev: document.getElementById('bgm-prev'),
            next: document.getElementById('bgm-next'),
            autoBtn: document.getElementById('bgm-auto-btn'),
            autoDesc: document.getElementById('bgm-auto-desc'),
            autoState: document.getElementById('bgm-auto-state'),
            list: document.getElementById('bgm-track-list'),
            panel: document.querySelector('.bgm-playlist-panel')
        };
    }

    function renderTrackList() {
        const player = getPlayer();
        if (!player || !els.list) return;
        const tracks = player.getPlaylist();
        const groupOrder = ['opponent', 'wild', 'trainer', 'victory'];
        const groupTitles = {
            opponent: '对手主题',
            wild: '野外战',
            trainer: '训练家战',
            victory: '胜利曲'
        };
        const chunks = [];
        groupOrder.forEach((group) => {
            const groupTracks = tracks.filter((track) => track.group === group);
            if (!groupTracks.length) return;
            chunks.push(`<div class="bgm-track-group-title" style="--group-accent:${escapeHtml(groupTracks[0].accent || '#ff5e78')}">${escapeHtml(groupTitles[group] || group)}</div>`);
            groupTracks.forEach((track) => {
                chunks.push(`
                    <button class="bgm-track-row" type="button" data-track-key="${escapeHtml(track.key)}" style="--track-accent:${escapeHtml(track.accent || '#ff5e78')}">
                        <span class="bgm-track-accent" aria-hidden="true"></span>
                        <span class="bgm-track-text">
                            <span class="bgm-track-title">${escapeHtml(track.title)}</span>
                            <span class="bgm-track-sub">${escapeHtml(track.subtitle || track.key)}</span>
                        </span>
                        <span class="bgm-track-status" aria-hidden="true"></span>
                    </button>
                `);
            });
        });
        els.list.innerHTML = chunks.join('');
    }

    function refresh(explicitState = null) {
        if (!els) return;
        const player = getPlayer();
        if (!player) return;
        const state = explicitState || player.getState();
        const playlist = player.getPlaylist();
        const currentTrack = state.currentTrack
            || playlist.find((track) => track.key === state.currentKey)
            || null;
        const auto = state.autoSelection;
        const autoTrack = auto ? (playlist.find((track) => track.key === auto.key) || null) : null;

        if (els.fab) {
            els.fab.classList.toggle('is-playing', Boolean(state.playing));
            els.fab.classList.toggle('is-paused', Boolean(!state.playing));
            els.fab.classList.toggle('is-manual', state.mode === 'manual');
            els.fab.title = currentTrack
                ? `战斗歌单 · 当前：${currentTrack.title}（${state.mode === 'manual' ? '手动选曲' : '自动选曲'}）`
                : '战斗歌单';
        }
        if (els.fabTrack) {
            els.fabTrack.textContent = state.mode === 'manual' ? 'MANUAL' : 'AUTO';
        }

        if (els.nowTitle) {
            els.nowTitle.textContent = currentTrack ? currentTrack.title : '待机中';
        }
        if (els.nowSub) {
            if (!currentTrack) {
                els.nowSub.textContent = '点击下方曲目，或交给系统自动选曲';
            } else if (state.mode === 'manual') {
                els.nowSub.textContent = `手动选曲 · ${currentTrack.subtitle || currentTrack.key}`;
            } else if (state.victoryPlaying) {
                els.nowSub.textContent = `自动播放 · ${currentTrack.subtitle || currentTrack.key}`;
            } else {
                els.nowSub.textContent = `${auto && auto.label ? auto.label : '自动选曲'} · ${currentTrack.subtitle || currentTrack.key}`;
            }
        }
        if (els.nowMode) {
            els.nowMode.textContent = state.mode === 'manual' ? 'MANUAL' : 'AUTO';
            els.nowMode.classList.toggle('is-manual', state.mode === 'manual');
        }
        if (els.toggle) {
            const isPlaying = Boolean(state.playing);
            els.toggle.innerHTML = isPlaying ? PLAYLIST_ICON.pause : PLAYLIST_ICON.play;
            els.toggle.setAttribute('aria-label', isPlaying ? '暂停' : '播放');
            els.toggle.title = isPlaying ? '暂停' : '播放';
            els.toggle.classList.toggle('is-playing', isPlaying);
        }
        if (els.prev) els.prev.innerHTML = PLAYLIST_ICON.prev;
        if (els.next) els.next.innerHTML = PLAYLIST_ICON.next;

        if (els.autoBtn) {
            els.autoBtn.classList.toggle('is-active', Boolean(state.autoMode));
            els.autoBtn.setAttribute('aria-pressed', state.autoMode ? 'true' : 'false');
        }
        if (els.autoState) {
            els.autoState.textContent = state.autoMode ? 'ON' : 'OFF';
        }
        if (els.autoDesc) {
            if (auto && auto.label) {
                const targetTitle = autoTrack ? autoTrack.title : (auto.title || '');
                els.autoDesc.textContent = targetTitle && !auto.label.includes(targetTitle)
                    ? `${auto.label} → ${targetTitle}`
                    : auto.label;
            } else {
                els.autoDesc.textContent = '进入战斗后，系统会依对手与战况自动切歌';
            }
        }

        if (els.list) {
            els.list.querySelectorAll('.bgm-track-row').forEach((row) => {
                const key = row.getAttribute('data-track-key');
                const isCurrent = Boolean(key && key === state.currentKey);
                const isAuto = Boolean(key && auto && key === auto.key);
                row.classList.toggle('is-current', isCurrent);
                row.classList.toggle('is-playing', isCurrent && Boolean(state.playing));
                row.classList.toggle('is-auto', isAuto);
                const status = row.querySelector('.bgm-track-status');
                if (status) {
                    if (isCurrent && state.playing) {
                        status.innerHTML = '<span class="bgm-mini-eq" aria-hidden="true"><i></i><i></i><i></i></span><span class="bgm-track-status-label">NOW</span>';
                    } else if (isCurrent) {
                        status.innerHTML = '<span class="bgm-track-status-label">已暂停</span>';
                    } else if (isAuto) {
                        status.innerHTML = '<span class="bgm-track-status-label">AUTO</span>';
                    } else {
                        status.innerHTML = '';
                    }
                }
            });
        }
    }

    function openPanel() {
        if (!els || !els.layer) return;
        els.layer.classList.remove('hidden');
        if (els.fab) els.fab.classList.add('is-open');
        refresh();
        playUiSfx('CONFIRM');
    }

    function closePanel() {
        if (!els || !els.layer) return;
        els.layer.classList.add('hidden');
        if (els.fab) els.fab.classList.remove('is-open');
        playUiSfx('CANCEL');
        if (window.PKM_BGM_DOCK && window.parent && window.parent !== window) {
            try { window.parent.postMessage({ type: 'pkm-bgm-dock-close' }, '*'); } catch (_) {}
        }
    }

    function isPanelOpen() {
        return Boolean(els && els.layer && !els.layer.classList.contains('hidden'));
    }

    function bindEvents() {
        els.fab?.addEventListener('click', () => {
            if (isPanelOpen()) closePanel();
            else openPanel();
        });
        els.close?.addEventListener('click', closePanel);
        els.layer?.addEventListener('click', (event) => {
            if (event.target === els.layer) closePanel();
        });
        els.autoBtn?.addEventListener('click', () => {
            const player = getPlayer();
            if (!player) return;
            player.setAutoMode(true);
            playUiSfx('CONFIRM');
        });
        els.prev?.addEventListener('click', () => {
            const player = getPlayer();
            if (!player) return;
            player.previousTrack();
            playUiSfx('CONFIRM');
        });
        els.next?.addEventListener('click', () => {
            const player = getPlayer();
            if (!player) return;
            player.nextTrack();
            playUiSfx('CONFIRM');
        });
        els.toggle?.addEventListener('click', () => {
            const player = getPlayer();
            if (!player) return;
            player.togglePause();
        });
        els.list?.addEventListener('click', (event) => {
            const row = event.target.closest('.bgm-track-row');
            if (!row) return;
            const key = row.getAttribute('data-track-key');
            const player = getPlayer();
            if (!player || !key) return;
            player.selectTrack(key);
            playUiSfx('CONFIRM');
        });

        window.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && isPanelOpen()) {
                closePanel();
            }
        });

        window.addEventListener('pkm-bgm-change', (event) => {
            refresh(event && event.detail ? event.detail : null);
        });

        if (window.PKM_BGM_DOCK) {
            window.addEventListener('message', (event) => {
                const type = event && event.data ? event.data.type : '';
                if (type === 'pkm-bgm-open') openPanel();
            });
        }

        // 每次打开战斗界面时刷新一次（例如从结果画面重开）
        const gameView = document.getElementById('game-view');
        if (gameView && typeof MutationObserver === 'function') {
            const observer = new MutationObserver(() => refresh());
            observer.observe(gameView, { attributes: true, attributeFilter: ['class'] });
        }
    }

    function init() {
        if (initialized) return;
        els = cacheElements();
        if (!els.layer || (!els.fab && !window.PKM_BGM_DOCK)) return;
        initialized = true;
        renderTrackList();
        bindEvents();
        refresh();
        if (window.PKM_BGM_DOCK) {
            els.layer.classList.remove('hidden');
            refresh();
        }
        window.BGMPlaylistUI = {
            open: openPanel,
            close: closePanel,
            refresh,
            isOpen: isPanelOpen
        };
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', init, { once: true });
        } else {
            init();
        }
    }

    return { init, refresh, open: openPanel, close: closePanel };
})();

if (typeof window !== 'undefined') {
    window.BGMPlaylistUI = Object.assign(window.BGMPlaylistUI || {}, BGMPlaylistUI);
}
