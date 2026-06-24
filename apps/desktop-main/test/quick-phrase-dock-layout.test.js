'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const test = require('node:test');

const repoRoot = path.resolve(__dirname, '../../..');
const appPath = path.join(repoRoot, 'apps/desktop-renderer/src/App.tsx');
const cssPath = path.join(repoRoot, 'apps/desktop-renderer/src/styles.css');
const contractsPath = path.join(repoRoot, 'packages/contracts/src/quick-phrase.ts');
const desktopMainIndexPath = path.join(repoRoot, 'apps/desktop-main/src/index.ts');
const quickPhraseRuntimePath = path.join(repoRoot, 'apps/desktop-main/src/quick-phrase-runtime.ts');
const communicationClientPath = path.join(repoRoot, 'packages/communication/src/quick-phrase-client.ts');
const preloadPath = path.join(repoRoot, 'apps/desktop-preload/src/index.ts');
const quickPhraseClientPath = path.join(repoRoot, 'apps/desktop-renderer/src/quickPhraseClient.ts');
const quickPhraseWorkspacePath = path.join(repoRoot, 'apps/desktop-renderer/src/QuickPhraseWorkspace.tsx');
const quickPhrasePinMenuPath = path.join(repoRoot, 'apps/desktop-renderer/src/QuickPhrasePinMenu.tsx');
const socialQuickToolbarPath = path.join(repoRoot, 'apps/desktop-main/src/social-quick-toolbar-injection.ts');
const whatsappRuntimeInjectionPath = path.join(repoRoot, 'apps/desktop-main/src/whatsapp-runtime-injection.ts');
const telegramRuntimeInjectionPath = path.join(repoRoot, 'apps/desktop-main/src/telegram-runtime-injection.ts');

