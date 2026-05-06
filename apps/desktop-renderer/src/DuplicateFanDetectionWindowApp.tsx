import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Badge, Box, Button, Group, Paper, Select, Stack, Tabs, Text, TextInput } from '@mantine/core';
import { IconAlertCircle, IconArrowRight, IconClockHour4, IconSearch, IconUsersGroup, IconX } from '@tabler/icons-react';
import type {
  DesktopDuplicateFanPlatformV1,
  DesktopDuplicateFanSourceModeV1
} from '@kt4/contracts';
import { themedFieldClassNames } from './components/shared/themed-mantine';
import {
  ThemedWindowShell,
  resolveWindowTheme,
  resolveWindowThemeFromLocation,
  type DesktopWindowTheme
} from './components/shared/window-appearance';

type Locale = 'zh-CN' | 'en-US';

interface DuplicateFanDetectionBridgeApi {
  onDuplicateFanDetectionThemeChanged?(listener: (payload: { theme: DesktopWindowTheme }) => void): () => void;
}

interface DuplicateFanContextPayload {
  platform?: DesktopDuplicateFanPlatformV1 | null;
  instanceId?: string | null;
  accountDisplayName?: string | null;
  accountUid?: string | null;
  conversationId?: string | null;
  peerId?: string | null;
  conversationTitle?: string | null;
  username?: string | null;
  phone?: string | null;
  externalUid?: string | null;
}

interface DuplicateFanIdentityDraft {
  platform: DesktopDuplicateFanPlatformV1 | '';
  externalUid: string;
  username: string;
  phone: string;
  email: string;
  displayName: string;
  conversationTitle: string;
}

function resolveLocale(value: string | null): Locale {
  return value === 'en-US' ? 'en-US' : 'zh-CN';
}

function parseContextPayload(raw: string | null): DuplicateFanContextPayload | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as DuplicateFanContextPayload;
    return {
      platform: parsed.platform === 'whatsapp' || parsed.platform === 'telegram' ? parsed.platform : null,
      instanceId: typeof parsed.instanceId === 'string' ? parsed.instanceId : null,
      accountDisplayName: typeof parsed.accountDisplayName === 'string' ? parsed.accountDisplayName : null,
      accountUid: typeof parsed.accountUid === 'string' ? parsed.accountUid : null,
      conversationId: typeof parsed.conversationId === 'string' ? parsed.conversationId : null,
      peerId: typeof parsed.peerId === 'string' ? parsed.peerId : null,
      conversationTitle: typeof parsed.conversationTitle === 'string' ? parsed.conversationTitle : null,
      username: typeof parsed.username === 'string' ? parsed.username : null,
      phone: typeof parsed.phone === 'string' ? parsed.phone : null,
      externalUid: typeof parsed.externalUid === 'string' ? parsed.externalUid : null
    };
  } catch {
    return null;
  }
}

function trimDraft(draft: DuplicateFanIdentityDraft): DuplicateFanIdentityDraft {
  return {
    platform: draft.platform,
    externalUid: draft.externalUid.trim(),
    username: draft.username.trim(),
    phone: draft.phone.trim(),
    email: draft.email.trim(),
    displayName: draft.displayName.trim(),
    conversationTitle: draft.conversationTitle.trim()
  };
}

function canSubmitByFieldRule(draft: DuplicateFanIdentityDraft) {
  const normalized = trimDraft(draft);
  if (normalized.phone) {
    return true;
  }
  if (normalized.email) {
    return true;
  }
  if (normalized.platform && normalized.externalUid) {
    return true;
  }
  if (normalized.platform && normalized.username) {
    return true;
  }
  return false;
}

function buildCurrentConversationDraft(context: DuplicateFanContextPayload | null): DuplicateFanIdentityDraft {
  return {
    platform: context?.platform ?? '',
    externalUid: context?.externalUid ?? context?.peerId ?? '',
    username: context?.username ?? '',
    phone: context?.phone ?? '',
    email: '',
    displayName: context?.accountDisplayName ?? '',
    conversationTitle: context?.conversationTitle ?? ''
  };
}

function buildManualDraft(context: DuplicateFanContextPayload | null): DuplicateFanIdentityDraft {
  return {
    platform: context?.platform ?? '',
    externalUid: '',
    username: '',
    phone: '',
    email: '',
    displayName: '',
    conversationTitle: ''
  };
}

function renderPlatformLabel(platform: DesktopDuplicateFanPlatformV1 | '' | null | undefined, locale: Locale) {
  if (platform === 'whatsapp') {
    return 'WhatsApp';
  }
  if (platform === 'telegram') {
    return 'Telegram';
  }
  return locale === 'zh-CN' ? '未识别' : 'Unknown';
}

