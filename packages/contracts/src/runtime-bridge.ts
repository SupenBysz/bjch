import type { DesktopUiLocale } from './desktop-ui-locale';
import type { PluginMirrorBusEventV1 } from './plugin-transport';
import type { SendGateDecisionV1, SendGateModeV1 } from './send-gate';
import type {
  TranslationModeV1,
  TranslationProviderIdV1,
  TranslationUsageV1
} from './translation';
import type {
  ContactConversationListDecorationsResponseV1,
  ContactConversationListDuplicateFanV1,
  ContactConversationListLookupV1,
  ContactProfileDetailV1,
  ContactProfileFieldSchemaSetV1,
  ContactProfileListItemV1,
  ContactTagSchemaV1,
  ContactTagsResponseV1,
  PatchContactTagChangeV1
} from './contact-profile';
import type { TelegramAccountSnapshotV1, TelegramAuthStateV1, TelegramConversationSnapshotV1, TelegramMessageSnapshotV1 } from './telegram';
import type {
  WhatsAppAccountSnapshotV1,
  WhatsAppAuthStateV1,
  WhatsAppConversationSnapshotV1,
  WhatsAppMessageSnapshotV1
} from './whatsapp';

export interface RuntimeBridgeTargetMetaV1 {
  platform: string;
  viewId: string;
  accountId: string;
}

export interface RuntimeBridgeLogSignalV1 extends RuntimeBridgeTargetMetaV1 {
  occurredAt: string;
  level: 'debug' | 'info' | 'warn' | 'error';
  message: string;
  extra?: Record<string, unknown>;
}

export interface WhatsAppDuplicateFanDetailRecordV1 {
  key?: string;
  businessAccount?: string;
  customerName?: string;
  phone?: string;
  lastContactedAt?: string;
  lastContactedAtText?: string;
  rawTime?: string;
  recent?: string;
}

export interface WhatsAppDuplicateFanDetailWindowPayloadV1 {
  locale?: DesktopUiLocale;
  theme?: 'light' | 'dark';
  phone?: string;
  source?: 'conversation-list-badge' | 'top-search-badge' | 'statusbar-badge';
  loading?: boolean;
  errorMessage?: string;
  records: WhatsAppDuplicateFanDetailRecordV1[];
}

export interface RuntimeCurrentConversationDecorationChangedPayloadV1 {
  conversationId?: string;
  selectionKey?: string;
  pendingSelection?: boolean;
  peerId?: string;
  chatId?: string;
  title?: string;
  status?: 'checking' | 'hit' | 'not_hit' | 'error';
  duplicateFan?: ContactConversationListDuplicateFanV1 | null;
  signature: string;
  source?:
    | 'conversation-selection'
    | 'conversation-list-decoration'
    | 'conversation-list-badge'
    | 'top-search-direct-chat'
    | 'active-refresh'
    | 'statusbar-refresh';
  generation?: number;
  version?: number;
  updatedAt?: string;
}

export interface RuntimePlatformVisualReadyPayloadV1 {
  readyKind: 'conversation_list_decoration_ready';
  visibleRowCount?: number;
  decoratedRowCount?: number;
  fingerprint?: string;
  reason?: string;
}

