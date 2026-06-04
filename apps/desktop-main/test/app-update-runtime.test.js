'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const {
  compareDesktopAppVersions,
  createDesktopAppUpdateRuntime,
  deriveDesktopAppUpdateManifestUrlForChannel,
  normalizeDesktopAppUpdateHistoryManifest,
  normalizeDesktopAppUpdateManifest,
  selectDesktopAppUpdatePackage
} = require('../dist/app-update-runtime.js');

function createManifest(version, channel = 'stable') {
  return {
    schemaVersion: 1,
    channel,
    latestVersion: version,
    publishedAt: '2026-06-01T00:00:00.000Z',
    releaseNotes: [`${channel} ${version}`],
    packages: [
      {
        platform: 'darwin',
        arch: 'arm64',
        fileName: `app-${version}-${channel}.pkg`,
        downloadUrl: `https://example.invalid/app-${version}-${channel}.pkg`,
        sha256: 'e'.repeat(64),
        size: 123
      }
    ]
  };
}

function createRuntime(options = {}) {
  const userDataPath = fs.mkdtempSync(path.join(os.tmpdir(), 'kt4-app-update-'));
  return createDesktopAppUpdateRuntime({
    currentVersion: '4.0.5',
    platform: 'darwin',
    arch: 'arm64',
    userDataPath,
    manifestUrl: 'https://example.invalid/api/v1/releases/desktop/manifest?channel=stable',
    openPath: async () => '',
    ...options
  });
}

test('compareDesktopAppVersions compares numeric release parts', () => {
  assert.equal(compareDesktopAppVersions('4.0.5', '4.0.4'), 1);
  assert.equal(compareDesktopAppVersions('4.0.4', '4.0.4'), 0);
  assert.equal(compareDesktopAppVersions('4.0.3', '4.0.4'), -1);
  assert.equal(compareDesktopAppVersions('4.10.0', '4.2.9'), 1);
});

test('normalizeDesktopAppUpdateManifest validates schema and packages', () => {
  const manifest = normalizeDesktopAppUpdateManifest({
    schemaVersion: 1,
    channel: 'stable',
    latestVersion: '4.0.5',
    publishedAt: '2026-05-16T00:00:00.000Z',
    releaseNotes: ['Update'],
    historyUrl: 'https://example.invalid/desktop-update-history.json',
    packages: [
      {
        platform: 'darwin',
        arch: 'arm64',
        fileName: '<productName>-4.0.5-arm64.pkg',
        downloadUrl: 'https://example.invalid/%3CproductName%3E-4.0.5-arm64.pkg',
        sha256: 'a'.repeat(64),
        size: 123
      }
    ]
  });

  assert.equal(manifest.latestVersion, '4.0.5');
  assert.equal(manifest.historyUrl, 'https://example.invalid/desktop-update-history.json');
  assert.equal(manifest.packages[0].platform, 'darwin');
});

test('normalizeDesktopAppUpdateManifest rejects insecure package URLs', () => {
  assert.throws(
    () => normalizeDesktopAppUpdateManifest({
      schemaVersion: 1,
      latestVersion: '4.0.5',
      publishedAt: '2026-05-16T00:00:00.000Z',
      packages: [
        {
          platform: 'win32',
          arch: 'x64',
          fileName: '<productName>-4.0.5-win-x64.msi',
          downloadUrl: 'http://example.invalid/%3CproductName%3E-4.0.5-win-x64.msi',
          sha256: 'b'.repeat(64),
          size: 123
        }
      ]
    }),
    /HTTPS/
  );
});

test('normalizeDesktopAppUpdateManifest rejects insecure history URLs', () => {
  assert.throws(
    () => normalizeDesktopAppUpdateManifest({
      schemaVersion: 1,
      latestVersion: '4.0.5',
      publishedAt: '2026-05-16T00:00:00.000Z',
      historyUrl: 'http://example.invalid/desktop-update-history.json',
      packages: [
        {
          platform: 'win32',
          arch: 'x64',
          fileName: '<productName>-4.0.5-win-x64.msi',
          downloadUrl: 'https://example.invalid/%3CproductName%3E-4.0.5-win-x64.msi',
          sha256: 'b'.repeat(64),
          size: 123
        }
      ]
    }),
    /HTTPS/
  );
});

