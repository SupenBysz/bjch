import { useEffect, useMemo, useState } from 'react';
import { ActionIcon, Badge, Box, Button, Checkbox, Group, ScrollArea, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { IconChevronDown, IconChevronRight, IconRefresh, IconUsers, IconX } from '@tabler/icons-react';
import type { HostRuntimeSnapshot } from '@kt4/host-core';
import { buildReadableAvatarLetters } from '../../../packages/contracts/src/avatar-initials';
import facebookIcon from './assets/platform-icons/figma/facebook.png';
import googleVoiceIcon from './assets/platform-icons/figma/google-voice.png';
import instagramIcon from './assets/platform-icons/figma/instagram.png';
import lineIcon from './assets/platform-icons/figma/line.png';
import messengerIcon from './assets/platform-icons/figma/messenger.png';
import skypeIcon from './assets/platform-icons/figma/skype.png';
import telegramCnIcon from './assets/platform-icons/figma/telegram-cn.png';
import telegramIcon from './assets/platform-icons/figma/telegram.png';
import tiktokIcon from './assets/platform-icons/figma/tiktok.png';
import whatsappIcon from './assets/platform-icons/figma/whatsapp.png';
import {
  ThemedWindowShell,
  resolveWindowThemeFromLocation,
  type DesktopWindowTheme
} from './components/shared/window-appearance';

type Locale = 'zh-CN' | string;
type PlatformAutoRestorePromptAction = 'restore' | 'later' | 'closed';
type PlatformAutoRestoreAccountStatus =
  | 'pending'
  | 'restoring'
  | 'checking'
  | 'restored'
  | 'unconfirmed'
  | 'failed'
  | 'skipped';

interface DesktopPlatformInstanceWarmResult {
  status: 'ready' | 'skipped';
  platform: string;
  instanceId: string;
  message?: string;
  url?: string | null;
}

interface PlatformAutoRestorePromptAccountPayload {
  platform: string;
  platformLabel: string;
  instanceId: string;
  title: string;
  subtitle?: string | null;
  avatarUrl?: string | null;
  avatarLetters?: string | null;
  avatarColor?: string | null;
}

interface PlatformAutoRestorePromptWindowPayload {
  locale: Locale;
  theme?: DesktopWindowTheme;
  accounts: PlatformAutoRestorePromptAccountPayload[];
  keepAliveRecommendationCount?: number | null;
  performanceAssessmentAvailable?: boolean;
  nonce?: number;
}

interface PlatformAutoRestorePromptWindowResult {
  action: PlatformAutoRestorePromptAction;
  selectedInstanceIds?: string[];
  completedInPrompt?: boolean;
  successCount?: number;
  failedCount?: number;
  skippedCount?: number;
  unconfirmedCount?: number;
}

interface PlatformAutoRestorePromptWindowBridge {
  getPlatformAutoRestorePromptWindowPayload(): Promise<PlatformAutoRestorePromptWindowPayload | null>;
  submitPlatformAutoRestorePromptWindow(args: PlatformAutoRestorePromptWindowResult): Promise<void>;
  closePlatformAutoRestorePromptWindow(): Promise<void>;
  warmPlatformInstance(args: { platform: string; instanceId: string }): Promise<DesktopPlatformInstanceWarmResult>;
  getRuntimeSummary?(): Promise<HostRuntimeSnapshot>;
  onPlatformAutoRestorePromptWindowThemeChanged(listener: (payload: { theme: DesktopWindowTheme }) => void): () => void;
}

interface PlatformAutoRestoreGroup {
  platform: string;
  platformLabel: string;
  accounts: PlatformAutoRestorePromptAccountPayload[];
}

interface PlatformAutoRestoreAccountState {
  status: PlatformAutoRestoreAccountStatus;
  message?: string;
}

const RESTORE_CONCURRENCY = 2;
const RESTORE_AUTH_CONFIRM_TIMEOUT_MS = 8_000;
const RESTORE_AUTH_CONFIRM_POLL_MS = 500;
const USER_AVATAR_COLOR_PALETTE = [
  '#2563eb',
  '#0891b2',
  '#0f766e',
  '#16a34a',
  '#ca8a04',
  '#ea580c',
  '#dc2626',
  '#db2777',
  '#7c3aed',
  '#4f46e5'
];
const PLATFORM_AUTO_RESTORE_ICON_ASSETS: Record<string, string> = {
  whatsapp: whatsappIcon,
  facebook: facebookIcon,
  messenger: messengerIcon,
  telegram: telegramIcon,
  'telegram-cn': telegramCnIcon,
  line: lineIcon,
  tiktok: tiktokIcon,
  'google-voice': googleVoiceIcon,
  instagram: instagramIcon,
  skype: skypeIcon
};

function getPlatformAutoRestorePromptWindowBridge(): Partial<PlatformAutoRestorePromptWindowBridge> {
  return (window as Window & { kt4Desktop?: Partial<PlatformAutoRestorePromptWindowBridge> }).kt4Desktop ?? {};
}

function isChineseLocale(locale: Locale) {
  return String(locale || '').toLowerCase().startsWith('zh');
}

function resolveLocaleFromLocation(): Locale {
  const value = new URLSearchParams(window.location.search).get('locale');
  return value || 'zh-CN';
}

function formatCountLabel(isZh: boolean, selectedCount: number, totalCount: number) {
  return isZh ? `已选 ${selectedCount} / 共 ${totalCount}` : `${selectedCount} / ${totalCount} selected`;
}

function resolveStatusLabel(status: PlatformAutoRestoreAccountStatus, isZh: boolean) {
  if (isZh) {
    switch (status) {
      case 'pending':
        return '待恢复';
      case 'restoring':
        return '恢复中';
      case 'checking':
        return '确认登录';
      case 'restored':
        return '已恢复';
      case 'unconfirmed':
        return '待确认';
      case 'failed':
        return '恢复失败';
      case 'skipped':
        return '已跳过';
      default:
        return '待恢复';
    }
  }
  switch (status) {
    case 'pending':
      return 'Pending';
    case 'restoring':
      return 'Restoring';
    case 'checking':
      return 'Checking sign-in';
    case 'restored':
      return 'Restored';
    case 'unconfirmed':
      return 'Needs confirmation';
    case 'failed':
      return 'Failed';
    case 'skipped':
      return 'Skipped';
    default:
      return 'Pending';
  }
}

function normalizeRestoreError(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return String(error || 'restore_failed');
}

function waitForRestoreAuthPoll(delayMs: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, delayMs);
  });
}

