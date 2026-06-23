import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type {
  ConversationArchiveQueryAssetUploadQueueInputV1,
  ConversationArchiveQueryAssetUploadQueueResultV1,
  ConversationArchiveQueryConversationAttachmentItemV1,
  ConversationArchiveQueryConversationContextInputV1,
  ConversationArchiveQueryConversationContextResultV1,
  ConversationArchiveQueryConversationMessageRowV1,
  ConversationArchiveOpenConversationQueryInputV1,
  ConversationArchiveOpenConversationResultV1,
  ConversationTranslationArchiveRecordV1,
  ConversationTranslationPurposeV1,
  ConversationEventV1
} from '@kt4/contracts';
import { conversationArchiveMigrations } from './conversation-archive-migrations';
import {
  buildConversationArchiveQueryConversationContextResult,
  type ConversationArchiveThreadSummary,
  type ConversationArchiveQueryConversationAttachmentItem,
  type ConversationArchiveQueryConversationAttachmentInput,
  type ConversationArchiveQueryConversationContextInput,
  type ConversationArchiveQueryConversationContextResult,
  type ConversationArchiveQueryConversationMessageRow,
  buildConversationArchiveOpenConversationResult,
  type ConversationArchiveOpenConversationHistoricalTranslationRow,
  type ConversationArchiveOpenConversationRecentMessageRow
} from './conversation-archive-query';
import { applyConversationArchiveWriteModel } from './conversation-archive-write-model';
import type {
  ConversationMaterializedMessageV1,
  ConversationMessageDirectionV1,
  ConversationMessageSenderRoleV1,
  ConversationMessageStateV1
} from './conversation-message-materializer';
import {
  buildConversationAssetStagingPath,
  buildConversationArchiveDatabasePath,
  buildConversationArchiveRelativePath,
  CONVERSATION_ARCHIVE_STORAGE_VERSION,
  resolveConversationArchiveStorageRootPath
} from './conversation-archive-schema';
import {
  buildConversationTranslationSourceTextHash,
  createConversationTranslationArchiveRecordFromCompletedEvent
} from './conversation-translation-archive';

export interface ConversationArchiveRuntimeSnapshot {
  status: 'idle' | 'ready' | 'failed';
  backend: 'sqlite';
  storageVersion: number;
  schemaVersion: number;
  userDataPath: string;
  storageRootPath: string;
  relativePath: string;
  databasePath: string | null;
  assetStagingPath: string | null;
  userId?: string | null;
  lastError?: string | null;
  counts: {
    threadCount: number;
    messageEventCount: number;
    currentMessageCount: number;
    translationCount: number;
    assetCount: number;
    messageAssetCount: number;
    analysisSnapshotCount: number;
  };
  assetUploadSummary: {
    pendingCaptureCount: number;
    pendingUploadCount: number;
    uploadedCount: number;
    failedCount: number;
  };
  lastAppend?: {
    platform: string;
    accountId: string;
    conversationId: string;
    eventType: string;
    messageId?: string | null;
    clientMessageId?: string | null;
    occurredAt: string;
    appendedAt: string;
  } | null;
  lastOpenConversation?: {
    platform: string;
    accountId: string;
    conversationId: string;
    targetLang: string;
    mode: string;
    recentMessageCount: number;
    historicalTranslationCount: number;
    attachmentCount: number;
    reusableTranslationCount: number;
    gapFillRequestCount: number;
    openedAt: string;
  } | null;
}

export interface ConversationArchiveAppendResult {
  accepted: boolean;
  reason?: string;
}

export type ConversationPrivateSyncStatus = 'pending' | 'syncing' | 'synced' | 'failed' | 'conflict';

export interface ConversationPrivateSyncEnqueueInput {
  event: ConversationEventV1;
  memberId: string;
  tenantId: string;
  payloadJson: string;
  payloadHash: string;
}

