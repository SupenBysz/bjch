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
import type { BusinessDnsBaseFetch } from './business-dns';

interface BillingResolvedPolicyEnvelope {
  institutionId: string;
  teamId?: string;
  memberId?: string;
  platformAllowedModes?: Array<Kt4ConsumptionModeCodeV1 | string>;
  platformDefaultMode?: Kt4ConsumptionModeCodeV1 | string;
  institutionAllowedModes?: Array<Kt4ConsumptionModeCodeV1 | string>;
  institutionDefaultMode?: Kt4ConsumptionModeCodeV1 | string;
  memberCanSwitch: boolean;
  memberAvailableModes?: Array<Kt4ConsumptionModeCodeV1 | string>;
  memberSelectedMode?: Kt4ConsumptionModeCodeV1 | string;
  memberConsumptionOrder?: Array<Kt4ConsumptionModeCodeV1 | string>;
  configuredOrder?: Array<Kt4ConsumptionModeCodeV1 | string>;
  effectiveOrder?: Array<Kt4ConsumptionModeCodeV1 | string>;
  effectiveMode?: Kt4ConsumptionModeCodeV1 | string | null;
  usableModes?: Array<Kt4ConsumptionModeCodeV1 | string>;
  configurableModes?: Array<Kt4ConsumptionModeCodeV1 | string>;
  editable: boolean;
  lockedReason?: string;
  resolution?: {
    source?: string;
    reason?: string;
    usableModes?: Array<Kt4ConsumptionModeCodeV1 | string>;
  };
}

export interface ConsumptionModeClientOptions {
  baseUrl: string;
  defaultIdentity?: Kt4IdentityProjection;
  defaultHeaders?: Record<string, string>;
  fetchImpl?: BusinessDnsBaseFetch;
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

function normalizeConsumptionModeCode(value: unknown): Kt4ConsumptionModeCodeV1 | undefined {
  return value === 'character' || value === 'port' || value === 'day' ? value : undefined;
}

function normalizeConsumptionModeList(values: unknown): Kt4ConsumptionModeCodeV1[] {
  if (!Array.isArray(values)) {
    return [];
  }
  const normalized: Kt4ConsumptionModeCodeV1[] = [];
  for (const value of values) {
    const code = normalizeConsumptionModeCode(value);
    if (code && !normalized.includes(code)) {
      normalized.push(code);
    }
  }
  return normalized;
}

function resolveEffectiveConsumptionMode(input: {
  effectiveMode?: Kt4ConsumptionModeCodeV1;
  effectiveOrder: Kt4ConsumptionModeCodeV1[];
  usableModes: Kt4ConsumptionModeCodeV1[];
}): Kt4ConsumptionModeCodeV1 | undefined {
  if (input.effectiveMode) {
    return input.effectiveMode;
  }
  if (input.effectiveOrder.length > 0) {
    return input.effectiveOrder[0];
  }
  return input.usableModes.length === 1 ? input.usableModes[0] : undefined;
}

function mapResolvedPolicy(input: BillingResolvedPolicyEnvelope): DesktopConsumptionModePolicyV1 {
  const memberAvailableModes = Array.isArray(input.memberAvailableModes)
    ? normalizeConsumptionModeList(input.memberAvailableModes)
    : undefined;
  const institutionAllowedModes = normalizeConsumptionModeList(input.institutionAllowedModes);
  const platformAllowedModes = normalizeConsumptionModeList(input.platformAllowedModes);
  const availableModes =
    memberAvailableModes !== undefined
      ? memberAvailableModes
      : institutionAllowedModes.length > 0
        ? institutionAllowedModes
        : platformAllowedModes;
  const effectiveMode = normalizeConsumptionModeCode(input.effectiveMode);
  const effectiveOrder = normalizeConsumptionModeList(input.effectiveOrder);
  const memberConsumptionOrder = normalizeConsumptionModeList(input.memberConsumptionOrder);
  const configuredPolicyOrder = normalizeConsumptionModeList(input.configuredOrder);
  const configuredOrder = memberConsumptionOrder.length ? memberConsumptionOrder : configuredPolicyOrder;
  const defaultMode =
    normalizeConsumptionModeCode(input.institutionDefaultMode) ??
    normalizeConsumptionModeCode(input.platformDefaultMode);
  const usableModes = normalizeConsumptionModeList(
    Array.isArray(input.usableModes) ? input.usableModes : input.resolution?.usableModes
  );
  const configurableModes = normalizeConsumptionModeList(input.configurableModes);
  const resolvedEffectiveMode = resolveEffectiveConsumptionMode({
    effectiveMode,
    effectiveOrder,
    usableModes
  });

  return {
    institutionId: input.institutionId,
    ...(input.teamId ? { teamId: input.teamId } : {}),
    ...(input.memberId ? { memberId: input.memberId } : {}),
    availableModes,
    memberAvailableModes,
    ...(defaultMode ? { defaultMode } : {}),
    memberCanSwitch: Boolean(input.memberCanSwitch),
    selectedMode: normalizeConsumptionModeCode(input.memberSelectedMode),
    configuredOrder,
    effectiveOrder: effectiveOrder.length ? effectiveOrder : resolvedEffectiveMode ? [resolvedEffectiveMode] : [],
    usableModes,
    configurableModes,
    ...(resolvedEffectiveMode ? { effectiveMode: resolvedEffectiveMode } : {}),
    editable: Boolean(input.editable),
    lockedReason: input.lockedReason,
    ...(input.resolution
      ? {
          resolution: {
            source: input.resolution.source,
            reason: input.resolution.reason,
            usableModes
          }
        }
      : {})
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
    serviceName: 'kt4-billing-service',
    fetchImpl: options.fetchImpl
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
