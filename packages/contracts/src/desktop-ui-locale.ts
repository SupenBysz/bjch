export const SUPPORTED_DESKTOP_UI_LOCALES = [
  'zh-CN',
  'en-US',
  'zh-TW',
  'ja-JP',
  'ko-KR',
  'th-TH',
  'vi-VN',
  'id-ID',
  'es-ES',
  'pt-BR'
] as const;

export type DesktopUiLocale = (typeof SUPPORTED_DESKTOP_UI_LOCALES)[number];

export const DEFAULT_DESKTOP_UI_LOCALE: DesktopUiLocale = 'zh-CN';

export type DesktopUiLanguageOption = {
  value: DesktopUiLocale;
  nativeName: string;
  zh: string;
  en: string;
  group: 'asia' | 'west';
};

export const DESKTOP_UI_LANGUAGE_OPTIONS: DesktopUiLanguageOption[] = [
  { value: 'zh-CN', nativeName: '简体中文', zh: '简体中文', en: 'Simplified Chinese', group: 'asia' },
  { value: 'en-US', nativeName: 'English', zh: '英语（美国）', en: 'English (US)', group: 'west' },
  { value: 'zh-TW', nativeName: '繁體中文', zh: '繁體中文', en: 'Traditional Chinese', group: 'asia' },
  { value: 'ja-JP', nativeName: '日本語', zh: '日语', en: 'Japanese', group: 'asia' },
  { value: 'ko-KR', nativeName: '한국어', zh: '韩语', en: 'Korean', group: 'asia' },
  { value: 'th-TH', nativeName: 'ไทย', zh: '泰语', en: 'Thai', group: 'asia' },
  { value: 'vi-VN', nativeName: 'Tiếng Việt', zh: '越南语', en: 'Vietnamese', group: 'asia' },
  { value: 'id-ID', nativeName: 'Bahasa Indonesia', zh: '印尼语', en: 'Indonesian', group: 'asia' },
  { value: 'es-ES', nativeName: 'Español', zh: '西班牙语', en: 'Spanish', group: 'west' },
  { value: 'pt-BR', nativeName: 'Português', zh: '葡萄牙语（巴西）', en: 'Portuguese (BR)', group: 'west' }
];

const DESKTOP_UI_LOCALE_SET = new Set<string>(SUPPORTED_DESKTOP_UI_LOCALES);

export function normalizeDesktopUiLocale(value: unknown): DesktopUiLocale | null {
  if (typeof value !== 'string') {
    return null;
  }
  const normalized = value.trim();
  if (DESKTOP_UI_LOCALE_SET.has(normalized)) {
    return normalized as DesktopUiLocale;
  }
  const lowered = normalized.toLowerCase();
  if (lowered === 'zh' || lowered === 'zh-cn' || lowered === 'zh-hans') {
    return 'zh-CN';
  }
  if (lowered === 'zh-tw' || lowered === 'zh-hant') {
    return 'zh-TW';
  }
  if (lowered === 'en' || lowered === 'en-us' || lowered === 'en-gb') {
    return 'en-US';
  }
  return null;
}

export function resolveDesktopUiLocale(value: unknown, fallback: DesktopUiLocale = DEFAULT_DESKTOP_UI_LOCALE): DesktopUiLocale {
  return normalizeDesktopUiLocale(value) ?? fallback;
}

export function isChineseDesktopUiLocale(locale: DesktopUiLocale | string | null | undefined) {
  return locale === 'zh-CN' || locale === 'zh-TW';
}

export function resolveDesktopUiLanguageOption(locale: DesktopUiLocale) {
  return DESKTOP_UI_LANGUAGE_OPTIONS.find((option) => option.value === locale) ?? DESKTOP_UI_LANGUAGE_OPTIONS[0];
}
