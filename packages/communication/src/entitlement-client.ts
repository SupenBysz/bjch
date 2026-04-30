import type {
  Kt4AccountSlotCheckRequestV1,
  Kt4AccountSlotCheckResponseV1,
  DesktopResourceSnapshotV1,
  DesktopResourceStatusBarSnapshotV1,
  Kt4EntitlementSnapshotV1,
  Kt4TranslationCheckRequestV1,
  Kt4TranslationCheckResponseV1
} from '@kt4/contracts';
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
  degraded?: boolean;
  degraded_reason?: string;
}

interface Kt4Eligibility {
  member_id: string;
  can_login: boolean;
  can_chat: boolean;
  blocked: boolean;
  reason: string;
  suggested_action: string;
  source: string;
  degraded?: boolean;
  degraded_reason?: string;
}

type Kt4StatusBarResourceType = 'character' | 'port' | 'day';
type Kt4StatusBarSourceMode = 'inherited' | 'personal';
type Kt4StatusBarStatus = 'active' | 'low' | 'insufficient' | 'expired' | 'blocked' | 'degraded' | 'unavailable';

interface Kt4StatusBarSnapshot {
  quotaSourceMode?: string;
  displayResourceType?: string;
  displayAmount?: number;
  status?: string;
  message?: string;
  updatedAt?: string;
}

export interface EntitlementClient extends ServiceClient {
  getState(
    accessToken: string,
    deviceId: string,
    correlationId: string,
    identity?: Kt4IdentityProjection
  ): Promise<{
    snapshot: Kt4EntitlementSnapshotV1;
    resource?: DesktopResourceSnapshotV1;
    statusBar?: DesktopResourceStatusBarSnapshotV1;
  }>;
  getSnapshot(
    accessToken: string,
    deviceId: string,
    correlationId: string,
    identity?: Kt4IdentityProjection
  ): Promise<Kt4EntitlementSnapshotV1>;
  checkTranslation(
    accessToken: string,
    deviceId: string,
    correlationId: string,
    request: Kt4TranslationCheckRequestV1,
    identity?: Kt4IdentityProjection
  ): Promise<Kt4TranslationCheckResponseV1>;
  checkAccountSlot(
    accessToken: string,
    deviceId: string,
    correlationId: string,
    request: Kt4AccountSlotCheckRequestV1,
    identity?: Kt4IdentityProjection
  ): Promise<Kt4AccountSlotCheckResponseV1>;
}

function resolveConsumeModeFromQuotaUnit(quotaUnit: string) {
  switch (quotaUnit) {
    case 'days':
      return 1;
    case 'ports':
      return 3;
    case 'chars':
    default:
      return 2;
  }
}

function buildPrimaryDisplayFromResource(resource: DesktopResourceSnapshotV1['summary']) {
  switch (resolveConsumeModeFromQuotaUnit(resource.quotaUnit)) {
    case 1:
      return {
        type: 'days',
        value: String(resource.primaryQuota),
        label: '剩余天数'
      };
    case 3:
      return {
        type: 'ports',
        value: String(resource.primaryQuota),
        label: '可用账号数'
      };
    case 2:
    default:
      return {
        type: 'chars',
        value: String(resource.primaryQuota),
        label: '剩余字符数'
      };
  }
}

function mapKt4ProfileToResourceTruth(summary: Kt4Summary, eligibility: Kt4Eligibility): DesktopResourceSnapshotV1 {
  return {
    summary: {
      memberId: summary.member_id,
      resourceMode: summary.resource_mode,
      primaryQuota: summary.primary_quota,
      quotaUnit: summary.quota_unit,
      status: summary.status,
      source: summary.source,
      degraded: summary.degraded,
      degradedReason: summary.degraded_reason
    },
    eligibility: {
      memberId: eligibility.member_id,
      canLogin: eligibility.can_login,
      canChat: eligibility.can_chat,
      blocked: eligibility.blocked,
      reason: eligibility.reason,
      suggestedAction: eligibility.suggested_action,
      source: eligibility.source,
      degraded: eligibility.degraded,
      degradedReason: eligibility.degraded_reason
    }
  };
}

function mapResourceTruthToKt4Snapshot(resource: DesktopResourceSnapshotV1): Kt4EntitlementSnapshotV1 {
  const summary = resource.summary;
  const eligibility = resource.eligibility;
  const consumeMode = resolveConsumeModeFromQuotaUnit(summary.quotaUnit);
  return {
    userId: summary.memberId,
    consumeMode,
    quotaChar: consumeMode === 2 ? String(summary.primaryQuota) : '0',
    quotaDay: consumeMode === 1 ? summary.primaryQuota : 0,
    portCount: consumeMode === 3 ? summary.primaryQuota : 0,
    isLocked: eligibility.blocked || !eligibility.canLogin,
    effectiveUntil: null,
    primaryDisplay: buildPrimaryDisplayFromResource(summary)
  };
}

function normalizeStatusBarSourceMode(value: string | undefined): Kt4StatusBarSourceMode | undefined {
  return value === 'personal' || value === 'inherited' ? value : undefined;
}

