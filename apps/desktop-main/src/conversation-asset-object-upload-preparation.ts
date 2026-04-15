import type { ConversationArchiveQueryConversationAttachmentItemV1 } from '@kt4/contracts';
import type { ConversationAssetRuntimeSnapshot } from './conversation-asset-runtime';

export interface ConversationAssetObjectUploadPreparationInput {
  limit: number;
}

export interface ConversationAssetObjectUploadPreparationMaterial {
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
  uploadAuthorizationId: string;
  uploadAuthorizationExpiresAt?: string | null;
}

export interface ConversationAssetObjectUploadPreparationItem
  extends ConversationArchiveQueryConversationAttachmentItemV1 {
  uploadAuthorizationId?: string | null;
  uploadAuthorizationExpiresAt?: string | null;
  uploadAuthorizationConsumedAt?: string | null;
  objectUploadReady: boolean;
  objectUploadBlockingReason: string | null;
  objectUploadMaterial: ConversationAssetObjectUploadPreparationMaterial | null;
}

export interface ConversationAssetObjectUploadPreparationResult {
  input: ConversationAssetObjectUploadPreparationInput;
  summary: {
    itemCount: number;
    readyCount: number;
    missingAuthorizationCount: number;
    missingLocalFileCount: number;
    inProgressCount: number;
  };
  items: ConversationAssetObjectUploadPreparationItem[];
}

function buildObjectUploadMaterial(
  item: ConversationArchiveQueryConversationAttachmentItemV1,
  runtimeRecord: ConversationAssetRuntimeSnapshot['records'][number] | undefined
): ConversationAssetObjectUploadPreparationMaterial | null {
  const localStagingPath = `${item.localStagingPath ?? ''}`.trim();
  const platform = `${item.platform ?? ''}`.trim();
  const instanceId = `${item.instanceId ?? ''}`.trim();
  const accountId = `${item.accountId ?? ''}`.trim();
  const conversationId = `${item.conversationId ?? ''}`.trim();
  const kind = `${item.kind ?? ''}`.trim();
  const uploadAuthorizationId = `${runtimeRecord?.uploadState.uploadAuthorizationId ?? ''}`.trim();

  if (
    !localStagingPath ||
    !platform ||
    !instanceId ||
    !accountId ||
    !conversationId ||
    !kind ||
    !uploadAuthorizationId
  ) {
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
    uploadAuthorizationId,
    uploadAuthorizationExpiresAt: runtimeRecord?.uploadState.uploadAuthorizationExpiresAt ?? null
  };
}

export function buildConversationAssetObjectUploadPreparationResult(
  input: ConversationAssetObjectUploadPreparationInput,
  attachmentItems: ConversationArchiveQueryConversationAttachmentItemV1[],
  runtimeSnapshot: ConversationAssetRuntimeSnapshot
): ConversationAssetObjectUploadPreparationResult {
  const normalizedLimit = Math.max(1, Math.min(200, Math.trunc(input.limit || 50)));
  const runtimeRecordByAssetLocalId = new Map(
    runtimeSnapshot.records.map((record) => [record.assetLocalId, record] as const)
  );
  const filtered = attachmentItems
    .filter((item) => item.processingAction === 'upload_object_storage')
    .slice(0, normalizedLimit);

  const items: ConversationAssetObjectUploadPreparationItem[] = filtered.map((item) => {
    const runtimeRecord = runtimeRecordByAssetLocalId.get(item.assetLocalId);
    const uploadAuthorizationId = runtimeRecord?.uploadState.uploadAuthorizationId ?? null;
    const uploadAuthorizationExpiresAt = runtimeRecord?.uploadState.uploadAuthorizationExpiresAt ?? null;
    const uploadAuthorizationConsumedAt = runtimeRecord?.uploadState.uploadAuthorizationConsumedAt ?? null;
    const objectUploadMaterial = buildObjectUploadMaterial(item, runtimeRecord);
    let objectUploadBlockingReason: string | null = null;

    if (!item.localStagingExists) {
      objectUploadBlockingReason = 'missing_local_file';
    } else if (!uploadAuthorizationId) {
      objectUploadBlockingReason = 'missing_upload_authorization';
    } else if (uploadAuthorizationConsumedAt) {
      objectUploadBlockingReason = 'upload_in_progress';
    }

    return {
      ...item,
      uploadAuthorizationId,
      uploadAuthorizationExpiresAt,
      uploadAuthorizationConsumedAt,
      objectUploadReady: objectUploadBlockingReason === null && Boolean(objectUploadMaterial),
      objectUploadBlockingReason,
      objectUploadMaterial
    };
  });

  return {
    input: {
      limit: normalizedLimit
    },
    summary: {
      itemCount: items.length,
      readyCount: items.filter((item) => item.objectUploadReady).length,
      missingAuthorizationCount: items.filter((item) => item.objectUploadBlockingReason === 'missing_upload_authorization').length,
      missingLocalFileCount: items.filter((item) => item.objectUploadBlockingReason === 'missing_local_file').length,
      inProgressCount: items.filter((item) => item.objectUploadBlockingReason === 'upload_in_progress').length
    },
    items
  };
}
