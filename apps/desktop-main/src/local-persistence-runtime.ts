import { app } from 'electron';
import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import type { DesktopLocalPersistenceSnapshotV1 } from '@kt3/contracts';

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

export interface LocalPersistenceRuntime {
  snapshot(): DesktopLocalPersistenceSnapshotV1;
  restore(args?: RestoreArgs): Promise<DesktopLocalPersistenceSnapshotV1>;
  clear(): Promise<DesktopLocalPersistenceSnapshotV1>;
  resolvePartitionKey(userId: string, platform: string, instanceId: string): string;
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

export function createLocalPersistenceRuntime(options: LocalPersistenceRuntimeOptions = {}): LocalPersistenceRuntime {
  let snapshot = createInitialSnapshot(options);

  async function ensureStorageRoot() {
    const storageRoot = path.join(app.getPath('userData'), 'state');
    await mkdir(storageRoot, { recursive: true });
  }

  return {
    snapshot() {
      return snapshot;
    },
    async restore(args = {}) {
      try {
        await ensureStorageRoot();
        snapshot = {
          ...snapshot,
          status: 'ready',
          currentUserId: args.userId,
          lastRestoreAt: new Date().toISOString(),
          lastError: undefined
        };
      } catch (error) {
        snapshot = {
          ...snapshot,
          status: 'failed',
          currentUserId: args.userId,
          lastRestoreAt: new Date().toISOString(),
          lastError: error instanceof Error ? error.message : 'local_persistence_restore_failed'
        };
      }

      return snapshot;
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
    }
  };
}
