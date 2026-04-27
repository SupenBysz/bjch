const SOCIAL_QUICK_TOOLBAR_INJECTION_SCRIPT = String.raw`
  function installKt4SocialQuickToolbar(bridge) {
    if (!document || !document.body || !bridge || !bridge.target) {
      return;
    }

    const rootId = 'kt4-social-quick-toolbar-root';
    const styleId = 'kt4-social-quick-toolbar-style';
    const stateKey = '__kt4SocialQuickToolbar';
    const toolbarWidth = 48;
    const composerReserveWidth = toolbarWidth + 4;
    const outgoingMessagePaddingRight = 86;
    const previousState = window[stateKey];
    if (previousState && typeof previousState.destroy === 'function') {
      previousState.destroy();
    }

    function normalizeTheme(value) {
      return value === 'light' ? 'light' : 'dark';
    }

    function resolveTheme() {
      const htmlTheme = document.documentElement
        ? document.documentElement.getAttribute('data-kt4-desktop-theme')
        : '';
      const bodyTheme = document.body
        ? document.body.getAttribute('data-kt4-desktop-theme')
        : '';
      return normalizeTheme(window.__kt4DesktopTheme || window.__kt4WorkspaceTheme || htmlTheme || bodyTheme);
    }

    function ensureStyle() {
      if (document.getElementById(styleId)) {
        return;
      }
      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = [
        '.kt4-social-quick-toolbar-root{position:fixed;top:0;right:0;bottom:0;width:48px;height:100vh;z-index:2147483645;pointer-events:none;font-family:ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color-scheme:dark;}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"]{color-scheme:light;}',
        '.kt4-social-quick-toolbar{position:relative;width:48px;height:100%;display:flex;flex-direction:column;align-items:stretch;pointer-events:none;}',
        '.kt4-social-quick-toolbar__rail{width:48px;height:100%;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 2px 2px;background:#111;border-left:1px solid rgba(255,212,125,.16);box-shadow:-12px 0 30px rgba(0,0,0,.18);pointer-events:auto;}',
        '.kt4-social-quick-toolbar__button{width:42px;height:42px;box-sizing:border-box;padding:0;border:1px solid transparent;border-radius:4px;display:inline-flex;align-items:center;justify-content:center;color:rgba(255,255,255,.78);background:rgba(255,255,255,.03);cursor:pointer;transition:background 140ms ease,border-color 140ms ease,color 140ms ease,transform 140ms ease,opacity 140ms ease;}',
        '.kt4-social-quick-toolbar__button:hover:not(:disabled),.kt4-social-quick-toolbar__button:focus-visible{background:rgba(255,212,125,.12);border-color:rgba(255,212,125,.16);transform:translateY(-1px);outline:0;}',
        '.kt4-social-quick-toolbar__button[data-active="true"]{background:rgba(255,212,125,.12);border-color:rgba(255,212,125,.16);color:#ffd47d;}',
        '.kt4-social-quick-toolbar__button:disabled{opacity:.42;cursor:not-allowed;}',
        '.kt4-social-quick-toolbar__button svg{width:24px;height:24px;display:block;fill:currentColor;stroke:none;}',
        '.kt4-social-quick-toolbar__panel{position:absolute;right:48px;top:0;bottom:0;width:min(342px,calc(100vw - 48px));height:100%;display:flex;flex-direction:column;box-sizing:border-box;pointer-events:auto;overflow:hidden;border-radius:0;color:#eef2f7;color-scheme:dark;background:linear-gradient(180deg,rgba(25,29,36,.96),rgba(12,14,18,.94));border-left:1px solid rgba(255,255,255,.13);box-shadow:-22px 0 48px rgba(0,0,0,.36);backdrop-filter:blur(18px);animation:kt4SocialQuickPanelIn 180ms cubic-bezier(.2,.8,.2,1);}',
        '.kt4-social-quick-toolbar__panel[hidden]{display:none;}',
        '@keyframes kt4SocialQuickPanelIn{from{opacity:.2;transform:translateX(22px);}to{opacity:1;transform:translateX(0);}}',
        '.kt4-social-quick-toolbar__panel-head{padding:20px 18px 13px;border-bottom:1px solid rgba(255,255,255,.09);}',
        '.kt4-social-quick-toolbar__panel-title{font-size:18px;line-height:1.25;font-weight:700;color:#fff;margin:0;}',
        '.kt4-social-quick-toolbar__panel-subtitle{margin-top:5px;font-size:12px;line-height:1.35;color:rgba(226,232,240,.62);}',
        '.kt4-social-quick-toolbar__search{width:100%;box-sizing:border-box;margin-top:12px;height:36px;border-radius:13px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.045);color:#fff;outline:0;padding:0 11px;font:inherit;font-size:13px;}',
        '.kt4-social-quick-toolbar__search::placeholder{color:rgba(226,232,240,.48);}',
        '.kt4-social-quick-toolbar__search:focus{border-color:rgba(213,168,79,.38);box-shadow:0 0 0 3px rgba(213,168,79,.11);}',
        '.kt4-social-quick-toolbar__option{margin-top:10px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 10px;border-radius:13px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.045);color:inherit;}',
        '.kt4-social-quick-toolbar__option-copy{min-width:0;}',
        '.kt4-social-quick-toolbar__option-title{font-size:12px;line-height:1.3;font-weight:700;color:rgba(255,255,255,.88);}',
        '.kt4-social-quick-toolbar__option-hint{margin-top:2px;font-size:11px;line-height:1.25;color:rgba(226,232,240,.58);}',
        '.kt4-social-quick-toolbar__switch{position:relative;flex:0 0 auto;width:38px;height:22px;border:0;border-radius:999px;padding:2px;background:rgba(255,255,255,.14);cursor:pointer;transition:background-color 140ms ease,box-shadow 140ms ease;}',
        '.kt4-social-quick-toolbar__switch::before{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 2px 7px rgba(0,0,0,.28);transition:transform 140ms ease;}',
        '.kt4-social-quick-toolbar__switch[data-checked="true"]{background:rgba(213,168,79,.82);box-shadow:0 0 0 3px rgba(213,168,79,.13);}.kt4-social-quick-toolbar__switch[data-checked="true"]::before{transform:translateX(16px);}',
        '.kt4-social-quick-toolbar__category-row{display:flex;gap:6px;overflow:auto;padding:10px 14px 9px;border-bottom:1px solid rgba(255,255,255,.08);scrollbar-width:none;}',
        '.kt4-social-quick-toolbar__category-row::-webkit-scrollbar{display:none;}',
        '.kt4-social-quick-toolbar__category{height:27px;max-width:132px;border:1px solid rgba(255,255,255,.12);border-radius:999px;background:rgba(255,255,255,.045);color:rgba(255,255,255,.78);padding:0 10px;font:inherit;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;}',
        '.kt4-social-quick-toolbar__category:hover,.kt4-social-quick-toolbar__category[data-active="true"]{background:rgba(213,168,79,.18);border-color:rgba(213,168,79,.38);color:#ffe7b0;}',
        '.kt4-social-quick-toolbar__body{flex:1;min-height:0;overflow:auto;padding:10px 10px 14px;scrollbar-width:thin;scrollbar-color:rgba(148,163,184,.44) transparent;}',
        '.kt4-social-quick-toolbar__body::-webkit-scrollbar{width:8px;}',
        '.kt4-social-quick-toolbar__body::-webkit-scrollbar-thumb{background:rgba(148,163,184,.34);border-radius:999px;border:2px solid transparent;background-clip:content-box;}',
        '.kt4-social-quick-toolbar__state{padding:30px 18px;text-align:center;font-size:13px;line-height:1.55;color:rgba(226,232,240,.7);}',
        '.kt4-social-quick-toolbar__state[data-tone="error"]{color:#fecaca;}',
        '.kt4-social-quick-toolbar__phrase{width:100%;box-sizing:border-box;display:block;border:1px solid transparent;border-radius:13px;background:transparent;color:inherit;text-align:left;padding:10px 10px 9px;cursor:pointer;transition:background-color 120ms ease,border-color 120ms ease,transform 120ms ease;}',
        '.kt4-social-quick-toolbar__phrase:hover:not(:disabled),.kt4-social-quick-toolbar__phrase:focus-visible{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.08);outline:0;}',
        '.kt4-social-quick-toolbar__phrase:disabled{opacity:.62;cursor:wait;}',
        '.kt4-social-quick-toolbar__phrase-title{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px;line-height:1.35;font-weight:700;color:#fff;}',
        '.kt4-social-quick-toolbar__phrase-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
        '.kt4-social-quick-toolbar__phrase-category{flex:0 0 auto;max-width:92px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;font-weight:620;color:#f3c86b;}',
        '.kt4-social-quick-toolbar__phrase-content{margin-top:4px;font-size:12px;line-height:1.42;color:rgba(226,232,240,.66);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}',
        '.kt4-social-quick-toolbar__feedback{padding:0 14px 12px;font-size:12px;line-height:1.4;color:#bdf7d8;}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__rail{background:rgba(255,252,247,.98);border-left-color:rgba(221,182,113,.24);box-shadow:-10px 0 28px rgba(151,115,62,.1);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__button{color:rgba(82,61,34,.8);background:rgba(212,154,61,.16);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__button:hover:not(:disabled),.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__button:focus-visible{background:rgba(212,154,61,.22);border-color:rgba(221,182,113,.24);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__button[data-active="true"]{background:rgba(212,154,61,.22);border-color:rgba(221,182,113,.24);color:#6f4614;}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__panel{color:#1f2937;color-scheme:light;background:linear-gradient(180deg,rgba(255,255,255,.96),rgba(246,248,251,.94));border-left-color:rgba(15,23,42,.1);box-shadow:-18px 0 42px rgba(31,41,55,.14);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__panel-head,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__category-row{border-color:rgba(15,23,42,.08);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__panel-title,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__phrase-title{color:#0f172a;}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__panel-subtitle,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__phrase-content,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__state{color:rgba(51,65,85,.7);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__search{background:rgba(255,255,255,.72);border-color:rgba(15,23,42,.08);color:#111827;}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__search::placeholder{color:rgba(71,85,105,.48);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__search:focus{border-color:rgba(184,135,33,.34);box-shadow:0 0 0 3px rgba(184,135,33,.1);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__option{background:rgba(255,255,255,.72);border-color:rgba(15,23,42,.08);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__option-title{color:rgba(15,23,42,.86);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__option-hint{color:rgba(51,65,85,.62);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__switch{background:rgba(15,23,42,.14);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__switch[data-checked="true"]{background:rgba(184,135,33,.72);box-shadow:0 0 0 3px rgba(184,135,33,.11);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__category{background:rgba(255,255,255,.72);border-color:rgba(15,23,42,.1);color:rgba(15,23,42,.76);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__category:hover,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__category[data-active="true"]{background:rgba(184,135,33,.12);border-color:rgba(184,135,33,.28);color:#8a610f;}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__phrase:hover:not(:disabled),.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__phrase:focus-visible{background:rgba(255,255,255,.72);border-color:rgba(15,23,42,.08);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__phrase-category{color:#b88721;}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__state[data-tone="error"]{color:#b91c1c;}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__feedback{color:#047857;}'
      ].join('');
      document.head.appendChild(style);
    }

    function clearNode(node) {
      while (node.firstChild) {
        node.removeChild(node.firstChild);
      }
    }

    function createIconMarkup() {
      return '<svg viewBox="0 0 1128 1024" aria-hidden="true"><path d="M1076.570636 879.73348h-145.853242a12.672906 12.672906 0 0 0-12.965197 14.029971l1.398821 83.887537c1.858136 23.800844 1.294432 31.066365-16.86937 16.535323l-132.553999-105.183028h0.083512a47.559932 47.559932 0 0 0-26.36883-9.269803H450.858972c-19.437356 0.125268-35.283707 2.735009-35.408975-16.723225V853.093237c0-19.520868 15.449671-17.07815 35.7639-17.078149h309.891165c7.557812 0 17.955023 3.925051 24.448061 9.749994l58.437335 52.821172c17.600098 16.013375 30.00159 9.541216 27.642384-13.549779l-3.570127-16.514445c-0.772484-7.035864 4.279976-31.650947 11.336718-32.423431a12.109201 12.109201 0 0 1 1.503211-0.083511h189.884805c7.850103 0 14.259629-7.140253 14.259628-14.468408l0.855996-489.98422a14.906844 14.906844 0 0 0-14.176117-14.614553h-2.004282a28.665403 28.665403 0 0 1-28.602769-27.099557 27.537994 27.537994 0 0 1 27.976431-26.619366h22.360267c15.574938-0.020878 36.097947 12.485004 36.327604 28.059943v546.04147c-0.271413 23.696454-27.517116 42.674496-51.213571 42.403083z m-35.701266-591.075173c0 0.417559 0.229657 0.772484 0.250535 1.190043-0.020878 0.480192-0.250535 0.897751-0.250535 1.377943v-2.567986z m-182.055579 423.655025l-491.675332 0.271413a38.937346 38.937346 0 0 0-23.884356 9.979652l-151.907843 168.359655c-15.888107 17.391319-23.654699 12.338859-23.654699-11.461985v-153.536322h-0.062634a13.94646 13.94646 0 0 0-14.259628-13.612413H65.285298c-38.478031 0-64.679838-31.734459-64.679838-73.928762V90.42233c0-42.319571 26.139173-90.526719 64.76335-90.52672h793.444981c38.540665 0 59.522988 48.269782 59.522988 90.464086v547.96224c0 42.256937-20.898811 73.991396-59.522988 73.991396z m18.748384-640.242706a28.477501 28.477501 0 0 0-29.187351-27.788529H81.02726c-16.096887 0-39.647196 12.046568-39.647196 27.788529v582.473464c0 7.850103 16.848492 14.259629 24.698595 14.259629H189.780415c16.034253 0 29.062083 12.902563 29.062083 27.934675v77.519767c0 15.407915 8.622586 18.456093 19.165943 6.931473l81.319551-102.13485c6.430403-6.26338 14.969478-9.89614 23.926111-10.188431h505.809693c15.741962 0 28.498379-12.109201 28.498379-27.851163V72.070626zM175.374641 211.305564h600.052684v38.874712H175.374641v-38.874712zM595.438661 439.835423H175.374641v-44.094195h420.06402v44.094195z"></path></svg>';
    }

    function getCategoryName(categoryId) {
      if (!categoryId) {
        return '未分类';
      }
      const match = state.categories.find(function(category) {
        return category && category.id === categoryId;
      });
      return match && match.name ? match.name : '未分类';
    }

    function createStateNode(text, tone) {
      const node = document.createElement('div');
      node.className = 'kt4-social-quick-toolbar__state';
      if (tone) {
        node.dataset.tone = tone;
      }
      node.textContent = text;
      return node;
    }

    function normalizeError(error) {
      const message = error && error.message ? String(error.message) : String(error || '');
      if (!message) {
        return '快捷话术加载失败';
      }
      if (message.indexOf('auth') >= 0 || message.indexOf('unauthorized') >= 0) {
        return '登录态异常，请重新登录后再试';
      }
      if (message.indexOf('unavailable') >= 0 || message.indexOf('degraded') >= 0) {
        return '快捷话术服务暂不可用';
      }
      return message;
    }

    function applyTheme(value) {
      const theme = normalizeTheme(value || resolveTheme());
      root.dataset.kt4Theme = theme;
      window.__kt4DesktopTheme = theme;
      window.__kt4WorkspaceTheme = theme;
      return theme;
    }

    function isVisibleElement(node) {
      if (!(node instanceof HTMLElement)) {
        return false;
      }
      const rect = node.getBoundingClientRect();
      return rect.width >= 260 && rect.height >= 220;
    }

    function findVisibleElement(selectors) {
      for (let selectorIndex = 0; selectorIndex < selectors.length; selectorIndex += 1) {
        const selector = selectors[selectorIndex];
        const matches = Array.from(document.querySelectorAll(selector));
        for (let matchIndex = 0; matchIndex < matches.length; matchIndex += 1) {
          const match = matches[matchIndex];
          if (isVisibleElement(match)) {
            return match;
          }
        }
      }
      return null;
    }

    function resolveToolbarHost() {
      return document.body;
    }

    function patchHostPosition(host) {
      if (!(host instanceof HTMLElement) || host === document.body) {
        return;
      }
      const computedPosition = window.getComputedStyle(host).position;
      if (computedPosition && computedPosition !== 'static') {
        return;
      }
      if (!host.dataset.kt4SocialToolbarPreviousPosition) {
        host.dataset.kt4SocialToolbarPreviousPosition = host.style.position || '__empty__';
      }
      host.dataset.kt4SocialToolbarPositionPatched = 'true';
      host.style.position = 'relative';
    }

    function restoreHostPosition(host) {
      if (!(host instanceof HTMLElement) || host.dataset.kt4SocialToolbarPositionPatched !== 'true') {
        return;
      }
      const previous = host.dataset.kt4SocialToolbarPreviousPosition;
      host.style.position = previous && previous !== '__empty__' ? previous : '';
      delete host.dataset.kt4SocialToolbarPreviousPosition;
      delete host.dataset.kt4SocialToolbarPositionPatched;
    }

    function isBottomComposerCandidate(node) {
      if (!(node instanceof HTMLElement) || root.contains(node)) {
        return false;
      }
      const rect = node.getBoundingClientRect();
      if (rect.width < 240 || rect.height < 36) {
        return false;
      }
      if (rect.bottom < window.innerHeight - 180 || rect.right < window.innerWidth - toolbarWidth - 24) {
        return false;
      }
      const computed = window.getComputedStyle(node);
      return computed.display !== 'none' && computed.visibility !== 'hidden' && computed.opacity !== '0';
    }

    function closestComposerContainer(node) {
      let current = node instanceof HTMLElement ? node : null;
      let candidate = null;
      for (let depth = 0; current && depth < 8; depth += 1) {
        if (root.contains(current)) {
          return candidate;
        }
        if (isBottomComposerCandidate(current)) {
          candidate = current;
        }
        current = current.parentElement;
      }
      return candidate;
    }

    function findComposerOffsetHost(selectors) {
      for (let selectorIndex = 0; selectorIndex < selectors.length; selectorIndex += 1) {
        const selector = selectors[selectorIndex];
        const matches = Array.from(document.querySelectorAll(selector));
        for (let matchIndex = 0; matchIndex < matches.length; matchIndex += 1) {
          const match = matches[matchIndex];
          if (isBottomComposerCandidate(match)) {
            return match;
          }
          const container = closestComposerContainer(match);
          if (container) {
            return container;
          }
        }
      }
      return null;
    }

    function resolveComposerOffsetHost() {
      const platform = bridge && bridge.target ? bridge.target.platform : '';
      const selectors = platform === 'telegram'
        ? [
            '.chat-input',
            '.input-message-container',
            '.input-area',
            '.input-wrapper',
            '[data-role="composer"]',
            'footer',
            '[contenteditable="true"][role="textbox"]',
            '[contenteditable="true"]',
            '[role="textbox"]',
            'textarea'
          ]
        : [
            '#main footer',
            '#main [data-testid="conversation-compose-box-input"]',
            '#main [contenteditable="true"][role="textbox"]',
            '#main [contenteditable="true"]',
            '#main [role="textbox"]',
            'footer',
            '[contenteditable="true"][role="textbox"]',
            '[contenteditable="true"]',
            '[role="textbox"]',
            'textarea'
          ];
      return findComposerOffsetHost(selectors);
    }

    function patchComposerOffset(host) {
      if (!(host instanceof HTMLElement) || root.contains(host)) {
        return;
      }
      if (host.dataset.kt4SocialToolbarComposerOffsetPatched === 'true') {
        const expectedPaddingRight = Number.parseFloat(host.dataset.kt4SocialToolbarComposerOffsetPaddingRight || '0') || 0;
        const currentPaddingRight = Number.parseFloat(window.getComputedStyle(host).paddingRight || '0') || 0;
        if (expectedPaddingRight > 0 && currentPaddingRight < expectedPaddingRight - 1) {
          host.style.paddingRight = expectedPaddingRight + 'px';
        }
        if (host.style.boxSizing !== 'border-box') {
          host.style.boxSizing = 'border-box';
        }
        return;
      }
      const computed = window.getComputedStyle(host);
      const currentPaddingRight = Number.parseFloat(computed.paddingRight || '0') || 0;
      const targetPaddingRight = Math.ceil(currentPaddingRight + composerReserveWidth);
      host.dataset.kt4SocialToolbarPreviousComposerPaddingRight = host.style.paddingRight || '__empty__';
      host.dataset.kt4SocialToolbarPreviousComposerBoxSizing = host.style.boxSizing || '__empty__';
      host.dataset.kt4SocialToolbarComposerOffsetPaddingRight = String(targetPaddingRight);
      host.dataset.kt4SocialToolbarComposerOffsetPatched = 'true';
      host.style.paddingRight = targetPaddingRight + 'px';
      host.style.boxSizing = 'border-box';
    }

    function restoreComposerOffset(host) {
      if (!(host instanceof HTMLElement) || host.dataset.kt4SocialToolbarComposerOffsetPatched !== 'true') {
        return;
      }
      const previousPaddingRight = host.dataset.kt4SocialToolbarPreviousComposerPaddingRight;
      const previousBoxSizing = host.dataset.kt4SocialToolbarPreviousComposerBoxSizing;
      host.style.paddingRight = previousPaddingRight && previousPaddingRight !== '__empty__' ? previousPaddingRight : '';
      host.style.boxSizing = previousBoxSizing && previousBoxSizing !== '__empty__' ? previousBoxSizing : '';
      delete host.dataset.kt4SocialToolbarPreviousComposerPaddingRight;
      delete host.dataset.kt4SocialToolbarPreviousComposerBoxSizing;
      delete host.dataset.kt4SocialToolbarComposerOffsetPaddingRight;
      delete host.dataset.kt4SocialToolbarComposerOffsetPatched;
    }

    function ensureComposerOffset() {
      const host = resolveComposerOffsetHost();
      if (composerOffsetHost && composerOffsetHost !== host) {
        restoreComposerOffset(composerOffsetHost);
      }
      composerOffsetHost = host;
      if (composerOffsetHost) {
        patchComposerOffset(composerOffsetHost);
      }
    }

    function resolvePreviewOffsetHosts() {
      const selectors = [
        '.kt4-whatsapp-translation-preview-shell'
      ];
      const hosts = [];
      selectors.forEach(function(selector) {
        Array.from(document.querySelectorAll(selector)).forEach(function(node) {
          if (node instanceof HTMLElement && !root.contains(node) && hosts.indexOf(node) < 0) {
            hosts.push(node);
          }
        });
      });
      return hosts;
    }

    function patchPreviewOffset(host) {
      if (!(host instanceof HTMLElement) || root.contains(host)) {
        return;
      }
      const computed = window.getComputedStyle(host);
      if (computed.position !== 'absolute' && computed.position !== 'fixed') {
        return;
      }
      if (host.dataset.kt4SocialToolbarPreviewOffsetPatched === 'true') {
        const expectedRight = Number.parseFloat(host.dataset.kt4SocialToolbarPreviewRight || '0') || 0;
        const currentRight = Number.parseFloat(computed.right || '0') || 0;
        if (expectedRight > 0 && currentRight < expectedRight - 1) {
          host.style.right = expectedRight + 'px';
        }
        return;
      }
      const currentRight = Number.parseFloat(computed.right || '');
      if (!Number.isFinite(currentRight)) {
        return;
      }
      const targetRight = Math.ceil(currentRight + composerReserveWidth);
      host.dataset.kt4SocialToolbarPreviousPreviewRight = host.style.right || '__empty__';
      host.dataset.kt4SocialToolbarPreviewRight = String(targetRight);
      host.dataset.kt4SocialToolbarPreviewOffsetPatched = 'true';
      host.style.right = targetRight + 'px';
    }

    function restorePreviewOffset(host) {
      if (!(host instanceof HTMLElement) || host.dataset.kt4SocialToolbarPreviewOffsetPatched !== 'true') {
        return;
      }
      const previousRight = host.dataset.kt4SocialToolbarPreviousPreviewRight;
      host.style.right = previousRight && previousRight !== '__empty__' ? previousRight : '';
      delete host.dataset.kt4SocialToolbarPreviousPreviewRight;
      delete host.dataset.kt4SocialToolbarPreviewRight;
      delete host.dataset.kt4SocialToolbarPreviewOffsetPatched;
    }

    function ensurePreviewOffset() {
      const nextHosts = resolvePreviewOffsetHosts();
      nextHosts.forEach(function(host) {
        patchPreviewOffset(host);
      });
      previewOffsetHosts.forEach(function(host) {
        if (nextHosts.indexOf(host) < 0) {
          restorePreviewOffset(host);
        }
      });
      previewOffsetHosts = nextHosts;
    }

    function restorePreviewOffsets() {
      previewOffsetHosts.forEach(function(host) {
        restorePreviewOffset(host);
      });
      previewOffsetHosts = [];
    }

    function resolveOutgoingMessageOffsetHosts() {
      const platform = bridge && bridge.target ? bridge.target.platform : '';
      const selectors = platform === 'telegram'
        ? [
            '.message-list-item.own',
            '.Message.own',
            '.message.own',
            '[data-message-out="true"]'
          ]
        : [
            '#main .message-out',
            '#main [class*="message-out"]'
          ];
      const hosts = [];
      selectors.forEach(function(selector) {
        Array.from(document.querySelectorAll(selector)).forEach(function(node) {
          if (node instanceof HTMLElement && !root.contains(node) && hosts.indexOf(node) < 0) {
            hosts.push(node);
          }
        });
      });
      return hosts;
    }

    function patchOutgoingMessageOffset(host) {
      if (!(host instanceof HTMLElement) || root.contains(host)) {
        return;
      }
      if (host.dataset.kt4SocialToolbarOutgoingOffsetPatched === 'true') {
        const expectedPaddingRight = Number.parseFloat(host.dataset.kt4SocialToolbarOutgoingOffsetPaddingRight || '0') || 0;
        const currentPaddingRight = Number.parseFloat(window.getComputedStyle(host).paddingRight || '0') || 0;
        if (expectedPaddingRight > 0 && currentPaddingRight < expectedPaddingRight - 1) {
          host.style.setProperty('padding-right', expectedPaddingRight + 'px', 'important');
        }
        return;
      }
      const currentPaddingRight = Number.parseFloat(window.getComputedStyle(host).paddingRight || '0') || 0;
      const targetPaddingRight = Math.max(Math.ceil(currentPaddingRight), outgoingMessagePaddingRight);
      host.dataset.kt4SocialToolbarPreviousOutgoingPaddingRight = host.style.getPropertyValue('padding-right') || '__empty__';
      host.dataset.kt4SocialToolbarPreviousOutgoingPaddingRightPriority = host.style.getPropertyPriority('padding-right') || '__empty__';
      host.dataset.kt4SocialToolbarOutgoingOffsetPaddingRight = String(targetPaddingRight);
      host.dataset.kt4SocialToolbarOutgoingOffsetPatched = 'true';
      host.style.setProperty('padding-right', targetPaddingRight + 'px', 'important');
    }

    function restoreOutgoingMessageOffset(host) {
      if (!(host instanceof HTMLElement) || host.dataset.kt4SocialToolbarOutgoingOffsetPatched !== 'true') {
        return;
      }
      const previousPaddingRight = host.dataset.kt4SocialToolbarPreviousOutgoingPaddingRight;
      const previousPaddingRightPriority = host.dataset.kt4SocialToolbarPreviousOutgoingPaddingRightPriority;
      if (previousPaddingRight && previousPaddingRight !== '__empty__') {
        host.style.setProperty(
          'padding-right',
          previousPaddingRight,
          previousPaddingRightPriority && previousPaddingRightPriority !== '__empty__' ? previousPaddingRightPriority : ''
        );
      } else {
        host.style.removeProperty('padding-right');
      }
      delete host.dataset.kt4SocialToolbarPreviousOutgoingPaddingRight;
      delete host.dataset.kt4SocialToolbarPreviousOutgoingPaddingRightPriority;
      delete host.dataset.kt4SocialToolbarOutgoingOffsetPaddingRight;
      delete host.dataset.kt4SocialToolbarOutgoingOffsetPatched;
    }

    function ensureOutgoingMessageOffset() {
      const nextHosts = resolveOutgoingMessageOffsetHosts();
      nextHosts.forEach(function(host) {
        patchOutgoingMessageOffset(host);
      });
      outgoingMessageOffsetHosts.forEach(function(host) {
        if (nextHosts.indexOf(host) < 0) {
          restoreOutgoingMessageOffset(host);
        }
      });
      outgoingMessageOffsetHosts = nextHosts;
    }

    function restoreOutgoingMessageOffsets() {
      outgoingMessageOffsetHosts.forEach(function(host) {
        restoreOutgoingMessageOffset(host);
      });
      outgoingMessageOffsetHosts = [];
    }

    function ensureToolbarLayoutOffsets() {
      ensureComposerOffset();
      ensurePreviewOffset();
      ensureOutgoingMessageOffset();
    }

    function ensureRootMounted() {
      const host = resolveToolbarHost();
      patchHostPosition(host);
      if (toolbarHost && toolbarHost !== host) {
        restoreHostPosition(toolbarHost);
      }
      toolbarHost = host;
      if (root.parentElement !== host) {
        host.appendChild(root);
      }
      ensureToolbarLayoutOffsets();
    }

    function createRoot() {
      const existing = document.getElementById(rootId);
      if (existing && existing.parentElement) {
        existing.parentElement.removeChild(existing);
      }
      const nextRoot = document.createElement('div');
      nextRoot.id = rootId;
      nextRoot.className = 'kt4-social-quick-toolbar-root';
      return nextRoot;
    }

    ensureStyle();

    const root = createRoot();
    let toolbarHost = null;
    let composerOffsetHost = null;
    let previewOffsetHosts = [];
    let outgoingMessageOffsetHosts = [];
    ensureRootMounted();

    const shell = document.createElement('div');
    shell.className = 'kt4-social-quick-toolbar';

    const rail = document.createElement('div');
    rail.className = 'kt4-social-quick-toolbar__rail';

    const quickButton = document.createElement('button');
    quickButton.type = 'button';
    quickButton.className = 'kt4-social-quick-toolbar__button';
    quickButton.title = '快捷话术';
    quickButton.setAttribute('aria-label', '快捷话术');
    quickButton.innerHTML = createIconMarkup();
    rail.appendChild(quickButton);

    const panel = document.createElement('section');
    panel.className = 'kt4-social-quick-toolbar__panel';
    panel.hidden = true;
    panel.setAttribute('aria-label', '快捷话术');

    const clearBeforeOption = document.createElement('div');
    clearBeforeOption.className = 'kt4-social-quick-toolbar__option';
    const clearBeforeCopy = document.createElement('div');
    clearBeforeCopy.className = 'kt4-social-quick-toolbar__option-copy';
    const clearBeforeTitle = document.createElement('div');
    clearBeforeTitle.className = 'kt4-social-quick-toolbar__option-title';
    clearBeforeTitle.textContent = '插入前清空输入框';
    const clearBeforeHint = document.createElement('div');
    clearBeforeHint.className = 'kt4-social-quick-toolbar__option-hint';
    clearBeforeHint.textContent = '开启后会替换当前已输入内容';
    clearBeforeCopy.appendChild(clearBeforeTitle);
    clearBeforeCopy.appendChild(clearBeforeHint);
    const clearBeforeSwitch = document.createElement('button');
    clearBeforeSwitch.type = 'button';
    clearBeforeSwitch.className = 'kt4-social-quick-toolbar__switch';
    clearBeforeSwitch.setAttribute('role', 'switch');
    clearBeforeSwitch.setAttribute('aria-label', '插入前清空输入框');
    clearBeforeOption.appendChild(clearBeforeCopy);
    clearBeforeOption.appendChild(clearBeforeSwitch);
    const head = document.createElement('div');
    head.className = 'kt4-social-quick-toolbar__panel-head';
    const title = document.createElement('h2');
    title.className = 'kt4-social-quick-toolbar__panel-title';
    title.textContent = '快捷话术';
    const subtitle = document.createElement('div');
    subtitle.className = 'kt4-social-quick-toolbar__panel-subtitle';
    subtitle.textContent = '选择后写入当前聊天输入框，不会自动发送';
    const search = document.createElement('input');
    search.className = 'kt4-social-quick-toolbar__search';
    search.type = 'search';
    search.placeholder = '搜索话术';
    search.autocomplete = 'off';
    head.appendChild(title);
    head.appendChild(subtitle);
    head.appendChild(search);
    head.appendChild(clearBeforeOption);

    const categories = document.createElement('div');
    categories.className = 'kt4-social-quick-toolbar__category-row';
    const body = document.createElement('div');
    body.className = 'kt4-social-quick-toolbar__body';
    const feedback = document.createElement('div');
    feedback.className = 'kt4-social-quick-toolbar__feedback';

    panel.appendChild(head);
    panel.appendChild(categories);
    panel.appendChild(body);
    panel.appendChild(feedback);
    shell.appendChild(rail);
    shell.appendChild(panel);
    root.appendChild(shell);

    const state = {
      open: false,
      loading: false,
      error: '',
      capability: null,
      categories: [],
      phrases: [],
      query: '',
      categoryId: '',
      loadSeq: 0,
      insertingId: '',
      clearComposerBeforeInsert: false,
      insertedTitle: ''
    };

    function renderCategories() {
      clearNode(categories);
      const allButton = document.createElement('button');
      allButton.type = 'button';
      allButton.className = 'kt4-social-quick-toolbar__category';
      allButton.dataset.active = state.categoryId ? 'false' : 'true';
      allButton.textContent = '全部';
      allButton.addEventListener('click', function() {
        if (!state.categoryId) {
          return;
        }
        state.categoryId = '';
        void loadPhrases();
      });
      categories.appendChild(allButton);

      state.categories.forEach(function(category) {
        if (!category || !category.id) {
          return;
        }
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'kt4-social-quick-toolbar__category';
        button.dataset.active = state.categoryId === category.id ? 'true' : 'false';
        button.title = category.name || '';
        button.textContent = category.name || '未命名';
        button.addEventListener('click', function() {
          state.categoryId = state.categoryId === category.id ? '' : category.id;
          void loadPhrases();
        });
        categories.appendChild(button);
      });
    }

    function renderPhrases() {
      clearNode(body);
      if (state.loading) {
        body.appendChild(createStateNode('正在加载快捷话术...', ''));
        return;
      }
      if (state.error) {
        body.appendChild(createStateNode(state.error, 'error'));
        return;
      }
      if (state.capability && state.capability.enabled === false) {
        body.appendChild(createStateNode('快捷话术能力未启用', 'error'));
        return;
      }
      if (!state.phrases.length) {
        body.appendChild(createStateNode('暂无可用快捷话术', ''));
        return;
      }
      state.phrases.forEach(function(phrase) {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'kt4-social-quick-toolbar__phrase';
        item.disabled = !!state.insertingId;
        item.title = phrase.content || phrase.title || '';

        const itemTitle = document.createElement('div');
        itemTitle.className = 'kt4-social-quick-toolbar__phrase-title';
        const name = document.createElement('span');
        name.className = 'kt4-social-quick-toolbar__phrase-name';
        name.textContent = phrase.title || '未命名话术';
        const category = document.createElement('span');
        category.className = 'kt4-social-quick-toolbar__phrase-category';
        category.textContent = phrase.categoryName || getCategoryName(phrase.categoryId);
        itemTitle.appendChild(name);
        itemTitle.appendChild(category);

        const content = document.createElement('div');
        content.className = 'kt4-social-quick-toolbar__phrase-content';
        content.textContent = phrase.content || '';
        item.appendChild(itemTitle);
        item.appendChild(content);
        item.addEventListener('click', function() {
          void insertPhrase(phrase);
        });
        body.appendChild(item);
      });
    }

    function render() {
      ensureRootMounted();
      applyTheme();
      panel.hidden = !state.open;
      quickButton.dataset.active = state.open ? 'true' : 'false';
      clearBeforeSwitch.dataset.checked = state.clearComposerBeforeInsert ? 'true' : 'false';
      clearBeforeSwitch.setAttribute('aria-checked', state.clearComposerBeforeInsert ? 'true' : 'false');
      renderCategories();
      renderPhrases();
      feedback.textContent = state.insertedTitle ? '已写入：' + state.insertedTitle : '';
    }

    async function loadPhrases() {
      const seq = ++state.loadSeq;
      state.loading = true;
      state.error = '';
      state.insertedTitle = '';
      render();
      try {
        if (typeof bridge.getQuickPhraseCapability !== 'function' || typeof bridge.listQuickPhrases !== 'function') {
          throw new Error('quick_phrase_runtime_bridge_unavailable');
        }
        const capability = await bridge.getQuickPhraseCapability({});
        let categoryResult = { items: [] };
        if (typeof bridge.listQuickPhraseCategories === 'function') {
          categoryResult = await bridge.listQuickPhraseCategories();
        }
        const phraseResult = await bridge.listQuickPhrases({
          q: state.query || undefined,
          categoryId: state.categoryId || undefined,
          status: 'enabled',
          platform: bridge.target.platform,
          limit: 80,
          offset: 0
        });
        if (seq !== state.loadSeq) {
          return;
        }
        state.capability = capability || null;
        state.categories = Array.isArray(categoryResult && categoryResult.items) ? categoryResult.items : [];
        state.phrases = Array.isArray(phraseResult && phraseResult.items) ? phraseResult.items : [];
        state.error = '';
      } catch (error) {
        if (seq !== state.loadSeq) {
          return;
        }
        state.error = normalizeError(error);
        state.phrases = [];
      } finally {
        if (seq === state.loadSeq) {
          state.loading = false;
          render();
        }
      }
    }

    async function insertPhrase(phrase) {
      if (!phrase || !phrase.id || !phrase.content) {
        return;
      }
      state.insertingId = phrase.id;
      state.insertedTitle = '';
      render();
      try {
        if (typeof bridge.injectComposerText !== 'function') {
          throw new Error('composer_injection_unavailable');
        }
        const result = await bridge.injectComposerText({
          text: phrase.content,
          replaceExisting: state.clearComposerBeforeInsert
        });
        if (!result || !result.ok) {
          throw new Error((result && result.error) || 'composer_not_ready');
        }
        if (typeof bridge.markQuickPhraseUsage === 'function') {
          try {
            await bridge.markQuickPhraseUsage({ phraseId: phrase.id });
          } catch (_usageError) {
            // Usage metrics should not block the actual text insertion flow.
          }
        }
        state.insertedTitle = phrase.title || '快捷话术';
        state.open = false;
      } catch (error) {
        state.error = normalizeError(error) || '写入失败，请先进入一个聊天';
      } finally {
        state.insertingId = '';
        render();
      }
    }

    let searchTimer = 0;
    const onSearchInput = function() {
      state.query = search.value.trim();
      if (searchTimer) {
        window.clearTimeout(searchTimer);
      }
      searchTimer = window.setTimeout(function() {
        void loadPhrases();
      }, 220);
    };
    const onQuickButtonClick = function() {
      state.open = !state.open;
      render();
      if (state.open && !state.loading && !state.phrases.length && !state.error) {
        void loadPhrases();
      }
      if (state.open) {
        window.setTimeout(function() {
          search.focus();
        }, 0);
      }
    };
    const isInsideToolbar = function(event) {
      if (!event) {
        return false;
      }
      if (typeof event.composedPath === 'function') {
        const path = event.composedPath();
        if (Array.isArray(path) && path.indexOf(root) >= 0) {
          return true;
        }
      }
      return event.target instanceof Node && root.contains(event.target);
    };
    const onDocumentPointerDown = function(event) {
      if (!state.open || isInsideToolbar(event)) {
        return;
      }
      state.open = false;
      render();
    };
    const onClearBeforeSwitchClick = function() {
      state.clearComposerBeforeInsert = !state.clearComposerBeforeInsert;
      state.insertedTitle = '';
      render();
    };
    const onThemeChange = function(event) {
      applyTheme(event && event.detail && event.detail.theme);
    };

    search.addEventListener('input', onSearchInput);
    quickButton.addEventListener('click', onQuickButtonClick);
    document.addEventListener('pointerdown', onDocumentPointerDown, true);
    clearBeforeSwitch.addEventListener('click', onClearBeforeSwitchClick);
    document.addEventListener('kt4-desktop-theme-change', onThemeChange);
    window.addEventListener('kt4-desktop-theme-change', onThemeChange);
    const hostObserver = new MutationObserver(function() {
      ensureRootMounted();
    });
    hostObserver.observe(document.body, {
      childList: true,
      subtree: true
    });
    const hostPollTimer = window.setInterval(ensureRootMounted, 1600);

    const previousThemeSetter = typeof window.__kt4SetDesktopTheme === 'function'
      ? window.__kt4SetDesktopTheme
      : null;
    window.__kt4SetDesktopTheme = function(theme) {
      if (previousThemeSetter && previousThemeSetter !== window.__kt4SetDesktopTheme) {
        try {
          previousThemeSetter(theme);
        } catch (_error) {
          // Ignore older injected theme setter failures and keep this toolbar in sync.
        }
      }
      return applyTheme(theme);
    };

    window[stateKey] = {
      destroy: function() {
        if (searchTimer) {
          window.clearTimeout(searchTimer);
        }
        window.clearInterval(hostPollTimer);
        hostObserver.disconnect();
        search.removeEventListener('input', onSearchInput);
        quickButton.removeEventListener('click', onQuickButtonClick);
        document.removeEventListener('pointerdown', onDocumentPointerDown, true);
        clearBeforeSwitch.removeEventListener('click', onClearBeforeSwitchClick);
        document.removeEventListener('kt4-desktop-theme-change', onThemeChange);
        window.removeEventListener('kt4-desktop-theme-change', onThemeChange);
        if (root.parentElement) {
          root.parentElement.removeChild(root);
        }
        restoreComposerOffset(composerOffsetHost);
        restorePreviewOffsets();
        restoreOutgoingMessageOffsets();
        restoreHostPosition(toolbarHost);
      }
    };

    render();
  }

  try {
    installKt4SocialQuickToolbar(bridge);
  } catch (error) {
    if (bridge && typeof bridge.log === 'function') {
      void bridge.log('warn', 'social quick toolbar injection failed', {
        error: error instanceof Error ? error.message : String(error)
      });
    }
  }
`;

export function buildSocialQuickToolbarInjectionScript() {
  return SOCIAL_QUICK_TOOLBAR_INJECTION_SCRIPT;
}
