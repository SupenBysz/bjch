import { execFile as execFileCallback } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, type Dirent } from 'node:fs';
import { access, mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const execFile = promisify(execFileCallback);

export type StartupSecurityCheckID =
  | 'program-integrity'
  | 'anti-injection'
  | 'runtime-environment'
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
  'network-configuration': '网络配置',
  'local-data': '本地数据'
};

const STARTUP_SECURITY_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const STARTUP_SECURITY_CACHE_VERSION = 1;
const STARTUP_SECURITY_STARTUP_HASH_MAX_BYTES = 1024 * 1024;

const WARNING_HOSTS_MARKERS = [
  'api.bjch.cc',
  'admin.bjch.cc',
  'console.bjch.cc',
  'device.bjch.cc'
];

const RISKY_PACKAGED_FILE_EXTENSIONS = new Set(['.exe', '.dll', '.node', '.asar']);
const STARTUP_SECURITY_ALWAYS_HASH_PATHS = new Set([
  'app.asar',
  '.env.defaults',
  'resources/app.asar',
  'resources/.env.defaults'
]);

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

async function rawFileSize(filePath: string) {
  return withNoAsarFileAccess(async () => {
    try {
      const stats = await stat(filePath);
      return stats.size;
    } catch {
      return null;
    }
  });
}

async function rawFileDigest(filePath: string) {
  return withNoAsarFileAccess(async () => {
    try {
      const buffer = await readFile(filePath);
      return createHash('sha256').update(buffer).digest('hex');
    } catch {
      return null;
    }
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

function normalizeStartupSecurityRelativePath(value: string) {
  return value.replace(/\\/g, '/').replace(/^\/+/, '');
}

function shouldHashAtStartup(relativePath: string, size: number) {
  const normalizedPath = normalizeStartupSecurityRelativePath(relativePath);
  return STARTUP_SECURITY_ALWAYS_HASH_PATHS.has(normalizedPath) || size <= STARTUP_SECURITY_STARTUP_HASH_MAX_BYTES;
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

async function collectUnlistedRiskyPackagedFiles(root: string, manifestPaths: Set<string>, maxFindings = 8) {
  const findings: string[] = [];

  async function visit(dirPath: string) {
    let entries: Dirent[];
    try {
      entries = await readdir(dirPath, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      if (findings.length >= maxFindings) {
        return;
      }
      if (entry.name === '.DS_Store') {
        continue;
      }
      const filePath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        await visit(filePath);
        continue;
      }
      if (!entry.isFile() && !entry.isSymbolicLink()) {
        continue;
      }
      if (!RISKY_PACKAGED_FILE_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
        continue;
      }
      const relativePath = normalizeStartupSecurityRelativePath(path.relative(root, filePath));
      if (!manifestPaths.has(relativePath)) {
        findings.push(relativePath);
      }
    }
  }

  await visit(root);
  return findings;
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
    const manifestPaths = new Set(
      manifest.files.map((item) => normalizeStartupSecurityRelativePath(item.path))
    );
    const mismatches: string[] = [];
    for (const item of manifest.files) {
      const targetPath = path.resolve(root, item.path);
      if (!isPathInside(targetPath, root) || !(await rawFileExists(targetPath))) {
        mismatches.push(item.path);
        continue;
      }
      const fileSize = await rawFileSize(targetPath);
      if (fileSize === null || fileSize !== item.size) {
        mismatches.push(item.path);
      } else if (shouldHashAtStartup(item.path, item.size)) {
        const digest = await rawFileDigest(targetPath);
        if (digest !== item.sha256) {
          mismatches.push(item.path);
        }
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

    const unlistedRiskyFiles = await collectUnlistedRiskyPackagedFiles(root, manifestPaths);
    if (unlistedRiskyFiles.length > 0) {
      return failedBlockingCheck(
        'program-integrity',
        '检测到客户端目录存在未登记的可执行文件',
        `root=${root}; unlisted=${unlistedRiskyFiles.join(', ')}`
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
