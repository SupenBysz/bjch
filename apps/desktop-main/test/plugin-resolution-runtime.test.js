'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const {
  createPluginResolutionRuntime
} = require('../dist/plugin-resolution-runtime.js');

function sha256Hex(input) {
  return require('node:crypto').createHash('sha256').update(input).digest('hex');
}

function createPlugin(version, runtimeText, stylesText = '.kt4-plugin{}') {
  const runtimeChecksum = sha256Hex(runtimeText);
  const stylesChecksum = sha256Hex(stylesText);

  return {
    pluginId: 'telegram-adapter',
    platform: 'telegram',
    version,
    manifest: {
      schemaVersion: '1.0',
      pluginId: 'telegram-adapter',
      platform: 'telegram',
      version,
      displayName: 'Telegram Adapter',
      entry: {
        runtime: `/api/v1/plugins/artifacts/telegram-adapter/${version}/runtime.js`,
        styles: `/api/v1/plugins/artifacts/telegram-adapter/${version}/styles.css`
      },
      checksums: {
        runtime: runtimeChecksum,
        styles: stylesChecksum
      }
    },
    artifacts: [
      {
        kind: 'script',
        url: `/api/v1/plugins/artifacts/telegram-adapter/${version}/runtime.js`,
        checksum: runtimeChecksum
      },
      {
        kind: 'style',
        url: `/api/v1/plugins/artifacts/telegram-adapter/${version}/styles.css`,
        checksum: stylesChecksum
      }
    ],
    integrity: {
      runtime: runtimeChecksum,
      styles: stylesChecksum
    },
    activationPolicy: 'auto',
    priority: 10,
    updateAction: 'upgrade'
  };
}

function createRuntime({
  cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kt4-plugin-cache-')),
  plugins,
  getPlugins,
  artifactResolver,
  reportStates = []
}) {
  const registryClient = {
    async resolve() {
      return {
        schemaVersion: '1.0',
        resolvedAt: '2026-06-07T00:00:00.000Z',
        plugins: getPlugins ? getPlugins() : plugins,
        revokedPlugins: []
      };
    },
    async getArtifact(url) {
      return artifactResolver(url);
    },
    async reportRuntimeState(input) {
      reportStates.push(input);
      return {
        reportId: `report-${reportStates.length}`,
        ...input,
        reportedAt: input.reportedAt ?? '2026-06-07T00:00:00.000Z'
      };
    }
  };

  const pluginControlClient = {};

  return {
    cacheDir,
    runtime: createPluginResolutionRuntime({
      registryClient,
      pluginControlClient,
      desktopVersion: '4.6.10',
      pluginApiVersion: '1.0',
      releaseChannel: 'stable',
      runtimeMode: 'production',
      artifactCacheDir: cacheDir,
      getAuthSnapshot: () => ({
        status: 'authenticated',
        deviceId: 'device-1',
        userId: 'usr-1',
        username: 'operator',
        activeContext: {
          institutionId: 'tenant-1',
          teamId: 'team-1'
        }
      }),
      getPlatforms: () => ['telegram'],
      getWorkspaceSessionId: () => 'ws-1'
    }),
    reportStates
  };
}

function findCachedArtifact(cacheDir, fileName) {
  const pending = [cacheDir];
  while (pending.length > 0) {
    const current = pending.pop();
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const entryPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        pending.push(entryPath);
      } else if (entry.name === fileName) {
        return entryPath;
      }
    }
  }
  return undefined;
}

test('plugin resolution caches verified official artifacts and falls back when network is unavailable', async () => {
  const runtimeText = 'globalThis.__kt4TelegramAdapter = 1;';
  const stylesText = '.telegram-adapter { display: block; }';
  const plugin = createPlugin('4.0.0', runtimeText, stylesText);
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kt4-plugin-cache-'));
  let networkReads = 0;

  const first = createRuntime({
    cacheDir,
    plugins: [plugin],
    artifactResolver(url) {
      networkReads += 1;
      return String(url).endsWith('runtime.js') ? runtimeText : stylesText;
    }
  });
  await first.runtime.resolveOfficial({ correlationId: 'first-resolve' });

  assert.equal(networkReads, 2);
  assert.ok(findCachedArtifact(cacheDir, 'script.js'));
  assert.ok(findCachedArtifact(cacheDir, 'style.css'));

  const second = createRuntime({
    cacheDir,
    plugins: [plugin],
    artifactResolver() {
      throw new Error('network_unavailable');
    }
  });
  await second.runtime.resolveOfficial({ correlationId: 'second-resolve' });

  const snapshot = second.runtime.snapshot();
  assert.equal(snapshot.official.artifactStatus, 'ready');
  assert.equal(snapshot.official.preparedPluginCount, 1);
  assert.equal(snapshot.official.failedPluginCount, 0);
  assert.equal(second.runtime.getPreparedResolvedPluginArtifacts(plugin).runtime, runtimeText);
  assert.equal(second.reportStates.at(-1).plugins[0].source, 'registry-cache');
});

test('plugin resolution rejects corrupted cache when network artifact is unavailable', async () => {
  const runtimeText = 'globalThis.__kt4TelegramAdapter = 1;';
  const stylesText = '.telegram-adapter { display: block; }';
  const plugin = createPlugin('4.0.0', runtimeText, stylesText);
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kt4-plugin-cache-'));

  const first = createRuntime({
    cacheDir,
    plugins: [plugin],
    artifactResolver(url) {
      return String(url).endsWith('runtime.js') ? runtimeText : stylesText;
    }
  });
  await first.runtime.resolveOfficial({ correlationId: 'first-resolve' });

  fs.writeFileSync(findCachedArtifact(cacheDir, 'script.js'), 'corrupted-runtime', 'utf8');

  const second = createRuntime({
    cacheDir,
    plugins: [plugin],
    artifactResolver() {
      throw new Error('network_unavailable');
    }
  });
  await second.runtime.resolveOfficial({ correlationId: 'second-resolve' });

  const snapshot = second.runtime.snapshot();
  assert.equal(snapshot.official.artifactStatus, 'failed');
  assert.equal(snapshot.official.preparedPluginCount, 0);
  assert.equal(snapshot.official.failedPluginCount, 1);
});

test('official plugin update keeps previous effective plugin when new artifact cannot be prepared', async () => {
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kt4-plugin-cache-'));
  const stableRuntime = 'globalThis.__kt4TelegramAdapter = 1;';
  const stablePlugin = createPlugin('4.0.0', stableRuntime);
  const brokenPlugin = createPlugin('4.1.0', 'globalThis.__kt4TelegramAdapter = 2;');
  let plugins = [stablePlugin];

  const runtime = createRuntime({
    cacheDir,
    getPlugins: () => plugins,
    artifactResolver(url) {
      if (String(url).includes('/4.1.0/')) {
        throw new Error('registry_artifact_fetch_failed:503');
      }
      return String(url).endsWith('runtime.js') ? stableRuntime : '.kt4-plugin{}';
    }
  }).runtime;

  await runtime.resolveOfficial({ correlationId: 'initial-resolve' });
  assert.equal(runtime.getEffectivePlugins()[0].version, '4.0.0');

  plugins = [brokenPlugin];
  await assert.rejects(
    () => runtime.applyOfficialUpdate({ correlationId: 'update-resolve' }),
    /plugin_update_artifact_prepare_failed/
  );

  assert.equal(runtime.getEffectivePlugins()[0].version, '4.0.0');
  assert.equal(runtime.snapshot().update.phase, 'rolled_back');
});
