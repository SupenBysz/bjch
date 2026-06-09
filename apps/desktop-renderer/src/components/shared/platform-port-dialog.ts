import { isChineseDesktopUiLocale } from '../../i18n/locales';
import type {
  DesktopPlatformInstanceV1,
  DesktopPlatformPortDialogDraftV1
} from '@kt4/contracts';

export type Locale = import('../../i18n/locales').DesktopUiLocale;

const PORT_TIMEZONE_FALLBACK_OPTIONS = [
  'UTC',
  'Asia/Shanghai',
  'Asia/Tokyo',
  'Asia/Dubai',
  'Asia/Singapore',
  'Asia/Bangkok',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Paris',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'America/Sao_Paulo',
  'Africa/Johannesburg',
  'Australia/Sydney'
];

const PORT_TIMEZONE_OPTIONS = (() => {
  const intlWithSupportedValues = Intl as typeof Intl & {
    supportedValuesOf?: (key: string) => string[];
  };
  const runtimeOptions =
    typeof intlWithSupportedValues.supportedValuesOf === 'function'
      ? intlWithSupportedValues.supportedValuesOf('timeZone')
      : [];
  const merged = Array.from(new Set([...runtimeOptions, ...PORT_TIMEZONE_FALLBACK_OPTIONS]));
  return ['system', ...merged.filter((option) => option !== 'system').sort((left, right) => left.localeCompare(right))];
})();

const PORT_TIMEZONE_GROUP_ORDER = ['asia', 'europe', 'americas', 'middle-east', 'africa', 'oceania', 'global'] as const;
const PORT_TIMEZONE_GROUP_META: Record<(typeof PORT_TIMEZONE_GROUP_ORDER)[number], { zh: string; en: string }> = {
  asia: { zh: '亚洲', en: 'Asia' },
  europe: { zh: '欧洲', en: 'Europe' },
  americas: { zh: '美洲', en: 'Americas' },
  'middle-east': { zh: '中东', en: 'Middle East' },
  africa: { zh: '非洲', en: 'Africa' },
  oceania: { zh: '大洋洲', en: 'Oceania' },
  global: { zh: '全球 / 其它', en: 'Global / Other' }
};

function resolveTimezoneGroupId(timezone: string): (typeof PORT_TIMEZONE_GROUP_ORDER)[number] {
  if (timezone.startsWith('Europe/')) {
    return 'europe';
  }
  if (timezone.startsWith('Africa/')) {
    return 'africa';
  }
  if (timezone.startsWith('America/')) {
    return 'americas';
  }
  if (timezone.startsWith('Australia/') || timezone.startsWith('Pacific/')) {
    return 'oceania';
  }
  if (
    timezone.startsWith('Asia/Dubai') ||
    timezone.startsWith('Asia/Riyadh') ||
    timezone.startsWith('Asia/Baghdad') ||
    timezone.startsWith('Asia/Tehran') ||
    timezone.startsWith('Asia/Jerusalem') ||
    timezone.startsWith('Asia/Tel_Aviv') ||
    timezone.startsWith('Asia/Beirut') ||
    timezone.startsWith('Asia/Amman') ||
    timezone.startsWith('Asia/Damascus') ||
    timezone.startsWith('Asia/Muscat') ||
    timezone.startsWith('Asia/Aden') ||
    timezone.startsWith('Asia/Bahrain') ||
    timezone.startsWith('Asia/Qatar') ||
    timezone.startsWith('Asia/Kuwait') ||
    timezone.startsWith('Asia/Gaza') ||
    timezone.startsWith('Asia/Hebron')
  ) {
    return 'middle-east';
  }
  if (timezone.startsWith('Asia/')) {
    return 'asia';
  }
  return 'global';
}

export const PORT_TIMEZONE_GROUPS = PORT_TIMEZONE_GROUP_ORDER.map((id) => ({
  id,
  ...PORT_TIMEZONE_GROUP_META[id],
  options: PORT_TIMEZONE_OPTIONS.filter((option) => option !== 'system' && resolveTimezoneGroupId(option) === id)
})).filter((group) => group.options.length > 0);

