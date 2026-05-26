import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { AuthClient } from '@kt4/communication';
import {
  DEFAULT_DESKTOP_UI_LOCALE,
  DESKTOP_UI_LANGUAGE_OPTIONS,
  normalizeDesktopUiLocale,
  type DesktopUiLanguageOption,
  type DesktopUiLocale,
  type Kt4ClientLanguageConfigV1,
  type Kt4ClientLanguageMessagesBundleV1,
  type Kt4ClientLanguageV1
} from '@kt4/contracts';

type ClientLanguageRuntimeSnapshot = {
  options: DesktopUiLanguageOption[];
  defaultLocale: DesktopUiLocale;
  configVersion?: string;
  updatedAt?: string;
  source: 'local' | 'cache' | 'remote';
};

export type ClientLanguageMessagesSnapshot = {
  locale: DesktopUiLocale;
  version?: string;
  hash?: string;
  messageCount: number;
  publishedAt?: string;
  fallbackLocale?: string;
  messages: Record<string, string>;
  source: 'local' | 'cache' | 'remote';
};

type ClientLanguageRuntimeOptions = {
  authClient: AuthClient;
  appVersion: string;
  cacheFilePath: string | (() => string);
};

type CachedClientLanguageConfig = Kt4ClientLanguageConfigV1 & {
  cachedAt?: string;
};

type CachedClientLanguageMessages = {
  bundles: Record<string, Kt4ClientLanguageMessagesBundleV1 & { cachedAt?: string }>;
};

const LOCAL_LANGUAGE_OPTION_INDEX = new Map(DESKTOP_UI_LANGUAGE_OPTIONS.map((item) => [item.value, item]));

function normalizeResourceStatus(value: unknown) {
  const normalized = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return normalized || 'ready';
}

function parseVersion(value: string) {
  const match = value.trim().match(/\d+(?:\.\d+)*/);
  if (!match) {
    return [];
  }
  return match[0].split('.').map((part) => Number.parseInt(part, 10) || 0);
}

function isVersionAtLeast(current: string, minimum: string) {
  const min = parseVersion(minimum);
  if (min.length === 0) {
    return true;
  }
  const cur = parseVersion(current);
  for (let i = 0; i < min.length; i += 1) {
    const currentPart = cur[i] ?? 0;
    const minimumPart = min[i] ?? 0;
    if (currentPart > minimumPart) {
      return true;
    }
    if (currentPart < minimumPart) {
      return false;
    }
  }
  return true;
}

function toLanguageOption(language: Kt4ClientLanguageV1, appVersion: string): DesktopUiLanguageOption | null {
  const locale = normalizeDesktopUiLocale(language.code);
  if (!locale || language.enabled === false || normalizeResourceStatus(language.resourceStatus) !== 'ready') {
    return null;
  }
  if (language.minClientVersion && !isVersionAtLeast(appVersion, language.minClientVersion)) {
    return null;
  }
  const local = LOCAL_LANGUAGE_OPTION_INDEX.get(locale);
  if (!local) {
    return null;
  }
  return {
    value: locale,
    nativeName: language.nativeName?.trim() || local.nativeName,
    zh: language.nameZh?.trim() || local.zh,
    en: language.nameEn?.trim() || local.en,
    group: language.group === 'west' ? 'west' : 'asia'
  };
}

function normalizeClientLanguageConfig(
  config: Kt4ClientLanguageConfigV1 | undefined,
  appVersion: string,
  source: ClientLanguageRuntimeSnapshot['source']
): ClientLanguageRuntimeSnapshot | null {
  if (!config || !Array.isArray(config.languages)) {
    return null;
  }
  const seen = new Set<DesktopUiLocale>();
  const options = config.languages
    .map((language) => toLanguageOption(language, appVersion))
    .filter((item): item is DesktopUiLanguageOption => Boolean(item))
    .filter((item) => {
      if (seen.has(item.value)) {
        return false;
      }
      seen.add(item.value);
      return true;
    });
  if (options.length === 0) {
    return null;
  }
  const defaultLocale = normalizeDesktopUiLocale(config.defaultLocale) ?? DEFAULT_DESKTOP_UI_LOCALE;
  return {
    options,
    defaultLocale: options.some((item) => item.value === defaultLocale) ? defaultLocale : options[0].value,
    configVersion: config.configVersion,
    updatedAt: config.updatedAt,
    source
  };
}

function resolveCacheFilePath(value: ClientLanguageRuntimeOptions['cacheFilePath']) {
  return typeof value === 'function' ? value() : value;
}

function resolveMessagesCacheFilePath(value: ClientLanguageRuntimeOptions['cacheFilePath']) {
  const cacheFilePath = resolveCacheFilePath(value);
  return cacheFilePath.replace(/\.json$/i, '-messages.json');
}

function localSnapshot(): ClientLanguageRuntimeSnapshot {
  return {
    options: [...DESKTOP_UI_LANGUAGE_OPTIONS],
    defaultLocale: DEFAULT_DESKTOP_UI_LOCALE,
    source: 'local'
  };
}

