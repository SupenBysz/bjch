import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import type { ConversationAssetRecord, ConversationAssetRuntime } from './conversation-asset-runtime';
import { buildConversationAssetProcessingSnapshot } from './conversation-asset-processing';

export interface ConversationAssetProcessingDriverResult {
  preparedCount: number;
  preparedAssetLocalIds: string[];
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
      preparedAssetLocalIds: []
    };
  }

  const snapshot = buildConversationAssetProcessingSnapshot(options.runtime.snapshot(), {
    stagingRootPath
  });

  const pendingCaptureItems = snapshot.items.filter(
    (item) =>
      item.action === 'capture_locally' &&
      item.status === 'pending_capture' &&
      item.plannedLocalStagingPath
  );

  const preparedAssetLocalIds: string[] = [];

  for (const item of pendingCaptureItems) {
    const localStagingPath = `${item.plannedLocalStagingPath ?? ''}`.trim();
    if (!localStagingPath) {
      continue;
    }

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
  }

  return {
    preparedCount: preparedAssetLocalIds.length,
    preparedAssetLocalIds
  };
}
