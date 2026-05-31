import { useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_DESKTOP_UI_LOCALE, normalizeDesktopUiLocale, type DesktopUiLocale } from './i18n/locales';
import { useRemoteDesktopLanguageMessages } from './i18n/remote-messages';
import { t } from './i18n/t';
import startupWatermarkLogo from './assets/home/home-top-logo-vector.svg';

type StartupPhase =
  | 'starting'
  | 'security-checking'
  | 'restoring-auth'
  | 'loading-local-data'
  | 'opening-login'
  | 'opening-workspace'
  | 'failed';

type StartupSecurityCheckStatus = 'pending' | 'running' | 'passed' | 'warning' | 'unknown' | 'failed';
type StartupSecurityRiskLevel = 'none' | 'warning' | 'high' | 'blocking';

type StartupSecurityCheckSnapshot = {
  id: string;
  label: string;
  status: StartupSecurityCheckStatus;
  riskLevel: StartupSecurityRiskLevel;
  message?: string | null;
  detail?: string | null;
  durationMs?: number;
};

type StartupStatusPayload = {
  phase: StartupPhase;
  message?: string | null;
  target?: 'unknown' | 'login' | 'workspace' | 'failed';
  updatedAt: string;
  error?: string | null;
  securityChecks?: StartupSecurityCheckSnapshot[];
  securitySummary?: {
    status: 'running' | 'passed' | 'warning' | 'blocked';
    blockingCount: number;
    warningCount: number;
  } | null;
  securityConfirmationRequired?: boolean;
  securityAutoContinueAt?: string | null;
};

type StartupTheme = 'light' | 'dark';