function normalizeMessagesBundle(
  locale: DesktopUiLocale,
  bundle: Kt4ClientLanguageMessagesBundleV1 | undefined,
  source: ClientLanguageMessagesSnapshot['source']
): ClientLanguageMessagesSnapshot {
  const messages =
    bundle?.messages && typeof bundle.messages === 'object' && !Array.isArray(bundle.messages)
      ? Object.fromEntries(
          Object.entries(bundle.messages).filter(
            ([key, value]) => typeof key === 'string' && typeof value === 'string' && value.trim() !== ''
          )
        )
      : {};
  return {
    locale,
    version: bundle?.version,
    hash: bundle?.hash,
    messageCount: Object.keys(messages).length,
    publishedAt: bundle?.publishedAt,
    fallbackLocale: bundle?.fallbackLocale,
    messages,
    source
  };
}

export function createClientLanguageRuntime(options: ClientLanguageRuntimeOptions) {
  let snapshot = localSnapshot();
  let refreshInFlight: Promise<ClientLanguageRuntimeSnapshot> | null = null;
  const messageSnapshots = new Map<DesktopUiLocale, ClientLanguageMessagesSnapshot>();
  let messagesRestoreInFlight: Promise<void> | null = null;

  async function persist(config: Kt4ClientLanguageConfigV1) {
    const payload: CachedClientLanguageConfig = {
      ...config,
      cachedAt: new Date().toISOString()
    };
    const cacheFilePath = resolveCacheFilePath(options.cacheFilePath);
    await mkdir(path.dirname(cacheFilePath), { recursive: true });
    await writeFile(cacheFilePath, JSON.stringify(payload, null, 2), 'utf8');
  }

  async function restore() {
    try {
      const raw = await readFile(resolveCacheFilePath(options.cacheFilePath), 'utf8');
      const parsed = JSON.parse(raw) as CachedClientLanguageConfig;
      const next = normalizeClientLanguageConfig(parsed, options.appVersion, 'cache');
      if (next) {
        snapshot = next;
      }
    } catch {
      snapshot = localSnapshot();
    }
    return snapshot;
  }

  async function persistMessages(locale: DesktopUiLocale, bundle: Kt4ClientLanguageMessagesBundleV1) {
    const cacheFilePath = resolveMessagesCacheFilePath(options.cacheFilePath);
    let cached: CachedClientLanguageMessages = { bundles: {} };
    try {
      cached = JSON.parse(await readFile(cacheFilePath, 'utf8')) as CachedClientLanguageMessages;
    } catch {
      cached = { bundles: {} };
    }
    cached.bundles = {
      ...(cached.bundles ?? {}),
      [locale]: {
        ...bundle,
        cachedAt: new Date().toISOString()
      }
    };
    await mkdir(path.dirname(cacheFilePath), { recursive: true });
    await writeFile(cacheFilePath, JSON.stringify(cached, null, 2), 'utf8');
  }

  async function restoreMessages() {
    if (messagesRestoreInFlight) {
      return messagesRestoreInFlight;
    }
    messagesRestoreInFlight = (async () => {
      try {
        const raw = await readFile(resolveMessagesCacheFilePath(options.cacheFilePath), 'utf8');
        const parsed = JSON.parse(raw) as CachedClientLanguageMessages;
        for (const [rawLocale, bundle] of Object.entries(parsed.bundles ?? {})) {
          const locale = normalizeDesktopUiLocale(rawLocale);
          if (!locale) {
            continue;
          }
          messageSnapshots.set(locale, normalizeMessagesBundle(locale, bundle, 'cache'));
        }
      } catch {
        // Cache is optional. Built-in renderer dictionaries remain the fallback.
      } finally {
        messagesRestoreInFlight = null;
      }
    })();
    return messagesRestoreInFlight;
  }

  async function refresh(correlationId = 'desktop-client-languages-refresh') {
    if (refreshInFlight) {
      return refreshInFlight;
    }
    refreshInFlight = (async () => {
      try {
        const config = await options.authClient.getClientLanguages(correlationId);
        const next = normalizeClientLanguageConfig(config, options.appVersion, 'remote');
        if (next) {
          snapshot = next;
          await persist(config);
        }
      } catch (error) {
        console.warn(
          '[client-languages] refresh failed; using cached or local languages',
          error instanceof Error ? error.message : String(error)
        );
      } finally {
        refreshInFlight = null;
      }
      return snapshot;
    })();
    return refreshInFlight;
  }

  async function messages(localeValue: string | DesktopUiLocale, correlationId = 'desktop-client-language-messages') {
    const locale = normalizeDesktopUiLocale(localeValue) ?? snapshot.defaultLocale ?? DEFAULT_DESKTOP_UI_LOCALE;
    await restoreMessages();
    try {
      const cached = messageSnapshots.get(locale);
      const manifest = await options.authClient.getClientLanguageMessagesManifest(locale, `${correlationId}-manifest`);
      if (cached && manifest.hash && cached.hash === manifest.hash) {
        return cached;
      }
      const bundle = await options.authClient.getClientLanguageMessages(locale, correlationId);
      const next = normalizeMessagesBundle(locale, bundle, 'remote');
      messageSnapshots.set(locale, next);
      await persistMessages(locale, bundle);
      return next;
    } catch (error) {
      console.warn(
        '[client-languages] message refresh failed; using cached or built-in messages',
        error instanceof Error ? error.message : String(error)
      );
      return messageSnapshots.get(locale) ?? normalizeMessagesBundle(locale, undefined, 'local');
    }
  }

  return {
    snapshot() {
      return snapshot;
    },
    restore,
    refresh,
    messages
  };
}
