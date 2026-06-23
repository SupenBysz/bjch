'use strict';

const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const {
  cleanupAppUpdateDownloadCache,
  compareDesktopAppVersions,
  createDesktopAppUpdateRuntime,
  deriveDesktopAppUpdateManifestUrlForChannel,
  normalizeDesktopAppUpdateHistoryManifest,
  normalizeDesktopAppUpdateManifest,
  resolvePreferredDesktopAppUpdatePackageDownloadUrl,
  selectDesktopAppIncrementalUpdatePackage,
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

test('compareDesktopAppVersions compares SemVer release and prerelease parts', () => {
  assert.equal(compareDesktopAppVersions('4.0.5', '4.0.4'), 1);
  assert.equal(compareDesktopAppVersions('4.0.4', '4.0.4'), 0);
  assert.equal(compareDesktopAppVersions('4.0.3', '4.0.4'), -1);
  assert.equal(compareDesktopAppVersions('4.10.0', '4.2.9'), 1);
  assert.equal(compareDesktopAppVersions('4.7.4', '4.7.4-beta.4'), 1);
  assert.equal(compareDesktopAppVersions('4.7.4-beta.4', '4.7.4'), -1);
  assert.equal(compareDesktopAppVersions('4.7.4-beta.10', '4.7.4-beta.2'), 1);
  assert.equal(compareDesktopAppVersions('4.7.5-beta.1', '4.7.4'), 1);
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

test('normalizeDesktopAppUpdateManifest keeps compatible incremental package metadata', () => {
  const manifest = normalizeDesktopAppUpdateManifest({
    schemaVersion: 1,
    latestVersion: '4.7.4-beta.2',
    publishedAt: '2026-06-18T00:00:00.000Z',
    releaseNotes: [],
    packages: [
      {
        platform: 'win32',
        arch: 'x64',
        fileName: 'bjch-4.7.4-beta.2-win-x64.msi',
        downloadUrl: 'https://download.entai.im/bjch-4.7.4-beta.2-win-x64.msi',
        sha256: 'a'.repeat(64),
        size: 128000000,
        incrementalPackages: [
          {
            fromVersion: '4.7.4-beta.1',
            toVersion: '4.7.4-beta.2',
            format: 'kt4-file-delta-v1',
            fileName: 'bjch-4.7.4-beta.1-to-4.7.4-beta.2-win-x64.kt4patch',
            downloadUrl: 'https://download.entai.im/bjch-4.7.4-beta.1-to-4.7.4-beta.2-win-x64.kt4patch',
            downloadSources: [
              {
                role: 'accelerated',
                type: 'github',
                label: 'GitHub',
                url: 'https://github.com/SupenBysz/bjch/releases/download/v4.7.4-beta.2/bjch-4.7.4-beta.1-to-4.7.4-beta.2-win-x64.kt4patch'
              }
            ],
            sha256: 'b'.repeat(64),
            size: 18000000,
            basePayloadSha256: 'c'.repeat(64),
            targetPayloadSha256: 'd'.repeat(64),
            minClientVersion: '4.7.4-beta.1'
          }
        ]
      }
    ]
  });

  assert.equal(manifest.packages[0].incrementalPackages.length, 1);
  assert.equal(manifest.packages[0].incrementalPackages[0].fromVersion, '4.7.4-beta.1');
  assert.equal(manifest.packages[0].incrementalPackages[0].downloadSources[0].type, 'github');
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
        fileName: 'bjch-4.7.0-darwin-arm64.pkg',
        downloadUrl: 'https://download.entai.im/bjch-4.7.0-darwin-arm64.pkg',
        downloadSources: [
          { role: 'accelerated', type: 'github', label: 'GitHub', url: 'https://github.com/SupenBysz/bjch/releases/download/v4.7.0/bjch-4.7.0-darwin-arm64.pkg' },
          { role: 'accelerated', type: 'cdn', label: '国外下载', url: 'https://download.entai.im/bjch-4.7.0-darwin-arm64.pkg' }
        ],
        sha256: 'a'.repeat(64),
        size: 123
      }
    ]
  });

  assert.equal(
    resolvePreferredDesktopAppUpdatePackageDownloadUrl(manifest.packages[0]),
    'https://github.com/SupenBysz/bjch/releases/download/v4.7.0/bjch-4.7.0-darwin-arm64.pkg'
  );
});

