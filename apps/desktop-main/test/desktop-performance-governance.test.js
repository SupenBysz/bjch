'use strict';

const assert = require('node:assert/strict');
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
});
