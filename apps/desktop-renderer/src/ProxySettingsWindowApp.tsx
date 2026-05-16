import { isChineseDesktopUiLocale, normalizeDesktopUiLocale } from './i18n/locales';
import { useEffect, useState } from "react";
import { IconSettings, IconX } from "@tabler/icons-react";
import type {
  DesktopLocalPersistenceSnapshotV1,
  DesktopSocialProxyConfigV1,
  DesktopSocialProxyProtocolV1,
} from "@kt4/contracts";
import {
  ThemedWindowShell,
  resolveWindowThemeFromLocation,
  type DesktopWindowTheme,
} from "./components/shared/window-appearance";

export type ProxySettingsLocale = import('./i18n/locales').DesktopUiLocale;

type LoginProxyConfig = {
  enabled: boolean;
  protocol: "http" | "https" | "socks5";
  host: string;
  port: string;
  username: string;
  password: string;
};

type SocialProxyDraft = {
  id?: string;
  name: string;
  protocol: DesktopSocialProxyProtocolV1;
  host: string;
  port: string;
  username: string;
  password: string;
  preservePassword: boolean;
  enabled: boolean;
  remark: string;
};

export type ProxySettingsBridgeApi = {
  getLocalPersistenceSnapshot(): Promise<DesktopLocalPersistenceSnapshotV1>;
  setDefaultProxyAssignmentMode(
    mode: "direct" | "auto",
  ): Promise<DesktopLocalPersistenceSnapshotV1>;
  upsertSocialProxyConfig(args: {
    id?: string;
    name: string;
    protocol: DesktopSocialProxyProtocolV1;
    host: string;
    port: number;
    username?: string | null;
    password?: string | null;
    preservePassword?: boolean;
    enabled?: boolean;
    remark?: string | null;
  }): Promise<DesktopLocalPersistenceSnapshotV1>;
  deleteSocialProxyConfig(args: {
    id: string;
  }): Promise<DesktopLocalPersistenceSnapshotV1>;
  setSocialProxyEnabled(args: {
    id: string;
    enabled: boolean;
  }): Promise<DesktopLocalPersistenceSnapshotV1>;
  testSocialProxyConfig(args: {
    id: string;
  }): Promise<DesktopLocalPersistenceSnapshotV1>;
};

const LOGIN_PROXY_STORAGE_KEY = "kt4-desktop-login-proxy";
const LEGACY_LOGIN_PROXY_STORAGE_KEY = "kt4-desktop-login-proxy";

const DEFAULT_PROXY_CONFIG: LoginProxyConfig = {
  enabled: false,
  protocol: "http",
  host: "",
  port: "",
  username: "",
  password: "",
};

const DEFAULT_SOCIAL_PROXY_DRAFT: SocialProxyDraft = {
  name: "",
  protocol: "http",
  host: "",
  port: "",
  username: "",
  password: "",
  preservePassword: false,
  enabled: true,
  remark: "",
};

const PROXY_WINDOW_COPY: Record<
  'zh-CN' | 'en-US',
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
    defaultStrategy: string;
    directDefault: string;
    autoDefault: string;
    proxyName: string;
    proxyNamePlaceholder: string;
    addProxy: string;
    updateProxy: string;
    newProxy: string;
    edit: string;
    delete: string;
    test: string;
    enable: string;
    disable: string;
    checkStatus: string;
    noProxy: string;
    noProxyHint: string;
    listName: string;
    listEndpoint: string;
    listStatus: string;
    listActions: string;
    optional: string;
    cancel: string;
    save: string;
    settings: string;
  }