export interface ConversationPrivateSyncOutboxItem {
  syncId: string;
  eventId: string;
  userId: string;
  memberId: string;
  tenantId: string;
  platform: string;
  accountId: string;
  conversationId: string;
  eventType: ConversationEventV1['eventType'];
  occurredAt: string;
  payloadJson: string;
  payloadHash: string;
  status: ConversationPrivateSyncStatus;
  attemptCount: number;
  confirmationId?: string | null;
  confirmedAt?: string | null;
  lastError?: string | null;
  nextAttemptAt?: string | null;
  lastAttemptAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationPrivateSyncFailureInput {
  syncId: string;
  error: string;
  retryable?: boolean;
  nextAttemptAt?: string | null;
}

export interface ConversationPrivateSyncSuccessInput {
  syncId: string;
  confirmationId: string;
  confirmedAt: string;
}

export type ConversationRiskMirrorTargetType = 'platform' | 'private';
export type ConversationRiskMirrorStatus = 'pending' | 'syncing' | 'synced' | 'failed' | 'conflict';

export interface ConversationRiskMirrorEnqueueInput {
  event: ConversationEventV1;
  targetType: ConversationRiskMirrorTargetType;
  targetKey: string;
  memberId: string;
  tenantId: string;
  payloadJson: string;
  payloadHash: string;
  status?: ConversationRiskMirrorStatus;
  lastError?: string | null;
  nextAttemptAt?: string | null;
}

export interface ConversationRiskMirrorOutboxItem {
  syncId: string;
  targetType: ConversationRiskMirrorTargetType;
  targetKey: string;
  eventId: string;
  userId: string;
  memberId: string;
  tenantId: string;
  platform: string;
  accountId: string;
  conversationId: string;
  eventType: ConversationEventV1['eventType'];
  occurredAt: string;
  payloadJson: string;
  payloadHash: string;
  status: ConversationRiskMirrorStatus;
  attemptCount: number;
  confirmationId?: string | null;
  confirmedAt?: string | null;
  lastError?: string | null;
  nextAttemptAt?: string | null;
  lastAttemptAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationRiskMirrorFailureInput {
  syncId: string;
  error: string;
  retryable?: boolean;
  nextAttemptAt?: string | null;
}

export interface ConversationRiskMirrorSuccessInput {
  syncId: string;
  confirmationId: string;
  confirmedAt: string;
}

export interface ConversationRiskMirrorSnapshot {
  totals: {
    total: number;
    pending: number;
    syncing: number;
    synced: number;
    failed: number;
    conflict: number;
  };
  targets: Record<
    ConversationRiskMirrorTargetType,
    {
      total: number;
      pending: number;
      syncing: number;
      synced: number;
      failed: number;
      conflict: number;
      lastError?: string | null;
      lastUpdatedAt?: string | null;
    }
  >;
}

export type ConversationRiskMirrorBackfillStatus = 'running' | 'completed' | 'failed';

export interface ConversationRiskMirrorBackfillRunInput {
  runId: string;
  userId: string;
  startedAt: string;
  endedAt: string;
  includePrivate?: boolean;
  triggerSource?: string;
}

export interface ConversationRiskMirrorBackfillRun {
  runId: string;
  userId: string;
  startedAt: string;
  endedAt: string;
  includePrivate: boolean;
  triggerSource: string;
  status: ConversationRiskMirrorBackfillStatus;
  scannedCount: number;
  enqueuedCount: number;
  skippedCount: number;
  existingCount: number;
  failedCount: number;
  lastOccurredAt?: string | null;
  lastEventId?: string | null;
  lastError?: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt?: string | null;
}

export interface ConversationRiskMirrorBackfillEventItem {
  event: ConversationEventV1;
  observedAt: string;
}

export interface ConversationRiskMirrorBackfillProgressInput {
  runId: string;
  scannedIncrement?: number;
  enqueuedIncrement?: number;
  skippedIncrement?: number;
  existingIncrement?: number;
  failedIncrement?: number;
  lastOccurredAt?: string | null;
  lastEventId?: string | null;
  status?: ConversationRiskMirrorBackfillStatus;
  lastError?: string | null;
}

export interface ConversationArchiveRuntimeOptions {
  userDataPath: string;
}

export interface ConversationArchiveRuntime {
  snapshot(): ConversationArchiveRuntimeSnapshot;
  init(): Promise<ConversationArchiveRuntimeSnapshot>;
  open(userId: string): Promise<ConversationArchiveRuntimeSnapshot>;
  ensureReady(userId?: string): Promise<ConversationArchiveRuntimeSnapshot>;
  close(): ConversationArchiveRuntimeSnapshot;
  purgePlatformInstanceData(input: {
    platform: string;
    instanceId: string;
    accountId?: string | null;
  }): Promise<{
    deletedRows: Record<string, number>;
    deletedAssetFileCount: number;
  }>;
  append(event: ConversationEventV1): Promise<ConversationArchiveAppendResult>;
  updateAssetUploadRecord(input: {
    assetLocalId: string;
    uploadStatus: 'pending_capture' | 'pending_upload' | 'uploaded' | 'failed';
    resumeStatus?:
      | 'pending_capture'
      | 'staging_local'
      | 'pending_upload_authorization'
      | 'upload_authorized'
      | 'uploading_object_storage'
      | 'awaiting_asset_service_registration'
      | 'registering_asset_service'
      | 'uploaded'
      | 'retryable_failed'
      | 'permanent_failed'
      | null;
    previousStatus?:
      | 'pending_capture'
      | 'staging_local'
      | 'pending_upload_authorization'
      | 'upload_authorized'
      | 'uploading_object_storage'
      | 'awaiting_asset_service_registration'
      | 'registering_asset_service'
      | 'uploaded'
      | 'retryable_failed'
      | 'permanent_failed'
      | null;
    localStagingPath?: string | null;
    uploadSessionId?: string | null;
    uploadAuthorizationId?: string | null;
    uploadAuthorizationExpiresAt?: string | null;
    uploadAuthorizationConsumedAt?: string | null;
    assetServiceAssetId?: string | null;
    objectKey?: string | null;
    downloadUrlSnapshot?: string | null;
    uploadedAt?: string | null;
  }): Promise<ConversationArchiveQueryConversationAttachmentItemV1 | null>;
  findReusableTranslation(input: {
    platform: string;
    accountId: string;
    conversationId: string;
    messageId: string;
    sourceText: string;
    targetLang: string;
    mode: string;
    contextDigest?: string | null;
    translationPurpose?: ConversationTranslationPurposeV1;
  }): Promise<ConversationTranslationArchiveRecordV1 | null>;
  enqueuePrivateSyncEvent(input: ConversationPrivateSyncEnqueueInput): Promise<ConversationPrivateSyncOutboxItem | null>;
  claimPendingPrivateSyncEvents(input?: { limit?: number; now?: string }): Promise<ConversationPrivateSyncOutboxItem[]>;
  markPrivateSyncEventSynced(input: ConversationPrivateSyncSuccessInput): Promise<ConversationPrivateSyncOutboxItem | null>;
  markPrivateSyncEventFailed(input: ConversationPrivateSyncFailureInput): Promise<ConversationPrivateSyncOutboxItem | null>;
  enqueueRiskMirrorEvent(input: ConversationRiskMirrorEnqueueInput): Promise<ConversationRiskMirrorOutboxItem | null>;
  claimPendingRiskMirrorEvents(input?: {
    limit?: number;
    now?: string;
    targetType?: ConversationRiskMirrorTargetType;
  }): Promise<ConversationRiskMirrorOutboxItem[]>;
  markRiskMirrorEventSynced(input: ConversationRiskMirrorSuccessInput): Promise<ConversationRiskMirrorOutboxItem | null>;
  markRiskMirrorEventFailed(input: ConversationRiskMirrorFailureInput): Promise<ConversationRiskMirrorOutboxItem | null>;
  markRiskMirrorEventConflict(input: { syncId: string; error: string }): Promise<ConversationRiskMirrorOutboxItem | null>;
  recoverAbandonedRiskMirrorEvents(): Promise<number>;
  getRiskMirrorSnapshot(): Promise<ConversationRiskMirrorSnapshot>;
  createRiskMirrorBackfillRun(input: ConversationRiskMirrorBackfillRunInput): Promise<ConversationRiskMirrorBackfillRun>;
  getRiskMirrorBackfillRun(runId: string): Promise<ConversationRiskMirrorBackfillRun | null>;
  queryRiskMirrorBackfillEvents(input: {
    runId: string;
    limit?: number;
  }): Promise<{ run: ConversationRiskMirrorBackfillRun; events: ConversationRiskMirrorBackfillEventItem[] }>;
  updateRiskMirrorBackfillProgress(
    input: ConversationRiskMirrorBackfillProgressInput
  ): Promise<ConversationRiskMirrorBackfillRun | null>;
  findCurrentMessage(input: {
    platform: string;
    accountId: string;
    conversationId: string;
    messageId?: string | null;
    clientMessageId?: string | null;
    observedText?: string | null;
  }): Promise<ConversationArchiveQueryConversationMessageRowV1 | null>;
  openConversation(input: ConversationArchiveOpenConversationQueryInputV1): Promise<ConversationArchiveOpenConversationResultV1>;
  queryAssetUploadQueue(
    input: ConversationArchiveQueryAssetUploadQueueInputV1
  ): Promise<ConversationArchiveQueryAssetUploadQueueResultV1>;
  queryConversationAttachments(
    input: ConversationArchiveQueryConversationAttachmentInput
  ): Promise<ConversationArchiveQueryConversationAttachmentItemV1[]>;
  queryConversationContext(
    input: ConversationArchiveQueryConversationContextInputV1
  ): Promise<ConversationArchiveQueryConversationContextResultV1>;
}

type ConversationArchiveWriteConnection = Pick<DatabaseSync, 'prepare' | 'exec'>;

interface ConversationArchiveTableCounts {
  threadCount: number;
  messageEventCount: number;
  currentMessageCount: number;
  translationCount: number;
  assetCount: number;
  messageAssetCount: number;
  analysisSnapshotCount: number;
}

interface ConversationMessageAssetMetadataRecord {
  assetLocalId?: string;
  kind?: string;
  mimeType?: string;
  fileName?: string;
  sizeBytes?: number;
  sha256?: string;
  sourceUrl?: string;
  localStagingPath?: string;
  sortOrder?: number;
}

const EMPTY_ARCHIVE_COUNTS: ConversationArchiveTableCounts = {
  threadCount: 0,
  messageEventCount: 0,
  currentMessageCount: 0,
  translationCount: 0,
  assetCount: 0,
  messageAssetCount: 0,
  analysisSnapshotCount: 0
};

const EMPTY_ASSET_UPLOAD_SUMMARY: ConversationArchiveRuntimeSnapshot['assetUploadSummary'] = {
  pendingCaptureCount: 0,
  pendingUploadCount: 0,
  uploadedCount: 0,
  failedCount: 0
};

function normalizeUserId(userId: string) {
  const normalized = `${userId}`.trim();
  if (!normalized) {
    throw new Error('conversation_archive_user_required');
  }

  return normalized;
}

function buildTranslationTargetLangLookupValues(value: string) {
  const raw = `${value ?? ''}`.trim().replace(/_/g, '-');
  const lower = raw.toLocaleLowerCase();
  const values = [raw, lower];
  if (lower === 'zh' || lower === 'zh-cn' || lower === 'zh-hans' || lower === 'zh-hans-cn') {
    values.push('zh-cn', 'zh-hans-cn');
  }
  return values.filter((item, index, array) => item && array.indexOf(item) === index);
}

function readSchemaVersion(db: DatabaseSync) {
  try {
    const row = db.prepare(`
      SELECT schema_version
      FROM storage_meta
      WHERE id = 1
    `).get() as { schema_version?: number } | undefined;
    return row?.schema_version ?? 0;
  } catch {
    return 0;
  }
}

function readArchiveTableCounts(db: DatabaseSync): ConversationArchiveTableCounts {
  const row = db.prepare(`
    SELECT
      (SELECT COUNT(*) FROM conversation_thread) AS thread_count,
      (SELECT COUNT(*) FROM conversation_message_event) AS message_event_count,
      (SELECT COUNT(*) FROM conversation_message) AS current_message_count,
      (SELECT COUNT(*) FROM conversation_translation) AS translation_count,
      (SELECT COUNT(*) FROM conversation_asset) AS asset_count,
      (SELECT COUNT(*) FROM conversation_message_asset) AS message_asset_count,
      (SELECT COUNT(*) FROM conversation_analysis_snapshot) AS analysis_snapshot_count
  `).get() as
    | {
        thread_count?: number;
        message_event_count?: number;
        current_message_count?: number;
        translation_count?: number;
        asset_count?: number;
        message_asset_count?: number;
        analysis_snapshot_count?: number;
      }
    | undefined;

  return {
    threadCount: Number(row?.thread_count ?? 0),
    messageEventCount: Number(row?.message_event_count ?? 0),
    currentMessageCount: Number(row?.current_message_count ?? 0),
    translationCount: Number(row?.translation_count ?? 0),
    assetCount: Number(row?.asset_count ?? 0),
    messageAssetCount: Number(row?.message_asset_count ?? 0),
    analysisSnapshotCount: Number(row?.analysis_snapshot_count ?? 0)
  };
}

function readArchiveAssetUploadSummary(
  db: DatabaseSync,
  userId: string
): ConversationArchiveRuntimeSnapshot['assetUploadSummary'] {
  const row = db.prepare(`
    SELECT
      COALESCE(SUM(CASE WHEN upload_status = 'pending_capture' THEN 1 ELSE 0 END), 0) AS pending_capture_count,
      COALESCE(SUM(CASE WHEN upload_status = 'pending_upload' THEN 1 ELSE 0 END), 0) AS pending_upload_count,
      COALESCE(SUM(CASE WHEN upload_status = 'uploaded' THEN 1 ELSE 0 END), 0) AS uploaded_count,
      COALESCE(SUM(CASE WHEN upload_status = 'failed' THEN 1 ELSE 0 END), 0) AS failed_count
    FROM conversation_asset
    WHERE user_id = ?
  `).get(userId) as
    | {
        pending_capture_count?: number;
        pending_upload_count?: number;
        uploaded_count?: number;
        failed_count?: number;
      }
    | undefined;

  return {
    pendingCaptureCount: Number(row?.pending_capture_count ?? 0),
    pendingUploadCount: Number(row?.pending_upload_count ?? 0),
    uploadedCount: Number(row?.uploaded_count ?? 0),
    failedCount: Number(row?.failed_count ?? 0)
  };
}

function buildPrivateSyncId(memberId: string, tenantId: string, eventId: string) {
  return `${memberId.trim()}::${tenantId.trim()}::${eventId.trim()}`;
}

function mapPrivateSyncOutboxRow(row: Record<string, unknown> | undefined): ConversationPrivateSyncOutboxItem | null {
  if (!row) {
    return null;
  }

  return {
    syncId: `${row.sync_id ?? ''}`,
    eventId: `${row.event_id ?? ''}`,
    userId: `${row.user_id ?? ''}`,
    memberId: `${row.member_id ?? ''}`,
    tenantId: `${row.tenant_id ?? ''}`,
    platform: `${row.platform ?? ''}`,
    accountId: `${row.account_id ?? ''}`,
    conversationId: `${row.conversation_id ?? ''}`,
    eventType: `${row.event_type ?? ''}` as ConversationEventV1['eventType'],
    occurredAt: `${row.occurred_at ?? ''}`,
    payloadJson: `${row.payload_json ?? '{}'}`,
    payloadHash: `${row.payload_hash ?? ''}`,
    status: `${row.status ?? 'pending'}` as ConversationPrivateSyncStatus,
    attemptCount: Number(row.attempt_count ?? 0),
    confirmationId: typeof row.confirmation_id === 'string' ? row.confirmation_id : null,
    confirmedAt: typeof row.confirmed_at === 'string' ? row.confirmed_at : null,
    lastError: typeof row.last_error === 'string' ? row.last_error : null,
    nextAttemptAt: typeof row.next_attempt_at === 'string' ? row.next_attempt_at : null,
    lastAttemptAt: typeof row.last_attempt_at === 'string' ? row.last_attempt_at : null,
    createdAt: `${row.created_at ?? ''}`,
    updatedAt: `${row.updated_at ?? ''}`
  };
}

function readPrivateSyncOutboxItem(
  db: ConversationArchiveWriteConnection,
  syncId: string
): ConversationPrivateSyncOutboxItem | null {
  const row = db.prepare(`
    SELECT *
    FROM conversation_private_sync_outbox
    WHERE sync_id = ?
    LIMIT 1
  `).get(syncId) as Record<string, unknown> | undefined;

  return mapPrivateSyncOutboxRow(row);
}

function enqueuePrivateSyncOutboxEvent(
  db: ConversationArchiveWriteConnection,
  userId: string,
  input: ConversationPrivateSyncEnqueueInput
): ConversationPrivateSyncOutboxItem | null {
  const memberId = input.memberId.trim();
  const tenantId = input.tenantId.trim();
  const eventId = input.event.eventId.trim();
  const payloadJson = input.payloadJson.trim();
  const payloadHash = input.payloadHash.trim();
  if (!memberId || !tenantId || !eventId || !payloadJson || !payloadHash) {
    return null;
  }

  const syncId = buildPrivateSyncId(memberId, tenantId, eventId);
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO conversation_private_sync_outbox (
      sync_id,
      event_id,
      user_id,
      member_id,
      tenant_id,
      platform,
      account_id,
      conversation_id,
      event_type,
      occurred_at,
      payload_json,
      payload_hash,
      status,
      attempt_count,
      created_at,
      updated_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0, ?, ?)
    ON CONFLICT(event_id, member_id, tenant_id) DO UPDATE SET
      payload_json = CASE
        WHEN conversation_private_sync_outbox.status = 'synced' THEN conversation_private_sync_outbox.payload_json
        ELSE excluded.payload_json
      END,
      payload_hash = CASE
        WHEN conversation_private_sync_outbox.status = 'synced' THEN conversation_private_sync_outbox.payload_hash
        ELSE excluded.payload_hash
      END,
      status = CASE
        WHEN conversation_private_sync_outbox.status = 'synced' THEN conversation_private_sync_outbox.status
        ELSE 'pending'
      END,
      last_error = CASE
        WHEN conversation_private_sync_outbox.status = 'synced' THEN conversation_private_sync_outbox.last_error
        ELSE NULL
      END,
      next_attempt_at = CASE
        WHEN conversation_private_sync_outbox.status = 'synced' THEN conversation_private_sync_outbox.next_attempt_at
        ELSE NULL
      END,
      updated_at = excluded.updated_at
  `).run(
    syncId,
    eventId,
    userId,
    memberId,
    tenantId,
    input.event.platform,
    input.event.accountId,
    input.event.conversationId,
    input.event.eventType,
    input.event.occurredAt,
    payloadJson,
    payloadHash,
    now,
    now
  );

  return readPrivateSyncOutboxItem(db, syncId);
}

function claimPendingPrivateSyncOutboxEvents(
  db: ConversationArchiveWriteConnection,
  userId: string,
  limit = 25,
  now = new Date().toISOString()
): ConversationPrivateSyncOutboxItem[] {
  const rows = db.prepare(`
    SELECT *
    FROM conversation_private_sync_outbox
    WHERE user_id = ?
      AND status IN ('pending', 'failed')
      AND (next_attempt_at IS NULL OR next_attempt_at <= ?)
    ORDER BY occurred_at ASC, created_at ASC
    LIMIT ?
  `).all(userId, now, Math.max(1, Math.min(limit, 100))) as Record<string, unknown>[];

  const items = rows.map((row) => mapPrivateSyncOutboxRow(row)).filter((item): item is ConversationPrivateSyncOutboxItem => Boolean(item));
  for (const item of items) {
    db.prepare(`
      UPDATE conversation_private_sync_outbox
      SET status = 'syncing',
        attempt_count = attempt_count + 1,
        last_attempt_at = ?,
        updated_at = ?
      WHERE sync_id = ?
    `).run(now, now, item.syncId);
    item.status = 'syncing';
    item.attemptCount += 1;
    item.lastAttemptAt = now;
    item.updatedAt = now;
  }

  return items;
}

function markPrivateSyncOutboxEventSynced(
  db: ConversationArchiveWriteConnection,
  input: ConversationPrivateSyncSuccessInput
): ConversationPrivateSyncOutboxItem | null {
  const now = new Date().toISOString();
  db.prepare(`
    UPDATE conversation_private_sync_outbox
    SET status = 'synced',
      confirmation_id = ?,
      confirmed_at = ?,
      last_error = NULL,
      next_attempt_at = NULL,
      updated_at = ?
    WHERE sync_id = ?
  `).run(input.confirmationId, input.confirmedAt, now, input.syncId);

  const item = readPrivateSyncOutboxItem(db, input.syncId);
  if (item) {
    const scopeKey = `${item.memberId}::${item.tenantId}`;
    db.prepare(`
      INSERT INTO conversation_private_sync_cursor (
        scope_key,
        user_id,
        member_id,
        tenant_id,
        last_event_id,
        last_occurred_at,
        last_synced_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(scope_key) DO UPDATE SET
        user_id = excluded.user_id,
        last_event_id = excluded.last_event_id,
        last_occurred_at = excluded.last_occurred_at,
        last_synced_at = excluded.last_synced_at,
        updated_at = excluded.updated_at
    `).run(scopeKey, item.userId, item.memberId, item.tenantId, item.eventId, item.occurredAt, input.confirmedAt, now);
  }

  return item;
}

function markPrivateSyncOutboxEventFailed(
  db: ConversationArchiveWriteConnection,
  input: ConversationPrivateSyncFailureInput
): ConversationPrivateSyncOutboxItem | null {
  const now = new Date().toISOString();
  db.prepare(`
    UPDATE conversation_private_sync_outbox
    SET status = ?,
      last_error = ?,
      next_attempt_at = ?,
      updated_at = ?
    WHERE sync_id = ?
  `).run(input.retryable === false ? 'conflict' : 'failed', input.error, input.nextAttemptAt ?? null, now, input.syncId);

  return readPrivateSyncOutboxItem(db, input.syncId);
}

function recoverAbandonedPrivateSyncOutboxEvents(db: ConversationArchiveWriteConnection, userId: string) {
  const now = new Date().toISOString();
  db.prepare(`
    UPDATE conversation_private_sync_outbox
    SET status = 'failed',
      last_error = COALESCE(last_error, 'private_sync_recovered_after_restart'),
      next_attempt_at = NULL,
      updated_at = ?
    WHERE user_id = ?
      AND status = 'syncing'
  `).run(now, userId);
}

function buildRiskMirrorSyncId(
  targetType: ConversationRiskMirrorTargetType,
  targetKey: string,
  memberId: string,
  tenantId: string,
  eventId: string
) {
  return [targetType.trim(), targetKey.trim(), memberId.trim(), tenantId.trim(), eventId.trim()]
    .map((value) => encodeURIComponent(value))
    .join('::');
}

function coerceRiskMirrorTargetType(value: unknown): ConversationRiskMirrorTargetType {
  return value === 'private' ? 'private' : 'platform';
}

function mapRiskMirrorOutboxRow(row: Record<string, unknown> | undefined): ConversationRiskMirrorOutboxItem | null {
  if (!row) {
    return null;
  }

  return {
    syncId: `${row.sync_id ?? ''}`,
    targetType: coerceRiskMirrorTargetType(row.target_type),
    targetKey: `${row.target_key ?? ''}`,
    eventId: `${row.event_id ?? ''}`,
    userId: `${row.user_id ?? ''}`,
    memberId: `${row.member_id ?? ''}`,
    tenantId: `${row.tenant_id ?? ''}`,
    platform: `${row.platform ?? ''}`,
    accountId: `${row.account_id ?? ''}`,
    conversationId: `${row.conversation_id ?? ''}`,
    eventType: `${row.event_type ?? ''}` as ConversationEventV1['eventType'],
    occurredAt: `${row.occurred_at ?? ''}`,
    payloadJson: `${row.payload_json ?? '{}'}`,
    payloadHash: `${row.payload_hash ?? ''}`,
    status: `${row.status ?? 'pending'}` as ConversationRiskMirrorStatus,
    attemptCount: Number(row.attempt_count ?? 0),
    confirmationId: typeof row.confirmation_id === 'string' ? row.confirmation_id : null,
    confirmedAt: typeof row.confirmed_at === 'string' ? row.confirmed_at : null,
    lastError: typeof row.last_error === 'string' ? row.last_error : null,
    nextAttemptAt: typeof row.next_attempt_at === 'string' ? row.next_attempt_at : null,
    lastAttemptAt: typeof row.last_attempt_at === 'string' ? row.last_attempt_at : null,
    createdAt: `${row.created_at ?? ''}`,
    updatedAt: `${row.updated_at ?? ''}`
  };
}

function readRiskMirrorOutboxItem(
  db: ConversationArchiveWriteConnection,
  syncId: string
): ConversationRiskMirrorOutboxItem | null {
  const row = db.prepare(`
    SELECT *
    FROM conversation_risk_mirror_outbox
    WHERE sync_id = ?
    LIMIT 1
  `).get(syncId) as Record<string, unknown> | undefined;

  return mapRiskMirrorOutboxRow(row);
}

function enqueueRiskMirrorOutboxEvent(
  db: ConversationArchiveWriteConnection,
  userId: string,
  input: ConversationRiskMirrorEnqueueInput
): ConversationRiskMirrorOutboxItem | null {
  const targetType = input.targetType;
  const targetKey = input.targetKey.trim();
  const memberId = input.memberId.trim();
  const tenantId = input.tenantId.trim();
  const eventId = input.event.eventId.trim();
  const payloadJson = input.payloadJson.trim();
  const payloadHash = input.payloadHash.trim();
  if (!targetKey || !memberId || !tenantId || !eventId || !payloadJson || !payloadHash) {
    return null;
  }

  const syncId = buildRiskMirrorSyncId(targetType, targetKey, memberId, tenantId, eventId);
  const status = input.status ?? 'pending';
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO conversation_risk_mirror_outbox (
      sync_id,
      target_type,
      target_key,
      event_id,
      user_id,
      member_id,
      tenant_id,
      platform,
      account_id,
      conversation_id,
      event_type,
      occurred_at,
      payload_json,
      payload_hash,
      status,
      attempt_count,
      last_error,
      next_attempt_at,
      created_at,
      updated_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)
    ON CONFLICT(target_type, target_key, event_id, member_id, tenant_id) DO UPDATE SET
      payload_json = CASE
        WHEN conversation_risk_mirror_outbox.status = 'synced' THEN conversation_risk_mirror_outbox.payload_json
        ELSE excluded.payload_json
      END,
      payload_hash = CASE
        WHEN conversation_risk_mirror_outbox.status = 'synced' THEN conversation_risk_mirror_outbox.payload_hash
        ELSE excluded.payload_hash
      END,
      status = CASE
        WHEN conversation_risk_mirror_outbox.status = 'synced' THEN conversation_risk_mirror_outbox.status
        ELSE excluded.status
      END,
      last_error = CASE
        WHEN conversation_risk_mirror_outbox.status = 'synced' THEN conversation_risk_mirror_outbox.last_error
        ELSE excluded.last_error
      END,
      next_attempt_at = CASE
        WHEN conversation_risk_mirror_outbox.status = 'synced' THEN conversation_risk_mirror_outbox.next_attempt_at
        ELSE excluded.next_attempt_at
      END,
      updated_at = excluded.updated_at
  `).run(
    syncId,
    targetType,
    targetKey,
    eventId,
    userId,
    memberId,
    tenantId,
    input.event.platform,
    input.event.accountId,
    input.event.conversationId,
    input.event.eventType,
    input.event.occurredAt,
    payloadJson,
    payloadHash,
    status,
    input.lastError ?? null,
    input.nextAttemptAt ?? null,
    now,
    now
  );

  return readRiskMirrorOutboxItem(db, syncId);
}

function claimPendingRiskMirrorOutboxEvents(
  db: ConversationArchiveWriteConnection,
  userId: string,
  input?: { limit?: number; now?: string; targetType?: ConversationRiskMirrorTargetType }
): ConversationRiskMirrorOutboxItem[] {
  const now = input?.now ?? new Date().toISOString();
  const limit = Math.max(1, Math.min(input?.limit ?? 25, 100));
  const rows = input?.targetType
    ? (db.prepare(`
        SELECT *
        FROM conversation_risk_mirror_outbox
        WHERE user_id = ?
          AND target_type = ?
          AND status IN ('pending', 'failed')
          AND (next_attempt_at IS NULL OR next_attempt_at <= ?)
        ORDER BY occurred_at ASC, created_at ASC
        LIMIT ?
      `).all(userId, input.targetType, now, limit) as Record<string, unknown>[])
    : (db.prepare(`
        SELECT *
        FROM conversation_risk_mirror_outbox
        WHERE user_id = ?
          AND status IN ('pending', 'failed')
          AND (next_attempt_at IS NULL OR next_attempt_at <= ?)
        ORDER BY occurred_at ASC, created_at ASC
        LIMIT ?
      `).all(userId, now, limit) as Record<string, unknown>[]);

  const items = rows.map((row) => mapRiskMirrorOutboxRow(row)).filter((item): item is ConversationRiskMirrorOutboxItem => Boolean(item));
  for (const item of items) {
    db.prepare(`
      UPDATE conversation_risk_mirror_outbox
      SET status = 'syncing',
        attempt_count = attempt_count + 1,
        last_attempt_at = ?,
        updated_at = ?
      WHERE sync_id = ?
    `).run(now, now, item.syncId);
    item.status = 'syncing';
    item.attemptCount += 1;
    item.lastAttemptAt = now;
    item.updatedAt = now;
  }

  return items;
}

function markRiskMirrorOutboxEventSynced(
  db: ConversationArchiveWriteConnection,
  input: ConversationRiskMirrorSuccessInput
): ConversationRiskMirrorOutboxItem | null {
  const now = new Date().toISOString();
  db.prepare(`
    UPDATE conversation_risk_mirror_outbox
    SET status = 'synced',
      confirmation_id = ?,
      confirmed_at = ?,
      last_error = NULL,
      next_attempt_at = NULL,
      updated_at = ?
    WHERE sync_id = ?
  `).run(input.confirmationId, input.confirmedAt, now, input.syncId);

  return readRiskMirrorOutboxItem(db, input.syncId);
}

function markRiskMirrorOutboxEventFailed(
  db: ConversationArchiveWriteConnection,
  input: ConversationRiskMirrorFailureInput
): ConversationRiskMirrorOutboxItem | null {
  const now = new Date().toISOString();
  db.prepare(`
    UPDATE conversation_risk_mirror_outbox
    SET status = ?,
      last_error = ?,
      next_attempt_at = ?,
      updated_at = ?
    WHERE sync_id = ?
  `).run(input.retryable === false ? 'conflict' : 'failed', input.error, input.nextAttemptAt ?? null, now, input.syncId);

  return readRiskMirrorOutboxItem(db, input.syncId);
}

function markRiskMirrorOutboxEventConflict(
  db: ConversationArchiveWriteConnection,
  input: { syncId: string; error: string }
): ConversationRiskMirrorOutboxItem | null {
  const now = new Date().toISOString();
  db.prepare(`
    UPDATE conversation_risk_mirror_outbox
    SET status = 'conflict',
      last_error = ?,
      next_attempt_at = NULL,
      updated_at = ?
    WHERE sync_id = ?
  `).run(input.error, now, input.syncId);

  return readRiskMirrorOutboxItem(db, input.syncId);
}

function recoverAbandonedRiskMirrorOutboxEvents(db: ConversationArchiveWriteConnection, userId: string) {
  const now = new Date().toISOString();
  const result = db.prepare(`
    UPDATE conversation_risk_mirror_outbox
    SET status = 'failed',
      last_error = COALESCE(last_error, 'risk_mirror_recovered_after_restart'),
      next_attempt_at = NULL,
      updated_at = ?
    WHERE user_id = ?
      AND status = 'syncing'
  `).run(now, userId);
  return Number(result.changes ?? 0);
}

function createEmptyRiskMirrorSnapshot(): ConversationRiskMirrorSnapshot {
  const emptyTarget = {
    total: 0,
    pending: 0,
    syncing: 0,
    synced: 0,
    failed: 0,
    conflict: 0,
    lastError: null,
    lastUpdatedAt: null
  };
  return {
    totals: {
      total: 0,
      pending: 0,
      syncing: 0,
      synced: 0,
      failed: 0,
      conflict: 0
    },
    targets: {
      platform: { ...emptyTarget },
      private: { ...emptyTarget }
    }
  };
}

function readRiskMirrorSnapshot(db: ConversationArchiveWriteConnection, userId: string): ConversationRiskMirrorSnapshot {
  const snapshot = createEmptyRiskMirrorSnapshot();
  const rows = db.prepare(`
    SELECT target_type, status, COUNT(*) AS count, MAX(updated_at) AS updated_at
    FROM conversation_risk_mirror_outbox
    WHERE user_id = ?
    GROUP BY target_type, status
  `).all(userId) as Array<{ target_type?: unknown; status?: unknown; count?: unknown; updated_at?: unknown }>;

  for (const row of rows) {
    const targetType = coerceRiskMirrorTargetType(row.target_type);
    const status = `${row.status ?? ''}` as ConversationRiskMirrorStatus;
    const count = Number(row.count ?? 0);
    if (!['pending', 'syncing', 'synced', 'failed', 'conflict'].includes(status)) {
      continue;
    }
    snapshot.targets[targetType][status] += count;
    snapshot.targets[targetType].total += count;
    snapshot.targets[targetType].lastUpdatedAt =
      typeof row.updated_at === 'string' ? row.updated_at : snapshot.targets[targetType].lastUpdatedAt;
    snapshot.totals[status] += count;
    snapshot.totals.total += count;
  }

  const errorRows = db.prepare(`
    SELECT target_type, last_error, updated_at
    FROM conversation_risk_mirror_outbox
    WHERE user_id = ?
      AND last_error IS NOT NULL
    ORDER BY updated_at DESC
    LIMIT 20
  `).all(userId) as Array<{ target_type?: unknown; last_error?: unknown; updated_at?: unknown }>;

  for (const row of errorRows) {
    const targetType = coerceRiskMirrorTargetType(row.target_type);
    if (!snapshot.targets[targetType].lastError && typeof row.last_error === 'string') {
      snapshot.targets[targetType].lastError = row.last_error;
      snapshot.targets[targetType].lastUpdatedAt = typeof row.updated_at === 'string' ? row.updated_at : null;
    }
  }

  return snapshot;
}

function coerceRiskMirrorBackfillStatus(value: unknown): ConversationRiskMirrorBackfillStatus {
  if (value === 'completed' || value === 'failed') {
    return value;
  }
  return 'running';
}

function mapRiskMirrorBackfillRunRow(
  row: Record<string, unknown> | undefined
): ConversationRiskMirrorBackfillRun | null {
  if (!row) {
    return null;
  }

  return {
    runId: `${row.run_id ?? ''}`,
    userId: `${row.user_id ?? ''}`,
    startedAt: `${row.started_at ?? ''}`,
    endedAt: `${row.ended_at ?? ''}`,
    includePrivate: Number(row.include_private ?? 0) === 1,
    triggerSource: `${row.trigger_source ?? 'manual'}`,
    status: coerceRiskMirrorBackfillStatus(row.status),
    scannedCount: Number(row.scanned_count ?? 0),
    enqueuedCount: Number(row.enqueued_count ?? 0),
    skippedCount: Number(row.skipped_count ?? 0),
    existingCount: Number(row.existing_count ?? 0),
    failedCount: Number(row.failed_count ?? 0),
    lastOccurredAt: typeof row.last_occurred_at === 'string' ? row.last_occurred_at : null,
    lastEventId: typeof row.last_event_id === 'string' ? row.last_event_id : null,
    lastError: typeof row.last_error === 'string' ? row.last_error : null,
    createdAt: `${row.created_at ?? ''}`,
    updatedAt: `${row.updated_at ?? ''}`,
    completedAt: typeof row.completed_at === 'string' ? row.completed_at : null
  };
}

function readRiskMirrorBackfillRun(
  db: ConversationArchiveWriteConnection,
  runId: string
): ConversationRiskMirrorBackfillRun | null {
  const row = db.prepare(`
    SELECT *
    FROM conversation_risk_mirror_backfill_run
    WHERE run_id = ?
    LIMIT 1
  `).get(runId) as Record<string, unknown> | undefined;

  return mapRiskMirrorBackfillRunRow(row);
}

function createRiskMirrorBackfillRunRecord(
  db: ConversationArchiveWriteConnection,
  activeUserId: string,
  input: ConversationRiskMirrorBackfillRunInput
): ConversationRiskMirrorBackfillRun {
  const runId = input.runId.trim();
  const userId = input.userId.trim();
  const startedAt = input.startedAt.trim();
  const endedAt = input.endedAt.trim();
  if (!runId || !userId || !startedAt || !endedAt) {
    throw new Error('risk_mirror_backfill_invalid_request');
  }
  if (userId !== activeUserId) {
    throw new Error('risk_mirror_backfill_user_mismatch');
  }

  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO conversation_risk_mirror_backfill_run (
      run_id,
      user_id,
      started_at,
      ended_at,
      include_private,
      trigger_source,
      status,
      created_at,
      updated_at
    )
    VALUES (?, ?, ?, ?, ?, ?, 'running', ?, ?)
    ON CONFLICT(run_id) DO NOTHING
  `).run(
    runId,
    userId,
    startedAt,
    endedAt,
    input.includePrivate ? 1 : 0,
    input.triggerSource?.trim() || 'manual',
    now,
    now
  );

  const run = readRiskMirrorBackfillRun(db, runId);
  if (!run) {
    throw new Error('risk_mirror_backfill_run_create_failed');
  }
  return run;
}

function parseArchivedConversationEventRow(row: Record<string, unknown>): ConversationRiskMirrorBackfillEventItem | null {
  const eventId = `${row.event_id ?? ''}`.trim();
  const conversationId = `${row.conversation_id ?? ''}`.trim();
  const platform = `${row.platform ?? ''}`.trim();
  const accountId = `${row.account_id ?? ''}`.trim();
  const eventType = `${row.event_type ?? ''}` as ConversationEventV1['eventType'];
  const occurredAt = `${row.occurred_at ?? ''}`.trim();
  const payloadJson = typeof row.payload_json === 'string' ? row.payload_json : '{}';
  if (!eventId || !conversationId || !platform || !accountId || !eventType || !occurredAt) {
    return null;
  }

  let payload: Record<string, unknown> = {};
  try {
    const parsed = JSON.parse(payloadJson) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      payload = parsed as Record<string, unknown>;
    }
  } catch {
    payload = {};
  }

  return {
    event: {
      eventId,
      conversationId,
      platform,
      accountId,
      eventType,
      direction: row.direction === 'incoming' || row.direction === 'outgoing' ? row.direction : undefined,
      messageId: typeof row.message_id === 'string' ? row.message_id : undefined,
      clientMessageId: typeof row.client_message_id === 'string' ? row.client_message_id : undefined,
      seq: Number(row.seq ?? 0),
      occurredAt,
      payload
    },
    observedAt: `${row.observed_at ?? ''}`
  };
}

function queryRiskMirrorBackfillEventRows(
  db: ConversationArchiveWriteConnection,
  run: ConversationRiskMirrorBackfillRun,
  limit: number
): ConversationRiskMirrorBackfillEventItem[] {
  const safeLimit = Math.max(1, Math.min(limit, 500));
  const hasCursor = Boolean(run.lastOccurredAt && run.lastEventId);
  const cursorOccurredAt = run.lastOccurredAt ?? '';
  const cursorEventId = run.lastEventId ?? '';
  const rows = hasCursor
    ? (db.prepare(`
        SELECT *
        FROM conversation_message_event
        WHERE user_id = ?
          AND occurred_at >= ?
          AND occurred_at <= ?
          AND (occurred_at > ? OR (occurred_at = ? AND event_id > ?))
        ORDER BY occurred_at ASC, event_id ASC
        LIMIT ?
      `).all(
        run.userId,
        run.startedAt,
        run.endedAt,
        cursorOccurredAt,
        cursorOccurredAt,
        cursorEventId,
        safeLimit
      ) as Record<string, unknown>[])
    : (db.prepare(`
        SELECT *
        FROM conversation_message_event
        WHERE user_id = ?
          AND occurred_at >= ?
          AND occurred_at <= ?
        ORDER BY occurred_at ASC, event_id ASC
        LIMIT ?
      `).all(run.userId, run.startedAt, run.endedAt, safeLimit) as Record<string, unknown>[]);

  return rows
    .map((row) => parseArchivedConversationEventRow(row))
    .filter((item): item is ConversationRiskMirrorBackfillEventItem => Boolean(item));
}

function updateRiskMirrorBackfillRunProgressRecord(
  db: ConversationArchiveWriteConnection,
  input: ConversationRiskMirrorBackfillProgressInput
): ConversationRiskMirrorBackfillRun | null {
  const now = new Date().toISOString();
  const status = input.status ?? 'running';
  const completedAt = status === 'completed' || status === 'failed' ? now : null;
  db.prepare(`
    UPDATE conversation_risk_mirror_backfill_run
    SET scanned_count = scanned_count + ?,
      enqueued_count = enqueued_count + ?,
      skipped_count = skipped_count + ?,
      existing_count = existing_count + ?,
      failed_count = failed_count + ?,
      last_occurred_at = COALESCE(?, last_occurred_at),
      last_event_id = COALESCE(?, last_event_id),
      status = ?,
      last_error = ?,
      updated_at = ?,
      completed_at = COALESCE(?, completed_at)
    WHERE run_id = ?
  `).run(
    Math.max(0, input.scannedIncrement ?? 0),
    Math.max(0, input.enqueuedIncrement ?? 0),
    Math.max(0, input.skippedIncrement ?? 0),
    Math.max(0, input.existingIncrement ?? 0),
    Math.max(0, input.failedIncrement ?? 0),
    input.lastOccurredAt ?? null,
    input.lastEventId ?? null,
    status,
    input.lastError ?? null,
    now,
    completedAt,
    input.runId
  );

  return readRiskMirrorBackfillRun(db, input.runId);
}

function applyMigrations(db: DatabaseSync) {
  const currentVersion = readSchemaVersion(db);
  const pendingMigrations = conversationArchiveMigrations
    .filter((migration) => migration.version > currentVersion)
    .sort((left, right) => left.version - right.version);

  if (pendingMigrations.length === 0) {
    return currentVersion;
  }

  db.exec('BEGIN IMMEDIATE');
  try {
    for (const migration of pendingMigrations) {
      for (const statement of migration.statements) {
        db.exec(statement);
      }
    }

    const nextVersion = pendingMigrations[pendingMigrations.length - 1].version;
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO storage_meta (id, schema_version, created_at, updated_at)
      VALUES (1, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        schema_version = excluded.schema_version,
        updated_at = excluded.updated_at
    `).run(nextVersion, now, now);
    db.exec(`PRAGMA user_version = ${nextVersion}`);
    db.exec('COMMIT');
    return nextVersion;
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Ignore rollback errors and rethrow the migration failure.
    }
    throw error;
  }
}

