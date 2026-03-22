export type SendGateModeV1 = 'assist' | 'warn' | 'strict';

export interface SendGateDecisionV1 {
  allowed: boolean;
  mode: SendGateModeV1;
  reasonCode?: string;
  message?: string;
}
