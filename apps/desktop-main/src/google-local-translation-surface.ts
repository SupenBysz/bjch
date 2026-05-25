export type GoogleLocalTranslationSurfaceState = 'idle' | 'loading' | 'ready' | 'busy' | 'failed';

export interface GoogleLocalTranslationSurfaceLanguagePair {
  sourceLanguage?: string | null;
  targetLanguage: string;
}

export interface GoogleLocalTranslationSurfaceWindowLike {
  loadURL(url: string): Promise<unknown>;
  destroy(): void;
  isDestroyed(): boolean;
  once(event: 'closed', listener: () => void): this;
  webContents: {
    getURL(): string;
    isDestroyed(): boolean;
    executeJavaScript<T = unknown>(code: string, userGesture?: boolean): Promise<T>;
  };
}

export interface GoogleLocalTranslationSurfaceExecutionContext {
  window: GoogleLocalTranslationSurfaceWindowLike;
  webContents: GoogleLocalTranslationSurfaceWindowLike['webContents'];
  url: string;
}

export interface GoogleLocalTranslationSurfaceSnapshot {
  state: GoogleLocalTranslationSurfaceState;
  configuredLoadTimeoutMs: number;
  configuredExecutionTimeoutMs: number;
  createdWindowCount: number;
  loadCount: number;
  lastLoadedUrl?: string;
  lastReadyAt?: string;
  lastError?: string;
  activeRequestId?: string;
}

export interface GoogleLocalTranslationSurfaceManager {
  ensureReady(pair: GoogleLocalTranslationSurfaceLanguagePair): Promise<GoogleLocalTranslationSurfaceExecutionContext>;
  execute<T>(args: {
    requestId: string;
    pair: GoogleLocalTranslationSurfaceLanguagePair;
    executor: (context: GoogleLocalTranslationSurfaceExecutionContext) => Promise<T>;
  }): Promise<T>;
  snapshot(): GoogleLocalTranslationSurfaceSnapshot;
  destroy(): Promise<void>;
}

export interface GoogleLocalTranslationSurfaceManagerOptions {
  createWindow: () => GoogleLocalTranslationSurfaceWindowLike;
  now?: () => number;
  loadTimeoutMs?: number;
  executionTimeoutMs?: number;
}

const GOOGLE_TRANSLATE_BASE_URL = 'https://translate.google.com/';
const DEFAULT_LOAD_TIMEOUT_MS = 12_000;
const DEFAULT_EXECUTION_TIMEOUT_MS = 8_000;

const GOOGLE_TRANSLATE_VARIANT_LANGUAGE_CODES = new Set([
  'fr-CA',
  'mni-Mtei',
  'ms-Arab',
  'pa-Arab',
  'pt-BR',
  'pt-PT',
  'zh-CN',
  'zh-TW'
]);

const GOOGLE_TRANSLATE_LANGUAGE_CODE_ALIASES: Record<string, string> = {
  fil: 'fil',
  he: 'he',
  iw: 'he',
  jv: 'jw',
  jw: 'jw',
  tl: 'fil',
  zh: 'zh-CN',
  'zh-cn': 'zh-CN',
  'zh-hans': 'zh-CN',
  'zh-hans-cn': 'zh-CN',
  'zh-hant': 'zh-TW',
  'zh-hant-hk': 'zh-TW',
  'zh-hant-tw': 'zh-TW',
  'zh-hk': 'zh-TW',
  'zh-tw': 'zh-TW'
};

