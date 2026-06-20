export interface DesktopTranslationDailyUsageRangeV1 {
  days: number;
  timezone: string;
  startDate: string;
  endDate: string;
}

export interface DesktopTranslationDailyUsageLatencyV1 {
  minLatencyMs: number;
  maxLatencyMs: number;
  averageLatencyMs: number;
  latencySampleCount: number;
}

export interface DesktopTranslationDailyUsagePointV1 {
  date: string;
  chargedCharCount: number;
  billableCharCount: number;
  translationCount: number;
  successCount: number;
  failedCount: number;
  failureRate: number;
  latency: DesktopTranslationDailyUsageLatencyV1;
}

export interface DesktopTranslationDailyUsageSummaryV1 {
  totalChargedCharCount: number;
  todayChargedCharCount: number;
  averageDailyChargedCharCount: number;
  totalBillableCharCount: number;
  totalTranslationCount: number;
  totalSuccessCount: number;
  totalFailedCount: number;
  failureRate: number;
  latency: DesktopTranslationDailyUsageLatencyV1;
}

export interface DesktopTranslationDailyUsageV1 {
  range: DesktopTranslationDailyUsageRangeV1;
  points: DesktopTranslationDailyUsagePointV1[];
  summary: DesktopTranslationDailyUsageSummaryV1;
  generatedAt: string;
}

export interface DesktopTranslationDailyUsageRequestV1 {
  days?: number;
  timezone?: string;
  force?: boolean;
}

export type DesktopTranslationDailyUsageResultStatusV1 = 'fresh' | 'cached' | 'stale' | 'fallback';

export interface DesktopTranslationDailyUsageResultV1 {
  status: DesktopTranslationDailyUsageResultStatusV1;
  data: DesktopTranslationDailyUsageV1;
  error?: string;
  fetchedAt?: string;
}
