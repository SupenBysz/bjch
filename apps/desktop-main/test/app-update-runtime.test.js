'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  compareDesktopAppVersions,
  normalizeDesktopAppUpdateHistoryManifest,
  normalizeDesktopAppUpdateManifest,
  selectDesktopAppUpdatePackage
} = require('../dist/app-update-runtime.js');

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
