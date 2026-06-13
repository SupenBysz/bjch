import {
  DEFAULT_DESKTOP_UI_LOCALE,
  DESKTOP_UI_LANGUAGE_OPTIONS,
  SUPPORTED_DESKTOP_UI_LOCALES,
  isChineseDesktopUiLocale,
  normalizeDesktopUiLocale,
  resolveDesktopUiLanguageOption,
  resolveDesktopUiLocale,
  type DesktopUiLocale
} from '../../../../packages/contracts/src/desktop-ui-locale';
import { resolveDefaultBurmeseText } from './default-burmese-text';

export {
  DEFAULT_DESKTOP_UI_LOCALE,
  DESKTOP_UI_LANGUAGE_OPTIONS,
  SUPPORTED_DESKTOP_UI_LOCALES,
  isChineseDesktopUiLocale,
  normalizeDesktopUiLocale,
  resolveDesktopUiLanguageOption,
  resolveDesktopUiLocale,
  type DesktopUiLocale
};

export function resolveDesktopUiLanguageLabel(locale: DesktopUiLocale, value: string) {
  const normalized = normalizeDesktopUiLocale(value);
  if (!normalized) {
    return isChineseDesktopUiLocale(locale) ? '未设置' : 'Not set';
  }
  const option = resolveDesktopUiLanguageOption(normalized);
  if (locale === 'zh-CN') {
    return option.zh;
  }
  if (locale === 'zh-TW') {
    return option.value === 'zh-CN' ? '簡體中文' : option.nativeName;
  }
  return option.nativeName || option.en;
}

export function resolveDesktopUiGroupLabel(locale: DesktopUiLocale, group: 'asia' | 'west') {
  if (locale === 'zh-CN') {
    return group === 'asia' ? '亚洲' : '欧美';
  }
  if (locale === 'zh-TW') {
    return group === 'asia' ? '亞洲' : '歐美';
  }
  return group === 'asia' ? 'Asia' : 'Europe / Americas';
}

export function resolveDateTimeLocale(locale: DesktopUiLocale) {
  return locale;
}

export type DesktopUiLocalizedText = Partial<Record<DesktopUiLocale, string>> & {
  'zh-CN': string;
  'en-US': string;
};

export function resolveDesktopUiLocalizedText(locale: DesktopUiLocale, values: DesktopUiLocalizedText) {
  if (locale === 'my') {
    return values.my ?? resolveDefaultBurmeseText(values) ?? values['zh-CN'] ?? values['en-US'];
  }
  return values[locale] ?? values['en-US'];
}

export function resolveDesktopUiBinaryValue<ChineseValue, EnglishValue>(
  locale: DesktopUiLocale,
  chineseValue: ChineseValue,
  englishValue: EnglishValue
): ChineseValue | EnglishValue {
  return isChineseDesktopUiLocale(locale) ? chineseValue : englishValue;
}
