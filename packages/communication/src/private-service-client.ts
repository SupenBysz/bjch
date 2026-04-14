import type {
  ConversationEventBatchResultV1,
  ConversationEventBatchV1,
  PrivateIntentDispatchResultV1,
  PrivateNotificationIntentDispatchBatchV1,
  PrivateRiskIntentDispatchBatchV1,
  PrivateSessionContextV1
} from '@kt3/contracts';
import {
  createConfiguredGateway,
  createGetRequest,
  createPostRequest,
  type ServiceClient,
  type ServiceClientFactoryOptions
} from './client';
import {
  createKt4ConfiguredGateway,
  createKt4IdentityQuery,
  mergeKt4IdentityProjection,
  resolveKt4MemberId,
  resolveKt4TenantId,
  type Kt4ContractMode,
  type Kt4IdentityProjection
} from './kt4-client';

export interface PrivateServiceClientOptions extends ServiceClientFactoryOptions {
  contractMode?: Kt4ContractMode;
  defaultIdentity?: Kt4IdentityProjection;
}

interface Kt4SessionContext {
  memberId: string;
  tenantId: string;
  customerId: string;
  privacyEnabled: boolean;
  source: string;
  updatedAt: string;
}

interface Kt4AcceptedResult {
  accepted: boolean;
  resourceId: string;
  resourceType: string;
  source: string;
  receivedAt: string;
  currentStatus: string;
}

function buildIntentDispatchResult(acceptedCount: number, rejectedCount: number): PrivateIntentDispatchResultV1 {
  return {
    accepted: rejectedCount === 0,
    acceptedCount,
    rejectedCount
  };
}

export interface PrivateServiceClient extends ServiceClient {
  getSessionContext(correlationId: string, identity?: Kt4IdentityProjection): Promise<PrivateSessionContextV1>;
  mirrorConversationEvents(
    batch: ConversationEventBatchV1,
    correlationId: string,
    identity?: Kt4IdentityProjection
  ): Promise<ConversationEventBatchResultV1>;
  dispatchRiskIntents(
    batch: PrivateRiskIntentDispatchBatchV1,
    correlationId: string,
    identity?: Kt4IdentityProjection
  ): Promise<PrivateIntentDispatchResultV1>;
  dispatchNotificationIntents(
    batch: PrivateNotificationIntentDispatchBatchV1,
    correlationId: string,
    identity?: Kt4IdentityProjection
  ): Promise<PrivateIntentDispatchResultV1>;
}

