import { DEFAULT_DESKTOP_UI_LOCALE, normalizeDesktopUiLocale, type DesktopUiLocale } from './i18n/locales';
import { t } from './i18n/t';
import { useEffect, useRef, useState } from 'react';
import { IconCircleCheck, IconLoader2, IconRefresh, IconX } from '@tabler/icons-react';
import type {
  AnnouncementLocaleV1,
  ClientAnnouncementSnapshotV1,
  ClientAnnouncementV1
} from '@kt4/contracts';
import { ThemedWindowShell, resolveWindowThemeFromLocation } from './components/shared/window-appearance';
import {
  AnnouncementContent,
  announcementSeverityLabel,
  formatAnnouncementDate,
  isSafeAnnouncementUrl
} from './components/shared/AnnouncementContent';
import { useRemoteDesktopLanguageMessages } from './i18n/remote-messages';

interface AnnouncementListBridgeApi {
  getAnnouncementsSnapshot(args: { locale: AnnouncementLocaleV1; forceRefresh?: boolean }): Promise<ClientAnnouncementSnapshotV1>;
  refreshAnnouncements(args: { locale: AnnouncementLocaleV1 }): Promise<ClientAnnouncementSnapshotV1>;
  markAnnouncementRead(args: AnnouncementMutationArgs): Promise<ClientAnnouncementSnapshotV1>;
  dismissAnnouncement(args: AnnouncementMutationArgs): Promise<ClientAnnouncementSnapshotV1>;
  requestOpenWorkbenchTool?(args: { tool: 'quick-phrase' }): Promise<void>;
  openAppUpdateWindow?(args: { locale: DesktopUiLocale; theme?: 'light' | 'dark' }): Promise<void>;
  openAppUpdateWindowAndCheck?(args: { locale: DesktopUiLocale; theme?: 'light' | 'dark' }): Promise<unknown>;
  checkForAppUpdate?(args?: { manual?: boolean }): Promise<unknown>;
  getUiLanguageMessages?(args: { locale: DesktopUiLocale }): Promise<{ locale: DesktopUiLocale; messages?: Record<string, string> }>;
  onAnnouncementSnapshotChanged?(listener: (snapshot: ClientAnnouncementSnapshotV1) => void): () => void;
}

type AnnouncementCenterFilter = 'all' | 'unread' | 'important';

interface AnnouncementMutationArgs {
  announcementId: string;
  version: number;
  locale: AnnouncementLocaleV1;
  source: 'home_card' | 'panel' | 'modal' | 'list' | 'detail';
}

function resolveUiLocale(value: string | null): DesktopUiLocale {
  return normalizeDesktopUiLocale(value) ?? DEFAULT_DESKTOP_UI_LOCALE;
}

function resolveAnnouncementLocale(value: DesktopUiLocale): AnnouncementLocaleV1 {
  return value === 'en-US' ? 'en-US' : 'zh-CN';
}

function isImportantAnnouncement(item: ClientAnnouncementV1) {
  return item.pinned || item.severity === 'critical' || item.severity === 'warning';
}

