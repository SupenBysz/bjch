import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { IconLock, IconLogout, IconMinus } from '@tabler/icons-react';
import { normalizeDesktopUiLocale, resolveDesktopUiLocalizedText, type DesktopUiLocale } from './i18n/locales';
import {
  ThemedWindowShell,
  resolveWindowThemeFromLocation,
  type DesktopWindowTheme
} from './components/shared/window-appearance';

export interface PrivacyGuardWindowPayload {
  locale: DesktopUiLocale;
  theme?: DesktopWindowTheme;
  username?: string | null;
  lockedAt?: string | null;
  reason?: 'manual' | 'startup_restore' | null;
  labels: {
    title: string;
    subtitle: string;
    password: string;
    unlock: string;
    unlocking: string;
    logout: string;
    minimize: string;
    passwordRequired: string;
    invalidPassword: string;
    unlockFailed: string;
  };
  nonce?: number;
}

interface PrivacyGuardBridge {
  getPrivacyGuardWindowPayload(): Promise<PrivacyGuardWindowPayload | null>;
  submitPrivacyGuardUnlock(args: { password: string }): Promise<{ ok: boolean; error?: string }>;
  requestPrivacyGuardMinimize(): Promise<void>;
  requestPrivacyGuardLogout(args?: { locale?: DesktopUiLocale; theme?: DesktopWindowTheme }): Promise<void>;
  onPrivacyGuardWindowPayloadChanged(listener: (payload: PrivacyGuardWindowPayload) => void): () => void;
  onPrivacyGuardWindowThemeChanged(listener: (payload: { theme: DesktopWindowTheme }) => void): () => void;
}

function getPrivacyGuardBridge(): Partial<PrivacyGuardBridge> {
  return (window as Window & { kt4Desktop?: Partial<PrivacyGuardBridge> }).kt4Desktop ?? {};
}

function resolveLocale(value: string | null | undefined): DesktopUiLocale {
  return normalizeDesktopUiLocale(value) ?? 'zh-CN';
}

function resolveLocaleFromLocation(): DesktopUiLocale {
  return resolveLocale(new URLSearchParams(window.location.search).get('locale'));
}

function buildFallbackPayload(locale: DesktopUiLocale, theme: DesktopWindowTheme): PrivacyGuardWindowPayload {
  const text = (zhCN: string, enUS: string) =>
    resolveDesktopUiLocalizedText(locale, {
      'zh-CN': zhCN,
      'en-US': enUS,
      'zh-TW': zhCN,
      'ja-JP': enUS,
      'ko-KR': enUS,
      'th-TH': enUS,
      'vi-VN': enUS,
      'id-ID': enUS,
      my: enUS,
      'es-ES': enUS,
      'pt-BR': enUS
    });

  return {
    locale,
    theme,
    labels: {
      title: text('离开保护', 'Away protection'),
      subtitle: text('客户端内容已隐藏。请输入当前账号密码以继续使用。', 'Client content is hidden. Enter the current account password to continue.'),
      password: text('当前账号密码', 'Current password'),
      unlock: text('解除保护', 'Unlock'),
      unlocking: text('验证中...', 'Verifying...'),
      logout: text('退出登陆', 'Log out'),
      minimize: text('最小化', 'Minimize'),
      passwordRequired: text('请输入当前账号密码。', 'Enter the current account password.'),
      invalidPassword: text('密码不正确，请重新输入。', 'The password is incorrect. Try again.'),
      unlockFailed: text('解除保护失败，请稍后重试。', 'Unable to unlock. Try again later.')
    }
  };
}

function normalizeBridgeError(error: unknown) {
  return (error instanceof Error ? error.message : String(error ?? ''))
    .replace(/^Error invoking remote method '[^']+':\s*/i, '')
    .replace(/^Error:\s*/i, '')
    .replace(/^TypeError:\s*/i, '')
    .trim();
}

function formatUnlockError(payload: PrivacyGuardWindowPayload, error: unknown) {
  const message = normalizeBridgeError(error);
  const normalized = message.toLowerCase();
  if (!message || normalized.includes('password_required')) {
    return payload.labels.passwordRequired;
  }
  if (
    normalized.includes('invalid_password') ||
    normalized.includes('invalid_credentials') ||
    normalized.includes('auth_invalid_credentials') ||
    normalized.includes('credential') ||
    normalized.includes('unauthorized')
  ) {
    return payload.labels.invalidPassword;
  }
  return message || payload.labels.unlockFailed;
}

