import { isChineseDesktopUiLocale } from './i18n/locales';
import { useEffect, useMemo, useState } from 'react';
import { IconX } from '@tabler/icons-react';
import type {
  DesktopPlatformPortDialogDraftV1,
  DesktopPlatformPortDialogPayloadV1,
  DesktopPlatformPortDialogSubmitArgsV1
} from '@kt4/contracts';
import { resolvePortLanguageGroupLabel, resolvePortLanguageLabel } from './components/shared/port-language';
import {
  pickRandomUserAgent,
  PORT_PROXY_ASSIGNMENT_OPTIONS,
  PORT_TIMEZONE_GROUPS,
  PORT_TIMEZONE_VALUE_SET,
  PORT_USER_AGENT_PRESETS,
  resolveAutoRecognizedGeo,
  resolvePresetUserAgent,
  type Locale
} from './components/shared/platform-port-dialog';
import {
  ThemedWindowShell,
  resolveWindowThemeFromLocation,
  type DesktopWindowTheme
} from './components/shared/window-appearance';

type PlatformPortDialogBridgeApi = {
  getPlatformPortDialogPayload(): Promise<DesktopPlatformPortDialogPayloadV1>;
  submitPlatformPortDialog(args: DesktopPlatformPortDialogSubmitArgsV1): Promise<void>;
  cancelPlatformPortDialog(): Promise<void>;
  openLoginProxySettingsWindow?(args: { locale: Locale; theme?: DesktopWindowTheme }): Promise<void>;
  openLanguagePicker(args: {
    locale: Locale;
    field: 'account' | 'customer';
    selectedValue?: string | null;
    theme?: DesktopWindowTheme;
  }): Promise<string | null>;
};

function resolveTitle(locale: Locale, payload: DesktopPlatformPortDialogPayloadV1) {
  if (payload.dialog.type === 'create') {
    return isChineseDesktopUiLocale(locale) ? `新增 ${payload.platformLabel} 端口` : `Add ${payload.platformLabel} port`;
  }
  if (payload.dialog.type === 'edit') {
    return isChineseDesktopUiLocale(locale) ? `${payload.platformLabel} 端口设置` : `${payload.platformLabel} port settings`;
  }
  return isChineseDesktopUiLocale(locale) ? `停用 ${payload.platformLabel} 端口` : `Disable ${payload.platformLabel} port`;
}

