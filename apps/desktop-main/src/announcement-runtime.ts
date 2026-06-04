import { app } from 'electron';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  AnnouncementLocaleV1,
  AnnouncementOpenSourceV1,
  AnnouncementPlacementV1,
  AnnouncementSeverityV1,
  ClientAnnouncementDismissRequestV1,
  ClientAnnouncementSnapshotStatusV1,
  ClientAnnouncementSnapshotV1,
  ClientAnnouncementV1
} from '@kt4/contracts';
import type { AnnouncementAuthContext, AnnouncementClient } from '@kt4/communication';
import { AnnouncementClientError } from '@kt4/communication';
import type { AuthRuntime } from './auth-runtime';

export interface AnnouncementRuntime {
  getSnapshot(args: AnnouncementSnapshotRequest): Promise<ClientAnnouncementSnapshotV1>;
  refreshSnapshot(args: AnnouncementSnapshotRequest): Promise<ClientAnnouncementSnapshotV1>;
  getAnnouncement(args: AnnouncementLookupRequest): Promise<ClientAnnouncementV1 | null>;
  markRead(args: AnnouncementReadRuntimeRequest): Promise<ClientAnnouncementSnapshotV1>;
  dismiss(args: AnnouncementDismissRuntimeRequest): Promise<ClientAnnouncementSnapshotV1>;
  consumeFirstModal(args: AnnouncementSnapshotRequest): Promise<ClientAnnouncementV1 | null>;
  onSnapshotChanged(listener: (snapshot: ClientAnnouncementSnapshotV1) => void): () => void;
}

export interface AnnouncementSnapshotRequest {
  locale: AnnouncementLocaleV1;
  forceRefresh?: boolean;
}

export interface AnnouncementLookupRequest {
  announcementId: string;
  locale: AnnouncementLocaleV1;
}

export interface AnnouncementReadRuntimeRequest extends AnnouncementLookupRequest {
  version: number;
  source: AnnouncementOpenSourceV1;
}

export interface AnnouncementDismissRuntimeRequest extends AnnouncementLookupRequest {
  version: number;
  source: AnnouncementOpenSourceV1;
}

interface AnnouncementRuntimeOptions {
  client: AnnouncementClient;
  authRuntime: AuthRuntime;
  clientVersion: string;
  serviceConfigured: boolean;
  pollIntervalMs?: number;
}

interface AnnouncementCacheListEntry {
  userId: string;
  locale: AnnouncementLocaleV1;
  items: ClientAnnouncementV1[];
  unreadCount: number;
  serverTime?: string;
  nextPollAfterSec?: number;
  fetchedAt: string;
}

interface AnnouncementCacheStateEntry {
  readAt?: string;
  dismissedAt?: string;
  modalShownAt?: string;
}

interface AnnouncementCacheFile {
  storageVersion: 1;
  lists: Record<string, AnnouncementCacheListEntry>;
  states: Record<string, AnnouncementCacheStateEntry>;
}

const CACHE_RELATIVE_PATH = path.join('state', 'announcements-cache.json');
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const DEFAULT_POLL_INTERVAL_MS = 5 * 60 * 1000;
const FAILURE_BACKOFF_MS = 60 * 1000;
const DEFAULT_LIMIT = 20;
const ALL_PLACEMENTS: AnnouncementPlacementV1[] = ['home_card', 'panel', 'modal'];
const SEVERITIES = new Set<AnnouncementSeverityV1>(['info', 'success', 'warning', 'critical']);
const PLACEMENTS = new Set<AnnouncementPlacementV1>(ALL_PLACEMENTS);
const SAFE_INTERNAL_ROUTES = new Set(['quick-phrases', 'app-update']);

function buildCorrelationId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

function nowIso() {
  return new Date().toISOString();
}

