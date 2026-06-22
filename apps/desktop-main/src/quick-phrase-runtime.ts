import type {
  CreateQuickPhraseCategoryRequestV1,
  CreateQuickPhraseRequestV1,
  DeleteQuickPhraseCategoryResponseV1,
  DeleteQuickPhraseResponseV1,
  QuickPhraseMediaUploadResultV1,
  QuickPhraseReplyTypeV1,
  QuickPhraseCapabilitySnapshotV1,
  QuickPhraseCapabilityStatusV1,
  QuickPhraseBatchDeleteRequestV1,
  QuickPhraseBatchDeleteResultV1,
  QuickPhraseCategoryListResponseV1,
  QuickPhraseCategoryV1,
  QuickPhraseExportResultV1,
  QuickPhraseImportPreviewFileRequestV1,
  QuickPhraseImportPreviewRequestV1,
  QuickPhraseImportPreviewV1,
  QuickPhraseListRequestV1,
  QuickPhraseListResponseV1,
  MoveQuickPhraseRequestV1,
  MoveQuickPhraseResponseV1,
  QuickPhraseV1,
  SetQuickPhrasePinnedRequestV1,
  SetQuickPhrasePinnedResponseV1,
  QuickPhraseTitleGenerateRequestV1,
  QuickPhraseTitleGenerateResultV1,
  ReorderQuickPhrasesRequestV1,
  ReorderQuickPhrasesResponseV1,
  UpdateQuickPhraseCategoryRequestV1,
  UpdateQuickPhraseRequestV1
} from '@kt4/contracts';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { readFile, stat } from 'node:fs/promises';
import type { AssetClient, AssetServiceAuthContext, QuickPhraseAuthContext, QuickPhraseClient } from '@kt4/communication';
import { QuickPhraseClientError } from '@kt4/communication';
import type { AuthRuntime } from './auth-runtime';
import type { RuntimeIdentityRuntime } from './runtime-identity';
import {
  createIgnoredOnlyLegacyQuickPhraseImportPreview,
  mergeLegacyQuickPhraseImportPreview,
  normalizeLegacyQuickPhraseImportFile
} from './quick-phrase-import-normalizer';

export interface QuickPhraseRuntime {
  getCapability(options?: { forceRefresh?: boolean }): Promise<QuickPhraseCapabilitySnapshotV1>;
  listCategories(): Promise<QuickPhraseCategoryListResponseV1>;
  createCategory(payload: CreateQuickPhraseCategoryRequestV1): Promise<QuickPhraseCategoryV1>;
  updateCategory(categoryId: string, payload: UpdateQuickPhraseCategoryRequestV1): Promise<QuickPhraseCategoryV1>;
  deleteCategory(categoryId: string): Promise<DeleteQuickPhraseCategoryResponseV1>;
  listPhrases(args: QuickPhraseListRequestV1): Promise<QuickPhraseListResponseV1>;
  createPhrase(payload: CreateQuickPhraseRequestV1): Promise<QuickPhraseV1>;
  updatePhrase(phraseId: string, payload: UpdateQuickPhraseRequestV1): Promise<QuickPhraseV1>;
  deletePhrase(phraseId: string): Promise<DeleteQuickPhraseResponseV1>;
  previewBatchDelete(payload: QuickPhraseBatchDeleteRequestV1): Promise<QuickPhraseBatchDeleteResultV1>;
  batchDelete(payload: QuickPhraseBatchDeleteRequestV1): Promise<QuickPhraseBatchDeleteResultV1>;
  reorderPhrases(payload: ReorderQuickPhrasesRequestV1): Promise<ReorderQuickPhrasesResponseV1>;
  movePhrase(phraseId: string, payload: MoveQuickPhraseRequestV1): Promise<MoveQuickPhraseResponseV1>;
  setPinned(phraseId: string, payload: SetQuickPhrasePinnedRequestV1): Promise<SetQuickPhrasePinnedResponseV1>;
  markUsage(phraseId: string): Promise<QuickPhraseV1>;
  previewImport(payload: QuickPhraseImportPreviewRequestV1): Promise<QuickPhraseImportPreviewV1>;
  previewImportFile(payload: QuickPhraseImportPreviewFileRequestV1): Promise<QuickPhraseImportPreviewV1>;
  commitImport(importId: string): Promise<QuickPhraseImportPreviewV1>;
  generateTitle(payload: QuickPhraseTitleGenerateRequestV1): Promise<QuickPhraseTitleGenerateResultV1>;
  exportPhrases(): Promise<QuickPhraseExportResultV1>;
  uploadMedia(input: { replyType?: Extract<QuickPhraseReplyTypeV1, 'image' | 'voice' | 'video'>; filePath: string }): Promise<QuickPhraseMediaUploadResultV1>;
  getMediaPreview(input: { assetId: string; ttlSeconds?: number }): Promise<{ url: string; expiresAt: string }>;
  onCapabilityChanged(listener: (snapshot: QuickPhraseCapabilitySnapshotV1) => void): () => void;
}

