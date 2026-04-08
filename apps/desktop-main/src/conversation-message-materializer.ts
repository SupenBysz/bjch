import type { ConversationEventV1 } from '@kt3/contracts';

export interface ConversationMaterializedMessagePatch {
  messageId?: string;
  clientMessageId?: string;
  deleted?: boolean;
  edited?: boolean;
}

export function materializeConversationMessage(_event: ConversationEventV1): ConversationMaterializedMessagePatch | null {
  return null;
}