export type RuntimeInjectionSignalV1 =
  | {
      platform: 'telegram';
      viewId: string;
      accountId: string;
      occurredAt: string;
      type: 'auth_state';
      payload: {
        authState: TelegramAuthStateV1;
        account?: TelegramAccountSnapshotV1;
      };
    }
  | {
      platform: 'telegram';
      viewId: string;
      accountId: string;
      occurredAt: string;
      type: 'session_snapshot';
      payload: TelegramConversationSnapshotV1 & {
        confidence?: number;
        sourceSignals?: string[];
      };
    }
  | {
      platform: 'telegram';
      viewId: string;
      accountId: string;
      occurredAt: string;
      type: 'account_unread';
      payload: {
        unreadCount: number;
        source?: 'all_folder_tab';
        confidence?: number;
        sourceSignals?: string[];
      };
    }
  | {
      platform: 'telegram';
      viewId: string;
      accountId: string;
      occurredAt: string;
      type: 'input_ready';
      payload: {
        selector: string;
        inputKind: 'contenteditable' | 'textarea' | 'plaintext';
        confidence?: number;
        sourceSignals?: string[];
      };
    }
  | {
      platform: 'telegram';
      viewId: string;
      accountId: string;
      occurredAt: string;
      type: 'message_observed';
      payload: TelegramMessageSnapshotV1 & {
        conversationTitle?: string;
      };
    }
  | {
      platform: 'telegram';
      viewId: string;
      accountId: string;
      occurredAt: string;
      type: 'transport_signal';
      payload: PluginMirrorBusEventV1;
    }
  | {
      platform: 'telegram';
      viewId: string;
      accountId: string;
      occurredAt: string;
      type: 'contact_profile_focus';
      payload: TelegramConversationSnapshotV1 & {
        matchedContactId?: string;
        source?: 'conversation-list-edit-button';
      };
    }
  | {
      platform: 'telegram';
      viewId: string;
      accountId: string;
      occurredAt: string;
      type: 'checkpoint';
      payload: {
        conversationId: string;
        messageId?: string;
        clientMessageId?: string;
        seq: number;
      };
    }
  | {
      platform: 'whatsapp';
      viewId: string;
      accountId: string;
      occurredAt: string;
      type: 'auth_state';
      payload: {
        authState: WhatsAppAuthStateV1;
        account?: WhatsAppAccountSnapshotV1;
      };
    }
  | {
      platform: 'whatsapp';
      viewId: string;
      accountId: string;
      occurredAt: string;
      type: 'session_snapshot';
      payload: WhatsAppConversationSnapshotV1;
    }
  | {
      platform: 'whatsapp';
      viewId: string;
      accountId: string;
      occurredAt: string;
      type: 'input_ready';
      payload: {
        selector: string;
        inputKind: 'contenteditable' | 'textarea' | 'plaintext';
      };
    }
  | {
      platform: 'whatsapp';
      viewId: string;
      accountId: string;
      occurredAt: string;
      type: 'message_observed';
      payload: WhatsAppMessageSnapshotV1 & {
        conversationTitle?: string;
        sourceText?: string;
        translatedText?: string;
        deliveredText?: string;
        detectedSourceLang?: string;
        targetLang?: string;
        deliveredLang?: string;
        translationId?: string;
        translationStatus?: string;
        deliveryStatus?: string;
      };
    }
  | {
      platform: 'whatsapp';
      viewId: string;
      accountId: string;
      occurredAt: string;
      type: 'contact_profile_focus';
      payload: WhatsAppConversationSnapshotV1 & {
        avatarUrl?: string;
        avatarInitials?: string;
        avatarColor?: string;
        matchedContactId?: string;
        source?: 'conversation-list-edit-button';
      };
    }
  | {
      platform: 'whatsapp' | 'telegram';
      viewId: string;
      accountId: string;
      occurredAt: string;
      type: 'duplicate_fan_detail_request';
      payload: WhatsAppDuplicateFanDetailWindowPayloadV1;
    }
  | {
      platform: 'whatsapp' | 'telegram';
      viewId: string;
      accountId: string;
      occurredAt: string;
      type: 'current_conversation_decoration_changed';
      payload: RuntimeCurrentConversationDecorationChangedPayloadV1;
    }
  | {
      platform: 'whatsapp' | 'telegram';
      viewId: string;
      accountId: string;
      occurredAt: string;
      type: 'platform_visual_ready';
      payload: RuntimePlatformVisualReadyPayloadV1;
    }
  | {
      platform: 'whatsapp';
      viewId: string;
      accountId: string;
      occurredAt: string;
      type: 'outgoing_send_state';
      payload: {
        status: string;
        bindCount: number;
        prepareCount: number;
        blockedCount: number;
        failedCount: number;
        replayCount: number;
        echoMatchedCount: number;
        pendingEchoCount: number;
        preparing?: boolean;
        replayInProgress?: boolean;
        input?: {
          selector?: string | null;
          textLength?: number | null;
        } | null;
        sendButton?: {
          selector?: string | null;
          textLength?: number | null;
        } | null;
        lastUpdatedAt?: string;
        lastReason?: string;
        lastPrepareAt?: string;
        lastPrepareAllowed?: boolean;
        lastPrepareMode?: string;
        lastPrepareReasonCode?: string;
        lastPrepareMessage?: string;
        lastClientMessageId?: string;
        lastConversationId?: string;
        lastSourceMode?: string;
        lastRequestedSourceLang?: string;
        lastTargetLang?: string;
        lastProvider?: string;
        lastTranslationId?: string;
        lastTrigger?: string;
        lastSourceTextCharCount?: number;
        lastSendTextCharCount?: number;
        lastNativeReplayAt?: string;
        lastNativeReplaySuccess?: boolean;
        lastPendingEchoAt?: string;
        lastPendingEchoClientMessageId?: string;
        lastEchoMatchedAt?: string;
        lastEchoClientMessageId?: string;
        lastEchoMessageId?: string;
        lastEchoConversationId?: string;
        lastEchoTextCharCount?: number;
        lastErrorMessage?: string;
      };
    }
  | {
      platform: 'whatsapp';
      viewId: string;
      accountId: string;
      occurredAt: string;
      type: 'checkpoint';
      payload: {
        conversationId: string;
        messageId?: string;
        clientMessageId?: string;
        seq: number;
      };
    };

