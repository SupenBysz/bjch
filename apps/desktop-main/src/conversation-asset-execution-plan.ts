import type { ConversationAssetProcessingAction, ConversationAssetProcessingSnapshot } from './conversation-asset-processing';
import type { ConversationAssetObjectUploadPreparationResult } from './conversation-asset-object-upload-preparation';
import type { ConversationAssetRegistrationPreparationResult } from './conversation-asset-registration-preparation';
import type { ConversationAssetUploadPreparationResult } from './conversation-asset-upload-preparation';

export interface ConversationAssetExecutionPlanStage {
  action: ConversationAssetProcessingAction;
  pendingCount: number;
  readyCount: number;
  blockedCount: number;
}

export interface ConversationAssetExecutionPlan {
  status: 'idle' | 'ready' | 'blocked';
  totalActionableCount: number;
  nextAction: ConversationAssetProcessingAction;
  stages: ConversationAssetExecutionPlanStage[];
}

function countByAction(
  processingSnapshot: ConversationAssetProcessingSnapshot,
  action: ConversationAssetProcessingAction
) {
  return processingSnapshot.items.filter((item) => item.action === action).length;
}

export function buildConversationAssetExecutionPlan(args: {
  processingSnapshot: ConversationAssetProcessingSnapshot;
  uploadPreparation: ConversationAssetUploadPreparationResult;
  objectUploadPreparation: ConversationAssetObjectUploadPreparationResult;
  registrationPreparation: ConversationAssetRegistrationPreparationResult;
}): ConversationAssetExecutionPlan {
  const { processingSnapshot, uploadPreparation, objectUploadPreparation, registrationPreparation } = args;

  const capturePendingCount = countByAction(processingSnapshot, 'capture_locally');
  const retryPendingCount = countByAction(processingSnapshot, 'retry');

  const stages: ConversationAssetExecutionPlanStage[] = [
    {
      action: 'capture_locally',
      pendingCount: capturePendingCount,
      readyCount: capturePendingCount,
      blockedCount: 0
    },
    {
      action: 'request_upload_authorization',
      pendingCount: countByAction(processingSnapshot, 'request_upload_authorization'),
      readyCount: uploadPreparation.summary.readyCount,
      blockedCount:
        uploadPreparation.summary.missingLocalFileCount + uploadPreparation.summary.missingIdentityCount
    },
    {
      action: 'upload_object_storage',
      pendingCount: countByAction(processingSnapshot, 'upload_object_storage'),
      readyCount: objectUploadPreparation.summary.readyCount,
      blockedCount:
        objectUploadPreparation.summary.missingAuthorizationCount +
        objectUploadPreparation.summary.missingLocalFileCount +
        objectUploadPreparation.summary.inProgressCount
    },
    {
      action: 'register_asset_service',
      pendingCount: countByAction(processingSnapshot, 'register_asset_service'),
      readyCount: registrationPreparation.summary.readyCount,
      blockedCount:
        registrationPreparation.summary.missingObjectKeyCount +
        registrationPreparation.summary.missingIdentityCount
    },
    {
      action: 'retry',
      pendingCount: retryPendingCount,
      readyCount: retryPendingCount,
      blockedCount: 0
    }
  ];

  const totalActionableCount = stages.reduce((sum, stage) => sum + stage.pendingCount, 0);

  return {
    status: processingSnapshot.status,
    totalActionableCount,
    nextAction: processingSnapshot.nextItem?.action ?? 'none',
    stages
  };
}
