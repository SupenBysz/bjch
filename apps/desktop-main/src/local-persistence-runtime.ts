import { app } from 'electron';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import type {
  DesktopLocalPersistenceSnapshotV1,
  DesktopWorkspaceSectionV1,
  DesktopPlatformInstanceStatusV1,
  DesktopPlatformInstanceV1,
  DesktopWorkspacePreferenceSnapshotV1,
  ComposerTranslationChannelV1
} from '@kt4/contracts';

const STORAGE_VERSION = 4;
const REGISTRY_RELATIVE_PATH = path.join('state', 'desktop-registry.sqlite');
const PARTITION_PATTERN = 'persist:kt4.<userId>.<platform>.<instanceId>';
const DEFAULT_SECONDARY_NAV_WIDTH = 150;
const MIN_SECONDARY_NAV_WIDTH = 150;
const MAX_SECONDARY_NAV_WIDTH = 320;
const DEFAULT_PLATFORM_ASIDE_WIDTH = 356;
const MIN_PLATFORM_ASIDE_WIDTH = 280;
const MAX_PLATFORM_ASIDE_WIDTH = 520;
const DEFAULT_WORKSPACE_ZOOM_FACTOR = 1;
const MIN_WORKSPACE_ZOOM_FACTOR = 0.6;
const MAX_WORKSPACE_ZOOM_FACTOR = 2;
const DEFAULT_RESTORE_ORDER: DesktopLocalPersistenceSnapshotV1['restoreOrder'] = [
  'auth',
  'registry',
  'workspace-preference'
];

interface LocalPersistenceRuntimeOptions {
  defaultSecondaryNavMode?: 'fixed' | 'floating';
  defaultSecondaryNavWidth?: number;
  defaultWorkspaceZoomFactor?: number;
}

interface RestoreArgs {
  userId?: string;
}

interface SetWorkspacePreferenceArgs {
  userId?: string;
  secondaryNavMode?: DesktopWorkspacePreferenceSnapshotV1['secondaryNavMode'];
  secondaryNavWidth?: number;
  platformAsideWidth?: number;
  zoomFactor?: number;
  defaultCustomerLanguage?: string | null;
  contactProfileSummaryVisibilityOverrides?: Record<string, boolean> | null;
  composerTranslationChannel?: ComposerTranslationChannelV1 | null;
  mainWindowAlwaysOnTop?: boolean;
  lastSection?: DesktopWorkspaceSectionV1 | null;
  lastPlatform?: string | null;
  lastInstanceId?: string | null;
}

interface ResolvePlatformInstanceArgs {
  userId: string;
  instanceId: string;
}

interface ActivatePlatformInstanceArgs {
  userId: string;
  platform: string;
  instanceId?: string | null;
}

interface CreatePlatformInstanceArgs {
  userId: string;
  platform: string;
  displayName?: string;
  navVisible?: boolean;
  remarkColor?: string | null;
  accountLanguage?: string | null;
  customerLanguage?: string | null;
  sourceUrl?: string | null;
  proxyMode?: string | null;
  userAgent?: string | null;
  timezone?: string | null;
  geoLocation?: string | null;
  status?: DesktopPlatformInstanceStatusV1;
}

interface UpdatePlatformInstanceArgs {
  userId: string;
  instanceId: string;
  displayName: string;
  status?: DesktopPlatformInstanceStatusV1;
  cachedAvatarUrl?: string | null;
  cachedDisplayName?: string | null;
  cachedUid?: string | null;
  remarkColor?: string | null;
  accountLanguage?: string | null;
  customerLanguage?: string | null;
  sourceUrl?: string | null;
  proxyMode?: string | null;
  userAgent?: string | null;
  timezone?: string | null;
  geoLocation?: string | null;
}

interface ArchivePlatformInstanceArgs {
  userId: string;
  instanceId: string;
}

interface SetPlatformInstanceNavVisibilityArgs {
  userId: string;
  instanceId: string;
  navVisible: boolean;
}

