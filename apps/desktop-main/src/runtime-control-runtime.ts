import fs from 'node:fs/promises';
import os from 'node:os';
import type { AuthRuntime } from './auth-runtime';
import {
  DeviceRuntimeRequestError,
  type DeviceRuntimeClient,
  type DeviceRuntimeCommandStatusReport,
  type DeviceRuntimeCommandView,
  type DeviceRuntimeDeviceInfo,
  type DeviceRuntimeEffectiveKeepAliveConfig,
  type DeviceRuntimeHeartbeatRequest,
  type DeviceRuntimeHeartbeatResult,
  type DeviceRuntimeNetworkInfo,
  type DeviceRuntimeResourceUsage,
  type DeviceRuntimeSummary
} from '@kt4/communication';

export interface RuntimeControlRuntimeSnapshot {
  status: 'idle' | 'ready' | 'degraded' | 'disabled' | 'failed';
  onlineCount?: number;
  currentSessionId?: string;
  currentSessionPresent?: boolean;
  heartbeatAuthMode?: string;
  heartbeatAuthFallback?: boolean;
  socialKeepAlive?: DeviceRuntimeEffectiveKeepAliveConfig;
  lastSyncAt?: string;
  lastError?: string;
  lastForcedLogoutReason?: string;
}

export interface RuntimeControlAuthSessionVerification {
  active: boolean;
  reason?: string;
  message?: string;
  sessionId?: string;
}

export interface RuntimeControlCommandExecutionContext {
  correlationId: string;
  sessionId: string;
  userId: string;
  deviceId: string;
  reportStatus(report: DeviceRuntimeCommandStatusReport): Promise<void>;
}

export interface RuntimeControlRuntime {
  snapshot(): RuntimeControlRuntimeSnapshot;
  start(): RuntimeControlRuntimeSnapshot;
  stop(): RuntimeControlRuntimeSnapshot;
  clear(): RuntimeControlRuntimeSnapshot;
  sync(correlationId: string): Promise<RuntimeControlRuntimeSnapshot>;
}

interface RuntimeControlRuntimeOptions {
  client: DeviceRuntimeClient;
  authRuntime: AuthRuntime;
  clientVersion: string;
  platform: string;
  serviceConfigured?: boolean;
  syncIntervalMs?: number;
  maxBackoffMs?: number;
  verifyAuthSession?: (correlationId: string) => Promise<RuntimeControlAuthSessionVerification>;
  onForcedLogout?: (reason: string, sessionId?: string) => Promise<void> | void;
  onCommand?: (
    command: DeviceRuntimeCommandView,
    context: RuntimeControlCommandExecutionContext
  ) => Promise<void> | void;
  onRuntimeConfig?: (config: DeviceRuntimeEffectiveKeepAliveConfig | undefined) => Promise<void> | void;
  runtimeSummaryProvider?: () => DeviceRuntimeSummary | undefined;
  resourceUsageProvider?: () => Partial<DeviceRuntimeResourceUsage> | undefined;
}

interface CpuSnapshot {
  idle: number;
  total: number;
  capturedAt: number;
}

interface ProcessCpuSnapshot {
  usage: NodeJS.CpuUsage;
  capturedAt: number;
}

interface RuntimeTelemetrySnapshot {
  deviceInfo?: DeviceRuntimeDeviceInfo;
  networkInfo?: DeviceRuntimeNetworkInfo;
  resourceUsage?: DeviceRuntimeResourceUsage;
}

function readCpuSnapshot(): CpuSnapshot {
  const cpus = os.cpus();
  let idle = 0;
  let total = 0;
  for (const cpu of cpus) {
    idle += cpu.times.idle;
    total += cpu.times.user + cpu.times.nice + cpu.times.sys + cpu.times.idle + cpu.times.irq;
  }
  return { idle, total, capturedAt: Date.now() };
}

function computeCpuPercent(previous: CpuSnapshot | undefined, current: CpuSnapshot) {
  if (!previous) {
    return undefined;
  }
  const idleDelta = current.idle - previous.idle;
  const totalDelta = current.total - previous.total;
  if (totalDelta <= 0) {
    return undefined;
  }
  return Math.max(0, Math.min(100, (1 - idleDelta / totalDelta) * 100));
}

