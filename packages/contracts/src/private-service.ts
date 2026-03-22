import type { ConversationEventV1 } from './conversation-event';
import type { SendGateModeV1 } from './send-gate';
import type { TranslationModeV1, TranslationProviderIdV1 } from './translation';

export interface PrivateSendGatePolicyV1 {
  mode: SendGateModeV1;
  requireTranslationBeforeSend: boolean;
  blockOnHighRisk: boolean;
  notifyOnRisk: boolean;
}

export interface PrivateTranslationPolicyV1 {
  defaultProvider?: TranslationProviderIdV1;
  modeProviders?: Partial<Record<TranslationModeV1, TranslationProviderIdV1>>;
}

export interface PrivateSessionPolicyV1 {
  sendGate?: PrivateSendGatePolicyV1;
  translation?: PrivateTranslationPolicyV1;
}

export interface PrivateSessionContextV1 {
  tenantId: string;
  tenantSlug: string;
  runtimeMode: 'official' | 'private';
  privateEnabled: boolean;
  privateModePolicy?: PrivateSessionPolicyV1;
}

export interface ConversationEventBatchV1 {
  deviceId: string;
  events: ConversationEventV1[];
}

export interface ConversationEventBatchResultV1 {
  accepted: boolean;
  acceptedCount: number;
  rejectedCount: number;
}