export const PORT_TIMEZONE_VALUE_SET = new Set(PORT_TIMEZONE_OPTIONS);
export const PORT_PROXY_ASSIGNMENT_OPTIONS = ['direct', 'auto', 'manual'] as const;
export const PORT_PROXY_OPTIONS = ['direct', 'inherit-client'];
export const PORT_REMARK_COLORS = ['#ff4d4f', '#fa8c16', '#13c2c2', '#2f54eb', '#722ed1', '#7cb305'];
export const PORT_SOURCE_URLS: Record<string, string> = {
  whatsapp: 'https://web.whatsapp.com',
  facebook: 'https://www.facebook.com/messages',
  messenger: 'https://www.messenger.com',
  telegram: 'https://web.telegram.org',
  'telegram-cn': 'https://web.telegram.org',
  line: 'https://line.me',
  tiktok: 'https://www.tiktok.com/messages',
  'google-voice': 'https://voice.google.com',
  instagram: 'https://www.instagram.com/direct/inbox',
  skype: 'https://web.skype.com',
  chatgpt: 'https://chat.openai.com',
  custom: '',
  'ip-check': 'https://ipinfo.io',
  'group-create': ''
};

const MANAGED_BROWSER_USER_AGENT_FALLBACK_CHROME_MAJOR = 140;
type PortUserAgentBrowser = 'chrome' | 'edge';
type PortUserAgentSystem = 'windows' | 'macos' | 'linux';

export type PortUserAgentPreset = {
  id: string;
  browser: PortUserAgentBrowser;
  system: PortUserAgentSystem;
  zh: string;
  en: string;
};

export const PORT_USER_AGENT_PRESETS: PortUserAgentPreset[] = [
  { id: 'windows-chrome', browser: 'chrome', system: 'windows', zh: 'Win Chrome', en: 'Win Chrome' },
  { id: 'macos-chrome', browser: 'chrome', system: 'macos', zh: 'Mac Chrome', en: 'Mac Chrome' },
  { id: 'windows-edge', browser: 'edge', system: 'windows', zh: 'Win Edge', en: 'Win Edge' },
  { id: 'linux-chrome', browser: 'chrome', system: 'linux', zh: 'Linux Chrome', en: 'Linux Chrome' }
];

function resolveManagedBrowserChromeMajorVersion() {
  const userAgent = typeof navigator === 'undefined' ? '' : navigator.userAgent;
  const matched = userAgent.match(/(?:Chrome|Chromium|Edg)\/(\d+)/i);
  const parsed = Number.parseInt(matched?.[1] ?? '', 10);
  if (Number.isFinite(parsed) && parsed >= 100) {
    return parsed;
  }
  return MANAGED_BROWSER_USER_AGENT_FALLBACK_CHROME_MAJOR;
}

function buildManagedBrowserUserAgents(chromeMajor = resolveManagedBrowserChromeMajorVersion()) {
  return PORT_USER_AGENT_PRESETS.map((preset) => buildManagedBrowserUserAgent(preset, chromeMajor));
}

const SAMPLE_USER_AGENTS = buildManagedBrowserUserAgents();

export function buildManagedBrowserUserAgent(
  preset: Pick<PortUserAgentPreset, 'browser' | 'system'>,
  chromeMajor = resolveManagedBrowserChromeMajorVersion()
) {
  const version = `${chromeMajor}.0.0.0`;
  const systemToken =
    preset.system === 'windows'
      ? 'Windows NT 10.0; Win64; x64'
      : preset.system === 'macos'
        ? 'Macintosh; Intel Mac OS X 14_4'
        : 'X11; Linux x86_64';
  const browserToken = preset.browser === 'edge' ? `Chrome/${version} Safari/537.36 Edg/${version}` : `Chrome/${version} Safari/537.36`;
  return `Mozilla/5.0 (${systemToken}) AppleWebKit/537.36 (KHTML, like Gecko) ${browserToken}`;
}

export function resolvePresetUserAgent(presetId: string) {
  const preset = PORT_USER_AGENT_PRESETS.find((item) => item.id === presetId) ?? PORT_USER_AGENT_PRESETS[0];
  return buildManagedBrowserUserAgent(preset);
}

export function resolveDefaultPortName(platformLabel: string, nextIndex: number) {
  return nextIndex <= 1 ? platformLabel : `${platformLabel} ${nextIndex}`;
}

export function resolveDefaultPortDraft(
  platformId: string,
  platformLabel: string,
  nextIndex: number
): DesktopPlatformPortDialogDraftV1 {
  return {
    displayName: resolveDefaultPortName(platformLabel, nextIndex),
    remark: '',
    remarkColor: PORT_REMARK_COLORS[0],
    accountLanguage: 'zh-CN',
    customerLanguage: 'en-US',
    sourceUrl: PORT_SOURCE_URLS[platformId] ?? '',
    proxyMode: 'direct',
    proxyAssignmentMode: 'direct',
    manualProxyId: '',
    userAgent: SAMPLE_USER_AGENTS[0],
    timezone: 'system',
    geoLocation: ''
  };
}

