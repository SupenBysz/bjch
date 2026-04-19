import type {
  ConversationArchiveAttachmentProcessingControlV1,
  ConversationArchiveAttachmentProcessingSummaryV1,
  ConversationArchiveQueryConversationAttachmentItemV1
} from '@kt4/contracts';
import type { ConversationAssetRuntimeSnapshot } from './conversation-asset-runtime';
import { buildConversationAssetExecutionPlan } from './conversation-asset-execution-plan';
import { buildConversationAssetObjectUploadPreparationResult } from './conversation-asset-object-upload-preparation';
import { buildConversationAssetProcessingSnapshot } from './conversation-asset-processing';
import {
  buildConversationArchiveAttachmentProcessingSummary
} from './conversation-asset-query-enrichment';
import { buildConversationAssetRegistrationPreparationResult } from './conversation-asset-registration-preparation';
import { buildConversationAssetUploadPreparationResult } from './conversation-asset-upload-preparation';

export interface BuildConversationArchiveAttachmentControlSurfaceArgs {
  attachmentView: ConversationArchiveQueryConversationAttachmentItemV1[];
  runtimeSnapshot: ConversationAssetRuntimeSnapshot;
  stagingRootPath?: string | null;
}

export interface ConversationArchiveAttachmentControlSurface {
  summary: ConversationArchiveAttachmentProcessingSummaryV1;
  control: ConversationArchiveAttachmentProcessingControlV1;
}

function buildScopedConversationAssetRuntimeSnapshot(
  attachmentView: ConversationArchiveQueryConversationAttachmentItemV1[],
  runtimeSnapshot: ConversationAssetRuntimeSnapshot
): ConversationAssetRuntimeSnapshot {
  const scopedAssetLocalIds = new Set(attachmentView.map((item) => item.assetLocalId));
  const records = runtimeSnapshot.records.filter((record) => scopedAssetLocalIds.has(record.assetLocalId));

  return {
    status: runtimeSnapshot.status,
    pendingCount: runtimeSnapshot.pendingCount,
    retryableFailureCount: runtimeSnapshot.retryableFailureCount,
    permanentFailureCount: runtimeSnapshot.permanentFailureCount,
    lastError: runtimeSnapshot.lastError ?? null,
    records
  };
}

export function buildConversationArchiveAttachmentControlSurface(
  args: BuildConversationArchiveAttachmentControlSurfaceArgs
): ConversationArchiveAttachmentControlSurface {
  const { attachmentView, runtimeSnapshot, stagingRootPath } = args;
  const summary = buildConversationArchiveAttachmentProcessingSummary(attachmentView);
  const preparationLimit = Math.max(1, Math.min(200, attachmentView.length || 50));
  const scopedRuntimeSnapshot = buildScopedConversationAssetRuntimeSnapshot(attachmentView, runtimeSnapshot);
  const scopedProcessingSnapshot = buildConversationAssetProcessingSnapshot(scopedRuntimeSnapshot, {
    stagingRootPath: stagingRootPath ?? null
  });
  const uploadPreparation = buildConversationAssetUploadPreparationResult(
    {
      limit: preparationLimit
    },
    attachmentView
  );
  const objectUploadPreparation = buildConversationAssetObjectUploadPreparationResult(
    {
      limit: preparationLimit
    },
    attachmentView,
    scopedRuntimeSnapshot
  );
  const registrationPreparation = buildConversationAssetRegistrationPreparationResult(
    {
      limit: preparationLimit
    },
    attachmentView
  );

  return {
    summary,
    control: {
      executionPlan: buildConversationAssetExecutionPlan({
        processingSnapshot: scopedProcessingSnapshot,
        uploadPreparation,
        objectUploadPreparation,
        registrationPreparation
      }),
      uploadPreparation,
      objectUploadPreparation,
      registrationPreparation
    }
  };
}
