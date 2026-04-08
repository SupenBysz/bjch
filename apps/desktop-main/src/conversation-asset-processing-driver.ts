import path from 'node:path';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import type { ConversationAssetRecord, ConversationAssetRuntime } from './conversation-asset-runtime';
import { buildConversationAssetProcessingSnapshot } from './conversation-asset-processing';
import {
  captureConversationAssetLocally,
  resolveConversationAssetLocalCaptureSourceKind
} from './conversation-asset-local-capture';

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

export interface ConversationAssetProcessingMissingLocalStagingResult {
  invalidatedCount: number;
  invalidatedAssetLocalIds: string[];
}

export interface ConversationAssetProcessingAuthorizationExpiryResult {
  expiredCount: number;
  expiredAssetLocalIds: string[];
}

export interface ConversationAssetProcessingRetryResult {
  retriedCount: number;
  retriedAssetLocalIds: string[];
}

interface ConversationAssetProcessingDriverOptions {
  runtime: ConversationAssetRuntime;
  stagingRootPath?: string | null;
  persistRecord: (record: ConversationAssetRecord | null) => Promise<unknown>;
}

function canRetryConversationAssetLocalProcessing(record: ConversationAssetRecord) {
  const previousStatus = record.uploadState.previousStatus;

  if (!previousStatus) {
    return false;
  }

  if (previousStatus === 'pending_capture') {
    return resolveConversationAssetLocalCaptureSourceKind(record) !== 'none';
  }

  if (previousStatus === 'staging_local') {
    return Boolean(record.uploadState.localStagingPath || resolveConversationAssetLocalCaptureSourceKind(record) !== 'none');
  }

  if (
    previousStatus === 'pending_upload_authorization' ||
    previousStatus === 'upload_authorized' ||
    previousStatus === 'uploading_object_storage' ||
    previousStatus === 'awaiting_asset_service_registration' ||
    previousStatus === 'registering_asset_service'
  ) {
    return true;
  }

  return false;
}

export async function retryConversationAssetLocalProcessingFailures(
  options: ConversationAssetProcessingDriverOptions
): Promise<ConversationAssetProcessingRetryResult> {
  const retryableItems = options.runtime
    .snapshot()
    .records
    .filter(
      (record) =>
        record.uploadState.status === 'retryable_failed' &&
        canRetryConversationAssetLocalProcessing(record)
    );

  const retriedAssetLocalIds: string[] = [];

  for (const record of retryableItems) {
    const transitioned = await options.runtime.transition(record.assetLocalId, {
      type: 'retry'
    });

    if (!transitioned) {
      continue;
    }

    retriedAssetLocalIds.push(record.assetLocalId);
    await options.persistRecord(transitioned);
  }

  return {
    retriedCount: retriedAssetLocalIds.length,
    retriedAssetLocalIds
  };
}

export async function expireConversationAssetUploadAuthorizations(
  options: ConversationAssetProcessingDriverOptions
): Promise<ConversationAssetProcessingAuthorizationExpiryResult> {
  const now = Date.now();
  const expiringItems = options.runtime
    .snapshot()
    .records
    .filter((record) => {
      if (record.uploadState.status !== 'upload_authorized') {
        return false;
      }

      const expiresAt = `${record.uploadState.uploadAuthorizationExpiresAt ?? ''}`.trim();
      if (!expiresAt) {
        return false;
      }

      const expiresAtMs = Date.parse(expiresAt);
      return Number.isFinite(expiresAtMs) && expiresAtMs <= now;
    });

  const expiredAssetLocalIds: string[] = [];

  for (const record of expiringItems) {
    const transitioned = await options.runtime.transition(record.assetLocalId, {
      type: 'expire-upload-authorization'
    });

    if (!transitioned) {
      continue;
    }

    expiredAssetLocalIds.push(record.assetLocalId);
    await options.persistRecord(transitioned);
  }

  return {
    expiredCount: expiredAssetLocalIds.length,
    expiredAssetLocalIds
  };
}

export async function invalidateConversationAssetMissingLocalStaging(
  options: ConversationAssetProcessingDriverOptions
): Promise<ConversationAssetProcessingMissingLocalStagingResult> {
  const invalidItems = options.runtime
    .snapshot()
    .records
    .filter((record) => {
      if (
        record.uploadState.status !== 'pending_upload_authorization' &&
        record.uploadState.status !== 'upload_authorized'
      ) {
        return false;
      }

      const localStagingPath = `${record.uploadState.localStagingPath ?? ''}`.trim();
      return Boolean(localStagingPath) && !existsSync(localStagingPath);
    });

  const invalidatedAssetLocalIds: string[] = [];

  for (const record of invalidItems) {
    const transitioned = await options.runtime.transition(record.assetLocalId, {
      type: 'invalidate-local-staging',
      error: 'local_staging_missing'
    });

    if (!transitioned) {
      continue;
    }

    invalidatedAssetLocalIds.push(record.assetLocalId);
    await options.persistRecord(transitioned);
  }

  return {
    invalidatedCount: invalidatedAssetLocalIds.length,
    invalidatedAssetLocalIds
  };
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