test('resolvePreferredDesktopAppUpdatePackageDownloadUrl skips malformed generated GitHub sources', () => {
  const manifest = normalizeDesktopAppUpdateManifest({
    schemaVersion: 1,
    latestVersion: '4.7.6-beta.5',
    publishedAt: '2026-06-22T00:00:00.000Z',
    releaseNotes: [],
    packages: [
      {
        platform: 'win32',
        arch: 'x64',
        fileName: 'bjch-4.7.6-beta.5-win-x64.msi',
        downloadUrl: 'https://github.com/SupenBysz/bjch/releases/download/v4.7.6-beta.5/bjch-4.7.6-beta.5-win-x64.msi',
        downloadSources: [
          {
            role: 'accelerated',
            type: 'github',
            label: 'GitHub',
            url: 'https://github.com/SupenBysz/bjch/releases/download/vv4.7.6-beta.5/bjch-4.7.6-beta.5-win-x64.msi'
          },
          {
            role: 'accelerated',
            type: 'cdn',
            label: '国外下载',
            url: 'https://download.entai.im/SupenBysz/bjch/releases/download/v4.7.6-beta.5/bjch-4.7.6-beta.5-win-x64.msi'
          },
          {
            role: 'accelerated',
            type: 'github',
            label: 'GitHub',
            url: 'https://github.com/SupenBysz/bjch/releases/download/v4.7.6-beta.5/bjch-4.7.6-beta.5-win-x64.msi'
          }
        ],
        sha256: 'a'.repeat(64),
        size: 127467520
      }
    ]
  });

  assert.equal(
    resolvePreferredDesktopAppUpdatePackageDownloadUrl(manifest.packages[0]),
    'https://github.com/SupenBysz/bjch/releases/download/v4.7.6-beta.5/bjch-4.7.6-beta.5-win-x64.msi'
  );
});

test('normalizeDesktopAppUpdateManifest rejects insecure incremental package URLs', () => {
  assert.throws(
    () => normalizeDesktopAppUpdateManifest({
      schemaVersion: 1,
      latestVersion: '4.7.4-beta.2',
      publishedAt: '2026-06-18T00:00:00.000Z',
      packages: [
        {
          platform: 'win32',
          arch: 'x64',
          fileName: 'bjch-4.7.4-beta.2-win-x64.msi',
          downloadUrl: 'https://download.entai.im/bjch-4.7.4-beta.2-win-x64.msi',
          sha256: 'a'.repeat(64),
          size: 128000000,
          incrementalPackages: [
            {
              fromVersion: '4.7.4-beta.1',
              toVersion: '4.7.4-beta.2',
              format: 'kt4-file-delta-v1',
              fileName: 'bjch-4.7.4-beta.1-to-4.7.4-beta.2-win-x64.kt4patch',
              downloadUrl: 'http://download.entai.im/bjch-4.7.4-beta.1-to-4.7.4-beta.2-win-x64.kt4patch',
              sha256: 'b'.repeat(64),
              size: 18000000
            }
          ]
        }
      ]
    }),
    /HTTPS/
  );
});