interface QuickPhraseRuntimeOptions {
  client: QuickPhraseClient;
  assetClient: AssetClient;
  authRuntime: AuthRuntime;
  identityRuntime: RuntimeIdentityRuntime;
  initialStatus?: QuickPhraseCapabilityStatusV1;
  disabledReason?: string;
}

const QUICK_PHRASE_CAPABILITY_TTL_MS = 15_000;
const QUICK_PHRASE_MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const QUICK_PHRASE_MAX_VOICE_BYTES = 20 * 1024 * 1024;
const QUICK_PHRASE_MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const QUICK_PHRASE_IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const QUICK_PHRASE_VOICE_EXTENSIONS = new Set(['.ogg', '.opus', '.mp3', '.m4a', '.aac', '.wav', '.amr']);
const QUICK_PHRASE_VIDEO_EXTENSIONS = new Set(['.mp4', '.3gp', '.mov', '.m4v']);
const QUICK_PHRASE_VOICE_MIME_BY_EXTENSION: Record<string, string> = {
  '.ogg': 'audio/ogg',
  '.opus': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.wav': 'audio/wav',
  '.amr': 'audio/amr'
};
const QUICK_PHRASE_VIDEO_MIME_BY_EXTENSION: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.3gp': 'video/3gp',
  '.mov': 'video/quicktime',
  '.m4v': 'video/x-m4v'
};
type QuickPhraseMediaReplyType = Extract<QuickPhraseReplyTypeV1, 'image' | 'voice' | 'video'>;

function buildCorrelationId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

function normalizeStatus(status: QuickPhraseCapabilityStatusV1 | undefined): QuickPhraseCapabilityStatusV1 {
  return status && ['enabled', 'disabled', 'read_only', 'degraded', 'uninstalled'].includes(status)
    ? status
    : 'enabled';
}

function buildCapabilitySnapshot(
  status: QuickPhraseCapabilityStatusV1,
  reason: string | undefined,
  retryable: boolean,
  version?: string
): QuickPhraseCapabilitySnapshotV1 {
  return {
    module: 'quick-phrase',
    status,
    enabled: status === 'enabled' || status === 'read_only' || status === 'degraded',
    readOnly: status === 'read_only' || status === 'degraded',
    supportsSortOrder: true,
    supportsReorder: true,
    supportsPinned: true,
    supportsAnchorMove: true,
    version,
    reason,
    retryable,
    updatedAt: new Date().toISOString()
  };
}

function isReadStatus(status: QuickPhraseCapabilityStatusV1) {
  return status === 'enabled' || status === 'read_only';
}

function isWriteStatus(status: QuickPhraseCapabilityStatusV1) {
  return status === 'enabled';
}

function emptyPhraseList(args: QuickPhraseListRequestV1): QuickPhraseListResponseV1 {
  return {
    items: [],
    total: 0,
    limit: args.limit ?? 50,
    offset: args.offset ?? 0
  };
}

function buildPhraseListCacheKey(args: QuickPhraseListRequestV1) {
  return [
    args.q?.trim() ?? '',
    args.categoryId?.trim() ?? '',
    args.status ?? '',
    args.platform?.trim() ?? '',
    args.replyType ?? '',
    args.tag?.trim() ?? '',
    args.ownerQuery?.trim() ?? '',
    args.sortBy ?? '',
    args.sortDirection ?? '',
    typeof args.pinnedFirst === 'boolean' ? String(args.pinnedFirst) : '',
    String(args.limit ?? 50),
    String(args.offset ?? 0)
  ].join('|');
}

function normalizeQuickPhraseListSortBy(value: unknown): QuickPhraseListRequestV1['sortBy'] {
  return value === 'createdAt' || value === 'sortOrder' || value === 'pinnedSortOrder' ? value : undefined;
}

function normalizeQuickPhraseListSortDirection(value: unknown): QuickPhraseListRequestV1['sortDirection'] {
  return value === 'asc' || value === 'desc' ? value : undefined;
}

function normalizeErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error ?? '');
}