function withImmediateTransaction<T>(db: ConversationArchiveWriteConnection, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Ignore rollback errors and preserve the original failure.
    }
    throw error;
  }
}

function normalizeArchivePurgeText(value?: string | null) {
  return `${value ?? ''}`.trim();
}

function isPathInsideDirectory(candidatePath: string, directoryPath: string) {
  const normalizedDirectory = path.resolve(directoryPath);
  const normalizedCandidate = path.resolve(candidatePath);
  return normalizedCandidate === normalizedDirectory || normalizedCandidate.startsWith(`${normalizedDirectory}${path.sep}`);
}

async function removeConversationArchiveAssetFiles(paths: string[], baseDirectory?: string | null) {
  const normalizedBaseDirectory = baseDirectory ? path.resolve(baseDirectory) : '';
  let deletedAssetFileCount = 0;
  for (const rawPath of paths) {
    const candidate = normalizeArchivePurgeText(rawPath);
    if (!candidate || !normalizedBaseDirectory || !isPathInsideDirectory(candidate, normalizedBaseDirectory)) {
      continue;
    }
    try {
      await rm(candidate, { recursive: true, force: true });
      deletedAssetFileCount += 1;
    } catch (error) {
      console.warn('[conversation-archive] purge asset file failed', {
        path: candidate,
        error: error instanceof Error ? error.message : String(error)
      });
    }
  }
  return deletedAssetFileCount;
}

function deleteRowsByPreparedStatement(
  db: ConversationArchiveWriteConnection,
  statement: string,
  args: SQLInputValue[]
) {
  const result = db.prepare(statement).run(...args);
  return Number(result.changes ?? 0);
}

function readConversationTitle(event: ConversationEventV1): string | null {
  const title = `${event.payload.conversationTitle ?? event.payload.title ?? ''}`.trim();
  return title || null;
}

function readPeerId(event: ConversationEventV1): string | null {
  const peerId = `${event.payload.peerId ?? event.payload.senderId ?? ''}`.trim();
  return peerId || null;
}

function upsertConversationThread(db: ConversationArchiveWriteConnection, userId: string, event: ConversationEventV1) {
  const messageId = `${event.messageId ?? event.clientMessageId ?? ''}`.trim() || null;
  db.prepare(`
    INSERT INTO conversation_thread (
      user_id,
      platform,
      instance_id,
      account_id,
      conversation_id,
      peer_id,
      conversation_title,
      contact_profile_contact_id,
      customer_language_profile,
      first_observed_at,
      last_observed_at,
      last_message_id
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?, ?)
    ON CONFLICT(user_id, platform, instance_id, account_id, conversation_id) DO UPDATE SET
      peer_id = COALESCE(excluded.peer_id, conversation_thread.peer_id),
      conversation_title = COALESCE(excluded.conversation_title, conversation_thread.conversation_title),
      last_observed_at = excluded.last_observed_at,
      last_message_id = COALESCE(excluded.last_message_id, conversation_thread.last_message_id)
  `).run(
    userId,
    event.platform,
    event.accountId,
    event.accountId,
    event.conversationId,
    readPeerId(event),
    readConversationTitle(event),
    event.occurredAt,
    event.occurredAt,
    messageId
  );
}

interface ConversationArchiveCurrentMessageRow {
  conversation_id: string;
  platform: string;
  account_id: string;
  message_id: string;
  client_message_id?: string | null;
  direction: string;
  sender_id?: string | null;
  sender_role?: string | null;
  source_text?: string | null;
  source_html?: string | null;
  source_lang_detected?: string | null;
  message_state: string;
  sent_at?: string | null;
  updated_at: string;
  translated_text_latest?: string | null;
  translated_target_lang_latest?: string | null;
  delivered_text?: string | null;
  delivered_lang?: string | null;
  translation_status_latest?: string | null;
  delivery_status_latest?: string | null;
}

function readPayloadString(source: Record<string, unknown>, keys: readonly string[]): string | null {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }

  return null;
}

function readEventMessageLookupId(event: ConversationEventV1): string | null {
  return readPayloadString(event.payload, ['messageId', 'message_id']) ?? (`${event.messageId ?? ''}`.trim() || null);
}

function readEventClientMessageLookupId(event: ConversationEventV1): string | null {
  return (
    readPayloadString(event.payload, ['clientMessageId', 'client_message_id']) ??
    (`${event.clientMessageId ?? ''}`.trim() || null)
  );
}

function coerceMessageDirection(value: string): ConversationMessageDirectionV1 {
  return value === 'outgoing' ? 'outgoing' : 'incoming';
}

function coerceSenderRole(value: string | null | undefined): ConversationMessageSenderRoleV1 {
  if (value === 'self' || value === 'peer' || value === 'system' || value === 'unknown') {
    return value;
  }

  return 'unknown';
}

function coerceMessageState(value: string): ConversationMessageStateV1 {
  if (
    value === 'draft' ||
    value === 'preflight' ||
    value === 'sent' ||
    value === 'received' ||
    value === 'edited' ||
    value === 'deleted' ||
    value === 'failed'
  ) {
    return value;
  }

  return 'received';
}

function mapCurrentMessageRow(row: ConversationArchiveCurrentMessageRow): ConversationMaterializedMessageV1 {
  const messageState = coerceMessageState(row.message_state);
  return {
    conversationId: row.conversation_id,
    platform: row.platform,
    accountId: row.account_id,
    messageId: row.message_id,
    clientMessageId: row.client_message_id ?? undefined,
    direction: coerceMessageDirection(row.direction),
    senderId: row.sender_id ?? undefined,
    senderRole: coerceSenderRole(row.sender_role),
    sourceText: row.source_text ?? undefined,
    sourceHtml: row.source_html ?? undefined,
    sourceLangDetected: row.source_lang_detected ?? undefined,
    messageState,
    sentAt: row.sent_at ?? undefined,
    updatedAt: row.updated_at,
    translatedTextLatest: row.translated_text_latest ?? undefined,
    translatedTargetLangLatest: row.translated_target_lang_latest ?? undefined,
    deliveredText: row.delivered_text ?? undefined,
    deliveredLang: row.delivered_lang ?? undefined,
    translationStatusLatest: row.translation_status_latest ?? undefined,
    deliveryStatusLatest: row.delivery_status_latest ?? undefined,
    isEdited: messageState === 'edited',
    isDeleted: messageState === 'deleted'
  };
}

