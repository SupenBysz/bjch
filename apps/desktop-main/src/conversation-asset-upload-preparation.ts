import { statSync } from 'node:fs';
import type { ConversationArchiveQueryConversationAttachmentItemV1 } from '@kt3/contracts';

export interface ConversationAssetUploadPreparationInput {
  limit: number;
}

export interface ConversationAssetUploadPreparationItem
  extends ConversationArchiveQueryConversationAttachmentItemV1 {
  localFileSizeBytes?: number | null;
  readyForAuthorization: boolean;
  authorizationBlockingReason: string | null;
  authorizationMaterial: ConversationAssetUploadPreparationMaterial | null;
}

export interface ConversationAssetUploadPreparationMaterial {
  assetLocalId: string;
  platform: string;
  instanceId: string;
  accountId: string;
  conversationId: string;
  messageId?: string | null;
  kind: string;
  mimeType?: string | null;
  fileName?: string | null;
  sizeBytes?: number | null;
  sha256?: string | null;
  localStagingPath: string;
  localFileSizeBytes: number;
}

export interface ConversationAssetUploadPreparationResult {
  input: ConversationAssetUploadPreparationInput;
  summary: {
    itemCount: number;
    readyCount: number;
    missingLocalFileCount: number;
    missingIdentityCount: number;
  };
  items: ConversationAssetUploadPreparationItem[];
}

function readLocalFileSizeBytes(localStagingPath: string | null | undefined) {
  const target = `${localStagingPath ?? ''}`.trim();
  if (!target) {
    return null;
  }

  try {
    const stat = statSync(target);
    return stat.isFile() ? stat.size : null;
  } catch {
    return null;
  }
}

function buildAuthorizationMaterial(
  item: ConversationArchiveQueryConversationAttachmentItemV1,
  localFileSizeBytes: number | null
): ConversationAssetUploadPreparationMaterial | null {
  const localStagingPath = `${item.localStagingPath ?? ''}`.trim();
  if (!localStagingPath || localFileSizeBytes === null) {
    return null;
  }

  const platform = `${item.platform ?? ''}`.trim();
  const instanceId = `${item.instanceId ?? ''}`.trim();
  const accountId = `${item.accountId ?? ''}`.trim();
  const conversationId = `${item.conversationId ?? ''}`.trim();
  const kind = `${item.kind ?? ''}`.trim();

  if (!platform || !instanceId || !accountId || !conversationId || !kind) {
    return null;
  }

  return {
    assetLocalId: item.assetLocalId,
    platform,
    instanceId,
    accountId,
    conversationId,
    messageId: item.messageId ?? null,
    kind,
    mimeType: item.mimeType ?? null,
    fileName: item.fileName ?? null,
    sizeBytes: item.sizeBytes ?? null,
    sha256: item.sha256 ?? null,
    localStagingPath,
    localFileSizeBytes
  };
}

export function buildConversationAssetUploadPreparationResult(
  input: ConversationAssetUploadPreparationInput,
  attachmentItems: ConversationArchiveQueryConversationAttachmentItemV1[]
): ConversationAssetUploadPreparationResult {
  const normalizedLimit = Math.max(1, Math.min(200, Math.trunc(input.limit || 50)));
  const filtered = attachmentItems
    .filter((item) => item.processingAction === 'request_upload_authorization')
    .slice(0, normalizedLimit);

  const items: ConversationAssetUploadPreparationItem[] = filtered.map((item) => {
    const localFileSizeBytes = readLocalFileSizeBytes(item.localStagingPath);
    const authorizationMaterial = buildAuthorizationMaterial(item, localFileSizeBytes);
    const readyForAuthorization = Boolean(item.localStagingExists && authorizationMaterial);
    let authorizationBlockingReason: string | null = null;

    if (!item.localStagingExists || localFileSizeBytes === null) {
      authorizationBlockingReason = 'missing_local_file';
    } else if (!authorizationMaterial) {
      authorizationBlockingReason = 'missing_authorization_identity';
    }

    return {
      ...item,
      localFileSizeBytes,
      readyForAuthorization,
      authorizationBlockingReason,
      authorizationMaterial
    };
  });

  return {
    input: {
      limit: normalizedLimit
    },
    summary: {
      itemCount: items.length,
      readyCount: items.filter((item) => item.readyForAuthorization).length,
      missingLocalFileCount: items.filter((item) => item.authorizationBlockingReason === 'missing_local_file').length,
      missingIdentityCount: items.filter((item) => item.authorizationBlockingReason === 'missing_authorization_identity').length
    },
    items
  };
}