export function PlatformPortDialogApp() {
  const bridge = (window as Window & { kt4Desktop?: PlatformPortDialogBridgeApi }).kt4Desktop;
  const [payload, setPayload] = useState<DesktopPlatformPortDialogPayloadV1 | null>(null);
  const [draft, setDraft] = useState<DesktopPlatformPortDialogDraftV1 | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [autoDetectingGeo, setAutoDetectingGeo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const theme = resolveWindowThemeFromLocation();

  const locale = payload?.locale ?? 'zh-CN';

  useEffect(() => {
    let active = true;

    async function loadPayload() {
      if (!bridge) {
        return;
      }
      try {
        const nextPayload = await bridge.getPlatformPortDialogPayload();
        if (!active) {
          return;
        }
        setPayload(nextPayload);
        setDraft(nextPayload.draft);
        setError(null);
      } catch (loadError) {
        if (!active) {
          return;
        }
        setError(loadError instanceof Error ? loadError.message : isChineseDesktopUiLocale(locale) ? '端口设置载入失败' : 'Failed to load port dialog');
      }
    }

    void loadPayload();
    return () => {
      active = false;
    };
  }, [bridge, locale]);

  useEffect(() => {
    if (!payload) {
      return;
    }
    document.title = resolveTitle(locale, payload);
  }, [payload, locale]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        void bridge?.cancelPlatformPortDialog();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bridge]);

  const title = useMemo(() => (payload ? resolveTitle(locale, payload) : ''), [locale, payload]);
  const enabledSocialProxies = useMemo(() => (payload?.socialProxies ?? []).filter((proxy) => proxy.enabled), [payload]);

  async function handleOpenPortLanguagePicker(field: 'account' | 'customer') {
    if (!bridge || !draft) {
      return;
    }

    const nextValue = await bridge.openLanguagePicker({
      locale,
      field,
      selectedValue: field === 'account' ? draft.accountLanguage : draft.customerLanguage,
      theme
    });

    if (nextValue === null) {
      return;
    }

    setDraft((current) =>
      current
        ? {
            ...current,
            accountLanguage: field === 'account' ? nextValue : current.accountLanguage,
            customerLanguage: field === 'customer' ? nextValue : current.customerLanguage
          }
        : current
    );
  }

  async function handleAutoDetectGeo() {
    if (!draft) {
      return;
    }

    setAutoDetectingGeo(true);
    setError(null);
    const recognized = await resolveAutoRecognizedGeo(locale, draft.geoLocation);
    setDraft((current) =>
      current
        ? {
            ...current,
            timezone: PORT_TIMEZONE_VALUE_SET.has(recognized.timezone) ? recognized.timezone : current.timezone,
            geoLocation: recognized.geoLocation
          }
        : current
    );
    if ('error' in recognized && recognized.error) {
      setError(recognized.error);
    }
    setAutoDetectingGeo(false);
  }

  async function handleSubmit() {
    if (!bridge || !payload || !draft) {
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const nextDisplayName = draft.displayName.trim();
      if (payload.dialog.type !== 'archive' && !nextDisplayName) {
        throw new Error(isChineseDesktopUiLocale(locale) ? '备注不能为空' : 'Port remark is required');
      }
      if (payload.dialog.type !== 'archive' && draft.proxyAssignmentMode === 'manual' && !draft.manualProxyId) {
        throw new Error(isChineseDesktopUiLocale(locale) ? '请选择代理配置' : 'Select a proxy config');
      }
      await bridge.submitPlatformPortDialog({ draft: { ...draft, displayName: nextDisplayName } });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : isChineseDesktopUiLocale(locale) ? '端口设置保存失败' : 'Failed to save port settings');
      setSubmitting(false);
    }
  }

  if (!payload || !draft) {
    return (
      <ThemedWindowShell className="platform-port-dialog-shell" kind="platform-port-dialog" theme={theme}>
        <section className="platform-port-window">
          <div className="platform-port-window__header window-drag-region">
            <div className="platform-port-window__heading">
              <h1>{isChineseDesktopUiLocale(locale) ? '端口设置' : 'Port settings'}</h1>
            </div>
          </div>
          <div className="platform-port-window__body">
            <p className="platform-port-window__loading">
              {isChineseDesktopUiLocale(locale) ? '正在载入端口设置...' : 'Loading port settings...'}
            </p>
            {error ? <p className="error-message error-message--compact">{error}</p> : null}
          </div>
        </section>
      </ThemedWindowShell>
    );
  }

  return (
    <ThemedWindowShell className="platform-port-dialog-shell" kind="platform-port-dialog" theme={theme}>
      <section className="platform-port-window" role="dialog" aria-modal="true" aria-label={title}>
        <div className="platform-port-window__header platform-port-window__header--draggable window-drag-region">
          <div className="platform-port-window__heading">
            <h1>{title}</h1>
            <p>
              {payload.dialog.type === 'create'
                ? isChineseDesktopUiLocale(locale)
                  ? '新增并配置当前平台端口'
                  : 'Create and configure a new platform port'
                : payload.dialog.type === 'edit'
                  ? isChineseDesktopUiLocale(locale)
                    ? '调整该端口的基础设置与网络环境'
                    : 'Update the basic settings and network environment for this port'
                  : isChineseDesktopUiLocale(locale)
                    ? '将该端口从当前导航中释放并回到平台主页'
                    : 'Release this port from secondary navigation and return it to the platform homepage'}
            </p>
          </div>
          <button
            type="button"
            className="platform-port-window__close window-no-drag"
            aria-label={isChineseDesktopUiLocale(locale) ? '关闭端口设置' : 'Close port settings'}
            onClick={() => void bridge?.cancelPlatformPortDialog()}
          >
            <IconX size={18} stroke={1.8} />
          </button>
        </div>
        <div className="platform-port-window__body">
          {payload.dialog.type === 'archive' ? (
            <div className="platform-port-window__message">
              <p>
              {isChineseDesktopUiLocale(locale)
                ? `停用后，该端口会从二级导航中移除并回到平台主页未登录分组。确认停用“${draft.displayName}”吗？`
                : `Disabling will remove this port from secondary navigation and return it to the platform homepage under not-signed-in. Disable "${draft.displayName}"?`}
              </p>
            </div>
          ) : (
            <div className="platform-port-form">
              <section className="platform-port-form__section">
                <div className="platform-port-form__section-head">
                  <h2>{isChineseDesktopUiLocale(locale) ? '基础设置' : 'Basic settings'}</h2>
                </div>
                <label className="field platform-port-form__field">
                  <div className="platform-port-form__field-head">
                    <span>{isChineseDesktopUiLocale(locale) ? '备注' : 'Remark'}</span>
                    <span className="platform-port-form__field-meta">{isChineseDesktopUiLocale(locale) ? '备注颜色' : 'Remark color'}</span>
                  </div>
                  <div className="platform-port-form__inline-control">
                    <input
                      value={draft.displayName}
                      onChange={(event) => setDraft((current) => (current ? { ...current, displayName: event.target.value } : current))}
                      placeholder={isChineseDesktopUiLocale(locale) ? '请输入端口备注' : 'Enter port remark'}
                    />
                    <input
                      className="field-color-input platform-port-form__color-input"
                      type="color"
                      value={draft.remarkColor}
                      onChange={(event) => setDraft((current) => (current ? { ...current, remarkColor: event.target.value } : current))}
                      aria-label={isChineseDesktopUiLocale(locale) ? '备注颜色' : 'Remark color'}
                    />
                  </div>
                </label>
                <div className="platform-port-form__grid">
                  <label className="field platform-port-form__field">
                    <span>{isChineseDesktopUiLocale(locale) ? '账号语言' : 'Account language'}</span>
                    <button className="field-menu-trigger" type="button" onClick={() => void handleOpenPortLanguagePicker('account')}>
                      <span className="field-menu-trigger__value">{resolvePortLanguageLabel(locale, draft.accountLanguage)}</span>
                      <span className="field-menu-trigger__caret" aria-hidden="true">▾</span>
                    </button>
                  </label>
                  <label className="field platform-port-form__field">
                    <span>{isChineseDesktopUiLocale(locale) ? '端口默认客户语言' : 'Port default customer language'}</span>
                    <button className="field-menu-trigger" type="button" onClick={() => void handleOpenPortLanguagePicker('customer')}>
                      <span className="field-menu-trigger__value">{resolvePortLanguageLabel(locale, draft.customerLanguage)}</span>
                      <span className="field-menu-trigger__caret" aria-hidden="true">▾</span>
                    </button>
                  </label>
                </div>
              </section>

              <section className="platform-port-form__section">
                <div className="platform-port-form__section-head">
                  <h2>{isChineseDesktopUiLocale(locale) ? '网络与环境' : 'Network & Environment'}</h2>
                </div>
                <label className="field platform-port-form__field">
                  <span>{isChineseDesktopUiLocale(locale) ? 'UA头' : 'User-Agent'}</span>
                  <div className="platform-port-form__inline-control platform-port-form__inline-control--ua">
                    <textarea
                      rows={2}
                      value={draft.userAgent}
                      onChange={(event) => setDraft((current) => (current ? { ...current, userAgent: event.target.value } : current))}
                      placeholder={isChineseDesktopUiLocale(locale) ? '请输入 UA 头' : 'Enter a user agent'}
                    />
                    <div className="platform-port-form__ua-actions" aria-label={isChineseDesktopUiLocale(locale) ? 'UA 组合' : 'User-Agent presets'}>
                      {PORT_USER_AGENT_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          className="secondary-button secondary-button-ghost field-inline-button platform-port-form__ua-preset"
                          type="button"
                          onClick={() =>
                            setDraft((current) => (current ? { ...current, userAgent: resolvePresetUserAgent(preset.id) } : current))
                          }
                        >
                          {preset[isChineseDesktopUiLocale(locale) ? 'zh' : 'en']}
                        </button>
                      ))}
                      <button
                        className="secondary-button secondary-button-ghost field-inline-button platform-port-form__ua-preset"
                        type="button"
                        onClick={() => setDraft((current) => (current ? { ...current, userAgent: pickRandomUserAgent(current.userAgent) } : current))}
                      >
                        {isChineseDesktopUiLocale(locale) ? '随机' : 'Random'}
                      </button>
                    </div>
                  </div>
                </label>

                <div className="platform-port-form__grid">
                  <label className="field platform-port-form__field">
                    <span>{isChineseDesktopUiLocale(locale) ? '代理策略' : 'Proxy policy'}</span>
                    <select
                      value={draft.proxyAssignmentMode}
                      onChange={(event) =>
                        setDraft((current) =>
                          current
                            ? {
                                ...current,
                                proxyAssignmentMode: event.target.value as DesktopPlatformPortDialogDraftV1['proxyAssignmentMode'],
                                proxyMode: event.target.value === 'auto' ? 'inherit-client' : 'direct',
                                manualProxyId: event.target.value === 'manual' ? current.manualProxyId : ''
                              }
                            : current
                        )
                      }
                    >
                      {PORT_PROXY_ASSIGNMENT_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option === 'direct'
                            ? isChineseDesktopUiLocale(locale)
                              ? '直连'
                              : 'Direct'
                            : option === 'auto'
                              ? isChineseDesktopUiLocale(locale)
                                ? '自动分配'
                                : 'Auto assign'
                              : isChineseDesktopUiLocale(locale)
                                ? '手动选择'
                                : 'Manual'}
                        </option>
                      ))}
                    </select>
                    <small className="platform-port-form__help">
                      {isChineseDesktopUiLocale(locale)
                        ? '每个端口可直连、自动分配，或手动绑定一个代理。'
                        : 'Each port can be direct, auto-assigned, or manually bound to one proxy.'}
                    </small>
                  </label>
                  {draft.proxyAssignmentMode === 'manual' ? (
                    <label className="field platform-port-form__field">
                      <span>{isChineseDesktopUiLocale(locale) ? '代理配置' : 'Proxy config'}</span>
                      <select
                        value={draft.manualProxyId}
                        onChange={(event) =>
                          setDraft((current) => (current ? { ...current, manualProxyId: event.target.value } : current))
                        }
                      >
                        <option value="">
                          {isChineseDesktopUiLocale(locale) ? '请选择代理配置' : 'Select proxy config'}
                        </option>
                        {enabledSocialProxies.map((proxy) => (
                          <option key={proxy.id} value={proxy.id}>
                            {proxy.name} · {proxy.protocol.toUpperCase()} {proxy.host}:{proxy.port}
                          </option>
                        ))}
                      </select>
                      {!enabledSocialProxies.length ? (
                        <button
                          className="secondary-button secondary-button-ghost field-inline-button platform-port-form__proxy-manage"
                          type="button"
                          onClick={() => void bridge?.openLoginProxySettingsWindow?.({ locale, theme })}
                        >
                          {isChineseDesktopUiLocale(locale) ? '打开代理管理新增代理' : 'Open proxy management'}
                        </button>
                      ) : null}
                    </label>
                  ) : null}
                  <label className="field platform-port-form__field">
                    <span>{isChineseDesktopUiLocale(locale) ? '来源' : 'Source URL'}</span>
                    <input
                      value={draft.sourceUrl}
                      onChange={(event) => setDraft((current) => (current ? { ...current, sourceUrl: event.target.value } : current))}
                      placeholder="https://"
                    />
                  </label>
                </div>

                <div className="platform-port-form__grid">
                  <label className="field platform-port-form__field">
                    <span>{isChineseDesktopUiLocale(locale) ? '时区' : 'Timezone'}</span>
                    <select
                      value={draft.timezone}
                      onChange={(event) => setDraft((current) => (current ? { ...current, timezone: event.target.value } : current))}
                    >
                      <option value="system">{isChineseDesktopUiLocale(locale) ? '系统默认' : 'System default'}</option>
                      {PORT_TIMEZONE_GROUPS.map((group) => (
                        <optgroup key={group.id} label={resolvePortLanguageGroupLabel(locale, group)}>
                          {group.options.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </label>
                  <label className="field platform-port-form__field">
                    <span>{isChineseDesktopUiLocale(locale) ? '位置' : 'Location'}</span>
                    <div className="platform-port-form__inline-control platform-port-form__inline-control--geo">
                      <input
                        value={draft.geoLocation}
                        onChange={(event) => setDraft((current) => (current ? { ...current, geoLocation: event.target.value } : current))}
                        placeholder={isChineseDesktopUiLocale(locale) ? '请输入地理位置' : 'Enter geo location'}
                      />
                      <button
                        className="secondary-button secondary-button-ghost field-inline-button"
                        type="button"
                        disabled={autoDetectingGeo}
                        onClick={() => void handleAutoDetectGeo()}
                      >
                        {autoDetectingGeo ? (isChineseDesktopUiLocale(locale) ? '识别中...' : 'Detecting...') : isChineseDesktopUiLocale(locale) ? '识别' : 'Detect'}
                      </button>
                    </div>
                  </label>
                </div>
              </section>
              {error ? <p className="error-message error-message--compact">{error}</p> : null}
            </div>
          )}
        </div>
        <div className="platform-port-window__footer">
          <button className="secondary-button secondary-button-ghost" type="button" onClick={() => void bridge?.cancelPlatformPortDialog()}>
            {isChineseDesktopUiLocale(locale) ? '取消' : 'Cancel'}
          </button>
          <button className="primary-button" type="button" disabled={submitting} onClick={() => void handleSubmit()}>
            {submitting
              ? isChineseDesktopUiLocale(locale)
                ? '处理中...'
                : 'Processing...'
              : payload.dialog.type === 'create'
                ? isChineseDesktopUiLocale(locale)
                  ? '新增'
                  : 'Add'
                : payload.dialog.type === 'edit'
                  ? isChineseDesktopUiLocale(locale)
                    ? '保存'
                    : 'Save'
                  : isChineseDesktopUiLocale(locale)
                    ? '停用'
                    : 'Disable'}
          </button>
        </div>
      </section>
    </ThemedWindowShell>
  );
}
