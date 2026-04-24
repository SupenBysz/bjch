import { useEffect, useState, type FormEvent } from 'react';
import { IconX } from '@tabler/icons-react';
import { ThemedWindowShell, resolveWindowThemeFromLocation } from './components/shared/window-appearance';

type Locale = 'zh-CN' | 'en-US';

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

const REGISTER_COPY: Record<
  Locale,
  {
    title: string;
    lead: string;
    username: string;
    displayName: string;
    password: string;
    confirmPassword: string;
    inviteCode: string;
    usernamePlaceholder: string;
    displayNamePlaceholder: string;
    passwordPlaceholder: string;
    confirmPasswordPlaceholder: string;
    inviteCodePlaceholder: string;
    missing: string;
    passwordMismatch: string;
    pending: string;
    cancel: string;
    submit: string;
    close: string;
  }
> = {
  'zh-CN': {
    title: '注册业务账号',
    lead: '填写账号信息后创建客户端账号；团队绑定码用于加入指定团队。',
    username: '账号',
    displayName: '姓名 / 昵称',
    password: '密码',
    confirmPassword: '确认密码',
    inviteCode: '团队绑定码 / 邀请码',
    usernamePlaceholder: '请输入登录账号',
    displayNamePlaceholder: '请输入姓名或昵称',
    passwordPlaceholder: '请输入密码',
    confirmPasswordPlaceholder: '请再次输入密码',
    inviteCodePlaceholder: '可选，已有团队绑定码时填写',
    missing: '请填写账号、密码和确认密码',
    passwordMismatch: '两次输入的密码不一致',
    pending: '注册接口待接入，当前仅完成注册表单入口。',
    cancel: '取消',
    submit: '注册',
    close: '关闭注册窗口'
  },
  'en-US': {
    title: 'Register Business Account',
    lead: 'Create a client account. Use a team binding or invite code to join a team.',
    username: 'Username',
    displayName: 'Name / Nickname',
    password: 'Password',
    confirmPassword: 'Confirm Password',
    inviteCode: 'Team Binding / Invite Code',
    usernamePlaceholder: 'Enter username',
    displayNamePlaceholder: 'Enter name or nickname',
    passwordPlaceholder: 'Enter password',
    confirmPasswordPlaceholder: 'Enter password again',
    inviteCodePlaceholder: 'Optional if you have a team code',
    missing: 'Enter username, password, and confirmation',
    passwordMismatch: 'Passwords do not match',
    pending: 'Registration API is not connected yet. The form entry is ready.',
    cancel: 'Cancel',
    submit: 'Register',
    close: 'Close register window'
  }
};

function resolveLocale(value: string | null): Locale {
  return value === 'en-US' ? 'en-US' : 'zh-CN';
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
  const copy = REGISTER_COPY[locale];
  const bridge = (window as Window & { kt4Desktop?: RegisterAccountBridgeApi }).kt4Desktop;
  const [draft, setDraft] = useState<RegisterDraft>(() => createEmptyRegisterDraft());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = copy.title;
  }, [copy.title]);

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
      setError(copy.missing);
      return;
    }

    if (draft.password !== draft.confirmPassword) {
      setError(copy.passwordMismatch);
      return;
    }

    setError(copy.pending);
  }

  function updateDraftField(field: keyof RegisterDraft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  return (
    <ThemedWindowShell className="register-account-window-shell" kind="register-account" theme={theme}>
      <section className="register-account-window" role="dialog" aria-modal="true" aria-label={copy.title}>
        <header className="register-account-window__header window-drag-region">
          <div className="register-account-window__heading">
            <h1>{copy.title}</h1>
            <p>{copy.lead}</p>
          </div>
          <button
            type="button"
            className="register-account-window__close window-no-drag"
            aria-label={copy.close}
            onClick={() => void bridge?.cancelRegisterAccountWindow()}
          >
            <IconX size={18} stroke={1.8} />
          </button>
        </header>

        <form className="register-account-window__form window-no-drag" onSubmit={handleSubmit}>
          <div className="register-account-window__body">
            <label className="field register-account-window__field">
              <span>{copy.username}</span>
              <input
                autoFocus
                value={draft.username}
                onChange={(event) => updateDraftField('username', event.currentTarget.value)}
                placeholder={copy.usernamePlaceholder}
              />
            </label>
            <label className="field register-account-window__field">
              <span>{copy.displayName}</span>
              <input
                value={draft.displayName}
                onChange={(event) => updateDraftField('displayName', event.currentTarget.value)}
                placeholder={copy.displayNamePlaceholder}
              />
            </label>
            <label className="field register-account-window__field">
              <span>{copy.password}</span>
              <input
                type="password"
                value={draft.password}
                onChange={(event) => updateDraftField('password', event.currentTarget.value)}
                placeholder={copy.passwordPlaceholder}
              />
            </label>
            <label className="field register-account-window__field">
              <span>{copy.confirmPassword}</span>
              <input
                type="password"
                value={draft.confirmPassword}
                onChange={(event) => updateDraftField('confirmPassword', event.currentTarget.value)}
                placeholder={copy.confirmPasswordPlaceholder}
              />
            </label>
            <label className="field register-account-window__field">
              <span>{copy.inviteCode}</span>
              <input
                value={draft.inviteCode}
                onChange={(event) => updateDraftField('inviteCode', event.currentTarget.value)}
                placeholder={copy.inviteCodePlaceholder}
              />
            </label>
            {error ? <p className="error-message error-message--compact">{error}</p> : null}
          </div>

          <footer className="register-account-window__footer">
            <button className="secondary-button secondary-button-ghost" type="button" onClick={() => void bridge?.cancelRegisterAccountWindow()}>
              {copy.cancel}
            </button>
            <button className="primary-button" type="submit">
              {copy.submit}
            </button>
          </footer>
        </form>
      </section>
    </ThemedWindowShell>
  );
}
