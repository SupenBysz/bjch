import type {
  ConversationEventBatchResultV1,
  ConversationEventBatchV1,
  ConversationEventV1,
  PrivateIntentDispatchResultV1,
  PrivateNotificationIntentDispatchBatchV1,
  PrivateRiskEvaluateRequestV1,
  PrivateRiskEvaluateResultV1,
  PrivateRiskIntentDispatchBatchV1,
  PrivateSessionContextV1,
  RiskParticipantIdentityV1
} from '@kt4/contracts';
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
  mirrorBaseUrl?: string;
  privacyApiPrefix?: string;
  policy?: PrivateSessionContextV1['privateModePolicy'];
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

export interface Kt4PrivateEventMirrorPayloadBuildOptions {
  event: ConversationEventV1;
  deviceId?: string;
  memberId?: string;
  tenantId?: string;
  ktUsername?: string;
}

function buildIntentDispatchResult(acceptedCount: number, rejectedCount: number): PrivateIntentDispatchResultV1 {
  return {
    accepted: rejectedCount === 0,
    acceptedCount,
    rejectedCount
  };
}

function firstText(...values: unknown[]) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
      return String(value);
    }
  }

  return '';
}

function readPayloadText(payload: Record<string, unknown>, keys: readonly string[]) {
  return firstText(...keys.map((key) => payload[key]));
}

function isRiskTechnicalIdentifier(value?: string) {
  const trimmed = value?.trim();
  if (!trimmed) {
    return false;
  }
  const lower = trimmed.toLowerCase();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) {
    return true;
  }
  if (/^[0-9a-f]{16,}$/i.test(trimmed)) {
    return true;
  }
  if (lower.includes('_uuid') || lower.includes('-uuid')) {
    return true;
  }
  return [
    'usr_',
    'user_',
    'member_',
    'tenant_',
    'tenant-',
    'contact_',
    'conversation_',
    'conversation-',
    'thread_',
    'thread-',
    'chat_',
    'chat-',
    'msg_',
    'msg-',
    'evt_',
    'evt-',
    'risk_',
    'risk-'
  ].some((prefix) => lower.startsWith(prefix));
}

function firstReadableText(...values: unknown[]) {
  for (const value of values) {
    const text = firstText(value);
    if (text && !isRiskTechnicalIdentifier(text)) {
      return text;
    }
  }
  return '';
}

function readParticipantIdentityPayload(value: unknown): RiskParticipantIdentityV1 | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return undefined;
  }
  const payload = value as Record<string, unknown>;
  const identity: RiskParticipantIdentityV1 = {
    id: firstText(payload.id, payload.accountId, payload.customerId, payload.conversationId, payload.userId),
    username: firstReadableText(payload.username, payload.userName),
    displayName: firstReadableText(payload.displayName, payload.name, payload.nickname),
    label: firstReadableText(payload.label),
    platform: firstText(payload.platform),
    idKind: firstText(payload.idKind),
    source: firstText(payload.source),
    confidence: firstText(payload.confidence),
    observedAt: firstText(payload.observedAt)
  };
  if (!identity.id && !identity.username && !identity.displayName && !identity.label && !identity.platform) {
    return undefined;
  }
  return identity;
}

function buildParticipantIdentity(
  value: unknown,
  fallback: RiskParticipantIdentityV1
): RiskParticipantIdentityV1 | undefined {
  const existing = readParticipantIdentityPayload(value);
  const identity: RiskParticipantIdentityV1 = {
    id: firstText(existing?.id, fallback.id),
    username: firstReadableText(existing?.username, fallback.username),
    displayName: firstReadableText(existing?.displayName, fallback.displayName),
    label: firstReadableText(existing?.label, existing?.displayName, existing?.username, fallback.label, fallback.displayName, fallback.username),
    platform: firstText(existing?.platform, fallback.platform),
    idKind: firstText(existing?.idKind, fallback.idKind),
    source: firstText(existing?.source, fallback.source),
    confidence: firstText(existing?.confidence, fallback.confidence),
    observedAt: firstText(existing?.observedAt, fallback.observedAt)
  };
  if (!identity.id && !identity.username && !identity.displayName && !identity.label && !identity.platform) {
    return undefined;
  }
  return identity;
}

