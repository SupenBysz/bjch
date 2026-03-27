import type { Kt3EntitlementSnapshotV1 } from '@kt3/contracts';
import type { EntitlementClient } from '@kt3/communication';
import type { AuthRuntime } from './auth-runtime';

export interface DesktopEntitlementRuntimeSnapshot {
  status: 'idle' | 'ready' | 'failed';
  snapshot?: Kt3EntitlementSnapshotV1;
  lastSyncAt?: string;
  lastError?: string;
}

export interface EntitlementRuntime {
  snapshot(): DesktopEntitlementRuntimeSnapshot;
  sync(correlationId: string): Promise<DesktopEntitlementRuntimeSnapshot>;
  clear(): DesktopEntitlementRuntimeSnapshot;
}

interface EntitlementRuntimeOptions {
  client: EntitlementClient;
  authRuntime: AuthRuntime;
}

export function createEntitlementRuntime(options: EntitlementRuntimeOptions): EntitlementRuntime {
  let state: DesktopEntitlementRuntimeSnapshot = {
    status: 'idle'
  };

  return {
    snapshot() {
      return state;
    },
    async sync(correlationId) {
      const authSnapshot = options.authRuntime.snapshot();
      const accessToken = options.authRuntime.getAccessToken();

      if (authSnapshot.status !== 'authenticated' || !accessToken) {
        state = {
          status: 'idle'
        };
        return state;
      }

      try {
        const snapshot = await options.client.getSnapshot(accessToken, authSnapshot.deviceId, correlationId);
        state = {
          status: 'ready',
          snapshot,
          lastSyncAt: new Date().toISOString()
        };
      } catch (error) {
        state = {
          status: 'failed',
          lastError: error instanceof Error ? error.message : 'kt3_entitlement_sync_failed',
          lastSyncAt: new Date().toISOString()
        };
      }

      return state;
    },
    clear() {
      state = {
        status: 'idle'
      };
      return state;
    }
  };
}
