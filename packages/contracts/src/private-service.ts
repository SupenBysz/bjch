import type { ConversationEventV1 } from './conversation-event';

export interface PrivateSessionContextV1 {
  tenantId: string;
  tenantSlug: string;
  runtimeMode: 'official' | 'private';
  privateEnabled: boolean;
}

export interface ConversationEventBatchV1 {
  deviceId: string;
  events: ConversationEventV1[];
}

export interface ConversationEventBatchResultV1 {
  accepted: boolean;
  acceptedCount: number;
  rejectedCount: number;
}
