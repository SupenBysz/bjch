import { useEffect, useMemo, useState } from 'react';
import { DEFAULT_DESKTOP_UI_LOCALE, normalizeDesktopUiLocale, type DesktopUiLocale } from './i18n/locales';
import { useRemoteDesktopLanguageMessages } from './i18n/remote-messages';
import { t } from './i18n/t';

type StartupPhase =
  | 'starting'
  | 'restoring-auth'
  | 'loading-local-data'
  | 'opening-login'
  | 'opening-workspace'
  | 'failed';

type StartupStatusPayload = {
  phase: StartupPhase;
  message?: string | null;
  target?: 'unknown' | 'login' | 'workspace' | 'failed';
  updatedAt: string;
  error?: string | null;
};

type StartupTheme = 'light' | 'dark';

type StartupBridgeApi = {
  getStartupStatus?(): Promise<StartupStatusPayload>;
  retryStartup?(): Promise<void>;
  exitStartup?(): Promise<void>;
  getUiLanguageMessages?(args: { locale: DesktopUiLocale }): Promise<{ locale: DesktopUiLocale; messages?: Record<string, string> }>;
  onStartupStatusChanged?(listener: (status: StartupStatusPayload) => void): () => void;
};

const COLOR_MODE_STORAGE_KEY = 'kt4-desktop-color-mode';

function readStartupTheme(params: URLSearchParams): StartupTheme {
  const queryTheme = params.get('theme');
  if (queryTheme === 'light' || queryTheme === 'dark') {
    return queryTheme;
  }

  try {
    const persisted = window.localStorage.getItem(COLOR_MODE_STORAGE_KEY);
    if (persisted === 'light' || persisted === 'dark') {
      return persisted;
    }
  } catch {
    // Ignore storage errors during very early startup.
  }

  return window.matchMedia?.('(prefers-color-scheme: light)')?.matches ? 'light' : 'dark';
}

function readInitialStatus(params: URLSearchParams): StartupStatusPayload {
  const phaseParam = params.get('phase');
  const phase: StartupPhase =
    phaseParam === 'restoring-auth' ||
    phaseParam === 'loading-local-data' ||
    phaseParam === 'opening-login' ||
    phaseParam === 'opening-workspace' ||
    phaseParam === 'failed'
      ? phaseParam
      : 'starting';
  return {
    phase,
    target: phase === 'opening-login' ? 'login' : phase === 'opening-workspace' ? 'workspace' : phase === 'failed' ? 'failed' : 'unknown',
    message: params.get('message') || null,
    updatedAt: new Date().toISOString(),
    error: params.get('error') || null
  };
}

function startupPhaseKey(phase: StartupPhase) {
  switch (phase) {
    case 'restoring-auth':
      return 'startup.phase.restoringAuth';
    case 'loading-local-data':
      return 'startup.phase.loadingLocalData';
    case 'opening-login':
      return 'startup.phase.openingLogin';
    case 'opening-workspace':
      return 'startup.phase.openingWorkspace';
    case 'failed':
      return 'startup.phase.failed';
    case 'starting':
    default:
      return 'startup.phase.starting';
  }
}

function resolveCopy(status: StartupStatusPayload, locale: DesktopUiLocale) {
  if (status.message) {
    return status.message;
  }
  return t(locale, startupPhaseKey(status.phase));
}

export function StartupSplashWindowApp() {
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const bridge = (window as Window & { kt4Desktop?: StartupBridgeApi }).kt4Desktop;
  const locale = normalizeDesktopUiLocale(params.get('locale')) ?? DEFAULT_DESKTOP_UI_LOCALE;
  useRemoteDesktopLanguageMessages(bridge, locale);
  const title = params.get('title') || 'BJCH';
  const version = params.get('version') || '';
  const logoUrl = params.get('logoUrl') || '';
  const logoText = (params.get('logoText') || title).trim().slice(0, 4) || 'KT4';
  const startupTheme = useMemo(() => readStartupTheme(params), [params]);
  const [status, setStatus] = useState<StartupStatusPayload>(() => readInitialStatus(params));

  useEffect(() => {
    let active = true;
    void bridge?.getStartupStatus?.().then((nextStatus) => {
      if (active && nextStatus) {
        setStatus(nextStatus);
      }
    }).catch(() => undefined);
    const unsubscribe = bridge?.onStartupStatusChanged?.((nextStatus) => {
      if (active) {
        setStatus(nextStatus);
      }
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [bridge]);

  useEffect(() => {
    document.documentElement.classList.add('startup-splash-page');
    document.body.classList.add('startup-splash-page');
    document.documentElement.setAttribute('data-startup-theme', startupTheme);
    document.body.setAttribute('data-startup-theme', startupTheme);
    return () => {
      document.documentElement.classList.remove('startup-splash-page');
      document.body.classList.remove('startup-splash-page');
      document.documentElement.removeAttribute('data-startup-theme');
      document.body.removeAttribute('data-startup-theme');
    };
  }, [startupTheme]);

  const statusText = resolveCopy(status, locale);
  const isFailed = status.phase === 'failed';

  return (
    <main className="startup-splash-window window-drag-region" data-phase={status.phase} data-startup-theme={startupTheme}>
      <section className="startup-splash-window__panel">
        <div className="startup-splash-window__brand-row">
          <div className="startup-splash-window__logo" aria-hidden="true">
            {logoUrl ? <img src={logoUrl} alt="" /> : <span>{logoText}</span>}
          </div>
          <div className="startup-splash-window__title-group">
            <h1>{title}</h1>
            {version ? <p>{t(locale, 'startup.version', { version })}</p> : null}
          </div>
        </div>

        <div className="startup-splash-window__status" role={isFailed ? 'alert' : 'status'} aria-live="polite">
          <div className="startup-splash-window__spinner" aria-hidden="true" />
          <div>
            <strong>{statusText}</strong>
            <span>{isFailed ? (status.error || t(locale, 'startup.retryOrExit')) : t(locale, 'startup.pleaseWait')}</span>
          </div>
        </div>

        {isFailed ? (
          <div className="startup-splash-window__actions window-no-drag">
            <button type="button" onClick={() => void bridge?.retryStartup?.()}>
              {t(locale, 'common.retry')}
            </button>
            <button type="button" data-secondary="true" onClick={() => void bridge?.exitStartup?.()}>
              {t(locale, 'common.exit')}
            </button>
          </div>
        ) : null}
      </section>
    </main>
  );
}
