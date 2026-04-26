import { useEffect, useState } from 'react';
import { IconX } from '@tabler/icons-react';
import { ThemedWindowShell, resolveWindowThemeFromLocation } from './components/shared/window-appearance';

type Locale = 'zh-CN' | 'en-US';

type LoginProxyConfig = {
  enabled: boolean;
  protocol: 'http' | 'https' | 'socks5';
  host: string;
  port: string;
  username: string;
  password: string;
};

const LOGIN_PROXY_STORAGE_KEY = 'kt4-desktop-login-proxy';
const LEGACY_LOGIN_PROXY_STORAGE_KEY = 'kt4-desktop-login-proxy';

const DEFAULT_PROXY_CONFIG: LoginProxyConfig = {
  enabled: false,
  protocol: 'http',
  host: '',
  port: '',
  username: '',
  password: ''
};

const PROXY_WINDOW_COPY: Record<
  Locale,
  {
    title: string;
    subtitle: string;
    network: string;
    enabled: string;
    enabledStatus: string;
    disabledStatus: string;
    toggle: string;
    connection: string;
    protocol: string;
    host: string;
    port: string;
    username: string;
    password: string;
    hostPlaceholder: string;
    optional: string;
    cancel: string;
    save: string;
  }
> = {
  'zh-CN': {
    title: '代理设置',
    subtitle: '启用后，登录和平台访问会优先使用这里配置的代理。',
    network: '网络与代理',
    enabled: '启用代理',
    enabledStatus: '已启用',
    disabledStatus: '未启用',
    toggle: '代理开关',
    connection: '连接配置',
    protocol: '代理协议',
    host: '代理地址',
    port: '端口',
    username: '用户名',
    password: '密码',
    hostPlaceholder: '请输入代理地址',
    optional: '可选',
    cancel: '取消',
    save: '保存'
  },
  'en-US': {
    title: 'Proxy Settings',
    subtitle: 'When enabled, sign-in and platform access prefer this proxy configuration.',
    network: 'Network & Proxy',
    enabled: 'Enable Proxy',
    enabledStatus: 'Enabled',
    disabledStatus: 'Disabled',
    toggle: 'Proxy toggle',
    connection: 'Connection',
    protocol: 'Proxy Protocol',
    host: 'Proxy Host',
    port: 'Proxy Port',
    username: 'Username',
    password: 'Password',
    hostPlaceholder: 'Enter proxy host',
    optional: 'Optional',
    cancel: 'Cancel',
    save: 'Save'
  }
};

function resolveLocale(value: string | null): Locale {
  return value === 'en-US' ? 'en-US' : 'zh-CN';
}

function readLocalStorageWithLegacyFallback(primaryKey: string, legacyKey?: string) {
  const primaryValue = window.localStorage.getItem(primaryKey);
  if (primaryValue != null) {
    return primaryValue;
  }
  return legacyKey ? window.localStorage.getItem(legacyKey) : null;
}

function writeLocalStorageWithLegacyMirror(primaryKey: string, value: string, legacyKey?: string) {
  window.localStorage.setItem(primaryKey, value);
  if (legacyKey) {
    window.localStorage.setItem(legacyKey, value);
  }
}

function loadProxyConfig(): LoginProxyConfig {
  try {
    const raw = readLocalStorageWithLegacyFallback(LOGIN_PROXY_STORAGE_KEY, LEGACY_LOGIN_PROXY_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_PROXY_CONFIG;
    }
    const parsed = JSON.parse(raw) as Partial<LoginProxyConfig>;
    return {
      enabled: parsed.enabled ?? false,
      protocol:
        parsed.protocol === 'https' || parsed.protocol === 'socks5' || parsed.protocol === 'http'
          ? parsed.protocol
          : 'http',
      host: parsed.host ?? '',
      port: parsed.port ?? '',
      username: parsed.username ?? '',
      password: parsed.password ?? ''
    };
  } catch {
    return DEFAULT_PROXY_CONFIG;
  }
}

