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
  const startIndex = source.indexOf(startMarker);
  assert.notEqual(startIndex, -1, `missing start marker: ${startMarker}`);
  const endIndex = source.indexOf(endMarker, startIndex + startMarker.length);
  assert.notEqual(endIndex, -1, `missing end marker: ${endMarker}`);
  return source.slice(startIndex, endIndex);
}

test('login preference stores remembered passwords through Electron safeStorage only', () => {
  const source = readSource('apps/desktop-main/src/login-preference-runtime.ts');

  assert.match(source, /safeStorage\.isEncryptionAvailable\(\)/);
  assert.match(source, /safeStorage\.encryptString\(password\)/);
  assert.match(source, /safeStorage\.decryptString/);
  assert.match(source, /encryptedPassword/);
  assert.doesNotMatch(source, /password:\s*password/);
  assert.doesNotMatch(source, /plainPassword/);
});

test('login preference snapshot does not probe keychain on startup path', () => {
  const source = readSource('apps/desktop-main/src/login-preference-runtime.ts');
  const snapshotSection = sourceSection(
    source,
    'function buildSnapshot(lastError?: string): DesktopLoginPreferenceV1 {',
    'function touch(patch: Partial<PersistedLoginPreferenceState>)'
  );

  assert.doesNotMatch(snapshotSection, /safeStorage\.isEncryptionAvailable\(\)/);
  assert.doesNotMatch(snapshotSection, /checkSecureStorageAvailable\(\)/);
  assert.match(snapshotSection, /secureStorageAvailableCache \?\? false/);
});

test('auth runtime does not expose persisted tokens until the session is activated', () => {
  const source = readSource('apps/desktop-main/src/auth-runtime.ts');

  assert.match(source, /let sessionActivationEnabled = false/);
  assert.match(source, /setSessionActivationEnabled\(enabled/);
  assert.match(source, /hasRestorableSession\(\)/);
  assert.match(source, /const status = overrides\.status \?\? \(sessionActivationEnabled \? activatedStatus : 'anonymous'\)/);
  assert.match(source, /getAccessToken\(\)\s*\{\s*return sessionActivationEnabled \? state\.accessToken : undefined/);
  assert.match(source, /getDeviceToken\(\)\s*\{\s*return sessionActivationEnabled \? state\.deviceToken : undefined/);
});

test('startup restore is gated by autoLogin preference and preserves legacy sessions', () => {
  const source = readSource('apps/desktop-main/src/index.ts');
  const startupSection = sourceSection(
    source,
    'updateStartupStatus({ phase: \'restoring-auth\', target: \'unknown\' });',
    'syncDesktopBrandPresentation(restoredAuth);'
  );

  assert.match(startupSection, /loginPreferenceRuntime\.ensureLegacyAutoLoginMigration/);
  assert.match(startupSection, /hasRestorableSession: authRuntime\.hasRestorableSession\(\)/);
  assert.match(startupSection, /authRuntime\.setSessionActivationEnabled\(loginPreference\.autoLogin\)/);
  assert.match(startupSection, /loginPreference\.autoLogin \? await authRuntime\.restore\(\) : authRuntime\.snapshot\(\)/);
});

test('preload and renderer expose separate remember-info and auto-login controls', () => {
  const mainSource = readSource('apps/desktop-main/src/index.ts');
  const preloadSource = readSource('apps/desktop-preload/src/index.ts');
  const rendererSource = readSource('apps/desktop-renderer/src/App.tsx');

  for (const channel of [
    'get-login-preference',
    'set-login-preference',
    'get-remembered-login-info',
    'clear-remembered-login-info'
  ]) {
    assert.match(mainSource, new RegExp(`kt4-desktop:${channel}`));
    assert.match(preloadSource, new RegExp(channel));
  }

  assert.match(rendererSource, /rememberLoginInfo/);
  assert.match(rendererSource, /autoLoginLabel/);
  assert.match(rendererSource, /updateAutoLoginPreference/);
  assert.match(rendererSource, /clearRememberedLoginInfo/);
  assert.match(rendererSource, /rememberLoginInfo: options\?\.rememberLoginInfo \?\? rememberLoginInfo/);
});

test('logout disables auto login without clearing remembered credentials by default', () => {
  const source = readSource('apps/desktop-main/src/index.ts');
  const logoutSection = sourceSection(
    source,
    "ipcMain.handle('kt4-desktop:auth-logout'",
    "ipcMain.handle(\n  'kt4-desktop:auth-request-logout-and-quit'"
  );

  assert.match(logoutSection, /loginPreferenceRuntime\.setPreference\(\{ autoLogin: false \}\)/);
  assert.doesNotMatch(logoutSection, /clearRememberedLoginInfo/);
});