function normalizeText(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeLocale(value: unknown): AnnouncementLocaleV1 {
  return value === 'en-US' ? 'en-US' : 'zh-CN';
}

function normalizeSeverity(value: unknown): AnnouncementSeverityV1 {
  return typeof value === 'string' && SEVERITIES.has(value as AnnouncementSeverityV1)
    ? (value as AnnouncementSeverityV1)
    : 'info';
}

function normalizeAnnouncementTypeToken(value: unknown) {
  return normalizeText(value).toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function normalizePlacementToken(value: unknown): AnnouncementPlacementV1 | null {
  const token = normalizeAnnouncementTypeToken(value);
  if (!token) {
    return null;
  }
  if (token === 'home' || token === 'homepage' || token === 'homecard') {
    return 'home_card';
  }
  if (token === 'panel' || token === 'list' || token === 'center' || token === 'announcementcenter') {
    return 'panel';
  }
  if (token === 'modal' || token === 'popup' || token === 'dialog' || token === 'defaultmodal' || token === 'defaultpopup') {
    return 'modal';
  }
  return null;
}

function collectPlacementValues(value: unknown): unknown[] {
  if (Array.isArray(value)) {
    return value.flatMap((entry) => collectPlacementValues(entry));
  }
  if (typeof value === 'string') {
    return value.split(',').map((entry) => entry.trim()).filter(Boolean);
  }
  return value === undefined || value === null ? [] : [value];
}

function hasDefaultModalIntent(record: Record<string, unknown>) {
  const fields = [
    'type',
    'announcementType',
    'announcement_type',
    'displayType',
    'display_type',
    'presentation',
    'presentationType',
    'presentation_type',
    'popupType',
    'popup_type',
    'modalType',
    'modal_type',
    'showType',
    'show_type'
  ];

  return fields.some((field) => {
    const token = normalizeAnnouncementTypeToken(record[field]);
    if (!token) {
      return false;
    }
    if (token === 'modal' || token === 'popup' || token === 'dialog' || token === 'defaultmodal' || token === 'defaultpopup') {
      return true;
    }
    return token === 'default' && (field.toLowerCase().includes('modal') || field.toLowerCase().includes('popup'));
  });
}

function normalizePlacements(record: Record<string, unknown>): AnnouncementPlacementV1[] {
  const values = [
    ...collectPlacementValues(record.placements),
    ...collectPlacementValues(record.placement),
    ...collectPlacementValues(record.displayPlacement),
    ...collectPlacementValues(record.display_placement)
  ];
  const placements = values
    .map((entry) => normalizePlacementToken(entry))
    .filter((entry): entry is AnnouncementPlacementV1 => Boolean(entry));

  if (hasDefaultModalIntent(record)) {
    placements.push('modal');
  }

  return placements.length > 0 ? Array.from(new Set(placements)) : ['panel'];
}

function normalizeNumber(value: unknown, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function normalizeOptionalNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function normalizeBoolean(value: unknown, fallback = false) {
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'number') {
    return value === 1;
  }
  if (typeof value === 'string') {
    const token = value.trim().toLowerCase();
    if (token === 'true' || token === '1' || token === 'yes') {
      return true;
    }
    if (token === 'false' || token === '0' || token === 'no') {
      return false;
    }
  }
  return fallback;
}

function normalizeIso(value: unknown, fallback: string) {
  const text = normalizeText(value);
  if (!text) {
    return fallback;
  }
  const time = Date.parse(text);
  return Number.isFinite(time) ? new Date(time).toISOString() : fallback;
}

function isHttpsUrl(value: string | undefined) {
  if (!value) {
    return false;
  }
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function normalizeAction(value: unknown): ClientAnnouncementV1['action'] {
  if (!value || typeof value !== 'object') {
    return { type: 'none' };
  }

  const record = value as Record<string, unknown>;
  const type = normalizeText(record.type);
  if (type === 'internal_route' || type === 'route' || (!type && normalizeText(record.route))) {
    const route = normalizeText(record.route);
    return SAFE_INTERNAL_ROUTES.has(route)
      ? {
          type: 'internal_route',
          label: normalizeText(record.label) || undefined,
          route
        }
      : { type: 'none' };
  }
  if (type === 'external_url' || type === 'url' || (!type && normalizeText(record.url))) {
    const url = normalizeText(record.url);
    return isHttpsUrl(url)
      ? {
          type: 'external_url',
          label: normalizeText(record.label) || undefined,
          url
        }
      : { type: 'none' };
  }

  return { type: 'none' };
}

function normalizeTags(value: unknown) {
  return Array.isArray(value)
    ? value.map((entry) => normalizeText(entry)).filter(Boolean).slice(0, 20)
    : undefined;
}

function normalizeAnnouncement(value: unknown, fallbackLocale: AnnouncementLocaleV1): ClientAnnouncementV1 | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const record = value as Record<string, unknown>;
  const id = normalizeText(record.id);
  if (!id) {
    return null;
  }

  const publishedAt = normalizeIso(record.publishedAt ?? record.createdAt ?? record.created_at, nowIso());
  const updatedAt = normalizeIso(record.updatedAt ?? record.updated_at, publishedAt);
  const readAtSource = record.readAt ?? record.read_at;
  const dismissedAtSource = record.dismissedAt ?? record.dismissed_at;
  const readAt = normalizeText(readAtSource)
    ? normalizeIso(readAtSource, updatedAt)
    : normalizeBoolean(record.read)
      ? updatedAt
      : undefined;
  const dismissedAt = normalizeText(dismissedAtSource)
    ? normalizeIso(dismissedAtSource, updatedAt)
    : normalizeBoolean(record.dismissed)
      ? updatedAt
      : undefined;
  const explicitModalOnFirstSeen =
    record.modalOnFirstSeen ??
    record.modal_on_first_seen ??
    record.showModalOnFirstSeen ??
    record.show_modal_on_first_seen;
  return {
    id,
    version: Math.max(1, Math.round(normalizeNumber(record.version, 1))),
    severity: normalizeSeverity(record.severity),
    placements: normalizePlacements(record),
    title: normalizeText(record.title) || normalizeText(record.summary) || id,
    summary: normalizeText(record.summary),
    body: normalizeText(record.body),
    locale: normalizeLocale(record.locale ?? fallbackLocale),
    priority: normalizeNumber(record.priority, 0),
    pinned: normalizeBoolean(record.pinned),
    modalOnFirstSeen: normalizeBoolean(explicitModalOnFirstSeen, hasDefaultModalIntent(record)),
    startsAt: normalizeIso(record.startsAt ?? record.starts_at, publishedAt),
    endsAt: normalizeText(record.endsAt ?? record.ends_at) ? normalizeIso(record.endsAt ?? record.ends_at, publishedAt) : undefined,
    publishedAt,
    updatedAt,
    readAt,
    dismissedAt,
    action: normalizeAction(record.action),
    tags: normalizeTags(record.tags)
  };
}

function isAnnouncementCurrentlyVisible(item: ClientAnnouncementV1, at = Date.now()) {
  const startsAt = Date.parse(item.startsAt);
  const endsAt = item.endsAt ? Date.parse(item.endsAt) : Number.POSITIVE_INFINITY;
  return (!Number.isFinite(startsAt) || startsAt <= at) && (!Number.isFinite(endsAt) || endsAt >= at);
}

function compareAnnouncements(left: ClientAnnouncementV1, right: ClientAnnouncementV1) {
  if (left.pinned !== right.pinned) {
    return left.pinned ? -1 : 1;
  }
  if (left.priority !== right.priority) {
    return right.priority - left.priority;
  }
  return Date.parse(right.publishedAt) - Date.parse(left.publishedAt);
}

function sortAnnouncements(items: ClientAnnouncementV1[]) {
  return [...items].sort(compareAnnouncements);
}

function sortHomeAnnouncements(items: ClientAnnouncementV1[]) {
  return [...items].sort((left, right) => {
    const leftUnread = left.readAt ? 0 : 1;
    const rightUnread = right.readAt ? 0 : 1;
    if (leftUnread !== rightUnread) {
      return rightUnread - leftUnread;
    }
    return compareAnnouncements(left, right);
  });
}

function createEmptyCache(): AnnouncementCacheFile {
  return {
    storageVersion: 1,
    lists: {},
    states: {}
  };
}

function isCacheFresh(entry: AnnouncementCacheListEntry | undefined) {
  if (!entry) {
    return false;
  }
  const fetchedAt = Date.parse(entry.fetchedAt);
  return Number.isFinite(fetchedAt) && Date.now() - fetchedAt <= CACHE_TTL_MS;
}

function normalizeErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error ?? '');
}

