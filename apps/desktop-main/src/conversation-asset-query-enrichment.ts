import type { ConversationArchiveQueryConversationAttachmentItemV1 } from '@kt3/contracts';
import type { ConversationAssetRuntimeSnapshot } from './conversation-asset-runtime';
import { buildConversationAssetProcessingSnapshot } from './conversation-asset-processing';

export interface EnrichConversationArchiveAttachmentViewOptions {
  runtimeSnapshot: ConversationAssetRuntimeSnapshot;
  stagingRootPath?: string | null;
}

function buildFallbackAttachmentProcessing(
  item: ConversationArchiveQueryConversationAttachmentItemV1
): {
  processingStatus:
    | 'pending_capture'
    | 'uploaded'
    | null;
  processingAction:
    | 'none'
    | null;
  processingReason: string | null;
} {
  switch (item.uploadStatus) {
    case 'uploaded':
      return {
        processingStatus: 'uploaded',
        processingAction: 'none',
        processingReason: 'upload_completed'
      };
    case 'pending_capture':
      return {
        processingStatus: 'pending_capture',
        processingAction: null,
        processingReason: null
      };
    case 'pending_upload':
      return {
        processingStatus: null,
        processingAction: null,
        processingReason: null
      };
    case 'failed':
    default:
      return {
        processingStatus: null,
        processingAction: null,
        processingReason: null
      };
  }
}

export function enrichConversationArchiveAttachmentViewWithProcessing(
  attachmentView: ConversationArchiveQueryConversationAttachmentItemV1[],
  options: EnrichConversationArchiveAttachmentViewOptions
): ConversationArchiveQueryConversationAttachmentItemV1[] {
  if (attachmentView.length === 0) {
    return attachmentView;
  }

  const processingSnapshot = buildConversationAssetProcessingSnapshot(options.runtimeSnapshot, {
    stagingRootPath: options.stagingRootPath ?? null
  });
  const processingItemByAssetLocalId = new Map(
    processingSnapshot.items.map((item) => [item.assetLocalId, item] as const)
  );

  return attachmentView.map((item) => {
    const processing = processingItemByAssetLocalId.get(item.assetLocalId);
    if (!processing) {
      return {
        ...item,
        ...buildFallbackAttachmentProcessing(item)
      };
    }

    return {
      ...item,
      processingStatus:
        processing.status as ConversationArchiveQueryConversationAttachmentItemV1['processingStatus'],
      processingAction:
        processing.action as ConversationArchiveQueryConversationAttachmentItemV1['processingAction'],
      processingReason: processing.reason,
      localStagingExists: processing.localStagingExists ?? false,
      captureSourceKind: processing.captureSourceKind ?? null,
      captureCapable: processing.captureCapable ?? null
    };
  });
}
