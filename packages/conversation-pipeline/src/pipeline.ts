import type {
  ConversationCheckpointSnapshotV1,
  ConversationDedupeSnapshotV1,
  ConversationEventV1,
  SendGateDecisionV1
} from '@kt3/contracts';

export interface ConversationPipelineSnapshot {
  eventCount: number;
  lastEvent?: ConversationEventV1;
  lastDecision?: SendGateDecisionV1;
  checkpointCount: number;
  lastCheckpoint?: ConversationCheckpointSnapshotV1;
  dedupe: ConversationDedupeSnapshotV1;
}

export interface ConversationPipeline {
  append(event: ConversationEventV1): Promise<void>;
  decideOutgoing(event: ConversationEventV1): Promise<SendGateDecisionV1>;
  snapshot(): Promise<ConversationPipelineSnapshot>;
}

export function createConversationPipelineSkeleton(): ConversationPipeline {
  const events: ConversationEventV1[] = [];
  const dedupeKeys = new Set<string>();
  const checkpoints = new Map<string, ConversationCheckpointSnapshotV1>();
  let lastCheckpoint: ConversationCheckpointSnapshotV1 | undefined;
  let lastDecision: SendGateDecisionV1 | undefined;
  let duplicateCount = 0;
  let lastAcceptedKey: string | undefined;
  let lastDuplicateKey: string | undefined;

  function createPartitionKey(event: ConversationEventV1): string {
    return `${event.platform}:${event.accountId}:${event.conversationId}`;
  }

  function createDedupeKey(event: ConversationEventV1): string {
    const sourceKey = event.messageId ?? event.clientMessageId ?? event.eventId;
    return `${createPartitionKey(event)}:${event.eventType}:${sourceKey}`;
  }

  function createCheckpoint(event: ConversationEventV1, dedupeKey: string): ConversationCheckpointSnapshotV1 {
    const partitionKey = createPartitionKey(event);
    return {
      platform: event.platform,
      accountId: event.accountId,
      conversationId: event.conversationId,
      partitionKey,
      checkpointKey: `${partitionKey}:${event.seq}`,
      dedupeKey,
      lastEventId: event.eventId,
      lastEventType: event.eventType,
      lastMessageId: event.messageId,
      lastClientMessageId: event.clientMessageId,
      lastSeq: event.seq,
      updatedAt: event.occurredAt
    };
  }

  return {
    async append(event) {
      const dedupeKey = createDedupeKey(event);
      if (dedupeKeys.has(dedupeKey)) {
        duplicateCount += 1;
        lastDuplicateKey = dedupeKey;
        return;
      }

      dedupeKeys.add(dedupeKey);
      lastAcceptedKey = dedupeKey;
      events.push(event);
      const checkpoint = createCheckpoint(event, dedupeKey);
      checkpoints.set(checkpoint.partitionKey, checkpoint);
      lastCheckpoint = checkpoint;
      return;
    },
    async decideOutgoing() {
      lastDecision = {
        allowed: true,
        mode: 'assist'
      };
      return lastDecision;
    },
    async snapshot() {
      return {
        eventCount: events.length,
        lastEvent: events.at(-1),
        lastDecision,
        checkpointCount: checkpoints.size,
        lastCheckpoint,
        dedupe: {
          rule: 'messageId_or_clientMessageId_or_eventId',
          keyCount: dedupeKeys.size,
          duplicateCount,
          lastAcceptedKey,
          lastDuplicateKey
        }
      };
    }
  };
}
