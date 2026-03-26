import { useEffect, useState, type FormEvent } from 'react';
import type { DesktopAuthSnapshotV1, DesktopLoginDiagnosticsV1 } from '@kt3/contracts';

type DesktopBridgeApi = {
  version: string;
  ping(): string;
  getAuthSnapshot(): Promise<DesktopAuthSnapshotV1>;
  getLoginDiagnostics(): Promise<DesktopLoginDiagnosticsV1>;
  login(args: { username: string; password: string }): Promise<DesktopAuthSnapshotV1>;
  logout(): Promise<DesktopAuthSnapshotV1>;
  getRuntimeSummary(): Promise<{
    identity: { appName: string; appVersion: string; deviceId: string };
    options: { mode: 'development' | 'production' | 'test'; runtimeMode: 'official' | 'private' };
    auth?: DesktopAuthSnapshotV1;
    services: Array<{ serviceName: string; baseUrl: string }>;
    modules: Array<{ moduleId: string; version: string }>;
    plugins: Array<{ pluginId: string; version: string; platform: string; targetViewId: string; lifecycleStages: string[] }>;
    debug: {
      state: 'idle' | 'attached';
      pluginId?: string;
      sessionId?: string;
      runtimeInjectionDiagnostics?: {
        expectedPlatforms: string[];
        coveredPlatforms: string[];
        missingPlatforms: string[];
      };
    };
    translation?: {
      defaultProvider: string;
      fallbackChain: string[];
      availableProviders: string[];
      meteringTotals: {
        requestCount: number;
        successCount: number;
        failureCount: number;
        billableCharCount: number;
      };
    };
    proxy?: { mode: string; selectedNodeId?: string | null; candidateNodeIds: string[] };
    privateMode?: {
      runtimeMode: 'official' | 'private';
      policySource: 'local-default' | 'service-context';
      sendGatePolicy: {
        mode: string;
        requireTranslationBeforeSend: boolean;
        blockOnHighRisk: boolean;
        notifyOnRisk: boolean;
      };
      lastBlockedReason?: string;
    };
    conversationPipeline: {
      eventCount: number;
      checkpointCount: number;
      dedupe: {
        duplicateCount: number;
      };
    };
  }>;
};

type RuntimeSummary = Awaited<ReturnType<DesktopBridgeApi['getRuntimeSummary']>>;

declare global {
  interface Window {
    kt3Desktop?: DesktopBridgeApi;
  }
}

type Locale = 'zh-CN' | 'en-US';
type LoginProxyConfig = {
  enabled: boolean;
  protocol: 'http' | 'https' | 'socks5';
  host: string;
  port: string;
  username: string;
  password: string;
};

const LOGIN_COPY: Record<
  Locale,
  {
    eyebrow: string;
    title: string;
    lead: string;
    chipAccount: string;
    chipSession: string;
    username: string;
    password: string;
    usernamePlaceholder: string;
    passwordPlaceholder: string;
    submit: string;
    submitting: string;
    reset: string;
    languageZh: string;
    languageEn: string;
    version: string;
    network: string;
    measuring: string;
    excellent: string;
    good: string;
    normal: string;
    slow: string;
    timeout: string;
    failed: string;
    loginMissing: string;
    loginFailed: string;
    proxySettings: string;
    proxyEnabled: string;
    proxyProtocol: string;
    proxyHost: string;
    proxyPort: string;
    proxyUsername: string;
    proxyPassword: string;
    save: string;
    cancel: string;
  }
