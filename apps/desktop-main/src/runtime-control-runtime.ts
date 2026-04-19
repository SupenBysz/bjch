import type { AuthRuntime } from './auth-runtime';
import type { RuntimeControlClient } from '@kt4/communication';

export interface RuntimeControlRuntimeSnapshot {
  status: 'idle' | 'ready' | 'failed';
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
  client: RuntimeControlClient;
  authRuntime: AuthRuntime;
  clientVersion: string;
  platform: string;
  syncIntervalMs?: number;
  onForcedLogout?: (reason: string) => Promise<void> | void;
}

export function createRuntimeControlRuntime(
  options: RuntimeControlRuntimeOptions
): RuntimeControlRuntime {
  const syncIntervalMs = options.syncIntervalMs ?? 5_000;
  let state: RuntimeControlRuntimeSnapshot = {
    status: 'idle'
  };
  let timer: NodeJS.Timeout | undefined;
  let inflightSync: Promise<RuntimeControlRuntimeSnapshot> | null = null;
  let forcingLogout = false;

  function stopTimer() {
    if (timer) {
      clearInterval(timer);
      timer = undefined;
    }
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

  return {
    snapshot() {
      return state;
    },
    start() {
      stopTimer();

      const authSnapshot = options.authRuntime.snapshot();
      if (authSnapshot.status !== 'authenticated') {
        state = {
          status: 'idle'
        };
        return state;
      }

      timer = setInterval(() => {
        void this.sync(`desktop-runtime-heartbeat-${Date.now()}`);
      }, syncIntervalMs);

      return state;
    },
    stop() {
      stopTimer();
      return state;
    },
    clear() {
      stopTimer();
      state = {
        status: 'idle'
      };
      return state;
    },
    async sync(correlationId) {
      if (inflightSync) {
        return inflightSync;
      }

      inflightSync = doSync(correlationId).catch((error) => {
        state = {
          status: 'failed',
          lastSyncAt: new Date().toISOString(),
          lastError: error instanceof Error ? error.message : 'kt4_runtime_control_sync_failed',
          lastForcedLogoutReason: state.lastForcedLogoutReason
        };
        return state;
      }).finally(() => {
        inflightSync = null;
      });

      return inflightSync;
    }
  };
}
