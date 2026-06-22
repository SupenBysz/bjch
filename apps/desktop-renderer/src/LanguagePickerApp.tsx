import { useEffect, useMemo, useState } from 'react';
import { IconSearch, IconX } from '@tabler/icons-react';
import { resolveFlagAssetUrl } from './assets/flags/catalog';
import {
  PORT_LANGUAGE_GROUPS,
  resolvePortLanguageFlag,
  resolvePortLanguageGroupLabel,
  resolvePortLanguageLabel
} from './components/shared/port-language';
import { ThemedWindowShell, resolveWindowThemeFromLocation } from './components/shared/window-appearance';
import {
  DESKTOP_UI_LANGUAGE_OPTIONS,
  normalizeDesktopUiLocale,
  resolveDesktopUiGroupLabel,
  resolveDesktopUiLanguageLabel,
  type DesktopUiLocale
} from './i18n/locales';
import { useRemoteDesktopLanguageMessages } from './i18n/remote-messages';
import { t } from './i18n/t';

type Locale = DesktopUiLocale;
type LanguagePickerField = 'account' | 'customer' | 'defaultCustomer' | 'ui';

type UiLanguageOptionView = (typeof DESKTOP_UI_LANGUAGE_OPTIONS)[number];

function parseUiLanguageOptions(value: string | null): UiLanguageOptionView[] {
  if (!value) {
    return DESKTOP_UI_LANGUAGE_OPTIONS;
  }
  try {
    const parsed = JSON.parse(value) as { languages?: unknown } | unknown[];
    const rawItems = Array.isArray(parsed) ? parsed : Array.isArray(parsed.languages) ? parsed.languages : [];
    const seen = new Set<DesktopUiLocale>();
    const options = rawItems
      .map((item) => {
        if (!item || typeof item !== 'object') {
          return null;
        }
        const record = item as Record<string, unknown>;
        const locale = normalizeDesktopUiLocale(record.value ?? record.code);
        if (!locale || seen.has(locale)) {
          return null;
        }
        const local = DESKTOP_UI_LANGUAGE_OPTIONS.find((option) => option.value === locale);
        if (!local) {
          return null;
        }
        seen.add(locale);
        return {
          value: locale,
          nativeName: typeof record.nativeName === 'string' && record.nativeName.trim() ? record.nativeName.trim() : local.nativeName,
          zh: typeof record.zh === 'string' && record.zh.trim() ? record.zh.trim() : local.zh,
          en: typeof record.en === 'string' && record.en.trim() ? record.en.trim() : local.en,
          group: record.group === 'west' ? 'west' : 'asia'
        } satisfies UiLanguageOptionView;
      })
      .filter((item): item is UiLanguageOptionView => Boolean(item));
    return options.length > 0 ? options : DESKTOP_UI_LANGUAGE_OPTIONS;
  } catch {
    return DESKTOP_UI_LANGUAGE_OPTIONS;
  }
}

function buildUiLanguageGroups(items: UiLanguageOptionView[]) {
  return [
    {
      id: 'asia',
      items: items.filter((item) => item.group === 'asia')
    },
    {
      id: 'west',
      items: items.filter((item) => item.group === 'west')
    }
  ] as const;
}

type LanguagePickerGroupView = {
  id: string;
  title: string;
  items: Array<{
    value: string;
    flag: string;
    label: string;
  }>;
};

type LanguagePickerBridgeApi = {
  submitLanguagePicker(args: { value: string }): Promise<void>;
  cancelLanguagePicker(): Promise<void>;
  getUiLanguageMessages?(args: { locale: Locale }): Promise<{ locale: Locale; messages?: Record<string, string> }>;
};

function resolveLocale(value: string | null): Locale {
  return normalizeDesktopUiLocale(value) ?? 'zh-CN';
}

function resolveField(value: string | null): LanguagePickerField {
  if (value === 'ui') {
    return 'ui';
  }
  if (value === 'defaultCustomer') {
    return 'defaultCustomer';
  }
  return value === 'customer' ? 'customer' : 'account';
}

function resolveUiLanguageLabel(locale: Locale, value: string) {
  return resolveDesktopUiLanguageLabel(locale, value);
}

function matchesLabel(
  query: string,
  candidate: { zh: string; en: string; value: string; nativeName?: string },
  localizedLabel: string
) {
  if (!query) {
    return true;
  }

  const normalized = query.trim().toLowerCase();
  return (
    candidate.value.toLowerCase().includes(normalized) ||
    candidate.zh.toLowerCase().includes(normalized) ||
    candidate.en.toLowerCase().includes(normalized) ||
    (candidate.nativeName ?? '').toLowerCase().includes(normalized) ||
    localizedLabel.toLowerCase().includes(normalized)
  );
}