function hasCurrentConversationContext(context: DuplicateFanContextPayload | null) {
  return Boolean(context?.platform) && Boolean(context?.instanceId) && Boolean(context?.conversationId) && Boolean(context?.conversationTitle);
}

export function DuplicateFanDetectionWindowApp() {
  const bridge = (window as Window & { kt4Desktop?: DuplicateFanDetectionBridgeApi }).kt4Desktop;
  const params = new URLSearchParams(window.location.search);
  const locale = resolveLocale(params.get('locale'));
  const initialContext = useMemo(() => parseContextPayload(params.get('context')), [params]);
  const currentConversationAvailable = hasCurrentConversationContext(initialContext);
  const [theme, setTheme] = useState<DesktopWindowTheme>(() => resolveWindowThemeFromLocation());
  const [sourceMode, setSourceMode] = useState<DesktopDuplicateFanSourceModeV1>(
    currentConversationAvailable ? 'current_conversation' : 'manual'
  );
  const [currentDraft, setCurrentDraft] = useState<DuplicateFanIdentityDraft>(() => buildCurrentConversationDraft(initialContext));
  const [manualDraft, setManualDraft] = useState<DuplicateFanIdentityDraft>(() => buildManualDraft(initialContext));

  const platformOptions = useMemo(
    () => [
      { value: 'whatsapp', label: 'WhatsApp' },
      { value: 'telegram', label: 'Telegram' }
    ],
    []
  );

  const serviceReady = false;
  const activeDraft = sourceMode === 'current_conversation' ? currentDraft : manualDraft;
  const canSubmit = canSubmitByFieldRule(activeDraft);
  const canRunDetection = canSubmit && serviceReady && (sourceMode !== 'current_conversation' || currentConversationAvailable);

  useEffect(() => {
    document.title = locale === 'zh-CN' ? '重粉检测' : 'Duplicate fan detection';
  }, [locale]);

  useEffect(() => {
    document.documentElement.setAttribute('data-mantine-color-scheme', theme);
    document.documentElement.setAttribute('data-window-theme', theme);
    document.body.setAttribute('data-mantine-color-scheme', theme);
    document.body.setAttribute('data-window-theme', theme);
    document.documentElement.style.colorScheme = theme;
    document.body.style.colorScheme = theme;
    return () => {
      document.documentElement.removeAttribute('data-window-theme');
      document.body.removeAttribute('data-mantine-color-scheme');
      document.body.removeAttribute('data-window-theme');
      document.body.style.removeProperty('color-scheme');
    };
  }, [theme]);

  useEffect(() => {
    return bridge?.onDuplicateFanDetectionThemeChanged?.((payload) => {
      setTheme(resolveWindowTheme(payload.theme));
    });
  }, [bridge]);

  useEffect(() => {
    document.documentElement.classList.add('duplicate-fan-scroll-page');
    document.body.classList.add('duplicate-fan-scroll-page');
    return () => {
      document.documentElement.classList.remove('duplicate-fan-scroll-page');
      document.body.classList.remove('duplicate-fan-scroll-page');
    };
  }, []);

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

  useEffect(() => {
    if (!currentConversationAvailable && sourceMode === 'current_conversation') {
      setSourceMode('manual');
    }
  }, [currentConversationAvailable, sourceMode]);

  const updateActiveDraft = (patch: Partial<DuplicateFanIdentityDraft>) => {
    if (sourceMode === 'current_conversation') {
      setCurrentDraft((current) => ({ ...current, ...patch }));
      return;
    }
    setManualDraft((current) => ({ ...current, ...patch }));
  };

  const helperText = !canSubmit
    ? locale === 'zh-CN'
      ? '正式提交至少满足一项：手机号；邮箱；平台 + 外部 UID；平台 + username。'
      : 'Formal submission requires at least one of: phone, email, platform + external UID, or platform + username.'
    : !serviceReady
      ? locale === 'zh-CN'
        ? '正式检测服务尚未完成扩展，当前先承载真实上下文和表单规则，不伪造检测结果。'
        : 'The formal detection service is not ready yet. The window carries the real context and field rules first without faking results.'
      : null;
  const actionHint = !currentConversationAvailable && sourceMode === 'current_conversation'
    ? locale === 'zh-CN'
      ? '当前没有可用的 WhatsApp / Telegram 会话上下文，已切换到手动检测。'
      : 'No WhatsApp / Telegram conversation context is available. The window falls back to manual detection.'
    : !canSubmit
      ? locale === 'zh-CN'
        ? '补齐手机号、邮箱、平台 + 外部 UID 或平台 + username 后，才能进入正式检测。'
        : 'Fill in phone, email, platform + external UID, or platform + username before formal detection can run.'
      : !serviceReady
        ? locale === 'zh-CN'
          ? '正式检测服务尚未完成扩展，当前仅承载真实输入和结果区骨架。'
          : 'The formal detection service is not ready yet. The window carries the real inputs and result-shell only.'
        : locale === 'zh-CN'
          ? '可以发起正式检测。'
          : 'Formal detection is ready to run.';

  return (
    <ThemedWindowShell className="duplicate-fan-window-shell" kind="duplicate-fan-detection" theme={theme}>
      <section
        className="duplicate-fan-window"
        role="dialog"
        aria-modal="true"
        aria-label={locale === 'zh-CN' ? '重粉检测' : 'Duplicate fan detection'}
      >
        <header className="duplicate-fan-window__header window-drag-region">
          <div className="duplicate-fan-window__heading">
            <span className="duplicate-fan-window__icon" aria-hidden="true">
              <IconUsersGroup size={18} />
            </span>
            <div>
              <h1>{locale === 'zh-CN' ? '重粉检测' : 'Duplicate fan detection'}</h1>
              <p>
                {locale === 'zh-CN'
                  ? '先收口来源切换、上下文带入和最小字段规则，正式检测结果继续等统一服务契约。'
                  : 'Mode switching, context hydration, and field rules land first. Formal detection still waits for the unified service contract.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="duplicate-fan-window__close window-no-drag"
            onClick={() => window.close()}
            aria-label="Close"
          >
            <IconX size={16} />
          </button>
        </header>
        <main className="duplicate-fan-window__body window-no-drag">
          <Stack gap="md">
            <Group gap="xs">
              <Badge variant="light" color="orange">
                {locale === 'zh-CN' ? 'P3 进行中' : 'P3 in progress'}
              </Badge>
              <Badge variant="default">
                {locale === 'zh-CN' ? '结果服务未就绪' : 'Result service pending'}
              </Badge>
            </Group>

            <Paper withBorder className="duplicate-fan-window__section">
              <Stack gap={10}>
                <div>
                  <h2>{locale === 'zh-CN' ? '当前工作区上下文' : 'Current workspace context'}</h2>
                  <p>
                    {currentConversationAvailable
                      ? locale === 'zh-CN'
                        ? '当前平台与会话上下文已自动带入，可在表单里继续补充或改写。'
                        : 'The current platform and conversation context has been hydrated and can be supplemented or overwritten in the form.'
                      : locale === 'zh-CN'
                        ? '当前没有可用的社交会话上下文，可直接切到手动检测。'
                        : 'No social conversation context is available right now. Switch to manual detection directly.'}
                  </p>
                </div>
                <Group gap="xs">
                  <Badge variant="light">
                    {initialContext?.platform ? renderPlatformLabel(initialContext.platform, locale) : (locale === 'zh-CN' ? '无当前平台' : 'No platform')}
                  </Badge>
                  {initialContext?.accountDisplayName ? (
                    <Badge variant="outline">
                      {locale === 'zh-CN' ? `账号：${initialContext.accountDisplayName}` : `Account: ${initialContext.accountDisplayName}`}
                    </Badge>
                  ) : null}
                </Group>
                {initialContext?.conversationTitle ? (
                  <Text size="sm" c="dimmed">
                    {locale === 'zh-CN'
                      ? `当前会话：${initialContext.conversationTitle}`
                      : `Current conversation: ${initialContext.conversationTitle}`}
                  </Text>
                ) : null}
              </Stack>
            </Paper>

            <Tabs value={sourceMode} onChange={(value) => setSourceMode(value === 'manual' ? 'manual' : 'current_conversation')}>
              <Tabs.List>
                <Tabs.Tab value="current_conversation" disabled={!currentConversationAvailable}>
                  {locale === 'zh-CN' ? '当前会话检测' : 'Current conversation'}
                </Tabs.Tab>
                <Tabs.Tab value="manual">{locale === 'zh-CN' ? '手动检测' : 'Manual detection'}</Tabs.Tab>
              </Tabs.List>

              <Tabs.Panel value="current_conversation" pt="md">
                <Stack gap="md">
                  {!currentConversationAvailable ? (
                    <Paper withBorder className="duplicate-fan-window__section">
                      <Text size="sm" c="dimmed">
                        {locale === 'zh-CN'
                          ? '当前没有可用的 WhatsApp / Telegram 会话上下文，不能做当前会话检测。请切到手动检测。'
                          : 'No WhatsApp / Telegram conversation context is available for current-conversation detection. Switch to manual detection.'}
                      </Text>
                    </Paper>
                  ) : (
                    <DuplicateFanForm
                      locale={locale}
                      draft={currentDraft}
                      platformOptions={platformOptions}
                      onChange={updateActiveDraft}
                    />
                  )}
                </Stack>
              </Tabs.Panel>

              <Tabs.Panel value="manual" pt="md">
                <DuplicateFanForm
                  locale={locale}
                  draft={manualDraft}
                  platformOptions={platformOptions}
                  onChange={updateActiveDraft}
                />
              </Tabs.Panel>
            </Tabs>

            {helperText ? (
              <Paper withBorder className="duplicate-fan-window__section">
                <Text size="sm" c="dimmed">{helperText}</Text>
              </Paper>
            ) : null}

            <Paper withBorder className="duplicate-fan-window__section duplicate-fan-window__result-shell">
              <Stack gap="sm">
                <Group justify="space-between" align="flex-start">
                  <div>
                    <h2>{locale === 'zh-CN' ? '正式结果区' : 'Formal result area'}</h2>
                    <p>
                      {locale === 'zh-CN'
                        ? '结果区结构已经保留，等统一服务契约就绪后直接接正式候选结果，不走本地猜测。'
                        : 'The result structure is reserved and will connect to the formal candidate response once the unified service contract is ready.'}
                    </p>
                  </div>
                  <Badge variant="light" color={serviceReady ? 'green' : 'gray'}>
                    {serviceReady
                      ? (locale === 'zh-CN' ? '可接正式结果' : 'Ready for formal results')
                      : (locale === 'zh-CN' ? '等待服务契约' : 'Waiting for service contract')}
                  </Badge>
                </Group>

                <div className="duplicate-fan-window__result-placeholder-grid">
                  <div className="duplicate-fan-window__result-placeholder-card">
                    <span className="duplicate-fan-window__result-placeholder-icon" aria-hidden="true">
                      <IconUsersGroup size={16} />
                    </span>
                    <div>
                      <h3>{locale === 'zh-CN' ? '候选对象' : 'Candidate targets'}</h3>
                      <p>
                        {locale === 'zh-CN'
                          ? '每条结果会展示客户名称、所属业务员 / 账号、最近联系时间。'
                          : 'Each result will carry customer identity, owner account, and latest contact time.'}
                      </p>
                    </div>
                  </div>

                  <div className="duplicate-fan-window__result-placeholder-card">
                    <span className="duplicate-fan-window__result-placeholder-icon" aria-hidden="true">
                      <IconSearch size={16} />
                    </span>
                    <div>
                      <h3>{locale === 'zh-CN' ? '命中依据与置信等级' : 'Matched fields and confidence'}</h3>
                      <p>
                        {locale === 'zh-CN'
                          ? '必须解释命中字段、置信等级和档案 / 判定 / 访问状态。'
                          : 'Matched fields, confidence, archive status, decision status, and access mode will stay explicit.'}
                      </p>
                    </div>
                  </div>
                </div>
              </Stack>
            </Paper>

            <Paper withBorder className="duplicate-fan-window__section">
              <Stack gap="xs">
                <div>
                  <h2>{locale === 'zh-CN' ? '异常与降级承载位' : 'Error and fallback area'}</h2>
                  <p>
                    {locale === 'zh-CN'
                      ? '这里预留查询前空态、失败态、权限受限和不可跳转降级信息，不让正式异常落到主工作区。'
                      : 'This area is reserved for pre-query empty state, failure state, restricted access, and jump fallback so errors do not leak into the main workspace.'}
                  </p>
                </div>
                <Stack gap={8} className="duplicate-fan-window__placeholder-list">
                  <PlaceholderRow
                    icon={<IconClockHour4 size={15} />}
                    title={locale === 'zh-CN' ? '查询前空态' : 'Pre-query empty state'}
                    description={
                      locale === 'zh-CN'
                        ? '先明确当前是等待服务契约，还是等待补齐最小必要字段。'
                        : 'The window will distinguish between missing minimum fields and service-contract pending.'
                    }
                  />
                  <PlaceholderRow
                    icon={<IconAlertCircle size={15} />}
                    title={locale === 'zh-CN' ? '失败态与权限态' : 'Failure and restricted access'}
                    description={
                      locale === 'zh-CN'
                        ? '后续会在这里承接超时、鉴权失败、结果受限和不可跳转降级说明。'
                        : 'Timeouts, auth failure, restricted results, and jump fallback will land here later.'
                    }
                  />
                </Stack>
              </Stack>
            </Paper>

            <Group justify="space-between" align="center" className="duplicate-fan-window__action-bar">
              <Text size="sm" c="dimmed" className="duplicate-fan-window__action-hint">
                {actionHint}
              </Text>
              <Group justify="flex-end">
              <Button variant="default" onClick={() => window.close()}>
                {locale === 'zh-CN' ? '关闭' : 'Close'}
              </Button>
              <Button
                leftSection={<IconSearch size={16} />}
                disabled={!canRunDetection}
              >
                {locale === 'zh-CN' ? '开始检测' : 'Run detection'}
              </Button>
              </Group>
            </Group>
          </Stack>
        </main>
      </section>
    </ThemedWindowShell>
  );
}

function PlaceholderRow(props: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="duplicate-fan-window__placeholder-row">
      <span className="duplicate-fan-window__placeholder-row-icon" aria-hidden="true">
        {props.icon}
      </span>
      <div>
        <div className="duplicate-fan-window__placeholder-row-title">
          {props.title}
        </div>
        <p>{props.description}</p>
      </div>
      <span className="duplicate-fan-window__placeholder-row-arrow" aria-hidden="true">
        <IconArrowRight size={14} />
      </span>
    </div>
  );
}

