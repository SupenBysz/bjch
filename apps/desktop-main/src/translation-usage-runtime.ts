import type {
  DesktopAuthSnapshotV1,
  DesktopTranslationDailyUsageLatencyV1,
  DesktopTranslationDailyUsagePointV1,
  DesktopTranslationDailyUsageRequestV1,
  DesktopTranslationDailyUsageResultV1,
  DesktopTranslationDailyUsageV1
} from '@kt4/contracts';
import type { TranslationUsageClient } from '@kt4/communication';
import type { AuthRuntime } from './auth-runtime';

interface TranslationUsageRuntimeOptions {
  client: TranslationUsageClient;
  authRuntime: AuthRuntime;
  ttlMs?: number;
}

interface TranslationUsageCacheEntry {
  key: string;
  data: DesktopTranslationDailyUsageV1;
  fetchedAt: number;
}

export interface TranslationUsageRuntime {
  getDailyUsage(args?: DesktopTranslationDailyUsageRequestV1): Promise<DesktopTranslationDailyUsageResultV1>;
  clear(): void;
}

const DEFAULT_DAILY_USAGE_DAYS = 7;
const MAX_DAILY_USAGE_DAYS = 31;
const DEFAULT_TIMEZONE = 'Asia/Shanghai';
const DEFAULT_CACHE_TTL_MS = 60_000;
const DAY_MS = 86_400_000;

function normalizeNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
}

function normalizeFailureRate(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.min(1, value))
    : 0;
}

function normalizeDays(value: unknown) {
  const numeric = typeof value === 'number' && Number.isFinite(value) ? Math.floor(value) : DEFAULT_DAILY_USAGE_DAYS;
  return Math.max(1, Math.min(MAX_DAILY_USAGE_DAYS, numeric));
}

function normalizeTimezone(value: unknown) {
  const candidate = `${value ?? ''}`.trim();
  if (!candidate) {
    return DEFAULT_TIMEZONE;
  }
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: candidate }).format(new Date());
    return candidate;
  } catch {
    return DEFAULT_TIMEZONE;
  }
}

function normalizeDateKey(value: unknown) {
  const candidate = `${value ?? ''}`.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(candidate) ? candidate : '';
}

function createZeroLatency(): DesktopTranslationDailyUsageLatencyV1 {
  return {
    minLatencyMs: 0,
    maxLatencyMs: 0,
    averageLatencyMs: 0,
    latencySampleCount: 0
  };
}

function normalizeLatency(value: unknown): DesktopTranslationDailyUsageLatencyV1 {
  const source = value && typeof value === 'object' ? value as Partial<DesktopTranslationDailyUsageLatencyV1> : {};
  return {
    minLatencyMs: normalizeNumber(source.minLatencyMs),
    maxLatencyMs: normalizeNumber(source.maxLatencyMs),
    averageLatencyMs: normalizeNumber(source.averageLatencyMs),
    latencySampleCount: normalizeNumber(source.latencySampleCount)
  };
}

