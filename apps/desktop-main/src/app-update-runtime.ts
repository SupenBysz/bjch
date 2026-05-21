import { createHash } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  DesktopAppUpdateArchV1,
  DesktopAppUpdateCheckRequestV1,
  DesktopAppUpdateErrorCodeV1,
  DesktopAppUpdateHistoryEntryV1,
  DesktopAppUpdateHistoryManifestV1,
  DesktopAppUpdateManifestV1,
  DesktopAppUpdatePackageV1,
  DesktopAppUpdatePlatformV1,
  DesktopAppUpdateProgressV1,
  DesktopAppUpdateStateV1
} from '@kt4/contracts';

const APP_UPDATE_STATE_FILE = 'app-update-state.json';
const APP_UPDATE_DOWNLOAD_DIR = 'updates';
const DEFAULT_CHANNEL = 'stable';
const DEFAULT_AUTO_CHECK_INTERVAL_MS = 12 * 60 * 60 * 1000;
const SHA256_PATTERN = /^[a-f0-9]{64}$/i;

type FetchLike = typeof fetch;

export interface DesktopAppUpdateRuntimeOptions {
  currentVersion: string;
  platform?: NodeJS.Platform;
  arch?: NodeJS.Architecture;
  userDataPath: string;
  channel?: string;
  manifestUrl?: string | null;
  historyUrl?: string | null;
  autoCheckIntervalMs?: number;
  fetchImpl?: FetchLike;
  now?: () => Date;
  openPath: (filePath: string) => Promise<string>;
  onStateChanged?: (state: DesktopAppUpdateStateV1) => void;
}

interface PersistedUpdateState {
  ignoredVersion?: string | null;
  lastAutoCheckAt?: string | null;
}

export interface DesktopAppUpdateRuntime {
  getState(): DesktopAppUpdateStateV1;
  checkForUpdates(request?: DesktopAppUpdateCheckRequestV1): Promise<DesktopAppUpdateStateV1>;
  downloadUpdate(): Promise<DesktopAppUpdateStateV1>;
  cancelDownload(): Promise<DesktopAppUpdateStateV1>;
  openDownloadedUpdate(): Promise<DesktopAppUpdateStateV1>;
  ignoreVersion(version?: string | null): Promise<DesktopAppUpdateStateV1>;
}

export function compareDesktopAppVersions(left: string, right: string) {
  const leftParts = parseVersionParts(left);
  const rightParts = parseVersionParts(right);
  for (let index = 0; index < Math.max(leftParts.length, rightParts.length); index += 1) {
    const leftValue = leftParts[index] ?? 0;
    const rightValue = rightParts[index] ?? 0;
    if (leftValue > rightValue) {
      return 1;
    }
    if (leftValue < rightValue) {
      return -1;
    }
  }
  return 0;
}

export function selectDesktopAppUpdatePackage(
  manifest: DesktopAppUpdateManifestV1,
  platform: NodeJS.Platform,
  arch: NodeJS.Architecture
): DesktopAppUpdatePackageV1 | null {
  if ((platform !== 'darwin' && platform !== 'win32') || (arch !== 'x64' && arch !== 'arm64')) {
    return null;
  }
  return manifest.packages.find((item) => item.platform === platform && item.arch === arch) ?? null;
}

export function normalizeDesktopAppUpdateManifest(input: unknown): DesktopAppUpdateManifestV1 {
  if (!input || typeof input !== 'object') {
    throw createUpdateError('invalid_manifest', 'manifest must be an object');
  }

  const source = input as Record<string, unknown>;
  if (source.schemaVersion !== 1) {
    throw createUpdateError('unsupported_manifest', 'manifest schema is not supported');
  }

  const latestVersion = normalizeRequiredString(source.latestVersion, 'latestVersion');
  const channel = normalizeOptionalString(source.channel) || DEFAULT_CHANNEL;
  const publishedAt = normalizeRequiredString(source.publishedAt, 'publishedAt');
  const releaseNotes = normalizeReleaseNotes(source.releaseNotes);
  const packages = normalizePackages(source.packages);
  const minSupportedVersion = normalizeOptionalString(source.minSupportedVersion);
  const historyUrl = normalizeOptionalString(source.historyUrl);
  if (historyUrl && !isHttpsUrl(historyUrl)) {
    throw createUpdateError('insecure_download_url', 'manifest historyUrl must use HTTPS');
  }

  return {
    schemaVersion: 1,
    channel,
    latestVersion,
    publishedAt,
    releaseNotes,
    minSupportedVersion,
    historyUrl,
    packages
  };
}

