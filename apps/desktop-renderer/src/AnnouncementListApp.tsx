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
import homeAnnouncementIcon from './assets/home/home-announcement-icon.png';

interface AnnouncementListBridgeApi {
  getAnnouncementsSnapshot(args: { locale: AnnouncementLocaleV1; forceRefresh?: boolean }): Promise<ClientAnnouncementSnapshotV1>;
  refreshAnnouncements(args: { locale: AnnouncementLocaleV1 }): Promise<ClientAnnouncementSnapshotV1>;
  markAnnouncementRead(args: AnnouncementMutationArgs): Promise<ClientAnnouncementSnapshotV1>;
  dismissAnnouncement(args: AnnouncementMutationArgs): Promise<ClientAnnouncementSnapshotV1>;
  setWorkspaceSection(section: 'home' | 'platform' | 'user' | 'settings' | 'teams'): Promise<unknown>;
  onAnnouncementSnapshotChanged?(listener: (snapshot: ClientAnnouncementSnapshotV1) => void): () => void;
}

type AnnouncementCenterFilter = 'all' | 'unread' | 'important';

interface AnnouncementMutationArgs {
  announcementId: string;
  version: number;
  locale: AnnouncementLocaleV1;
  source: 'home_card' | 'panel' | 'modal' | 'list' | 'detail';
}

function resolveLocale(value: string | null): AnnouncementLocaleV1 {
  return value === 'en-US' ? 'en-US' : 'zh-CN';
}

function isImportantAnnouncement(item: ClientAnnouncementV1) {
  return item.pinned || item.severity === 'critical' || item.severity === 'warning';
}

export function AnnouncementListApp() {
  const bridge = (window as Window & { kt4Desktop?: AnnouncementListBridgeApi }).kt4Desktop;
  const readMarkedRef = useRef<string | null>(null);
  const params = new URLSearchParams(window.location.search);
  const locale = resolveLocale(params.get('locale'));
  const theme = resolveWindowThemeFromLocation();
  const title = locale === 'zh-CN' ? '公告中心' : 'Announcement Center';
  const subtitle = locale === 'zh-CN' ? '查看平台公告、未读提醒与工作台通知' : 'Review platform announcements, unread notices and workspace updates';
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
      void bridge?.setWorkspaceSection('home');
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
    { id: 'all', label: locale === 'zh-CN' ? '全部' : 'All', count: items.length },
    { id: 'unread', label: locale === 'zh-CN' ? '未读' : 'Unread', count: unreadItems.length },
    { id: 'important', label: locale === 'zh-CN' ? '重要' : 'Important', count: importantItems.length }
  ];
  const statusText = snapshot?.source === 'cache'
    ? locale === 'zh-CN' ? '缓存公告' : 'Cached announcements'
    : snapshot?.source === 'static'
      ? locale === 'zh-CN' ? '本地公告' : 'Local announcements'
      : snapshot?.lastError
        ? locale === 'zh-CN' ? '同步失败' : 'Sync failed'
        : locale === 'zh-CN' ? '已同步' : 'Synced';
  const statusTone = snapshot?.source === 'cache' || snapshot?.source === 'static'
    ? 'ready'
    : snapshot?.status ?? 'ready';

  return (
    <ThemedWindowShell className="announcement-center-shell" kind="announcement-center" theme={theme}>
      <div className="announcement-center-window">
        <header className="announcement-center-window__header window-drag-region">
          <div className="announcement-center-window__heading">
            <div className="announcement-center-window__title">
              <span className="announcement-center-window__title-icon" aria-hidden="true">
                <img src={homeAnnouncementIcon} alt="" />
              </span>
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
              aria-label={locale === 'zh-CN' ? '刷新公告' : 'Refresh announcements'}
            >
              <IconRefresh size={16} stroke={1.8} />
            </button>
            <button
              type="button"
              className="announcement-center-window__icon-button"
              onClick={() => window.close()}
              aria-label="Close"
            >
              <IconX size={16} stroke={1.9} />
            </button>
          </div>
        </header>

        <div className="announcement-center-window__toolbar window-no-drag">
          <div className="announcement-center-window__filters" role="tablist" aria-label={locale === 'zh-CN' ? '公告筛选' : 'Announcement filters'}>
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
                <span>{locale === 'zh-CN' ? '正在加载公告...' : 'Loading announcements...'}</span>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="announcement-center-window__state announcement-center-window__state--empty">
                <IconCircleCheck size={17} stroke={1.8} />
                <span>{locale === 'zh-CN' ? '暂无符合条件的公告' : 'No matching announcements'}</span>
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
                    <span className="announcement-center-item__meta">
                      <span className="announcement-center-item__severity">{announcementSeverityLabel(item, locale)}</span>
                      <span>{formatAnnouncementDate(item.publishedAt, locale)}</span>
                    </span>
                    <span className="announcement-center-item__title">{item.title}</span>
                    <span className="announcement-center-item__summary">{content}</span>
                  </button>
                );
              })
            )}
          </aside>

          <section className="announcement-center-window__detail kt4-themed-scrollbar window-no-drag">
            <AnnouncementContent
              item={selectedItem}
              locale={locale}
              loading={loading}
              variant="center"
              emptyTitle={locale === 'zh-CN' ? '选择一条公告' : 'Select an announcement'}
              emptyDescription={locale === 'zh-CN' ? '左侧列表中的公告会在这里展示完整内容。' : 'Full announcement content appears here.'}
              onDismiss={handleDismiss}
              onAction={handleAction}
            />
          </section>
        </main>
      </div>
    </ThemedWindowShell>
  );
}