function formatDateInTimezone(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);
  const year = parts.find((part) => part.type === 'year')?.value ?? '1970';
  const month = parts.find((part) => part.type === 'month')?.value ?? '01';
  const day = parts.find((part) => part.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

function buildRecentDateKeys(days: number, timezone: string, reference = new Date()) {
  const todayKey = formatDateInTimezone(reference, timezone);
  const [year, month, day] = todayKey.split('-').map((part) => Number.parseInt(part, 10));
  const anchor = Date.UTC(year, month - 1, day);
  const keys: string[] = [];
  for (let index = days - 1; index >= 0; index -= 1) {
    const current = new Date(anchor - index * DAY_MS);
    keys.push(current.toISOString().slice(0, 10));
  }
  return keys;
}

function createZeroPoint(date: string): DesktopTranslationDailyUsagePointV1 {
  return {
    date,
    chargedCharCount: 0,
    billableCharCount: 0,
    translationCount: 0,
    successCount: 0,
    failedCount: 0,
    failureRate: 0,
    latency: createZeroLatency()
  };
}

function normalizePoint(point: unknown, fallbackDate: string): DesktopTranslationDailyUsagePointV1 {
  const source = point && typeof point === 'object' ? point as Partial<DesktopTranslationDailyUsagePointV1> : {};
  return {
    date: normalizeDateKey(source.date) || fallbackDate,
    chargedCharCount: normalizeNumber(source.chargedCharCount),
    billableCharCount: normalizeNumber(source.billableCharCount),
    translationCount: normalizeNumber(source.translationCount),
    successCount: normalizeNumber(source.successCount),
    failedCount: normalizeNumber(source.failedCount),
    failureRate: normalizeFailureRate(source.failureRate),
    latency: normalizeLatency(source.latency)
  };
}

function buildSummaryFromPoints(points: DesktopTranslationDailyUsagePointV1[]) {
  const totalChargedCharCount = points.reduce((sum, point) => sum + point.chargedCharCount, 0);
  const totalBillableCharCount = points.reduce((sum, point) => sum + point.billableCharCount, 0);
  const totalTranslationCount = points.reduce((sum, point) => sum + point.translationCount, 0);
  const totalSuccessCount = points.reduce((sum, point) => sum + point.successCount, 0);
  const totalFailedCount = points.reduce((sum, point) => sum + point.failedCount, 0);
  return {
    totalChargedCharCount,
    todayChargedCharCount: points[points.length - 1]?.chargedCharCount ?? 0,
    averageDailyChargedCharCount: points.length ? Math.round(totalChargedCharCount / points.length) : 0,
    totalBillableCharCount,
    totalTranslationCount,
    totalSuccessCount,
    totalFailedCount,
    failureRate: totalTranslationCount > 0 ? Math.max(0, Math.min(1, totalFailedCount / totalTranslationCount)) : 0,
    latency: createZeroLatency()
  };
}

function normalizeUsageData(
  data: DesktopTranslationDailyUsageV1 | null | undefined,
  days: number,
  timezone: string
): DesktopTranslationDailyUsageV1 {
  const keys = buildRecentDateKeys(days, timezone);
  const pointMap = new Map<string, DesktopTranslationDailyUsagePointV1>();
  for (const item of data?.points ?? []) {
    const date = normalizeDateKey(item?.date);
    if (date) {
      pointMap.set(date, normalizePoint(item, date));
    }
  }

  const points = keys.map((date) => pointMap.get(date) ?? createZeroPoint(date));
  const calculatedSummary = buildSummaryFromPoints(points);
  const sourceSummary = data?.summary;
  const summary = {
    totalChargedCharCount: normalizeNumber(sourceSummary?.totalChargedCharCount) || calculatedSummary.totalChargedCharCount,
    todayChargedCharCount: normalizeNumber(sourceSummary?.todayChargedCharCount) || calculatedSummary.todayChargedCharCount,
    averageDailyChargedCharCount:
      normalizeNumber(sourceSummary?.averageDailyChargedCharCount) || calculatedSummary.averageDailyChargedCharCount,
    totalBillableCharCount: normalizeNumber(sourceSummary?.totalBillableCharCount) || calculatedSummary.totalBillableCharCount,
    totalTranslationCount: normalizeNumber(sourceSummary?.totalTranslationCount) || calculatedSummary.totalTranslationCount,
    totalSuccessCount: normalizeNumber(sourceSummary?.totalSuccessCount) || calculatedSummary.totalSuccessCount,
    totalFailedCount: normalizeNumber(sourceSummary?.totalFailedCount) || calculatedSummary.totalFailedCount,
    failureRate: normalizeFailureRate(sourceSummary?.failureRate) || calculatedSummary.failureRate,
    latency: normalizeLatency(sourceSummary?.latency)
  };

  return {
    range: {
      days,
      timezone,
      startDate: normalizeDateKey(data?.range?.startDate) || keys[0] || '',
      endDate: normalizeDateKey(data?.range?.endDate) || keys[keys.length - 1] || ''
    },
    points,
    summary,
    generatedAt: `${data?.generatedAt ?? ''}`.trim() || new Date().toISOString()
  };
}

function buildCacheKey(snapshot: DesktopAuthSnapshotV1, days: number, timezone: string) {
  const userKey = `${snapshot.userId ?? snapshot.username ?? 'anonymous'}`.trim() || 'anonymous';
  return `${userKey}:${days}:${timezone}`;
}

function isUnauthorizedError(error: unknown) {
  const status = Number((error as { status?: unknown })?.status);
  const code = `${(error as { code?: unknown })?.code ?? ''}`.trim().toLowerCase();
  const message = `${error instanceof Error ? error.message : error ?? ''}`.trim().toLowerCase();
  return status === 401 || code.includes('auth') || message.includes('401') || message.includes('unauthorized');
}

export function createTranslationUsageRuntime(options: TranslationUsageRuntimeOptions): TranslationUsageRuntime {
  const cacheTtlMs = options.ttlMs ?? DEFAULT_CACHE_TTL_MS;
  let cache: TranslationUsageCacheEntry | null = null;
  const inFlight = new Map<string, Promise<DesktopTranslationDailyUsageResultV1>>();

  function buildFallback(days: number, timezone: string, error?: string): DesktopTranslationDailyUsageResultV1 {
    return {
      status: 'fallback',
      data: normalizeUsageData(null, days, timezone),
      ...(error ? { error } : {}),
      fetchedAt: new Date().toISOString()
    };
  }

  return {
    clear() {
      cache = null;
      inFlight.clear();
    },
    async getDailyUsage(args = {}) {
      const days = normalizeDays(args.days);
      const timezone = normalizeTimezone(args.timezone);
      const snapshot = options.authRuntime.snapshot();
      const accessToken = options.authRuntime.getAccessToken();
      const key = buildCacheKey(snapshot, days, timezone);

      if (snapshot.status !== 'authenticated' || !accessToken) {
        cache = null;
        return buildFallback(days, timezone);
      }

      const now = Date.now();
      if (!args.force && cache?.key === key && now - cache.fetchedAt < cacheTtlMs) {
        return {
          status: 'cached',
          data: cache.data,
          fetchedAt: new Date(cache.fetchedAt).toISOString()
        };
      }

      const existing = inFlight.get(key);
      if (existing) {
        return existing;
      }

      const request = (async (): Promise<DesktopTranslationDailyUsageResultV1> => {
        try {
          const data = normalizeUsageData(
            await options.client.getDailyUsage(
              { days, timezone },
              {
                accessToken,
                deviceId: snapshot.deviceId,
                userId: snapshot.userId,
                username: snapshot.username
              },
              `desktop-translation-usage-daily-${Date.now()}`
            ),
            days,
            timezone
          );
          const fetchedAt = Date.now();
          cache = {
            key,
            data,
            fetchedAt
          };
          return {
            status: 'fresh',
            data,
            fetchedAt: new Date(fetchedAt).toISOString()
          };
        } catch (error) {
          if (isUnauthorizedError(error)) {
            cache = null;
            throw error;
          }
          const message = error instanceof Error ? error.message : 'translation_daily_usage_failed';
          if (cache?.key === key) {
            return {
              status: 'stale',
              data: cache.data,
              error: message,
              fetchedAt: new Date(cache.fetchedAt).toISOString()
            };
          }
          return buildFallback(days, timezone, message);
        } finally {
          inFlight.delete(key);
        }
      })();

      inFlight.set(key, request);
      return request;
    }
  };
}
