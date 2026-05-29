import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  calculateStartupSecurityManifestDigest,
  createStartupSecurityPendingChecks,
  createStartupSecurityRuntime
} from '../dist/startup-security-runtime.js';

function createAppStub(tmpDir, packaged = false) {
  return {
    isPackaged: packaged,
    getPath(name) {
      assert.equal(name, 'userData');
      return tmpDir;
    },
    getVersion() {
      return '4.2.6-test';
    }
  };
}

test('startup security pending checks hide Windows trust on macOS', () => {
  const checks = createStartupSecurityPendingChecks('darwin').map((item) => item.id);
  assert.deepEqual(checks, [
    'program-integrity',
    'anti-injection',
    'runtime-environment',
    'network-configuration',
    'local-data'
  ]);
});

test('startup security manifest digest is stable', () => {
  const digest = calculateStartupSecurityManifestDigest([
    { path: 'b.js', sha256: '2'.repeat(64), size: 2 },
    { path: 'a.js', sha256: '1'.repeat(64), size: 1 }
  ]);
  const sameDigest = calculateStartupSecurityManifestDigest([
    { path: 'a.js', sha256: '1'.repeat(64), size: 1 },
    { path: 'b.js', sha256: '2'.repeat(64), size: 2 }
  ]);
  assert.equal(digest, sameDigest);
});

test('startup security resolves packaged manifest root from manifest directory', async () => {
  const tmpDir = path.join(os.tmpdir(), `kt4-startup-security-manifest-root-${Date.now()}`);
  const resourcesDir = path.join(tmpDir, 'resources');
  await mkdir(resourcesDir, { recursive: true });
  const appAsarPath = path.join(resourcesDir, 'app.asar');
  await writeFile(appAsarPath, 'asar-content');
  const appAsarBuffer = await readFile(appAsarPath);
  const files = [{
    path: 'app.asar',
    sha256: createHash('sha256').update(appAsarBuffer).digest('hex'),
    size: appAsarBuffer.length
  }];
  const manifest = {
    schemaVersion: 1,
    appVersion: '4.2.6-test',
    generatedAt: new Date().toISOString(),
    root: '.',
    digest: calculateStartupSecurityManifestDigest(files),
    files
  };
  await writeFile(path.join(resourcesDir, 'startup-security-manifest.json'), `${JSON.stringify(manifest)}\n`);

  const runtime = createStartupSecurityRuntime({
    app: createAppStub(tmpDir, true),
    platform: 'darwin',
    argv: ['bjch'],
    execArgv: [],
    env: {},
    execPath: path.join(tmpDir, 'bjch'),
    appRoot: tmpDir,
    resourcesPath: path.join(tmpDir, 'missing-resources')
  });

  const report = await runtime.runStartupSecurityChecks();
  assert.equal(report.checks.find((item) => item.id === 'program-integrity')?.status, 'passed');
});

test('startup security blocks packaged high risk injection args', async () => {
  const tmpDir = path.join(os.tmpdir(), `kt4-startup-security-${Date.now()}`);
  const runtime = createStartupSecurityRuntime({
    app: createAppStub(tmpDir, true),
    platform: 'darwin',
    argv: ['bjch', '--remote-debugging-port=9222'],
    execArgv: [],
    env: {},
    execPath: path.join(tmpDir, 'bjch'),
    appRoot: tmpDir,
    resourcesPath: tmpDir
  });

  const report = await runtime.runStartupSecurityChecks();
  assert.equal(report.status, 'blocked');
  assert.equal(report.checks.find((item) => item.id === 'anti-injection')?.riskLevel, 'blocking');
});

test('startup security does not block source-tree development when manifest is absent', async () => {
  const tmpDir = path.join(os.tmpdir(), `kt4-startup-security-dev-missing-manifest-${Date.now()}`);
  const runtime = createStartupSecurityRuntime({
    app: createAppStub(tmpDir, false),
    platform: 'darwin',
    argv: ['electron', 'apps/desktop-main/dist/index.js'],
    execArgv: [],
    env: {},
    execPath: path.join(tmpDir, 'Electron'),
    appRoot: tmpDir,
    resourcesPath: tmpDir
  });

  const report = await runtime.runStartupSecurityChecks();
  const integrityCheck = report.checks.find((item) => item.id === 'program-integrity');
  assert.equal(integrityCheck?.status, 'passed');
  assert.equal(report.status, 'passed');
});

test('startup security warning summary includes unknown checks', async () => {
  const tmpDir = path.join(os.tmpdir(), `kt4-startup-security-missing-manifest-${Date.now()}`);
  const runtime = createStartupSecurityRuntime({
    app: createAppStub(tmpDir, true),
    platform: 'darwin',
    argv: ['bjch'],
    execArgv: [],
    env: {},
    execPath: path.join(tmpDir, 'bjch'),
    appRoot: tmpDir,
    resourcesPath: tmpDir
  });

  const report = await runtime.runStartupSecurityChecks();
  assert.equal(report.status, 'warning');
  assert.ok(report.warningReasons.some((reason) => reason.includes('启动安全清单')));
});