function participantLabel(identity?: RiskParticipantIdentityV1) {
  return firstReadableText(identity?.label, identity?.displayName, identity?.username);
}

function resolveEventDirection(event: ConversationEventV1) {
  const payloadDirection = readPayloadText(event.payload, ['direction', 'messageDirection']);
  if (payloadDirection === 'incoming' || payloadDirection === 'outgoing') {
    return payloadDirection;
  }
  if (event.direction) {
    return event.direction;
  }
  if (event.eventType.startsWith('message.outgoing')) {
    return 'outgoing';
  }
  if (event.eventType === 'message.incoming') {
    return 'incoming';
  }
  return 'mirrored';
}

export function buildKt4PrivateEventMirrorPayload(
  options: Kt4PrivateEventMirrorPayloadBuildOptions
): Record<string, unknown> {
  const { event } = options;
  const originalText = readPayloadText(event.payload, ['originalText', 'sourceText', 'messageText', 'text', 'message', 'body']);
  const translatedText = readPayloadText(event.payload, ['translatedText', 'translation', 'translatedTextPreview']);
  const messageId = firstText(event.messageId, event.payload.messageId, event.payload.message_id);
  const clientMessageId = firstText(event.clientMessageId, event.payload.clientMessageId, event.payload.client_message_id);
  const conversationTitle = readPayloadText(event.payload, ['conversationTitle', 'chatTitle', 'customerName', 'title']);
  const direction = resolveEventDirection(event);
  const sourceType = `desktop.${event.platform}`;
  const accountIdentity = buildParticipantIdentity(event.accountIdentity ?? event.payload.accountIdentity, {
    id: firstText(event.payload.accountId, event.payload.account, event.payload.socialAccount, event.accountId),
    username: firstReadableText(event.payload.accountUsername, event.payload.socialAccountUsername),
    displayName: firstReadableText(event.payload.accountDisplayName, event.payload.socialAccountName, event.payload.accountName),
    label: firstReadableText(event.payload.accountLabel, event.payload.accountDisplayName, event.payload.socialAccountName),
    platform: event.platform,
    idKind: 'unknown',
    source: 'current_capture',
    observedAt: event.occurredAt
  });
  const customerIdentity = buildParticipantIdentity(event.customerIdentity ?? event.payload.customerIdentity, {
    id: firstText(event.payload.customerId, event.payload.target, event.payload.targetAccount, event.payload.conversationId, event.conversationId),
    username: firstReadableText(event.payload.customerUsername, event.payload.targetUsername, event.payload.peerUsername),
    displayName: firstReadableText(event.payload.customerDisplayName, event.payload.customerName, conversationTitle),
    label: firstReadableText(event.payload.customerLabel, event.payload.conversationLabel, conversationTitle),
    platform: event.platform,
    idKind: 'unknown',
    source: 'current_capture',
    observedAt: event.occurredAt
  });
  const conversationLabel = firstReadableText(event.conversationLabel, event.payload.conversationLabel, participantLabel(customerIdentity), conversationTitle);

  return {
    ...event.payload,
    eventId: event.eventId,
    eventType: event.eventType,
    type: event.eventType,
    app: event.platform,
    platform: event.platform,
    sourceType,
    account: event.accountId,
    socialAccount: event.accountId,
    accountId: event.accountId,
    accountIdentity,
    accountLabel: participantLabel(accountIdentity),
    accountDisplayName: accountIdentity?.displayName,
    accountUsername: accountIdentity?.username,
    target: event.conversationId,
    conversationId: event.conversationId,
    chatId: event.conversationId,
    threadId: event.conversationId,
    customerIdentity,
    customerLabel: participantLabel(customerIdentity),
    customerDisplayName: customerIdentity?.displayName,
    customerUsername: customerIdentity?.username,
    conversationLabel,
    messageId,
    clientMessageId,
    direction,
    messageDirection: direction,
    messageType: readPayloadText(event.payload, ['messageType']) || 'text',
    originalText,
    sourceText: originalText,
    messageText: originalText,
    translatedText,
    translation: translatedText,
    translatedTextPreview: translatedText,
    summary: readPayloadText(event.payload, ['summary']) || originalText || translatedText || event.eventType,
    conversationTitle: conversationTitle || conversationLabel || event.conversationId,
    msgTime: readPayloadText(event.payload, ['msgTime', 'messageTime', 'createdAt']) || event.occurredAt,
    messageTime: readPayloadText(event.payload, ['messageTime', 'msgTime', 'createdAt']) || event.occurredAt,
    occurredAt: event.occurredAt,
    clientDeviceId: options.deviceId,
    deviceId: options.deviceId,
    ktUserId: options.memberId,
    memberId: options.memberId,
    userId: options.memberId,
    ktUsername: options.ktUsername,
    username: options.ktUsername,
    tenantId: options.tenantId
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
  evaluateRisk(
    request: PrivateRiskEvaluateRequestV1,
    correlationId: string,
    identity?: Kt4IdentityProjection
  ): Promise<PrivateRiskEvaluateResultV1>;
  dispatchNotificationIntents(
    batch: PrivateNotificationIntentDispatchBatchV1,
    correlationId: string,
    identity?: Kt4IdentityProjection
  ): Promise<PrivateIntentDispatchResultV1>;
}

export function createPrivateServiceClient(options: PrivateServiceClientOptions): PrivateServiceClient {
  const [info, gateway] = createConfiguredGateway('kt4-private-service', options);
  const [kt4Info, kt4Gateway] = createKt4ConfiguredGateway('kt4-private-service', options);
  const contractMode = options.contractMode ?? 'kt4';

  function resolveIdentity(identity?: Kt4IdentityProjection) {
    return mergeKt4IdentityProjection(options.defaultIdentity, identity);
  }

  function mapSessionContext(context: Kt4SessionContext): PrivateSessionContextV1 {
    return {
      tenantId: context.tenantId,
      tenantSlug: context.customerId || context.tenantId,
      runtimeMode: context.privacyEnabled ? 'private' : 'official',
      privateEnabled: context.privacyEnabled,
      mirrorBaseUrl: context.mirrorBaseUrl,
      privacyApiPrefix: context.privacyApiPrefix,
      privateModePolicy: context.policy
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
              payload: buildKt4PrivateEventMirrorPayload({
                event,
                deviceId: batch.deviceId,
                memberId,
                tenantId
              }),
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
    async evaluateRisk(request, correlationId, identity) {
      if (contractMode === 'kt4') {
        const resolvedIdentity = resolveIdentity(identity);
        const memberId = resolveKt4MemberId(resolvedIdentity);
        const tenantId = resolveKt4TenantId(resolvedIdentity);
        const response = await kt4Gateway.send<
          PrivateRiskEvaluateRequestV1 & {
            memberId: string;
            tenantId: string;
          },
          { result: PrivateRiskEvaluateResultV1 }
        >({
          method: 'POST',
          endpoint: '/api/v1/privacy/risk/evaluate',
          correlationId,
          payload: {
            ...request,
            memberId,
            tenantId
          }
        });
        if (!response.success || !response.data?.result) {
          throw new Error(response.error ?? response.code ?? 'private_risk_evaluate_failed');
        }
        return response.data.result;
      }

      return {
        evaluationId: request.evaluationId ?? correlationId,
        decision: {
          allowed: true,
          mode: 'assist',
          action: 'allow'
        },
        hits: [],
        source: 'legacy-private-service-no-risk-evaluator',
        evaluatedAt: new Date().toISOString()
      };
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
