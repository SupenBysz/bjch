import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  calculateStartupSecurityManifestDigest,
  createStartupSecurityPendingChecks,
  createStartupSecurityRuntime
} from '../dist/startup-security-runtime.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

function createStartupSecurityTempDir(prefix) {
  const baseDir = process.platform === 'win32'
    ? path.join(process.env.LOCALAPPDATA || os.homedir(), 'KT4DesktopTestArtifacts')
    : os.tmpdir();
  return path.join(baseDir, `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`);
}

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

async function prepareWindowsSystemRoot(tmpDir, hostsContent = '') {
  const system32 = path.join(tmpDir, 'System32');
  await mkdir(system32, { recursive: true });
  const hostsDir = path.join(system32, 'drivers', 'etc');
  await mkdir(hostsDir, { recursive: true });
  await writeFile(path.join(hostsDir, 'hosts'), hostsContent);
}

async function writePackagedStartupSecurityManifest(appRoot, resourcesDir, relativePaths) {
  const files = [];
  for (const relativePath of relativePaths) {
    const filePath = path.join(appRoot, relativePath);
    const buffer = await readFile(filePath);
    files.push({
      path: relativePath.split(path.sep).join('/'),
      sha256: createHash('sha256').update(buffer).digest('hex'),
      size: buffer.length
    });
  }
  files.sort((left, right) => left.path.localeCompare(right.path));
  const manifest = {
    schemaVersion: 1,
    appVersion: '4.2.6-test',
    generatedAt: new Date().toISOString(),
    root: path.relative(resourcesDir, appRoot).split(path.sep).join('/') || '.',
    digest: calculateStartupSecurityManifestDigest(files),
    files
  };
  await writeFile(path.join(resourcesDir, 'startup-security-manifest.json'), `${JSON.stringify(manifest)}\n`);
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

test('startup security pending checks do not run Windows system trust in the startup gate', () => {
  const checks = createStartupSecurityPendingChecks('win32').map((item) => item.id);
  assert.deepEqual(checks, [
    'program-integrity',
    'anti-injection',
    'runtime-environment',
    'network-configuration',
    'local-data'
  ]);
});

test('startup security runtime does not contain Windows Authenticode or system DLL trust checks', async () => {
  const source = await readFile(path.join(repoRoot, 'apps', 'desktop-main', 'src', 'startup-security-runtime.ts'), 'utf8');
  assert.doesNotMatch(source, /Get-AuthenticodeSignature/);
  assert.doesNotMatch(source, /Get-MpComputerStatus/);
  assert.doesNotMatch(source, /WINDOWS_SYSTEM_FILES/);
  assert.doesNotMatch(source, /windows-system-trust/);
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

test('startup security allows controlled CDP diagnostic relaunch marker', async () => {
  const tmpDir = path.join(os.tmpdir(), `kt4-startup-security-cdp-diagnostic-${Date.now()}`);
  const runtime = createStartupSecurityRuntime({
    app: createAppStub(tmpDir, false),
    platform: 'darwin',
    argv: ['bjch', '--kt4-desktop-cdp-diagnostic'],
    execArgv: [],
    env: {},
    execPath: path.join(tmpDir, 'bjch'),
    appRoot: tmpDir,
    resourcesPath: tmpDir
  });

  const report = await runtime.runStartupSecurityChecks();
  assert.notEqual(report.status, 'blocked');
  assert.equal(report.checks.find((item) => item.id === 'anti-injection')?.riskLevel, 'none');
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
  assert.notEqual(report.status, 'blocked');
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

test('startup security detects protected hosts mappings without reading unrelated hosts lines', async () => {
  const tmpDir = path.join(os.tmpdir(), `kt4-startup-security-hosts-${Date.now()}`);
  await prepareWindowsSystemRoot(tmpDir, [
    '# comments are ignored',
    '127.0.0.1 service.example.test unrelated.example',
    '192.168.1.10 console.example.test',
    '203.0.113.1 harmless.example'
  ].join('\n'));

  const runtime = createStartupSecurityRuntime({
    app: createAppStub(tmpDir, false),
    platform: 'win32',
    argv: ['bjch'],
    execArgv: [],
    env: {
      SystemRoot: tmpDir,
      KT4_BACKEND_BASE_URL: 'https://service.example.test'
    },
    execPath: path.join(tmpDir, 'bjch.exe'),
    appRoot: tmpDir,
    resourcesPath: tmpDir
  });

  const report = await runtime.runStartupSecurityChecks();
  const networkCheck = report.checks.find((item) => item.id === 'network-configuration');
  assert.equal(networkCheck?.status, 'warning');
  assert.match(networkCheck?.detail ?? '', /service\.example\.test/);
  assert.doesNotMatch(networkCheck?.detail ?? '', /harmless\.example/);
});

test('startup security uses packaged hashes instead of Windows Authenticode status for startup trust', async () => {
  const tmpDir = createStartupSecurityTempDir('kt4-startup-security-win-hash');
  const appRoot = path.join(tmpDir, 'Programs', 'BJCH');
  const resourcesDir = path.join(appRoot, 'resources');
  const systemRoot = path.join(tmpDir, 'Windows');
  await mkdir(resourcesDir, { recursive: true });
  await writeFile(path.join(appRoot, 'bjch.exe'), 'signed-or-self-signed-binary');
  await writeFile(path.join(resourcesDir, 'app.asar'), 'asar-content');
  await writeFile(path.join(resourcesDir, '.env.defaults'), 'channel=stable');
  await prepareWindowsSystemRoot(systemRoot);
  await writePackagedStartupSecurityManifest(appRoot, resourcesDir, [
    'bjch.exe',
    path.join('resources', 'app.asar'),
    path.join('resources', '.env.defaults')
  ]);

  const runtime = createStartupSecurityRuntime({
    app: createAppStub(tmpDir, true),
    platform: 'win32',
    argv: ['bjch'],
    execArgv: [],
    env: {
      LOCALAPPDATA: tmpDir,
      SystemRoot: systemRoot
    },
    execPath: path.join(appRoot, 'bjch.exe'),
    appRoot,
    resourcesPath: resourcesDir,
    execFile: async () => {
      throw new Error('startup gate must not invoke Windows signature checks');
    }
  });

  const report = await runtime.runStartupSecurityChecks();
  assert.equal(report.status, 'passed');
  assert.equal(report.checks.find((item) => item.id === 'program-integrity')?.status, 'passed');
  assert.equal(report.checks.some((item) => item.id === 'system-trust'), false);
});

test('startup security blocks packaged Windows app when a manifest hash is changed', async () => {
  const tmpDir = path.join(os.tmpdir(), `kt4-startup-security-win-hash-mismatch-${Date.now()}`);
  const appRoot = path.join(tmpDir, 'Programs', 'BJCH');
  const resourcesDir = path.join(appRoot, 'resources');
  const systemRoot = path.join(tmpDir, 'Windows');
  await mkdir(resourcesDir, { recursive: true });
  await writeFile(path.join(appRoot, 'bjch.exe'), 'original-binary');
  await writeFile(path.join(resourcesDir, 'app.asar'), 'asar-content');
  await prepareWindowsSystemRoot(systemRoot);
  await writePackagedStartupSecurityManifest(appRoot, resourcesDir, [
    'bjch.exe',
    path.join('resources', 'app.asar')
  ]);
  await writeFile(path.join(appRoot, 'bjch.exe'), 'tampered-binary');

  const runtime = createStartupSecurityRuntime({
    app: createAppStub(tmpDir, true),
    platform: 'win32',
    argv: ['bjch'],
    execArgv: [],
    env: {
      LOCALAPPDATA: tmpDir,
      SystemRoot: systemRoot
    },
    execPath: path.join(appRoot, 'bjch.exe'),
    appRoot,
    resourcesPath: resourcesDir,
    execFile: async () => {
      throw new Error('startup gate must not invoke Windows signature checks');
    }
  });

  const report = await runtime.runStartupSecurityChecks();
  const integrityCheck = report.checks.find((item) => item.id === 'program-integrity');
  assert.equal(report.status, 'blocked');
  assert.equal(integrityCheck?.riskLevel, 'blocking');
  assert.match(integrityCheck?.detail ?? '', /bjch\.exe/);
});

test('startup security blocks packaged Windows app when critical app asar content is changed', async () => {
  const tmpDir = createStartupSecurityTempDir('kt4-startup-security-win-app-asar-mismatch');
  const appRoot = path.join(tmpDir, 'Programs', 'BJCH');
  const resourcesDir = path.join(appRoot, 'resources');
  const systemRoot = path.join(tmpDir, 'Windows');
  await mkdir(resourcesDir, { recursive: true });
  await writeFile(path.join(appRoot, 'bjch.exe'), 'main-binary');
  await writeFile(path.join(resourcesDir, 'app.asar'), 'asar-content');
  await prepareWindowsSystemRoot(systemRoot);
  await writePackagedStartupSecurityManifest(appRoot, resourcesDir, [
    'bjch.exe',
    path.join('resources', 'app.asar')
  ]);
  await writeFile(path.join(resourcesDir, 'app.asar'), 'zzzz-content');

  const runtime = createStartupSecurityRuntime({
    app: createAppStub(tmpDir, true),
    platform: 'win32',
    argv: ['bjch'],
    execArgv: [],
    env: {
      LOCALAPPDATA: tmpDir,
      SystemRoot: systemRoot
    },
    execPath: path.join(appRoot, 'bjch.exe'),
    appRoot,
    resourcesPath: resourcesDir,
    execFile: async () => {
      throw new Error('startup gate must not invoke Windows signature checks');
    }
  });

  const report = await runtime.runStartupSecurityChecks();
  const integrityCheck = report.checks.find((item) => item.id === 'program-integrity');
  assert.equal(report.status, 'blocked');
  assert.equal(integrityCheck?.riskLevel, 'blocking');
  assert.match(integrityCheck?.detail ?? '', /resources[\\/]app\.asar/);
});

test('startup security blocks unlisted executable files in the packaged app directory', async () => {
  const tmpDir = path.join(os.tmpdir(), `kt4-startup-security-win-unlisted-${Date.now()}`);
  const appRoot = path.join(tmpDir, 'Programs', 'BJCH');
  const resourcesDir = path.join(appRoot, 'resources');
  const systemRoot = path.join(tmpDir, 'Windows');
  await mkdir(resourcesDir, { recursive: true });
  await writeFile(path.join(appRoot, 'bjch.exe'), 'main-binary');
  await writeFile(path.join(resourcesDir, 'app.asar'), 'asar-content');
  await prepareWindowsSystemRoot(systemRoot);
  await writePackagedStartupSecurityManifest(appRoot, resourcesDir, [
    'bjch.exe',
    path.join('resources', 'app.asar')
  ]);
  await writeFile(path.join(appRoot, 'rogue.dll'), 'unexpected dll');

  const runtime = createStartupSecurityRuntime({
    app: createAppStub(tmpDir, true),
    platform: 'win32',
    argv: ['bjch'],
    execArgv: [],
    env: {
      LOCALAPPDATA: tmpDir,
      SystemRoot: systemRoot
    },
    execPath: path.join(appRoot, 'bjch.exe'),
    appRoot,
    resourcesPath: resourcesDir,
    execFile: async () => {
      throw new Error('startup gate must not invoke Windows signature checks');
    }
  });

  const report = await runtime.runStartupSecurityChecks();
  const integrityCheck = report.checks.find((item) => item.id === 'program-integrity');
  assert.equal(report.status, 'blocked');
  assert.equal(integrityCheck?.riskLevel, 'blocking');
  assert.match(integrityCheck?.message ?? '', /未登记的可执行文件/);
  assert.match(integrityCheck?.detail ?? '', /rogue\.dll/);
});

test('startup security manifest generator includes packaged Windows app root files', async () => {
  const tmpDir = path.join(os.tmpdir(), `kt4-startup-security-generator-win-${Date.now()}`);
  const appRoot = path.join(tmpDir, 'BJCH');
  const resourcesDir = path.join(appRoot, 'resources');
  await mkdir(resourcesDir, { recursive: true });
  await writeFile(path.join(appRoot, 'bjch.exe'), 'main executable');
  await writeFile(path.join(appRoot, 'ffmpeg.dll'), 'runtime dll');
  await writeFile(path.join(resourcesDir, 'app.asar'), 'asar content');
  await writeFile(path.join(resourcesDir, '.env.defaults'), 'channel=stable');
  await writeFile(path.join(resourcesDir, 'startup-security-manifest.json'), 'stale manifest');

  execFileSync(process.execPath, [
    path.join(repoRoot, 'scripts', 'generate-desktop-startup-security-manifest.mjs'),
    'win32',
    appRoot,
    resourcesDir,
    '4.2.6-test'
  ], {
    cwd: repoRoot,
    stdio: 'pipe'
  });

  const manifest = JSON.parse(await readFile(path.join(resourcesDir, 'startup-security-manifest.json'), 'utf8'));
  const paths = manifest.files.map((file) => file.path).sort();
  assert.equal(manifest.root, '..');
  assert.deepEqual(paths, [
    'bjch.exe',
    'ffmpeg.dll',
    'resources/.env.defaults',
    'resources/app.asar'
  ]);
});