export type RuntimeInjectionSignalTypeV1 = RuntimeInjectionSignalV1['type'];

export interface RuntimeSendGateRequestV1 extends RuntimeBridgeTargetMetaV1 {
  occurredAt: string;
  conversationId: string;
  text: string;
  clientMessageId?: string;
  replyToMessageId?: string;
}

export type RuntimeSendGateResultV1 = SendGateDecisionV1;

export type RuntimeOutgoingPrepareSourceModeV1 = 'auto' | 'specified';

export interface RuntimeOutgoingPreparedTranslationHintV1 {
  sourceText: string;
  translatedText: string;
  detectedSourceLang?: string;
  targetLang?: string;
  provider?: TranslationProviderIdV1;
  translationId?: string;
  mode?: TranslationModeV1;
  billingStatus?: TranslationUsageV1['billingStatus'];
  billingLedgerId?: string;
  reservationId?: string;
  usageVersion?: TranslationUsageV1['usageVersion'];
  executionSide?: TranslationUsageV1['executionSide'];
  billableCharCount?: number;
  chargedCharCount?: number;
  requestFingerprint?: string;
}

export interface RuntimeOutgoingPrepareRequestV1 extends RuntimeBridgeTargetMetaV1 {
  occurredAt: string;
  conversationId: string;
  clientMessageId: string;
  sourceText: string;
  sourceMode: RuntimeOutgoingPrepareSourceModeV1;
  requestedSourceLang?: string;
  targetLang?: string;
  provider?: TranslationProviderIdV1;
  preparedTranslation?: RuntimeOutgoingPreparedTranslationHintV1;
  replyToMessageId?: string;
}

export interface RuntimeOutgoingPrepareResultV1 {
  allowed: boolean;
  mode: SendGateModeV1;
  clientMessageId: string;
  sourceText: string;
  sendText?: string;
  translatedText?: string;
  requestedSourceLang?: string;
  detectedSourceLang?: string;
  targetLang?: string;
  provider?: TranslationProviderIdV1;
  translationId?: string;
  billingStatus?: TranslationUsageV1['billingStatus'];
  billingLedgerId?: string;
  reservationId?: string;
  reasonCode?: string;
  message?: string;
}

export interface RuntimeComposerTextInjectionRequestV1 extends RuntimeBridgeTargetMetaV1 {
  occurredAt: string;
  text: string;
  replaceExisting?: boolean;
}

export interface RuntimeComposerTextInjectionResultV1 {
  ok: boolean;
  method: 'host_insert_text';
  replaceExisting: boolean;
  error?: string;
}

export interface RuntimeExternalLinkOpenRequestV1 extends RuntimeBridgeTargetMetaV1 {
  occurredAt: string;
  url: string;
  source?: 'message-link' | 'workspace-navigation' | string;
}

export interface RuntimeExternalLinkOpenResultV1 {
  ok: boolean;
  url?: string;
  error?: string;
}

export type RuntimeMessageDisplayTranslationDirectionV1 = 'incoming' | 'outgoing';