function isQuickPhraseEndpointUnsupported(error: unknown) {
  const status = error instanceof QuickPhraseClientError ? error.status : undefined;
  const code = error instanceof QuickPhraseClientError ? `${error.code ?? ''}`.toLowerCase() : '';
  const message = normalizeErrorMessage(error).toLowerCase();
  return (
    status === 404 ||
    status === 405 ||
    code.includes('not_found') ||
    code.includes('route_not_found') ||
    code.includes('method_not_allowed') ||
    message.includes('not found') ||
    message.includes('route not found') ||
    message.includes('method not allowed')
  );
}

function assertQuickPhrasePinnedPersisted(
  item: QuickPhraseV1 | null | undefined,
  pinned: boolean,
  pinScope?: SetQuickPhrasePinnedRequestV1['pinScope']
) {
  if (!item || item.pinned !== pinned) {
    throw new Error('quick_phrase_pin_requires_server_support');
  }
  if (pinned && pinScope && item.pinScope !== pinScope) {
    throw new Error('quick_phrase_pin_scope_requires_server_support');
  }
}

function inferMediaMimeType(filePath: string, replyType: QuickPhraseMediaReplyType) {
  const extension = path.extname(filePath).toLowerCase();
  if (replyType === 'voice') {
    return QUICK_PHRASE_VOICE_MIME_BY_EXTENSION[extension] ?? 'application/octet-stream';
  }
  if (replyType === 'video') {
    return QUICK_PHRASE_VIDEO_MIME_BY_EXTENSION[extension] ?? 'application/octet-stream';
  }
  switch (extension) {
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.png':
      return 'image/png';
    case '.webp':
      return 'image/webp';
    default:
      return 'application/octet-stream';
  }
}

function inferQuickPhraseMediaReplyType(filePath: string): QuickPhraseMediaReplyType {
  const extension = path.extname(filePath).toLowerCase();
  if (QUICK_PHRASE_IMAGE_EXTENSIONS.has(extension)) {
    return 'image';
  }
  if (QUICK_PHRASE_VOICE_EXTENSIONS.has(extension)) {
    return 'voice';
  }
  if (QUICK_PHRASE_VIDEO_EXTENSIONS.has(extension)) {
    return 'video';
  }
  throw new Error('quick_phrase_media_type_invalid');
}

function validateMediaFile(filePath: string, replyType: QuickPhraseMediaReplyType, size: number) {
  const extension = path.extname(filePath).toLowerCase();
  if (replyType === 'voice') {
    if (!QUICK_PHRASE_VOICE_EXTENSIONS.has(extension)) {
      throw new Error('quick_phrase_voice_type_invalid');
    }
    if (size <= 0 || size > QUICK_PHRASE_MAX_VOICE_BYTES) {
      throw new Error('quick_phrase_voice_file_size_invalid');
    }
    return;
  }
  if (replyType === 'video') {
    if (!QUICK_PHRASE_VIDEO_EXTENSIONS.has(extension)) {
      throw new Error('quick_phrase_video_type_invalid');
    }
    if (size <= 0 || size > QUICK_PHRASE_MAX_VIDEO_BYTES) {
      throw new Error('quick_phrase_video_file_size_invalid');
    }
    return;
  }
  if (!QUICK_PHRASE_IMAGE_EXTENSIONS.has(extension)) {
    throw new Error('quick_phrase_image_type_invalid');
  }
  if (size <= 0 || size > QUICK_PHRASE_MAX_IMAGE_BYTES) {
    throw new Error('quick_phrase_image_file_size_invalid');
  }
}

function validateVideoSignature(content: Buffer, extension: string) {
  const atomType = content.length >= 12 ? content.toString('ascii', 4, 8) : '';
  if (extension === '.mov') {
    if (!['ftyp', 'moov', 'mdat', 'free', 'wide'].includes(atomType)) {
      throw new Error('quick_phrase_video_signature_invalid');
    }
    return;
  }
  if (content.length < 12 || atomType !== 'ftyp') {
    throw new Error('quick_phrase_video_signature_invalid');
  }
}

