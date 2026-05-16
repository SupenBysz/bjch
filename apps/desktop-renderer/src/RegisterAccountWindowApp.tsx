import { normalizeDesktopUiLocale } from './i18n/locales';
import { useEffect, useState, type FormEvent } from 'react';
import { IconIdBadge2, IconKey, IconLock, IconUserCircle, IconX } from '@tabler/icons-react';
import { ThemedWindowShell, resolveWindowThemeFromLocation } from './components/shared/window-appearance';
import { t } from './i18n/t';

type Locale = import('./i18n/locales').DesktopUiLocale;

type RegisterDraft = {
  username: string;
  displayName: string;
  password: string;
  confirmPassword: string;
  inviteCode: string;
};

type RegisterAccountBridgeApi = {
  cancelRegisterAccountWindow(): Promise<void>;
};

function resolveLocale(value: string | null): Locale {
  return normalizeDesktopUiLocale(value) ?? 'zh-CN';
}

function createEmptyRegisterDraft(): RegisterDraft {
  return {
    username: '',
    displayName: '',
    password: '',
    confirmPassword: '',
    inviteCode: ''
  };
}

export function RegisterAccountWindowApp() {
  const params = new URLSearchParams(window.location.search);
  const locale = resolveLocale(params.get('locale'));
  const theme = resolveWindowThemeFromLocation();
  const bridge = (window as Window & { kt4Desktop?: RegisterAccountBridgeApi }).kt4Desktop;
  const [draft, setDraft] = useState<RegisterDraft>(() => createEmptyRegisterDraft());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = t(locale, 'register.title');
  }, [locale]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        void bridge?.cancelRegisterAccountWindow();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bridge]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!draft.username.trim() || !draft.password || !draft.confirmPassword) {
      setError(t(locale, 'register.missing'));
      return;
    }

    if (draft.password !== draft.confirmPassword) {
      setError(t(locale, 'register.passwordMismatch'));
      return;
    }

    setError(t(locale, 'register.pending'));
  }

  function updateDraftField(field: keyof RegisterDraft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  return (
    <ThemedWindowShell className="register-account-window-shell" kind="register-account" theme={theme}>
      <section className="register-account-window" role="dialog" aria-modal="true" aria-label={t(locale, 'register.title')}>
        <header className="register-account-window__header window-drag-region">
          <div className="register-account-window__intro">
            <span className="register-account-window__mark" aria-hidden="true">
              <IconUserCircle size={26} stroke={1.55} />
            </span>
            <div className="register-account-window__heading">
              <h1>{t(locale, 'register.title')}</h1>
              <p>{t(locale, 'register.lead')}</p>
            </div>
          </div>
          <button
            type="button"
            className="register-account-window__close window-no-drag"
            aria-label={t(locale, 'register.close')}
            onClick={() => void bridge?.cancelRegisterAccountWindow()}
          >
            <IconX size={18} stroke={1.8} />
          </button>
        </header>

        <form className="register-account-window__form window-no-drag" onSubmit={handleSubmit}>
          <div className="register-account-window__body">
            <section className="register-account-window__section">
              <h2>{t(locale, 'register.accountSection')}</h2>
              <label className="field register-account-window__field">
                <span>
                  <IconUserCircle size={16} stroke={1.65} />
                  {t(locale, 'register.username')}
                </span>
                <input
                  autoFocus
                  autoComplete="username"
                  value={draft.username}
                  onChange={(event) => updateDraftField('username', event.currentTarget.value)}
                  placeholder={t(locale, 'register.usernamePlaceholder')}
                />
              </label>
              <label className="field register-account-window__field">
                <span>
                  <IconIdBadge2 size={16} stroke={1.65} />
                  {t(locale, 'register.displayName')}
                </span>
                <input
                  autoComplete="name"
                  value={draft.displayName}
                  onChange={(event) => updateDraftField('displayName', event.currentTarget.value)}
                  placeholder={t(locale, 'register.displayNamePlaceholder')}
                />
              </label>
            </section>

            <section className="register-account-window__section">
              <h2>{t(locale, 'register.securitySection')}</h2>
              <div className="register-account-window__field-grid">
                <label className="field register-account-window__field">
                  <span>
                    <IconLock size={16} stroke={1.65} />
                    {t(locale, 'register.password')}
                  </span>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={draft.password}
                    onChange={(event) => updateDraftField('password', event.currentTarget.value)}
                    placeholder={t(locale, 'register.passwordPlaceholder')}
                  />
                </label>
                <label className="field register-account-window__field">
                  <span>
                    <IconLock size={16} stroke={1.65} />
                    {t(locale, 'register.confirmPassword')}
                  </span>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={draft.confirmPassword}
                    onChange={(event) => updateDraftField('confirmPassword', event.currentTarget.value)}
                    placeholder={t(locale, 'register.confirmPasswordPlaceholder')}
                  />
                </label>
              </div>
            </section>

            <section className="register-account-window__section register-account-window__section--compact">
              <div className="register-account-window__section-heading">
                <h2>{t(locale, 'register.teamSection')}</h2>
                <span>{t(locale, 'register.optional')}</span>
              </div>
              <label className="field register-account-window__field">
                <span>
                  <IconKey size={16} stroke={1.65} />
                  {t(locale, 'register.inviteCode')}
                </span>
                <input
                  value={draft.inviteCode}
                  onChange={(event) => updateDraftField('inviteCode', event.currentTarget.value)}
                  placeholder={t(locale, 'register.inviteCodePlaceholder')}
                />
              </label>
            </section>

            {error ? <p className="register-account-window__message">{error}</p> : null}
          </div>

          <footer className="register-account-window__footer">
            <button className="secondary-button secondary-button-ghost" type="button" onClick={() => void bridge?.cancelRegisterAccountWindow()}>
              {t(locale, 'common.cancel')}
            </button>
            <button className="primary-button" type="submit">
              {t(locale, 'register.submit')}
            </button>
          </footer>
        </form>
      </section>
    </ThemedWindowShell>
  );
}