export type RuntimeMessageDisplayTranslationStatusV1 = 'ready' | 'pending' | 'skipped' | 'failed';

export type RuntimeMessageDisplayTranslationPartKindV1 = 'voice' | 'text';

export interface RuntimeMessageDisplayTranslationPartV1 {
  kind: RuntimeMessageDisplayTranslationPartKindV1;
  status?: RuntimeMessageDisplayTranslationStatusV1;
  text?: string;
  sourceText?: string;
  targetLang?: string;
  provider?: string;
  translationId?: string;
  reasonCode?: string;
}

export interface RuntimeMessageDisplayTranslationRequestItemV1 {
  messageId?: string;
  clientMessageId?: string;
  direction?: RuntimeMessageDisplayTranslationDirectionV1;
  observedText?: string;
  sourceText?: string;
  translatedText?: string;
  deliveredText?: string;
  sourceLang?: string;
  detectedSourceLang?: string;
  targetLang?: string;
  deliveredLang?: string;
  translationId?: string;
  translationStatus?: string;
  deliveryStatus?: string;
  sentAt?: string;
  forceRefresh?: boolean;
  quotedMessageId?: string;
  quotedMessageType?: string;
  quotedVoiceMessageId?: string;
}

export interface RuntimeMessageDisplayTranslationResolveRequestV1 extends RuntimeBridgeTargetMetaV1 {
  occurredAt: string;
  conversationId: string;
  targetLang?: string;
  mode?: TranslationModeV1;
  items: RuntimeMessageDisplayTranslationRequestItemV1[];
}

export interface RuntimeAIMessageDisplayRetranslateRequestV1 extends RuntimeBridgeTargetMetaV1 {
  occurredAt: string;
  conversationId: string;
  targetLang?: string;
  mode?: TranslationModeV1;
  contextMessageLimit?: number;
  contextMode?: 'short_context' | 'expanded_context';
  item: RuntimeMessageDisplayTranslationRequestItemV1;
}

export interface RuntimeAIMessageDisplayRetranslateAvailabilityRequestV1 extends RuntimeBridgeTargetMetaV1 {
  occurredAt: string;
  force?: boolean;
}

export interface RuntimeAIMessageDisplayRetranslateAvailabilityResultV1 {
  available: boolean;
  reasonCode:
    | 'available'
    | 'gateway_not_configured'
    | 'runtime_controller_not_found'
    | 'service_not_deployed'
    | 'placeholder_response'
    | 'network_error'
    | 'timeout'
    | 'unknown';
  checkedAt: string;
  baseUrl?: string;
  path?: string;
  statusCode?: number;
}


export type RuntimeAIComposerAssistModeV1 = 'refine_translate' | 'reply_suggest';

export type RuntimeAIComposerAssistStatusV1 = 'ready' | 'failed';

export type RuntimeAIComposerAssistReasonCodeV1 =
  | 'available'
  | 'ai_unavailable'
  | 'gateway_not_configured'
  | 'runtime_controller_not_found'
  | 'service_not_deployed'
  | 'context_insufficient'
  | 'target_language_missing'
  | 'source_text_missing'
  | 'placeholder_response'
  | 'request_timeout'
  | 'request_failed'
  | 'empty_result'
  | 'unknown';

export interface RuntimeAIComposerAssistAvailabilityRequestV1 extends RuntimeBridgeTargetMetaV1 {
  occurredAt: string;
  force?: boolean;
}

export interface RuntimeAIComposerAssistAvailabilityResultV1 {
  available: boolean;
  reasonCode: RuntimeAIComposerAssistReasonCodeV1;
  checkedAt: string;
  baseUrl?: string;
  path?: string;
  statusCode?: number;
  modes: Record<RuntimeAIComposerAssistModeV1, boolean>;
}

export interface RuntimeAIComposerAssistRequestV1 extends RuntimeBridgeTargetMetaV1 {
  occurredAt: string;
  mode: RuntimeAIComposerAssistModeV1;
  conversationId: string;
  targetLang?: string;
  workingLang?: string;
  sourceText?: string;
  contextMessageLimit?: number;
  requestFingerprint?: string;
}

