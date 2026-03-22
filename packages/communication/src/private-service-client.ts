import type {
  ConversationEventBatchResultV1,
  ConversationEventBatchV1,
  PrivateSessionContextV1
} from '@kt3/contracts';
import {
  createConfiguredGateway,
  createGetRequest,
  createPostRequest,
  type ServiceClient,
  type ServiceClientFactoryOptions
} from './client';

export interface PrivateServiceClient extends ServiceClient {
  getSessionContext(correlationId: string): Promise<PrivateSessionContextV1>;
  mirrorConversationEvents(batch: ConversationEventBatchV1, correlationId: string): Promise<ConversationEventBatchResultV1>;
}

export function createPrivateServiceClient(options: ServiceClientFactoryOptions): PrivateServiceClient {
  const [info, gateway] = createConfiguredGateway('kt3-private-service', options);

  return {
    info() {
      return info;
    },
    async getSessionContext(correlationId) {
      const response = await gateway.send<never, PrivateSessionContextV1>(
        createGetRequest('/api/privacy/v1/session/context', correlationId)
      );
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'private_session_context_failed');
      }
      return response.data;
    },
    async mirrorConversationEvents(batch, correlationId) {
      const response = await gateway.send<ConversationEventBatchV1, ConversationEventBatchResultV1>(
        createPostRequest('/api/privacy/v1/events/mirror', correlationId, batch)
      );
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'private_event_mirror_failed');
      }
      return response.data;
    }
  };
}
