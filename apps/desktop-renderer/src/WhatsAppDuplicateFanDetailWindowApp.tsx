import { normalizeDesktopUiLocale } from './i18n/locales';
import { useEffect, useMemo, useState } from 'react';
import { IconX } from '@tabler/icons-react';
import type {
  WhatsAppDuplicateFanDetailRecordV1,
  WhatsAppDuplicateFanDetailWindowPayloadV1
} from '@kt4/contracts';
import {
  ThemedWindowShell,
  resolveWindowTheme,
  resolveWindowThemeFromLocation,
  type DesktopWindowTheme
} from './components/shared/window-appearance';
import { useRemoteDesktopLanguageMessages } from './i18n/remote-messages';
import { t } from './i18n/t';

type Locale = import('./i18n/locales').DesktopUiLocale;

interface WhatsAppDuplicateFanDetailBridgeApi {
  getWhatsAppDuplicateFanDetailWindowPayload?(): Promise<WhatsAppDuplicateFanDetailWindowPayloadV1 | null>;
  onWhatsAppDuplicateFanDetailWindowPayloadChanged?(
    listener: (payload: WhatsAppDuplicateFanDetailWindowPayloadV1) => void
  ): () => void;
  getUiLanguageMessages?(args: { locale: Locale }): Promise<{ locale: Locale; messages?: Record<string, string> }>;
  onWhatsAppDuplicateFanDetailThemeChanged?(listener: (payload: { theme: DesktopWindowTheme }) => void): () => void;
}

function resolveLocale(value: string | null | undefined): Locale {
  return normalizeDesktopUiLocale(value) ?? 'zh-CN';
}

