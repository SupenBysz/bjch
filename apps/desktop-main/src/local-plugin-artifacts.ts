import type { PluginPreparedArtifacts } from '@kt3/plugin-host';

function createPreparedArtifacts(runtime: string, styles?: string): PluginPreparedArtifacts {
  return {
    preparedAt: new Date().toISOString(),
    runtime,
    runtimeBytes: Buffer.byteLength(runtime, 'utf8'),
    styles,
    stylesBytes: styles ? Buffer.byteLength(styles, 'utf8') : undefined
  };
}

const commonRuntimeCoreRuntime = String.raw`
KT3Runtime.define({
  async bootstrap(args) {
    const activeSession = await args.hostApi.session.getActive();
    const storageKey = 'pilot:common-runtime-artifact:' + activeSession.platform + ':' + activeSession.viewId;
    const now = new Date().toISOString();

    await args.hostApi.storage.set(storageKey, {
      bootstrappedAt: now,
      platform: activeSession.platform,
      viewId: activeSession.viewId,
      sessionId: activeSession.sessionId,
      workspaceSessionId: activeSession.workspaceSessionId,
      executionPath: 'artifact-runtime'
    });

    await args.hostApi.debug.log('info', 'common runtime artifact bootstrap attached', {
      plugin: args.plugin.pluginId,
      version: args.plugin.version,
      source: args.source,
      runtimeMode: args.context.runtimeMode,
      artifactPreparedAt: args.preparedArtifacts && args.preparedArtifacts.preparedAt,
      artifactRuntimeBytes: args.preparedArtifacts && args.preparedArtifacts.runtimeBytes,
      artifactStylesBytes: args.preparedArtifacts && args.preparedArtifacts.stylesBytes,
      platform: activeSession.platform,
      viewId: activeSession.viewId
    });

    await args.hostApi.debug.state({
      pluginId: args.plugin.pluginId,
      platform: activeSession.platform,
      version: args.plugin.version,
      viewId: activeSession.viewId,
      sessionId: activeSession.sessionId,
      authState: activeSession.authState,
      currentUrl: activeSession.sourceUrl,
      extra: {
        pilot: true,
        artifactRuntime: true,
        source: args.source,
        runtimeMode: args.context.runtimeMode,
        artifactPreparedAt: args.preparedArtifacts && args.preparedArtifacts.preparedAt,
        artifactRuntimeBytes: args.preparedArtifacts && args.preparedArtifacts.runtimeBytes,
        artifactStylesBytes: args.preparedArtifacts && args.preparedArtifacts.stylesBytes,
        storageKey: storageKey,
        bootstrappedAt: now
      }
    });
  }
});
`;

