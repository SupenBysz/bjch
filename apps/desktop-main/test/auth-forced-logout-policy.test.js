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

test('desktop forced logout is limited to explicit session replacement signals', () => {
  const source = readSource('apps/desktop-main/src/index.ts');

  const ipcClassifier = sourceSection(
    source,
    'function isIpcAuthInvalidError',
    'function shouldForceLogoutForIpcAuthError'
  );
  assert.doesNotMatch(ipcClassifier, /status\s*===\s*401/);
  assert.doesNotMatch(ipcClassifier, /auth_session_expired/);
  assert.doesNotMatch(ipcClassifier, /unauthorized/);
  assert.match(ipcClassifier, /resolveForcedLogoutReasonFromText/);

  const sessionStateResolver = sourceSection(
    source,
    'function resolveAuthSessionStateInvalidReason',
    'async function verifyAuthSessionStateForRuntimeControl'
  );
  assert.doesNotMatch(sessionStateResolver, /return\s+['"]auth_session_expired['"]/);
  assert.match(sessionStateResolver, /resolveForcedLogoutReasonFromText/);

  const forcedLogoutWrapper = sourceSection(
    source,
    'async function forceLogoutOnlyForExplicitSessionReplaced',
    'async function refreshTranslationGatewayAccessToken'
  );
  assert.match(forcedLogoutWrapper, /if\s*\(\s*!forcedLogoutReason\s*\)/);
  assert.match(forcedLogoutWrapper, /did not clear desktop session/);
});

test('runtime control degrades instead of force logging out for generic runtime auth failures', () => {
  const source = readSource('apps/desktop-main/src/runtime-control-runtime.ts');

  assert.doesNotMatch(source, /triggerForcedLogout\(\s*['"]auth_session_expired['"]/);
  assert.doesNotMatch(source, /triggerForcedLogout\(\s*['"]kt4_runtime_session_not_active['"]/);
  assert.match(source, /setDegradedState\('kt4_runtime_session_not_active'/);
  assert.match(source, /resolveAuthSessionInvalidReason/);
  assert.match(source, /isExplicitSessionReplacedText/);
});

test('restore and renderer confirmation do not clear sessions on generic auth or network errors', () => {
  const authSource = readSource('apps/desktop-main/src/auth-runtime.ts');
  const restoreClassifier = sourceSection(
    authSource,
    'function isExplicitSessionReplacedRestoreFailure',
    'export function createAuthRuntime'
  );
  assert.doesNotMatch(restoreClassifier, /auth_session_expired/);
  assert.doesNotMatch(restoreClassifier, /unauthorized/);
  assert.doesNotMatch(restoreClassifier, /token expired/);
  assert.match(restoreClassifier, /replaced_by_new_login/);

  const rendererSource = readSource('apps/desktop-renderer/src/App.tsx');
  const rendererClassifier = sourceSection(
    rendererSource,
    'function isAuthSessionExpiredError',
    'function formatTeamRequestError'
  );
  assert.doesNotMatch(rendererClassifier, /auth_session_expired/);
  assert.doesNotMatch(rendererClassifier, /auth_invalid_token/);
  assert.doesNotMatch(rendererClassifier, /unauthorized/);
  assert.match(rendererClassifier, /replaced_by_new_login/);

  const rendererConfirm = sourceSection(
    rendererSource,
    'async function handleConfirmAuthSessionExpired',
    'async function refreshPluginResolutionSnapshot'
  );
  assert.match(rendererConfirm, /if\s*\(\s*!isAuthSessionExpiredError\(forcedSignOutSignal\)\s*\)/);
  assert.match(rendererConfirm, /已保留当前登录态/);
});
