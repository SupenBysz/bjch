import type { DesktopConsumptionModePolicyV1, Kt4ConsumptionModeCodeV1 } from '@kt4/contracts';
import type { ConsumptionModeClient } from '@kt4/communication';
import type { AuthRuntime } from './auth-runtime';
import type { RuntimeIdentityRuntime } from './runtime-identity';

export interface DesktopConsumptionModeRuntimeSnapshot {
  status: 'idle' | 'ready' | 'failed';
  policy?: DesktopConsumptionModePolicyV1;
  autoSelectedMode?: Kt4ConsumptionModeCodeV1;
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
  setAutoSelectedMode(
    selectedMode: Kt4ConsumptionModeCodeV1 | null | undefined,
    correlationId: string
  ): DesktopConsumptionModeRuntimeSnapshot;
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

  function normalizeAutoSelectedMode(value: Kt4ConsumptionModeCodeV1 | null | undefined) {
    return value === 'character' || value === 'port' || value === 'day' ? value : undefined;
  }

  function applyAutoSelectedMode(policy: DesktopConsumptionModePolicyV1 | undefined) {
    const selectedMode = normalizeAutoSelectedMode(state.autoSelectedMode);
    if (!policy || !selectedMode || policy.lockedReason === 'locked_by_institution') {
      return policy;
    }
    if (!policy.availableModes.includes(selectedMode)) {
      return policy;
    }
    return {
      ...policy,
      autoSelectedMode: selectedMode,
      effectiveMode: selectedMode
    };
  }

  function snapshotWithAutoSelectedMode(): DesktopConsumptionModeRuntimeSnapshot {
    return {
      ...state,
      policy: applyAutoSelectedMode(state.policy)
    };
  }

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
      const autoSelectedMode = state.autoSelectedMode;
      state = {
        status: 'ready',
        policy,
        autoSelectedMode,
        lastSyncAt: new Date().toISOString()
      };
    } catch (error) {
      const previousPolicy = state.policy;
      const autoSelectedMode = state.autoSelectedMode;
      state = {
        status: 'failed',
        policy: previousPolicy,
        autoSelectedMode,
        lastError: error instanceof Error ? error.message : 'desktop_consumption_mode_sync_failed',
        lastSyncAt: new Date().toISOString()
      };
    }

    return snapshotWithAutoSelectedMode();
  }

  return {
    snapshot() {
      return snapshotWithAutoSelectedMode();
    },
    sync(correlationId) {
      return resolvePolicy(correlationId);
    },
    switchMode(selectedMode, correlationId) {
      state = {
        ...state,
        autoSelectedMode: undefined
      };
      return resolvePolicy(correlationId, selectedMode);
    },
    setAutoSelectedMode(selectedMode, correlationId) {
      state = {
        ...state,
        autoSelectedMode: normalizeAutoSelectedMode(selectedMode),
        lastSyncAt: new Date().toISOString()
      };
      void correlationId;
      return snapshotWithAutoSelectedMode();
    },
    clear() {
      state = {
        status: 'idle'
      };
      return state;
    }
  };
}
