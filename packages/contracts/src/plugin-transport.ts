export type PluginTransportTapChannelV1 = 'fetch' | 'xhr' | 'ws';
export type PluginTransportTapDirectionV1 =
  | 'request'
  | 'response'
  | 'open'
  | 'frame-in'
  | 'frame-out'
  | 'close'
  | 'error';
export type PluginTransportTapBodyModeV1 = 'none' | 'summary' | 'raw';

export type PluginMirrorSignalNameV1 =
  | 'transport.request'
  | 'transport.response'
  | 'transport.ws.open'
  | 'transport.ws.frame.in'
  | 'transport.ws.frame.out'
  | 'transport.error'
  | 'auth.signal'
  | 'identity.signal'
  | 'conversation.signal'
  | 'message.signal';

export interface PluginTransportTapMatchV1 {
  urlPattern?: string;
  method?: string;
  contentTypePattern?: string;
  framePattern?: string;
}

export interface PluginTransportTapCaptureV1 {
  headers?: boolean;
  bodyMode: PluginTransportTapBodyModeV1;
  maxBytes?: number;
}

export interface PluginTransportTapRuleV1 {
  ruleId: string;
  channel: PluginTransportTapChannelV1;
  direction: PluginTransportTapDirectionV1[];
  match: PluginTransportTapMatchV1;
  capture: PluginTransportTapCaptureV1;
  emitAs?: PluginMirrorSignalNameV1;
}

export interface PluginTransportTapConfigV1 {
  enabled: boolean;
  whitelist: PluginTransportTapRuleV1[];
}

export interface PluginSignalSubscriptionV1 {
  signal: PluginMirrorSignalNameV1;
  enabled: boolean;
}

export type PluginTransportTapMergeStrategyV1 = 'replace' | 'merge';

export interface PluginTransportTapOverrideV1 {
  enabled?: boolean;
  mergeStrategy?: PluginTransportTapMergeStrategyV1;
  whitelist?: PluginTransportTapRuleV1[];
  rawCaptureEnabled?: boolean;
  expiresAt?: string;
}

export interface PluginMirrorBusEnvelopeV1 {
  eventId: string;
  occurredAt: string;
  platform: string;
  targetViewId?: string;
  sessionId?: string;
  workspaceSessionId?: string;
}

export interface PluginMirrorTransportPayloadV1 {
  ruleId?: string;
  channel: PluginTransportTapChannelV1;
  direction: PluginTransportTapDirectionV1;
  url?: string;
  method?: string;
  status?: number;
  contentType?: string;
  byteLength?: number;
  headers?: Record<string, string>;
  bodyMode: PluginTransportTapBodyModeV1;
  bodySummary?: string;
  truncated?: boolean;
  extra?: Record<string, unknown>;
}

export interface PluginMirrorSignalPayloadV1 {
  signal: PluginMirrorSignalNameV1;
  confidence?: number;
  sourceRuleIds?: string[];
  payload: Record<string, unknown>;
}

export type PluginMirrorBusEventV1 =
  | (PluginMirrorBusEnvelopeV1 & {
      channel: 'transport';
      type:
        | 'transport.request'
        | 'transport.response'
        | 'transport.ws.open'
        | 'transport.ws.frame.in'
        | 'transport.ws.frame.out'
        | 'transport.error';
      payload: PluginMirrorTransportPayloadV1;
    })
  | (PluginMirrorBusEnvelopeV1 & {
      channel: 'signal';
      type: 'auth.signal' | 'identity.signal' | 'conversation.signal' | 'message.signal';
      payload: PluginMirrorSignalPayloadV1;
    });