function isRestoreAccountLoggedIn(
  runtimeSummary: HostRuntimeSnapshot | null | undefined,
  account: PlatformAutoRestorePromptAccountPayload
) {
  return Boolean(
    runtimeSummary?.pluginObserved?.platforms.some(
      (platformState) =>
        platformState.targetPlatform === account.platform &&
        platformState.accountId === account.instanceId &&
        platformState.authState === 'logged_in'
    )
  );
}

async function waitForRestoreAccountLoginConfirmation(
  bridge: Partial<PlatformAutoRestorePromptWindowBridge>,
  account: PlatformAutoRestorePromptAccountPayload
) {
  if (typeof bridge.getRuntimeSummary !== 'function') {
    return false;
  }
  const deadline = Date.now() + RESTORE_AUTH_CONFIRM_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const runtimeSummary = await bridge.getRuntimeSummary().catch(() => null);
    if (isRestoreAccountLoggedIn(runtimeSummary, account)) {
      return true;
    }
    await waitForRestoreAuthPoll(
      Math.min(RESTORE_AUTH_CONFIRM_POLL_MS, Math.max(0, deadline - Date.now()))
    );
  }
  return false;
}

function normalizeAvatarUrl(input?: string | null) {
  const normalized = input?.trim();
  if (!normalized) {
    return null;
  }
  if (/^blob:/i.test(normalized)) {
    return null;
  }
  if (/https:\/\/web\.telegram\.org\/a\/blank\.[^/?#]+\.(png|webp|jpg|jpeg)$/i.test(normalized)) {
    return null;
  }
  if (/^(https?:|file:|data:image\/|kt4-media:\/\/avatar\/)/i.test(normalized)) {
    return normalized;
  }
  return null;
}

function hashAvatarSeed(input: string) {
  let hash = 0;
  for (let index = 0; index < input.length; index += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash);
}

function resolveAvatarColor(seed?: string | null) {
  const normalized = seed?.trim();
  if (!normalized) {
    return USER_AVATAR_COLOR_PALETTE[0];
  }
  return USER_AVATAR_COLOR_PALETTE[hashAvatarSeed(normalized) % USER_AVATAR_COLOR_PALETTE.length];
}

function resolveAccountAvatarLetters(account: PlatformAutoRestorePromptAccountPayload) {
  return (
    buildReadableAvatarLetters(account.avatarLetters, { maxLength: 2 }) ||
    buildReadableAvatarLetters(account.title, { maxLength: 2 }) ||
    buildReadableAvatarLetters(account.subtitle, { maxLength: 2 }) ||
    buildReadableAvatarLetters(account.instanceId, { maxLength: 2 }) ||
    '?'
  );
}

function PlatformAutoRestoreLogo({ platform, label }: { platform: string; label: string }) {
  const asset = PLATFORM_AUTO_RESTORE_ICON_ASSETS[platform];
  return (
    <Box
      className={`platform-auto-restore-prompt-window__platform-logo${asset ? '' : ' is-fallback'}`}
      role="img"
      aria-label={label}
    >
      {asset ? <img src={asset} alt="" draggable={false} /> : <IconUsers size={16} stroke={1.8} />}
    </Box>
  );
}

function PlatformAutoRestoreAccountAvatar({ account }: { account: PlatformAutoRestorePromptAccountPayload }) {
  const avatarUrl = normalizeAvatarUrl(account.avatarUrl);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const letters = resolveAccountAvatarLetters(account);
  const color = account.avatarColor?.trim() || resolveAvatarColor(account.subtitle ?? account.instanceId ?? account.title);
  const shouldRenderImage = Boolean(avatarUrl && failedAvatarUrl !== avatarUrl);

  useEffect(() => {
    if (failedAvatarUrl && failedAvatarUrl !== avatarUrl) {
      setFailedAvatarUrl(null);
    }
  }, [avatarUrl, failedAvatarUrl]);

  return (
    <Box className="platform-auto-restore-prompt-window__avatar" style={{ background: color, color: '#ffffff' }} aria-hidden="true">
      {shouldRenderImage ? (
        <img src={avatarUrl ?? ''} alt="" draggable={false} onError={() => setFailedAvatarUrl(avatarUrl)} />
      ) : (
        <span>{letters}</span>
      )}
    </Box>
  );
}

export function PlatformAutoRestorePromptWindowApp() {
  const bridge = getPlatformAutoRestorePromptWindowBridge();
  const [theme, setTheme] = useState<DesktopWindowTheme>(() => resolveWindowThemeFromLocation());
  const [locale, setLocale] = useState<Locale>(() => resolveLocaleFromLocation());
  const [payload, setPayload] = useState<PlatformAutoRestorePromptWindowPayload | null>(null);
  const [selectedInstanceIds, setSelectedInstanceIds] = useState<Set<string>>(new Set());
  const [expandedPlatforms, setExpandedPlatforms] = useState<Set<string>>(new Set());
  const [accountStates, setAccountStates] = useState<Record<string, PlatformAutoRestoreAccountState>>({});
  const [submittingAction, setSubmittingAction] = useState<PlatformAutoRestorePromptAction | null>(null);
  const [restoreRunning, setRestoreRunning] = useState(false);
  const [restoreCompleted, setRestoreCompleted] = useState(false);
  const [restoreSummary, setRestoreSummary] = useState<{
    successCount: number;
    failedCount: number;
    skippedCount: number;
    unconfirmedCount: number;
  } | null>(null);
  const accounts = Array.isArray(payload?.accounts) ? payload.accounts : [];
  const isZh = isChineseLocale(locale);

  const groups = useMemo<PlatformAutoRestoreGroup[]>(() => {
    const groupMap = new Map<string, PlatformAutoRestoreGroup>();
    for (const account of accounts) {
      const key = account.platform || 'unknown';
      const existing = groupMap.get(key);
      if (existing) {
        existing.accounts.push(account);
      } else {
        groupMap.set(key, {
          platform: key,
          platformLabel: account.platformLabel || account.platform || key,
          accounts: [account]
        });
      }
    }
    return Array.from(groupMap.values());
  }, [accounts]);

  const selectedCount = selectedInstanceIds.size;
  const suggestedCount =
    typeof payload?.keepAliveRecommendationCount === 'number' && Number.isFinite(payload.keepAliveRecommendationCount)
      ? Math.max(1, Math.floor(payload.keepAliveRecommendationCount))
      : null;
  const shouldShowKeepAliveHint = Boolean(
    suggestedCount &&
    selectedCount > 0 &&
    selectedCount > Number(suggestedCount) &&
    !restoreRunning &&
    !restoreCompleted
  );
  const performanceAssessmentAvailable = payload?.performanceAssessmentAvailable !== false;

  useEffect(() => {
    let active = true;
    async function loadPayload() {
      const initialPayload = await bridge.getPlatformAutoRestorePromptWindowPayload?.();
      if (!active || !initialPayload) {
        return;
      }
      const nextAccounts = Array.isArray(initialPayload.accounts) ? initialPayload.accounts : [];
      setPayload(initialPayload);
      setLocale(initialPayload.locale || 'zh-CN');
      setSelectedInstanceIds(new Set(nextAccounts.map((account) => account.instanceId)));
      setExpandedPlatforms(new Set(nextAccounts.map((account) => account.platform || 'unknown')));
      setAccountStates(Object.fromEntries(nextAccounts.map((account) => [account.instanceId, { status: 'pending' }])));
      if (initialPayload.theme === 'light' || initialPayload.theme === 'dark') {
        setTheme(initialPayload.theme);
      }
    }

    void loadPayload();
    const offTheme = bridge.onPlatformAutoRestorePromptWindowThemeChanged?.((event) => {
      setTheme(event.theme === 'light' ? 'light' : 'dark');
    });
    return () => {
      active = false;
      offTheme?.();
    };
  }, []);

  function updateAccountState(instanceId: string, state: PlatformAutoRestoreAccountState) {
    setAccountStates((current) => ({
      ...current,
      [instanceId]: state
    }));
  }

  function togglePlatform(platform: string) {
    if (restoreRunning) {
      return;
    }
    setExpandedPlatforms((current) => {
      const next = new Set(current);
      if (next.has(platform)) {
        next.delete(platform);
      } else {
        next.add(platform);
      }
      return next;
    });
  }

  function toggleAccount(instanceId: string, checked: boolean) {
    if (restoreRunning || restoreCompleted) {
      return;
    }
    setSelectedInstanceIds((current) => {
      const next = new Set(current);
      if (checked) {
        next.add(instanceId);
      } else {
        next.delete(instanceId);
      }
      return next;
    });
  }

  function togglePlatformSelection(group: PlatformAutoRestoreGroup, checked: boolean) {
    if (restoreRunning || restoreCompleted) {
      return;
    }
    setSelectedInstanceIds((current) => {
      const next = new Set(current);
      for (const account of group.accounts) {
        if (checked) {
          next.add(account.instanceId);
        } else {
          next.delete(account.instanceId);
        }
      }
      return next;
    });
  }

  async function submit(result: PlatformAutoRestorePromptWindowResult) {
    setSubmittingAction(result.action);
    try {
      await bridge.submitPlatformAutoRestorePromptWindow?.(result);
    } finally {
      setSubmittingAction(null);
    }
  }

  async function startRestore() {
    if (restoreRunning || restoreCompleted || selectedCount === 0) {
      return;
    }
    const selectedAccounts = accounts.filter((account) => selectedInstanceIds.has(account.instanceId));
    if (selectedAccounts.length === 0) {
      return;
    }
    if (typeof bridge.warmPlatformInstance !== 'function') {
      await submit({
        action: 'restore',
        selectedInstanceIds: selectedAccounts.map((account) => account.instanceId),
        completedInPrompt: false
      });
      return;
    }

    setRestoreRunning(true);
    setRestoreSummary(null);
    setAccountStates((current) => {
      const next = { ...current };
      for (const account of accounts) {
        next[account.instanceId] = {
          status: selectedInstanceIds.has(account.instanceId) ? 'pending' : 'skipped',
          message: selectedInstanceIds.has(account.instanceId)
            ? undefined
            : isZh
              ? '未选择'
              : 'Not selected'
        };
      }
      return next;
    });

    let successCount = 0;
    let failedCount = 0;
    let skippedCount = accounts.length - selectedAccounts.length;
    let unconfirmedCount = 0;
    const queue = [...selectedAccounts];
    const workerCount = Math.min(RESTORE_CONCURRENCY, queue.length);

    const runWorker = async () => {
      while (queue.length > 0) {
        const account = queue.shift();
        if (!account) {
          return;
        }
        updateAccountState(account.instanceId, { status: 'restoring' });
        try {
          const result = await bridge.warmPlatformInstance?.({
            platform: account.platform,
            instanceId: account.instanceId
          });
          if (result?.status === 'skipped') {
            skippedCount += 1;
            updateAccountState(account.instanceId, {
              status: 'skipped',
              message: result.message || undefined
            });
            continue;
          }
          updateAccountState(account.instanceId, { status: 'checking' });
          const confirmed = await waitForRestoreAccountLoginConfirmation(bridge, account);
          if (!confirmed) {
            unconfirmedCount += 1;
            updateAccountState(account.instanceId, {
              status: 'unconfirmed',
              message: isZh ? '登录态待确认，请稍后点开账号确认。' : 'Sign-in state needs confirmation.'
            });
            continue;
          }
          successCount += 1;
          updateAccountState(account.instanceId, { status: 'restored' });
        } catch (error) {
          failedCount += 1;
          updateAccountState(account.instanceId, {
            status: 'failed',
            message: normalizeRestoreError(error)
          });
        }
      }
    };

    await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
    setRestoreRunning(false);
    setRestoreCompleted(true);
    setRestoreSummary({ successCount, failedCount, skippedCount, unconfirmedCount });
  }

  const restoreDisabled = restoreRunning || selectedCount === 0;
  const restoreButtonText = restoreCompleted
    ? isZh
      ? '完成'
      : 'Done'
    : isZh
      ? '立即恢复'
      : 'Restore';

  return (
    <ThemedWindowShell
      className="platform-auto-restore-prompt-window-shell"
      kind="platform-auto-restore-prompt"
      theme={theme}
    >
      <Box className="platform-auto-restore-prompt-window__header window-drag-region">
        <Group gap="sm" wrap="nowrap" miw={0}>
          <ThemeIcon size={34} radius={10} variant="light" color="yellow">
            <IconUsers size={18} stroke={1.8} />
          </ThemeIcon>
          <Box miw={0}>
            <Title order={4}>{isZh ? '恢复社交账号' : 'Restore social accounts'}</Title>
            <Text size="xs" c="dimmed" truncate>
              {isZh ? '按平台选择要恢复的已登录账号' : 'Choose signed-in accounts to restore by platform'}
            </Text>
          </Box>
        </Group>
        <ActionIcon
          className="window-no-drag"
          size={28}
          radius={8}
          variant="subtle"
          aria-label={isZh ? '关闭' : 'Close'}
          disabled={restoreRunning}
          onClick={() => void submit({ action: 'later' })}
        >
          <IconX size={16} stroke={1.9} />
        </ActionIcon>
      </Box>

      <Box className="platform-auto-restore-prompt-window__body window-no-drag">
        <Stack gap="sm" h="100%" mih={0}>
          <Text size="sm" c="dimmed">
            {isZh
              ? `检测到 ${accounts.length} 个已登录社交账号，默认已全部选择。`
              : `${accounts.length} signed-in social account(s) were found. All are selected by default.`}
          </Text>
          <ScrollArea className="platform-auto-restore-prompt-window__list kt4-themed-scrollbar">
            <Box className="platform-auto-restore-prompt-window__tree">
              {groups.map((group) => {
                const groupSelectedCount = group.accounts.filter((account) => selectedInstanceIds.has(account.instanceId)).length;
                const expanded = expandedPlatforms.has(group.platform);
                const allChecked = groupSelectedCount === group.accounts.length && group.accounts.length > 0;
                const indeterminate = groupSelectedCount > 0 && groupSelectedCount < group.accounts.length;
                return (
                  <Box key={group.platform} className="platform-auto-restore-prompt-window__platform-group">
                    <Group className="platform-auto-restore-prompt-window__platform" gap="xs" wrap="nowrap">
                      <Checkbox
                        checked={allChecked}
                        indeterminate={indeterminate}
                        disabled={restoreRunning || restoreCompleted}
                        onChange={(event) => togglePlatformSelection(group, event.currentTarget.checked)}
                        aria-label={group.platformLabel}
                      />
                      <ActionIcon
                        size={24}
                        radius={6}
                        variant="subtle"
                        color="gray"
                        aria-label={expanded ? (isZh ? '收起' : 'Collapse') : (isZh ? '展开' : 'Expand')}
                        onClick={() => togglePlatform(group.platform)}
                      >
                        {expanded ? <IconChevronDown size={15} /> : <IconChevronRight size={15} />}
                      </ActionIcon>
                      <PlatformAutoRestoreLogo platform={group.platform} label={group.platformLabel} />
                      <Text className="platform-auto-restore-prompt-window__platform-title" size="sm" fw={850} truncate>
                        {group.platformLabel}
                      </Text>
                      <Text size="xs" c="dimmed" className="platform-auto-restore-prompt-window__platform-count">
                        {formatCountLabel(isZh, groupSelectedCount, group.accounts.length)}
                      </Text>
                    </Group>
                    {expanded ? (
                      <Box className="platform-auto-restore-prompt-window__accounts">
                        {group.accounts.map((account) => {
                          const state = accountStates[account.instanceId] ?? { status: 'pending' };
                          const checked = selectedInstanceIds.has(account.instanceId);
                          return (
                            <Group
                              key={`${account.platform}:${account.instanceId}`}
                              className="platform-auto-restore-prompt-window__account"
                              data-status={state.status}
                              gap="sm"
                              wrap="nowrap"
                            >
                              <Checkbox
                                checked={checked}
                                disabled={restoreRunning || restoreCompleted}
                                onChange={(event) => toggleAccount(account.instanceId, event.currentTarget.checked)}
                                aria-label={account.title || account.instanceId}
                              />
                              <PlatformAutoRestoreAccountAvatar account={account} />
                              <Box className="platform-auto-restore-prompt-window__account-copy" miw={0}>
                                <Text size="sm" fw={760} truncate>
                                  {account.title || account.instanceId}
                                </Text>
                                <Text size="xs" c="dimmed" truncate>
                                  {account.subtitle || account.instanceId}
                                </Text>
                              </Box>
                              <Badge
                                className="platform-auto-restore-prompt-window__status"
                                size="xs"
                                variant="light"
                                color={
                                  state.status === 'failed'
                                    ? 'red'
                                    : state.status === 'restored'
                                      ? 'green'
                                      : state.status === 'restoring' || state.status === 'checking'
                                        ? 'yellow'
                                        : state.status === 'unconfirmed'
                                          ? 'orange'
                                          : 'gray'
                                }
                                title={state.message}
                              >
                                {resolveStatusLabel(state.status, isZh)}
                              </Badge>
                            </Group>
                          );
                        })}
                      </Box>
                    ) : null}
                  </Box>
                );
              })}
            </Box>
          </ScrollArea>
        </Stack>
      </Box>

      <Box className="platform-auto-restore-prompt-window__footer window-no-drag">
        <Stack gap={8}>
          <Group justify="space-between" gap="sm" wrap="nowrap">
            <Text size="xs" c="dimmed">
              {isZh ? `已选择 ${selectedCount} 个账号` : `${selectedCount} account(s) selected`}
            </Text>
            {restoreSummary ? (
              <Text size="xs" c="dimmed" ta="right">
                {isZh
                  ? `已恢复 ${restoreSummary.successCount} 个，待确认 ${restoreSummary.unconfirmedCount} 个，失败 ${restoreSummary.failedCount} 个，跳过 ${restoreSummary.skippedCount} 个。`
                  : `${restoreSummary.successCount} restored, ${restoreSummary.unconfirmedCount} need confirmation, ${restoreSummary.failedCount} failed, ${restoreSummary.skippedCount} skipped.`}
              </Text>
            ) : null}
          </Group>
          {shouldShowKeepAliveHint && suggestedCount ? (
            <Box className="platform-auto-restore-prompt-window__keepalive-hint">
              <Text size="xs">
                {performanceAssessmentAvailable
                  ? isZh
                    ? '根据系统性能评估，为保障流畅体验，'
                    : 'Based on system performance, for a smoother experience,'
                  : isZh
                    ? '为保障流畅体验，'
                    : 'For a smoother experience,'}
              </Text>
              <Text size="xs">
                {isZh
                  ? `建议本次选择不要超过 ${suggestedCount} 个账号，当前已选择 ${selectedCount} 个。`
                  : `we recommend selecting no more than ${suggestedCount} account(s); ${selectedCount} are currently selected.`}
              </Text>
            </Box>
          ) : null}
          <Group justify="flex-end" gap="sm">
            <Button
              className="platform-auto-restore-prompt-window__action platform-auto-restore-prompt-window__action--secondary"
              variant="default"
              disabled={Boolean(submittingAction) || restoreRunning}
              onClick={() => void submit({ action: 'later' })}
            >
              {isZh ? '稍后' : 'Later'}
            </Button>
            <Button
              className="platform-auto-restore-prompt-window__action platform-auto-restore-prompt-window__action--primary"
              leftSection={restoreCompleted ? undefined : <IconRefresh size={15} stroke={1.8} />}
              loading={restoreRunning || submittingAction === 'restore'}
              disabled={restoreDisabled && !restoreCompleted}
              onClick={() => {
                if (restoreCompleted) {
                  void submit({
                    action: 'restore',
                    selectedInstanceIds: Array.from(selectedInstanceIds),
                    completedInPrompt: true,
                    successCount: restoreSummary?.successCount ?? 0,
                    failedCount: restoreSummary?.failedCount ?? 0,
                    skippedCount: restoreSummary?.skippedCount ?? 0,
                    unconfirmedCount: restoreSummary?.unconfirmedCount ?? 0
                  });
                  return;
                }
                void startRestore();
              }}
            >
              {restoreButtonText}
            </Button>
          </Group>
        </Stack>
      </Box>
    </ThemedWindowShell>
  );
}