function readCurrentMessageByMessageId(
  db: ConversationArchiveWriteConnection,
  userId: string,
  event: ConversationEventV1,
  messageId: string
): ConversationMaterializedMessageV1 | null {
  const row = db.prepare(`
    SELECT
      conversation_id,
      platform,
      account_id,
      message_id,
      client_message_id,
      direction,
      sender_id,
      sender_role,
      source_text,
      source_html,
      source_lang_detected,
      message_state,
      sent_at,
      updated_at,
      translated_text_latest,
      translated_target_lang_latest,
      delivered_text,
      delivered_lang,
      translation_status_latest,
      delivery_status_latest
    FROM conversation_message
    WHERE user_id = ?
      AND platform = ?
      AND instance_id = ?
      AND account_id = ?
      AND conversation_id = ?
      AND message_id = ?
    LIMIT 1
  `).get(
    userId,
    event.platform,
    event.accountId,
    event.accountId,
    event.conversationId,
    messageId
  ) as ConversationArchiveCurrentMessageRow | undefined;

  return row ? mapCurrentMessageRow(row) : null;
}

function readCurrentMessageByClientMessageId(
  db: ConversationArchiveWriteConnection,
  userId: string,
  event: ConversationEventV1,
  clientMessageId: string
): ConversationMaterializedMessageV1 | null {
  const row = db.prepare(`
    SELECT
      conversation_id,
      platform,
      account_id,
      message_id,
      client_message_id,
      direction,
      sender_id,
      sender_role,
      source_text,
      source_html,
      source_lang_detected,
      message_state,
      sent_at,
      updated_at,
      translated_text_latest,
      translated_target_lang_latest,
      delivered_text,
      delivered_lang,
      translation_status_latest,
      delivery_status_latest
    FROM conversation_message
    WHERE user_id = ?
      AND platform = ?
      AND instance_id = ?
      AND account_id = ?
      AND conversation_id = ?
      AND client_message_id = ?
    ORDER BY
      CASE message_state
        WHEN 'draft' THEN 0
        WHEN 'preflight' THEN 1
        ELSE 2
      END ASC,
      updated_at DESC
    LIMIT 1
  `).get(
    userId,
    event.platform,
    event.accountId,
    event.accountId,
    event.conversationId,
    clientMessageId
  ) as ConversationArchiveCurrentMessageRow | undefined;

  return row ? mapCurrentMessageRow(row) : null;
}

function readPreviousCurrentMessage(
  db: ConversationArchiveWriteConnection,
  userId: string,
  event: ConversationEventV1
): ConversationMaterializedMessageV1 | null {
  const messageId = readEventMessageLookupId(event);
  if (messageId) {
    const message = readCurrentMessageByMessageId(db, userId, event, messageId);
    if (message) {
      return message;
    }
  }

  const clientMessageId = readEventClientMessageLookupId(event);
  if (!clientMessageId) {
    return null;
  }

  return readCurrentMessageByClientMessageId(db, userId, event, clientMessageId);
}

function promoteCurrentMessageIdentity(
  db: ConversationArchiveWriteConnection,
  userId: string,
  event: ConversationEventV1,
  previousMessage: ConversationMaterializedMessageV1 | null,
  nextMessage: ConversationMaterializedMessageV1
) {
  if (
    event.eventType !== 'message.outgoing.sent' ||
    !previousMessage?.clientMessageId ||
    !nextMessage.clientMessageId ||
    previousMessage.clientMessageId !== nextMessage.clientMessageId ||
    previousMessage.messageId === nextMessage.messageId
  ) {
    return;
  }

  db.prepare(`
    UPDATE conversation_translation
    SET message_id = ?
    WHERE user_id = ?
      AND platform = ?
      AND instance_id = ?
      AND account_id = ?
      AND conversation_id = ?
      AND message_id = ?
  `).run(
    nextMessage.messageId,
    userId,
    event.platform,
    event.accountId,
    event.accountId,
    event.conversationId,
    previousMessage.messageId
  );

  db.prepare(`
    UPDATE conversation_asset
    SET message_id = ?
    WHERE user_id = ?
      AND platform = ?
      AND instance_id = ?
      AND account_id = ?
      AND conversation_id = ?
      AND message_id = ?
  `).run(
    nextMessage.messageId,
    userId,
    event.platform,
    event.accountId,
    event.accountId,
    event.conversationId,
    previousMessage.messageId
  );

  db.prepare(`
    INSERT OR REPLACE INTO conversation_message_asset (
      conversation_id,
      message_id,
      asset_local_id,
      sort_order
    )
    SELECT
      conversation_id,
      ?,
      asset_local_id,
      sort_order
    FROM conversation_message_asset
    WHERE conversation_id = ?
      AND message_id = ?
  `).run(nextMessage.messageId, event.conversationId, previousMessage.messageId);

  db.prepare(`
    DELETE FROM conversation_message_asset
    WHERE conversation_id = ?
      AND message_id = ?
  `).run(event.conversationId, previousMessage.messageId);

  db.prepare(`
    DELETE FROM conversation_message
    WHERE user_id = ?
      AND platform = ?
      AND instance_id = ?
      AND account_id = ?
      AND conversation_id = ?
      AND message_id = ?
      AND client_message_id = ?
  `).run(
    userId,
    event.platform,
    event.accountId,
    event.accountId,
    event.conversationId,
    previousMessage.messageId,
    previousMessage.clientMessageId
  );
}

function insertAppendOnlyEvent(
  db: ConversationArchiveWriteConnection,
  userId: string,
  event: ConversationEventV1,
  previousMessage?: ConversationMaterializedMessageV1 | null
) {
  const result = applyConversationArchiveWriteModel(event, previousMessage);
  db.prepare(`
    INSERT OR IGNORE INTO conversation_message_event (
      event_id,
      user_id,
      platform,
      instance_id,
      account_id,
      conversation_id,
      message_id,
      client_message_id,
      event_type,
      direction,
      seq,
      occurred_at,
      observed_at,
      payload_json
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    result.appendOnlyEventRecord.eventId,
    userId,
    result.appendOnlyEventRecord.platform,
    result.appendOnlyEventRecord.accountId,
    result.appendOnlyEventRecord.accountId,
    result.appendOnlyEventRecord.conversationId,
    result.appendOnlyEventRecord.messageId ?? null,
    result.appendOnlyEventRecord.clientMessageId ?? null,
    result.appendOnlyEventRecord.eventType,
    result.appendOnlyEventRecord.direction ?? null,
    result.appendOnlyEventRecord.seq,
    result.appendOnlyEventRecord.occurredAt,
    result.appendOnlyEventRecord.observedAt,
    result.appendOnlyEventRecord.payloadJson
  );
  return result;
}

interface ConversationArchiveNormalizedAssetRecord {
  assetLocalId: string;
  messageId: string;
  kind: string;
  mimeType: string | null;
  fileName: string | null;
  sizeBytes: number | null;
  sha256: string | null;
  sourceUrl: string | null;
  localStagingPath: string | null;
  sortOrder: number;
  uploadStatus: 'pending_capture' | 'pending_upload' | 'uploaded' | 'failed';
  createdAt: string;
}

function normalizeConversationAssetMetadata(
  event: ConversationEventV1
): ConversationArchiveNormalizedAssetRecord[] {
  const rawAttachments = Array.isArray(event.payload.attachments)
    ? (event.payload.attachments as ConversationMessageAssetMetadataRecord[])
    : [];
  const messageId = `${event.messageId ?? event.clientMessageId ?? ''}`.trim();
  if (!messageId || rawAttachments.length === 0) {
    return [];
  }

  return rawAttachments
    .map((asset, index) => {
      const kind = `${asset?.kind ?? 'unknown'}`.trim() || 'unknown';
      const assetLocalId =
        `${asset?.assetLocalId ?? ''}`.trim() || `${event.eventId}:asset:${messageId}:${index}`;
      const sizeBytes =
        typeof asset?.sizeBytes === 'number' && Number.isFinite(asset.sizeBytes)
          ? Math.max(0, Math.trunc(asset.sizeBytes))
          : null;
      const sortOrder =
        typeof asset?.sortOrder === 'number' && Number.isFinite(asset.sortOrder)
          ? Math.max(0, Math.trunc(asset.sortOrder))
          : index;
      return {
        assetLocalId,
        messageId,
        kind,
        mimeType: `${asset?.mimeType ?? ''}`.trim() || null,
        fileName: `${asset?.fileName ?? ''}`.trim() || null,
        sizeBytes,
        sha256: `${asset?.sha256 ?? ''}`.trim() || null,
        sourceUrl: `${asset?.sourceUrl ?? ''}`.trim() || null,
        localStagingPath: `${asset?.localStagingPath ?? ''}`.trim() || null,
        sortOrder,
        uploadStatus:
          (`${asset?.localStagingPath ?? ''}`.trim() || `${asset?.sourceUrl ?? ''}`.trim())
            ? ('pending_upload' as const)
            : ('pending_capture' as const),
        createdAt: event.occurredAt
      };
    })
    .filter((asset) => Boolean(asset.assetLocalId && asset.messageId));
}

function upsertConversationAssets(
  db: ConversationArchiveWriteConnection,
  userId: string,
  event: ConversationEventV1
) {
  const assets = normalizeConversationAssetMetadata(event);
  if (assets.length === 0) {
    return;
  }

  for (const asset of assets) {
    db.prepare(`
      INSERT INTO conversation_asset (
        asset_local_id,
        user_id,
        platform,
        instance_id,
        account_id,
        conversation_id,
        message_id,
        kind,
        mime_type,
        file_name,
        size_bytes,
        sha256,
        source_url,
        local_staging_path,
        asset_service_asset_id,
        object_key,
        download_url_snapshot,
        upload_status,
        resume_status,
        previous_status,
        upload_session_id,
        upload_authorization_id,
        upload_authorization_expires_at,
        upload_authorization_consumed_at,
        created_at,
        uploaded_at
      )
      VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
        NULL, NULL, NULL,
        ?,
        NULL, NULL, NULL, NULL, NULL, NULL,
        ?,
        NULL
      )
      ON CONFLICT(asset_local_id) DO UPDATE SET
        message_id = excluded.message_id,
        kind = excluded.kind,
        mime_type = excluded.mime_type,
        file_name = excluded.file_name,
        size_bytes = excluded.size_bytes,
        sha256 = excluded.sha256,
        source_url = excluded.source_url,
        local_staging_path = excluded.local_staging_path,
        upload_status = excluded.upload_status
    `).run(
      asset.assetLocalId,
      userId,
      event.platform,
      event.accountId,
      event.accountId,
      event.conversationId,
      asset.messageId,
      asset.kind,
      asset.mimeType,
      asset.fileName,
      asset.sizeBytes,
      asset.sha256,
      asset.sourceUrl,
      asset.localStagingPath,
      asset.uploadStatus,
      asset.createdAt
    );

    db.prepare(`
      INSERT OR REPLACE INTO conversation_message_asset (
        conversation_id,
        message_id,
        asset_local_id,
        sort_order
      ) VALUES (?, ?, ?, ?)
    `).run(
      event.conversationId,
      asset.messageId,
      asset.assetLocalId,
      asset.sortOrder
    );
  }
}

function upsertCurrentMessage(
  db: ConversationArchiveWriteConnection,
  userId: string,
  event: ConversationEventV1,
  message: NonNullable<ReturnType<typeof applyConversationArchiveWriteModel>['materializedMessage']>
) {
  db.prepare(`
    INSERT INTO conversation_message (
      user_id,
      platform,
      instance_id,
      account_id,
      conversation_id,
      message_id,
      client_message_id,
      direction,
      sender_id,
      sender_role,
      source_text,
      source_html,
      source_lang_detected,
      message_state,
      sent_at,
      updated_at,
      translated_text_latest,
      translated_target_lang_latest,
      delivered_text,
      delivered_lang,
      translation_status_latest,
      delivery_status_latest
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id, platform, instance_id, account_id, conversation_id, message_id) DO UPDATE SET
      client_message_id = excluded.client_message_id,
      direction = excluded.direction,
      sender_id = excluded.sender_id,
      sender_role = excluded.sender_role,
      source_text = CASE
        WHEN excluded.direction = 'outgoing'
          AND TRIM(COALESCE(conversation_message.source_text, '')) != ''
          AND (
            TRIM(COALESCE(excluded.source_text, '')) = ''
            OR (
              TRIM(COALESCE(excluded.delivered_text, '')) != ''
              AND TRIM(COALESCE(excluded.source_text, '')) = TRIM(COALESCE(excluded.delivered_text, ''))
            )
          )
        THEN conversation_message.source_text
        ELSE excluded.source_text
      END,
      source_html = excluded.source_html,
      source_lang_detected = excluded.source_lang_detected,
      message_state = excluded.message_state,
      sent_at = COALESCE(excluded.sent_at, conversation_message.sent_at),
      updated_at = excluded.updated_at,
      translated_text_latest = excluded.translated_text_latest,
      translated_target_lang_latest = excluded.translated_target_lang_latest,
      delivered_text = excluded.delivered_text,
      delivered_lang = excluded.delivered_lang,
      translation_status_latest = excluded.translation_status_latest,
      delivery_status_latest = excluded.delivery_status_latest
  `).run(
    userId,
    event.platform,
    event.accountId,
    event.accountId,
    event.conversationId,
    message.messageId,
    message.clientMessageId ?? null,
    message.direction,
    message.senderId ?? null,
    message.senderRole,
    message.sourceText ?? null,
    message.sourceHtml ?? null,
    message.sourceLangDetected ?? null,
    message.messageState,
    message.sentAt ?? null,
    message.updatedAt,
    message.translatedTextLatest ?? null,
    message.translatedTargetLangLatest ?? null,
    message.deliveredText ?? null,
    message.deliveredLang ?? null,
    message.translationStatusLatest ?? null,
    message.deliveryStatusLatest ?? null
  );
}

function repairOutgoingSourceTextFromSentEvents(db: ConversationArchiveWriteConnection, userId: string) {
  return db.prepare(`
    UPDATE conversation_message AS m
    SET source_text = COALESCE(
    (
      SELECT TRIM(COALESCE(
        json_extract(e.payload_json, '$.sourceText'),
        json_extract(e.payload_json, '$.originalText'),
        ''
      ))
      FROM conversation_message_event AS e
      WHERE e.user_id = m.user_id
        AND e.platform = m.platform
        AND e.instance_id = m.instance_id
        AND e.account_id = m.account_id
        AND e.conversation_id = m.conversation_id
        AND e.event_type = 'message.outgoing.sent'
        AND json_valid(e.payload_json)
        AND TRIM(COALESCE(
          json_extract(e.payload_json, '$.sourceText'),
          json_extract(e.payload_json, '$.originalText'),
          ''
        )) != ''
        AND (
          e.message_id IS NOT NULL
          AND e.message_id != ''
          AND e.message_id = m.message_id
        )
      ORDER BY e.occurred_at DESC, e.seq DESC
      LIMIT 1
    ),
    (
      SELECT TRIM(COALESCE(
        json_extract(e.payload_json, '$.sourceText'),
        json_extract(e.payload_json, '$.originalText'),
        ''
      ))
      FROM conversation_message_event AS e
      WHERE e.user_id = m.user_id
        AND e.platform = m.platform
        AND e.instance_id = m.instance_id
        AND e.account_id = m.account_id
        AND e.conversation_id = m.conversation_id
        AND e.event_type = 'message.outgoing.sent'
        AND json_valid(e.payload_json)
        AND TRIM(COALESCE(
          json_extract(e.payload_json, '$.sourceText'),
          json_extract(e.payload_json, '$.originalText'),
          ''
        )) != ''
        AND e.client_message_id IS NOT NULL
        AND e.client_message_id != ''
        AND m.client_message_id IS NOT NULL
        AND m.client_message_id != ''
        AND e.client_message_id = m.client_message_id
      ORDER BY e.occurred_at DESC, e.seq DESC
      LIMIT 1
    ),
    m.source_text
    )
    WHERE m.user_id = ?
      AND m.direction = 'outgoing'
      AND m.message_state != 'deleted'
      AND (
        TRIM(COALESCE(m.source_text, '')) = ''
        OR (
          TRIM(COALESCE(m.delivered_text, '')) != ''
          AND TRIM(COALESCE(m.source_text, '')) = TRIM(COALESCE(m.delivered_text, ''))
        )
      )
      AND EXISTS (
        SELECT 1
        FROM conversation_message_event AS e
        WHERE e.user_id = m.user_id
          AND e.platform = m.platform
          AND e.instance_id = m.instance_id
          AND e.account_id = m.account_id
          AND e.conversation_id = m.conversation_id
          AND e.event_type = 'message.outgoing.sent'
          AND json_valid(e.payload_json)
          AND TRIM(COALESCE(
            json_extract(e.payload_json, '$.sourceText'),
            json_extract(e.payload_json, '$.originalText'),
            ''
          )) != ''
          AND TRIM(COALESCE(
            json_extract(e.payload_json, '$.sourceText'),
            json_extract(e.payload_json, '$.originalText'),
            ''
          )) != TRIM(COALESCE(m.source_text, ''))
          AND (
            (e.message_id IS NOT NULL AND e.message_id != '' AND e.message_id = m.message_id)
            OR (
              e.client_message_id IS NOT NULL
              AND e.client_message_id != ''
              AND m.client_message_id IS NOT NULL
              AND m.client_message_id != ''
              AND e.client_message_id = m.client_message_id
            )
          )
      )
  `).run(userId).changes;
}

function appendTranslationArchive(db: ConversationArchiveWriteConnection, userId: string, event: ConversationEventV1) {
  const record = createConversationTranslationArchiveRecordFromCompletedEvent(event);
  if (!record) {
    return;
  }

  db.prepare(`
    INSERT OR REPLACE INTO conversation_translation (
      translation_id,
      request_id,
      user_id,
      platform,
      instance_id,
      account_id,
      conversation_id,
      message_id,
      source_text,
      source_text_hash,
      source_lang,
      target_lang,
      translated_text,
      provider,
      mode,
      purpose,
      context_digest,
      created_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    record.translationId ?? event.eventId,
    record.requestId ?? null,
    userId,
    event.platform,
    event.accountId,
    event.accountId,
    event.conversationId,
    record.messageId ?? null,
    record.sourceText ?? null,
    record.reuseKey.sourceTextHash,
    record.sourceLang ?? null,
    record.targetLang ?? null,
    record.translatedText,
    record.provider,
    record.mode ?? null,
    record.translationPurpose ?? 'gap_fill',
    record.contextDigest ?? null,
    record.createdAt
  );

  if (record.translationPurpose === 'message_display') {
    return;
  }

  db.prepare(`
    UPDATE conversation_message
    SET translated_text_latest = ?,
        translated_target_lang_latest = ?,
        translation_status_latest = ?
    WHERE user_id = ?
      AND platform = ?
      AND instance_id = ?
      AND account_id = ?
      AND conversation_id = ?
      AND (message_id = ? OR client_message_id = ?)
  `).run(
    record.translatedText,
    record.targetLang ?? null,
    'completed',
    userId,
    event.platform,
    event.accountId,
    event.accountId,
    event.conversationId,
    record.messageId ?? null,
    record.messageId ?? null
  );
}

