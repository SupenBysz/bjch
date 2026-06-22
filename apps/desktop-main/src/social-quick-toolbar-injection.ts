const SOCIAL_QUICK_TOOLBAR_INJECTION_SCRIPT = String.raw`
  function installKt4SocialQuickToolbar(bridge) {
    if (!document || !document.body || !bridge || !bridge.target) {
      return;
    }

    const rootId = 'kt4-social-quick-toolbar-root';
    const styleId = 'kt4-social-quick-toolbar-style';
    const stateKey = '__kt4SocialQuickToolbar';
    const toolbarWidth = 48;
    const portraitPanelWidth = 420;
    const composerReserveWidth = toolbarWidth + 4;
    const outgoingMessagePaddingRight = 86;
    const featureConfig = window.__kt4SocialQuickToolbarFeatures || {};
    const enableQuickPhrase = featureConfig.quickPhrase !== false;
    const enablePortrait = featureConfig.portrait !== false;
    const enableWorkspaceZoom = featureConfig.workspaceZoom !== false && featureConfig.zoom !== false;
    const showRail = featureConfig.rail !== false || enableWorkspaceZoom;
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
        '.kt4-social-quick-toolbar-root[data-kt4-rail="false"]{width:0;}',
        'html.kt4-social-portrait-dock-active,html.kt4-social-portrait-dock-active body{overflow-x:hidden!important;}',
        'html.kt4-social-portrait-dock-active #app,html.kt4-social-portrait-dock-active #root{box-sizing:border-box!important;width:calc(100vw - var(--kt4-social-portrait-dock-reserve,420px))!important;max-width:calc(100vw - var(--kt4-social-portrait-dock-reserve,420px))!important;min-width:0!important;transition:width 180ms cubic-bezier(.2,.8,.2,1),max-width 180ms cubic-bezier(.2,.8,.2,1);}',
        '.kt4-social-quick-toolbar{position:relative;width:48px;height:100%;display:flex;flex-direction:column;align-items:stretch;pointer-events:none;}',
        '.kt4-social-quick-toolbar-root[data-kt4-rail="false"] .kt4-social-quick-toolbar{width:0;}',
        '.kt4-social-quick-toolbar__rail{width:48px;height:100%;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 2px 2px;background:#111;border-left:1px solid rgba(255,212,125,.16);box-shadow:-12px 0 30px rgba(0,0,0,.18);pointer-events:auto;}',
        '.kt4-social-quick-toolbar__button{width:42px;height:42px;box-sizing:border-box;padding:0;border:1px solid transparent;border-radius:4px;display:inline-flex;align-items:center;justify-content:center;color:rgba(255,255,255,.78);background:rgba(255,255,255,.03);cursor:pointer;transition:background 140ms ease,border-color 140ms ease,color 140ms ease,transform 140ms ease,opacity 140ms ease;}',
        '.kt4-social-quick-toolbar__button:hover:not(:disabled),.kt4-social-quick-toolbar__button:focus-visible{background:rgba(255,212,125,.12);border-color:rgba(255,212,125,.16);transform:translateY(-1px);outline:0;}',
        '.kt4-social-quick-toolbar__button[data-active="true"]{background:rgba(255,212,125,.12);border-color:rgba(255,212,125,.16);color:#ffd47d;}',
        '.kt4-social-quick-toolbar__button:disabled{opacity:.42;cursor:not-allowed;}',
        '.kt4-social-quick-toolbar__button svg{width:24px;height:24px;display:block;fill:currentColor;stroke:none;}',
        '.kt4-social-quick-toolbar__zoom{margin-top:auto;width:42px;display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 0 2px;}',
        '.kt4-social-quick-toolbar__zoom-button{width:42px;height:34px;}',
        '.kt4-social-quick-toolbar__zoom-button svg{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;}',
        '.kt4-social-quick-toolbar__panel{position:absolute;right:48px;top:0;bottom:0;width:min(342px,calc(100vw - 48px));height:100%;display:flex;flex-direction:column;box-sizing:border-box;pointer-events:auto;overflow:hidden;border-radius:0;color:#eef2f7;color-scheme:dark;background:linear-gradient(180deg,rgba(25,29,36,.96),rgba(12,14,18,.94));border-left:1px solid rgba(255,255,255,.13);box-shadow:-22px 0 48px rgba(0,0,0,.36);backdrop-filter:blur(18px);animation:kt4SocialQuickPanelIn 180ms cubic-bezier(.2,.8,.2,1);}',
        '.kt4-social-quick-toolbar-root[data-kt4-rail="false"] .kt4-social-quick-toolbar__panel{right:0;width:min(342px,100vw);}',
        '.kt4-social-quick-toolbar__panel[data-capture-hidden="true"]{visibility:hidden!important;pointer-events:none!important;}',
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
        '.kt4-social-quick-toolbar__panel--portrait{width:var(--kt4-social-portrait-panel-width,min(420px,calc(100vw - 48px)));}',
        '.kt4-social-quick-toolbar-root[data-kt4-rail="false"] .kt4-social-quick-toolbar__panel--portrait{width:var(--kt4-social-portrait-panel-width,min(420px,100vw));}',
        '.kt4-social-quick-toolbar__intent{width:100%;min-height:58px;box-sizing:border-box;margin-top:12px;border-radius:13px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.045);color:#fff;outline:0;padding:9px 11px;font:inherit;font-size:13px;line-height:1.45;resize:none;}',
        '.kt4-social-quick-toolbar__intent::placeholder{color:rgba(226,232,240,.48);}',
        '.kt4-social-quick-toolbar__intent:focus{border-color:rgba(213,168,79,.38);box-shadow:0 0 0 3px rgba(213,168,79,.11);}',
        '.kt4-social-quick-toolbar__preset-row{display:flex;gap:6px;overflow:auto;padding:9px 0 0;scrollbar-width:none;}',
        '.kt4-social-quick-toolbar__preset-row::-webkit-scrollbar{display:none;}',
        '.kt4-social-quick-toolbar__preset{height:27px;border:1px solid rgba(255,255,255,.11);border-radius:999px;background:rgba(255,255,255,.045);color:rgba(255,255,255,.76);padding:0 10px;font:inherit;font-size:12px;white-space:nowrap;cursor:pointer;}',
        '.kt4-social-quick-toolbar__preset:hover{background:rgba(213,168,79,.16);border-color:rgba(213,168,79,.34);color:#ffe7b0;}',
        '.kt4-social-quick-toolbar__generate-row{display:flex;align-items:center;gap:8px;margin-top:10px;}',
        '.kt4-social-quick-toolbar__segmented{display:flex;align-items:center;gap:4px;min-width:0;flex:1;border:1px solid rgba(255,255,255,.08);border-radius:11px;background:rgba(255,255,255,.035);padding:3px;}',
        '.kt4-social-quick-toolbar__segment{height:25px;min-width:0;flex:1;border:0;border-radius:8px;background:transparent;color:rgba(226,232,240,.66);font:inherit;font-size:11px;white-space:nowrap;cursor:pointer;}',
        '.kt4-social-quick-toolbar__segment[data-active="true"]{background:rgba(213,168,79,.2);color:#ffe7b0;}',
        '.kt4-social-quick-toolbar__primary{height:33px;flex:0 0 auto;border:1px solid rgba(213,168,79,.34);border-radius:11px;background:rgba(213,168,79,.2);color:#ffe7b0;font:inherit;font-size:12px;font-weight:700;padding:0 12px;cursor:pointer;}',
        '.kt4-social-quick-toolbar__primary:hover:not(:disabled),.kt4-social-quick-toolbar__primary:focus-visible{background:rgba(213,168,79,.28);outline:0;}',
        '.kt4-social-quick-toolbar__primary:disabled{opacity:.55;cursor:wait;}',
        '.kt4-social-quick-toolbar__tab-row{position:relative;display:flex;align-items:center;gap:6px;padding:10px 12px 8px;border-bottom:1px solid rgba(255,255,255,.08);}',
        '.kt4-social-quick-toolbar__tab-scroll{display:flex;align-items:center;gap:6px;min-width:0;flex:1;overflow:hidden;}',
        '.kt4-social-quick-toolbar__tab{height:29px;max-width:104px;border:1px solid rgba(255,255,255,.1);border-radius:999px;background:rgba(255,255,255,.04);color:rgba(226,232,240,.76);padding:0 10px;font:inherit;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;}',
        '.kt4-social-quick-toolbar__tab[data-active="true"]{background:rgba(213,168,79,.18);border-color:rgba(213,168,79,.34);color:#ffe7b0;}',
        '.kt4-social-quick-toolbar__tab[data-pinned="true"]::before{content:"";display:inline-block;width:5px;height:5px;margin-right:5px;border-radius:50%;background:#ffd47d;vertical-align:middle;}',
        '.kt4-social-quick-toolbar__more{width:31px;height:29px;border:1px solid rgba(255,255,255,.1);border-radius:9px;background:rgba(255,255,255,.04);color:rgba(226,232,240,.76);font:inherit;cursor:pointer;}',
        '.kt4-social-quick-toolbar__more-menu{position:absolute;right:10px;top:43px;z-index:2;min-width:176px;max-width:260px;max-height:260px;overflow:auto;border:1px solid rgba(255,255,255,.12);border-radius:12px;background:rgba(20,24,30,.98);box-shadow:0 18px 36px rgba(0,0,0,.34);padding:6px;}',
        '.kt4-social-quick-toolbar__more-menu[hidden]{display:none;}',
        '.kt4-social-quick-toolbar__more-item{width:100%;height:31px;border:0;border-radius:8px;background:transparent;color:rgba(226,232,240,.82);font:inherit;font-size:12px;text-align:left;padding:0 9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;}',
        '.kt4-social-quick-toolbar__more-item:hover,.kt4-social-quick-toolbar__more-item[data-active="true"]{background:rgba(213,168,79,.16);color:#ffe7b0;}',
        '.kt4-social-quick-toolbar__portrait-card{border:1px solid rgba(255,255,255,.08);border-radius:14px;background:rgba(255,255,255,.04);padding:12px;margin-bottom:10px;}',
        '.kt4-social-quick-toolbar__portrait-meta{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;}',
        '.kt4-social-quick-toolbar__portrait-title{min-width:0;font-size:14px;line-height:1.35;font-weight:760;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
        '.kt4-social-quick-toolbar__portrait-badge{flex:0 0 auto;border:1px solid rgba(213,168,79,.24);border-radius:999px;background:rgba(213,168,79,.12);color:#f3c86b;font-size:11px;line-height:1;padding:5px 8px;}',
        '.kt4-social-quick-toolbar__portrait-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;}',
        '.kt4-social-quick-toolbar__mini-action{height:28px;border:1px solid rgba(255,255,255,.1);border-radius:9px;background:rgba(255,255,255,.045);color:rgba(226,232,240,.78);font:inherit;font-size:12px;padding:0 9px;cursor:pointer;}',
        '.kt4-social-quick-toolbar__mini-action:hover:not(:disabled){background:rgba(255,255,255,.08);color:#fff;}',
        '.kt4-social-quick-toolbar__mini-action:disabled{opacity:.45;cursor:not-allowed;}',
        '.kt4-social-quick-toolbar__chart{width:100%;height:206px;display:block;overflow:visible;}',
        '.kt4-social-quick-toolbar__axis{stroke:rgba(226,232,240,.18);stroke-width:1;}',
        '.kt4-social-quick-toolbar__shape{fill:rgba(213,168,79,.22);stroke:#ffd47d;stroke-width:2;}',
        '.kt4-social-quick-toolbar__dot{fill:#ffd47d;}',
        '.kt4-social-quick-toolbar__chart-label{fill:rgba(226,232,240,.74);font-size:10px;font-weight:650;}',
        '.kt4-social-quick-toolbar__bar-row{display:grid;grid-template-columns:minmax(70px,94px) 1fr 34px;align-items:center;gap:8px;margin:9px 0;}',
        '.kt4-social-quick-toolbar__bar-label{font-size:12px;color:rgba(226,232,240,.78);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
        '.kt4-social-quick-toolbar__bar-track{height:9px;border-radius:999px;background:rgba(255,255,255,.08);overflow:hidden;}',
        '.kt4-social-quick-toolbar__bar-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#d5a84f,#ffd47d);}',
        '.kt4-social-quick-toolbar__bar-score{font-size:12px;color:#ffd47d;text-align:right;font-variant-numeric:tabular-nums;}',
        '.kt4-social-quick-toolbar__evaluation{font-size:13px;line-height:1.55;color:rgba(226,232,240,.76);}',
        '.kt4-social-quick-toolbar__section-title{font-size:12px;font-weight:760;color:rgba(255,255,255,.9);margin:12px 0 7px;}',
        '.kt4-social-quick-toolbar__missing{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;}',
        '.kt4-social-quick-toolbar__missing span{border:1px solid rgba(248,113,113,.18);border-radius:999px;background:rgba(248,113,113,.1);color:#fecaca;font-size:11px;padding:4px 7px;}',
        '.kt4-social-quick-toolbar__reply-group{border:1px solid rgba(255,255,255,.08);border-radius:13px;background:rgba(255,255,255,.035);padding:9px;margin-top:8px;}',
        '.kt4-social-quick-toolbar__reply-group-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:7px;}',
        '.kt4-social-quick-toolbar__reply-group-title{font-size:12px;font-weight:760;color:#fff;}',
        '.kt4-social-quick-toolbar__reply-group-desc{font-size:11px;color:rgba(226,232,240,.56);}',
        '.kt4-social-quick-toolbar__reply{display:block;width:100%;box-sizing:border-box;border:1px solid transparent;border-radius:10px;background:transparent;color:inherit;text-align:left;padding:8px;cursor:pointer;}',
        '.kt4-social-quick-toolbar__reply:hover{background:rgba(255,255,255,.055);border-color:rgba(255,255,255,.08);}',
        '.kt4-social-quick-toolbar__reply-title{font-size:12px;font-weight:720;color:#ffe7b0;margin-bottom:3px;}',
        '.kt4-social-quick-toolbar__reply-text{font-size:12px;line-height:1.45;color:rgba(226,232,240,.72);}',
        '.kt4-social-quick-toolbar__boundary{border:1px dashed rgba(248,113,113,.34);border-radius:14px;background:rgba(248,113,113,.08);padding:14px;font-size:13px;line-height:1.55;color:#fecaca;}',
        '.kt4-social-quick-toolbar__panel--support{width:min(430px,calc(100vw - 48px));}',
        '.kt4-social-quick-toolbar__support-tabs{display:flex;gap:6px;padding:10px 12px 8px;border-bottom:1px solid rgba(255,255,255,.08);}',
        '.kt4-social-quick-toolbar__support-tab{height:29px;border:1px solid rgba(255,255,255,.1);border-radius:999px;background:rgba(255,255,255,.04);color:rgba(226,232,240,.76);padding:0 11px;font:inherit;font-size:12px;cursor:pointer;}',
        '.kt4-social-quick-toolbar__support-tab[data-active="true"]{background:rgba(213,168,79,.18);border-color:rgba(213,168,79,.34);color:#ffe7b0;}',
        '.kt4-social-quick-toolbar__support-field{margin-bottom:10px;}',
        '.kt4-social-quick-toolbar__support-label{display:block;margin-bottom:5px;font-size:12px;font-weight:720;color:rgba(255,255,255,.86);}',
        '.kt4-social-quick-toolbar__support-input,.kt4-social-quick-toolbar__support-select,.kt4-social-quick-toolbar__support-textarea{width:100%;box-sizing:border-box;border-radius:12px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.045);color:#fff;outline:0;padding:9px 10px;font:inherit;font-size:13px;}',
        '.kt4-social-quick-toolbar__support-select{height:36px;}',
        '.kt4-social-quick-toolbar__support-textarea{min-height:108px;line-height:1.5;resize:vertical;}',
        '.kt4-social-quick-toolbar__support-input:focus,.kt4-social-quick-toolbar__support-select:focus,.kt4-social-quick-toolbar__support-textarea:focus{border-color:rgba(213,168,79,.38);box-shadow:0 0 0 3px rgba(213,168,79,.11);}',
        '.kt4-social-quick-toolbar__support-note{margin:8px 0 10px;border:1px solid rgba(255,255,255,.08);border-radius:12px;background:rgba(255,255,255,.04);padding:9px 10px;font-size:12px;line-height:1.45;color:rgba(226,232,240,.68);}',
        '.kt4-social-quick-toolbar__support-actions{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap;}',
        '.kt4-social-quick-toolbar__support-secondary{height:32px;border:1px solid rgba(255,255,255,.1);border-radius:10px;background:rgba(255,255,255,.045);color:rgba(226,232,240,.78);font:inherit;font-size:12px;padding:0 10px;cursor:pointer;}',
        '.kt4-social-quick-toolbar__support-secondary:hover:not(:disabled){background:rgba(255,255,255,.08);color:#fff;}',
        '.kt4-social-quick-toolbar__support-attachments{display:grid;gap:6px;margin:7px 0 10px;}',
        '.kt4-social-quick-toolbar__support-attachment{display:flex;align-items:center;justify-content:space-between;gap:8px;border:1px solid rgba(255,255,255,.08);border-radius:10px;background:rgba(255,255,255,.035);padding:7px 8px;font-size:12px;color:rgba(226,232,240,.78);}',
        '.kt4-social-quick-toolbar__support-attachment span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
        '.kt4-social-quick-toolbar__support-remove{width:24px;height:24px;border:0;border-radius:8px;background:transparent;color:rgba(226,232,240,.66);cursor:pointer;}',
        '.kt4-social-quick-toolbar__support-remove:hover{background:rgba(255,255,255,.08);color:#fff;}',
        '.kt4-social-quick-toolbar__support-ticket{width:100%;box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:10px;border:1px solid rgba(255,255,255,.08);border-radius:13px;background:rgba(255,255,255,.035);color:inherit;text-align:left;padding:10px;margin-bottom:8px;cursor:pointer;}',
        '.kt4-social-quick-toolbar__support-ticket:hover,.kt4-social-quick-toolbar__support-ticket[data-active="true"]{background:rgba(213,168,79,.12);border-color:rgba(213,168,79,.26);}',
        '.kt4-social-quick-toolbar__support-ticket-title{display:block;font-size:13px;font-weight:740;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
        '.kt4-social-quick-toolbar__support-ticket-meta{display:block;margin-top:3px;font-size:11px;color:rgba(226,232,240,.56);}',
        '.kt4-social-quick-toolbar__support-badge{flex:0 0 auto;border:1px solid rgba(213,168,79,.24);border-radius:999px;background:rgba(213,168,79,.12);color:#f3c86b;font-size:11px;line-height:1;padding:5px 8px;white-space:nowrap;}',
        '.kt4-social-quick-toolbar__support-detail{border:1px solid rgba(255,255,255,.08);border-radius:14px;background:rgba(255,255,255,.035);padding:10px;margin-top:10px;}',
        '.kt4-social-quick-toolbar__support-message{max-width:86%;border-radius:13px;padding:8px 10px;margin:7px 0;font-size:12px;line-height:1.5;background:rgba(255,255,255,.055);color:rgba(226,232,240,.8);}',
        '.kt4-social-quick-toolbar__support-message[data-sender="support"]{margin-left:auto;background:rgba(213,168,79,.16);color:#ffe7b0;}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__rail{background:rgba(255,252,247,.98);border-left-color:rgba(221,182,113,.24);box-shadow:-10px 0 28px rgba(151,115,62,.1);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__button{color:rgba(82,61,34,.8);background:rgba(212,154,61,.16);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__button:hover:not(:disabled),.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__button:focus-visible{background:rgba(212,154,61,.22);border-color:rgba(221,182,113,.24);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__button[data-active="true"]{background:rgba(212,154,61,.22);border-color:rgba(221,182,113,.24);color:#6f4614;}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__zoom-button:disabled{opacity:.38;}',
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
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__feedback{color:#047857;}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__intent{background:rgba(255,255,255,.72);border-color:rgba(15,23,42,.08);color:#111827;}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__intent::placeholder{color:rgba(71,85,105,.48);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__preset,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__segmented,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__tab,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__more,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__portrait-card,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__reply-group,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__mini-action,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__support-tab,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__support-secondary,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__support-ticket,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__support-detail,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__support-note,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__support-attachment{background:rgba(255,255,255,.72);border-color:rgba(15,23,42,.08);color:rgba(15,23,42,.76);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__preset:hover,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__tab[data-active="true"],.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__more-item:hover,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__more-item[data-active="true"]{background:rgba(184,135,33,.12);border-color:rgba(184,135,33,.28);color:#8a610f;}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__segment{color:rgba(51,65,85,.68);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__segment[data-active="true"],.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__primary{background:rgba(184,135,33,.14);border-color:rgba(184,135,33,.28);color:#8a610f;}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__more-menu{background:rgba(255,255,255,.98);border-color:rgba(15,23,42,.1);box-shadow:0 18px 36px rgba(31,41,55,.14);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__more-item{color:rgba(15,23,42,.76);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__portrait-title,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__reply-group-title,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__section-title,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__support-label,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__support-ticket-title{color:#0f172a;}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__evaluation,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__reply-text,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__reply-group-desc,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__support-note,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__support-ticket-meta,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__support-message{color:rgba(51,65,85,.7);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__support-input,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__support-select,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__support-textarea{background:rgba(255,255,255,.72);border-color:rgba(15,23,42,.08);color:#111827;}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__support-tab[data-active="true"],.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__support-ticket:hover,.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__support-ticket[data-active="true"]{background:rgba(184,135,33,.12);border-color:rgba(184,135,33,.28);color:#8a610f;}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__support-message[data-sender="support"]{background:rgba(184,135,33,.12);color:#8a610f;}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__axis{stroke:rgba(15,23,42,.14);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__chart-label{fill:rgba(15,23,42,.7);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__bar-track{background:rgba(15,23,42,.08);}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__boundary{background:rgba(239,68,68,.08);color:#991b1b;}',
        '.kt4-social-quick-toolbar-root[data-kt4-theme="light"] .kt4-social-quick-toolbar__missing span{color:#991b1b;background:rgba(239,68,68,.08);}'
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

    function createPortraitIconMarkup() {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4l8.4 4.8v9.6L12 21.6l-8.4-4.8V7.2L12 2.4zm0 2.5L6 8.3v6.9l6 3.4 6-3.4V8.3l-6-3.4zm0 1.9l4.4 7.7H7.6L12 6.8zm0 4.1l-1.4 2.4h2.8L12 10.9zM7.2 8.8l3.1 5.4H7.2V8.8zm9.6 0v5.4h-3.1l3.1-5.4z"></path></svg>';
    }

    function createSupportIconMarkup() {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6a7.7 7.7 0 0 0-7.7 7.7v2.1c0 1.3.5 2.6 1.3 3.7l-1 3.5 3.7-1a7.6 7.6 0 0 0 3.7 1 7.7 7.7 0 0 0 7.7-7.7v-1.6A7.7 7.7 0 0 0 12 2.6zm0 2.1a5.6 5.6 0 0 1 5.6 5.6v1.6a5.6 5.6 0 0 1-8.3 4.9l-.4-.2-1.4.4.4-1.3-.3-.4a5.6 5.6 0 0 1-1.2-3.4v-1.6A5.6 5.6 0 0 1 12 4.7zm-2.7 5.5h5.4v1.8H9.3v-1.8zm0 3.1h3.8v1.8H9.3v-1.8z"></path></svg>';
    }

    function createZoomInIconMarkup() {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="5.5"></circle><path d="M10.5 7.8v5.4M7.8 10.5h5.4M15 15l4.5 4.5"></path></svg>';
    }

    function createZoomResetIconMarkup() {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 9.5a7 7 0 1 1 1.7 7.1"></path><path d="M5.5 5.5v4h4"></path><path d="M12 8.5v7"></path></svg>';
    }

    function createZoomOutIconMarkup() {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="5.5"></circle><path d="M7.8 10.5h5.4M15 15l4.5 4.5"></path></svg>';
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
      if (message.indexOf('customer_insight') >= 0 || message.indexOf('customer portrait') >= 0) {
        if (message.indexOf('route_not_found') >= 0 || message.indexOf('invalid_response') >= 0) {
          return '客户画像服务未接入或网关响应异常';
        }
        if (message.indexOf('unreachable') >= 0 || message.indexOf('unavailable') >= 0) {
          return '客户画像服务暂不可用';
        }
        return '客户画像生成失败';
      }
      if (message.indexOf('unavailable') >= 0 || message.indexOf('degraded') >= 0) {
        return '快捷话术服务暂不可用';
      }
      return message;
    }

    function safeText(value, fallback) {
      const text = typeof value === 'string' ? value.trim() : '';
      return text || fallback || '';
    }

    function formatSupportStatusLabel(status) {
      switch (status) {
        case 'open':
          return '待处理';
        case 'processing':
          return '处理中';
        case 'waiting_user':
          return '待补充';
        case 'resolved':
          return '已解决';
        case 'closed':
          return '已关闭';
        default:
          return '未知';
      }
    }

    function formatSupportTypeLabel(type) {
      switch (type) {
        case 'bug':
          return 'Bug';
        case 'question':
          return '问题';
        case 'other':
          return '其他';
        default:
          return '建议';
      }
    }

    function formatFileSize(size) {
      const bytes = Number(size || 0);
      if (!Number.isFinite(bytes) || bytes <= 0) {
        return '';
      }
      if (bytes >= 1024 * 1024) {
        return (bytes / 1024 / 1024).toFixed(bytes >= 10 * 1024 * 1024 ? 0 : 1) + ' MB';
      }
      if (bytes >= 1024) {
        return Math.ceil(bytes / 1024) + ' KB';
      }
      return bytes + ' B';
    }

    function normalizeIntent(value) {
      return safeText(value, '').replace(/\s+/g, ' ').slice(0, 120);
    }

    function createId(prefix) {
      return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
    }

    function getPortraitStorageKey() {
      const target = bridge && bridge.target ? bridge.target : {};
      const platform = safeText(target.platform, 'unknown');
      const accountId = safeText(target.accountId, 'unknown-account');
      const viewId = safeText(target.viewId, 'default-view');
      return 'kt4:customer-portraits:v1:' + platform + ':' + accountId + ':' + viewId;
    }

    function readStoredPortraits() {
      try {
        const raw = window.localStorage ? window.localStorage.getItem(getPortraitStorageKey()) : '';
        if (!raw) {
          return [];
        }
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
      } catch (_error) {
        return [];
      }
    }

    function writeStoredPortraits(items) {
      try {
        if (window.localStorage) {
          window.localStorage.setItem(getPortraitStorageKey(), JSON.stringify(Array.isArray(items) ? items : []));
        }
      } catch (_error) {
        // Storage failures should not block the in-page interaction.
      }
    }

    function isPortraitIntentOutOfScope(intent) {
      const text = normalizeIntent(intent);
      if (!text) {
        return false;
      }
      return /陪我|聊天|闲聊|讲个笑话|笑话|写首诗|作诗|你是谁|你叫什么|心情|安慰我|天气|新闻|股票|代码|翻译这段|总结我自己/.test(text);
    }

    function collectVisibleMessageSamples() {
      const selectors = [
        '#main .message-in',
        '#main .message-out',
        '#main [class*="message-in"]',
        '#main [class*="message-out"]',
        '.message-list-item',
        '.Message',
        '[data-message-id]',
        '[role="row"]'
      ];
      const seen = new Set();
      const samples = [];
      selectors.forEach(function(selector) {
        Array.from(document.querySelectorAll(selector)).forEach(function(node) {
          if (!(node instanceof HTMLElement) || samples.length >= 80) {
            return;
          }
          const text = safeText(node.innerText || node.textContent || '', '').replace(/\s+/g, ' ');
          if (text.length < 2 || seen.has(text)) {
            return;
          }
          seen.add(text);
          const messageId = safeText(
            node.getAttribute('data-message-id') || (node.dataset && node.dataset.messageId) || node.id,
            ''
          );
          const clientMessageId = safeText(
            node.getAttribute('data-client-message-id') || (node.dataset && node.dataset.clientMessageId),
            ''
          );
          const occurredAt = safeText(
            node.getAttribute('data-sent-at') ||
              node.getAttribute('datetime') ||
              (node.dataset && (node.dataset.sentAt || node.dataset.occurredAt || node.dataset.timestamp)),
            ''
          );
          samples.push({
            messageId: messageId || undefined,
            clientMessageId: clientMessageId || undefined,
            text: text.slice(0, 240),
            direction: node.matches('.message-out,[class*="message-out"],.own,[data-message-out="true"]') ? 'business' : 'customer',
            occurredAt: occurredAt || undefined
          });
        });
      });
      return samples;
    }

    function readRuntimeDatasetValue(keys) {
      const candidates = [
        document.querySelector('[data-role="conversation"]'),
        document.querySelector('[data-conversation-id]'),
        document.querySelector('[data-chat-id]'),
        document.querySelector('[data-peer-id]'),
        document.querySelector('[data-contact-id]')
      ].filter(Boolean);
      for (let i = 0; i < candidates.length; i += 1) {
        const node = candidates[i];
        if (!(node instanceof HTMLElement) || !node.dataset) {
          continue;
        }
        for (let k = 0; k < keys.length; k += 1) {
          const value = safeText(node.dataset[keys[k]], '');
          if (value) {
            return value;
          }
        }
      }
      return '';
    }

    function resolveCustomerPortraitTarget() {
      const locationKey = safeText(
        [window.location.pathname, window.location.search, window.location.hash].filter(Boolean).join(''),
        ''
      );
      const conversationId =
        readRuntimeDatasetValue(['conversationId', 'chatId', 'peerId']) ||
        locationKey ||
        safeText(bridge.target && bridge.target.viewId, '');
      const targetUid =
        readRuntimeDatasetValue(['contactId', 'targetUid', 'chatId', 'peerId']) ||
        '';
      return {
        conversationId: conversationId || undefined,
        contactId: targetUid || undefined,
        targetUid: targetUid || undefined
      };
    }

    function buildCustomerPortraitMessageWindow() {
      return collectVisibleMessageSamples().slice(-40).map(function(sample, index) {
        const fallbackId = 'visible-' + (index + 1);
        return {
          messageId: sample.messageId || undefined,
          clientMessageId: sample.clientMessageId || sample.messageId || fallbackId,
          direction: sample.direction === 'business' ? 'business' : 'customer',
          text: sample.text,
          occurredAt: sample.occurredAt || undefined
        };
      });
    }

    function normalizeRemotePortraitTab(tab) {
      if (!tab || typeof tab !== 'object') {
        return null;
      }
      const id = safeText(tab.id || tab.serverPortraitId, createId('portrait'));
      const mode = tab.mode === 'boundary' || tab.mode === 'out_of_scope' ? 'boundary' : (tab.mode || 'chart');
      return Object.assign({}, tab, {
        id: id,
        mode: mode,
        status: tab.status === 'pinned' ? 'pinned' : 'temporary',
        result: tab.result && typeof tab.result === 'object' ? tab.result : {},
        title: safeText(tab.title, mode === 'data_collection' ? '画像信息不足' : '客户画像')
      });
    }

    function mergeRemotePortraitTabs(remoteTabs) {
      const normalized = (Array.isArray(remoteTabs) ? remoteTabs : [])
        .map(normalizeRemotePortraitTab)
        .filter(Boolean);
      if (!normalized.length) {
        return false;
      }
      const remoteKeys = new Set(normalized.map(function(tab) {
        return tab.serverPortraitId || tab.id;
      }));
      portraitState.tabs = normalized.concat(portraitState.tabs.filter(function(tab) {
        const key = tab && (tab.serverPortraitId || tab.id);
        return key && !remoteKeys.has(key);
      }));
      const active = portraitState.tabs.find(function(tab) {
        return tab && tab.status === 'pinned';
      }) || portraitState.tabs[0];
      portraitState.activeId = active ? active.id : '';
      savePortraitTabs();
      return true;
    }

    function resolvePortraitTitle(intent, mode) {
      const text = normalizeIntent(intent);
      if (/价格|预算|贵|便宜|折扣/.test(text)) {
        return mode === 'data_collection' ? '价格敏感信息不足' : '价格敏感分析';
      }
      if (/风险|投诉|流失|不回复|异议|顾虑/.test(text)) {
        return mode === 'data_collection' ? '风险判断信息不足' : '沟通风险画像';
      }
      if (/跟进|回复|下一步|话术|推进/.test(text)) {
        return mode === 'data_collection' ? '跟进策略信息不足' : '跟进策略画像';
      }
      if (/需求|关心|关注|想要/.test(text)) {
        return mode === 'data_collection' ? '需求判断信息不足' : '需求画像';
      }
      return mode === 'data_collection' ? '画像信息不足' : '成交判断画像';
    }

    const signalDefinitions = [
      {
        key: 'price',
        label: '价格/预算',
        missing: '预算范围',
        patterns: [/价格|报价|多少钱|贵|便宜|优惠|折扣|预算|套餐|费用|成本|price|budget|cost/i]
      },
      {
        key: 'need',
        label: '需求场景',
        missing: '使用场景',
        patterns: [/需要|需求|想要|希望|目标|场景|用来|解决|痛点|问题|效率|转化|效果|need|want|goal/i]
      },
      {
        key: 'concern',
        label: '主要顾虑',
        missing: '主要顾虑',
        patterns: [/担心|顾虑|怕|不确定|风险|问题|效果|售后|交付|周期|太久|麻烦|考虑|再看看|比较|concern|worry/i]
      },
      {
        key: 'timeline',
        label: '时间节点',
        missing: '决策时间',
        patterns: [/今天|明天|这周|本周|下周|月底|尽快|马上|什么时候|时间|周期|上线|开始|today|tomorrow|week|month/i]
      },
      {
        key: 'decision',
        label: '决策链路',
        missing: '决策角色',
        patterns: [/老板|领导|同事|团队|内部|确认|决定|审批|采购|付款|合同|决策|review|approve/i]
      },
      {
        key: 'positive',
        label: '正向兴趣',
        missing: '明确兴趣',
        patterns: [/可以|有兴趣|不错|需要|想试|试用|了解|发我|看看|合适|确认|ok|yes|interested/i]
      },
      {
        key: 'trust',
        label: '信任证据',
        missing: '信任证据',
        patterns: [/案例|证明|客户|资质|安全|可靠|品牌|官网|合同|发票|case|proof|safe/i]
      },
      {
        key: 'negative',
        label: '负向信号',
        missing: '负向信号',
        patterns: [/太贵|算了|不用|不要|没兴趣|暂时|以后|不需要|麻烦|投诉|生气|no|later/i]
      }
    ];

    function clampScore(value) {
      return Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
    }

    function compactSnippet(text, fallback) {
      const cleaned = safeText(text, fallback || '').replace(/\\s+/g, ' ').trim();
      if (cleaned.length <= 64) {
        return cleaned;
      }
      return cleaned.slice(0, 64) + '...';
    }

    function hasAnySignal(text, patterns) {
      return patterns.some(function(pattern) {
        return pattern.test(text);
      });
    }

    function uniqueTexts(items) {
      const seen = new Set();
      const result = [];
      items.forEach(function(item) {
        const text = compactSnippet(item, '');
        if (!text || seen.has(text)) {
          return;
        }
        seen.add(text);
        result.push(text);
      });
      return result;
    }

    function analyzePortraitSignals(samples) {
      const customerSamples = samples.filter(function(sample) {
        return sample && sample.direction !== 'business';
      });
      const businessSamples = samples.filter(function(sample) {
        return sample && sample.direction === 'business';
      });
      const scopedSamples = customerSamples.length ? customerSamples : samples;
      const signals = {};
      signalDefinitions.forEach(function(definition) {
        signals[definition.key] = [];
      });
      scopedSamples.forEach(function(sample) {
        const text = compactSnippet(sample && sample.text, '');
        if (!text) {
          return;
        }
        signalDefinitions.forEach(function(definition) {
          if (hasAnySignal(text, definition.patterns)) {
            signals[definition.key].push(text);
          }
        });
      });
      const evidence = uniqueTexts(
        signals.price
          .concat(signals.need)
          .concat(signals.concern)
          .concat(signals.timeline)
          .concat(signals.decision)
          .concat(signals.positive)
      );
      const fallbackEvidence = scopedSamples.slice(-3).map(function(sample) {
        return sample && sample.text;
      });
      const coreKeys = ['price', 'need', 'concern', 'timeline', 'decision'];
      return {
        samples: samples,
        customerSamples: customerSamples,
        businessSamples: businessSamples,
        signals: signals,
        evidence: evidence.length ? evidence.slice(0, 6) : uniqueTexts(fallbackEvidence).slice(0, 3),
        missingSignals: signalDefinitions
          .filter(function(definition) {
            return coreKeys.indexOf(definition.key) >= 0 && !signals[definition.key].length;
          })
          .map(function(definition) {
            return definition.missing;
          })
      };
    }

    function firstSignal(analysis, keys) {
      for (let index = 0; index < keys.length; index += 1) {
        const matches = analysis.signals[keys[index]] || [];
        if (matches.length) {
          return matches[0];
        }
      }
      return '';
    }

    function signalCount(analysis, keys) {
      return keys.reduce(function(total, key) {
        return total + ((analysis.signals[key] || []).length);
      }, 0);
    }

    function scoreFromSignals(analysis, keys, base, perSignal, cap) {
      const count = signalCount(analysis, keys);
      const activityBoost = Math.min(8, Math.floor((analysis.customerSamples.length || analysis.samples.length) / 8));
      return clampScore(base + Math.min(cap || 34, count * perSignal) + activityBoost);
    }

    function reasonFromSignals(analysis, keys, fallback) {
      const text = firstSignal(analysis, keys);
      if (text) {
        return '依据客户消息：“' + compactSnippet(text, '') + '”';
      }
      return fallback;
    }

    function selectEvidenceForIntent(intent, analysis) {
      const text = normalizeIntent(intent);
      let keys = ['positive', 'need', 'price', 'concern', 'timeline', 'decision'];
      if (/价格|预算|贵|便宜|折扣/.test(text)) {
        keys = ['price', 'negative', 'concern', 'timeline', 'decision', 'positive'];
      } else if (/风险|投诉|流失|不回复|异议|顾虑/.test(text)) {
        keys = ['concern', 'negative', 'price', 'timeline', 'decision', 'positive'];
      } else if (/跟进|回复|下一步|话术|推进/.test(text)) {
        keys = ['timeline', 'decision', 'positive', 'need', 'concern', 'price'];
      } else if (/需求|关心|关注|想要/.test(text)) {
        keys = ['need', 'concern', 'price', 'timeline', 'decision', 'positive'];
      }
      const evidence = [];
      keys.forEach(function(key) {
        (analysis.signals[key] || []).forEach(function(item) {
          evidence.push(item);
        });
      });
      const selected = uniqueTexts(evidence);
      return selected.length ? selected : analysis.evidence;
    }

    function buildGroundedEvaluation(intent, analysis, dataCollection) {
      const evidence = selectEvidenceForIntent(intent, analysis).slice(0, 3);
      const missing = analysis.missingSignals.slice(0, 3);
      const intentText = normalizeIntent(intent) || '客户画像';
      const evidenceText = evidence.length
        ? '客户聊天里的可用线索是：“' + evidence.join('”；“') + '”。'
        : '当前可见消息里客户直接表达较少。';
      if (dataCollection) {
        const missingText = missing.length ? '还缺少' + missing.join('、') + '等关键信息' : '还需要更多连续对话';
        return evidenceText + missingText + '，暂不建议直接下结论，先用引导话术补齐信息。';
      }
      const concern = firstSignal(analysis, ['concern', 'negative']);
      const positive = firstSignal(analysis, ['positive', 'need']);
      const timeline = firstSignal(analysis, ['timeline', 'decision']);
      const conclusionParts = [];
      if (positive) {
        conclusionParts.push('存在可继续推进的兴趣点');
      }
      if (concern) {
        conclusionParts.push('同时有需要拆解的顾虑');
      }
      if (timeline) {
        conclusionParts.push('已经出现时间或决策链路信号');
      }
      if (!conclusionParts.length) {
        conclusionParts.push('适合先继续确认需求和决策条件');
      }
      return '围绕“' + intentText + '”，' + evidenceText + '当前判断：' + conclusionParts.join('，') + '。下一步应围绕这些已出现的客户表达继续追问，避免脱离聊天内容直接推方案。';
    }

    function buildPortraitMetrics(intent, chartType, analysis) {
      const text = normalizeIntent(intent);
      if (/价格|预算|贵|便宜|折扣/.test(text)) {
        return [
          ['price_sensitivity', '价格敏感', scoreFromSignals(analysis, ['price', 'negative'], 42, 18, 42), reasonFromSignals(analysis, ['price', 'negative'], '当前客户消息里没有明确价格或预算表达。')],
          ['value_awareness', '价值关注', scoreFromSignals(analysis, ['need', 'positive', 'trust'], 36, 12, 38), reasonFromSignals(analysis, ['need', 'positive', 'trust'], '当前客户还没有明确说明为什么需要该方案。')],
          ['decision_pressure', '决策压力', scoreFromSignals(analysis, ['timeline', 'decision'], 32, 16, 42), reasonFromSignals(analysis, ['timeline', 'decision'], '当前聊天缺少时间节点或内部确认信息。')],
          ['trust', '信任基础', scoreFromSignals(analysis, ['trust', 'positive'], 40, 13, 36), reasonFromSignals(analysis, ['trust', 'positive'], '当前聊天缺少案例、资质或明确认可类信号。')]
        ];
      }
      if (/风险|投诉|流失|不回复|异议|顾虑/.test(text)) {
        return [
          ['negative_signal', '负向信号', scoreFromSignals(analysis, ['negative', 'concern'], 28, 18, 48), reasonFromSignals(analysis, ['negative', 'concern'], '当前客户消息里没有明显负向表达。')],
          ['objection_density', '异议密度', scoreFromSignals(analysis, ['concern', 'price'], 34, 15, 46), reasonFromSignals(analysis, ['concern', 'price'], '当前聊天还没出现具体异议点。')],
          ['response_resistance', '回复阻力', scoreFromSignals(analysis, ['negative'], 30, 14, 38), reasonFromSignals(analysis, ['negative'], '当前没有看到拒绝、拖延或抗拒类表述。')],
          ['repair_opportunity', '补救机会', scoreFromSignals(analysis, ['positive', 'need', 'trust'], 48, 12, 36), reasonFromSignals(analysis, ['positive', 'need', 'trust'], '当前可继续推进的正向信号不够明确。')]
        ];
      }
      if (/跟进|回复|下一步|话术|推进/.test(text)) {
        return [
          ['followup_clarity', '跟进清晰度', scoreFromSignals(analysis, ['need', 'timeline', 'decision'], 38, 14, 42), reasonFromSignals(analysis, ['need', 'timeline', 'decision'], '当前还缺少明确的下一步目标。')],
          ['tone_match', '语气匹配', scoreFromSignals(analysis, ['concern', 'positive'], 46, 10, 32), reasonFromSignals(analysis, ['concern', 'positive'], '当前客户语气信号有限，建议先用温和确认。')],
          ['timing', '时机成熟', scoreFromSignals(analysis, ['timeline', 'positive'], 34, 15, 42), reasonFromSignals(analysis, ['timeline', 'positive'], '当前没有明确时间窗口。')],
          ['conversion_push', '推进空间', scoreFromSignals(analysis, ['positive', 'decision', 'need'], 42, 13, 40), reasonFromSignals(analysis, ['positive', 'decision', 'need'], '当前成交推进证据不足。')]
        ];
      }
      if (/需求|关心|关注|想要/.test(text)) {
        return [
          ['need_clarity', '需求清晰', scoreFromSignals(analysis, ['need'], 36, 18, 46), reasonFromSignals(analysis, ['need'], '当前客户还没有清楚描述使用场景。')],
          ['pain_intensity', '痛点强度', scoreFromSignals(analysis, ['concern', 'need'], 38, 14, 44), reasonFromSignals(analysis, ['concern', 'need'], '当前还缺少明确痛点或问题描述。')],
          ['information_gap', '信息缺口', clampScore(84 - (5 - Math.min(5, analysis.missingSignals.length)) * 12), analysis.missingSignals.length ? '缺少：' + analysis.missingSignals.join('、') : '关键判断信息已经较完整。'],
          ['fit', '方案匹配', scoreFromSignals(analysis, ['need', 'positive', 'trust'], 40, 13, 40), reasonFromSignals(analysis, ['need', 'positive', 'trust'], '当前缺少足够信息判断方案匹配度。')]
        ];
      }
      return [
        ['purchase_intent', '成交意向', scoreFromSignals(analysis, ['positive', 'need', 'timeline'], 40, 13, 42), reasonFromSignals(analysis, ['positive', 'need', 'timeline'], '当前客户兴趣表达还不明确。')],
        ['activity', '互动活跃', clampScore(34 + Math.min(42, analysis.customerSamples.length * 5) + Math.min(12, analysis.businessSamples.length * 2)), '当前可见对话中客户消息 ' + analysis.customerSamples.length + ' 条，我方消息 ' + analysis.businessSamples.length + ' 条。'],
        ['trust', '信任基础', scoreFromSignals(analysis, ['trust', 'positive'], 38, 14, 38), reasonFromSignals(analysis, ['trust', 'positive'], '当前缺少客户认可、案例或信任类表达。')],
        ['decision_readiness', '决策成熟', scoreFromSignals(analysis, ['timeline', 'decision'], 32, 16, 44), reasonFromSignals(analysis, ['timeline', 'decision'], '当前缺少决策人、时间或付款确认信息。')],
        ['risk', '沟通风险', scoreFromSignals(analysis, ['concern', 'negative'], 24, 14, 46), reasonFromSignals(analysis, ['concern', 'negative'], '当前没有明显拒绝或强顾虑信号。')]
      ];
    }

    function buildQuickReplyGroups(intent, dataCollection, analysis) {
      const topic = normalizeIntent(intent) || '客户情况';
      const strongest = firstSignal(analysis, ['price', 'need', 'concern', 'timeline', 'decision', 'positive']);
      const price = firstSignal(analysis, ['price']);
      const concern = firstSignal(analysis, ['concern', 'negative']);
      const need = firstSignal(analysis, ['need', 'positive']);
      const timeline = firstSignal(analysis, ['timeline', 'decision']);
      const focus = compactSnippet(strongest || topic, topic);
      const missing = analysis.missingSignals[0] || '关键信息';
      if (dataCollection) {
        return [
          {
            style: 'friendly',
            label: '友好型',
            description: '适合关系较弱或刚开始沟通',
            replies: [
              {
                title: '轻量确认需求',
                goal: '补充客户关注点',
                tone: '轻松自然',
                text: strongest
                  ? '您刚才提到“' + focus + '”，我想顺着这个点简单确认下，您现在最想优先解决的是哪一块？'
                  : '我先简单了解下，您现在最想优先解决的是哪一块？我好按您的实际情况给建议。'
              }
            ]
          },
          {
            style: 'gentle',
            label: '温和型',
            description: '适合客户有兴趣但信息不完整',
            replies: [
              {
                title: '确认使用场景',
                goal: '补齐场景信息',
                tone: '温和专业',
                text: '为了避免判断偏差，我想再确认一下' + missing + '。结合您刚才说的内容，我再给您更贴合的建议。'
              }
            ]
          },
          {
            style: 'aggressive',
            label: '推进型',
            description: '适合客户已有明确兴趣',
            replies: [
              {
                title: '推进下一步',
                goal: '确认预算和时间',
                tone: '直接推进',
                text: '如果这个方向您确实要推进，我建议我们直接把' + missing + '确认清楚，我就能按您的情况整理下一步方案。'
              }
            ]
          }
        ];
      }
      return [
        {
          style: 'professional',
          label: '专业型',
          description: '适合理性推进',
          replies: [
            {
              title: '基于画像推进',
              goal: '承接分析结论',
              tone: '专业可信',
              text: strongest
                ? '结合您刚才提到的“' + focus + '”，我建议先按“' + topic + '”这个方向确认目标，再给您匹配更合适的方案。'
                : '结合我们刚才聊到的信息，我建议先按“' + topic + '”这个方向确认目标，再给您匹配更合适的方案。'
            }
          ]
        },
        {
          style: 'gentle',
          label: '温和型',
          description: '适合继续补充信息',
          replies: [
            {
              title: '自然追问',
              goal: '补齐关键判断',
              tone: '自然温和',
              text: concern
                ? '我理解您提到的“' + compactSnippet(concern, '') + '”。为了让建议更贴近实际，您方便说下这个顾虑主要卡在哪一步吗？'
                : '为了让建议更贴近实际，您方便说下现在最优先想改善的一个点是什么吗？'
            }
          ]
        },
        {
          style: 'direct',
          label: '直接型',
          description: '适合客户意向较明确',
          replies: [
            {
              title: '确认下一步',
              goal: '推动决策',
              tone: '明确直接',
              text: timeline
                ? '您刚才提到“' + compactSnippet(timeline, '') + '”，那我建议我们直接确认预算范围和启动安排，我可以马上给您整理对应方案。'
                : price
                  ? '关于您刚才提到的“' + compactSnippet(price, '') + '”，我可以直接按预算范围给您拆一版可落地方案。'
                  : need
                    ? '如果“' + compactSnippet(need, '') + '”是当前重点，我建议我们直接确认预算和启动时间，我可以马上整理方案。'
                    : '如果这个方向符合您的需求，我建议我们直接确认预算范围和启动时间，我可以马上给您整理对应方案。'
            }
          ]
        }
      ];
    }

    function buildLocalPortrait(intent, chartPreference) {
      const normalizedIntent = normalizeIntent(intent) || '综合客户画像和下一步跟进建议';
      const samples = collectVisibleMessageSamples();
      const analysis = analyzePortraitSignals(samples);
      const hasEnoughSignals = samples.length >= 5 && signalCount(analysis, ['price', 'need', 'concern', 'timeline', 'decision', 'positive']) >= 2;
      const now = new Date().toISOString();
      if (!hasEnoughSignals) {
        return {
          id: createId('portrait'),
          title: resolvePortraitTitle(normalizedIntent, 'data_collection'),
          userIntent: normalizedIntent,
          status: 'temporary',
          mode: 'data_collection',
          result: {
            completeness: Math.max(22, Math.min(58, samples.length * 8 + 18)),
            evaluation: buildGroundedEvaluation(normalizedIntent, analysis, true),
            missingSignals: analysis.missingSignals.length ? analysis.missingSignals : ['预算范围', '使用场景', '决策时间', '主要顾虑'],
            quickReplyGroups: buildQuickReplyGroups(normalizedIntent, true, analysis)
          },
          messageRange: { messageCount: samples.length },
          generatedAt: now,
          updatedAt: now
        };
      }
      const chartType = chartPreference === 'radar' || chartPreference === 'horizontal_bar'
        ? chartPreference
        : (/排序|优先|价格|风险|强弱/.test(normalizedIntent) ? 'horizontal_bar' : 'radar');
      const metrics = buildPortraitMetrics(normalizedIntent, chartType, analysis).map(function(item) {
        return {
          key: item[0],
          label: item[1],
          score: Math.max(0, Math.min(100, item[2])),
          maxScore: 100,
          reason: item[3]
        };
      });
      return {
        id: createId('portrait'),
        title: resolvePortraitTitle(normalizedIntent, 'chart'),
        userIntent: normalizedIntent,
        status: 'temporary',
        mode: 'chart',
        chartType: chartType,
        result: {
          confidence: Math.max(62, Math.min(88, 60 + Math.floor(samples.length / 3))),
          metrics: metrics,
          evaluation: buildGroundedEvaluation(normalizedIntent, analysis, false),
          quickReplyGroups: buildQuickReplyGroups(normalizedIntent, false, analysis),
          evidence: selectEvidenceForIntent(normalizedIntent, analysis)
        },
        messageRange: { messageCount: samples.length },
        generatedAt: now,
        updatedAt: now
      };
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

    function applyPortraitDockReserve() {
      const offset = showRail ? toolbarWidth : 0;
      const availableWidth = Math.max(0, window.innerWidth - offset);
      const panelWidth = Math.min(portraitPanelWidth, availableWidth);
      const reserveWidth = Math.min(window.innerWidth, panelWidth + offset);
      const targets = [document.documentElement, document.body].filter(Boolean);
      root.dataset.kt4PortraitOpen = 'true';
      root.style.setProperty('--kt4-social-portrait-panel-width', panelWidth + 'px');
      root.style.setProperty('--kt4-social-portrait-dock-reserve', reserveWidth + 'px');
      targets.forEach(function(target) {
        target.classList.add('kt4-social-portrait-dock-active');
        target.style.setProperty('--kt4-social-portrait-panel-width', panelWidth + 'px');
        target.style.setProperty('--kt4-social-portrait-dock-reserve', reserveWidth + 'px');
      });
    }

    function clearPortraitDockReserve() {
      const targets = [document.documentElement, document.body].filter(Boolean);
      delete root.dataset.kt4PortraitOpen;
      root.style.removeProperty('--kt4-social-portrait-panel-width');
      root.style.removeProperty('--kt4-social-portrait-dock-reserve');
      targets.forEach(function(target) {
        target.classList.remove('kt4-social-portrait-dock-active');
        target.style.removeProperty('--kt4-social-portrait-panel-width');
        target.style.removeProperty('--kt4-social-portrait-dock-reserve');
      });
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
      nextRoot.dataset.kt4Rail = showRail ? 'true' : 'false';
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
    if (enableQuickPhrase) {
      rail.appendChild(quickButton);
    }

    const portraitButton = document.createElement('button');
    portraitButton.type = 'button';
    portraitButton.className = 'kt4-social-quick-toolbar__button';
    portraitButton.title = '客户画像';
    portraitButton.setAttribute('aria-label', '客户画像');
    portraitButton.innerHTML = createPortraitIconMarkup();
    if (enablePortrait) {
      rail.appendChild(portraitButton);
    }

    const zoomControls = document.createElement('div');
    zoomControls.className = 'kt4-social-quick-toolbar__zoom';
    const zoomInButton = document.createElement('button');
    zoomInButton.type = 'button';
    zoomInButton.className = 'kt4-social-quick-toolbar__button kt4-social-quick-toolbar__zoom-button';
    zoomInButton.title = '放大';
    zoomInButton.setAttribute('aria-label', '放大工作区');
    zoomInButton.innerHTML = createZoomInIconMarkup();
    const zoomResetButton = document.createElement('button');
    zoomResetButton.type = 'button';
    zoomResetButton.className = 'kt4-social-quick-toolbar__button kt4-social-quick-toolbar__zoom-button';
    zoomResetButton.title = '重置缩放';
    zoomResetButton.setAttribute('aria-label', '重置工作区缩放');
    zoomResetButton.innerHTML = createZoomResetIconMarkup();
    const zoomOutButton = document.createElement('button');
    zoomOutButton.type = 'button';
    zoomOutButton.className = 'kt4-social-quick-toolbar__button kt4-social-quick-toolbar__zoom-button';
    zoomOutButton.title = '缩小';
    zoomOutButton.setAttribute('aria-label', '缩小工作区');
    zoomOutButton.innerHTML = createZoomOutIconMarkup();
    zoomControls.appendChild(zoomInButton);
    zoomControls.appendChild(zoomResetButton);
    zoomControls.appendChild(zoomOutButton);
    if (enableWorkspaceZoom) {
      rail.appendChild(zoomControls);
    }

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

    const portraitPanel = document.createElement('section');
    portraitPanel.className = 'kt4-social-quick-toolbar__panel kt4-social-quick-toolbar__panel--portrait';
    portraitPanel.hidden = true;
    portraitPanel.setAttribute('aria-label', '客户画像');

    const portraitHead = document.createElement('div');
    portraitHead.className = 'kt4-social-quick-toolbar__panel-head';
    const portraitTitle = document.createElement('h2');
    portraitTitle.className = 'kt4-social-quick-toolbar__panel-title';
    portraitTitle.textContent = '客户画像';
    const portraitSubtitle = document.createElement('div');
    portraitSubtitle.className = 'kt4-social-quick-toolbar__panel-subtitle';
    portraitSubtitle.textContent = '输入业务分析方向，生成动态图表和跟进话术';
    const portraitIntent = document.createElement('textarea');
    portraitIntent.className = 'kt4-social-quick-toolbar__intent';
    portraitIntent.placeholder = '例如：判断成交可能性、价格敏感、下一步跟进策略';
    portraitIntent.rows = 2;
    const portraitPresets = document.createElement('div');
    portraitPresets.className = 'kt4-social-quick-toolbar__preset-row';
    ['成交判断', '需求画像', '价格敏感', '沟通风险', '跟进策略'].forEach(function(label) {
      const preset = document.createElement('button');
      preset.type = 'button';
      preset.className = 'kt4-social-quick-toolbar__preset';
      preset.textContent = label;
      preset.addEventListener('click', function() {
        portraitIntent.value = label;
        portraitState.intent = label;
        portraitState.boundaryMessage = '';
        renderPortrait();
      });
      portraitPresets.appendChild(preset);
    });
    const portraitGenerateRow = document.createElement('div');
    portraitGenerateRow.className = 'kt4-social-quick-toolbar__generate-row';
    const chartSegmented = document.createElement('div');
    chartSegmented.className = 'kt4-social-quick-toolbar__segmented';
    const chartSegments = [
      { value: 'auto', label: '自动' },
      { value: 'radar', label: '雷达' },
      { value: 'horizontal_bar', label: '柱状' }
    ].map(function(item) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'kt4-social-quick-toolbar__segment';
      button.textContent = item.label;
      button.dataset.value = item.value;
      button.addEventListener('click', function() {
        portraitState.chartPreference = item.value;
        renderPortrait();
      });
      chartSegmented.appendChild(button);
      return button;
    });
    const generatePortraitButton = document.createElement('button');
    generatePortraitButton.type = 'button';
    generatePortraitButton.className = 'kt4-social-quick-toolbar__primary';
    generatePortraitButton.textContent = '生成画像';
    portraitGenerateRow.appendChild(chartSegmented);
    portraitGenerateRow.appendChild(generatePortraitButton);
    portraitHead.appendChild(portraitTitle);
    portraitHead.appendChild(portraitSubtitle);
    portraitHead.appendChild(portraitIntent);
    portraitHead.appendChild(portraitPresets);
    portraitHead.appendChild(portraitGenerateRow);

    const portraitTabs = document.createElement('div');
    portraitTabs.className = 'kt4-social-quick-toolbar__tab-row';
    const portraitTabScroll = document.createElement('div');
    portraitTabScroll.className = 'kt4-social-quick-toolbar__tab-scroll';
    const portraitMoreButton = document.createElement('button');
    portraitMoreButton.type = 'button';
    portraitMoreButton.className = 'kt4-social-quick-toolbar__more';
    portraitMoreButton.textContent = '...';
    portraitMoreButton.setAttribute('aria-label', '更多画像');
    const portraitMoreMenu = document.createElement('div');
    portraitMoreMenu.className = 'kt4-social-quick-toolbar__more-menu';
    portraitMoreMenu.hidden = true;
    portraitTabs.appendChild(portraitTabScroll);
    portraitTabs.appendChild(portraitMoreButton);
    portraitTabs.appendChild(portraitMoreMenu);

    const portraitBody = document.createElement('div');
    portraitBody.className = 'kt4-social-quick-toolbar__body';
    const portraitFeedback = document.createElement('div');
    portraitFeedback.className = 'kt4-social-quick-toolbar__feedback';
    portraitPanel.appendChild(portraitHead);
    portraitPanel.appendChild(portraitTabs);
    portraitPanel.appendChild(portraitBody);
    portraitPanel.appendChild(portraitFeedback);

    const supportPanel = document.createElement('section');
    supportPanel.className = 'kt4-social-quick-toolbar__panel kt4-social-quick-toolbar__panel--support';
    supportPanel.hidden = true;
    supportPanel.setAttribute('aria-label', '反馈');
    const supportHead = document.createElement('div');
    supportHead.className = 'kt4-social-quick-toolbar__panel-head';
    const supportTitle = document.createElement('h2');
    supportTitle.className = 'kt4-social-quick-toolbar__panel-title';
    supportTitle.textContent = '反馈';
    const supportSubtitle = document.createElement('div');
    supportSubtitle.className = 'kt4-social-quick-toolbar__panel-subtitle';
    supportSubtitle.textContent = '提交问题、建议或查看处理记录';
    supportHead.appendChild(supportTitle);
    supportHead.appendChild(supportSubtitle);
    const supportTabs = document.createElement('div');
    supportTabs.className = 'kt4-social-quick-toolbar__support-tabs';
    const supportCreateTab = document.createElement('button');
    supportCreateTab.type = 'button';
    supportCreateTab.className = 'kt4-social-quick-toolbar__support-tab';
    supportCreateTab.textContent = '新反馈';
    const supportTicketsTab = document.createElement('button');
    supportTicketsTab.type = 'button';
    supportTicketsTab.className = 'kt4-social-quick-toolbar__support-tab';
    supportTicketsTab.textContent = '记录';
    supportTabs.appendChild(supportCreateTab);
    supportTabs.appendChild(supportTicketsTab);
    const supportBody = document.createElement('div');
    supportBody.className = 'kt4-social-quick-toolbar__body';
    const supportFeedback = document.createElement('div');
    supportFeedback.className = 'kt4-social-quick-toolbar__feedback';
    supportPanel.appendChild(supportHead);
    supportPanel.appendChild(supportTabs);
    supportPanel.appendChild(supportBody);
    supportPanel.appendChild(supportFeedback);

    if (showRail) {
      shell.appendChild(rail);
    }
    if (enableQuickPhrase) {
      shell.appendChild(panel);
    }
    if (enablePortrait) {
      shell.appendChild(portraitPanel);
    }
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

    const portraitState = {
      open: false,
      loading: false,
      chartPreference: 'auto',
      intent: '',
      tabs: readStoredPortraits(),
      activeId: '',
      moreOpen: false,
      feedback: '',
      boundaryMessage: '',
      remoteLoaded: false
    };
    if (portraitState.tabs.length) {
      const pinned = portraitState.tabs.find(function(tab) {
        return tab && tab.status === 'pinned';
      });
      portraitState.activeId = (pinned || portraitState.tabs[0]).id;
    }

    const supportState = {
      open: false,
      tab: 'create',
      type: 'feedback',
      title: '',
      description: '',
      attachments: [],
      tickets: [],
      total: 0,
      selectedTicket: null,
      reply: '',
      loading: false,
      submitting: false,
      replySubmitting: false,
      error: '',
      feedback: '',
      loadSeq: 0,
      captureHidden: false
    };

    let workspaceZoomState = {
      version: 1,
      zoomFactor: 1,
      minZoomFactor: 0.6,
      maxZoomFactor: 2,
      defaultZoomFactor: 1,
      disabled: true
    };

    function normalizeWorkspaceZoomNumber(value, fallback) {
      const numeric = Number(value);
      return Number.isFinite(numeric) ? numeric : fallback;
    }

    function normalizeWorkspaceZoomState(value) {
      const minZoomFactor = normalizeWorkspaceZoomNumber(value && value.minZoomFactor, 0.6);
      const maxZoomFactor = Math.max(minZoomFactor, normalizeWorkspaceZoomNumber(value && value.maxZoomFactor, 2));
      const defaultZoomFactor = Math.max(
        minZoomFactor,
        Math.min(maxZoomFactor, normalizeWorkspaceZoomNumber(value && value.defaultZoomFactor, 1))
      );
      const zoomFactor = Math.max(
        minZoomFactor,
        Math.min(maxZoomFactor, normalizeWorkspaceZoomNumber(value && value.zoomFactor, defaultZoomFactor))
      );
      return {
        version: 1,
        zoomFactor: Math.round(zoomFactor * 100) / 100,
        minZoomFactor,
        maxZoomFactor,
        defaultZoomFactor,
        disabled: value ? value.disabled === true : true
      };
    }

    function updateWorkspaceZoomButtons() {
      if (!enableWorkspaceZoom) {
        return;
      }
      const disabled = workspaceZoomState.disabled === true;
      const zoomFactor = normalizeWorkspaceZoomNumber(workspaceZoomState.zoomFactor, 1);
      zoomInButton.disabled = disabled || zoomFactor >= workspaceZoomState.maxZoomFactor;
      zoomResetButton.disabled = disabled || zoomFactor === workspaceZoomState.defaultZoomFactor;
      zoomOutButton.disabled = disabled || zoomFactor <= workspaceZoomState.minZoomFactor;
    }

    function setWorkspaceZoomStateFromHost(value) {
      workspaceZoomState = normalizeWorkspaceZoomState(value);
      updateWorkspaceZoomButtons();
      return workspaceZoomState;
    }

    async function refreshWorkspaceZoomState() {
      if (typeof bridge.getWorkspaceZoomState !== 'function') {
        setWorkspaceZoomStateFromHost({
          ...workspaceZoomState,
          disabled: true
        });
        return workspaceZoomState;
      }
      try {
        const nextState = await bridge.getWorkspaceZoomState();
        return setWorkspaceZoomStateFromHost(nextState);
      } catch (error) {
        setWorkspaceZoomStateFromHost({
          ...workspaceZoomState,
          disabled: true
        });
        if (typeof bridge.log === 'function') {
          void bridge.log('warn', 'workspace zoom state request failed', {
            error: error instanceof Error ? error.message : String(error)
          });
        }
        return workspaceZoomState;
      }
    }

    async function requestWorkspaceZoom(action) {
      if (typeof bridge.requestWorkspaceZoom !== 'function') {
        return refreshWorkspaceZoomState();
      }
      setWorkspaceZoomStateFromHost({
        ...workspaceZoomState,
        disabled: true
      });
      try {
        const nextState = await bridge.requestWorkspaceZoom({ action });
        return setWorkspaceZoomStateFromHost(nextState);
      } catch (error) {
        await refreshWorkspaceZoomState();
        if (typeof bridge.log === 'function') {
          void bridge.log('warn', 'workspace zoom request failed', {
            action,
            error: error instanceof Error ? error.message : String(error)
          });
        }
        return workspaceZoomState;
      }
    }

    function waitForSupportCaptureFrame() {
      return new Promise(function(resolve) {
        if (typeof window.requestAnimationFrame !== 'function') {
          resolve();
          return;
        }
        window.requestAnimationFrame(function() {
          window.requestAnimationFrame(resolve);
        });
      });
    }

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

    function getActivePortraitTab() {
      return portraitState.tabs.find(function(tab) {
        return tab && tab.id === portraitState.activeId;
      }) || null;
    }

    function savePortraitTabs() {
      writeStoredPortraits(portraitState.tabs);
    }

    async function loadRemotePortraitTabs() {
      if (portraitState.remoteLoaded || typeof bridge.listCustomerPortraits !== 'function') {
        return;
      }
      portraitState.remoteLoaded = true;
      try {
        const target = resolveCustomerPortraitTarget();
        const result = await bridge.listCustomerPortraits({
          platform: bridge.target.platform,
          accountId: bridge.target.accountId,
          conversationId: target.conversationId,
          contactId: target.contactId,
          targetUid: target.targetUid,
          limit: 20,
          offset: 0
        });
        const items = Array.isArray(result && result.items) ? result.items : [];
        if (mergeRemotePortraitTabs(items)) {
          portraitState.feedback = '已同步历史画像';
        }
      } catch (error) {
        if (!portraitState.tabs.length) {
          portraitState.feedback = normalizeError(error) || '历史画像读取失败';
        }
      } finally {
        renderPortrait();
      }
    }

    function renderPortraitTabs() {
      clearNode(portraitTabScroll);
      clearNode(portraitMoreMenu);
      const active = getActivePortraitTab();
      const visibleTabs = [];
      if (active) {
        visibleTabs.push(active);
      }
      portraitState.tabs.forEach(function(tab) {
        if (tab && visibleTabs.indexOf(tab) < 0 && visibleTabs.length < 4) {
          visibleTabs.push(tab);
        }
      });
      visibleTabs.forEach(function(tab) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'kt4-social-quick-toolbar__tab';
        button.textContent = tab.title || '客户画像';
        button.title = tab.userIntent || tab.title || '';
        button.dataset.active = tab.id === portraitState.activeId ? 'true' : 'false';
        button.dataset.pinned = tab.status === 'pinned' ? 'true' : 'false';
        button.addEventListener('click', function() {
          portraitState.activeId = tab.id;
          portraitState.moreOpen = false;
          portraitState.feedback = '';
          renderPortrait();
        });
        portraitTabScroll.appendChild(button);
      });
      const hiddenTabs = portraitState.tabs.filter(function(tab) {
        return tab && visibleTabs.indexOf(tab) < 0;
      });
      portraitMoreButton.hidden = hiddenTabs.length === 0;
      portraitMoreMenu.hidden = !portraitState.moreOpen || hiddenTabs.length === 0;
      hiddenTabs.forEach(function(tab) {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'kt4-social-quick-toolbar__more-item';
        item.textContent = (tab.status === 'pinned' ? '主画像 · ' : '') + (tab.title || '客户画像');
        item.title = tab.userIntent || tab.title || '';
        item.dataset.active = tab.id === portraitState.activeId ? 'true' : 'false';
        item.addEventListener('click', function() {
          portraitState.activeId = tab.id;
          portraitState.moreOpen = false;
          portraitState.feedback = '';
          renderPortrait();
        });
        portraitMoreMenu.appendChild(item);
      });
    }

    function createMetricList(metrics) {
      const list = document.createElement('div');
      (Array.isArray(metrics) ? metrics : []).forEach(function(metric) {
        const row = document.createElement('div');
        row.className = 'kt4-social-quick-toolbar__bar-row';
        const label = document.createElement('div');
        label.className = 'kt4-social-quick-toolbar__bar-label';
        label.textContent = metric.label || metric.key || '指标';
        label.title = metric.reason || '';
        const track = document.createElement('div');
        track.className = 'kt4-social-quick-toolbar__bar-track';
        const fill = document.createElement('div');
        fill.className = 'kt4-social-quick-toolbar__bar-fill';
        const score = Math.max(0, Math.min(100, Number(metric.score) || 0));
        fill.style.width = score + '%';
        track.appendChild(fill);
        const value = document.createElement('div');
        value.className = 'kt4-social-quick-toolbar__bar-score';
        value.textContent = String(score);
        row.appendChild(label);
        row.appendChild(track);
        row.appendChild(value);
        list.appendChild(row);
      });
      return list;
    }

    function createRadarChart(metrics) {
      const safeMetrics = (Array.isArray(metrics) ? metrics : []).slice(0, 8);
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'kt4-social-quick-toolbar__chart');
      svg.setAttribute('viewBox', '0 0 320 220');
      const centerX = 160;
      const centerY = 108;
      const radius = 72;
      const points = [];
      const count = Math.max(3, safeMetrics.length);
      for (let i = 0; i < count; i += 1) {
        const metric = safeMetrics[i] || { label: '', score: 0 };
        const angle = -Math.PI / 2 + (Math.PI * 2 * i) / count;
        const outerX = centerX + Math.cos(angle) * radius;
        const outerY = centerY + Math.sin(angle) * radius;
        const axis = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        axis.setAttribute('class', 'kt4-social-quick-toolbar__axis');
        axis.setAttribute('x1', String(centerX));
        axis.setAttribute('y1', String(centerY));
        axis.setAttribute('x2', String(outerX));
        axis.setAttribute('y2', String(outerY));
        svg.appendChild(axis);
        const score = Math.max(0, Math.min(100, Number(metric.score) || 0)) / 100;
        points.push([centerX + Math.cos(angle) * radius * score, centerY + Math.sin(angle) * radius * score]);
        const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        label.setAttribute('class', 'kt4-social-quick-toolbar__chart-label');
        label.setAttribute('x', String(centerX + Math.cos(angle) * (radius + 28)));
        label.setAttribute('y', String(centerY + Math.sin(angle) * (radius + 22)));
        label.setAttribute('text-anchor', outerX < centerX - 4 ? 'end' : outerX > centerX + 4 ? 'start' : 'middle');
        label.textContent = safeText(metric.label, '').slice(0, 6);
        svg.appendChild(label);
      }
      [0.33, 0.66, 1].forEach(function(scale) {
        const ring = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        ring.setAttribute('class', 'kt4-social-quick-toolbar__axis');
        const ringPoints = [];
        for (let i = 0; i < count; i += 1) {
          const angle = -Math.PI / 2 + (Math.PI * 2 * i) / count;
          ringPoints.push((centerX + Math.cos(angle) * radius * scale) + ',' + (centerY + Math.sin(angle) * radius * scale));
        }
        ring.setAttribute('points', ringPoints.join(' '));
        ring.setAttribute('fill', 'none');
        svg.insertBefore(ring, svg.firstChild);
      });
      const shape = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
      shape.setAttribute('class', 'kt4-social-quick-toolbar__shape');
      shape.setAttribute('points', points.map(function(point) { return point[0] + ',' + point[1]; }).join(' '));
      svg.appendChild(shape);
      points.forEach(function(point) {
        const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        dot.setAttribute('class', 'kt4-social-quick-toolbar__dot');
        dot.setAttribute('cx', String(point[0]));
        dot.setAttribute('cy', String(point[1]));
        dot.setAttribute('r', '3');
        svg.appendChild(dot);
      });
      return svg;
    }

    function appendReplyGroups(container, groups) {
      const sectionTitle = document.createElement('div');
      sectionTitle.className = 'kt4-social-quick-toolbar__section-title';
      sectionTitle.textContent = '快捷回复建议';
      container.appendChild(sectionTitle);
      (Array.isArray(groups) ? groups : []).forEach(function(group) {
        const groupNode = document.createElement('div');
        groupNode.className = 'kt4-social-quick-toolbar__reply-group';
        const groupHead = document.createElement('div');
        groupHead.className = 'kt4-social-quick-toolbar__reply-group-head';
        const groupCopy = document.createElement('div');
        const groupTitle = document.createElement('div');
        groupTitle.className = 'kt4-social-quick-toolbar__reply-group-title';
        groupTitle.textContent = group.label || '建议话术';
        const groupDesc = document.createElement('div');
        groupDesc.className = 'kt4-social-quick-toolbar__reply-group-desc';
        groupDesc.textContent = group.description || '';
        groupCopy.appendChild(groupTitle);
        groupCopy.appendChild(groupDesc);
        groupHead.appendChild(groupCopy);
        groupNode.appendChild(groupHead);
        (Array.isArray(group.replies) ? group.replies : []).forEach(function(reply) {
          const replyButton = document.createElement('button');
          replyButton.type = 'button';
          replyButton.className = 'kt4-social-quick-toolbar__reply';
          const replyTitle = document.createElement('div');
          replyTitle.className = 'kt4-social-quick-toolbar__reply-title';
          replyTitle.textContent = reply.title || reply.goal || '插入话术';
          const replyText = document.createElement('div');
          replyText.className = 'kt4-social-quick-toolbar__reply-text';
          replyText.textContent = reply.text || '';
          replyButton.appendChild(replyTitle);
          replyButton.appendChild(replyText);
          replyButton.addEventListener('click', function() {
            void insertPortraitReply(reply);
          });
          groupNode.appendChild(replyButton);
        });
        container.appendChild(groupNode);
      });
    }

    function renderPortraitContent() {
      clearNode(portraitBody);
      if (portraitState.loading) {
        portraitBody.appendChild(createStateNode('正在生成客户画像...', ''));
        return;
      }
      if (portraitState.boundaryMessage) {
        const boundary = document.createElement('div');
        boundary.className = 'kt4-social-quick-toolbar__boundary';
        boundary.textContent = portraitState.boundaryMessage;
        portraitBody.appendChild(boundary);
        return;
      }
      const tab = getActivePortraitTab();
      if (!tab) {
        portraitBody.appendChild(createStateNode('输入分析方向后生成客户画像。结果会保留在此面板，下次登录仍可找回。', ''));
        return;
      }
      const card = document.createElement('div');
      card.className = 'kt4-social-quick-toolbar__portrait-card';
      const meta = document.createElement('div');
      meta.className = 'kt4-social-quick-toolbar__portrait-meta';
      const titleNode = document.createElement('div');
      titleNode.className = 'kt4-social-quick-toolbar__portrait-title';
      titleNode.textContent = tab.title || '客户画像';
      const badge = document.createElement('div');
      badge.className = 'kt4-social-quick-toolbar__portrait-badge';
      badge.textContent = tab.status === 'pinned' ? '主画像' : '临时';
      meta.appendChild(titleNode);
      meta.appendChild(badge);
      card.appendChild(meta);
      if (tab.mode === 'chart') {
        const metrics = tab.result && Array.isArray(tab.result.metrics) ? tab.result.metrics : [];
        if (tab.chartType === 'horizontal_bar') {
          card.appendChild(createMetricList(metrics));
        } else {
          card.appendChild(createRadarChart(metrics));
        }
      } else {
        const completeness = tab.result && typeof tab.result.completeness === 'number' ? tab.result.completeness : 0;
        const info = document.createElement('div');
        info.className = 'kt4-social-quick-toolbar__evaluation';
        info.textContent = '信息完整度 ' + completeness + '%。' + safeText(tab.result && tab.result.evaluation, '当前信息不足，建议先用下方话术补齐关键聊天记录。');
        card.appendChild(info);
        const missing = document.createElement('div');
        missing.className = 'kt4-social-quick-toolbar__missing';
        (Array.isArray(tab.result && tab.result.missingSignals) ? tab.result.missingSignals : []).forEach(function(item) {
          const pill = document.createElement('span');
          pill.textContent = item;
          missing.appendChild(pill);
        });
        card.appendChild(missing);
      }
      const evaluationTitle = document.createElement('div');
      evaluationTitle.className = 'kt4-social-quick-toolbar__section-title';
      evaluationTitle.textContent = '客户评价';
      const evaluation = document.createElement('div');
      evaluation.className = 'kt4-social-quick-toolbar__evaluation';
      evaluation.textContent = safeText(tab.result && tab.result.evaluation, '暂无评价');
      card.appendChild(evaluationTitle);
      card.appendChild(evaluation);
      const actions = document.createElement('div');
      actions.className = 'kt4-social-quick-toolbar__portrait-actions';
      const refreshButton = document.createElement('button');
      refreshButton.type = 'button';
      refreshButton.className = 'kt4-social-quick-toolbar__mini-action';
      refreshButton.textContent = '刷新';
      refreshButton.addEventListener('click', function() {
        void generatePortrait(tab.userIntent || portraitState.intent || '', tab.chartType || portraitState.chartPreference, tab);
      });
      const pinButton = document.createElement('button');
      pinButton.type = 'button';
      pinButton.className = 'kt4-social-quick-toolbar__mini-action';
      pinButton.textContent = tab.status === 'pinned' ? '已钉主' : '钉为主画像';
      pinButton.disabled = tab.status === 'pinned' || tab.mode !== 'chart';
      pinButton.addEventListener('click', function() {
        void pinPortrait(tab.id);
      });
      const deleteButton = document.createElement('button');
      deleteButton.type = 'button';
      deleteButton.className = 'kt4-social-quick-toolbar__mini-action';
      deleteButton.textContent = '删除';
      deleteButton.addEventListener('click', function() {
        void deletePortrait(tab.id);
      });
      actions.appendChild(refreshButton);
      actions.appendChild(pinButton);
      actions.appendChild(deleteButton);
      card.appendChild(actions);
      portraitBody.appendChild(card);
      appendReplyGroups(portraitBody, tab.result && tab.result.quickReplyGroups);
    }

    function renderPortrait() {
      portraitPanel.hidden = !portraitState.open;
      if (portraitState.open) {
        applyPortraitDockReserve();
      } else {
        clearPortraitDockReserve();
      }
      portraitButton.dataset.active = portraitState.open ? 'true' : 'false';
      portraitIntent.value = portraitState.intent;
      chartSegments.forEach(function(button) {
        button.dataset.active = button.dataset.value === portraitState.chartPreference ? 'true' : 'false';
      });
      generatePortraitButton.disabled = !!portraitState.loading;
      generatePortraitButton.textContent = portraitState.loading ? '生成中' : '生成画像';
      renderPortraitTabs();
      renderPortraitContent();
      portraitFeedback.textContent = portraitState.feedback || '';
    }

    function appendSupportField(parent, labelText, node) {
      const field = document.createElement('label');
      field.className = 'kt4-social-quick-toolbar__support-field';
      const label = document.createElement('span');
      label.className = 'kt4-social-quick-toolbar__support-label';
      label.textContent = labelText;
      field.appendChild(label);
      field.appendChild(node);
      parent.appendChild(field);
    }

    function renderSupportCreateForm() {
      let syncSupportSubmitButton = function() {};
      const typeSelect = document.createElement('select');
      typeSelect.className = 'kt4-social-quick-toolbar__support-select';
      [
        ['feedback', '建议'],
        ['bug', 'Bug'],
        ['question', '问题'],
        ['other', '其他']
      ].forEach(function(entry) {
        const option = document.createElement('option');
        option.value = entry[0];
        option.textContent = entry[1];
        typeSelect.appendChild(option);
      });
      typeSelect.value = supportState.type;
      typeSelect.addEventListener('change', function() {
        supportState.type = typeSelect.value || 'feedback';
      });
      appendSupportField(supportBody, '类型', typeSelect);

      const titleInput = document.createElement('input');
      titleInput.className = 'kt4-social-quick-toolbar__support-input';
      titleInput.placeholder = '一句话说明问题';
      titleInput.maxLength = 120;
      titleInput.value = supportState.title;
      titleInput.addEventListener('input', function() {
        supportState.title = titleInput.value;
        syncSupportSubmitButton();
      });
      appendSupportField(supportBody, '标题', titleInput);

      const descriptionInput = document.createElement('textarea');
      descriptionInput.className = 'kt4-social-quick-toolbar__support-textarea';
      descriptionInput.placeholder = '请描述问题现象、期望结果或建议内容';
      descriptionInput.value = supportState.description;
      descriptionInput.addEventListener('input', function() {
        supportState.description = descriptionInput.value;
        syncSupportSubmitButton();
      });
      appendSupportField(supportBody, '内容', descriptionInput);


      const attachmentList = document.createElement('div');
      attachmentList.className = 'kt4-social-quick-toolbar__support-attachments';
      supportState.attachments.forEach(function(attachment) {
        const row = document.createElement('div');
        row.className = 'kt4-social-quick-toolbar__support-attachment';
        const name = document.createElement('span');
        name.textContent = safeText(attachment.fileName, '附件') + (attachment.sizeBytes ? ' · ' + formatFileSize(attachment.sizeBytes) : '');
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'kt4-social-quick-toolbar__support-remove';
        remove.textContent = '×';
        remove.title = '移除附件';
        remove.addEventListener('click', function() {
          supportState.attachments = supportState.attachments.filter(function(item) {
            return item.filePath !== attachment.filePath;
          });
          renderSupport();
        });
        row.appendChild(name);
        row.appendChild(remove);
        attachmentList.appendChild(row);
      });
      supportBody.appendChild(attachmentList);

      const actions = document.createElement('div');
      actions.className = 'kt4-social-quick-toolbar__support-actions';
      const attachmentButton = document.createElement('button');
      attachmentButton.type = 'button';
      attachmentButton.className = 'kt4-social-quick-toolbar__support-secondary';
      attachmentButton.textContent = supportState.attachments.length ? '继续添加附件' : '添加附件';
      attachmentButton.disabled = supportState.submitting || supportState.attachments.length >= 10;
      attachmentButton.addEventListener('click', function() {
        void selectSupportAttachments();
      });
      const submitButton = document.createElement('button');
      submitButton.type = 'button';
      submitButton.className = 'kt4-social-quick-toolbar__primary';
      submitButton.textContent = supportState.submitting ? '提交中' : '提交';
      syncSupportSubmitButton = function() {
        submitButton.disabled = supportState.submitting || !safeText(supportState.title, '') || !safeText(supportState.description, '');
      };
      syncSupportSubmitButton();
      submitButton.addEventListener('click', function() {
        void submitSupportTicket();
      });
      actions.appendChild(attachmentButton);
      actions.appendChild(submitButton);
      supportBody.appendChild(actions);

      if (supportState.open) {
        window.setTimeout(function() {
          titleInput.focus();
        }, 0);
      }
    }

    function renderSupportTicketDetail(detail) {
      if (!detail || !detail.ticket) {
        return;
      }
      const wrapper = document.createElement('div');
      wrapper.className = 'kt4-social-quick-toolbar__support-detail';
      const title = document.createElement('div');
      title.className = 'kt4-social-quick-toolbar__support-ticket-title';
      title.textContent = detail.ticket.title || '反馈详情';
      const meta = document.createElement('div');
      meta.className = 'kt4-social-quick-toolbar__support-ticket-meta';
      meta.textContent = (detail.ticket.ticketNo || detail.ticket.id || '') + ' · ' + formatSupportStatusLabel(detail.ticket.status);
      wrapper.appendChild(title);
      wrapper.appendChild(meta);
      (Array.isArray(detail.messages) ? detail.messages : []).forEach(function(message) {
        const bubble = document.createElement('div');
        bubble.className = 'kt4-social-quick-toolbar__support-message';
        bubble.dataset.sender = message && message.senderType === 'support' ? 'support' : 'user';
        bubble.textContent = safeText(message && message.content, '');
        wrapper.appendChild(bubble);
      });
      const reply = document.createElement('textarea');
      reply.className = 'kt4-social-quick-toolbar__support-textarea';
      reply.placeholder = '补充说明';
      reply.value = supportState.reply;
      reply.style.minHeight = '68px';
      reply.addEventListener('input', function() {
        supportState.reply = reply.value;
      });
      const actions = document.createElement('div');
      actions.className = 'kt4-social-quick-toolbar__support-actions';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'kt4-social-quick-toolbar__primary';
      button.textContent = supportState.replySubmitting ? '发送中' : '补充';
      button.disabled = supportState.replySubmitting || !safeText(supportState.reply, '');
      button.addEventListener('click', function() {
        void submitSupportReply();
      });
      actions.appendChild(button);
      wrapper.appendChild(reply);
      wrapper.appendChild(actions);
      supportBody.appendChild(wrapper);
    }

    function renderSupportTickets() {
      const actions = document.createElement('div');
      actions.className = 'kt4-social-quick-toolbar__support-actions';
      const refresh = document.createElement('button');
      refresh.type = 'button';
      refresh.className = 'kt4-social-quick-toolbar__support-secondary';
      refresh.textContent = supportState.loading ? '刷新中' : '刷新';
      refresh.disabled = !!supportState.loading;
      refresh.addEventListener('click', function() {
        void loadSupportTickets();
      });
      actions.appendChild(refresh);
      supportBody.appendChild(actions);

      if (supportState.loading && !supportState.tickets.length) {
        supportBody.appendChild(createStateNode('正在加载反馈记录'));
        return;
      }
      if (!supportState.tickets.length) {
        supportBody.appendChild(createStateNode('暂无反馈记录'));
        return;
      }
      supportState.tickets.forEach(function(ticket) {
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'kt4-social-quick-toolbar__support-ticket';
        row.dataset.active = supportState.selectedTicket && supportState.selectedTicket.ticket && supportState.selectedTicket.ticket.id === ticket.id ? 'true' : 'false';
        const main = document.createElement('span');
        const title = document.createElement('span');
        title.className = 'kt4-social-quick-toolbar__support-ticket-title';
        title.textContent = ticket.title || '未命名反馈';
        const meta = document.createElement('span');
        meta.className = 'kt4-social-quick-toolbar__support-ticket-meta';
        meta.textContent = (ticket.ticketNo || ticket.id || '') + ' · ' + formatSupportTypeLabel(ticket.type);
        const badge = document.createElement('span');
        badge.className = 'kt4-social-quick-toolbar__support-badge';
        badge.textContent = formatSupportStatusLabel(ticket.status);
        main.appendChild(title);
        main.appendChild(meta);
        row.appendChild(main);
        row.appendChild(badge);
        row.addEventListener('click', function() {
          void openSupportTicket(ticket.id);
        });
        supportBody.appendChild(row);
      });
      renderSupportTicketDetail(supportState.selectedTicket);
    }

    function renderSupport() {
      supportPanel.hidden = !supportState.open;
      supportPanel.dataset.captureHidden = supportState.captureHidden ? 'true' : 'false';
      supportCreateTab.dataset.active = supportState.tab === 'create' ? 'true' : 'false';
      supportTicketsTab.dataset.active = supportState.tab === 'tickets' ? 'true' : 'false';
      clearNode(supportBody);
      if (supportState.error) {
        supportBody.appendChild(createStateNode(supportState.error, 'error'));
      }
      if (supportState.tab === 'tickets') {
        renderSupportTickets();
      } else {
        renderSupportCreateForm();
      }
      supportFeedback.textContent = supportState.feedback || '';
    }

    function render() {
      ensureRootMounted();
      applyTheme();
      if (enableQuickPhrase) {
        panel.hidden = !state.open;
        quickButton.dataset.active = state.open ? 'true' : 'false';
        clearBeforeSwitch.dataset.checked = state.clearComposerBeforeInsert ? 'true' : 'false';
        clearBeforeSwitch.setAttribute('aria-checked', state.clearComposerBeforeInsert ? 'true' : 'false');
        renderCategories();
        renderPhrases();
        feedback.textContent = state.insertedTitle ? '已写入：' + state.insertedTitle : '';
      } else {
        state.open = false;
      }
      if (enablePortrait) {
        renderPortrait();
      } else {
        portraitState.open = false;
        portraitState.moreOpen = false;
      }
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

    async function generatePortrait(intent, chartPreference, sourceTab) {
      const normalizedIntent = normalizeIntent(intent || portraitIntent.value) || '综合客户画像和下一步跟进建议';
      portraitState.intent = normalizedIntent;
      portraitState.boundaryMessage = '';
      portraitState.feedback = '';
      if (isPortraitIntentOutOfScope(normalizedIntent)) {
        portraitState.boundaryMessage = '请围绕当前客户的沟通、需求、风险或跟进策略输入分析方向。';
        renderPortrait();
        return;
      }
      portraitState.loading = true;
      renderPortrait();
      try {
        let nextTab = null;
        const serverPortraitId = sourceTab && (
          sourceTab.serverPortraitId || (safeText(sourceTab.id, '').indexOf('portrait_') === 0 ? '' : sourceTab.id)
        );
        if (sourceTab && serverPortraitId && typeof bridge.refreshCustomerPortrait === 'function') {
          nextTab = await bridge.refreshCustomerPortrait({
            portraitId: serverPortraitId
          });
        } else if (typeof bridge.generateCustomerPortrait === 'function') {
          const target = resolveCustomerPortraitTarget();
          nextTab = await bridge.generateCustomerPortrait({
            userIntent: normalizedIntent,
            chartPreference: chartPreference || portraitState.chartPreference || 'auto',
            platform: bridge.target.platform,
            accountId: bridge.target.accountId,
            conversationId: target.conversationId,
            contactId: target.contactId,
            targetUid: target.targetUid,
            locale: 'zh-CN',
            messageWindow: buildCustomerPortraitMessageWindow(),
            replaceTemporaryOfSameIntent: true
          });
        }
        if (!nextTab || typeof nextTab !== 'object') {
          await new Promise(function(resolve) {
            window.setTimeout(resolve, 260);
          });
          nextTab = buildLocalPortrait(normalizedIntent, chartPreference || portraitState.chartPreference || 'auto');
        }
        nextTab = normalizeRemotePortraitTab(nextTab);
        if (!nextTab) {
          throw new Error('customer_insight_empty_response');
        }
        if (nextTab.mode === 'out_of_scope' || nextTab.mode === 'boundary') {
          portraitState.boundaryMessage = safeText(nextTab.message, '请围绕当前客户的沟通、需求、风险或跟进策略输入分析方向。');
          return;
        }
        if (!nextTab.id) {
          nextTab.id = createId('portrait');
        }
        if (!nextTab.status) {
          nextTab.status = 'temporary';
        }
        const existingIndex = sourceTab && sourceTab.status !== 'pinned'
          ? portraitState.tabs.findIndex(function(tab) { return tab && tab.id === sourceTab.id; })
          : portraitState.tabs.findIndex(function(tab) {
              return tab && tab.status !== 'pinned' && normalizeIntent(tab.userIntent) === normalizedIntent;
            });
        if (existingIndex >= 0) {
          nextTab.id = portraitState.tabs[existingIndex].id;
          portraitState.tabs[existingIndex] = nextTab;
        } else {
          portraitState.tabs.unshift(nextTab);
        }
        portraitState.activeId = nextTab.id;
        portraitState.feedback = nextTab.mode === 'data_collection' ? '信息不足，已生成引导话术' : '已生成客户画像';
        savePortraitTabs();
      } catch (error) {
        portraitState.feedback = error && error.message ? String(error.message) : '客户画像生成失败';
      } finally {
        portraitState.loading = false;
        renderPortrait();
      }
    }

    async function insertPortraitReply(reply) {
      const text = safeText(reply && reply.text, '');
      if (!text) {
        return;
      }
      portraitState.feedback = '';
      renderPortrait();
      try {
        if (typeof bridge.injectComposerText !== 'function') {
          throw new Error('composer_injection_unavailable');
        }
        const result = await bridge.injectComposerText({
          text: text,
          replaceExisting: state.clearComposerBeforeInsert
        });
        if (!result || !result.ok) {
          throw new Error((result && result.error) || 'composer_not_ready');
        }
        portraitState.open = false;
        portraitState.feedback = '已写入画像建议话术';
      } catch (error) {
        portraitState.feedback = normalizeError(error) || '写入失败，请先进入一个聊天';
      } finally {
        renderPortrait();
      }
    }

    async function pinPortrait(portraitId) {
      const current = portraitState.tabs.find(function(tab) {
        return tab && tab.id === portraitId;
      });
      const serverPortraitId = current && (
        current.serverPortraitId || (safeText(current.id, '').indexOf('portrait_') === 0 ? '' : current.id)
      );
      if (serverPortraitId && typeof bridge.updateCustomerPortrait === 'function') {
        portraitState.feedback = '';
        renderPortrait();
        try {
          await bridge.updateCustomerPortrait({
            portraitId: serverPortraitId,
            isPrimary: true
          });
        } catch (error) {
          portraitState.feedback = normalizeError(error) || '设置主画像失败';
          renderPortrait();
          return;
        }
      }
      let changed = false;
      portraitState.tabs = portraitState.tabs.map(function(tab) {
        if (!tab) {
          return tab;
        }
        if (tab.id === portraitId && tab.mode === 'chart') {
          changed = true;
          return Object.assign({}, tab, {
            status: 'pinned',
            pinnedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
        }
        if (tab.status === 'pinned') {
          return Object.assign({}, tab, {
            status: 'temporary',
            updatedAt: new Date().toISOString()
          });
        }
        return tab;
      });
      if (changed) {
        portraitState.feedback = '已钉为主画像';
        savePortraitTabs();
        renderPortrait();
      }
    }

    async function deletePortrait(portraitId) {
      const index = portraitState.tabs.findIndex(function(tab) {
        return tab && tab.id === portraitId;
      });
      if (index < 0) {
        return;
      }
      const current = portraitState.tabs[index];
      const serverPortraitId = current && (
        current.serverPortraitId || (safeText(current.id, '').indexOf('portrait_') === 0 ? '' : current.id)
      );
      if (serverPortraitId && typeof bridge.deleteCustomerPortrait === 'function') {
        portraitState.feedback = '';
        renderPortrait();
        try {
          await bridge.deleteCustomerPortrait({ portraitId: serverPortraitId });
        } catch (error) {
          portraitState.feedback = normalizeError(error) || '删除画像失败';
          renderPortrait();
          return;
        }
      }
      portraitState.tabs.splice(index, 1);
      if (portraitState.activeId === portraitId) {
        portraitState.activeId = portraitState.tabs[0] ? portraitState.tabs[0].id : '';
      }
      portraitState.feedback = '已删除画像';
      savePortraitTabs();
      renderPortrait();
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

    async function selectSupportAttachments() {
      try {
        if (typeof bridge.selectSupportAttachments !== 'function') {
          throw new Error('support_attachment_selector_unavailable');
        }
        const selected = await bridge.selectSupportAttachments();
        const byPath = new Map();
        supportState.attachments.forEach(function(item) {
          if (item && item.filePath) {
            byPath.set(item.filePath, item);
          }
        });
        (Array.isArray(selected) ? selected : []).forEach(function(item) {
          if (item && item.filePath && !byPath.has(item.filePath) && byPath.size < 10) {
            byPath.set(item.filePath, item);
          }
        });
        supportState.attachments = Array.from(byPath.values()).slice(0, 10);
        supportState.error = '';
      } catch (error) {
        supportState.error = normalizeError(error) || '附件选择失败';
      } finally {
        renderSupport();
      }
    }

    async function submitSupportTicket() {
      const title = safeText(supportState.title, '');
      const description = safeText(supportState.description, '');
      if (!title || !description) {
        supportState.error = '请填写标题和内容';
        renderSupport();
        return;
      }
      supportState.submitting = true;
      supportState.error = '';
      supportState.feedback = '';
      supportState.captureHidden = true;
      renderSupport();
      try {
        await waitForSupportCaptureFrame();
        if (typeof bridge.createSupportTicket !== 'function') {
          throw new Error('support_runtime_bridge_unavailable');
        }
        const detail = await bridge.createSupportTicket({
          type: supportState.type || 'feedback',
          title: title,
          description: description,
          includeDiagnostic: true,
          includeScreenshot: true,
          localAttachments: supportState.attachments
        });
        supportState.type = 'feedback';
        supportState.title = '';
        supportState.description = '';
        supportState.attachments = [];
        supportState.selectedTicket = detail || null;
        supportState.tab = 'tickets';
        supportState.feedback = '反馈已提交';
        await loadSupportTickets();
      } catch (error) {
        supportState.error = normalizeError(error) || '反馈提交失败';
      } finally {
        supportState.captureHidden = false;
        supportState.submitting = false;
        renderSupport();
      }
    }

    async function loadSupportTickets() {
      const seq = ++supportState.loadSeq;
      supportState.loading = true;
      supportState.error = '';
      renderSupport();
      try {
        if (typeof bridge.listMySupportTickets !== 'function') {
          throw new Error('support_runtime_bridge_unavailable');
        }
        const result = await bridge.listMySupportTickets();
        if (seq !== supportState.loadSeq) {
          return;
        }
        supportState.tickets = Array.isArray(result && result.items) ? result.items : [];
        supportState.total = Number(result && result.total) || supportState.tickets.length;
        if (supportState.selectedTicket && supportState.selectedTicket.ticket) {
          const stillExists = supportState.tickets.some(function(item) {
            return item && item.id === supportState.selectedTicket.ticket.id;
          });
          if (!stillExists) {
            supportState.selectedTicket = null;
          }
        }
      } catch (error) {
        if (seq === supportState.loadSeq) {
          supportState.error = normalizeError(error) || '反馈记录加载失败';
        }
      } finally {
        if (seq === supportState.loadSeq) {
          supportState.loading = false;
          renderSupport();
        }
      }
    }

    async function openSupportTicket(ticketId) {
      if (!ticketId) {
        return;
      }
      supportState.loading = true;
      supportState.error = '';
      renderSupport();
      try {
        if (typeof bridge.getMySupportTicket !== 'function') {
          throw new Error('support_runtime_bridge_unavailable');
        }
        supportState.selectedTicket = await bridge.getMySupportTicket({ ticketId: ticketId });
        supportState.reply = '';
      } catch (error) {
        supportState.error = normalizeError(error) || '反馈详情加载失败';
      } finally {
        supportState.loading = false;
        renderSupport();
      }
    }

    async function submitSupportReply() {
      const content = safeText(supportState.reply, '');
      const ticketId =
        supportState.selectedTicket &&
        supportState.selectedTicket.ticket &&
        supportState.selectedTicket.ticket.id;
      if (!ticketId || !content) {
        return;
      }
      supportState.replySubmitting = true;
      supportState.error = '';
      renderSupport();
      try {
        if (typeof bridge.addMySupportTicketMessage !== 'function') {
          throw new Error('support_runtime_bridge_unavailable');
        }
        supportState.selectedTicket = await bridge.addMySupportTicketMessage({
          ticketId: ticketId,
          message: { content: content }
        });
        supportState.reply = '';
        supportState.feedback = '已补充反馈';
        await loadSupportTickets();
      } catch (error) {
        supportState.error = normalizeError(error) || '反馈补充失败';
      } finally {
        supportState.replySubmitting = false;
        renderSupport();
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
      if (state.open) {
        portraitState.open = false;
        portraitState.moreOpen = false;
        supportState.open = false;
      }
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
    const onPortraitButtonClick = function() {
      portraitState.open = !portraitState.open;
      if (portraitState.open) {
        state.open = false;
        supportState.open = false;
        portraitState.boundaryMessage = '';
        void loadRemotePortraitTabs();
        window.setTimeout(function() {
          portraitIntent.focus();
        }, 0);
      } else {
        portraitState.moreOpen = false;
      }
      render();
    };
    const openCustomerPortraitPanel = function() {
      if (!enablePortrait) {
        return false;
      }
      state.open = false;
      supportState.open = false;
      portraitState.open = true;
      portraitState.boundaryMessage = '';
      void loadRemotePortraitTabs();
      render();
      window.setTimeout(function() {
        portraitIntent.focus();
      }, 0);
      return true;
    };
    const closeCustomerPortraitPanel = function() {
      if (!enablePortrait) {
        return false;
      }
      portraitState.open = false;
      portraitState.moreOpen = false;
      render();
      return true;
    };
    const openSupportDrawer = function() {
      supportState.open = true;
      supportState.tab = supportState.tab || 'create';
      state.open = false;
      portraitState.open = false;
      portraitState.moreOpen = false;
      supportState.error = '';
      render();
      if (supportState.tab === 'tickets' && !supportState.loading && !supportState.tickets.length) {
        void loadSupportTickets();
      }
    };
    const onSupportButtonClick = function() {
      if (supportState.open) {
        supportState.open = false;
        render();
        return;
      }
      openSupportDrawer();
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
      if ((!state.open && !portraitState.open && !supportState.open) || isInsideToolbar(event)) {
        return;
      }
      state.open = false;
      portraitState.open = false;
      portraitState.moreOpen = false;
      supportState.open = false;
      render();
    };
    const onClearBeforeSwitchClick = function() {
      state.clearComposerBeforeInsert = !state.clearComposerBeforeInsert;
      state.insertedTitle = '';
      render();
    };
    const onPortraitIntentInput = function() {
      portraitState.intent = portraitIntent.value;
      portraitState.boundaryMessage = '';
    };
    const onGeneratePortraitClick = function() {
      void generatePortrait(portraitState.intent || portraitIntent.value, portraitState.chartPreference, null);
    };
    const onPortraitMoreClick = function() {
      portraitState.moreOpen = !portraitState.moreOpen;
      renderPortrait();
    };
    const onThemeChange = function(event) {
      applyTheme(event && event.detail && event.detail.theme);
    };
    const onSupportCreateTabClick = function() {
      supportState.tab = 'create';
      supportState.error = '';
      renderSupport();
    };
    const onSupportTicketsTabClick = function() {
      supportState.tab = 'tickets';
      supportState.error = '';
      renderSupport();
      if (!supportState.loading && !supportState.tickets.length) {
        void loadSupportTickets();
      }
    };
    const onZoomInClick = function() {
      void requestWorkspaceZoom('increase');
    };
    const onZoomResetClick = function() {
      void requestWorkspaceZoom('reset');
    };
    const onZoomOutClick = function() {
      void requestWorkspaceZoom('decrease');
    };

    if (enableQuickPhrase) {
      search.addEventListener('input', onSearchInput);
      quickButton.addEventListener('click', onQuickButtonClick);
      clearBeforeSwitch.addEventListener('click', onClearBeforeSwitchClick);
    }
    if (enablePortrait) {
      if (showRail) {
        portraitButton.addEventListener('click', onPortraitButtonClick);
      }
      portraitIntent.addEventListener('input', onPortraitIntentInput);
      generatePortraitButton.addEventListener('click', onGeneratePortraitClick);
      portraitMoreButton.addEventListener('click', onPortraitMoreClick);
    }
    if (enableWorkspaceZoom) {
      zoomInButton.addEventListener('click', onZoomInClick);
      zoomResetButton.addEventListener('click', onZoomResetClick);
      zoomOutButton.addEventListener('click', onZoomOutClick);
    }
    document.addEventListener('pointerdown', onDocumentPointerDown, true);
    document.addEventListener('kt4-desktop-theme-change', onThemeChange);
    window.addEventListener('kt4-desktop-theme-change', onThemeChange);
    const hostObserver = new MutationObserver(function() {
      ensureRootMounted();
    });
    hostObserver.observe(document.body, {
      childList: true,
      subtree: true
    });
    let hostPollAttempts = 0;
    let hostPollTimer = window.setInterval(function() {
      ensureRootMounted();
      hostPollAttempts += 1;
      if (hostPollAttempts >= 8) {
        window.clearInterval(hostPollTimer);
        hostPollTimer = 0;
      }
    }, 1600);

    const previousThemeSetter = typeof window.__kt4SetDesktopTheme === 'function'
      ? window.__kt4SetDesktopTheme
      : null;
    const previousWorkspaceZoomSetter = typeof window.__kt4SetWorkspaceZoomState === 'function'
      ? window.__kt4SetWorkspaceZoomState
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
    window.__kt4SetWorkspaceZoomState = function(nextState) {
      if (previousWorkspaceZoomSetter && previousWorkspaceZoomSetter !== window.__kt4SetWorkspaceZoomState) {
        try {
          previousWorkspaceZoomSetter(nextState);
        } catch (_error) {
          // Ignore older injected zoom setter failures and keep this toolbar in sync.
        }
      }
      return setWorkspaceZoomStateFromHost(nextState);
    };
    try {
      delete window.__kt4OpenSupportFeedbackDrawer;
    } catch (_error) {
      window.__kt4OpenSupportFeedbackDrawer = null;
    }
    window.__kt4OpenCustomerPortraitPanel = openCustomerPortraitPanel;
    window.__kt4CloseCustomerPortraitPanel = closeCustomerPortraitPanel;

    window[stateKey] = {
      destroy: function() {
        if (searchTimer) {
          window.clearTimeout(searchTimer);
        }
        if (hostPollTimer) {
          window.clearInterval(hostPollTimer);
        }
        hostObserver.disconnect();
        if (enableQuickPhrase) {
          search.removeEventListener('input', onSearchInput);
          quickButton.removeEventListener('click', onQuickButtonClick);
          clearBeforeSwitch.removeEventListener('click', onClearBeforeSwitchClick);
        }
        if (enablePortrait) {
          if (showRail) {
            portraitButton.removeEventListener('click', onPortraitButtonClick);
          }
          portraitIntent.removeEventListener('input', onPortraitIntentInput);
          generatePortraitButton.removeEventListener('click', onGeneratePortraitClick);
          portraitMoreButton.removeEventListener('click', onPortraitMoreClick);
        }
        if (enableWorkspaceZoom) {
          zoomInButton.removeEventListener('click', onZoomInClick);
          zoomResetButton.removeEventListener('click', onZoomResetClick);
          zoomOutButton.removeEventListener('click', onZoomOutClick);
        }
        document.removeEventListener('pointerdown', onDocumentPointerDown, true);
        document.removeEventListener('kt4-desktop-theme-change', onThemeChange);
        window.removeEventListener('kt4-desktop-theme-change', onThemeChange);
        if (root.parentElement) {
          root.parentElement.removeChild(root);
        }
        clearPortraitDockReserve();
        restoreComposerOffset(composerOffsetHost);
        restorePreviewOffsets();
        restoreOutgoingMessageOffsets();
        restoreHostPosition(toolbarHost);
        try {
          delete window.__kt4OpenSupportFeedbackDrawer;
        } catch (_error) {
          window.__kt4OpenSupportFeedbackDrawer = null;
        }
        try {
          delete window.__kt4OpenCustomerPortraitPanel;
          delete window.__kt4CloseCustomerPortraitPanel;
        } catch (_error) {
          window.__kt4OpenCustomerPortraitPanel = null;
          window.__kt4CloseCustomerPortraitPanel = null;
        }
        if (previousWorkspaceZoomSetter) {
          window.__kt4SetWorkspaceZoomState = previousWorkspaceZoomSetter;
        } else {
          try {
            delete window.__kt4SetWorkspaceZoomState;
          } catch (_error) {
            window.__kt4SetWorkspaceZoomState = null;
          }
        }
      }
    };

    updateWorkspaceZoomButtons();
    render();
    void refreshWorkspaceZoomState();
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
