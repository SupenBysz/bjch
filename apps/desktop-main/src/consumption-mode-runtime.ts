import type { DesktopConsumptionModePolicyV1, Kt4ConsumptionModeCodeV1 } from '@kt4/contracts';
import type { ConsumptionModeClient } from '@kt4/communication';
import type { AuthRuntime } from './auth-runtime';
import type { RuntimeIdentityRuntime } from './runtime-identity';

export interface DesktopConsumptionModeRuntimeSnapshot {
  status: 'idle' | 'loading' | 'ready' | 'failed';
  loading: boolean;
  policy?: DesktopConsumptionModePolicyV1;
  institutionId?: string;
  teamId?: string;
  memberId?: string;
  selectedMode?: Kt4ConsumptionModeCodeV1 | null;
  effectiveMode?: Kt4ConsumptionModeCodeV1 | null;
  effectiveOrder?: Kt4ConsumptionModeCodeV1[];
  usableModes?: Kt4ConsumptionModeCodeV1[];
  configurableModes?: Kt4ConsumptionModeCodeV1[];
  editable?: boolean;
  resolution?: DesktopConsumptionModePolicyV1['resolution'];
  loadedAt?: string;
  lastSyncAt?: string;
  lastError?: string;
  error?: string;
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
    status: 'idle',
    loading: false
  };
  let syncInFlight: Promise<DesktopConsumptionModeRuntimeSnapshot> | null = null;

  function buildSnapshotFromPolicy(policy: DesktopConsumptionModePolicyV1): DesktopConsumptionModeRuntimeSnapshot {
    const loadedAt = new Date().toISOString();
    return {
      status: 'ready',
      loading: false,
      policy,
      institutionId: policy.institutionId,
      teamId: policy.teamId,
      memberId: policy.memberId,
      selectedMode: policy.selectedMode ?? null,
      effectiveMode: policy.effectiveMode ?? null,
      effectiveOrder: policy.effectiveOrder ?? [],
      usableModes: policy.usableModes ?? policy.resolution?.usableModes ?? [],
      configurableModes: policy.configurableModes ?? [],
      editable: policy.editable,
      resolution: policy.resolution,
      loadedAt,
      lastSyncAt: loadedAt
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
        status: 'idle',
        loading: false
      };
      return state;
    }

    try {
      state = {
        ...state,
        status: 'loading',
        loading: true,
        lastError: undefined,
        error: undefined
      };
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
      state = buildSnapshotFromPolicy(policy);
    } catch (error) {
      const previousPolicy = state.policy;
      const lastSyncAt = new Date().toISOString();
      const message = error instanceof Error ? error.message : 'desktop_consumption_mode_sync_failed';
      state = {
        status: 'failed',
        loading: false,
        policy: previousPolicy,
        institutionId: previousPolicy?.institutionId,
        teamId: previousPolicy?.teamId,
        memberId: previousPolicy?.memberId,
        selectedMode: previousPolicy?.selectedMode ?? null,
        effectiveMode: previousPolicy?.effectiveMode ?? null,
        effectiveOrder: previousPolicy?.effectiveOrder ?? [],
        usableModes: previousPolicy?.usableModes ?? previousPolicy?.resolution?.usableModes ?? [],
        configurableModes: previousPolicy?.configurableModes ?? [],
        editable: previousPolicy?.editable,
        resolution: previousPolicy?.resolution,
        loadedAt: state.loadedAt,
        lastError: message,
        error: message,
        lastSyncAt
      };
    }

    return state;
  }

  return {
    snapshot() {
      return state;
    },
    sync(correlationId) {
      if (syncInFlight) {
        return syncInFlight;
      }
      syncInFlight = resolvePolicy(correlationId).finally(() => {
        syncInFlight = null;
      });
      return syncInFlight;
    },
    switchMode(selectedMode, correlationId) {
      return resolvePolicy(correlationId, selectedMode);
    },
    clear() {
      state = {
        status: 'idle',
        loading: false
      };
      syncInFlight = null;
      return state;
    }
  };
}