export function ProxySettingsWindowApp() {
  const params = new URLSearchParams(window.location.search);
  const locale = resolveLocale(params.get('locale'));
  const theme = resolveWindowThemeFromLocation();
  const copy = PROXY_WINDOW_COPY[locale];
  const [draft, setDraft] = useState<LoginProxyConfig>(() => loadProxyConfig());

  useEffect(() => {
    document.title = copy.title;
  }, [copy.title]);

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

  function handleSave() {
    writeLocalStorageWithLegacyMirror(
      LOGIN_PROXY_STORAGE_KEY,
      JSON.stringify(draft),
      LEGACY_LOGIN_PROXY_STORAGE_KEY
    );
    window.close();
  }

  return (
    <ThemedWindowShell className="login-proxy-window-shell" kind="login-proxy" theme={theme}>
      <section className="login-proxy-window" role="dialog" aria-modal="true" aria-label={copy.title}>
        <header className="login-proxy-window__header window-drag-region">
          <div className="login-proxy-window__heading">
            <h1>{copy.title}</h1>
            <p>{copy.subtitle}</p>
          </div>
          <button
            type="button"
            className="login-proxy-window__close window-no-drag"
            aria-label={locale === 'zh-CN' ? '关闭代理设置' : 'Close proxy settings'}
            onClick={() => window.close()}
          >
            <IconX size={18} stroke={1.8} />
          </button>
        </header>

        <main className="login-proxy-window__body kt4-themed-scrollbar window-no-drag">
          <div className="login-proxy-modal-body">
            <section className="login-proxy-modal__summary">
              <div className="login-proxy-modal__eyebrow">
                <span>{copy.network}</span>
                <span className="login-proxy-modal__pill">
                  {draft.enabled ? copy.enabledStatus : copy.disabledStatus}
                </span>
              </div>
              <span className="login-proxy-modal__section-label">{copy.toggle}</span>
              <label className="login-proxy-modal__switch">
                <input
                  type="checkbox"
                  checked={draft.enabled}
                  onChange={(event) => setDraft((current) => ({ ...current, enabled: event.target.checked }))}
                />
                <span>{copy.enabled}</span>
              </label>
            </section>

            <article className="login-proxy-modal__body-panel">
              <span className="login-proxy-modal__section-label">{copy.connection}</span>
              <div className="login-proxy-modal__grid">
                <label className="login-proxy-modal__field">
                  <span>{copy.protocol}</span>
                  <select
                    className="login-proxy-modal__select"
                    value={draft.protocol}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        protocol: event.target.value as LoginProxyConfig['protocol']
                      }))
                    }
                  >
                    <option value="http">HTTP</option>
                    <option value="https">HTTPS</option>
                    <option value="socks5">SOCKS5</option>
                  </select>
                </label>
                <label className="login-proxy-modal__field">
                  <span>{copy.port}</span>
                  <input
                    className="login-proxy-modal__input"
                    value={draft.port}
                    onChange={(event) => setDraft((current) => ({ ...current, port: event.target.value }))}
                    placeholder="7890"
                  />
                </label>
              </div>
              <label className="login-proxy-modal__field login-proxy-modal__field--wide">
                <span>{copy.host}</span>
                <input
                  className="login-proxy-modal__input"
                  value={draft.host}
                  onChange={(event) => setDraft((current) => ({ ...current, host: event.target.value }))}
                  placeholder={copy.hostPlaceholder}
                />
              </label>
              <div className="login-proxy-modal__grid">
                <label className="login-proxy-modal__field">
                  <span>{copy.username}</span>
                  <input
                    className="login-proxy-modal__input"
                    value={draft.username}
                    onChange={(event) => setDraft((current) => ({ ...current, username: event.target.value }))}
                    placeholder={copy.optional}
                  />
                </label>
                <label className="login-proxy-modal__field">
                  <span>{copy.password}</span>
                  <input
                    className="login-proxy-modal__input"
                    type="password"
                    value={draft.password}
                    onChange={(event) => setDraft((current) => ({ ...current, password: event.target.value }))}
                    placeholder={copy.optional}
                  />
                </label>
              </div>
            </article>
          </div>
        </main>

        <footer className="login-proxy-window__footer window-no-drag">
          <button className="login-proxy-modal__dismiss" type="button" onClick={() => window.close()}>
            {copy.cancel}
          </button>
          <button className="login-proxy-modal__action" type="button" onClick={handleSave}>
            {copy.save}
          </button>
        </footer>
      </section>
    </ThemedWindowShell>
  );
}