export function PrivacyGuardWindowApp() {
  const bridge = useMemo(() => getPrivacyGuardBridge(), []);
  const initialLocale = resolveLocaleFromLocation();
  const initialTheme = resolveWindowThemeFromLocation();
  const passwordInputRef = useRef<HTMLInputElement | null>(null);
  const [theme, setTheme] = useState<DesktopWindowTheme>(() => initialTheme);
  const [payload, setPayload] = useState<PrivacyGuardWindowPayload>(() => buildFallbackPayload(initialLocale, initialTheme));
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = payload.labels.title;
  }, [payload.labels.title]);

  useEffect(() => {
    const timer = window.setTimeout(() => passwordInputRef.current?.focus(), 80);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    let active = true;
    async function loadPayload() {
      const initialPayload = await bridge.getPrivacyGuardWindowPayload?.();
      if (!active || !initialPayload) {
        return;
      }
      setPayload(initialPayload);
      if (initialPayload.theme === 'light' || initialPayload.theme === 'dark') {
        setTheme(initialPayload.theme);
      }
    }

    void loadPayload();
    const offPayload = bridge.onPrivacyGuardWindowPayloadChanged?.((nextPayload) => {
      setPayload(nextPayload);
      if (nextPayload.theme === 'light' || nextPayload.theme === 'dark') {
        setTheme(nextPayload.theme);
      }
    });
    const offTheme = bridge.onPrivacyGuardWindowThemeChanged?.((event) => {
      setTheme(event.theme === 'light' ? 'light' : 'dark');
    });
    return () => {
      active = false;
      offPayload?.();
      offTheme?.();
    };
  }, [bridge]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) {
      return;
    }
    const normalizedPassword = password;
    if (!normalizedPassword) {
      setError(payload.labels.passwordRequired);
      passwordInputRef.current?.focus();
      return;
    }
    if (!bridge.submitPrivacyGuardUnlock) {
      setError(payload.labels.unlockFailed);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const result = await bridge.submitPrivacyGuardUnlock({ password: normalizedPassword });
      if (!result.ok) {
        setError(formatUnlockError(payload, result.error ?? 'unlock_failed'));
        setSubmitting(false);
        setPassword('');
        window.setTimeout(() => passwordInputRef.current?.focus(), 20);
        return;
      }
    } catch (submitError) {
      setError(formatUnlockError(payload, submitError));
      setSubmitting(false);
      setPassword('');
      window.setTimeout(() => passwordInputRef.current?.focus(), 20);
    }
  }

  function handleLogout() {
    void bridge.requestPrivacyGuardLogout?.({ locale: payload.locale, theme });
  }

  function handleMinimize() {
    void bridge.requestPrivacyGuardMinimize?.();
  }

  return (
    <ThemedWindowShell className="privacy-guard-window-shell" kind="privacy-guard" theme={theme}>
      <main className="privacy-guard-window" role="dialog" aria-modal="true" aria-label={payload.labels.title}>
        <header className="privacy-guard-window__titlebar window-drag-region">
          <div className="privacy-guard-window__title">
            <span className="privacy-guard-window__title-icon" aria-hidden="true">
              <IconLock size={15} stroke={1.85} />
            </span>
            <span>{payload.labels.title}</span>
          </div>
          <button
            type="button"
            className="privacy-guard-window__minimize window-no-drag"
            aria-label={payload.labels.minimize}
            title={payload.labels.minimize}
            disabled={submitting}
            onClick={handleMinimize}
          >
            <IconMinus size={16} stroke={2} />
          </button>
        </header>
        <section className="privacy-guard-window__panel">
          <div className="privacy-guard-window__mark" aria-hidden="true">
            <IconLock size={34} stroke={1.65} />
          </div>
          <div className="privacy-guard-window__heading">
            <h1>{payload.labels.title}</h1>
            <p>{payload.labels.subtitle}</p>
          </div>
          {payload.username ? (
            <div className="privacy-guard-window__account" title={payload.username}>
              {payload.username}
            </div>
          ) : null}
          <form className="privacy-guard-window__form window-no-drag" onSubmit={handleSubmit}>
            <label className="privacy-guard-window__field">
              <span>{payload.labels.password}</span>
              <input
                ref={passwordInputRef}
                type="password"
                autoComplete="current-password"
                value={password}
                disabled={submitting}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError(null);
                }}
              />
            </label>
            {error ? (
              <p className="privacy-guard-window__error" role="alert">
                {error}
              </p>
            ) : null}
            <button type="submit" className="privacy-guard-window__unlock" disabled={submitting}>
              {submitting ? payload.labels.unlocking : payload.labels.unlock}
            </button>
          </form>
          <button type="button" className="privacy-guard-window__logout window-no-drag" onClick={handleLogout} disabled={submitting}>
            <IconLogout size={16} stroke={1.75} />
            <span>{payload.labels.logout}</span>
          </button>
        </section>
      </main>
    </ThemedWindowShell>
  );
}
