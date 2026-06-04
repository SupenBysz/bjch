import { createHash } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  DesktopAppUpdateArchV1,
  DesktopAppUpdateBetaPreferenceRequestV1,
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
const BETA_CHANNEL = 'beta';
const DEFAULT_AUTO_CHECK_INTERVAL_MS = 12 * 60 * 60 * 1000;
const UPDATE_HISTORY_PAGE_SIZE = 10;
const SHA256_PATTERN = /^[a-f0-9]{64}$/i;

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

  void ensurePersistedStateLoaded().catch(() => undefined);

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
      updateHistory: [],
      updateHistoryLoadedAt: null,
      updateHistoryErrorMessage: null,
      updateHistoryTotal: 0,
      updateHistoryLimit: UPDATE_HISTORY_PAGE_SIZE,
      updateHistoryOffset: 0,
      updateHistoryHasMore: false,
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
      return betaManifestUrl || deriveManifestUrlForChannel(manifestUrl, BETA_CHANNEL, defaultChannel);
    }
    if (normalizedChannel === defaultChannel || normalizedChannel === DEFAULT_CHANNEL) {
      return manifestUrl;
    }
    return deriveManifestUrlForChannel(manifestUrl, normalizedChannel, defaultChannel);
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
        !manual && resolveIgnoredVersionForChannel(manifestChannel) === manifest.latestVersion
          ? 'not_available'
          : 'available',
      channel: manifestChannel,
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
    const targetDir = path.join(downloadRoot, sanitizePathSegment(state.channel || DEFAULT_CHANNEL), sanitizePathSegment(packageVersion));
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
      updateHistory: [],
      updateHistoryLoadedAt: null,
      updateHistoryErrorMessage: null,
      updateHistoryTotal: 0,
      updateHistoryLimit: UPDATE_HISTORY_PAGE_SIZE,
      updateHistoryOffset: 0,
      updateHistoryHasMore: false,
      minSupportedVersion: null,
      package: null,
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
    ignoreVersion,
    setBetaUpdatesEnabled,
    loadMoreUpdateHistory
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