function createTimeoutError(code: string) {
  const error = new Error(code);
  error.name = 'TimeoutError';
  return error;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, timeoutCode: string) {
  if (timeoutMs <= 0) {
    return promise;
  }

  let timer: NodeJS.Timeout | null = null;
  const timeoutPromise = new Promise<T>((_, reject) => {
    timer = setTimeout(() => {
      reject(createTimeoutError(timeoutCode));
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) {
      clearTimeout(timer);
    }
  });
}

export function normalizeGoogleTranslateLanguageCode(input?: string | null) {
  const normalized = `${input ?? ''}`
    .trim()
    .replace(/_/g, '-')
    .toLowerCase();

  if (!normalized) {
    return null;
  }

  if (normalized === 'auto') {
    return 'auto';
  }

  const alias = GOOGLE_TRANSLATE_LANGUAGE_CODE_ALIASES[normalized];
  if (alias) {
    return alias;
  }

  const segments = normalized.split('-').filter(Boolean);
  const [language] = segments;
  if (!language) {
    return null;
  }

  if (segments.length === 1) {
    return language;
  }

  const formattedSegments = segments.map((segment, index) => {
    if (index === 0) {
      return segment;
    }
    if (segment.length === 4) {
      return `${segment.charAt(0).toUpperCase()}${segment.slice(1).toLowerCase()}`;
    }
    return segment.toUpperCase();
  });
  const formattedCode = formattedSegments.join('-');
  if (GOOGLE_TRANSLATE_VARIANT_LANGUAGE_CODES.has(formattedCode)) {
    return formattedCode;
  }

  return language;
}

export function buildGoogleTranslateRuntimeUrl(pair: GoogleLocalTranslationSurfaceLanguagePair) {
  const url = new URL(GOOGLE_TRANSLATE_BASE_URL);
  url.searchParams.set('op', 'translate');
  url.searchParams.set('sl', normalizeGoogleTranslateLanguageCode(pair.sourceLanguage) ?? 'auto');
  url.searchParams.set('tl', normalizeGoogleTranslateLanguageCode(pair.targetLanguage) ?? 'en');
  return url.toString();
}

export function createGoogleLocalTranslationSurfaceManager(
  options: GoogleLocalTranslationSurfaceManagerOptions
): GoogleLocalTranslationSurfaceManager {
  const now = options.now ?? (() => Date.now());
  const loadTimeoutMs = options.loadTimeoutMs ?? DEFAULT_LOAD_TIMEOUT_MS;
  const executionTimeoutMs = options.executionTimeoutMs ?? DEFAULT_EXECUTION_TIMEOUT_MS;

  let currentWindow: GoogleLocalTranslationSurfaceWindowLike | null = null;
  let currentUrl: string | null = null;
  let executionTail: Promise<unknown> = Promise.resolve();
  let snapshot: GoogleLocalTranslationSurfaceSnapshot = {
    state: 'idle',
    configuredLoadTimeoutMs: loadTimeoutMs,
    configuredExecutionTimeoutMs: executionTimeoutMs,
    createdWindowCount: 0,
    loadCount: 0
  };

  function clearWindowHandleIfClosed(window: GoogleLocalTranslationSurfaceWindowLike) {
    window.once('closed', () => {
      if (currentWindow === window) {
        currentWindow = null;
        currentUrl = null;
      }
      snapshot = {
        ...snapshot,
        state: snapshot.state === 'busy' ? 'failed' : 'idle'
      };
    });
  }

  function ensureWindow() {
    if (currentWindow && !currentWindow.isDestroyed()) {
      return currentWindow;
    }

    const window = options.createWindow();
    currentWindow = window;
    currentUrl = null;
    snapshot = {
      ...snapshot,
      state: 'idle',
      createdWindowCount: snapshot.createdWindowCount + 1,
      lastError: undefined
    };
    clearWindowHandleIfClosed(window);
    return window;
  }

  async function ensureReady(pair: GoogleLocalTranslationSurfaceLanguagePair) {
    const window = ensureWindow();
    const nextUrl = buildGoogleTranslateRuntimeUrl(pair);
    const loadedUrl = !window.webContents.isDestroyed() ? window.webContents.getURL() : '';

    if (snapshot.state === 'ready' && currentUrl === nextUrl && loadedUrl === nextUrl) {
      return {
        window,
        webContents: window.webContents,
        url: nextUrl
      };
    }

    snapshot = {
      ...snapshot,
      state: 'loading',
      lastError: undefined
    };

    try {
      await withTimeout(window.loadURL(nextUrl), loadTimeoutMs, 'google_local_surface_load_timeout');
      currentUrl = nextUrl;
      snapshot = {
        ...snapshot,
        state: 'ready',
        loadCount: snapshot.loadCount + 1,
        lastLoadedUrl: nextUrl,
        lastReadyAt: new Date(now()).toISOString(),
        lastError: undefined
      };
      return {
        window,
        webContents: window.webContents,
        url: nextUrl
      };
    } catch (error) {
      snapshot = {
        ...snapshot,
        state: 'failed',
        lastError: error instanceof Error ? error.message : String(error)
      };
      throw error;
    }
  }

  return {
    ensureReady,
    async execute({ requestId, pair, executor }) {
      const run = executionTail
        .catch(() => undefined)
        .then(async () => {
          const context = await ensureReady(pair);
          snapshot = {
            ...snapshot,
            state: 'busy',
            activeRequestId: requestId
          };

          try {
            const result = await withTimeout(
              executor(context),
              executionTimeoutMs,
              'google_local_surface_execution_timeout'
            );
            snapshot = {
              ...snapshot,
              state: 'ready',
              activeRequestId: undefined,
              lastError: undefined
            };
            return result;
          } catch (error) {
            snapshot = {
              ...snapshot,
              state: 'failed',
              activeRequestId: undefined,
              lastError: error instanceof Error ? error.message : String(error)
            };
            throw error;
          }
        });
      executionTail = run.catch(() => undefined);
      return run;
    },
    snapshot() {
      return snapshot;
    },
    async destroy() {
      const window = currentWindow;
      currentWindow = null;
      currentUrl = null;
      if (window && !window.isDestroyed()) {
        window.destroy();
      }
      snapshot = {
        ...snapshot,
        state: 'idle',
        activeRequestId: undefined,
        lastError: undefined
      };
    }
  };
}
