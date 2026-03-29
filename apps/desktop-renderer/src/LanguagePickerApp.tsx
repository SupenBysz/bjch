import { useEffect, useMemo, useState } from 'react';
import { IconSearch, IconX } from '@tabler/icons-react';
import {
  PORT_LANGUAGE_GROUPS,
  resolvePortLanguageFlag,
  resolvePortLanguageLabel
} from './components/shared/port-language';

type Locale = 'zh-CN' | 'en-US';
type LanguagePickerField = 'account' | 'customer';

type LanguagePickerBridgeApi = {
  submitLanguagePicker(args: { value: string }): Promise<void>;
  cancelLanguagePicker(): Promise<void>;
};

function resolveLocale(value: string | null): Locale {
  return value === 'en-US' ? 'en-US' : 'zh-CN';
}

function resolveField(value: string | null): LanguagePickerField {
  return value === 'customer' ? 'customer' : 'account';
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
  const bridge = (window as Window & { kt3Desktop?: LanguagePickerBridgeApi }).kt3Desktop;
  const [query, setQuery] = useState('');

  const title =
    locale === 'zh-CN'
      ? field === 'account'
        ? '选择账号语言'
        : '选择客户语言'
      : field === 'account'
        ? 'Select Account Language'
        : 'Select Customer Language';
  const subtitle =
    locale === 'zh-CN'
      ? '按区域筛选并选择语言。选择后会立即写回端口设置。'
      : 'Browse by region and pick a language. The selected value will be applied immediately.';

  const filteredGroups = useMemo(() => {
    return PORT_LANGUAGE_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter((item) => matchesLabel(locale, query, item))
    })).filter((group) => group.items.length > 0);
  }, [locale, query]);

  const selectedFlag = resolvePortLanguageFlag(selectedValue);
  const selectedLabel = resolvePortLanguageLabel(locale, selectedValue);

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
    <div className="language-picker-shell">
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
    </div>
  );
}
