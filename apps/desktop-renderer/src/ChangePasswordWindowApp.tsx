import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { IconKey, IconLock, IconX } from '@tabler/icons-react';
import { normalizeDesktopUiLocale, type DesktopUiLocale } from './i18n/locales';
import {
  ThemedWindowShell,
  resolveWindowThemeFromLocation,
  type DesktopWindowTheme
} from './components/shared/window-appearance';
import { useRemoteDesktopLanguageMessages } from './i18n/remote-messages';
import { t } from './i18n/t';

type ChangePasswordDraft = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

type ChangePasswordBridgeApi = {
  changePassword(args: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }): Promise<void>;
  closeChangePasswordWindow(): Promise<void>;
  getUiLanguageMessages?(args: { locale: DesktopUiLocale }): Promise<{ locale: DesktopUiLocale; messages?: Record<string, string> }>;
  onChangePasswordWindowThemeChanged?(listener: (payload: { theme: DesktopWindowTheme }) => void): () => void;
};

function getChangePasswordBridge(): Partial<ChangePasswordBridgeApi> {
  return (window as Window & { kt4Desktop?: Partial<ChangePasswordBridgeApi> }).kt4Desktop ?? {};
}

function resolveLocale(value: string | null | undefined): DesktopUiLocale {
  return normalizeDesktopUiLocale(value) ?? 'zh-CN';
}

function createEmptyDraft(): ChangePasswordDraft {
  return {
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  };
}

function normalizeDesktopBridgeError(error: unknown) {
  return (error instanceof Error ? error.message : String(error ?? ''))
    .replace(/^Error invoking remote method '[^']+':\s*/i, '')
    .replace(/^Error:\s*/i, '')
    .replace(/^TypeError:\s*/i, '')
    .trim() || 'request_failed';
}

function formatChangePasswordError(locale: DesktopUiLocale, error: unknown) {
  const message = normalizeDesktopBridgeError(error);
  const normalized = message.toLowerCase();
  if (
    normalized.includes('invalid_credentials') ||
    normalized.includes('auth_invalid_credentials') ||
    normalized.includes('current_password_invalid') ||
    normalized.includes('current password')
  ) {
    return t(locale, 'changePassword.invalidCurrent');
  }
  if (
    normalized.includes('authentication required') ||
    normalized.includes('invalid token') ||
    normalized.includes('auth_session_expired') ||
    normalized.includes('unauthorized')
  ) {
    return t(locale, 'changePassword.sessionExpired');
  }
  if (normalized.includes('new_password_must_be_different')) {
    return t(locale, 'changePassword.passwordSame');
  }
  if (normalized.includes('password') && normalized.includes('confirm')) {
    return t(locale, 'changePassword.passwordMismatch');
  }
  return message || t(locale, 'changePassword.failure');
}

export function ChangePasswordWindowApp() {
  const params = new URLSearchParams(window.location.search);
  const locale = resolveLocale(params.get('locale'));
  const bridge = useMemo(() => getChangePasswordBridge(), []);
  const [theme, setTheme] = useState<DesktopWindowTheme>(() => resolveWindowThemeFromLocation());
  const [draft, setDraft] = useState<ChangePasswordDraft>(() => createEmptyDraft());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useRemoteDesktopLanguageMessages(bridge, locale);

  useEffect(() => {
    document.title = t(locale, 'changePassword.title');
  }, [locale]);

  useEffect(() => {
    const offTheme = bridge.onChangePasswordWindowThemeChanged?.((payload) => {
      setTheme(payload.theme);
    });
    return () => {
      offTheme?.();
    };
  }, [bridge]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        event.preventDefault();
        void bridge.closeChangePasswordWindow?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [bridge, submitting]);

  function updateField(field: keyof ChangePasswordDraft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) {
      return;
    }

    const currentPassword = draft.currentPassword.trim();
    const newPassword = draft.newPassword.trim();
    const confirmPassword = draft.confirmPassword.trim();
    if (!currentPassword || !newPassword || !confirmPassword) {
      setError(t(locale, 'changePassword.missing'));
      return;
    }
    if (newPassword.length < 6) {
      setError(t(locale, 'changePassword.passwordMinLength'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t(locale, 'changePassword.passwordMismatch'));
      return;
    }
    if (newPassword === currentPassword) {
      setError(t(locale, 'changePassword.passwordSame'));
      return;
    }
    if (!bridge.changePassword) {
      setError(t(locale, 'changePassword.unsupported'));
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await bridge.changePassword({
        currentPassword,
        newPassword,
        confirmPassword
      });
      setDraft(createEmptyDraft());
      await bridge.closeChangePasswordWindow?.();
    } catch (submitError) {
      setError(formatChangePasswordError(locale, submitError));
      setSubmitting(false);
    }
  }

  return (
    <ThemedWindowShell className="change-password-window-shell" kind="change-password" theme={theme}>
      <section className="change-password-window" role="dialog" aria-modal="true" aria-label={t(locale, 'changePassword.title')}>
        <header className="change-password-window__header window-drag-region">
          <div className="change-password-window__intro">
            <span className="change-password-window__mark" aria-hidden="true">
              <IconKey size={24} stroke={1.65} />
            </span>
            <div className="change-password-window__heading">
              <h1>{t(locale, 'changePassword.title')}</h1>
              <p>{t(locale, 'changePassword.lead')}</p>
            </div>
          </div>
          <button
            type="button"
            className="change-password-window__close window-no-drag"
            disabled={submitting}
            aria-label={t(locale, 'common.close')}
            onClick={() => void bridge.closeChangePasswordWindow?.()}
          >
            <IconX size={18} stroke={1.8} />
          </button>
        </header>

        <form className="change-password-window__form window-no-drag" onSubmit={handleSubmit}>
          <div className="change-password-window__body">
            <label className="change-password-window__field">
              <span>
                <IconLock size={16} stroke={1.65} />
                {t(locale, 'changePassword.currentPassword')}
              </span>
              <input
                autoFocus
                type="password"
                autoComplete="current-password"
                value={draft.currentPassword}
                disabled={submitting}
                onChange={(event) => updateField('currentPassword', event.currentTarget.value)}
              />
            </label>
            <label className="change-password-window__field">
              <span>
                <IconKey size={16} stroke={1.65} />
                {t(locale, 'changePassword.newPassword')}
              </span>
              <input
                type="password"
                autoComplete="new-password"
                value={draft.newPassword}
                disabled={submitting}
                onChange={(event) => updateField('newPassword', event.currentTarget.value)}
              />
            </label>
            <label className="change-password-window__field">
              <span>
                <IconKey size={16} stroke={1.65} />
                {t(locale, 'changePassword.confirmPassword')}
              </span>
              <input
                type="password"
                autoComplete="new-password"
                value={draft.confirmPassword}
                disabled={submitting}
                onChange={(event) => updateField('confirmPassword', event.currentTarget.value)}
              />
            </label>
            {error ? (
              <p className="change-password-window__error" role="alert">
                {error}
              </p>
            ) : null}
          </div>
          <footer className="change-password-window__footer">
            <button
              type="button"
              className="secondary-button secondary-button-ghost"
              disabled={submitting}
              onClick={() => void bridge.closeChangePasswordWindow?.()}
            >
              {t(locale, 'common.cancel')}
            </button>
            <button type="submit" className="primary-button" disabled={submitting}>
              {t(locale, 'changePassword.submit')}
            </button>
          </footer>
        </form>
      </section>
    </ThemedWindowShell>
  );
}