interface ReleasePlatformInstanceArgs {
  userId: string;
  instanceId: string;
}

interface PlatformInstanceRow {
  instance_id: string;
  user_id: string;
  platform: string;
  display_name: string;
  nav_visible?: number | null;
  remark_color?: string | null;
  account_language?: string | null;
  customer_language?: string | null;
  source_url?: string | null;
  proxy_mode?: string | null;
  user_agent?: string | null;
  timezone?: string | null;
  geo_location?: string | null;
  partition_key: string;
  status: DesktopPlatformInstanceStatusV1;
  cached_avatar_url?: string | null;
  cached_display_name?: string | null;
  cached_uid?: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
  last_opened_at?: string | null;
  last_auth_at?: string | null;
  last_offline_at?: string | null;
  archived_at?: string | null;
}

export interface LocalPersistenceRuntime {
  snapshot(): DesktopLocalPersistenceSnapshotV1;
  restore(args?: RestoreArgs): Promise<DesktopLocalPersistenceSnapshotV1>;
  clear(): Promise<DesktopLocalPersistenceSnapshotV1>;
  resolvePartitionKey(userId: string, platform: string, instanceId: string): string;
  setWorkspacePreference(args: SetWorkspacePreferenceArgs): Promise<DesktopLocalPersistenceSnapshotV1>;
  resolvePlatformInstance(args: ResolvePlatformInstanceArgs): DesktopPlatformInstanceV1 | null;
  activatePlatformInstance(args: ActivatePlatformInstanceArgs): Promise<DesktopLocalPersistenceSnapshotV1>;
  createPlatformInstance(args: CreatePlatformInstanceArgs): Promise<DesktopPlatformInstanceV1>;
  updatePlatformInstance(args: UpdatePlatformInstanceArgs): Promise<DesktopLocalPersistenceSnapshotV1>;
  setPlatformInstanceNavVisibility(args: SetPlatformInstanceNavVisibilityArgs): Promise<DesktopLocalPersistenceSnapshotV1>;
  releasePlatformInstance(args: ReleasePlatformInstanceArgs): Promise<DesktopLocalPersistenceSnapshotV1>;
  archivePlatformInstance(args: ArchivePlatformInstanceArgs): Promise<DesktopLocalPersistenceSnapshotV1>;
}

function normalizeSegment(value: string): string {
  return `${value}`.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'unknown';
}

export function buildPlatformPartitionKey(userId: string, platform: string, instanceId: string): string {
  return `persist:kt4.${normalizeSegment(userId)}.${normalizeSegment(platform)}.${normalizeSegment(instanceId)}`;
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
      secondaryNavMode: options.defaultSecondaryNavMode ?? 'fixed',
      secondaryNavWidth: clampSecondaryNavWidth(options.defaultSecondaryNavWidth ?? DEFAULT_SECONDARY_NAV_WIDTH),
      platformAsideWidth: DEFAULT_PLATFORM_ASIDE_WIDTH,
      zoomFactor: clampWorkspaceZoomFactor(options.defaultWorkspaceZoomFactor ?? DEFAULT_WORKSPACE_ZOOM_FACTOR),
      defaultCustomerLanguage: null,
      contactProfileSummaryVisibilityOverrides: {},
      composerTranslationChannel: 'local-provider',
      mainWindowAlwaysOnTop: false,
      lastSection: 'home'
    },
    instances: []
  };
}

function clampSecondaryNavWidth(value?: number | null) {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return DEFAULT_SECONDARY_NAV_WIDTH;
  }

  return Math.max(MIN_SECONDARY_NAV_WIDTH, Math.min(MAX_SECONDARY_NAV_WIDTH, Math.round(value)));
}

function clampPlatformAsideWidth(value?: number | null) {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return DEFAULT_PLATFORM_ASIDE_WIDTH;
  }

  return Math.max(MIN_PLATFORM_ASIDE_WIDTH, Math.min(MAX_PLATFORM_ASIDE_WIDTH, Math.round(value)));
}

