import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import type { ConversationAssetRecord, ConversationAssetRuntime } from './conversation-asset-runtime';
import { buildConversationAssetProcessingSnapshot } from './conversation-asset-processing';
import { captureConversationAssetLocally } from './conversation-asset-local-capture';

export interface ConversationAssetProcessingDriverResult {
  preparedCount: number;
  preparedAssetLocalIds: string[];
  capturedCount: number;
  capturedAssetLocalIds: string[];
}

export interface ConversationAssetProcessingReadyResult {
  advancedCount: number;
  advancedAssetLocalIds: string[];
}

interface ConversationAssetProcessingDriverOptions {
  runtime: ConversationAssetRuntime;
  stagingRootPath?: string | null;
  persistRecord: (record: ConversationAssetRecord | null) => Promise<unknown>;
}

export async function prepareConversationAssetLocalStaging(
  options: ConversationAssetProcessingDriverOptions
): Promise<ConversationAssetProcessingDriverResult> {
  const stagingRootPath = `${options.stagingRootPath ?? ''}`.trim();

  if (!stagingRootPath) {
    return {
      preparedCount: 0,
      preparedAssetLocalIds: [],
      capturedCount: 0,
      capturedAssetLocalIds: []
    };
  }

  const snapshot = buildConversationAssetProcessingSnapshot(options.runtime.snapshot(), {
    stagingRootPath
  });

  const pendingCaptureItems = snapshot.items.filter(
    (item) =>
      item.action === 'capture_locally' &&
      (item.status === 'pending_capture' || item.status === 'staging_local') &&
      (item.localStagingPath || item.plannedLocalStagingPath)
  );

  const preparedAssetLocalIds: string[] = [];
  const capturedAssetLocalIds: string[] = [];

  for (const item of pendingCaptureItems) {
    const localStagingPath = `${item.localStagingPath ?? item.plannedLocalStagingPath ?? ''}`.trim();
    if (!localStagingPath) {
      continue;
    }

    let activeRecord = options.runtime.get(item.assetLocalId);

    if (item.status === 'pending_capture') {
      await mkdir(path.dirname(localStagingPath), { recursive: true });
      const transitioned = await options.runtime.transition(item.assetLocalId, {
        type: 'start-local-staging',
        localStagingPath
      });

      if (!transitioned) {
        continue;
      }

      preparedAssetLocalIds.push(item.assetLocalId);
      await options.persistRecord(transitioned);
      activeRecord = transitioned;
    }

    if (!activeRecord) {
      continue;
    }

    const captured = await captureConversationAssetLocally(activeRecord, localStagingPath);
    if (captured.captured) {
      capturedAssetLocalIds.push(item.assetLocalId);
    }
  }

  return {
    preparedCount: preparedAssetLocalIds.length,
    preparedAssetLocalIds,
    capturedCount: capturedAssetLocalIds.length,
    capturedAssetLocalIds
  };
}

export async function advanceConversationAssetReadyForUploadAuthorization(
  options: ConversationAssetProcessingDriverOptions
): Promise<ConversationAssetProcessingReadyResult> {
  const stagingRootPath = `${options.stagingRootPath ?? ''}`.trim();

  if (!stagingRootPath) {
    return {
      advancedCount: 0,
      advancedAssetLocalIds: []
    };
  }

  const snapshot = buildConversationAssetProcessingSnapshot(options.runtime.snapshot(), {
    stagingRootPath
  });

  const readyItems = snapshot.items.filter(
    (item) =>
      item.action === 'request_upload_authorization' &&
      item.status === 'staging_local' &&
      item.localStagingExists &&
      item.localStagingPath
  );

  const advancedAssetLocalIds: string[] = [];

  for (const item of readyItems) {
    const localStagingPath = `${item.localStagingPath ?? ''}`.trim();
    if (!localStagingPath) {
      continue;
    }

    const transitioned = await options.runtime.transition(item.assetLocalId, {
      type: 'complete-local-staging',
      localStagingPath
    });

    if (!transitioned) {
      continue;
    }

    advancedAssetLocalIds.push(item.assetLocalId);
    await options.persistRecord(transitioned);
  }

  return {
    advancedCount: advancedAssetLocalIds.length,
    advancedAssetLocalIds
  };
}
