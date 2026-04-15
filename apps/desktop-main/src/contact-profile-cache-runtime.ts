import { app } from 'electron';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  ContactProfileDetailV1,
  ContactProfileListItemV1
} from '@kt4/contracts';
import type { AuthRuntime } from './auth-runtime';

const STORAGE_VERSION = 1;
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
  remark_name?: string | null;
  normalized_remark_name?: string | null;
  avatar_url?: string | null;
  avatar_asset_id?: string | null;
  tags_json: string;
  sync_status: string;
  profile_core_json?: string | null;
  profile_extensions_json?: string | null;
  field_schema_id?: string | null;
  last_legacy_sync_at?: string | null;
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

function safeParseTags(raw: string) {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === 'string') : [];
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
    remarkName: row.remark_name ?? undefined,
    tags: safeParseTags(row.tags_json),
    syncStatus: row.sync_status
  };
}

function mapDetail(row: ContactProfileCacheRow): ContactProfileDetailV1 | null {
  if (!row.has_detail) {
    return null;
  }

  return {
    contact: mapListItem(row),
    profileCore: safeParseObject(row.profile_core_json),
    profileExtensions: safeParseObject(row.profile_extensions_json),
    fieldSchemaId: row.field_schema_id ?? undefined,
    lastLegacySyncAt: row.last_legacy_sync_at ?? undefined
  };
}

function scoreCachedMatch(row: ContactProfileCacheRow, request: ContactProfileCachedMatchRequest) {
  const normalizedTitle = normalizeSearchText(request.title);
  const normalizedPeerId = normalizeText(request.peerId);
  const normalizedConversationId = normalizeText(request.conversationId);
  const targetUid = normalizeText(row.target_uid);
  const displayName = normalizeSearchText(row.display_name);
  const remarkName = normalizeSearchText(row.remark_name);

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
  if (normalizedTitle && remarkName === normalizedTitle) {
    score += 55;
  }
  if (normalizedTitle && (displayName.includes(normalizedTitle) || remarkName.includes(normalizedTitle))) {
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

      CREATE TABLE IF NOT EXISTS contact_profile_entry (
        user_id TEXT NOT NULL,
        account_id TEXT NOT NULL,
        contact_id TEXT NOT NULL,
        target_uid TEXT NOT NULL,
        display_name TEXT NOT NULL,
        normalized_display_name TEXT NOT NULL,
        remark_name TEXT,
        normalized_remark_name TEXT,
        avatar_url TEXT,
        avatar_asset_id TEXT,
        tags_json TEXT NOT NULL,
        sync_status TEXT NOT NULL,
        profile_core_json TEXT,
        profile_extensions_json TEXT,
        field_schema_id TEXT,
        last_legacy_sync_at TEXT,
        has_detail INTEGER NOT NULL DEFAULT 0,
        cached_at TEXT NOT NULL,
        PRIMARY KEY (user_id, account_id, contact_id)
      );

      CREATE INDEX IF NOT EXISTS idx_contact_profile_entry_uid
      ON contact_profile_entry (user_id, account_id, target_uid);

      CREATE INDEX IF NOT EXISTS idx_contact_profile_entry_display
      ON contact_profile_entry (user_id, account_id, normalized_display_name);

      CREATE INDEX IF NOT EXISTS idx_contact_profile_entry_remark
      ON contact_profile_entry (user_id, account_id, normalized_remark_name);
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
          remark_name,
          normalized_remark_name,
          avatar_url,
          avatar_asset_id,
          tags_json,
          sync_status,
          cached_at,
          has_detail
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
        ON CONFLICT(user_id, account_id, contact_id) DO UPDATE SET
          target_uid = excluded.target_uid,
          display_name = excluded.display_name,
          normalized_display_name = excluded.normalized_display_name,
          remark_name = excluded.remark_name,
          normalized_remark_name = excluded.normalized_remark_name,
          avatar_url = excluded.avatar_url,
          avatar_asset_id = excluded.avatar_asset_id,
          tags_json = excluded.tags_json,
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
            normalizeText(item.remarkName) || null,
            normalizeSearchText(item.remarkName) || null,
            normalizeText(item.avatarUrl) || null,
            normalizeText(item.avatarAssetId) || null,
            JSON.stringify(item.tags ?? []),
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
          remark_name,
          normalized_remark_name,
          avatar_url,
          avatar_asset_id,
          tags_json,
          sync_status,
          profile_core_json,
          profile_extensions_json,
          field_schema_id,
          last_legacy_sync_at,
          has_detail,
          cached_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
        ON CONFLICT(user_id, account_id, contact_id) DO UPDATE SET
          target_uid = excluded.target_uid,
          display_name = excluded.display_name,
          normalized_display_name = excluded.normalized_display_name,
          remark_name = excluded.remark_name,
          normalized_remark_name = excluded.normalized_remark_name,
          avatar_url = excluded.avatar_url,
          avatar_asset_id = excluded.avatar_asset_id,
          tags_json = excluded.tags_json,
          sync_status = excluded.sync_status,
          profile_core_json = excluded.profile_core_json,
          profile_extensions_json = excluded.profile_extensions_json,
          field_schema_id = excluded.field_schema_id,
          last_legacy_sync_at = excluded.last_legacy_sync_at,
          has_detail = 1,
          cached_at = excluded.cached_at
      `).run(
        userId,
        normalizedAccountId,
        detail.contact.id,
        normalizeText(detail.contact.targetUid),
        normalizeText(detail.contact.displayName),
        normalizeSearchText(detail.contact.displayName),
        normalizeText(detail.contact.remarkName) || null,
        normalizeSearchText(detail.contact.remarkName) || null,
        normalizeText(detail.contact.avatarUrl) || null,
        normalizeText(detail.contact.avatarAssetId) || null,
        JSON.stringify(detail.contact.tags ?? []),
        normalizeText(detail.contact.syncStatus),
        JSON.stringify(detail.profileCore ?? {}),
        JSON.stringify(detail.profileExtensions ?? {}),
        normalizeText(detail.fieldSchemaId) || null,
        normalizeText(detail.lastLegacySyncAt) || null,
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
          remark_name,
          normalized_remark_name,
          avatar_url,
          avatar_asset_id,
          tags_json,
          sync_status,
          profile_core_json,
          profile_extensions_json,
          field_schema_id,
          last_legacy_sync_at,
          has_detail,
          cached_at
        FROM contact_profile_entry
        WHERE user_id = ?
          AND account_id = ?
          AND (
            (? <> '' AND target_uid = ?)
            OR (? <> '' AND target_uid = ?)
            OR (? <> '' AND normalized_display_name = ?)
            OR (? <> '' AND normalized_remark_name = ?)
            OR (? <> '' AND instr(normalized_display_name, ?) > 0)
            OR (? <> '' AND instr(normalized_remark_name, ?) > 0)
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
        normalizedTitle,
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

      if (!bestRow || bestScore <= 0) {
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