function readRecentMessages(
  db: DatabaseSync,
  userId: string,
  input: ConversationArchiveOpenConversationQueryInputV1
): ConversationArchiveOpenConversationRecentMessageRow[] {
  const rows = db.prepare(`
    SELECT
      conversation_message.message_id AS message_id,
      conversation_message.client_message_id AS client_message_id,
      conversation_message.direction AS direction,
      conversation_message.sender_role AS sender_role,
      conversation_message.source_text AS source_text,
      conversation_message.translated_text_latest AS translated_text_latest,
      conversation_message.translated_target_lang_latest AS translated_target_lang_latest,
      conversation_message.delivered_text AS delivered_text,
      conversation_message.delivered_lang AS delivered_lang,
      conversation_message.translation_status_latest AS translation_status_latest,
      conversation_message.delivery_status_latest AS delivery_status_latest,
      conversation_message.source_lang_detected AS source_lang_detected,
      conversation_message.message_state AS message_state,
      conversation_message.sent_at AS sent_at,
      conversation_message.updated_at AS updated_at,
      COALESCE(a.asset_count, 0) AS attachment_count
    FROM conversation_message
    LEFT JOIN (
      SELECT
        conversation_id,
        message_id,
        COUNT(*) AS asset_count
      FROM conversation_message_asset
      GROUP BY conversation_id, message_id
    ) AS a
      ON a.conversation_id = conversation_message.conversation_id
     AND a.message_id = conversation_message.message_id
    WHERE conversation_message.user_id = ?
      AND conversation_message.platform = ?
      AND conversation_message.instance_id = ?
      AND conversation_message.account_id = ?
      AND conversation_message.conversation_id = ?
      AND conversation_message.source_text IS NOT NULL
      AND conversation_message.source_text != ''
      AND conversation_message.message_state != 'deleted'
    ORDER BY COALESCE(conversation_message.sent_at, conversation_message.updated_at) DESC, conversation_message.message_id DESC
    LIMIT ?
  `).all(
    userId,
    input.platform,
    input.accountId,
    input.accountId,
    input.conversationId,
    input.recentMessageLimit
  ) as Array<{
    message_id: string;
    client_message_id?: string | null;
    direction?: 'incoming' | 'outgoing' | null;
    sender_role?: 'self' | 'peer' | 'system' | 'unknown' | null;
    source_text: string;
    translated_text_latest?: string | null;
    translated_target_lang_latest?: string | null;
    delivered_text?: string | null;
    delivered_lang?: string | null;
    translation_status_latest?: string | null;
    delivery_status_latest?: string | null;
    source_lang_detected?: string | null;
    message_state: string;
    sent_at?: string | null;
    updated_at?: string | null;
    attachment_count?: number | null;
  }>;

  return rows.map((row) => ({
    messageId: row.message_id,
    clientMessageId: row.client_message_id ?? null,
    direction: row.direction ?? null,
    senderRole: row.sender_role ?? null,
    sourceText: row.source_text,
    sourceTextHash: buildConversationTranslationSourceTextHash(row.source_text),
    translatedTextLatest: row.translated_text_latest ?? null,
    translatedTargetLangLatest: row.translated_target_lang_latest ?? null,
    deliveredText: row.delivered_text ?? null,
    deliveredLang: row.delivered_lang ?? null,
    translationStatusLatest: row.translation_status_latest ?? null,
    deliveryStatusLatest: row.delivery_status_latest ?? null,
    sourceLangDetected: row.source_lang_detected ?? null,
    messageState: row.message_state,
    attachmentCount: Number(row.attachment_count ?? 0),
    sentAt: row.sent_at ?? null,
    updatedAt: row.updated_at ?? null
  }));
}

function readHistoricalTranslations(
  db: DatabaseSync,
  userId: string,
  input: ConversationArchiveOpenConversationQueryInputV1
): ConversationArchiveOpenConversationHistoricalTranslationRow[] {
  const limit = input.historicalTranslationLimit ?? input.recentMessageLimit;
  const rows = db.prepare(`
    SELECT
      translation_id,
      request_id,
      message_id,
      source_text,
      source_text_hash,
      source_lang,
      target_lang,
      translated_text,
      provider,
      mode,
      purpose,
      context_digest,
      created_at
    FROM conversation_translation
    WHERE user_id = ?
      AND platform = ?
      AND instance_id = ?
      AND account_id = ?
      AND conversation_id = ?
      AND target_lang = ?
      AND mode = ?
      AND purpose != 'message_display'
    ORDER BY created_at DESC
    LIMIT ?
  `).all(
    userId,
    input.platform,
    input.accountId,
    input.accountId,
    input.conversationId,
    input.targetLang,
    input.mode,
    limit
  ) as Array<{
    translation_id?: string | null;
    request_id?: string | null;
    message_id: string;
    source_text: string;
    source_text_hash: string;
    source_lang?: string | null;
    target_lang: string;
    translated_text: string;
    provider?: string | null;
    mode: string;
    purpose?: ConversationTranslationPurposeV1 | null;
    context_digest?: string | null;
    created_at: string;
  }>;

  return rows.map((row) => ({
    translationId: row.translation_id ?? null,
    requestId: row.request_id ?? null,
    platform: input.platform,
    accountId: input.accountId,
    conversationId: input.conversationId,
    messageId: row.message_id,
    sourceText: row.source_text,
    sourceLang: row.source_lang ?? null,
    targetLang: row.target_lang,
    translatedText: row.translated_text,
    provider: row.provider ?? 'unknown',
    mode: row.mode,
    translationPurpose: row.purpose ?? 'gap_fill',
    contextDigest: row.context_digest ?? null,
    createdAt: row.created_at,
    reuseKey: {
      platform: input.platform,
      accountId: input.accountId,
      conversationId: input.conversationId,
      messageId: row.message_id,
      sourceTextHash: row.source_text_hash,
      targetLang: row.target_lang,
      mode: row.mode
    }
  }));
}

function readConversationContextHistoricalTranslations(
  db: DatabaseSync,
  userId: string,
  input: {
    platform: string;
    accountId: string;
    conversationId: string;
    targetLang?: string;
    mode?: string;
    limit: number;
  }
): ConversationArchiveOpenConversationHistoricalTranslationRow[] {
  const targetLang = `${input.targetLang ?? ''}`.trim();
  const mode = `${input.mode ?? ''}`.trim();
  if (!targetLang || !mode) {
    return [];
  }

  const rows = db.prepare(`
    SELECT
      translation_id,
      request_id,
      message_id,
      source_text,
      source_text_hash,
      source_lang,
      target_lang,
      translated_text,
      provider,
      mode,
      purpose,
      context_digest,
      created_at
    FROM conversation_translation
    WHERE user_id = ?
      AND platform = ?
      AND instance_id = ?
      AND account_id = ?
      AND conversation_id = ?
      AND target_lang = ?
      AND mode = ?
      AND purpose != 'message_display'
    ORDER BY created_at DESC
    LIMIT ?
  `).all(
    userId,
    input.platform,
    input.accountId,
    input.accountId,
    input.conversationId,
    targetLang,
    mode,
    Math.max(1, Number(input.limit) || 1)
  ) as Array<{
    translation_id?: string | null;
    request_id?: string | null;
    message_id: string;
    source_text: string;
    source_text_hash: string;
    source_lang?: string | null;
    target_lang: string;
    translated_text: string;
    provider?: string | null;
    mode: string;
    purpose?: ConversationTranslationPurposeV1 | null;
    context_digest?: string | null;
    created_at: string;
  }>;

  return rows.map((row) => ({
    translationId: row.translation_id ?? null,
    requestId: row.request_id ?? null,
    platform: input.platform,
    accountId: input.accountId,
    conversationId: input.conversationId,
    messageId: row.message_id,
    sourceText: row.source_text,
    sourceLang: row.source_lang ?? null,
    targetLang: row.target_lang,
    translatedText: row.translated_text,
    provider: row.provider ?? 'unknown',
    mode: row.mode,
    translationPurpose: row.purpose ?? 'gap_fill',
    contextDigest: row.context_digest ?? null,
    createdAt: row.created_at,
    reuseKey: {
      platform: input.platform,
      accountId: input.accountId,
      conversationId: input.conversationId,
      messageId: row.message_id,
      sourceTextHash: row.source_text_hash,
      targetLang: row.target_lang,
      mode: row.mode
    }
  }));
}

function readConversationThreadSummary(
  db: DatabaseSync,
  userId: string,
  input: {
    platform: string;
    accountId: string;
    conversationId: string;
  }
): ConversationArchiveThreadSummary | null {
  const row = db.prepare(`
    SELECT
      platform,
      instance_id,
      account_id,
      conversation_id,
      peer_id,
      conversation_title,
      contact_profile_contact_id,
      customer_language_profile,
      first_observed_at,
      last_observed_at,
      last_message_id
    FROM conversation_thread
    WHERE user_id = ?
      AND platform = ?
      AND instance_id = ?
      AND account_id = ?
      AND conversation_id = ?
    LIMIT 1
  `).get(
    userId,
    input.platform,
    input.accountId,
    input.accountId,
    input.conversationId
  ) as
    | {
        platform: string;
        instance_id: string;
        account_id: string;
        conversation_id: string;
        peer_id?: string | null;
        conversation_title?: string | null;
        contact_profile_contact_id?: string | null;
        customer_language_profile?: string | null;
        first_observed_at: string;
        last_observed_at: string;
        last_message_id?: string | null;
      }
    | undefined;

  if (!row) {
    return null;
  }

  return {
    platform: row.platform,
    instanceId: row.instance_id,
    accountId: row.account_id,
    conversationId: row.conversation_id,
    peerId: row.peer_id ?? null,
    conversationTitle: row.conversation_title ?? null,
    contactProfileContactId: row.contact_profile_contact_id ?? null,
    customerLanguageProfile: row.customer_language_profile ?? null,
    firstObservedAt: row.first_observed_at,
    lastObservedAt: row.last_observed_at,
    lastMessageId: row.last_message_id ?? null
  };
}

function readConversationContextMessages(
  db: DatabaseSync,
  userId: string,
  input: ConversationArchiveQueryConversationContextInput
): ConversationArchiveQueryConversationMessageRow[] {
  const rows = db.prepare(`
    SELECT
      m.message_id,
      m.client_message_id,
      m.direction,
      m.sender_role,
      m.source_text,
      m.translated_text_latest,
      m.translated_target_lang_latest,
      m.delivered_text,
      m.delivered_lang,
      m.translation_status_latest,
      m.delivery_status_latest,
      m.source_lang_detected,
      m.message_state,
      m.sent_at,
      m.updated_at,
      COALESCE(a.asset_count, 0) AS attachment_count
    FROM conversation_message AS m
    LEFT JOIN (
      SELECT
        conversation_id,
        message_id,
        COUNT(*) AS asset_count
      FROM conversation_message_asset
      GROUP BY conversation_id, message_id
    ) AS a
      ON a.conversation_id = m.conversation_id
     AND a.message_id = m.message_id
    WHERE m.user_id = ?
      AND m.platform = ?
      AND m.instance_id = ?
      AND m.account_id = ?
      AND m.conversation_id = ?
      AND m.message_state != 'deleted'
    ORDER BY COALESCE(m.sent_at, m.updated_at) DESC, m.message_id DESC
    LIMIT ?
  `).all(
    userId,
    input.platform,
    input.accountId,
    input.accountId,
    input.conversationId,
    input.messageLimit
  ) as Array<{
    message_id: string;
    client_message_id?: string | null;
    direction?: 'incoming' | 'outgoing' | null;
    sender_role?: 'self' | 'peer' | 'system' | 'unknown' | null;
    source_text?: string | null;
    translated_text_latest?: string | null;
    translated_target_lang_latest?: string | null;
    delivered_text?: string | null;
    delivered_lang?: string | null;
    translation_status_latest?: string | null;
    delivery_status_latest?: string | null;
    source_lang_detected?: string | null;
    message_state: string;
    sent_at?: string | null;
    updated_at?: string | null;
    attachment_count?: number | null;
  }>;

  return rows.map((row) => ({
    messageId: row.message_id,
    clientMessageId: row.client_message_id ?? null,
    direction: row.direction ?? null,
    senderRole: row.sender_role ?? null,
    sourceText: row.source_text ?? null,
    translatedTextLatest: row.translated_text_latest ?? null,
    translatedTargetLangLatest: row.translated_target_lang_latest ?? null,
    deliveredText: row.delivered_text ?? null,
    deliveredLang: row.delivered_lang ?? null,
    translationStatusLatest: row.translation_status_latest ?? null,
    deliveryStatusLatest: row.delivery_status_latest ?? null,
    sourceLangDetected: row.source_lang_detected ?? null,
    messageState: row.message_state,
    sentAt: row.sent_at ?? null,
    updatedAt: row.updated_at ?? null,
    attachmentCount: Number(row.attachment_count ?? 0)
  }));
}

function readCurrentMessageForDisplayTranslation(
  db: DatabaseSync,
  userId: string,
  input: {
    platform: string;
    accountId: string;
    conversationId: string;
    messageId?: string | null;
    clientMessageId?: string | null;
    observedText?: string | null;
  }
): ConversationArchiveQueryConversationMessageRow | null {
  const messageId = `${input.messageId ?? ''}`.trim();
  const clientMessageId = `${input.clientMessageId ?? ''}`.trim();
  const observedText = `${input.observedText ?? ''}`.trim();
  if (!messageId && !clientMessageId) {
    if (!observedText) {
      return null;
    }
  }

  const mapRow = (row: {
    message_id: string;
    client_message_id?: string | null;
    direction?: 'incoming' | 'outgoing' | null;
    sender_role?: 'self' | 'peer' | 'system' | 'unknown' | null;
    source_text?: string | null;
    translated_text_latest?: string | null;
    translated_target_lang_latest?: string | null;
    delivered_text?: string | null;
    delivered_lang?: string | null;
    translation_status_latest?: string | null;
    delivery_status_latest?: string | null;
    source_lang_detected?: string | null;
    message_state: string;
    sent_at?: string | null;
    updated_at?: string | null;
    attachment_count?: number | null;
  }): ConversationArchiveQueryConversationMessageRow => ({
    messageId: row.message_id,
    clientMessageId: row.client_message_id ?? null,
    direction: row.direction ?? null,
    senderRole: row.sender_role ?? null,
    sourceText: row.source_text ?? null,
    translatedTextLatest: row.translated_text_latest ?? null,
    translatedTargetLangLatest: row.translated_target_lang_latest ?? null,
    deliveredText: row.delivered_text ?? null,
    deliveredLang: row.delivered_lang ?? null,
    translationStatusLatest: row.translation_status_latest ?? null,
    deliveryStatusLatest: row.delivery_status_latest ?? null,
    sourceLangDetected: row.source_lang_detected ?? null,
    messageState: row.message_state,
    sentAt: row.sent_at ?? null,
    updatedAt: row.updated_at ?? null,
    attachmentCount: Number(row.attachment_count ?? 0)
  });

  const row = db.prepare(`
    SELECT
      m.message_id,
      m.client_message_id,
      m.direction,
      m.sender_role,
      m.source_text,
      m.translated_text_latest,
      m.translated_target_lang_latest,
      m.delivered_text,
      m.delivered_lang,
      m.translation_status_latest,
      m.delivery_status_latest,
      m.source_lang_detected,
      m.message_state,
      m.sent_at,
      m.updated_at,
      COALESCE(a.asset_count, 0) AS attachment_count
    FROM conversation_message AS m
    LEFT JOIN (
      SELECT
        conversation_id,
        message_id,
        COUNT(*) AS asset_count
      FROM conversation_message_asset
      GROUP BY conversation_id, message_id
    ) AS a
      ON a.conversation_id = m.conversation_id
     AND a.message_id = m.message_id
    WHERE m.user_id = ?
      AND m.platform = ?
      AND m.instance_id = ?
      AND m.account_id = ?
      AND m.conversation_id = ?
      AND m.message_state != 'deleted'
      AND (
        (? != '' AND m.message_id = ?)
        OR (? != '' AND m.client_message_id = ?)
      )
    ORDER BY
      CASE WHEN (? != '' AND m.message_id = ?) THEN 0 ELSE 1 END,
      COALESCE(m.sent_at, m.updated_at) DESC,
      m.message_id DESC
    LIMIT 1
  `).get(
    userId,
    input.platform,
    input.accountId,
    input.accountId,
    input.conversationId,
    messageId,
    messageId,
    clientMessageId,
    clientMessageId,
    messageId,
    messageId
  ) as
    | {
        message_id: string;
        client_message_id?: string | null;
        direction?: 'incoming' | 'outgoing' | null;
        sender_role?: 'self' | 'peer' | 'system' | 'unknown' | null;
        source_text?: string | null;
        translated_text_latest?: string | null;
        translated_target_lang_latest?: string | null;
        delivered_text?: string | null;
        delivered_lang?: string | null;
        translation_status_latest?: string | null;
        delivery_status_latest?: string | null;
        source_lang_detected?: string | null;
        message_state: string;
        sent_at?: string | null;
        updated_at?: string | null;
        attachment_count?: number | null;
      }
    | undefined;

  if (row) {
    return mapRow(row);
  }

  if (!observedText) {
    return null;
  }

  const fallbackRow = db.prepare(`
    SELECT
      m.message_id,
      m.client_message_id,
      m.direction,
      m.sender_role,
      m.source_text,
      m.translated_text_latest,
      m.translated_target_lang_latest,
      m.delivered_text,
      m.delivered_lang,
      m.translation_status_latest,
      m.delivery_status_latest,
      m.source_lang_detected,
      m.message_state,
      m.sent_at,
      m.updated_at,
      COALESCE(a.asset_count, 0) AS attachment_count
    FROM conversation_message AS m
    LEFT JOIN (
      SELECT
        conversation_id,
        message_id,
        COUNT(*) AS asset_count
      FROM conversation_message_asset
      GROUP BY conversation_id, message_id
    ) AS a
      ON a.conversation_id = m.conversation_id
     AND a.message_id = m.message_id
    WHERE m.user_id = ?
      AND m.platform = ?
      AND m.instance_id = ?
      AND m.account_id = ?
      AND m.conversation_id = ?
      AND m.message_state != 'deleted'
      AND (
        m.delivered_text = ?
        OR m.source_text = ?
      )
    ORDER BY
      CASE
        WHEN m.direction = 'outgoing' AND m.delivered_text = ? THEN 0
        WHEN m.source_text = ? THEN 1
        ELSE 2
      END,
      COALESCE(m.sent_at, m.updated_at) DESC,
      m.message_id DESC
    LIMIT 1
  `).get(
    userId,
    input.platform,
    input.accountId,
    input.accountId,
    input.conversationId,
    observedText,
    observedText,
    observedText,
    observedText
  ) as
    | {
        message_id: string;
        client_message_id?: string | null;
        direction?: 'incoming' | 'outgoing' | null;
        sender_role?: 'self' | 'peer' | 'system' | 'unknown' | null;
        source_text?: string | null;
        translated_text_latest?: string | null;
        translated_target_lang_latest?: string | null;
        delivered_text?: string | null;
        delivered_lang?: string | null;
        translation_status_latest?: string | null;
        delivery_status_latest?: string | null;
        source_lang_detected?: string | null;
        message_state: string;
        sent_at?: string | null;
        updated_at?: string | null;
        attachment_count?: number | null;
      }
    | undefined;

  return fallbackRow ? mapRow(fallbackRow) : null;
}

