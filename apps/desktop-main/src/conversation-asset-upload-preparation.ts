import { statSync } from 'node:fs';
import type { ConversationArchiveQueryConversationAttachmentItemV1 } from '@kt3/contracts';

export interface ConversationAssetUploadPreparationInput {
  limit: number;
}

export interface ConversationAssetUploadPreparationItem
  extends ConversationArchiveQueryConversationAttachmentItemV1 {
  localFileSizeBytes?: number | null;
  readyForAuthorization: boolean;
}

export interface ConversationAssetUploadPreparationResult {
  input: ConversationAssetUploadPreparationInput;
  summary: {
    itemCount: number;
    readyCount: number;
    missingLocalFileCount: number;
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
    const readyForAuthorization = Boolean(item.localStagingExists && localFileSizeBytes !== null);
    return {
      ...item,
      localFileSizeBytes,
      readyForAuthorization
    };
  });

  return {
    input: {
      limit: normalizedLimit
    },
    summary: {
      itemCount: items.length,
      readyCount: items.filter((item) => item.readyForAuthorization).length,
      missingLocalFileCount: items.filter((item) => !item.readyForAuthorization).length
    },
    items
  };
}