type StartupBridgeApi = {
  getStartupStatus?(): Promise<StartupStatusPayload>;
  retryStartup?(): Promise<void>;
  continueStartupSecurityWarning?(): Promise<void>;
  pauseStartupSecurityAutoContinue?(): Promise<void>;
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
    phaseParam === 'security-checking' ||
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
    case 'security-checking':
      return 'startup.phase.securityChecking';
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

function securityStatusLabel(status: StartupSecurityCheckStatus, locale: DesktopUiLocale) {
  switch (status) {
    case 'pending':
      return t(locale, 'startup.security.status.pending');
    case 'running':
      return t(locale, 'startup.security.status.running');
    case 'passed':
      return t(locale, 'startup.security.status.passed');
    case 'warning':
      return t(locale, 'startup.security.status.warning');
    case 'unknown':
      return t(locale, 'startup.security.status.unknown');
    case 'failed':
      return t(locale, 'startup.security.status.failed');
    default:
      return String(status);
  }
}

function securityCheckClassName(check: StartupSecurityCheckSnapshot) {
  return [
    'startup-splash-window__security-item',
    `startup-splash-window__security-item--${check.status}`,
    check.riskLevel !== 'none' ? `startup-splash-window__security-item--risk-${check.riskLevel}` : ''
  ].filter(Boolean).join(' ');
}

function isSecurityIssue(check: StartupSecurityCheckSnapshot) {
  return check.status === 'warning' || check.status === 'unknown' || check.status === 'failed' || check.riskLevel !== 'none';
}

function formatDuration(durationMs?: number) {
  if (typeof durationMs !== 'number' || Number.isNaN(durationMs)) {
    return null;
  }
  return `${Math.max(0, Math.round(durationMs))} ms`;
}

function resolveStartupStepText(args: {
  status: StartupStatusPayload;
  statusText: string;
  isFailed: boolean;
  needsSecurityConfirmation: boolean;
  isSecurityAutoContinuePaused: boolean;
  showSecurityDetails: boolean;
  securityCountdownSeconds: number | null;
  locale: DesktopUiLocale;
}) {
  if (args.isFailed) {
    return args.status.error ? `${args.statusText}：${args.status.error}` : args.statusText;
  }
  if (args.needsSecurityConfirmation) {
    return args.isSecurityAutoContinuePaused || args.showSecurityDetails
      ? t(args.locale, 'startup.security.confirmToContinue')
      : t(args.locale, 'startup.security.autoContinue', { seconds: args.securityCountdownSeconds ?? 10 });
  }
  return args.statusText;
}

function calculateCountdownSeconds(autoContinueAt?: string | null) {
  if (!autoContinueAt) {
    return null;
  }
  const target = new Date(autoContinueAt).getTime();
  if (!Number.isFinite(target)) {
    return null;
  }
  return Math.max(0, Math.ceil((target - Date.now()) / 1000));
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
  const [showSecurityDetails, setShowSecurityDetails] = useState(false);
  const [securityCountdownSeconds, setSecurityCountdownSeconds] = useState<number | null>(null);
  const [retainedSecurityChecks, setRetainedSecurityChecks] = useState<StartupSecurityCheckSnapshot[]>([]);
  const autoContinueInvokedRef = useRef<string | null>(null);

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
    if (status.securityChecks?.length) {
      setRetainedSecurityChecks(status.securityChecks);
    }
  }, [status.securityChecks]);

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

  useEffect(() => {
    if (!status.securityConfirmationRequired || !status.securityAutoContinueAt || showSecurityDetails) {
      setSecurityCountdownSeconds(null);
      autoContinueInvokedRef.current = null;
      return undefined;
    }

    const tick = () => {
      const seconds = calculateCountdownSeconds(status.securityAutoContinueAt);
      setSecurityCountdownSeconds(seconds);
      if (seconds === 0 && autoContinueInvokedRef.current !== status.securityAutoContinueAt) {
        autoContinueInvokedRef.current = status.securityAutoContinueAt || null;
        void bridge?.continueStartupSecurityWarning?.();
      }
    };

    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [bridge, showSecurityDetails, status.securityAutoContinueAt, status.securityConfirmationRequired]);

  useEffect(() => {
    if (!showSecurityDetails) {
      return undefined;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowSecurityDetails(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showSecurityDetails]);

  const statusText = resolveCopy(status, locale);
  const isFailed = status.phase === 'failed';
  const needsSecurityConfirmation = Boolean(status.securityConfirmationRequired);
  const securityChecks = status.securityChecks?.length ? status.securityChecks : retainedSecurityChecks;
  const securityIssues = securityChecks.filter(isSecurityIssue);
  const canShowSecurityDetails = securityIssues.length > 0;
  const issueCountText = t(locale, 'startup.security.issueCount', { count: securityIssues.length });
  const isSecurityAutoContinuePaused = needsSecurityConfirmation && !status.securityAutoContinueAt;
  const openSecurityDetails = () => {
    setShowSecurityDetails(true);
    if (needsSecurityConfirmation) {
      void bridge?.pauseStartupSecurityAutoContinue?.();
    }
  };
  const startupStepText = resolveStartupStepText({
    status,
    statusText,
    isFailed,
    needsSecurityConfirmation,
    isSecurityAutoContinuePaused,
    showSecurityDetails,
    securityCountdownSeconds,
    locale
  });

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

        <div className="startup-splash-window__watermark" aria-hidden="true">
          <img src={startupWatermarkLogo} alt="" />
        </div>

        <div className="startup-splash-window__security-stage">
          {securityChecks.length > 0 ? (
            <div className="startup-splash-window__security-list" aria-label={t(locale, 'startup.security.title')}>
              {securityChecks.map((check) => (
                <div key={check.id} className={securityCheckClassName(check)} title={check.detail || check.message || check.label}>
                  <span className="startup-splash-window__security-dot" aria-hidden="true" />
                  <span className="startup-splash-window__security-copy">
                    <span className="startup-splash-window__security-label">{check.label}</span>
                    <span className="startup-splash-window__security-state">
                      {check.message || securityStatusLabel(check.status, locale)}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          ) : null}

        </div>

        <div className="startup-splash-window__bottom">
          <div className="startup-splash-window__status" role={isFailed ? 'alert' : 'status'} aria-live="polite">
            <div className="startup-splash-window__spinner" aria-hidden="true" />
            <div className="startup-splash-window__status-copy">
              <strong>{startupStepText}</strong>
              {canShowSecurityDetails ? <span>{issueCountText}</span> : null}
            </div>
          </div>

          {canShowSecurityDetails || isFailed || needsSecurityConfirmation ? (
            <div className="startup-splash-window__actions window-no-drag">
              {canShowSecurityDetails ? (
                <button type="button" data-secondary="true" onClick={openSecurityDetails}>
                  {t(locale, 'startup.security.viewDetails')}
                </button>
              ) : null}
              {isFailed || needsSecurityConfirmation ? (
                <button
                  type="button"
                  onClick={() => {
                    if (needsSecurityConfirmation) {
                      void bridge?.continueStartupSecurityWarning?.();
                    } else {
                      void bridge?.retryStartup?.();
                    }
                  }}
                >
                  {needsSecurityConfirmation ? t(locale, 'startup.security.continue') : t(locale, 'common.retry')}
                </button>
              ) : null}
              {isFailed || needsSecurityConfirmation ? (
                <button type="button" data-secondary="true" onClick={() => void bridge?.exitStartup?.()}>
                  {t(locale, 'common.exit')}
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

      </section>

      {canShowSecurityDetails && showSecurityDetails ? (
        <div className="startup-splash-window__security-modal window-no-drag" role="presentation" onClick={() => setShowSecurityDetails(false)}>
          <section
            className="startup-splash-window__security-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={t(locale, 'startup.security.issueSummary')}
            onClick={(event) => event.stopPropagation()}
          >
            <header className="startup-splash-window__security-dialog-header">
              <div>
                <strong>{t(locale, 'startup.security.issueSummary')}</strong>
                <span>{issueCountText}</span>
              </div>
              <button type="button" aria-label={t(locale, 'common.close')} onClick={() => setShowSecurityDetails(false)}>
                x
              </button>
            </header>
            <div className="startup-splash-window__security-detail-list">
              {securityIssues.map((check) => (
                <div key={check.id} className="startup-splash-window__security-detail-item">
                  <div className="startup-splash-window__security-detail-head">
                    <strong>{check.label}</strong>
                    <span>{securityStatusLabel(check.status, locale)}</span>
                  </div>
                  {check.message ? <p>{check.message}</p> : null}
                  {check.detail ? <p>{check.detail}</p> : null}
                  {formatDuration(check.durationMs) ? (
                    <small>{t(locale, 'startup.security.issueDuration', { duration: formatDuration(check.durationMs) || '-' })}</small>
                  ) : null}
                </div>
              ))}
            </div>
            <footer className="startup-splash-window__security-dialog-footer">
              <button type="button" data-secondary={needsSecurityConfirmation ? 'true' : undefined} onClick={() => setShowSecurityDetails(false)}>
                {t(locale, 'common.close')}
              </button>
              {needsSecurityConfirmation ? (
                <button type="button" onClick={() => void bridge?.continueStartupSecurityWarning?.()}>
                  {t(locale, 'startup.security.continue')}
                </button>
              ) : null}
            </footer>
          </section>
        </div>
      ) : null}
    </main>
  );
}
