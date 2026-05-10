import { app } from 'electron';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  ContactProfileDetailV1,
  ContactProfileListItemV1,
  ContactTagValueV1
} from '@kt4/contracts';
import type { AuthRuntime } from './auth-runtime';

const STORAGE_VERSION = 2;
const CACHE_RELATIVE_PATH = path.join('state', 'contact-profile-cache.sqlite');

interface ContactProfileCacheRuntimeOptions {
  authRuntime: AuthRuntime;
}

interface ContactProfileCacheRow {
  user_id: string;
  account_id: string;
  contact_id: string;
  target_uid: string;
  display_name: string;
  normalized_display_name: string;
  avatar_url?: string | null;
  avatar_asset_id?: string | null;
  profile_summary_json?: string | null;
  tag_summary_json?: string | null;
  sync_status: string;
  profile_data_json?: string | null;
  schema_version?: string | null;
  tag_schema_version?: string | null;
  tag_values_json?: string | null;
  has_detail: number;
  cached_at: string;
}

export interface ContactProfileCacheRuntime {
  cacheListItems(accountId: string, items: ContactProfileListItemV1[]): Promise<void>;
  cacheDetail(accountId: string, detail: ContactProfileDetailV1): Promise<void>;
  deleteContact(accountId: string, contactId: string): Promise<void>;
  findCachedMatch(args: ContactProfileCachedMatchRequest): Promise<ContactProfileCachedMatchResponse>;
}

export interface ContactProfileCachedMatchRequest {
  accountId: string;
  peerId?: string;
  conversationId?: string;
  title?: string;
  preferCachedDetail?: boolean;
}

export interface ContactProfileCachedMatchResponse {
  matched: ContactProfileListItemV1 | null;
  detail: ContactProfileDetailV1 | null;
  cachedAt?: string;
}

function normalizeText(value?: string | null) {
  return `${value ?? ''}`.trim();
}

function normalizeSearchText(value?: string | null) {
  return normalizeText(value).toLowerCase();
}

function safeParseObject(raw?: string | null) {
  if (!raw) {
    return {} as Record<string, unknown>;
  }
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function safeParseTagValues(raw?: string | null) {
  if (!raw) {
    return [] as ContactTagValueV1[];
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed.filter(Boolean) as ContactTagValueV1[]) : [];
  } catch {
    return [];
  }
}

function mapListItem(row: ContactProfileCacheRow): ContactProfileListItemV1 {
  return {
    id: row.contact_id,
    targetUid: row.target_uid,
    displayName: row.display_name,
    avatarUrl: row.avatar_url ?? undefined,
    avatarAssetId: row.avatar_asset_id ?? undefined,
    profileSummary: safeParseObject(row.profile_summary_json),
    tagSummary: safeParseTagValues(row.tag_summary_json),
    syncStatus: row.sync_status
  };
}

function mapDetail(row: ContactProfileCacheRow): ContactProfileDetailV1 | null {
  if (!row.has_detail) {
    return null;
  }
  return {
    contact: mapListItem(row),
    profileData: safeParseObject(row.profile_data_json),
    schemaVersion: row.schema_version ?? undefined,
    tagSchemaVersion: row.tag_schema_version ?? undefined,
    tagValues: safeParseTagValues(row.tag_values_json)
  };
}

function scoreCachedMatch(row: ContactProfileCacheRow, request: ContactProfileCachedMatchRequest) {
  const normalizedTitle = normalizeSearchText(request.title);
  const normalizedPeerId = normalizeText(request.peerId);
  const normalizedConversationId = normalizeText(request.conversationId);
  const targetUid = normalizeText(row.target_uid);
  const displayName = normalizeSearchText(row.display_name);

  let score = 0;
  if (normalizedPeerId && targetUid === normalizedPeerId) {
    score += 100;
  }
  if (normalizedConversationId && targetUid === normalizedConversationId) {
    score += 80;
  }
  if (normalizedTitle && displayName === normalizedTitle) {
    score += 60;
  }
  if (normalizedTitle && displayName.includes(normalizedTitle)) {
    score += 30;
  }
  return score;
}

