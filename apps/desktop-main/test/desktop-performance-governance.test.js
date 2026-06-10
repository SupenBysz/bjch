'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  createDesktopPerformanceTimer,
  setDesktopPerformanceDiagnosticsEnabled,
  setDesktopPerformanceObserver
} = require('../dist/diagnostics/performance.js');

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
