'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const repoRoot = path.resolve(__dirname, '../../..');

function readSource(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');
}

function sourceSection(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, `${startMarker} should exist`);
  const end = source.indexOf(endMarker, start + startMarker.length);
  assert.notEqual(end, -1, `${endMarker} should exist after ${startMarker}`);
  return source.slice(start, end);
}

test('privacy guard uses a blocking themed desktop window with persisted lock state', () => {
  const mainSource = readSource('apps/desktop-main/src/index.ts');
  const routerSource = readSource('apps/desktop-renderer/src/app/modalRouter.tsx');
  const preloadSource = readSource('apps/desktop-preload/src/index.ts');
  const guardWindowSource = readSource('apps/desktop-renderer/src/PrivacyGuardWindowApp.tsx');

  const openGuardSection = sourceSection(
    mainSource,
    'async function openPrivacyGuardWindow',
    'async function restorePrivacyGuardWindowIfNeeded'
  );
  assert.match(openGuardSection, /createThemedChildWindow\(\{/);
  assert.match(openGuardSection, /modal:\s*false/);
  assert.match(openGuardSection, /movable:\s*true/);
  assert.match(openGuardSection, /minimizable:\s*true/);
  assert.match(openGuardSection, /roundedCorners:\s*true/);
  assert.match(openGuardSection, /hasShadow:\s*true/);
  assert.match(openGuardSection, /transparent:\s*true/);
  assert.match(openGuardSection, /alwaysOnTop:\s*true/);
  assert.match(openGuardSection, /modal:\s*'privacy-guard'/);
  assert.match(openGuardSection, /closeSensitiveWindowsForPrivacyGuard\(\)/);
  assert.match(mainSource, /pluginDiagnosticsWindowHandle/);
  assert.match(openGuardSection, /guardWindow\.on\('close'/);
  assert.match(openGuardSection, /guardWindow\.on\('minimize'/);
  assert.match(mainSource, /minimizePrivacyGuardWindow\(\)/);
  assert.match(mainSource, /request-privacy-guard-minimize/);

  assert.match(mainSource, /privacy-guard-state\.json/);
  assert.match(mainSource, /persistPrivacyGuardState\(privacyGuardState\)/);
  assert.match(mainSource, /restorePrivacyGuardWindowIfNeeded\(mainWindow\)/);
  assert.match(mainSource, /syncPrivacyGuardWindowTheme\(workspaceRuntimeTheme\)/);
  assert.match(mainSource, /focusPrivacyGuardWindow\(\)/);
  assert.match(routerSource, /'privacy-guard'/);
  assert.match(preloadSource, /openPrivacyGuardWindow/);
  assert.match(preloadSource, /getPrivacyGuardWindowPayload/);
  assert.match(preloadSource, /submitPrivacyGuardUnlock/);
  assert.match(preloadSource, /requestPrivacyGuardMinimize/);
  assert.match(preloadSource, /requestPrivacyGuardLogout/);
  assert.match(preloadSource, /onPrivacyGuardWindowThemeChanged/);
  assert.match(guardWindowSource, /ThemedWindowShell/);
  assert.match(guardWindowSource, /window-drag-region/);
  assert.match(guardWindowSource, /privacy-guard-window__minimize/);
  assert.match(guardWindowSource, /requestPrivacyGuardMinimize/);
  assert.match(guardWindowSource, /submitPrivacyGuardUnlock/);
  assert.match(guardWindowSource, /requestPrivacyGuardLogout/);
  assert.doesNotMatch(guardWindowSource, /Modal/);
  assert.doesNotMatch(guardWindowSource, /window\.close/);
});

test('privacy guard top entry is immediately before account menu entry', () => {
  const rendererSource = readSource('apps/desktop-renderer/src/App.tsx');
  const privacyEntryIndex = rendererSource.indexOf('workspace-utility-controls__privacy-guard');
  const accountEntryIndex = rendererSource.indexOf('workspace-utility-controls__account-menu');

  assert.notEqual(privacyEntryIndex, -1, 'privacy guard top entry should exist');
  assert.notEqual(accountEntryIndex, -1, 'account menu top entry should exist');
  assert.ok(privacyEntryIndex < accountEntryIndex, 'privacy guard should be placed before account menu');
  assert.match(rendererSource, /IconLock/);
  assert.match(rendererSource, /openPrivacyGuardWindow\(\)/);
});

test('privacy guard unlock validates password without clearing signed-in desktop state', () => {
  const mainSource = readSource('apps/desktop-main/src/index.ts');
  const unlockSection = sourceSection(
    mainSource,
    'async function submitPrivacyGuardUnlock',
    'function closeNetworkLogWindow'
  );

  assert.match(unlockSection, /authRuntime\.login\(\{ username, password \}\)/);
  assert.match(unlockSection, /privacyGuardState = \{ active: false \}/);
  assert.match(unlockSection, /allowClose = true/);
  assert.doesNotMatch(unlockSection, /clearSignedInDesktopState/);
  assert.doesNotMatch(unlockSection, /authRuntime\.logout/);
  assert.doesNotMatch(unlockSection, /forceLogout/);
});