export function normalizeDesktopAppUpdateHistoryManifest(input: unknown): DesktopAppUpdateHistoryManifestV1 {
  if (!input || typeof input !== 'object') {
    throw createUpdateError('invalid_manifest', 'history manifest must be an object');
  }

  const source = input as Record<string, unknown>;
  if (source.schemaVersion !== 1) {
    throw createUpdateError('unsupported_manifest', 'history manifest schema is not supported');
  }

  const channel = normalizeOptionalString(source.channel) || DEFAULT_CHANNEL;
  const generatedAt = normalizeRequiredString(source.generatedAt, 'generatedAt');
  const versions = Array.isArray(source.versions)
    ? source.versions.map((item) => normalizeUpdateHistoryEntry(item))
    : [];
  const seen = new Set<string>();
  const uniqueVersions = versions.filter((item) => {
    const key = item.version.toLowerCase();
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });

  uniqueVersions.sort((left, right) => compareDesktopAppVersions(right.version, left.version));

  return {
    schemaVersion: 1,
    channel,
    generatedAt,
    versions: uniqueVersions
  };
}

export function createDesktopAppUpdateRuntime(
  options: DesktopAppUpdateRuntimeOptions
): DesktopAppUpdateRuntime {
  const now = options.now ?? (() => new Date());
  const fetchImpl = options.fetchImpl ?? fetch;
  const channel = options.channel?.trim() || DEFAULT_CHANNEL;
  const platform = options.platform ?? process.platform;
  const arch = options.arch ?? process.arch;
  const manifestUrl = options.manifestUrl?.trim() || null;
  const configuredHistoryUrl = options.historyUrl?.trim() || null;
  const autoCheckIntervalMs = Math.max(60_000, options.autoCheckIntervalMs ?? DEFAULT_AUTO_CHECK_INTERVAL_MS);
  const statePath = path.join(options.userDataPath, APP_UPDATE_STATE_FILE);
  const downloadRoot = path.join(options.userDataPath, APP_UPDATE_DOWNLOAD_DIR);
  let persisted: PersistedUpdateState = {};
  let selectedPackage: DesktopAppUpdatePackageV1 | null = null;
  let downloadedFilePath: string | null = null;
  let abortController: AbortController | null = null;
  let state: DesktopAppUpdateStateV1 = createBaseState('idle');

  void loadPersistedState().catch(() => undefined);

  function createBaseState(status: DesktopAppUpdateStateV1['status']): DesktopAppUpdateStateV1 {
    return {
      status,
      currentVersion: options.currentVersion,
      platform,
      arch,
      channel,
      manifestUrlConfigured: Boolean(manifestUrl),
      updatedAt: now().toISOString(),
      updateHistory: [],
      updateHistoryLoadedAt: null,
      updateHistoryErrorMessage: null,
      ignoredVersion: persisted.ignoredVersion ?? null
    };
  }

  function updateState(next: Partial<DesktopAppUpdateStateV1>) {
    state = {
      ...state,
      ...next,
      updatedAt: now().toISOString(),
      ignoredVersion: persisted.ignoredVersion ?? null
    };
    options.onStateChanged?.(state);
    return state;
  }

  async function loadPersistedState() {
    try {
      const parsed = JSON.parse(await readFile(statePath, 'utf8')) as PersistedUpdateState;
      persisted = {
        ignoredVersion: normalizeOptionalString(parsed.ignoredVersion),
        lastAutoCheckAt: normalizeOptionalString(parsed.lastAutoCheckAt)
      };
      updateState({});
    } catch {
      persisted = {};
    }
  }

  async function savePersistedState() {
    await mkdir(path.dirname(statePath), { recursive: true });
    await writeFile(statePath, `${JSON.stringify(persisted, null, 2)}\n`, 'utf8');
  }

  function shouldSkipAutoCheck() {
    if (!persisted.lastAutoCheckAt) {
      return false;
    }
    const checkedAt = new Date(persisted.lastAutoCheckAt).getTime();
    if (!Number.isFinite(checkedAt)) {
      return false;
    }
    return now().getTime() - checkedAt < autoCheckIntervalMs;
  }

  async function checkForUpdates(request: DesktopAppUpdateCheckRequestV1 = {}) {
    const manual = Boolean(request.manual);
    await loadPersistedState();
    if (!manual && shouldSkipAutoCheck()) {
      return state;
    }

    if (!manifestUrl) {
      if (!manual) {
        return updateState({ status: 'idle', manifestUrlConfigured: false, errorCode: null, errorMessage: null });
      }
      return fail('update_service_not_configured', 'Update service is not configured.');
    }

    if (!isHttpsUrl(manifestUrl)) {
      return fail('insecure_download_url', 'Update manifest must use HTTPS.');
    }

    updateState({
      status: 'checking',
      manifestUrlConfigured: true,
      errorCode: null,
      errorMessage: null,
      progress: null
    });

    try {
      const response = await fetchImpl(manifestUrl, {
        method: 'GET',
        headers: { accept: 'application/json' }
      });
      if (!response.ok) {
        throw createUpdateError('network_failed', `manifest request failed: ${response.status}`);
      }
      const manifest = normalizeDesktopAppUpdateManifest(await response.json());
      const checkedAt = now().toISOString();
      if (!manual) {
        persisted.lastAutoCheckAt = checkedAt;
        await savePersistedState();
      }
      const historyState = await loadUpdateHistory(manifest, checkedAt);

      if (compareDesktopAppVersions(manifest.latestVersion, options.currentVersion) <= 0) {
        selectedPackage = null;
        downloadedFilePath = null;
        return updateState({
          status: 'not_available',
          checkedAt,
          latestVersion: manifest.latestVersion,
          publishedAt: manifest.publishedAt,
          releaseNotes: manifest.releaseNotes,
          ...historyState,
          minSupportedVersion: manifest.minSupportedVersion ?? null,
          package: null,
          progress: null,
          errorCode: null,
          errorMessage: null
        });
      }

      const matchedPackage = selectDesktopAppUpdatePackage(manifest, platform, arch);
      if (!matchedPackage) {
        selectedPackage = null;
        downloadedFilePath = null;
        return manual
          ? fail('no_matching_package', 'No update package matches this device.', historyState)
          : updateState({
              status: 'not_available',
              checkedAt,
              latestVersion: manifest.latestVersion,
              publishedAt: manifest.publishedAt,
              releaseNotes: manifest.releaseNotes,
              ...historyState,
              minSupportedVersion: manifest.minSupportedVersion ?? null,
              package: null,
              progress: null,
              errorCode: null,
              errorMessage: null
            });
      }

      validatePackage(matchedPackage);
      selectedPackage = matchedPackage;
      downloadedFilePath = null;
      return updateState({
        status:
          !manual && persisted.ignoredVersion === manifest.latestVersion
            ? 'not_available'
            : 'available',
        checkedAt,
        latestVersion: manifest.latestVersion,
        publishedAt: manifest.publishedAt,
        releaseNotes: manifest.releaseNotes,
        ...historyState,
        minSupportedVersion: manifest.minSupportedVersion ?? null,
        package: matchedPackage,
        progress: null,
        errorCode: null,
        errorMessage: null
      });
    } catch (error) {
      const code = resolveUpdateErrorCode(error, 'network_failed');
      return fail(code, normalizeUpdateErrorMessage(error));
    }
  }

  async function downloadUpdate() {
    if (state.status === 'downloading' || state.status === 'verifying') {
      return state;
    }
    if (!selectedPackage) {
      if (state.package) {
        selectedPackage = state.package;
      } else {
        return fail('no_matching_package', 'No update package is ready to download.');
      }
    }

    validatePackage(selectedPackage);
    abortController = new AbortController();
    const packageVersion = state.latestVersion ?? options.currentVersion;
    const targetDir = path.join(downloadRoot, sanitizePathSegment(packageVersion));
    const targetFilePath = path.join(targetDir, sanitizeFileName(selectedPackage.fileName));
    await mkdir(targetDir, { recursive: true });
    await rm(targetFilePath, { force: true }).catch(() => undefined);

    try {
      updateState({
        status: 'downloading',
        progress: createProgress(0, selectedPackage.size),
        errorCode: null,
        errorMessage: null
      });
      const response = await fetchImpl(selectedPackage.downloadUrl, {
        method: 'GET',
        signal: abortController.signal
      });
      if (!response.ok) {
        throw createUpdateError('download_failed', `download request failed: ${response.status}`);
      }
      const contentLength = Number.parseInt(response.headers.get('content-length') ?? '', 10);
      const totalBytes = Number.isFinite(contentLength) && contentLength > 0 ? contentLength : selectedPackage.size;
      await writeResponseBody(response, targetFilePath, totalBytes);

      updateState({
        status: 'verifying',
        progress: createProgress(totalBytes, totalBytes)
      });
      const digest = await calculateSha256(targetFilePath);
      if (digest.toLowerCase() !== selectedPackage.sha256.toLowerCase()) {
        await rm(targetFilePath, { force: true }).catch(() => undefined);
        downloadedFilePath = null;
        return fail('checksum_failed', 'Downloaded update failed integrity verification.');
      }

      downloadedFilePath = targetFilePath;
      return updateState({
        status: 'ready_to_install',
        progress: createProgress(totalBytes, totalBytes),
        errorCode: null,
        errorMessage: null
      });
    } catch (error) {
      await rm(targetFilePath, { force: true }).catch(() => undefined);
      downloadedFilePath = null;
      if ((error as { name?: string })?.name === 'AbortError') {
        return fail('download_cancelled', 'Download was cancelled.');
      }
      const code = resolveUpdateErrorCode(error, 'download_failed');
      return fail(code, normalizeUpdateErrorMessage(error));
    } finally {
      abortController = null;
    }
  }

  async function cancelDownload() {
    if (abortController) {
      abortController.abort();
    }
    return updateState({
      status: selectedPackage ? 'available' : 'idle',
      progress: null,
      errorCode: null,
      errorMessage: null
    });
  }

  async function openDownloadedUpdate() {
    if (state.status !== 'ready_to_install' || !downloadedFilePath) {
      return fail('installer_missing', 'Update installer is not ready.');
    }
    try {
      await stat(downloadedFilePath);
    } catch {
      return fail('installer_missing', 'Update installer is missing.');
    }

    const result = await options.openPath(downloadedFilePath);
    if (result) {
      return fail('open_installer_failed', result);
    }
    return updateState({ errorCode: null, errorMessage: null });
  }

  async function ignoreVersion(version?: string | null) {
    persisted.ignoredVersion = normalizeOptionalString(version) ?? state.latestVersion ?? null;
    await savePersistedState();
    return updateState({
      status: state.status === 'available' ? 'not_available' : state.status,
      errorCode: null,
      errorMessage: null
    });
  }

  async function loadUpdateHistory(manifest: DesktopAppUpdateManifestV1, checkedAt: string): Promise<Pick<
    DesktopAppUpdateStateV1,
    'updateHistory' | 'updateHistoryLoadedAt' | 'updateHistoryErrorMessage'
  >> {
    const historyUrl = resolveHistoryUrl(manifest);
    if (!historyUrl) {
      return {
        updateHistory: [],
        updateHistoryLoadedAt: checkedAt,
        updateHistoryErrorMessage: null
      };
    }
    if (!isHttpsUrl(historyUrl)) {
      return {
        updateHistory: [],
        updateHistoryLoadedAt: checkedAt,
        updateHistoryErrorMessage: 'Update history URL must use HTTPS.'
      };
    }

    try {
      const response = await fetchImpl(historyUrl, {
        method: 'GET',
        headers: { accept: 'application/json' }
      });
      if (!response.ok) {
        throw createUpdateError('network_failed', `history request failed: ${response.status}`);
      }
      const history = normalizeDesktopAppUpdateHistoryManifest(await response.json());
      return {
        updateHistory: history.versions,
        updateHistoryLoadedAt: checkedAt,
        updateHistoryErrorMessage: null
      };
    } catch (error) {
      return {
        updateHistory: [],
        updateHistoryLoadedAt: checkedAt,
        updateHistoryErrorMessage: normalizeUpdateErrorMessage(error)
      };
    }
  }

  function resolveHistoryUrl(manifest: DesktopAppUpdateManifestV1) {
    const explicitUrl = manifest.historyUrl ?? configuredHistoryUrl;
    if (explicitUrl) {
      return explicitUrl;
    }
    if (!manifestUrl) {
      return null;
    }

    try {
      const url = new URL(manifestUrl);
      const fileName = path.posix.basename(url.pathname);
      if (fileName !== 'desktop-update-manifest.json') {
        return null;
      }
      const directory = path.posix.dirname(url.pathname);
      url.pathname = `${directory === '/' ? '' : directory}/desktop-update-history.json`;
      return url.toString();
    } catch {
      return null;
    }
  }

  function fail(
    code: DesktopAppUpdateErrorCodeV1,
    message: string,
    extra: Partial<DesktopAppUpdateStateV1> = {}
  ) {
    return updateState({
      status: 'failed',
      progress: null,
      errorCode: code,
      errorMessage: message,
      ...extra
    });
  }

  async function writeResponseBody(response: Response, targetFilePath: string, totalBytes: number | null) {
    const body = response.body;
    if (!body) {
      const buffer = Buffer.from(await response.arrayBuffer());
      await writeFile(targetFilePath, buffer);
      updateState({ progress: createProgress(buffer.byteLength, totalBytes) });
      return;
    }

    const reader = body.getReader();
    const stream = createWriteStream(targetFilePath, { flags: 'wx' });
    let receivedBytes = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }
        const chunk = Buffer.from(value);
        receivedBytes += chunk.byteLength;
        await new Promise<void>((resolve, reject) => {
          stream.write(chunk, (error) => (error ? reject(error) : resolve()));
        });
        updateState({ progress: createProgress(receivedBytes, totalBytes) });
      }
    } finally {
      await new Promise<void>((resolve, reject) => {
        stream.once('error', reject);
        stream.end(resolve);
      });
      reader.releaseLock();
    }
  }

  return {
    getState() {
      return state;
    },
    checkForUpdates,
    downloadUpdate,
    cancelDownload,
    openDownloadedUpdate,
    ignoreVersion
  };
}

