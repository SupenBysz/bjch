import type {
  Kt3AccountSlotCheckRequestV1,
  Kt3AccountSlotCheckResponseV1,
  Kt3EntitlementSnapshotV1,
  Kt3TranslationCheckRequestV1,
  Kt3TranslationCheckResponseV1
} from '@kt3/contracts';
import { createCommunicationGatewaySkeleton, createGetRequest, createPostRequest, type ServiceClient } from './client';

export interface EntitlementClientOptions {
  baseUrl: string;
  defaultHeaders?: Record<string, string>;
}

export interface EntitlementClient extends ServiceClient {
  getSnapshot(accessToken: string, deviceId: string, correlationId: string): Promise<Kt3EntitlementSnapshotV1>;
  checkTranslation(
    accessToken: string,
    deviceId: string,
    correlationId: string,
    request: Kt3TranslationCheckRequestV1
  ): Promise<Kt3TranslationCheckResponseV1>;
  checkAccountSlot(
    accessToken: string,
    deviceId: string,
    correlationId: string,
    request: Kt3AccountSlotCheckRequestV1
  ): Promise<Kt3AccountSlotCheckResponseV1>;
}

export function createEntitlementClient(options: EntitlementClientOptions): EntitlementClient {
  const gateway = createCommunicationGatewaySkeleton({
    baseUrl: options.baseUrl,
    defaultHeaders: options.defaultHeaders
  });

  function buildAuthHeaders(accessToken: string, deviceId: string) {
    return {
      Authorization: `Bearer ${accessToken}`,
      'X-KTC-Device-Id': deviceId
    };
  }

  return {
    info() {
      return {
        serviceName: 'kt3-entitlement-service',
        baseUrl: options.baseUrl
      };
    },
    async getSnapshot(accessToken, deviceId, correlationId) {
      const response = await gateway.send<never, Kt3EntitlementSnapshotV1>({
        ...createGetRequest('/api/desktop/v1/entitlement', correlationId),
        headers: buildAuthHeaders(accessToken, deviceId)
      });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'kt3_entitlement_snapshot_failed');
      }

      return response.data;
    },
    async checkTranslation(accessToken, deviceId, correlationId, request) {
      const response = await gateway.send<Kt3TranslationCheckRequestV1, Kt3TranslationCheckResponseV1>({
        ...createPostRequest('/api/desktop/v1/check-translation', correlationId, request),
        headers: buildAuthHeaders(accessToken, deviceId)
      });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'kt3_entitlement_check_translation_failed');
      }

      return response.data;
    },
    async checkAccountSlot(accessToken, deviceId, correlationId, request) {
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
