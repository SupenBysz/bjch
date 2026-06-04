import { app, type Session } from 'electron';
import { Buffer } from 'node:buffer';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  ContactProfileAccountV1,
  ContactProfileDetailV1,
  ContactProfileListItemV1
} from '@kt4/contracts';
import type { AssetClient, AssetServiceAuthContext } from '@kt4/communication';
import type { AuthRuntime } from './auth-runtime';

const AVATAR_MEDIA_SCHEME = 'kt4-media';
const AVATAR_MEDIA_HOST = 'avatar';
const AVATAR_CACHE_RELATIVE_ROOT = path.join('cache', 'avatar');
const AVATAR_CACHE_VERSION = 1;
const AVATAR_FETCH_TIMEOUT_MS = 15_000;
const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
const LIST_CACHE_CONCURRENCY = 6;
const AVATAR_CACHE_MAX_AGE_MS: Record<AvatarCacheStorageKind, number> = {
  'by-asset': 30 * 24 * 60 * 60 * 1000,
  'by-url': 7 * 24 * 60 * 60 * 1000
};

type AvatarCacheStorageKind = 'by-asset' | 'by-url';

interface AvatarCacheRuntimeOptions {
  assetClient: AssetClient;
  authRuntime: AuthRuntime;
}

interface AvatarDescriptor {
  cacheScope: string;
  storageKind: AvatarCacheStorageKind;
  sourceKey: string;
  avatarAssetId?: string;
  avatarUrl?: string;
}

interface CachedAvatarMeta {
  version: number;
  storageKind: AvatarCacheStorageKind;
  sourceKey: string;
  avatarAssetId?: string;
  sourceUrl?: string;
  contentType: string;
  byteLength: number;
  cachedAt: string;
}

interface DownloadedAvatar {
  body: Uint8Array;
  contentType: string;
  sourceUrl: string;
}

export interface AvatarCacheRuntime {
  registerProtocol(targetSession: Session): Promise<void>;
  resolveAvatarUrl(args: { avatarAssetId?: string | null; avatarUrl?: string | null }): Promise<string | undefined>;
  pruneCurrentScope(): Promise<void>;
  resolveContactProfileAccount(account: ContactProfileAccountV1): Promise<ContactProfileAccountV1>;
  resolveContactProfileListItems(
    items: ContactProfileListItemV1[],
    options?: { start?: number; limit?: number }
  ): Promise<ContactProfileListItemV1[]>;
  resolveContactProfileDetail(detail: ContactProfileDetailV1): Promise<ContactProfileDetailV1>;
  getRelativeRoot(): string;
}

function normalizeNonEmpty(value?: string | null) {
  const normalized = value?.trim();
  if (!normalized) {
    return '';
  }

  const placeholder = normalized.toLowerCase();
  if (placeholder === 'true' || placeholder === 'false' || placeholder === 'null' || placeholder === 'undefined') {
    return '';
  }

  return normalized;
}

function buildCorrelationId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

