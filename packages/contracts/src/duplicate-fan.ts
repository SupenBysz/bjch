export type DesktopDuplicateFanPlatformV1 = 'whatsapp' | 'telegram';

export type DesktopDuplicateFanScopeTypeV1 = 'team' | 'org' | 'platform';

export type DesktopDuplicateFanSourceModeV1 = 'current_conversation' | 'manual';

export type DesktopDuplicateFanDetectionModeV1 =
  | 'contact'
  | 'external_uid'
  | 'username';

export type DesktopDuplicateFanInputKindV1 =
  | 'phone'
  | 'email'
  | 'external_uid'
  | 'username';

export type DesktopDuplicateFanVisibilityV1 =
  | 'plain'
  | 'masked'
  | 'hidden';

export type DesktopDuplicateFanProfileStatusV1 = 'profiled' | 'unprofiled';

export type DesktopDuplicateFanDecisionStatusV1 =
  | 'unprocessed'
  | 'processed'
  | 'ignored'
  | 'confirmed_duplicate';

export type DesktopDuplicateFanDecisionScopeV1 =
  | 'batch_input_match'
  | 'source_candidate_pair';

export type DesktopDuplicateFanAccessModeV1 =
  | 'conversation'
  | 'profile'
  | 'summary'
  | 'restricted';

export type DesktopDuplicateFanActionV1 =
  | 'mark_processed'
  | 'ignore'
  | 'add_note'
  | 'confirm_duplicate';

export type DesktopDuplicateFanMatchedFieldKindV1 =
  | 'external_uid'
  | 'username'
  | 'phone'
  | 'email';

export type DesktopDuplicateFanBatchItemStatusV1 =
  | 'hit'
  | 'not_hit'
  | 'invalid';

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
  scopeType?: DesktopDuplicateFanScopeTypeV1;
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
  visibility?: DesktopDuplicateFanVisibilityV1;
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

export interface DesktopDuplicateFanBatchInputItemV1 {
  inputItemId: string;
  sourceIndex: number;
  rawInput: string;
  inputKind: DesktopDuplicateFanInputKindV1;
  platform?: DesktopDuplicateFanPlatformV1;
  normalizedValue: string;
}

export interface DesktopDuplicateFanBatchCheckRequestV1 {
  batchId: string;
  detectionMode: DesktopDuplicateFanDetectionModeV1;
  platform?: DesktopDuplicateFanPlatformV1;
  scopeType?: DesktopDuplicateFanScopeTypeV1;
  scopeRefId?: string;
  sourceMode: DesktopDuplicateFanSourceModeV1;
  currentAccountId?: string;
  currentInstanceId?: string;
  currentConversationId?: string;
  items: DesktopDuplicateFanBatchInputItemV1[];
}

export interface DesktopDuplicateFanBatchMatchV1 {
  matchId: string;
  candidateTarget: DesktopDuplicateFanTargetRefV1;
  customerName?: string;
  socialAccountName?: string;
  platform: DesktopDuplicateFanPlatformV1;
  matchedField: DesktopDuplicateFanInputKindV1;
  matchedValue?: string;
  normalizedValue: string;
  businessAccountId?: string;
  businessAccountDisplayName?: string;
  ownerUserId?: string;
  ownerDisplayName?: string;
  institutionId?: string;
  institutionName?: string;
  teamId?: string;
  teamName?: string;
  lastContactedAt?: string;
  profileStatus?: DesktopDuplicateFanProfileStatusV1;
  decisionStatus: DesktopDuplicateFanDecisionStatusV1;
  decisionScope: DesktopDuplicateFanDecisionScopeV1;
  accessMode: DesktopDuplicateFanAccessModeV1;
  visibility: DesktopDuplicateFanVisibilityV1;
  summaryText?: string;
  note?: string;
  conversationJumpTarget?: DesktopDuplicateFanConversationJumpTargetV1;
  profileJumpTarget?: DesktopDuplicateFanProfileJumpTargetV1;
}

