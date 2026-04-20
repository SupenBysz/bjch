export type NetworkLogChannelV1 = 'host' | 'webcontents';

export type NetworkLogSourceV1 =
  | 'host.fetch'
  | 'host.netFetch'
  | 'host.kt4Gateway'
  | 'host.translationProvider'
  | 'host.privateRuntime'
  | 'host.pluginRuntime'
  | 'webcontents.session'
  | 'webcontents.cdp';

export interface NetworkLogEntryV1 {
  id: string;
  sequence: number;
  channel: NetworkLogChannelV1;
  source: NetworkLogSourceV1;
  serviceName?: string;
  platform?: string;
  method: string;
  url: string;
  status?: number;
  ok?: boolean;
  durationMs?: number;
  startedAt: string;
  endedAt?: string;
  requestHeaders?: Record<string, string>;
  responseHeaders?: Record<string, string>;
  requestBodyPreview?: string;
  responseBodyPreview?: string;
  requestBodyTruncated?: boolean;
  responseBodyTruncated?: boolean;
  error?: string;
  traceId?: string;
  correlationId?: string;
  redacted: boolean;
}

export type NetworkLogEntryInputV1 = Omit<NetworkLogEntryV1, 'id' | 'sequence'> & {
  id?: string;
  sequence?: number;
};

export interface NetworkLogSnapshotV1 {
  enabled: boolean;
  capacity: number;
  total: number;
  droppedCount: number;
  updatedAt: string;
  entries: NetworkLogEntryV1[];
}
