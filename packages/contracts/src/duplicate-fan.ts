export type DesktopDuplicateFanPlatformV1 = 'whatsapp' | 'telegram';

export type DesktopDuplicateFanScopeTypeV1 = 'team' | 'org' | 'platform';

export type DesktopDuplicateFanSourceModeV1 = 'current_conversation' | 'manual';

export type DesktopDuplicateFanConfidenceV1 = 'high' | 'medium' | 'low';

export type DesktopDuplicateFanProfileStatusV1 = 'profiled' | 'unprofiled';

export type DesktopDuplicateFanDecisionStatusV1 =
  | 'unprocessed'
  | 'confirmed_duplicate'
  | 'ignored';

export type DesktopDuplicateFanDecisionScopeV1 = 'source_candidate_pair';

export type DesktopDuplicateFanAccessModeV1 =
  | 'conversation'
  | 'profile'
  | 'summary'
  | 'restricted';

export type DesktopDuplicateFanActionV1 =
  | 'confirm_duplicate'
  | 'ignore'
  | 'add_note';

export type DesktopDuplicateFanMatchedFieldKindV1 =
  | 'external_uid'
  | 'username'
  | 'phone'
  | 'email'
  | 'display_name'
  | 'note_name'
  | 'conversation_title'
  | 'country'
  | 'language';

export interface DesktopDuplicateFanIdentityInputV1 {
  externalUid?: string;
  username?: string;
  phone?: string;
  email?: string;
  displayName?: string;
  noteName?: string;
  conversationTitle?: string;
  country?: string;
  language?: string;
}

export interface DesktopDuplicateFanTargetRefV1 {
  platform: DesktopDuplicateFanPlatformV1;
  accountId?: string;
  instanceId?: string;
  conversationId?: string;
  contactId?: string;
  externalUid?: string;
  username?: string;
  phone?: string;
  email?: string;
  displayName?: string;
}

export interface DesktopDuplicateFanCheckRequestV1 {
  platform: DesktopDuplicateFanPlatformV1;
  scopeType: DesktopDuplicateFanScopeTypeV1;
  scopeRefId?: string;
  sourceMode: DesktopDuplicateFanSourceModeV1;
  validityWindowDays?: number;
  currentAccountId?: string;
  currentInstanceId?: string;
  currentConversationId?: string;
  sourceIdentity: DesktopDuplicateFanIdentityInputV1;
}

export interface DesktopDuplicateFanMatchedFieldV1 {
  kind: DesktopDuplicateFanMatchedFieldKindV1;
  label: string;
  sourceValue?: string;
  candidateValue?: string;
  normalizedValue?: string;
}

export interface DesktopDuplicateFanConversationJumpTargetV1 {
  instanceId?: string;
  conversationId?: string;
}

export interface DesktopDuplicateFanProfileJumpTargetV1 {
  accountId?: string;
  contactId?: string;
}

export interface DesktopDuplicateFanCandidateV1 {
  id: string;
  candidateTarget: DesktopDuplicateFanTargetRefV1;
  customerName: string;
  platform: DesktopDuplicateFanPlatformV1;
  businessAccountId?: string;
  businessAccountDisplayName?: string;
  ownerUserId?: string;
  ownerDisplayName?: string;
  lastContactedAt?: string;
  profileStatus: DesktopDuplicateFanProfileStatusV1;
  decisionStatus: DesktopDuplicateFanDecisionStatusV1;
  decisionScope: DesktopDuplicateFanDecisionScopeV1;
  accessMode: DesktopDuplicateFanAccessModeV1;
  confidence: DesktopDuplicateFanConfidenceV1;
  matchedFields: DesktopDuplicateFanMatchedFieldV1[];
  summaryText?: string;
  conversationJumpTarget?: DesktopDuplicateFanConversationJumpTargetV1;
  profileJumpTarget?: DesktopDuplicateFanProfileJumpTargetV1;
}

export interface DesktopDuplicateFanCheckSummaryV1 {
  total: number;
  highConfidence: number;
  mediumConfidence: number;
  lowConfidence: number;
  unprocessed: number;
  confirmedDuplicate: number;
  ignored: number;
}

export interface DesktopDuplicateFanCheckResponseV1 {
  requestId: string;
  sourceTarget: DesktopDuplicateFanTargetRefV1;
  candidates: DesktopDuplicateFanCandidateV1[];
  summary: DesktopDuplicateFanCheckSummaryV1;
  generatedAt: string;
}

export interface DesktopDuplicateFanApplyDecisionRequestV1 {
  sourceTarget: DesktopDuplicateFanTargetRefV1;
  candidateTarget: DesktopDuplicateFanTargetRefV1;
  action: DesktopDuplicateFanActionV1;
  note?: string;
}

export interface DesktopDuplicateFanApplyDecisionResponseV1 {
  sourceTarget: DesktopDuplicateFanTargetRefV1;
  candidateTarget: DesktopDuplicateFanTargetRefV1;
  decisionStatus: DesktopDuplicateFanDecisionStatusV1;
  decisionScope: DesktopDuplicateFanDecisionScopeV1;
  note?: string;
  updatedAt: string;
  updatedBy?: string;
}
