import { app } from 'electron';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import type {
  DesktopDuplicateFanBatchInputItemV1,
  DesktopDuplicateFanBatchMatchV1,
  DesktopDuplicateFanDetectionModeV1,
  DesktopDuplicateFanInputKindV1,
  DesktopDuplicateFanPlatformV1,
  DesktopDuplicateFanWorkbenchBatchDetailV1,
  DesktopDuplicateFanWorkbenchBatchStatusV1,
  DesktopDuplicateFanWorkbenchBatchV1,
  DesktopDuplicateFanWorkbenchImportRequestV1,
  DesktopDuplicateFanWorkbenchItemStatusV1,
  DesktopDuplicateFanWorkbenchItemV1,
  DesktopDuplicateFanWorkbenchRestoreBatchRequestV1,
  DesktopDuplicateFanWorkbenchRunRequestV1,
  DesktopDuplicateFanWorkbenchSnapshotV1
} from '@kt4/contracts';
import type { AuthRuntime } from './auth-runtime';
import type { DuplicateFanRuntime } from './duplicate-fan-runtime';

const WORKBENCH_STATE_ROOT = path.join('state', 'duplicate-fan-workbench');
const CURRENT_ITEMS_TABLE = 'duplicate_fan_current_items';
const BATCHES_TABLE = 'duplicate_fan_batches';
const BATCH_ITEMS_TABLE = 'duplicate_fan_batch_items';
const BATCH_MATCHES_TABLE = 'duplicate_fan_batch_matches';

interface DuplicateFanWorkbenchRuntimeOptions {
  authRuntime: AuthRuntime;
  duplicateFanRuntime: DuplicateFanRuntime;
}

export interface DuplicateFanWorkbenchRuntime {
  getSnapshot(): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  importCurrentItems(args: DesktopDuplicateFanWorkbenchImportRequestV1): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  clearCurrentItems(): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  deleteCurrentItem(args: { id: string }): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  runCurrentBatch(args?: DesktopDuplicateFanWorkbenchRunRequestV1): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  getBatchDetail(args: { batchId: string }): Promise<DesktopDuplicateFanWorkbenchBatchDetailV1 | null>;
  deleteBatch(args: { batchId: string }): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  restoreBatch(args: DesktopDuplicateFanWorkbenchRestoreBatchRequestV1): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
}

interface CurrentItemRow {
  id: string;
  user_id: string;
  source_index: number;
  raw_input: string;
  input_kind: string;
  platform?: string | null;
  platform_key: string;
  normalized_value: string;
  status: string;
  match_count: number;
  invalid_reason?: string | null;
  error?: string | null;
  matches_json?: string | null;
  last_checked_at?: string | null;
  created_at: string;
  updated_at: string;
}

interface BatchRow {
  batch_id: string;
  user_id: string;
  detection_mode: string;
  platform?: string | null;
  status: string;
  total: number;
  clean_count: number;
  duplicate_count: number;
  failed_count: number;
  invalid_count: number;
  created_at: string;
  updated_at: string;
  completed_at?: string | null;
}

interface BatchItemRow extends CurrentItemRow {
  batch_id: string;
  current_item_id?: string | null;
  checked_at?: string | null;
}

function normalizeSegment(value: string): string {
  return `${value}`.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'unknown';
}

function trimString(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function nowIso() {
  return new Date().toISOString();
}

function normalizeInputKind(value: unknown): DesktopDuplicateFanInputKindV1 {
  if (value === 'email' || value === 'external_uid' || value === 'username') {
    return value;
  }
  return 'phone';
}

function normalizePlatform(value: unknown): DesktopDuplicateFanPlatformV1 | undefined {
  if (value === 'whatsapp' || value === 'telegram') {
    return value;
  }
  return undefined;
}

function normalizeItemStatus(value: unknown): DesktopDuplicateFanWorkbenchItemStatusV1 {
  if (value === 'running' || value === 'clean' || value === 'duplicate' || value === 'invalid' || value === 'failed') {
    return value;
  }
  return 'pending';
}

function normalizeBatchStatus(value: unknown): DesktopDuplicateFanWorkbenchBatchStatusV1 {
  if (value === 'completed' || value === 'partial_failed' || value === 'failed' || value === 'interrupted') {
    return value;
  }
  return 'running';
}

function parseMatches(value?: string | null): DesktopDuplicateFanBatchMatchV1[] {
  if (!value) {
    return [];
  }
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as DesktopDuplicateFanBatchMatchV1[]) : [];
  } catch {
    return [];
  }
}

