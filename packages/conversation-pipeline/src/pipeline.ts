import type { ConversationEventV1, SendGateDecisionV1 } from '@kt3/contracts';

export interface ConversationPipelineSnapshot {
  eventCount: number;
  lastEvent?: ConversationEventV1;
  lastDecision?: SendGateDecisionV1;
}

export interface ConversationPipeline {
  append(event: ConversationEventV1): Promise<void>;
  decideOutgoing(event: ConversationEventV1): Promise<SendGateDecisionV1>;
  snapshot(): Promise<ConversationPipelineSnapshot>;
}

export function createConversationPipelineSkeleton(): ConversationPipeline {
  const events: ConversationEventV1[] = [];
  let lastDecision: SendGateDecisionV1 | undefined;

  return {
    async append(event) {
      events.push(event);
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
        lastDecision
      };
    }
  };
}