function isAuthError(error: unknown) {
  const status = error instanceof AnnouncementClientError ? error.status : undefined;
  const text = normalizeErrorMessage(error).toLowerCase();
  return status === 401 || text.includes('unauthorized') || text.includes('auth_required') || text.includes('invalid_token');
}

function isAnnouncementOptionalUnavailable(error: unknown) {
  const status = error instanceof AnnouncementClientError ? error.status : undefined;
  const text = normalizeErrorMessage(error).toLowerCase();
  if (status === 403 || status === 404 || status === 503) {
    return true;
  }
  return [
    'announcement_not_found',
    'announcement_service_unavailable',
    'announcement_org_context_missing',
    'announcement_auth_upstream_unavailable',
    'announcement_org_upstream_unavailable',
    'cloudflare',
    'owner_action_required',
    'browser_signature_banned'
  ].some((token) => text.includes(token));
}

function buildListCacheKey(userId: string, locale: AnnouncementLocaleV1) {
  return `${userId}::${locale}`;
}

function buildStateCacheKey(userId: string, announcementId: string, version: number) {
  return `${userId}::${announcementId}::${version}`;
}

function buildSnapshotFromItems(args: {
  status: ClientAnnouncementSnapshotStatusV1;
  source: ClientAnnouncementSnapshotV1['source'];
  locale: AnnouncementLocaleV1;
  userId: string;
  items: ClientAnnouncementV1[];
  states: Record<string, AnnouncementCacheStateEntry>;
  serverTime?: string;
  nextPollAfterSec?: number;
  fetchedAt?: string;
  lastError?: string;
}): ClientAnnouncementSnapshotV1 {
  const items = sortAnnouncements(
    args.items
      .map((item) => {
        const state = args.states[buildStateCacheKey(args.userId, item.id, item.version)] ?? {};
        return {
          ...item,
          readAt: item.readAt ?? state.readAt,
          dismissedAt: item.dismissedAt ?? state.dismissedAt
        };
      })
      .filter((item) => item.locale === args.locale && isAnnouncementCurrentlyVisible(item))
  );
  const visibleItems = items.filter((item) => !item.dismissedAt);
  const panelItems = visibleItems.filter((item) => item.placements.includes('panel'));
  const homeItem = sortHomeAnnouncements(visibleItems.filter((item) => item.placements.includes('home_card')))[0] ?? null;
  const modalItem = visibleItems.find((item) => {
    const state = args.states[buildStateCacheKey(args.userId, item.id, item.version)] ?? {};
    return item.modalOnFirstSeen && item.placements.includes('modal') && !state.modalShownAt;
  }) ?? null;
  const unreadCount = visibleItems.filter((item) => !item.readAt).length;

  return {
    status: args.status,
    source: args.source,
    locale: args.locale,
    items: visibleItems,
    homeItem,
    panelItems,
    modalItem,
    unreadCount,
    serverTime: args.serverTime,
    nextPollAfterSec: args.nextPollAfterSec,
    fetchedAt: args.fetchedAt,
    expiresAt: args.fetchedAt ? new Date(Date.parse(args.fetchedAt) + CACHE_TTL_MS).toISOString() : undefined,
    lastError: args.lastError
  };
}