export function createPrivateServiceClient(options: PrivateServiceClientOptions): PrivateServiceClient {
  const [info, gateway] = createConfiguredGateway('kt3-private-service', options);
  const [kt4Info, kt4Gateway] = createKt4ConfiguredGateway('kt4-private-service', options);
  const contractMode = options.contractMode ?? 'kt3';

  function resolveIdentity(identity?: Kt4IdentityProjection) {
    return mergeKt4IdentityProjection(options.defaultIdentity, identity);
  }

  function mapSessionContext(context: Kt4SessionContext): PrivateSessionContextV1 {
    return {
      tenantId: context.tenantId,
      tenantSlug: context.customerId || context.tenantId,
      runtimeMode: context.privacyEnabled ? 'private' : 'official',
      privateEnabled: context.privacyEnabled
    };
  }

  return {
    info() {
      return contractMode === 'kt4' ? kt4Info : info;
    },
    async getSessionContext(correlationId, identity) {
      if (contractMode === 'kt4') {
        const resolvedIdentity = resolveIdentity(identity);
        const memberId = resolveKt4MemberId(resolvedIdentity);
        const tenantId = resolveKt4TenantId(resolvedIdentity);
        const response = await kt4Gateway.send<never, { context: Kt4SessionContext }>({
          method: 'GET',
          endpoint: '/api/v1/privacy/session/context',
          correlationId,
          query: createKt4IdentityQuery({
            ...resolvedIdentity,
            memberId,
            tenantId
          })
        });
        if (!response.success || !response.data?.context) {
          throw new Error(response.error ?? response.code ?? 'private_session_context_failed');
        }
        return mapSessionContext(response.data.context);
      }

      const response = await gateway.send<never, PrivateSessionContextV1>(
        createGetRequest('/api/privacy/v1/session/context', correlationId)
      );
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'private_session_context_failed');
      }
      return response.data;
    },
    async mirrorConversationEvents(batch, correlationId, identity) {
      if (contractMode === 'kt4') {
        const resolvedIdentity = resolveIdentity(identity);
        const memberId = resolveKt4MemberId(resolvedIdentity);
        const tenantId = resolveKt4TenantId(resolvedIdentity);
        let acceptedCount = 0;
        let rejectedCount = 0;

        for (const event of batch.events) {
          const response = await kt4Gateway.send<
            {
              eventId: string;
              memberId: string;
              tenantId: string;
              sourceType: string;
              payload: Record<string, unknown>;
              occurredAt: string;
            },
            { result: Kt4AcceptedResult }
          >({
            method: 'POST',
            endpoint: '/api/v1/privacy/events/mirror',
            correlationId,
            payload: {
              eventId: event.eventId,
              memberId,
              tenantId,
              sourceType: `desktop.${event.platform}`,
              payload: {
                ...event.payload,
                deviceId: batch.deviceId,
                conversationId: event.conversationId,
                eventType: event.eventType,
                accountId: event.accountId
              },
              occurredAt: event.occurredAt
            }
          });

          if (response.success && response.data?.result.accepted) {
            acceptedCount += 1;
            continue;
          }

          rejectedCount += 1;
        }

        return {
          accepted: rejectedCount === 0,
          acceptedCount,
          rejectedCount
        };
      }

      const response = await gateway.send<ConversationEventBatchV1, ConversationEventBatchResultV1>(
        createPostRequest('/api/privacy/v1/events/mirror', correlationId, batch)
      );
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'private_event_mirror_failed');
      }
      return response.data;
    },
    async dispatchRiskIntents(batch, correlationId, identity) {
      if (contractMode === 'kt4') {
        const resolvedIdentity = resolveIdentity(identity);
        const memberId = resolveKt4MemberId(resolvedIdentity);
        const tenantId = resolveKt4TenantId(resolvedIdentity);
        let acceptedCount = 0;
        let rejectedCount = 0;

        for (const intent of batch.intents) {
          const response = await kt4Gateway.send<
            {
              intentId: string;
              memberId: string;
              tenantId: string;
              riskType: string;
              severity: string;
              payload: Record<string, unknown>;
              occurredAt: string;
            },
            { result: Kt4AcceptedResult }
          >({
            method: 'POST',
            endpoint: '/api/v1/privacy/intents/risk',
            correlationId,
            payload: {
              intentId: intent.intentId,
              memberId,
              tenantId,
              riskType: intent.ruleId || 'generic-risk',
              severity: intent.severity,
              payload: {
                deviceId: batch.deviceId,
                eventId: intent.eventId,
                conversationId: intent.conversationId,
                ruleId: intent.ruleId
              },
              occurredAt: intent.createdAt
            }
          });

          if (response.success && response.data?.result.accepted) {
            acceptedCount += 1;
            continue;
          }

          rejectedCount += 1;
        }

        return buildIntentDispatchResult(acceptedCount, rejectedCount);
      }

      const response = await gateway.send<PrivateRiskIntentDispatchBatchV1, PrivateIntentDispatchResultV1>(
        createPostRequest('/api/privacy/v1/intents/risk', correlationId, batch)
      );
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'private_risk_intent_dispatch_failed');
      }
      return response.data;
    },
    async dispatchNotificationIntents(batch, correlationId, identity) {
      if (contractMode === 'kt4') {
        const resolvedIdentity = resolveIdentity(identity);
        const memberId = resolveKt4MemberId(resolvedIdentity);
        const tenantId = resolveKt4TenantId(resolvedIdentity);
        let acceptedCount = 0;
        let rejectedCount = 0;

        for (const intent of batch.intents) {
          const response = await kt4Gateway.send<
            {
              intentId: string;
              memberId: string;
              tenantId: string;
              channel: string;
              template: string;
              payload: Record<string, unknown>;
              occurredAt: string;
            },
            { result: Kt4AcceptedResult }
          >({
            method: 'POST',
            endpoint: '/api/v1/privacy/intents/notifications',
            correlationId,
            payload: {
              intentId: intent.intentId,
              memberId,
              tenantId,
              channel: 'desktop',
              template: intent.kind,
              payload: {
                deviceId: batch.deviceId,
                eventId: intent.eventId,
                conversationId: intent.conversationId,
                kind: intent.kind
              },
              occurredAt: intent.createdAt
            }
          });

          if (response.success && response.data?.result.accepted) {
            acceptedCount += 1;
            continue;
          }

          rejectedCount += 1;
        }

        return buildIntentDispatchResult(acceptedCount, rejectedCount);
      }

      const response = await gateway.send<PrivateNotificationIntentDispatchBatchV1, PrivateIntentDispatchResultV1>(
        createPostRequest('/api/privacy/v1/intents/notifications', correlationId, batch)
      );
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'private_notification_intent_dispatch_failed');
      }
      return response.data;
    }
  };
}