function clampWorkspaceZoomFactor(value?: number | null) {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return DEFAULT_WORKSPACE_ZOOM_FACTOR;
  }

  return Math.max(
    MIN_WORKSPACE_ZOOM_FACTOR,
    Math.min(MAX_WORKSPACE_ZOOM_FACTOR, Math.round(value * 100) / 100)
  );
}

function normalizeWorkspacePreferenceLanguage(value?: string | null) {
  const normalized = `${value ?? ''}`.trim();
  return normalized || null;
}

function normalizeComposerTranslationChannel(value?: string | null): ComposerTranslationChannelV1 {
  return value === 'gpt-input-refine-translate' ? 'gpt-input-refine-translate' : 'local-provider';
}

function normalizeContactProfileSummaryVisibilityOverrides(value?: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }
  const normalized: Record<string, boolean> = {};
  for (const [key, visible] of Object.entries(value as Record<string, unknown>)) {
    const fieldKey = `${key}`.trim();
    if (!fieldKey) {
      continue;
    }
    normalized[fieldKey] = visible !== false;
  }
  return normalized;
}

function parseContactProfileSummaryVisibilityOverrides(value?: string | null) {
  if (!value) {
    return {};
  }
  try {
    return normalizeContactProfileSummaryVisibilityOverrides(JSON.parse(value));
  } catch {
    return {};
  }
}

function mapPlatformInstance(row: PlatformInstanceRow): DesktopPlatformInstanceV1 {
  return {
    instanceId: row.instance_id,
    userId: row.user_id,
    platform: row.platform,
    displayName: row.display_name,
    navVisible: Boolean(row.nav_visible),
    remarkColor: row.remark_color ?? null,
    accountLanguage: row.account_language ?? null,
    customerLanguage: row.customer_language ?? null,
    sourceUrl: row.source_url ?? null,
    proxyMode: row.proxy_mode ?? null,
    userAgent: row.user_agent ?? null,
    timezone: row.timezone ?? null,
    geoLocation: row.geo_location ?? null,
    partitionKey: row.partition_key,
    status: row.status,
    cachedAvatarUrl: row.cached_avatar_url ?? null,
    cachedDisplayName: row.cached_display_name ?? null,
    cachedUid: row.cached_uid ?? null,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastOpenedAt: row.last_opened_at ?? undefined,
    lastAuthAt: row.last_auth_at ?? null,
    lastOfflineAt: row.last_offline_at ?? null,
    archivedAt: row.archived_at ?? null
  };
}

function isActiveInstance(status: DesktopPlatformInstanceStatusV1) {
  return status !== 'archived';
}

