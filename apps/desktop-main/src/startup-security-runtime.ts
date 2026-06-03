import { execFile as execFileCallback } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { access, mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const execFile = promisify(execFileCallback);

export type StartupSecurityCheckID =
  | 'program-integrity'
  | 'anti-injection'
  | 'runtime-environment'
  | 'system-trust'
  | 'network-configuration'
  | 'local-data';

export type StartupSecurityCheckStatus = 'pending' | 'running' | 'passed' | 'warning' | 'unknown' | 'failed';
export type StartupSecurityRiskLevel = 'none' | 'warning' | 'high' | 'blocking';
export type StartupSecurityReportStatus = 'running' | 'passed' | 'warning' | 'blocked';

export interface StartupSecurityCheckSnapshot {
  id: StartupSecurityCheckID;
  label: string;
  status: StartupSecurityCheckStatus;
  riskLevel: StartupSecurityRiskLevel;
  message?: string | null;
  detail?: string | null;
  durationMs?: number;
}

export interface StartupSecurityReport {
  status: StartupSecurityReportStatus;
  platform: NodeJS.Platform;
  checkedAt: string;
  durationMs: number;
  checks: StartupSecurityCheckSnapshot[];
  blockingReasons: string[];
  warningReasons: string[];
  logPath?: string;
}

interface ElectronAppLike {
  isPackaged: boolean;
  getPath(name: 'userData'): string;
  getVersion(): string;
}

interface StartupSecurityRuntimeOptions {
  app: ElectronAppLike;
  appRoot?: string;
  resourcesPath?: string;
  execPath?: string;
  platform?: NodeJS.Platform;
  env?: NodeJS.ProcessEnv;
  argv?: string[];
  execArgv?: string[];
  now?: () => Date;
  execFile?: typeof execFile;
}

interface RunStartupSecurityOptions {
  onProgress?: (report: StartupSecurityReport) => void;
}

interface StartupSecurityManifestFile {
  path: string;
  sha256: string;
  size: number;
}

interface StartupSecurityManifest {
  schemaVersion: 1;
  appVersion: string;
  generatedAt: string;
  root: string;
  digest: string;
  files: StartupSecurityManifestFile[];
}

type StartupSecurityCheckRunner = () => Promise<StartupSecurityCheckSnapshot>;

const CHECK_LABELS: Record<StartupSecurityCheckID, string> = {
  'program-integrity': '程序完整性',
  'anti-injection': '防注入检测',
  'runtime-environment': '运行环境',
  'system-trust': '系统可信性',
  'network-configuration': '网络配置',
  'local-data': '本地数据'
};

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

const WINDOWS_BLOCKING_SYSTEM_FILES = new Set(['ntdll.dll', 'kernel32.dll', 'crypt32.dll', 'wintrust.dll']);
const STARTUP_SECURITY_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const STARTUP_SECURITY_CACHE_VERSION = 1;

const WARNING_HOSTS_MARKERS = [
  'api.bjch.cc',
  'admin.bjch.cc',
  'console.bjch.cc',
  'device.bjch.cc'
];

type WindowsSignatureStatus = 'valid' | 'unsigned' | 'invalid' | 'unknown';

interface StartupSecurityCacheEntry {
  key: string;
  createdAt: string;
  check: StartupSecurityCheckSnapshot;
}

interface StartupSecurityCacheFile {
  version: 1;
  entries: Record<string, StartupSecurityCacheEntry>;
}

function nowMs() {
  return Date.now();
}

function createEmptyReport(platform: NodeJS.Platform, checks: StartupSecurityCheckSnapshot[], startedAt: number): StartupSecurityReport {
  return {
    status: 'running',
    platform,
    checkedAt: new Date().toISOString(),
    durationMs: Math.max(0, nowMs() - startedAt),
    checks,
    blockingReasons: [],
    warningReasons: []
  };
}

function summarizeReport(platform: NodeJS.Platform, checks: StartupSecurityCheckSnapshot[], startedAt: number, logPath?: string): StartupSecurityReport {
  const blockingReasons = checks
    .filter((check) => check.status === 'failed' && check.riskLevel === 'blocking')
    .map((check) => check.message || check.label);
  const warningReasons = checks
    .filter((check) => check.status === 'warning' || check.status === 'unknown' || check.riskLevel === 'high')
    .map((check) => check.message || check.label);
  const status: StartupSecurityReportStatus = blockingReasons.length > 0
    ? 'blocked'
    : warningReasons.length > 0 || checks.some((check) => check.status === 'unknown')
      ? 'warning'
      : 'passed';

  return {
    status,
    platform,
    checkedAt: new Date().toISOString(),
    durationMs: Math.max(0, nowMs() - startedAt),
    checks,
    blockingReasons,
    warningReasons,
    ...(logPath ? { logPath } : {})
  };
}

function pendingChecks(platform: NodeJS.Platform): StartupSecurityCheckSnapshot[] {
  return ([
    'program-integrity',
    'anti-injection',
    'runtime-environment',
    ...(platform === 'win32' ? ['system-trust' as const] : []),
    'network-configuration',
    'local-data'
  ] as StartupSecurityCheckID[]).map((id) => ({
    id,
    label: CHECK_LABELS[id],
    status: 'pending',
    riskLevel: 'none'
  }));
}

export function createStartupSecurityPendingChecks(platform: NodeJS.Platform = process.platform): StartupSecurityCheckSnapshot[] {
  return pendingChecks(platform);
}

function replaceCheck(
  checks: StartupSecurityCheckSnapshot[],
  check: StartupSecurityCheckSnapshot
): StartupSecurityCheckSnapshot[] {
  return checks.map((item) => (item.id === check.id ? check : item));
}

function runningCheck(id: StartupSecurityCheckID): StartupSecurityCheckSnapshot {
  return {
    id,
    label: CHECK_LABELS[id],
    status: 'running',
    riskLevel: 'none',
    message: `${CHECK_LABELS[id]}检查中`
  };
}

function passedCheck(id: StartupSecurityCheckID, message?: string): StartupSecurityCheckSnapshot {
  return {
    id,
    label: CHECK_LABELS[id],
    status: 'passed',
    riskLevel: 'none',
    message: message || `${CHECK_LABELS[id]}已通过`
  };
}

function warningCheck(id: StartupSecurityCheckID, message: string, detail?: string): StartupSecurityCheckSnapshot {
  return {
    id,
    label: CHECK_LABELS[id],
    status: 'warning',
    riskLevel: 'warning',
    message,
    detail: detail || null
  };
}

function highRiskCheck(id: StartupSecurityCheckID, message: string, detail?: string): StartupSecurityCheckSnapshot {
  return {
    id,
    label: CHECK_LABELS[id],
    status: 'warning',
    riskLevel: 'high',
    message,
    detail: detail || null
  };
}

function unknownCheck(id: StartupSecurityCheckID, message: string, detail?: string): StartupSecurityCheckSnapshot {
  return {
    id,
    label: CHECK_LABELS[id],
    status: 'unknown',
    riskLevel: 'warning',
    message,
    detail: detail || null
  };
}

function failedBlockingCheck(id: StartupSecurityCheckID, message: string, detail?: string): StartupSecurityCheckSnapshot {
  return {
    id,
    label: CHECK_LABELS[id],
    status: 'failed',
    riskLevel: 'blocking',
    message,
    detail: detail || null
  };
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, timeoutValue: T): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((resolve) => {
        timer = setTimeout(() => resolve(timeoutValue), timeoutMs);
      })
    ]);
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}

