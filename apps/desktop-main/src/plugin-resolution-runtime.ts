import type { PluginControlClient, RegistryClient } from '@kt4/communication';
import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  DebugPluginOverrideV1,
  DebugSessionCreateRequestV1,
  DebugSessionV1,
  DesktopAuthSnapshotV1,
  HostOsV1,
  InstalledPluginStateV1,
  PluginTransportTapConfigV1,
  PluginTransportTapRuleV1,
  RegistryRuntimePluginStateV1,
  RegistryResolveRequestV1,
  RegistryResolveResponseV1,
  ResolvedPluginV1,
  RuntimeModeV1
} from '@kt4/contracts';
import type { HostPluginResolutionSnapshot } from '@kt4/host-core';

interface PluginResolutionRuntimeOptions {
  registryClient: RegistryClient;
  pluginControlClient: PluginControlClient;
  desktopVersion: string;
  pluginApiVersion: string;
  releaseChannel: 'stable' | 'beta' | 'alpha' | 'debug';
  runtimeMode: RuntimeModeV1;
  artifactCacheDir?: string;
  getAuthSnapshot: () => DesktopAuthSnapshotV1;
  getPlatforms?: () => string[];
  getWorkspaceSessionId?: () => string | undefined;
}

interface ResolveOfficialArgs {
  correlationId?: string;
  overrides?: Partial<RegistryResolveRequestV1>;
}

interface CreateAndAttachDebugOverrideArgs {
  pluginId: string;
  platform?: string;
  reason?: string;
  correlationId?: string;
  workspaceSessionId?: string;
}

interface PreparedDebugOverrideArtifacts {
  sessionId: string;
  preparedAt: string;
  runtimeBytes: number;
  stylesBytes?: number;
  runtime: string;
  styles?: string;
}

type PreparedArtifactSource = 'network' | 'cache';

interface PreparedResolvedPluginArtifacts {
  pluginKey: string;
  preparedAt: string;
  runtimeBytes: number;
  stylesBytes?: number;
  runtime: string;
  styles?: string;
  source?: PreparedArtifactSource;
}

type OfficialArtifactStatus = 'idle' | 'preparing' | 'ready' | 'partial' | 'failed';
type PluginUpdatePhase =
  | 'idle'
  | 'checking'
  | 'downloading'
  | 'verifying'
  | 'ready_to_apply'
  | 'applying'
  | 'reinjecting'
  | 'succeeded'
  | 'failed'
  | 'rollback_pending'
  | 'rolled_back'
  | 'interrupted';

interface OfficialResolutionState {
  request?: RegistryResolveRequestV1;
  response?: RegistryResolveResponseV1;
  correlationId?: string;
  error?: string;
  requestedAt?: string;
  artifactStatus: OfficialArtifactStatus;
  preparedPlugins: Map<string, PreparedResolvedPluginArtifacts>;
  failedPlugins: Map<string, string>;
}

interface PluginUpdateRuntimeState {
  phase: PluginUpdatePhase;
  inFlight: boolean;
  lastCorrelationId?: string;
  startedAt?: string;
  checkedAt?: string;
  readyAt?: string;
  appliedAt?: string;
  rolledBackAt?: string;
  lastError?: string;
  lastResult?: string;
}

const PLUGIN_RESOLVE_CAPABILITIES = ['template-version.resolve', 'runtime-state.report'];
const PLUGIN_RUNTIME_ARTIFACT_MAX_BYTES = 2 * 1024 * 1024;
const PLUGIN_STYLES_ARTIFACT_MAX_BYTES = 512 * 1024;
type OfficialArtifactKind = 'script' | 'style';

export interface PluginResolutionRuntime {
  resolveOfficial(args?: ResolveOfficialArgs): Promise<RegistryResolveResponseV1>;
  applyOfficialUpdate(args?: ResolveOfficialArgs): Promise<RegistryResolveResponseV1>;
  markOfficialUpdateReinjecting(): void;
  markOfficialUpdateSucceeded(result?: string): void;
  rollbackOfficialUpdate(reason?: string): boolean;
  createAndAttachDebugOverride(args: CreateAndAttachDebugOverrideArgs): Promise<DebugSessionV1>;
  attachDebugOverride(sessionId: string, correlationId?: string): Promise<DebugSessionV1 | undefined>;
  clearDebugOverride(): void;
  getEffectivePlugins(): ResolvedPluginV1[];
  getPreparedResolvedPluginArtifacts(plugin: ResolvedPluginV1): PreparedResolvedPluginArtifacts | undefined;
  getPreparedDebugOverrideArtifacts(sessionId?: string): PreparedDebugOverrideArtifacts | undefined;
  snapshot(): HostPluginResolutionSnapshot;
}

function mapHostOs(platform: NodeJS.Platform): HostOsV1 {
  if (platform === 'darwin') {
    return 'macos';
  }
  if (platform === 'win32') {
    return 'windows';
  }
  return 'linux';
}

function buildCorrelationId(prefix: string) {
  return `${prefix}-${Date.now()}`;
}

