export type DesktopPerformanceSlowOperation = {
  scope: string;
  operation: string;
  durationMs: number;
  thresholdMs: number;
  startedAt: string;
  endedAt: string;
  metadata?: Record<string, string | number | boolean | null>;
};

export type DesktopPerformanceObserver = (entry: DesktopPerformanceSlowOperation) => void;

let observer: DesktopPerformanceObserver | null = null;
let enabled = process.env.KT4_DESKTOP_PERF_DIAGNOSTICS !== '0';

export function setDesktopPerformanceDiagnosticsEnabled(nextEnabled: boolean): void {
  enabled = nextEnabled;
}

export function setDesktopPerformanceObserver(nextObserver: DesktopPerformanceObserver | null): void {
  observer = nextObserver;
}

export function createDesktopPerformanceTimer(scope: string, operation: string, thresholdMs = 250) {
  const startedAtMs = Date.now();
  const startedAt = new Date(startedAtMs).toISOString();
  let finished = false;

  return {
    finish(metadata?: DesktopPerformanceSlowOperation['metadata']): DesktopPerformanceSlowOperation | null {
      if (finished) return null;
      finished = true;
      const endedAtMs = Date.now();
      const durationMs = endedAtMs - startedAtMs;
      if (!enabled || durationMs < thresholdMs) return null;
      const entry: DesktopPerformanceSlowOperation = {
        scope,
        operation,
        durationMs,
        thresholdMs,
        startedAt,
        endedAt: new Date(endedAtMs).toISOString(),
        metadata
      };
      observer?.(entry);
      return entry;
    }
  };
}

export async function measureDesktopPerformance<T>(
  scope: string,
  operation: string,
  task: () => Promise<T>,
  thresholdMs = 250,
  metadata?: DesktopPerformanceSlowOperation['metadata']
): Promise<T> {
  const timer = createDesktopPerformanceTimer(scope, operation, thresholdMs);
  try {
    return await task();
  } finally {
    timer.finish(metadata);
  }
}
