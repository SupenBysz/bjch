const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const repoRoot = path.join(__dirname, '../../..');

function readMainSource() {
  return fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
}

function sourceSection(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, `${startMarker} should exist`);
  const end = source.indexOf(endMarker, start + startMarker.length);
  assert.notEqual(end, -1, `${endMarker} should exist after ${startMarker}`);
  return source.slice(start, end);
}

test('workspace recovery uses snapshot detector and input guard before destructive actions', () => {
  const source = readMainSource();

  assert.match(source, /interface WorkspaceBrowserRecoveryDetectorSnapshot/);
  assert.match(source, /interface WorkspaceBrowserRecoveryInputSnapshot/);
  assert.match(source, /function buildWorkspaceRecoverySnapshotScript\(platform: string\)/);
  assert.match(source, /hasMessageList/);
  assert.match(source, /hasComposer/);
  assert.match(source, /hasRuntimeInstalled/);
  assert.match(source, /hasConversationSnapshot/);
  assert.match(source, /hasTakeoverPrompt/);
  assert.match(source, /hasRealBusinessSignal/);
  assert.match(source, /responseStatus/);
  assert.match(source, /draftLength/);
  assert.match(source, /nativeDraftLength/);
  assert.match(source, /composing/);
  assert.match(source, /function hasWorkspaceBrowserBlockingInput/);
  assert.match(source, /blockedReason: buildWorkspaceBrowserRecoveryBlockedReason/);
});

test('workspace recovery no longer treats normal WhatsApp copy as a standalone broken-login trigger', () => {
  const source = readMainSource();
  const snapshotSection = sourceSection(
    source,
    'function buildWorkspaceRecoverySnapshotScript(platform: string)',
    'async function readWorkspaceRecoverySnapshot'
  );

  assert.match(snapshotSection, /const hasNormalSignal = !!\(/);
  assert.match(snapshotSection, /hasConversationSnapshot/);
  assert.match(snapshotSection, /const hasRealBusinessSignal = hasNormalSignal/);
  assert.match(snapshotSection, /\/facebook\\s\*\\\|\\s\*error\/i\.test\(title\)/);
  assert.match(snapshotSection, /\/sorry,\\s\*something\\s\+went\\s\+wrong\/i\.test\(text\)/);
  assert.match(snapshotSection, /responseStatus !== null && responseStatus >= 400/);
  assert.match(snapshotSection, /&&\n\s+looksLikeLoginSurface;/);
  assert.match(snapshotSection, /!hasRealBusinessSignal &&/);
  assert.doesNotMatch(snapshotSection, /looksLikeLoginSurface\)\s*;/);

  const normalSignalSection = sourceSection(
    snapshotSection,
    'const hasNormalSignal = !!(',
    'const hasRealBusinessSignal = hasNormalSignal'
  );
  assert.doesNotMatch(normalSignalSection, /hasRuntimeInstalled/);
});