function serializeMatches(value: DesktopDuplicateFanBatchMatchV1[]) {
  return JSON.stringify(Array.isArray(value) ? value : []);
}

function mapItem(row: CurrentItemRow | BatchItemRow): DesktopDuplicateFanWorkbenchItemV1 {
  const platform = normalizePlatform(row.platform);
  return {
    id: row.id,
    sourceIndex: Number(row.source_index) || 0,
    rawInput: row.raw_input,
    inputKind: normalizeInputKind(row.input_kind),
    platform,
    normalizedValue: row.normalized_value,
    status: normalizeItemStatus(row.status),
    matchCount: Number(row.match_count) || 0,
    invalidReason: row.invalid_reason ?? undefined,
    error: row.error ?? undefined,
    matches: parseMatches(row.matches_json),
    lastCheckedAt: row.last_checked_at ?? ('checked_at' in row ? row.checked_at ?? undefined : undefined),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapBatch(row: BatchRow): DesktopDuplicateFanWorkbenchBatchV1 {
  return {
    batchId: row.batch_id,
    detectionMode: row.detection_mode === 'external_uid' || row.detection_mode === 'username' ? row.detection_mode : 'contact',
    platform: normalizePlatform(row.platform),
    status: normalizeBatchStatus(row.status),
    total: Number(row.total) || 0,
    clean: Number(row.clean_count) || 0,
    duplicate: Number(row.duplicate_count) || 0,
    failed: Number(row.failed_count) || 0,
    invalid: Number(row.invalid_count) || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    completedAt: row.completed_at ?? undefined
  };
}

function withImmediateTransaction<T>(db: DatabaseSync, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function inferDetectionMode(items: DesktopDuplicateFanWorkbenchItemV1[]): DesktopDuplicateFanDetectionModeV1 {
  const kinds = new Set(items.map((item) => item.inputKind));
  if ([...kinds].every((kind) => kind === 'phone' || kind === 'email')) {
    return 'contact';
  }
  if (kinds.size === 1 && kinds.has('username')) {
    return 'username';
  }
  if (kinds.size === 1 && kinds.has('external_uid')) {
    return 'external_uid';
  }
  return 'contact';
}

function inferBatchPlatform(items: DesktopDuplicateFanWorkbenchItemV1[]): DesktopDuplicateFanPlatformV1 | undefined {
  const platforms = new Set(items.map((item) => item.platform).filter(Boolean) as DesktopDuplicateFanPlatformV1[]);
  return platforms.size === 1 ? [...platforms][0] : undefined;
}

function resolveBatchStatus(args: {
  total: number;
  clean: number;
  duplicate: number;
  failed: number;
  invalid: number;
}): DesktopDuplicateFanWorkbenchBatchStatusV1 {
  if (args.total > 0 && args.failed + args.invalid >= args.total) {
    return 'failed';
  }
  if (args.failed > 0 || args.invalid > 0) {
    return 'partial_failed';
  }
  return 'completed';
}

function buildBatchInputItem(item: DesktopDuplicateFanWorkbenchItemV1): DesktopDuplicateFanBatchInputItemV1 {
  return {
    inputItemId: item.id,
    sourceIndex: item.sourceIndex,
    rawInput: item.rawInput,
    inputKind: item.inputKind,
    platform: item.platform,
    normalizedValue: item.normalizedValue
  };
}

function normalizeImportItem(item: DesktopDuplicateFanBatchInputItemV1, index: number): DesktopDuplicateFanBatchInputItemV1 | null {
  const rawInput = trimString(item.rawInput);
  const normalizedValue = trimString(item.normalizedValue);
  if (!rawInput || !normalizedValue) {
    return null;
  }
  const inputKind = normalizeInputKind(item.inputKind);
  const platform = normalizePlatform(item.platform);
  if ((inputKind === 'external_uid' || inputKind === 'username') && !platform) {
    return null;
  }
  return {
    inputItemId: trimString(item.inputItemId) || `duplicate-fan-import-${index}-${randomUUID()}`,
    sourceIndex: Number.isInteger(item.sourceIndex) ? item.sourceIndex : index,
    rawInput,
    inputKind,
    platform,
    normalizedValue
  };
}

export function createDuplicateFanWorkbenchRuntime(
  options: DuplicateFanWorkbenchRuntimeOptions
): DuplicateFanWorkbenchRuntime {
  let database: DatabaseSync | null = null;
  let databaseUserId: string | null = null;

  function getActiveUserId() {
    const snapshot = options.authRuntime.snapshot();
    if (snapshot.status !== 'authenticated' || !snapshot.userId) {
      throw new Error('auth_required');
    }
    return snapshot.userId;
  }

  function getDatabase(userId: string) {
    if (database && databaseUserId === userId) {
      return database;
    }
    database?.close();
    const stateRoot = path.join(app.getPath('userData'), WORKBENCH_STATE_ROOT);
    mkdirSync(stateRoot, { recursive: true });
    const databasePath = path.join(stateRoot, `duplicate-fan-workbench.${normalizeSegment(userId)}.sqlite`);
    database = new DatabaseSync(databasePath);
    databaseUserId = userId;
    database.exec('PRAGMA journal_mode = WAL;');
    database.exec('PRAGMA foreign_keys = ON;');
    ensureSchema(database);
    recoverInterrupted(database, userId);
    return database;
  }

  function ensureSchema(db: DatabaseSync) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS ${CURRENT_ITEMS_TABLE} (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        source_index INTEGER NOT NULL,
        raw_input TEXT NOT NULL,
        input_kind TEXT NOT NULL,
        platform TEXT,
        platform_key TEXT NOT NULL DEFAULT '',
        normalized_value TEXT NOT NULL,
        status TEXT NOT NULL,
        match_count INTEGER NOT NULL DEFAULT 0,
        invalid_reason TEXT,
        error TEXT,
        matches_json TEXT NOT NULL DEFAULT '[]',
        last_checked_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(user_id, input_kind, platform_key, normalized_value)
      );

      CREATE INDEX IF NOT EXISTS idx_duplicate_fan_current_user_created
      ON ${CURRENT_ITEMS_TABLE} (user_id, created_at);

      CREATE TABLE IF NOT EXISTS ${BATCHES_TABLE} (
        batch_id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        detection_mode TEXT NOT NULL,
        platform TEXT,
        status TEXT NOT NULL,
        total INTEGER NOT NULL DEFAULT 0,
        clean_count INTEGER NOT NULL DEFAULT 0,
        duplicate_count INTEGER NOT NULL DEFAULT 0,
        failed_count INTEGER NOT NULL DEFAULT 0,
        invalid_count INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        completed_at TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_duplicate_fan_batches_user_created
      ON ${BATCHES_TABLE} (user_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS ${BATCH_ITEMS_TABLE} (
        id TEXT PRIMARY KEY,
        batch_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        current_item_id TEXT,
        source_index INTEGER NOT NULL,
        raw_input TEXT NOT NULL,
        input_kind TEXT NOT NULL,
        platform TEXT,
        platform_key TEXT NOT NULL DEFAULT '',
        normalized_value TEXT NOT NULL,
        status TEXT NOT NULL,
        match_count INTEGER NOT NULL DEFAULT 0,
        invalid_reason TEXT,
        error TEXT,
        matches_json TEXT NOT NULL DEFAULT '[]',
        checked_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY(batch_id) REFERENCES ${BATCHES_TABLE}(batch_id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_duplicate_fan_batch_items_batch
      ON ${BATCH_ITEMS_TABLE} (batch_id, source_index);

      CREATE TABLE IF NOT EXISTS ${BATCH_MATCHES_TABLE} (
        id TEXT PRIMARY KEY,
        batch_id TEXT NOT NULL,
        batch_item_id TEXT NOT NULL,
        match_id TEXT NOT NULL,
        match_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY(batch_id) REFERENCES ${BATCHES_TABLE}(batch_id) ON DELETE CASCADE,
        FOREIGN KEY(batch_item_id) REFERENCES ${BATCH_ITEMS_TABLE}(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_duplicate_fan_batch_matches_item
      ON ${BATCH_MATCHES_TABLE} (batch_item_id);
    `);
  }

  function recoverInterrupted(db: DatabaseSync, userId: string) {
    const updatedAt = nowIso();
    db.prepare(`UPDATE ${BATCHES_TABLE} SET status = 'interrupted', updated_at = ?, completed_at = ? WHERE user_id = ? AND status = 'running'`)
      .run(updatedAt, updatedAt, userId);
    db.prepare(`UPDATE ${BATCH_ITEMS_TABLE} SET status = 'failed', error = 'interrupted', updated_at = ?, checked_at = ? WHERE user_id = ? AND status = 'running'`)
      .run(updatedAt, updatedAt, userId);
    db.prepare(`UPDATE ${CURRENT_ITEMS_TABLE} SET status = 'failed', error = 'interrupted', updated_at = ?, last_checked_at = ? WHERE user_id = ? AND status = 'running'`)
      .run(updatedAt, updatedAt, userId);
  }

  function readCurrentItems(db: DatabaseSync, userId: string) {
    return db.prepare(`SELECT * FROM ${CURRENT_ITEMS_TABLE} WHERE user_id = ? ORDER BY created_at ASC, source_index ASC`)
      .all(userId) as unknown as CurrentItemRow[];
  }

  function readBatches(db: DatabaseSync, userId: string) {
    return db.prepare(`SELECT * FROM ${BATCHES_TABLE} WHERE user_id = ? ORDER BY created_at DESC LIMIT 200`)
      .all(userId) as unknown as BatchRow[];
  }

  function readSnapshot(db: DatabaseSync, userId: string): DesktopDuplicateFanWorkbenchSnapshotV1 {
    return {
      currentItems: readCurrentItems(db, userId).map(mapItem),
      batches: readBatches(db, userId).map(mapBatch)
    };
  }

  function upsertCurrentItem(db: DatabaseSync, userId: string, item: DesktopDuplicateFanBatchInputItemV1) {
    const createdAt = nowIso();
    const platform = item.platform ?? null;
    const platformKey = item.platform ?? '';
    db.prepare(`
      INSERT OR IGNORE INTO ${CURRENT_ITEMS_TABLE} (
        id,
        user_id,
        source_index,
        raw_input,
        input_kind,
        platform,
        platform_key,
        normalized_value,
        status,
        match_count,
        matches_json,
        created_at,
        updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0, '[]', ?, ?)
    `).run(
      randomUUID(),
      userId,
      item.sourceIndex,
      item.rawInput,
      item.inputKind,
      platform,
      platformKey,
      item.normalizedValue,
      createdAt,
      createdAt
    );
  }

  function updateBatchAndItemsAfterResponse(args: {
    db: DatabaseSync;
    userId: string;
    batchId: string;
    items: DesktopDuplicateFanWorkbenchItemV1[];
    results: Awaited<ReturnType<DuplicateFanRuntime['checkBatch']>>['results'];
  }) {
    const resultById = new Map(args.results.map((item) => [item.inputItemId, item]));
    const checkedAt = nowIso();
    let clean = 0;
    let duplicate = 0;
    let failed = 0;
    let invalid = 0;

    for (const item of args.items) {
      const result = resultById.get(item.id);
      const matches = result?.matches ?? [];
      const nextStatus: DesktopDuplicateFanWorkbenchItemStatusV1 = !result
        ? 'failed'
        : result.status === 'invalid'
          ? 'invalid'
          : matches.length > 0
            ? 'duplicate'
            : 'clean';
      if (nextStatus === 'clean') clean += 1;
      if (nextStatus === 'duplicate') duplicate += 1;
      if (nextStatus === 'failed') failed += 1;
      if (nextStatus === 'invalid') invalid += 1;
      const error = !result ? 'missing_result' : null;
      const invalidReason = result?.invalidReason ?? null;
      const matchesJson = serializeMatches(matches);
      const matchCount = matches.length;

      args.db.prepare(`
        UPDATE ${CURRENT_ITEMS_TABLE}
        SET status = ?, match_count = ?, invalid_reason = ?, error = ?, matches_json = ?, last_checked_at = ?, updated_at = ?
        WHERE user_id = ? AND id = ?
      `).run(nextStatus, matchCount, invalidReason, error, matchesJson, checkedAt, checkedAt, args.userId, item.id);

      args.db.prepare(`
        UPDATE ${BATCH_ITEMS_TABLE}
        SET status = ?, match_count = ?, invalid_reason = ?, error = ?, matches_json = ?, checked_at = ?, updated_at = ?
        WHERE user_id = ? AND batch_id = ? AND id = ?
      `).run(nextStatus, matchCount, invalidReason, error, matchesJson, checkedAt, checkedAt, args.userId, args.batchId, item.id);

      for (const match of matches) {
        args.db.prepare(`
          INSERT INTO ${BATCH_MATCHES_TABLE} (id, batch_id, batch_item_id, match_id, match_json, created_at)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(randomUUID(), args.batchId, item.id, match.matchId, JSON.stringify(match), checkedAt);
      }
    }

    const status = resolveBatchStatus({
      total: args.items.length,
      clean,
      duplicate,
      failed,
      invalid
    });
    args.db.prepare(`
      UPDATE ${BATCHES_TABLE}
      SET status = ?, clean_count = ?, duplicate_count = ?, failed_count = ?, invalid_count = ?, updated_at = ?, completed_at = ?
      WHERE user_id = ? AND batch_id = ?
    `).run(status, clean, duplicate, failed, invalid, checkedAt, checkedAt, args.userId, args.batchId);
  }

  return {
    async getSnapshot() {
      const userId = getActiveUserId();
      const db = getDatabase(userId);
      recoverInterrupted(db, userId);
      return readSnapshot(db, userId);
    },

    async importCurrentItems(args) {
      const userId = getActiveUserId();
      const db = getDatabase(userId);
      const normalizedItems = (Array.isArray(args.items) ? args.items : [])
        .map((item, index) => normalizeImportItem(item, index))
        .filter((item): item is DesktopDuplicateFanBatchInputItemV1 => Boolean(item));
      withImmediateTransaction(db, () => {
        if (args.mode === 'replace') {
          db.prepare(`DELETE FROM ${CURRENT_ITEMS_TABLE} WHERE user_id = ?`).run(userId);
        }
        normalizedItems.forEach((item) => upsertCurrentItem(db, userId, item));
      });
      return readSnapshot(db, userId);
    },

    async clearCurrentItems() {
      const userId = getActiveUserId();
      const db = getDatabase(userId);
      db.prepare(`DELETE FROM ${CURRENT_ITEMS_TABLE} WHERE user_id = ?`).run(userId);
      return readSnapshot(db, userId);
    },

    async deleteCurrentItem(args) {
      const userId = getActiveUserId();
      const db = getDatabase(userId);
      db.prepare(`DELETE FROM ${CURRENT_ITEMS_TABLE} WHERE user_id = ? AND id = ?`).run(userId, trimString(args.id));
      return readSnapshot(db, userId);
    },

    async runCurrentBatch(args = {}) {
      const userId = getActiveUserId();
      const db = getDatabase(userId);
      const candidates = readCurrentItems(db, userId)
        .map(mapItem)
        .filter((item) => item.status === 'pending' || item.status === 'failed');
      if (!candidates.length) {
        throw new Error('duplicate_fan_no_pending_items');
      }
      const batchId = `duplicate-fan-workbench-${Date.now()}-${randomUUID().slice(0, 8)}`;
      const detectionMode = inferDetectionMode(candidates);
      const platform = inferBatchPlatform(candidates);
      const createdAt = nowIso();
      withImmediateTransaction(db, () => {
        db.prepare(`
          INSERT INTO ${BATCHES_TABLE} (
            batch_id,
            user_id,
            detection_mode,
            platform,
            status,
            total,
            clean_count,
            duplicate_count,
            failed_count,
            invalid_count,
            created_at,
            updated_at
          ) VALUES (?, ?, ?, ?, 'running', ?, 0, 0, 0, 0, ?, ?)
        `).run(batchId, userId, detectionMode, platform ?? null, candidates.length, createdAt, createdAt);

        for (const item of candidates) {
          db.prepare(`
            UPDATE ${CURRENT_ITEMS_TABLE}
            SET status = 'running', error = NULL, updated_at = ?
            WHERE user_id = ? AND id = ?
          `).run(createdAt, userId, item.id);

          db.prepare(`
            INSERT INTO ${BATCH_ITEMS_TABLE} (
              id,
              batch_id,
              user_id,
              current_item_id,
              source_index,
              raw_input,
              input_kind,
              platform,
              platform_key,
              normalized_value,
              status,
              match_count,
              matches_json,
              created_at,
              updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'running', 0, '[]', ?, ?)
          `).run(
            item.id,
            batchId,
            userId,
            item.id,
            item.sourceIndex,
            item.rawInput,
            item.inputKind,
            item.platform ?? null,
            item.platform ?? '',
            item.normalizedValue,
            createdAt,
            createdAt
          );
        }
      });

      try {
        const response = await options.duplicateFanRuntime.checkBatch({
          batchId,
          detectionMode,
          platform,
          sourceMode: 'manual',
          currentAccountId: trimString(args.currentAccountId) || undefined,
          currentInstanceId: trimString(args.currentInstanceId) || undefined,
          currentConversationId: trimString(args.currentConversationId) || undefined,
          items: candidates.map(buildBatchInputItem)
        });
        withImmediateTransaction(db, () => updateBatchAndItemsAfterResponse({
          db,
          userId,
          batchId,
          items: candidates,
          results: response.results
        }));
      } catch (error) {
        const failedAt = nowIso();
        const message = error instanceof Error ? error.message : 'duplicate_fan_batch_failed';
        withImmediateTransaction(db, () => {
          db.prepare(`
            UPDATE ${CURRENT_ITEMS_TABLE}
            SET status = 'failed', error = ?, updated_at = ?, last_checked_at = ?
            WHERE user_id = ? AND id IN (${candidates.map(() => '?').join(',')})
          `).run(message, failedAt, failedAt, userId, ...candidates.map((item) => item.id));
          db.prepare(`
            UPDATE ${BATCH_ITEMS_TABLE}
            SET status = 'failed', error = ?, updated_at = ?, checked_at = ?
            WHERE user_id = ? AND batch_id = ?
          `).run(message, failedAt, failedAt, userId, batchId);
          db.prepare(`
            UPDATE ${BATCHES_TABLE}
            SET status = 'failed', failed_count = ?, updated_at = ?, completed_at = ?
            WHERE user_id = ? AND batch_id = ?
          `).run(candidates.length, failedAt, failedAt, userId, batchId);
        });
      }
      return readSnapshot(db, userId);
    },

    async getBatchDetail(args) {
      const userId = getActiveUserId();
      const db = getDatabase(userId);
      const batch = db.prepare(`SELECT * FROM ${BATCHES_TABLE} WHERE user_id = ? AND batch_id = ?`)
        .get(userId, trimString(args.batchId)) as BatchRow | undefined;
      if (!batch) {
        return null;
      }
      const items = db.prepare(`SELECT * FROM ${BATCH_ITEMS_TABLE} WHERE user_id = ? AND batch_id = ? ORDER BY source_index ASC, created_at ASC`)
        .all(userId, batch.batch_id) as unknown as BatchItemRow[];
      return {
        ...mapBatch(batch),
        items: items.map(mapItem)
      };
    },

    async deleteBatch(args) {
      const userId = getActiveUserId();
      const db = getDatabase(userId);
      db.prepare(`DELETE FROM ${BATCHES_TABLE} WHERE user_id = ? AND batch_id = ?`).run(userId, trimString(args.batchId));
      return readSnapshot(db, userId);
    },

    async restoreBatch(args) {
      const userId = getActiveUserId();
      const db = getDatabase(userId);
      const batchId = trimString(args.batchId);
      const rows = db.prepare(`SELECT * FROM ${BATCH_ITEMS_TABLE} WHERE user_id = ? AND batch_id = ? ORDER BY source_index ASC, created_at ASC`)
        .all(userId, batchId) as unknown as BatchItemRow[];
      withImmediateTransaction(db, () => {
        if (args.mode === 'replace') {
          db.prepare(`DELETE FROM ${CURRENT_ITEMS_TABLE} WHERE user_id = ?`).run(userId);
        }
        for (const row of rows) {
          upsertCurrentItem(db, userId, {
            inputItemId: row.id,
            sourceIndex: row.source_index,
            rawInput: row.raw_input,
            inputKind: normalizeInputKind(row.input_kind),
            platform: normalizePlatform(row.platform),
            normalizedValue: row.normalized_value
          });
        }
      });
      return readSnapshot(db, userId);
    }
  };
}
