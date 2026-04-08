import type { ConversationEventV1 } from '@kt3/contracts';
import {
  CONVERSATION_ARCHIVE_STORAGE_VERSION,
  CONVERSATION_ARCHIVE_RELATIVE_PATH_TEMPLATE
} from './conversation-archive-schema';

export interface ConversationArchiveRuntimeSnapshot {
  status: 'idle' | 'ready' | 'failed';
  backend: 'sqlite';
  storageVersion: number;
  relativePath: string;
  userId?: string | null;
  lastError?: string | null;
}

export interface ConversationArchiveAppendResult {
  accepted: boolean;
}

export interface ConversationArchiveRuntime {
  snapshot(): ConversationArchiveRuntimeSnapshot;
  append(event: ConversationEventV1): Promise<ConversationArchiveAppendResult>;
}

export function createConversationArchiveRuntime(): ConversationArchiveRuntime {
  return {
    snapshot() {
      return {
        status: 'idle',
        backend: 'sqlite',
        storageVersion: CONVERSATION_ARCHIVE_STORAGE_VERSION,
        relativePath: CONVERSATION_ARCHIVE_RELATIVE_PATH_TEMPLATE,
        userId: null,
        lastError: null
      };
    },
    async append(_event) {
      return { accepted: false };
    }
  };
}