async function withNoAsarFileAccess<T>(task: () => Promise<T>): Promise<T> {
  const electronProcess = process as NodeJS.Process & { noAsar?: boolean };
  const previousNoAsar = electronProcess.noAsar;
  electronProcess.noAsar = true;
  try {
    return await task();
  } finally {
    if (previousNoAsar === undefined) {
      Reflect.deleteProperty(electronProcess, 'noAsar');
    } else {
      electronProcess.noAsar = previousNoAsar;
    }
  }
}

async function rawFileExists(filePath: string) {
  return withNoAsarFileAccess(async () => {
    try {
      await access(filePath);
      return true;
    } catch {
      return false;
    }
  });
}

async function rawFileDigestAndSize(filePath: string) {
  return withNoAsarFileAccess(async () => {
    const [buffer, stats] = await Promise.all([readFile(filePath), stat(filePath)]);
    return {
      digest: createHash('sha256').update(buffer).digest('hex'),
      size: stats.size
    };
  });
}

function normalizeManifestFiles(files: StartupSecurityManifestFile[]) {
  return JSON.stringify(
    files
      .map((file) => ({
        path: file.path.replace(/\\/g, '/'),
        sha256: file.sha256,
        size: file.size
      }))
      .sort((left, right) => left.path.localeCompare(right.path))
  );
}