> = {
  "zh-CN": {
    title: "代理管理",
    subtitle: "代理配置与端口绑定。",
    network: "网络与代理",
    enabled: "启用代理",
    enabledStatus: "已启用",
    disabledStatus: "未启用",
    toggle: "代理开关",
    connection: "连接配置",
    protocol: "代理协议",
    host: "代理地址",
    port: "端口",
    username: "用户名",
    password: "密码",
    hostPlaceholder: "请输入代理地址",
    defaultStrategy: "新端口默认策略",
    directDefault: "默认直连",
    autoDefault: "默认自动分配",
    proxyName: "配置名称",
    proxyNamePlaceholder: "例如 香港 HTTP 01",
    addProxy: "添加代理",
    updateProxy: "更新代理",
    newProxy: "新建",
    edit: "编辑",
    delete: "删除",
    test: "测试",
    enable: "启用",
    disable: "停用",
    checkStatus: "检测",
    noProxy: "暂无代理配置",
    noProxyHint: "",
    listName: "名称",
    listEndpoint: "代理地址",
    listStatus: "状态",
    listActions: "操作",
    optional: "可选",
    cancel: "取消",
    save: "保存",
    settings: "设置",
  },
  "en-US": {
    title: "Proxy Management",
    subtitle: "Proxy configs and port binding.",
    network: "Network & Proxy",
    enabled: "Enable Proxy",
    enabledStatus: "Enabled",
    disabledStatus: "Disabled",
    toggle: "Proxy toggle",
    connection: "Connection",
    protocol: "Proxy Protocol",
    host: "Proxy Host",
    port: "Proxy Port",
    username: "Username",
    password: "Password",
    hostPlaceholder: "Enter proxy host",
    defaultStrategy: "Default strategy for new ports",
    directDefault: "Direct by default",
    autoDefault: "Auto assign by default",
    proxyName: "Config name",
    proxyNamePlaceholder: "e.g. Hong Kong HTTP 01",
    addProxy: "Add proxy",
    updateProxy: "Update proxy",
    newProxy: "New",
    edit: "Edit",
    delete: "Delete",
    test: "Test",
    enable: "Enable",
    disable: "Disable",
    checkStatus: "Check",
    noProxy: "No proxy config",
    noProxyHint: "",
    listName: "Name",
    listEndpoint: "Endpoint",
    listStatus: "Status",
    listActions: "Actions",
    optional: "Optional",
    cancel: "Cancel",
    save: "Save",
    settings: "Settings",
  },
};

function resolveLocale(value: string | null): ProxySettingsLocale {
  return normalizeDesktopUiLocale(value) ?? 'zh-CN';
}

function readLocalStorageWithLegacyFallback(
  primaryKey: string,
  legacyKey?: string,
) {
  const primaryValue = window.localStorage.getItem(primaryKey);
  if (primaryValue != null) {
    return primaryValue;
  }
  return legacyKey ? window.localStorage.getItem(legacyKey) : null;
}

function writeLocalStorageWithLegacyMirror(
  primaryKey: string,
  value: string,
  legacyKey?: string,
) {
  window.localStorage.setItem(primaryKey, value);
  if (legacyKey) {
    window.localStorage.setItem(legacyKey, value);
  }
}

function loadProxyConfig(): LoginProxyConfig {
  try {
    const raw = readLocalStorageWithLegacyFallback(
      LOGIN_PROXY_STORAGE_KEY,
      LEGACY_LOGIN_PROXY_STORAGE_KEY,
    );
    if (!raw) {
      return DEFAULT_PROXY_CONFIG;
    }
    const parsed = JSON.parse(raw) as Partial<LoginProxyConfig>;
    return {
      enabled: parsed.enabled ?? false,
      protocol:
        parsed.protocol === "https" ||
        parsed.protocol === "socks5" ||
        parsed.protocol === "http"
          ? parsed.protocol
          : "http",
      host: parsed.host ?? "",
      port: parsed.port ?? "",
      username: parsed.username ?? "",
      password: parsed.password ?? "",
    };
  } catch {
    return DEFAULT_PROXY_CONFIG;
  }
}

