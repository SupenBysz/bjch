'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const repoRoot = path.resolve(__dirname, '../../..');

function readSource(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');
}

test('change password uses themed desktop window instead of page modal', () => {
  const appSource = readSource('apps/desktop-renderer/src/App.tsx');
  const routerSource = readSource('apps/desktop-renderer/src/app/modalRouter.tsx');
  const mainSource = readSource('apps/desktop-main/src/index.ts');
  const preloadSource = readSource('apps/desktop-preload/src/index.ts');

  assert.doesNotMatch(appSource, /isChangePasswordOpen/);
  assert.doesNotMatch(appSource, /setIsChangePasswordOpen/);
  assert.match(routerSource, /'change-password'/);
  assert.match(mainSource, /kt4-desktop:open-change-password-window/);
  assert.match(mainSource, /kt4-desktop:close-change-password-window/);
  assert.match(preloadSource, /openChangePasswordWindow/);
  assert.match(preloadSource, /closeChangePasswordWindow/);
  assert.match(preloadSource, /onChangePasswordWindowThemeChanged/);
});

test('top account menu uses anchored desktop window instead of renderer dropdown', () => {
  const appSource = readSource('apps/desktop-renderer/src/App.tsx');
  const routerSource = readSource('apps/desktop-renderer/src/app/modalRouter.tsx');
  const mainSource = readSource('apps/desktop-main/src/index.ts');
  const preloadSource = readSource('apps/desktop-preload/src/index.ts');
  const accountMenuSource = readSource('apps/desktop-renderer/src/AccountMenuWindowApp.tsx');

  assert.doesNotMatch(appSource, /workspace-account-menu/);
  assert.match(appSource, /openAccountMenuWindow/);
  assert.match(routerSource, /'account-menu'/);
  assert.match(mainSource, /kt4-desktop:open-account-menu-window/);
  assert.match(mainSource, /modal:\s*'account-menu'/);
  assert.match(mainSource, /alwaysOnTop:\s*true/);
  assert.match(mainSource, /menuWindow\.on\('blur'/);
  assert.match(preloadSource, /openAccountMenuWindow/);
  assert.match(preloadSource, /submitAccountMenuWindowAction/);
  assert.match(preloadSource, /onAccountMenuWindowThemeChanged/);
  assert.match(accountMenuSource, /ThemedWindowShell/);
  assert.match(accountMenuSource, /submitAccountMenuWindowAction/);
});

test('change password submits confirm password through the gateway contract', () => {
  const authRuntimeSource = readSource('apps/desktop-main/src/auth-runtime.ts');
  const authClientSource = readSource('packages/communication/src/auth-client.ts');
  const mainSource = readSource('apps/desktop-main/src/index.ts');

  assert.match(authRuntimeSource, /confirmPassword/);
  assert.match(authRuntimeSource, /new_password_confirmation_mismatch/);
  assert.match(authClientSource, /confirm_password:\s*request\.confirmPassword/);
  assert.match(mainSource, /change-password-succeeded/);
});
