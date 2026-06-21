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

  assert.match(mainSource, /DEFAULT_WORKSPACE_BROWSER_KEEPALIVE_LIMIT = 12/);
  assert.match(mainSource, /KT4_WORKSPACE_BROWSER_KEEPALIVE_LIMIT/);
  assert.match(mainSource, /Math\.min\(Math\.max\(workspaceBrowserKeepaliveLimit, 1\), MAX_WORKSPACE_BROWSER_KEEPALIVE_LIMIT\)/);
  assert.doesNotMatch(mainSource, /WORKSPACE_BROWSER_LOW_MEMORY_FREE_MB/);
  assert.doesNotMatch(mainSource, /WORKSPACE_BROWSER_MEDIUM_MEMORY_FREE_MB/);
  assert.doesNotMatch(mainSource, /KT4_WORKSPACE_BROWSER_MEMORY_WATERMARK/);
  assert.match(mainSource, /resourceUsageProvider: buildDesktopRuntimeResourceUsageSupplement/);
  assert.match(mainSource, /app_process_memory: appProcessMemory/);
  assert.match(mainSource, /renderer_process_count: processMetrics\.filter/);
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
