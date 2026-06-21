import { mkdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { monitorEventLoopDelay, type IntervalHistogram } from 'node:perf_hooks';
import type {
  DesktopRuntimeDiagnosticEventV1,
  DesktopRuntimePerformanceSnapshotV1,
  DesktopRuntimeProcessMetricV1,
  DesktopRuntimeWebContentsMetricV1,
  DesktopRuntimeWorkspaceBrowserMetricsV1,
  DesktopSystemProcessMemoryV1
} from '@kt4/contracts';

type RuntimeProcessMemoryUsage = {
  rss: number;
  heapTotal: number;
  heapUsed: number;
  external: number;
  arrayBuffers: number;
};

type RuntimeProcessMetricInput = {
  pid?: number;
  type?: string;
  name?: string;
  serviceName?: string;
  cpu?: {
    percentCPUUsage?: number;
    percentCPU?: number;
  };
  memory?: {
    workingSetSize?: number;
    peakWorkingSetSize?: number;
    privateBytes?: number;
    sharedBytes?: number;
  };
};

type RuntimeWindowMetricInput = {
  isDestroyed(): boolean;
  isVisible(): boolean;
};

type RuntimeWebContentsMetricInput = {
  id: number;
  getType?(): string;
  getOSProcessId?(): number;
  getURL?(): string;
  isDestroyed?(): boolean;
  isLoading?(): boolean;
  isCrashed?(): boolean;
};

export type DesktopRuntimePerformanceAdapter = {
  getAppMetrics(): RuntimeProcessMetricInput[];
  getProcessMemory(): RuntimeProcessMemoryUsage;
  getUptimeSeconds(): number;
  getPlatform(): string;
  getArch(): string;
  getPid(): number;
  getUserDataPath(): string;
  getWindows(): RuntimeWindowMetricInput[];
  getWebContents(): RuntimeWebContentsMetricInput[];
  getActiveHandleCount?(): number | undefined;
  getActiveRequestCount?(): number | undefined;
  collectWorkspaceBrowserMetrics?(): DesktopRuntimeWorkspaceBrowserMetricsV1 | undefined;
};

type DesktopRuntimePerformanceMonitorStartOptions = {
  intervalMs?: number;
  maxSamples?: number;
  outputPath?: string;
};

export type DesktopRuntimePerformanceMonitor = {
  collectSnapshot(reason?: string, event?: DesktopRuntimeDiagnosticEventV1): DesktopRuntimePerformanceSnapshotV1;
  recordEvent(reason: string, event?: DesktopRuntimeDiagnosticEventV1): void;
  startFromEnvironment(): void;
  start(options?: DesktopRuntimePerformanceMonitorStartOptions): void;
  stop(): void;
  getOutputPath(): string | null;
};

const RUNTIME_DIAGNOSTICS_DEFAULT_INTERVAL_MS = 60_000;
const RUNTIME_DIAGNOSTICS_MIN_INTERVAL_MS = 10_000;
const RUNTIME_DIAGNOSTICS_DEFAULT_MAX_SAMPLES = 240;
const RUNTIME_DIAGNOSTICS_MIN_MAX_SAMPLES = 5;
const RUNTIME_DIAGNOSTICS_MAX_MAX_SAMPLES = 1440;
const RUNTIME_DIAGNOSTICS_ENABLED_VALUES = new Set(['1', 'true', 'yes', 'on']);

function positiveInteger(value: string | undefined, fallback: number) {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function normalizeIntervalMs(value: number | undefined) {
  const intervalMs = Number.isFinite(value) && value ? Math.floor(value) : RUNTIME_DIAGNOSTICS_DEFAULT_INTERVAL_MS;
  return Math.max(RUNTIME_DIAGNOSTICS_MIN_INTERVAL_MS, intervalMs);
}

function normalizeMaxSamples(value: number | undefined) {
  const maxSamples = Number.isFinite(value) && value ? Math.floor(value) : RUNTIME_DIAGNOSTICS_DEFAULT_MAX_SAMPLES;
  return Math.min(
    Math.max(maxSamples, RUNTIME_DIAGNOSTICS_MIN_MAX_SAMPLES),
    RUNTIME_DIAGNOSTICS_MAX_MAX_SAMPLES
  );
}

function isRuntimeDiagnosticsEnabled(value: string | undefined) {
  return RUNTIME_DIAGNOSTICS_ENABLED_VALUES.has(`${value ?? ''}`.trim().toLowerCase());
}

function metricKilobytesToBytes(value: number | undefined) {
  return Number.isFinite(value) ? Math.max(0, Math.round(Number(value) * 1024)) : undefined;
}

function metricNumber(value: number | undefined) {
  return Number.isFinite(value) ? Number(value) : undefined;
}

function bytesDelta(current: number | undefined, baseline: number | undefined) {
  return Number.isFinite(current) && Number.isFinite(baseline) ? Number(current) - Number(baseline) : undefined;
}

function sanitizeUrlOrigin(value: string | undefined) {
  if (!value) {
    return undefined;
  }
  try {
    const parsed = new URL(value);
    return parsed.origin;
  } catch {
    return 'unknown';
  }
}

function buildDefaultOutputPath(userDataPath: string) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  return path.join(userDataPath, 'diagnostics', `runtime-performance-${stamp}.jsonl`);
}

function collectProcessMemory(adapter: DesktopRuntimePerformanceAdapter, appWorkingSetBytes: number | undefined): DesktopSystemProcessMemoryV1 {
  const memory = adapter.getProcessMemory();
  return {
    rssBytes: memory.rss,
    heapTotalBytes: memory.heapTotal,
    heapUsedBytes: memory.heapUsed,
    externalBytes: memory.external,
    arrayBuffersBytes: memory.arrayBuffers,
    appWorkingSetBytes
  };
}

function collectProcessMetrics(metrics: RuntimeProcessMetricInput[]): DesktopRuntimeProcessMetricV1[] {
  return metrics
    .filter((metric): metric is RuntimeProcessMetricInput & { pid: number } => Number.isFinite(metric.pid))
    .map((metric) => ({
      pid: Number(metric.pid),
      type: metric.type,
      name: metric.name,
      serviceName: metric.serviceName,
      cpuPercent: metricNumber(metric.cpu?.percentCPUUsage ?? metric.cpu?.percentCPU),
      workingSetBytes: metricKilobytesToBytes(metric.memory?.workingSetSize),
      peakWorkingSetBytes: metricKilobytesToBytes(metric.memory?.peakWorkingSetSize),
      privateBytes: metricKilobytesToBytes(metric.memory?.privateBytes),
      sharedBytes: metricKilobytesToBytes(metric.memory?.sharedBytes)
    }));
}

function collectWebContentsMetrics(webContentsItems: RuntimeWebContentsMetricInput[]): DesktopRuntimeWebContentsMetricV1[] {
  return webContentsItems.map((item) => {
    const destroyed = item.isDestroyed?.() ?? false;
    return {
      id: item.id,
      type: item.getType?.(),
      osProcessId: destroyed ? undefined : item.getOSProcessId?.(),
      urlOrigin: destroyed ? undefined : sanitizeUrlOrigin(item.getURL?.()),
      isDestroyed: destroyed,
      isLoading: destroyed ? undefined : item.isLoading?.(),
      isCrashed: destroyed ? undefined : item.isCrashed?.()
    };
  });
}

function collectEventLoopMetrics(histogram: IntervalHistogram | null) {
  if (!histogram || !Number.isFinite(histogram.mean) || histogram.mean <= 0) {
    return undefined;
  }
  const toMs = (nanoseconds: number) => Number.isFinite(nanoseconds) ? Number((nanoseconds / 1_000_000).toFixed(2)) : undefined;
  return {
    meanDelayMs: toMs(histogram.mean),
    maxDelayMs: toMs(histogram.max),
    p50DelayMs: toMs(histogram.percentile(50)),
    p95DelayMs: toMs(histogram.percentile(95)),
    p99DelayMs: toMs(histogram.percentile(99))
  };
}

export function createDesktopRuntimePerformanceMonitor(adapter: DesktopRuntimePerformanceAdapter): DesktopRuntimePerformanceMonitor {
  let timer: NodeJS.Timeout | null = null;
  let outputPath: string | null = null;
  let writeQueue: Promise<void> = Promise.resolve();
  let sampleIndex = 0;
  let firstSnapshot: DesktopRuntimePerformanceSnapshotV1 | null = null;
  let eventLoopHistogram: IntervalHistogram | null = null;
  let maxSamples = RUNTIME_DIAGNOSTICS_DEFAULT_MAX_SAMPLES;
  const recentSnapshots: string[] = [];

  function ensureEventLoopMonitor() {
    if (!eventLoopHistogram) {
      eventLoopHistogram = monitorEventLoopDelay({ resolution: 20 });
      eventLoopHistogram.enable();
    }
  }

  function collectSnapshot(
    reason = 'manual',
    event?: DesktopRuntimeDiagnosticEventV1
  ): DesktopRuntimePerformanceSnapshotV1 {
    sampleIndex += 1;
    const processMetrics = collectProcessMetrics(adapter.getAppMetrics());
    const appWorkingSetBytes = processMetrics.reduce((sum, metric) => sum + (metric.workingSetBytes ?? 0), 0);
    const windows = adapter.getWindows();
    const webContentsItems = collectWebContentsMetrics(adapter.getWebContents());
    const rendererProcessCount = processMetrics.filter((metric) => metric.type === 'Tab' || metric.type === 'Renderer').length;
    const snapshot: DesktopRuntimePerformanceSnapshotV1 = {
      version: 1,
      sampledAt: new Date().toISOString(),
      reason,
      sampleIndex,
      uptimeMs: Math.max(0, Math.round(adapter.getUptimeSeconds() * 1000)),
      platform: adapter.getPlatform(),
      arch: adapter.getArch(),
      pid: adapter.getPid(),
      processMemory: collectProcessMemory(adapter, appWorkingSetBytes),
      appWorkingSetBytes,
      processCount: processMetrics.length,
      rendererProcessCount,
      windowCount: windows.length,
      visibleWindowCount: windows.filter((window) => !window.isDestroyed() && window.isVisible()).length,
      webContentsCount: webContentsItems.length,
      activeHandleCount: adapter.getActiveHandleCount?.(),
      activeRequestCount: adapter.getActiveRequestCount?.(),
      eventLoop: collectEventLoopMetrics(eventLoopHistogram),
      event,
      workspaceBrowser: adapter.collectWorkspaceBrowserMetrics?.(),
      processes: processMetrics,
      webContents: webContentsItems
    };

    if (!firstSnapshot) {
      firstSnapshot = snapshot;
    }
    snapshot.delta = {
      mainRssFromFirstBytes: bytesDelta(snapshot.processMemory.rssBytes, firstSnapshot.processMemory.rssBytes),
      appWorkingSetFromFirstBytes: bytesDelta(snapshot.appWorkingSetBytes, firstSnapshot.appWorkingSetBytes),
      webContentsCountFromFirst: snapshot.webContentsCount - firstSnapshot.webContentsCount,
      processCountFromFirst: snapshot.processCount - firstSnapshot.processCount
    };

    eventLoopHistogram?.reset();
    return snapshot;
  }

  function writeSnapshot(reason: string, event?: DesktopRuntimeDiagnosticEventV1) {
    if (!outputPath) {
      return;
    }
    const snapshot = collectSnapshot(reason, event);
    const serializedSnapshot = JSON.stringify(snapshot);
    recentSnapshots.push(serializedSnapshot);
    while (recentSnapshots.length > maxSamples) {
      recentSnapshots.shift();
    }
    writeQueue = writeQueue
      .then(async () => {
        await mkdir(path.dirname(outputPath as string), { recursive: true });
        await writeFile(outputPath as string, `${recentSnapshots.join(os.EOL)}${os.EOL}`, 'utf8');
      })
      .catch((error) => {
        console.warn('[runtime-performance] failed to write diagnostics sample', {
          outputPath,
          error: error instanceof Error ? error.message : String(error)
        });
      });
  }

  function start(options: DesktopRuntimePerformanceMonitorStartOptions = {}) {
    if (timer) {
      return;
    }
    outputPath = options.outputPath || buildDefaultOutputPath(adapter.getUserDataPath());
    const intervalMs = normalizeIntervalMs(options.intervalMs);
    maxSamples = normalizeMaxSamples(options.maxSamples);
    ensureEventLoopMonitor();
    writeSnapshot('start');
    timer = setInterval(() => writeSnapshot('interval'), intervalMs);
    timer.unref?.();
    console.info('[runtime-performance] diagnostics sampling enabled', {
      intervalMs,
      maxSamples,
      outputPath
    });
  }

  function startFromEnvironment() {
    if (!isRuntimeDiagnosticsEnabled(process.env.KT4_DESKTOP_RUNTIME_DIAGNOSTICS)) {
      return;
    }
    start({
      intervalMs: positiveInteger(process.env.KT4_DESKTOP_RUNTIME_DIAGNOSTICS_INTERVAL_MS, RUNTIME_DIAGNOSTICS_DEFAULT_INTERVAL_MS),
      maxSamples: positiveInteger(process.env.KT4_DESKTOP_RUNTIME_DIAGNOSTICS_MAX_SAMPLES, RUNTIME_DIAGNOSTICS_DEFAULT_MAX_SAMPLES),
      outputPath: process.env.KT4_DESKTOP_RUNTIME_DIAGNOSTICS_PATH
    });
  }

  function stop() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    eventLoopHistogram?.disable();
    eventLoopHistogram = null;
  }

  return {
    collectSnapshot,
    recordEvent: writeSnapshot,
    startFromEnvironment,
    start,
    stop,
    getOutputPath: () => outputPath
  };
}
