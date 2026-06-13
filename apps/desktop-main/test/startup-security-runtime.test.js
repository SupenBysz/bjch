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

const WINDOWS_SYSTEM_FILES = [
  'ntdll.dll',
  'kernel32.dll',
  'kernelbase.dll',
  'user32.dll',
  'advapi32.dll',
  'crypt32.dll',
  'wintrust.dll',
  'bcrypt.dll',
  'schannel.dll',
  'ws2_32.dll',
  'dnsapi.dll',
  'winhttp.dll'
];

async function prepareWindowsSystemRoot(tmpDir, hostsContent = '') {
  const system32 = path.join(tmpDir, 'System32');
  await mkdir(system32, { recursive: true });
  for (const fileName of WINDOWS_SYSTEM_FILES) {
    await writeFile(path.join(system32, fileName), `${fileName}-test`);
  }
  const hostsDir = path.join(system32, 'drivers', 'etc');
  await mkdir(hostsDir, { recursive: true });
  await writeFile(path.join(hostsDir, 'hosts'), hostsContent);
}

function createWindowsSecurityExecStub(options = {}) {
  return async (_command, args) => {
    const joined = args.join(' ');
    if (joined.includes('Get-MpComputerStatus')) {
      return { stdout: options.defenderStdout ?? 'enabled\n', stderr: '' };
    }
    if (joined.includes('Get-AuthenticodeSignature')) {
      const commandIndex = args.indexOf('-Command');
      const fileArgs = commandIndex >= 0 ? args.slice(commandIndex + 2) : [];
      if (options.batchSignatureStdout != null && fileArgs.length > 1) {
        return { stdout: options.batchSignatureStdout, stderr: '' };
      }
      if (fileArgs.length > 1) {
        return {
          stdout: fileArgs.map((filePath) => `${filePath}\tvalid`).join('\n'),
          stderr: ''
        };
      }
      return { stdout: options.singleSignatureStdout ?? 'valid\n', stderr: '' };
    }
    return { stdout: '', stderr: '' };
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
    resourcesPath: tmpDir,
    execFile: createWindowsSecurityExecStub()
  });

  const report = await runtime.runStartupSecurityChecks();
  const networkCheck = report.checks.find((item) => item.id === 'network-configuration');
  assert.equal(networkCheck?.status, 'warning');
  assert.match(networkCheck?.detail ?? '', /service\.example\.test/);
  assert.doesNotMatch(networkCheck?.detail ?? '', /harmless\.example/);
});

test('startup security retries Windows system signatures after empty batch output', async () => {
  const tmpDir = path.join(os.tmpdir(), `kt4-startup-security-wintrust-${Date.now()}`);
  await prepareWindowsSystemRoot(tmpDir);

  const runtime = createStartupSecurityRuntime({
    app: createAppStub(tmpDir, false),
    platform: 'win32',
    argv: ['bjch'],
    execArgv: [],
    env: {
      SystemRoot: tmpDir
    },
    execPath: path.join(tmpDir, 'bjch.exe'),
    appRoot: tmpDir,
    resourcesPath: tmpDir,
    execFile: createWindowsSecurityExecStub({
      batchSignatureStdout: ''
    })
  });

  const report = await runtime.runStartupSecurityChecks();
  const systemTrustCheck = report.checks.find((item) => item.id === 'system-trust');
  assert.equal(systemTrustCheck?.status, 'passed');
});