export function createContactProfileCacheRuntime(
  options: ContactProfileCacheRuntimeOptions
): ContactProfileCacheRuntime {
  const cachePath = path.join(app.getPath('userData'), CACHE_RELATIVE_PATH);
  let database: DatabaseSync | null = null;

  async function ensureStorageRoot() {
    await mkdir(path.dirname(cachePath), { recursive: true });
  }

  function getDatabase() {
    if (database) {
      return database;
    }
    database = new DatabaseSync(cachePath);
    database.exec('PRAGMA journal_mode = WAL;');
    database.exec('PRAGMA foreign_keys = ON;');
    return database;
  }

  function ensureSchema(db: DatabaseSync) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS storage_meta (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        schema_version INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);

    const currentVersion = db
      .prepare('SELECT schema_version FROM storage_meta WHERE id = 1')
      .get() as { schema_version?: number } | undefined;
    if (!currentVersion || currentVersion.schema_version !== STORAGE_VERSION) {
      db.exec('DROP TABLE IF EXISTS contact_profile_entry;');
    }

    db.exec(`
      CREATE TABLE IF NOT EXISTS contact_profile_entry (
        user_id TEXT NOT NULL,
        account_id TEXT NOT NULL,
        contact_id TEXT NOT NULL,
        target_uid TEXT NOT NULL,
        display_name TEXT NOT NULL,
        normalized_display_name TEXT NOT NULL,
        avatar_url TEXT,
        avatar_asset_id TEXT,
        profile_summary_json TEXT,
        tag_summary_json TEXT,
        sync_status TEXT NOT NULL,
        profile_data_json TEXT,
        schema_version TEXT,
        tag_schema_version TEXT,
        tag_values_json TEXT,
        has_detail INTEGER NOT NULL DEFAULT 0,
        cached_at TEXT NOT NULL,
        PRIMARY KEY (user_id, account_id, contact_id)
      );

      CREATE INDEX IF NOT EXISTS idx_contact_profile_entry_uid
      ON contact_profile_entry (user_id, account_id, target_uid);

      CREATE INDEX IF NOT EXISTS idx_contact_profile_entry_display
      ON contact_profile_entry (user_id, account_id, normalized_display_name);
    `);

    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO storage_meta (id, schema_version, created_at, updated_at)
      VALUES (1, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        schema_version = excluded.schema_version,
        updated_at = excluded.updated_at
    `).run(STORAGE_VERSION, now, now);
  }

  async function prepareDatabase() {
    await ensureStorageRoot();
    const db = getDatabase();
    ensureSchema(db);
    return db;
  }

  function resolveCurrentUserId() {
    const authSnapshot = options.authRuntime.snapshot();
    if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
      return null;
    }
    return authSnapshot.userId;
  }

  return {
    async cacheListItems(accountId, items) {
      const userId = resolveCurrentUserId();
      const normalizedAccountId = normalizeText(accountId);
      if (!userId || !normalizedAccountId || items.length === 0) {
        return;
      }

      const db = await prepareDatabase();
      const statement = db.prepare(`
        INSERT INTO contact_profile_entry (
          user_id,
          account_id,
          contact_id,
          target_uid,
          display_name,
          normalized_display_name,
          avatar_url,
          avatar_asset_id,
          profile_summary_json,
          tag_summary_json,
          sync_status,
          cached_at,
          has_detail
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
        ON CONFLICT(user_id, account_id, contact_id) DO UPDATE SET
          target_uid = excluded.target_uid,
          display_name = excluded.display_name,
          normalized_display_name = excluded.normalized_display_name,
          avatar_url = excluded.avatar_url,
          avatar_asset_id = excluded.avatar_asset_id,
          profile_summary_json = excluded.profile_summary_json,
          tag_summary_json = excluded.tag_summary_json,
          sync_status = excluded.sync_status,
          cached_at = excluded.cached_at
      `);

      db.exec('BEGIN IMMEDIATE');
      try {
        const now = new Date().toISOString();
        for (const item of items) {
          statement.run(
            userId,
            normalizedAccountId,
            item.id,
            normalizeText(item.targetUid),
            normalizeText(item.displayName),
            normalizeSearchText(item.displayName),
            normalizeText(item.avatarUrl) || null,
            normalizeText(item.avatarAssetId) || null,
            JSON.stringify(item.profileSummary ?? {}),
            JSON.stringify(item.tagSummary ?? []),
            normalizeText(item.syncStatus),
            now
          );
        }
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    async cacheDetail(accountId, detail) {
      const userId = resolveCurrentUserId();
      const normalizedAccountId = normalizeText(accountId);
      if (!userId || !normalizedAccountId) {
        return;
      }

      const db = await prepareDatabase();
      const now = new Date().toISOString();
      db.prepare(`
        INSERT INTO contact_profile_entry (
          user_id,
          account_id,
          contact_id,
          target_uid,
          display_name,
          normalized_display_name,
          avatar_url,
          avatar_asset_id,
          profile_summary_json,
          tag_summary_json,
          sync_status,
          profile_data_json,
          schema_version,
          tag_schema_version,
          tag_values_json,
          has_detail,
          cached_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
        ON CONFLICT(user_id, account_id, contact_id) DO UPDATE SET
          target_uid = excluded.target_uid,
          display_name = excluded.display_name,
          normalized_display_name = excluded.normalized_display_name,
          avatar_url = excluded.avatar_url,
          avatar_asset_id = excluded.avatar_asset_id,
          profile_summary_json = excluded.profile_summary_json,
          tag_summary_json = excluded.tag_summary_json,
          sync_status = excluded.sync_status,
          profile_data_json = excluded.profile_data_json,
          schema_version = excluded.schema_version,
          tag_schema_version = excluded.tag_schema_version,
          tag_values_json = excluded.tag_values_json,
          has_detail = 1,
          cached_at = excluded.cached_at
      `).run(
        userId,
        normalizedAccountId,
        detail.contact.id,
        normalizeText(detail.contact.targetUid),
        normalizeText(detail.contact.displayName),
        normalizeSearchText(detail.contact.displayName),
        normalizeText(detail.contact.avatarUrl) || null,
        normalizeText(detail.contact.avatarAssetId) || null,
        JSON.stringify(detail.contact.profileSummary ?? {}),
        JSON.stringify(detail.contact.tagSummary ?? []),
        normalizeText(detail.contact.syncStatus),
        JSON.stringify(detail.profileData ?? {}),
        normalizeText(detail.schemaVersion) || null,
        normalizeText(detail.tagSchemaVersion) || null,
        JSON.stringify(detail.tagValues ?? []),
        now
      );
    },
    async deleteContact(accountId, contactId) {
      const userId = resolveCurrentUserId();
      const normalizedAccountId = normalizeText(accountId);
      const normalizedContactId = normalizeText(contactId);
      if (!userId || !normalizedAccountId || !normalizedContactId) {
        return;
      }

      const db = await prepareDatabase();
      db.prepare(`
        DELETE FROM contact_profile_entry
        WHERE user_id = ?
          AND account_id = ?
          AND contact_id = ?
      `).run(userId, normalizedAccountId, normalizedContactId);
    },
    async findCachedMatch(args) {
      const userId = resolveCurrentUserId();
      const normalizedAccountId = normalizeText(args.accountId);
      if (!userId || !normalizedAccountId) {
        return {
          matched: null,
          detail: null
        };
      }

      const normalizedPeerId = normalizeText(args.peerId);
      const normalizedConversationId = normalizeText(args.conversationId);
      const normalizedTitle = normalizeSearchText(args.title);
      if (!normalizedPeerId && !normalizedConversationId && !normalizedTitle) {
        return {
          matched: null,
          detail: null
        };
      }

      const db = await prepareDatabase();
      const rows = db.prepare(`
        SELECT
          user_id,
          account_id,
          contact_id,
          target_uid,
          display_name,
          normalized_display_name,
          avatar_url,
          avatar_asset_id,
          profile_summary_json,
          tag_summary_json,
          sync_status,
          profile_data_json,
          schema_version,
          tag_schema_version,
          tag_values_json,
          has_detail,
          cached_at
        FROM contact_profile_entry
        WHERE user_id = ?
          AND account_id = ?
          AND (
            (? <> '' AND target_uid = ?)
            OR (? <> '' AND target_uid = ?)
            OR (? <> '' AND normalized_display_name = ?)
            OR (? <> '' AND instr(normalized_display_name, ?) > 0)
          )
        ORDER BY cached_at DESC
        LIMIT 32
      `).all(
        userId,
        normalizedAccountId,
        normalizedPeerId,
        normalizedPeerId,
        normalizedConversationId,
        normalizedConversationId,
        normalizedTitle,
        normalizedTitle,
        normalizedTitle,
        normalizedTitle
      ) as unknown as ContactProfileCacheRow[];

      let bestRow: ContactProfileCacheRow | null = null;
      let bestScore = 0;
      for (const row of rows) {
        const score = scoreCachedMatch(row, args);
        if (score > bestScore) {
          bestRow = row;
          bestScore = score;
        }
      }

      if (!bestRow) {
        return {
          matched: null,
          detail: null
        };
      }

      return {
        matched: mapListItem(bestRow),
        detail: mapDetail(bestRow),
        cachedAt: bestRow.cached_at
      };
    }
  };
}
