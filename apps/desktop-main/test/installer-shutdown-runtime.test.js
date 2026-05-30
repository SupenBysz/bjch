'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  buildInstallerShutdownPipeName,
  normalizeInstallerShutdownPipeToken,
  resolveInstallerShutdownUserToken,
  startInstallerShutdownListener
} = require('../dist/installer-shutdown-runtime.js');

test('installer shutdown pipe names are scoped by a safe user token', () => {
  assert.equal(normalizeInstallerShutdownPipeToken(' S-1-5-21-123-456 '), 'S-1-5-21-123-456');
  assert.equal(normalizeInstallerShutdownPipeToken('desktop user/domain'), 'desktop_user_domain');
  assert.equal(buildInstallerShutdownPipeName('S-1-5-21-123'), '\\\\.\\pipe\\BJCH_INSTALLER_SHUTDOWN_S-1-5-21-123');
});

test('installer shutdown token prefers Windows SID and falls back to username', () => {
  assert.equal(resolveInstallerShutdownUserToken({
    platform: 'win32',
    execFileSync: () => 'S-1-5-21-111-222\r\n',
    env: {}
  }), 'S-1-5-21-111-222');

  assert.equal(resolveInstallerShutdownUserToken({
    platform: 'win32',
    execFileSync: () => {
      throw new Error('powershell unavailable');
    },
    env: {
      USERDOMAIN: 'DESKTOP',
      USERNAME: 'supen'
    }
  }), 'DESKTOP_supen');
});

test('installer shutdown listener is inactive outside Windows', async () => {
  const listener = startInstallerShutdownListener({
    platform: 'darwin',
    onShutdown() {
      throw new Error('should not be called');
    }
  });

  assert.equal(listener.pipeName, null);
  await listener.close();
});