export function createAnnouncementRuntime(options: AnnouncementRuntimeOptions): AnnouncementRuntime {
  const cachePath = path.join(app.getPath('userData'), CACHE_RELATIVE_PATH);
  const listeners = new Set<(snapshot: ClientAnnouncementSnapshotV1) => void>();
  let cache: AnnouncementCacheFile | null = null;
  let inflightFetch: Promise<ClientAnnouncementSnapshotV1> | null = null;
  let lastFailureAt = 0;
  let lastFailureSnapshot: ClientAnnouncementSnapshotV1 | null = null;

  async function ensureCache() {
    if (cache) {
      return cache;
    }
    try {
      const raw = await readFile(cachePath, 'utf8');
      const parsed = JSON.parse(raw) as AnnouncementCacheFile;
      cache = parsed && parsed.storageVersion === 1 ? parsed : createEmptyCache();
    } catch {
      cache = createEmptyCache();
    }
    return cache;
  }

  async function persistCache() {
    if (!cache) {
      return;
    }
    await mkdir(path.dirname(cachePath), { recursive: true });
    await writeFile(cachePath, JSON.stringify(cache, null, 2), 'utf8');
  }

  function authSnapshot() {
    return options.authRuntime.snapshot();
  }

  function currentUserId() {
    return authSnapshot().userId ?? 'anonymous';
  }

  function buildStaticSnapshot(
    locale: AnnouncementLocaleV1,
    status: ClientAnnouncementSnapshotStatusV1,
    lastError?: string
  ) {
    const userId = currentUserId();
    return buildSnapshotFromItems({
      status,
      source: 'static',
      locale,
      userId,
      items: [],
      states: cache?.states ?? {},
      fetchedAt: nowIso(),
      lastError
    });
  }

  function buildAuthContext(locale: AnnouncementLocaleV1): AnnouncementAuthContext {
    const snapshot = authSnapshot();
    const accessToken = options.authRuntime.getAccessToken();
    if (snapshot.status !== 'authenticated' || !snapshot.userId || !accessToken) {
      throw new AnnouncementClientError('auth_required', { status: 401, code: 'auth_required' });
    }
    return {
      accessToken,
      deviceId: snapshot.deviceId,
      clientVersion: options.clientVersion,
      locale
    };
  }

  function emitSnapshot(snapshot: ClientAnnouncementSnapshotV1) {
    for (const listener of listeners) {
      listener(snapshot);
    }
  }

  async function fetchServiceSnapshot(locale: AnnouncementLocaleV1) {
    const state = await ensureCache();
    const auth = buildAuthContext(locale);
    const response = await options.client.listAnnouncements(
      {
        locale,
        placement: ALL_PLACEMENTS,
        limit: DEFAULT_LIMIT,
        offset: 0
      },
      auth,
      buildCorrelationId('announcement-list')
    );
    const fetchedAt = nowIso();
    const normalizedItems = (Array.isArray(response.items) ? response.items : [])
      .map((item) => normalizeAnnouncement(item, locale))
      .filter((item): item is ClientAnnouncementV1 => Boolean(item));
    const userId = currentUserId();
    state.lists[buildListCacheKey(userId, locale)] = {
      userId,
      locale,
      items: normalizedItems,
      unreadCount: normalizeNumber(response.unreadCount, 0),
      serverTime: response.serverTime,
      nextPollAfterSec: normalizeOptionalNumber(response.nextPollAfterSec ?? response.nextPollAfterSeconds),
      fetchedAt
    };
    await persistCache();
    lastFailureAt = 0;
    lastFailureSnapshot = null;
    return buildSnapshotFromItems({
      status: 'ready',
      source: 'service',
      locale,
      userId,
      items: normalizedItems,
      states: state.states,
      serverTime: response.serverTime,
      nextPollAfterSec: normalizeOptionalNumber(response.nextPollAfterSec ?? response.nextPollAfterSeconds),
      fetchedAt
    });
  }

  async function snapshotFromCache(locale: AnnouncementLocaleV1, status: ClientAnnouncementSnapshotStatusV1, lastError?: string) {
    const state = await ensureCache();
    const userId = currentUserId();
    const entry = state.lists[buildListCacheKey(userId, locale)];
    if (!isCacheFresh(entry)) {
      return null;
    }
    return buildSnapshotFromItems({
      status,
      source: 'cache',
      locale,
      userId,
      items: entry.items,
      states: state.states,
      serverTime: entry.serverTime,
      nextPollAfterSec: entry.nextPollAfterSec,
      fetchedAt: entry.fetchedAt,
      lastError
    });
  }

  async function getSnapshotInternal(args: AnnouncementSnapshotRequest): Promise<ClientAnnouncementSnapshotV1> {
    const locale = normalizeLocale(args.locale);
    await ensureCache();
    if (!options.serviceConfigured) {
      return buildStaticSnapshot(locale, 'not_configured');
    }

    const snapshot = authSnapshot();
    if (snapshot.status !== 'authenticated' || !snapshot.userId || !options.authRuntime.getAccessToken()) {
      return (await snapshotFromCache(locale, 'unauthenticated')) ?? buildStaticSnapshot(locale, 'unauthenticated');
    }

    const cached = await snapshotFromCache(locale, 'ready');
    const pollIntervalMs = Math.max(30_000, options.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS);
    if (!args.forceRefresh && cached?.fetchedAt) {
      const fetchedAt = Date.parse(cached.fetchedAt);
      if (Number.isFinite(fetchedAt) && Date.now() - fetchedAt < pollIntervalMs) {
        return cached;
      }
    }

    if (!args.forceRefresh && lastFailureSnapshot?.locale === locale && Date.now() - lastFailureAt < FAILURE_BACKOFF_MS) {
      return lastFailureSnapshot;
    }

    try {
      const serviceSnapshot = await fetchServiceSnapshot(locale);
      emitSnapshot(serviceSnapshot);
      return serviceSnapshot;
    } catch (error) {
      const message = normalizeErrorMessage(error);
      const fallbackStatus: ClientAnnouncementSnapshotStatusV1 = isAuthError(error) ? 'unauthenticated' : 'degraded';
      const shouldHideError = isAnnouncementOptionalUnavailable(error);
      const fallback = await snapshotFromCache(locale, fallbackStatus, shouldHideError ? undefined : message);
      const fallbackSnapshot = fallback ?? buildStaticSnapshot(locale, fallbackStatus, shouldHideError ? undefined : message);
      lastFailureAt = Date.now();
      lastFailureSnapshot = fallbackSnapshot;
      return fallbackSnapshot;
    }
  }

  async function updateLocalState(args: AnnouncementLookupRequest & { version: number; readAt?: string; dismissedAt?: string; modalShownAt?: string }) {
    const state = await ensureCache();
    const userId = currentUserId();
    const key = buildStateCacheKey(userId, args.announcementId, args.version);
    state.states[key] = {
      ...(state.states[key] ?? {}),
      readAt: args.readAt ?? state.states[key]?.readAt,
      dismissedAt: args.dismissedAt ?? state.states[key]?.dismissedAt,
      modalShownAt: args.modalShownAt ?? state.states[key]?.modalShownAt
    };
    await persistCache();
  }

  async function reportRead(args: AnnouncementReadRuntimeRequest, readAt: string) {
    if (!options.serviceConfigured || args.announcementId.startsWith('static-')) {
      return;
    }
    try {
      await options.client.markRead(
        args.announcementId,
        {
          version: args.version,
          readAt,
          source: args.source
        },
        buildAuthContext(args.locale),
        buildCorrelationId('announcement-read')
      );
    } catch (error) {
      console.warn('[announcement-runtime] mark read failed', normalizeErrorMessage(error));
    }
  }

  async function reportDismiss(args: AnnouncementDismissRuntimeRequest, dismissedAt: string) {
    if (!options.serviceConfigured || args.announcementId.startsWith('static-')) {
      return;
    }
    try {
      await options.client.dismiss(
        args.announcementId,
        {
          version: args.version,
          dismissedAt,
          source: args.source
        },
        buildAuthContext(args.locale),
        buildCorrelationId('announcement-dismiss')
      );
    } catch (error) {
      console.warn('[announcement-runtime] dismiss failed', normalizeErrorMessage(error));
    }
  }

  return {
    async getSnapshot(args) {
      if (inflightFetch && !args.forceRefresh) {
        return inflightFetch;
      }
      inflightFetch = getSnapshotInternal(args).finally(() => {
        inflightFetch = null;
      });
      return inflightFetch;
    },
    async refreshSnapshot(args) {
      return getSnapshotInternal({ ...args, forceRefresh: true });
    },
    async getAnnouncement(args) {
      const snapshot = await getSnapshotInternal(args);
      return snapshot.items.find((item) => item.id === args.announcementId) ?? null;
    },
    async markRead(args) {
      const readAt = nowIso();
      await updateLocalState({ ...args, readAt });
      await reportRead(args, readAt);
      const snapshot = await getSnapshotInternal({ locale: args.locale });
      emitSnapshot(snapshot);
      return snapshot;
    },
    async dismiss(args) {
      const dismissedAt = nowIso();
      await updateLocalState({ ...args, dismissedAt });
      await reportDismiss(args, dismissedAt);
      const snapshot = await getSnapshotInternal({ locale: args.locale });
      emitSnapshot(snapshot);
      return snapshot;
    },
    async consumeFirstModal(args) {
      const snapshot = await getSnapshotInternal(args);
      const item = snapshot.modalItem;
      if (!item) {
        return null;
      }
      await updateLocalState({
        announcementId: item.id,
        locale: args.locale,
        version: item.version,
        modalShownAt: nowIso()
      });
      return item;
    },
    onSnapshotChanged(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };
}
