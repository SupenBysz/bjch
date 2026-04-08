import type { ConversationEventV1 } from '@kt3/contracts';

export interface ConversationArchiveWriteModelResult {
  eventAccepted: boolean;
  materializedMessageUpdated: boolean;
}

export function applyConversationArchiveWriteModel(_event: ConversationEventV1): ConversationArchiveWriteModelResult {
  return {
    eventAccepted: false,
    materializedMessageUpdated: false
  };
}
