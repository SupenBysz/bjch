import { createKt4Gateway, type Kt4IdentityProjection } from '@kt4/communication';
import type { AuthRuntime } from './auth-runtime';

interface OrgMemberContext {
  member: {
    userId: string;
    username: string;
  };
  activeTenant: {
    id: string;
  };
  permissions: string[];
  activeContext?: {
    id: string;
    teamId?: string;
    institutionId?: string;
    name?: string;
  };
  source?: string;
}

export interface RuntimeIdentityProjection extends Kt4IdentityProjection {
  userId: string;
  username: string;
  memberId: string;
  tenantId: string;
  customerId?: string;
  permissions: string[];
  source?: string;
}

export interface RuntimeIdentitySnapshot {
  status: 'idle' | 'ready' | 'failed';
  deviceId: string;
  identity?: RuntimeIdentityProjection;
  lastSyncAt?: string;
  lastError?: string;
}

export interface RuntimeIdentityRuntime {
  deviceId(): string;
  snapshot(): RuntimeIdentitySnapshot;
  sync(correlationId: string): Promise<RuntimeIdentitySnapshot>;
  clear(): RuntimeIdentitySnapshot;
}

interface RuntimeIdentityRuntimeOptions {
  baseUrl: string;
  authRuntime: AuthRuntime;
}

export function createRuntimeIdentityRuntime(
  options: RuntimeIdentityRuntimeOptions
): RuntimeIdentityRuntime {
  const gateway = createKt4Gateway({
    baseUrl: options.baseUrl
  });

  let state: RuntimeIdentitySnapshot = {
    status: 'idle',
    deviceId: options.authRuntime.snapshot().deviceId
  };

  return {
    deviceId() {
      return options.authRuntime.snapshot().deviceId;
    },
    snapshot() {
      return state;
    },
    async sync(correlationId) {
      const authSnapshot = options.authRuntime.snapshot();
      const accessToken = options.authRuntime.getAccessToken();
      const deviceId = authSnapshot.deviceId;

      if (authSnapshot.status !== 'authenticated' || !accessToken || !authSnapshot.userId) {
        state = {
          status: 'idle',
          deviceId
        };
        return state;
      }

      const query = new URLSearchParams();
      query.set('clientType', 'desktop-client');
      if (authSnapshot.activeContext?.id) {
        query.set('activeContextId', authSnapshot.activeContext.id);
      }

      const response = await gateway.send<never, OrgMemberContext>({
        method: 'GET',
        endpoint: `/api/v1/org/members/${encodeURIComponent(authSnapshot.userId)}/context?${query.toString()}`,
        correlationId,
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'X-KTC-Device-Id': deviceId
        }
      });

      if (!response.success || !response.data?.member?.userId || !response.data?.activeTenant?.id) {
        state = {
          status: 'failed',
          deviceId,
          lastSyncAt: new Date().toISOString(),
          lastError: response.error ?? response.code ?? 'kt4_org_context_failed'
        };
        return state;
      }

      state = {
        status: 'ready',
        deviceId,
        lastSyncAt: new Date().toISOString(),
        identity: {
          userId: authSnapshot.userId,
          username: response.data.member.username || authSnapshot.username || response.data.member.userId,
          memberId: response.data.member.userId,
          tenantId: response.data.activeTenant.id,
          customerId: response.data.activeContext?.teamId,
          permissions: Array.isArray(response.data.permissions) ? response.data.permissions : [],
          source: response.data.source
        }
      };

      return state;
    },
    clear() {
      state = {
        status: 'idle',
        deviceId: options.authRuntime.snapshot().deviceId
      };
      return state;
    }
  };
}