function parseVersionParts(value: string) {
  return `${value}`
    .trim()
    .split(/[.-]/)
    .map((part) => Number.parseInt(part.replace(/\D+/g, '') || '0', 10))
    .filter((part) => Number.isFinite(part));
}

function normalizeRequiredString(value: unknown, fieldName: string) {
  const normalized = normalizeOptionalString(value);
  if (!normalized) {
    throw createUpdateError('invalid_manifest', `${fieldName} is required`);
  }
  return normalized;
}

function normalizeOptionalString(value: unknown) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function normalizeReleaseNotes(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .map((item) => normalizeOptionalString(item))
    .filter((item): item is string => Boolean(item));
}

function normalizeUpdateHistoryEntry(value: unknown): DesktopAppUpdateHistoryEntryV1 {
  if (!value || typeof value !== 'object') {
    throw createUpdateError('invalid_manifest', 'history entry must be an object');
  }
  const source = value as Record<string, unknown>;
  const packages = Array.isArray(source.packages)
    ? source.packages.map((item) => normalizePackage(item))
    : undefined;
  return {
    version: normalizeRequiredString(source.version, 'history.version'),
    publishedAt: normalizeRequiredString(source.publishedAt, 'history.publishedAt'),
    releaseNotes: normalizeReleaseNotes(source.releaseNotes),
    minSupportedVersion: normalizeOptionalString(source.minSupportedVersion),
    ...(packages ? { packages } : {})
  };
}