function mapSocialProxyToDraft(
  proxy: DesktopSocialProxyConfigV1,
): SocialProxyDraft {
  return {
    id: proxy.id,
    name: proxy.name,
    protocol: proxy.protocol,
    host: proxy.host,
    port: String(proxy.port),
    username: proxy.username ?? "",
    password: "",
    preservePassword: proxy.hasPassword,
    enabled: proxy.enabled,
    remark: proxy.remark ?? "",
  };
}

function formatProxyStatus(
  proxy: DesktopSocialProxyConfigV1,
  locale: ProxySettingsLocale,
) {
  if (proxy.lastCheckStatus === "ok") {
    return proxy.lastEgressIp
      ? isChineseDesktopUiLocale(locale)
        ? `可用 · ${proxy.lastEgressIp}${proxy.lastGeoText ? ` · ${proxy.lastGeoText}` : ""}`
        : `OK · ${proxy.lastEgressIp}${proxy.lastGeoText ? ` · ${proxy.lastGeoText}` : ""}`
      : isChineseDesktopUiLocale(locale)
        ? "可用"
        : "OK";
  }
  if (proxy.lastCheckStatus === "failed") {
    return proxy.lastGeoText || (isChineseDesktopUiLocale(locale) ? "连接失败" : "Failed");
  }
  if (proxy.lastCheckStatus === "checking") {
    return isChineseDesktopUiLocale(locale) ? "检测中" : "Checking";
  }
  return isChineseDesktopUiLocale(locale) ? "未检测" : "Unchecked";
}

