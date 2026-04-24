import { useEffect, useLayoutEffect, useRef } from 'react';
import { IconBell } from '@tabler/icons-react';
import { ANNOUNCEMENTS, type AnnouncementLocale } from './components/shared/announcements';
import { ThemedWindowShell, resolveWindowThemeFromLocation } from './components/shared/window-appearance';

interface AnnouncementPanelBridgeApi {
  resizeAnnouncementsPanel(args: {
    height: number;
  }): Promise<void>;
}

function resolveLocale(value: string | null): AnnouncementLocale {
  return value === 'en-US' ? 'en-US' : 'zh-CN';
}

export function AnnouncementPanelApp() {
  const bridge = (window as Window & { kt4Desktop?: AnnouncementPanelBridgeApi }).kt4Desktop;
  const shellRef = useRef<HTMLDivElement | null>(null);
  const params = new URLSearchParams(window.location.search);
  const locale = resolveLocale(params.get('locale'));
  const theme = resolveWindowThemeFromLocation();
  const items = ANNOUNCEMENTS[locale];
  const title = locale === 'zh-CN' ? '平台通知' : 'Announcements';
  const subtitle = locale === 'zh-CN' ? '当前平台与工作台公告' : 'Current platform and workspace updates';

  useEffect(() => {
    document.title = title;
  }, [title]);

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
        void bridge?.resizeAnnouncementsPanel({ height: nextHeight });
      }
    };

    updateHeight();
    const frame = window.requestAnimationFrame(updateHeight);
    const timer = window.setTimeout(updateHeight, 32);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [bridge, items.length, locale, subtitle, title]);

  return (
    <ThemedWindowShell ref={shellRef} className="announcement-panel-shell" kind="announcements-panel" theme={theme}>
      <div className="announcement-panel-window">
        <header className="announcement-panel-window__header">
          <div className="announcement-panel-window__heading">
            <div className="announcement-panel-window__title">
              <IconBell size={16} stroke={1.8} />
              <span>{title}</span>
            </div>
            <p>{subtitle}</p>
          </div>
        </header>

        <div className="announcement-panel-window__body">
          {items.map((item) => (
            <div key={item} className="announcement-panel-item">
              {item}
            </div>
          ))}
        </div>
      </div>
    </ThemedWindowShell>
  );
}
