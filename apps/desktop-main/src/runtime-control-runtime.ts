import type { AuthRuntime } from './auth-runtime';
import { DeviceRuntimeRequestError, type DeviceRuntimeClient } from '@kt4/communication';

export interface RuntimeControlRuntimeSnapshot {
  status: 'idle' | 'ready' | 'degraded' | 'disabled' | 'failed';
  onlineCount?: number;
  currentSessionId?: string;
  currentSessionPresent?: boolean;
  lastSyncAt?: string;
  lastError?: string;
  lastForcedLogoutReason?: string;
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
  onForcedLogout?: (reason: string) => Promise<void> | void;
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

  async function triggerForcedLogout(reason: string) {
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
      await options.onForcedLogout?.(reason);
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
      await triggerForcedLogout(forcedLogoutReason);
      return state;
    }

    const clients = await options.client.listUserClients(authSnapshot.userId, correlationId);
    const currentSessionPresent = clients.clients.some((client) => client.id === currentSessionId);

    if (!currentSessionPresent) {
      await triggerForcedLogout('kt4_runtime_session_not_active');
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
    try {
      return await doSync(correlationId);
    } catch (error) {
      if (!isUnauthorizedRuntimeError(error)) {
        throw error;
      }
      await options.authRuntime.refreshDeviceToken();
      return doSync(`${correlationId}-retry`);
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
