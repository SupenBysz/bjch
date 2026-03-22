import type {
  ConversationEventV1,
  PrivateSendGatePolicyV1,
  TranslationModeV1,
  TranslationProviderIdV1
} from '@kt3/contracts';
export type { PrivateSendGatePolicyV1 } from '@kt3/contracts';

export type PrivateRuntimeModeV1 = 'official' | 'private';

export type PrivateDispatchStatusV1 = 'queued' | 'sent' | 'failed';

export type PrivateRiskSeverityV1 = 'low' | 'medium' | 'high' | 'critical';

export type PrivateNotificationIntentKindV1 = 'risk_alert' | 'delivery_guard';

export type PrivatePolicySourceV1 = 'local-default' | 'service-context';

export interface PrivateMirrorIntentV1 {
  intentId: string;
  eventId: string;
  conversationId: string;
  platform: string;
  accountId: string;
  createdAt: string;
  conversationEvent: ConversationEventV1;
  status: PrivateDispatchStatusV1;
  lastError?: string;
}

export interface PrivateRiskIntentV1 {
  intentId: string;
  eventId: string;
  conversationId: string;
  severity: PrivateRiskSeverityV1;
  ruleId?: string;
  createdAt: string;
  status: PrivateDispatchStatusV1;
  lastError?: string;
}

export interface PrivateNotificationIntentV1 {
  intentId: string;
  eventId: string;
  conversationId: string;
  kind: PrivateNotificationIntentKindV1;
  createdAt: string;
  status: PrivateDispatchStatusV1;
  lastError?: string;
}

export interface PrivateServiceContextStateV1 {
  tenantId: string;
  tenantSlug: string;
  runtimeMode: PrivateRuntimeModeV1;
  privateEnabled: boolean;
  updatedAt: string;
  translationDefaultProvider?: TranslationProviderIdV1;
  translationModeProviders?: Partial<Record<TranslationModeV1, TranslationProviderIdV1>>;
}