export interface RuntimeAIComposerAssistResultV1 {
  platform: string;
  viewId: string;
  accountId: string;
  conversationId: string;
  mode: RuntimeAIComposerAssistModeV1;
  status: RuntimeAIComposerAssistStatusV1;
  resolvedAt: string;
  targetLang?: string;
  workingLang?: string;
  sourceText?: string;
  refinedSourceText?: string;
  translatedText?: string;
  draftText?: string;
  provider?: TranslationProviderIdV1;
  translationId?: string;
  usage?: TranslationUsageV1;
  requestFingerprint?: string;
  reasonCode?: RuntimeAIComposerAssistReasonCodeV1;
  message?: string;
  summary: {
    contextMessageCount: number;
    billableCharCount?: number;
    chargedCharCount?: number;
  };
}

export interface RuntimeMessageDisplayTranslationResultItemV1 {
  messageId?: string;
  clientMessageId?: string;
  status: RuntimeMessageDisplayTranslationStatusV1;
  sourceText?: string;
  displayText?: string;
  displayParts?: RuntimeMessageDisplayTranslationPartV1[];
  targetLang?: string;
  provider?: string;
  translationId?: string;
  reasonCode?: string;
}

export interface RuntimeMessageDisplayTranslationResolveResultV1 {
  platform: string;
  viewId: string;
  accountId: string;
  conversationId: string;
  targetLang: string;
  mode: TranslationModeV1;
  resolvedAt: string;
  items: RuntimeMessageDisplayTranslationResultItemV1[];
  summary: {
    totalCount: number;
    readyCount: number;
    pendingCount: number;
    skippedCount: number;
    failedCount: number;
    cachedCount: number;
    queuedCount: number;
  };
}

export type RuntimeAIMessageDisplayRetranslateResultV1 = RuntimeMessageDisplayTranslationResolveResultV1;

export interface RuntimeConversationListDecorationsRequestV1 extends RuntimeBridgeTargetMetaV1 {
  occurredAt: string;
  rows: ContactConversationListLookupV1[];
  currentAccountDisplayName?: string;
  currentAccountUid?: string;
  currentAccountUsername?: string;
  currentAccountPhone?: string;
  force?: boolean;
  decorationMode?: 'all' | 'contact_only' | 'duplicate_only';
}

export type RuntimeConversationListDecorationsResultV1 = ContactConversationListDecorationsResponseV1;

export interface RuntimeContactProfilePanelConversationV1 {
  conversationId: string;
  peerId?: string;
  title: string;
  username?: string;
  phone?: string;
  titlePhone?: string;
  kind?: string;
  avatarUrl?: string;
  avatarInitials?: string;
  avatarColor?: string;
  firstVisibleMessageDate?: string;
}

export interface RuntimeContactProfilePanelLoadRequestV1 extends RuntimeBridgeTargetMetaV1 {
  occurredAt: string;
  conversation: RuntimeContactProfilePanelConversationV1;
  matchedContactId?: string | null;
}

export interface RuntimeContactProfilePanelLoadResultV1 {
  accountId: string;
  conversation: RuntimeContactProfilePanelConversationV1;
  matchedContact: ContactProfileListItemV1 | null;
  detail: ContactProfileDetailV1 | null;
  fieldSchemas: ContactProfileFieldSchemaSetV1 | null;
  tagSchema: ContactTagSchemaV1 | null;
  tagValues: ContactTagsResponseV1 | null;
  summaryVisibilityOverrides?: Record<string, boolean>;
}

export interface RuntimeContactProfilePanelFieldColorChangeV1 {
  fieldKey: string;
  color: string;
}

export interface RuntimeContactProfilePanelSaveRequestV1 extends RuntimeBridgeTargetMetaV1 {
  occurredAt: string;
  conversation: RuntimeContactProfilePanelConversationV1;
  contactId?: string | null;
  profileData: Record<string, unknown>;
  tagChanges?: PatchContactTagChangeV1[];
  fieldColorChanges?: RuntimeContactProfilePanelFieldColorChangeV1[];
}

export interface RuntimeContactProfilePanelSaveResultV1 extends RuntimeContactProfilePanelLoadResultV1 {
  saved: boolean;
}
