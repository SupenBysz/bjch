import type { DesktopConsumptionModePolicyV1, Kt4ConsumptionModeCodeV1 } from '@kt4/contracts';
import type { ConsumptionModeClient } from '@kt4/communication';
import type { AuthRuntime } from './auth-runtime';
import type { RuntimeIdentityRuntime } from './runtime-identity';

export interface DesktopConsumptionModeRuntimeSnapshot {
  status: 'idle' | 'ready' | 'failed';
  policy?: DesktopConsumptionModePolicyV1;
  lastSyncAt?: string;
  lastError?: string;
}

export interface ConsumptionModeRuntime {
  snapshot(): DesktopConsumptionModeRuntimeSnapshot;
  sync(correlationId: string): Promise<DesktopConsumptionModeRuntimeSnapshot>;
  switchMode(
    selectedMode: Kt4ConsumptionModeCodeV1,
    correlationId: string
  ): Promise<DesktopConsumptionModeRuntimeSnapshot>;
  clear(): DesktopConsumptionModeRuntimeSnapshot;
}

interface ConsumptionModeRuntimeOptions {
  client: ConsumptionModeClient;
  authRuntime: AuthRuntime;
  identityRuntime: RuntimeIdentityRuntime;
}

export function createConsumptionModeRuntime(options: ConsumptionModeRuntimeOptions): ConsumptionModeRuntime {
  let state: DesktopConsumptionModeRuntimeSnapshot = {
    status: 'idle'
  };

  async function resolvePolicy(
    correlationId: string,
    selectedMode?: Kt4ConsumptionModeCodeV1
  ): Promise<DesktopConsumptionModeRuntimeSnapshot> {
    const authSnapshot = options.authRuntime.snapshot();
    const accessToken = options.authRuntime.getAccessToken();
    const identitySnapshot = options.identityRuntime.snapshot();

    if (
      authSnapshot.status !== 'authenticated' ||
      !accessToken ||
      identitySnapshot.status !== 'ready' ||
      !identitySnapshot.identity
    ) {
      state = {
        status: 'idle'
      };
      return state;
    }

    try {
      const policy = selectedMode
        ? await options.client.switchMyMode(
            accessToken,
            authSnapshot.deviceId,
            correlationId,
            selectedMode,
            identitySnapshot.identity
          )
        : await options.client.getMyPolicy(
            accessToken,
            authSnapshot.deviceId,
            correlationId,
            identitySnapshot.identity
          );
      state = {
        status: 'ready',
        policy,
        lastSyncAt: new Date().toISOString()
      };
    } catch (error) {
      const previousPolicy = state.policy;
      state = {
        status: 'failed',
        policy: previousPolicy,
        lastError: error instanceof Error ? error.message : 'desktop_consumption_mode_sync_failed',
        lastSyncAt: new Date().toISOString()
      };
    }

    return state;
  }

  return {
    snapshot() {
      return state;
    },
    sync(correlationId) {
      return resolvePolicy(correlationId);
    },
    switchMode(selectedMode, correlationId) {
      return resolvePolicy(correlationId, selectedMode);
    },
    clear() {
      state = {
        status: 'idle'
      };
      return state;
    }
  };
}