export function ProxyManagementPanel({
  bridge,
  embedded = false,
  locale,
  onClose,
  openAddProxySignal = 0,
  openDefaultStrategySignal = 0,
}: {
  bridge?: ProxySettingsBridgeApi;
  embedded?: boolean;
  locale: ProxySettingsLocale;
  theme?: DesktopWindowTheme;
  onClose?: () => void;
  openAddProxySignal?: number;
  openDefaultStrategySignal?: number;
}) {
  const copyLocale = isChineseDesktopUiLocale(locale) ? "zh-CN" : "en-US";
  const copy = PROXY_WINDOW_COPY[copyLocale];
  const [draft, setDraft] = useState<LoginProxyConfig>(() => loadProxyConfig());
  const [localPersistence, setLocalPersistence] =
    useState<DesktopLocalPersistenceSnapshotV1 | null>(null);
  const [socialDraft, setSocialDraft] = useState<SocialProxyDraft>(
    DEFAULT_SOCIAL_PROXY_DRAFT,
  );
  const [isSocialEditorOpen, setIsSocialEditorOpen] = useState(false);
  const [isDefaultStrategyEditorOpen, setIsDefaultStrategyEditorOpen] =
    useState(false);
  const [defaultStrategyDraft, setDefaultStrategyDraft] = useState<
    "direct" | "auto"
  >("direct");
  const [socialError, setSocialError] = useState<string | null>(null);
  const [savingSocial, setSavingSocial] = useState(false);
  const [savingDefaultStrategy, setSavingDefaultStrategy] = useState(false);
  const [testingProxyId, setTestingProxyId] = useState<string | null>(null);
  const socialProxies = localPersistence?.socialProxies ?? [];
  const defaultProxyAssignmentMode =
    localPersistence?.workspacePreference?.defaultProxyAssignmentMode ??
    "direct";

  useEffect(() => {
    let active = true;
    async function load() {
      if (!bridge?.getLocalPersistenceSnapshot) {
        return;
      }
      const snapshot = await bridge.getLocalPersistenceSnapshot();
      if (active) {
        setLocalPersistence(snapshot);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [bridge]);

  useEffect(() => {
    if (openAddProxySignal > 0) {
      openNewSocialProxyEditor();
    }
  }, [openAddProxySignal]);

  useEffect(() => {
    if (openDefaultStrategySignal > 0) {
      openDefaultStrategyEditor();
    }
  }, [openDefaultStrategySignal]);

  function handleSaveLoginProxy() {
    writeLocalStorageWithLegacyMirror(
      LOGIN_PROXY_STORAGE_KEY,
      JSON.stringify(draft),
      LEGACY_LOGIN_PROXY_STORAGE_KEY,
    );
    onClose?.();
  }

  function openNewSocialProxyEditor() {
    setSocialDraft(DEFAULT_SOCIAL_PROXY_DRAFT);
    setSocialError(null);
    setIsSocialEditorOpen(true);
  }

  function openDefaultStrategyEditor() {
    setDefaultStrategyDraft(defaultProxyAssignmentMode);
    setSocialError(null);
    setIsDefaultStrategyEditorOpen(true);
  }

  function openEditSocialProxyEditor(proxy: DesktopSocialProxyConfigV1) {
    setSocialDraft(mapSocialProxyToDraft(proxy));
    setSocialError(null);
    setIsSocialEditorOpen(true);
  }

  function closeSocialProxyEditor() {
    if (savingSocial) {
      return;
    }
    setSocialDraft(DEFAULT_SOCIAL_PROXY_DRAFT);
    setSocialError(null);
    setIsSocialEditorOpen(false);
  }

  async function handleSaveSocialProxy() {
    if (!bridge?.upsertSocialProxyConfig) {
      return;
    }
    const port = Number.parseInt(socialDraft.port, 10);
    if (
      !socialDraft.host.trim() ||
      !Number.isInteger(port) ||
      port <= 0 ||
      port > 65535
    ) {
      setSocialError(
        isChineseDesktopUiLocale(locale)
          ? "代理地址或端口不正确"
          : "Invalid proxy host or port",
      );
      return;
    }
    setSavingSocial(true);
    setSocialError(null);
    try {
      const snapshot = await bridge.upsertSocialProxyConfig({
        id: socialDraft.id,
        name:
          socialDraft.name.trim() ||
          `${socialDraft.protocol.toUpperCase()} ${socialDraft.host.trim()}:${port}`,
        protocol: socialDraft.protocol,
        host: socialDraft.host.trim(),
        port,
        username: socialDraft.username.trim() || null,
        password: socialDraft.password || null,
        preservePassword: socialDraft.preservePassword && !socialDraft.password,
        enabled: socialDraft.enabled,
        remark: socialDraft.remark.trim() || null,
      });
      setLocalPersistence(snapshot);
      setSocialDraft(DEFAULT_SOCIAL_PROXY_DRAFT);
      setIsSocialEditorOpen(false);
    } catch (error) {
      setSocialError(
        error instanceof Error
          ? error.message
          : isChineseDesktopUiLocale(locale)
            ? "代理保存失败"
            : "Failed to save proxy",
      );
    } finally {
      setSavingSocial(false);
    }
  }

  async function handleSetDefaultProxyMode(mode: "direct" | "auto") {
    if (!bridge?.setDefaultProxyAssignmentMode) {
      return;
    }
    setSavingDefaultStrategy(true);
    try {
      const snapshot = await bridge.setDefaultProxyAssignmentMode(mode);
      setLocalPersistence(snapshot);
      setIsDefaultStrategyEditorOpen(false);
    } finally {
      setSavingDefaultStrategy(false);
    }
  }

  async function handleDeleteSocialProxy(id: string) {
    if (!bridge?.deleteSocialProxyConfig) {
      return;
    }
    try {
      const snapshot = await bridge.deleteSocialProxyConfig({ id });
      setLocalPersistence(snapshot);
      setSocialDraft((current) =>
        current.id === id ? DEFAULT_SOCIAL_PROXY_DRAFT : current,
      );
      if (socialDraft.id === id) {
        setIsSocialEditorOpen(false);
      }
    } catch (error) {
      setSocialError(
        error instanceof Error
          ? error.message
          : isChineseDesktopUiLocale(locale)
            ? "代理删除失败"
            : "Failed to delete proxy",
      );
    }
  }

  async function handleToggleSocialProxy(proxy: DesktopSocialProxyConfigV1) {
    if (!bridge?.setSocialProxyEnabled) {
      return;
    }
    const snapshot = await bridge.setSocialProxyEnabled({
      id: proxy.id,
      enabled: !proxy.enabled,
    });
    setLocalPersistence(snapshot);
  }

  async function handleTestSocialProxy(id: string) {
    if (!bridge?.testSocialProxyConfig) {
      return;
    }
    setTestingProxyId(id);
    setSocialError(null);
    try {
      const snapshot = await bridge.testSocialProxyConfig({ id });
      setLocalPersistence(snapshot);
    } catch (error) {
      setSocialError(
        error instanceof Error
          ? error.message
          : isChineseDesktopUiLocale(locale)
            ? "代理检测失败"
            : "Failed to test proxy",
      );
    } finally {
      setTestingProxyId(null);
    }
  }

  const socialEditorTitle = socialDraft.id ? copy.updateProxy : copy.addProxy;

  return (
    <div
      className="login-proxy-modal-body"
      data-embedded={embedded ? "true" : "false"}
    >
      {!embedded ? (
        <>
          <section className="login-proxy-modal__summary login-proxy-modal__summary--login-proxy">
            <div className="login-proxy-modal__eyebrow">
              <span>{copy.network}</span>
              <span className="login-proxy-modal__pill">
                {draft.enabled ? copy.enabledStatus : copy.disabledStatus}
              </span>
            </div>
            <span className="login-proxy-modal__section-label">
              {copy.toggle}
            </span>
            <label className="login-proxy-modal__switch">
              <input
                type="checkbox"
                checked={draft.enabled}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    enabled: event.target.checked,
                  }))
                }
              />
              <span>{copy.enabled}</span>
            </label>
          </section>

          <article className="login-proxy-modal__body-panel login-proxy-modal__body-panel--login-proxy">
            <span className="login-proxy-modal__section-label">
              {copy.connection}
            </span>
            <div className="login-proxy-modal__grid">
              <label className="login-proxy-modal__field">
                <span>{copy.protocol}</span>
                <select
                  className="login-proxy-modal__select"
                  value={draft.protocol}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      protocol: event.target
                        .value as LoginProxyConfig["protocol"],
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
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      port: event.target.value,
                    }))
                  }
                  placeholder="7890"
                />
              </label>
            </div>
            <label className="login-proxy-modal__field login-proxy-modal__field--wide">
              <span>{copy.host}</span>
              <input
                className="login-proxy-modal__input"
                value={draft.host}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    host: event.target.value,
                  }))
                }
                placeholder={copy.hostPlaceholder}
              />
            </label>
            <div className="login-proxy-modal__grid">
              <label className="login-proxy-modal__field">
                <span>{copy.username}</span>
                <input
                  className="login-proxy-modal__input"
                  value={draft.username}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      username: event.target.value,
                    }))
                  }
                  placeholder={copy.optional}
                />
              </label>
              <label className="login-proxy-modal__field">
                <span>{copy.password}</span>
                <input
                  className="login-proxy-modal__input"
                  type="password"
                  value={draft.password}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      password: event.target.value,
                    }))
                  }
                  placeholder={copy.optional}
                />
              </label>
            </div>
          </article>
        </>
      ) : null}

      <article className="login-proxy-modal__body-panel login-proxy-modal__body-panel--social-proxies">
        {!embedded ? (
          <div className="login-proxy-modal__subhead login-proxy-modal__subhead--list">
            <div className="login-proxy-modal__toolbar-actions">
              <button
                className="login-proxy-modal__action login-proxy-modal__action--compact"
                type="button"
                onClick={openNewSocialProxyEditor}
              >
                {copy.addProxy}
              </button>
              <button
                className="login-proxy-modal__icon-action"
                type="button"
                aria-label={copy.defaultStrategy}
                title={copy.defaultStrategy}
                onClick={openDefaultStrategyEditor}
              >
                <IconSettings size={16} stroke={1.9} />
              </button>
            </div>
          </div>
        ) : null}
        <div
          className="login-proxy-modal__proxy-list"
          data-empty={socialProxies.length ? "false" : "true"}
        >
          <table className="login-proxy-modal__proxy-table">
            <colgroup>
              <col className="login-proxy-modal__proxy-col login-proxy-modal__proxy-col--name" />
              <col className="login-proxy-modal__proxy-col login-proxy-modal__proxy-col--endpoint" />
              <col className="login-proxy-modal__proxy-col login-proxy-modal__proxy-col--status" />
              <col className="login-proxy-modal__proxy-col login-proxy-modal__proxy-col--actions" />
            </colgroup>
            <thead>
              <tr>
                <th>{copy.listName}</th>
                <th>{copy.listEndpoint}</th>
                <th>{copy.listStatus}</th>
                <th>{copy.listActions}</th>
              </tr>
            </thead>
            <tbody>
              {socialProxies.length ? (
                socialProxies.map((proxy) => (
                  <tr className="login-proxy-modal__proxy-row" key={proxy.id}>
                    <td className="login-proxy-modal__proxy-cell login-proxy-modal__proxy-cell--name">
                      <strong>{proxy.name}</strong>
                      {proxy.remark ? <p>{proxy.remark}</p> : null}
                    </td>
                    <td className="login-proxy-modal__proxy-cell login-proxy-modal__proxy-cell--endpoint">
                      <strong>{proxy.protocol.toUpperCase()}</strong>
                      <p>
                        {proxy.host}:{proxy.port}
                      </p>
                    </td>
                    <td className="login-proxy-modal__proxy-cell login-proxy-modal__proxy-cell--status">
                      <span
                        className="login-proxy-modal__proxy-status"
                        data-enabled={proxy.enabled ? "true" : "false"}
                      >
                        {formatProxyStatus(proxy, locale)}
                      </span>
                    </td>
                    <td className="login-proxy-modal__proxy-cell login-proxy-modal__proxy-cell--actions">
                      <div className="login-proxy-modal__actions">
                        <button
                          className="login-proxy-modal__dismiss"
                          type="button"
                          onClick={() => openEditSocialProxyEditor(proxy)}
                        >
                          {copy.edit}
                        </button>
                        <button
                          className="login-proxy-modal__dismiss"
                          type="button"
                          onClick={() => void handleToggleSocialProxy(proxy)}
                        >
                          {proxy.enabled ? copy.disable : copy.enable}
                        </button>
                        <button
                          className="login-proxy-modal__dismiss"
                          type="button"
                          disabled={testingProxyId === proxy.id}
                          onClick={() => void handleTestSocialProxy(proxy.id)}
                        >
                          {testingProxyId === proxy.id
                            ? copy.checkStatus
                            : copy.test}
                        </button>
                        <button
                          className="login-proxy-modal__dismiss"
                          type="button"
                          onClick={() => void handleDeleteSocialProxy(proxy.id)}
                        >
                          {copy.delete}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr className="login-proxy-modal__proxy-row login-proxy-modal__proxy-row--empty">
                  <td colSpan={4}>
                    <div className="login-proxy-modal__empty">
                      <strong>{copy.noProxy}</strong>
                      {copy.noProxyHint ? <p>{copy.noProxyHint}</p> : null}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

      </article>

      {isSocialEditorOpen ? (
        <div className="login-proxy-modal__editor-backdrop" role="presentation">
          <section
            className="login-proxy-modal__editor"
            role="dialog"
            aria-modal="true"
            aria-label={socialEditorTitle}
          >
            <header className="login-proxy-modal__editor-header">
            <div>
              <strong>{socialEditorTitle}</strong>
            </div>
              <button
                className="login-proxy-modal__editor-close"
                type="button"
                aria-label={copy.cancel}
                onClick={closeSocialProxyEditor}
              >
                <IconX size={16} stroke={1.9} />
              </button>
            </header>
            <div className="login-proxy-modal__editor-body">
              <div className="login-proxy-modal__grid">
                <label className="login-proxy-modal__field">
                  <span>{copy.proxyName}</span>
                  <input
                    className="login-proxy-modal__input"
                    value={socialDraft.name}
                    onChange={(event) =>
                      setSocialDraft((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                    placeholder={copy.proxyNamePlaceholder}
                  />
                </label>
                <label className="login-proxy-modal__field">
                  <span>{copy.protocol}</span>
                  <select
                    className="login-proxy-modal__select"
                    value={socialDraft.protocol}
                    onChange={(event) =>
                      setSocialDraft((current) => ({
                        ...current,
                        protocol: event.target
                          .value as DesktopSocialProxyProtocolV1,
                      }))
                    }
                  >
                    <option value="http">HTTP</option>
                    <option value="https">HTTPS</option>
                    <option value="socks5">SOCKS5</option>
                  </select>
                </label>
              </div>
              <div className="login-proxy-modal__grid">
                <label className="login-proxy-modal__field">
                  <span>{copy.host}</span>
                  <input
                    className="login-proxy-modal__input"
                    value={socialDraft.host}
                    onChange={(event) =>
                      setSocialDraft((current) => ({
                        ...current,
                        host: event.target.value,
                      }))
                    }
                    placeholder={copy.hostPlaceholder}
                  />
                </label>
                <label className="login-proxy-modal__field">
                  <span>{copy.port}</span>
                  <input
                    className="login-proxy-modal__input"
                    value={socialDraft.port}
                    onChange={(event) =>
                      setSocialDraft((current) => ({
                        ...current,
                        port: event.target.value,
                      }))
                    }
                    placeholder="7890"
                  />
                </label>
              </div>
              <div className="login-proxy-modal__grid">
                <label className="login-proxy-modal__field">
                  <span>{copy.username}</span>
                  <input
                    className="login-proxy-modal__input"
                    value={socialDraft.username}
                    onChange={(event) =>
                      setSocialDraft((current) => ({
                        ...current,
                        username: event.target.value,
                      }))
                    }
                    placeholder={copy.optional}
                  />
                </label>
                <label className="login-proxy-modal__field">
                  <span>{copy.password}</span>
                  <input
                    className="login-proxy-modal__input"
                    type="password"
                    value={socialDraft.password}
                    onChange={(event) =>
                      setSocialDraft((current) => ({
                        ...current,
                        password: event.target.value,
                        preservePassword: current.id
                          ? !event.target.value
                          : false,
                      }))
                    }
                    placeholder={
                      socialDraft.preservePassword ? "********" : copy.optional
                    }
                  />
                </label>
              </div>
              <label className="login-proxy-modal__field login-proxy-modal__field--wide">
                <span>{isChineseDesktopUiLocale(locale) ? "备注" : "Remark"}</span>
                <input
                  className="login-proxy-modal__input"
                  value={socialDraft.remark}
                  onChange={(event) =>
                    setSocialDraft((current) => ({
                      ...current,
                      remark: event.target.value,
                    }))
                  }
                  placeholder={copy.optional}
                />
              </label>
              {socialError ? (
                <p className="login-proxy-modal__error">{socialError}</p>
              ) : null}
            </div>
            <footer className="login-proxy-modal__editor-footer">
              <button
                className="login-proxy-modal__dismiss"
                type="button"
                onClick={closeSocialProxyEditor}
              >
                {copy.cancel}
              </button>
              <button
                className="login-proxy-modal__action"
                type="button"
                disabled={savingSocial}
                onClick={() => void handleSaveSocialProxy()}
              >
                {socialEditorTitle}
              </button>
            </footer>
          </section>
        </div>
      ) : null}

      {isDefaultStrategyEditorOpen ? (
        <div className="login-proxy-modal__editor-backdrop" role="presentation">
          <section
            className="login-proxy-modal__editor login-proxy-modal__editor--compact"
            role="dialog"
            aria-modal="true"
            aria-label={copy.defaultStrategy}
          >
            <header className="login-proxy-modal__editor-header">
              <div>
                <strong>{copy.defaultStrategy}</strong>
              </div>
              <button
                className="login-proxy-modal__editor-close"
                type="button"
                aria-label={copy.cancel}
                disabled={savingDefaultStrategy}
                onClick={() => setIsDefaultStrategyEditorOpen(false)}
              >
                <IconX size={16} stroke={1.9} />
              </button>
            </header>
            <div className="login-proxy-modal__editor-body">
              <label className="login-proxy-modal__field login-proxy-modal__field--wide">
                <span>{copy.defaultStrategy}</span>
                <select
                  className="login-proxy-modal__select"
                  value={defaultStrategyDraft}
                  onChange={(event) =>
                    setDefaultStrategyDraft(
                      event.target.value === "auto" ? "auto" : "direct",
                    )
                  }
                >
                  <option value="direct">{copy.directDefault}</option>
                  <option value="auto">{copy.autoDefault}</option>
                </select>
              </label>
            </div>
            <footer className="login-proxy-modal__editor-footer">
              <button
                className="login-proxy-modal__dismiss"
                type="button"
                disabled={savingDefaultStrategy}
                onClick={() => setIsDefaultStrategyEditorOpen(false)}
              >
                {copy.cancel}
              </button>
              <button
                className="login-proxy-modal__action"
                type="button"
                disabled={savingDefaultStrategy}
                onClick={() => void handleSetDefaultProxyMode(defaultStrategyDraft)}
              >
                {copy.save}
              </button>
            </footer>
          </section>
        </div>
      ) : null}

      {!embedded ? (
        <footer className="login-proxy-modal__footer">
          <button
            className="login-proxy-modal__dismiss"
            type="button"
            onClick={onClose}
          >
            {copy.cancel}
          </button>
          <button
            className="login-proxy-modal__action"
            type="button"
            onClick={handleSaveLoginProxy}
          >
            {copy.save}
          </button>
        </footer>
      ) : null}
    </div>
  );
}

export function ProxySettingsWindowApp() {
  const bridge = (window as Window & { kt4Desktop?: ProxySettingsBridgeApi })
    .kt4Desktop;
  const params = new URLSearchParams(window.location.search);
  const locale = resolveLocale(params.get("locale"));
  const theme = resolveWindowThemeFromLocation();
  const copy = PROXY_WINDOW_COPY[isChineseDesktopUiLocale(locale) ? "zh-CN" : "en-US"];

  useEffect(() => {
    document.title = copy.title;
  }, [copy.title]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        window.close();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <ThemedWindowShell
      className="login-proxy-window-shell"
      kind="login-proxy"
      theme={theme}
    >
      <section
        className="login-proxy-window"
        role="dialog"
        aria-modal="true"
        aria-label={copy.title}
      >
        <header className="login-proxy-window__header window-drag-region">
          <div className="login-proxy-window__heading">
            <h1>{copy.title}</h1>
            <p>{copy.subtitle}</p>
          </div>
          <button
            type="button"
            className="login-proxy-window__close window-no-drag"
            aria-label={
              isChineseDesktopUiLocale(locale) ? "关闭代理设置" : "Close proxy settings"
            }
            onClick={() => window.close()}
          >
            <IconX size={18} stroke={1.8} />
          </button>
        </header>

        <main className="login-proxy-window__body kt4-themed-scrollbar window-no-drag">
          <ProxyManagementPanel
            bridge={bridge}
            locale={locale}
            theme={theme}
            onClose={() => window.close()}
          />
        </main>
      </section>
    </ThemedWindowShell>
  );
}