> = {
  'zh-CN': {
    eyebrow: '业务作业端',
    title: '欢迎登陆',
    lead: '控天AI智能拓客系统，聚焦社交平台客户沟通、自动翻译、推荐回复、接粉获客与自动化作业，帮助业务团队更高效地持续跟进客户。',
    chipAccount: '业务账号',
    chipSession: '多语言支持',
    username: '账号',
    password: '密码',
    usernamePlaceholder: '请输入账号',
    passwordPlaceholder: '请输入密码',
    submit: '登录',
    submitting: '登录中...',
    reset: '清空',
    languageZh: '中文',
    languageEn: 'EN',
    version: '版本',
    network: '网络响应',
    measuring: '测速中',
    excellent: '优秀',
    good: '良好',
    normal: '一般',
    slow: '较慢',
    timeout: '超时',
    failed: '异常',
    loginMissing: '请输入账号和密码',
    loginFailed: '登录失败',
    proxySettings: '代理设置',
    proxyEnabled: '启用代理',
    proxyProtocol: '协议',
    proxyHost: '地址',
    proxyPort: '端口',
    proxyUsername: '用户名',
    proxyPassword: '密码',
    save: '保存',
    cancel: '取消'
  },
  'en-US': {
    eyebrow: 'Business Workspace',
    title: 'Welcome',
    lead: 'Kontian AI Smart Growth focuses on social customer communication, auto translation, reply suggestions, lead generation, and automation to help teams follow up customers more efficiently.',
    chipAccount: 'Business Account',
    chipSession: 'Multilingual Ready',
    username: 'Username',
    password: 'Password',
    usernamePlaceholder: 'Enter username',
    passwordPlaceholder: 'Enter password',
    submit: 'Sign In',
    submitting: 'Signing in...',
    reset: 'Clear',
    languageZh: '中文',
    languageEn: 'EN',
    version: 'Version',
    network: 'Network',
    measuring: 'Measuring',
    excellent: 'Excellent',
    good: 'Good',
    normal: 'Normal',
    slow: 'Slow',
    timeout: 'Timeout',
    failed: 'Failed',
    loginMissing: 'Enter both username and password',
    loginFailed: 'Sign in failed',
    proxySettings: 'Proxy Settings',
    proxyEnabled: 'Enable Proxy',
    proxyProtocol: 'Protocol',
    proxyHost: 'Host',
    proxyPort: 'Port',
    proxyUsername: 'Username',
    proxyPassword: 'Password',
    save: 'Save',
    cancel: 'Cancel'
  }
};

const LOGIN_PROXY_STORAGE_KEY = 'kt3-desktop-login-proxy';

