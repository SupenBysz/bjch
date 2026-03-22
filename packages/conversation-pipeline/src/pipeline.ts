import type { ConversationEventV1, SendGateDecisionV1 } from '@kt3/contracts';

export interface ConversationPipeline {
  append(event: ConversationEventV1): Promise<void>;
  decideOutgoing(event: ConversationEventV1): Promise<SendGateDecisionV1>;
}

export function createConversationPipelineSkeleton(): ConversationPipeline {
  return {
    async append() {
      return;
    },
    async decideOutgoing() {
      return {
        allowed: true,
        mode: 'assist'
      };
    }
  };
}