export function AnnouncementListApp() {
  const bridge = (window as Window & { kt4Desktop?: AnnouncementListBridgeApi }).kt4Desktop;
  const readMarkedRef = useRef<string | null>(null);
  const params = new URLSearchParams(window.location.search);
  const uiLocale = resolveUiLocale(params.get('locale'));
  useRemoteDesktopLanguageMessages(bridge, uiLocale);
  const locale = resolveAnnouncementLocale(uiLocale);
  const theme = resolveWindowThemeFromLocation();
  const title = t(uiLocale, 'announcement.center.title');
  const subtitle = t(uiLocale, 'announcement.center.subtitle');
  const [snapshot, setSnapshot] = useState<ClientAnnouncementSnapshotV1 | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<AnnouncementCenterFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    document.title = title;
  }, [title]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    bridge?.getAnnouncementsSnapshot({ locale })
      .then((nextSnapshot) => {
        if (!cancelled && nextSnapshot) {
          setSnapshot(nextSnapshot);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    const unsubscribe = bridge?.onAnnouncementSnapshotChanged?.((nextSnapshot) => {
      if (nextSnapshot.locale === locale) {
        setSnapshot(nextSnapshot);
      }
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [bridge, locale]);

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

  const items = snapshot?.items ?? [];
  const unreadItems = items.filter((item) => !item.readAt);
  const importantItems = items.filter(isImportantAnnouncement);
  const filteredItems = filter === 'unread' ? unreadItems : filter === 'important' ? importantItems : items;
  const filteredKey = filteredItems.map((item) => `${item.id}:${item.version}`).join('|');
  const selectedItem = filteredItems.find((item) => item.id === selectedId) ?? filteredItems[0] ?? null;

  useEffect(() => {
    if (filteredItems.length === 0) {
      if (selectedId) {
        setSelectedId(null);
      }
      return;
    }
    if (!selectedId || !filteredItems.some((item) => item.id === selectedId)) {
      setSelectedId(filteredItems[0].id);
    }
  }, [filteredItems, filteredKey, selectedId]);

  useEffect(() => {
    if (!bridge || !selectedItem || selectedItem.readAt) {
      return;
    }
    const readKey = `${selectedItem.id}:${selectedItem.version}`;
    if (readMarkedRef.current === readKey) {
      return;
    }
    readMarkedRef.current = readKey;
    void bridge.markAnnouncementRead({
      announcementId: selectedItem.id,
      version: selectedItem.version,
      locale,
      source: 'list'
    }).then((nextSnapshot) => {
      setSnapshot(nextSnapshot);
    });
  }, [bridge, locale, selectedItem]);

  async function handleRefresh() {
    if (!bridge || refreshing) {
      return;
    }
    setRefreshing(true);
    try {
      const nextSnapshot = await bridge.refreshAnnouncements({ locale });
      setSnapshot(nextSnapshot);
    } finally {
      setRefreshing(false);
    }
  }

  function handleAction(item: ClientAnnouncementV1) {
    if (!item.action || item.action.type === 'none') {
      return;
    }
    if (item.action.type === 'external_url' && isSafeAnnouncementUrl(item.action.url)) {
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

  function handleDismiss(item: ClientAnnouncementV1) {
    void bridge?.dismissAnnouncement({
      announcementId: item.id,
      version: item.version,
      locale,
      source: 'list'
    }).then((nextSnapshot) => {
      setSnapshot(nextSnapshot);
    });
  }

  const filters: Array<{ id: AnnouncementCenterFilter; label: string; count: number }> = [
    { id: 'all', label: t(uiLocale, 'announcement.filter.all'), count: items.length },
    { id: 'unread', label: t(uiLocale, 'announcement.filter.unread'), count: unreadItems.length },
    { id: 'important', label: t(uiLocale, 'announcement.filter.important'), count: importantItems.length }
  ];
  const statusText = snapshot?.source === 'cache'
    ? t(uiLocale, 'announcement.status.cached')
    : snapshot?.source === 'static'
      ? t(uiLocale, 'announcement.status.local')
      : snapshot?.lastError
        ? t(uiLocale, 'announcement.status.syncFailed')
        : t(uiLocale, 'announcement.status.synced');
  const statusTone = snapshot?.source === 'cache' || snapshot?.source === 'static'
    ? 'ready'
    : snapshot?.status ?? 'ready';

  return (
    <ThemedWindowShell className="announcement-center-shell" kind="announcement-center" theme={theme}>
      <div className="announcement-center-window">
        <header className="announcement-center-window__header window-drag-region">
          <div className="announcement-center-window__heading">
            <div className="announcement-center-window__title">
              <h1>{title}</h1>
              {snapshot?.unreadCount ? <span className="announcement-center-window__count">{snapshot.unreadCount}</span> : null}
            </div>
            <p>{subtitle}</p>
          </div>

          <div className="announcement-center-window__actions window-no-drag">
            <button
              type="button"
              className="announcement-center-window__icon-button"
              onClick={() => void handleRefresh()}
              disabled={refreshing}
              aria-label={t(uiLocale, 'announcement.refresh')}
            >
              <IconRefresh size={16} stroke={1.8} />
            </button>
            <button
              type="button"
              className="announcement-center-window__icon-button"
              onClick={() => window.close()}
              aria-label={t(uiLocale, 'common.close')}
            >
              <IconX size={16} stroke={1.9} />
            </button>
          </div>
        </header>

        <div className="announcement-center-window__toolbar window-no-drag">
          <div className="announcement-center-window__filters" role="tablist" aria-label={t(uiLocale, 'announcement.center.title')}>
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                className="announcement-center-window__filter"
                data-active={filter === item.id ? 'true' : 'false'}
                onClick={() => setFilter(item.id)}
              >
                <span>{item.label}</span>
                <span>{item.count}</span>
              </button>
            ))}
          </div>
          <span className="announcement-center-window__status" data-status={statusTone}>{statusText}</span>
        </div>

        <main className="announcement-center-window__content">
          <aside className="announcement-center-window__list kt4-themed-scrollbar window-no-drag">
            {loading ? (
              <div className="announcement-center-window__state">
                <IconLoader2 size={16} stroke={1.8} />
                <span>{t(uiLocale, 'announcement.loading')}</span>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="announcement-center-window__state announcement-center-window__state--empty">
                <IconCircleCheck size={17} stroke={1.8} />
                <span>{t(uiLocale, 'announcement.noMatching')}</span>
              </div>
            ) : (
              filteredItems.map((item) => {
                const content = item.summary || item.title;
                const unread = !item.readAt;
                const active = selectedItem?.id === item.id;
                return (
                  <button
                    key={`${item.id}:${item.version}`}
                    type="button"
                    className="announcement-center-item"
                    data-active={active ? 'true' : 'false'}
                    data-severity={item.severity}
                    data-unread={unread ? 'true' : 'false'}
                    onClick={() => setSelectedId(item.id)}
                  >
                    <span className="announcement-center-item__main">
                      <span className="announcement-center-item__unread-dot" aria-hidden="true" />
                      <span className="announcement-center-item__title">{item.title}</span>
                      <span className="announcement-center-item__severity">{announcementSeverityLabel(item, uiLocale)}</span>
                    </span>
                    <span className="announcement-center-item__meta">
                      <span className="announcement-center-item__date">{formatAnnouncementDate(item.publishedAt, uiLocale)}</span>
                      <span className="announcement-center-item__summary">{content}</span>
                    </span>
                  </button>
                );
              })
            )}
          </aside>

          <section className="announcement-center-window__detail kt4-themed-scrollbar window-no-drag">
            <AnnouncementContent
              item={selectedItem}
              locale={uiLocale}
              loading={loading}
              variant="center"
              emptyTitle={t(uiLocale, 'announcement.selectTitle')}
              emptyDescription={t(uiLocale, 'announcement.selectDescription')}
              onDismiss={handleDismiss}
              onAction={handleAction}
            />
          </section>
        </main>
      </div>
    </ThemedWindowShell>
  );
}
