import { DEFAULT_DESKTOP_UI_LOCALE, normalizeDesktopUiLocale, type DesktopUiLocale } from './i18n/locales';
import { t } from './i18n/t';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { IconExternalLink, IconLoader2, IconX } from '@tabler/icons-react';
import type {
  AnnouncementLocaleV1,
  AnnouncementOpenSourceV1,
  ClientAnnouncementV1
} from '@kt4/contracts';
import { ThemedWindowShell, resolveWindowThemeFromLocation, type DesktopWindowTheme } from './components/shared/window-appearance';
import { AnnouncementTextWithAction } from './components/shared/AnnouncementContent';
import announcementIcon from './assets/home/home-announcement-icon.png';
import announcementIconFlipped from './assets/home/home-announcement-icon-flipped.png';
import { useRemoteDesktopLanguageMessages } from './i18n/remote-messages';

interface AnnouncementDetailBridgeApi {
  getAnnouncement(args: { announcementId: string; locale: AnnouncementLocaleV1 }): Promise<ClientAnnouncementV1 | null>;
  markAnnouncementRead(args: {
    announcementId: string;
    version: number;
    locale: AnnouncementLocaleV1;
    source: 'detail' | 'home_card' | 'panel' | 'modal' | 'list';
  }): Promise<unknown>;
  dismissAnnouncement(args: {
    announcementId: string;
    version: number;
    locale: AnnouncementLocaleV1;
    source: 'detail' | 'home_card' | 'panel' | 'modal' | 'list';
  }): Promise<unknown>;
  resizeAnnouncementDetail(args: { height: number }): Promise<void>;
  requestOpenWorkbenchTool?(args: { tool: 'quick-phrase' }): Promise<void>;
  openAppUpdateWindow?(args: { locale: DesktopUiLocale; theme?: 'light' | 'dark' }): Promise<void>;
  openAppUpdateWindowAndCheck?(args: { locale: DesktopUiLocale; theme?: 'light' | 'dark' }): Promise<unknown>;
  checkForAppUpdate?(args?: { manual?: boolean }): Promise<unknown>;
  getUiLanguageMessages?(args: { locale: DesktopUiLocale }): Promise<{ locale: DesktopUiLocale; messages?: Record<string, string> }>;
}

function resolveUiLocale(value: string | null): DesktopUiLocale {
  return normalizeDesktopUiLocale(value) ?? DEFAULT_DESKTOP_UI_LOCALE;
}

function resolveAnnouncementLocale(value: DesktopUiLocale): AnnouncementLocaleV1 {
  return value === 'en-US' ? 'en-US' : 'zh-CN';
}

function formatDate(value: string | undefined, locale: AnnouncementLocaleV1) {
  if (!value) {
    return '';
  }
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) {
    return '';
  }
  return new Intl.DateTimeFormat(locale === 'en-US' ? 'en-US' : 'zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(timestamp));
}

function severityTitle(item: ClientAnnouncementV1, locale: DesktopUiLocale) {
  if (item.severity === 'critical') {
    return t(locale, 'announcement.severityTitle.critical');
  }
  if (item.severity === 'warning') {
    return t(locale, 'announcement.severityTitle.warning');
  }
  if (item.severity === 'success') {
    return t(locale, 'announcement.severityTitle.success');
  }
  return t(locale, 'announcement.severityTitle.info');
}