function isDebugOverrideExpired(session?: DebugSessionV1) {
  if (!session?.override?.expiresAt) {
    return false;
  }
  return Date.parse(session.override.expiresAt) <= Date.now();
}

function buildIntegrityFromOverride(override: DebugPluginOverrideV1) {
  const assets = override.artifacts.reduce<Record<string, string>>((result, artifact) => {
    if (artifact.kind === 'asset') {
      result[artifact.url] = artifact.checksum;
    }
    return result;
  }, {});

  return {
    runtime: override.manifest.checksums.runtime,
    styles: override.manifest.checksums.styles,
    assets: Object.keys(assets).length > 0 ? assets : undefined
  };
}

function cloneTransportTapRule(rule: PluginTransportTapRuleV1): PluginTransportTapRuleV1 {
  return {
    ...rule,
    direction: [...rule.direction],
    match: {
      ...rule.match
    },
    capture: {
      ...rule.capture
    }
  };
}

function normalizeTransportTapRule(
  rule: PluginTransportTapRuleV1,
  options: {
    allowRawCapture?: boolean;
  } = {}
): PluginTransportTapRuleV1 {
  const clonedRule = cloneTransportTapRule(rule);
  if (!options.allowRawCapture && clonedRule.capture.bodyMode === 'raw') {
    clonedRule.capture.bodyMode = 'summary';
  }
  return clonedRule;
}

function mergeTransportTapConfig(
  baseConfig?: PluginTransportTapConfigV1,
  overrideConfig?: PluginTransportTapConfigV1,
  options: {
    replace?: boolean;
    allowRawCapture?: boolean;
  } = {}
): PluginTransportTapConfigV1 | undefined {
  if (!baseConfig && !overrideConfig) {
    return undefined;
  }

  const mergedRules = new Map<string, PluginTransportTapRuleV1>();
  if (!options.replace) {
    for (const rule of baseConfig?.whitelist ?? []) {
      mergedRules.set(rule.ruleId, cloneTransportTapRule(rule));
    }
  }
  for (const rule of overrideConfig?.whitelist ?? []) {
    mergedRules.set(rule.ruleId, normalizeTransportTapRule(rule, options));
  }

  return {
    enabled: overrideConfig?.enabled ?? baseConfig?.enabled ?? false,
    whitelist: Array.from(mergedRules.values())
  };
}

function buildResolvedPluginFromOverride(session: DebugSessionV1, override: DebugPluginOverrideV1): ResolvedPluginV1 {
  const overrideTransportTap =
    override.transportTapOverride && (override.transportTapOverride.whitelist?.length || override.transportTapOverride.enabled != null)
      ? {
          enabled: override.transportTapOverride.enabled ?? override.manifest.transportTap?.enabled ?? true,
          whitelist: override.transportTapOverride.whitelist ?? []
        }
      : undefined;
  const mergedTransportTap = mergeTransportTapConfig(
    override.manifest.transportTap,
    overrideTransportTap,
    {
      replace: override.transportTapOverride?.mergeStrategy === 'replace',
      allowRawCapture: override.transportTapOverride?.rawCaptureEnabled === true
    }
  );

  return {
    pluginId: override.manifest.pluginId,
    platform: session.target.platform ?? override.manifest.platform,
    version: override.manifest.version,
    manifest: {
      ...override.manifest,
      transportTap: mergedTransportTap
    },
    artifacts: override.artifacts,
    integrity: buildIntegrityFromOverride(override),
    activationPolicy: override.activationPolicy,
    priority: override.priority,
    responsePatch: override.responsePatch,
    updateAction: 'upgrade'
  };
}

function sha256Hex(input: string) {
  return createHash('sha256').update(input).digest('hex');
}

function sanitizePluginCacheSegment(value: string) {
  return value.trim().replace(/[^a-zA-Z0-9._-]/g, '_') || 'unknown';
}

function getOfficialArtifactChecksum(plugin: ResolvedPluginV1, kind: OfficialArtifactKind) {
  if (kind === 'script') {
    return plugin.integrity?.runtime || plugin.manifest.checksums.runtime;
  }
  return plugin.integrity?.styles || plugin.manifest.checksums.styles;
}

function getOfficialArtifactLimit(kind: OfficialArtifactKind) {
  return kind === 'script' ? PLUGIN_RUNTIME_ARTIFACT_MAX_BYTES : PLUGIN_STYLES_ARTIFACT_MAX_BYTES;
}

function getOfficialArtifactLabel(kind: OfficialArtifactKind) {
  return kind === 'script' ? 'runtime' : 'styles';
}

