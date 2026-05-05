export type RiskParticipantIdentityIdKindV1 =
  | 'platform_global_user_id'
  | 'platform_local_conversation_id'
  | 'internal_id'
  | 'unknown';

export type RiskParticipantIdentitySourceV1 =
  | 'current_capture'
  | 'customer_profile'
  | 'account_config'
  | 'local_history'
  | 'server_history'
  | 'platform_global_history';

export type RiskParticipantIdentityConfidenceV1 = 'high' | 'medium' | 'low';

export interface RiskParticipantIdentityV1 {
  id?: string;
  username?: string;
  displayName?: string;
  label?: string;
  platform?: 'whatsapp' | 'telegram' | string;
  idKind?: RiskParticipantIdentityIdKindV1 | string;
  source?: RiskParticipantIdentitySourceV1 | string;
  confidence?: RiskParticipantIdentityConfidenceV1 | string;
  observedAt?: string;
}
