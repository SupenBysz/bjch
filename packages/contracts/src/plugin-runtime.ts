import type { ConversationEventV1 } from './conversation-event';
import type { PluginCapabilityNameV1, RuntimeModeV1 } from './plugin-manifest';
import type { RuntimeOutgoingPrepareRequestV1, RuntimeOutgoingPrepareResultV1 } from './runtime-bridge';
import type { SendGateDecisionV1 } from './send-gate';
import type { TranslationRequestV1, TranslationResultV1 } from './translation';

export type PluginLifecycleStageV1 = 'bootstrap' | 'attach' | 'ready' | 'suspend' | 'dispose';
export type PluginAuthStateV1 = 'unknown' | 'logged_out' | 'logged_in' | 'expired';
export type DebugLevelV1 = 'debug' | 'info' | 'warn' | 'error';

export interface PluginExecutionContextV1 {
  pluginId: string;
  platform: string;
  runtimeMode: RuntimeModeV1;
  deviceId: string;
  viewId: string;
  sessionId?: string;
  workspaceSessionId?: string;
}

export interface PluginLifecycleEventV1 {
  stage: PluginLifecycleStageV1;
  context: PluginExecutionContextV1;
  occurredAt: string;
}

export interface ActiveSessionSnapshotV1 {
  deviceId: string;
  platform: string;
  runtimeMode: RuntimeModeV1;
  viewId: string;
  accountId?: string;
  sessionId?: string;
  workspaceSessionId?: string;
  partitionKey?: string;
  sourceUrl?: string;
  authState?: PluginAuthStateV1;
}

export interface SessionStateUpdateV1 {
  authState?: PluginAuthStateV1;
  accountId?: string;
  conversationId?: string;
  activeConversationId?: string;
  unreadCount?: number;
  isReady?: boolean;
  checkpointKey?: string;
  extra?: Record<string, unknown>;
}

export interface IdentitySnapshotV1 {
  platform: string;
  accountId: string;
  uid?: string;
  displayName?: string;
  avatarUrl?: string;
  avatarAssetId?: string;
  avatarSha256?: string;
  avatarUploadedAt?: string;
  remark?: string;
  fetchedAt?: string;
  raw?: Record<string, unknown>;
}

export interface ContactSnapshotV1 {
  contactId: string;
  displayName?: string;
  uid?: string;
  avatarUrl?: string;
  status?: string;
  extra?: Record<string, unknown>;
}

export interface ContactsQueryV1 {
  keyword?: string;
  conversationId?: string;
  limit?: number;
  cursor?: string;
}

export interface ContactsQueryResultV1 {
  items: ContactSnapshotV1[];
  nextCursor?: string;
}

export interface PluginRuntimeStateSnapshotV1 {
  pluginId: string;
  platform: string;
  version?: string;
  viewId?: string;
  sessionId?: string;
  authState?: PluginAuthStateV1;
  currentUrl?: string;
  extra?: Record<string, unknown>;
}

export type PluginCapabilityMapV1 = Partial<Record<PluginCapabilityNameV1, true>>;

export interface PluginHostApiV1 {
  session: {
    getActive(): Promise<ActiveSessionSnapshotV1>;
    updateState(input: SessionStateUpdateV1): Promise<void>;
  };
  identity: {
    upsert(input: IdentitySnapshotV1): Promise<void>;
  };
  conversation: {
    emit(event: ConversationEventV1): Promise<void>;
  };
  outgoing: {
    prepare(input: RuntimeOutgoingPrepareRequestV1): Promise<RuntimeOutgoingPrepareResultV1>;
  };
  sendGate: {
    evaluate(event: ConversationEventV1): Promise<SendGateDecisionV1>;
  };
  translation: {
    request(input: TranslationRequestV1): Promise<TranslationResultV1>;
  };
  contacts: {
    query(input: ContactsQueryV1): Promise<ContactsQueryResultV1>;
  };
  storage: {
    get<T>(key: string): Promise<T | null>;
    set<T>(key: string, value: T): Promise<void>;
    remove(key: string): Promise<void>;
  };
  debug: {
    log(level: DebugLevelV1, message: string, extra?: Record<string, unknown>): Promise<void>;
    state(input: PluginRuntimeStateSnapshotV1): Promise<void>;
  };
  emitLifecycle(event: PluginLifecycleEventV1): Promise<void>;
  emitConversationEvent(event: ConversationEventV1): Promise<void>;
  prepareOutgoing(request: RuntimeOutgoingPrepareRequestV1): Promise<RuntimeOutgoingPrepareResultV1>;
  requestTranslation(request: TranslationRequestV1): Promise<TranslationResultV1>;
  requestSendGate(event: ConversationEventV1): Promise<SendGateDecisionV1>;
  log(level: DebugLevelV1, message: string, extra?: Record<string, unknown>): Promise<void>;
}
