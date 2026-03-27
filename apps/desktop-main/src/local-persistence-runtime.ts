import { app } from 'electron';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import type {
  DesktopLocalPersistenceSnapshotV1,
  DesktopPlatformInstanceStatusV1,
  DesktopPlatformInstanceV1,
  DesktopWorkspacePreferenceSnapshotV1
} from '@kt3/contracts';

const STORAGE_VERSION = 1;
const REGISTRY_RELATIVE_PATH = path.join('state', 'desktop-registry.sqlite');
const PARTITION_PATTERN = 'persist:kt3.<userId>.<platform>.<instanceId>';
const DEFAULT_RESTORE_ORDER: DesktopLocalPersistenceSnapshotV1['restoreOrder'] = [
  'auth',
  'registry',
  'workspace-preference'
];

interface LocalPersistenceRuntimeOptions {
  defaultSecondaryNavMode?: 'fixed' | 'floating';
}

interface RestoreArgs {
  userId?: string;
}

interface SetWorkspacePreferenceArgs {
  userId?: string;
  secondaryNavMode: DesktopWorkspacePreferenceSnapshotV1['secondaryNavMode'];
}

interface CreatePlatformInstanceArgs {
  userId: string;
  platform: string;
  displayName?: string;
  status?: DesktopPlatformInstanceStatusV1;
}

interface PlatformInstanceRow {
  instance_id: string;
  user_id: string;
  platform: string;
  display_name: string;
  partition_key: string;
  status: DesktopPlatformInstanceStatusV1;
  sort_order: number;
  created_at: string;
  updated_at: string;
  last_opened_at?: string | null;
  archived_at?: string | null;
}

export interface LocalPersistenceRuntime {
  snapshot(): DesktopLocalPersistenceSnapshotV1;
  restore(args?: RestoreArgs): Promise<DesktopLocalPersistenceSnapshotV1>;
  clear(): Promise<DesktopLocalPersistenceSnapshotV1>;
  resolvePartitionKey(userId: string, platform: string, instanceId: string): string;
  setWorkspacePreference(args: SetWorkspacePreferenceArgs): Promise<DesktopLocalPersistenceSnapshotV1>;
  createPlatformInstance(args: CreatePlatformInstanceArgs): Promise<DesktopPlatformInstanceV1>;
}

function normalizeSegment(value: string): string {
  return `${value}`.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'unknown';
}

export function buildPlatformPartitionKey(userId: string, platform: string, instanceId: string): string {
  return `persist:kt3.${normalizeSegment(userId)}.${normalizeSegment(platform)}.${normalizeSegment(instanceId)}`;
}

function createInitialSnapshot(options: LocalPersistenceRuntimeOptions): DesktopLocalPersistenceSnapshotV1 {
  return {
    status: 'idle',
    registryBackend: 'sqlite',
    storageVersion: STORAGE_VERSION,
    registryRelativePath: REGISTRY_RELATIVE_PATH,
    partitionPattern: PARTITION_PATTERN,
    restoreOrder: [...DEFAULT_RESTORE_ORDER],
    instanceCount: 0,
    activeInstanceCount: 0,
    workspacePreference: {
      secondaryNavMode: options.defaultSecondaryNavMode ?? 'fixed'
    },
    instances: []
  };
}

function mapPlatformInstance(row: PlatformInstanceRow): DesktopPlatformInstanceV1 {
  return {
    instanceId: row.instance_id,
    userId: row.user_id,
    platform: row.platform,
    displayName: row.display_name,
    partitionKey: row.partition_key,
    status: row.status,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastOpenedAt: row.last_opened_at ?? undefined,
    archivedAt: row.archived_at ?? null
  };
}

function isActiveInstance(status: DesktopPlatformInstanceStatusV1) {
  return status !== 'archived';
}

