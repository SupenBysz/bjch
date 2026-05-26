import type {
  Kt4InvitationAcceptResultV1,
  Kt4InvitationVerifyResultV1
} from '@kt4/contracts';
import { normalizeDesktopUiLocale } from './i18n/locales';
import { useEffect, useState, type FormEvent } from 'react';
import { IconIdBadge2, IconKey, IconLock, IconUserCircle, IconX } from '@tabler/icons-react';
import { ThemedWindowShell, resolveWindowThemeFromLocation } from './components/shared/window-appearance';
import { useRemoteDesktopLanguageMessages } from './i18n/remote-messages';
import { t } from './i18n/t';

type Locale = import('./i18n/locales').DesktopUiLocale;

type RegisterDraft = {
  username: string;
  displayName: string;
  password: string;
  confirmPassword: string;
  inviteCode: string;
};

type RegisterStatus = 'idle' | 'verifying' | 'ready' | 'submitting' | 'success';

type RegisterAccountBridgeApi = {
  cancelRegisterAccountWindow(): Promise<void>;
  verifyRegisterInvitation(args: { inviteCode: string }): Promise<Kt4InvitationVerifyResultV1>;
  registerAccount(args: {
    inviteCode: string;
    username: string;
    displayName?: string;
    password: string;
  }): Promise<Kt4InvitationAcceptResultV1>;
  getUiLanguageMessages?(args: { locale: Locale }): Promise<{ locale: Locale; messages?: Record<string, string> }>;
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

function invitationTargetText(preview: Kt4InvitationVerifyResultV1 | null) {
  if (!preview) {
    return '';
  }
  if (preview.targetType === 'team') {
    return [preview.institutionName, preview.teamName].filter(Boolean).join(' / ');
  }
  return preview.institutionName || '';
}

function invitationUnavailableText(locale: Locale, reason?: string) {
  switch ((reason || '').trim()) {
    case 'disabled':
      return t(locale, 'register.inviteUnavailable.disabled');
    case 'expired':
      return t(locale, 'register.inviteUnavailable.expired');
    case 'exhausted':
      return t(locale, 'register.inviteUnavailable.exhausted');
    case 'target_unavailable':
      return t(locale, 'register.inviteUnavailable.targetUnavailable');
    default:
      return t(locale, 'register.inviteInvalid');
  }
}

export function RegisterAccountWindowApp() {
  const params = new URLSearchParams(window.location.search);
  const locale = resolveLocale(params.get('locale'));
  const theme = resolveWindowThemeFromLocation();
  const bridge = (window as Window & { kt4Desktop?: RegisterAccountBridgeApi }).kt4Desktop;
  useRemoteDesktopLanguageMessages(bridge, locale);
  const [draft, setDraft] = useState<RegisterDraft>(() => createEmptyRegisterDraft());
  const [status, setStatus] = useState<RegisterStatus>('idle');
  const [preview, setPreview] = useState<Kt4InvitationVerifyResultV1 | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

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

  async function verifyInviteCode(force = false) {
    const inviteCode = draft.inviteCode.trim();
    if (!inviteCode) {
      setPreview(null);
      if (force) {
        setError(t(locale, 'register.inviteRequired'));
      }
      return null;
    }
    if (!bridge?.verifyRegisterInvitation) {
      setError(t(locale, 'register.apiUnavailable'));
      return null;
    }
    setStatus('verifying');
    setError(null);
    setSuccess(null);
    try {
      const result = await bridge.verifyRegisterInvitation({ inviteCode });
      if (!result.available) {
        setPreview(result);
        setStatus('idle');
        setError(invitationUnavailableText(locale, result.unavailableReason));
        return null;
      }
      setPreview(result);
      setStatus('ready');
      return result;
    } catch (error) {
      setPreview(null);
      setStatus('idle');
      setError(error instanceof Error ? error.message : t(locale, 'register.inviteInvalid'));
      return null;
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!draft.inviteCode.trim() || !draft.username.trim() || !draft.password || !draft.confirmPassword) {
      setError(t(locale, 'register.missing'));
      return;
    }

    if (draft.password !== draft.confirmPassword) {
      setError(t(locale, 'register.passwordMismatch'));
      return;
    }

    if (!bridge?.registerAccount) {
      setError(t(locale, 'register.apiUnavailable'));
      return;
    }

    const verified = preview?.available ? preview : await verifyInviteCode(true);
    if (!verified?.available) {
      return;
    }

    setStatus('submitting');
    setError(null);
    setSuccess(null);
    try {
      const result = await bridge.registerAccount({
        inviteCode: draft.inviteCode.trim(),
        username: draft.username.trim(),
        displayName: draft.displayName.trim(),
        password: draft.password
      });
      setStatus('success');
      setSuccess(t(locale, 'register.success', { tenant: result.activeTenant.name || invitationTargetText(verified) || '' }));
      setDraft((current) => ({ ...current, password: '', confirmPassword: '' }));
    } catch (error) {
      setStatus('ready');
      setError(error instanceof Error ? error.message : t(locale, 'register.failure'));
    }
  }

  function updateDraftField(field: keyof RegisterDraft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
    if (field === 'inviteCode') {
      setPreview(null);
      setStatus('idle');
    }
    setError(null);
    setSuccess(null);
  }

  const submitting = status === 'submitting';
  const verifying = status === 'verifying';
  const targetText = invitationTargetText(preview);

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
            <section className="register-account-window__section register-account-window__section--compact">
              <div className="register-account-window__section-heading">
                <h2>{t(locale, 'register.teamSection')}</h2>
              </div>
              <label className="field register-account-window__field register-account-window__field--invite">
                <span>
                  <IconKey size={16} stroke={1.65} />
                  {t(locale, 'register.inviteCode')}
                </span>
                <div className="register-account-window__invite-row">
                  <input
                    autoFocus
                    value={draft.inviteCode}
                    onBlur={() => void verifyInviteCode(false)}
                    onChange={(event) => updateDraftField('inviteCode', event.currentTarget.value)}
                    placeholder={t(locale, 'register.inviteCodePlaceholder')}
                    disabled={submitting || status === 'success'}
                  />
                  <button
                    type="button"
                    className="secondary-button secondary-button-ghost register-account-window__verify"
                    onClick={() => void verifyInviteCode(true)}
                    disabled={verifying || submitting || status === 'success'}
                  >
                    {verifying ? t(locale, 'register.verifyingInvite') : t(locale, 'register.verify')}
                  </button>
                </div>
              </label>
              {preview?.available && targetText ? (
                <p className="register-account-window__message register-account-window__message--success">
                  {t(locale, 'register.invitePreview', { target: targetText })}
                </p>
              ) : null}
            </section>

            <section className="register-account-window__section">
              <h2>{t(locale, 'register.accountSection')}</h2>
              <label className="field register-account-window__field">
                <span>
                  <IconUserCircle size={16} stroke={1.65} />
                  {t(locale, 'register.username')}
                </span>
                <input
                  autoComplete="username"
                  value={draft.username}
                  onChange={(event) => updateDraftField('username', event.currentTarget.value)}
                  placeholder={t(locale, 'register.usernamePlaceholder')}
                  disabled={submitting || status === 'success'}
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
                  disabled={submitting || status === 'success'}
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
                    disabled={submitting || status === 'success'}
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
                    disabled={submitting || status === 'success'}
                  />
                </label>
              </div>
            </section>

            {error ? <p className="register-account-window__message">{error}</p> : null}
            {success ? <p className="register-account-window__message register-account-window__message--success">{success}</p> : null}
          </div>

          <footer className="register-account-window__footer">
            <button className="secondary-button secondary-button-ghost" type="button" onClick={() => void bridge?.cancelRegisterAccountWindow()}>
              {status === 'success' ? t(locale, 'common.close') : t(locale, 'common.cancel')}
            </button>
            <button className="primary-button" type="submit" disabled={submitting || verifying || status === 'success'}>
              {submitting ? t(locale, 'register.submitPending') : t(locale, 'register.submit')}
            </button>
          </footer>
        </form>
      </section>
    </ThemedWindowShell>
  );
}