function DuplicateFanForm(props: {
  locale: Locale;
  draft: DuplicateFanIdentityDraft;
  platformOptions: Array<{ value: string; label: string }>;
  onChange: (patch: Partial<DuplicateFanIdentityDraft>) => void;
}) {
  const { locale, draft, platformOptions, onChange } = props;

  return (
    <Stack gap="md">
      <Select
        label={locale === 'zh-CN' ? '平台' : 'Platform'}
        data={platformOptions}
        value={draft.platform}
        onChange={(value) => onChange({ platform: (value as DesktopDuplicateFanPlatformV1 | null) ?? '' })}
        placeholder={locale === 'zh-CN' ? '选择平台' : 'Select platform'}
        classNames={themedFieldClassNames}
        allowDeselect
      />
      <TextInput
        label={locale === 'zh-CN' ? '外部 UID' : 'External UID'}
        value={draft.externalUid}
        onChange={(event) => onChange({ externalUid: event.currentTarget.value })}
        placeholder={locale === 'zh-CN' ? '如平台唯一 ID、peerId' : 'Platform unique id or peerId'}
        classNames={themedFieldClassNames}
      />
      <TextInput
        label="Username"
        value={draft.username}
        onChange={(event) => onChange({ username: event.currentTarget.value })}
        placeholder={locale === 'zh-CN' ? '如 @username' : 'e.g. @username'}
        classNames={themedFieldClassNames}
      />
      <TextInput
        label={locale === 'zh-CN' ? '手机号' : 'Phone'}
        value={draft.phone}
        onChange={(event) => onChange({ phone: event.currentTarget.value })}
        placeholder={locale === 'zh-CN' ? '可含国家区号' : 'Country code is allowed'}
        classNames={themedFieldClassNames}
      />
      <TextInput
        label="Email"
        value={draft.email}
        onChange={(event) => onChange({ email: event.currentTarget.value })}
        placeholder={locale === 'zh-CN' ? '邮箱地址' : 'Email address'}
        classNames={themedFieldClassNames}
      />
      <TextInput
        label={locale === 'zh-CN' ? '显示名称' : 'Display name'}
        value={draft.displayName}
        onChange={(event) => onChange({ displayName: event.currentTarget.value })}
        placeholder={locale === 'zh-CN' ? '客户名称、昵称或备注名' : 'Customer name, nickname, or note name'}
        classNames={themedFieldClassNames}
      />
      <TextInput
        label={locale === 'zh-CN' ? '会话标题' : 'Conversation title'}
        value={draft.conversationTitle}
        onChange={(event) => onChange({ conversationTitle: event.currentTarget.value })}
        placeholder={locale === 'zh-CN' ? '群名、会话标题等辅助信息' : 'Group title or conversation subject'}
        classNames={themedFieldClassNames}
      />
      <Box className="duplicate-fan-window__rule-note">
        <Text size="sm" c="dimmed">
          {locale === 'zh-CN'
            ? '正式规则：手机号；邮箱；平台 + 外部 UID；平台 + username。昵称、显示名称、会话标题只能作补充信息，不能单独提交。'
            : 'Formal rule: phone, email, platform + external UID, or platform + username. Nickname, display name, and conversation title are supplemental only and cannot be submitted on their own.'}
        </Text>
      </Box>
    </Stack>
  );
}
