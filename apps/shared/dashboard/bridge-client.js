/* Shared dashboard bridge client. Plain global script. */
(function(root) {
    'use strict';

    function settleCorrelated(data, options) {
        if (!data || (data.type !== options.successType && data.type !== options.errorType)) return false;
        const requestId = data.requestId || '';
        const pending = requestId ? options.pendingMap.get(requestId) : null;
        if (!pending) return true;
        clearTimeout(pending.timer);
        options.pendingMap.delete(requestId);
        if (data.type === options.successType && data.ok !== false) {
            pending.resolve(data);
        } else {
            const error = new Error(options.formatError(data));
            error.result = data;
            pending.reject(error);
        }
        return true;
    }

    /**
     * Create a request/response channel over postMessage.
     * One pending map, one timeout, one RESULT/ERROR pair per channel.
     */
    function createRequestChannel(config = {}) {
        const pendingMap = new Map();
        let seq = 0;
        const prefix = config.prefix || 'pkm-request';
        const successType = config.successType;
        const errorType = config.errorType;
        const defaultTimeoutMs = config.timeoutMs || 10000;
        const timeoutMessage = config.timeoutMessage || 'PKM request timed out';
        const formatError = typeof config.formatError === 'function'
            ? config.formatError
            : (data) => (data && (data.message || data.reason)) || 'PKM request failed';
        const resolveTargets = typeof config.getTargets === 'function'
            ? config.getTargets
            : () => (typeof root.getPkmActionTargets === 'function' ? root.getPkmActionTargets() : []);

        function send(message, options = {}) {
            const outgoing = Object.assign({}, message);
            const requestId = outgoing.requestId || options.requestId || `${prefix}-${Date.now()}-${++seq}`;
            outgoing.requestId = requestId;
            const timeoutText = typeof timeoutMessage === 'function' ? timeoutMessage(outgoing) : timeoutMessage;

            return new Promise((resolve, reject) => {
                const timer = setTimeout(() => {
                    pendingMap.delete(requestId);
                    reject(new Error(timeoutText));
                }, options.timeoutMs || defaultTimeoutMs);

                pendingMap.set(requestId, { resolve, reject, timer });

                try {
                    resolveTargets().forEach((target) => target.postMessage(outgoing, '*'));
                } catch (error) {
                    clearTimeout(timer);
                    pendingMap.delete(requestId);
                    reject(error);
                }
            });
        }

        function handle(data) {
            return settleCorrelated(data, { successType, errorType, pendingMap, formatError });
        }

        return { send, handle, pendingMap };
    }

    function installDashboardBridgeClient(config = {}) {
        const product = config.product || 'pkm';
        const defaultInputSource = config.defaultInputSource || product;

        function getTargets() {
            const targets = [];
            const addTarget = (target) => {
                if (target && !targets.includes(target) && typeof target.postMessage === 'function') {
                    targets.push(target);
                }
            };
            try { addTarget(root.parent && root.parent !== root ? root.parent : null); } catch (_) {}
            try { addTarget(root.top && root.top !== root && root.top !== root.parent ? root.top : null); } catch (_) {}
            try { addTarget(root.opener); } catch (_) {}
            if (!targets.length) addTarget(root.parent || root);
            return targets;
        }

        function formatPkmActionError(data) {
            return data?.message || data?.reason || 'PKM action failed';
        }

        function formatTavernInputError(data) {
            return data?.message || data?.reason || 'Failed to write Tavern input';
        }

        function showPkmActionFailure(message) {
            const text = message || '当前楼层写入失败，请刷新面板后重试。';
            if (typeof root.showMovePoolNotification === 'function') {
                root.showMovePoolNotification(text, 'error');
            } else {
                alert(text);
            }
        }

        const actionChannel = createRequestChannel({
            getTargets,
            prefix: 'pkm-action',
            successType: 'PKM_ACTION_RESULT',
            errorType: 'PKM_ACTION_ERROR',
            formatError: formatPkmActionError,
            timeoutMessage: (message) => `PKM action timed out: ${message.action}`
        });

        const tavernInputChannel = createRequestChannel({
            getTargets,
            prefix: 'pkm-input',
            successType: 'PKM_SET_TAVERN_INPUT_RESULT',
            errorType: 'PKM_SET_TAVERN_INPUT_ERROR',
            formatError: formatTavernInputError,
            timeoutMessage: 'Writing to Tavern input timed out'
        });

        function handlePkmActionResultMessage(data) {
            return actionChannel.handle(data);
        }

        function handleTavernInputResultMessage(data) {
            return tavernInputChannel.handle(data);
        }

        function postPkmAction(action, payload = {}, options = {}) {
            const message = {
                type: 'PKM_ACTION',
                action,
                payload
            };
            if (options.floorKey) message.floorKey = options.floorKey;

            return actionChannel.send(message, {
                requestId: options.requestId,
                timeoutMs: options.timeoutMs || 10000
            });
        }

        function postTavernInput(text, options = {}) {
            const inputText = typeof text === 'string' ? text : '';
            if (!inputText.trim()) {
                return Promise.reject(new Error('Cannot write empty text to Tavern input'));
            }
            const message = {
                type: 'PKM_SET_TAVERN_INPUT',
                text: inputText,
                source: options.source || defaultInputSource
            };

            return tavernInputChannel.send(message, {
                requestId: options.requestId,
                timeoutMs: options.timeoutMs || 10000
            });
        }

        root.getPkmActionTargets = getTargets;
        root.formatPkmActionError = formatPkmActionError;
        root.formatTavernInputError = formatTavernInputError;
        root.showPkmActionFailure = showPkmActionFailure;
        root.handlePkmActionResultMessage = handlePkmActionResultMessage;
        root.handleTavernInputResultMessage = handleTavernInputResultMessage;
        root.postPkmAction = postPkmAction;
        root.postTavernInput = postTavernInput;

        return {
            getTargets,
            postPkmAction,
            postTavernInput,
            handlePkmActionResultMessage,
            handleTavernInputResultMessage,
            showPkmActionFailure
        };
    }

    root.DashboardBridgeClient = {
        install: installDashboardBridgeClient,
        createRequestChannel
    };
})(typeof globalThis !== 'undefined' ? globalThis : window);
