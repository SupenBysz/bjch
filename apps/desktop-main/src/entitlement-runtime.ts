import type { DesktopResourceSnapshotV1, Kt3EntitlementSnapshotV1 } from '@kt4/contracts';
import type { EntitlementClient } from '@kt4/communication';
import type { AuthRuntime } from './auth-runtime';
import type { RuntimeIdentityRuntime } from './runtime-identity';

export interface DesktopEntitlementRuntimeSnapshot {
  status: 'idle' | 'ready' | 'failed';
  resource?: DesktopResourceSnapshotV1;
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
  identityRuntime: RuntimeIdentityRuntime;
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
        const result = await options.client.getState(
          accessToken,
          authSnapshot.deviceId,
          correlationId,
          identitySnapshot.identity
        );
        state = {
          status: 'ready',
          resource: result.resource,
          snapshot: result.snapshot,
          lastSyncAt: new Date().toISOString()
        };
      } catch (error) {
        state = {
          status: 'failed',
          lastError: error instanceof Error ? error.message : 'desktop_resource_sync_failed',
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