test('normalizeDesktopAppUpdateManifest rejects invalid incremental package metadata', () => {
  assert.throws(
    () => normalizeDesktopAppUpdateManifest({
      schemaVersion: 1,
      latestVersion: '4.7.4-beta.2',
      publishedAt: '2026-06-18T00:00:00.000Z',
      packages: [
        {
          platform: 'win32',
          arch: 'x64',
          fileName: 'bjch-4.7.4-beta.2-win-x64.msi',
          downloadUrl: 'https://download.entai.im/bjch-4.7.4-beta.2-win-x64.msi',
          sha256: 'a'.repeat(64),
          size: 128000000,
          incrementalPackages: [
            {
              fromVersion: '4.7.4-beta.1',
              toVersion: '4.7.4-beta.2',
              format: 'kt4-dir-delta-v0',
              fileName: 'bjch-4.7.4-beta.1-to-4.7.4-beta.2-win-x64.kt4patch',
              downloadUrl: 'https://download.entai.im/bjch-4.7.4-beta.1-to-4.7.4-beta.2-win-x64.kt4patch',
              sha256: 'not-a-sha256',
              size: 18000000
            }
          ]
        }
      ]
    }),
    /format is not supported/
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

test('app update manifests preserve markdown release notes with legacy list fallback', () => {
  const manifest = normalizeDesktopAppUpdateManifest({
    schemaVersion: 1,
    channel: 'stable',
    latestVersion: '4.8.0',
    publishedAt: '2026-06-18T00:00:00.000Z',
    releaseNotes: ['性能优化', '支持 Markdown 更新日志'],
    releaseNotesMarkdown: '# 4.8.0\n\n- **性能优化**\n- [下载说明](https://example.invalid/release)',
    releaseNotesFormat: 'markdown',
    packages: [
      {
        platform: 'darwin',
        arch: 'arm64',
        fileName: 'app-4.8.0.pkg',
        downloadUrl: 'https://example.invalid/app-4.8.0.pkg',
        sha256: 'a'.repeat(64),
        size: 123
      }
    ]
  });

  assert.equal(manifest.releaseNotesFormat, 'markdown');
  assert.doesNotMatch(manifest.releaseNotesMarkdown, /# 4\.8\.0/);
  assert.deepEqual(manifest.releaseNotes, ['性能优化', '支持 Markdown 更新日志']);

  const history = normalizeDesktopAppUpdateHistoryManifest({
    schemaVersion: 1,
    channel: 'stable',
    generatedAt: '2026-06-18T00:00:00.000Z',
    versions: [
      {
        version: '4.8.0',
        publishedAt: '2026-06-18T00:00:00.000Z',
        releaseNotes: ['支持 Markdown 更新日志'],
        releaseNotesMarkdown: '## 更新内容\n\n1. 支持常规 Markdown'
      }
    ]
  });

  assert.equal(history.versions[0].releaseNotesFormat, 'markdown');
  assert.match(history.versions[0].releaseNotesMarkdown, /支持常规 Markdown/);
});

test('app update release notes strip product version and section headings from content', () => {
  const manifest = normalizeDesktopAppUpdateManifest({
    schemaVersion: 1,
    channel: 'stable',
    latestVersion: '4.7.4',
    publishedAt: '2026-06-19T00:00:00.000Z',
    releaseNotes: [
      '宝金出海 4.7.4',
      '主要更新',
      '客户端更新日志支持常规 Markdown 格式。',
      '优化登录服务连接链路，提升特殊网络环境下的登录成功率。'
    ],
    releaseNotesMarkdown: [
      '## 宝金出海 4.7.4',
      '',
      '本次版本重点提升登录网络兼容性。',
      '',
      '### 主要更新',
      '',
      '- 客户端更新日志支持常规 Markdown 格式。',
      '- 优化登录服务连接链路，提升特殊网络环境下的登录成功率。'
    ].join('\n'),
    releaseNotesFormat: 'markdown',
    packages: [
      {
        platform: 'darwin',
        arch: 'arm64',
        fileName: 'app-4.7.4.pkg',
        downloadUrl: 'https://example.invalid/app-4.7.4.pkg',
        sha256: 'a'.repeat(64),
        size: 123
      }
    ]
  });

  assert.equal(manifest.releaseNotesFormat, 'markdown');
  assert.doesNotMatch(manifest.releaseNotesMarkdown, /宝金出海 4\.7\.4/);
  assert.doesNotMatch(manifest.releaseNotesMarkdown, /主要更新/);
  assert.match(manifest.releaseNotesMarkdown, /本次版本重点提升登录网络兼容性。/);
  assert.match(manifest.releaseNotesMarkdown, /客户端更新日志支持常规 Markdown 格式。/);
  assert.deepEqual(manifest.releaseNotes, [
    '客户端更新日志支持常规 Markdown 格式。',
    '优化登录服务连接链路，提升特殊网络环境下的登录成功率。'
  ]);
});

test('app update markdown release note implementation keeps a safe renderer and publishing fields', () => {
  const rootDir = path.resolve(__dirname, '../../..');
  const rendererSource = fs.readFileSync(path.join(rootDir, 'apps/desktop-renderer/src/AppUpdateWindowApp.tsx'), 'utf8');
  const generateScript = fs.readFileSync(path.join(rootDir, 'scripts/generate-desktop-update-manifest.mjs'), 'utf8');
  const publishScript = fs.readFileSync(path.join(rootDir, 'scripts/publish-desktop-update-minio.mjs'), 'utf8');
  const releaseScript = fs.readFileSync(path.join(rootDir, 'scripts/release-desktop-update.mjs'), 'utf8');

  assert.match(rendererSource, /MarkdownReleaseNotes/);
  assert.match(rendererSource, /releaseNotesMarkdown/);
  assert.doesNotMatch(rendererSource, /dangerouslySetInnerHTML/);
  assert.match(generateScript, /releaseNotesMarkdown/);
  assert.match(publishScript, /releaseNotesMarkdown/);
  assert.match(releaseScript, /release-notes-format/);
  assert.match(releaseScript, /let manifestFiles = collectManifestFiles\(\)/);
  assert.match(releaseScript, /manifestFiles = collectManifestFiles\(\)/);
  assert.match(releaseScript, /printRefreshedManifestPlan/);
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

test('selectDesktopAppIncrementalUpdatePackage matches current and target versions', () => {
  const manifest = normalizeDesktopAppUpdateManifest({
    schemaVersion: 1,
    latestVersion: '4.7.4-beta.2',
    publishedAt: '2026-06-18T00:00:00.000Z',
    releaseNotes: [],
    packages: [
      {
        platform: 'win32',
        arch: 'x64',
        fileName: 'bjch-4.7.4-beta.2-win-x64.msi',
        downloadUrl: 'https://download.entai.im/bjch-4.7.4-beta.2-win-x64.msi',
        sha256: 'a'.repeat(64),
        size: 128000000,
        incrementalPackages: [
          {
            fromVersion: '4.7.4-beta.0',
            toVersion: '4.7.4-beta.2',
            format: 'kt4-file-delta-v1',
            fileName: 'bjch-4.7.4-beta.0-to-4.7.4-beta.2-win-x64.kt4patch',
            downloadUrl: 'https://download.entai.im/bjch-4.7.4-beta.0-to-4.7.4-beta.2-win-x64.kt4patch',
            sha256: 'b'.repeat(64),
            size: 10000000
          },
          {
            fromVersion: '4.7.4-beta.1',
            toVersion: '4.7.4-beta.2',
            format: 'kt4-file-delta-v1',
            fileName: 'bjch-4.7.4-beta.1-to-4.7.4-beta.2-win-x64-small.kt4patch',
            downloadUrl: 'https://download.entai.im/bjch-4.7.4-beta.1-to-4.7.4-beta.2-win-x64-small.kt4patch',
            sha256: 'c'.repeat(64),
            size: 12000000
          },
          {
            fromVersion: '4.7.4-beta.1',
            toVersion: '4.7.4-beta.2',
            format: 'kt4-file-delta-v1',
            fileName: 'bjch-4.7.4-beta.1-to-4.7.4-beta.2-win-x64-large.kt4patch',
            downloadUrl: 'https://download.entai.im/bjch-4.7.4-beta.1-to-4.7.4-beta.2-win-x64-large.kt4patch',
            sha256: 'd'.repeat(64),
            size: 15000000
          },
          {
            fromVersion: '4.7.4-beta.1',
            toVersion: '4.7.4-beta.2',
            format: 'kt4-file-delta-v1',
            fileName: 'bjch-4.7.4-beta.1-to-4.7.4-beta.2-win-x64-too-new.kt4patch',
            downloadUrl: 'https://download.entai.im/bjch-4.7.4-beta.1-to-4.7.4-beta.2-win-x64-too-new.kt4patch',
            sha256: 'e'.repeat(64),
            size: 9000000,
            minClientVersion: '4.7.4-beta.2'
          }
        ]
      }
    ]
  });

  const selected = selectDesktopAppIncrementalUpdatePackage(
    manifest.packages[0],
    '4.7.4-beta.1',
    '4.7.4-beta.2'
  );

  assert.equal(selected.fileName, 'bjch-4.7.4-beta.1-to-4.7.4-beta.2-win-x64-small.kt4patch');
  assert.equal(selectDesktopAppIncrementalUpdatePackage(manifest.packages[0], '4.7.4-beta.9', '4.7.4-beta.2'), null);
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

test('app update state exposes incremental metadata while executable mode remains full installer', async () => {
  const packageBuffer = Buffer.from('full-installer');
  const manifest = createManifestForPackage('4.7.4-beta.2', packageBuffer, {
    incrementalPackages: [
      {
        fromVersion: '4.7.4-beta.1',
        toVersion: '4.7.4-beta.2',
        format: 'kt4-file-delta-v1',
        fileName: 'bjch-4.7.4-beta.1-to-4.7.4-beta.2-darwin-arm64.kt4patch',
        downloadUrl: 'https://download.entai.im/bjch-4.7.4-beta.1-to-4.7.4-beta.2-darwin-arm64.kt4patch',
        sha256: 'f'.repeat(64),
        size: 6
      }
    ]
  });
  const runtime = createRuntime({
    currentVersion: '4.7.4-beta.1',
    fetchImpl: async () => Response.json(manifest)
  });

  const state = await runtime.checkForUpdates({ manual: true });

  assert.equal(state.status, 'available');
  assert.equal(state.incrementalPackage.fileName, 'bjch-4.7.4-beta.1-to-4.7.4-beta.2-darwin-arm64.kt4patch');
  assert.equal(state.updateMode, 'full');
});

test('app update download cache cleanup only removes stale version directories', async () => {
  const userDataPath = fs.mkdtempSync(path.join(os.tmpdir(), 'kt4-app-update-cleanup-'));
  const downloadRoot = path.join(userDataPath, 'updates');
  const dirs = [
    ['stable', '4.6.0', new Date('2026-01-01T00:00:00.000Z')],
    ['stable', '4.7.4', new Date('2026-01-02T00:00:00.000Z')],
    ['stable', '4.7.5', new Date('2026-01-03T00:00:00.000Z')],
    ['beta', '4.5.0-beta.1', new Date('2026-01-01T00:00:00.000Z')],
    ['beta', '4.5.1-beta.1', new Date('2026-01-04T00:00:00.000Z')]
  ];

  for (const [channel, version, mtime] of dirs) {
    const dirPath = path.join(downloadRoot, channel, version);
    fs.mkdirSync(dirPath, { recursive: true });
    fs.writeFileSync(path.join(dirPath, 'package.bin'), version);
    fs.utimesSync(path.join(dirPath, 'package.bin'), mtime, mtime);
    fs.utimesSync(dirPath, mtime, mtime);
  }

  const result = await cleanupAppUpdateDownloadCache(downloadRoot, {
    currentVersion: '4.7.4',
    latestVersion: '4.7.5',
    now: () => new Date('2026-06-20T00:00:00.000Z'),
    retentionMs: 7 * 24 * 60 * 60 * 1000
  });

  assert.equal(result.removed, 2);
  assert.equal(fs.existsSync(path.join(downloadRoot, 'stable', '4.6.0')), false);
  assert.equal(fs.existsSync(path.join(downloadRoot, 'stable', '4.7.4')), true);
  assert.equal(fs.existsSync(path.join(downloadRoot, 'stable', '4.7.5')), true);
  assert.equal(fs.existsSync(path.join(downloadRoot, 'beta', '4.5.0-beta.1')), false);
  assert.equal(fs.existsSync(path.join(downloadRoot, 'beta', '4.5.1-beta.1')), true);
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

test('app update treats stable release as newer than same-base beta client', async () => {
  const runtime = createRuntime({
    currentVersion: '4.7.4-beta.4',
    fetchImpl: async () => Response.json(createManifest('4.7.4', 'stable'))
  });

  const state = await runtime.checkForUpdates({ manual: true });

  assert.equal(state.status, 'available');
  assert.equal(state.channel, 'stable');
  assert.equal(state.latestVersion, '4.7.4');
  assert.equal(state.package.fileName, 'app-4.7.4-stable.pkg');
});

test('app update defaults to stable channel when beta is configured but preference is off', async () => {
  const calls = [];
  const runtime = createRuntime({
    channel: 'beta',
    manifestUrl: 'https://example.invalid/api/v1/releases/desktop/manifest?channel=beta',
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

test('app update beta preference falls back to stable release when beta manifest is older', async () => {
  const calls = [];
  const runtime = createRuntime({
    currentVersion: '4.7.6-beta.15',
    channel: 'beta',
    manifestUrl: 'https://example.invalid/api/v1/releases/desktop/manifest?channel=beta',
    fetchImpl: async (url) => {
      calls.push(String(url));
      if (String(url).includes('channel=beta')) {
        return Response.json(createManifest('4.7.6-beta.11', 'beta'));
      }
      return Response.json(createManifest('4.7.6', 'stable'));
    }
  });

  await runtime.setBetaUpdatesEnabled({ enabled: true });
  const state = await runtime.checkForUpdates({ manual: true });

  assert.equal(state.status, 'available');
  assert.equal(state.channel, 'stable');
  assert.equal(state.latestVersion, '4.7.6');
  assert.equal(state.package.fileName, 'app-4.7.6-stable.pkg');
  assert.deepEqual(calls, [
    'https://example.invalid/api/v1/releases/desktop/manifest?channel=beta',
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
    fileName: 'bjch-4.2.0-darwin-arm64.pkg',
    downloadUrl: 'https://download.entai.im/bjch-4.2.0-darwin-arm64.pkg',
    downloadSources: [
      { role: 'accelerated', type: 'github', label: 'GitHub', url: 'https://github.com/SupenBysz/bjch/releases/download/v4.2.0/bjch-4.2.0-darwin-arm64.pkg' },
      { role: 'accelerated', type: 'cdn', label: '国外下载', url: 'https://download.entai.im/bjch-4.2.0-darwin-arm64.pkg' },
      { role: 'fallback', type: 'asset', label: '兜底下载', url: 'https://asset.entai.im/bjch-4.2.0-darwin-arm64.pkg' }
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

test('app update does not send business authorization to package download sources', async () => {
  const packageBuffer = Buffer.from('public-installer-payload');
  const manifest = createManifestForPackage('4.2.0', packageBuffer, {
    downloadUrl: 'https://github.com/SupenBysz/bjch/releases/download/v4.2.0/bjch-4.2.0-darwin-arm64.pkg',
    downloadSources: [
      {
        role: 'accelerated',
        type: 'github',
        label: 'GitHub',
        url: 'https://github.com/SupenBysz/bjch/releases/download/v4.2.0/bjch-4.2.0-darwin-arm64.pkg'
      }
    ]
  });
  const packageRequests = [];
  const runtime = createRuntime({
    getAccessToken: () => 'atk_test_token',
    fetchImpl: async (url, init) => {
      const requestUrl = String(url);
      const method = init?.method ?? 'GET';
      if (requestUrl.includes('/manifest')) {
        assert.equal(readRequestHeader(init, 'Authorization'), 'Bearer atk_test_token');
        return Response.json(manifest);
      }
      assert.equal(readRequestHeader(init, 'Authorization'), null);
      packageRequests.push({ method, range: readRequestHeader(init, 'Range') });
      if (method === 'HEAD') {
        return new Response(null, {
          status: 200,
          headers: {
            'content-length': String(packageBuffer.byteLength)
          }
        });
      }
      if (readRequestHeader(init, 'Range')) {
        return new Response(packageBuffer, {
          status: 200,
          headers: {
            'content-length': String(packageBuffer.byteLength)
          }
        });
      }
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
  assert.deepEqual(packageRequests.map((item) => item.method), ['HEAD', 'GET', 'GET']);
  assert.equal(packageRequests[1].range, 'bytes=0-0');
  assert.equal(packageRequests[2].range, null);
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