export function createLocalPersistenceRuntime(options: LocalPersistenceRuntimeOptions = {}): LocalPersistenceRuntime {
  const registryPath = path.join(app.getPath('userData'), REGISTRY_RELATIVE_PATH);
  const defaultSecondaryNavMode = options.defaultSecondaryNavMode ?? 'fixed';
  const defaultSecondaryNavWidth = clampSecondaryNavWidth(options.defaultSecondaryNavWidth ?? DEFAULT_SECONDARY_NAV_WIDTH);
  const defaultWorkspaceZoomFactor = clampWorkspaceZoomFactor(options.defaultWorkspaceZoomFactor ?? DEFAULT_WORKSPACE_ZOOM_FACTOR);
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
        secondary_nav_width INTEGER NOT NULL DEFAULT 150,
        platform_aside_width INTEGER NOT NULL DEFAULT 356,
        zoom_factor REAL NOT NULL DEFAULT 1,
        default_customer_language TEXT,
        contact_profile_summary_visibility_overrides TEXT,
        composer_translation_channel TEXT,
        main_window_always_on_top INTEGER NOT NULL DEFAULT 0,
        last_section TEXT,
        last_platform TEXT,
        last_instance_id TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS platform_instance (
        instance_id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        platform TEXT NOT NULL,
        display_name TEXT NOT NULL,
        nav_visible INTEGER NOT NULL DEFAULT 0,
        remark_color TEXT,
        account_language TEXT,
        customer_language TEXT,
        source_url TEXT,
        proxy_mode TEXT,
        user_agent TEXT,
        timezone TEXT,
        geo_location TEXT,
        partition_key TEXT NOT NULL UNIQUE,
        status TEXT NOT NULL,
        cached_avatar_url TEXT,
        cached_display_name TEXT,
        cached_uid TEXT,
        sort_order INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        last_opened_at TEXT,
        last_auth_at TEXT,
        last_offline_at TEXT,
        archived_at TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_platform_instance_user_sort
      ON platform_instance (user_id, sort_order, created_at);

      CREATE INDEX IF NOT EXISTS idx_platform_instance_user_platform
      ON platform_instance (user_id, platform);
    `);

    const workspacePreferenceColumns = new Set(
      (
        db.prepare(`
          SELECT name
          FROM pragma_table_info('workspace_preference')
        `).all() as Array<{ name: string }>
      ).map((column) => column.name)
    );
    if (!workspacePreferenceColumns.has('secondary_nav_width')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN secondary_nav_width INTEGER NOT NULL DEFAULT ${DEFAULT_SECONDARY_NAV_WIDTH}`);
    }
    if (!workspacePreferenceColumns.has('platform_aside_width')) {
      db.exec(
        `ALTER TABLE workspace_preference ADD COLUMN platform_aside_width INTEGER NOT NULL DEFAULT ${DEFAULT_PLATFORM_ASIDE_WIDTH}`
      );
    }
    if (!workspacePreferenceColumns.has('zoom_factor')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN zoom_factor REAL NOT NULL DEFAULT ${DEFAULT_WORKSPACE_ZOOM_FACTOR}`);
    }
    if (!workspacePreferenceColumns.has('default_customer_language')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN default_customer_language TEXT`);
    }
    if (!workspacePreferenceColumns.has('contact_profile_summary_visibility_overrides')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN contact_profile_summary_visibility_overrides TEXT`);
    }
    if (!workspacePreferenceColumns.has('composer_translation_channel')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN composer_translation_channel TEXT`);
    }
    if (!workspacePreferenceColumns.has('main_window_always_on_top')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN main_window_always_on_top INTEGER NOT NULL DEFAULT 0`);
    }
    if (!workspacePreferenceColumns.has('last_section')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN last_section TEXT`);
    }

    const platformInstanceColumns = new Set(
      (
        db.prepare(`
          SELECT name
          FROM pragma_table_info('platform_instance')
        `).all() as Array<{ name: string }>
      ).map((column) => column.name)
    );
    const requiredColumns: Array<[string, string]> = [
      ['nav_visible', 'INTEGER NOT NULL DEFAULT 0'],
      ['remark_color', 'TEXT'],
      ['account_language', 'TEXT'],
      ['customer_language', 'TEXT'],
      ['source_url', 'TEXT'],
      ['proxy_mode', 'TEXT'],
      ['user_agent', 'TEXT'],
      ['timezone', 'TEXT'],
      ['geo_location', 'TEXT'],
      ['cached_avatar_url', 'TEXT'],
      ['cached_display_name', 'TEXT'],
      ['cached_uid', 'TEXT'],
      ['last_auth_at', 'TEXT'],
      ['last_offline_at', 'TEXT']
    ];
    for (const [columnName, columnType] of requiredColumns) {
      if (!platformInstanceColumns.has(columnName)) {
        db.exec(`ALTER TABLE platform_instance ADD COLUMN ${columnName} ${columnType}`);
      }
    }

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
      return {
        secondaryNavMode: defaultSecondaryNavMode,
        secondaryNavWidth: defaultSecondaryNavWidth,
        platformAsideWidth: DEFAULT_PLATFORM_ASIDE_WIDTH,
        zoomFactor: defaultWorkspaceZoomFactor,
        defaultCustomerLanguage: null,
        contactProfileSummaryVisibilityOverrides: {},
        composerTranslationChannel: 'local-provider',
        mainWindowAlwaysOnTop: false,
        lastSection: 'home',
        lastPlatform: null,
        lastInstanceId: null
      };
    }

    const row = db
      .prepare(`
        SELECT
          secondary_nav_mode,
          secondary_nav_width,
          platform_aside_width,
          zoom_factor,
          default_customer_language,
          contact_profile_summary_visibility_overrides,
          composer_translation_channel,
          main_window_always_on_top,
          last_section,
          last_platform,
          last_instance_id
        FROM workspace_preference
        WHERE user_id = ?
      `)
      .get(userId) as
      | {
          secondary_nav_mode?: string;
          secondary_nav_width?: number | null;
          platform_aside_width?: number | null;
          zoom_factor?: number | null;
          default_customer_language?: string | null;
          contact_profile_summary_visibility_overrides?: string | null;
          composer_translation_channel?: string | null;
          main_window_always_on_top?: number | null;
          last_section?: string | null;
          last_platform?: string | null;
          last_instance_id?: string | null;
        }
      | undefined;

    return {
      secondaryNavMode: row?.secondary_nav_mode === 'floating' ? 'floating' : defaultSecondaryNavMode,
      secondaryNavWidth: clampSecondaryNavWidth(row?.secondary_nav_width ?? defaultSecondaryNavWidth),
      platformAsideWidth: clampPlatformAsideWidth(row?.platform_aside_width ?? DEFAULT_PLATFORM_ASIDE_WIDTH),
      zoomFactor: clampWorkspaceZoomFactor(row?.zoom_factor ?? defaultWorkspaceZoomFactor),
      defaultCustomerLanguage: normalizeWorkspacePreferenceLanguage(row?.default_customer_language),
      contactProfileSummaryVisibilityOverrides: parseContactProfileSummaryVisibilityOverrides(
        row?.contact_profile_summary_visibility_overrides
      ),
      composerTranslationChannel: normalizeComposerTranslationChannel(row?.composer_translation_channel),
      mainWindowAlwaysOnTop: Boolean(row?.main_window_always_on_top),
      lastSection:
        row?.last_section === 'platform' ||
        row?.last_section === 'user' ||
        row?.last_section === 'settings' ||
        row?.last_section === 'teams' ||
        row?.last_section === 'home'
          ? row.last_section
          : 'home',
      lastPlatform: row?.last_platform ?? null,
      lastInstanceId: row?.last_instance_id ?? null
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
          nav_visible,
          remark_color,
          account_language,
          customer_language,
          source_url,
          proxy_mode,
          user_agent,
          timezone,
          geo_location,
          partition_key,
          status,
          cached_avatar_url,
          cached_display_name,
          cached_uid,
          sort_order,
          created_at,
          updated_at,
          last_opened_at,
          last_auth_at,
          last_offline_at,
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
          const nextSecondaryNavMode = args.secondaryNavMode ?? snapshot.workspacePreference?.secondaryNavMode ?? defaultSecondaryNavMode;
          const nextSecondaryNavWidth = clampSecondaryNavWidth(args.secondaryNavWidth ?? snapshot.workspacePreference?.secondaryNavWidth ?? defaultSecondaryNavWidth);
          const nextPlatformAsideWidth = clampPlatformAsideWidth(
            args.platformAsideWidth ?? snapshot.workspacePreference?.platformAsideWidth ?? DEFAULT_PLATFORM_ASIDE_WIDTH
          );
          const nextZoomFactor = clampWorkspaceZoomFactor(
            args.zoomFactor ?? snapshot.workspacePreference?.zoomFactor ?? defaultWorkspaceZoomFactor
          );
          const nextDefaultCustomerLanguage = Object.prototype.hasOwnProperty.call(args, 'defaultCustomerLanguage')
            ? normalizeWorkspacePreferenceLanguage(args.defaultCustomerLanguage)
            : snapshot.workspacePreference?.defaultCustomerLanguage ?? null;
          const nextContactProfileSummaryVisibilityOverrides = Object.prototype.hasOwnProperty.call(
            args,
            'contactProfileSummaryVisibilityOverrides'
          )
            ? normalizeContactProfileSummaryVisibilityOverrides(args.contactProfileSummaryVisibilityOverrides)
            : snapshot.workspacePreference?.contactProfileSummaryVisibilityOverrides ?? {};
          const nextComposerTranslationChannel = Object.prototype.hasOwnProperty.call(args, 'composerTranslationChannel')
            ? normalizeComposerTranslationChannel(args.composerTranslationChannel)
            : snapshot.workspacePreference?.composerTranslationChannel ?? 'local-provider';
          const nextMainWindowAlwaysOnTop = Object.prototype.hasOwnProperty.call(args, 'mainWindowAlwaysOnTop')
            ? args.mainWindowAlwaysOnTop === true
            : snapshot.workspacePreference?.mainWindowAlwaysOnTop === true;
          db.prepare(`
            INSERT INTO workspace_preference (
              user_id,
              secondary_nav_mode,
              secondary_nav_width,
              platform_aside_width,
              zoom_factor,
              default_customer_language,
              contact_profile_summary_visibility_overrides,
              composer_translation_channel,
              main_window_always_on_top,
              last_section,
              last_platform,
              last_instance_id,
              updated_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
              secondary_nav_mode = excluded.secondary_nav_mode,
              secondary_nav_width = excluded.secondary_nav_width,
              platform_aside_width = excluded.platform_aside_width,
              zoom_factor = excluded.zoom_factor,
              default_customer_language = excluded.default_customer_language,
              contact_profile_summary_visibility_overrides = excluded.contact_profile_summary_visibility_overrides,
              composer_translation_channel = excluded.composer_translation_channel,
              main_window_always_on_top = excluded.main_window_always_on_top,
              last_section = excluded.last_section,
              last_platform = excluded.last_platform,
              last_instance_id = excluded.last_instance_id,
              updated_at = excluded.updated_at
          `).run(
            args.userId,
            nextSecondaryNavMode,
            nextSecondaryNavWidth,
            nextPlatformAsideWidth,
            nextZoomFactor,
            nextDefaultCustomerLanguage,
            JSON.stringify(nextContactProfileSummaryVisibilityOverrides),
            nextComposerTranslationChannel,
            nextMainWindowAlwaysOnTop ? 1 : 0,
            args.lastSection ?? snapshot.workspacePreference?.lastSection ?? 'home',
            args.lastPlatform ?? snapshot.workspacePreference?.lastPlatform ?? null,
            args.lastInstanceId ?? snapshot.workspacePreference?.lastInstanceId ?? null,
            now
          );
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
    resolvePlatformInstance(args) {
      const instances =
        snapshot.currentUserId === args.userId ? snapshot.instances : loadPlatformInstances(getDatabase(), args.userId);
      return instances.find((instance) => instance.instanceId === args.instanceId && !instance.archivedAt) ?? null;
    },
    async activatePlatformInstance(args) {
      await ensureStorageRoot();
      const db = getDatabase();
      ensureSchema(db);

      const now = new Date().toISOString();
      if (args.instanceId) {
        db.prepare(`
          UPDATE platform_instance
          SET last_opened_at = ?, updated_at = ?
          WHERE instance_id = ? AND user_id = ? AND archived_at IS NULL
        `).run(now, now, args.instanceId, args.userId);
      }

      db.prepare(`
        INSERT INTO workspace_preference (
          user_id,
          secondary_nav_mode,
          secondary_nav_width,
          platform_aside_width,
          zoom_factor,
          default_customer_language,
          contact_profile_summary_visibility_overrides,
          composer_translation_channel,
          main_window_always_on_top,
          last_section,
          last_platform,
          last_instance_id,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
          secondary_nav_mode = excluded.secondary_nav_mode,
          secondary_nav_width = excluded.secondary_nav_width,
          platform_aside_width = excluded.platform_aside_width,
          zoom_factor = excluded.zoom_factor,
          default_customer_language = excluded.default_customer_language,
          contact_profile_summary_visibility_overrides = excluded.contact_profile_summary_visibility_overrides,
          composer_translation_channel = excluded.composer_translation_channel,
          main_window_always_on_top = excluded.main_window_always_on_top,
          last_section = excluded.last_section,
          last_platform = excluded.last_platform,
          last_instance_id = excluded.last_instance_id,
          updated_at = excluded.updated_at
      `).run(
        args.userId,
        snapshot.workspacePreference?.secondaryNavMode ?? defaultSecondaryNavMode,
        snapshot.workspacePreference?.secondaryNavWidth ?? defaultSecondaryNavWidth,
        snapshot.workspacePreference?.platformAsideWidth ?? DEFAULT_PLATFORM_ASIDE_WIDTH,
        snapshot.workspacePreference?.zoomFactor ?? defaultWorkspaceZoomFactor,
        snapshot.workspacePreference?.defaultCustomerLanguage ?? null,
        JSON.stringify(snapshot.workspacePreference?.contactProfileSummaryVisibilityOverrides ?? {}),
        snapshot.workspacePreference?.composerTranslationChannel ?? 'local-provider',
        snapshot.workspacePreference?.mainWindowAlwaysOnTop === true ? 1 : 0,
        'platform',
        args.platform,
        args.instanceId ?? null,
        now
      );

      return refreshSnapshot(args.userId);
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
      const displayName = args.displayName?.trim() || `${args.platform} ${sortOrder}`;
      const status = args.status ?? 'initialized';
      const navVisible = args.navVisible ?? true;
      const partitionKey = buildPlatformPartitionKey(args.userId, platform, instanceId);

      db.prepare(`
        INSERT INTO platform_instance (
          instance_id,
          user_id,
          platform,
          display_name,
          nav_visible,
          remark_color,
          account_language,
          customer_language,
          source_url,
          proxy_mode,
          user_agent,
          timezone,
          geo_location,
          partition_key,
          status,
          sort_order,
          created_at,
          updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        instanceId,
        args.userId,
        platform,
        displayName,
        navVisible ? 1 : 0,
        args.remarkColor ?? null,
        args.accountLanguage ?? null,
        args.customerLanguage ?? null,
        args.sourceUrl ?? null,
        args.proxyMode ?? null,
        args.userAgent ?? null,
        args.timezone ?? null,
        args.geoLocation ?? null,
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
        navVisible,
        remarkColor: args.remarkColor ?? null,
        accountLanguage: args.accountLanguage ?? null,
        customerLanguage: args.customerLanguage ?? null,
        sourceUrl: args.sourceUrl ?? null,
        proxyMode: args.proxyMode ?? null,
        userAgent: args.userAgent ?? null,
        timezone: args.timezone ?? null,
        geoLocation: args.geoLocation ?? null,
        partitionKey,
        status,
        cachedAvatarUrl: null,
        cachedDisplayName: null,
        cachedUid: null,
        sortOrder,
        createdAt: now,
        updatedAt: now,
        lastAuthAt: null,
        lastOfflineAt: null,
        archivedAt: null
      };
    },
    async updatePlatformInstance(args) {
      await ensureStorageRoot();
      const db = getDatabase();
      ensureSchema(db);

      const currentRow = db
        .prepare(`
          SELECT cached_avatar_url, cached_display_name, cached_uid, status, last_auth_at, last_offline_at
          FROM platform_instance
          WHERE instance_id = ? AND user_id = ?
        `)
        .get(args.instanceId, args.userId) as
        | {
            cached_avatar_url?: string | null;
            cached_display_name?: string | null;
            cached_uid?: string | null;
            status?: DesktopPlatformInstanceStatusV1;
            last_auth_at?: string | null;
            last_offline_at?: string | null;
          }
        | undefined;
      const now = new Date().toISOString();
      const nextStatus = args.status ?? currentRow?.status ?? 'initialized';
      const nextLastAuthAt =
        nextStatus === 'authenticated'
          ? now
          : currentRow?.last_auth_at ?? null;
      const nextLastOfflineAt =
        nextStatus === 'initialized' || nextStatus === 'expired'
          ? now
          : currentRow?.last_offline_at ?? null;
      db.prepare(`
        UPDATE platform_instance
        SET
          display_name = ?,
          status = ?,
          cached_avatar_url = ?,
          cached_display_name = ?,
          cached_uid = ?,
          remark_color = ?,
          account_language = ?,
          customer_language = ?,
          source_url = ?,
          proxy_mode = ?,
          user_agent = ?,
          timezone = ?,
          geo_location = ?,
          last_auth_at = ?,
          last_offline_at = ?,
          updated_at = ?
        WHERE instance_id = ? AND user_id = ?
      `).run(
        args.displayName.trim(),
        nextStatus,
        args.cachedAvatarUrl === undefined ? currentRow?.cached_avatar_url ?? null : args.cachedAvatarUrl,
        args.cachedDisplayName === undefined ? currentRow?.cached_display_name ?? null : args.cachedDisplayName,
        args.cachedUid === undefined ? currentRow?.cached_uid ?? null : args.cachedUid,
        args.remarkColor ?? null,
        args.accountLanguage ?? null,
        args.customerLanguage ?? null,
        args.sourceUrl ?? null,
        args.proxyMode ?? null,
        args.userAgent ?? null,
        args.timezone ?? null,
        args.geoLocation ?? null,
        nextLastAuthAt,
        nextLastOfflineAt,
        now,
        args.instanceId,
        args.userId
      );

      return refreshSnapshot(args.userId);
    },
    async setPlatformInstanceNavVisibility(args) {
      await ensureStorageRoot();
      const db = getDatabase();
      ensureSchema(db);

      const now = new Date().toISOString();
      db.prepare(`
        UPDATE platform_instance
        SET nav_visible = ?, updated_at = ?
        WHERE instance_id = ? AND user_id = ? AND archived_at IS NULL
      `).run(args.navVisible ? 1 : 0, now, args.instanceId, args.userId);

      return refreshSnapshot(args.userId);
    },
    async releasePlatformInstance(args) {
      await ensureStorageRoot();
      const db = getDatabase();
      ensureSchema(db);

      const now = new Date().toISOString();
      db.prepare(`
        UPDATE platform_instance
        SET status = 'initialized',
            nav_visible = 0,
            last_offline_at = ?,
            updated_at = ?
        WHERE instance_id = ? AND user_id = ? AND archived_at IS NULL
      `).run(now, now, args.instanceId, args.userId);

      db.prepare(`
        UPDATE workspace_preference
        SET last_instance_id = NULL,
            updated_at = ?
        WHERE user_id = ? AND last_instance_id = ?
      `).run(now, args.userId, args.instanceId);

      return refreshSnapshot(args.userId);
    },
    async archivePlatformInstance(args) {
      await ensureStorageRoot();
      const db = getDatabase();
      ensureSchema(db);

      const now = new Date().toISOString();
      db.prepare(`
        UPDATE platform_instance
        SET status = 'archived', archived_at = ?, updated_at = ?
        WHERE instance_id = ? AND user_id = ?
      `).run(now, now, args.instanceId, args.userId);

      return refreshSnapshot(args.userId);
    }
  };
}
