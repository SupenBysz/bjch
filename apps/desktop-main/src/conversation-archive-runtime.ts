import { mkdir } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import type { ConversationEventV1 } from '@kt3/contracts';
import { conversationArchiveMigrations } from './conversation-archive-migrations';
import {
  buildConversationAssetStagingPath,
  buildConversationArchiveDatabasePath,
  buildConversationArchiveRelativePath,
  CONVERSATION_ARCHIVE_STORAGE_VERSION,
  resolveConversationArchiveStorageRootPath
} from './conversation-archive-schema';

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
}

export interface ConversationArchiveAppendResult {
  accepted: boolean;
}

export interface ConversationArchiveRuntimeOptions {
  userDataPath: string;
}

export interface ConversationArchiveRuntime {
  snapshot(): ConversationArchiveRuntimeSnapshot;
  init(): Promise<ConversationArchiveRuntimeSnapshot>;
  open(userId: string): Promise<ConversationArchiveRuntimeSnapshot>;
  ensureReady(userId?: string): Promise<ConversationArchiveRuntimeSnapshot>;
  append(event: ConversationEventV1): Promise<ConversationArchiveAppendResult>;
}

function normalizeUserId(userId: string) {
  const normalized = `${userId}`.trim();
  if (!normalized) {
    throw new Error('conversation_archive_user_required');
  }

  return normalized;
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
      lastError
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
    async append(_event) {
      return { accepted: false };
    }
  };
}