function validateVoiceSignature(content: Buffer, extension: string) {
  if (extension === '.ogg' || extension === '.opus') {
    if (content.length < 4 || content.toString('ascii', 0, 4) !== 'OggS') {
      throw new Error('quick_phrase_voice_signature_invalid');
    }
    return;
  }
  if (extension === '.mp3') {
    const hasId3 = content.length >= 3 && content.toString('ascii', 0, 3) === 'ID3';
    const hasFrameSync = content.length >= 2 && content[0] === 0xff && (content[1] & 0xe0) === 0xe0;
    if (!hasId3 && !hasFrameSync) {
      throw new Error('quick_phrase_voice_signature_invalid');
    }
    return;
  }
  if (extension === '.m4a') {
    if (content.length < 12 || content.toString('ascii', 4, 8) !== 'ftyp') {
      throw new Error('quick_phrase_voice_signature_invalid');
    }
    return;
  }
  if (extension === '.aac') {
    const hasAdtsSync = content.length >= 2 && content[0] === 0xff && (content[1] & 0xf0) === 0xf0;
    const hasId3 = content.length >= 3 && content.toString('ascii', 0, 3) === 'ID3';
    if (!hasAdtsSync && !hasId3) {
      throw new Error('quick_phrase_voice_signature_invalid');
    }
    return;
  }
  if (extension === '.wav') {
    const isWave = content.length >= 12 &&
      content.toString('ascii', 0, 4) === 'RIFF' &&
      content.toString('ascii', 8, 12) === 'WAVE';
    if (!isWave) {
      throw new Error('quick_phrase_voice_signature_invalid');
    }
    return;
  }
  if (extension === '.amr') {
    const isAmr = content.length >= 6 && content.toString('ascii', 0, 6) === '#!AMR\n';
    const isAmrWb = content.length >= 9 && content.toString('ascii', 0, 9) === '#!AMR-WB\n';
    if (!isAmr && !isAmrWb) {
      throw new Error('quick_phrase_voice_signature_invalid');
    }
  }
}

function readOggDurationSeconds(content: Buffer) {
  let offset = 0;
  let maxGranule = 0n;
  while (offset + 14 < content.length) {
    const pageOffset = content.indexOf('OggS', offset, 'ascii');
    if (pageOffset < 0 || pageOffset + 14 >= content.length) {
      break;
    }
    const granule = content.readBigUInt64LE(pageOffset + 6);
    if (granule > maxGranule && granule !== 0xffffffffffffffffn) {
      maxGranule = granule;
    }
    const segmentCount = content[pageOffset + 26] ?? 0;
    let pageSize = 27 + segmentCount;
    for (let index = 0; index < segmentCount; index += 1) {
      pageSize += content[pageOffset + 27 + index] ?? 0;
    }
    offset = pageOffset + Math.max(pageSize, 27);
  }
  if (maxGranule <= 0n) {
    return 0;
  }
  return Math.max(1, Math.ceil(Number(maxGranule) / 48_000));
}

function readWavDurationSeconds(content: Buffer) {
  if (content.length < 44 || content.toString('ascii', 0, 4) !== 'RIFF' || content.toString('ascii', 8, 12) !== 'WAVE') {
    return 0;
  }
  let offset = 12;
  let byteRate = 0;
  let dataSize = 0;
  while (offset + 8 <= content.length) {
    const chunkId = content.toString('ascii', offset, offset + 4);
    const chunkSize = content.readUInt32LE(offset + 4);
    const chunkDataOffset = offset + 8;
    if (chunkId === 'fmt ' && chunkDataOffset + 16 <= content.length) {
      byteRate = content.readUInt32LE(chunkDataOffset + 8);
    } else if (chunkId === 'data') {
      dataSize = chunkSize;
      break;
    }
    offset = chunkDataOffset + chunkSize + (chunkSize % 2);
  }
  if (byteRate <= 0 || dataSize <= 0) {
    return 0;
  }
  return Math.max(1, Math.ceil(dataSize / byteRate));
}

function readVoiceDurationSeconds(content: Buffer, extension: string) {
  if (extension === '.ogg' || extension === '.opus') {
    return readOggDurationSeconds(content);
  }
  if (extension === '.wav') {
    return readWavDurationSeconds(content);
  }
  return 0;
}

function resolveCapabilityFromError(error: unknown): QuickPhraseCapabilitySnapshotV1 | null {
  const code = error instanceof QuickPhraseClientError ? error.code ?? '' : '';
  const status = error instanceof QuickPhraseClientError ? error.status : undefined;
  const message = normalizeErrorMessage(error).toLowerCase();
  const normalizedCode = code.toLowerCase();

  if (normalizedCode.includes('quick_phrase_capability_uninstalled')) {
    return buildCapabilitySnapshot('uninstalled', 'quick_phrase_capability_uninstalled', false);
  }
  if (normalizedCode.includes('quick_phrase_capability_disabled')) {
    return buildCapabilitySnapshot('disabled', 'quick_phrase_capability_disabled', true);
  }
  if (normalizedCode.includes('quick_phrase_capability_read_only')) {
    return buildCapabilitySnapshot('read_only', 'quick_phrase_capability_read_only', false);
  }
  if (status === 401 || message.includes('auth_required') || message.includes('unauthorized')) {
    return buildCapabilitySnapshot('disabled', 'auth_required', true);
  }
  if (
    status === 503 ||
    normalizedCode.includes('quick_phrase_service_unavailable') ||
    message.includes('service_unavailable') ||
    message.includes('fetch failed') ||
    message.includes('failed to fetch') ||
    message.includes('network') ||
    message.includes('abort')
  ) {
    return buildCapabilitySnapshot('degraded', 'quick_phrase_service_unavailable', true);
  }

  return null;
}

