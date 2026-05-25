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
  type Kt4ClientLanguageV1
} from '@kt4/contracts';

type ClientLanguageRuntimeSnapshot = {
  options: DesktopUiLanguageOption[];
  defaultLocale: DesktopUiLocale;
  configVersion?: string;
  updatedAt?: string;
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

function localSnapshot(): ClientLanguageRuntimeSnapshot {
  return {
    options: [...DESKTOP_UI_LANGUAGE_OPTIONS],
    defaultLocale: DEFAULT_DESKTOP_UI_LOCALE,
    source: 'local'
  };
}

export function createClientLanguageRuntime(options: ClientLanguageRuntimeOptions) {
  let snapshot = localSnapshot();
  let refreshInFlight: Promise<ClientLanguageRuntimeSnapshot> | null = null;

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

  return {
    snapshot() {
      return snapshot;
    },
    restore,
    refresh
  };
}
