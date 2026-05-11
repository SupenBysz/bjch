import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { IconExternalLink, IconLoader2, IconX } from '@tabler/icons-react';
import type {
  AnnouncementLocaleV1,
  ClientAnnouncementV1
} from '@kt4/contracts';
import { ThemedWindowShell, resolveWindowThemeFromLocation, type DesktopWindowTheme } from './components/shared/window-appearance';
import { AnnouncementBrandIcon } from './components/shared/AnnouncementContent';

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
  setWorkspaceSection(section: 'home' | 'platform' | 'user' | 'settings' | 'teams'): Promise<unknown>;
}

function resolveLocale(value: string | null): AnnouncementLocaleV1 {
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

function severityTitle(item: ClientAnnouncementV1, locale: AnnouncementLocaleV1) {
  const zh = locale !== 'en-US';
  if (item.severity === 'critical') {
    return zh ? '重要公告' : 'Critical announcement';
  }
  if (item.severity === 'warning') {
    return zh ? '提醒公告' : 'Warning announcement';
  }
  if (item.severity === 'success') {
    return zh ? '更新公告' : 'Update announcement';
  }
  return zh ? '平台公告' : 'Announcement';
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

export function AnnouncementDetailApp() {
  const bridge = (window as Window & { kt4Desktop?: AnnouncementDetailBridgeApi }).kt4Desktop;
  const shellRef = useRef<HTMLDivElement | null>(null);
  const readMarkedRef = useRef<string | null>(null);
  const params = new URLSearchParams(window.location.search);
  const locale = resolveLocale(params.get('locale'));
  const theme = resolveWindowThemeFromLocation();
  const announcementId = params.get('announcementId')?.trim() ?? '';
  const brandLogoUrl = params.get('brandLogoUrl')?.trim() || undefined;
  const brandLogoText = params.get('brandLogoText')?.trim() || undefined;
  const [item, setItem] = useState<ClientAnnouncementV1 | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = locale === 'zh-CN' ? '公告详情' : 'Announcement detail';
  }, [locale]);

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
      source: 'detail'
    });
  }, [bridge, item, locale]);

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
      void bridge?.setWorkspaceSection('home');
      window.close();
    }
  }

  const summaryText = item?.summary.trim() ?? '';
  const bodyText = item?.body.trim() ?? '';
  const displaySummary = summaryText && bodyText && summaryText !== bodyText ? summaryText : '';
  const displayBody = bodyText || summaryText || item?.title || '';
  const actionLabel = item?.action?.label || (locale === 'zh-CN' ? '查看详情' : 'Open');
  const summaryLabel = locale === 'zh-CN' ? '摘要' : 'Summary';
  const bodyLabel = locale === 'zh-CN' ? '正文' : 'Details';

  return (
    <ThemedWindowShell ref={shellRef} className="announcement-detail-shell" kind="announcement-detail" theme={theme as DesktopWindowTheme}>
      <div className="announcement-detail-window" data-severity={item?.severity ?? 'info'}>
        <header className="announcement-detail-window__header">
          <div className="announcement-detail-window__heading">
            <div className="announcement-detail-window__eyebrow">
              <AnnouncementBrandIcon className="announcement-detail-window__title-icon" brandLogoUrl={brandLogoUrl} brandLogoText={brandLogoText} />
              <span>{item ? severityTitle(item, locale) : locale === 'zh-CN' ? '公告详情' : 'Announcement detail'}</span>
            </div>
            <h1>{item?.title ?? (locale === 'zh-CN' ? '公告详情' : 'Announcement detail')}</h1>
            {item ? <p>{formatDate(item.publishedAt, locale)}</p> : null}
          </div>
          <button type="button" className="announcement-detail-window__close" onClick={() => window.close()} aria-label="Close">
            <IconX size={16} stroke={1.9} />
          </button>
        </header>

        <main className="announcement-detail-window__body kt4-themed-scrollbar">
          {item ? (
            <AnnouncementBrandIcon className="announcement-detail-window__watermark announcement-detail-window__watermark--brand" brandLogoUrl={brandLogoUrl} brandLogoText={brandLogoText} />
          ) : null}
          {loading ? (
            <div className="announcement-detail-window__state">
              <IconLoader2 size={16} stroke={1.8} />
              <span>{locale === 'zh-CN' ? '正在加载公告...' : 'Loading announcement...'}</span>
            </div>
          ) : item ? (
            <>
              {displaySummary ? (
                <section className="announcement-detail-window__summary" aria-label={summaryLabel}>
                  <span className="announcement-detail-window__section-label">{summaryLabel}</span>
                  <p>{displaySummary}</p>
                </section>
              ) : null}
              <article className="announcement-detail-window__content" aria-label={bodyLabel}>
                {displaySummary ? <span className="announcement-detail-window__section-label">{bodyLabel}</span> : null}
                <p>{displayBody}</p>
              </article>
            </>
          ) : (
            <div className="announcement-detail-window__state">
              <span>{locale === 'zh-CN' ? '公告不存在或已过期' : 'This announcement is unavailable or expired.'}</span>
            </div>
          )}
        </main>

        {item ? (
          <footer className="announcement-detail-window__footer">
            <button
              type="button"
              className="announcement-detail-window__dismiss"
              onClick={() => {
                void bridge?.dismissAnnouncement({ announcementId: item.id, version: item.version, locale, source: 'detail' });
                window.close();
              }}
            >
              {locale === 'zh-CN' ? '不再显示' : 'Dismiss'}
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