export function createLocalPersistenceRuntime(options: LocalPersistenceRuntimeOptions = {}): LocalPersistenceRuntime {
  const registryPath = path.join(app.getPath('userData'), REGISTRY_RELATIVE_PATH);
  const defaultSecondaryNavMode = options.defaultSecondaryNavMode ?? 'fixed';
  let snapshot = createInitialSnapshot(options);
  let database: DatabaseSync | null = null;

  async function ensureStorageRoot() {
    await mkdir(path.dirname(registryPath), { recursive: true });
  }

  function getDatabase() {
    if (database) {
      return database;
    }

    database = new DatabaseSync(registryPath);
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

      CREATE TABLE IF NOT EXISTS workspace_preference (
        user_id TEXT PRIMARY KEY,
        secondary_nav_mode TEXT NOT NULL,
        last_platform TEXT,
        last_instance_id TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS platform_instance (
        instance_id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        platform TEXT NOT NULL,
        display_name TEXT NOT NULL,
        partition_key TEXT NOT NULL UNIQUE,
        status TEXT NOT NULL,
        sort_order INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        last_opened_at TEXT,
        archived_at TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_platform_instance_user_sort
      ON platform_instance (user_id, sort_order, created_at);

      CREATE INDEX IF NOT EXISTS idx_platform_instance_user_platform
      ON platform_instance (user_id, platform);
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

  function loadWorkspacePreference(
    db: DatabaseSync,
    userId?: string
  ): DesktopWorkspacePreferenceSnapshotV1 {
    if (!userId) {
      return { secondaryNavMode: defaultSecondaryNavMode };
    }

    const row = db
      .prepare(`
        SELECT secondary_nav_mode
        FROM workspace_preference
        WHERE user_id = ?
      `)
      .get(userId) as { secondary_nav_mode?: string } | undefined;

    return {
      secondaryNavMode: row?.secondary_nav_mode === 'floating' ? 'floating' : defaultSecondaryNavMode
    };
  }

  function loadPlatformInstances(db: DatabaseSync, userId?: string): DesktopPlatformInstanceV1[] {
    if (!userId) {
      return [];
    }

    const rows = db
      .prepare(`
        SELECT
          instance_id,
          user_id,
          platform,
          display_name,
          partition_key,
          status,
          sort_order,
          created_at,
          updated_at,
          last_opened_at,
          archived_at
        FROM platform_instance
        WHERE user_id = ?
        ORDER BY sort_order ASC, created_at ASC
      `)
      .all(userId) as unknown as PlatformInstanceRow[];

    return rows.map(mapPlatformInstance);
  }

  function refreshSnapshot(userId?: string) {
    const db = getDatabase();
    ensureSchema(db);
    const workspacePreference = loadWorkspacePreference(db, userId);
    const instances = loadPlatformInstances(db, userId);

    snapshot = {
      ...snapshot,
      status: 'ready',
      currentUserId: userId,
      storageVersion: STORAGE_VERSION,
      registryRelativePath: REGISTRY_RELATIVE_PATH,
      partitionPattern: PARTITION_PATTERN,
      restoreOrder: [...DEFAULT_RESTORE_ORDER],
      workspacePreference,
      instances,
      instanceCount: instances.length,
      activeInstanceCount: instances.filter((instance) => isActiveInstance(instance.status)).length,
      lastRestoreAt: new Date().toISOString(),
      lastError: undefined
    };

    return snapshot;
  }

  return {
    snapshot() {
      return snapshot;
    },
    async restore(args = {}) {
      try {
        await ensureStorageRoot();
        return refreshSnapshot(args.userId);
      } catch (error) {
        snapshot = {
          ...snapshot,
          status: 'failed',
          currentUserId: args.userId,
          lastRestoreAt: new Date().toISOString(),
          lastError: error instanceof Error ? error.message : 'local_persistence_restore_failed'
        };
        return snapshot;
      }
    },
    async clear() {
      snapshot = {
        ...createInitialSnapshot(options),
        status: 'ready',
        lastRestoreAt: new Date().toISOString()
      };
      return snapshot;
    },
    resolvePartitionKey(userId, platform, instanceId) {
      return buildPlatformPartitionKey(userId, platform, instanceId);
    },
    async setWorkspacePreference(args) {
      try {
        await ensureStorageRoot();
        const db = getDatabase();
        ensureSchema(db);

        if (args.userId) {
          const now = new Date().toISOString();
          db.prepare(`
            INSERT INTO workspace_preference (user_id, secondary_nav_mode, updated_at)
            VALUES (?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
              secondary_nav_mode = excluded.secondary_nav_mode,
              updated_at = excluded.updated_at
          `).run(args.userId, args.secondaryNavMode, now);
        }

        return refreshSnapshot(args.userId ?? snapshot.currentUserId);
      } catch (error) {
        snapshot = {
          ...snapshot,
          status: 'failed',
          lastRestoreAt: new Date().toISOString(),
          lastError: error instanceof Error ? error.message : 'local_persistence_workspace_preference_failed'
        };
        return snapshot;
      }
    },
    async createPlatformInstance(args) {
      await ensureStorageRoot();
      const db = getDatabase();
      ensureSchema(db);

      const instanceId = randomUUID();
      const now = new Date().toISOString();
      const nextSortOrderRow = db
        .prepare(`
          SELECT COALESCE(MAX(sort_order), 0) + 1 AS next_sort_order
          FROM platform_instance
          WHERE user_id = ?
        `)
        .get(args.userId) as { next_sort_order: number };
      const sortOrder = nextSortOrderRow?.next_sort_order ?? 1;
      const platform = normalizeSegment(args.platform);
      const displayName = args.displayName?.trim() || `${args.platform} 实例 ${sortOrder}`;
      const status = args.status ?? 'initialized';
      const partitionKey = buildPlatformPartitionKey(args.userId, platform, instanceId);

      db.prepare(`
        INSERT INTO platform_instance (
          instance_id,
          user_id,
          platform,
          display_name,
          partition_key,
          status,
          sort_order,
          created_at,
          updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        instanceId,
        args.userId,
        platform,
        displayName,
        partitionKey,
        status,
        sortOrder,
        now,
        now
      );

      refreshSnapshot(args.userId);

      return {
        instanceId,
        userId: args.userId,
        platform,
        displayName,
        partitionKey,
        status,
        sortOrder,
        createdAt: now,
        updatedAt: now,
        archivedAt: null
      };
    }
  };
}