export interface DesktopDuplicateFanBatchResultItemV1 {
  inputItemId: string;
  sourceIndex: number;
  rawInput: string;
  inputKind: DesktopDuplicateFanInputKindV1;
  platform?: DesktopDuplicateFanPlatformV1;
  normalizedValue: string;
  status: DesktopDuplicateFanBatchItemStatusV1;
  invalidReason?: string;
  matches: DesktopDuplicateFanBatchMatchV1[];
}

export interface DesktopDuplicateFanBatchSummaryV1 {
  total: number;
  valid: number;
  submitted: number;
  duplicate: number;
  invalid: number;
  hit: number;
  notHit: number;
  processed: number;
  ignored: number;
}

export interface DesktopDuplicateFanBatchCheckResponseV1 {
  batchId: string;
  results: DesktopDuplicateFanBatchResultItemV1[];
  summary: DesktopDuplicateFanBatchSummaryV1;
  generatedAt: string;
}

export interface DesktopDuplicateFanApplyDecisionRequestV1 {
  sourceTarget?: DesktopDuplicateFanTargetRefV1;
  candidateTarget?: DesktopDuplicateFanTargetRefV1;
  batchId?: string;
  sourceIndex?: number;
  inputItemId?: string;
  matchId?: string;
  action: DesktopDuplicateFanActionV1;
  note?: string;
}

export interface DesktopDuplicateFanApplyDecisionResponseV1 {
  sourceTarget?: DesktopDuplicateFanTargetRefV1;
  candidateTarget?: DesktopDuplicateFanTargetRefV1;
  batchId?: string;
  sourceIndex?: number;
  inputItemId?: string;
  matchId?: string;
  decisionStatus: DesktopDuplicateFanDecisionStatusV1;
  decisionScope: DesktopDuplicateFanDecisionScopeV1;
  note?: string;
  updatedAt: string;
  updatedBy?: string;
}

export type DesktopDuplicateFanWorkbenchItemStatusV1 =
  | 'pending'
  | 'running'
  | 'clean'
  | 'duplicate'
  | 'invalid'
  | 'failed';

export type DesktopDuplicateFanWorkbenchBatchStatusV1 =
  | 'running'
  | 'completed'
  | 'partial_failed'
  | 'failed'
  | 'interrupted';

export interface DesktopDuplicateFanWorkbenchItemV1 {
  id: string;
  sourceIndex: number;
  rawInput: string;
  inputKind: DesktopDuplicateFanInputKindV1;
  platform?: DesktopDuplicateFanPlatformV1;
  normalizedValue: string;
  status: DesktopDuplicateFanWorkbenchItemStatusV1;
  matchCount: number;
  invalidReason?: string;
  error?: string;
  matches: DesktopDuplicateFanBatchMatchV1[];
  lastCheckedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DesktopDuplicateFanWorkbenchBatchV1 {
  batchId: string;
  detectionMode: DesktopDuplicateFanDetectionModeV1;
  platform?: DesktopDuplicateFanPlatformV1;
  status: DesktopDuplicateFanWorkbenchBatchStatusV1;
  total: number;
  clean: number;
  duplicate: number;
  failed: number;
  invalid: number;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface DesktopDuplicateFanWorkbenchBatchDetailV1 extends DesktopDuplicateFanWorkbenchBatchV1 {
  items: DesktopDuplicateFanWorkbenchItemV1[];
}

export interface DesktopDuplicateFanWorkbenchSnapshotV1 {
  currentItems: DesktopDuplicateFanWorkbenchItemV1[];
  batches: DesktopDuplicateFanWorkbenchBatchV1[];
}

export interface DesktopDuplicateFanWorkbenchImportRequestV1 {
  detectionMode: DesktopDuplicateFanDetectionModeV1;
  platform?: DesktopDuplicateFanPlatformV1;
  mode?: 'append' | 'replace';
  items: DesktopDuplicateFanBatchInputItemV1[];
}

export interface DesktopDuplicateFanWorkbenchRunRequestV1 {
  currentAccountId?: string;
  currentInstanceId?: string;
  currentConversationId?: string;
}

export interface DesktopDuplicateFanWorkbenchRestoreBatchRequestV1 {
  batchId: string;
  mode: 'append' | 'replace';
}
