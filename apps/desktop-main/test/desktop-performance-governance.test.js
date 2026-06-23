'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const {
  createDesktopPerformanceTimer,
  setDesktopPerformanceDiagnosticsEnabled,
  setDesktopPerformanceObserver
} = require('../dist/diagnostics/performance.js');
const {
  createDesktopRuntimePerformanceMonitor
} = require('../dist/diagnostics/runtime-performance.js');

const {
  getDesktopPlatformRuntimeCapability,
  desktopPlatformRuntimeCapabilities
} = require('../dist/platform-capabilities/index.js');

test('desktop performance timer only emits slow operations over threshold', () => {
  const entries = [];
  setDesktopPerformanceDiagnosticsEnabled(true);
  setDesktopPerformanceObserver((entry) => entries.push(entry));

  const fast = createDesktopPerformanceTimer('unit', 'fast', 100000);
  assert.equal(fast.finish({ count: 1 }), null);

  const slow = createDesktopPerformanceTimer('unit', 'slow', -1);
  const entry = slow.finish({ count: 2 });

  assert.equal(entries.length, 1);
  assert.equal(entry, entries[0]);
  assert.equal(entry.scope, 'unit');
  assert.equal(entry.operation, 'slow');
  assert.equal(entry.metadata.count, 2);

  setDesktopPerformanceObserver(null);
});

test('desktop platform capability registry exposes supported platforms', () => {
  assert.equal(getDesktopPlatformRuntimeCapability('whatsapp').displayName, 'WhatsApp');
  assert.equal(getDesktopPlatformRuntimeCapability('whatsapp-business').supportsArchivedList, true);
  assert.equal(getDesktopPlatformRuntimeCapability('telegram').supportsVoiceTranslation, true);
  assert.deepEqual(Object.keys(desktopPlatformRuntimeCapabilities).sort(), [
    'telegram',
    'whatsapp',
    'whatsapp-business'
  ]);
});

test('desktop runtime performance snapshot records process counts without sensitive urls', () => {
  let rss = 1000;
  const monitor = createDesktopRuntimePerformanceMonitor({
    getAppMetrics: () => [
      {
        pid: 101,
        type: 'Browser',
        memory: {
          workingSetSize: 10,
          privateBytes: 6
        },
        cpu: {
          percentCPU: 1.5
        }
      },
      {
        pid: 102,
        type: 'Renderer',
        memory: {
          workingSetSize: 20,
          privateBytes: 12
        }
      }
    ],
    getProcessMemory: () => ({
      rss: rss += 100,
      heapTotal: 500,
      heapUsed: 300,
      external: 40,
      arrayBuffers: 20
    }),
    getUptimeSeconds: () => 12.5,
    getPlatform: () => 'test',
    getArch: () => 'x64',
    getPid: () => 100,
    getUserDataPath: () => '/tmp/kt4-test',
    getWindows: () => [
      {
        isDestroyed: () => false,
        isVisible: () => true
      }
    ],
    getWebContents: () => [
      {
        id: 1,
        getType: () => 'browserView',
        getOSProcessId: () => 102,
        getURL: () => 'https://web.whatsapp.com/send?phone=123456789',
        isDestroyed: () => false,
        isLoading: () => false,
        isCrashed: () => false
      }
    ],
    getActiveHandleCount: () => 7,
    getActiveRequestCount: () => 2,
    collectWorkspaceBrowserMetrics: () => ({
      activeCount: 1,
      allCount: 1,
      attachedCount: 1,
      ensureInFlightCount: 0,
      recoveryStateCount: 0,
      navigationInFlightCount: 0,
      runtimeControllerCount: 1,
      activeInstancePresent: true
    })
  });

  const first = monitor.collectSnapshot('unit:first');
  const second = monitor.collectSnapshot('unit:second');

  assert.equal(first.version, 1);
  assert.equal(first.processCount, 2);
  assert.equal(first.rendererProcessCount, 1);
  assert.equal(first.webContents[0].urlOrigin, 'https://web.whatsapp.com');
  assert.equal(first.processes[0].workingSetBytes, 10 * 1024);
  assert.equal(first.processMemory.appWorkingSetBytes, 30 * 1024);
  assert.equal(first.workspaceBrowser.activeCount, 1);
  assert.equal(first.activeHandleCount, 7);
  assert.equal(second.delta.mainRssFromFirstBytes, 100);

  const eventSnapshot = monitor.collectSnapshot('unit:event', {
    type: 'renderer-gone',
    details: {
      reason: 'crashed'
    }
  });
  assert.deepEqual(eventSnapshot.event, {
    type: 'renderer-gone',
    details: {
      reason: 'crashed'
    }
  });
});