function isSafeHttpsUrl(value: string | undefined) {
  if (!value) {
    return false;
  }
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

const ANNOUNCEMENT_OPEN_SOURCES = new Set<AnnouncementOpenSourceV1>(['home_card', 'panel', 'modal', 'list', 'detail']);

function resolveOpenSource(value: string | null): AnnouncementOpenSourceV1 {
  return value && ANNOUNCEMENT_OPEN_SOURCES.has(value as AnnouncementOpenSourceV1)
    ? (value as AnnouncementOpenSourceV1)
    : 'detail';
}

export function AnnouncementDetailApp() {
  const bridge = (window as Window & { kt4Desktop?: AnnouncementDetailBridgeApi }).kt4Desktop;
  const shellRef = useRef<HTMLDivElement | null>(null);
  const readMarkedRef = useRef<string | null>(null);
  const params = new URLSearchParams(window.location.search);
  const uiLocale = resolveUiLocale(params.get('locale'));
  useRemoteDesktopLanguageMessages(bridge, uiLocale);
  const locale = resolveAnnouncementLocale(uiLocale);
  const theme = resolveWindowThemeFromLocation();
  const announcementId = params.get('announcementId')?.trim() ?? '';
  const openSource = resolveOpenSource(params.get('source'));
  const [item, setItem] = useState<ClientAnnouncementV1 | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = t(uiLocale, 'announcement.detail.title');
  }, [uiLocale]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    bridge?.getAnnouncement({ announcementId, locale })
      .then((announcement) => {
        if (!cancelled) {
          setItem(announcement);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [announcementId, bridge, locale]);

  useEffect(() => {
    if (!item || readMarkedRef.current === `${item.id}:${item.version}`) {
      return;
    }
    readMarkedRef.current = `${item.id}:${item.version}`;
    void bridge?.markAnnouncementRead({
      announcementId: item.id,
      version: item.version,
      locale,
      source: openSource
    });
  }, [bridge, item, locale, openSource]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        window.close();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useLayoutEffect(() => {
    const updateHeight = () => {
      const shell = shellRef.current;
      if (!shell) {
        return;
      }
      const nextHeight = Math.ceil(shell.getBoundingClientRect().height);
      if (nextHeight > 0) {
        void bridge?.resizeAnnouncementDetail({ height: nextHeight });
      }
    };

    updateHeight();
    const frame = window.requestAnimationFrame(updateHeight);
    const timer = window.setTimeout(updateHeight, 48);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [bridge, item?.id, item?.body, loading]);

  function handleAction() {
    if (!item?.action || item.action.type === 'none') {
      return;
    }
    if (item.action.type === 'external_url' && isSafeHttpsUrl(item.action.url)) {
      window.open(item.action.url, '_blank', 'noopener,noreferrer');
      return;
    }
    if (item.action.type === 'internal_route' && item.action.route === 'quick-phrases') {
      const request = bridge?.requestOpenWorkbenchTool?.({ tool: 'quick-phrase' });
      if (request) {
        void request.finally(() => window.close());
      } else {
        window.close();
      }
      return;
    }
    if (item.action.type === 'internal_route' && item.action.route === 'app-update') {
      if (typeof bridge?.openAppUpdateWindowAndCheck === 'function') {
        void bridge.openAppUpdateWindowAndCheck({ locale: uiLocale, theme });
      } else {
        void bridge?.openAppUpdateWindow?.({ locale: uiLocale, theme })
          .then(() => bridge?.checkForAppUpdate?.({ manual: true }));
      }
      window.close();
    }
  }

  const summaryText = item?.summary.trim() ?? '';
  const bodyText = item?.body.trim() ?? '';
  const displaySummary = summaryText && bodyText && summaryText !== bodyText ? summaryText : '';
  const displayBody = bodyText || summaryText || item?.title || '';
  const actionLabel = item?.action?.label || t(uiLocale, 'announcement.action.open');
  const summaryLabel = t(uiLocale, 'announcement.summary');
  const bodyLabel = t(uiLocale, 'announcement.details');
  const detailTitle = t(uiLocale, 'announcement.detail.title');

  return (
    <ThemedWindowShell ref={shellRef} className="announcement-detail-shell" kind="announcement-detail" theme={theme as DesktopWindowTheme}>
      <div className="announcement-detail-window" data-severity={item?.severity ?? 'info'}>
        <header className="announcement-detail-window__header">
          <div className="announcement-detail-window__heading">
            <div className="announcement-detail-window__eyebrow">
              <span className="announcement-detail-window__title-icon" aria-hidden="true">
                <img src={announcementIcon} alt="" />
              </span>
              <span>{item ? severityTitle(item, uiLocale) : detailTitle}</span>
            </div>
            <h1>{item?.title ?? detailTitle}</h1>
            {item ? <p>{formatDate(item.publishedAt, locale)}</p> : null}
          </div>
          <button type="button" className="announcement-detail-window__close" onClick={() => window.close()} aria-label={t(uiLocale, 'common.close')}>
            <IconX size={16} stroke={1.9} />
          </button>
        </header>

        <main className="announcement-detail-window__body kt4-themed-scrollbar">
          {item ? (
            <span className="announcement-detail-window__watermark" aria-hidden="true">
              <img src={announcementIconFlipped} alt="" />
            </span>
          ) : null}
          {loading ? (
            <div className="announcement-detail-window__state">
              <IconLoader2 size={16} stroke={1.8} />
              <span>{t(uiLocale, 'announcement.loading')}</span>
            </div>
          ) : item ? (
            <>
              {displaySummary ? (
                <section className="announcement-detail-window__summary" aria-label={summaryLabel}>
                  <span className="announcement-detail-window__section-label">{summaryLabel}</span>
                  <AnnouncementTextWithAction
                    as="p"
                    text={displaySummary}
                    item={item}
                    locale={uiLocale}
                    onAction={handleAction}
                    actionClassName="announcement-detail-window__inline-action"
                  />
                </section>
              ) : null}
              <article className="announcement-detail-window__content" aria-label={bodyLabel}>
                {displaySummary ? <span className="announcement-detail-window__section-label">{bodyLabel}</span> : null}
                <AnnouncementTextWithAction
                  as="p"
                  text={displayBody}
                  item={item}
                  locale={uiLocale}
                  onAction={handleAction}
                  actionClassName="announcement-detail-window__inline-action"
                />
              </article>
            </>
          ) : (
            <div className="announcement-detail-window__state">
              <span>{t(uiLocale, 'announcement.unavailable')}</span>
            </div>
          )}
        </main>

        {item ? (
          <footer className="announcement-detail-window__footer">
            <button
              type="button"
              className="announcement-detail-window__dismiss"
              onClick={() => {
                void bridge?.dismissAnnouncement({ announcementId: item.id, version: item.version, locale, source: openSource });
                window.close();
              }}
            >
              {t(uiLocale, 'announcement.dismiss')}
            </button>
            {item.action && item.action.type !== 'none' ? (
              <button type="button" className="announcement-detail-window__action" onClick={handleAction}>
                <span>{actionLabel}</span>
                <IconExternalLink size={14} stroke={1.8} />
              </button>
            ) : null}
          </footer>
        ) : null}
      </div>
    </ThemedWindowShell>
  );
}
