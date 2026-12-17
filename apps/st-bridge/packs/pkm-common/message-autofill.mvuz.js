/**
 * PKM common same-message MVU autofill.
 */
(function () {
  'use strict';

  const ROOT = typeof window !== 'undefined' ? window : globalThis;
  const COMMON = ROOT.PKMCommonRuntime || {};
  ROOT.PKMCommonRuntime = COMMON;

  COMMON.createMessageAutofill = function createMessageAutofill(ctx) {
    function autofillText(content) {
      if (typeof ctx?.CORE?.autofillPokemonStatsInText !== 'function') {
        return { changed: false, content: String(content || '') };
      }
      return ctx.CORE.autofillPokemonStatsInText(content);
    }

    function normalizeEventVariables(event) {
      const variables = event?.variables;
      const statData = variables?.stat_data;
      if (!statData || typeof statData !== 'object' || !statData.pkm || typeof statData.pkm !== 'object') {
        return { changed: false };
      }
      if (typeof ctx?.util?.normalizePkmState !== 'function') return { changed: false };
      try {
        const current = statData.pkm;
        const normalized = ctx.util.normalizePkmState(current);
        if (JSON.stringify(normalized) === JSON.stringify(current)) return { changed: false };
        statData.pkm = normalized;
        return { changed: true };
      } catch (error) {
        console.warn(`${ctx?.PLUGIN_NAME || '[PKM]'} failed to normalize MVU variables:`, error);
        return { changed: false };
      }
    }

    async function handleBeforeMessageUpdate(event) {
      const result = autofillText(event?.message_content || '');
      if (result.changed) event.message_content = result.content;
      const stateResult = normalizeEventVariables(event);
      return { ...result, stateChanged: stateResult.changed };
    }

    async function handleMessageRendered(messageId) {
      const hostRoot = ctx.ROOT;
      if (messageId === undefined || messageId === null) return { changed: false };
      if (typeof hostRoot.getChatMessages !== 'function' || typeof hostRoot.setChatMessages !== 'function') {
        return { changed: false };
      }
      const messages = hostRoot.getChatMessages(messageId);
      const msg = Array.isArray(messages) ? messages[0] : null;
      const result = autofillText(msg?.message || '');
      if (result.changed) {
        await hostRoot.setChatMessages([{ message_id: messageId, message: result.content }], { refresh: 'affected' });
      }
      return result;
    }

    return {
      autofillText,
      handleBeforeMessageUpdate,
      handleMessageRendered
    };
  };
})();
