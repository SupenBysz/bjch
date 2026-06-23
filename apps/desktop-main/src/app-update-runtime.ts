import { createHash, randomUUID } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, readFile, readdir, rename, rm, stat, statfs, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  DesktopAppUpdateArchV1,
  DesktopAppUpdateBetaPreferenceRequestV1,
  DesktopAppUpdateCheckRequestV1,
  DesktopAppUpdateErrorCodeV1,
  DesktopAppUpdateHistoryEntryV1,
  DesktopAppUpdateHistoryManifestV1,
  DesktopAppUpdateIncrementalPackageV1,
  DesktopAppUpdateManifestV1,
  DesktopAppUpdateDownloadSourceV1,
  DesktopAppUpdatePackageV1,
  DesktopAppUpdatePlatformV1,
  DesktopAppUpdateProgressV1,
  DesktopAppUpdateStateV1
} from '@kt4/contracts';

const APP_UPDATE_STATE_FILE = 'app-update-state.json';
const APP_UPDATE_DOWNLOAD_DIR = 'updates';
const DEFAULT_CHANNEL = 'stable';
const BETA_CHANNEL = 'beta';
const DEFAULT_AUTO_CHECK_INTERVAL_MS = 12 * 60 * 60 * 1000;
const UPDATE_HISTORY_PAGE_SIZE = 10;
const RELEASE_NOTES_MARKDOWN_MAX_LENGTH = 40_000;
const SHA256_PATTERN = /^[a-f0-9]{64}$/i;
const UPDATE_DOWNLOAD_CHUNK_CONCURRENCY = 8;
const UPDATE_DOWNLOAD_MULTIPART_MIN_BYTES = 1024 * 1024;
const UPDATE_DOWNLOAD_SAMPLE_CHUNK_BYTES = 1024 * 1024;
const UPDATE_DOWNLOAD_REGULAR_CHUNK_BYTES = 8 * 1024 * 1024;
const UPDATE_DOWNLOAD_CHALLENGE_AFTER_REGULAR_CHUNKS = 4;
const UPDATE_DOWNLOAD_CHUNK_RETRY_LIMIT = 3;
const UPDATE_DOWNLOAD_SOURCE_SWITCH_ADVANTAGE_RATIO = 1.3;
const UPDATE_DOWNLOAD_SOURCE_DEGRADE_RATIO = 0.55;
const UPDATE_DOWNLOAD_DISK_SPACE_BUFFER_BYTES = 128 * 1024 * 1024;
const UPDATE_DOWNLOAD_CACHE_RETENTION_MS = 14 * 24 * 60 * 60 * 1000;
const UPDATE_DOWNLOAD_CACHE_MIN_KEEP_PER_CHANNEL = 1;
const activeAppUpdateDownloadLocks = new Set<string>();

type FetchLike = typeof fetch;

export interface DesktopAppUpdateRuntimeOptions {
  currentVersion: string;
  platform?: NodeJS.Platform;
  arch?: NodeJS.Architecture;
  userDataPath: string;
  channel?: string;
  manifestUrl?: string | null;
  betaManifestUrl?: string | null;
  historyUrl?: string | null;
  autoCheckIntervalMs?: number;
  fetchImpl?: FetchLike;
  now?: () => Date;
  getAccessToken?: () => string | null | undefined;
  openPath: (filePath: string) => Promise<string>;
  onStateChanged?: (state: DesktopAppUpdateStateV1) => void;
}

interface PersistedUpdateState {
  ignoredVersion?: string | null;
  lastAutoCheckAt?: string | null;
  betaUpdatesEnabled?: boolean;
  ignoredVersionsByChannel?: Record<string, string | null | undefined>;
  lastAutoCheckAtByChannel?: Record<string, string | null | undefined>;
}

interface UpdateRangeCapability {
  supported: boolean;
  size: number | null;
  etag?: string | null;
  lastModified?: string | null;
  reason?: string;
}

interface UpdateDownloadSourceProbe {
  source: DesktopAppUpdateDownloadSourceV1;
  rangeCapability: UpdateRangeCapability;
  probeDurationMs?: number;
}

interface UpdateDownloadChunk {
  index: number;
  start: number;
  end: number;
  purpose?: 'sample' | 'regular' | 'challenge';
}

interface UpdateDownloadCacheMeta {
  schemaVersion: 1;
  version: string;
  channel: string;
  platform: NodeJS.Platform;
  arch: NodeJS.Architecture;
  fileName: string;
  sha256: string;
  size: number;
  downloadUrl: string;
  etag?: string | null;
  lastModified?: string | null;
  chunks: Array<UpdateDownloadChunk & { completed?: boolean; bytes?: number; sourceUrl?: string | null }>;
  updatedAt: string;
}

interface UpdateDownloadSourceRuntime {
  probe: UpdateDownloadSourceProbe;
  host: string;
  completedChunks: number;
  failedChunks: number;
  downloadedBytes: number;
  durationMs: number;
  lastBytesPerSecond: number;
  averageBytesPerSecond: number;
  cooldownFailures: number;
}

interface UpdateRangeChunkResult {
  sourceUrl: string;
  sourceHost: string;
  bytesDownloaded: number;
  durationMs: number;
  bytesPerSecond: number;
}

interface UpdateDownloadDiagnostics {
  strategy: 'adaptive_range' | 'single';
  rangeEnabled: boolean;
  chunkCount: number;
  primarySourceHost?: string | null;
  actualSourceHosts: string[];
  sourceMetrics: Array<{
    host: string;
    type: string;
    role: string;
    completedChunks: number;
    failedChunks: number;
    downloadedBytes: number;
    averageBytesPerSecond: number;
    lastBytesPerSecond: number;
  }>;
  switchCount: number;
  challengeCount: number;
  failureCount: number;
}

export interface DesktopAppUpdateRuntime {
  getState(): DesktopAppUpdateStateV1;
  checkForUpdates(request?: DesktopAppUpdateCheckRequestV1): Promise<DesktopAppUpdateStateV1>;
  downloadUpdate(): Promise<DesktopAppUpdateStateV1>;
  cancelDownload(): Promise<DesktopAppUpdateStateV1>;
  openDownloadedUpdate(): Promise<DesktopAppUpdateStateV1>;
  ignoreVersion(version?: string | null): Promise<DesktopAppUpdateStateV1>;
  setBetaUpdatesEnabled(request: DesktopAppUpdateBetaPreferenceRequestV1): Promise<DesktopAppUpdateStateV1>;
  loadMoreUpdateHistory(): Promise<DesktopAppUpdateStateV1>;
}

export function compareDesktopAppVersions(left: string, right: string) {
  const leftVersion = parseDesktopAppVersion(left);
  const rightVersion = parseDesktopAppVersion(right);
  const releaseComparison = compareNumericVersionParts(leftVersion.releaseParts, rightVersion.releaseParts);
  if (releaseComparison !== 0) {
    return releaseComparison;
  }
  return comparePrereleaseParts(leftVersion.prereleaseParts, rightVersion.prereleaseParts);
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

export function selectDesktopAppIncrementalUpdatePackage(
  pkg: DesktopAppUpdatePackageV1,
  currentVersion: string,
  targetVersion: string
): DesktopAppUpdateIncrementalPackageV1 | null {
  const normalizedCurrentVersion = normalizeVersionIdentity(currentVersion);
  const normalizedTargetVersion = normalizeVersionIdentity(targetVersion);
  if (!normalizedCurrentVersion || !normalizedTargetVersion) {
    return null;
  }
  return (pkg.incrementalPackages ?? [])
    .filter((item) => {
      if (normalizeVersionIdentity(item.fromVersion) !== normalizedCurrentVersion) {
        return false;
      }
      if (normalizeVersionIdentity(item.toVersion) !== normalizedTargetVersion) {
        return false;
      }
      if (item.minClientVersion && compareDesktopAppVersions(item.minClientVersion, currentVersion) > 0) {
        return false;
      }
      return item.size > 0 && item.size < pkg.size;
    })
    .sort((left, right) => left.size - right.size)[0] ?? null;
}

export function resolvePreferredDesktopAppUpdatePackageDownloadUrl(pkg: DesktopAppUpdatePackageV1) {
  const acceleratedSources = resolvePackageDownloadSources(pkg, 'accelerated');
  const githubSource = acceleratedSources.find((source) => source.type === 'github' && isStableGitHubReleaseAssetUrl(source.url));
  if (githubSource?.url) {
    return githubSource.url;
  }
  if (isStableGitHubReleaseAssetUrl(pkg.downloadUrl)) {
    return pkg.downloadUrl;
  }
  const firstAcceleratedSource = acceleratedSources.find((source) => source.url);
  if (firstAcceleratedSource?.url) {
    return firstAcceleratedSource.url;
  }
  const firstFallbackSource = resolvePackageDownloadSources(pkg, 'fallback').find((source) => source.url);
  return firstFallbackSource?.url ?? pkg.downloadUrl;
}

export async function cleanupAppUpdateDownloadCache(
  downloadRoot: string,
  options: {
    currentVersion: string;
    latestVersion?: string | null;
    now?: () => Date;
    retentionMs?: number;
  }
) {
  if (activeAppUpdateDownloadLocks.size > 0) {
    return {
      removed: 0,
      skipped: 'active_download'
    };
  }

  const nowMs = (options.now ?? (() => new Date()))().getTime();
  const retentionMs = Math.max(24 * 60 * 60 * 1000, options.retentionMs ?? UPDATE_DOWNLOAD_CACHE_RETENTION_MS);
  const protectedVersions = new Set(
    [options.currentVersion, options.latestVersion]
      .map((value) => normalizeVersionIdentity(value))
      .filter((value): value is string => Boolean(value))
  );
  let removed = 0;
  const channelEntries = await readdir(downloadRoot, { withFileTypes: true }).catch(() => []);

  for (const channelEntry of channelEntries) {
    if (!channelEntry.isDirectory()) {
      continue;
    }
    const channelDir = path.join(downloadRoot, channelEntry.name);
    const versionEntries = await readdir(channelDir, { withFileTypes: true }).catch(() => []);
    const versionDirs = (
      await Promise.all(
        versionEntries
          .filter((entry) => entry.isDirectory())
          .map(async (entry) => {
            const dirPath = path.join(channelDir, entry.name);
            const stats = await stat(dirPath).catch(() => null);
            return stats
              ? {
                  name: entry.name,
                  path: dirPath,
                  mtimeMs: stats.mtimeMs
                }
              : null;
          })
      )
    ).filter((entry): entry is { name: string; path: string; mtimeMs: number } => Boolean(entry));
    const newestVersionDirNames = new Set(
      [...versionDirs]
        .sort((left, right) => right.mtimeMs - left.mtimeMs)
        .slice(0, UPDATE_DOWNLOAD_CACHE_MIN_KEEP_PER_CHANNEL)
        .map((entry) => entry.name)
    );

    for (const versionDir of versionDirs) {
      const normalizedVersion = normalizeVersionIdentity(versionDir.name);
      if (
        (normalizedVersion && protectedVersions.has(normalizedVersion)) ||
        newestVersionDirNames.has(versionDir.name) ||
        nowMs - versionDir.mtimeMs < retentionMs
      ) {
        continue;
      }
      await rm(versionDir.path, { recursive: true, force: true }).catch(() => undefined);
      removed += 1;
    }
  }

  return {
    removed,
    skipped: null
  };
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
  const releaseNotes = normalizeReleaseNotes(source.releaseNotes, latestVersion);
  const releaseNotesMarkdown = normalizeReleaseNotesMarkdown(source.releaseNotesMarkdown, latestVersion);
  const releaseNotesFormat = normalizeReleaseNotesFormat(source.releaseNotesFormat, releaseNotesMarkdown);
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
    releaseNotesMarkdown,
    releaseNotesFormat,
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
    versions: uniqueVersions,
    total: normalizeOptionalInteger(source.total),
    limit: normalizeOptionalInteger(source.limit),
    offset: normalizeOptionalInteger(source.offset),
    hasMore: Boolean(source.hasMore)
  };
}