export function mapInstanceToPortDraft(instance: DesktopPlatformInstanceV1): DesktopPlatformPortDialogDraftV1 {
  return {
    displayName: instance.displayName,
    remark: instance.remark ?? '',
    remarkColor: instance.remarkColor ?? PORT_REMARK_COLORS[0],
    accountLanguage: instance.accountLanguage ?? '',
    customerLanguage: instance.customerLanguage ?? '',
    sourceUrl: instance.sourceUrl ?? PORT_SOURCE_URLS[instance.platform] ?? '',
    proxyMode: instance.proxyMode ?? 'direct',
    proxyAssignmentMode: instance.proxyAssignmentMode ?? (instance.proxyMode === 'inherit-client' ? 'auto' : 'direct'),
    manualProxyId: instance.manualProxyId ?? '',
    userAgent: instance.userAgent ?? SAMPLE_USER_AGENTS[0],
    timezone: instance.timezone ?? 'system',
    geoLocation: instance.geoLocation ?? ''
  };
}

export function pickRandomUserAgent(currentValue: string) {
  const candidates = SAMPLE_USER_AGENTS.filter((item) => item !== currentValue);
  if (!candidates.length) {
    return currentValue;
  }
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function formatDetectedGeoLocation(position: GeolocationPosition, locale: Locale) {
  const latitude = position.coords.latitude.toFixed(6);
  const longitude = position.coords.longitude.toFixed(6);
  const accuracy = Math.max(1, Math.round(position.coords.accuracy));
  return isChineseDesktopUiLocale(locale)
    ? `纬度 ${latitude}，经度 ${longitude}（±${accuracy}m）`
    : `Lat ${latitude}, Lng ${longitude} (±${accuracy}m)`;
}

export async function resolveAutoRecognizedGeo(locale: Locale, currentGeoLocation: string) {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'system';
  if (typeof navigator === 'undefined') {
    return {
      timezone: timeZone,
      geoLocation: currentGeoLocation,
      error: isChineseDesktopUiLocale(locale) ? '当前环境不支持地理位置自动识别' : 'This environment does not support geolocation detection'
    };
  }

  const permissionsApi = (navigator as Navigator & {
    permissions?: {
      query: (descriptor: PermissionDescriptor) => Promise<{ state: PermissionState }>;
    };
  }).permissions;

  if (permissionsApi?.query) {
    try {
      const status = await permissionsApi.query({ name: 'geolocation' as PermissionName });
      if (status.state === 'denied') {
        return {
          timezone: timeZone,
          geoLocation: currentGeoLocation,
          error: isChineseDesktopUiLocale(locale) ? '当前系统未允许定位权限' : 'Location permission is blocked by the system'
        };
      }
    } catch {
      // best effort
    }
  }

  if (!navigator.geolocation) {
    return {
      timezone: timeZone,
      geoLocation: currentGeoLocation,
      error: isChineseDesktopUiLocale(locale) ? '当前环境不支持地理位置自动识别' : 'This environment does not support geolocation detection'
    };
  }

  try {
    const position = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: false,
        timeout: 15000,
        maximumAge: 600000
      });
    });

    return {
      timezone: timeZone,
      geoLocation: formatDetectedGeoLocation(position, locale)
    };
  } catch (geoError) {
    const message =
      geoError instanceof GeolocationPositionError
        ? geoError.code === geoError.PERMISSION_DENIED
          ? isChineseDesktopUiLocale(locale)
            ? '需要允许定位权限后才能自动识别'
            : 'Location permission is required for auto detect'
          : geoError.code === geoError.TIMEOUT
            ? isChineseDesktopUiLocale(locale)
              ? '自动识别超时，请稍后重试'
              : 'Auto detect timed out, please try again'
            : isChineseDesktopUiLocale(locale)
              ? '无法自动识别当前位置'
              : 'Unable to detect the current location'
        : isChineseDesktopUiLocale(locale)
          ? '无法自动识别当前位置'
          : 'Unable to detect the current location';

    return {
      timezone: timeZone,
      geoLocation: currentGeoLocation,
      error: message
    };
  }
}