function readConversationContextAttachments(
  db: DatabaseSync,
  userId: string,
  input: ConversationArchiveQueryConversationAttachmentInput
): ConversationArchiveQueryConversationAttachmentItem[] {
  if (input.attachmentLimit !== undefined && Math.trunc(input.attachmentLimit || 0) <= 0) {
    return [];
  }
  const normalizedLimit =
    input.attachmentLimit === undefined
      ? null
      : Math.max(1, Math.trunc(input.attachmentLimit || 0));
  const statement = normalizedLimit === null
    ? db.prepare(`
    SELECT
      asset_local_id,
      platform,
      instance_id,
      account_id,
      conversation_id,
      message_id,
      kind,
      mime_type,
      file_name,
      size_bytes,
      sha256,
      source_url,
      local_staging_path,
      asset_service_asset_id,
      object_key,
      download_url_snapshot,
      upload_status,
      resume_status,
      previous_status,
      upload_session_id,
      upload_authorization_id,
      upload_authorization_expires_at,
      upload_authorization_consumed_at,
      created_at,
      uploaded_at
    FROM conversation_asset
    WHERE user_id = ?
      AND platform = ?
      AND instance_id = ?
      AND account_id = ?
      AND conversation_id = ?
    ORDER BY created_at DESC, asset_local_id DESC
  `)
    : db.prepare(`
    SELECT
      asset_local_id,
      platform,
      instance_id,
      account_id,
      conversation_id,
      message_id,
      kind,
      mime_type,
      file_name,
      size_bytes,
      sha256,
      source_url,
      local_staging_path,
      asset_service_asset_id,
      object_key,
      download_url_snapshot,
      upload_status,
      resume_status,
      previous_status,
      upload_session_id,
      upload_authorization_id,
      upload_authorization_expires_at,
      upload_authorization_consumed_at,
      created_at,
      uploaded_at
    FROM conversation_asset
    WHERE user_id = ?
      AND platform = ?
      AND instance_id = ?
      AND account_id = ?
      AND conversation_id = ?
    ORDER BY created_at DESC, asset_local_id DESC
    LIMIT ?
  `);
  const rows = (normalizedLimit === null
    ? statement.all(
        userId,
        input.platform,
        input.accountId,
        input.accountId,
        input.conversationId
      )
    : statement.all(
        userId,
        input.platform,
        input.accountId,
        input.accountId,
        input.conversationId,
        normalizedLimit
      )) as Array<{
    asset_local_id: string;
    platform: string;
    instance_id: string;
    account_id: string;
    conversation_id: string;
    message_id?: string | null;
    kind: string;
    mime_type?: string | null;
    file_name?: string | null;
    size_bytes?: number | null;
    sha256?: string | null;
    source_url?: string | null;
    local_staging_path?: string | null;
    asset_service_asset_id?: string | null;
    object_key?: string | null;
    download_url_snapshot?: string | null;
    upload_status: 'pending_capture' | 'pending_upload' | 'uploaded' | 'failed';
    resume_status?:
      | 'pending_capture'
      | 'staging_local'
      | 'pending_upload_authorization'
      | 'upload_authorized'
      | 'uploading_object_storage'
      | 'awaiting_asset_service_registration'
      | 'registering_asset_service'
      | 'uploaded'
      | 'retryable_failed'
      | 'permanent_failed'
      | null;
    previous_status?:
      | 'pending_capture'
      | 'staging_local'
      | 'pending_upload_authorization'
      | 'upload_authorized'
      | 'uploading_object_storage'
      | 'awaiting_asset_service_registration'
      | 'registering_asset_service'
      | 'uploaded'
      | 'retryable_failed'
      | 'permanent_failed'
      | null;
    upload_session_id?: string | null;
    upload_authorization_id?: string | null;
    upload_authorization_expires_at?: string | null;
    upload_authorization_consumed_at?: string | null;
    created_at: string;
    uploaded_at?: string | null;
  }>;

  return rows.map((row) => ({
    assetLocalId: row.asset_local_id,
    platform: row.platform,
    instanceId: row.instance_id,
    accountId: row.account_id,
    conversationId: row.conversation_id,
    messageId: row.message_id ?? null,
    kind: row.kind,
    mimeType: row.mime_type ?? null,
    fileName: row.file_name ?? null,
    sizeBytes: row.size_bytes ?? null,
    sha256: row.sha256 ?? null,
    sourceUrl: row.source_url ?? null,
    localStagingPath: row.local_staging_path ?? null,
    assetServiceAssetId: row.asset_service_asset_id ?? null,
    objectKey: row.object_key ?? null,
    downloadUrlSnapshot: row.download_url_snapshot ?? null,
    uploadStatus: row.upload_status,
    resumeStatus: row.resume_status ?? null,
    previousStatus: row.previous_status ?? null,
    uploadSessionId: row.upload_session_id ?? null,
    uploadAuthorizationId: row.upload_authorization_id ?? null,
    uploadAuthorizationExpiresAt: row.upload_authorization_expires_at ?? null,
    uploadAuthorizationConsumedAt: row.upload_authorization_consumed_at ?? null,
    createdAt: row.created_at,
    uploadedAt: row.uploaded_at ?? null
  }));
}

function readConversationAssetUploadQueue(
  db: DatabaseSync,
  userId: string,
  input: ConversationArchiveQueryAssetUploadQueueInputV1
): ConversationArchiveQueryAssetUploadQueueResultV1 {
  const normalizedLimit = Math.max(1, Math.min(200, Math.trunc(input.limit || 50)));
  const requestedStatuses = Array.isArray(input.statuses)
    ? input.statuses.filter((status): status is NonNullable<typeof status> => Boolean(status))
    : [];
  const statuses: ConversationArchiveQueryAssetUploadQueueResultV1['input']['statuses'] =
    requestedStatuses.length > 0
      ? [...new Set(requestedStatuses)]
      : ['pending_capture', 'pending_upload', 'failed'];
  const placeholders = statuses.map(() => '?').join(', ');
  const rows = db.prepare(`
    SELECT
      asset_local_id,
      platform,
      instance_id,
      account_id,
      conversation_id,
      message_id,
      kind,
      mime_type,
      file_name,
      size_bytes,
      sha256,
      source_url,
      local_staging_path,
      asset_service_asset_id,
      object_key,
      download_url_snapshot,
      upload_status,
      resume_status,
      previous_status,
      upload_session_id,
      upload_authorization_id,
      upload_authorization_expires_at,
      upload_authorization_consumed_at,
      created_at,
      uploaded_at
    FROM conversation_asset
    WHERE user_id = ?
      AND upload_status IN (${placeholders})
    ORDER BY created_at DESC, asset_local_id DESC
    LIMIT ?
  `).all(userId, ...statuses, normalizedLimit) as Array<{
    asset_local_id: string;
    platform: string;
    instance_id: string;
    account_id: string;
    conversation_id: string;
    message_id?: string | null;
    kind: string;
    mime_type?: string | null;
    file_name?: string | null;
    size_bytes?: number | null;
    sha256?: string | null;
    source_url?: string | null;
    local_staging_path?: string | null;
    asset_service_asset_id?: string | null;
    object_key?: string | null;
    download_url_snapshot?: string | null;
    upload_status: 'pending_capture' | 'pending_upload' | 'uploaded' | 'failed';
    resume_status?:
      | 'pending_capture'
      | 'staging_local'
      | 'pending_upload_authorization'
      | 'upload_authorized'
      | 'uploading_object_storage'
      | 'awaiting_asset_service_registration'
      | 'registering_asset_service'
      | 'uploaded'
      | 'retryable_failed'
      | 'permanent_failed'
      | null;
    previous_status?:
      | 'pending_capture'
      | 'staging_local'
      | 'pending_upload_authorization'
      | 'upload_authorized'
      | 'uploading_object_storage'
      | 'awaiting_asset_service_registration'
      | 'registering_asset_service'
      | 'uploaded'
      | 'retryable_failed'
      | 'permanent_failed'
      | null;
    upload_session_id?: string | null;
    upload_authorization_id?: string | null;
    upload_authorization_expires_at?: string | null;
    upload_authorization_consumed_at?: string | null;
    created_at: string;
    uploaded_at?: string | null;
  }>;

  return {
    input: {
      limit: normalizedLimit,
      statuses
    },
    items: rows.map((row) => ({
      assetLocalId: row.asset_local_id,
      platform: row.platform,
      instanceId: row.instance_id,
      accountId: row.account_id,
      conversationId: row.conversation_id,
      messageId: row.message_id ?? null,
      kind: row.kind,
      mimeType: row.mime_type ?? null,
      fileName: row.file_name ?? null,
      sizeBytes: row.size_bytes ?? null,
      sha256: row.sha256 ?? null,
      sourceUrl: row.source_url ?? null,
      localStagingPath: row.local_staging_path ?? null,
      assetServiceAssetId: row.asset_service_asset_id ?? null,
      objectKey: row.object_key ?? null,
      downloadUrlSnapshot: row.download_url_snapshot ?? null,
      uploadStatus: row.upload_status,
      resumeStatus: row.resume_status ?? null,
      previousStatus: row.previous_status ?? null,
      uploadSessionId: row.upload_session_id ?? null,
      uploadAuthorizationId: row.upload_authorization_id ?? null,
      uploadAuthorizationExpiresAt: row.upload_authorization_expires_at ?? null,
      uploadAuthorizationConsumedAt: row.upload_authorization_consumed_at ?? null,
      createdAt: row.created_at,
      uploadedAt: row.uploaded_at ?? null
    }))
  };
}

function updateConversationAssetUploadRecord(
  db: ConversationArchiveWriteConnection,
  userId: string,
  input: {
    assetLocalId: string;
    uploadStatus: 'pending_capture' | 'pending_upload' | 'uploaded' | 'failed';
    resumeStatus?:
      | 'pending_capture'
      | 'staging_local'
      | 'pending_upload_authorization'
      | 'upload_authorized'
      | 'uploading_object_storage'
      | 'awaiting_asset_service_registration'
      | 'registering_asset_service'
      | 'uploaded'
      | 'retryable_failed'
      | 'permanent_failed'
      | null;
    previousStatus?:
      | 'pending_capture'
      | 'staging_local'
      | 'pending_upload_authorization'
      | 'upload_authorized'
      | 'uploading_object_storage'
      | 'awaiting_asset_service_registration'
      | 'registering_asset_service'
      | 'uploaded'
      | 'retryable_failed'
      | 'permanent_failed'
      | null;
    localStagingPath?: string | null;
    uploadSessionId?: string | null;
    uploadAuthorizationId?: string | null;
    uploadAuthorizationExpiresAt?: string | null;
    uploadAuthorizationConsumedAt?: string | null;
    assetServiceAssetId?: string | null;
    objectKey?: string | null;
    downloadUrlSnapshot?: string | null;
    uploadedAt?: string | null;
  }
) {
  const assetLocalId = `${input.assetLocalId ?? ''}`.trim();
  if (!assetLocalId) {
    return 0;
  }

  const hasResumeStatus = Object.prototype.hasOwnProperty.call(input, 'resumeStatus');
  const hasPreviousStatus = Object.prototype.hasOwnProperty.call(input, 'previousStatus');
  const hasUploadSessionId = Object.prototype.hasOwnProperty.call(input, 'uploadSessionId');
  const hasUploadAuthorizationId = Object.prototype.hasOwnProperty.call(input, 'uploadAuthorizationId');
  const hasUploadAuthorizationExpiresAt = Object.prototype.hasOwnProperty.call(input, 'uploadAuthorizationExpiresAt');
  const hasUploadAuthorizationConsumedAt = Object.prototype.hasOwnProperty.call(input, 'uploadAuthorizationConsumedAt');

  return db.prepare(`
    UPDATE conversation_asset
    SET upload_status = ?,
        resume_status = CASE
          WHEN ? THEN ?
          ELSE resume_status
        END,
        previous_status = CASE
          WHEN ? THEN ?
          ELSE previous_status
        END,
        local_staging_path = COALESCE(?, local_staging_path),
        upload_session_id = CASE
          WHEN ? THEN ?
          ELSE upload_session_id
        END,
        upload_authorization_id = CASE
          WHEN ? THEN ?
          ELSE upload_authorization_id
        END,
        upload_authorization_expires_at = CASE
          WHEN ? THEN ?
          ELSE upload_authorization_expires_at
        END,
        upload_authorization_consumed_at = CASE
          WHEN ? THEN ?
          ELSE upload_authorization_consumed_at
        END,
        asset_service_asset_id = COALESCE(?, asset_service_asset_id),
        object_key = COALESCE(?, object_key),
        download_url_snapshot = COALESCE(?, download_url_snapshot),
        uploaded_at = CASE
          WHEN ? IS NOT NULL THEN ?
          WHEN ? = 'uploaded' AND uploaded_at IS NULL THEN CURRENT_TIMESTAMP
          ELSE uploaded_at
        END
    WHERE user_id = ?
      AND asset_local_id = ?
  `).run(
    input.uploadStatus,
    hasResumeStatus ? 1 : 0,
    input.resumeStatus ?? null,
    hasPreviousStatus ? 1 : 0,
    input.previousStatus ?? null,
    input.localStagingPath ?? null,
    hasUploadSessionId ? 1 : 0,
    input.uploadSessionId ?? null,
    hasUploadAuthorizationId ? 1 : 0,
    input.uploadAuthorizationId ?? null,
    hasUploadAuthorizationExpiresAt ? 1 : 0,
    input.uploadAuthorizationExpiresAt ?? null,
    hasUploadAuthorizationConsumedAt ? 1 : 0,
    input.uploadAuthorizationConsumedAt ?? null,
    input.assetServiceAssetId ?? null,
    input.objectKey ?? null,
    input.downloadUrlSnapshot ?? null,
    input.uploadedAt ?? null,
    input.uploadedAt ?? null,
    input.uploadStatus,
    userId,
    assetLocalId
  ).changes;
}

