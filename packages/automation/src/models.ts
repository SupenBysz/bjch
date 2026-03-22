export type AutomationExecutionModeV1 = 'manual' | 'approval_required' | 'auto';

export type AutomationTaskStatusV1 = 'pending' | 'running' | 'succeeded' | 'failed' | 'cancelled';

export type AutomationIntentKindV1 = 'follow_up' | 'reply_assist' | 'lead_route' | 'plugin_action';

export interface AutomationIntentV1 {
  intentId: string;
  kind: AutomationIntentKindV1;
  description: string;
  createdAt: string;
}

export interface AutomationTaskV1 {
  taskId: string;
  intent: AutomationIntentV1;
  platform?: string;
  conversationId?: string;
  eventId?: string;
  status: AutomationTaskStatusV1;
  createdAt: string;
  updatedAt: string;
}