function normalizePackages(value: unknown) {
  if (!Array.isArray(value) || value.length === 0) {
    throw createUpdateError('invalid_manifest', 'packages must not be empty');
  }
  return value.map((item) => normalizePackage(item));
}

function normalizePackage(value: unknown): DesktopAppUpdatePackageV1 {
  if (!value || typeof value !== 'object') {
    throw createUpdateError('invalid_manifest', 'package must be an object');
  }
  const source = value as Record<string, unknown>;
  const platform = source.platform === 'darwin' || source.platform === 'win32' ? source.platform : null;
  const arch = source.arch === 'x64' || source.arch === 'arm64' ? source.arch : null;
  if (!platform || !arch) {
    throw createUpdateError('invalid_manifest', 'package platform or arch is invalid');
  }
  const normalized = {
    platform: platform as DesktopAppUpdatePlatformV1,
    arch: arch as DesktopAppUpdateArchV1,
    fileName: normalizeRequiredString(source.fileName, 'package.fileName'),
    downloadUrl: normalizeRequiredString(source.downloadUrl, 'package.downloadUrl'),
    sha256: normalizeRequiredString(source.sha256, 'package.sha256').toLowerCase(),
    size: Number(source.size)
  };
  validatePackage(normalized);
  return normalized;
}

function validatePackage(pkg: DesktopAppUpdatePackageV1) {
  if (!isHttpsUrl(pkg.downloadUrl)) {
    throw createUpdateError('insecure_download_url', 'package downloadUrl must use HTTPS');
  }
  if (!SHA256_PATTERN.test(pkg.sha256)) {
    throw createUpdateError('invalid_manifest', 'package sha256 is invalid');
  }
  if (!Number.isFinite(pkg.size) || pkg.size <= 0) {
    throw createUpdateError('invalid_manifest', 'package size is invalid');
  }
}