function readConversationAssetByLocalId(
  db: DatabaseSync,
  userId: string,
  assetLocalId: string
): ConversationArchiveQueryConversationAttachmentItemV1 | null {
  const row = db.prepare(`
    SELECT
      asset_local_id,
      platform,
      instance_id,
      account_id,
      conversation_id,
      message_id,
      kind,
      mime_type,
      file_name,
      size_bytes,
      sha256,
      source_url,
      local_staging_path,
      asset_service_asset_id,
      object_key,
      download_url_snapshot,
      upload_status,
      resume_status,
      previous_status,
      upload_session_id,
      upload_authorization_id,
      upload_authorization_expires_at,
      upload_authorization_consumed_at,
      created_at,
      uploaded_at
    FROM conversation_asset
    WHERE user_id = ?
      AND asset_local_id = ?
    LIMIT 1
  `).get(userId, assetLocalId) as
    | {
        asset_local_id: string;
        platform: string;
        instance_id: string;
        account_id: string;
        conversation_id: string;
        message_id?: string | null;
        kind: string;
        mime_type?: string | null;
        file_name?: string | null;
        size_bytes?: number | null;
        sha256?: string | null;
        source_url?: string | null;
        local_staging_path?: string | null;
        asset_service_asset_id?: string | null;
        object_key?: string | null;
        download_url_snapshot?: string | null;
        upload_status: 'pending_capture' | 'pending_upload' | 'uploaded' | 'failed';
        resume_status?:
          | 'pending_capture'
          | 'staging_local'
          | 'pending_upload_authorization'
          | 'upload_authorized'
          | 'uploading_object_storage'
          | 'awaiting_asset_service_registration'
          | 'registering_asset_service'
          | 'uploaded'
          | 'retryable_failed'
          | 'permanent_failed'
          | null;
        previous_status?:
          | 'pending_capture'
          | 'staging_local'
          | 'pending_upload_authorization'
          | 'upload_authorized'
          | 'uploading_object_storage'
          | 'awaiting_asset_service_registration'
          | 'registering_asset_service'
          | 'uploaded'
          | 'retryable_failed'
          | 'permanent_failed'
          | null;
        upload_session_id?: string | null;
        upload_authorization_id?: string | null;
        upload_authorization_expires_at?: string | null;
        upload_authorization_consumed_at?: string | null;
        created_at: string;
        uploaded_at?: string | null;
      }
    | undefined;

  if (!row) {
    return null;
  }

  return {
    assetLocalId: row.asset_local_id,
    platform: row.platform,
    instanceId: row.instance_id,
    accountId: row.account_id,
    conversationId: row.conversation_id,
    messageId: row.message_id ?? null,
    kind: row.kind,
    mimeType: row.mime_type ?? null,
    fileName: row.file_name ?? null,
    sizeBytes: row.size_bytes ?? null,
    sha256: row.sha256 ?? null,
    sourceUrl: row.source_url ?? null,
    localStagingPath: row.local_staging_path ?? null,
    assetServiceAssetId: row.asset_service_asset_id ?? null,
    objectKey: row.object_key ?? null,
    downloadUrlSnapshot: row.download_url_snapshot ?? null,
    uploadStatus: row.upload_status,
    resumeStatus: row.resume_status ?? null,
    previousStatus: row.previous_status ?? null,
    uploadSessionId: row.upload_session_id ?? null,
    uploadAuthorizationId: row.upload_authorization_id ?? null,
    uploadAuthorizationExpiresAt: row.upload_authorization_expires_at ?? null,
    uploadAuthorizationConsumedAt: row.upload_authorization_consumed_at ?? null,
    createdAt: row.created_at,
    uploadedAt: row.uploaded_at ?? null
  };
}

function readReusableTranslation(
  db: DatabaseSync,
  userId: string,
  input: {
    platform: string;
    accountId: string;
    conversationId: string;
    messageId: string;
    sourceText: string;
    targetLang: string;
    mode: string;
    contextDigest?: string | null;
    translationPurpose?: ConversationTranslationPurposeV1;
  }
): ConversationTranslationArchiveRecordV1 | null {
  const requestedPurpose = input.translationPurpose?.trim() || '';
  const requestedContextDigest = input.contextDigest?.trim() || '';
  const purposeFilterSql = requestedPurpose ? 'AND purpose = ?' : "AND purpose != 'message_display'";
  const contextDigestFilterSql = requestedContextDigest ? 'AND context_digest = ?' : '';
  const sourceTextHash = buildConversationTranslationSourceTextHash(input.sourceText);
  const targetLangLookupValues = buildTranslationTargetLangLookupValues(input.targetLang);
  const targetLangFallbackValues = targetLangLookupValues.filter((value) => value !== input.targetLang);
  const mapTranslationRowToRecord = (row: {
    translation_id?: string | null;
    request_id?: string | null;
    source_text: string;
    source_lang?: string | null;
    target_lang: string;
    translated_text: string;
    provider?: string | null;
    mode: string;
    purpose?: ConversationTranslationPurposeV1 | null;
    context_digest?: string | null;
    created_at: string;
  }): ConversationTranslationArchiveRecordV1 => ({
    translationId: row.translation_id ?? null,
    requestId: row.request_id ?? null,
    platform: input.platform,
    accountId: input.accountId,
    conversationId: input.conversationId,
    messageId: input.messageId,
    sourceText: row.source_text,
    sourceLang: row.source_lang ?? null,
    targetLang: row.target_lang,
    translatedText: row.translated_text,
    provider: row.provider ?? 'unknown',
    mode: row.mode,
    translationPurpose: row.purpose ?? 'gap_fill',
    contextDigest: row.context_digest ?? null,
    createdAt: row.created_at,
    reuseKey: {
      platform: input.platform,
      accountId: input.accountId,
      conversationId: input.conversationId,
      messageId: input.messageId,
      sourceTextHash,
      targetLang: row.target_lang,
      mode: row.mode
    }
  });
  const params = [
    userId,
    input.platform,
    input.accountId,
    input.accountId,
    input.conversationId,
    input.messageId,
    sourceTextHash,
    input.targetLang,
    input.mode,
    ...(requestedPurpose ? [requestedPurpose] : []),
    ...(requestedContextDigest ? [requestedContextDigest] : [])
  ];
  const row = db.prepare(`
    SELECT
      translation_id,
      request_id,
      source_text,
      source_lang,
      target_lang,
      translated_text,
      provider,
      mode,
      purpose,
      context_digest,
      created_at
    FROM conversation_translation
    WHERE user_id = ?
      AND platform = ?
      AND instance_id = ?
      AND account_id = ?
      AND conversation_id = ?
      AND message_id = ?
      AND source_text_hash = ?
      AND target_lang = ?
      AND mode = ?
      ${purposeFilterSql}
      ${contextDigestFilterSql}
    ORDER BY created_at DESC, translation_id DESC
    LIMIT 1
  `).get(...params) as
    | {
        translation_id?: string | null;
        request_id?: string | null;
        source_text: string;
        source_lang?: string | null;
        target_lang: string;
        translated_text: string;
        provider?: string | null;
        mode: string;
        purpose?: ConversationTranslationPurposeV1 | null;
        context_digest?: string | null;
        created_at: string;
      }
    | undefined;

  if (!row) {
    if (targetLangFallbackValues.length > 0) {
      const targetLangFallbackSql = targetLangFallbackValues.map(() => '?').join(', ');
      const fallbackRow = db.prepare(`
        SELECT
          translation_id,
          request_id,
          source_text,
          source_lang,
          target_lang,
          translated_text,
          provider,
          mode,
          purpose,
          context_digest,
          created_at
        FROM conversation_translation
        WHERE user_id = ?
          AND platform = ?
          AND instance_id = ?
          AND account_id = ?
          AND conversation_id = ?
          AND message_id = ?
          AND source_text_hash = ?
          AND target_lang IN (${targetLangFallbackSql})
          AND mode = ?
          ${purposeFilterSql}
          ${contextDigestFilterSql}
        ORDER BY created_at DESC, translation_id DESC
        LIMIT 1
      `).get(
        userId,
        input.platform,
        input.accountId,
        input.accountId,
        input.conversationId,
        input.messageId,
        sourceTextHash,
        ...targetLangFallbackValues,
        input.mode,
        ...(requestedPurpose ? [requestedPurpose] : []),
        ...(requestedContextDigest ? [requestedContextDigest] : [])
      ) as
        | {
            translation_id?: string | null;
            request_id?: string | null;
            source_text: string;
            source_lang?: string | null;
            target_lang: string;
            translated_text: string;
            provider?: string | null;
            mode: string;
            purpose?: ConversationTranslationPurposeV1 | null;
            context_digest?: string | null;
            created_at: string;
          }
        | undefined;

      if (fallbackRow) {
        return mapTranslationRowToRecord(fallbackRow);
      }
    }

    if (requestedPurpose) {
      const sameContentRow = db.prepare(`
        SELECT
          translation_id,
          request_id,
          source_text,
          source_lang,
          target_lang,
          translated_text,
          provider,
          mode,
          purpose,
          context_digest,
          created_at
        FROM conversation_translation
        WHERE user_id = ?
          AND platform = ?
          AND instance_id = ?
          AND account_id = ?
          AND conversation_id = ?
          AND source_text_hash = ?
          AND target_lang = ?
          AND mode = ?
          ${purposeFilterSql}
          ${contextDigestFilterSql}
        ORDER BY created_at DESC, translation_id DESC
        LIMIT 1
      `).get(
        userId,
        input.platform,
        input.accountId,
        input.accountId,
        input.conversationId,
        sourceTextHash,
        input.targetLang,
        input.mode,
        ...(requestedPurpose ? [requestedPurpose] : []),
        ...(requestedContextDigest ? [requestedContextDigest] : [])
      ) as
        | {
            translation_id?: string | null;
            request_id?: string | null;
            source_text: string;
            source_lang?: string | null;
            target_lang: string;
            translated_text: string;
            provider?: string | null;
            mode: string;
            purpose?: ConversationTranslationPurposeV1 | null;
            context_digest?: string | null;
            created_at: string;
          }
        | undefined;

      if (sameContentRow) {
        return mapTranslationRowToRecord(sameContentRow);
      }

      if (targetLangFallbackValues.length > 0) {
        const targetLangFallbackSql = targetLangFallbackValues.map(() => '?').join(', ');
        const sameContentFallbackRow = db.prepare(`
          SELECT
            translation_id,
            request_id,
            source_text,
            source_lang,
            target_lang,
            translated_text,
            provider,
            mode,
            purpose,
            context_digest,
            created_at
          FROM conversation_translation
          WHERE user_id = ?
            AND platform = ?
            AND instance_id = ?
            AND account_id = ?
            AND conversation_id = ?
            AND source_text_hash = ?
            AND target_lang IN (${targetLangFallbackSql})
            AND mode = ?
            ${purposeFilterSql}
            ${contextDigestFilterSql}
          ORDER BY created_at DESC, translation_id DESC
          LIMIT 1
        `).get(
          userId,
          input.platform,
          input.accountId,
          input.accountId,
          input.conversationId,
          sourceTextHash,
          ...targetLangFallbackValues,
          input.mode,
          ...(requestedPurpose ? [requestedPurpose] : []),
          ...(requestedContextDigest ? [requestedContextDigest] : [])
        ) as
          | {
              translation_id?: string | null;
              request_id?: string | null;
              source_text: string;
              source_lang?: string | null;
              target_lang: string;
              translated_text: string;
              provider?: string | null;
              mode: string;
              purpose?: ConversationTranslationPurposeV1 | null;
              context_digest?: string | null;
              created_at: string;
            }
          | undefined;

        if (sameContentFallbackRow) {
          return mapTranslationRowToRecord(sameContentFallbackRow);
        }
      }

      if (requestedPurpose === 'message_display' && input.mode === 'speech_translate' && input.messageId) {
        const latestVoiceDisplayRow = db.prepare(`
          SELECT
            translation_id,
            request_id,
            source_text,
            source_lang,
            target_lang,
            translated_text,
            provider,
            mode,
            purpose,
            context_digest,
            created_at
          FROM conversation_translation
          WHERE user_id = ?
            AND platform = ?
            AND instance_id = ?
            AND account_id = ?
            AND conversation_id = ?
            AND message_id = ?
            AND target_lang = ?
            AND mode = ?
            ${purposeFilterSql}
            ${contextDigestFilterSql}
          ORDER BY created_at DESC, translation_id DESC
          LIMIT 1
        `).get(
          userId,
          input.platform,
          input.accountId,
          input.accountId,
          input.conversationId,
          input.messageId,
          input.targetLang,
          input.mode,
          ...(requestedPurpose ? [requestedPurpose] : []),
          ...(requestedContextDigest ? [requestedContextDigest] : [])
        ) as
          | {
              translation_id?: string | null;
              request_id?: string | null;
              source_text: string;
              source_lang?: string | null;
              target_lang: string;
              translated_text: string;
              provider?: string | null;
              mode: string;
              purpose?: ConversationTranslationPurposeV1 | null;
              context_digest?: string | null;
              created_at: string;
            }
          | undefined;

        if (latestVoiceDisplayRow) {
          return mapTranslationRowToRecord(latestVoiceDisplayRow);
        }

        if (targetLangFallbackValues.length > 0) {
          const targetLangFallbackSql = targetLangFallbackValues.map(() => '?').join(', ');
          const latestVoiceDisplayFallbackRow = db.prepare(`
            SELECT
              translation_id,
              request_id,
              source_text,
              source_lang,
              target_lang,
              translated_text,
              provider,
              mode,
              purpose,
              context_digest,
              created_at
            FROM conversation_translation
            WHERE user_id = ?
              AND platform = ?
              AND instance_id = ?
              AND account_id = ?
              AND conversation_id = ?
              AND message_id = ?
              AND target_lang IN (${targetLangFallbackSql})
              AND mode = ?
              ${purposeFilterSql}
              ${contextDigestFilterSql}
            ORDER BY created_at DESC, translation_id DESC
            LIMIT 1
          `).get(
            userId,
            input.platform,
            input.accountId,
            input.accountId,
            input.conversationId,
            input.messageId,
            ...targetLangFallbackValues,
            input.mode,
            ...(requestedPurpose ? [requestedPurpose] : []),
            ...(requestedContextDigest ? [requestedContextDigest] : [])
          ) as
            | {
                translation_id?: string | null;
                request_id?: string | null;
                source_text: string;
                source_lang?: string | null;
                target_lang: string;
                translated_text: string;
                provider?: string | null;
                mode: string;
                purpose?: ConversationTranslationPurposeV1 | null;
                context_digest?: string | null;
                created_at: string;
              }
            | undefined;

          if (latestVoiceDisplayFallbackRow) {
            return mapTranslationRowToRecord(latestVoiceDisplayFallbackRow);
          }
        }
      }

      return null;
    }

    const latestMessageRow = db.prepare(`
      SELECT
        source_text,
        source_lang_detected,
        translated_text_latest,
        translated_target_lang_latest,
        sent_at,
        updated_at
      FROM conversation_message
      WHERE user_id = ?
        AND platform = ?
        AND instance_id = ?
        AND account_id = ?
        AND conversation_id = ?
        AND message_id = ?
      LIMIT 1
    `).get(
      userId,
      input.platform,
      input.accountId,
      input.accountId,
      input.conversationId,
      input.messageId
    ) as
      | {
          source_text?: string | null;
          source_lang_detected?: string | null;
          translated_text_latest?: string | null;
          translated_target_lang_latest?: string | null;
          sent_at?: string | null;
          updated_at?: string | null;
        }
      | undefined;

    const latestSourceText = `${latestMessageRow?.source_text ?? ''}`;
    const latestTranslatedText = `${latestMessageRow?.translated_text_latest ?? ''}`;
    const latestTargetLang = `${latestMessageRow?.translated_target_lang_latest ?? ''}`.trim();

    if (
      latestSourceText.trim() &&
      latestTranslatedText.trim() &&
      latestTargetLang === input.targetLang &&
      buildConversationTranslationSourceTextHash(latestSourceText) ===
        buildConversationTranslationSourceTextHash(input.sourceText)
    ) {
      return {
        translationId: null,
        requestId: null,
        platform: input.platform,
        accountId: input.accountId,
        conversationId: input.conversationId,
        messageId: input.messageId,
        sourceText: latestSourceText,
        sourceLang: `${latestMessageRow?.source_lang_detected ?? ''}`.trim() || null,
        targetLang: latestTargetLang,
        translatedText: latestTranslatedText,
        provider: 'message_latest',
        mode: input.mode,
        translationPurpose: 'gap_fill',
        contextDigest: null,
        createdAt:
          `${latestMessageRow?.updated_at ?? latestMessageRow?.sent_at ?? ''}`.trim() || new Date().toISOString(),
        reuseKey: {
          platform: input.platform,
          accountId: input.accountId,
          conversationId: input.conversationId,
          messageId: input.messageId,
          sourceTextHash: buildConversationTranslationSourceTextHash(input.sourceText),
          targetLang: latestTargetLang,
          mode: input.mode
        }
      };
    }

    return null;
  }

  return mapTranslationRowToRecord(row);
}

