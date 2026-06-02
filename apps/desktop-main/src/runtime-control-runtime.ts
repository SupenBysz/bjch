import type { AuthRuntime } from './auth-runtime';
import {
  DeviceRuntimeRequestError,
  type DeviceRuntimeClient,
  type DeviceRuntimeCommandStatusReport,
  type DeviceRuntimeCommandView
} from '@kt4/communication';

export interface RuntimeControlRuntimeSnapshot {
  status: 'idle' | 'ready' | 'degraded' | 'disabled' | 'failed';
  onlineCount?: number;
  currentSessionId?: string;
  currentSessionPresent?: boolean;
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
    return `${error instanceof Error ? error.message : error ?? ''}`.toLowerCase().includes('401');
  }

  function isAuthSessionInvalidError(error: unknown) {
    const text = `${error instanceof Error ? error.message : error ?? ''}`.toLowerCase();
    return (
      text.includes('401') ||
      text.includes('auth_invalid_token') ||
      text.includes('auth_session_expired') ||
      text.includes('auth_refresh_expired') ||
      text.includes('auth_session_replaced') ||
      text.includes('session replaced') ||
      text.includes('replaced_by_new_login') ||
      text.includes('authorization token is invalid') ||
      text.includes('inactive session') ||
      text.includes('inactive token') ||
      text.includes('unauthorized')
    );
  }

  function resolveAuthSessionInvalidReason(error: unknown) {
    const text = `${error instanceof Error ? error.message : error ?? ''}`.toLowerCase();
    if (
      text.includes('auth_session_replaced') ||
      text.includes('session replaced') ||
      text.includes('replaced_by_new_login') ||
      text.includes('new_login') ||
      text.includes('账号已在其他位置登录')
    ) {
      return 'auth_session_replaced';
    }
    return 'auth_session_expired';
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
          await triggerForcedLogout(
            verification.reason || 'auth_session_expired',
            verification.sessionId || currentSessionId
          );
          return state;
        }
      } catch (error) {
        if (isAuthSessionInvalidError(error)) {
          await triggerForcedLogout(resolveAuthSessionInvalidReason(error), currentSessionId);
          return state;
        }
        throw error;
      }
    }

    const heartbeat = await options.client.heartbeat(
      {
        sessionId: currentSessionId,
        userId: authSnapshot.userId,
        username: authSnapshot.username,
        clientId: `desktop:${authSnapshot.deviceId}`,
        clientType: 'desktop',
        deviceId: authSnapshot.deviceId,
        clientVersion: options.clientVersion,
        platform: options.platform
      },
      correlationId
    );

    if (heartbeat.session.status === 'kicked') {
      const forcedLogoutReason = heartbeat.session.kick_reason || 'kt4_runtime_session_not_active';
      await triggerForcedLogout(forcedLogoutReason, currentSessionId);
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
      await triggerForcedLogout('kt4_runtime_session_not_active', currentSessionId);
      return state;
    }

    state = {
      status: 'ready',
      onlineCount: clients.online_count,
      currentSessionId,
      currentSessionPresent,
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
        if (isAuthSessionInvalidError(refreshError)) {
          await triggerForcedLogout('auth_session_expired', sessionId);
          return state;
        }
        throw refreshError;
      }
      try {
        return await doSync(`${correlationId}-retry`);
      } catch (retryError) {
        if (isUnauthorizedRuntimeError(retryError)) {
          await triggerForcedLogout('auth_session_expired', sessionId);
          return state;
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