function LanguageFlag({ countryCode }: { countryCode: string }) {
  if (!countryCode) {
    return null;
  }

  const flagUrl = resolveFlagAssetUrl(countryCode);
  return (
    <span
      className="language-picker-item__flag"
      data-country={countryCode}
      aria-hidden="true"
    >
      {flagUrl ? (
        <img
          className="language-picker-item__flag-image"
          src={flagUrl}
          alt=""
          draggable={false}
        />
      ) : (
        <span className="language-picker-item__flag-code">{countryCode}</span>
      )}
    </span>
  );
}

export function LanguagePickerApp() {
  const params = new URLSearchParams(window.location.search);
  const locale = resolveLocale(params.get('locale'));
  const field = resolveField(params.get('field'));
  const selectedValue = params.get('selected') ?? '';
  const uiLanguagesQuery = params.get('uiLanguages');
  const theme = resolveWindowThemeFromLocation();
  const bridge = (window as Window & { kt4Desktop?: LanguagePickerBridgeApi }).kt4Desktop;
  useRemoteDesktopLanguageMessages(bridge, locale);
  const [query, setQuery] = useState('');
  const uiLanguageGroups = useMemo(() => buildUiLanguageGroups(parseUiLanguageOptions(uiLanguagesQuery)), [uiLanguagesQuery]);

  const title = t(locale, `languagePicker.title.${field}`);
  const subtitle = t(locale, `languagePicker.subtitle.${field}`);

  const filteredGroups = useMemo<LanguagePickerGroupView[]>(() => {
    if (field === 'ui') {
      return uiLanguageGroups.map((group) => ({
        id: group.id,
        title: resolveDesktopUiGroupLabel(locale, group.id),
        items: group.items
          .filter((item) => matchesLabel(query, item, resolveUiLanguageLabel(locale, item.value)))
          .map((item) => ({
            value: item.value,
            flag: resolvePortLanguageFlag(item.value),
            label: resolveUiLanguageLabel(locale, item.value)
          }))
      })).filter((group) => group.items.length > 0);
    }

    return PORT_LANGUAGE_GROUPS.map((group) => ({
      id: group.id,
      title: resolvePortLanguageGroupLabel(locale, group),
      items: group.items
        .filter((item) => matchesLabel(query, item, resolvePortLanguageLabel(locale, item.value)))
        .map((item) => ({
          value: item.value,
          flag: resolvePortLanguageFlag(item.value),
          label: resolvePortLanguageLabel(locale, item.value)
        }))
    })).filter((group) => group.items.length > 0);
  }, [field, locale, query, uiLanguageGroups]);

  const selectedFlag = resolvePortLanguageFlag(selectedValue);
  const selectedLabel = field === 'ui' ? resolveUiLanguageLabel(locale, selectedValue) : resolvePortLanguageLabel(locale, selectedValue);

  useEffect(() => {
    document.title = title;
  }, [title]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        void bridge?.cancelLanguagePicker();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bridge]);

  return (
    <ThemedWindowShell className="language-picker-shell" kind="language-picker" theme={theme}>
      <div className="language-picker-window">
        <header className="language-picker-window__header window-drag-region">
          <div className="language-picker-window__heading">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          <button
            type="button"
            className="language-picker-window__close window-no-drag"
            aria-label={t(locale, 'languagePicker.close')}
            onClick={() => void bridge?.cancelLanguagePicker()}
          >
            <IconX size={20} stroke={1.8} />
          </button>
        </header>

        <div className="language-picker-window__toolbar">
          <div className="language-picker-search">
            <IconSearch size={18} stroke={1.8} />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t(locale, 'languagePicker.searchPlaceholder')}
            />
          </div>
          <div className="language-picker-current">
            <span>{t(locale, 'common.current')}</span>
            <strong>
              <LanguageFlag countryCode={selectedFlag} />
              <span>{selectedLabel}</span>
            </strong>
          </div>
        </div>

        <div className="language-picker-window__body">
          {filteredGroups.length > 0 ? (
            <div className="language-picker-groups">
              {filteredGroups.map((group) => (
                <section key={group.id} className="language-picker-group">
                  <div className="language-picker-group__title">
                    {group.title}
                  </div>
                  <div className="language-picker-group__items">
                    {group.items.map((item) => {
                      const isSelected = item.value === selectedValue;
                      return (
                        <button
                          key={item.value}
                          type="button"
                          className={`language-picker-item${isSelected ? ' language-picker-item--selected' : ''}`}
                          onClick={() => void bridge?.submitLanguagePicker({ value: item.value })}
                        >
                          <LanguageFlag countryCode={item.flag} />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="language-picker-empty">
              {t(locale, 'languagePicker.empty')}
            </div>
          )}
        </div>
      </div>
    </ThemedWindowShell>
  );
}