function normalizeText(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function maskAccountDisplay(value: unknown) {
  const text = normalizeText(value);
  if (!text || /[*＊•]/.test(text)) {
    return text;
  }
  const digitCount = (text.match(/\d/g) || []).length;
  if (digitCount < 7) {
    return text;
  }
  const maskStart = Math.max(0, Math.floor((digitCount - 4) / 2));
  let digitIndex = 0;
  return text.replace(/\d/g, (digit) => {
    const shouldMask = digitIndex >= maskStart && digitIndex < maskStart + 4;
    digitIndex += 1;
    return shouldMask ? '*' : digit;
  });
}

function maskPhoneDisplay(value: unknown) {
  const text = normalizeText(value);
  if (!text || /[*＊•]/.test(text)) {
    return text;
  }
  const source = text.split('@')[0] || text;
  const digits = source.replace(/\D/g, '');
  if (digits.length < 7) {
    return text;
  }
  const keepFirst = /^\s*\+/.test(source) || digits.length > 11
    ? Math.min(5, Math.max(1, digits.length - 4))
    : Math.min(3, Math.max(1, digits.length - 4));
  const prefix = /^\s*\+/.test(source) ? '+' : '';
  return `${prefix}${digits.slice(0, keepFirst)}****${digits.slice(-4)}`;
}

function maskCustomerNameDisplay(value: unknown) {
  const text = normalizeText(value);
  if (!text || text === '-' || /[*＊•]/.test(text)) {
    return text;
  }
  const maskedPhone = maskPhoneDisplay(text);
  if (maskedPhone !== text) {
    return maskedPhone;
  }
  const chars = Array.from(text);
  if (chars.length <= 1) {
    return text;
  }
  if (chars.length === 2) {
    return `${chars[0]}*`;
  }
  return `${chars[0]}${'*'.repeat(Math.max(1, chars.length - 2))}${chars[chars.length - 1]}`;
}

function normalizeRecord(record: WhatsAppDuplicateFanDetailRecordV1, index: number): Required<WhatsAppDuplicateFanDetailRecordV1> {
  const rawBusinessAccount = normalizeText(record.businessAccount) || '-';
  const businessAccount = maskAccountDisplay(rawBusinessAccount) || '-';
  const rawPhone = normalizeText(record.phone) || '-';
  const phone = maskPhoneDisplay(rawPhone) || '-';
  const customerName = maskCustomerNameDisplay(normalizeText(record.customerName) || rawPhone || '-') || '-';
  const lastContactedAt = normalizeText(record.lastContactedAt) || normalizeText(record.rawTime);
  const lastContactedAtText = normalizeText(record.lastContactedAtText) || normalizeText(record.recent) || '-';
  return {
    key: `duplicate-fan:${index}:${businessAccount}|${phone}`,
    businessAccount,
    customerName,
    phone,
    lastContactedAt,
    lastContactedAtText,
    rawTime: lastContactedAt,
    recent: lastContactedAtText
  };
}

function normalizePayload(payload: WhatsAppDuplicateFanDetailWindowPayloadV1 | null | undefined) {
  const records = (Array.isArray(payload?.records) ? payload.records : []).map(normalizeRecord);
  return {
    phone: maskPhoneDisplay(payload?.phone) || maskPhoneDisplay(records[0]?.phone) || '-',
    loading: payload?.loading === true,
    errorMessage: typeof payload?.errorMessage === 'string' ? payload.errorMessage.trim() : '',
    records
  };
}

function WhatsAppDuplicateFanWarningIcon() {
  return (
    <svg viewBox="0 0 1163 1024" aria-hidden="true" focusable="false">
      <path
        d="M477.090909 395.636364h69.818182v232.727272h-69.818182V395.636364z m0 279.272727h69.818182v69.864727h-69.818182V674.909091z m54.760727-570.600727L974.312727 850.385455a22.388364 22.388364 0 0 1-8.261818 30.906181 23.272727 23.272727 0 0 1-11.566545 3.072H69.515636A22.807273 22.807273 0 0 1 46.545455 861.765818c0-4.002909 1.070545-7.912727 3.118545-11.403636L492.148364 104.331636a23.179636 23.179636 0 0 1 39.703272 0z m-29.905454 145.640727L196.375273 773.771636a11.636364 11.636364 0 0 0 10.077091 17.501091h611.095272a11.636364 11.636364 0 0 0 10.053819-17.501091L522.030545 249.949091a11.636364 11.636364 0 0 0-20.084363 0z"
        fill="currentColor"
      />
    </svg>
  );
}

export function WhatsAppDuplicateFanDetailWindowApp() {
  const bridge = (window as Window & { kt4Desktop?: WhatsAppDuplicateFanDetailBridgeApi }).kt4Desktop;
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const locale = resolveLocale(params.get('locale'));
  useRemoteDesktopLanguageMessages(bridge, locale);
  const [theme, setTheme] = useState<DesktopWindowTheme>(() => resolveWindowThemeFromLocation());
  const [payload, setPayload] = useState<WhatsAppDuplicateFanDetailWindowPayloadV1 | null>(null);

  useEffect(() => {
    document.title = t(locale, 'whatsappDuplicate.title');
  }, [locale]);

  useEffect(() => {
    document.documentElement.setAttribute('data-mantine-color-scheme', theme);
    document.documentElement.setAttribute('data-window-theme', theme);
    document.body.setAttribute('data-mantine-color-scheme', theme);
    document.body.setAttribute('data-window-theme', theme);
    document.documentElement.style.colorScheme = theme;
    document.body.style.colorScheme = theme;
    return () => {
      document.documentElement.removeAttribute('data-window-theme');
      document.body.removeAttribute('data-mantine-color-scheme');
      document.body.removeAttribute('data-window-theme');
      document.body.style.removeProperty('color-scheme');
    };
  }, [theme]);

  useEffect(() => {
    let active = true;
    void bridge?.getWhatsAppDuplicateFanDetailWindowPayload?.().then((nextPayload) => {
      if (active) {
        setPayload(nextPayload);
      }
    });
    const disposePayload = bridge?.onWhatsAppDuplicateFanDetailWindowPayloadChanged?.((nextPayload) => {
      setPayload(nextPayload);
    });
    const disposeTheme = bridge?.onWhatsAppDuplicateFanDetailThemeChanged?.((nextTheme) => {
      setTheme(resolveWindowTheme(nextTheme.theme));
    });
    return () => {
      active = false;
      disposePayload?.();
      disposeTheme?.();
    };
  }, [bridge]);

  const detail = normalizePayload(payload);

  return (
    <ThemedWindowShell className="whatsapp-duplicate-fan-detail-window" kind="whatsapp-duplicate-fan-detail" theme={theme}>
      <section className="whatsapp-duplicate-fan-detail-window__panel" role="dialog" aria-modal="true">
        <header className="whatsapp-duplicate-fan-detail-window__header window-drag-region">
          <div className="whatsapp-duplicate-fan-detail-window__heading">
            <span className="whatsapp-duplicate-fan-detail-window__icon" aria-hidden="true">
              <WhatsAppDuplicateFanWarningIcon />
            </span>
            <div>
              <h1>{t(locale, 'whatsappDuplicate.title')}</h1>
              <p>{t(locale, 'whatsappDuplicate.phoneTitle', { phone: detail.phone })}</p>
            </div>
          </div>
          <button type="button" className="whatsapp-duplicate-fan-detail-window__close window-no-drag" onClick={() => window.close()} aria-label={t(locale, 'common.close')}>
            <IconX size={16} />
          </button>
        </header>
        <div className="whatsapp-duplicate-fan-detail-window__summary window-no-drag">
          {detail.loading
            ? t(locale, 'whatsappDuplicate.loading')
            : detail.errorMessage || t(locale, 'whatsappDuplicate.summary', { count: detail.records.length })}
        </div>
        <main className="whatsapp-duplicate-fan-detail-window__body window-no-drag">
          {detail.loading ? (
            <div className="whatsapp-duplicate-fan-detail-window__empty whatsapp-duplicate-fan-detail-window__empty--loading" aria-live="polite">
              <span className="whatsapp-duplicate-fan-detail-window__spinner" aria-hidden="true" />
              <span>{t(locale, 'whatsappDuplicate.loading')}</span>
            </div>
          ) : detail.records.length > 0 ? (
            <div className="whatsapp-duplicate-fan-detail-window__table" role="table" aria-label={t(locale, 'whatsappDuplicate.title')}>
              <div className="whatsapp-duplicate-fan-detail-window__row whatsapp-duplicate-fan-detail-window__row--head" role="row">
                <span role="columnheader">{t(locale, 'whatsappDuplicate.businessAccount')}</span>
                <span role="columnheader">{t(locale, 'whatsappDuplicate.customer')}</span>
                <span role="columnheader">{t(locale, 'whatsappDuplicate.phone')}</span>
                <span role="columnheader">{t(locale, 'whatsappDuplicate.recent')}</span>
              </div>
              <div className="whatsapp-duplicate-fan-detail-window__scroll">
                {detail.records.map((record) => (
                  <div key={record.key} className="whatsapp-duplicate-fan-detail-window__row" role="row">
                    <span role="cell" title={record.businessAccount}>{record.businessAccount}</span>
                    <span role="cell" title={record.customerName}>{record.customerName}</span>
                    <span role="cell" title={record.phone}>{record.phone}</span>
                    <span role="cell" title={record.lastContactedAt || record.lastContactedAtText}>{record.lastContactedAtText}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="whatsapp-duplicate-fan-detail-window__empty">
              {t(locale, 'whatsappDuplicate.empty')}
            </div>
          )}
        </main>
      </section>
    </ThemedWindowShell>
  );
}
