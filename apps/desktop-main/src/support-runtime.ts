import { createHash } from 'node:crypto';
import path from 'node:path';
import { readFile, stat, unlink } from 'node:fs/promises';
import type {
  DesktopSupportAddMessageRequestV1,
  DesktopSupportAttachmentInputV1,
  DesktopSupportAttachmentPreviewV1,
  DesktopSupportCreateFeedbackInputV1,
  DesktopSupportLocalAttachmentInputV1,
  DesktopSupportTicketDetailV1,
  DesktopSupportTicketListResultV1,
  DesktopSystemInfoV1
} from '@kt4/contracts';
import type { AssetClient, AssetServiceAuthContext, SupportAuthContext, SupportClient } from '@kt4/communication';
import type { AuthRuntime } from './auth-runtime';

export interface SupportRuntime {
  createTicket(input: DesktopSupportCreateFeedbackInputV1): Promise<DesktopSupportTicketDetailV1>;
  listMyTickets(): Promise<DesktopSupportTicketListResultV1>;
  getMyTicket(ticketId: string): Promise<DesktopSupportTicketDetailV1>;
  addMyMessage(ticketId: string, input: DesktopSupportAddMessageRequestV1): Promise<DesktopSupportTicketDetailV1>;
  getAttachmentPreview(ticketId: string, attachmentId: string): Promise<DesktopSupportAttachmentPreviewV1>;
}

interface SupportRuntimeOptions {
  client: SupportClient;
  assetClient: AssetClient;
  authRuntime: AuthRuntime;
  clientVersion: string;
  serviceConfigured: boolean;
  diagnosticsProvider: () => Promise<DesktopSystemInfoV1>;
  screenshotProvider?: () => Promise<DesktopSupportLocalAttachmentInputV1 | null>;
  correlationIdFactory: (prefix: string) => string;
}

const SUPPORT_ATTACHMENT_MAX_COUNT = 10;
const SUPPORT_ATTACHMENT_MAX_SIZE_BYTES = 20 * 1024 * 1024;

const SUPPORT_ATTACHMENT_CONTENT_TYPES: Record<string, string> = {
  '.gif': 'image/gif',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.log': 'text/plain',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.txt': 'text/plain',
  '.webp': 'image/webp',
  '.zip': 'application/zip'
};