function computeProcessCpuPercent(previous: ProcessCpuSnapshot | undefined, current: ProcessCpuSnapshot) {
  if (!previous) {
    return undefined;
  }
  const elapsedMicros = (current.capturedAt - previous.capturedAt) * 1000;
  if (elapsedMicros <= 0) {
    return undefined;
  }
  const usageDelta =
    current.usage.user + current.usage.system - previous.usage.user - previous.usage.system;
  const coreCount = Math.max(1, os.cpus().length);
  return Math.max(0, Math.min(100, (usageDelta / elapsedMicros / coreCount) * 100));
}

function normalizeNonNegativeFiniteNumber(value: unknown) {
  if (value === undefined || value === null) {
    return undefined;
  }
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) {
    return undefined;
  }
  return Math.max(0, numericValue);
}

function normalizeNonNegativeInteger(value: unknown) {
  const numericValue = normalizeNonNegativeFiniteNumber(value);
  if (numericValue === undefined) {
    return undefined;
  }
  return Math.floor(numericValue);
}

function sanitizeDeviceRuntimeResourceUsageForHeartbeat(
  input: DeviceRuntimeResourceUsage | undefined
): DeviceRuntimeResourceUsage | undefined {
  if (!input) {
    return undefined;
  }
  return {
    cpu_percent: input.cpu_percent,
    process_cpu_percent: input.process_cpu_percent,
    memory_used: input.memory_used,
    memory_total: input.memory_total,
    memory_percent: input.memory_percent,
    process_memory: input.process_memory,
    app_process_memory: normalizeNonNegativeFiniteNumber(input.app_process_memory),
    app_process_count: normalizeNonNegativeInteger(input.app_process_count),
    renderer_process_count: normalizeNonNegativeInteger(input.renderer_process_count),
    disk_free: input.disk_free,
    disk_total: input.disk_total,
    disk_percent: input.disk_percent,
    collected_at: input.collected_at,
    collection_error: input.collection_error
  };
}

function stripDeviceRuntimeExtendedResourceUsage(
  input: DeviceRuntimeResourceUsage | undefined
): DeviceRuntimeResourceUsage | undefined {
  if (!input) {
    return undefined;
  }
  return {
    cpu_percent: input.cpu_percent,
    process_cpu_percent: input.process_cpu_percent,
    memory_used: input.memory_used,
    memory_total: input.memory_total,
    memory_percent: input.memory_percent,
    process_memory: input.process_memory,
    disk_free: input.disk_free,
    disk_total: input.disk_total,
    disk_percent: input.disk_percent,
    collected_at: input.collected_at,
    collection_error: input.collection_error
  };
}

function hasDeviceRuntimeExtendedResourceUsage(input: DeviceRuntimeResourceUsage | undefined) {
  return (
    input?.app_process_memory !== undefined ||
    input?.app_process_count !== undefined ||
    input?.renderer_process_count !== undefined
  );
}

function isDeviceRuntimeHeartbeatResourceUsageBadRequest(error: unknown) {
  if (!(error instanceof DeviceRuntimeRequestError) || error.status !== 400) {
    return false;
  }
  const text = `${error.code ?? ''} ${error.message ?? ''}`.toLowerCase();
  return (
    text.includes('runtime_bad_request') ||
    text.includes('request body') ||
    text.includes('bad request') ||
    text.includes('请求体') ||
    text.includes('格式错误')
  );
}

async function readDiskUsage() {
  const stat = await fs.statfs(process.cwd());
  return {
    total: Number(stat.blocks) * Number(stat.bsize),
    free: Number(stat.bavail) * Number(stat.bsize)
  };
}

function buildFriendlySystemText(deviceInfo: DeviceRuntimeDeviceInfo) {
  const parts = [
    [deviceInfo.os_name, deviceInfo.os_version, deviceInfo.os_arch].filter(Boolean).join(' '),
    deviceInfo.cpu_model ? `${deviceInfo.cpu_model}${deviceInfo.cpu_cores ? `，${deviceInfo.cpu_cores}核` : ''}` : '',
    deviceInfo.memory_total ? `内存 ${Math.round(deviceInfo.memory_total / 1024 / 1024 / 1024)} GB` : ''
  ].filter(Boolean);
  return parts.join('；');
}