function assertOfficialArtifactDescriptor(
  artifact: ResolvedPluginV1['artifacts'][number] | undefined,
  kind: OfficialArtifactKind
) {
  const label = getOfficialArtifactLabel(kind);
  if (!artifact) {
    throw new Error(`registry_${label}_artifact_missing`);
  }
  if (artifact.kind !== kind) {
    throw new Error(`registry_${label}_artifact_kind_invalid`);
  }
  if (!artifact.url?.trim()) {
    throw new Error(`registry_${label}_artifact_url_missing`);
  }
  const parsedUrl = new URL(artifact.url, 'https://kt4-plugin-artifact.local');
  if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
    throw new Error(`registry_${label}_artifact_protocol_invalid`);
  }
  const pathname = parsedUrl.pathname.toLowerCase();
  if (kind === 'script' && !pathname.endsWith('.js')) {
    throw new Error('registry_runtime_artifact_extension_invalid');
  }
  if (kind === 'style' && !pathname.endsWith('.css')) {
    throw new Error('registry_styles_artifact_extension_invalid');
  }
}

function validateOfficialArtifactText(kind: OfficialArtifactKind, text: string, expectedChecksum?: string) {
  const label = getOfficialArtifactLabel(kind);
  const bytes = Buffer.byteLength(text, 'utf8');
  if (kind === 'script' && text.trim().length === 0) {
    throw new Error('registry_runtime_artifact_empty');
  }
  if (bytes > getOfficialArtifactLimit(kind)) {
    throw new Error(`registry_${label}_artifact_too_large`);
  }
  if (expectedChecksum && sha256Hex(text) !== expectedChecksum) {
    throw new Error(`registry_${label}_checksum_mismatch`);
  }
  return bytes;
}

function buildOfficialArtifactCachePath(
  cacheDir: string,
  plugin: ResolvedPluginV1,
  kind: OfficialArtifactKind,
  checksum: string
) {
  const extension = kind === 'script' ? 'js' : 'css';
  return path.join(
    cacheDir,
    'official',
    sanitizePluginCacheSegment(plugin.pluginId),
    sanitizePluginCacheSegment(plugin.platform),
    sanitizePluginCacheSegment(plugin.version),
    sanitizePluginCacheSegment(checksum),
    `${kind}.${extension}`
  );
}

async function readOfficialArtifactCache(
  cacheDir: string | undefined,
  plugin: ResolvedPluginV1,
  kind: OfficialArtifactKind,
  checksum?: string
) {
  if (!cacheDir || !checksum) {
    return undefined;
  }
  const cachePath = buildOfficialArtifactCachePath(cacheDir, plugin, kind, checksum);
  const cachedText = await readFile(cachePath, 'utf8');
  const bytes = validateOfficialArtifactText(kind, cachedText, checksum);
  return {
    text: cachedText,
    bytes,
    source: 'cache' as const
  };
}

async function writeOfficialArtifactCache(
  cacheDir: string | undefined,
  plugin: ResolvedPluginV1,
  kind: OfficialArtifactKind,
  text: string,
  checksum?: string
) {
  if (!cacheDir || !checksum) {
    return;
  }
  const cachePath = buildOfficialArtifactCachePath(cacheDir, plugin, kind, checksum);
  const temporaryPath = `${cachePath}.${process.pid}.${Date.now()}.tmp`;
  await mkdir(path.dirname(cachePath), { recursive: true });
  await writeFile(temporaryPath, text, 'utf8');
  try {
    await rename(temporaryPath, cachePath);
  } catch (error) {
    await rm(temporaryPath, { force: true }).catch(() => undefined);
    throw error;
  }
}

