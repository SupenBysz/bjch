export type DesktopSupportTicketStatusV1 =
  | 'open'
  | 'processing'
  | 'waiting_user'
  | 'resolved'
  | 'closed';

export type DesktopSupportTicketTypeV1 = 'bug' | 'feedback' | 'question' | 'other';

export type DesktopSupportMessageSenderTypeV1 = 'user' | 'support' | 'system';

export type DesktopSupportMessageVisibilityV1 = 'public' | 'internal';

export type DesktopSupportAttachmentRoleV1 = 'user_attachment' | 'system_screenshot';

export interface DesktopSupportAttachmentInputV1 {
  assetId: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  attachmentRole?: DesktopSupportAttachmentRoleV1;
}

export interface DesktopSupportLocalAttachmentInputV1 {
  id: string;
  filePath: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  attachmentRole?: DesktopSupportAttachmentRoleV1;
  deleteAfterUpload?: boolean;
}

export interface DesktopSupportAttachmentV1 extends DesktopSupportAttachmentInputV1 {
  id: string;
  ticketId: string;
  messageId?: string;
  createdAt: string;
}

export interface DesktopSupportDiagnosticSnapshotV1 {
  id: string;
  ticketId: string;
  snapshot: Record<string, unknown>;
  createdAt: string;
}

export interface DesktopSupportTicketV1 {
  id: string;
  ticketNo: string;
  type: DesktopSupportTicketTypeV1;
  title: string;
  description: string;
  status: DesktopSupportTicketStatusV1;
  priority?: string;
  userId: string;
  institutionId?: string;
  teamId?: string;
  assigneeId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DesktopSupportMessageV1 {
  id: string;
  ticketId: string;
  senderType: DesktopSupportMessageSenderTypeV1;
  senderId?: string;
  visibility: DesktopSupportMessageVisibilityV1;
  content: string;
  attachments?: DesktopSupportAttachmentV1[];
  createdAt: string;
}

export interface DesktopSupportTicketDetailV1 {
  ticket: DesktopSupportTicketV1;
  messages: DesktopSupportMessageV1[];
  attachments?: DesktopSupportAttachmentV1[];
  diagnostic?: DesktopSupportDiagnosticSnapshotV1;
}

export interface DesktopSupportTicketListResultV1 {
  items: DesktopSupportTicketV1[];
  total: number;
}

export interface DesktopSupportCreateTicketRequestV1 {
  type: DesktopSupportTicketTypeV1;
  title: string;
  description: string;
  priority?: string;
  attachments?: DesktopSupportAttachmentInputV1[];
  diagnosticSnapshot?: Record<string, unknown>;
}

export interface DesktopSupportAddMessageRequestV1 {
  content: string;
  attachments?: DesktopSupportAttachmentInputV1[];
  localAttachments?: DesktopSupportLocalAttachmentInputV1[];
}

export interface DesktopSupportAttachmentPreviewV1 {
  attachmentId: string;
  assetId: string;
  fileName: string;
  contentType: string;
  url: string;
}

export type DesktopSupportCreateFeedbackInputV1 = Omit<
  DesktopSupportCreateTicketRequestV1,
  'diagnosticSnapshot' | 'attachments'
> & {
  includeDiagnostic?: boolean;
  includeScreenshot?: boolean;
  localAttachments?: DesktopSupportLocalAttachmentInputV1[];
};

export interface DesktopSupportFeedbackSnapshotV1 {
  serviceConfigured: boolean;
  tickets: DesktopSupportTicketV1[];
  lastLoadedAt?: string;
  lastError?: string;
}