function normalizeStatusBarResourceType(value: string | undefined): Kt4StatusBarResourceType | undefined {
  return value === 'character' || value === 'port' || value === 'day' ? value : undefined;
}

function normalizeStatusBarStatus(value: string | undefined): Kt4StatusBarStatus {
  switch (value) {
    case 'active':
    case 'low':
    case 'insufficient':
    case 'expired':
    case 'blocked':
    case 'degraded':
    case 'unavailable':
      return value;
    default:
      return 'unavailable';
  }
}

function mapKt4StatusBarSnapshot(input: Kt4StatusBarSnapshot): DesktopResourceStatusBarSnapshotV1 {
  return {
    quotaSourceMode: normalizeStatusBarSourceMode(input.quotaSourceMode),
    displayResourceType: normalizeStatusBarResourceType(input.displayResourceType),
    displayAmount: typeof input.displayAmount === 'number' && Number.isFinite(input.displayAmount)
      ? Math.max(0, Math.floor(input.displayAmount))
      : undefined,
    status: normalizeStatusBarStatus(input.status),
    message: input.message,
    updatedAt: input.updatedAt || new Date().toISOString()
  };
}

function buildUnavailableStatusBar(message: string): DesktopResourceStatusBarSnapshotV1 {
  return {
    status: 'unavailable',
    message,
    updatedAt: new Date().toISOString(),
    stale: true
  };
}

export function createEntitlementClient(options: EntitlementClientOptions): EntitlementClient {
  const gateway = createCommunicationGatewaySkeleton({
    baseUrl: options.baseUrl,
    serviceName: 'kt4-resource-service',
    defaultHeaders: options.defaultHeaders
  });
  const kt4Gateway = createKt4Gateway({
    baseUrl: options.baseUrl,
    serviceName: 'kt4-resource-service',
    defaultHeaders: options.defaultHeaders
  });
  const contractMode = options.contractMode ?? 'kt4';

  function buildAuthHeaders(accessToken: string, deviceId: string) {
    return {
      Authorization: `Bearer ${accessToken}`,
      'X-KTC-Device-Id': deviceId
    };
  }

  return {
    info() {
      return {
        serviceName: contractMode === 'kt4' ? 'kt4-resource-service' : 'kt4-entitlement-service',
        baseUrl: options.baseUrl
      };
    },
    async getState(accessToken, deviceId, correlationId, identity) {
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

        let statusBar = buildUnavailableStatusBar('kt4_resource_status_bar_failed');
        try {
          const statusBarResponse = await kt4Gateway.send<never, { statusBar: Kt4StatusBarSnapshot }>({
            method: 'GET',
            endpoint: '/api/v1/resources/my/status-bar',
            correlationId,
            headers: authHeaders
          });
          statusBar =
            statusBarResponse.success && statusBarResponse.data?.statusBar
              ? mapKt4StatusBarSnapshot(statusBarResponse.data.statusBar)
              : buildUnavailableStatusBar(statusBarResponse.error ?? statusBarResponse.code ?? 'kt4_resource_status_bar_failed');
        } catch (error) {
          statusBar = buildUnavailableStatusBar(error instanceof Error ? error.message : 'kt4_resource_status_bar_failed');
        }

        const resource = mapKt4ProfileToResourceTruth(summaryResponse.data.summary, eligibilityResponse.data.eligibility);
        return {
          resource,
          statusBar,
          snapshot: mapResourceTruthToKt4Snapshot(resource)
        };
      }

      const response = await gateway.send<never, Kt4EntitlementSnapshotV1>({
        ...createGetRequest('/api/desktop/v1/entitlement', correlationId),
        headers: buildAuthHeaders(accessToken, deviceId)
      });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'kt4_entitlement_snapshot_failed');
      }

      return {
        snapshot: response.data
      };
    },
    async getSnapshot(accessToken, deviceId, correlationId, identity) {
      const state = await this.getState(accessToken, deviceId, correlationId, identity);
      return state.snapshot;
    },
    async checkTranslation(accessToken, deviceId, correlationId, request, _identity) {
      if (contractMode === 'kt4') {
        throw new Error('kt4_translation_check_not_supported_in_wave_1');
      }

      const response = await gateway.send<Kt4TranslationCheckRequestV1, Kt4TranslationCheckResponseV1>({
        ...createPostRequest('/api/desktop/v1/check-translation', correlationId, request),
        headers: buildAuthHeaders(accessToken, deviceId)
      });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'kt4_entitlement_check_translation_failed');
      }

      return response.data;
    },
    async checkAccountSlot(accessToken, deviceId, correlationId, request, _identity) {
      if (contractMode === 'kt4') {
        throw new Error('kt4_account_slot_check_not_supported_in_wave_1');
      }

      const response = await gateway.send<Kt4AccountSlotCheckRequestV1, Kt4AccountSlotCheckResponseV1>({
        ...createPostRequest('/api/desktop/v1/check-account-slot', correlationId, request),
        headers: buildAuthHeaders(accessToken, deviceId)
      });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'kt4_entitlement_check_account_slot_failed');
      }

      return response.data;
    }
  };
}