test('desktop runtime diagnostics are opt-in ring snapshots with crash event hooks', () => {
  const runtimeSource = fs.readFileSync(path.join(__dirname, '../src/diagnostics/runtime-performance.ts'), 'utf8');
  const mainSource = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const diagnosticsRunSource = fs.readFileSync(path.join(__dirname, '../../../scripts/desktop-runtime-diagnostics-run.mjs'), 'utf8');

  assert.match(runtimeSource, /RUNTIME_DIAGNOSTICS_DEFAULT_MAX_SAMPLES = 240/);
  assert.match(runtimeSource, /RUNTIME_DIAGNOSTICS_ENABLED_VALUES = new Set\(\['1', 'true', 'yes', 'on'\]\)/);
  assert.match(runtimeSource, /function isRuntimeDiagnosticsEnabled/);
  assert.match(runtimeSource, /recentSnapshots\.push\(serializedSnapshot\)/);
  assert.match(runtimeSource, /while \(recentSnapshots\.length > maxSamples\)/);
  assert.match(runtimeSource, /writeFile\(outputPath as string/);
  assert.match(runtimeSource, /if \(!isRuntimeDiagnosticsEnabled\(process\.env\.KT4_DESKTOP_RUNTIME_DIAGNOSTICS\)\)/);
  assert.match(diagnosticsRunSource, /KT4_DESKTOP_RUNTIME_DIAGNOSTICS: '1'/);

  assert.match(mainSource, /recordDesktopRuntimeDiagnosticEvent\('workspace-render-process-gone'/);
  assert.match(mainSource, /recordDesktopRuntimeDiagnosticEvent\('workspace-webcontents-unresponsive'/);
  assert.match(mainSource, /recordDesktopRuntimeDiagnosticEvent\('main-window-render-process-gone'/);
  assert.match(mainSource, /function redactDesktopRuntimeDiagnosticValue/);
  assert.match(mainSource, /password\|passwd\|token\|secret\|authorization\|cookie\|proxy/);
  assert.match(mainSource, /process\.on\('uncaughtExceptionMonitor'/);
  assert.match(mainSource, /app\.on\('child-process-gone'/);
});

test('workspace browser keepalive is configurable without touching port data', () => {
  const mainSource = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const runtimeSource = fs.readFileSync(path.join(__dirname, '../src/runtime-control-runtime.ts'), 'utf8');

  assert.match(mainSource, /DEFAULT_WORKSPACE_BROWSER_KEEPALIVE_LIMIT = 12/);
  assert.match(mainSource, /KT4_WORKSPACE_BROWSER_KEEPALIVE_LIMIT/);
  assert.match(mainSource, /Math\.min\(Math\.max\(workspaceBrowserKeepaliveLimit, 1\), MAX_WORKSPACE_BROWSER_KEEPALIVE_LIMIT\)/);
  assert.doesNotMatch(mainSource, /WORKSPACE_BROWSER_LOW_MEMORY_FREE_MB/);
  assert.doesNotMatch(mainSource, /WORKSPACE_BROWSER_MEDIUM_MEMORY_FREE_MB/);
  assert.doesNotMatch(mainSource, /KT4_WORKSPACE_BROWSER_MEMORY_WATERMARK/);
  assert.match(mainSource, /resourceUsageProvider: buildDesktopRuntimeResourceUsageSupplement/);
  assert.match(mainSource, /app_process_memory: appProcessMemory/);
  assert.match(mainSource, /renderer_process_count: processMetrics\.filter/);
  assert.match(runtimeSource, /function sanitizeDeviceRuntimeResourceUsageForHeartbeat/);
  assert.match(runtimeSource, /resourceUsage = sanitizeDeviceRuntimeResourceUsageForHeartbeat/);
  assert.match(runtimeSource, /app_process_memory: normalizeNonNegativeFiniteNumber\(input\.app_process_memory\)/);
  assert.match(runtimeSource, /app_process_count: normalizeNonNegativeInteger\(input\.app_process_count\)/);
  assert.match(runtimeSource, /renderer_process_count: normalizeNonNegativeInteger\(input\.renderer_process_count\)/);
  assert.match(runtimeSource, /function stripDeviceRuntimeExtendedResourceUsage/);
  assert.match(runtimeSource, /function isDeviceRuntimeHeartbeatResourceUsageBadRequest/);
  assert.match(runtimeSource, /error\.status !== 400/);
  assert.match(runtimeSource, /\$\{correlationId\}-compat/);
});

test('workspace status bar runtime metrics use lightweight snapshot polling', () => {
  const mainSource = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const preloadSource = fs.readFileSync(path.join(__dirname, '../../desktop-preload/src/index.ts'), 'utf8');
  const rendererSource = fs.readFileSync(path.join(__dirname, '../../desktop-renderer/src/App.tsx'), 'utf8');

  assert.match(mainSource, /function buildWorkspaceStatusBarRuntimeSnapshot/);
  assert.match(mainSource, /os\.totalmem\(\)/);
  assert.match(mainSource, /os\.freemem\(\)/);
  assert.match(mainSource, /execFileAsync\('\/usr\/bin\/memory_pressure'/);
  assert.match(mainSource, /parseDarwinMemoryPressureFreePercent/);
  assert.match(mainSource, /availableBytes/);
  assert.match(mainSource, /get-workspace-statusbar-runtime-snapshot/);
  assert.doesNotMatch(mainSource, /collectSnapshot\('statusbar'/);

  assert.match(preloadSource, /getWorkspaceStatusBarRuntimeSnapshot/);
  assert.match(rendererSource, /WORKSPACE_STATUS_BAR_RUNTIME_REFRESH_MS = 30_000/);
  assert.match(rendererSource, /getWorkspaceStatusBarRuntimeSnapshot/);
  assert.match(rendererSource, /document\.visibilityState === 'hidden'/);
  assert.match(rendererSource, /workspace-statusbar__runtime/);
  assert.match(rendererSource, /const isQuotaStatusBarCountdownMode = \(mode: unknown\) => mode === 'character'/);
  assert.match(rendererSource, /mode === 'character'/);
  assert.match(rendererSource, /!isQuotaStatusBarCountdownMode\(consumptionModePolicy\?\.effectiveMode\)/);
  assert.match(rendererSource, /const shouldShowQuotaStatusBarCountdown = isAuthenticated && isQuotaStatusBarCountdownMode\(effectiveConsumptionMode\)/);
  assert.match(rendererSource, /workspace-statusbar__memory-icon/);
  assert.match(rendererSource, /IconCpu size=\{16\}/);
  assert.ok(
    rendererSource.indexOf('quotaStatusBarInteractiveTooltip') < rendererSource.indexOf('workspaceRuntimeStatusTooltip'),
    'quota status should render before runtime keepalive status'
  );
});

test('workspace browser views keep background throttling enabled for inactive ports', () => {
  const mainSource = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const start = mainSource.indexOf('const view = new BrowserView({');
  const end = mainSource.indexOf('applyManagedBrowserUserAgentToWebContents', start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);

  const workspaceBrowserViewCreation = mainSource.slice(start, end);
  assert.doesNotMatch(workspaceBrowserViewCreation, /backgroundThrottling:\s*false/);
});

test('desktop startup keeps GPU acceleration enabled for heavy social webviews', () => {
  const mainSource = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const preloadSource = fs.readFileSync(path.join(__dirname, '../../desktop-preload/src/index.ts'), 'utf8');
  const rendererSource = fs.readFileSync(path.join(__dirname, '../../desktop-renderer/src/App.tsx'), 'utf8');
  const contractsSource = fs.readFileSync(path.join(__dirname, '../../../packages/contracts/src/auth.ts'), 'utf8');

  assert.match(mainSource, /function configureDesktopGpuAccelerationPolicy/);
  assert.match(mainSource, /KT4_DESKTOP_GPU_ACCELERATION/);
  assert.match(mainSource, /app\.commandLine\.appendSwitch\(item\.name/);
  assert.match(mainSource, /ignore-gpu-blocklist/);
  assert.match(mainSource, /enable-gpu-compositing/);
  assert.match(mainSource, /enable-gpu-rasterization/);
  assert.match(mainSource, /enable-zero-copy/);
  assert.match(mainSource, /force_high_performance_gpu/);
  assert.match(mainSource, /app\.getGPUFeatureStatus\(\)/);
  assert.match(mainSource, /recordDesktopRuntimeDiagnosticEvent\('electron-gpu-feature-status'/);
  assert.match(mainSource, /function buildDesktopGpuAccelerationSnapshot/);
  assert.match(mainSource, /get-gpu-acceleration-snapshot/);
  assert.match(mainSource, /DESKTOP_CDP_DIAGNOSTIC_ARG = '--kt4-desktop-cdp-diagnostic'/);
  assert.match(mainSource, /IS_DESKTOP_CDP_DIAGNOSTIC_RELAUNCH/);
  assert.match(mainSource, /app\.commandLine\.appendSwitch\('remote-debugging-address', '127\.0\.0\.1'\)/);
  assert.match(mainSource, /function relaunchWithCdpDiagnostics/);
  assert.match(mainSource, /app\.relaunch\(\{/);
  assert.match(mainSource, /restart-with-cdp-diagnostics/);
  assert.match(preloadSource, /getGpuAccelerationSnapshot/);
  assert.match(preloadSource, /restartWithCdpDiagnostics/);
  assert.match(rendererSource, /settings\.about\.gpuAcceleration/);
  assert.match(rendererSource, /formatGpuAccelerationSummary/);
  assert.match(rendererSource, /handleRestartWithCdpDiagnostics/);
  assert.match(rendererSource, /重启并开启 CDP 诊断/);
  assert.match(contractsSource, /interface DesktopGpuAccelerationSnapshotV1/);
  assert.ok(
    mainSource.indexOf('configureDesktopGpuAccelerationPolicy();') < mainSource.indexOf('configureDevRemoteDebugging();'),
    'GPU policy should be configured before optional remote debugging switches'
  );
  assert.doesNotMatch(mainSource, /disableHardwareAcceleration\(/);
  assert.doesNotMatch(mainSource, /appendSwitch\('disable-gpu'/);
  assert.doesNotMatch(mainSource, /appendSwitch\('disable-gpu-compositing'/);
});

test('top bar unread indicators remain static to avoid idle GPU animation', () => {
  const rendererSource = fs.readFileSync(path.join(__dirname, '../../desktop-renderer/src/App.tsx'), 'utf8');
  const controlsStart = rendererSource.indexOf('<Box className="workspace-utility-controls window-no-drag">');
  const controlsEnd = rendererSource.indexOf('<ActionIcon', rendererSource.indexOf('aria-label={colorMode', controlsStart));
  assert.notEqual(controlsStart, -1);
  assert.notEqual(controlsEnd, -1);

  const controlsSnippet = rendererSource.slice(controlsStart, controlsEnd);
  assert.ok(controlsSnippet.includes('disabled={supportUnreadCount <= 0}'));
  assert.ok(controlsSnippet.includes('disabled={announcementUnreadCount <= 0}'));
  assert.doesNotMatch(controlsSnippet, /\bprocessing=/);
});

test('platform unread badges use pushed runtime deltas instead of waiting for summary polling', () => {
  const mainSource = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const preloadSource = fs.readFileSync(path.join(__dirname, '../../desktop-preload/src/index.ts'), 'utf8');
  const rendererSource = fs.readFileSync(path.join(__dirname, '../../desktop-renderer/src/App.tsx'), 'utf8');
  const localPluginArtifactsSource = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const whatsAppInjectionSource = fs.readFileSync(path.join(__dirname, '../src/whatsapp-runtime-injection.ts'), 'utf8');

  assert.match(mainSource, /function broadcastPlatformUnreadCountChanged/);
  assert.match(mainSource, /platform-unread-count-changed/);
  assert.match(mainSource, /previousUnreadCount !== patchUnreadCount/);
  assert.match(preloadSource, /DesktopPlatformUnreadCountChangedPayload/);
  assert.match(preloadSource, /onPlatformUnreadCountChanged/);

  const listenerStart = rendererSource.indexOf('bridge.onPlatformUnreadCountChanged');
  assert.notEqual(listenerStart, -1);
  const listenerSnippet = rendererSource.slice(listenerStart, listenerStart + 2200);
  assert.match(listenerSnippet, /setSummary\(\(current\) =>/);
  assert.match(listenerSnippet, /pluginObserved/);
  assert.doesNotMatch(listenerSnippet, /getRuntimeSummary/);

  assert.match(localPluginArtifactsSource, /function scheduleWhatsAppUnreadCountProbeAfterListInteraction/);
  assert.match(localPluginArtifactsSource, /scheduleWhatsAppUnreadCountProbeAfterListInteraction\('unread_mutation'\)/);
  assert.match(localPluginArtifactsSource, /deferredReason \+ '_list_interaction_due'/);
  assert.match(localPluginArtifactsSource, /function refreshWhatsAppPrimaryUnreadMutationObserverRoots\(reason\)/);
  assert.match(localPluginArtifactsSource, /scheduleWhatsAppUnreadCountProbe\('primary_nav_unread_mutation', \{\s*forcePrimaryScan: true\s*\}\)/);
  assert.match(localPluginArtifactsSource, /unreadCountProbePendingForcePrimaryScan =\s*unreadCountProbePendingForcePrimaryScan \|\| probeOptions\.forcePrimaryScan/);
  assert.match(localPluginArtifactsSource, /unreadCountProbeRerunRequested = true/);

  const sessionSnapshotStart = whatsAppInjectionSource.indexOf("case 'session_snapshot':");
  assert.notEqual(sessionSnapshotStart, -1);
  const sessionSnapshotSnippet = whatsAppInjectionSource.slice(sessionSnapshotStart, sessionSnapshotStart + 1200);
  assert.doesNotMatch(sessionSnapshotSnippet, /unreadCount:\s*signal\.payload\.unreadCount/);
});

test('primary platform navigation defaults to expanded after login', () => {
  const rendererSource = fs.readFileSync(path.join(__dirname, '../../desktop-renderer/src/App.tsx'), 'utf8');

  assert.match(rendererSource, /primaryPlatformExpansionInitializedForUserRef/);
  assert.match(rendererSource, /primaryNavPlatformIdsKey = primaryNavPlatformIds\.join\('\|'\)/);
  assert.match(rendererSource, /next\[platformId\] = true/);
  assert.match(rendererSource, /primaryPlatformExpansionInitializedForUserRef\.current = currentWorkspaceUserId/);
  assert.match(rendererSource, /setExpandedPrimaryPlatformMap\(\(current\) =>/);
  assert.match(rendererSource, /const isPlatformBranchExpanded = expandedPrimaryPlatformMap\[platform\.id\] \?\? active/);
});

test('announcement detail surfaces use desktop windows instead of main-page modals', () => {
  const rendererSource = fs.readFileSync(path.join(__dirname, '../../desktop-renderer/src/App.tsx'), 'utf8');
  const mainSource = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const detailSource = fs.readFileSync(path.join(__dirname, '../../desktop-renderer/src/AnnouncementDetailApp.tsx'), 'utf8');

  assert.ok(rendererSource.includes('bridge.openAnnouncementFirstModal({ locale, theme: colorMode })'));
  assert.ok(rendererSource.includes("source: 'home_card'"));
  assert.doesNotMatch(rendererSource, /openAnnouncementContentModal|announcementModalItem|<AnnouncementContent[\s\S]*variant="modal"/);
  assert.doesNotMatch(rendererSource, /consumeFirstModalAnnouncement\(\{ locale \}\)/);

  assert.ok(mainSource.includes("source: 'modal'"));
  assert.ok(mainSource.includes("modal: 'announcement-detail'"));
  assert.ok(mainSource.includes('sendDesktopChannel(primaryWindow.webContents, \'kt4-desktop:open-workbench-tool-requested\''));
  assert.ok(detailSource.includes('source: openSource'));
  assert.ok(detailSource.includes("requestOpenWorkbenchTool?.({ tool: 'quick-phrase' })"));
});

test('startup splash window uses a stable opaque bordered frame', () => {
  const mainSource = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const stylesSource = fs.readFileSync(path.join(__dirname, '../../desktop-renderer/src/styles.css'), 'utf8');
  const createStartupWindowStart = mainSource.indexOf('async function createStartupWindow');
  const createStartupWindowEnd = mainSource.indexOf('function focusStartupWindow', createStartupWindowStart);

  assert.notEqual(createStartupWindowStart, -1);
  assert.notEqual(createStartupWindowEnd, -1);

  const createStartupWindowSource = mainSource.slice(createStartupWindowStart, createStartupWindowEnd);

  assert.match(createStartupWindowSource, /width:\s*420/);
  assert.match(createStartupWindowSource, /height:\s*520/);
  assert.match(createStartupWindowSource, /minWidth:\s*420/);
  assert.match(createStartupWindowSource, /maxWidth:\s*420/);
  assert.match(createStartupWindowSource, /minHeight:\s*520/);
  assert.match(createStartupWindowSource, /maxHeight:\s*520/);
  assert.match(createStartupWindowSource, /transparent:\s*false/);
  assert.match(createStartupWindowSource, /backgroundColor:\s*'#0f172a'/);
  assert.match(
    stylesSource,
    /\.startup-splash-window\s*\{[\s\S]*min-width:\s*420px;[\s\S]*max-width:\s*420px;[\s\S]*min-height:\s*520px;[\s\S]*max-height:\s*520px;/
  );
  assert.match(
    stylesSource,
    /\.startup-splash-window\s*\{[\s\S]*padding:\s*1px;[\s\S]*background:\s*var\(--startup-splash-window-border\);/
  );
  assert.match(
    stylesSource,
    /\.startup-splash-window__panel\s*\{[\s\S]*height:\s*100%;[\s\S]*box-sizing:\s*border-box;[\s\S]*border-radius:\s*15px;[\s\S]*border:\s*1px solid/
  );
});