const telegramAdapterRuntime = String.raw`
KT3Runtime.define({
  async bootstrap(args) {
    const bridge = args.bridgeApi;
    const target = args.target;
    if (!bridge || !target || !args.document || !args.window) {
      return;
    }

    const document = args.document;
    const window = args.window;

    if (args.preparedArtifacts && args.preparedArtifacts.styles) {
      const styleId = 'kt3-telegram-artifact-style';
      if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = args.preparedArtifacts.styles;
        document.head.appendChild(style);
      }
    }

    const tapConfig = args.plugin.manifest.transportTap;
    const transportEnabled = !!tapConfig && tapConfig.enabled && tapConfig.whitelist.length > 0;
    const transportQueue = [];
    let transportFlushScheduled = false;
    let lastDerivedAuthFingerprint;
    let lastDerivedIdentityFingerprint;
    let lastSessionSnapshotFingerprint;
    let lastInputReadyFingerprint;
    let domProbeScheduled = false;

    function truncateString(value, maxBytes) {
      if (typeof value !== 'string') {
        return undefined;
      }
      if (!maxBytes || maxBytes <= 0 || value.length <= maxBytes) {
        return value;
      }
      return value.slice(0, maxBytes);
    }

    function summarizeBody(value, maxBytes) {
      if (value == null) {
        return undefined;
      }
      if (typeof value === 'string') {
        return truncateString(value, maxBytes);
      }
      if (typeof value === 'object' && typeof value.byteLength === 'number') {
        return '[binary:' + value.byteLength + ']';
      }
      try {
        return truncateString(JSON.stringify(value), maxBytes);
      } catch (_error) {
        return '[unserializable]';
      }
    }

    function createMatcher(pattern) {
      if (!pattern) {
        return null;
      }
      try {
        return new RegExp(pattern, 'i');
      } catch (_error) {
        return new RegExp(String(pattern).replace(/[.*+?^\${}()|[\]\\]/g, '\\$&'), 'i');
      }
    }

    function matchesRule(rule, input) {
      if (rule.channel !== input.channel) {
        return false;
      }
      if (!rule.direction.includes(input.direction)) {
        return false;
      }

      const urlMatcher = createMatcher(rule.match && rule.match.urlPattern);
      if (urlMatcher && !urlMatcher.test(input.url || '')) {
        return false;
      }

      const methodMatcher = createMatcher(rule.match && rule.match.method);
      if (methodMatcher && !methodMatcher.test(input.method || '')) {
        return false;
      }

      const contentTypeMatcher = createMatcher(rule.match && rule.match.contentTypePattern);
      if (contentTypeMatcher && !contentTypeMatcher.test(input.contentType || '')) {
        return false;
      }

      const frameMatcher = createMatcher(rule.match && rule.match.framePattern);
      if (frameMatcher && !frameMatcher.test(input.frameSummary || '')) {
        return false;
      }

      return true;
    }

    function flushTransportQueue() {
      if (transportFlushScheduled) {
        return;
      }
      transportFlushScheduled = true;
      window.queueMicrotask(async () => {
        transportFlushScheduled = false;
        while (transportQueue.length) {
          const event = transportQueue.shift();
          try {
            await bridge.emit('transport_signal', event);
          } catch (_error) {
          }
        }
      });
    }

    function queueMirrorEvent(event) {
      transportQueue.push(event);
    }

    function emitDerivedSignal(signalName, payload, sourceRuleIds, confidence) {
      queueMirrorEvent({
        eventId: 'signal-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
        occurredAt: new Date().toISOString(),
        platform: 'telegram',
        targetViewId: target.viewId,
        sessionId: target.accountId,
        workspaceSessionId: args.context.workspaceSessionId,
        channel: 'signal',
        type: signalName,
        payload: {
          signal: signalName,
          confidence,
          sourceRuleIds,
          payload
        }
      });
    }

    async function emitRuntimeSignal(type, payload) {
      try {
        await bridge.emit(type, payload);
      } catch (_error) {
      }
    }

    function createTextSample(input) {
      return [input.url, input.bodySummary, input.frameSummary, input.contentType]
        .filter((value) => typeof value === 'string' && value.trim())
        .join('\n');
    }

    function maybeEmitDerivedAuthSignal(input, sourceRuleIds) {
      const sample = createTextSample(input);
      if (!sample) {
        return;
      }

      let authState;
      let confidence = 0.45;
      if (/\b(qr|qrcode|scan[_ -]?code|login[_ -]?token)\b/i.test(sample)) {
        authState = 'qr_required';
        confidence = 0.72;
      } else if (/\b(password|two[- ]step|2fa|passcode|locked)\b/i.test(sample)) {
        authState = 'locked';
        confidence = 0.68;
      } else if (/\b(dialogs|getme|profile|history|messages|updates?)\b/i.test(sample)) {
        authState = 'logged_in';
        confidence = 0.61;
      } else if (/\b(auth|login|signin|sendcode|phone)\b/i.test(sample)) {
        authState = 'logged_out';
        confidence = 0.48;
      }

      if (!authState) {
        return;
      }

      const fingerprint = authState + '::' + sourceRuleIds.join(',');
      if (fingerprint === lastDerivedAuthFingerprint) {
        return;
      }
      lastDerivedAuthFingerprint = fingerprint;

      emitDerivedSignal(
        'auth.signal',
        {
          authState,
          sample: truncateString(sample, 256)
        },
        sourceRuleIds,
        confidence
      );
    }

    function firstMatch(sample, matcher) {
      const match = sample.match(matcher);
      return match && match[1] ? match[1] : undefined;
    }

    function maybeEmitDerivedIdentitySignal(input, sourceRuleIds) {
      const sample = createTextSample(input);
      if (!sample) {
        return;
      }

      const uid =
        firstMatch(sample, /"id"\s*:\s*"?([0-9]{4,}|[A-Za-z0-9_:-]{4,})"?/i) ||
        firstMatch(sample, /\buser[_-]?id\b[^0-9A-Za-z]*"?([0-9]{4,}|[A-Za-z0-9_:-]{4,})"?/i);
      const username =
        firstMatch(sample, /"username"\s*:\s*"([^"]+)"/i) ||
        firstMatch(sample, /\busername\b[^A-Za-z0-9_]*([A-Za-z0-9_]{3,})/i);
      const firstName = firstMatch(sample, /"first_name"\s*:\s*"([^"]+)"/i);
      const lastName = firstMatch(sample, /"last_name"\s*:\s*"([^"]+)"/i);
      const phone = firstMatch(sample, /"phone"\s*:\s*"([^"]+)"/i);
      const avatarUrl = firstMatch(sample, /(https?:\/\/[^"'\\s]+(?:jpg|jpeg|png|webp))/i);
      const displayName = [firstName, lastName].filter(Boolean).join(' ').trim() || username;

      if (!uid && !username && !displayName && !phone && !avatarUrl) {
        return;
      }

      const fingerprint = [uid, username, displayName, phone, avatarUrl].filter(Boolean).join('|');
      if (!fingerprint || fingerprint === lastDerivedIdentityFingerprint) {
        return;
      }
      lastDerivedIdentityFingerprint = fingerprint;

      emitDerivedSignal(
        'identity.signal',
        {
          accountId: target.accountId,
          uid,
          username,
          displayName,
          phone,
          avatarUrl
        },
        sourceRuleIds,
        0.56
      );
    }

    function normalizeWhitespace(value) {
      if (typeof value !== 'string') {
        return '';
      }
      return value.replace(/\s+/g, ' ').trim();
    }

    function hashString(value) {
      let hash = 0;
      for (let index = 0; index < value.length; index += 1) {
        hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
      }
      return hash.toString(16);
    }

    function clampConfidence(value) {
      if (typeof value !== 'number' || Number.isNaN(value)) {
        return undefined;
      }
      if (value < 0) {
        return 0;
      }
      if (value > 0.99) {
        return 0.99;
      }
      return Math.round(value * 100) / 100;
    }

    function buildNodeSelector(node) {
      if (!(node instanceof HTMLElement)) {
        return undefined;
      }

      if (node.id) {
        return '#' + node.id;
      }

      if (node.getAttribute('data-testid')) {
        return '[data-testid="' + node.getAttribute('data-testid') + '"]';
      }

      if (node.getAttribute('data-peer-id')) {
        return '[data-peer-id="' + node.getAttribute('data-peer-id') + '"]';
      }

      if (node.getAttribute('data-dialog-id')) {
        return '[data-dialog-id="' + node.getAttribute('data-dialog-id') + '"]';
      }

      const classes =
        typeof node.className === 'string'
          ? node.className
              .split(/\s+/)
              .filter(Boolean)
              .slice(0, 2)
              .join('.')
          : '';
      return node.tagName.toLowerCase() + (classes ? '.' + classes : '');
    }

    function isElementVisible(element) {
      if (!(element instanceof HTMLElement)) {
        return false;
      }
      const style = window.getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity || '1') === 0) {
        return false;
      }
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }

    function extractTitleFromNode(node) {
      const titleSelectors = [
        '.dialog-title',
        '.row-title',
        '.person-name',
        '.chat-info h3',
        '.profile-name',
        '.peer-title',
        'h3',
        'h4'
      ];
      for (const selector of titleSelectors) {
        const candidate = node.querySelector(selector);
        if (candidate instanceof HTMLElement) {
          const text = normalizeWhitespace(candidate.textContent);
          if (text) {
            return text;
          }
        }
      }

      return normalizeWhitespace(
        node.getAttribute('aria-label') ||
          node.getAttribute('title') ||
          node.dataset.title ||
          node.dataset.name ||
          node.textContent
      );
    }

    function extractUnreadCount(node) {
      const unreadSelectors = ['.badge', '.counter', '.unread', '[class*="badge"]', '[class*="counter"]'];
      for (const selector of unreadSelectors) {
        const candidate = node.querySelector(selector);
        if (!(candidate instanceof HTMLElement)) {
          continue;
        }
        const text = normalizeWhitespace(candidate.textContent);
        if (!text) {
          continue;
        }
        const match = text.match(/([0-9]{1,4})/);
        if (match) {
          return Number(match[1]);
        }
      }
      return undefined;
    }

    function extractConversationKind(node, title) {
      const className = (node.className || '').toString().toLowerCase();
      const kindSource = [
        className,
        String(node.dataset.peerType || ''),
        String(node.dataset.dialogType || ''),
        title.toLowerCase()
      ].join(' ');

      if (/\bbot\b/.test(kindSource)) {
        return 'bot';
      }
      if (/\bchannel\b/.test(kindSource)) {
        return 'channel';
      }
      if (/\bgroup\b|\bforum\b/.test(kindSource)) {
        return 'group';
      }
      return 'user';
    }

    function extractConversationIdentity(node, title) {
      const datasetKeys = [
        'peerId',
        'dialogId',
        'conversationId',
        'chatId',
        'id',
        'peer',
        'dialog'
      ];
      for (const key of datasetKeys) {
        const value = node.dataset && node.dataset[key];
        if (typeof value === 'string' && value.trim()) {
          return value.trim();
        }
      }

      const attributeKeys = ['data-peer-id', 'data-dialog-id', 'data-chat-id', 'data-id'];
      for (const key of attributeKeys) {
        const value = node.getAttribute(key);
        if (value && value.trim()) {
          return value.trim();
        }
      }

      const href = node.getAttribute('href');
      if (href) {
        const cleanedHref = href.replace(/^#/, '').trim();
        if (cleanedHref) {
          return cleanedHref;
        }
      }

      const titleSeed = title || normalizeWhitespace(node.textContent);
      if (titleSeed) {
        return 'tg:' + hashString(titleSeed);
      }

      return 'tg:unknown';
    }

    function buildSessionSnapshot(candidate) {
      if (!candidate || !(candidate.node instanceof HTMLElement) || !isElementVisible(candidate.node)) {
        return undefined;
      }

      const node = candidate.node;

      const title = extractTitleFromNode(node);
      if (!title) {
        return undefined;
      }

      const identity = extractConversationIdentity(node, title);
      return {
        conversationId: identity,
        peerId: identity,
        title,
        kind: extractConversationKind(node, title),
        unreadCount: extractUnreadCount(node),
        pinned: /\bpinned\b/.test((node.className || '').toString().toLowerCase()),
        confidence: clampConfidence(candidate.confidence),
        sourceSignals: candidate.sourceSignals
      };
    }

    function findActiveConversationCandidate() {
      const selectorRules = [
        { selector: 'a.chatlist-chat[aria-selected="true"]', confidence: 0.94, signal: 'selector:a.chatlist-chat[aria-selected=\"true\"]' },
        { selector: '[aria-selected="true"][data-peer-id]', confidence: 0.92, signal: 'selector:[aria-selected=\"true\"][data-peer-id]' },
        { selector: '[aria-selected="true"][data-dialog-id]', confidence: 0.91, signal: 'selector:[aria-selected=\"true\"][data-dialog-id]' },
        { selector: 'a.chatlist-chat.active', confidence: 0.89, signal: 'selector:a.chatlist-chat.active' },
        { selector: 'a.chatlist-chat.is-active', confidence: 0.88, signal: 'selector:a.chatlist-chat.is-active' },
        { selector: '[data-peer-id].active', confidence: 0.82, signal: 'selector:[data-peer-id].active' },
        { selector: '[data-dialog-id].active', confidence: 0.81, signal: 'selector:[data-dialog-id].active' }
      ];

      let bestCandidate;
      for (const rule of selectorRules) {
        const candidate = document.querySelector(rule.selector);
        if (!(candidate instanceof HTMLElement) || !isElementVisible(candidate)) {
          continue;
        }

        const sourceSignals = [rule.signal, 'visible:true'];
        let confidence = rule.confidence;

        if (candidate.getAttribute('aria-selected') === 'true') {
          confidence += 0.03;
          sourceSignals.push('aria-selected:true');
        }
        if (/\b(active|is-active|selected)\b/i.test((candidate.className || '').toString())) {
          confidence += 0.02;
          sourceSignals.push('class:active');
        }
        if (candidate.getAttribute('data-peer-id') || candidate.dataset.peerId) {
          confidence += 0.02;
          sourceSignals.push('dataset:peer-id');
        }
        if (candidate.getAttribute('data-dialog-id') || candidate.dataset.dialogId) {
          confidence += 0.02;
          sourceSignals.push('dataset:dialog-id');
        }
        if (extractTitleFromNode(candidate)) {
          confidence += 0.02;
          sourceSignals.push('title:present');
        }

        const normalizedCandidate = {
          node: candidate,
          selector: buildNodeSelector(candidate),
          confidence: clampConfidence(confidence),
          sourceSignals
        };

        if (!bestCandidate || (normalizedCandidate.confidence || 0) > (bestCandidate.confidence || 0)) {
          bestCandidate = normalizedCandidate;
        }
      }

      return bestCandidate;
    }

    function emitSessionSnapshotIfChanged(snapshot) {
      if (!snapshot) {
        return;
      }
      const fingerprint = JSON.stringify(snapshot);
      if (fingerprint === lastSessionSnapshotFingerprint) {
        return;
      }
      lastSessionSnapshotFingerprint = fingerprint;
      void emitRuntimeSignal('session_snapshot', snapshot);
    }

    function isSearchLikeNode(node) {
      const labelSource = [
        node.getAttribute('aria-label'),
        node.getAttribute('placeholder'),
        node.dataset.placeholder,
        node.getAttribute('data-placeholder')
      ]
        .filter((value) => typeof value === 'string' && value.trim())
        .join(' ')
        .toLowerCase();

      if (/\bsearch\b|搜索|查找/.test(labelSource)) {
        return true;
      }

      const path = (node.closest('[class*="search"], [data-role*="search"], [aria-label*="Search"]') || null);
      return !!path;
    }

    function looksLikeComposerContainer(node) {
      if (!(node instanceof HTMLElement)) {
        return false;
      }
      const container = node.closest(
        '[data-role*="composer"], [class*="composer"], [class*="input"], footer, form'
      );
      return !!container;
    }

    function findInputCandidate() {
      const selectorRules = [
        { selector: 'textarea', confidence: 0.83, signal: 'selector:textarea' },
        { selector: '[contenteditable="true"]', confidence: 0.78, signal: 'selector:[contenteditable=\"true\"]' },
        { selector: '[contenteditable="plaintext-only"]', confidence: 0.76, signal: 'selector:[contenteditable=\"plaintext-only\"]' },
        { selector: '[role="textbox"]', confidence: 0.64, signal: 'selector:[role=\"textbox\"]' }
      ];

      let bestCandidate;
      for (const rule of selectorRules) {
        const candidates = Array.from(document.querySelectorAll(rule.selector));
        for (const candidate of candidates) {
          if (!(candidate instanceof HTMLElement) || !isElementVisible(candidate) || isSearchLikeNode(candidate)) {
            continue;
          }
          const disabled =
            candidate.hasAttribute('disabled') ||
            candidate.getAttribute('aria-disabled') === 'true' ||
            candidate.getAttribute('readonly') === 'true';
          if (disabled) {
            continue;
          }

          const sourceSignals = [rule.signal, 'visible:true', 'interactive:true', 'search:false'];
          let confidence = rule.confidence;

          if (candidate.tagName === 'TEXTAREA') {
            confidence += 0.05;
            sourceSignals.push('tag:textarea');
          }
          if (candidate.getAttribute('contenteditable')) {
            confidence += 0.03;
            sourceSignals.push('contenteditable:true');
          }
          if (looksLikeComposerContainer(candidate)) {
            confidence += 0.06;
            sourceSignals.push('container:composer-like');
          }
          if (candidate.getAttribute('placeholder') || candidate.getAttribute('aria-label')) {
            confidence += 0.02;
            sourceSignals.push('label:present');
          }

          const normalizedCandidate = {
            node: candidate,
            selector: buildNodeSelector(candidate),
            confidence: clampConfidence(confidence),
            sourceSignals
          };

          if (!bestCandidate || (normalizedCandidate.confidence || 0) > (bestCandidate.confidence || 0)) {
            bestCandidate = normalizedCandidate;
          }
        }
      }

      return bestCandidate;
    }

    function emitInputReadyIfChanged(payload) {
      if (!payload) {
        return;
      }
      const fingerprint = JSON.stringify(payload);
      if (fingerprint === lastInputReadyFingerprint) {
        return;
      }
      lastInputReadyFingerprint = fingerprint;
      void emitRuntimeSignal('input_ready', payload);
    }

    function buildInputReadyPayload(candidate) {
      if (!candidate || !(candidate.node instanceof HTMLElement) || !isElementVisible(candidate.node)) {
        return undefined;
      }

      const node = candidate.node;

      let inputKind = 'plaintext';
      if (node.tagName === 'TEXTAREA') {
        inputKind = 'textarea';
      } else if (node.getAttribute('contenteditable')) {
        inputKind = 'contenteditable';
      }

      return {
        selector: candidate.selector || buildNodeSelector(node) || node.tagName.toLowerCase(),
        inputKind,
        confidence: clampConfidence(candidate.confidence),
        sourceSignals: candidate.sourceSignals
      };
    }

    function runLiveDomProbe() {
      domProbeScheduled = false;
      const activeConversationCandidate = findActiveConversationCandidate();
      emitSessionSnapshotIfChanged(buildSessionSnapshot(activeConversationCandidate));
      emitInputReadyIfChanged(buildInputReadyPayload(findInputCandidate()));
    }

    function scheduleLiveDomProbe() {
      if (domProbeScheduled) {
        return;
      }
      domProbeScheduled = true;
      window.setTimeout(runLiveDomProbe, 80);
    }

    function mirrorTransport(input) {
      if (!transportEnabled) {
        return;
      }

      const matchedRules = [];
      for (const rule of tapConfig.whitelist) {
        if (!matchesRule(rule, input)) {
          continue;
        }
        matchedRules.push(rule);
      }

      if (!matchedRules.length) {
        return;
      }

      for (const rule of matchedRules) {
        const bodyMode = rule.capture && rule.capture.bodyMode ? rule.capture.bodyMode : 'none';
        const maxBytes = rule.capture && rule.capture.maxBytes ? rule.capture.maxBytes : 0;
        queueMirrorEvent({
          eventId: 'transport-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
          occurredAt: new Date().toISOString(),
          platform: 'telegram',
          targetViewId: target.viewId,
          sessionId: target.accountId,
          workspaceSessionId: args.context.workspaceSessionId,
          channel: 'transport',
          type: input.eventType,
          payload: {
            ruleId: rule.ruleId,
            channel: input.channel,
            direction: input.direction,
            url: input.url,
            method: input.method,
            status: input.status,
            contentType: input.contentType,
            byteLength: input.byteLength,
            bodyMode: bodyMode,
            bodySummary:
              bodyMode === 'none'
                ? undefined
                : summarizeBody(input.bodySummary || input.frameSummary, maxBytes),
            truncated: !!maxBytes && typeof input.bodySummary === 'string' && input.bodySummary.length > maxBytes,
            extra: input.extra
          }
        });
      }

      const sourceRuleIds = matchedRules.map((rule) => rule.ruleId);
      maybeEmitDerivedAuthSignal(input, sourceRuleIds);
      maybeEmitDerivedIdentitySignal(input, sourceRuleIds);

      if (transportQueue.length) {
        flushTransportQueue();
      }
    }

    if (transportEnabled && !window.__kt3TelegramTransportTapInstalled) {
      window.__kt3TelegramTransportTapInstalled = true;

      const originalFetch = window.fetch && window.fetch.bind(window);
      if (originalFetch) {
        window.fetch = async (...fetchArgs) => {
          const requestInput = fetchArgs[0];
          const init = fetchArgs[1] || {};
          const url = typeof requestInput === 'string' ? requestInput : requestInput && requestInput.url;
          const method = (init && init.method) || (requestInput && requestInput.method) || 'GET';

          mirrorTransport({
            channel: 'fetch',
            direction: 'request',
            eventType: 'transport.request',
            url,
            method,
            bodySummary: init && init.body
          });

          try {
            const response = await originalFetch(...fetchArgs);
            let responseBody;
            const responseContentType = response.headers && response.headers.get('content-type');
            if (responseContentType && /json|text|javascript|xml|html/i.test(responseContentType)) {
              try {
                responseBody = await response.clone().text();
              } catch (_error) {
              }
            }
            mirrorTransport({
              channel: 'fetch',
              direction: 'response',
              eventType: 'transport.response',
              url: response.url || url,
              method,
              status: response.status,
              contentType: responseContentType,
              bodySummary: responseBody,
              extra: {
                ok: response.ok
              }
            });
            return response;
          } catch (error) {
            mirrorTransport({
              channel: 'fetch',
              direction: 'error',
              eventType: 'transport.error',
              url,
              method,
              extra: {
                error: error && error.message ? error.message : String(error)
              }
            });
            throw error;
          }
        };
      }

      const XHR = window.XMLHttpRequest;
      if (XHR && XHR.prototype) {
        const originalOpen = XHR.prototype.open;
        const originalSend = XHR.prototype.send;

        XHR.prototype.open = function(method, url, ...rest) {
          this.__kt3TapMeta = {
            method: method || 'GET',
            url: url || ''
          };
          return originalOpen.call(this, method, url, ...rest);
        };

        XHR.prototype.send = function(body) {
          const meta = this.__kt3TapMeta || { method: 'GET', url: '' };
          mirrorTransport({
            channel: 'xhr',
            direction: 'request',
            eventType: 'transport.request',
            url: meta.url,
            method: meta.method,
            bodySummary: body
          });

          this.addEventListener('load', () => {
            mirrorTransport({
              channel: 'xhr',
              direction: 'response',
              eventType: 'transport.response',
              url: meta.url,
              method: meta.method,
              status: this.status,
              contentType: this.getResponseHeader && this.getResponseHeader('content-type'),
              bodySummary: typeof this.responseText === 'string' ? this.responseText : undefined
            });
          }, { once: true });

          this.addEventListener('error', () => {
            mirrorTransport({
              channel: 'xhr',
              direction: 'error',
              eventType: 'transport.error',
              url: meta.url,
              method: meta.method
            });
          }, { once: true });

          return originalSend.call(this, body);
        };
      }

      const OriginalWebSocket = window.WebSocket;
      if (OriginalWebSocket) {
        const WrappedWebSocket = function(url, protocols) {
          const socket = protocols ? new OriginalWebSocket(url, protocols) : new OriginalWebSocket(url);

          socket.addEventListener('open', () => {
            mirrorTransport({
              channel: 'ws',
              direction: 'open',
              eventType: 'transport.ws.open',
              url: socket.url || (typeof url === 'string' ? url : String(url))
            });
          });

          socket.addEventListener('message', (event) => {
            mirrorTransport({
              channel: 'ws',
              direction: 'frame-in',
              eventType: 'transport.ws.frame.in',
              url: socket.url,
              frameSummary: typeof event.data === 'string' ? event.data : '[binary-frame]'
            });
          });

          socket.addEventListener('close', (event) => {
            mirrorTransport({
              channel: 'ws',
              direction: 'close',
              eventType: 'transport.error',
              url: socket.url,
              extra: {
                code: event.code,
                reason: event.reason,
                wasClean: event.wasClean
              }
            });
          });

          socket.addEventListener('error', () => {
            mirrorTransport({
              channel: 'ws',
              direction: 'error',
              eventType: 'transport.error',
              url: socket.url
            });
          });

          const originalSend = socket.send.bind(socket);
          socket.send = function(data) {
            mirrorTransport({
              channel: 'ws',
              direction: 'frame-out',
              eventType: 'transport.ws.frame.out',
              url: socket.url,
              frameSummary: typeof data === 'string' ? data : '[binary-frame]'
            });
            return originalSend(data);
          };

          return socket;
        };

        WrappedWebSocket.prototype = OriginalWebSocket.prototype;
        window.WebSocket = WrappedWebSocket;
      }

      await bridge.log('info', 'telegram transport tap installed', {
        plugin: args.plugin.pluginId,
        source: args.source,
        whitelistRules: tapConfig.whitelist.map((rule) => rule.ruleId)
      });
    }

    const conversation = document.querySelector('[data-role="conversation"]');
    const messages = document.querySelector('[data-role="messages"]');
    const composer = document.querySelector('[data-role="composer"]');
    const sendButton = document.querySelector('[data-role="send"]');
    const status = document.querySelector('[data-role="status"]');
    if (!conversation || !messages || !composer || !sendButton) {
      await bridge.log('info', 'telegram artifact runtime running in transport-only mode', {
        plugin: args.plugin.pluginId,
        source: args.source
      });
      if (!window.__kt3TelegramLiveDomProbeInstalled) {
        window.__kt3TelegramLiveDomProbeInstalled = true;
        const liveObserver = new MutationObserver(() => {
          scheduleLiveDomProbe();
        });
        if (document.body) {
          liveObserver.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            characterData: false
          });
        }

        window.addEventListener('focus', scheduleLiveDomProbe, true);
        window.addEventListener('click', scheduleLiveDomProbe, true);
        window.addEventListener('keyup', scheduleLiveDomProbe, true);

        scheduleLiveDomProbe();
      }
      return;
    }

    const observed = new Set();
    let checkpointSeq = 1;
    const now = () => new Date().toISOString();

    async function emit(type, payload) {
      await bridge.emit(type, payload);
    }

    async function observeMessageNode(node) {
      const messageId = node.dataset.messageId;
      if (!messageId || observed.has(messageId)) {
        return;
      }
      observed.add(messageId);

      const payload = {
        conversationId: conversation.dataset.conversationId || 'telegram-fixture-conversation',
        messageId,
        clientMessageId: node.dataset.clientMessageId || undefined,
        senderId: node.dataset.senderId || undefined,
        direction: node.dataset.direction || 'incoming',
        text: (node.textContent || '').trim(),
        html: node.innerHTML,
        sentAt: node.dataset.sentAt || now(),
        conversationTitle: conversation.dataset.title || 'Telegram Fixture Conversation'
      };

      await emit('message_observed', payload);
      await emit('checkpoint', {
        conversationId: payload.conversationId,
        messageId: payload.messageId,
        clientMessageId: payload.clientMessageId,
        seq: checkpointSeq++
      });
    }

    function appendOutgoingMessage(text, clientMessageId) {
      const node = document.createElement('div');
      node.dataset.messageId = 'telegram-runtime-outgoing-' + Date.now();
      node.dataset.clientMessageId = clientMessageId;
      node.dataset.direction = 'outgoing';
      node.dataset.senderId = target.accountId;
      node.dataset.sentAt = now();
      node.textContent = text;
      messages.appendChild(node);
    }

    async function trySendDraft() {
      const text = composer.value.trim();
      if (!text) {
        return;
      }

      const clientMessageId = 'telegram-runtime-client-' + Date.now();
      const decision = await bridge.requestSendGate({
        conversationId: conversation.dataset.conversationId || 'telegram-fixture-conversation',
        text,
        clientMessageId
      });

      if (!decision.allowed) {
        if (status) {
          status.textContent = 'Send blocked: ' + (decision.reasonCode || decision.message || 'blocked');
        }
        await bridge.log('warn', 'telegram artifact runtime send gate blocked outgoing draft', {
          reasonCode: decision.reasonCode,
          message: decision.message,
          plugin: args.plugin.pluginId,
          source: args.source
        });
        return;
      }

      appendOutgoingMessage(text, clientMessageId);
      composer.value = '';
      if (status) {
        status.textContent = 'Last send gate mode: ' + decision.mode;
      }
    }

    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof HTMLElement) || !node.dataset.messageId) {
            continue;
          }
          void observeMessageNode(node);
        }
      }
    });

    observer.observe(messages, { childList: true });

    await emit('auth_state', {
      authState: 'logged_in',
      account: {
        accountId: target.accountId,
        username: 'telegram_fixture',
        displayName: 'Telegram Artifact Fixture'
      }
    });

    await emit('session_snapshot', {
      conversationId: conversation.dataset.conversationId || 'telegram-fixture-conversation',
      peerId: conversation.dataset.peerId || 'telegram-fixture-peer',
      title: conversation.dataset.title || 'Telegram Fixture Conversation',
      kind: conversation.dataset.kind || 'user',
      confidence: 0.94,
      sourceSignals: ['fixture:conversation', 'data-role:conversation', 'visible:true']
    });

    await emit('input_ready', {
      selector: '[data-role="composer"]',
      inputKind: 'textarea',
      confidence: 0.95,
      sourceSignals: ['fixture:composer', 'data-role:composer', 'tag:textarea']
    });

    Array.from(messages.querySelectorAll('[data-message-id]')).forEach((node) => {
      if (node instanceof HTMLElement) {
        void observeMessageNode(node);
      }
    });

    sendButton.addEventListener('click', () => {
      void trySendDraft();
    });

    composer.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        void trySendDraft();
      }
    });

    await bridge.log('info', 'telegram artifact runtime bootstrapped', {
      plugin: args.plugin.pluginId,
      version: args.plugin.version,
      source: args.source,
      runtimeMode: args.context.runtimeMode,
      artifactPreparedAt: args.preparedArtifacts && args.preparedArtifacts.preparedAt,
      artifactRuntimeBytes: args.preparedArtifacts && args.preparedArtifacts.runtimeBytes,
      artifactStylesBytes: args.preparedArtifacts && args.preparedArtifacts.stylesBytes,
      viewId: target.viewId,
      accountId: target.accountId
    });
  }
});
`;

export function createCommonRuntimeCorePilotPreparedArtifacts() {
  return createPreparedArtifacts(commonRuntimeCoreRuntime, '.kt3-common-runtime-core{}');
}

export function createTelegramPilotPreparedArtifacts() {
  return createPreparedArtifacts(telegramAdapterRuntime, '.kt3-telegram-adapter{}');
}