function hashValue(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

function buildAvatarDescriptor(cacheScope: string, avatarAssetId?: string | null, avatarUrl?: string | null): AvatarDescriptor | null {
  const normalizedAssetId = normalizeNonEmpty(avatarAssetId);
  const normalizedAvatarUrl = normalizeNonEmpty(avatarUrl);

  if (normalizedAssetId) {
    return {
      cacheScope,
      storageKind: 'by-asset',
      sourceKey: normalizedAssetId,
      avatarAssetId: normalizedAssetId,
      avatarUrl: normalizedAvatarUrl || undefined
    };
  }

  if (normalizedAvatarUrl) {
    return {
      cacheScope,
      storageKind: 'by-url',
      sourceKey: hashValue(normalizedAvatarUrl),
      avatarUrl: normalizedAvatarUrl
    };
  }

  return null;
}

function resolveEntryDirectory(cacheRoot: string, descriptor: AvatarDescriptor) {
  return path.join(
    cacheRoot,
    descriptor.cacheScope,
    descriptor.storageKind,
    descriptor.sourceKey.slice(0, 2),
    descriptor.sourceKey
  );
}

function resolveDataPath(cacheRoot: string, descriptor: AvatarDescriptor) {
  return path.join(resolveEntryDirectory(cacheRoot, descriptor), 'avatar.bin');
}

function resolveMetaPath(cacheRoot: string, descriptor: AvatarDescriptor) {
  return path.join(resolveEntryDirectory(cacheRoot, descriptor), 'meta.json');
}

function buildMediaUrl(descriptor: AvatarDescriptor) {
  return `${AVATAR_MEDIA_SCHEME}://${AVATAR_MEDIA_HOST}/${descriptor.cacheScope}/${descriptor.storageKind}/${descriptor.sourceKey.slice(0, 2)}/${descriptor.sourceKey}`;
}

function parseMediaUrl(requestUrl: string): AvatarDescriptor | null {
  try {
    const target = new URL(requestUrl);
    if (
      target.protocol.replace(/:$/, '') !== AVATAR_MEDIA_SCHEME ||
      target.hostname !== AVATAR_MEDIA_HOST
    ) {
      return null;
    }

    const [cacheScope, storageKind, prefix, sourceKey] = target.pathname.split('/').filter(Boolean);
    if (!cacheScope || !storageKind || !prefix || !sourceKey) {
      return null;
    }
    if ((storageKind !== 'by-asset' && storageKind !== 'by-url') || prefix !== sourceKey.slice(0, 2)) {
      return null;
    }

    return {
      cacheScope,
      storageKind,
      sourceKey
    };
  } catch {
    return null;
  }
}

async function fileExists(filePath: string) {
  try {
    const result = await stat(filePath);
    return result.isFile();
  } catch {
    return false;
  }
}

function normalizeContentType(contentType: string | null | undefined, sourceUrl: string) {
  const normalized = `${contentType ?? ''}`.split(';')[0].trim().toLowerCase();
  if (normalized.startsWith('image/')) {
    return normalized;
  }

  try {
    const pathname = new URL(sourceUrl).pathname.toLowerCase();
    if (pathname.endsWith('.png')) {
      return 'image/png';
    }
    if (pathname.endsWith('.jpg') || pathname.endsWith('.jpeg')) {
      return 'image/jpeg';
    }
    if (pathname.endsWith('.webp')) {
      return 'image/webp';
    }
    if (pathname.endsWith('.gif')) {
      return 'image/gif';
    }
    if (pathname.endsWith('.svg')) {
      return 'image/svg+xml';
    }
  } catch {
    return 'application/octet-stream';
  }

  return 'application/octet-stream';
}

async function mapWithConcurrency<TInput, TOutput>(
  items: TInput[],
  limit: number,
  worker: (item: TInput, index: number) => Promise<TOutput>
) {
  if (items.length === 0) {
    return [] as TOutput[];
  }

  const results = new Array<TOutput>(items.length);
  let cursor = 0;

  async function runWorker() {
    while (true) {
      const index = cursor;
      cursor += 1;
      if (index >= items.length) {
        return;
      }
      results[index] = await worker(items[index], index);
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => runWorker()));
  return results;
}

export function createAvatarCacheRuntime(options: AvatarCacheRuntimeOptions): AvatarCacheRuntime {
  const cacheRoot = path.join(app.getPath('userData'), AVATAR_CACHE_RELATIVE_ROOT);
  const inflight = new Map<string, Promise<void>>();
  const cleanupInflight = new Map<string, Promise<void>>();
  let protocolRegistered = false;

  async function ensureCacheRoot() {
    await mkdir(cacheRoot, { recursive: true });
  }

  function buildAuthContext(): AssetServiceAuthContext | null {
    const authSnapshot = options.authRuntime.snapshot();
    const accessToken = options.authRuntime.getAccessToken();

    if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
      return null;
    }

    return {
      accessToken,
      deviceId: authSnapshot.deviceId,
      userId: authSnapshot.userId,
      username: authSnapshot.username,
      tenantId: authSnapshot.userId
    };
  }

  function buildCacheScope() {
    const authSnapshot = options.authRuntime.snapshot();
    const normalizedUserId = normalizeNonEmpty(authSnapshot.userId);
    return normalizedUserId ? hashValue(normalizedUserId).slice(0, 16) : '';
  }

  function decodeDataImageAvatar(sourceUrl: string): DownloadedAvatar | null {
    const match = sourceUrl.match(/^data:(image\/[a-z0-9.+-]+)(;base64)?,(.*)$/i);
    if (!match) {
      return null;
    }

    const contentType = match[1];
    const encoded = match[3] ?? '';
    const buffer = match[2]
      ? Buffer.from(encoded, 'base64')
      : Buffer.from(decodeURIComponent(encoded), 'utf8');
    if (buffer.byteLength === 0) {
      throw new Error('avatar_empty');
    }
    if (buffer.byteLength > AVATAR_MAX_BYTES) {
      throw new Error('avatar_too_large');
    }

    return {
      body: new Uint8Array(buffer),
      contentType,
      sourceUrl
    };
  }

  async function fetchAvatarBinary(sourceUrl: string): Promise<DownloadedAvatar> {
    const dataAvatar = decodeDataImageAvatar(sourceUrl);
    if (dataAvatar) {
      return dataAvatar;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), AVATAR_FETCH_TIMEOUT_MS);

    try {
      const response = await fetch(sourceUrl, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal
      });
      if (!response.ok) {
        throw new Error(`avatar_fetch_failed_${response.status}`);
      }

      const declaredLength = Number.parseInt(response.headers.get('content-length') ?? '', 10);
      if (Number.isFinite(declaredLength) && declaredLength > AVATAR_MAX_BYTES) {
        throw new Error('avatar_too_large');
      }

      const body = new Uint8Array(await response.arrayBuffer());
      if (body.byteLength === 0) {
        throw new Error('avatar_empty');
      }
      if (body.byteLength > AVATAR_MAX_BYTES) {
        throw new Error('avatar_too_large');
      }

      return {
        body,
        contentType: normalizeContentType(response.headers.get('content-type'), sourceUrl),
        sourceUrl
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  async function fetchFromAssetService(assetId: string, auth: AssetServiceAuthContext): Promise<DownloadedAvatar> {
    const downloadUrl = await options.assetClient.createDownloadUrl(
      assetId,
      undefined,
      auth,
      buildCorrelationId('asset-avatar-download-url')
    );
    return fetchAvatarBinary(downloadUrl.url);
  }

  async function downloadAvatar(descriptor: AvatarDescriptor): Promise<DownloadedAvatar> {
    const auth = buildAuthContext();
    if (descriptor.avatarAssetId && auth) {
      try {
        return await fetchFromAssetService(descriptor.avatarAssetId, auth);
      } catch (error) {
        if (!descriptor.avatarUrl) {
          throw error;
        }
        console.warn('[avatar-cache] asset download-url failed, fallback to avatarUrl', {
          assetId: descriptor.avatarAssetId,
          error: error instanceof Error ? error.message : String(error)
        });
      }
    }

    if (!descriptor.avatarUrl) {
      throw new Error('avatar_source_unavailable');
    }
    return fetchAvatarBinary(descriptor.avatarUrl);
  }

  async function loadMeta(descriptor: AvatarDescriptor): Promise<CachedAvatarMeta | null> {
    try {
      const raw = await readFile(resolveMetaPath(cacheRoot, descriptor), 'utf8');
      return JSON.parse(raw) as CachedAvatarMeta;
    } catch {
      return null;
    }
  }

  async function hasLocalCache(descriptor: AvatarDescriptor) {
    return (await fileExists(resolveDataPath(cacheRoot, descriptor))) && (await fileExists(resolveMetaPath(cacheRoot, descriptor)));
  }

  async function writeLocalCache(descriptor: AvatarDescriptor, downloaded: DownloadedAvatar) {
    const entryDir = resolveEntryDirectory(cacheRoot, descriptor);
    const dataPath = resolveDataPath(cacheRoot, descriptor);
    const metaPath = resolveMetaPath(cacheRoot, descriptor);
    const meta: CachedAvatarMeta = {
      version: AVATAR_CACHE_VERSION,
      storageKind: descriptor.storageKind,
      sourceKey: descriptor.sourceKey,
      avatarAssetId: descriptor.avatarAssetId,
      sourceUrl: descriptor.avatarUrl ?? downloaded.sourceUrl,
      contentType: downloaded.contentType,
      byteLength: downloaded.body.byteLength,
      cachedAt: new Date().toISOString()
    };
    const tempId = randomUUID();
    const tempDataPath = path.join(entryDir, `avatar.${tempId}.tmp`);
    const tempMetaPath = path.join(entryDir, `meta.${tempId}.tmp`);

    await mkdir(entryDir, { recursive: true });

    try {
      await writeFile(tempDataPath, downloaded.body);
      await writeFile(tempMetaPath, JSON.stringify(meta, null, 2), 'utf8');
      await rm(dataPath, { force: true });
      await rm(metaPath, { force: true });
      await rename(tempDataPath, dataPath);
      await rename(tempMetaPath, metaPath);
    } catch (error) {
      await rm(tempDataPath, { force: true }).catch(() => undefined);
      await rm(tempMetaPath, { force: true }).catch(() => undefined);
      throw error;
    }
  }

  async function ensureCached(descriptor: AvatarDescriptor) {
    if (await hasLocalCache(descriptor)) {
      return;
    }

    const inflightKey = `${descriptor.storageKind}:${descriptor.sourceKey}`;
    const existing = inflight.get(inflightKey);
    if (existing) {
      await existing;
      return;
    }

    const task = (async () => {
      await ensureCacheRoot();
      const downloaded = await downloadAvatar(descriptor);
      await writeLocalCache(descriptor, downloaded);
    })();

    inflight.set(inflightKey, task);
    try {
      await task;
    } finally {
      inflight.delete(inflightKey);
    }
  }

  function parseCachedAtTime(value?: string) {
    const timestamp = Date.parse(value ?? '');
    return Number.isFinite(timestamp) ? timestamp : 0;
  }

  async function cleanupEntry(entryDir: string, storageKind: AvatarCacheStorageKind) {
    const entries = await readdir(entryDir, { withFileTypes: true }).catch(() => []);
    for (const entry of entries) {
      if (entry.isFile() && entry.name.endsWith('.tmp')) {
        await rm(path.join(entryDir, entry.name), { force: true }).catch(() => undefined);
      }
    }

    const dataPath = path.join(entryDir, 'avatar.bin');
    const metaPath = path.join(entryDir, 'meta.json');
    const [hasData, rawMeta] = await Promise.all([
      fileExists(dataPath),
      readFile(metaPath, 'utf8').catch(() => null)
    ]);

    if (!hasData || !rawMeta) {
      await rm(entryDir, { recursive: true, force: true }).catch(() => undefined);
      return;
    }

    let meta: CachedAvatarMeta | null = null;
    try {
      meta = JSON.parse(rawMeta) as CachedAvatarMeta;
    } catch {
      meta = null;
    }

    const maxAgeMs = AVATAR_CACHE_MAX_AGE_MS[storageKind];
    const cachedAtTime = parseCachedAtTime(meta?.cachedAt);
    if (!meta || !cachedAtTime || Date.now() - cachedAtTime > maxAgeMs) {
      await rm(entryDir, { recursive: true, force: true }).catch(() => undefined);
    }
  }

  async function pruneScope(cacheScope: string) {
    if (!cacheScope) {
      return;
    }

    for (const storageKind of ['by-asset', 'by-url'] as const) {
      const storageRoot = path.join(cacheRoot, cacheScope, storageKind);
      const prefixes = await readdir(storageRoot, { withFileTypes: true }).catch(() => []);

      for (const prefixEntry of prefixes) {
        if (!prefixEntry.isDirectory()) {
          continue;
        }

        const prefixPath = path.join(storageRoot, prefixEntry.name);
        const sourceEntries = await readdir(prefixPath, { withFileTypes: true }).catch(() => []);

        for (const sourceEntry of sourceEntries) {
          const entryPath = path.join(prefixPath, sourceEntry.name);
          if (sourceEntry.isDirectory()) {
            await cleanupEntry(entryPath, storageKind);
            continue;
          }
          if (sourceEntry.isFile() && sourceEntry.name.endsWith('.tmp')) {
            await rm(entryPath, { force: true }).catch(() => undefined);
          }
        }
      }
    }
  }

  function scheduleScopeCleanup(cacheScope: string) {
    if (!cacheScope || cleanupInflight.has(cacheScope)) {
      return;
    }

    const task = pruneScope(cacheScope)
      .catch((error) => {
        console.warn('[avatar-cache] prune scope failed', {
          cacheScope,
          error: error instanceof Error ? error.message : String(error)
        });
      })
      .finally(() => {
        cleanupInflight.delete(cacheScope);
      });

    cleanupInflight.set(cacheScope, task);
  }

  async function resolveAvatarReference(avatarAssetId?: string | null, avatarUrl?: string | null) {
    const normalizedAvatarUrl = normalizeNonEmpty(avatarUrl);
    if (
      normalizedAvatarUrl.startsWith(`${AVATAR_MEDIA_SCHEME}://${AVATAR_MEDIA_HOST}/`)
    ) {
      return normalizedAvatarUrl;
    }
    const cacheScope = buildCacheScope();
    if (!cacheScope) {
      return normalizedAvatarUrl || undefined;
    }
    scheduleScopeCleanup(cacheScope);
    const descriptor = buildAvatarDescriptor(cacheScope, avatarAssetId, avatarUrl);
    if (!descriptor) {
      return normalizedAvatarUrl || undefined;
    }

    try {
      await ensureCached(descriptor);
      if (await hasLocalCache(descriptor)) {
        return buildMediaUrl(descriptor);
      }
    } catch (error) {
      console.warn('[avatar-cache] cache avatar failed', {
        storageKind: descriptor.storageKind,
        sourceKey: descriptor.sourceKey,
        assetId: descriptor.avatarAssetId,
        error: error instanceof Error ? error.message : String(error)
      });
    }

    return normalizedAvatarUrl || undefined;
  }

  async function resolveProtocolResponse(requestUrl: string) {
    const descriptor = parseMediaUrl(requestUrl);
    if (!descriptor) {
      return new Response('not_found', { status: 404 });
    }

    const [meta, body] = await Promise.all([
      loadMeta(descriptor),
      readFile(resolveDataPath(cacheRoot, descriptor)).catch(() => null)
    ]);
    if (!meta || !body) {
      return new Response('not_found', { status: 404 });
    }

    return new Response(body, {
      status: 200,
      headers: {
        'Content-Type': meta.contentType || 'application/octet-stream',
        'Cache-Control': 'public, max-age=31536000, immutable'
      }
    });
  }

  return {
    async registerProtocol(targetSession) {
      if (protocolRegistered) {
        return;
      }

      protocolRegistered = true;
      await targetSession.protocol.handle(AVATAR_MEDIA_SCHEME, async (request) => resolveProtocolResponse(request.url));
    },
    async resolveAvatarUrl(args) {
      return resolveAvatarReference(args.avatarAssetId, args.avatarUrl);
    },
    async pruneCurrentScope() {
      const cacheScope = buildCacheScope();
      await pruneScope(cacheScope);
    },
    async resolveContactProfileAccount(account) {
      const nextAvatarUrl = await resolveAvatarReference(account.avatarAssetId, account.avatarUrl);
      if (nextAvatarUrl === account.avatarUrl) {
        return account;
      }
      return {
        ...account,
        avatarUrl: nextAvatarUrl
      };
    },
    async resolveContactProfileListItems(items, options) {
      const start = Math.max(0, Math.min(items.length, Math.floor(options?.start ?? 0)));
      const limit = Math.max(0, Math.min(items.length - start, Math.floor(options?.limit ?? items.length)));
      if (limit === 0) {
        return items;
      }
      const targetItems = items.slice(start, start + limit);
      const hydratedItems = await mapWithConcurrency(targetItems, LIST_CACHE_CONCURRENCY, async (item) => {
        const nextAvatarUrl = await resolveAvatarReference(item.avatarAssetId, item.avatarUrl);
        if (nextAvatarUrl === item.avatarUrl) {
          return item;
        }
        return {
          ...item,
          avatarUrl: nextAvatarUrl
        };
      });
      let changed = false;
      for (let index = 0; index < hydratedItems.length; index += 1) {
        if (hydratedItems[index] !== targetItems[index]) {
          changed = true;
          break;
        }
      }
      if (!changed) {
        return items;
      }
      return [...items.slice(0, start), ...hydratedItems, ...items.slice(start + limit)];
    },
    async resolveContactProfileDetail(detail) {
      const nextAvatarUrl = await resolveAvatarReference(detail.contact.avatarAssetId, detail.contact.avatarUrl);
      if (nextAvatarUrl === detail.contact.avatarUrl) {
        return detail;
      }
      return {
        ...detail,
        contact: {
          ...detail.contact,
          avatarUrl: nextAvatarUrl
        }
      };
    },
    getRelativeRoot() {
      return AVATAR_CACHE_RELATIVE_ROOT;
    }
  };
}