test('normalizeDesktopAppUpdateHistoryManifest sorts and deduplicates versions', () => {
  const history = normalizeDesktopAppUpdateHistoryManifest({
    schemaVersion: 1,
    channel: 'stable',
    generatedAt: '2026-05-16T00:00:00.000Z',
    versions: [
      {
        version: '4.0.1',
        publishedAt: '2026-05-14T00:00:00.000Z',
        releaseNotes: ['Older']
      },
      {
        version: '4.1.0',
        publishedAt: '2026-05-16T00:00:00.000Z',
        releaseNotes: ['Latest']
      },
      {
        version: '4.0.1',
        publishedAt: '2026-05-13T00:00:00.000Z',
        releaseNotes: ['Duplicate']
      }
    ]
  });

  assert.deepEqual(history.versions.map((item) => item.version), ['4.1.0', '4.0.1']);
  assert.deepEqual(history.versions[1].releaseNotes, ['Older']);
});

test('selectDesktopAppUpdatePackage matches platform and arch only', () => {
  const manifest = normalizeDesktopAppUpdateManifest({
    schemaVersion: 1,
    latestVersion: '4.0.5',
    publishedAt: '2026-05-16T00:00:00.000Z',
    releaseNotes: [],
    packages: [
      {
        platform: 'darwin',
        arch: 'x64',
        fileName: '<productName>-4.0.5-x64.pkg',
        downloadUrl: 'https://example.invalid/%3CproductName%3E-4.0.5-x64.pkg',
        sha256: 'c'.repeat(64),
        size: 123
      },
      {
        platform: 'win32',
        arch: 'x64',
        fileName: '<productName>-4.0.5-win-x64.msi',
        downloadUrl: 'https://example.invalid/%3CproductName%3E-4.0.5-win-x64.msi',
        sha256: 'd'.repeat(64),
        size: 456
      }
    ]
  });

  assert.equal(selectDesktopAppUpdatePackage(manifest, 'darwin', 'arm64'), null);
  assert.equal(selectDesktopAppUpdatePackage(manifest, 'win32', 'x64')?.fileName, '<productName>-4.0.5-win-x64.msi');
});

test('deriveDesktopAppUpdateManifestUrlForChannel rewrites query channel', () => {
  assert.equal(
    deriveDesktopAppUpdateManifestUrlForChannel(
      'https://example.invalid/api/v1/releases/desktop/manifest?channel=stable',
      'beta',
      'stable'
    ),
    'https://example.invalid/api/v1/releases/desktop/manifest?channel=beta'
  );
});

test('app update beta preference checks beta channel before stable fallback', async () => {
  const calls = [];
  const runtime = createRuntime({
    fetchImpl: async (url) => {
      calls.push(String(url));
      if (String(url).includes('channel=beta')) {
        return new Response('missing', { status: 404 });
      }
      return Response.json(createManifest('4.0.6', 'stable'));
    }
  });

  const preferenceState = await runtime.setBetaUpdatesEnabled({ enabled: true });
  assert.equal(preferenceState.betaUpdatesEnabled, true);
  assert.equal(preferenceState.channel, 'beta');

  const state = await runtime.checkForUpdates({ manual: true });
  assert.equal(state.status, 'available');
  assert.equal(state.channel, 'stable');
  assert.equal(state.latestVersion, '4.0.6');
  assert.deepEqual(calls, [
    'https://example.invalid/api/v1/releases/desktop/manifest?channel=beta',
    'https://example.invalid/api/v1/releases/desktop/manifest?channel=stable'
  ]);
});

test('app update defaults to stable channel when beta is configured but preference is off', async () => {
  const calls = [];
  const runtime = createRuntime({
    channel: 'beta',
    fetchImpl: async (url) => {
      calls.push(String(url));
      return Response.json(createManifest('4.0.6', String(url).includes('channel=beta') ? 'beta' : 'stable'));
    }
  });

  const initialState = runtime.getState();
  assert.equal(initialState.betaUpdatesEnabled, false);
  assert.equal(initialState.channel, 'stable');

  const state = await runtime.checkForUpdates({ manual: true });
  assert.equal(state.status, 'available');
  assert.equal(state.channel, 'stable');
  assert.equal(state.latestVersion, '4.0.6');
  assert.deepEqual(calls, [
    'https://example.invalid/api/v1/releases/desktop/manifest?channel=stable'
  ]);
});

test('app update beta preference uses beta package without stable fallback when available', async () => {
  const calls = [];
  const runtime = createRuntime({
    fetchImpl: async (url) => {
      calls.push(String(url));
      return Response.json(createManifest('4.0.7', String(url).includes('channel=beta') ? 'beta' : 'stable'));
    }
  });

  await runtime.setBetaUpdatesEnabled({ enabled: true });
  const state = await runtime.checkForUpdates({ manual: true });
  assert.equal(state.status, 'available');
  assert.equal(state.channel, 'beta');
  assert.equal(state.latestVersion, '4.0.7');
  assert.equal(state.package.fileName, 'app-4.0.7-beta.pkg');
  assert.deepEqual(calls, [
    'https://example.invalid/api/v1/releases/desktop/manifest?channel=beta'
  ]);
});