function isHttpsUrl(value: string) {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function createProgress(receivedBytes: number, totalBytes: number | null): DesktopAppUpdateProgressV1 {
  const normalizedTotal = totalBytes && totalBytes > 0 ? totalBytes : null;
  return {
    receivedBytes,
    totalBytes: normalizedTotal,
    percent: normalizedTotal ? Math.max(0, Math.min(100, (receivedBytes / normalizedTotal) * 100)) : null
  };
}

async function calculateSha256(filePath: string) {
  const hash = createHash('sha256');
  hash.update(await readFile(filePath));
  return hash.digest('hex');
}

function sanitizeFileName(value: string) {
  const normalized = path.basename(value).replace(/[^\w\u4e00-\u9fa5 .@()+-]/g, '_').trim();
  return normalized || 'update.pkg';
}

function sanitizePathSegment(value: string) {
  return value.replace(/[^\w.-]/g, '_') || 'unknown';
}

function createUpdateError(code: DesktopAppUpdateErrorCodeV1, message: string) {
  const error = new Error(message) as Error & { code: DesktopAppUpdateErrorCodeV1 };
  error.code = code;
  return error;
}

function resolveUpdateErrorCode(error: unknown, fallback: DesktopAppUpdateErrorCodeV1): DesktopAppUpdateErrorCodeV1 {
  const code = (error as { code?: DesktopAppUpdateErrorCodeV1 })?.code;
  return code ?? fallback;
}

function normalizeUpdateErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error ?? 'update_failed');
}
