import { app } from 'electron';
import { createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import type {
  DesktopValidContactPlatformV1,
  DesktopValidContactRuntimeContactEventTypeV1,
  DesktopValidContactRuntimeContactSyncRecordV1,
  DesktopValidContactRuntimePlatformAccountSnapshotRequestV1
} from '@kt4/contracts';
import type { AuthRuntime } from './auth-runtime';
import type { DuplicateFanRuntime } from './duplicate-fan-runtime';

const OUTBOX_STATE_ROOT = path.join('state', 'valid-contact-runtime-sync');
const OUTBOX_TABLE = 'valid_contact_runtime_contact_sync_outbox';
const MAX_OUTBOX_ROWS = 1000;
const MAX_DRAIN_BATCH_SIZE = 8;

export interface ValidContactRuntimeContactSyncOutboxInput {
  eventId: string;
  eventType: DesktopValidContactRuntimeContactEventTypeV1;
  platform: DesktopValidContactPlatformV1;
  accountSnapshot: DesktopValidContactRuntimePlatformAccountSnapshotRequestV1;
  contacts: DesktopValidContactRuntimeContactSyncRecordV1[];
}

interface ValidContactRuntimeContactSyncOutboxRuntimeOptions {
  authRuntime: AuthRuntime;
  duplicateFanRuntime: DuplicateFanRuntime;
}

interface OutboxRow {
  event_id: string;
  user_id: string;
  platform: DesktopValidContactPlatformV1;
  status: string;
  payload_json: string;
  payload_hash: string;
  attempt_count: number;
}

export interface ValidContactRuntimeContactSyncOutboxRuntime {
  enqueue(input: ValidContactRuntimeContactSyncOutboxInput): Promise<void>;
  flushSoon(): void;
  flushNow(): Promise<void>;
}

function normalizeSegment(value: string): string {
  return `${value}`.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'unknown';
}

function nowIso() {
  return new Date().toISOString();
}

function payloadHash(payloadJson: string) {
  return createHash('sha256').update(payloadJson).digest('hex');
}

function serializePayload(input: ValidContactRuntimeContactSyncOutboxInput) {
  const contacts = input.contacts
    .filter((contact) => contact && typeof contact.contactUid === 'string' && contact.contactUid.trim())
    .slice(0, 100)
    .map((contact) => ({
      eventType: contact.eventType ?? input.eventType,
      contactUid: contact.contactUid.trim(),
      contactId: contact.contactId,
      username: contact.username,
      kind: contact.kind,
      phone: contact.phone,
      displayName: contact.displayName,
      remarkName: contact.remarkName,
      avatarUrl: contact.avatarUrl,
      isDeleted: contact.isDeleted === true,
      payloadHash: contact.payloadHash,
      institutionId: contact.institutionId,
      teamId: contact.teamId,
      memberId: contact.memberId,
      firstSeenAt: contact.firstSeenAt,
      occurredAt: contact.occurredAt,
      lastSeenAt: contact.lastSeenAt || nowIso(),
      timeSource: contact.timeSource ?? 'client_observed'
    }));
  if (!input.eventId || !contacts.length) {
    return null;
  }
  return {
    eventId: input.eventId,
    eventType: input.eventType,
    platform: input.platform,
    accountSnapshot: {
      ...input.accountSnapshot,
      platform: input.platform,
      capturedAt: input.accountSnapshot.capturedAt || nowIso()
    },
    contacts
  };
}

function parsePayload(value: string): ValidContactRuntimeContactSyncOutboxInput | null {
  try {
    const parsed = JSON.parse(value) as ValidContactRuntimeContactSyncOutboxInput;
    if (
      !parsed ||
      (parsed.platform !== 'whatsapp' && parsed.platform !== 'telegram') ||
      !parsed.eventId ||
      !Array.isArray(parsed.contacts)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function backoffMs(attemptCount: number) {
  return Math.min(5 * 60_000, Math.max(5_000, 5_000 * Math.pow(2, Math.min(5, attemptCount))));
}

export function createValidContactRuntimeContactSyncOutbox(
  options: ValidContactRuntimeContactSyncOutboxRuntimeOptions
): ValidContactRuntimeContactSyncOutboxRuntime {
  let database: DatabaseSync | null = null;
  let databaseUserId: string | null = null;
  let flushTimer: NodeJS.Timeout | null = null;
  let flushing = false;
  let flushAgain = false;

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
    const stateRoot = path.join(app.getPath('userData'), OUTBOX_STATE_ROOT);
    mkdirSync(stateRoot, { recursive: true });
    const databasePath = path.join(stateRoot, `valid-contact-sync.${normalizeSegment(userId)}.sqlite`);
    database = new DatabaseSync(databasePath);
    databaseUserId = userId;
    database.exec('PRAGMA journal_mode = WAL;');
    database.exec(`
      CREATE TABLE IF NOT EXISTS ${OUTBOX_TABLE} (
        event_id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        platform TEXT NOT NULL,
        event_type TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        payload_hash TEXT NOT NULL,
        status TEXT NOT NULL,
        attempt_count INTEGER NOT NULL DEFAULT 0,
        next_retry_at TEXT NOT NULL,
        last_error TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_valid_contact_sync_outbox_due
      ON ${OUTBOX_TABLE} (user_id, status, next_retry_at, created_at);
    `);
    const now = nowIso();
    database.prepare(`
      UPDATE ${OUTBOX_TABLE}
      SET status = 'failed', next_retry_at = ?, updated_at = ?
      WHERE user_id = ? AND status = 'syncing'
    `).run(now, now, userId);
    return database;
  }

  function prune(db: DatabaseSync, userId: string) {
    const row = db.prepare(`SELECT COUNT(*) AS count FROM ${OUTBOX_TABLE} WHERE user_id = ?`).get(userId) as
      | { count?: number }
      | undefined;
    const overflow = Math.max(0, Number(row?.count ?? 0) - MAX_OUTBOX_ROWS);
    if (overflow <= 0) {
      return;
    }
    db.prepare(`
      DELETE FROM ${OUTBOX_TABLE}
      WHERE event_id IN (
        SELECT event_id FROM ${OUTBOX_TABLE}
        WHERE user_id = ?
        ORDER BY created_at ASC
        LIMIT ?
      )
    `).run(userId, overflow);
  }

  async function processRow(db: DatabaseSync, row: OutboxRow) {
    const payload = parsePayload(row.payload_json);
    if (!payload) {
      db.prepare(`DELETE FROM ${OUTBOX_TABLE} WHERE event_id = ?`).run(row.event_id);
      return;
    }
    const account = await options.duplicateFanRuntime.upsertCurrentPlatformAccount(payload.accountSnapshot);
    await options.duplicateFanRuntime.syncValidContactRuntimeContactEvents({
      eventId: payload.eventId,
      eventType: payload.eventType,
      platform: payload.platform,
      platformAccountId: account.platformAccountId,
      contacts: payload.contacts
    });
    db.prepare(`DELETE FROM ${OUTBOX_TABLE} WHERE event_id = ?`).run(row.event_id);
  }

  async function flush() {
    if (flushing) {
      flushAgain = true;
      return;
    }
    flushing = true;
    let drainedFullBatch = false;
    try {
      const userId = getActiveUserId();
      const db = getDatabase(userId);
      const now = nowIso();
      const rows = db.prepare(`
        SELECT event_id, user_id, platform, status, payload_json, payload_hash, attempt_count
        FROM ${OUTBOX_TABLE}
        WHERE user_id = ?
          AND status IN ('pending', 'failed')
          AND next_retry_at <= ?
        ORDER BY
          CASE status WHEN 'pending' THEN 0 ELSE 1 END ASC,
          platform ASC,
          created_at ASC
        LIMIT ?
      `).all(userId, now, MAX_DRAIN_BATCH_SIZE) as unknown as OutboxRow[];
      drainedFullBatch = rows.length >= MAX_DRAIN_BATCH_SIZE;
      for (const row of rows) {
        db.prepare(`UPDATE ${OUTBOX_TABLE} SET status = 'syncing', updated_at = ? WHERE event_id = ?`).run(nowIso(), row.event_id);
        try {
          await processRow(db, row);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          const authError = /auth_required|auth/i.test(message);
          const attempts = authError ? row.attempt_count : row.attempt_count + 1;
          const nextRetryAt = new Date(Date.now() + (authError ? 60_000 : backoffMs(attempts))).toISOString();
          db.prepare(`
            UPDATE ${OUTBOX_TABLE}
            SET status = 'failed', attempt_count = ?, next_retry_at = ?, last_error = ?, updated_at = ?
            WHERE event_id = ?
          `).run(attempts, nextRetryAt, message.slice(0, 500), nowIso(), row.event_id);
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!/auth_required/i.test(message)) {
        console.warn('[valid-contact-sync] outbox flush skipped', { error: message });
      }
    } finally {
      flushing = false;
      if (flushAgain || drainedFullBatch) {
        flushAgain = false;
        flushSoon();
      }
    }
  }

  function flushSoon() {
    if (flushing) {
      flushAgain = true;
      return;
    }
    if (flushTimer) {
      return;
    }
    flushTimer = setTimeout(() => {
      flushTimer = null;
      void flush();
    }, 250);
    flushTimer.unref?.();
  }

  return {
    async enqueue(input) {
      const payload = serializePayload(input);
      if (!payload) {
        return;
      }
      const userId = getActiveUserId();
      const db = getDatabase(userId);
      const payloadJson = JSON.stringify(payload);
      const hash = payloadHash(payloadJson);
      const existing = db.prepare(`SELECT payload_hash FROM ${OUTBOX_TABLE} WHERE event_id = ?`).get(payload.eventId) as
        | { payload_hash?: string }
        | undefined;
      if (existing?.payload_hash === hash) {
        flushSoon();
        return;
      }
      const now = nowIso();
      db.prepare(`
        INSERT INTO ${OUTBOX_TABLE} (
          event_id, user_id, platform, event_type, payload_json, payload_hash,
          status, attempt_count, next_retry_at, last_error, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'pending', 0, ?, NULL, ?, ?)
        ON CONFLICT(event_id) DO UPDATE SET
          payload_json = excluded.payload_json,
          payload_hash = excluded.payload_hash,
          status = 'pending',
          attempt_count = 0,
          next_retry_at = excluded.next_retry_at,
          last_error = NULL,
          updated_at = excluded.updated_at
      `).run(payload.eventId, userId, payload.platform, payload.eventType, payloadJson, hash, now, now, now);
      prune(db, userId);
      flushSoon();
    },
    flushSoon,
    flushNow: flush
  };
}