test('social quick phrase filters are configured from settings and rendered as compact chips', async () => {
  const appSource = await fs.readFile(appPath, 'utf8');
  const cssSource = await fs.readFile(cssPath, 'utf8');

  assert.match(appSource, /SOCIAL_QUICK_PHRASE_DOCK_PREFERENCES_STORAGE_PREFIX/);
  assert.match(appSource, /SOCIAL_QUICK_PHRASE_CONVERSATION_FILTER_STORAGE_PREFIX/);
  assert.match(appSource, /MAX_SOCIAL_QUICK_PHRASE_CONVERSATION_FILTER_RECORDS = 300/);
  assert.match(appSource, /socialQuickPhraseVisibleFilterChips/);
  assert.match(appSource, /platform-quick-phrase-dock__settings-menu/);
  assert.match(appSource, /platform-quick-phrase-dock__filter-chip-grid/);
  assert.match(appSource, /platform-quick-phrase-dock__filter-chip/);
  assert.match(appSource, /buildSocialQuickPhraseConversationFilterScopeKey/);
  assert.match(appSource, /readSocialQuickPhraseConversationFilterPreferences/);
  assert.match(appSource, /writeSocialQuickPhraseConversationFilterPreferences/);
  assert.match(appSource, /socialQuickPhraseSelectedTags/);
  assert.match(appSource, /quickPhraseMatchesSelectedTags/);
  assert.match(appSource, /selectedTags\.every/);
  assert.match(appSource, /quickPhraseMatchesSocialSearch/);
  assert.match(appSource, /quickPhraseMatchesSocialCategory/);
  assert.match(appSource, /buildSocialQuickPhraseLocalView/);
  assert.match(appSource, /showTagFilters/);
  assert.match(appSource, /showCategoryFilters/);
  assert.match(appSource, /hiddenTags/);
  assert.match(appSource, /hiddenCategories/);
  assert.match(appSource, /socialQuickPhraseSettingsView/);
  assert.match(appSource, /setSocialQuickPhraseSettingsView\('tags'\)/);
  assert.match(appSource, /setSocialQuickPhraseSettingsView\('categories'\)/);
  const chipsStart = appSource.indexOf('const socialQuickPhraseVisibleFilterChips');
  assert.notEqual(chipsStart, -1);
  const chipsSnippet = appSource.slice(chipsStart, appSource.indexOf('return chips;', chipsStart));
  assert.ok(
    chipsSnippet.indexOf('showCategoryFilters') < chipsSnippet.indexOf('showTagFilters'),
    'category filter chips should be rendered before tag chips'
  );
  const settingsRootStart = appSource.indexOf("socialQuickPhraseSettingsView === 'root'");
  assert.notEqual(settingsRootStart, -1);
  const settingsRootSnippet = appSource.slice(settingsRootStart, appSource.indexOf('</>', settingsRootStart));
  assert.ok(
    settingsRootSnippet.indexOf("setSocialQuickPhraseSettingsView('categories')") <
      settingsRootSnippet.indexOf("setSocialQuickPhraseSettingsView('tags')"),
    'category settings should appear before tag settings'
  );
  assert.match(appSource, /data-kind=\{chip\.kind\}/);
  assert.doesNotMatch(appSource, /const \[socialQuickPhraseTag,/);
  assert.doesNotMatch(appSource, /<Menu\.Sub|Menu\.Sub\.Dropdown/);
  assert.doesNotMatch(appSource, /socialQuickPhraseCategoryPanelExpanded/);
  assert.doesNotMatch(appSource, /setSocialQuickPhraseReplaceExisting/);
  assert.doesNotMatch(appSource, /全部显示|全部隐藏|Show all|Hide all/);
  assert.doesNotMatch(appSource, /<Select[\s\S]{0,900}socialQuickPhraseCategoryOptions/);
  assert.doesNotMatch(appSource, /<Select[\s\S]{0,900}socialQuickPhraseTagOptions/);
  assert.doesNotMatch(appSource, /标签：\$\{chip\.label\}|分类：\$\{chip\.label\}/);
  assert.doesNotMatch(appSource, /className="platform-quick-phrase-dock__category-select"/);
  assert.doesNotMatch(appSource, /platform-quick-phrase-dock__category-toggle/);
  assert.doesNotMatch(appSource, /platform-quick-phrase-dock__tag-select/);
  assert.match(cssSource, /grid-template-columns:\s*repeat\(auto-fit,\s*minmax\(96px,\s*1fr\)\)/);
  assert.match(cssSource, /platform-quick-phrase-dock__filter-chip\[data-kind='tag'\]/);
  assert.match(cssSource, /platform-quick-phrase-dock__filter-chip\[data-kind='category'\]/);
  assert.match(cssSource, /platform-quick-phrase-dock__settings-menu \.mantine-Menu-item\[data-selected='true'\]/);
  assert.match(cssSource, /text-overflow:\s*ellipsis/);
  assert.match(cssSource, /--kt4-window-surface/);
  assert.match(cssSource, /--kt4-window-text/);
  assert.match(cssSource, /max-height:\s*min\(420px,\s*calc\(100vh - 96px\)\)/);
  assert.doesNotMatch(cssSource, /platform-quick-phrase-dock__settings-menu[\s\S]{0,500}--inner-panel-bg/);
});

test('social quick phrase dock width is resizable and locally persisted', async () => {
  const appSource = await fs.readFile(appPath, 'utf8');
  const cssSource = await fs.readFile(cssPath, 'utf8');

  assert.match(appSource, /SOCIAL_QUICK_PHRASE_DOCK_WIDTH_STORAGE_PREFIX/);
  assert.match(appSource, /handleSocialQuickPhraseDockResizePointerDown/);
  assert.match(appSource, /window\.addEventListener\('pointermove'/);
  assert.match(appSource, /window\.requestAnimationFrame/);
  assert.match(appSource, /writeSocialQuickPhraseDockWidth\(currentWorkspaceUserId, width\)/);
  assert.match(appSource, /'--platform-side-dock-width': `\$\{socialQuickPhraseDockWidth\}px`/);
  assert.match(cssSource, /--platform-side-dock-width-current/);
  assert.match(cssSource, /platform-quick-phrase-dock__resize-handle/);
  assert.match(cssSource, /data-dock-resizing='true'/);
});

test('workspace zoom controls live in the host platform tool rail and status bar shows runtime device metrics', async () => {
  const appSource = await fs.readFile(appPath, 'utf8');
  const cssSource = await fs.readFile(cssPath, 'utf8');
  const toolbarSource = await fs.readFile(socialQuickToolbarPath, 'utf8');
  const desktopMainIndexSource = await fs.readFile(desktopMainIndexPath, 'utf8');
  const preloadSource = await fs.readFile(preloadPath, 'utf8');
  const whatsappSource = await fs.readFile(whatsappRuntimeInjectionPath, 'utf8');
  const telegramSource = await fs.readFile(telegramRuntimeInjectionPath, 'utf8');

  assert.doesNotMatch(appSource, /workspace-statusbar__zoom-button/);
  assert.doesNotMatch(appSource, /workspace-statusbar__zoom-value/);
  assert.doesNotMatch(cssSource, /workspace-statusbar__zoom/);
  assert.match(appSource, /workspace-statusbar__device/);
  assert.match(appSource, /workspace-statusbar__architecture/);
  assert.match(appSource, /workspace-statusbar__gpu/);
  assert.match(appSource, /workspace-statusbar__memory/);
  assert.match(appSource, /IconCircuitCell/);
  assert.match(appSource, /GpuCardStatusIcon/);
  assert.match(appSource, /IconZoomIn/);
  assert.match(appSource, /IconZoomOut/);
  assert.match(appSource, /platform-tool-rail__zoom/);
  assert.match(appSource, /platform-tool-rail__zoom-value/);
  assert.match(appSource, /workspaceZoomPercent/);
  assert.match(appSource, /重置为 100%/);
  assert.match(appSource, /size=\{32\}/);
  assert.match(appSource, /handleWorkspaceZoomStep\(0\.1\)/);
  assert.match(appSource, /handleWorkspaceZoomStep\(-0\.1\)/);
  assert.match(appSource, /onClick=\{handleWorkspaceZoomReset\}/);
  assert.doesNotMatch(appSource, /isWorkspaceZoomAtDefault/);
  assert.match(cssSource, /platform-tool-rail__zoom\s*\{[\s\S]*margin-top:\s*auto/);
  assert.match(cssSource, /platform-tool-rail__zoom\s*\{[\s\S]*border-radius:\s*13px/);
  assert.match(cssSource, /platform-tool-rail__zoom > span:not\(:last-child\)/);
  assert.match(cssSource, /platform-tool-rail__zoom-button\s*\{[\s\S]*width:\s*32px !important/);
  assert.match(cssSource, /platform-tool-rail__zoom-value/);
  assert.match(cssSource, /platform-tool-rail__zoom-value\s*\{[\s\S]*display:\s*flex !important/);
  assert.match(cssSource, /platform-tool-rail__zoom-value\s*\{[\s\S]*align-items:\s*center !important/);
  assert.match(cssSource, /platform-tool-rail__zoom-value\s*\{[\s\S]*justify-content:\s*center !important/);
  assert.match(cssSource, /font-variant-numeric:\s*tabular-nums/);
  assert.doesNotMatch(appSource, /IconDeviceDesktop/);
  assert.match(appSource, /gpuAccelerationSnapshot\?\.accelerated === true/);

  assert.match(toolbarSource, /const enableWorkspaceZoom = featureConfig\.workspaceZoom !== false && featureConfig\.zoom !== false/);
  assert.match(toolbarSource, /const showRail = featureConfig\.rail !== false \|\| enableWorkspaceZoom/);
  assert.match(toolbarSource, /kt4-social-quick-toolbar__zoom/);
  assert.match(toolbarSource, /createZoomInIconMarkup/);
  assert.match(toolbarSource, /createZoomResetIconMarkup/);
  assert.match(toolbarSource, /createZoomOutIconMarkup/);
  assert.match(toolbarSource, /margin-top:auto/);
  assert.match(toolbarSource, /if \(enableWorkspaceZoom\) \{\s*rail\.appendChild\(zoomControls\);/);
  assert.doesNotMatch(toolbarSource, /if \(showRail\) \{\s*rail\.appendChild\(zoomControls\);/);
  assert.match(toolbarSource, /requestWorkspaceZoom\('increase'\)/);
  assert.match(toolbarSource, /requestWorkspaceZoom\('reset'\)/);
  assert.match(toolbarSource, /requestWorkspaceZoom\('decrease'\)/);
  assert.match(toolbarSource, /window\.__kt4SetWorkspaceZoomState/);
  assert.match(whatsappSource, /workspaceZoom:\s*false,\s*zoom:\s*false/);
  assert.match(telegramSource, /workspaceZoom:\s*false,\s*zoom:\s*false/);

  assert.match(preloadSource, /RuntimeWorkspaceZoomState/);
  assert.match(preloadSource, /runtime-get-workspace-zoom-state/);
  assert.match(preloadSource, /runtime-request-workspace-zoom/);
  assert.match(desktopMainIndexSource, /buildRuntimeWorkspaceZoomState/);
  assert.match(desktopMainIndexSource, /runtime-get-workspace-zoom-state/);
  assert.match(desktopMainIndexSource, /runtime-request-workspace-zoom/);
  assert.match(desktopMainIndexSource, /emitRuntimeWorkspaceZoomStateToAllWebContents/);
  assert.match(whatsappSource, /getWorkspaceZoomState: \(\) => bridge\.getWorkspaceZoomState\(\)/);
  assert.match(whatsappSource, /requestWorkspaceZoom: \(args\) => bridge\.requestWorkspaceZoom\(args\)/);
  assert.match(telegramSource, /getWorkspaceZoomState: \(\) => bridge\.getWorkspaceZoomState\(\)/);
  assert.match(telegramSource, /requestWorkspaceZoom: \(args\) => bridge\.requestWorkspaceZoom\(args\)/);
});

test('social quick phrase conversation switch uses scoped runtime cache without clearing the list', async () => {
  const appSource = await fs.readFile(appPath, 'utf8');

  assert.match(appSource, /MAX_SOCIAL_QUICK_PHRASE_RUNTIME_SCOPE_CACHE_ENTRIES = 200/);
  assert.match(appSource, /MAX_SOCIAL_QUICK_PHRASE_LIST_CACHE_ENTRIES = 40/);
  assert.match(appSource, /SOCIAL_QUICK_PHRASE_LOCAL_CACHE_PAGE_SIZE = 200/);
  assert.match(appSource, /socialQuickPhraseConversationFilterCacheRef/);
  assert.match(appSource, /socialQuickPhraseLastStableFilterScopeRef/);
  assert.match(appSource, /socialQuickPhraseListCacheRef/);
  assert.match(appSource, /socialQuickPhraseAllListSnapshot/);
  assert.match(appSource, /socialQuickPhraseSentStateCacheRef/);
  assert.match(appSource, /touchLimitedMapEntry/);
  assert.match(appSource, /getLimitedMapEntry/);
  assert.match(appSource, /buildSocialQuickPhraseListCacheKey/);
  assert.match(appSource, /socialQuickPhraseRawConversationFilterScopeKey/);
  assert.match(appSource, /socialQuickPhraseConversationFilterScopeStable/);
  assert.match(appSource, /socialQuickPhraseListReadyForFilterValidation/);
  assert.match(appSource, /commitSocialQuickPhraseConversationFilterPreferences/);
  assert.match(appSource, /readSocialQuickPhraseConversationFilterPreferencesByScopeKey/);

  const conversationKeyStart = appSource.indexOf('const socialQuickPhraseConversationKey = useMemo');
  assert.notEqual(conversationKeyStart, -1);
  const conversationKeySnippet = appSource.slice(
    conversationKeyStart,
    appSource.indexOf('const socialQuickPhraseConversationFilterScopeKey', conversationKeyStart)
  );
  assert.ok(
    conversationKeySnippet.indexOf('socialQuickPhraseCurrentConversationDecoration?.peerId') <
      conversationKeySnippet.indexOf('currentConversation?.peerId'),
    'runtime conversation event should be preferred before summary fallback'
  );

  const effectiveScopeStart = appSource.indexOf('const socialQuickPhraseConversationFilterScopeKey = useMemo');
  assert.notEqual(effectiveScopeStart, -1);
  const effectiveScopeSnippet = appSource.slice(
    effectiveScopeStart,
    appSource.indexOf('const socialQuickPhraseConversationFilterScopeStable', effectiveScopeStart)
  );
  assert.match(effectiveScopeSnippet, /if \(socialQuickPhraseRawConversationFilterScopeKey\)/);
  assert.match(effectiveScopeSnippet, /socialQuickPhraseLastStableFilterScopeRef\.current\.get/);

  const filterHydrationStart = appSource.indexOf('useLayoutEffect(() => {\n    socialQuickPhraseConversationFilterHydratingScopeRef.current');
  assert.notEqual(filterHydrationStart, -1);
  const filterHydrationSnippet = appSource.slice(
    filterHydrationStart,
    appSource.indexOf('const commitSocialQuickPhraseConversationFilterPreferences', filterHydrationStart)
  );
  const invalidFilterScopeSnippet = appSource.slice(
    filterHydrationStart,
    appSource.indexOf('const cachedPreferences', filterHydrationStart)
  );
  assert.doesNotMatch(invalidFilterScopeSnippet, /setSocialQuickPhraseCategoryFilter/);
  assert.doesNotMatch(invalidFilterScopeSnippet, /setSocialQuickPhraseSelectedTags/);
  assert.match(filterHydrationSnippet, /getLimitedMapEntry\(\s*socialQuickPhraseConversationFilterCacheRef\.current/);
  assert.match(filterHydrationSnippet, /readSocialQuickPhraseConversationFilterPreferencesByScopeKey/);
  assert.match(filterHydrationSnippet, /touchLimitedMapEntry\(\s*socialQuickPhraseConversationFilterCacheRef\.current/);
  assert.doesNotMatch(filterHydrationSnippet, /writeSocialQuickPhraseConversationFilterPreferences/);

  const commitFilterStart = appSource.indexOf('const commitSocialQuickPhraseConversationFilterPreferences = useCallback');
  assert.notEqual(commitFilterStart, -1);
  const commitFilterSnippet = appSource.slice(
    commitFilterStart,
    appSource.indexOf('useEffect(() => {\n    if (!socialQuickPhraseDockOpen', commitFilterStart)
  );
  assert.match(commitFilterSnippet, /!socialQuickPhraseConversationFilterScopeStable/);
  assert.match(commitFilterSnippet, /!socialQuickPhraseRawConversationFilterScopeKey/);
  assert.match(commitFilterSnippet, /touchLimitedMapEntry\(\s*socialQuickPhraseConversationFilterCacheRef\.current/);
  assert.match(commitFilterSnippet, /writeSocialQuickPhraseConversationFilterPreferences/);

  const listLoadStart = appSource.indexOf('const requestSeq = socialQuickPhraseListRequestSeqRef.current + 1');
  assert.notEqual(listLoadStart, -1);
  const listLoadSnippet = appSource.slice(listLoadStart, appSource.indexOf('return () => {', listLoadStart));
  assert.match(listLoadSnippet, /const cachedList = getLimitedMapEntry\(socialQuickPhraseListCacheRef\.current, listCacheKey\)/);
  assert.match(listLoadSnippet, /setSocialQuickPhraseAllListSnapshot\(cachedList\)/);
  assert.match(listLoadSnippet, /setSocialQuickPhraseLoading\(true\)/);
  assert.match(listLoadSnippet, /socialQuickPhraseListRequestSeqRef\.current !== requestSeq/);
  assert.match(listLoadSnippet, /touchLimitedMapEntry\(\s*socialQuickPhraseListCacheRef\.current/);
  assert.match(listLoadSnippet, /loadAllPhrasePages/);
  assert.match(listLoadSnippet, /userId: currentWorkspaceUserId/);
  assert.match(listLoadSnippet, /platform: selectedPlatform/);
  assert.match(listLoadSnippet, /limit: SOCIAL_QUICK_PHRASE_LOCAL_CACHE_PAGE_SIZE/);
  assert.doesNotMatch(listLoadSnippet, /socialQuickPhraseQuery/);
  assert.doesNotMatch(listLoadSnippet, /socialQuickPhraseSelectedTags/);
  assert.doesNotMatch(listLoadSnippet, /socialQuickPhraseCategoryFilter/);

  const localViewStart = appSource.indexOf('const view = buildSocialQuickPhraseLocalView');
  assert.notEqual(localViewStart, -1);
  const localViewSnippet = appSource.slice(localViewStart, appSource.indexOf('setSocialQuickPhraseError(null);', localViewStart));
  assert.match(localViewSnippet, /query: socialQuickPhraseQuery/);
  assert.match(localViewSnippet, /categoryFilter: socialQuickPhraseCategoryFilter/);
  assert.match(localViewSnippet, /selectedTags: socialQuickPhraseSelectedTags/);
  assert.doesNotMatch(localViewSnippet, /quickPhraseClient/);

  const categoryValidationStart = appSource.indexOf(
    'useEffect(() => {\n    if (socialQuickPhraseCategoryFilter === SOCIAL_QUICK_PHRASE_FILTER_ALL) {\n      return;\n    }\n    if (!socialQuickPhraseListReadyForFilterValidation)'
  );
  assert.notEqual(categoryValidationStart, -1);
  const categoryValidationSnippet = appSource.slice(
    categoryValidationStart,
    appSource.indexOf('if (!socialQuickPhraseSelectedTags.length)', categoryValidationStart)
  );
  assert.match(categoryValidationSnippet, /!socialQuickPhraseListReadyForFilterValidation/);
  assert.match(categoryValidationSnippet, /socialQuickPhraseAllListSnapshot/);
  assert.match(categoryValidationSnippet, /buildSocialQuickPhraseCategoryOptions/);
  assert.match(categoryValidationSnippet, /setSocialQuickPhraseCategoryFilter\(SOCIAL_QUICK_PHRASE_FILTER_ALL\)/);

  const filterChipHandlerStart = appSource.indexOf('const handleSocialQuickPhraseFilterChipClick = useCallback');
  assert.notEqual(filterChipHandlerStart, -1);
  const filterChipHandlerSnippet = appSource.slice(
    filterChipHandlerStart,
    appSource.indexOf('const setSocialQuickPhraseSortMode', filterChipHandlerStart)
  );
  assert.match(filterChipHandlerSnippet, /commitSocialQuickPhraseConversationFilterPreferences/);
  assert.match(filterChipHandlerSnippet, /setSocialQuickPhraseSelectedTags\(nextTags\)/);
  assert.match(filterChipHandlerSnippet, /setSocialQuickPhraseCategoryFilter\(nextCategoryFilter\)/);
  assert.doesNotMatch(filterChipHandlerSnippet, /setSocialQuickPhraseSelectedTags\(\(current\)/);
  assert.doesNotMatch(filterChipHandlerSnippet, /setSocialQuickPhraseCategoryFilter\(\(current\)/);

  const sendStateStart = appSource.indexOf('const cachedSnapshot = socialQuickPhraseSendScopeKey');
  assert.notEqual(sendStateStart, -1);
  const sendStateSnippet = appSource.slice(sendStateStart, appSource.indexOf('return () => {', sendStateStart));
  assert.match(sendStateSnippet, /getLimitedMapEntry\(socialQuickPhraseSentStateCacheRef\.current, socialQuickPhraseSendScopeKey\)/);
  assert.match(sendStateSnippet, /areSocialQuickPhraseSendStateRecordsEqual/);
  assert.match(sendStateSnippet, /touchLimitedMapEntry\(\s*socialQuickPhraseSentStateCacheRef\.current/);
  assert.doesNotMatch(sendStateSnippet, /setSocialQuickPhraseSentStateSnapshot\(\{ scopeKey: requestScopeKey, states: \{\} \}\)/);

  const platformResetStart = appSource.indexOf('useLayoutEffect(() => {\n    setSocialQuickPhraseQuery(\'\');');
  assert.notEqual(platformResetStart, -1);
  const platformResetEndMarker = '  }, [currentWorkspaceUserId, selectedPlatform]);';
  const platformResetEnd = appSource.indexOf(platformResetEndMarker, platformResetStart);
  assert.notEqual(platformResetEnd, -1);
  const platformResetSnippet = appSource.slice(platformResetStart, platformResetEnd + platformResetEndMarker.length);
  assert.match(platformResetSnippet, /socialQuickPhraseListCacheRef\.current\.clear\(\)/);
  assert.match(platformResetSnippet, /setSocialQuickPhraseAllListSnapshot\(null\)/);
  assert.match(platformResetSnippet, /setSocialQuickPhraseLoading\(false\)/);
  assert.doesNotMatch(platformResetSnippet, /setSocialQuickPhraseSentStateSnapshot\(\{ scopeKey: '', states: \{\} \}\)/);
  assert.doesNotMatch(platformResetSnippet, /selectedInstance\?\.instanceId/);

  const instanceResetStart = appSource.indexOf(
    'useEffect(() => {\n    setSocialQuickPhraseFeedback(\'\');',
    platformResetEnd
  );
  assert.notEqual(instanceResetStart, -1);
  const instanceResetEndMarker = '  }, [selectedInstance?.instanceId]);';
  const instanceResetEnd = appSource.indexOf(instanceResetEndMarker, instanceResetStart);
  assert.notEqual(instanceResetEnd, -1);
  const instanceResetSnippet = appSource.slice(instanceResetStart, instanceResetEnd + instanceResetEndMarker.length);
  assert.doesNotMatch(instanceResetSnippet, /setSocialQuickPhraseSentStateSnapshot\(\{ scopeKey: '', states: \{\} \}\)/);
  assert.match(instanceResetSnippet, /setSocialQuickPhraseSendingState\(null\)/);
  assert.doesNotMatch(instanceResetSnippet, /socialQuickPhraseListCacheRef/);
  assert.doesNotMatch(instanceResetSnippet, /setSocialQuickPhraseAllListSnapshot/);
  assert.doesNotMatch(instanceResetSnippet, /setSocialQuickPhraseItems/);
  assert.doesNotMatch(instanceResetSnippet, /socialQuickPhraseConversationKey/);
  assert.doesNotMatch(instanceResetSnippet, /socialQuickPhraseSendScopeKey/);
});

test('social quick phrase sorting is global and custom reorder is guarded', async () => {
  const appSource = await fs.readFile(appPath, 'utf8');
  const cssSource = await fs.readFile(cssPath, 'utf8');
  const contractsSource = await fs.readFile(contractsPath, 'utf8');
  const desktopMainIndexSource = await fs.readFile(desktopMainIndexPath, 'utf8');
  const runtimeSource = await fs.readFile(quickPhraseRuntimePath, 'utf8');
  const communicationClientSource = await fs.readFile(communicationClientPath, 'utf8');
  const preloadSource = await fs.readFile(preloadPath, 'utf8');
  const rendererClientSource = await fs.readFile(quickPhraseClientPath, 'utf8');
  const workspaceSource = await fs.readFile(quickPhraseWorkspacePath, 'utf8');
  const pinMenuSource = await fs.readFile(quickPhrasePinMenuPath, 'utf8');

  assert.match(contractsSource, /sortBy\?: 'createdAt' \| 'sortOrder'/);
  assert.match(contractsSource, /sortDirection\?: 'asc' \| 'desc'/);
  assert.match(contractsSource, /supportsReorder\?: boolean/);
  assert.match(contractsSource, /supportsPinned\?: boolean/);
  assert.match(contractsSource, /supportsAnchorMove\?: boolean/);
  assert.match(contractsSource, /type QuickPhrasePinScopeV1 = 'global' \| 'category'/);
  assert.match(contractsSource, /type QuickPhraseReorderScopeV1 =/);
  assert.match(contractsSource, /pinned\?: boolean/);
  assert.match(contractsSource, /pinScope\?: QuickPhrasePinScopeV1/);
  assert.match(contractsSource, /pinnedAt\?: string/);
  assert.match(contractsSource, /pinnedSortOrder\?: number/);
  assert.match(contractsSource, /pinnedFirst\?: boolean/);
  assert.match(contractsSource, /interface SetQuickPhrasePinnedRequestV1/);
  assert.match(contractsSource, /interface MoveQuickPhraseRequestV1/);
  assert.match(communicationClientSource, /sortBy: args\.sortBy === 'createdAt' \|\| args\.sortBy === 'sortOrder'/);
  assert.match(communicationClientSource, /args\.sortBy === 'pinnedSortOrder'/);
  assert.match(communicationClientSource, /pinnedFirst: typeof args\.pinnedFirst === 'boolean'/);
  assert.match(communicationClientSource, /QUICK_PHRASE_API_PREFIX\}\/\$\{encodeURIComponent\(phraseId\)\}\/pin/);
  assert.match(communicationClientSource, /QUICK_PHRASE_API_PREFIX\}\/\$\{encodeURIComponent\(phraseId\)\}\/move/);
  assert.match(runtimeSource, /args\.sortBy \?\? ''/);
  assert.match(runtimeSource, /args\.sortDirection \?\? ''/);
  assert.match(runtimeSource, /supportsReorder: true/);
  assert.match(runtimeSource, /supportsPinned: true/);
  assert.match(runtimeSource, /supportsAnchorMove: true/);
  assert.match(runtimeSource, /quick-phrase-pin-update-fallback/);
  assert.match(runtimeSource, /quick_phrase_pin_requires_server_support/);
  assert.match(runtimeSource, /quick_phrase_pin_scope_requires_server_support/);
  assert.match(runtimeSource, /pinScope: payload\.pinScope/);
  assert.match(desktopMainIndexSource, /request\.sortBy === 'pinnedSortOrder'/);
  assert.match(desktopMainIndexSource, /pinnedFirst: typeof request\.pinnedFirst === 'boolean'/);
  assert.match(preloadSource, /quick-phrase-set-pinned/);
  assert.match(preloadSource, /quick-phrase-move/);
  assert.match(preloadSource, /sortBy: args\?\.sortBy/);
  assert.match(preloadSource, /sortDirection: args\?\.sortDirection/);
  assert.match(preloadSource, /pinnedFirst: args\?\.pinnedFirst/);
  assert.match(rendererClientSource, /supportsQuickPhrasePinned/);
  assert.match(rendererClientSource, /supportsQuickPhraseReorder/);
  assert.match(rendererClientSource, /setPinned\(phraseId: string/);
  assert.match(rendererClientSource, /movePhrase\(phraseId: string/);

  assert.match(appSource, /type SocialQuickPhraseSortMode = 'created_desc' \| 'created_asc' \| 'custom'/);
  assert.match(appSource, /pinnedFirst: true/);
  assert.match(appSource, /compareQuickPhrasePinnedPriority/);
  assert.match(appSource, /resolveQuickPhrasePinScope/);
  assert.match(appSource, /function isQuickPhraseGloballyPinned/);
  assert.match(appSource, /quickPhraseMatchesSocialCategory/);
  assert.match(appSource, /isQuickPhraseGloballyPinned\(phrase\)/);
  assert.match(appSource, /buildSocialQuickPhraseLocalView/);
  assert.match(appSource, /resolveSocialQuickPhraseReorderScope/);
  assert.match(appSource, /handleSetSocialQuickPhrasePinned/);
  assert.match(appSource, /quickPhraseClient\.setPinned/);
  assert.match(appSource, /pinScope/);
  assert.match(appSource, /socialQuickPhrasePinPendingId/);
  assert.match(appSource, /setSocialQuickPhrasePinPendingId/);
  assert.match(appSource, /supportsQuickPhrasePinned\(quickPhraseCapability\)/);
  assert.match(appSource, /data-pinned=\{phrase\.pinned === true \? 'true' : 'false'\}/);
  assert.match(appSource, /<QuickPhrasePinMenu/);
  assert.match(appSource, /dropdownClassName="platform-quick-phrase-dock__pin-menu"/);
  assert.match(appSource, /pending=\{socialQuickPhrasePinPendingId === phrase\.id\}/);
  assert.match(appSource, /socialQuickPhraseCanDragReorder/);
  assert.match(appSource, /supportsQuickPhraseReorder\(quickPhraseCapability\)/);
  assert.match(appSource, /socialQuickPhraseItems\.length >= socialQuickPhraseTotal/);
  assert.match(appSource, /closest\('\[data-quick-phrase-drag-handle="true"\]'\)/);
  assert.match(appSource, /socialQuickPhraseSelectedTags\.length === 0/);
  assert.match(appSource, /socialQuickPhraseDragReorderDisabledReason/);
  assert.match(appSource, /socialQuickPhraseDragReorderTooltip/);
  assert.match(appSource, /可用条件：切换到自定义排序、清空搜索、取消标签筛选、等待列表完整加载/);
  assert.match(appSource, /<Tooltip[\s\S]{0,500}socialQuickPhraseDragReorderTooltip/);
  assert.match(appSource, /interface SocialQuickPhraseSendStateSnapshot/);
  assert.match(appSource, /interface SocialQuickPhraseSendingState/);
  assert.match(appSource, /buildSocialQuickPhraseSendScopeKey/);
  assert.match(appSource, /quickPhraseSendStateMatchesScope/);
  assert.match(appSource, /const \[socialQuickPhraseSendingState, setSocialQuickPhraseSendingState\] = useState<SocialQuickPhraseSendingState \| null>\(null\)/);
  assert.doesNotMatch(appSource, /const \[socialQuickPhraseSendingId,/);
  assert.match(appSource, /const \[socialQuickPhraseSentStateSnapshot, setSocialQuickPhraseSentStateSnapshot\]/);
  assert.doesNotMatch(appSource, /const \[socialQuickPhraseSentStates,/);
  assert.match(appSource, /socialQuickPhraseSendScopeKeyRef\.current !== requestScopeKey/);
  assert.match(appSource, /quickPhraseSendStateMatchesScope\(state/);
  assert.match(appSource, /setSocialQuickPhraseSentStateSnapshot\(\{ scopeKey: requestScopeKey, states: nextStates \}\)/);
  assert.match(appSource, /setSocialQuickPhraseSendingState\(\{ scopeKey: sendingScopeKey, phraseId: phrase\.id \}\)/);
  assert.match(appSource, /current\?\.scopeKey === sendingScopeKey && current\.phraseId === phrase\.id/);
  assert.match(appSource, /const socialQuickPhraseCurrentScopeSending/);
  assert.match(appSource, /socialQuickPhraseSendingState\?\.scopeKey === socialQuickPhraseSendScopeKey/);
  assert.match(appSource, /const sending = socialQuickPhraseCurrentScopeSending\?\.phraseId === phrase\.id/);
  assert.match(appSource, /socialQuickPhraseCurrentScopeSending \|\| socialQuickPhraseReordering/);
  assert.match(appSource, /socialQuickPhraseSentStateSnapshot\.scopeKey === socialQuickPhraseSendScopeKey/);
  assert.match(appSource, /quickPhraseSendStateMatchesScope\(candidateSendState/);
  assert.match(appSource, /data-selected=\{socialQuickPhraseSortMode === 'created_desc' \? 'true' : 'false'\}/);
  const dockItemStart = appSource.indexOf('className="platform-quick-phrase-dock__item"');
  assert.notEqual(dockItemStart, -1);
  const dockItemSnippet = appSource.slice(dockItemStart, appSource.indexOf('onDragOver=', dockItemStart));
  assert.match(dockItemSnippet, /draggable=\{false\}/);
  assert.doesNotMatch(dockItemSnippet, /onDragStart=/);
  const dockHandleStart = appSource.indexOf('className="platform-quick-phrase-dock__drag-handle"');
  assert.notEqual(dockHandleStart, -1);
  const beforeDockHandleSnippet = appSource.slice(Math.max(0, dockHandleStart - 180), dockHandleStart);
  assert.doesNotMatch(beforeDockHandleSnippet, /socialQuickPhraseCanDragReorder \? \(/);
  const dockHandleSnippet = appSource.slice(dockHandleStart, appSource.indexOf('<IconGripVertical', dockHandleStart));
  assert.match(dockHandleSnippet, /draggable=\{socialQuickPhraseCanDragReorder\}/);
  assert.match(dockHandleSnippet, /data-quick-phrase-drag-handle="true"/);
  assert.match(dockHandleSnippet, /title=\{socialQuickPhraseDragReorderTooltip\}/);
  assert.match(dockHandleSnippet, /onDragStart=\{\(event\) => handleSocialQuickPhraseDragStart\(event, phrase\)\}/);
  assert.match(appSource, /scope: sourceScope/);
  assert.match(appSource, /pinned_global/);
  assert.match(appSource, /pinned_category/);
  assert.match(appSource, /SOCIAL_QUICK_PHRASE_FILTER_UNCATEGORIZED \? 'unpinned' : 'global'/);
  const appPinPriorityStart = appSource.indexOf('function resolveQuickPhrasePinnedPriority');
  assert.notEqual(appPinPriorityStart, -1);
  const appPinPrioritySnippet = appSource.slice(appPinPriorityStart, appSource.indexOf('function isQuickPhrasePinnedInSocialContext', appPinPriorityStart));
  assert.ok(
    appPinPrioritySnippet.indexOf('isQuickPhraseGloballyPinned') <
      appPinPrioritySnippet.indexOf('normalizeSocialQuickPhraseCategoryKey'),
    'global pinned quick phrases should outrank category pinned phrases before category matching'
  );
  assert.match(workspaceSource, /handleSetPhrasePinned/);
  assert.match(workspaceSource, /quickPhraseClient\.setPinned/);
  assert.match(workspaceSource, /function isQuickPhraseGloballyPinned/);
  assert.match(workspaceSource, /pinPendingPhraseId/);
  assert.match(workspaceSource, /setPinPendingPhraseId/);
  assert.match(workspaceSource, /resolveQuickPhraseReorderScope/);
  assert.match(workspaceSource, /return categoryContextKey && categoryContextKey !== UNCATEGORIZED_KEY \? 'category' : 'unpinned'/);
  assert.match(workspaceSource, /scope === 'category' \|\| scope === 'pinned_category'/);
  assert.match(workspaceSource, /supportsQuickPhrasePinned\(capability\)/);
  assert.match(workspaceSource, /data-pinned=\{phrase\.pinned === true \? 'true' : 'false'\}/);
  assert.match(workspaceSource, /<QuickPhrasePinMenu/);
  assert.match(workspaceSource, /dropdownClassName="quick-phrase-tree-pin-menu"/);
  assert.match(workspaceSource, /pending=\{pinPendingPhraseId === phrase\.id\}/);
  assert.match(workspaceSource, /categoryId: scope === 'category' \|\| scope === 'pinned_category'/);
  assert.match(workspaceSource, /closest\('\[data-quick-phrase-tree-drag-handle="true"\]'\)/);
  assert.match(workspaceSource, /className="quick-phrase-tree-phrase-row"[\s\S]{0,180}draggable=\{false\}/);
  assert.match(workspaceSource, /data-quick-phrase-tree-drag-handle="true"/);
  assert.match(workspaceSource, /draggable=\{canReorder && !saving\}/);
  assert.doesNotMatch(workspaceSource, /canReorder[\s\S]{0,500}statusFilter === 'all'/);
  assert.doesNotMatch(workspaceSource, /handleMovePhrase/);
  assert.doesNotMatch(workspaceSource, /IconChevronUp/);
  assert.match(pinMenuSource, /export function resolveQuickPhrasePinScope/);
  assert.match(pinMenuSource, /export function QuickPhrasePinMenu/);
  assert.match(pinMenuSource, /data-window-theme=\{theme\}/);
  assert.match(pinMenuSource, /data-selected=\{globalSelected \? 'true' : 'false'\}/);
  assert.match(pinMenuSource, /data-selected=\{categorySelected \? 'true' : 'false'\}/);
  assert.match(pinMenuSource, /disabled=\{busy \|\| globalSelected\}/);
  assert.match(pinMenuSource, /disabled=\{busy \|\| categorySelected \|\| !hasCategoryScope\}/);
  assert.match(pinMenuSource, /IconPinned size=\{iconSize\}/);
  assert.match(pinMenuSource, /IconPinnedOff/);
  assert.match(pinMenuSource, /Set a category before pinning in category/);
  assert.match(cssSource, /--kt4-window-muted:/);
  assert.match(cssSource, /platform-quick-phrase-dock__sort-toggle[\s\S]{0,360}--kt4-window-surface-soft/);
  assert.match(cssSource, /platform-quick-phrase-dock__sort-toggle[\s\S]{0,520}--kt4-window-text-muted/);
  assert.doesNotMatch(cssSource, /platform-quick-phrase-dock__sort-toggle\[data-direction='desc'\][\s\S]{0,260}--kt4-window-accent/);
  assert.match(cssSource, /platform-quick-phrase-dock__drag-handle/);
  assert.doesNotMatch(cssSource, /platform-quick-phrase-dock__item\[data-draggable='true'\][\s\S]{0,120}cursor: grab/);
  assert.match(cssSource, /platform-quick-phrase-dock__drag-handle\[data-disabled='false'\][\s\S]{0,120}cursor: grab/);
  assert.match(cssSource, /platform-quick-phrase-dock__drag-handle\[data-disabled='true'\]/);
  assert.match(cssSource, /platform-quick-phrase-dock__item\[data-drag-over='true'\]::before/);
  assert.match(cssSource, /platform-quick-phrase-dock__item\[data-pinned='true'\]/);
  assert.match(cssSource, /platform-quick-phrase-dock__item-pin/);
  assert.match(cssSource, /platform-quick-phrase-dock__item-pin\[data-pinned='true'\]/);
  assert.match(cssSource, /platform-quick-phrase-dock__pin-menu/);
  assert.match(cssSource, /quick-phrase-tree-pin-menu/);
  assert.match(cssSource, /platform-quick-phrase-dock__pin-menu \.mantine-Menu-item\[data-selected='true'\]/);
  assert.match(cssSource, /quick-phrase-tree-pin-menu \.mantine-Menu-item\[data-selected='true'\]/);
  assert.match(cssSource, /platform-quick-phrase-dock__pin-menu \.mantine-Menu-item\[data-selected='true'\]\[data-disabled='true'\]/);
  assert.match(cssSource, /quick-phrase-tree-phrase-row\[data-pinned='true'\]/);
  assert.match(cssSource, /quick-phrase-tree-pin-button\[data-pinned='true'\]/);
  assert.doesNotMatch(cssSource, /quick-phrase-tree-phrase-row\[data-draggable='true'\][\s\S]{0,120}cursor: grab/);
  assert.match(cssSource, /quick-phrase-tree-drag-handle\[data-disabled='false'\][\s\S]{0,120}cursor: grab/);
  assert.match(cssSource, /quick-phrase-tree-drag-handle\[data-disabled='true'\]/);
});
