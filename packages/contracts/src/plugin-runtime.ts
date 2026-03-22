export type PluginLifecycleStageV1 = 'bootstrap' | 'attach' | 'ready' | 'suspend' | 'dispose';

export interface PluginExecutionContextV1 {
  pluginId: string;
  platform: string;
  runtimeMode: 'official' | 'private';
  deviceId: string;
  viewId: string;
  sessionId?: string;
}

export interface PluginLifecycleEventV1 {
  stage: PluginLifecycleStageV1;
  context: PluginExecutionContextV1;
  occurredAt: string;
}

export interface PluginCapabilityMapV1 {
  sessionIdentify?: boolean;
  sessionList?: boolean;
  messageRead?: boolean;
  messageSend?: boolean;
  messageDelete?: boolean;
  messageEdit?: boolean;
  authState?: boolean;
  privateSync?: boolean;
}

export interface PluginHostApiV1 {
  emitLifecycle(event: PluginLifecycleEventV1): Promise<void>;
  emitConversationEvent(event: import('./conversation-event').ConversationEventV1): Promise<void>;
  requestTranslation(request: import('./translation').TranslationRequestV1): Promise<import('./translation').TranslationResultV1>;
  requestSendGate(event: import('./conversation-event').ConversationEventV1): Promise<import('./send-gate').SendGateDecisionV1>;
  log(level: 'debug' | 'info' | 'warn' | 'error', message: string, extra?: Record<string, unknown>): Promise<void>;
}
