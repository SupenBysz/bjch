import type { RiskParticipantIdentityV1 } from './risk-participant-identity';

export type ConversationEventTypeV1 =
  | 'message.incoming'
  | 'message.outgoing.draft'
  | 'message.outgoing.preflight'
  | 'message.outgoing.sent'
  | 'message.outgoing.failed'
  | 'message.deleted'
  | 'message.edited'
  | 'translation.requested'
  | 'translation.completed'
  | 'risk.hit';

export interface ConversationEventV1 {
  eventId: string;
  conversationId: string;
  platform: string;
  accountId: string;
  eventType: ConversationEventTypeV1;
  direction?: 'incoming' | 'outgoing';
  messageId?: string;
  clientMessageId?: string;
  accountIdentity?: RiskParticipantIdentityV1;
  customerIdentity?: RiskParticipantIdentityV1;
  conversationLabel?: string;
  seq: number;
  occurredAt: string;
  payload: Record<string, unknown>;
}