export function createRuntimeControlRuntime(
  options: RuntimeControlRuntimeOptions
): RuntimeControlRuntime {
  const syncIntervalMs = options.syncIntervalMs ?? 30_000;
  const maxBackoffMs = options.maxBackoffMs ?? 60_000;
  const serviceConfigured = options.serviceConfigured !== false;
  let state: RuntimeControlRuntimeSnapshot = {
    status: serviceConfigured ? 'idle' : 'disabled',
    lastError: serviceConfigured ? undefined : 'kt4_device_runtime_not_configured'
  };
  let timer: NodeJS.Timeout | undefined;
  let inflightSync: Promise<RuntimeControlRuntimeSnapshot> | null = null;
  let forcingLogout = false;
  let running = false;
  let failureCount = 0;
  let cachedDeviceInfo: DeviceRuntimeDeviceInfo | undefined;
  let cachedDeviceInfoAt = 0;
  let cachedDisk: { total: number; free: number } | undefined;
  let cachedDiskAt = 0;
  let previousCpuSnapshot: CpuSnapshot | undefined;
  let previousProcessCpuSnapshot: ProcessCpuSnapshot | undefined;
  let lastDeviceServiceLatencyMs = 0;

  function stopTimer() {
    if (timer) {
      clearTimeout(timer);
      timer = undefined;
    }
  }

  function withJitter(delayMs: number) {
    const jitter = Math.round(delayMs * 0.2 * Math.random());
    return Math.max(5_000, delayMs - jitter);
  }

  function nextBackoffDelay() {
    const delay = Math.min(maxBackoffMs, syncIntervalMs * Math.max(1, 2 ** Math.min(failureCount, 4)));
    return withJitter(delay);
  }

  async function collectDeviceInfo(now: number): Promise<DeviceRuntimeDeviceInfo> {
    if (cachedDeviceInfo && now - cachedDeviceInfoAt < 5 * 60_000) {
      return cachedDeviceInfo;
    }
    const cpus = os.cpus();
    let disk: { total: number; free: number } | undefined;
    try {
      disk = await readDiskUsage();
      cachedDisk = disk;
      cachedDiskAt = now;
    } catch {
      disk = cachedDisk;
    }
    const deviceInfo: DeviceRuntimeDeviceInfo = {
      os_name: os.type(),
      os_version: os.release(),
      os_arch: os.arch(),
      platform: process.platform,
      hostname: os.hostname(),
      cpu_model: cpus[0]?.model,
      cpu_cores: cpus.length,
      memory_total: os.totalmem(),
      disk_total: disk?.total,
      disk_free: disk?.free,
      collected_at: new Date(now).toISOString()
    };
    deviceInfo.friendly_text = buildFriendlySystemText(deviceInfo);
    cachedDeviceInfo = deviceInfo;
    cachedDeviceInfoAt = now;
    return deviceInfo;
  }

  async function collectTelemetrySnapshot(): Promise<RuntimeTelemetrySnapshot> {
    const now = Date.now();
    let deviceInfo: DeviceRuntimeDeviceInfo | undefined;
    let disk = cachedDisk;
    try {
      deviceInfo = await collectDeviceInfo(now);
      disk = {
        total: deviceInfo.disk_total ?? cachedDisk?.total ?? 0,
        free: deviceInfo.disk_free ?? cachedDisk?.free ?? 0
      };
    } catch (error) {
      deviceInfo = {
        platform: process.platform,
        os_arch: os.arch(),
        collected_at: new Date(now).toISOString(),
        collection_error: error instanceof Error ? error.message : String(error)
      };
    }

    if (!disk || now - cachedDiskAt > 2 * 60_000) {
      try {
        disk = await readDiskUsage();
        cachedDisk = disk;
        cachedDiskAt = now;
      } catch {
        disk = cachedDisk;
      }
    }

    const currentCpuSnapshot = readCpuSnapshot();
    const currentProcessCpuSnapshot = {
      usage: process.cpuUsage(),
      capturedAt: now
    };
    const cpuPercent = computeCpuPercent(previousCpuSnapshot, currentCpuSnapshot);
    const processCpuPercent = computeProcessCpuPercent(previousProcessCpuSnapshot, currentProcessCpuSnapshot);
    previousCpuSnapshot = currentCpuSnapshot;
    previousProcessCpuSnapshot = currentProcessCpuSnapshot;

    const memoryTotal = os.totalmem();
    const memoryFree = os.freemem();
    const memoryUsed = Math.max(0, memoryTotal - memoryFree);
    const processMemory = process.memoryUsage().rss;
    const diskTotal = disk?.total ?? 0;
    const diskFree = disk?.free ?? 0;
    const resourceUsageSupplement = options.resourceUsageProvider?.();
    const resourceUsage = sanitizeDeviceRuntimeResourceUsageForHeartbeat({
      cpu_percent: cpuPercent,
      process_cpu_percent: processCpuPercent,
      memory_used: memoryUsed,
      memory_total: memoryTotal,
      memory_percent: memoryTotal > 0 ? (memoryUsed / memoryTotal) * 100 : undefined,
      process_memory: processMemory,
      disk_free: diskFree || undefined,
      disk_total: diskTotal || undefined,
      disk_percent: diskTotal > 0 ? ((diskTotal - diskFree) / diskTotal) * 100 : undefined,
      ...resourceUsageSupplement,
      collected_at: new Date(now).toISOString()
    });

    return {
      deviceInfo,
      networkInfo: {
        status: 'online',
        device_latency_ms: lastDeviceServiceLatencyMs || undefined,
        network_latency_ms: lastDeviceServiceLatencyMs || undefined,
        collected_at: new Date(now).toISOString()
      },
      resourceUsage
    };
  }

  function scheduleNext(delayMs = syncIntervalMs) {
    if (!running || !serviceConfigured) {
      return;
    }
    stopTimer();
    timer = setTimeout(() => {
      void syncInternal(`desktop-runtime-heartbeat-${Date.now()}`);
    }, withJitter(delayMs));
  }

  function isUnauthorizedRuntimeError(error: unknown) {
    if (error instanceof DeviceRuntimeRequestError) {
      return error.status === 401;
    }
    const text = `${error instanceof Error ? error.message : error ?? ''}`.toLowerCase();
    return (
      text.includes('401') ||
      text.includes('auth_invalid_token') ||
      text.includes('auth_session_expired') ||
      text.includes('auth_session_replaced') ||
      text.includes('authorization token is invalid') ||
      text.includes('inactive session') ||
      text.includes('inactive token') ||
      text.includes('unauthorized') ||
      text.includes('令牌无效')
    );
  }

  function isExplicitSessionReplacedText(input: unknown) {
    const text = `${input ?? ''}`.trim().toLowerCase();
    if (!text) {
      return false;
    }
    return (
      text.includes('auth_session_replaced') ||
      text.includes('session_replaced') ||
      text.includes('session replaced') ||
      text.includes('replaced_by_new_login') ||
      text.includes('replaced_by_session') ||
      text.includes('kicked_by_new_login') ||
      text.includes('new_login') ||
      text.includes('账号已在其他位置登录') ||
      text.includes('其他终端登录') ||
      text.includes('其他设备登录') ||
      text.includes('被挤下线')
    );
  }

  function resolveAuthSessionInvalidReason(error: unknown) {
    return isExplicitSessionReplacedText(error instanceof Error ? error.message : error)
      ? 'auth_session_replaced'
      : undefined;
  }

  function setDegradedState(lastError: string, currentSessionId?: string, currentSessionPresent?: boolean) {
    state = {
      status: 'degraded',
      currentSessionId,
      currentSessionPresent,
      lastSyncAt: new Date().toISOString(),
      lastError,
      lastForcedLogoutReason: state.lastForcedLogoutReason
    };
    return state;
  }

  async function processRuntimeCommand(
    command: DeviceRuntimeCommandView,
    context: Omit<RuntimeControlCommandExecutionContext, 'reportStatus'>
  ) {
    if (!command || !command.id || !options.onCommand) {
      return;
    }
    const reportStatus = async (report: DeviceRuntimeCommandStatusReport) => {
      await options.client.reportCommandStatus(
        command.id,
        {
          ...report,
          userId: report.userId ?? context.userId,
          deviceId: report.deviceId ?? context.deviceId,
          sessionId: report.sessionId ?? context.sessionId
        },
        `${context.correlationId}-command-${command.id}-${report.status}`
      );
    };

    try {
      await reportStatus({ status: 'received' });
      await options.onCommand(command, {
        ...context,
        reportStatus
      });
    } catch (error) {
      await reportStatus({
        status: 'failed',
        errorCode: 'runtime_command_execution_failed',
        message: error instanceof Error ? error.message : String(error)
      }).catch(() => undefined);
    }
  }

  async function processRuntimeCommands(
    commands: DeviceRuntimeCommandView[] | undefined,
    context: Omit<RuntimeControlCommandExecutionContext, 'reportStatus'>
  ) {
    if (!commands?.length || !options.onCommand) {
      return;
    }
    const seen = new Set<string>();
    for (const command of commands) {
      if (!command?.id || seen.has(command.id)) {
        continue;
      }
      seen.add(command.id);
      await processRuntimeCommand(command, context);
    }
  }

  async function triggerForcedLogout(reason: string, sessionId?: string) {
    if (forcingLogout) {
      return;
    }

    forcingLogout = true;
    try {
      state = {
        status: 'failed',
        lastSyncAt: new Date().toISOString(),
        lastForcedLogoutReason: reason,
        lastError: reason
      };
      await options.onForcedLogout?.(reason, sessionId);
    } finally {
      forcingLogout = false;
    }
  }

  async function doSync(correlationId: string) {
    if (!serviceConfigured) {
      state = {
        status: 'disabled',
        lastSyncAt: new Date().toISOString(),
        lastError: 'kt4_device_runtime_not_configured'
      };
      return state;
    }

    const authSnapshot = options.authRuntime.snapshot();
    const currentSessionId = authSnapshot.session?.sessionId;

    if (
      authSnapshot.status !== 'authenticated' ||
      !authSnapshot.userId ||
      !authSnapshot.username ||
      !currentSessionId
    ) {
      state = {
        status: 'idle'
      };
      return state;
    }

    if (options.verifyAuthSession) {
      try {
        const verification = await options.verifyAuthSession(`${correlationId}-auth-session-state`);
        if (!verification.active) {
          const forcedLogoutReason = resolveAuthSessionInvalidReason(
            `${verification.reason ?? ''} ${verification.message ?? ''}`
          );
          if (forcedLogoutReason) {
            await triggerForcedLogout(forcedLogoutReason, verification.sessionId || currentSessionId);
            return state;
          }
          setDegradedState(verification.reason || 'kt4_auth_session_state_degraded', currentSessionId);
          return state;
        }
      } catch (error) {
        const forcedLogoutReason = resolveAuthSessionInvalidReason(error);
        if (forcedLogoutReason) {
          await triggerForcedLogout(forcedLogoutReason, currentSessionId);
          return state;
        }
        throw error;
      }
    }

    const telemetry = await collectTelemetrySnapshot().catch((error): RuntimeTelemetrySnapshot => ({
      deviceInfo: {
        platform: process.platform,
        os_arch: os.arch(),
        collected_at: new Date().toISOString(),
        collection_error: error instanceof Error ? error.message : String(error)
      }
    }));
    const heartbeatStartedAt = Date.now();
    const heartbeatRequest: DeviceRuntimeHeartbeatRequest = {
      sessionId: currentSessionId,
      userId: authSnapshot.userId,
      username: authSnapshot.username,
      clientId: `desktop:${authSnapshot.deviceId}`,
      clientType: 'desktop',
      deviceId: authSnapshot.deviceId,
      clientVersion: options.clientVersion,
      platform: options.platform,
      deviceInfo: telemetry.deviceInfo,
      networkInfo: telemetry.networkInfo,
      resourceUsage: telemetry.resourceUsage,
      runtimeSummary: options.runtimeSummaryProvider?.()
    };
    let heartbeat: DeviceRuntimeHeartbeatResult;
    try {
      heartbeat = await options.client.heartbeat(heartbeatRequest, correlationId);
    } catch (error) {
      if (
        !hasDeviceRuntimeExtendedResourceUsage(heartbeatRequest.resourceUsage) ||
        !isDeviceRuntimeHeartbeatResourceUsageBadRequest(error)
      ) {
        throw error;
      }
      heartbeat = await options.client.heartbeat(
        {
          ...heartbeatRequest,
          resourceUsage: stripDeviceRuntimeExtendedResourceUsage(heartbeatRequest.resourceUsage)
        },
        `${correlationId}-compat`
      );
    }
    lastDeviceServiceLatencyMs = Date.now() - heartbeatStartedAt;
    await options.onRuntimeConfig?.(heartbeat.social_keep_alive);

    if (heartbeat.session.status === 'kicked') {
      const forcedLogoutReason = heartbeat.session.kick_reason || 'kt4_runtime_session_not_active';
      const resolvedForcedLogoutReason = resolveAuthSessionInvalidReason(forcedLogoutReason);
      if (resolvedForcedLogoutReason) {
        await triggerForcedLogout(resolvedForcedLogoutReason, currentSessionId);
        return state;
      }
      setDegradedState(forcedLogoutReason, currentSessionId, false);
      return state;
    }

    await processRuntimeCommands(heartbeat.pending_commands, {
      correlationId,
      sessionId: currentSessionId,
      userId: authSnapshot.userId,
      deviceId: authSnapshot.deviceId
    });

    const clients = await options.client.listUserClients(authSnapshot.userId, correlationId);
    const currentSessionPresent = clients.clients.some((client) => client.id === currentSessionId);

    if (!currentSessionPresent) {
      setDegradedState('kt4_runtime_session_not_active', currentSessionId, false);
      return state;
    }

    state = {
      status: 'ready',
      onlineCount: clients.online_count,
      currentSessionId,
      currentSessionPresent,
      heartbeatAuthMode: heartbeat.auth_mode ?? heartbeat.session.auth_mode,
      heartbeatAuthFallback: heartbeat.auth_fallback ?? heartbeat.session.auth_fallback,
      socialKeepAlive: heartbeat.social_keep_alive,
      lastSyncAt: new Date().toISOString(),
      lastError: undefined,
      lastForcedLogoutReason: undefined
    };
    return state;
  }

  async function doSyncWithDeviceTokenRetry(correlationId: string) {
    const sessionId = options.authRuntime.snapshot().session?.sessionId;
    try {
      return await doSync(correlationId);
    } catch (error) {
      if (!isUnauthorizedRuntimeError(error)) {
        throw error;
      }
      try {
        await options.authRuntime.refreshDeviceToken();
      } catch (refreshError) {
        const forcedLogoutReason = resolveAuthSessionInvalidReason(refreshError);
        if (forcedLogoutReason) {
          await triggerForcedLogout(forcedLogoutReason, sessionId);
          return state;
        }
        return setDegradedState(
          refreshError instanceof Error ? refreshError.message : 'kt4_device_token_refresh_failed',
          sessionId
        );
      }
      try {
        return await doSync(`${correlationId}-retry`);
      } catch (retryError) {
        if (isUnauthorizedRuntimeError(retryError)) {
          const forcedLogoutReason = resolveAuthSessionInvalidReason(retryError);
          if (forcedLogoutReason) {
            await triggerForcedLogout(forcedLogoutReason, sessionId);
            return state;
          }
          return setDegradedState(
            retryError instanceof Error ? retryError.message : 'kt4_device_runtime_auth_degraded',
            sessionId
          );
        }
        throw retryError;
      }
    }
  }

  async function syncInternal(correlationId: string) {
    if (inflightSync) {
      return inflightSync;
    }

    inflightSync = doSyncWithDeviceTokenRetry(correlationId)
      .then((snapshot) => {
        failureCount = 0;
        scheduleNext(syncIntervalMs);
        return snapshot;
      })
      .catch((error) => {
        failureCount += 1;
        state = {
          status: 'degraded',
          lastSyncAt: new Date().toISOString(),
          lastError: error instanceof Error ? error.message : 'kt4_runtime_control_sync_failed',
          lastForcedLogoutReason: state.lastForcedLogoutReason
        };
        scheduleNext(nextBackoffDelay());
        return state;
      })
      .finally(() => {
        inflightSync = null;
      });

    return inflightSync;
  }

  return {
    snapshot() {
      return state;
    },
    start() {
      running = true;
      stopTimer();

      if (!serviceConfigured) {
        state = {
          status: 'disabled',
          lastError: 'kt4_device_runtime_not_configured'
        };
        return state;
      }

      const authSnapshot = options.authRuntime.snapshot();
      if (authSnapshot.status !== 'authenticated') {
        state = {
          status: 'idle'
        };
        return state;
      }

      scheduleNext(syncIntervalMs);

      return state;
    },
    stop() {
      running = false;
      stopTimer();
      return state;
    },
    clear() {
      running = false;
      stopTimer();
      failureCount = 0;
      state = {
        status: serviceConfigured ? 'idle' : 'disabled',
        lastError: serviceConfigured ? undefined : 'kt4_device_runtime_not_configured'
      };
      return state;
    },
    async sync(correlationId) {
      return syncInternal(correlationId);
    }
  };
}