export function createConversationArchiveRuntime(options: ConversationArchiveRuntimeOptions): ConversationArchiveRuntime {
  const userDataPath = `${options.userDataPath}`.trim();
  if (!userDataPath) {
    throw new Error('conversation_archive_user_data_path_required');
  }

  const storageRootPath = resolveConversationArchiveStorageRootPath(userDataPath);
  let currentUserId: string | null = null;
  let database: DatabaseSync | null = null;
  let databasePath: string | null = null;
  let assetStagingPath: string | null = null;
  let schemaVersion = 0;
  let status: ConversationArchiveRuntimeSnapshot['status'] = 'idle';
  let lastError: string | null = null;
  let counts: ConversationArchiveTableCounts = { ...EMPTY_ARCHIVE_COUNTS };
  let assetUploadSummary: ConversationArchiveRuntimeSnapshot['assetUploadSummary'] = {
    ...EMPTY_ASSET_UPLOAD_SUMMARY
  };
  let lastAppend: ConversationArchiveRuntimeSnapshot['lastAppend'] = null;
  let lastOpenConversation: ConversationArchiveRuntimeSnapshot['lastOpenConversation'] = null;

  function buildSnapshot(): ConversationArchiveRuntimeSnapshot {
    const relativePath = currentUserId ? buildConversationArchiveRelativePath(currentUserId) : buildConversationArchiveRelativePath('<userId>');
    return {
      status,
      backend: 'sqlite',
      storageVersion: CONVERSATION_ARCHIVE_STORAGE_VERSION,
      schemaVersion,
      userDataPath,
      storageRootPath,
      relativePath,
      databasePath,
      assetStagingPath,
      userId: currentUserId,
      lastError,
      counts: { ...counts },
      assetUploadSummary: { ...assetUploadSummary },
      lastAppend: lastAppend ? { ...lastAppend } : null,
      lastOpenConversation: lastOpenConversation ? { ...lastOpenConversation } : null
    };
  }

  async function ensureStorageRoot() {
    await mkdir(storageRootPath, { recursive: true });
  }

  function closeDatabase() {
    if (!database) {
      return;
    }

    database.close();
    database = null;
    counts = { ...EMPTY_ARCHIVE_COUNTS };
    assetUploadSummary = { ...EMPTY_ASSET_UPLOAD_SUMMARY };
  }

  function openDatabaseForUser(userId: string) {
    const nextDatabasePath = buildConversationArchiveDatabasePath(userDataPath, userId);
    if (database && databasePath === nextDatabasePath) {
      return database;
    }

    closeDatabase();
    databasePath = nextDatabasePath;
    assetStagingPath = buildConversationAssetStagingPath(userDataPath, userId);
    database = new DatabaseSync(nextDatabasePath);
    database.exec('PRAGMA journal_mode = WAL;');
    database.exec('PRAGMA foreign_keys = ON;');
    schemaVersion = applyMigrations(database);
    try {
      repairOutgoingSourceTextFromSentEvents(database, userId);
    } catch (error) {
      console.warn('[conversation-archive] outgoing source repair failed', {
        userId,
        error: error instanceof Error ? error.message : String(error)
      });
    }
    recoverAbandonedPrivateSyncOutboxEvents(database, userId);
    counts = readArchiveTableCounts(database);
    assetUploadSummary = readArchiveAssetUploadSummary(database, userId);
    status = 'ready';
    lastError = null;
    return database;
  }

  async function prepareReadyDatabase(userId?: string) {
    try {
      await ensureStorageRoot();
      const resolvedUserId = normalizeUserId(userId ?? currentUserId ?? '');
      currentUserId = resolvedUserId;
      await mkdir(buildConversationAssetStagingPath(userDataPath, resolvedUserId), { recursive: true });
      openDatabaseForUser(resolvedUserId);
      return buildSnapshot();
    } catch (error) {
      closeDatabase();
      status = 'failed';
      lastError = error instanceof Error ? error.message : String(error);
      throw error;
    }
  }

  return {
    snapshot() {
      return buildSnapshot();
    },
    close() {
      closeDatabase();
      currentUserId = null;
      databasePath = null;
      assetStagingPath = null;
      schemaVersion = 0;
      status = 'idle';
      lastError = null;
      return buildSnapshot();
    },
    async init() {
      try {
        await ensureStorageRoot();
        return buildSnapshot();
      } catch (error) {
        closeDatabase();
        status = 'failed';
        lastError = error instanceof Error ? error.message : String(error);
        throw error;
      }
    },
    async open(userId: string) {
      currentUserId = normalizeUserId(userId);
      return prepareReadyDatabase(currentUserId);
    },
    async ensureReady(userId?: string) {
      if (userId || currentUserId) {
        return prepareReadyDatabase(userId);
      }

      throw new Error('conversation_archive_user_required');
    },
    async purgePlatformInstanceData(input) {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        throw new Error('conversation_archive_user_required');
      }

      const platform = normalizeArchivePurgeText(input.platform);
      const instanceId = normalizeArchivePurgeText(input.instanceId);
      const accountId = normalizeArchivePurgeText(input.accountId) || instanceId;
      if (!platform || !instanceId || !accountId) {
        throw new Error('conversation_archive_platform_instance_required');
      }

      await prepareReadyDatabase(activeUserId);
      if (!database) {
        throw new Error('conversation_archive_database_unavailable');
      }
      const readyDatabase = database;
      const assetRows = readyDatabase
        .prepare(`
          SELECT asset_local_id, local_staging_path
          FROM conversation_asset
          WHERE user_id = ?
            AND platform = ?
            AND instance_id = ?
            AND account_id = ?
        `)
        .all(activeUserId, platform, instanceId, accountId) as Array<{
        asset_local_id?: string | null;
        local_staging_path?: string | null;
      }>;
      const assetLocalPaths = assetRows
        .map((row) => normalizeArchivePurgeText(row.local_staging_path))
        .filter(Boolean);

      const deletedRows = withImmediateTransaction(readyDatabase, () => {
        const result: Record<string, number> = {};
        const scopedArgs = [activeUserId, platform, instanceId, accountId];
        result.conversationMessageAsset = deleteRowsByPreparedStatement(
          readyDatabase,
          `
            DELETE FROM conversation_message_asset
            WHERE EXISTS (
              SELECT 1
              FROM conversation_asset AS scoped_asset
              WHERE scoped_asset.asset_local_id = conversation_message_asset.asset_local_id
                AND scoped_asset.user_id = ?
                AND scoped_asset.platform = ?
                AND scoped_asset.instance_id = ?
                AND scoped_asset.account_id = ?
            )
          `,
          scopedArgs
        );
        result.conversationTranslation = deleteRowsByPreparedStatement(
          readyDatabase,
          `
            DELETE FROM conversation_translation
            WHERE user_id = ?
              AND platform = ?
              AND instance_id = ?
              AND account_id = ?
          `,
          scopedArgs
        );
        result.conversationMessageEvent = deleteRowsByPreparedStatement(
          readyDatabase,
          `
            DELETE FROM conversation_message_event
            WHERE user_id = ?
              AND platform = ?
              AND instance_id = ?
              AND account_id = ?
          `,
          scopedArgs
        );
        result.conversationMessage = deleteRowsByPreparedStatement(
          readyDatabase,
          `
            DELETE FROM conversation_message
            WHERE user_id = ?
              AND platform = ?
              AND instance_id = ?
              AND account_id = ?
          `,
          scopedArgs
        );
        result.conversationAsset = deleteRowsByPreparedStatement(
          readyDatabase,
          `
            DELETE FROM conversation_asset
            WHERE user_id = ?
              AND platform = ?
              AND instance_id = ?
              AND account_id = ?
          `,
          scopedArgs
        );
        result.conversationThread = deleteRowsByPreparedStatement(
          readyDatabase,
          `
            DELETE FROM conversation_thread
            WHERE user_id = ?
              AND platform = ?
              AND instance_id = ?
              AND account_id = ?
          `,
          scopedArgs
        );
        result.conversationPrivateSyncOutbox = deleteRowsByPreparedStatement(
          readyDatabase,
          `
            DELETE FROM conversation_private_sync_outbox
            WHERE user_id = ?
              AND platform = ?
              AND account_id = ?
          `,
          [activeUserId, platform, accountId]
        );
        result.conversationRiskMirrorOutbox = deleteRowsByPreparedStatement(
          readyDatabase,
          `
            DELETE FROM conversation_risk_mirror_outbox
            WHERE user_id = ?
              AND platform = ?
              AND account_id = ?
          `,
          [activeUserId, platform, accountId]
        );
        return result;
      });

      counts = readArchiveTableCounts(readyDatabase);
      assetUploadSummary = readArchiveAssetUploadSummary(readyDatabase, activeUserId);
      const deletedAssetFileCount = await removeConversationArchiveAssetFiles(assetLocalPaths, assetStagingPath);
      return {
        deletedRows,
        deletedAssetFileCount
      };
    },
    async append(_event) {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        return { accepted: false, reason: 'conversation_archive_user_required' };
      }

      const snapshot = await prepareReadyDatabase(activeUserId);
      if (!database) {
        return { accepted: false, reason: snapshot.lastError ?? 'conversation_archive_database_unavailable' };
      }
      const readyDatabase = database;

      withImmediateTransaction(readyDatabase, () => {
        upsertConversationThread(readyDatabase, activeUserId, _event);
        const previousMessage = readPreviousCurrentMessage(readyDatabase, activeUserId, _event);
        const result = insertAppendOnlyEvent(readyDatabase, activeUserId, _event, previousMessage);
        if (result.materializedMessage) {
          promoteCurrentMessageIdentity(readyDatabase, activeUserId, _event, previousMessage, result.materializedMessage);
          upsertCurrentMessage(readyDatabase, activeUserId, _event, result.materializedMessage);
        }
        appendTranslationArchive(readyDatabase, activeUserId, _event);
        upsertConversationAssets(readyDatabase, activeUserId, _event);
      });
      counts = readArchiveTableCounts(readyDatabase);
      assetUploadSummary = readArchiveAssetUploadSummary(readyDatabase, activeUserId);
      lastAppend = {
        platform: _event.platform,
        accountId: _event.accountId,
        conversationId: _event.conversationId,
        eventType: _event.eventType,
        messageId: _event.messageId ?? null,
        clientMessageId: _event.clientMessageId ?? null,
        occurredAt: _event.occurredAt,
        appendedAt: new Date().toISOString()
      };

      return { accepted: true };
    },
    async enqueuePrivateSyncEvent(input) {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        throw new Error('conversation_archive_user_required');
      }

      await prepareReadyDatabase(activeUserId);
      if (!database) {
        throw new Error('conversation_archive_database_unavailable');
      }

      return withImmediateTransaction(database, () => enqueuePrivateSyncOutboxEvent(database!, activeUserId, input));
    },
    async claimPendingPrivateSyncEvents(input) {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        throw new Error('conversation_archive_user_required');
      }

      await prepareReadyDatabase(activeUserId);
      if (!database) {
        throw new Error('conversation_archive_database_unavailable');
      }

      return withImmediateTransaction(database, () =>
        claimPendingPrivateSyncOutboxEvents(database!, activeUserId, input?.limit, input?.now)
      );
    },
    async markPrivateSyncEventSynced(input) {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        throw new Error('conversation_archive_user_required');
      }

      await prepareReadyDatabase(activeUserId);
      if (!database) {
        throw new Error('conversation_archive_database_unavailable');
      }

      return withImmediateTransaction(database, () => markPrivateSyncOutboxEventSynced(database!, input));
    },
    async markPrivateSyncEventFailed(input) {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        throw new Error('conversation_archive_user_required');
      }

      await prepareReadyDatabase(activeUserId);
      if (!database) {
        throw new Error('conversation_archive_database_unavailable');
      }

      return withImmediateTransaction(database, () => markPrivateSyncOutboxEventFailed(database!, input));
    },
    async enqueueRiskMirrorEvent(input) {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        throw new Error('conversation_archive_user_required');
      }

      await prepareReadyDatabase(activeUserId);
      if (!database) {
        throw new Error('conversation_archive_database_unavailable');
      }

      return withImmediateTransaction(database, () => enqueueRiskMirrorOutboxEvent(database!, activeUserId, input));
    },
    async claimPendingRiskMirrorEvents(input) {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        throw new Error('conversation_archive_user_required');
      }

      await prepareReadyDatabase(activeUserId);
      if (!database) {
        throw new Error('conversation_archive_database_unavailable');
      }

      return withImmediateTransaction(database, () => claimPendingRiskMirrorOutboxEvents(database!, activeUserId, input));
    },
    async markRiskMirrorEventSynced(input) {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        throw new Error('conversation_archive_user_required');
      }

      await prepareReadyDatabase(activeUserId);
      if (!database) {
        throw new Error('conversation_archive_database_unavailable');
      }

      return withImmediateTransaction(database, () => markRiskMirrorOutboxEventSynced(database!, input));
    },
    async markRiskMirrorEventFailed(input) {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        throw new Error('conversation_archive_user_required');
      }

      await prepareReadyDatabase(activeUserId);
      if (!database) {
        throw new Error('conversation_archive_database_unavailable');
      }

      return withImmediateTransaction(database, () => markRiskMirrorOutboxEventFailed(database!, input));
    },
    async markRiskMirrorEventConflict(input) {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        throw new Error('conversation_archive_user_required');
      }

      await prepareReadyDatabase(activeUserId);
      if (!database) {
        throw new Error('conversation_archive_database_unavailable');
      }

      return withImmediateTransaction(database, () => markRiskMirrorOutboxEventConflict(database!, input));
    },
    async recoverAbandonedRiskMirrorEvents() {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        throw new Error('conversation_archive_user_required');
      }

      await prepareReadyDatabase(activeUserId);
      if (!database) {
        throw new Error('conversation_archive_database_unavailable');
      }

      return withImmediateTransaction(database, () => recoverAbandonedRiskMirrorOutboxEvents(database!, activeUserId));
    },
    async getRiskMirrorSnapshot() {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        return createEmptyRiskMirrorSnapshot();
      }

      await prepareReadyDatabase(activeUserId);
      if (!database) {
        return createEmptyRiskMirrorSnapshot();
      }

      return readRiskMirrorSnapshot(database, activeUserId);
    },
    async createRiskMirrorBackfillRun(input) {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        throw new Error('conversation_archive_user_required');
      }

      await prepareReadyDatabase(activeUserId);
      if (!database) {
        throw new Error('conversation_archive_database_unavailable');
      }

      return withImmediateTransaction(database, () =>
        createRiskMirrorBackfillRunRecord(database!, activeUserId, input)
      );
    },
    async getRiskMirrorBackfillRun(runId) {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        throw new Error('conversation_archive_user_required');
      }

      await prepareReadyDatabase(activeUserId);
      if (!database) {
        throw new Error('conversation_archive_database_unavailable');
      }

      const run = readRiskMirrorBackfillRun(database, `${runId ?? ''}`.trim());
      if (run && run.userId !== activeUserId) {
        return null;
      }
      return run;
    },
    async queryRiskMirrorBackfillEvents(input) {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        throw new Error('conversation_archive_user_required');
      }

      await prepareReadyDatabase(activeUserId);
      if (!database) {
        throw new Error('conversation_archive_database_unavailable');
      }

      const run = readRiskMirrorBackfillRun(database, `${input.runId ?? ''}`.trim());
      if (!run || run.userId !== activeUserId) {
        throw new Error('risk_mirror_backfill_run_not_found');
      }

      return {
        run,
        events: queryRiskMirrorBackfillEventRows(database, run, input.limit ?? 100)
      };
    },
    async updateRiskMirrorBackfillProgress(input) {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        throw new Error('conversation_archive_user_required');
      }

      await prepareReadyDatabase(activeUserId);
      if (!database) {
        throw new Error('conversation_archive_database_unavailable');
      }

      return withImmediateTransaction(database, () => {
        const run = readRiskMirrorBackfillRun(database!, `${input.runId ?? ''}`.trim());
        if (!run || run.userId !== activeUserId) {
          return null;
        }
        return updateRiskMirrorBackfillRunProgressRecord(database!, input);
      });
    },
    async updateAssetUploadRecord(input) {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        throw new Error('conversation_archive_user_required');
      }

      await prepareReadyDatabase(activeUserId);
      if (!database) {
        throw new Error('conversation_archive_database_unavailable');
      }

      const assetLocalId = `${input.assetLocalId ?? ''}`.trim();
      if (!assetLocalId) {
        return null;
      }

      const updated = updateConversationAssetUploadRecord(database, activeUserId, {
        ...input,
        assetLocalId
      });
      if (updated === 0) {
        return null;
      }

      assetUploadSummary = readArchiveAssetUploadSummary(database, activeUserId);
      return readConversationAssetByLocalId(database, activeUserId, assetLocalId);
    },
    async findReusableTranslation(input) {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        throw new Error('conversation_archive_user_required');
      }

      await prepareReadyDatabase(activeUserId);
      if (!database) {
        throw new Error('conversation_archive_database_unavailable');
      }

      return readReusableTranslation(database, activeUserId, input);
    },
    async findCurrentMessage(input) {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        throw new Error('conversation_archive_user_required');
      }

      await prepareReadyDatabase(activeUserId);
      if (!database) {
        throw new Error('conversation_archive_database_unavailable');
      }

      return readCurrentMessageForDisplayTranslation(database, activeUserId, input);
    },
    async openConversation(input) {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        throw new Error('conversation_archive_user_required');
      }

      await prepareReadyDatabase(activeUserId);
      if (!database) {
        throw new Error('conversation_archive_database_unavailable');
      }

      const thread = readConversationThreadSummary(database, activeUserId, input);
      const recentMessages = readRecentMessages(database, activeUserId, input);
      const attachmentView = readConversationContextAttachments(database, activeUserId, {
        platform: input.platform,
        accountId: input.accountId,
        conversationId: input.conversationId
      });
      const historicalTranslations = readHistoricalTranslations(database, activeUserId, input);
      const result = buildConversationArchiveOpenConversationResult(
        input,
        thread,
        recentMessages,
        historicalTranslations,
        attachmentView.length
      );
      lastOpenConversation = {
        platform: input.platform,
        accountId: input.accountId,
        conversationId: input.conversationId,
        targetLang: input.targetLang,
        mode: input.mode,
        recentMessageCount: result.recentMessages.length,
        historicalTranslationCount: result.historicalTranslations.length,
        attachmentCount: result.summary.attachmentCount,
        reusableTranslationCount: result.items.filter((item) => item.reusableTranslation !== null).length,
        gapFillRequestCount: result.gapFillRequests.length,
        openedAt: new Date().toISOString()
      };
      return result;
    },
    async queryAssetUploadQueue(input) {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        throw new Error('conversation_archive_user_required');
      }

      await prepareReadyDatabase(activeUserId);
      if (!database) {
        throw new Error('conversation_archive_database_unavailable');
      }

      return readConversationAssetUploadQueue(database, activeUserId, input);
    },
    async queryConversationAttachments(input) {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        throw new Error('conversation_archive_user_required');
      }

      await prepareReadyDatabase(activeUserId);
      if (!database) {
        throw new Error('conversation_archive_database_unavailable');
      }

      return readConversationContextAttachments(database, activeUserId, input);
    },
    async queryConversationContext(input) {
      const activeUserId = currentUserId;
      if (!activeUserId) {
        throw new Error('conversation_archive_user_required');
      }

      await prepareReadyDatabase(activeUserId);
      if (!database) {
        throw new Error('conversation_archive_database_unavailable');
      }

      const thread = readConversationThreadSummary(database, activeUserId, input);
      const messages = readConversationContextMessages(database, activeUserId, input);
      const attachmentView = readConversationContextAttachments(database, activeUserId, input);
      const historicalTranslations = readConversationContextHistoricalTranslations(database, activeUserId, {
        platform: input.platform,
        accountId: input.accountId,
        conversationId: input.conversationId,
        targetLang: input.targetLang,
        mode: input.mode,
        limit: input.translatedMessageLimit ?? input.messageLimit
      });
      return buildConversationArchiveQueryConversationContextResult(
        input,
        thread,
        messages,
        attachmentView,
        historicalTranslations
      );
    }
  };
}
