'use strict';

const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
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
  resolvePreferredDesktopAppUpdatePackageDownloadUrl,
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
  const { downloadEvents, fetchImpl, ...runtimeOptions } = options;
  return createDesktopAppUpdateRuntime({
    currentVersion: '4.0.5',
    platform: 'darwin',
    arch: 'arm64',
    userDataPath,
    manifestUrl: 'https://example.invalid/api/v1/releases/desktop/manifest?channel=stable',
    openPath: async () => '',
    ...runtimeOptions,
    fetchImpl: async (url, init) => {
      if (String(url).includes('/api/v1/releases/desktop/download-events')) {
        if (Array.isArray(downloadEvents)) {
          downloadEvents.push(JSON.parse(String(init?.body ?? '{}')));
        }
        return Response.json({ recorded: true });
      }
      if (fetchImpl) {
        return fetchImpl(url, init);
      }
      return fetch(url, init);
    }
  });
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function createManifestForPackage(version, buffer, overrides = {}) {
  return {
    schemaVersion: 1,
    channel: 'stable',
    latestVersion: version,
    publishedAt: '2026-06-01T00:00:00.000Z',
    releaseNotes: [`stable ${version}`],
    packages: [
      {
        platform: 'darwin',
        arch: 'arm64',
        fileName: `app-${version}.pkg`,
        downloadUrl: `https://example.invalid/app-${version}.pkg`,
        sha256: sha256(buffer),
        size: buffer.byteLength,
        ...overrides
      }
    ]
  };
}