function buildCapabilityError(snapshot: QuickPhraseCapabilitySnapshotV1, writeOperation: boolean) {
  const code =
    snapshot.status === 'read_only'
      ? 'quick_phrase_capability_read_only'
      : snapshot.status === 'uninstalled'
        ? 'quick_phrase_capability_uninstalled'
        : snapshot.status === 'degraded'
          ? 'quick_phrase_service_unavailable'
          : 'quick_phrase_capability_disabled';
  const message = writeOperation
    ? `quick_phrase_write_blocked:${snapshot.status}`
    : `quick_phrase_read_blocked:${snapshot.status}`;
  return new QuickPhraseClientError(message, { code });
}

export function createQuickPhraseRuntime(options: QuickPhraseRuntimeOptions): QuickPhraseRuntime {
  const serviceInfo = options.client.info();
  const listeners = new Set<(snapshot: QuickPhraseCapabilitySnapshotV1) => void>();
  const categoriesCache: QuickPhraseCategoryListResponseV1 = { items: [] };
  const phraseListCache = new Map<string, QuickPhraseListResponseV1>();
  let lastCapabilityProbeAt = 0;
  let capability = buildCapabilitySnapshot(
    normalizeStatus(options.initialStatus),
    options.disabledReason,
    options.initialStatus === 'degraded'
  );

  function emitCapability(next: QuickPhraseCapabilitySnapshotV1) {
    const changed =
      capability.status !== next.status ||
      capability.reason !== next.reason ||
      capability.retryable !== next.retryable;
    capability = next;
    if (!changed) {
      return;
    }
    for (const listener of listeners) {
      listener(capability);
    }
  }

  async function buildAuthContext(): Promise<QuickPhraseAuthContext> {
    const authSnapshot = options.authRuntime.snapshot();
    const accessToken = options.authRuntime.getAccessToken();
    if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId || !accessToken) {
      throw new QuickPhraseClientError('auth_required', {
        code: 'quick_phrase_capability_disabled',
        status: 401
      });
    }

    const identitySnapshot = options.identityRuntime.snapshot();
    const identity = identitySnapshot.identity;
    return {
      accessToken,
      deviceId: authSnapshot.deviceId,
      userId: authSnapshot.userId,
      username: authSnapshot.username,
      orgId: identity?.tenantId ?? authSnapshot.privateRuntime?.tenantId,
      teamId: identity?.customerId ?? authSnapshot.privateRuntime?.customerId,
      employeeId: identity?.memberId ?? authSnapshot.privateRuntime?.memberId,
      tenantId: identity?.tenantId ?? authSnapshot.privateRuntime?.tenantId
    };
  }

  async function buildAssetAuthContext(): Promise<AssetServiceAuthContext> {
    const auth = await buildAuthContext();
    return {
      accessToken: auth.accessToken,
      deviceId: auth.deviceId,
      userId: auth.userId,
      username: auth.username,
      tenantId: auth.tenantId ?? auth.orgId,
      institutionId: auth.orgId ?? auth.tenantId,
      teamId: auth.teamId,
      scopeType: 'member'
    };
  }

  function markEnabled() {
    emitCapability(buildCapabilitySnapshot('enabled', undefined, false, serviceInfo.serviceName));
    lastCapabilityProbeAt = Date.now();
  }

  function applyErrorCapability(error: unknown) {
    const next = resolveCapabilityFromError(error);
    if (!next) {
      return null;
    }
    emitCapability(next);
    lastCapabilityProbeAt = Date.now();
    return next;
  }

  function ensureReadable() {
    if (isReadStatus(capability.status)) {
      return;
    }
    throw buildCapabilityError(capability, false);
  }

  function ensureWritable() {
    if (isWriteStatus(capability.status)) {
      return;
    }
    throw buildCapabilityError(capability, true);
  }

  function cacheCategories(result: QuickPhraseCategoryListResponseV1) {
    categoriesCache.items = Array.isArray(result.items) ? result.items : [];
  }

  function invalidatePhraseListCache() {
    phraseListCache.clear();
  }

  async function requestRead<T>(operation: () => Promise<T>, fallback: () => T): Promise<T> {
    if (capability.status === 'degraded') {
      return fallback();
    }
    ensureReadable();

    try {
      const result = await operation();
      markEnabled();
      return result;
    } catch (error) {
      const next = applyErrorCapability(error);
      if (next?.status === 'degraded') {
        return fallback();
      }
      throw error;
    }
  }

  async function requestWrite<T>(operation: () => Promise<T>): Promise<T> {
    ensureWritable();

    try {
      const result = await operation();
      markEnabled();
      return result;
    } catch (error) {
      applyErrorCapability(error);
      throw error;
    }
  }

  const runtime: QuickPhraseRuntime = {
    async getCapability(request) {
      const forceRefresh = Boolean(request?.forceRefresh);
      const lastCheckedAge = Date.now() - lastCapabilityProbeAt;
      if (
        !forceRefresh &&
        lastCapabilityProbeAt > 0 &&
        lastCheckedAge < QUICK_PHRASE_CAPABILITY_TTL_MS
      ) {
        return capability;
      }
      if (
        !forceRefresh &&
        (capability.status === 'uninstalled' || (capability.status === 'disabled' && !capability.retryable))
      ) {
        return capability;
      }

      try {
        const auth = await buildAuthContext();
        const result = await options.client.listCategories(auth, buildCorrelationId('quick-phrase-capability'));
        cacheCategories(result);
        markEnabled();
        return capability;
      } catch (error) {
        const next = applyErrorCapability(error);
        if (next) {
          return next;
        }
        return capability;
      }
    },
    async listCategories() {
      return requestRead(
        async () => {
          const auth = await buildAuthContext();
          const result = await options.client.listCategories(auth, buildCorrelationId('quick-phrase-categories'));
          cacheCategories(result);
          return { items: [...categoriesCache.items] };
        },
        () => ({ items: [...categoriesCache.items] })
      );
    },
    async createCategory(payload) {
      return requestWrite(async () => {
        const auth = await buildAuthContext();
        const created = await options.client.createCategory(
          payload,
          auth,
          buildCorrelationId('quick-phrase-category-create')
        );
        categoriesCache.items = [...categoriesCache.items, created].sort((left, right) => left.sortOrder - right.sortOrder);
        return created;
      });
    },
    async updateCategory(categoryId, payload) {
      return requestWrite(async () => {
        const auth = await buildAuthContext();
        const updated = await options.client.updateCategory(
          categoryId,
          payload,
          auth,
          buildCorrelationId('quick-phrase-category-update')
        );
        categoriesCache.items = categoriesCache.items
          .map((category) => (category.id === categoryId ? updated : category))
          .sort((left, right) => left.sortOrder - right.sortOrder);
        invalidatePhraseListCache();
        return updated;
      });
    },
    async deleteCategory(categoryId) {
      return requestWrite(async () => {
        const auth = await buildAuthContext();
        const deleted = await options.client.deleteCategory(
          categoryId,
          auth,
          buildCorrelationId('quick-phrase-category-delete')
        );
        categoriesCache.items = categoriesCache.items.filter((category) => category.id !== categoryId);
        invalidatePhraseListCache();
        return deleted;
      });
    },
    async listPhrases(args) {
      const normalizedArgs: QuickPhraseListRequestV1 = {
        q: args.q?.trim() || undefined,
        categoryId: args.categoryId?.trim() || undefined,
        status: args.status ?? 'enabled',
        platform: args.platform?.trim() || undefined,
        replyType: args.replyType,
        tag: args.tag?.trim() || undefined,
        ownerQuery: args.ownerQuery?.trim() || undefined,
        sortBy: normalizeQuickPhraseListSortBy(args.sortBy),
        sortDirection: normalizeQuickPhraseListSortDirection(args.sortDirection),
        pinnedFirst: typeof args.pinnedFirst === 'boolean' ? args.pinnedFirst : undefined,
        limit: args.limit ?? 50,
        offset: args.offset ?? 0
      };
      const cacheKey = buildPhraseListCacheKey(normalizedArgs);
      return requestRead(
        async () => {
          const auth = await buildAuthContext();
          const result = await options.client.listPhrases(
            normalizedArgs,
            auth,
            buildCorrelationId('quick-phrase-list')
          );
          phraseListCache.set(cacheKey, result);
          return result;
        },
        () => phraseListCache.get(cacheKey) ?? emptyPhraseList(normalizedArgs)
      );
    },
    async createPhrase(payload) {
      return requestWrite(async () => {
        const auth = await buildAuthContext();
        const created = await options.client.createPhrase(payload, auth, buildCorrelationId('quick-phrase-create'));
        invalidatePhraseListCache();
        return created;
      });
    },
    async updatePhrase(phraseId, payload) {
      return requestWrite(async () => {
        const auth = await buildAuthContext();
        const updated = await options.client.updatePhrase(
          phraseId,
          payload,
          auth,
          buildCorrelationId('quick-phrase-update')
        );
        invalidatePhraseListCache();
        return updated;
      });
    },
    async deletePhrase(phraseId) {
      return requestWrite(async () => {
        const auth = await buildAuthContext();
        const deleted = await options.client.deletePhrase(phraseId, auth, buildCorrelationId('quick-phrase-delete'));
        invalidatePhraseListCache();
        return deleted;
      });
    },
    async previewBatchDelete(payload) {
      return requestWrite(async () => {
        const auth = await buildAuthContext();
        return options.client.previewBatchDelete(
          payload,
          auth,
          buildCorrelationId('quick-phrase-batch-delete-preview')
        );
      });
    },
    async batchDelete(payload) {
      return requestWrite(async () => {
        const auth = await buildAuthContext();
        const result = await options.client.batchDelete(
          payload,
          auth,
          buildCorrelationId('quick-phrase-batch-delete')
        );
        invalidatePhraseListCache();
        return result;
      });
    },
    async reorderPhrases(payload) {
      return requestWrite(async () => {
        const auth = await buildAuthContext();
        const reordered = await options.client.reorderPhrases(
          payload,
          auth,
          buildCorrelationId('quick-phrase-reorder')
        );
        invalidatePhraseListCache();
        return reordered;
      });
    },
    async movePhrase(phraseId, payload) {
      return requestWrite(async () => {
        const auth = await buildAuthContext();
        const moved = await options.client.movePhrase(
          phraseId,
          payload,
          auth,
          buildCorrelationId('quick-phrase-move')
        );
        invalidatePhraseListCache();
        return moved;
      });
    },
    async setPinned(phraseId, payload) {
      return requestWrite(async () => {
        const auth = await buildAuthContext();
        try {
          const result = await options.client.setPinned(
            phraseId,
            payload,
            auth,
            buildCorrelationId('quick-phrase-pin')
          );
          assertQuickPhrasePinnedPersisted(result.item, payload.pinned, payload.pinScope);
          invalidatePhraseListCache();
          return result;
        } catch (error) {
          if (!isQuickPhraseEndpointUnsupported(error)) {
            throw error;
          }
          const updated = await options.client.updatePhrase(
            phraseId,
            {
              pinned: payload.pinned,
              pinScope: payload.pinScope,
              pinnedSortOrder: payload.pinnedSortOrder
            },
            auth,
            buildCorrelationId('quick-phrase-pin-update-fallback')
          );
          assertQuickPhrasePinnedPersisted(updated, payload.pinned, payload.pinScope);
          invalidatePhraseListCache();
          return { item: updated };
        }
      });
    },
    async markUsage(phraseId) {
      return requestWrite(async () => {
        const auth = await buildAuthContext();
        const updated = await options.client.markUsage(phraseId, auth, buildCorrelationId('quick-phrase-usage'));
        invalidatePhraseListCache();
        return updated;
      });
    },
    async previewImport(payload) {
      return requestWrite(async () => {
        const auth = await buildAuthContext();
        return options.client.previewImport(payload, auth, buildCorrelationId('quick-phrase-import-preview'));
      });
    },
    async previewImportFile(payload) {
      return requestWrite(async () => {
        const auth = await buildAuthContext();
        const legacyImport = normalizeLegacyQuickPhraseImportFile(payload.content ?? '');
        if (legacyImport) {
          if (legacyImport.rows.length === 0) {
            return createIgnoredOnlyLegacyQuickPhraseImportPreview(legacyImport);
          }
          const preview = await options.client.previewImport(
            { rows: legacyImport.rows },
            auth,
            buildCorrelationId('quick-phrase-import-preview-file-legacy')
          );
          return mergeLegacyQuickPhraseImportPreview(preview, legacyImport);
        }
        return options.client.previewImportFile(payload, auth, buildCorrelationId('quick-phrase-import-preview-file'));
      });
    },
    async commitImport(importId) {
      return requestWrite(async () => {
        const auth = await buildAuthContext();
        const result = await options.client.commitImport(importId, auth, buildCorrelationId('quick-phrase-import-commit'));
        invalidatePhraseListCache();
        categoriesCache.items = [];
        return result;
      });
    },
    async generateTitle(payload) {
      return requestWrite(async () => {
        const auth = await buildAuthContext();
        return options.client.generateTitle(payload, auth, buildCorrelationId('quick-phrase-title-generate'));
      });
    },
    async exportPhrases() {
      return requestRead(
        async () => {
          const auth = await buildAuthContext();
          return options.client.exportPhrases(auth, buildCorrelationId('quick-phrase-export'));
        },
        () => ({
          generatedAt: new Date().toISOString(),
          items: Array.from(phraseListCache.values()).flatMap((entry) => entry.items),
          total: Array.from(phraseListCache.values()).reduce((count, entry) => count + entry.items.length, 0)
        })
      );
    },
    async uploadMedia(input) {
      return requestWrite(async () => {
        const filePath = `${input.filePath ?? ''}`.trim();
        if (!filePath) {
          throw new Error('quick_phrase_media_file_required');
        }
        const replyType: QuickPhraseMediaReplyType =
          input.replyType === 'voice' || input.replyType === 'video' || input.replyType === 'image'
            ? input.replyType
            : inferQuickPhraseMediaReplyType(filePath);
        const fileStat = await stat(filePath);
        if (!fileStat.isFile()) {
          throw new Error('quick_phrase_media_file_invalid');
        }
        validateMediaFile(filePath, replyType, fileStat.size);
        const content = await readFile(filePath);
        if (replyType === 'voice') {
          validateVoiceSignature(content, path.extname(filePath).toLowerCase());
        }
        if (replyType === 'video') {
          validateVideoSignature(content, path.extname(filePath).toLowerCase());
        }
        const sha256 = createHash('sha256').update(content).digest('hex');
        const mimeType = inferMediaMimeType(filePath, replyType);
        const fileName = path.basename(filePath);
        const durationSeconds = replyType === 'voice'
          ? readVoiceDurationSeconds(content, path.extname(filePath).toLowerCase()) || undefined
          : undefined;
        const auth = await buildAssetAuthContext();
        const uploadSession = await options.assetClient.createUploadSession(
          {
            platform: 'desktop',
            instanceId: auth.deviceId ?? 'desktop',
            accountId: auth.userId ?? 'desktop-user',
            conversationId: 'quick-reply-media',
            kind: replyType === 'voice' ? 'audio' : replyType === 'video' ? 'video' : 'image',
            purpose: 'quick_reply_media',
            preferredUploadMode: 'auto',
            businessRefType: 'quick_reply',
            businessRefId: `quick-reply-${Date.now()}`,
            mimeType,
            fileName,
            sizeBytes: fileStat.size,
            sha256
          },
          auth,
          buildCorrelationId('quick-phrase-media-session')
        );
        const uploadMode = uploadSession.uploadMode === 'direct' ? 'direct' : 'proxy';
        await options.assetClient.uploadObject(
          uploadSession.uploadSessionId,
          {
            uploadMode,
            uploadUrl: uploadSession.uploadUrl,
            uploadHeaders: uploadSession.uploadHeaders,
            content: content as unknown as BodyInit,
            contentType: mimeType,
            contentLength: fileStat.size,
            sha256
          },
          auth,
          buildCorrelationId('quick-phrase-media-upload')
        );
        const completion = await options.assetClient.completeUploadSession(
          uploadSession.uploadSessionId,
          {
            objectKey: uploadSession.objectKey ?? '',
            sizeBytes: fileStat.size,
            sha256
          },
          auth,
          buildCorrelationId('quick-phrase-media-complete')
        );
        const preview = await options.assetClient.createDownloadUrl(
          completion.assetId,
          { ttlSeconds: 3600 },
          auth,
          buildCorrelationId('quick-phrase-media-preview')
        ).catch(() => undefined);
        return {
          replyType,
          mediaAssetId: completion.assetId,
          mediaObjectKey: completion.objectKey,
          mediaMimeType: mimeType,
          mediaFileName: fileName,
          mediaFileSize: fileStat.size,
          durationSeconds,
          previewUrl: preview?.url
        };
      });
    },
    async getMediaPreview(input) {
      return requestRead(
        async () => {
          const assetId = `${input.assetId ?? ''}`.trim();
          if (!assetId) {
            throw new Error('quick_phrase_media_asset_id_required');
          }
          const auth = await buildAssetAuthContext();
          return options.assetClient.createDownloadUrl(
            assetId,
            { ttlSeconds: input.ttlSeconds ?? 3600 },
            auth,
            buildCorrelationId('quick-phrase-media-preview')
          );
        },
        () => {
          throw new Error('quick_phrase_media_preview_unavailable');
        }
      );
    },
    onCapabilityChanged(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };

  return runtime;
}
