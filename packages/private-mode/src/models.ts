import type { SendGateModeV1 } from '@kt3/contracts';

export type PrivateRuntimeModeV1 = 'official' | 'private';

export type PrivateMirrorIntentStatusV1 = 'queued' | 'sent' | 'failed';

export type PrivateRiskSeverityV1 = 'low' | 'medium' | 'high' | 'critical';

export type PrivateNotificationIntentKindV1 = 'risk_alert' | 'delivery_guard';

export interface PrivateMirrorIntentV1 {
  intentId: string;
  eventId: string;
  conversationId: string;
  platform: string;
  accountId: string;
  createdAt: string;
  status: PrivateMirrorIntentStatusV1;
}

export interface PrivateRiskIntentV1 {
  intentId: string;
  eventId: string;
  conversationId: string;
  severity: PrivateRiskSeverityV1;
  ruleId?: string;
  createdAt: string;
}

export interface PrivateNotificationIntentV1 {
  intentId: string;
  eventId: string;
  conversationId: string;
  kind: PrivateNotificationIntentKindV1;
  createdAt: string;
}

export interface PrivateSendGatePolicyV1 {
  mode: SendGateModeV1;
  requireTranslationBeforeSend: boolean;
  blockOnHighRisk: boolean;
  notifyOnRisk: boolean;
}
