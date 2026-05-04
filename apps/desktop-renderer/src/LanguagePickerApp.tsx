import { useEffect, useMemo, useState } from 'react';
import { IconSearch, IconX } from '@tabler/icons-react';
import {
  PORT_LANGUAGE_GROUPS,
  resolvePortLanguageFlag,
  resolvePortLanguageLabel
} from './components/shared/port-language';
import { ThemedWindowShell, resolveWindowThemeFromLocation } from './components/shared/window-appearance';

type Locale = 'zh-CN' | 'en-US';
type LanguagePickerField = 'account' | 'customer' | 'defaultCustomer' | 'ui';

const UI_LANGUAGE_GROUPS = [
  {
    id: 'asia',
    zh: '亚洲',
    en: 'Asia',
    items: [{ value: 'zh-CN', zh: '简体中文', en: 'Simplified Chinese' }]
  },
  {
    id: 'west',
    zh: '欧美',
    en: 'Europe / Americas',
    items: [{ value: 'en-US', zh: 'English', en: 'English' }]
  }
] as const;

type LanguagePickerBridgeApi = {
  submitLanguagePicker(args: { value: string }): Promise<void>;
  cancelLanguagePicker(): Promise<void>;
};

function resolveLocale(value: string | null): Locale {
  return value === 'en-US' ? 'en-US' : 'zh-CN';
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
  if (value === 'zh-CN') {
    return locale === 'zh-CN' ? '简体中文' : 'Simplified Chinese';
  }
  if (value === 'en-US') {
    return 'English';
  }
  return locale === 'zh-CN' ? '未设置' : 'Not set';
}

function matchesLabel(locale: Locale, query: string, candidate: { zh: string; en: string; value: string }) {
  if (!query) {
    return true;
  }

  const normalized = query.trim().toLowerCase();
  return (
    candidate.value.toLowerCase().includes(normalized) ||
    candidate.zh.toLowerCase().includes(normalized) ||
    candidate.en.toLowerCase().includes(normalized) ||
    (locale === 'zh-CN' ? candidate.zh : candidate.en).toLowerCase().includes(normalized)
  );
}

export function LanguagePickerApp() {
  const params = new URLSearchParams(window.location.search);
  const locale = resolveLocale(params.get('locale'));
  const field = resolveField(params.get('field'));
  const selectedValue = params.get('selected') ?? '';
  const theme = resolveWindowThemeFromLocation();
  const bridge = (window as Window & { kt4Desktop?: LanguagePickerBridgeApi }).kt4Desktop;
  const [query, setQuery] = useState('');

  const title =
    locale === 'zh-CN'
      ? field === 'ui'
        ? '选择界面语言'
        : field === 'defaultCustomer'
        ? '选择客户默认语言'
        : field === 'account'
        ? '选择账号语言'
        : '选择客户语言'
      : field === 'ui'
        ? 'Select UI Language'
        : field === 'defaultCustomer'
        ? 'Select Default Customer Language'
        : field === 'account'
        ? 'Select Account Language'
        : 'Select Customer Language';
  const subtitle =
    locale === 'zh-CN'
      ? field === 'ui'
        ? '选择后会立即应用到当前客户端界面。'
        : field === 'defaultCustomer'
        ? '选择后仅作为客户语言缺失时的默认值，不会写入客户档案。'
        : '按区域筛选并选择语言。选择后会立即写回端口设置。'
      : field === 'ui'
        ? 'Choose the interface language and apply it immediately to the desktop client.'
        : field === 'defaultCustomer'
        ? 'Used only when customer language is missing. It does not write to customer profiles.'
        : 'Browse by region and pick a language. The selected value will be applied immediately.';

  const filteredGroups = useMemo(() => {
    const groups = field === 'ui' ? UI_LANGUAGE_GROUPS : PORT_LANGUAGE_GROUPS;
    return groups.map((group) => ({
      ...group,
      items: group.items.filter((item) => matchesLabel(locale, query, item))
    })).filter((group) => group.items.length > 0);
  }, [field, locale, query]);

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
            aria-label={locale === 'zh-CN' ? '关闭语言选择' : 'Close language picker'}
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
              placeholder={locale === 'zh-CN' ? '搜索语言或代码' : 'Search language or code'}
            />
          </div>
          <div className="language-picker-current">
            <span>{locale === 'zh-CN' ? '当前选择' : 'Current'}</span>
            <strong>
              {selectedFlag ? <span className="language-picker-item__flag">{selectedFlag}</span> : null}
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
                    {group[locale === 'zh-CN' ? 'zh' : 'en']}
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
                          <span className="language-picker-item__flag">{resolvePortLanguageFlag(item.value)}</span>
                          <span>{item[locale === 'zh-CN' ? 'zh' : 'en']}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="language-picker-empty">
              {locale === 'zh-CN' ? '没有匹配的语言' : 'No languages matched your search'}
            </div>
          )}
        </div>
      </div>
    </ThemedWindowShell>
  );
}