test('workspace recovery removed automatic cache clearing and reloadIgnoringCache from platform recovery', () => {
  const source = readMainSource();
  const recoverySection = sourceSection(
    source,
    'async function maybeRecoverWorkspacePlatformError',
    'function scheduleWorkspacePlatformErrorRecoveryProbe'
  );
  const takeoverSection = sourceSection(
    source,
    'async function maybeResetWorkspaceSessionForTakeover',
    'async function maybeRecoverWorkspacePlatformError'
  );

  assert.doesNotMatch(recoverySection, /clearPlatformRuntimeCaches\(/);
  assert.doesNotMatch(recoverySection, /reloadIgnoringCache/);
  assert.doesNotMatch(takeoverSection, /reloadIgnoringCache/);
  assert.match(recoverySection, /runWorkspaceDelayedReload\(handle, 'platform_error'/);
  assert.match(recoverySection, /runWorkspaceDelayedReload\(handle, 'broken_login'/);
  assert.match(takeoverSection, /runWorkspaceRecoveryAutofix\(handle, 'takeover_prompt'/);
});

test('workspace hard recovery is generation guarded and single-flight', () => {
  const source = readMainSource();
  const stateSection = sourceSection(
    source,
    'interface WorkspaceBrowserRecoveryState',
    'interface WorkspaceRuntimePreferredColorSchemeState'
  );
  const schedulerSection = sourceSection(
    source,
    'function scheduleWorkspaceBrowserHardResync',
    'function scheduleWorkspaceBrowserLoadWatch'
  );
  const timerSection = sourceSection(
    source,
    'function scheduleWorkspaceBrowserRecoveryTimers',
    'function resolvePreferredDevToolsTarget'
  );

  assert.match(stateSection, /generation: number/);
  assert.match(stateSection, /inFlight: boolean/);
  assert.match(stateSection, /timers: WorkspaceBrowserRecoveryTimerRecord\[\]/);
  assert.match(timerSection, /currentHandle\.generation !== generation/);
  assert.match(schedulerSection, /state\.inFlight/);
  assert.match(schedulerSection, /allowHardRebuild/);
  assert.match(schedulerSection, /reason === 'webcontents_crashed'/);
});

test('workspace did-fail-load enters tiered recovery instead of unconditional hard rebuild', () => {
  const source = readMainSource();
  const eventSection = sourceSection(
    source,
    "view.webContents.on('did-fail-load'",
    "view.webContents.on('did-start-loading'"
  );

  assert.match(eventSection, /const shouldHardRecover =/);
  assert.match(eventSection, /const actualUrlHealth = classifyWorkspaceBrowserActualUrl\(actualUrl, handle\.binding\)/);
  assert.match(eventSection, /!actualUrlHealth\.healthy/);
  assert.match(eventSection, /clearWorkspaceBrowserNavigationInFlight\(handle, 'did_fail_load'\)/);
  assert.match(eventSection, /scheduleWorkspaceBrowserHardResync/);
  assert.match(eventSection, /maybeRecoverWorkspacePlatformError\(handle, 'did_fail_load'\)/);
  assert.match(eventSection, /scheduleWorkspacePlatformErrorRecoveryProbe\(handle, \[1200, 2800\]\)/);
});

test('workspace navigation skips duplicate in-flight loadURL calls for the same target', () => {
  const source = readMainSource();
  const handleSection = sourceSection(
    source,
    'interface WorkspaceBrowserViewHandle',
    'type WorkspaceBrowserRecoveryLevel'
  );
  const navigationSection = sourceSection(
    source,
    'function navigateWorkspaceBrowserView',
    'async function ensureWorkspaceBrowserView'
  );

  assert.match(handleSection, /navigationTargetUrl\?: string \| null/);
  assert.match(handleSection, /navigationStatus: WorkspaceBrowserNavigationStatus/);
  assert.match(handleSection, /currentUrl: string \| null/);
  assert.match(handleSection, /lastSuccessfulUrl\?: string \| null/);
  assert.match(handleSection, /consecutiveNavigationFailures: number/);
  assert.match(handleSection, /navigationPromise\?: Promise<WorkspaceBrowserNavigationResult> \| null/);
  assert.match(navigationSection, /handle\.navigationPromise && handle\.navigationTargetUrl === targetUrl/);
  assert.match(navigationSection, /reason: 'navigation_in_flight'/);
  assert.match(source, /function clearWorkspaceBrowserNavigationInFlight/);
  assert.match(source, /navigation in-flight cleared/);
  assert.match(navigationSection, /markWorkspaceBrowserNavigationLoading\(handle, targetUrl, 'load_url'\)/);
  assert.match(navigationSection, /markWorkspaceBrowserNavigationReady\(handle, health\.url, 'ready', 'load_url_success'\)/);
  assert.match(navigationSection, /markWorkspaceBrowserNavigationFailed\(handle, 'failed', 'load_url_failed'/);
  assert.doesNotMatch(navigationSection, /handle\.currentUrl = targetUrl/);
  assert.match(navigationSection, /handle\.navigationPromise = navigationPromise/);
  assert.match(navigationSection, /handle\.navigationPromise === navigationPromise/);
});

test('workspace browser white-screen recovery treats actual URL and warm readiness as the source of truth', () => {
  const source = readMainSource();
  const healthSection = sourceSection(
    source,
    'function isWorkspaceBrowserChromiumErrorUrl',
    'function isSuppressedWorkspaceExternalNavigation'
  );
  const syncSection = sourceSection(
    source,
    'async function syncWorkspaceBrowserView',
    'async function resolveWorkspaceBrowserWarmReadiness'
  );
  const warmSection = sourceSection(
    source,
    'async function resolveWorkspaceBrowserWarmReadiness',
    'function findRuntimeInjectionController'
  );
  const workerSection = sourceSection(
    source,
    'async function runPlatformAutoRestoreWorker',
    'async function runPlatformAutoRestoreCoordinator'
  );

  assert.match(healthSection, /chrome-error:\/\//);
  assert.match(healthSection, /data:text\/html,chromewebdata/);
  assert.match(healthSection, /function resolveWorkspaceBrowserRecoveryNeed/);
  assert.match(syncSection, /resolveWorkspaceBrowserRecoveryNeed\(nextHandle, binding\)/);
  assert.match(syncSection, /visible_activation_rebuild_unhealthy_handle/);
  assert.match(syncSection, /visible_activation_navigation_failed/);
  assert.match(warmSection, /status: 'unconfirmed'/);
  assert.match(warmSection, /status: 'failed'/);
  assert.match(warmSection, /warm_whatsapp_ready/);
  assert.match(warmSection, /warm_whatsapp_unconfirmed/);
  assert.match(workerSection, /result\.status === 'failed'/);
  assert.match(workerSection, /result\.status === 'unconfirmed'/);
  assert.match(workerSection, /status: 'ready'/);
});

test('workspace runtime theme application is single-flight per BrowserView handle', () => {
  const source = readMainSource();
  const handleSection = sourceSection(
    source,
    'interface WorkspaceBrowserViewHandle',
    'type WorkspaceBrowserRecoveryLevel'
  );
  const themeSection = sourceSection(
    source,
    'async function applyWorkspaceRuntimeThemeToHandle',
    'async function applyWorkspaceRuntimeThemeToWorkspaceViews'
  );

  assert.match(handleSection, /runtimeThemeApplyPromise\?: Promise<void> \| null/);
  assert.match(handleSection, /runtimeThemePendingTarget\?: DesktopWindowTheme \| null/);
  assert.match(themeSection, /if \(handle\.runtimeThemeApplyPromise\)/);
  assert.match(themeSection, /handle\.runtimeThemePendingTarget = theme/);
  assert.match(themeSection, /handle\.runtimeThemeApplyPromise = applyPromise/);
  assert.match(themeSection, /handle\.runtimeThemeApplyPromise === applyPromise/);
  assert.match(source, /const WHATSAPP_RUNTIME_THEME_COMPENSATION_DELAYS_MS = \[300, 1000, 2500\] as const/);
  assert.match(source, /function getLiveWorkspaceBrowserWebContents\(handle: WorkspaceBrowserViewHandle\): WebContents \| null/);
  assert.match(source, /function scheduleWhatsAppRuntimeInternalThemeCompensation/);
  assert.match(source, /const targetWebContents = getLiveWorkspaceBrowserWebContents\(handle\);/);
  assert.match(source, /workspaceRuntimeTheme !== theme \|\| !targetWebContents/);
  assert.match(source, /void applyWhatsAppRuntimeInternalThemeSyncToHandle\(handle, theme/);
  assert.match(source, /`\$\{reason\}_\$\{delayMs\}ms`/);
});

test('workspace page runtime injection is single-flight per target URL and runtime selection', () => {
  const source = readMainSource();
  const handleSection = sourceSection(
    source,
    'interface WorkspaceBrowserViewHandle',
    'type WorkspaceBrowserRecoveryLevel'
  );
  const injectionSection = sourceSection(
    source,
    'function buildWorkspacePageRuntimeInjectionTargetKey',
    'async function openWorkspaceWhatsAppDirectChatByPhone'
  );

  assert.match(handleSection, /runtimeInjectedTargetKey\?: string \| null/);
  assert.match(handleSection, /runtimeInjectionPromise\?: Promise<void> \| null/);
  assert.match(handleSection, /runtimeInjectionTargetKey\?: string \| null/);
  assert.match(handleSection, /runtimeInjectionPendingForce\?: boolean/);
  assert.match(injectionSection, /handle\.runtimeInjectionPromise/);
  assert.match(injectionSection, /return handle\.runtimeInjectionPromise/);
  assert.match(injectionSection, /handle\.runtimeInjectionTargetKey !== targetKey/);
  assert.match(injectionSection, /handle\.runtimeInjectedTargetKey === targetKey/);
  assert.match(injectionSection, /handle\.runtimeInjectionPromise = injectionPromise/);
  assert.match(injectionSection, /handle\.runtimeInjectionPromise !== injectionPromise/);
  assert.match(injectionSection, /queueMicrotask/);
  assert.match(source, /function resetWorkspaceRuntimeInjectedState\(handle: WorkspaceBrowserViewHandle\)/);
});

test('workspace runtime content fingerprint invalidates stale BrowserView reuse without preparedAt churn', () => {
  const source = readMainSource();
  const reuseSection = sourceSection(
    source,
    'function canReuseWorkspaceBrowserViewHandle',
    'function shouldRebuildWorkspaceBrowserForBindingChange'
  );
  const signatureSection = sourceSection(
    source,
    'function getRuntimePageSelectionSignature',
    'function shouldUseWorkspacePageRuntime'
  );

  assert.match(source, /function buildRuntimeArtifactContentHash/);
  assert.match(reuseSection, /handle\.binding\.sourceUrl === binding\.sourceUrl/);
  assert.match(reuseSection, /handle\.binding\.runtimeSelectionSignature === binding\.runtimeSelectionSignature/);
  assert.match(signatureSection, /APP_VERSION/);
  assert.match(signatureSection, /selection\.preparedArtifacts\?\.runtimeBytes \?\? 0/);
  assert.match(signatureSection, /selection\.preparedArtifacts\?\.stylesBytes \?\? 0/);
  assert.match(signatureSection, /buildRuntimeArtifactContentHash\(selection\.preparedArtifacts\)/);
  assert.doesNotMatch(signatureSection, /preparedAt/);
});

test('platform refresh preserves social login storage and delete owns destructive storage clearing', () => {
  const source = readMainSource();
  const refreshCacheSection = sourceSection(
    source,
    'async function clearPlatformRuntimeCaches',
    'async function clearPlatformPartitionDataForDeletedInstance'
  );
  const deletePartitionSection = sourceSection(
    source,
    'async function clearPlatformPartitionDataForDeletedInstance',
    'async function disposePlatformInstanceRuntimeSurfaces'
  );
  const deleteIpcSection = sourceSection(
    source,
    "ipcMain.handle('kt4-desktop:delete-platform-instance'",
    "ipcMain.handle(\n  'kt4-desktop:activate-platform-instance'"
  );

  assert.doesNotMatch(refreshCacheSection, /clearStorageData/);
  assert.doesNotMatch(refreshCacheSection, /serviceworkers|cachestorage|localstorage|indexdb|cookies|websql/);
  assert.match(deletePartitionSection, /clearStorageData/);
  assert.match(deletePartitionSection, /'cookies'/);
  assert.match(deletePartitionSection, /'localstorage'/);
  assert.match(deletePartitionSection, /'indexdb'/);
  assert.match(deletePartitionSection, /'serviceworkers'/);
  assert.match(deletePartitionSection, /'cachestorage'/);
  assert.match(deleteIpcSection, /openDesktopConfirmWindow/);
  assert.match(deleteIpcSection, /kind:\s*'delete-platform-instance'/);
  assert.match(deleteIpcSection, /if \(!confirmation\.confirmed\) \{\n\s+return localPersistenceRuntime\.snapshot\(\);/);
  assert.match(deleteIpcSection, /clearPlatformPartitionDataForDeletedInstance/);
  assert.match(deleteIpcSection, /conversationArchiveRuntime\.purgePlatformInstanceData/);
  assert.match(deleteIpcSection, /localPersistenceRuntime\.deletePlatformInstance/);
});

test('desktop confirm window supports destructive platform port deletion copy', () => {
  const mainSource = readMainSource();
  const preloadSource = fs.readFileSync(
    path.join(repoRoot, 'apps/desktop-preload/src/index.ts'),
    'utf8'
  );
  const confirmAppSource = fs.readFileSync(
    path.join(repoRoot, 'apps/desktop-renderer/src/DesktopConfirmWindowApp.tsx'),
    'utf8'
  );
  const translationSource = fs.readFileSync(
    path.join(repoRoot, 'apps/desktop-renderer/src/i18n/t.ts'),
    'utf8'
  );

  assert.match(mainSource, /type DesktopConfirmWindowKind = 'logout-and-quit' \| 'quit-client' \| 'delete-platform-instance'/);
  assert.match(preloadSource, /type DesktopConfirmWindowKind = 'logout-and-quit' \| 'quit-client' \| 'delete-platform-instance'/);
  assert.match(confirmAppSource, /value === 'quit-client' \|\| value === 'delete-platform-instance'/);
  assert.match(confirmAppSource, /desktopConfirm\.deletePlatformInstance\.title/);
  assert.match(confirmAppSource, /IconTrash/);
  assert.match(translationSource, /desktopConfirm\.deletePlatformInstance\.title/);
  assert.match(translationSource, /desktopConfirm\.deletePlatformInstance\.message/);
  assert.match(translationSource, /desktopConfirm\.deletePlatformInstance\.confirm/);
});

test('workspace browser activation skips duplicate bounds and probe work', () => {
  const source = readMainSource();
  const syncSection = sourceSection(
    source,
    'async function syncWorkspaceBrowserView',
    'async function warmWorkspaceBrowserView'
  );

  assert.match(source, /function areWorkspaceBrowserBoundsEqual\(/);
  assert.match(syncSection, /const wasActive = activeWorkspaceBrowserInstanceId === nextHandle\.binding\.instanceId/);
  assert.match(syncSection, /const currentBounds = nextHandle\.view\.getBounds\(\)/);
  assert.match(syncSection, /const boundsChanged = !areWorkspaceBrowserBoundsEqual\(currentBounds, bounds\)/);
  assert.match(syncSection, /const shouldRaiseView = !wasActive \|\| !actuallyAttached/);
  assert.match(syncSection, /const shouldFocusView = !wasActive \|\| !nextHandle\.view\.webContents\.isFocused\(\)/);
  assert.match(syncSection, /if \(boundsChanged\) \{\n\s+nextHandle\.view\.setBounds\(bounds\);/);
  assert.match(syncSection, /const recoveryNeed = resolveWorkspaceBrowserRecoveryNeed\(nextHandle, binding\)/);
  assert.match(syncSection, /const shouldNavigate = recoveryNeed\.recover && !recoveryNeed\.rebuild/);
  assert.match(syncSection, /const shouldRunActivationProbes = shouldNavigate \|\| !wasActive \|\| !actuallyAttached/);
  assert.match(syncSection, /if \(shouldRunActivationProbes\) \{\n\s+scheduleWorkspacePageRuntimeValidation/);
});

test('workspace authenticated socks proxies use a local relay for browser sessions', () => {
  const source = readMainSource();
  const proxySignatureSection = sourceSection(
    source,
    'function buildWorkspaceSocialProxyBindingSignature',
    'function resolveSocialProxyIdForAssignment'
  );
  const applyProxySection = sourceSection(
    source,
    'async function applyWorkspaceSessionProxy',
    'async function markWorkspaceProxyApplyResult'
  );
  const destroySection = sourceSection(
    source,
    'function destroyWorkspaceBrowserView',
    'async function disposeWorkspaceBrowserViews'
  );

  assert.match(source, /createServer, type AddressInfo, type Server as NodeNetServer, type Socket as NodeNetSocket/);
  assert.match(proxySignatureSection, /function buildWorkspaceSocialProxyCredentialSignature/);
  assert.match(proxySignatureSection, /digest\('hex'\)\n\s+\.slice\(0, 16\)/);
  assert.match(proxySignatureSection, /function ensureAuthenticatedSocksProxyRelay/);
  assert.match(proxySignatureSection, /function authenticateUpstreamSocksProxy/);
  assert.match(proxySignatureSection, /Buffer\.from\(\[0x05, 0x02, 0x00, 0x02\]\)/);
  assert.match(proxySignatureSection, /function readSocksConnectRequest/);
  assert.match(applyProxySection, /isAuthenticatedSocksProxyConfig\(binding\.proxyConfig\)/);
  assert.match(applyProxySection, /ensureAuthenticatedSocksProxyRelay\(binding\.instanceId, binding\.proxyConfig\)/);
  assert.match(applyProxySection, /proxyRules = `socks5:\/\/\$\{relay\.localHost\}:\$\{relay\.localPort\}`/);
  assert.match(destroySection, /disposeAuthenticatedSocksProxyRelay\(handle\.binding\.instanceId, `workspace_destroy:\$\{reason\}`\)/);
  assert.match(source, /disposeAllAuthenticatedSocksProxyRelays\('app_shutdown'\)/);
});

test('social proxy check uses the checked session and the authenticated socks relay', () => {
  const source = readMainSource();
  const proxyCheckSection = sourceSection(
    source,
    "ipcMain.handle('kt4-desktop:test-social-proxy-config'",
    "ipcMain.handle(\n  'kt4-desktop:open-login-proxy-settings-window'"
  );

  assert.match(proxyCheckSection, /const proxyConfig: WorkspaceSocialProxyBindingConfig =/);
  assert.match(proxyCheckSection, /const proxyCheckRelayKey = `proxy-check:\$\{authSnapshot\.userId\}:\$\{proxy\.id\}`/);
  assert.match(proxyCheckSection, /ensureAuthenticatedSocksProxyRelay\(proxyCheckRelayKey, proxyConfig\)/);
  assert.match(proxyCheckSection, /await proxySession\.setProxy\(\{ proxyRules \}\)/);
  assert.match(proxyCheckSection, /const response = await proxySession\.fetch\('https:\/\/www\.cloudflare\.com\/cdn-cgi\/trace'\)/);
  assert.doesNotMatch(proxyCheckSection, /net\.fetch\('https:\/\/www\.cloudflare\.com\/cdn-cgi\/trace'/);
  assert.match(proxyCheckSection, /disposeAuthenticatedSocksProxyRelay\(proxyCheckRelayKey, 'proxy_check_complete'\)/);
});

test('workspace autofix uses bounded delayed probes instead of DOM-wide polling', () => {
  const source = readMainSource();
  const autofixSection = sourceSection(
    source,
    'function buildWorkspaceAutofixScript',
    'async function applyWorkspaceAutofix'
  );

  assert.match(autofixSection, /window\.__kt4WorkspaceAutofixSession/);
  assert.match(autofixSection, /existingSession\?\.cancel\?\.\(\)/);
  assert.match(autofixSection, /\[0, 350, 1200, 2800, 6000, 12000\]\.forEach/);
  assert.match(autofixSection, /document\.querySelectorAll\('button, \[role="button"\], a, \[tabindex\]'\)/);
  assert.doesNotMatch(autofixSection, /new MutationObserver/);
  assert.doesNotMatch(autofixSection, /setInterval/);
  assert.doesNotMatch(autofixSection, /querySelectorAll\('button, \[role="button"\], a, div, span'\)/);
});
