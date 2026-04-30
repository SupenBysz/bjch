import type { PluginMirrorBusEventV1 } from './plugin-transport';
import type { SendGateDecisionV1, SendGateModeV1 } from './send-gate';
import type { TranslationLocalProviderIdV1, TranslationModeV1, TranslationProviderIdV1 } from './translation';
import type {
  ContactConversationListDecorationsResponseV1,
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
}

export interface RuntimeOutgoingPrepareRequestV1 extends RuntimeBridgeTargetMetaV1 {
  occurredAt: string;
  conversationId: string;
  clientMessageId: string;
  sourceText: string;
  sourceMode: RuntimeOutgoingPrepareSourceModeV1;
  requestedSourceLang?: string;
  targetLang?: string;
  provider?: TranslationLocalProviderIdV1;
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

export type RuntimeMessageDisplayTranslationDirectionV1 = 'incoming' | 'outgoing';

export type RuntimeMessageDisplayTranslationStatusV1 = 'ready' | 'pending' | 'skipped' | 'failed';

export interface RuntimeMessageDisplayTranslationRequestItemV1 {
  messageId?: string;
  clientMessageId?: string;
  direction?: RuntimeMessageDisplayTranslationDirectionV1;
  observedText?: string;
  sourceLang?: string;
  sentAt?: string;
  forceRefresh?: boolean;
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

export interface RuntimeMessageDisplayTranslationResultItemV1 {
  messageId?: string;
  clientMessageId?: string;
  status: RuntimeMessageDisplayTranslationStatusV1;
  sourceText?: string;
  displayText?: string;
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
}

export type RuntimeConversationListDecorationsResultV1 = ContactConversationListDecorationsResponseV1;

export interface RuntimeContactProfilePanelConversationV1 {
  conversationId: string;
  peerId?: string;
  title: string;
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
