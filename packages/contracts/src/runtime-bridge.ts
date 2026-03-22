import type { SendGateDecisionV1 } from './send-gate';
import type { TelegramAccountSnapshotV1, TelegramAuthStateV1, TelegramConversationSnapshotV1, TelegramMessageSnapshotV1 } from './telegram';

export interface RuntimeBridgeTargetMetaV1 {
  platform: string;
  viewId: string;
  accountId: string;
}

export interface RuntimeBridgeLogSignalV1 extends RuntimeBridgeTargetMetaV1 {
  occurredAt: string;
  level: 'debug' | 'info' | 'warn' | 'error';
  message: string;
  extra?: Record<string, unknown>;
}

export type RuntimeInjectionSignalV1 =
  | {
      platform: 'telegram';
      viewId: string;
      accountId: string;
      occurredAt: string;
      type: 'auth_state';
      payload: {
        authState: TelegramAuthStateV1;
        account?: TelegramAccountSnapshotV1;
      };
    }
  | {
      platform: 'telegram';
      viewId: string;
      accountId: string;
      occurredAt: string;
      type: 'session_snapshot';
      payload: TelegramConversationSnapshotV1;
    }
  | {
      platform: 'telegram';
      viewId: string;
      accountId: string;
      occurredAt: string;
      type: 'input_ready';
      payload: {
        selector: string;
        inputKind: 'contenteditable' | 'textarea' | 'plaintext';
      };
    }
  | {
      platform: 'telegram';
      viewId: string;
      accountId: string;
      occurredAt: string;
      type: 'message_observed';
      payload: TelegramMessageSnapshotV1 & {
        conversationTitle?: string;
      };
    }
  | {
      platform: 'telegram';
      viewId: string;
      accountId: string;
      occurredAt: string;
      type: 'checkpoint';
      payload: {
        conversationId: string;
        messageId?: string;
        clientMessageId?: string;
        seq: number;
      };
    };

export type RuntimeInjectionSignalTypeV1 = RuntimeInjectionSignalV1['type'];

export interface RuntimeSendGateRequestV1 extends RuntimeBridgeTargetMetaV1 {
  occurredAt: string;
  conversationId: string;
  text: string;
  clientMessageId?: string;
  replyToMessageId?: string;
}

export type RuntimeSendGateResultV1 = SendGateDecisionV1;