function readRequestHeader(init, name) {
  const headers = init?.headers;
  if (!headers) {
    return null;
  }
  if (headers instanceof Headers) {
    return headers.get(name);
  }
  if (Array.isArray(headers)) {
    const item = headers.find(([key]) => key.toLowerCase() === name.toLowerCase());
    return item?.[1] ?? null;
  }
  return headers[name] ?? headers[name.toLowerCase()] ?? null;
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

test('normalizeDesktopAppUpdateManifest keeps compatible multi-source download metadata', () => {
  const manifest = normalizeDesktopAppUpdateManifest({
    schemaVersion: 1,
    latestVersion: '4.7.0',
    publishedAt: '2026-06-10T00:00:00.000Z',
    releaseNotes: [],
    packages: [
      {
        platform: 'darwin',
        arch: 'arm64',
        fileName: 'app-4.7.0.pkg',
        downloadUrl: 'https://download.entai.im/app-4.7.0.pkg',
        smartDownloadUrl: '/api/v1/releases/desktop/download/4.7.0/darwin%3Aarm64%3Apkg%3Aapp-4.7.0.pkg',
        downloadSources: [
          { role: 'accelerated', type: 'github', label: 'GitHub', url: 'https://github.com/SupenBysz/bjch/releases/download/v4.7.0/app-4.7.0.pkg' },
          { role: 'accelerated', type: 'oss', region: 'china', label: '国内 OSS', url: 'https://bjch-sz.oss-cn-shenzhen.aliyuncs.com/bjch/public/desktop-updates/stable/4.7.0/app-4.7.0.pkg' },
          { role: 'fallback', type: 'asset', label: '兜底下载', url: 'https://asset.entai.im/bjch/public/desktop-updates/stable/4.7.0/app-4.7.0.pkg' }
        ],
        sha256: 'a'.repeat(64),
        size: 123
      }
    ]
  });

  assert.equal(manifest.packages[0].downloadUrl, 'https://download.entai.im/app-4.7.0.pkg');
  assert.equal(manifest.packages[0].smartDownloadUrl, '/api/v1/releases/desktop/download/4.7.0/darwin%3Aarm64%3Apkg%3Aapp-4.7.0.pkg');
  assert.equal(manifest.packages[0].downloadSources.length, 3);
  assert.equal(manifest.packages[0].downloadSources[0].role, 'accelerated');
  assert.equal(manifest.packages[0].downloadSources[2].role, 'fallback');
});

test('resolvePreferredDesktopAppUpdatePackageDownloadUrl prefers GitHub source over default CDN', () => {
  const manifest = normalizeDesktopAppUpdateManifest({
    schemaVersion: 1,
    latestVersion: '4.7.0',
    publishedAt: '2026-06-10T00:00:00.000Z',
    releaseNotes: [],
    packages: [
      {
        platform: 'darwin',
        arch: 'arm64',
        fileName: 'app-4.7.0.pkg',
        downloadUrl: 'https://download.entai.im/app-4.7.0.pkg',
        downloadSources: [
          { role: 'accelerated', type: 'github', label: 'GitHub', url: 'https://github.com/SupenBysz/bjch/releases/download/v4.7.0/app-4.7.0.pkg' },
          { role: 'accelerated', type: 'cdn', label: '国外下载', url: 'https://download.entai.im/app-4.7.0.pkg' }
        ],
        sha256: 'a'.repeat(64),
        size: 123
      }
    ]
  });

  assert.equal(
    resolvePreferredDesktopAppUpdatePackageDownloadUrl(manifest.packages[0]),
    'https://github.com/SupenBysz/bjch/releases/download/v4.7.0/app-4.7.0.pkg'
  );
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

test('app update downloads package with resumable range chunks when server supports range', async () => {
  const packageBuffer = Buffer.alloc(2 * 1024 * 1024 + 17);
  for (let index = 0; index < packageBuffer.length; index += 1) {
    packageBuffer[index] = index % 251;
  }
  const manifest = createManifestForPackage('4.0.8', packageBuffer);
  const rangeRequests = [];
  const runtime = createRuntime({
    fetchImpl: async (url, init) => {
      const method = init?.method ?? 'GET';
      if (String(url).includes('/manifest')) {
        return Response.json(manifest);
      }
      if (method === 'HEAD') {
        return new Response(null, {
          status: 200,
          headers: {
            'accept-ranges': 'bytes',
            'content-length': String(packageBuffer.byteLength),
            etag: '"range-test"'
          }
        });
      }
      const range = readRequestHeader(init, 'Range');
      assert.ok(range, 'range download should request byte ranges');
      rangeRequests.push(range);
      const match = /^bytes=(\d+)-(\d+)$/.exec(range);
      assert.ok(match, `unexpected range header ${range}`);
      const start = Number.parseInt(match[1], 10);
      const end = Number.parseInt(match[2], 10);
      return new Response(packageBuffer.subarray(start, end + 1), {
        status: 206,
        headers: {
          'content-range': `bytes ${start}-${end}/${packageBuffer.byteLength}`,
          'content-length': String(end - start + 1)
        }
      });
    }
  });

  await runtime.checkForUpdates({ manual: true });
  const state = await runtime.downloadUpdate();

  assert.equal(state.status, 'ready_to_install');
  assert.equal(state.progress.percent, 100);
  assert.ok(rangeRequests.length > 1, 'download should be split into multiple range requests');
});

test('app update uses real range probes then sends ordinary chunks through the fastest accelerated source', async () => {
  const packageBuffer = Buffer.alloc(12 * 1024 * 1024 + 101);
  for (let index = 0; index < packageBuffer.length; index += 1) {
    packageBuffer[index] = (index * 11) % 251;
  }
  const manifest = createManifestForPackage('4.2.0', packageBuffer, {
    downloadUrl: 'https://download.entai.im/app-4.2.0.pkg',
    downloadSources: [
      { role: 'accelerated', type: 'github', label: 'GitHub', url: 'https://github.com/SupenBysz/bjch/releases/download/v4.2.0/app-4.2.0.pkg' },
      { role: 'accelerated', type: 'cdn', label: '国外下载', url: 'https://download.entai.im/app-4.2.0.pkg' },
      { role: 'fallback', type: 'asset', label: '兜底下载', url: 'https://asset.entai.im/app-4.2.0.pkg' }
    ]
  });
  const rangeRequests = [];
  const runtime = createRuntime({
    fetchImpl: async (url, init) => {
      const method = init?.method ?? 'GET';
      if (String(url).includes('/manifest')) {
        return Response.json(manifest);
      }
      if (method === 'HEAD') {
        return new Response(null, {
          status: 200,
          headers: {
            'accept-ranges': 'bytes',
            'content-length': String(packageBuffer.byteLength),
            etag: '"multi-source-test"'
          }
        });
      }
      const range = readRequestHeader(init, 'Range');
      assert.ok(range, 'multi-source range download should request byte ranges');
      const host = new URL(String(url)).host;
      if (host === 'download.entai.im') {
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
      const match = /^bytes=(\d+)-(\d+)$/.exec(range);
      assert.ok(match, `unexpected range header ${range}`);
      const start = Number.parseInt(match[1], 10);
      const end = Number.parseInt(match[2], 10);
      rangeRequests.push({ host, start, end, size: end - start + 1 });
      return new Response(packageBuffer.subarray(start, end + 1), {
        status: 206,
        headers: {
          'content-range': `bytes ${start}-${end}/${packageBuffer.byteLength}`,
          'content-length': String(end - start + 1)
        }
      });
    }
  });

  await runtime.checkForUpdates({ manual: true });
  const state = await runtime.downloadUpdate();

  assert.equal(state.status, 'ready_to_install');
  assert.equal(state.progress.percent, 100);
  assert.ok(rangeRequests.some((item) => item.host === 'github.com'), 'GitHub should receive an initial real probe chunk');
  assert.ok(rangeRequests.some((item) => item.host === 'download.entai.im'), 'secondary accelerated source should receive a small real probe chunk');
  assert.equal(rangeRequests.some((item) => item.host === 'asset.entai.im'), false);
  const ordinaryChunks = rangeRequests.filter((item) => item.size > 1024 * 1024);
  assert.ok(ordinaryChunks.length > 0, 'test package should contain ordinary chunks after probe chunks');
  assert.deepEqual([...new Set(ordinaryChunks.map((item) => item.host))], ['github.com']);
});

test('app update uses fallback download source only after accelerated sources fail', async () => {
  const packageBuffer = Buffer.alloc(2 * 1024 * 1024 + 131);
  for (let index = 0; index < packageBuffer.length; index += 1) {
    packageBuffer[index] = (index * 13) % 253;
  }
  const manifest = createManifestForPackage('4.2.1', packageBuffer, {
    downloadUrl: 'https://download.entai.im/app-4.2.1.pkg',
    downloadSources: [
      { role: 'accelerated', type: 'cdn', label: '国外下载', url: 'https://download.entai.im/app-4.2.1.pkg' },
      { role: 'accelerated', type: 'cdn', label: '国内加速', url: 'https://download.kysion.net/app-4.2.1.pkg' },
      { role: 'fallback', type: 'asset', label: '兜底下载', url: 'https://asset.entai.im/app-4.2.1.pkg' }
    ]
  });
  const rangeHosts = [];
  const runtime = createRuntime({
    fetchImpl: async (url, init) => {
      const requestUrl = String(url);
      const method = init?.method ?? 'GET';
      if (requestUrl.includes('/manifest')) {
        return Response.json(manifest);
      }
      if (requestUrl.includes('download.entai.im') || requestUrl.includes('download.kysion.net')) {
        if (method === 'HEAD') {
          return new Response(null, { status: 500 });
        }
        return new Response('accelerated source unavailable', { status: 500 });
      }
      if (method === 'HEAD') {
        return new Response(null, {
          status: 200,
          headers: {
            'accept-ranges': 'bytes',
            'content-length': String(packageBuffer.byteLength),
            etag: '"fallback-source-test"'
          }
        });
      }
      const range = readRequestHeader(init, 'Range');
      assert.ok(range, 'fallback range download should request byte ranges');
      rangeHosts.push(new URL(requestUrl).host);
      const match = /^bytes=(\d+)-(\d+)$/.exec(range);
      assert.ok(match, `unexpected range header ${range}`);
      const start = Number.parseInt(match[1], 10);
      const end = Number.parseInt(match[2], 10);
      return new Response(packageBuffer.subarray(start, end + 1), {
        status: 206,
        headers: {
          'content-range': `bytes ${start}-${end}/${packageBuffer.byteLength}`,
          'content-length': String(end - start + 1)
        }
      });
    }
  });

  await runtime.checkForUpdates({ manual: true });
  const state = await runtime.downloadUpdate();

  assert.equal(state.status, 'ready_to_install');
  assert.equal(state.progress.percent, 100);
  assert.ok(rangeHosts.length > 1);
  assert.deepEqual([...new Set(rangeHosts)], ['asset.entai.im']);
});

test('app update resumes from completed range chunks after a failed download attempt', async () => {
  const packageBuffer = Buffer.alloc(2 * 1024 * 1024 + 33);
  for (let index = 0; index < packageBuffer.length; index += 1) {
    packageBuffer[index] = (index * 7) % 253;
  }
  const manifest = createManifestForPackage('4.1.0', packageBuffer);
  const userDataPath = fs.mkdtempSync(path.join(os.tmpdir(), 'kt4-app-update-resume-'));
  let attempt = 1;
  const secondAttemptRanges = [];
  const fetchImpl = async (url, init) => {
    const method = init?.method ?? 'GET';
    if (String(url).includes('/manifest')) {
      return Response.json(manifest);
    }
    if (method === 'HEAD') {
      return new Response(null, {
        status: 200,
        headers: {
          'accept-ranges': 'bytes',
          'content-length': String(packageBuffer.byteLength),
          etag: '"resume-test"'
        }
      });
    }
    const range = readRequestHeader(init, 'Range');
    assert.ok(range, 'range download should request byte ranges');
    const match = /^bytes=(\d+)-(\d+)$/.exec(range);
    assert.ok(match, `unexpected range header ${range}`);
    const start = Number.parseInt(match[1], 10);
    const end = Number.parseInt(match[2], 10);
    if (attempt === 1 && start > 0) {
      return new Response('temporary failure', { status: 500 });
    }
    if (attempt === 2) {
      secondAttemptRanges.push(range);
    }
    return new Response(packageBuffer.subarray(start, end + 1), {
      status: 206,
      headers: {
        'content-range': `bytes ${start}-${end}/${packageBuffer.byteLength}`,
        'content-length': String(end - start + 1)
      }
    });
  };

  const firstRuntime = createRuntime({ userDataPath, fetchImpl });
  await firstRuntime.checkForUpdates({ manual: true });
  const failedState = await firstRuntime.downloadUpdate();
  assert.equal(failedState.status, 'failed');

  attempt = 2;
  const secondRuntime = createRuntime({ userDataPath, fetchImpl });
  await secondRuntime.checkForUpdates({ manual: true });
  const recoveredState = await secondRuntime.downloadUpdate();

  assert.equal(recoveredState.status, 'ready_to_install');
  assert.equal(recoveredState.progress.percent, 100);
  assert.equal(secondAttemptRanges.some((range) => range.startsWith('bytes=0-')), false);
});

test('app update falls back to ordinary download when server does not support range', async () => {
  const packageBuffer = Buffer.from('ordinary-download-package');
  const manifest = createManifestForPackage('4.0.9', packageBuffer);
  const downloadRequests = [];
  const downloadEvents = [];
  const runtime = createRuntime({
    downloadEvents,
    fetchImpl: async (url, init) => {
      const method = init?.method ?? 'GET';
      if (String(url).includes('/manifest')) {
        return Response.json(manifest);
      }
      if (method === 'HEAD') {
        return new Response(null, {
          status: 200,
          headers: {
            'content-length': String(packageBuffer.byteLength)
          }
        });
      }
      const range = readRequestHeader(init, 'Range');
      if (range) {
        return new Response(packageBuffer, {
          status: 200,
          headers: {
            'content-length': String(packageBuffer.byteLength)
          }
        });
      }
      downloadRequests.push({ url: String(url), range });
      return new Response(packageBuffer, {
        status: 200,
        headers: {
          'content-length': String(packageBuffer.byteLength)
        }
      });
    }
  });

  await runtime.checkForUpdates({ manual: true });
  const state = await runtime.downloadUpdate();

  assert.equal(state.status, 'ready_to_install');
  assert.equal(state.progress.percent, 100);
  assert.equal(downloadRequests.length, 1);
  assert.equal(downloadRequests[0].range, null);
  assert.deepEqual(downloadEvents.map((item) => item.status), ['started', 'completed']);
  assert.equal(downloadEvents[1].packageId, 'macos:arm64:pkg:app-4.0.9.pkg');
  assert.equal(downloadEvents[1].bytesDownloaded, packageBuffer.byteLength);
});