export function calculateStartupSecurityManifestDigest(files: StartupSecurityManifestFile[]) {
  return createHash('sha256').update(normalizeManifestFiles(files)).digest('hex');
}

function readJSON<T>(raw: string): T | null {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function resolveManifestPath(resourcesPath: string, appRoot: string) {
  const candidates = [
    path.join(resourcesPath, 'startup-security-manifest.json'),
    path.join(appRoot, 'resources', 'startup-security-manifest.json'),
    path.join(process.cwd(), 'resources', 'startup-security-manifest.json')
  ];
  return candidates.find((candidate) => existsSync(candidate)) || null;
}

function isSuspiciousStartupArgument(value: string) {
  return /--(?:inspect|inspect-brk|remote-debugging-port|js-flags|require|preload)\b/i.test(value);
}

function isSuspiciousNodeOptions(value: string | undefined) {
  return Boolean(value && /(?:--inspect|--inspect-brk|--require|-r\b|--loader|--eval|-e\b)/i.test(value));
}

function windowsSystemRoot(env: NodeJS.ProcessEnv) {
  return env.SystemRoot || env.WINDIR || 'C:\\Windows';
}

function isPathInside(childPath: string, parentPath: string) {
  const relative = path.relative(path.resolve(parentPath), path.resolve(childPath));
  return relative === '' || (!!relative && !relative.startsWith('..') && !path.isAbsolute(relative));
}

function formatExecError(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function normalizeWindowsSignatureStatus(raw: string): WindowsSignatureStatus {
  const value = raw.trim().toLowerCase();
  if (value === 'valid') {
    return 'valid';
  }
  if (value === 'unsigned' || value === 'notsigned') {
    return 'unsigned';
  }
  if (value === 'invalid' || value === 'hashmismatch') {
    return 'invalid';
  }
  return 'unknown';
}

async function verifyWindowsSignature(
  execFileImpl: typeof execFile,
  filePath: string,
  timeoutMs = 4000
): Promise<WindowsSignatureStatus> {
  if (!existsSync(filePath)) {
    return 'unknown';
  }
  const script = [
    '$sig = Get-AuthenticodeSignature -LiteralPath $args[0]',
    'if ($sig.Status -eq "Valid") { "valid" }',
    'elseif ($sig.Status -eq "NotSigned") { "unsigned" }',
    'elseif ($sig.Status -eq "HashMismatch") { "invalid" }',
    'else { "unknown" }'
  ].join('; ');
  try {
    const output = await withTimeout(
      execFileImpl('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script, filePath]),
      timeoutMs,
      { stdout: 'unknown', stderr: '' }
    );
    return normalizeWindowsSignatureStatus(output.stdout);
  } catch {
    return 'unknown';
  }
}

async function verifyWindowsSignatures(
  execFileImpl: typeof execFile,
  filePaths: string[],
  timeoutMs = 9000
): Promise<Map<string, WindowsSignatureStatus>> {
  const result = new Map<string, WindowsSignatureStatus>();
  const existingFilePaths = filePaths.filter((filePath) => {
    const exists = existsSync(filePath);
    if (!exists) {
      result.set(filePath, 'unknown');
    }
    return exists;
  });
  if (existingFilePaths.length === 0) {
    return result;
  }

  const script = [
    '$ErrorActionPreference = "SilentlyContinue"',
    'foreach ($file in $args) {',
    'try {',
    '$sig = Get-AuthenticodeSignature -LiteralPath $file',
    'if ($sig.Status -eq "Valid") { Write-Output "$file`tvalid" }',
    'elseif ($sig.Status -eq "NotSigned") { Write-Output "$file`tunsigned" }',
    'elseif ($sig.Status -eq "HashMismatch") { Write-Output "$file`tinvalid" }',
    'else { Write-Output "$file`tunknown" }',
    '} catch { Write-Output "$file`tunknown" }',
    '}'
  ].join('; ');

  try {
    const output = await withTimeout(
      execFileImpl('powershell.exe', [
        '-NoProfile',
        '-NonInteractive',
        '-ExecutionPolicy',
        'Bypass',
        '-Command',
        script,
        ...existingFilePaths
      ]),
      timeoutMs,
      { stdout: '', stderr: 'timeout' }
    );
    const lines = output.stdout.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    for (const line of lines) {
      const [filePath, status] = line.split('\t');
      result.set(filePath, normalizeWindowsSignatureStatus(status || 'unknown'));
    }
  } catch {
    // Fall through and mark unresolved files as unknown.
  }

  for (const filePath of existingFilePaths) {
    if (result.get(filePath) === 'unknown' || !result.has(filePath)) {
      result.set(filePath, await verifyWindowsSignature(execFileImpl, filePath, 3000));
    }
  }
  return result;
}

async function checkWindowsDefenderStatus(execFileImpl: typeof execFile): Promise<'enabled' | 'disabled' | 'unknown'> {
  const script = [
    '$ErrorActionPreference = "SilentlyContinue"',
    'try {',
    '$s = Get-MpComputerStatus',
    'if ($null -ne $s) {',
    'if ($s.AMServiceEnabled -eq $true -and $s.RealTimeProtectionEnabled -eq $true) { "enabled"; exit }',
    'if ($s.AMServiceEnabled -eq $false -or $s.RealTimeProtectionEnabled -eq $false) { "disabled"; exit }',
    '}',
    '} catch {}',
    'try {',
    '$svc = Get-Service -Name WinDefend',
    'if ($svc.Status -eq "Running") { "enabled" }',
    'elseif ($null -ne $svc.Status) { "disabled" }',
    'else { "unknown" }',
    '} catch { "unknown" }'
  ].join('; ');
  try {
    const output = await withTimeout(
      execFileImpl('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script]),
      5000,
      { stdout: 'unknown', stderr: '' }
    );
    const value = output.stdout.trim().toLowerCase();
    return value === 'enabled' ? 'enabled' : value === 'disabled' ? 'disabled' : 'unknown';
  } catch {
    return 'unknown';
  }
}

function startupSecurityCachePath(userDataPath: string) {
  return path.join(userDataPath, 'security-checks', 'startup-security-cache.json');
}

async function readStartupSecurityCache(userDataPath: string): Promise<StartupSecurityCacheFile> {
  try {
    const parsed = readJSON<StartupSecurityCacheFile>(await readFile(startupSecurityCachePath(userDataPath), 'utf8'));
    if (parsed?.version === STARTUP_SECURITY_CACHE_VERSION && parsed.entries && typeof parsed.entries === 'object') {
      return parsed;
    }
  } catch {
    // Missing or unreadable cache should not affect startup.
  }
  return { version: STARTUP_SECURITY_CACHE_VERSION, entries: {} };
}

async function readCachedSecurityCheck(userDataPath: string, cacheId: string, key: string): Promise<StartupSecurityCheckSnapshot | null> {
  const cache = await readStartupSecurityCache(userDataPath);
  const entry = cache.entries[cacheId];
  if (!entry || entry.key !== key) {
    return null;
  }
  const createdAt = Date.parse(entry.createdAt);
  if (!Number.isFinite(createdAt) || Date.now() - createdAt > STARTUP_SECURITY_CACHE_TTL_MS) {
    return null;
  }
  return entry.check;
}

async function writeCachedSecurityCheck(userDataPath: string, cacheId: string, key: string, check: StartupSecurityCheckSnapshot) {
  if (check.status === 'unknown' || (check.detail || '').includes('暂未确认') || (check.detail || '').includes('无法确认')) {
    return;
  }
  try {
    const cache = await readStartupSecurityCache(userDataPath);
    cache.entries[cacheId] = {
      key,
      createdAt: new Date().toISOString(),
      check: {
        ...check,
        durationMs: undefined
      }
    };
    const cachePath = startupSecurityCachePath(userDataPath);
    await mkdir(path.dirname(cachePath), { recursive: true });
    await writeFile(cachePath, `${JSON.stringify(cache, null, 2)}\n`);
  } catch {
    // Cache writes are best-effort.
  }
}

async function buildFileStateCacheKey(prefix: string, files: string[]) {
  const parts: string[] = [prefix, os.release()];
  for (const filePath of files) {
    try {
      const item = await stat(filePath);
      parts.push(`${filePath}:${item.size}:${Math.trunc(item.mtimeMs)}`);
    } catch {
      parts.push(`${filePath}:missing`);
    }
  }
  return createHash('sha256').update(parts.join('|')).digest('hex');
}

function resolveHostsPath(platform: NodeJS.Platform, env: NodeJS.ProcessEnv) {
  if (platform === 'win32') {
    return path.join(windowsSystemRoot(env), 'System32', 'drivers', 'etc', 'hosts');
  }
  if (platform === 'darwin') {
    return '/etc/hosts';
  }
  return null;
}

function extractHostname(value: string | undefined) {
  const normalized = `${value ?? ''}`.trim();
  if (!normalized) {
    return null;
  }
  try {
    return new URL(normalized).hostname.toLowerCase();
  } catch {
    return null;
  }
}

function collectProtectedHosts(env: NodeJS.ProcessEnv) {
  const hosts = new Set(WARNING_HOSTS_MARKERS.map((item) => item.toLowerCase()));
  for (const [key, value] of Object.entries(env)) {
    if (!key.startsWith('KT4_') || !/(URL|HOST|DOMAIN|BASE)$/i.test(key)) {
      continue;
    }
    const hostname = extractHostname(value);
    if (hostname) {
      hosts.add(hostname);
    }
  }
  return [...hosts].sort();
}

function normalizeHostsDomain(value: string) {
  return value.trim().replace(/\.$/, '').toLowerCase();
}

function isProtectedHost(domain: string, protectedHosts: string[]) {
  const normalizedDomain = normalizeHostsDomain(domain);
  return protectedHosts.some((host) => normalizedDomain === host || normalizedDomain.endsWith(`.${host}`));
}

function classifyHostsIp(ip: string) {
  const value = ip.trim().toLowerCase();
  if (value === '127.0.0.1' || value === '0.0.0.0' || value === '::1') {
    return '本机或空地址映射';
  }
  if (
    /^10\./.test(value) ||
    /^192\.168\./.test(value) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(value) ||
    /^169\.254\./.test(value) ||
    /^fc[0-9a-f]{2}:/i.test(value) ||
    /^fd[0-9a-f]{2}:/i.test(value)
  ) {
    return '内网或保留地址映射';
  }
  return '公网地址映射';
}

function detectHostsMappings(rawHosts: string, protectedHosts: string[]) {
  const findings: string[] = [];
  for (const rawLine of rawHosts.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) {
      continue;
    }
    const parts = line.split(/\s+/).filter(Boolean);
    if (parts.length < 2) {
      continue;
    }
    const [ip, ...domains] = parts;
    for (const domain of domains) {
      if (!isProtectedHost(domain, protectedHosts)) {
        continue;
      }
      findings.push(`${normalizeHostsDomain(domain)} -> ${ip}（${classifyHostsIp(ip)}）`);
    }
  }
  return findings;
}

function startupCheckTimeoutMs(id: StartupSecurityCheckID) {
  switch (id) {
    case 'runtime-environment':
      return 7000;
    case 'system-trust':
      return 18000;
    case 'program-integrity':
      return 5000;
    case 'network-configuration':
      return 4000;
    default:
      return 2500;
  }
}

async function verifyMacAppSignature(execFileImpl: typeof execFile, execPath: string): Promise<'valid' | 'invalid' | 'unknown'> {
  const appIndex = execPath.indexOf('.app/Contents/');
  if (appIndex < 0) {
    return 'unknown';
  }
  const appBundlePath = execPath.slice(0, appIndex + 4);
  try {
    await withTimeout(
      execFileImpl('/usr/bin/codesign', ['--verify', '--deep', '--strict', appBundlePath]),
      1500,
      { stdout: '', stderr: 'timeout' }
    );
    return 'valid';
  } catch {
    return 'invalid';
  }
}

async function listDirectoryNames(dirPath: string) {
  try {
    return await readdir(dirPath);
  } catch {
    return [];
  }
}

function createStartupSecurityRuntime(options: StartupSecurityRuntimeOptions) {
  const app = options.app;
  const platform = options.platform ?? process.platform;
  const env = options.env ?? process.env;
  const argv = options.argv ?? process.argv;
  const execArgv = options.execArgv ?? process.execArgv;
  const execPath = options.execPath ?? process.execPath;
  const execFileImpl = options.execFile ?? execFile;
  const appRoot = options.appRoot ?? path.resolve(__dirname, '../../..');
  const resourcesPath = options.resourcesPath ?? process.resourcesPath ?? path.join(appRoot, 'resources');

  async function checkProgramIntegrity(): Promise<StartupSecurityCheckSnapshot> {
    const manifestPath = resolveManifestPath(resourcesPath, appRoot);
    if (!manifestPath) {
      return app.isPackaged
        ? unknownCheck('program-integrity', '未找到启动安全清单，无法确认程序完整性')
        : passedCheck('program-integrity', '开发环境已跳过完整性清单校验');
    }
    const manifest = readJSON<StartupSecurityManifest>(await readFile(manifestPath, 'utf8'));
    if (!manifest || manifest.schemaVersion !== 1 || !Array.isArray(manifest.files)) {
      return failedBlockingCheck('program-integrity', '启动安全清单格式无效');
    }
    const expectedDigest = calculateStartupSecurityManifestDigest(manifest.files);
    if (manifest.digest !== expectedDigest) {
      return failedBlockingCheck('program-integrity', '启动安全清单摘要无效');
    }

    const root = path.resolve(path.dirname(manifestPath), manifest.root || 'app');
    const mismatches: string[] = [];
    for (const item of manifest.files) {
      const targetPath = path.resolve(root, item.path);
      if (!isPathInside(targetPath, root) || !(await rawFileExists(targetPath))) {
        mismatches.push(item.path);
        continue;
      }
      const fileResult = await rawFileDigestAndSize(targetPath);
      if (fileResult.digest !== item.sha256 || fileResult.size !== item.size) {
        mismatches.push(item.path);
      }
      if (mismatches.length >= 4) {
        break;
      }
    }

    if (mismatches.length > 0) {
      return failedBlockingCheck(
        'program-integrity',
        '检测到客户端核心文件已被修改',
        `root=${root}; mismatches=${mismatches.join(', ')}`
      );
    }
    return passedCheck('program-integrity', '客户端核心文件完整');
  }

  async function checkAntiInjection(): Promise<StartupSecurityCheckSnapshot> {
    const findings: string[] = [];
    if (isSuspiciousNodeOptions(env.NODE_OPTIONS)) {
      findings.push('NODE_OPTIONS');
    }
    if (env.ELECTRON_RUN_AS_NODE === '1') {
      findings.push('ELECTRON_RUN_AS_NODE');
    }
    for (const arg of [...argv, ...execArgv]) {
      if (isSuspiciousStartupArgument(arg)) {
        findings.push(arg.split('=')[0]);
      }
    }
    const uniqueFindings = [...new Set(findings)];
    if (uniqueFindings.length === 0) {
      return passedCheck('anti-injection', '未发现高风险注入参数');
    }
    return app.isPackaged
      ? failedBlockingCheck('anti-injection', '检测到高风险启动注入参数', uniqueFindings.join(', '))
      : warningCheck('anti-injection', '开发环境存在调试或注入参数', uniqueFindings.join(', '));
  }

  async function checkRuntimeEnvironment(): Promise<StartupSecurityCheckSnapshot> {
    const findings: string[] = [];
    if (platform === 'win32' && app.isPackaged) {
      const expectedRoot = path.join(env.LOCALAPPDATA || '', 'Programs', 'BJCH');
      if (expectedRoot && !isPathInside(execPath, expectedRoot)) {
        findings.push('安装路径不在用户级默认目录');
      }
      const signature = await verifyWindowsSignature(execFileImpl, execPath);
      if (signature === 'invalid') {
        return failedBlockingCheck('runtime-environment', '客户端可执行文件签名无效');
      }
      if (signature === 'unsigned') {
        findings.push('当前客户端未完成发布签名');
      }
      if (signature === 'unknown') {
        findings.push('客户端签名状态暂未确认');
      }
    }
    if (platform === 'darwin' && app.isPackaged) {
      const signature = await verifyMacAppSignature(execFileImpl, execPath);
      if (signature === 'invalid') {
        return failedBlockingCheck('runtime-environment', 'macOS App 签名校验失败');
      }
      if (signature === 'unknown') {
        findings.push('macOS App 签名状态无法确认');
      }
    }
    const lowerExecPath = execPath.toLowerCase();
    if (/(\\|\/)(temp|tmp|downloads?|desktop)(\\|\/)/i.test(lowerExecPath)) {
      findings.push('当前运行路径疑似临时目录');
    }
    return findings.length > 0
      ? warningCheck('runtime-environment', '运行环境存在需要关注的风险', findings.join(', '))
      : passedCheck('runtime-environment', '运行环境正常');
  }

  async function checkWindowsSystemTrust(): Promise<StartupSecurityCheckSnapshot> {
    if (platform !== 'win32') {
      return passedCheck('system-trust', '非 Windows 平台已跳过系统可信性检测');
    }
    const system32 = path.join(windowsSystemRoot(env), 'System32');
    const systemFilePaths = WINDOWS_SYSTEM_FILES.map((fileName) => path.join(system32, fileName));
    const cacheKey = await buildFileStateCacheKey('windows-system-trust', systemFilePaths);
    const cached = await readCachedSecurityCheck(app.getPath('userData'), 'windows-system-trust', cacheKey);
    if (cached) {
      return {
        ...cached,
        message: cached.message ? `${cached.message}（最近检测）` : cached.message
      };
    }
    const signatures = await verifyWindowsSignatures(execFileImpl, systemFilePaths);
    const invalidFiles: string[] = [];
    const unknownFiles: string[] = [];
    for (const fileName of WINDOWS_SYSTEM_FILES) {
      const signature = signatures.get(path.join(system32, fileName)) || 'unknown';
      if (signature === 'invalid' || signature === 'unsigned') {
        invalidFiles.push(fileName);
      } else if (signature === 'unknown') {
        unknownFiles.push(fileName);
      }
      if (invalidFiles.some((file) => WINDOWS_BLOCKING_SYSTEM_FILES.has(file))) {
        break;
      }
    }
    const blockingFile = invalidFiles.find((file) => WINDOWS_BLOCKING_SYSTEM_FILES.has(file));
    if (blockingFile) {
      return failedBlockingCheck('system-trust', 'Windows 关键组件签名异常', blockingFile);
    }

    const warnings: string[] = [];
    const uncertainWarnings: string[] = [];
    if (invalidFiles.length > 0) {
      warnings.push(`系统文件签名异常：${invalidFiles.join(', ')}`);
    }
    if (unknownFiles.length > 0) {
      uncertainWarnings.push(`部分系统文件暂未确认：${unknownFiles.slice(0, 3).join(', ')}`);
    }

    const defender = await checkWindowsDefenderStatus(execFileImpl);
    if (defender === 'disabled') {
      warnings.push('Windows Defender 或实时防护未开启');
    } else if (defender === 'unknown') {
      uncertainWarnings.push('Defender 状态暂未确认');
    }

    let result: StartupSecurityCheckSnapshot;
    if (warnings.length > 0) {
      result = highRiskCheck(
        'system-trust',
        'Windows 系统可信性存在风险',
        [...warnings, ...uncertainWarnings].join('；')
      );
    } else if (uncertainWarnings.length > 0) {
      result = warningCheck('system-trust', 'Windows 系统可信性暂未完全确认', uncertainWarnings.join('；'));
    } else {
      result = passedCheck('system-trust', 'Windows 系统可信性正常');
    }
    await writeCachedSecurityCheck(app.getPath('userData'), 'windows-system-trust', cacheKey, result);
    return result;
  }

  async function checkNetworkConfiguration(): Promise<StartupSecurityCheckSnapshot> {
    const warnings: string[] = [];
    const proxyVars = ['HTTP_PROXY', 'HTTPS_PROXY', 'ALL_PROXY']
      .filter((key) => env[key] || env[key.toLowerCase()]);
    if (proxyVars.length > 0) {
      warnings.push(`检测到系统代理变量：${proxyVars.join(', ')}`);
    }

    const hostsPath = resolveHostsPath(platform, env);
    if (hostsPath) {
      try {
        const protectedHosts = collectProtectedHosts(env);
        const cacheKey = await buildFileStateCacheKey(`hosts:${platform}:${protectedHosts.join(',')}`, [hostsPath]);
        const cached = await readCachedSecurityCheck(app.getPath('userData'), 'hosts-configuration', cacheKey);
        if (cached) {
          if (cached.status === 'warning' && cached.detail) {
            warnings.push(cached.detail);
          }
        } else {
          const hosts = await readFile(hostsPath, 'utf8');
          const suspiciousHosts = detectHostsMappings(hosts, protectedHosts);
          if (suspiciousHosts.length > 0) {
            warnings.push(`Hosts 存在业务域名映射：${suspiciousHosts.slice(0, 5).join('；')}`);
          }
          const hostsCheck = suspiciousHosts.length > 0
            ? warningCheck('network-configuration', '网络配置存在需要关注的项目', `Hosts 存在业务域名映射：${suspiciousHosts.slice(0, 5).join('；')}`)
            : passedCheck('network-configuration', 'Hosts 文件未发现业务域名异常映射');
          await writeCachedSecurityCheck(app.getPath('userData'), 'hosts-configuration', cacheKey, hostsCheck);
        }
      } catch {
        warnings.push('Hosts 文件暂未确认');
      }
    }

    return warnings.length > 0
      ? warningCheck('network-configuration', '网络配置存在需要关注的项目', warnings.join('；'))
      : passedCheck('network-configuration', '网络配置基础检查正常');
  }

  async function checkLocalData(): Promise<StartupSecurityCheckSnapshot> {
    const userData = app.getPath('userData');
    const securityLogDir = path.join(userData, 'security-checks');
    try {
      await mkdir(securityLogDir, { recursive: true });
      await access(securityLogDir);
      const names = await listDirectoryNames(securityLogDir);
      void names;
      return passedCheck('local-data', '本地数据目录可用');
    } catch (error) {
      return unknownCheck('local-data', '本地数据目录无法确认', formatExecError(error));
    }
  }

  async function writeSecurityLog(report: StartupSecurityReport) {
    try {
      const logDir = path.join(app.getPath('userData'), 'security-checks');
      await mkdir(logDir, { recursive: true });
      const logPath = path.join(logDir, `startup-security-${new Date().toISOString().slice(0, 10)}.jsonl`);
      const entry = {
        checkedAt: report.checkedAt,
        appVersion: app.getVersion(),
        platform,
        osRelease: os.release(),
        status: report.status,
        durationMs: report.durationMs,
        checks: report.checks.map((check) => ({
          id: check.id,
          status: check.status,
          riskLevel: check.riskLevel,
          message: check.message,
          detail: check.detail || null,
          durationMs: check.durationMs
        }))
      };
      await writeFile(logPath, `${JSON.stringify(entry)}\n`, { flag: 'a' });
      return logPath;
    } catch {
      return undefined;
    }
  }

  async function runStartupSecurityChecks(runOptions: RunStartupSecurityOptions = {}): Promise<StartupSecurityReport> {
    const startedAt = nowMs();
    let checks = pendingChecks(platform);
    runOptions.onProgress?.(createEmptyReport(platform, checks, startedAt));

    const runners: Record<StartupSecurityCheckID, StartupSecurityCheckRunner> = {
      'program-integrity': checkProgramIntegrity,
      'anti-injection': checkAntiInjection,
      'runtime-environment': checkRuntimeEnvironment,
      'system-trust': checkWindowsSystemTrust,
      'network-configuration': checkNetworkConfiguration,
      'local-data': checkLocalData
    };

    for (const check of [...checks]) {
      checks = replaceCheck(checks, runningCheck(check.id));
      runOptions.onProgress?.(createEmptyReport(platform, checks, startedAt));
      const checkStartedAt = nowMs();
      const result = await withTimeout(
        runners[check.id](),
        startupCheckTimeoutMs(check.id),
        unknownCheck(check.id, `${CHECK_LABELS[check.id]}超时，无法确认`)
      );
      checks = replaceCheck(checks, {
        ...result,
        durationMs: Math.max(0, nowMs() - checkStartedAt)
      });
      runOptions.onProgress?.(summarizeReport(platform, checks, startedAt));
    }

    const reportWithoutLogPath = summarizeReport(platform, checks, startedAt);
    const logPath = await writeSecurityLog(reportWithoutLogPath);
    return {
      ...reportWithoutLogPath,
      ...(logPath ? { logPath } : {})
    };
  }

  return {
    runStartupSecurityChecks
  };
}

export { createStartupSecurityRuntime };
