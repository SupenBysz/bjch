import type {
  Kt3AccountSlotCheckRequestV1,
  Kt3AccountSlotCheckResponseV1,
  Kt3EntitlementSnapshotV1,
  Kt3TranslationCheckRequestV1,
  Kt3TranslationCheckResponseV1
} from '@kt3/contracts';
import { createCommunicationGatewaySkeleton, createGetRequest, createPostRequest, type ServiceClient } from './client';
import {
  createKt4Gateway,
  type Kt4ContractMode,
  type Kt4IdentityProjection,
  resolveKt4MemberId
} from './kt4-client';

export interface EntitlementClientOptions {
  baseUrl: string;
  contractMode?: Kt4ContractMode;
  defaultIdentity?: Kt4IdentityProjection;
  defaultHeaders?: Record<string, string>;
}

interface Kt4Summary {
  member_id: string;
  resource_mode: string;
  primary_quota: number;
  quota_unit: string;
  status: string;
  source: string;
}

interface Kt4Eligibility {
  member_id: string;
  can_login: boolean;
  can_chat: boolean;
  blocked: boolean;
  reason: string;
  suggested_action: string;
  source: string;
}

export interface EntitlementClient extends ServiceClient {
  getSnapshot(
    accessToken: string,
    deviceId: string,
    correlationId: string,
    identity?: Kt4IdentityProjection
  ): Promise<Kt3EntitlementSnapshotV1>;
  checkTranslation(
    accessToken: string,
    deviceId: string,
    correlationId: string,
    request: Kt3TranslationCheckRequestV1,
    identity?: Kt4IdentityProjection
  ): Promise<Kt3TranslationCheckResponseV1>;
  checkAccountSlot(
    accessToken: string,
    deviceId: string,
    correlationId: string,
    request: Kt3AccountSlotCheckRequestV1,
    identity?: Kt4IdentityProjection
  ): Promise<Kt3AccountSlotCheckResponseV1>;
}

function resolveConsumeMode(summary: Kt4Summary) {
  switch (summary.quota_unit) {
    case 'days':
      return 1;
    case 'ports':
      return 3;
    case 'chars':
    default:
      return 2;
  }
}

function buildPrimaryDisplay(summary: Kt4Summary) {
  switch (resolveConsumeMode(summary)) {
    case 1:
      return {
        type: 'days',
        value: String(summary.primary_quota),
        label: '剩余天数'
      };
    case 3:
      return {
        type: 'ports',
        value: String(summary.primary_quota),
        label: '可用账号数'
      };
    case 2:
    default:
      return {
        type: 'chars',
        value: String(summary.primary_quota),
        label: '剩余字符数'
      };
  }
}

function mapKt4ProfileToKt3Snapshot(summary: Kt4Summary, eligibility: Kt4Eligibility): Kt3EntitlementSnapshotV1 {
  const consumeMode = resolveConsumeMode(summary);
  return {
    userId: summary.member_id,
    consumeMode,
    quotaChar: consumeMode === 2 ? String(summary.primary_quota) : '0',
    quotaDay: consumeMode === 1 ? summary.primary_quota : 0,
    portCount: consumeMode === 3 ? summary.primary_quota : 0,
    isLocked: eligibility.blocked || !eligibility.can_login,
    effectiveUntil: null,
    primaryDisplay: buildPrimaryDisplay(summary)
  };
}

export function createEntitlementClient(options: EntitlementClientOptions): EntitlementClient {
  const gateway = createCommunicationGatewaySkeleton({
    baseUrl: options.baseUrl,
    defaultHeaders: options.defaultHeaders
  });
  const kt4Gateway = createKt4Gateway({
    baseUrl: options.baseUrl,
    defaultHeaders: options.defaultHeaders
  });
  const contractMode = options.contractMode ?? 'kt3';

  function buildAuthHeaders(accessToken: string, deviceId: string) {
    return {
      Authorization: `Bearer ${accessToken}`,
      'X-KTC-Device-Id': deviceId
    };
  }

  return {
    info() {
      return {
        serviceName: contractMode === 'kt4' ? 'kt4-resource-service' : 'kt3-entitlement-service',
        baseUrl: options.baseUrl
      };
    },
    async getSnapshot(accessToken, deviceId, correlationId, identity) {
      if (contractMode === 'kt4') {
        const mergedIdentity = {
          ...options.defaultIdentity,
          ...identity
        };
        const memberId = resolveKt4MemberId(mergedIdentity);
        const authHeaders = buildAuthHeaders(accessToken, deviceId);

        const summaryResponse = await kt4Gateway.send<never, { summary: Kt4Summary }>({
          method: 'GET',
          endpoint: `/api/v1/resources/members/${encodeURIComponent(memberId)}/summary`,
          correlationId,
          headers: authHeaders
        });
        if (!summaryResponse.success || !summaryResponse.data?.summary) {
          throw new Error(summaryResponse.error ?? summaryResponse.code ?? 'kt4_resource_summary_failed');
        }

        const eligibilityResponse = await kt4Gateway.send<never, { eligibility: Kt4Eligibility }>({
          method: 'GET',
          endpoint: `/api/v1/resources/members/${encodeURIComponent(memberId)}/eligibility`,
          correlationId,
          headers: authHeaders
        });
        if (!eligibilityResponse.success || !eligibilityResponse.data?.eligibility) {
          throw new Error(eligibilityResponse.error ?? eligibilityResponse.code ?? 'kt4_resource_eligibility_failed');
        }

        return mapKt4ProfileToKt3Snapshot(summaryResponse.data.summary, eligibilityResponse.data.eligibility);
      }

      const response = await gateway.send<never, Kt3EntitlementSnapshotV1>({
        ...createGetRequest('/api/desktop/v1/entitlement', correlationId),
        headers: buildAuthHeaders(accessToken, deviceId)
      });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'kt3_entitlement_snapshot_failed');
      }

      return response.data;
    },
    async checkTranslation(accessToken, deviceId, correlationId, request, _identity) {
      if (contractMode === 'kt4') {
        throw new Error('kt4_translation_check_not_supported_in_wave_1');
      }

      const response = await gateway.send<Kt3TranslationCheckRequestV1, Kt3TranslationCheckResponseV1>({
        ...createPostRequest('/api/desktop/v1/check-translation', correlationId, request),
        headers: buildAuthHeaders(accessToken, deviceId)
      });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'kt3_entitlement_check_translation_failed');
      }

      return response.data;
    },
    async checkAccountSlot(accessToken, deviceId, correlationId, request, _identity) {
      if (contractMode === 'kt4') {
        throw new Error('kt4_account_slot_check_not_supported_in_wave_1');
      }

      const response = await gateway.send<Kt3AccountSlotCheckRequestV1, Kt3AccountSlotCheckResponseV1>({
        ...createPostRequest('/api/desktop/v1/check-account-slot', correlationId, request),
        headers: buildAuthHeaders(accessToken, deviceId)
      });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'kt3_entitlement_check_account_slot_failed');
      }

      return response.data;
    }
  };
}