function trimString(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function inferSupportAttachmentContentType(fileName: string, contentType?: string | null) {
  const normalized = trimString(contentType).toLowerCase();
  if (normalized) {
    return normalized;
  }
  return SUPPORT_ATTACHMENT_CONTENT_TYPES[path.extname(fileName).toLowerCase()] ?? 'application/octet-stream';
}

function normalizeSupportLocalAttachment(input: DesktopSupportLocalAttachmentInputV1): DesktopSupportLocalAttachmentInputV1 | null {
  const filePath = trimString(input.filePath);
  const fileName = trimString(input.fileName) || path.basename(filePath);
  if (!filePath || !fileName || input.sizeBytes <= 0 || input.sizeBytes > SUPPORT_ATTACHMENT_MAX_SIZE_BYTES) {
    return null;
  }
  const contentType = inferSupportAttachmentContentType(fileName, input.contentType);
  if (!Object.values(SUPPORT_ATTACHMENT_CONTENT_TYPES).includes(contentType)) {
    return null;
  }
  return {
    id: trimString(input.id) || `${Date.now()}-${fileName}`,
    filePath,
    fileName,
    contentType,
    sizeBytes: input.sizeBytes,
    attachmentRole: input.attachmentRole,
    deleteAfterUpload: input.deleteAfterUpload
  };
}

function resolveInstitutionId(snapshot: ReturnType<AuthRuntime['snapshot']>) {
  return (
    trimString(snapshot.privateRuntime?.tenantId) ||
    trimString(snapshot.privateRuntime?.customerId) ||
    undefined
  );
}

function buildAuthContext(options: SupportRuntimeOptions): SupportAuthContext {
  const snapshot = options.authRuntime.snapshot();
  const accessToken = options.authRuntime.getAccessToken();
  if (!accessToken || !snapshot.userId) {
    throw new Error('support_auth_required');
  }
  return {
    accessToken,
    deviceId: snapshot.deviceId,
    userId: snapshot.userId,
    username: snapshot.username,
    institutionId: resolveInstitutionId(snapshot),
    scopeType: snapshot.privateRuntime?.enabled ? 'private_institution' : 'platform'
  };
}

function buildAssetAuthContext(auth: SupportAuthContext): AssetServiceAuthContext {
  return {
    accessToken: auth.accessToken,
    deviceId: auth.deviceId,
    userId: auth.userId,
    username: auth.username,
    tenantId: auth.institutionId,
    institutionId: auth.institutionId,
    teamId: auth.teamId,
    scopeType: auth.scopeType
  };
}

function normalizeTicketId(value: unknown) {
  const ticketId = trimString(value);
  if (!ticketId) {
    throw new Error('support_ticket_id_required');
  }
  return ticketId;
}

function normalizeCreateInput(input: DesktopSupportCreateFeedbackInputV1): DesktopSupportCreateFeedbackInputV1 {
  const title = trimString(input.title);
  const description = trimString(input.description);
  if (!title || !description) {
    throw new Error('support_ticket_title_description_required');
  }
  return {
    type: input.type,
    title,
    description,
    priority: trimString(input.priority) || undefined,
    includeDiagnostic: true,
    localAttachments: Array.isArray(input.localAttachments)
      ? input.localAttachments
          .slice(0, SUPPORT_ATTACHMENT_MAX_COUNT)
          .map(normalizeSupportLocalAttachment)
          .filter((item): item is DesktopSupportLocalAttachmentInputV1 => Boolean(item))
      : []
  };
}

function normalizeAddMessageInput(input: DesktopSupportAddMessageRequestV1): DesktopSupportAddMessageRequestV1 {
  const content = trimString(input.content);
  if (!content) {
    throw new Error('support_ticket_message_required');
  }
  return {
    content,
    attachments: Array.isArray(input.attachments)
      ? input.attachments
          .slice(0, SUPPORT_ATTACHMENT_MAX_COUNT)
          .filter((item): item is DesktopSupportAttachmentInputV1 => {
            return Boolean(
              item &&
              trimString(item.assetId) &&
              trimString(item.fileName) &&
              trimString(item.contentType) &&
              Number.isFinite(item.sizeBytes) &&
              item.sizeBytes > 0 &&
              item.sizeBytes <= SUPPORT_ATTACHMENT_MAX_SIZE_BYTES
            );
          })
      : []
    ,
    localAttachments: Array.isArray(input.localAttachments)
      ? input.localAttachments
          .slice(0, SUPPORT_ATTACHMENT_MAX_COUNT)
          .map(normalizeSupportLocalAttachment)
          .filter((item): item is DesktopSupportLocalAttachmentInputV1 => Boolean(item))
      : []
  };
}

async function uploadSupportAttachment(
  options: SupportRuntimeOptions,
  auth: SupportAuthContext,
  attachment: DesktopSupportLocalAttachmentInputV1
): Promise<DesktopSupportAttachmentInputV1> {
  try {
    const fileStat = await stat(attachment.filePath);
    if (!fileStat.isFile() || fileStat.size !== attachment.sizeBytes || fileStat.size <= 0 || fileStat.size > SUPPORT_ATTACHMENT_MAX_SIZE_BYTES) {
      throw new Error('support_attachment_invalid');
    }
    const content = await readFile(attachment.filePath);
    const sha256 = createHash('sha256').update(content).digest('hex');
    const assetAuth = buildAssetAuthContext(auth);
    const uploadSession = await options.assetClient.createUploadSession(
      {
        platform: 'desktop',
        instanceId: auth.deviceId ?? 'desktop',
        accountId: auth.userId ?? 'desktop-user',
        conversationId: 'support-feedback',
        kind: attachment.contentType.startsWith('image/') ? 'image' : 'file',
        purpose: 'support_feedback',
        preferredUploadMode: 'auto',
        businessRefType: 'support_feedback',
        businessRefId: attachment.id,
        mimeType: attachment.contentType,
        fileName: attachment.fileName,
        sizeBytes: attachment.sizeBytes,
        sha256
      },
      assetAuth,
      options.correlationIdFactory('support-asset-session')
    );
    const uploadMode = uploadSession.uploadMode === 'direct' ? 'direct' : 'proxy';
    await options.assetClient.uploadObject(
      uploadSession.uploadSessionId,
      {
        uploadMode,
        uploadUrl: uploadSession.uploadUrl,
        uploadHeaders: uploadSession.uploadHeaders,
        content: content as unknown as BodyInit,
        contentType: attachment.contentType,
        contentLength: attachment.sizeBytes,
        sha256
      },
      assetAuth,
      options.correlationIdFactory('support-asset-upload')
    );
    const completion = await options.assetClient.completeUploadSession(
      uploadSession.uploadSessionId,
      {
        objectKey: uploadSession.objectKey ?? '',
        sizeBytes: attachment.sizeBytes,
        sha256
      },
      assetAuth,
      options.correlationIdFactory('support-asset-complete')
    );
    return {
      assetId: completion.assetId,
      fileName: attachment.fileName,
      contentType: attachment.contentType,
      sizeBytes: attachment.sizeBytes,
      attachmentRole: attachment.attachmentRole
    };
  } finally {
    if (attachment.deleteAfterUpload) {
      await unlink(attachment.filePath).catch(() => undefined);
    }
  }
}

async function uploadSupportAttachments(
  options: SupportRuntimeOptions,
  auth: SupportAuthContext,
  attachments: DesktopSupportLocalAttachmentInputV1[] | undefined
) {
  const uploaded: DesktopSupportAttachmentInputV1[] = [];
  for (const attachment of attachments ?? []) {
    try {
      uploaded.push(await uploadSupportAttachment(options, auth, attachment));
    } catch (error) {
      console.warn('[kt4-desktop-client] support-attachment-upload-skipped', {
        fileName: attachment.fileName,
        error: error instanceof Error ? error.message : 'support_attachment_upload_failed'
      });
    }
  }
  return uploaded;
}

async function buildSupportScreenshotAttachment(
  options: SupportRuntimeOptions
): Promise<DesktopSupportLocalAttachmentInputV1 | null> {
  if (!options.screenshotProvider) {
    return null;
  }
  try {
    return await options.screenshotProvider();
  } catch (error) {
    console.warn('[kt4-desktop-client] support-screenshot-capture-skipped', {
      error: error instanceof Error ? error.message : 'support_screenshot_capture_failed'
    });
    return null;
  }
}

async function buildDiagnosticSnapshot(options: SupportRuntimeOptions) {
  const auth = options.authRuntime.snapshot();
  const system = await options.diagnosticsProvider();
  return {
    client: {
      version: options.clientVersion,
      runtimeMode: auth.privateRuntime?.runtimeMode,
      privateRuntimeEnabled: Boolean(auth.privateRuntime?.enabled)
    },
    account: {
      userId: auth.userId,
      username: auth.username,
      institutionId: resolveInstitutionId(auth)
    },
    system
  };
}

export function createSupportRuntime(options: SupportRuntimeOptions): SupportRuntime {
  function ensureConfigured() {
    if (!options.serviceConfigured) {
      throw new Error('support_service_not_configured');
    }
  }

  return {
    async createTicket(input) {
      ensureConfigured();
      const normalized = normalizeCreateInput(input);
      const auth = buildAuthContext(options);
      const diagnosticSnapshot = normalized.includeDiagnostic
        ? await buildDiagnosticSnapshot(options)
        : undefined;
      const screenshotAttachment = normalized.includeScreenshot === false
        ? null
        : await buildSupportScreenshotAttachment(options);
      const uploadAttachments = screenshotAttachment
        ? [...(normalized.localAttachments ?? []), screenshotAttachment]
        : normalized.localAttachments;
      const attachments = await uploadSupportAttachments(options, auth, uploadAttachments);
      return options.client.createTicket(
        {
          type: normalized.type,
          title: normalized.title,
          description: normalized.description,
          priority: normalized.priority,
          attachments: attachments.length > 0 ? attachments : undefined,
          diagnosticSnapshot
        },
        auth,
        options.correlationIdFactory('support-ticket-create')
      );
    },
    async listMyTickets() {
      ensureConfigured();
      return options.client.listMyTickets(
        buildAuthContext(options),
        options.correlationIdFactory('support-ticket-list')
      );
    },
    async getMyTicket(ticketId) {
      ensureConfigured();
      return options.client.getMyTicket(
        normalizeTicketId(ticketId),
        buildAuthContext(options),
        options.correlationIdFactory('support-ticket-detail')
      );
    },
    async addMyMessage(ticketId, input) {
      ensureConfigured();
      const normalized = normalizeAddMessageInput(input);
      const auth = buildAuthContext(options);
      const uploadedLocalAttachments = await uploadSupportAttachments(options, auth, normalized.localAttachments);
      const attachments = [
        ...(normalized.attachments ?? []),
        ...uploadedLocalAttachments
      ];
      return options.client.addMyMessage(
        normalizeTicketId(ticketId),
        {
          content: normalized.content,
          attachments: attachments.length ? attachments : undefined
        },
        auth,
        options.correlationIdFactory('support-ticket-message')
      );
    },
    async getAttachmentPreview(ticketId, attachmentId) {
      ensureConfigured();
      const normalizedTicketId = normalizeTicketId(ticketId);
      const normalizedAttachmentId = trimString(attachmentId);
      if (!normalizedAttachmentId) {
        throw new Error('support_attachment_id_required');
      }
      const auth = buildAuthContext(options);
      const detail = await options.client.getMyTicket(
        normalizedTicketId,
        auth,
        options.correlationIdFactory('support-ticket-preview-detail')
      );
      const attachment = (detail.attachments ?? []).find((item) => item.id === normalizedAttachmentId);
      if (!attachment) {
        throw new Error('support_attachment_not_found');
      }
      const download = await options.assetClient.createDownloadUrl(
        attachment.assetId,
        undefined,
        buildAssetAuthContext(auth),
        options.correlationIdFactory('support-attachment-preview')
      );
      return {
        attachmentId: attachment.id,
        assetId: attachment.assetId,
        fileName: attachment.fileName,
        contentType: attachment.contentType,
        url: download.url
      };
    }
  };
}
