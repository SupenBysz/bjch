import type {
  ConversationEventV1,
  PrivateNotificationKindV1,
  PrivateRiskSeverityV1,
  PrivateSendGatePolicyV1,
  TranslationModeV1,
  TranslationProviderIdV1
} from '@kt4/contracts';
export type { PrivateSendGatePolicyV1 } from '@kt4/contracts';

export type PrivateRuntimeModeV1 = 'official' | 'private';

export type PrivateDispatchStatusV1 = 'queued' | 'sent' | 'failed';

export type { PrivateRiskSeverityV1, PrivateNotificationKindV1 } from '@kt4/contracts';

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
  confirmationId?: string;
  confirmedAt?: string;
  attemptCount?: number;
  recoverable?: boolean;
  lastError?: string;
  lastAttemptAt?: string;
  lastSuccessAt?: string;
  lastFailureAt?: string;
  lastRecoveredAt?: string;
}

export interface PrivateRiskIntentV1 {
  intentId: string;
  eventId: string;
  conversationId: string;
  severity: PrivateRiskSeverityV1;
  ruleId?: string;
  createdAt: string;
  status: PrivateDispatchStatusV1;
  confirmationId?: string;
  confirmedAt?: string;
  attemptCount?: number;
  recoverable?: boolean;
  lastError?: string;
  lastAttemptAt?: string;
  lastSuccessAt?: string;
  lastFailureAt?: string;
  lastRecoveredAt?: string;
}

export interface PrivateNotificationIntentV1 {
  intentId: string;
  eventId: string;
  conversationId: string;
  kind: PrivateNotificationKindV1;
  createdAt: string;
  status: PrivateDispatchStatusV1;
  confirmationId?: string;
  confirmedAt?: string;
  attemptCount?: number;
  recoverable?: boolean;
  lastError?: string;
  lastAttemptAt?: string;
  lastSuccessAt?: string;
  lastFailureAt?: string;
  lastRecoveredAt?: string;
}

export interface PrivateServiceContextStateV1 {
  tenantId: string;
  tenantSlug: string;
  runtimeMode: PrivateRuntimeModeV1;
  privateEnabled: boolean;
  updatedAt: string;
  translationDefaultProvider?: TranslationProviderIdV1;
  translationSelectedPrimaryProvider?: TranslationProviderIdV1;
  translationRemoteFallbackProvider?: TranslationProviderIdV1;
  translationRemoteFallbackEnabled?: boolean;
  translationModeProviders?: Partial<Record<TranslationModeV1, TranslationProviderIdV1>>;
}

export interface PrivateModePersistedStateV1 {
  version: 1;
  runtimeMode: PrivateRuntimeModeV1;
  sendGatePolicy: PrivateSendGatePolicyV1;
  policySource: PrivatePolicySourceV1;
  mirrorIntents: PrivateMirrorIntentV1[];
  riskIntents: PrivateRiskIntentV1[];
  notificationIntents: PrivateNotificationIntentV1[];
  strictBlockCount: number;
  lastStrictDecisionAt?: string;
  lastDispatchFlushAt?: string;
  lastRecoveryAt?: string;
  lastRecoveryError?: string;
  serviceContext?: PrivateServiceContextStateV1;
  serviceContextLastError?: string;
  lastBlockedReason?: string;
}