export function createPluginResolutionRuntime(options: PluginResolutionRuntimeOptions): PluginResolutionRuntime {
  let lastOfficialRequest: RegistryResolveRequestV1 | undefined;
  let lastOfficialResponse: RegistryResolveResponseV1 | undefined;
  let lastOfficialCorrelationId: string | undefined;
  let lastOfficialError: string | undefined;
  let lastOfficialRequestedAt: string | undefined;
  let officialInFlight = false;
  let officialArtifactStatus: OfficialArtifactStatus = 'idle';
  let preparedOfficialPlugins = new Map<string, PreparedResolvedPluginArtifacts>();
  let failedOfficialPlugins = new Map<string, string>();
  let inflightOfficialRequest: Promise<RegistryResolveResponseV1> | null = null;
  let lastRuntimeStateReportedAt: string | undefined;
  let lastRuntimeStateError: string | undefined;
  let previousOfficialState: OfficialResolutionState | undefined;
  let updateState: PluginUpdateRuntimeState = {
    phase: 'idle',
    inFlight: false
  };

  let debugSession: DebugSessionV1 | undefined;
  let lastDebugCorrelationId: string | undefined;
  let lastDebugError: string | undefined;
  let lastDebugRequestedAt: string | undefined;
  let lastDebugRequestedSessionId: string | undefined;
  let debugArtifactStatus: 'idle' | 'preparing' | 'ready' | 'failed' = 'idle';
  let debugArtifactPrepared: PreparedDebugOverrideArtifacts | undefined;
  let debugInFlight = false;
  let inflightDebugAttach: Promise<DebugSessionV1 | undefined> | null = null;

  function buildInstalledPluginStates(): InstalledPluginStateV1[] | undefined {
    const plugins = lastOfficialResponse?.plugins ?? [];
    if (plugins.length === 0) {
      return undefined;
    }

    return plugins.map((plugin) => {
      const pluginKey = buildResolvedPluginKey(plugin);
      const prepared = preparedOfficialPlugins.get(pluginKey);
      return {
        pluginId: plugin.pluginId,
        platform: plugin.platform,
        version: plugin.version,
        checksum: plugin.integrity?.runtime ?? plugin.manifest.checksums.runtime,
        status: prepared ? 'active' : failedOfficialPlugins.has(pluginKey) ? 'failed' : 'resolved',
        source: prepared?.source === 'cache' ? 'registry-cache' : 'registry',
        runtimeMode: options.runtimeMode,
        lastActivatedAt: prepared?.preparedAt
      };
    });
  }

  function buildResolveRequest(overrides: Partial<RegistryResolveRequestV1> = {}): RegistryResolveRequestV1 {
    const authSnapshot = options.getAuthSnapshot();
    const installedPlugins = buildInstalledPluginStates();

    return {
      desktopVersion: options.desktopVersion,
      pluginApiVersion: options.pluginApiVersion,
      releaseChannel: options.releaseChannel,
      runtimeMode: options.runtimeMode,
      platforms: options.getPlatforms?.() ?? ['telegram', 'whatsapp', 'line'],
      electronVersion: process.versions.electron,
      os: mapHostOs(process.platform),
      arch: process.arch,
      deviceId: authSnapshot.deviceId,
      userId: authSnapshot.userId,
      workspaceSessionId: options.getWorkspaceSessionId?.(),
      capabilities: PLUGIN_RESOLVE_CAPABILITIES,
      installedPlugins,
      ...overrides
    };
  }

  function buildResolvedPluginKey(plugin: ResolvedPluginV1) {
    return `${plugin.pluginId}@${plugin.version}`;
  }

  function captureOfficialState(): OfficialResolutionState {
    return {
      request: lastOfficialRequest,
      response: lastOfficialResponse,
      correlationId: lastOfficialCorrelationId,
      error: lastOfficialError,
      requestedAt: lastOfficialRequestedAt,
      artifactStatus: officialArtifactStatus,
      preparedPlugins: new Map(preparedOfficialPlugins),
      failedPlugins: new Map(failedOfficialPlugins)
    };
  }

  function restoreOfficialState(state: OfficialResolutionState) {
    lastOfficialRequest = state.request;
    lastOfficialResponse = state.response;
    lastOfficialCorrelationId = state.correlationId;
    lastOfficialError = state.error;
    lastOfficialRequestedAt = state.requestedAt;
    officialArtifactStatus = state.artifactStatus;
    preparedOfficialPlugins = new Map(state.preparedPlugins);
    failedOfficialPlugins = new Map(state.failedPlugins);
  }

  function setUpdatePhase(phase: PluginUpdatePhase, patch: Partial<PluginUpdateRuntimeState> = {}) {
    updateState = {
      ...updateState,
      ...patch,
      phase,
      inFlight:
        patch.inFlight ??
        (
          phase === 'checking' ||
          phase === 'downloading' ||
          phase === 'verifying' ||
          phase === 'ready_to_apply' ||
          phase === 'applying' ||
          phase === 'reinjecting' ||
          phase === 'rollback_pending'
        )
    };
  }

  function countPendingPluginUpdates(response = lastOfficialResponse) {
    return (response?.plugins ?? []).filter((plugin) => plugin.updateAction && plugin.updateAction !== 'none').length;
  }

  function getActiveDebugSession() {
    if (
      !debugSession ||
      debugSession.status !== 'active' ||
      !debugSession.override ||
      debugArtifactStatus !== 'ready' ||
      debugArtifactPrepared?.sessionId !== debugSession.sessionId
    ) {
      return undefined;
    }
    if (isDebugOverrideExpired(debugSession)) {
      return undefined;
    }
    return debugSession;
  }

  async function prepareDebugOverrideArtifacts(session: DebugSessionV1, correlationId: string) {
    if (!session.override) {
      debugArtifactStatus = 'idle';
      debugArtifactPrepared = undefined;
      return;
    }

    if (debugArtifactPrepared?.sessionId === session.sessionId && debugArtifactStatus === 'ready') {
      return;
    }

    debugArtifactStatus = 'preparing';
    debugArtifactPrepared = undefined;

    const runtimeText = await options.pluginControlClient.getDebugOverrideRuntime(session.sessionId, correlationId);
    const runtimeChecksum = sha256Hex(runtimeText);
    if (runtimeChecksum !== session.override.manifest.checksums.runtime) {
      throw new Error('plugin_debug_override_runtime_checksum_mismatch');
    }

    let stylesText: string | undefined;
    let stylesBytes: number | undefined;
    if (session.override.manifest.entry.styles && session.override.manifest.checksums.styles) {
      stylesText = await options.pluginControlClient.getDebugOverrideStyles(session.sessionId, correlationId);
      if (!stylesText) {
        throw new Error('plugin_debug_override_styles_missing');
      }
      const stylesChecksum = sha256Hex(stylesText);
      if (stylesChecksum !== session.override.manifest.checksums.styles) {
        throw new Error('plugin_debug_override_styles_checksum_mismatch');
      }
      stylesBytes = Buffer.byteLength(stylesText, 'utf8');
    }

    debugArtifactPrepared = {
      sessionId: session.sessionId,
      preparedAt: new Date().toISOString(),
      runtimeBytes: Buffer.byteLength(runtimeText, 'utf8'),
      stylesBytes,
      runtime: runtimeText,
      styles: stylesText
    };
    debugArtifactStatus = 'ready';
  }

  async function loadOfficialArtifact(
    plugin: ResolvedPluginV1,
    artifact: ResolvedPluginV1['artifacts'][number] | undefined,
    kind: OfficialArtifactKind,
    correlationId: string
  ) {
    const checksum = getOfficialArtifactChecksum(plugin, kind);
    assertOfficialArtifactDescriptor(artifact, kind);

    try {
      const artifactText = await options.registryClient.getArtifact(artifact!.url, correlationId);
      const bytes = validateOfficialArtifactText(kind, artifactText, checksum);
      await writeOfficialArtifactCache(options.artifactCacheDir, plugin, kind, artifactText, checksum).catch(() => undefined);
      return {
        text: artifactText,
        bytes,
        source: 'network' as const
      };
    } catch (downloadError) {
      try {
        const cachedArtifact = await readOfficialArtifactCache(options.artifactCacheDir, plugin, kind, checksum);
        if (cachedArtifact) {
          return cachedArtifact;
        }
      } catch {
        // Preserve the original network or verification failure as the visible reason.
      }
      throw downloadError;
    }
  }

  async function prepareResolvedPluginArtifacts(
    plugins: ResolvedPluginV1[],
    correlationId: string,
    optionsPatch: {
      trackUpdatePhase?: boolean;
    } = {}
  ) {
    officialArtifactStatus = 'preparing';
    preparedOfficialPlugins = new Map();
    failedOfficialPlugins = new Map();

    for (const plugin of plugins) {
      const pluginKey = buildResolvedPluginKey(plugin);

      try {
        const runtimeArtifact = plugin.artifacts.find((artifact) => artifact.kind === 'script');

        if (optionsPatch.trackUpdatePhase) {
          setUpdatePhase('downloading');
        }
        const runtimeArtifactPayload = await loadOfficialArtifact(plugin, runtimeArtifact, 'script', correlationId);
        if (optionsPatch.trackUpdatePhase) {
          setUpdatePhase('verifying');
        }

        let stylesText: string | undefined;
        let stylesBytes: number | undefined;
        let artifactSource = runtimeArtifactPayload.source;
        const styleArtifact = plugin.artifacts.find((artifact) => artifact.kind === 'style');
        if (plugin.manifest.entry.styles && plugin.manifest.checksums.styles) {
          if (optionsPatch.trackUpdatePhase) {
            setUpdatePhase('downloading');
          }
          const styleArtifactPayload = await loadOfficialArtifact(plugin, styleArtifact, 'style', correlationId);
          if (optionsPatch.trackUpdatePhase) {
            setUpdatePhase('verifying');
          }
          stylesText = styleArtifactPayload.text;
          stylesBytes = styleArtifactPayload.bytes;
          if (artifactSource !== styleArtifactPayload.source) {
            artifactSource = 'network';
          }
        }

        preparedOfficialPlugins.set(pluginKey, {
          pluginKey,
          preparedAt: new Date().toISOString(),
          runtimeBytes: runtimeArtifactPayload.bytes,
          stylesBytes,
          runtime: runtimeArtifactPayload.text,
          styles: stylesText,
          source: artifactSource
        });
      } catch (error) {
        failedOfficialPlugins.set(pluginKey, error instanceof Error ? error.message : 'registry_artifact_prepare_failed');
      }
    }

    if (preparedOfficialPlugins.size === 0 && plugins.length > 0) {
      officialArtifactStatus = 'failed';
    } else if (failedOfficialPlugins.size > 0) {
      officialArtifactStatus = 'partial';
    } else if (plugins.length > 0) {
      officialArtifactStatus = 'ready';
    } else {
      officialArtifactStatus = 'idle';
    }
  }

  async function reportOfficialRuntimeState(correlationId: string) {
    const authSnapshot = options.getAuthSnapshot();
    if (authSnapshot.status !== 'authenticated' || !authSnapshot.deviceId) {
      return;
    }

    const plugins: RegistryRuntimePluginStateV1[] = (lastOfficialResponse?.plugins ?? []).map((plugin) => {
      const pluginKey = buildResolvedPluginKey(plugin);
      const prepared = preparedOfficialPlugins.get(pluginKey);
      const failedReason = failedOfficialPlugins.get(pluginKey);
      const templateVersion = lastOfficialResponse?.templateVersions?.find(
        (template) => template.pluginId === plugin.pluginId && template.platform === plugin.platform
      )?.version;

      return {
        pluginId: plugin.pluginId,
        platform: plugin.platform,
        installedVersion: plugin.version,
        effectiveVersion: prepared ? plugin.version : undefined,
        templateVersion,
        status: prepared ? 'active' : failedReason ? 'failed' : 'resolved',
        source: prepared?.source === 'cache' ? 'registry-cache' : 'registry',
        reason: failedReason,
        lastError: failedReason,
        cacheVersion: plugin.manifest.checksums.runtime,
        sessionPreserved: true,
        updatedAt: new Date().toISOString()
      };
    });

    try {
      const snapshot = await options.registryClient.reportRuntimeState(
        {
          deviceId: authSnapshot.deviceId,
          userId: authSnapshot.userId,
          username: authSnapshot.username,
          tenantId: authSnapshot.activeContext?.institutionId ?? authSnapshot.activeContext?.tenant?.id,
          teamId: authSnapshot.activeContext?.teamId,
          workspaceSessionId: options.getWorkspaceSessionId?.(),
          desktopVersion: options.desktopVersion,
          pluginApiVersion: options.pluginApiVersion,
          os: mapHostOs(process.platform),
          arch: process.arch,
          plugins,
          reportedAt: new Date().toISOString()
        },
        correlationId
      );
      lastRuntimeStateReportedAt = snapshot.reportedAt;
      lastRuntimeStateError = undefined;
    } catch (error) {
      lastRuntimeStateError = error instanceof Error ? error.message : 'plugin_runtime_state_report_failed';
    }
  }

  function getEffectivePlugins() {
    const revokedPluginIds = new Set(lastOfficialResponse?.revokedPlugins ?? []);
    const merged = new Map<string, ResolvedPluginV1>();

    for (const plugin of lastOfficialResponse?.plugins ?? []) {
      const pluginKey = buildResolvedPluginKey(plugin);
      if (!revokedPluginIds.has(plugin.pluginId) && preparedOfficialPlugins.has(pluginKey)) {
        merged.set(plugin.pluginId, plugin);
      }
    }

    const activeDebugSession = getActiveDebugSession();
    if (activeDebugSession?.override) {
      const overridePlugin = buildResolvedPluginFromOverride(activeDebugSession, activeDebugSession.override);
      merged.set(overridePlugin.pluginId, overridePlugin);
    }

    return Array.from(merged.values()).sort((left, right) => (right.priority ?? 0) - (left.priority ?? 0));
  }

  async function resolveOfficialInternal(
    args: ResolveOfficialArgs = {},
    optionsPatch: {
      trackUpdatePhase?: boolean;
    } = {}
  ) {
    if (inflightOfficialRequest) {
      return inflightOfficialRequest;
    }

    const correlationId = args.correlationId ?? buildCorrelationId('plugin-resolve');
    lastOfficialCorrelationId = correlationId;
    lastOfficialRequest = buildResolveRequest(args.overrides);
    lastOfficialRequestedAt = new Date().toISOString();
    lastOfficialError = undefined;
    officialInFlight = true;
    if (optionsPatch.trackUpdatePhase) {
      setUpdatePhase('checking', {
        lastCorrelationId: correlationId,
        startedAt: updateState.startedAt ?? new Date().toISOString(),
        checkedAt: undefined,
        readyAt: undefined,
        appliedAt: undefined,
        rolledBackAt: undefined,
        lastError: undefined,
        lastResult: undefined
      });
    }

    inflightOfficialRequest = (async () => {
      try {
        const response = await options.registryClient.resolve(lastOfficialRequest!, correlationId);
        if (optionsPatch.trackUpdatePhase) {
          setUpdatePhase('downloading', {
            checkedAt: new Date().toISOString()
          });
        }
        lastOfficialResponse = response;
        await prepareResolvedPluginArtifacts(response.plugins, correlationId, {
          trackUpdatePhase: optionsPatch.trackUpdatePhase
        });
        await reportOfficialRuntimeState(correlationId);
        return response;
      } catch (error) {
        lastOfficialError = error instanceof Error ? error.message : 'plugin_registry_resolve_failed';
        officialArtifactStatus = 'failed';
        if (optionsPatch.trackUpdatePhase) {
          setUpdatePhase('failed', {
            inFlight: false,
            lastError: lastOfficialError
          });
        }
        throw error;
      } finally {
        officialInFlight = false;
        inflightOfficialRequest = null;
      }
    })();

    return inflightOfficialRequest;
  }

  return {
    async resolveOfficial(args = {}) {
      return resolveOfficialInternal(args);
    },
    async applyOfficialUpdate(args = {}) {
      if (inflightOfficialRequest) {
        throw new Error('plugin_update_already_in_progress');
      }

      previousOfficialState = captureOfficialState();
      updateState = {
        phase: 'checking',
        inFlight: true,
        lastCorrelationId: args.correlationId,
        startedAt: new Date().toISOString()
      };

      try {
        const response = await resolveOfficialInternal(args, {
          trackUpdatePhase: true
        });
        if (officialArtifactStatus === 'failed') {
          throw new Error('plugin_update_artifact_prepare_failed');
        }
        setUpdatePhase('ready_to_apply', {
          readyAt: new Date().toISOString(),
          lastResult: countPendingPluginUpdates(response) > 0 ? 'updates_ready' : 'no_updates'
        });
        return response;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'plugin_update_failed';
        if (previousOfficialState) {
          restoreOfficialState(previousOfficialState);
          setUpdatePhase('rolled_back', {
            inFlight: false,
            rolledBackAt: new Date().toISOString(),
            lastError: message,
            lastResult: 'rolled_back_before_apply'
          });
        } else {
          setUpdatePhase('failed', {
            inFlight: false,
            lastError: message
          });
        }
        throw error;
      }
    },
    markOfficialUpdateReinjecting() {
      setUpdatePhase('reinjecting');
    },
    markOfficialUpdateSucceeded(result = 'applied') {
      previousOfficialState = undefined;
      setUpdatePhase('succeeded', {
        inFlight: false,
        appliedAt: new Date().toISOString(),
        lastError: undefined,
        lastResult: result
      });
    },
    rollbackOfficialUpdate(reason = 'plugin_update_rollback') {
      if (!previousOfficialState) {
        setUpdatePhase('failed', {
          inFlight: false,
          lastError: reason
        });
        return false;
      }
      setUpdatePhase('rollback_pending', {
        lastError: reason
      });
      restoreOfficialState(previousOfficialState);
      previousOfficialState = undefined;
      setUpdatePhase('rolled_back', {
        inFlight: false,
        rolledBackAt: new Date().toISOString(),
        lastError: reason,
        lastResult: 'rolled_back_after_apply_failure'
      });
      return true;
    },
    async createAndAttachDebugOverride(args) {
      if (inflightDebugAttach) {
        return inflightDebugAttach as Promise<DebugSessionV1>;
      }

      const authSnapshot = options.getAuthSnapshot();
      if (authSnapshot.status !== 'authenticated' || !authSnapshot.deviceId) {
        throw new Error('plugin_debug_session_requires_authenticated_user');
      }

      const correlationId = args.correlationId ?? buildCorrelationId('plugin-debug-create');
      const request: DebugSessionCreateRequestV1 = {
        target: {
          deviceId: authSnapshot.deviceId,
          pluginId: args.pluginId,
          platform: args.platform,
          workspaceSessionId: args.workspaceSessionId ?? options.getWorkspaceSessionId?.()
        },
        operator: authSnapshot.username ?? authSnapshot.userId ?? 'kt4-desktop',
        reason: args.reason?.trim() || 'manual_debug_override'
      };

      lastDebugCorrelationId = correlationId;
      lastDebugRequestedAt = new Date().toISOString();
      lastDebugRequestedSessionId = undefined;
      lastDebugError = undefined;
      debugInFlight = true;

      inflightDebugAttach = (async () => {
        try {
          const session = await options.pluginControlClient.createDebugSession(request, correlationId);
          debugSession = session;
          lastDebugRequestedSessionId = session.sessionId;
          await options.pluginControlClient.sendDebugCommand(
            {
              command: 'reinject-plugin',
              target: {
                ...session.target,
                sessionId: session.sessionId
              }
            },
            correlationId
          );
          const refreshedSession = await options.pluginControlClient.getDebugSession(session.sessionId, correlationId);
          if (refreshedSession) {
            debugSession = refreshedSession;
          }
          if (!debugSession?.override) {
            lastDebugError = 'plugin_control_service_missing_override_payload';
            debugArtifactStatus = 'failed';
          } else {
            await prepareDebugOverrideArtifacts(debugSession, correlationId);
          }
          return debugSession ?? session;
        } catch (error) {
          lastDebugError = error instanceof Error ? error.message : 'plugin_debug_session_create_failed';
          debugArtifactStatus = 'failed';
          throw error;
        } finally {
          debugInFlight = false;
          inflightDebugAttach = null;
        }
      })();

      return inflightDebugAttach as Promise<DebugSessionV1>;
    },
    async attachDebugOverride(sessionId, correlationId = buildCorrelationId('plugin-debug')) {
      if (inflightDebugAttach) {
        return inflightDebugAttach;
      }

      lastDebugCorrelationId = correlationId;
      lastDebugRequestedAt = new Date().toISOString();
      lastDebugRequestedSessionId = sessionId;
      lastDebugError = undefined;
      debugInFlight = true;

      inflightDebugAttach = (async () => {
        try {
          const session = await options.pluginControlClient.getDebugSession(sessionId, correlationId);
          debugSession = session;
          if (!session) {
            debugArtifactStatus = 'idle';
            debugArtifactPrepared = undefined;
          } else if (!session.override) {
            lastDebugError = 'plugin_control_service_missing_override_payload';
            debugArtifactStatus = 'failed';
          } else if (session?.override) {
            await prepareDebugOverrideArtifacts(session, correlationId);
          }
          return session;
        } catch (error) {
          lastDebugError = error instanceof Error ? error.message : 'plugin_debug_session_fetch_failed';
          debugArtifactStatus = 'failed';
          throw error;
        } finally {
          debugInFlight = false;
          inflightDebugAttach = null;
        }
      })();

      return inflightDebugAttach;
    },
    clearDebugOverride() {
      debugSession = undefined;
      lastDebugCorrelationId = undefined;
      lastDebugError = undefined;
      lastDebugRequestedAt = undefined;
      lastDebugRequestedSessionId = undefined;
      debugArtifactStatus = 'idle';
      debugArtifactPrepared = undefined;
    },
    getEffectivePlugins,
    getPreparedResolvedPluginArtifacts(plugin) {
      return preparedOfficialPlugins.get(buildResolvedPluginKey(plugin));
    },
    getPreparedDebugOverrideArtifacts(sessionId) {
      if (!debugArtifactPrepared) {
        return undefined;
      }
      if (sessionId && debugArtifactPrepared.sessionId !== sessionId) {
        return undefined;
      }
      return debugArtifactPrepared;
    },
    snapshot() {
      const effectivePlugins = getEffectivePlugins();
      const activeDebugSession = getActiveDebugSession();
      const revokedPluginCount = lastOfficialResponse?.revokedPlugins?.length ?? 0;
      const officialStatus = officialInFlight
        ? 'resolving'
        : lastOfficialError
          ? 'failed'
          : lastOfficialResponse
            ? 'ready'
            : 'idle';
      const debugStatus = debugInFlight
        ? 'attaching'
        : debugSession
          ? isDebugOverrideExpired(debugSession)
            ? 'expired'
            : debugArtifactStatus === 'failed'
              ? 'failed'
            : lastDebugError && !debugSession.override
              ? 'failed'
            : debugSession.status === 'failed'
              ? 'failed'
              : activeDebugSession
                ? 'attached'
                : 'idle'
          : 'idle';

      return {
        status: officialStatus === 'failed' ? 'failed' : officialStatus === 'ready' ? 'ready' : 'idle',
        update: {
          phase: updateState.phase,
          inFlight: updateState.inFlight,
          pendingUpdateCount: countPendingPluginUpdates(),
          rollbackAvailable: Boolean(previousOfficialState),
          lastCorrelationId: updateState.lastCorrelationId,
          startedAt: updateState.startedAt,
          checkedAt: updateState.checkedAt,
          readyAt: updateState.readyAt,
          appliedAt: updateState.appliedAt,
          rolledBackAt: updateState.rolledBackAt,
          lastError: updateState.lastError,
          lastResult: updateState.lastResult
        },
        official: {
          status: officialStatus,
          inFlight: officialInFlight,
          lastCorrelationId: lastOfficialCorrelationId,
          lastRequest: lastOfficialRequest
            ? {
                ...lastOfficialRequest,
                requestedAt: lastOfficialRequestedAt
              }
            : undefined,
          resolvedAt: lastOfficialResponse?.resolvedAt,
          expiresAt: lastOfficialResponse?.expiresAt,
          pluginCount: lastOfficialResponse?.plugins.length ?? 0,
          revokedPluginCount,
          artifactStatus: officialArtifactStatus,
          preparedPluginCount: preparedOfficialPlugins.size,
          failedPluginCount: failedOfficialPlugins.size,
          runtimeStateReportedAt: lastRuntimeStateReportedAt,
          runtimeStateLastError: lastRuntimeStateError,
          failedPlugins: (lastOfficialResponse?.plugins ?? []).reduce<
            Array<{
              pluginId: string;
              version: string;
              platform: string;
              reason: string;
            }>
          >((result, plugin) => {
            const reason = failedOfficialPlugins.get(buildResolvedPluginKey(plugin));
            if (!reason) {
              return result;
            }

            result.push({
              pluginId: plugin.pluginId,
              version: plugin.version,
              platform: plugin.platform,
              reason
            });
            return result;
          }, []),
          lastError: lastOfficialError
        },
        debug: {
          status: debugStatus,
          inFlight: debugInFlight,
          lastCorrelationId: lastDebugCorrelationId,
          requestedAt: lastDebugRequestedAt,
          requestedSessionId: lastDebugRequestedSessionId,
          sessionId: debugSession?.sessionId,
          pluginId: debugSession?.target.pluginId,
          platform: debugSession?.target.platform,
          workspaceSessionId: debugSession?.target.workspaceSessionId,
          expiresAt: debugSession?.override?.expiresAt,
          priority: debugSession?.override?.priority,
          artifactStatus: debugArtifactStatus,
          artifactPreparedAt: debugArtifactPrepared?.preparedAt,
          runtimeBytes: debugArtifactPrepared?.runtimeBytes,
          stylesBytes: debugArtifactPrepared?.stylesBytes,
          lastError: lastDebugError
        },
        effective: {
          pluginCount: effectivePlugins.length,
          overrideCount: activeDebugSession?.override ? 1 : 0,
          revokedPluginCount,
          plugins: effectivePlugins.map((plugin) => ({
            pluginId: plugin.pluginId,
            platform: plugin.platform,
            version: plugin.version,
            source:
              activeDebugSession?.override && plugin.pluginId === activeDebugSession.override.manifest.pluginId
                ? 'debug-override'
                : 'registry',
            activationPolicy: plugin.activationPolicy,
            priority: plugin.priority
          }))
        }
      };
    }
  };
}
