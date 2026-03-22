export type LeadCaptureModeV1 = 'manual' | 'assisted' | 'strict';

export type LeadCandidateStatusV1 = 'new' | 'qualified' | 'ignored' | 'converted';

export interface LeadSourceRefV1 {
  platform: string;
  accountId: string;
  conversationId: string;
  eventId: string;
  messageId?: string;
}

export interface LeadCandidateV1 {
  leadId: string;
  source: LeadSourceRefV1;
  displayName?: string;
  contactHandle?: string;
  tags?: string[];
  capturedAt: string;
  status: LeadCandidateStatusV1;
}
