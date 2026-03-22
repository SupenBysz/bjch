export interface RequestContext {
  correlationId: string;
  timeoutMs: number;
}

export interface RequestEnvelope<TPayload = unknown> {
  endpoint: string;
  payload?: TPayload;
  context: RequestContext;
}

export interface ResponseEnvelope<TData = unknown> {
  success: boolean;
  data?: TData;
  error?: string;
}

export interface CommunicationGateway {
  send<TPayload, TResponse>(request: RequestEnvelope<TPayload>): Promise<ResponseEnvelope<TResponse>>;
}

export function createCommunicationGatewaySkeleton(): CommunicationGateway {
  return {
    async send() {
      return {
        success: false,
        error: 'not_implemented'
      };
    }
  };
}
