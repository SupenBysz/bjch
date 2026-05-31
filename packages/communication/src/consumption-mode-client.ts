import type {
  DesktopConsumptionModePolicyV1,
  Kt4ConsumptionModeCodeV1
} from '@kt4/contracts';
import {
  createKt4Gateway,
  mergeKt4IdentityProjection,
  resolveKt4MemberId,
  resolveKt4TenantId,
  type Kt4IdentityProjection
} from './kt4-client';
import type { ServiceClient } from './client';

interface BillingResolvedPolicyEnvelope {
  institutionId: string;
  platformAllowedModes: Kt4ConsumptionModeCodeV1[];
  platformDefaultMode: Kt4ConsumptionModeCodeV1;
  institutionAllowedModes: Kt4ConsumptionModeCodeV1[];
  institutionDefaultMode: Kt4ConsumptionModeCodeV1;
  memberCanSwitch: boolean;
  memberAvailableModes?: Kt4ConsumptionModeCodeV1[];
  memberSelectedMode?: Kt4ConsumptionModeCodeV1;
  memberConsumptionOrder?: Kt4ConsumptionModeCodeV1[];
  configuredOrder?: Kt4ConsumptionModeCodeV1[];
  effectiveOrder?: Kt4ConsumptionModeCodeV1[];
  effectiveMode: Kt4ConsumptionModeCodeV1;
  editable: boolean;
  lockedReason?: string;
}

export interface ConsumptionModeClientOptions {
  baseUrl: string;
  defaultIdentity?: Kt4IdentityProjection;
  defaultHeaders?: Record<string, string>;
}

export interface ConsumptionModeClient extends ServiceClient {
  getMyPolicy(
    accessToken: string,
    deviceId: string,
    correlationId: string,
    identity?: Kt4IdentityProjection
  ): Promise<DesktopConsumptionModePolicyV1>;
  switchMyMode(
    accessToken: string,
    deviceId: string,
    correlationId: string,
    selectedMode: Kt4ConsumptionModeCodeV1,
    identity?: Kt4IdentityProjection
  ): Promise<DesktopConsumptionModePolicyV1>;
}

function mapResolvedPolicy(input: BillingResolvedPolicyEnvelope): DesktopConsumptionModePolicyV1 {
  const availableModes =
    input.memberAvailableModes?.length
      ? input.memberAvailableModes
      : input.institutionAllowedModes?.length > 0
        ? input.institutionAllowedModes
        : input.platformAllowedModes;

  return {
    institutionId: input.institutionId,
    availableModes,
    memberAvailableModes: input.memberAvailableModes,
    defaultMode: input.institutionDefaultMode || input.platformDefaultMode,
    memberCanSwitch: Boolean(input.memberCanSwitch),
    selectedMode: input.memberSelectedMode,
    configuredOrder: input.memberConsumptionOrder?.length ? input.memberConsumptionOrder : input.configuredOrder,
    effectiveOrder: input.effectiveOrder?.length ? input.effectiveOrder : [input.effectiveMode],
    effectiveMode: input.effectiveMode,
    editable: Boolean(input.editable),
    lockedReason: input.lockedReason
  };
}

function buildBillingHeaders(
  accessToken: string,
  deviceId: string,
  identity?: Kt4IdentityProjection,
  defaultHeaders?: Record<string, string>
) {
  const tenantId = resolveKt4TenantId(identity);
  const memberId = resolveKt4MemberId(identity);
  return {
    Authorization: `Bearer ${accessToken}`,
    'X-KTC-Device-Id': deviceId,
    'X-KT4-Tenant-Id': tenantId,
    'X-KT4-Tenant-Scope-Type': 'institution',
    'X-KT4-Actor-Id': memberId,
    ...(defaultHeaders ?? {})
  };
}

export function createConsumptionModeClient(options: ConsumptionModeClientOptions): ConsumptionModeClient {
  const gateway = createKt4Gateway({
    baseUrl: options.baseUrl,
    defaultHeaders: options.defaultHeaders,
    serviceName: 'kt4-billing-service'
  });

  return {
    info() {
      return {
        serviceName: 'kt4-billing-service',
        baseUrl: options.baseUrl
      };
    },
    async getMyPolicy(accessToken, deviceId, correlationId, identity) {
      const mergedIdentity = mergeKt4IdentityProjection(options.defaultIdentity, identity);
      const response = await gateway.send<never, BillingResolvedPolicyEnvelope>({
        method: 'GET',
        endpoint: '/api/v1/billing/my/mode-policy',
        correlationId,
        headers: buildBillingHeaders(accessToken, deviceId, mergedIdentity, options.defaultHeaders)
      });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? response.code ?? 'kt4_consumption_mode_policy_failed');
      }

      return mapResolvedPolicy(response.data);
    },
    async switchMyMode(accessToken, deviceId, correlationId, selectedMode, identity) {
      const mergedIdentity = mergeKt4IdentityProjection(options.defaultIdentity, identity);
      const response = await gateway.send<{ selectedMode: Kt4ConsumptionModeCodeV1 }, BillingResolvedPolicyEnvelope>({
        method: 'PUT',
        endpoint: '/api/v1/billing/my/mode-policy',
        correlationId,
        headers: buildBillingHeaders(accessToken, deviceId, mergedIdentity, options.defaultHeaders),
        payload: {
          selectedMode
        }
      });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? response.code ?? 'kt4_consumption_mode_switch_failed');
      }

      return mapResolvedPolicy(response.data);
    }
  };
}