export function createDesktopAppUpdateRuntime(
  options: DesktopAppUpdateRuntimeOptions
): DesktopAppUpdateRuntime {
  const now = options.now ?? (() => new Date());
  const fetchImpl = options.fetchImpl ?? fetch;
  const configuredDefaultChannel = normalizeUpdateChannel(options.channel);
  const defaultChannel = configuredDefaultChannel === BETA_CHANNEL
    ? DEFAULT_CHANNEL
    : configuredDefaultChannel || DEFAULT_CHANNEL;
  const platform = options.platform ?? process.platform;
  const arch = options.arch ?? process.arch;
  const manifestUrl = options.manifestUrl?.trim() || null;
  const betaManifestUrl = options.betaManifestUrl?.trim() || null;
  const configuredHistoryUrl = options.historyUrl?.trim() || null;
  const autoCheckIntervalMs = Math.max(60_000, options.autoCheckIntervalMs ?? DEFAULT_AUTO_CHECK_INTERVAL_MS);
  const statePath = path.join(options.userDataPath, APP_UPDATE_STATE_FILE);
  const downloadRoot = path.join(options.userDataPath, APP_UPDATE_DOWNLOAD_DIR);
  let persisted: PersistedUpdateState = {};
  let selectedPackage: DesktopAppUpdatePackageV1 | null = null;
  let downloadedFilePath: string | null = null;
  let abortController: AbortController | null = null;
  let currentHistoryUrl: string | null = null;
  let state: DesktopAppUpdateStateV1 = createBaseState('idle');
  let persistedStateLoadPromise: Promise<void> | null = null;
  let lastDownloadDiagnostics: UpdateDownloadDiagnostics | null = null;

  void ensurePersistedStateLoaded().catch(() => undefined);
  void cleanupAppUpdateDownloadCache(downloadRoot, {
    currentVersion: options.currentVersion,
    now
  }).catch((error) => {
    console.warn('[app-update] cleanup download cache failed', {
      error: normalizeUpdateErrorMessage(error)
    });
  });

  function createBaseState(status: DesktopAppUpdateStateV1['status']): DesktopAppUpdateStateV1 {
    const channel = resolvePreferredUpdateChannel();
    return {
      status,
      currentVersion: options.currentVersion,
      platform,
      arch,
      channel,
      betaUpdatesEnabled: Boolean(persisted.betaUpdatesEnabled),
      manifestUrlConfigured: Boolean(resolveManifestUrlForChannel(channel)),
      updatedAt: now().toISOString(),
      releaseNotes: [],
      releaseNotesMarkdown: null,
      releaseNotesFormat: 'plain-list',
      updateHistory: [],
      updateHistoryLoadedAt: null,
      updateHistoryErrorMessage: null,
      updateHistoryTotal: 0,
      updateHistoryLimit: UPDATE_HISTORY_PAGE_SIZE,
      updateHistoryOffset: 0,
      updateHistoryHasMore: false,
      package: null,
      incrementalPackage: null,
      updateMode: 'full',
      ignoredVersion: resolveIgnoredVersionForChannel(channel)
    };
  }

  function updateState(next: Partial<DesktopAppUpdateStateV1>) {
    const nextChannel = normalizeUpdateChannel(next.channel) || state.channel || resolvePreferredUpdateChannel();
    state = {
      ...state,
      ...next,
      channel: nextChannel,
      betaUpdatesEnabled: Boolean(persisted.betaUpdatesEnabled),
      manifestUrlConfigured: Boolean(resolveManifestUrlForChannel(nextChannel)),
      updatedAt: now().toISOString(),
      ignoredVersion: resolveIgnoredVersionForChannel(nextChannel)
    };
    options.onStateChanged?.(state);
    return state;
  }

  function ensurePersistedStateLoaded() {
    if (!persistedStateLoadPromise) {
      persistedStateLoadPromise = loadPersistedState();
    }
    return persistedStateLoadPromise;
  }

  async function loadPersistedState() {
    try {
      const parsed = JSON.parse(await readFile(statePath, 'utf8')) as PersistedUpdateState;
      const ignoredVersionsByChannel = normalizeStringRecord(parsed.ignoredVersionsByChannel);
      const lastAutoCheckAtByChannel = normalizeStringRecord(parsed.lastAutoCheckAtByChannel);
      const legacyIgnoredVersion = normalizeOptionalString(parsed.ignoredVersion);
      const legacyLastAutoCheckAt = normalizeOptionalString(parsed.lastAutoCheckAt);
      if (legacyIgnoredVersion && !ignoredVersionsByChannel[DEFAULT_CHANNEL]) {
        ignoredVersionsByChannel[DEFAULT_CHANNEL] = legacyIgnoredVersion;
      }
      if (legacyLastAutoCheckAt && !lastAutoCheckAtByChannel[DEFAULT_CHANNEL]) {
        lastAutoCheckAtByChannel[DEFAULT_CHANNEL] = legacyLastAutoCheckAt;
      }
      persisted = {
        ignoredVersion: legacyIgnoredVersion,
        lastAutoCheckAt: legacyLastAutoCheckAt,
        betaUpdatesEnabled: parsed.betaUpdatesEnabled === true,
        ignoredVersionsByChannel,
        lastAutoCheckAtByChannel
      };
      updateState({});
    } catch {
      persisted = {};
    }
  }

  async function savePersistedState() {
    await mkdir(path.dirname(statePath), { recursive: true });
    const normalized: PersistedUpdateState = {
      betaUpdatesEnabled: Boolean(persisted.betaUpdatesEnabled),
      ignoredVersion: resolveIgnoredVersionForChannel(DEFAULT_CHANNEL),
      lastAutoCheckAt: resolveLastAutoCheckAtForChannel(DEFAULT_CHANNEL),
      ignoredVersionsByChannel: normalizeStringRecord(persisted.ignoredVersionsByChannel),
      lastAutoCheckAtByChannel: normalizeStringRecord(persisted.lastAutoCheckAtByChannel)
    };
    await writeFile(statePath, `${JSON.stringify(normalized, null, 2)}\n`, 'utf8');
  }

  function shouldSkipAutoCheck(channel: string) {
    const lastAutoCheckAt = resolveLastAutoCheckAtForChannel(channel);
    if (!lastAutoCheckAt) {
      return false;
    }
    const checkedAt = new Date(lastAutoCheckAt).getTime();
    if (!Number.isFinite(checkedAt)) {
      return false;
    }
    return now().getTime() - checkedAt < autoCheckIntervalMs;
  }

  function resolvePreferredUpdateChannel() {
    return persisted.betaUpdatesEnabled ? BETA_CHANNEL : defaultChannel;
  }

  function resolveIgnoredVersionForChannel(channel: string) {
    const normalizedChannel = normalizeUpdateChannel(channel) || DEFAULT_CHANNEL;
    return normalizeOptionalString(persisted.ignoredVersionsByChannel?.[normalizedChannel]) ??
      (normalizedChannel === DEFAULT_CHANNEL ? normalizeOptionalString(persisted.ignoredVersion) : null);
  }

  function resolveLastAutoCheckAtForChannel(channel: string) {
    const normalizedChannel = normalizeUpdateChannel(channel) || DEFAULT_CHANNEL;
    return normalizeOptionalString(persisted.lastAutoCheckAtByChannel?.[normalizedChannel]) ??
      (normalizedChannel === DEFAULT_CHANNEL ? normalizeOptionalString(persisted.lastAutoCheckAt) : null);
  }

  function setLastAutoCheckAtForChannel(channel: string, checkedAt: string) {
    const normalizedChannel = normalizeUpdateChannel(channel) || DEFAULT_CHANNEL;
    persisted.lastAutoCheckAtByChannel = {
      ...normalizeStringRecord(persisted.lastAutoCheckAtByChannel),
      [normalizedChannel]: checkedAt
    };
    if (normalizedChannel === DEFAULT_CHANNEL) {
      persisted.lastAutoCheckAt = checkedAt;
    }
  }

  function setIgnoredVersionForChannel(channel: string, version: string | null) {
    const normalizedChannel = normalizeUpdateChannel(channel) || DEFAULT_CHANNEL;
    persisted.ignoredVersionsByChannel = {
      ...normalizeStringRecord(persisted.ignoredVersionsByChannel),
      [normalizedChannel]: version
    };
    if (normalizedChannel === DEFAULT_CHANNEL) {
      persisted.ignoredVersion = version;
    }
  }

  function resolveManifestUrlForChannel(channel: string) {
    const normalizedChannel = normalizeUpdateChannel(channel) || DEFAULT_CHANNEL;
    if (normalizedChannel === BETA_CHANNEL) {
      return betaManifestUrl || deriveManifestUrlForChannel(
        manifestUrl,
        BETA_CHANNEL,
        configuredDefaultChannel || defaultChannel
      ) || manifestUrl;
    }
    return deriveManifestUrlForChannel(
      manifestUrl,
      normalizedChannel,
      configuredDefaultChannel || defaultChannel
    ) || manifestUrl;
  }

  function buildUpdateCheckAttempts() {
    const preferredChannel = resolvePreferredUpdateChannel();
    const attempts = [
      {
        channel: preferredChannel,
        manifestUrl: resolveManifestUrlForChannel(preferredChannel)
      }
    ];
    if (preferredChannel === BETA_CHANNEL) {
      attempts.push({
        channel: defaultChannel,
        manifestUrl: resolveManifestUrlForChannel(defaultChannel)
      });
    }
    return attempts.filter((attempt, index, all) => (
      attempt.channel &&
      all.findIndex((item) => item.channel === attempt.channel) === index
    ));
  }

  async function checkForUpdates(request: DesktopAppUpdateCheckRequestV1 = {}) {
    const manual = Boolean(request.manual);
    await ensurePersistedStateLoaded();
    const preferredChannel = resolvePreferredUpdateChannel();
    if (!manual && shouldSkipAutoCheck(preferredChannel)) {
      return state;
    }

    const attempts = buildUpdateCheckAttempts();
    if (!attempts.some((attempt) => attempt.manifestUrl)) {
      if (!manual) {
        return updateState({
          status: 'idle',
          channel: preferredChannel,
          manifestUrlConfigured: false,
          errorCode: null,
          errorMessage: null
        });
      }
      return fail('update_service_not_configured', 'Update service is not configured.');
    }

    updateState({
      status: 'checking',
      channel: preferredChannel,
      manifestUrlConfigured: true,
      errorCode: null,
      errorMessage: null,
      progress: null
    });

    let lastError: unknown = null;
    for (const attempt of attempts) {
      try {
        const result = await checkChannelForUpdates(attempt.channel, attempt.manifestUrl, manual);
        if (result.status === 'available') {
          return result;
        }
        if (attempt.channel !== BETA_CHANNEL) {
          return result;
        }
        lastError = null;
      } catch (error) {
        lastError = error;
        if (attempt.channel !== BETA_CHANNEL) {
          const code = resolveUpdateErrorCode(error, 'network_failed');
          return fail(code, normalizeUpdateErrorMessage(error), { channel: attempt.channel });
        }
      }
    }

    if (lastError) {
      const code = resolveUpdateErrorCode(lastError, 'network_failed');
      return fail(code, normalizeUpdateErrorMessage(lastError), { channel: preferredChannel });
    }

    return updateState({
      status: 'not_available',
      channel: preferredChannel,
      progress: null,
      errorCode: null,
      errorMessage: null
    });
  }

  async function checkChannelForUpdates(channel: string, channelManifestUrl: string | null, manual: boolean) {
    const normalizedChannel = normalizeUpdateChannel(channel) || DEFAULT_CHANNEL;
    if (!channelManifestUrl) {
      throw createUpdateError('update_service_not_configured', 'Update service is not configured.');
    }
    if (!isHttpsUrl(channelManifestUrl)) {
      throw createUpdateError('insecure_download_url', 'Update manifest must use HTTPS.');
    }

    const response = await fetchImpl(channelManifestUrl, {
      method: 'GET',
      headers: buildUpdateRequestHeaders()
    });
    if (!response.ok) {
      throw createUpdateError('network_failed', `manifest request failed: ${response.status}`);
    }
    const manifest = normalizeDesktopAppUpdateManifest(await response.json());
    const checkedAt = now().toISOString();
    void cleanupAppUpdateDownloadCache(downloadRoot, {
      currentVersion: options.currentVersion,
      latestVersion: manifest.latestVersion,
      now
    }).catch((error) => {
      console.warn('[app-update] cleanup download cache failed', {
        channel: normalizedChannel,
        latestVersion: manifest.latestVersion,
        error: normalizeUpdateErrorMessage(error)
      });
    });
    if (!manual) {
      setLastAutoCheckAtForChannel(normalizedChannel, checkedAt);
      await savePersistedState();
    }
    const manifestChannel = normalizeUpdateChannel(manifest.channel) || normalizedChannel;
    const historyState = await loadUpdateHistory(manifest, checkedAt, channelManifestUrl);

    if (compareDesktopAppVersions(manifest.latestVersion, options.currentVersion) <= 0) {
      selectedPackage = null;
      downloadedFilePath = null;
      return updateState({
        status: 'not_available',
        channel: manifestChannel,
        checkedAt,
        latestVersion: manifest.latestVersion,
        publishedAt: manifest.publishedAt,
        releaseNotes: manifest.releaseNotes,
        releaseNotesMarkdown: manifest.releaseNotesMarkdown ?? null,
        releaseNotesFormat: manifest.releaseNotesFormat ?? 'plain-list',
        ...historyState,
        minSupportedVersion: manifest.minSupportedVersion ?? null,
        package: null,
        incrementalPackage: null,
        updateMode: 'full',
        progress: null,
        errorCode: null,
        errorMessage: null
      });
    }

    const matchedPackage = selectDesktopAppUpdatePackage(manifest, platform, arch);
    if (!matchedPackage) {
      selectedPackage = null;
      downloadedFilePath = null;
      if (manual && normalizedChannel !== BETA_CHANNEL) {
        throw createUpdateError('no_matching_package', 'No update package matches this device.');
      }
      return updateState({
        status: 'not_available',
        channel: manifestChannel,
        checkedAt,
        latestVersion: manifest.latestVersion,
        publishedAt: manifest.publishedAt,
        releaseNotes: manifest.releaseNotes,
        releaseNotesMarkdown: manifest.releaseNotesMarkdown ?? null,
        releaseNotesFormat: manifest.releaseNotesFormat ?? 'plain-list',
        ...historyState,
        minSupportedVersion: manifest.minSupportedVersion ?? null,
        package: null,
        incrementalPackage: null,
        updateMode: 'full',
        progress: null,
        errorCode: null,
        errorMessage: null
      });
    }

    validatePackage(matchedPackage);
    const matchedIncrementalPackage = selectDesktopAppIncrementalUpdatePackage(
      matchedPackage,
      options.currentVersion,
      manifest.latestVersion
    );
    selectedPackage = matchedPackage;
    downloadedFilePath = null;
    return updateState({
      status:
        !manual && resolveIgnoredVersionForChannel(manifestChannel) === manifest.latestVersion
          ? 'not_available'
          : 'available',
      channel: manifestChannel,
      checkedAt,
      latestVersion: manifest.latestVersion,
      publishedAt: manifest.publishedAt,
      releaseNotes: manifest.releaseNotes,
      releaseNotesMarkdown: manifest.releaseNotesMarkdown ?? null,
      releaseNotesFormat: manifest.releaseNotesFormat ?? 'plain-list',
      ...historyState,
      minSupportedVersion: manifest.minSupportedVersion ?? null,
      package: matchedPackage,
      incrementalPackage: matchedIncrementalPackage,
      // The current installer path still applies full pkg/msi installers. Keep
      // updateMode as the actually executable mode until the patch applier lands.
      updateMode: 'full',
      progress: null,
      errorCode: null,
      errorMessage: null
    });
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

    const initialPackage = selectedPackage;
    validatePackage(initialPackage);
    abortController = new AbortController();
    const packageVersion = state.latestVersion ?? options.currentVersion;
    const downloadChannel = state.channel || DEFAULT_CHANNEL;
    const targetDir = path.join(downloadRoot, sanitizePathSegment(downloadChannel), sanitizePathSegment(packageVersion));
    const targetFilePath = path.join(targetDir, sanitizeFileName(initialPackage.fileName));
    const lockKey = buildUpdateDownloadLockKey(initialPackage, downloadChannel, packageVersion);
    if (activeAppUpdateDownloadLocks.has(lockKey)) {
      return state;
    }
    activeAppUpdateDownloadLocks.add(lockKey);
    await mkdir(targetDir, { recursive: true });
    const downloadSessionId = buildDesktopReleaseDownloadSessionId(initialPackage, downloadChannel, packageVersion);
    const downloadStartedAt = now().getTime();
    let activePackage = initialPackage;
    let totalBytes = activePackage.size;
    lastDownloadDiagnostics = null;

    try {
      updateState({
        status: 'downloading',
        progress: createProgress(0, initialPackage.size),
        errorCode: null,
        errorMessage: null
      });
      await reportDesktopReleaseDownloadEvent('started', {
        packageInfo: activePackage,
        version: packageVersion,
        channel: downloadChannel,
        downloadSessionId,
        bytesDownloaded: 0,
        durationMs: 0,
        diagnostics: null
      });
      try {
        totalBytes = await downloadPackageToFile(activePackage, packageVersion, targetDir, targetFilePath, abortController.signal);
      } catch (error) {
        if (!isRefreshableDownloadUrlError(error)) {
          throw error;
        }
        const refreshedPackage = await refreshSelectedPackageForDownload(activePackage);
        activePackage = refreshedPackage;
        selectedPackage = refreshedPackage;
        updateState({ package: refreshedPackage });
        totalBytes = await downloadPackageToFile(refreshedPackage, packageVersion, targetDir, targetFilePath, abortController.signal);
      }

      updateState({
        status: 'verifying',
        progress: createProgress(totalBytes, totalBytes)
      });
      const digest = await calculateSha256(targetFilePath);
      if (digest.toLowerCase() !== activePackage.sha256.toLowerCase()) {
        await reportDesktopReleaseDownloadEvent('failed', {
          packageInfo: activePackage,
          version: packageVersion,
          channel: downloadChannel,
          downloadSessionId,
          bytesDownloaded: totalBytes,
          durationMs: now().getTime() - downloadStartedAt,
          errorCode: 'checksum_failed',
          diagnostics: lastDownloadDiagnostics
        });
        await rm(targetFilePath, { force: true }).catch(() => undefined);
        downloadedFilePath = null;
        return fail('checksum_failed', 'Downloaded update failed integrity verification.');
      }
      const downloadedStats = await stat(targetFilePath);
      if (downloadedStats.size !== activePackage.size) {
        await reportDesktopReleaseDownloadEvent('failed', {
          packageInfo: activePackage,
          version: packageVersion,
          channel: downloadChannel,
          downloadSessionId,
          bytesDownloaded: downloadedStats.size,
          durationMs: now().getTime() - downloadStartedAt,
          errorCode: 'checksum_failed',
          diagnostics: lastDownloadDiagnostics
        });
        await rm(targetFilePath, { force: true }).catch(() => undefined);
        downloadedFilePath = null;
        return fail('checksum_failed', 'Downloaded update size does not match manifest.');
      }

      await reportDesktopReleaseDownloadEvent('completed', {
        packageInfo: activePackage,
        version: packageVersion,
        channel: downloadChannel,
        downloadSessionId,
        bytesDownloaded: downloadedStats.size,
        durationMs: now().getTime() - downloadStartedAt,
        diagnostics: lastDownloadDiagnostics
      });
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
        await reportDesktopReleaseDownloadEvent('cancelled', {
          packageInfo: activePackage,
          version: packageVersion,
          channel: downloadChannel,
          downloadSessionId,
          bytesDownloaded: 0,
          durationMs: now().getTime() - downloadStartedAt,
          errorCode: 'download_cancelled',
          diagnostics: lastDownloadDiagnostics
        });
        return fail('download_cancelled', 'Download was cancelled.');
      }
      const code = resolveUpdateErrorCode(error, 'download_failed');
      await reportDesktopReleaseDownloadEvent('failed', {
        packageInfo: activePackage,
        version: packageVersion,
        channel: downloadChannel,
        downloadSessionId,
        bytesDownloaded: 0,
        durationMs: now().getTime() - downloadStartedAt,
        errorCode: code,
        diagnostics: lastDownloadDiagnostics
      });
      return fail(code, normalizeUpdateErrorMessage(error));
    } finally {
      abortController = null;
      activeAppUpdateDownloadLocks.delete(lockKey);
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
    setIgnoredVersionForChannel(state.channel || resolvePreferredUpdateChannel(), normalizeOptionalString(version) ?? state.latestVersion ?? null);
    await savePersistedState();
    return updateState({
      status: state.status === 'available' ? 'not_available' : state.status,
      errorCode: null,
      errorMessage: null
    });
  }

  async function setBetaUpdatesEnabled(request: DesktopAppUpdateBetaPreferenceRequestV1) {
    await ensurePersistedStateLoaded();
    persisted.betaUpdatesEnabled = Boolean(request.enabled);
    selectedPackage = null;
    downloadedFilePath = null;
    await savePersistedState();
    return updateState({
      status: 'idle',
      channel: resolvePreferredUpdateChannel(),
      checkedAt: null,
      latestVersion: null,
      publishedAt: null,
      releaseNotes: [],
      releaseNotesMarkdown: null,
      releaseNotesFormat: 'plain-list',
      updateHistory: [],
      updateHistoryLoadedAt: null,
      updateHistoryErrorMessage: null,
      updateHistoryTotal: 0,
      updateHistoryLimit: UPDATE_HISTORY_PAGE_SIZE,
      updateHistoryOffset: 0,
      updateHistoryHasMore: false,
      minSupportedVersion: null,
      package: null,
      incrementalPackage: null,
      updateMode: 'full',
      progress: null,
      errorCode: null,
      errorMessage: null
    });
  }

  async function loadUpdateHistory(manifest: DesktopAppUpdateManifestV1, checkedAt: string, sourceManifestUrl?: string | null): Promise<Pick<
    DesktopAppUpdateStateV1,
    'updateHistory' | 'updateHistoryLoadedAt' | 'updateHistoryErrorMessage' | 'updateHistoryTotal' | 'updateHistoryLimit' | 'updateHistoryOffset' | 'updateHistoryHasMore'
  >> {
    const historyUrl = resolveHistoryUrl(manifest, sourceManifestUrl);
    currentHistoryUrl = historyUrl;
    if (!historyUrl) {
      return {
        updateHistory: [],
        updateHistoryLoadedAt: checkedAt,
        updateHistoryErrorMessage: null,
        updateHistoryTotal: 0,
        updateHistoryLimit: UPDATE_HISTORY_PAGE_SIZE,
        updateHistoryOffset: 0,
        updateHistoryHasMore: false
      };
    }
    if (!isHttpsUrl(historyUrl)) {
      return {
        updateHistory: [],
        updateHistoryLoadedAt: checkedAt,
        updateHistoryErrorMessage: 'Update history URL must use HTTPS.',
        updateHistoryTotal: 0,
        updateHistoryLimit: UPDATE_HISTORY_PAGE_SIZE,
        updateHistoryOffset: 0,
        updateHistoryHasMore: false
      };
    }

    try {
      const history = await fetchUpdateHistoryPage(historyUrl, UPDATE_HISTORY_PAGE_SIZE, 0);
      return {
        updateHistory: history.versions,
        updateHistoryLoadedAt: checkedAt,
        updateHistoryErrorMessage: null,
        updateHistoryTotal: history.total ?? history.versions.length,
        updateHistoryLimit: history.limit ?? UPDATE_HISTORY_PAGE_SIZE,
        updateHistoryOffset: history.offset ?? 0,
        updateHistoryHasMore: Boolean(history.hasMore)
      };
    } catch (error) {
      return {
        updateHistory: [],
        updateHistoryLoadedAt: checkedAt,
        updateHistoryErrorMessage: normalizeUpdateErrorMessage(error),
        updateHistoryTotal: 0,
        updateHistoryLimit: UPDATE_HISTORY_PAGE_SIZE,
        updateHistoryOffset: 0,
        updateHistoryHasMore: false
      };
    }
  }

  async function loadMoreUpdateHistory() {
    if (!currentHistoryUrl || !state.updateHistoryHasMore) {
      return state;
    }
    const currentItems = state.updateHistory ?? [];
    const nextLimit = state.updateHistoryLimit && state.updateHistoryLimit > 0
      ? state.updateHistoryLimit
      : UPDATE_HISTORY_PAGE_SIZE;
    const nextOffset = (state.updateHistoryOffset ?? 0) + currentItems.length;
    try {
      const history = await fetchUpdateHistoryPage(currentHistoryUrl, nextLimit, nextOffset);
      return updateState({
        updateHistory: mergeUpdateHistoryEntries(currentItems, history.versions),
        updateHistoryLoadedAt: now().toISOString(),
        updateHistoryErrorMessage: null,
        updateHistoryTotal: history.total ?? state.updateHistoryTotal ?? currentItems.length,
        updateHistoryLimit: history.limit ?? nextLimit,
        updateHistoryOffset: history.offset ?? nextOffset,
        updateHistoryHasMore: Boolean(history.hasMore)
      });
    } catch (error) {
      return updateState({
        updateHistoryErrorMessage: normalizeUpdateErrorMessage(error),
        updateHistoryHasMore: false
      });
    }
  }

  async function fetchUpdateHistoryPage(historyUrl: string, limit: number, offset: number) {
    const response = await fetchImpl(withHistoryPageParams(historyUrl, limit, offset), {
      method: 'GET',
      headers: buildUpdateRequestHeaders()
    });
    if (!response.ok) {
      throw createUpdateError('network_failed', `history request failed: ${response.status}`);
    }
    return normalizeDesktopAppUpdateHistoryManifest(await response.json());
  }

  function resolveHistoryUrl(manifest: DesktopAppUpdateManifestV1, sourceManifestUrl?: string | null) {
    const explicitUrl = manifest.historyUrl ?? configuredHistoryUrl;
    if (explicitUrl) {
      return explicitUrl;
    }
    const baseManifestUrl = sourceManifestUrl || manifestUrl;
    if (!baseManifestUrl) {
      return null;
    }

    try {
      const url = new URL(baseManifestUrl);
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

  function buildUpdateRequestHeaders() {
    const headers: Record<string, string> = { accept: 'application/json' };
    const accessToken = options.getAccessToken?.()?.trim();
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
      headers['Cache-Control'] = 'no-cache';
    }
    return headers;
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

  async function refreshSelectedPackageForDownload(currentPackage: DesktopAppUpdatePackageV1) {
    const channel = state.channel || resolvePreferredUpdateChannel();
    const channelManifestUrl = resolveManifestUrlForChannel(channel);
    if (!channelManifestUrl) {
      throw createUpdateError('update_service_not_configured', 'Update service is not configured.');
    }
    const response = await fetchImpl(channelManifestUrl, {
      method: 'GET',
      headers: buildUpdateRequestHeaders()
    });
    if (!response.ok) {
      throw createUpdateError('network_failed', `manifest refresh failed: ${response.status}`);
    }
    const manifest = normalizeDesktopAppUpdateManifest(await response.json());
    const refreshedPackage = selectDesktopAppUpdatePackage(manifest, platform, arch);
    if (!refreshedPackage) {
      throw createUpdateError('no_matching_package', 'No update package matches this device.');
    }
    validatePackage(refreshedPackage);
    if (
      refreshedPackage.fileName !== currentPackage.fileName ||
      refreshedPackage.sha256.toLowerCase() !== currentPackage.sha256.toLowerCase() ||
      refreshedPackage.size !== currentPackage.size
    ) {
      throw createUpdateError('download_failed', 'Refreshed update package identity does not match current download.');
    }
    return refreshedPackage;
  }

  async function downloadPackageToFile(
    packageInfo: DesktopAppUpdatePackageV1,
    version: string,
    targetDir: string,
    targetFilePath: string,
    signal: AbortSignal
  ) {
    const existingDigest = await calculateSha256(targetFilePath).catch(() => null);
    if (existingDigest?.toLowerCase() === packageInfo.sha256.toLowerCase()) {
      const existingStats = await stat(targetFilePath);
      if (existingStats.size === packageInfo.size) {
        updateState({ progress: createProgress(packageInfo.size, packageInfo.size) });
        return packageInfo.size;
      }
    }
    await rm(targetFilePath, { force: true }).catch(() => undefined);
    await ensureDownloadDiskSpace(targetDir, packageInfo.size);

    const acceleratedSources = resolvePackageDownloadSources(packageInfo, 'accelerated');
    const acceleratedProbes = await probePackageDownloadSources(packageInfo, acceleratedSources, signal);
    if (acceleratedProbes.length > 0) {
      const rangeProbes = acceleratedProbes.filter((item) => item.rangeCapability.supported);
      if (rangeProbes.length > 0 && packageInfo.size >= UPDATE_DOWNLOAD_MULTIPART_MIN_BYTES) {
        try {
          return await downloadPackageWithRangeParts(packageInfo, version, targetDir, targetFilePath, rangeProbes, signal);
        } catch (error) {
          if ((error as { name?: string })?.name === 'AbortError' || isRefreshableDownloadUrlError(error)) {
            throw error;
          }
        }
      }
      try {
        return await downloadPackageSingleConnectionWithSources(packageInfo, targetFilePath, acceleratedProbes, signal);
      } catch (error) {
        if ((error as { name?: string })?.name === 'AbortError' || isRefreshableDownloadUrlError(error)) {
          throw error;
        }
      }
    }

    const fallbackSources = resolvePackageDownloadSources(packageInfo, 'fallback');
    const fallbackProbes = await probePackageDownloadSources(packageInfo, fallbackSources, signal);
    if (fallbackProbes.length > 0) {
      const rangeProbes = fallbackProbes.filter((item) => item.rangeCapability.supported);
      if (rangeProbes.length > 0 && packageInfo.size >= UPDATE_DOWNLOAD_MULTIPART_MIN_BYTES) {
        return downloadPackageWithRangeParts(packageInfo, version, targetDir, targetFilePath, rangeProbes, signal);
      }
      return downloadPackageSingleConnectionWithSources(packageInfo, targetFilePath, fallbackProbes, signal);
    }

    throw createUpdateError('download_failed', 'No available update download source.');
  }

  async function downloadPackageSingleConnectionWithSources(
    packageInfo: DesktopAppUpdatePackageV1,
    targetFilePath: string,
    sourceProbes: UpdateDownloadSourceProbe[],
    signal: AbortSignal
  ) {
    let lastError: unknown = null;
    const orderedProbes = [...sourceProbes].sort((left, right) => (left.probeDurationMs ?? Number.MAX_SAFE_INTEGER) - (right.probeDurationMs ?? Number.MAX_SAFE_INTEGER));
    for (const probe of orderedProbes) {
      try {
        const totalBytes = await downloadPackageSingleConnection(packageInfo, targetFilePath, probe.source.url, signal);
        lastDownloadDiagnostics = {
          strategy: 'single',
          rangeEnabled: false,
          chunkCount: 1,
          primarySourceHost: getDownloadSourceHost(probe.source.url),
          actualSourceHosts: [getDownloadSourceHost(probe.source.url)],
          sourceMetrics: [{
            host: getDownloadSourceHost(probe.source.url),
            type: probe.source.type || 'other',
            role: probe.source.role,
            completedChunks: 1,
            failedChunks: 0,
            downloadedBytes: totalBytes,
            averageBytesPerSecond: 0,
            lastBytesPerSecond: 0
          }],
          switchCount: 0,
          challengeCount: 0,
          failureCount: 0
        };
        return totalBytes;
      } catch (error) {
        if ((error as { name?: string })?.name === 'AbortError') {
          throw error;
        }
        if (isRefreshableDownloadUrlError(error) && sourceProbes.length <= 1) {
          throw error;
        }
        lastError = error;
      }
    }
    throw lastError ?? createUpdateError('download_failed', 'download request failed');
  }

  async function downloadPackageSingleConnection(
    packageInfo: DesktopAppUpdatePackageV1,
    targetFilePath: string,
    downloadUrl: string,
    signal: AbortSignal
  ) {
    const temporaryPath = `${targetFilePath}.download`;
    await rm(temporaryPath, { force: true }).catch(() => undefined);
    try {
      const response = await fetchImpl(downloadUrl, {
        method: 'GET',
        headers: buildUpdateDownloadHeaders(),
        signal
      });
      if (!response.ok) {
        throw createDownloadHttpError(response.status, `download request failed: ${response.status}`);
      }
      const contentLength = Number.parseInt(response.headers.get('content-length') ?? '', 10);
      const totalBytes = Number.isFinite(contentLength) && contentLength > 0 ? contentLength : packageInfo.size;
      if (totalBytes !== packageInfo.size) {
        throw createUpdateError('download_failed', 'Download package size does not match manifest.');
      }
      await writeResponseBody(response, temporaryPath, totalBytes);
      await assertFileSize(temporaryPath, packageInfo.size);
      await rm(targetFilePath, { force: true }).catch(() => undefined);
      await rename(temporaryPath, targetFilePath);
      return totalBytes;
    } catch (error) {
      await rm(temporaryPath, { force: true }).catch(() => undefined);
      throw error;
    }
  }

  async function downloadPackageWithRangeParts(
    packageInfo: DesktopAppUpdatePackageV1,
    version: string,
    targetDir: string,
    targetFilePath: string,
    sourceProbes: UpdateDownloadSourceProbe[],
    signal: AbortSignal
  ) {
    const rangeCapability = sourceProbes[0]?.rangeCapability;
    if (!rangeCapability) {
      throw createUpdateError('download_failed', 'No range-capable update download source.');
    }
    const chunks = buildUpdateDownloadChunks(packageInfo.size, sourceProbes.length);
    const cacheDir = path.join(targetDir, `.parts-${buildUpdateDownloadCacheKey(packageInfo, state.channel || DEFAULT_CHANNEL, version)}`);
    const metaPath = path.join(cacheDir, 'download-meta.json');
    const channel = state.channel || DEFAULT_CHANNEL;
    await prepareRangeDownloadCache(cacheDir, metaPath, packageInfo, version, channel, chunks, rangeCapability);

    const chunkBytes = new Map<number, number>();
    const chunkSourceUrls = new Map<number, string>();
    const pendingChunks: UpdateDownloadChunk[] = [];
    for (const chunk of chunks) {
      const expectedBytes = chunk.end - chunk.start + 1;
      const partPath = resolveChunkPartPath(cacheDir, chunk.index);
      const existingBytes = await stat(partPath).then((item) => item.size).catch(() => 0);
      if (existingBytes === expectedBytes) {
        chunkBytes.set(chunk.index, expectedBytes);
        continue;
      }
      if (existingBytes > expectedBytes) {
        await rm(partPath, { force: true }).catch(() => undefined);
        chunkBytes.set(chunk.index, 0);
      } else {
        chunkBytes.set(chunk.index, existingBytes);
      }
      pendingChunks.push(chunk);
    }
    reportMultipartDownloadProgress(packageInfo.size, chunkBytes);
    if (pendingChunks.length === 0) {
      await assembleRangeParts(cacheDir, chunks, targetFilePath, packageInfo.size);
      lastDownloadDiagnostics = buildRangeDownloadDiagnostics({
        sourceStates: sourceProbes.map((probe) => createDownloadSourceRuntime(probe)),
        primarySource: null,
        actualSourceHosts: new Set(),
        chunkCount: chunks.length,
        switchCount: 0,
        challengeCount: 0,
        failureCount: 0
      });
      return packageInfo.size;
    }

    const sourceStates = sourceProbes.map((probe) => createDownloadSourceRuntime(probe));
    const actualSourceHosts = new Set<string>();
    const chunkAttempts = new Map<number, number>();
    let primarySource: UpdateDownloadSourceRuntime | null = null;
    let challengeInFlight = false;
    let challengeRequested = false;
    let switchCount = 0;
    let challengeCount = 0;
    let failureCount = 0;

    const takePendingChunk = (predicate?: (chunk: UpdateDownloadChunk) => boolean) => {
      const index = predicate ? pendingChunks.findIndex(predicate) : 0;
      if (index < 0) {
        return null;
      }
      const [chunk] = pendingChunks.splice(index, 1);
      return chunk ?? null;
    };
    const requeuePendingChunk = (chunk: UpdateDownloadChunk) => {
      if (!pendingChunks.some((item) => item.index === chunk.index)) {
        pendingChunks.unshift(chunk);
      }
    };
    const recordSuccessfulChunk = (
      source: UpdateDownloadSourceRuntime,
      result: UpdateRangeChunkResult
    ) => {
      const previousAverage = source.averageBytesPerSecond;
      source.completedChunks += 1;
      source.downloadedBytes += result.bytesDownloaded;
      source.durationMs += result.durationMs;
      source.lastBytesPerSecond = result.bytesPerSecond;
      source.averageBytesPerSecond = source.durationMs > 0
        ? (source.downloadedBytes / source.durationMs) * 1000
        : result.bytesPerSecond;
      source.cooldownFailures = 0;
      actualSourceHosts.add(result.sourceHost);
      return previousAverage > 0 && result.bytesPerSecond < previousAverage * UPDATE_DOWNLOAD_SOURCE_DEGRADE_RATIO;
    };
    const recordFailedChunk = (source: UpdateDownloadSourceRuntime) => {
      source.failedChunks += 1;
      source.cooldownFailures += 1;
      failureCount += 1;
    };
    const pickBestSource = (exclude?: UpdateDownloadSourceRuntime | null) => {
      return [...sourceStates]
        .filter((source) => source !== exclude)
        .sort((left, right) => getDownloadSourceScore(right) - getDownloadSourceScore(left))[0] ?? null;
    };
    const selectPrimarySource = () => {
      primarySource = pickBestSource(null);
      return primarySource;
    };
    const maybeSwitchPrimary = (candidate: UpdateDownloadSourceRuntime) => {
      if (!primarySource || candidate === primarySource) {
        primarySource = candidate;
        return;
      }
      const currentScore = getDownloadSourceScore(primarySource);
      const candidateScore = getDownloadSourceScore(candidate);
      if (candidateScore > 0 && (currentScore <= 0 || candidateScore >= currentScore * UPDATE_DOWNLOAD_SOURCE_SWITCH_ADVANTAGE_RATIO)) {
        primarySource = candidate;
        switchCount += 1;
      }
    };

    const initialSampleTasks = sourceStates.map(async (source) => {
      const chunk = takePendingChunk((item) => isSampleSizedDownloadChunk(item)) ?? takePendingChunk();
      if (!chunk) {
        return;
      }
      try {
        const result = await downloadRangeChunk(packageInfo, cacheDir, chunk, chunkBytes, source.probe.source.url, signal);
        chunkSourceUrls.set(chunk.index, source.probe.source.url);
        recordSuccessfulChunk(source, result);
      } catch (error) {
        if ((error as { name?: string })?.name === 'AbortError') {
          throw error;
        }
        if (isRefreshableDownloadUrlError(error) && sourceStates.length <= 1) {
          throw error;
        }
        recordFailedChunk(source);
        requeuePendingChunk(chunk);
      }
    });
    await Promise.all(initialSampleTasks);
    if (!sourceStates.some((source) => source.completedChunks > 0)) {
      throw createUpdateError('download_failed', 'No update download source passed the initial range speed probe.');
    }
    selectPrimarySource();

    const workerCount = Math.min(UPDATE_DOWNLOAD_CHUNK_CONCURRENCY, Math.max(1, pendingChunks.length));
    await Promise.all(Array.from({ length: workerCount }, async () => {
      while (pendingChunks.length > 0) {
        let assignedChallenge = false;
        let source = primarySource ?? selectPrimarySource();
        let nextChunk: UpdateDownloadChunk | null = null;
        if (challengeRequested && !challengeInFlight) {
          const challenger = pickBestSource(primarySource);
          const challengeChunk = challenger ? takePendingChunk((item) => isSampleSizedDownloadChunk(item)) : null;
          if (challenger && challengeChunk) {
            source = challenger;
            nextChunk = challengeChunk;
            assignedChallenge = true;
            challengeInFlight = true;
            challengeRequested = false;
            challengeCount += 1;
          }
        }
        if (!source) {
          throw createUpdateError('download_failed', 'No update download source is available.');
        }
        if (!nextChunk) {
          nextChunk = takePendingChunk();
        }
        if (!nextChunk) {
          if (assignedChallenge) {
            challengeInFlight = false;
          }
          break;
        }

        try {
          const result = await downloadRangeChunk(packageInfo, cacheDir, nextChunk, chunkBytes, source.probe.source.url, signal);
          chunkSourceUrls.set(nextChunk.index, source.probe.source.url);
          const degraded = recordSuccessfulChunk(source, result);
          if (assignedChallenge) {
            maybeSwitchPrimary(source);
          } else if (source === primarySource && degraded) {
            challengeRequested = true;
          }
        } catch (error) {
          if ((error as { name?: string })?.name === 'AbortError') {
            throw error;
          }
          if (isRefreshableDownloadUrlError(error) && sourceStates.length <= 1) {
            throw error;
          }
          recordFailedChunk(source);
          const attempts = (chunkAttempts.get(nextChunk.index) ?? 0) + 1;
          chunkAttempts.set(nextChunk.index, attempts);
          if (attempts > Math.max(UPDATE_DOWNLOAD_CHUNK_RETRY_LIMIT, sourceStates.length) * 2) {
            throw error;
          }
          requeuePendingChunk(nextChunk);
          if (source === primarySource) {
            const replacement = pickBestSource(primarySource);
            if (replacement) {
              primarySource = replacement;
              switchCount += 1;
            }
            challengeRequested = true;
          }
        } finally {
          if (assignedChallenge) {
            challengeInFlight = false;
          }
        }
      }
    }));

    await writeDownloadCacheMeta(metaPath, buildDownloadCacheMeta(packageInfo, version, channel, chunks, rangeCapability, chunkBytes, chunkSourceUrls));
    await assembleRangeParts(cacheDir, chunks, targetFilePath, packageInfo.size);
    lastDownloadDiagnostics = buildRangeDownloadDiagnostics({
      sourceStates,
      primarySource,
      actualSourceHosts,
      chunkCount: chunks.length,
      switchCount,
      challengeCount,
      failureCount
    });
    return packageInfo.size;
  }

  async function probeRangeCapability(downloadUrl: string, signal: AbortSignal): Promise<UpdateRangeCapability> {
    try {
      const head = await fetchImpl(downloadUrl, {
        method: 'HEAD',
        headers: buildUpdateDownloadHeaders(),
        signal
      });
      if (head.ok) {
        const headSize = parseContentLength(head.headers.get('content-length'));
        if (head.headers.get('accept-ranges')?.toLowerCase().includes('bytes') && headSize) {
          return {
            supported: true,
            size: headSize,
            etag: head.headers.get('etag'),
            lastModified: head.headers.get('last-modified')
          };
        }
      } else if (isRefreshableDownloadStatus(head.status)) {
        throw createDownloadHttpError(head.status, `download probe failed: ${head.status}`);
      }
    } catch (error) {
      if (isRefreshableDownloadUrlError(error) || (error as { name?: string })?.name === 'AbortError') {
        throw error;
      }
    }

    const rangeProbe = await fetchImpl(downloadUrl, {
      method: 'GET',
      headers: buildUpdateDownloadHeaders({ Range: 'bytes=0-0' }),
      signal
    });
    if (rangeProbe.status === 206) {
      const contentRange = parseContentRange(rangeProbe.headers.get('content-range'));
      await discardResponseBody(rangeProbe);
      if (contentRange?.total) {
        return {
          supported: true,
          size: contentRange.total,
          etag: rangeProbe.headers.get('etag'),
          lastModified: rangeProbe.headers.get('last-modified')
        };
      }
    }
    if (isRefreshableDownloadStatus(rangeProbe.status)) {
      await discardResponseBody(rangeProbe);
      throw createDownloadHttpError(rangeProbe.status, `download probe failed: ${rangeProbe.status}`);
    }
    await discardResponseBody(rangeProbe);
    return {
      supported: false,
      size: parseContentLength(rangeProbe.headers.get('content-length')),
      reason: `range probe returned ${rangeProbe.status}`
    };
  }

  async function probePackageDownloadSources(
    packageInfo: DesktopAppUpdatePackageV1,
    sources: DesktopAppUpdateDownloadSourceV1[],
    signal: AbortSignal
  ): Promise<UpdateDownloadSourceProbe[]> {
    const results: Array<UpdateDownloadSourceProbe | null> = await Promise.all(sources.map(async (source): Promise<UpdateDownloadSourceProbe | null> => {
      try {
        const startedAt = Date.now();
        const rangeCapability = await probeRangeCapability(source.url, signal);
        const probeDurationMs = Math.max(1, Date.now() - startedAt);
        const rangeSize = rangeCapability.size ?? packageInfo.size;
        if (rangeSize !== packageInfo.size) {
          return null;
        }
        return { source, rangeCapability, probeDurationMs };
      } catch (error) {
        if ((error as { name?: string })?.name === 'AbortError') {
          throw error;
        }
        if (isRefreshableDownloadUrlError(error) && sources.length <= 1) {
          throw error;
        }
        return null;
      }
    }));
    return results.filter((item): item is UpdateDownloadSourceProbe => Boolean(item));
  }

  async function downloadRangeChunk(
    packageInfo: DesktopAppUpdatePackageV1,
    cacheDir: string,
    chunk: UpdateDownloadChunk,
    chunkBytes: Map<number, number>,
    downloadUrl: string,
    signal: AbortSignal
  ): Promise<UpdateRangeChunkResult> {
    const partPath = resolveChunkPartPath(cacheDir, chunk.index);
    const expectedBytes = chunk.end - chunk.start + 1;
    let existingBytes = await stat(partPath).then((item) => item.size).catch(() => 0);
    if (existingBytes === expectedBytes) {
      chunkBytes.set(chunk.index, expectedBytes);
      reportMultipartDownloadProgress(packageInfo.size, chunkBytes);
      return {
        sourceUrl: downloadUrl,
        sourceHost: getDownloadSourceHost(downloadUrl),
        bytesDownloaded: 0,
        durationMs: 1,
        bytesPerSecond: 0
      };
    }
    if (existingBytes > expectedBytes) {
      await rm(partPath, { force: true }).catch(() => undefined);
      existingBytes = 0;
      chunkBytes.set(chunk.index, 0);
    }
    const rangeStart = chunk.start + existingBytes;
    const startedAt = Date.now();
    const response = await fetchImpl(downloadUrl, {
      method: 'GET',
      headers: buildUpdateDownloadHeaders({ Range: `bytes=${rangeStart}-${chunk.end}` }),
      signal
    });
    if (response.status !== 206) {
      await discardResponseBody(response);
      if (isRefreshableDownloadStatus(response.status)) {
        throw createDownloadHttpError(response.status, `range download failed: ${response.status}`);
      }
      throw createUpdateError('download_failed', `range download failed: ${response.status}`);
    }
    const contentRange = parseContentRange(response.headers.get('content-range'));
    if (!contentRange || contentRange.start !== rangeStart || contentRange.end !== chunk.end || contentRange.total !== packageInfo.size) {
      await discardResponseBody(response);
      throw createUpdateError('download_failed', 'range response does not match requested package chunk.');
    }

    const stream = createWriteStream(partPath, { flags: existingBytes > 0 ? 'a' : 'w' });
    let receivedBytes = existingBytes;
    try {
      await writeResponseToStream(response, stream, (bytes) => {
        receivedBytes += bytes;
        chunkBytes.set(chunk.index, receivedBytes);
        reportMultipartDownloadProgress(packageInfo.size, chunkBytes);
      });
    } finally {
      await closeWriteStream(stream);
    }
    await assertFileSize(partPath, expectedBytes);
    chunkBytes.set(chunk.index, expectedBytes);
    reportMultipartDownloadProgress(packageInfo.size, chunkBytes);
    const durationMs = Math.max(1, Date.now() - startedAt);
    const downloadedBytes = Math.max(0, expectedBytes - existingBytes);
    return {
      sourceUrl: downloadUrl,
      sourceHost: getDownloadSourceHost(downloadUrl),
      bytesDownloaded: downloadedBytes,
      durationMs,
      bytesPerSecond: downloadedBytes > 0 ? (downloadedBytes / durationMs) * 1000 : 0
    };
  }

  function reportMultipartDownloadProgress(totalBytes: number, chunkBytes: Map<number, number>) {
    const receivedBytes = Array.from(chunkBytes.values()).reduce((total, value) => total + Math.max(0, value), 0);
    updateState({ progress: createProgress(Math.min(receivedBytes, totalBytes), totalBytes) });
  }

  function buildUpdateDownloadHeaders(extra: Record<string, string> = {}) {
    return {
      accept: 'application/octet-stream,*/*',
      ...extra
    };
  }

  function resolveDesktopReleaseDownloadEventsUrl(channel: string) {
    const channelManifestUrl = resolveManifestUrlForChannel(channel);
    if (!channelManifestUrl) {
      return null;
    }
    try {
      const eventUrl = new URL(channelManifestUrl);
      eventUrl.pathname = '/api/v1/releases/desktop/download-events';
      eventUrl.search = '';
      eventUrl.hash = '';
      return eventUrl.toString();
    } catch {
      return null;
    }
  }

  async function reportDesktopReleaseDownloadEvent(
    status: 'started' | 'completed' | 'failed' | 'cancelled',
    event: {
      packageInfo: DesktopAppUpdatePackageV1;
      version: string;
      channel: string;
      downloadSessionId: string;
      bytesDownloaded: number;
      durationMs: number;
      errorCode?: string | null;
      diagnostics?: UpdateDownloadDiagnostics | null;
    }
  ) {
    const eventUrl = resolveDesktopReleaseDownloadEventsUrl(event.channel);
    if (!eventUrl) {
      return;
    }
    const sourceSummary = summarizePackageDownloadSources(event.packageInfo);
    try {
      const response = await fetchImpl(eventUrl, {
        method: 'POST',
        headers: {
          ...buildUpdateRequestHeaders(),
          'content-type': 'application/json'
        },
        body: JSON.stringify({
          downloadSessionId: event.downloadSessionId,
          version: event.version,
          channel: event.channel,
          packageId: buildDesktopReleasePackageId(event.packageInfo),
          fileName: event.packageInfo.fileName,
          platform: event.packageInfo.platform,
          arch: event.packageInfo.arch,
          status,
          sourceTypes: sourceSummary.types,
          sourceHosts: sourceSummary.hosts,
          bytesTotal: event.packageInfo.size,
          bytesDownloaded: event.bytesDownloaded,
          durationMs: event.durationMs,
          isResume: false,
          chunkCount: event.diagnostics?.chunkCount ?? (event.packageInfo.size >= UPDATE_DOWNLOAD_MULTIPART_MIN_BYTES ? UPDATE_DOWNLOAD_CHUNK_CONCURRENCY : 1),
          downloadStrategy: event.diagnostics?.strategy ?? '',
          rangeEnabled: event.diagnostics?.rangeEnabled ?? false,
          primarySourceHost: event.diagnostics?.primarySourceHost ?? '',
          actualSourceHosts: event.diagnostics?.actualSourceHosts ?? [],
          sourceMetrics: event.diagnostics?.sourceMetrics ?? [],
          switchCount: event.diagnostics?.switchCount ?? 0,
          challengeCount: event.diagnostics?.challengeCount ?? 0,
          sourceFailureCount: event.diagnostics?.failureCount ?? 0,
          errorCode: event.errorCode ?? ''
        })
      });
      await discardResponseBody(response).catch(() => undefined);
    } catch {
      // Download event telemetry must never block the updater flow.
    }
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
      await writeResponseToStream(response, stream, (bytes) => {
        receivedBytes += bytes;
        updateState({ progress: createProgress(receivedBytes, totalBytes) });
      }, reader);
    } finally {
      await closeWriteStream(stream);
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
    ignoreVersion,
    setBetaUpdatesEnabled,
    loadMoreUpdateHistory
  };
}

function parseDesktopAppVersion(value: string) {
  const normalized = `${value}`.trim().replace(/^v(?=\d)/i, '');
  const withoutBuildMetadata = normalized.split('+')[0] ?? '';
  const prereleaseSeparatorIndex = withoutBuildMetadata.indexOf('-');
  const releasePart = prereleaseSeparatorIndex >= 0
    ? withoutBuildMetadata.slice(0, prereleaseSeparatorIndex)
    : withoutBuildMetadata;
  const prereleasePart = prereleaseSeparatorIndex >= 0
    ? withoutBuildMetadata.slice(prereleaseSeparatorIndex + 1)
    : '';
  const releaseParts = releasePart
    .split('.')
    .map((part) => Number.parseInt(part.replace(/\D+/g, '') || '0', 10))
    .filter((part) => Number.isFinite(part));
  return {
    releaseParts: releaseParts.length ? releaseParts : parseVersionParts(value),
    prereleaseParts: prereleasePart
      ? prereleasePart.split('.').map((part) => part.trim()).filter(Boolean)
      : []
  };
}

function compareNumericVersionParts(leftParts: number[], rightParts: number[]) {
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

function comparePrereleaseParts(leftParts: string[], rightParts: string[]) {
  if (leftParts.length === 0 && rightParts.length === 0) {
    return 0;
  }
  if (leftParts.length === 0) {
    return 1;
  }
  if (rightParts.length === 0) {
    return -1;
  }
  for (let index = 0; index < Math.max(leftParts.length, rightParts.length); index += 1) {
    const leftValue = leftParts[index];
    const rightValue = rightParts[index];
    if (leftValue == null) {
      return -1;
    }
    if (rightValue == null) {
      return 1;
    }
    const leftNumeric = /^\d+$/.test(leftValue);
    const rightNumeric = /^\d+$/.test(rightValue);
    if (leftNumeric && rightNumeric) {
      const numericComparison = Number.parseInt(leftValue, 10) - Number.parseInt(rightValue, 10);
      if (numericComparison !== 0) {
        return numericComparison > 0 ? 1 : -1;
      }
      continue;
    }
    if (leftNumeric !== rightNumeric) {
      return leftNumeric ? -1 : 1;
    }
    if (leftValue > rightValue) {
      return 1;
    }
    if (leftValue < rightValue) {
      return -1;
    }
  }
  return 0;
}

function parseVersionParts(value: string) {
  return `${value}`
    .trim()
    .split(/[.-]/)
    .map((part) => Number.parseInt(part.replace(/\D+/g, '') || '0', 10))
    .filter((part) => Number.isFinite(part));
}

function normalizeVersionIdentity(value: unknown) {
  return normalizeOptionalString(value)?.toLowerCase() ?? '';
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

function normalizeOptionalInteger(value: unknown) {
  const parsed = typeof value === 'number'
    ? value
    : typeof value === 'string'
      ? Number.parseInt(value, 10)
      : Number.NaN;
  return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : undefined;
}

function normalizeUpdateChannel(value: unknown) {
  const normalized = normalizeOptionalString(value)?.toLowerCase() ?? null;
  return normalized && /^[a-z0-9_-]+$/.test(normalized) ? normalized : null;
}

function normalizeStringRecord(value: unknown): Record<string, string | null> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }
  const result: Record<string, string | null> = {};
  for (const [rawKey, rawValue] of Object.entries(value)) {
    const key = normalizeUpdateChannel(rawKey);
    if (!key) {
      continue;
    }
    result[key] = normalizeOptionalString(rawValue);
  }
  return result;
}

export function deriveDesktopAppUpdateManifestUrlForChannel(
  baseManifestUrl: string | null | undefined,
  targetChannel: string,
  baseChannel = DEFAULT_CHANNEL
) {
  const normalizedBaseUrl = normalizeOptionalString(baseManifestUrl);
  const normalizedTargetChannel = normalizeUpdateChannel(targetChannel);
  const normalizedBaseChannel = normalizeUpdateChannel(baseChannel) || DEFAULT_CHANNEL;
  if (!normalizedBaseUrl || !normalizedTargetChannel) {
    return null;
  }
  try {
    const url = new URL(normalizedBaseUrl);
    if (url.searchParams.has('channel')) {
      url.searchParams.set('channel', normalizedTargetChannel);
      return url.toString();
    }
    const segments = url.pathname.split('/');
    const segmentIndex = segments.findIndex((segment) => segment === normalizedBaseChannel);
    if (segmentIndex >= 0) {
      segments[segmentIndex] = normalizedTargetChannel;
      url.pathname = segments.join('/');
      return url.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function deriveManifestUrlForChannel(baseManifestUrl: string | null, targetChannel: string, baseChannel: string) {
  return deriveDesktopAppUpdateManifestUrlForChannel(baseManifestUrl, targetChannel, baseChannel);
}

function withHistoryPageParams(historyUrl: string, limit: number, offset: number) {
  const url = new URL(historyUrl);
  url.searchParams.set('limit', String(Math.max(1, Math.min(100, Math.floor(limit)))));
  url.searchParams.set('offset', String(Math.max(0, Math.floor(offset))));
  return url.toString();
}

function mergeUpdateHistoryEntries(
  currentItems: DesktopAppUpdateHistoryEntryV1[],
  nextItems: DesktopAppUpdateHistoryEntryV1[]
) {
  const byVersion = new Map<string, DesktopAppUpdateHistoryEntryV1>();
  for (const item of [...currentItems, ...nextItems]) {
    const key = item.version.trim().toLowerCase();
    if (!key || byVersion.has(key)) {
      continue;
    }
    byVersion.set(key, item);
  }
  return Array.from(byVersion.values())
    .sort((left, right) => compareDesktopAppVersions(right.version, left.version));
}

function normalizeReleaseNotes(value: unknown, version?: string) {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .map((item) => normalizeOptionalString(item))
    .filter((item): item is string => Boolean(item))
    .filter((item) => !isReleaseNotesStructuralHeading(item, version));
}

function normalizeReleaseNotesMarkdown(value: unknown, version?: string) {
  if (typeof value !== 'string') {
    return null;
  }
  const normalized = value
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .filter((line) => !isMarkdownHeadingLine(line) || !isReleaseNotesStructuralHeading(cleanMarkdownPlainText(line), version))
    .join('\n')
    .trim();
  if (!normalized) {
    return null;
  }
  return normalized.length > RELEASE_NOTES_MARKDOWN_MAX_LENGTH
    ? normalized.slice(0, RELEASE_NOTES_MARKDOWN_MAX_LENGTH)
    : normalized;
}

function isMarkdownHeadingLine(value: string) {
  return /^\s{0,3}#{1,6}\s+\S/.test(value);
}

function cleanMarkdownPlainText(value: string) {
  return value
    .replace(/^\s{0,3}#{1,6}\s+/, '')
    .replace(/^\s*[-*+]\s+/, '')
    .replace(/^\s*\d+[.)]\s+/, '')
    .replace(/^\s*>\s?/, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .trim();
}

function isReleaseNotesStructuralHeading(value: string, version?: string) {
  const normalized = cleanMarkdownPlainText(value)
    .replace(/\s+/g, ' ')
    .trim();
  if (!normalized) {
    return false;
  }

  const lower = normalized.toLowerCase();
  const structuralHeadings = new Set([
    '主要更新',
    '更新内容',
    '更新日志',
    '版本更新',
    'release notes',
    'what’s new',
    "what's new",
    'whats new',
    'main updates',
    'updates',
    'changes'
  ]);
  if (structuralHeadings.has(lower)) {
    return true;
  }

  const normalizedVersion = `${version ?? ''}`.trim();
  if (!normalizedVersion) {
    return false;
  }
  const escapedVersion = normalizedVersion.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(
    `^(?:(?:宝金出海|bjch|kt4|kt4 desktop|kt4-desktop|kt4 desktop client|kt4-desktop-client)\\s+)?v?${escapedVersion}$`,
    'i'
  ).test(normalized);
}

function normalizeReleaseNotesFormat(value: unknown, markdown: string | null): 'plain-list' | 'markdown' {
  if (value === 'plain-list') {
    return 'plain-list';
  }
  return (value === 'markdown' || value == null) && markdown ? 'markdown' : 'plain-list';
}

function normalizeUpdateHistoryEntry(value: unknown): DesktopAppUpdateHistoryEntryV1 {
  if (!value || typeof value !== 'object') {
    throw createUpdateError('invalid_manifest', 'history entry must be an object');
  }
  const source = value as Record<string, unknown>;
  const entryVersion = normalizeRequiredString(source.version, 'history.version');
  const releaseNotesMarkdown = normalizeReleaseNotesMarkdown(source.releaseNotesMarkdown, entryVersion);
  const packages = Array.isArray(source.packages)
    ? source.packages.map((item) => normalizePackage(item))
    : undefined;
  return {
    version: entryVersion,
    publishedAt: normalizeRequiredString(source.publishedAt, 'history.publishedAt'),
    releaseNotes: normalizeReleaseNotes(source.releaseNotes, entryVersion),
    releaseNotesMarkdown,
    releaseNotesFormat: normalizeReleaseNotesFormat(source.releaseNotesFormat, releaseNotesMarkdown),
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
  const incrementalPackages = normalizeIncrementalPackages(source.incrementalPackages);
  const normalized: DesktopAppUpdatePackageV1 = {
    platform: platform as DesktopAppUpdatePlatformV1,
    arch: arch as DesktopAppUpdateArchV1,
    fileName: normalizeRequiredString(source.fileName, 'package.fileName'),
    downloadUrl: normalizeRequiredString(source.downloadUrl, 'package.downloadUrl'),
    smartDownloadUrl: normalizeOptionalString(source.smartDownloadUrl) ?? undefined,
    downloadSources: normalizePackageDownloadSources(source.downloadSources),
    sha256: normalizeRequiredString(source.sha256, 'package.sha256').toLowerCase(),
    size: Number(source.size),
    ...(incrementalPackages.length ? { incrementalPackages } : {})
  };
  validatePackage(normalized);
  return normalized;
}

function normalizeIncrementalPackages(value: unknown): DesktopAppUpdateIncrementalPackageV1[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.map((item) => normalizeIncrementalPackage(item));
}

function normalizeIncrementalPackage(value: unknown): DesktopAppUpdateIncrementalPackageV1 {
  if (!value || typeof value !== 'object') {
    throw createUpdateError('invalid_manifest', 'incremental package must be an object');
  }
  const source = value as Record<string, unknown>;
  const format = normalizeOptionalString(source.format) ?? 'kt4-file-delta-v1';
  if (format !== 'kt4-file-delta-v1') {
    throw createUpdateError('unsupported_manifest', 'incremental package format is not supported');
  }
  const normalized: DesktopAppUpdateIncrementalPackageV1 = {
    fromVersion: normalizeRequiredString(source.fromVersion, 'incrementalPackage.fromVersion'),
    toVersion: normalizeRequiredString(source.toVersion, 'incrementalPackage.toVersion'),
    format,
    fileName: normalizeRequiredString(source.fileName, 'incrementalPackage.fileName'),
    downloadUrl: normalizeRequiredString(source.downloadUrl, 'incrementalPackage.downloadUrl'),
    smartDownloadUrl: normalizeOptionalString(source.smartDownloadUrl) ?? undefined,
    downloadSources: normalizePackageDownloadSources(source.downloadSources),
    sha256: normalizeRequiredString(source.sha256, 'incrementalPackage.sha256').toLowerCase(),
    size: Number(source.size),
    basePayloadSha256: normalizeOptionalString(source.basePayloadSha256),
    targetPayloadSha256: normalizeOptionalString(source.targetPayloadSha256),
    minClientVersion: normalizeOptionalString(source.minClientVersion)
  };
  validateIncrementalPackage(normalized);
  return normalized;
}

function validatePackage(pkg: DesktopAppUpdatePackageV1) {
  if (!isHttpsUrl(pkg.downloadUrl)) {
    throw createUpdateError('insecure_download_url', 'package downloadUrl must use HTTPS');
  }
  for (const source of pkg.downloadSources ?? []) {
    if (!isHttpsUrl(source.url)) {
      throw createUpdateError('insecure_download_url', 'package download source url must use HTTPS');
    }
  }
  if (!SHA256_PATTERN.test(pkg.sha256)) {
    throw createUpdateError('invalid_manifest', 'package sha256 is invalid');
  }
  if (!Number.isFinite(pkg.size) || pkg.size <= 0) {
    throw createUpdateError('invalid_manifest', 'package size is invalid');
  }
}

function validateIncrementalPackage(pkg: DesktopAppUpdateIncrementalPackageV1) {
  if (pkg.format !== 'kt4-file-delta-v1') {
    throw createUpdateError('unsupported_manifest', 'incremental package format is not supported');
  }
  if (!isHttpsUrl(pkg.downloadUrl)) {
    throw createUpdateError('insecure_download_url', 'incremental package downloadUrl must use HTTPS');
  }
  for (const source of pkg.downloadSources ?? []) {
    if (!isHttpsUrl(source.url)) {
      throw createUpdateError('insecure_download_url', 'incremental package download source url must use HTTPS');
    }
  }
  if (!SHA256_PATTERN.test(pkg.sha256)) {
    throw createUpdateError('invalid_manifest', 'incremental package sha256 is invalid');
  }
  if (!Number.isFinite(pkg.size) || pkg.size <= 0) {
    throw createUpdateError('invalid_manifest', 'incremental package size is invalid');
  }
  for (const [fieldName, value] of [
    ['basePayloadSha256', pkg.basePayloadSha256],
    ['targetPayloadSha256', pkg.targetPayloadSha256]
  ] as const) {
    if (value && !SHA256_PATTERN.test(value)) {
      throw createUpdateError('invalid_manifest', `incremental package ${fieldName} is invalid`);
    }
  }
}

function normalizePackageDownloadSources(value: unknown): DesktopAppUpdateDownloadSourceV1[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const sources: DesktopAppUpdateDownloadSourceV1[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (!item || typeof item !== 'object') {
      continue;
    }
    const source = item as Record<string, unknown>;
    const url = normalizeOptionalString(source.url) || normalizeOptionalString(source.downloadUrl);
    if (!url || seen.has(url.toLowerCase())) {
      continue;
    }
    seen.add(url.toLowerCase());
    const role = source.role === 'fallback' ? 'fallback' : 'accelerated';
    const rawType = normalizeOptionalString(source.type) || 'other';
    const type = normalizeDownloadSourceType(rawType);
    sources.push({
      role,
      type,
      region: normalizeOptionalString(source.region),
      label: normalizeOptionalString(source.label) || defaultDownloadSourceLabel(role, type),
      url
    });
  }
  return sources;
}

function resolvePackageDownloadSources(pkg: DesktopAppUpdatePackageV1, role: 'accelerated' | 'fallback') {
  const sources = [...(pkg.downloadSources ?? [])];
  if (pkg.downloadUrl && !sources.some((source) => source.url.toLowerCase() === pkg.downloadUrl.toLowerCase())) {
    sources.unshift({
      role: 'accelerated',
      type: 'default',
      label: '默认下载',
      url: pkg.downloadUrl
    });
  }
  const seen = new Set<string>();
  return sources.filter((source) => {
    if (source.role !== role || !source.url || !isHttpsUrl(source.url)) {
      return false;
    }
    if (isMalformedGeneratedDesktopUpdateSource(source)) {
      return false;
    }
    const key = source.url.toLowerCase();
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

function normalizeDownloadSourceType(value: string): DesktopAppUpdateDownloadSourceV1['type'] {
  switch (value.trim().toLowerCase()) {
    case 'github':
    case 'cdn':
    case 'oss':
    case 'asset':
    case 'default':
      return value.trim().toLowerCase() as DesktopAppUpdateDownloadSourceV1['type'];
    default:
      return 'other';
  }
}

function defaultDownloadSourceLabel(role: 'accelerated' | 'fallback', type: DesktopAppUpdateDownloadSourceV1['type']) {
  if (role === 'fallback') return '兜底下载';
  if (type === 'github') return 'GitHub';
  if (type === 'oss') return '国内 OSS';
  if (type === 'cdn') return '加速下载';
  return '加速下载';
}

function isStableGitHubReleaseAssetUrl(value: string | null | undefined) {
  if (!value) {
    return false;
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'github.com') {
      return false;
    }
    return /^\/SupenBysz\/bjch\/releases\/download\/v(?!v)[^/]+\/bjch-[^/]+-(darwin|win)-(x64|arm64)\.(pkg|msi|kt4patch)$/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

function isMalformedGeneratedDesktopUpdateSource(source: DesktopAppUpdateDownloadSourceV1) {
  if (!source.url) {
    return false;
  }
  if (source.type === 'github') {
    return !isStableGitHubReleaseAssetUrl(source.url);
  }
  if (source.type !== 'cdn' && source.type !== 'asset' && source.type !== 'oss') {
    return false;
  }
  try {
    const parsed = new URL(source.url);
    return /^\/SupenBysz\/bjch\/releases\/download\//i.test(parsed.pathname);
  } catch {
    return false;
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
  for await (const chunk of createReadStream(filePath)) {
    hash.update(chunk);
  }
  return hash.digest('hex');
}

function parseContentLength(value: string | null) {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function parseContentRange(value: string | null) {
  const match = /^bytes\s+(\d+)-(\d+)\/(\d+)$/i.exec(value ?? '');
  if (!match) {
    return null;
  }
  const start = Number.parseInt(match[1], 10);
  const end = Number.parseInt(match[2], 10);
  const total = Number.parseInt(match[3], 10);
  if (![start, end, total].every((item) => Number.isFinite(item)) || start > end || total <= 0) {
    return null;
  }
  return { start, end, total };
}

function buildUpdateDownloadChunks(totalBytes: number, sourceCount = 1): UpdateDownloadChunk[] {
  if (totalBytes < UPDATE_DOWNLOAD_MULTIPART_MIN_BYTES) {
    return [{ index: 0, start: 0, end: totalBytes - 1, purpose: 'regular' }];
  }
  const chunks: UpdateDownloadChunk[] = [];
  let index = 0;
  let offset = 0;
  const sampleChunkCount = Math.max(1, Math.min(
    UPDATE_DOWNLOAD_CHUNK_CONCURRENCY,
    Math.max(1, Math.floor(sourceCount)),
    Math.ceil(totalBytes / UPDATE_DOWNLOAD_SAMPLE_CHUNK_BYTES)
  ));
  for (let sampleIndex = 0; sampleIndex < sampleChunkCount && offset < totalBytes; sampleIndex += 1) {
    const end = Math.min(totalBytes - 1, offset + UPDATE_DOWNLOAD_SAMPLE_CHUNK_BYTES - 1);
    chunks.push({ index, start: offset, end, purpose: 'sample' });
    index += 1;
    offset = end + 1;
  }

  let regularSinceChallenge = 0;
  while (offset < totalBytes) {
    const remainingBytes = totalBytes - offset;
    const shouldCreateChallengeChunk =
      regularSinceChallenge >= UPDATE_DOWNLOAD_CHALLENGE_AFTER_REGULAR_CHUNKS &&
      remainingBytes > UPDATE_DOWNLOAD_REGULAR_CHUNK_BYTES + UPDATE_DOWNLOAD_SAMPLE_CHUNK_BYTES;
    const size = shouldCreateChallengeChunk
      ? UPDATE_DOWNLOAD_SAMPLE_CHUNK_BYTES
      : Math.min(UPDATE_DOWNLOAD_REGULAR_CHUNK_BYTES, remainingBytes);
    const end = Math.min(totalBytes - 1, offset + size - 1);
    chunks.push({
      index,
      start: offset,
      end,
      purpose: shouldCreateChallengeChunk ? 'challenge' : 'regular'
    });
    index += 1;
    offset = end + 1;
    if (shouldCreateChallengeChunk) {
      regularSinceChallenge = 0;
    } else {
      regularSinceChallenge += 1;
    }
  }
  return chunks;
}

function isSampleSizedDownloadChunk(chunk: UpdateDownloadChunk) {
  return chunk.purpose === 'sample' ||
    chunk.purpose === 'challenge' ||
    chunk.end - chunk.start + 1 <= UPDATE_DOWNLOAD_SAMPLE_CHUNK_BYTES;
}

function createDownloadSourceRuntime(probe: UpdateDownloadSourceProbe): UpdateDownloadSourceRuntime {
  return {
    probe,
    host: getDownloadSourceHost(probe.source.url),
    completedChunks: 0,
    failedChunks: 0,
    downloadedBytes: 0,
    durationMs: 0,
    lastBytesPerSecond: 0,
    averageBytesPerSecond: 0,
    cooldownFailures: 0
  };
}

function getDownloadSourceScore(source: UpdateDownloadSourceRuntime) {
  const speedScore = source.averageBytesPerSecond || source.lastBytesPerSecond || 0;
  const failurePenalty = Math.max(1, source.failedChunks + 1);
  return speedScore / failurePenalty;
}

function getDownloadSourceHost(value: string) {
  try {
    return new URL(value).host.toLowerCase();
  } catch {
    return '';
  }
}

function buildRangeDownloadDiagnostics(args: {
  sourceStates: UpdateDownloadSourceRuntime[];
  primarySource: UpdateDownloadSourceRuntime | null;
  actualSourceHosts: Set<string>;
  chunkCount: number;
  switchCount: number;
  challengeCount: number;
  failureCount: number;
}): UpdateDownloadDiagnostics {
  return {
    strategy: 'adaptive_range',
    rangeEnabled: true,
    chunkCount: args.chunkCount,
    primarySourceHost: args.primarySource?.host ?? null,
    actualSourceHosts: Array.from(args.actualSourceHosts).filter(Boolean),
    sourceMetrics: args.sourceStates.map((source) => ({
      host: source.host,
      type: source.probe.source.type || 'other',
      role: source.probe.source.role,
      completedChunks: source.completedChunks,
      failedChunks: source.failedChunks,
      downloadedBytes: source.downloadedBytes,
      averageBytesPerSecond: Math.round(source.averageBytesPerSecond),
      lastBytesPerSecond: Math.round(source.lastBytesPerSecond)
    })),
    switchCount: args.switchCount,
    challengeCount: args.challengeCount,
    failureCount: args.failureCount
  };
}

function buildUpdateDownloadCacheKey(pkg: DesktopAppUpdatePackageV1, channel: string, version: string) {
  return createHash('sha256')
    .update([
      channel,
      version,
      pkg.platform,
      pkg.arch,
      pkg.fileName,
      pkg.sha256,
      String(pkg.size)
    ].join('|'))
    .digest('hex')
    .slice(0, 24);
}

function buildDesktopReleaseDownloadSessionId(pkg: DesktopAppUpdatePackageV1, channel: string, version: string) {
  return `${buildUpdateDownloadCacheKey(pkg, channel, version)}-${randomUUID()}`;
}

function buildDesktopReleasePackageId(pkg: DesktopAppUpdatePackageV1) {
  const format = path.extname(pkg.fileName).replace(/^\./, '').toLowerCase();
  return [
    normalizeDesktopReleasePackagePlatform(pkg.platform),
    normalizeDesktopReleasePackageArch(pkg.arch),
    format,
    pkg.fileName
  ].filter(Boolean).join(':');
}

function normalizeDesktopReleasePackagePlatform(platform: string) {
  const value = platform.trim().toLowerCase();
  if (['darwin', 'mac', 'macos', 'osx'].includes(value)) {
    return 'macos';
  }
  if (['win', 'win32', 'windows'].includes(value)) {
    return 'windows';
  }
  return value;
}

function normalizeDesktopReleasePackageArch(arch: string) {
  const value = arch.trim().toLowerCase();
  if (['amd64', 'x86_64'].includes(value)) {
    return 'x64';
  }
  if (value === 'aarch64') {
    return 'arm64';
  }
  return value;
}

function summarizePackageDownloadSources(pkg: DesktopAppUpdatePackageV1) {
  const allSources = [
    ...resolvePackageDownloadSources(pkg, 'accelerated'),
    ...resolvePackageDownloadSources(pkg, 'fallback')
  ];
  const types = new Set<string>();
  const hosts = new Set<string>();
  for (const source of allSources) {
    types.add(source.type || 'other');
    try {
      hosts.add(new URL(source.url).host.toLowerCase());
    } catch {
      // Ignore malformed source metadata; package validation handles actual download URLs.
    }
  }
  return {
    types: Array.from(types),
    hosts: Array.from(hosts)
  };
}

function buildUpdateDownloadLockKey(pkg: DesktopAppUpdatePackageV1, channel: string, version: string) {
  return `${channel}:${version}:${pkg.platform}:${pkg.arch}:${pkg.sha256}`;
}

function resolveChunkPartPath(cacheDir: string, index: number) {
  return path.join(cacheDir, `${String(index).padStart(3, '0')}.part`);
}

async function prepareRangeDownloadCache(
  cacheDir: string,
  metaPath: string,
  packageInfo: DesktopAppUpdatePackageV1,
  version: string,
  channel: string,
  chunks: UpdateDownloadChunk[],
  rangeCapability: UpdateRangeCapability
) {
  const meta = await readDownloadCacheMeta(metaPath);
  if (meta && isSameDownloadCacheIdentity(meta, packageInfo, version, channel) && isSameDownloadCacheChunkLayout(meta, chunks)) {
    await writeDownloadCacheMeta(metaPath, {
      ...meta,
      downloadUrl: packageInfo.downloadUrl,
      etag: rangeCapability.etag ?? meta.etag ?? null,
      lastModified: rangeCapability.lastModified ?? meta.lastModified ?? null,
      chunks: chunks.map((chunk) => ({ ...chunk })),
      updatedAt: new Date().toISOString()
    });
    return;
  }
  await rm(cacheDir, { recursive: true, force: true }).catch(() => undefined);
  await mkdir(cacheDir, { recursive: true });
  await writeDownloadCacheMeta(metaPath, buildDownloadCacheMeta(packageInfo, version, channel, chunks, rangeCapability));
}

async function readDownloadCacheMeta(metaPath: string): Promise<UpdateDownloadCacheMeta | null> {
  try {
    const parsed = JSON.parse(await readFile(metaPath, 'utf8')) as UpdateDownloadCacheMeta;
    return parsed?.schemaVersion === 1 ? parsed : null;
  } catch {
    return null;
  }
}

function isSameDownloadCacheIdentity(
  meta: UpdateDownloadCacheMeta,
  packageInfo: DesktopAppUpdatePackageV1,
  version: string,
  channel: string
) {
  return meta.version === version &&
    meta.channel === channel &&
    meta.platform === packageInfo.platform &&
    meta.arch === packageInfo.arch &&
    meta.fileName === packageInfo.fileName &&
    meta.sha256.toLowerCase() === packageInfo.sha256.toLowerCase() &&
    meta.size === packageInfo.size;
}

function isSameDownloadCacheChunkLayout(meta: UpdateDownloadCacheMeta, chunks: UpdateDownloadChunk[]) {
  if (!Array.isArray(meta.chunks) || meta.chunks.length !== chunks.length) {
    return false;
  }
  return chunks.every((chunk, index) => {
    const cached = meta.chunks[index];
    return cached?.index === chunk.index &&
      cached.start === chunk.start &&
      cached.end === chunk.end &&
      (cached.purpose ?? 'regular') === (chunk.purpose ?? 'regular');
  });
}

function buildDownloadCacheMeta(
  packageInfo: DesktopAppUpdatePackageV1,
  version: string,
  channel: string,
  chunks: UpdateDownloadChunk[],
  rangeCapability: UpdateRangeCapability,
  chunkBytes?: Map<number, number>,
  chunkSourceUrls?: Map<number, string>
): UpdateDownloadCacheMeta {
  return {
    schemaVersion: 1,
    version,
    channel,
    platform: packageInfo.platform,
    arch: packageInfo.arch,
    fileName: packageInfo.fileName,
    sha256: packageInfo.sha256.toLowerCase(),
    size: packageInfo.size,
    downloadUrl: packageInfo.downloadUrl,
    etag: rangeCapability.etag ?? null,
    lastModified: rangeCapability.lastModified ?? null,
    chunks: chunks.map((chunk) => {
      const expectedBytes = chunk.end - chunk.start + 1;
      const bytes = chunkBytes?.get(chunk.index);
      return {
        ...chunk,
        bytes,
        completed: bytes === expectedBytes,
        sourceUrl: chunkSourceUrls?.get(chunk.index) ?? null
      };
    }),
    updatedAt: new Date().toISOString()
  };
}

async function writeDownloadCacheMeta(metaPath: string, meta: UpdateDownloadCacheMeta) {
  await mkdir(path.dirname(metaPath), { recursive: true });
  await writeFile(metaPath, `${JSON.stringify(meta, null, 2)}\n`, 'utf8');
}

async function assembleRangeParts(
  cacheDir: string,
  chunks: UpdateDownloadChunk[],
  targetFilePath: string,
  totalBytes: number
) {
  const assemblingPath = `${targetFilePath}.assembling`;
  await rm(assemblingPath, { force: true }).catch(() => undefined);
  const output = createWriteStream(assemblingPath, { flags: 'wx' });
  try {
    for (const chunk of chunks) {
      const partPath = resolveChunkPartPath(cacheDir, chunk.index);
      await assertFileSize(partPath, chunk.end - chunk.start + 1);
      await appendFileToStream(partPath, output);
    }
  } finally {
    await closeWriteStream(output);
  }
  await assertFileSize(assemblingPath, totalBytes);
  await rm(targetFilePath, { force: true }).catch(() => undefined);
  await rename(assemblingPath, targetFilePath);
}

async function appendFileToStream(filePath: string, output: ReturnType<typeof createWriteStream>) {
  for await (const chunk of createReadStream(filePath)) {
    await writeBufferToStream(output, Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
}

async function assertFileSize(filePath: string, expectedBytes: number) {
  const item = await stat(filePath);
  if (item.size !== expectedBytes) {
    throw createUpdateError('download_failed', `downloaded file size mismatch: expected ${expectedBytes}, got ${item.size}`);
  }
}

async function ensureDownloadDiskSpace(targetDir: string, packageSize: number) {
  try {
    await mkdir(targetDir, { recursive: true });
    const stats = await statfs(targetDir);
    const availableBytes = Number(stats.bavail) * Number(stats.bsize);
    const requiredBytes = packageSize + Math.min(Math.ceil(packageSize * 0.2), UPDATE_DOWNLOAD_DISK_SPACE_BUFFER_BYTES);
    if (Number.isFinite(availableBytes) && availableBytes > 0 && availableBytes < requiredBytes) {
      throw createUpdateError('download_failed', 'Insufficient disk space for update package.');
    }
  } catch (error) {
    if (resolveUpdateErrorCode(error, 'download_failed') === 'download_failed' && /Insufficient disk space/i.test(normalizeUpdateErrorMessage(error))) {
      throw error;
    }
  }
}

async function writeResponseToStream(
  response: Response,
  stream: ReturnType<typeof createWriteStream>,
  onChunk: (bytes: number) => void,
  existingReader?: ReadableStreamDefaultReader<Uint8Array>
) {
  const body = response.body;
  if (!body && !existingReader) {
    const buffer = Buffer.from(await response.arrayBuffer());
    await writeBufferToStream(stream, buffer);
    onChunk(buffer.byteLength);
    return;
  }
  const reader = existingReader ?? body!.getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      const chunk = Buffer.from(value);
      await writeBufferToStream(stream, chunk);
      onChunk(chunk.byteLength);
    }
  } finally {
    reader.releaseLock();
  }
}

async function writeBufferToStream(stream: ReturnType<typeof createWriteStream>, buffer: Buffer) {
  if (!buffer.byteLength) {
    return;
  }
  await new Promise<void>((resolve, reject) => {
    stream.write(buffer, (error) => (error ? reject(error) : resolve()));
  });
}

async function closeWriteStream(stream: ReturnType<typeof createWriteStream>) {
  await new Promise<void>((resolve, reject) => {
    stream.once('error', reject);
    stream.end(resolve);
  });
}

async function discardResponseBody(response: Response) {
  try {
    await response.body?.cancel();
  } catch {
    // Best effort only; the caller already has enough response metadata.
  }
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

function createDownloadHttpError(status: number, message: string) {
  const error = createUpdateError('download_failed', message) as Error & {
    httpStatus?: number;
    refreshDownloadUrl?: boolean;
  };
  error.httpStatus = status;
  error.refreshDownloadUrl = isRefreshableDownloadStatus(status);
  return error;
}

function isRefreshableDownloadStatus(status: number) {
  return status === 401 || status === 403 || status === 404;
}

function isRefreshableDownloadUrlError(error: unknown) {
  return Boolean((error as { refreshDownloadUrl?: boolean })?.refreshDownloadUrl);
}

function resolveUpdateErrorCode(error: unknown, fallback: DesktopAppUpdateErrorCodeV1): DesktopAppUpdateErrorCodeV1 {
  const code = (error as { code?: DesktopAppUpdateErrorCodeV1 })?.code;
  return code ?? fallback;
}

function normalizeUpdateErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error ?? 'update_failed');
}