function loadProxyConfig(): LoginProxyConfig {
  if (typeof window === 'undefined') {
    return {
      enabled: false,
      protocol: 'http',
      host: '',
      port: '',
      username: '',
      password: ''
    };
  }

  try {
    const raw = window.localStorage.getItem(LOGIN_PROXY_STORAGE_KEY);
    if (!raw) {
      return {
        enabled: false,
        protocol: 'http',
        host: '',
        port: '',
        username: '',
        password: ''
      };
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
    return {
      enabled: false,
      protocol: 'http',
      host: '',
      port: '',
      username: '',
      password: ''
    };
  }
}

function StatusBadge({ status }: { status?: DesktopAuthSnapshotV1['status'] }) {
  return <span className={`auth-status auth-status-${status ?? 'anonymous'}`}>{status ?? 'anonymous'}</span>;
}

export function App() {
  const bridge = window.kt3Desktop;
  const [auth, setAuth] = useState<DesktopAuthSnapshotV1 | null>(null);
  const [summary, setSummary] = useState<RuntimeSummary | null>(null);
  const [diagnostics, setDiagnostics] = useState<DesktopLoginDiagnosticsV1 | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isProxyModalOpen, setIsProxyModalOpen] = useState(false);
  const [proxyDraft, setProxyDraft] = useState<LoginProxyConfig>(() => loadProxyConfig());
  const [locale, setLocale] = useState<Locale>(() => {
    if (typeof window === 'undefined') {
      return 'zh-CN';
    }
    const persisted = window.localStorage.getItem('kt3-desktop-locale');
    if (persisted === 'zh-CN' || persisted === 'en-US') {
      return persisted;
    }
    return navigator.language.toLowerCase().startsWith('en') ? 'en-US' : 'zh-CN';
  });

  const isAuthenticated = auth?.status === 'authenticated';
  const copy = LOGIN_COPY[locale];

  useEffect(() => {
    let active = true;
    let timer: number | undefined;

    async function load() {
      if (!bridge) {
        if (active) {
          setError('preload bridge unavailable');
        }
        return;
      }

      try {
        const authSnapshot = await bridge.getAuthSnapshot();
        if (!active) {
          return;
        }
        setAuth(authSnapshot);

        if (authSnapshot.status === 'authenticated') {
          const runtimeSummary = await bridge.getRuntimeSummary();
          if (!active) {
            return;
          }
          setSummary(runtimeSummary);
        } else {
          setSummary(null);
        }
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'desktop runtime load failed');
        }
      }
    }

    void load();
    timer = window.setInterval(() => {
      void load();
    }, 2_000);

    return () => {
      active = false;
      if (timer) {
        window.clearInterval(timer);
      }
    };
  }, [bridge]);

  useEffect(() => {
    window.localStorage.setItem('kt3-desktop-locale', locale);
  }, [locale]);

  useEffect(() => {
    let active = true;
    let timer: number | undefined;

    async function loadDiagnostics() {
      if (!bridge) {
        return;
      }

      try {
        const result = await bridge.getLoginDiagnostics();
        if (active) {
          setDiagnostics(result);
        }
      } catch {
        if (active) {
          setDiagnostics(null);
        }
      }
    }

    if (!isAuthenticated) {
      void loadDiagnostics();
      timer = window.setInterval(() => {
        void loadDiagnostics();
      }, 5_000);
    }

    return () => {
      active = false;
      if (timer) {
        window.clearInterval(timer);
      }
    };
  }, [bridge, isAuthenticated]);

  function handleSaveProxy() {
    window.localStorage.setItem(LOGIN_PROXY_STORAGE_KEY, JSON.stringify(proxyDraft));
    setIsProxyModalOpen(false);
  }

  function resolveNetworkText() {
    const probes = diagnostics?.probes ?? [];
    const successfulLatencies = probes
      .filter((entry) => entry.status === 'ok' && typeof entry.latencyMs === 'number')
      .map((entry) => entry.latencyMs as number);

    if (successfulLatencies.length > 0) {
      const latency = Math.max(...successfulLatencies);
      const quality =
        latency <= 120
          ? copy.excellent
          : latency <= 220
            ? copy.good
            : latency <= 420
              ? copy.normal
              : copy.slow;
      return `${copy.network}${quality} (${latency}ms)`;
    }

    if (probes.some((entry) => entry.status === 'timeout')) {
      return `${copy.network}${copy.timeout}`;
    }

    if (probes.length > 0) {
      return `${copy.network}${copy.failed}`;
    }

    return `${copy.network}${copy.measuring}`;
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!bridge) {
      setError('preload bridge unavailable');
      return;
    }
    if (!username.trim() || !password.trim()) {
      setError(copy.loginMissing);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const snapshot = await bridge.login({
        username: username.trim(),
        password: password.trim()
      });
      setAuth(snapshot);
      if (snapshot.status !== 'authenticated') {
        setError(snapshot.lastError ?? '登录失败');
        return;
      }
      const runtimeSummary = await bridge.getRuntimeSummary();
      setSummary(runtimeSummary);
      setPassword('');
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : copy.loginFailed);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    if (!bridge) {
      return;
    }
    const snapshot = await bridge.logout();
    setAuth(snapshot);
    setSummary(null);
    setPassword('');
  }

  function handleReset() {
    setUsername('');
    setPassword('');
    setError(null);
  }

  if (!bridge) {
    return (
      <main className="screen-shell">
        <section className="screen-card">
          <h1>KT3 Desktop</h1>
          <p className="muted">preload bridge unavailable</p>
        </section>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="screen-shell login-shell">
        <section className="login-stage">
          <aside className="login-stage__aside">
            <div>
              <p className="eyebrow login-stage__eyebrow">{copy.eyebrow}</p>
              <h1>{copy.title}</h1>
              <p className="muted login-stage__lead">{copy.lead}</p>
            </div>

            <div className="login-stage__chips">
              <span className="status-pill status-pill-blue">{copy.chipAccount}</span>
              <span className="status-pill status-pill-amber">{copy.chipSession}</span>
            </div>

              <div className="login-stage__meta">
                <div className="network-indicator">
                  <span className="network-indicator__value">{resolveNetworkText()}</span>
                </div>
                <span className="login-version">
                  {copy.version} {diagnostics?.appVersion ?? bridge.version}
                </span>
              </div>
          </aside>

          <section className="login-pane">
            <form className="login-form" onSubmit={handleLogin}>
              <div className="login-form__toolbar">
                <div className="locale-switch" role="tablist" aria-label="locale switch">
                  <button
                    className={`locale-switch__item ${locale === 'zh-CN' ? 'is-active' : ''}`}
                    type="button"
                    onClick={() => setLocale('zh-CN')}
                  >
                    {copy.languageZh}
                  </button>
                  <button
                    className={`locale-switch__item ${locale === 'en-US' ? 'is-active' : ''}`}
                    type="button"
                    onClick={() => setLocale('en-US')}
                  >
                    {copy.languageEn}
                  </button>
                </div>
                <button className="settings-icon-button" type="button" onClick={() => setIsProxyModalOpen(true)} aria-label={copy.proxySettings}>
                  <span aria-hidden="true">⚙</span>
                </button>
              </div>

              <label className="field">
                <span>{copy.username}</span>
                <input value={username} onChange={(event) => setUsername(event.target.value)} placeholder={copy.usernamePlaceholder} />
              </label>
              <label className="field">
                <span>{copy.password}</span>
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={copy.passwordPlaceholder}
                />
              </label>

              {error ? <p className="error-message">{error}</p> : null}
              {auth?.lastError && !error ? <p className="error-message">{auth.lastError}</p> : null}

              <div className="login-form__actions">
                <button className="primary-button" type="submit" disabled={submitting}>
                  {submitting ? copy.submitting : copy.submit}
                </button>
                <button className="secondary-button secondary-button-ghost" type="button" onClick={handleReset}>
                  {copy.reset}
                </button>
              </div>
            </form>
          </section>
        </section>

        {isProxyModalOpen ? (
          <div className="modal-backdrop" role="presentation" onClick={() => setIsProxyModalOpen(false)}>
            <section className="modal-card" role="dialog" aria-modal="true" aria-label={copy.proxySettings} onClick={(event) => event.stopPropagation()}>
              <div className="modal-card__header">
                <h2>{copy.proxySettings}</h2>
              </div>
              <div className="modal-card__body">
                <label className="switch-field">
                  <input
                    type="checkbox"
                    checked={proxyDraft.enabled}
                    onChange={(event) => setProxyDraft((current) => ({ ...current, enabled: event.target.checked }))}
                  />
                  <span>{copy.proxyEnabled}</span>
                </label>
                <div className="modal-grid">
                  <label className="field">
                    <span>{copy.proxyProtocol}</span>
                    <select
                      value={proxyDraft.protocol}
                      onChange={(event) =>
                        setProxyDraft((current) => ({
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
                  <label className="field">
                    <span>{copy.proxyPort}</span>
                    <input
                      value={proxyDraft.port}
                      onChange={(event) => setProxyDraft((current) => ({ ...current, port: event.target.value }))}
                      placeholder="7890"
                    />
                  </label>
                </div>
                <label className="field">
                  <span>{copy.proxyHost}</span>
                  <input
                    value={proxyDraft.host}
                    onChange={(event) => setProxyDraft((current) => ({ ...current, host: event.target.value }))}
                    placeholder={locale === 'zh-CN' ? '请输入代理地址' : 'Enter proxy host'}
                  />
                </label>
                <div className="modal-grid">
                  <label className="field">
                    <span>{copy.proxyUsername}</span>
                    <input
                      value={proxyDraft.username}
                      onChange={(event) => setProxyDraft((current) => ({ ...current, username: event.target.value }))}
                      placeholder={locale === 'zh-CN' ? '可选' : 'Optional'}
                    />
                  </label>
                  <label className="field">
                    <span>{copy.proxyPassword}</span>
                    <input
                      type="password"
                      value={proxyDraft.password}
                      onChange={(event) => setProxyDraft((current) => ({ ...current, password: event.target.value }))}
                      placeholder={locale === 'zh-CN' ? '可选' : 'Optional'}
                    />
                  </label>
                </div>
              </div>
              <div className="modal-card__actions">
                <button className="secondary-button secondary-button-ghost" type="button" onClick={() => setIsProxyModalOpen(false)}>
                  {copy.cancel}
                </button>
                <button className="primary-button" type="button" onClick={handleSaveProxy}>
                  {copy.save}
                </button>
              </div>
            </section>
          </div>
        ) : null}
      </main>
    );
  }

  return (
    <main className="screen-shell">
      <section className="screen-card">
        <header className="topbar">
          <div>
            <p className="eyebrow">KT3 Desktop</p>
            <h1>登录壳已接到 kt3 会话链</h1>
          </div>
          <div className="topbar-meta">
            <span>Bridge {bridge.version}</span>
            <StatusBadge status={auth?.status} />
          </div>
        </header>

        <section className="runtime-layout">
          <div className="session-card">
            <div>
              <p className="eyebrow">Authenticated Session</p>
              <h2>{auth?.username ?? summary?.auth?.username ?? '已登录'}</h2>
              <p className="muted">设备：{auth?.deviceId}</p>
            </div>
            <button className="secondary-button" type="button" onClick={handleLogout}>
              退出登录
            </button>
          </div>

          <dl className="summary-grid">
            <div>
              <dt>运行模式</dt>
              <dd>{summary ? `${summary.options.mode} / ${summary.options.runtimeMode}` : '-'}</dd>
            </div>
            <div>
              <dt>服务端点</dt>
              <dd>{summary?.services.map((service) => service.serviceName).join(', ') || '-'}</dd>
            </div>
            <div>
              <dt>模块</dt>
              <dd>{summary?.modules.map((module) => module.moduleId).join(', ') || '-'}</dd>
            </div>
            <div>
              <dt>插件</dt>
              <dd>{summary?.plugins.map((plugin) => plugin.pluginId).join(', ') || '-'}</dd>
            </div>
          </dl>

          <div className="panel-grid">
            <article className="panel">
              <h3>Runtime Injections</h3>
              <p>已覆盖平台：{summary?.debug.runtimeInjectionDiagnostics?.coveredPlatforms.join(', ') || '-'}</p>
              <p>缺失平台：{summary?.debug.runtimeInjectionDiagnostics?.missingPlatforms.join(', ') || '-'}</p>
              <p>Telegram/WhatsApp 已进入新 bridge，LINE 仍停在 descriptor baseline。</p>
            </article>

            <article className="panel">
              <h3>Translation</h3>
              <p>默认 provider：{summary?.translation?.defaultProvider ?? '-'}</p>
              <p>fallback：{summary?.translation?.fallbackChain.join(' -> ') || '-'}</p>
              <p>累计字符：{summary?.translation?.meteringTotals.billableCharCount ?? 0}</p>
            </article>

            <article className="panel">
              <h3>Private Mode</h3>
              <p>模式：{summary?.privateMode?.runtimeMode ?? '-'}</p>
              <p>策略来源：{summary?.privateMode?.policySource ?? '-'}</p>
              <p>发送策略：{summary?.privateMode?.sendGatePolicy.mode ?? '-'}</p>
              <p>最近阻断：{summary?.privateMode?.lastBlockedReason ?? '-'}</p>
            </article>

            <article className="panel">
              <h3>Conversation Pipeline</h3>
              <p>事件数：{summary?.conversationPipeline.eventCount ?? 0}</p>
              <p>Checkpoint：{summary?.conversationPipeline.checkpointCount ?? 0}</p>
              <p>去重命中：{summary?.conversationPipeline.dedupe.duplicateCount ?? 0}</p>
            </article>
          </div>
        </section>
      </section>
    </main>
  );
}
