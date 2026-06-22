import { useEffect, useMemo, useState } from 'react';
import { ActionIcon, Badge, Box, Button, Checkbox, Group, Progress, ScrollArea, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { IconChevronDown, IconChevronRight, IconRefresh, IconUsers, IconX } from '@tabler/icons-react';
import { buildReadableAvatarLetters } from '../../../packages/contracts/src/avatar-initials';
import {
  normalizeDesktopUiLocale,
  resolveDesktopUiBinaryValue,
  type DesktopUiLocale
} from './i18n/locales';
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

type Locale = DesktopUiLocale;
type PlatformAutoRestorePromptAction = 'restore' | 'later' | 'closed';
type PlatformAutoRestoreAccountStatus =
  | 'pending'
  | 'waiting'
  | 'creating'
  | 'loading'
  | 'checking'
  | 'ready'
  | 'unconfirmed'
  | 'failed'
  | 'skipped';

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

interface PlatformAutoRestoreTaskSnapshot extends PlatformAutoRestorePromptAccountPayload {
  status: PlatformAutoRestoreAccountStatus;
  progress: number;
  message?: string;
  startedAt?: string;
  completedAt?: string;
  updatedAt: string;
}

interface PlatformAutoRestoreSnapshot {
  runId: number;
  running: boolean;
  accounts: PlatformAutoRestoreTaskSnapshot[];
  selectedInstanceIds: string[];
  totalCount: number;
  completedCount: number;
  successCount: number;
  failedCount: number;
  skippedCount: number;
  unconfirmedCount: number;
  progress: number;
  startedAt: string;
  completedAt?: string;
  updatedAt: string;
}

interface PlatformAutoRestoreReadinessAccountSnapshot {
  platform: string;
  instanceId: string;
  status: PlatformAutoRestoreAccountStatus;
  progress: number;
  message?: string;
  source: 'prompt' | 'auto_restore' | 'browser_view' | 'visual_ready' | 'runtime_summary';
  updatedAt: string;
}

interface PlatformAutoRestoreReadinessSnapshot {
  accounts: PlatformAutoRestoreReadinessAccountSnapshot[];
  updatedAt: string;
  clearAll?: boolean;
  clearedInstanceIds?: string[];
}

interface PlatformAutoRestorePromptWindowBridge {
  getPlatformAutoRestorePromptWindowPayload(): Promise<PlatformAutoRestorePromptWindowPayload | null>;
  getPlatformAutoRestoreSnapshot(): Promise<PlatformAutoRestoreSnapshot | null>;
  getPlatformAutoRestoreReadiness(): Promise<PlatformAutoRestoreReadinessSnapshot>;
  startPlatformAutoRestore(args: {
    accounts?: PlatformAutoRestorePromptAccountPayload[] | null;
    selectedInstanceIds?: string[] | null;
  }): Promise<PlatformAutoRestoreSnapshot>;
  submitPlatformAutoRestorePromptWindow(args: PlatformAutoRestorePromptWindowResult): Promise<void>;
  closePlatformAutoRestorePromptWindow(): Promise<void>;
  onPlatformAutoRestorePromptWindowThemeChanged(listener: (payload: { theme: DesktopWindowTheme }) => void): () => void;
  onPlatformAutoRestoreSnapshotChanged(listener: (snapshot: PlatformAutoRestoreSnapshot) => void): () => void;
  onPlatformAutoRestoreReadinessChanged(listener: (snapshot: PlatformAutoRestoreReadinessSnapshot) => void): () => void;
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

function resolveLocaleFromLocation(): Locale {
  const value = new URLSearchParams(window.location.search).get('locale');
  return normalizeDesktopUiLocale(value) || 'zh-CN';
}

function formatCountLabel(locale: Locale, selectedCount: number, totalCount: number) {
  return resolveDesktopUiBinaryValue(locale, `已选 ${selectedCount} / 共 ${totalCount}`, `${selectedCount} / ${totalCount} selected`);
}

function resolveStatusLabel(status: PlatformAutoRestoreAccountStatus, locale: Locale) {
  const labels: Record<PlatformAutoRestoreAccountStatus, string> = {
    pending: resolveDesktopUiBinaryValue(locale, '待恢复', 'Pending'),
    waiting: resolveDesktopUiBinaryValue(locale, '等待恢复', 'Waiting'),
    creating: resolveDesktopUiBinaryValue(locale, '创建实例', 'Creating'),
    loading: resolveDesktopUiBinaryValue(locale, '加载账号', 'Loading'),
    checking: resolveDesktopUiBinaryValue(locale, '恢复中', 'Restoring'),
    ready: resolveDesktopUiBinaryValue(locale, '已恢复', 'Restored'),
    unconfirmed: resolveDesktopUiBinaryValue(locale, '待打开确认', 'Needs check'),
    failed: resolveDesktopUiBinaryValue(locale, '恢复失败', 'Failed'),
    skipped: resolveDesktopUiBinaryValue(locale, '已跳过', 'Skipped')
  };
  return labels[status] ?? resolveDesktopUiBinaryValue(locale, '待恢复', 'Pending');
}

function clampRestoreProgress(value: number) {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(100, Math.round(value)));
}

function normalizeRestoreStartError(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return String(error || 'restore_start_failed');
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
  const [restoreSnapshot, setRestoreSnapshot] = useState<PlatformAutoRestoreSnapshot | null>(null);
  const [readinessSnapshot, setReadinessSnapshot] = useState<PlatformAutoRestoreReadinessSnapshot | null>(null);
  const [restoreStartError, setRestoreStartError] = useState<string | null>(null);
  const [submittingAction, setSubmittingAction] = useState<PlatformAutoRestorePromptAction | null>(null);
  const accounts = Array.isArray(payload?.accounts) ? payload.accounts : [];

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
  const restoreStarted = Boolean(restoreSnapshot && restoreSnapshot.totalCount > 0);
  const restoreRunning = Boolean(restoreSnapshot?.running);
  const restoreCompleted = Boolean(restoreStarted && restoreSnapshot && !restoreSnapshot.running);
  const restoreProgress = clampRestoreProgress(restoreSnapshot?.progress ?? 0);
  const restoreSnapshotAccountMap = useMemo(() => {
    const map = new Map<string, PlatformAutoRestoreTaskSnapshot>();
    for (const account of restoreSnapshot?.accounts ?? []) {
      map.set(account.instanceId, account);
    }
    return map;
  }, [restoreSnapshot]);
  const readinessAccountMap = useMemo(() => {
    const map = new Map<string, PlatformAutoRestoreReadinessAccountSnapshot>();
    for (const account of readinessSnapshot?.accounts ?? []) {
      map.set(account.instanceId, account);
    }
    return map;
  }, [readinessSnapshot]);
  const suggestedCount =
    typeof payload?.keepAliveRecommendationCount === 'number' && Number.isFinite(payload.keepAliveRecommendationCount)
      ? Math.max(1, Math.floor(payload.keepAliveRecommendationCount))
      : null;
  const shouldShowKeepAliveHint = Boolean(
    suggestedCount &&
    selectedCount > 0 &&
    selectedCount > Number(suggestedCount) &&
    !restoreStarted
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
      setLocale(normalizeDesktopUiLocale(initialPayload.locale) || 'zh-CN');
      setSelectedInstanceIds(new Set(nextAccounts.map((account) => account.instanceId)));
      setExpandedPlatforms(new Set(nextAccounts.map((account) => account.platform || 'unknown')));
      if (initialPayload.theme === 'light' || initialPayload.theme === 'dark') {
        setTheme(initialPayload.theme);
      }
    }

    void loadPayload();
    void bridge.getPlatformAutoRestoreSnapshot?.()
      .then((snapshot) => {
        if (active && snapshot) {
          setRestoreSnapshot(snapshot);
        }
      })
      .catch(() => undefined);
    void bridge.getPlatformAutoRestoreReadiness?.()
      .then((snapshot) => {
        if (active && snapshot) {
          setReadinessSnapshot(snapshot);
        }
      })
      .catch(() => undefined);
    const offTheme = bridge.onPlatformAutoRestorePromptWindowThemeChanged?.((event) => {
      setTheme(event.theme === 'light' ? 'light' : 'dark');
    });
    const offSnapshot = bridge.onPlatformAutoRestoreSnapshotChanged?.((snapshot) => {
      setRestoreSnapshot(snapshot);
    });
    const offReadiness = bridge.onPlatformAutoRestoreReadinessChanged?.((snapshot) => {
      setReadinessSnapshot(snapshot);
    });
    return () => {
      active = false;
      offTheme?.();
      offSnapshot?.();
      offReadiness?.();
    };
  }, []);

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
    if (restoreStarted) {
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
    if (restoreStarted) {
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
    if (restoreStarted || selectedCount === 0) {
      return;
    }
    const selectedAccounts = accounts.filter((account) => selectedInstanceIds.has(account.instanceId));
    if (selectedAccounts.length === 0) {
      return;
    }
    if (typeof bridge.startPlatformAutoRestore !== 'function') {
      await submit({
        action: 'restore',
        selectedInstanceIds: selectedAccounts.map((account) => account.instanceId),
        completedInPrompt: false
      });
      return;
    }
    setSubmittingAction('restore');
    setRestoreStartError(null);
    try {
      const snapshot = await bridge.startPlatformAutoRestore({
        accounts,
        selectedInstanceIds: selectedAccounts.map((account) => account.instanceId)
      });
      setRestoreSnapshot(snapshot);
    } catch (error) {
      setRestoreStartError(normalizeRestoreStartError(error));
    } finally {
      setSubmittingAction(null);
    }
  }

  function resolveAccountState(account: PlatformAutoRestorePromptAccountPayload): PlatformAutoRestoreAccountState {
    const snapshotAccount = restoreSnapshotAccountMap.get(account.instanceId);
    if (snapshotAccount) {
      return {
        status: snapshotAccount.status,
        message: snapshotAccount.message
      };
    }
    const readinessAccount = readinessAccountMap.get(account.instanceId);
    if (readinessAccount) {
      return {
        status: readinessAccount.status,
        message: readinessAccount.message
      };
    }
    if (restoreStarted && !selectedInstanceIds.has(account.instanceId)) {
      return {
        status: 'skipped',
        message: resolveDesktopUiBinaryValue(locale, '未选择', 'Not selected')
      };
    }
    return { status: 'pending' };
  }

  const restoreDisabled = !restoreStarted && selectedCount === 0;
  const restoreButtonText = restoreCompleted
    ? resolveDesktopUiBinaryValue(locale, '完成', 'Done')
    : restoreStarted
      ? resolveDesktopUiBinaryValue(locale, '立即进入', 'Enter now')
      : resolveDesktopUiBinaryValue(locale, '立即恢复', 'Restore');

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
            <Title order={4}>{resolveDesktopUiBinaryValue(locale, '恢复社交账号', 'Restore social accounts')}</Title>
            <Text size="xs" c="dimmed" truncate>
              {restoreStarted
                ? resolveDesktopUiBinaryValue(locale, '账号正在恢复，可立即进入并在左侧查看进度', 'Accounts are restoring. You can enter now and track progress in the sidebar.')
                : resolveDesktopUiBinaryValue(locale, '按平台选择要恢复的已登录账号', 'Choose signed-in accounts to restore by platform')}
            </Text>
          </Box>
        </Group>
        <ActionIcon
          className="window-no-drag"
          size={28}
          radius={8}
          variant="subtle"
          aria-label={resolveDesktopUiBinaryValue(locale, '关闭', 'Close')}
          disabled={restoreRunning}
          onClick={() => {
            if (restoreCompleted) {
              void submit({
                action: 'restore',
                selectedInstanceIds: Array.from(selectedInstanceIds),
                completedInPrompt: true,
                successCount: restoreSnapshot?.successCount ?? 0,
                failedCount: restoreSnapshot?.failedCount ?? 0,
                skippedCount: restoreSnapshot?.skippedCount ?? 0,
                unconfirmedCount: restoreSnapshot?.unconfirmedCount ?? 0
              });
              return;
            }
            void submit({ action: 'later' });
          }}
        >
          <IconX size={16} stroke={1.9} />
        </ActionIcon>
      </Box>

      <Box className="platform-auto-restore-prompt-window__body window-no-drag">
        <Stack gap="sm" h="100%" mih={0}>
          <Text size="sm" c="dimmed">
            {resolveDesktopUiBinaryValue(locale, `检测到 ${accounts.length} 个已登录社交账号，默认已全部选择。`, `${accounts.length} signed-in social account(s) were found. All are selected by default.`)}
          </Text>
          {restoreStarted && restoreSnapshot ? (
            <Box className="platform-auto-restore-prompt-window__progress">
              <Group justify="space-between" gap="sm" wrap="nowrap">
                <Text size="xs" fw={800}>
                  {resolveDesktopUiBinaryValue(locale, '整体恢复进度', 'Overall progress')}
                </Text>
                <Text size="xs" c="dimmed">
                  {restoreProgress}%
                </Text>
              </Group>
              <Progress value={restoreProgress} radius="xl" size="sm" />
              <Text size="xs" c="dimmed">
                {resolveDesktopUiBinaryValue(
                  locale,
                  `已完成 ${restoreSnapshot.completedCount} / ${restoreSnapshot.totalCount}，成功 ${restoreSnapshot.successCount}，失败 ${restoreSnapshot.failedCount}，跳过 ${restoreSnapshot.skippedCount}`,
                  `${restoreSnapshot.completedCount} / ${restoreSnapshot.totalCount} done, ${restoreSnapshot.successCount} restored, ${restoreSnapshot.failedCount} failed, ${restoreSnapshot.skippedCount} skipped`
                )}
              </Text>
            </Box>
          ) : null}
          {restoreStartError ? (
            <Box className="platform-auto-restore-prompt-window__error">
              <Text size="xs">
                {resolveDesktopUiBinaryValue(locale, `恢复启动失败：${restoreStartError}`, `Restore failed to start: ${restoreStartError}`)}
              </Text>
            </Box>
          ) : null}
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
                        disabled={restoreStarted}
                        onChange={(event) => togglePlatformSelection(group, event.currentTarget.checked)}
                        aria-label={group.platformLabel}
                      />
                      <ActionIcon
                        size={24}
                        radius={6}
                        variant="subtle"
                        color="gray"
                        aria-label={expanded ? (resolveDesktopUiBinaryValue(locale, '收起', 'Collapse')) : (resolveDesktopUiBinaryValue(locale, '展开', 'Expand'))}
                        onClick={() => togglePlatform(group.platform)}
                      >
                        {expanded ? <IconChevronDown size={15} /> : <IconChevronRight size={15} />}
                      </ActionIcon>
                      <PlatformAutoRestoreLogo platform={group.platform} label={group.platformLabel} />
                      <Text className="platform-auto-restore-prompt-window__platform-title" size="sm" fw={850} truncate>
                        {group.platformLabel}
                      </Text>
                      <Text size="xs" c="dimmed" className="platform-auto-restore-prompt-window__platform-count">
                        {formatCountLabel(locale, groupSelectedCount, group.accounts.length)}
                      </Text>
                    </Group>
                    {expanded ? (
                      <Box className="platform-auto-restore-prompt-window__accounts">
                        {group.accounts.map((account) => {
                          const state = resolveAccountState(account);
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
                                disabled={restoreStarted}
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
                                    : state.status === 'ready'
                                      ? 'green'
                                      : state.status === 'creating' || state.status === 'loading' || state.status === 'checking'
                                        ? 'yellow'
                                        : state.status === 'unconfirmed'
                                          ? 'orange'
                                          : 'gray'
                                }
                                title={state.message}
                              >
                                {resolveStatusLabel(state.status, locale)}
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
              {resolveDesktopUiBinaryValue(locale, `已选择 ${selectedCount} 个账号`, `${selectedCount} account(s) selected`)}
            </Text>
            {restoreSnapshot ? (
              <Text size="xs" c="dimmed" ta="right">
                {resolveDesktopUiBinaryValue(
                  locale,
                  `已恢复 ${restoreSnapshot.successCount} 个，待确认 ${restoreSnapshot.unconfirmedCount} 个，失败 ${restoreSnapshot.failedCount} 个，跳过 ${restoreSnapshot.skippedCount} 个。`,
                  `${restoreSnapshot.successCount} restored, ${restoreSnapshot.unconfirmedCount} need checking, ${restoreSnapshot.failedCount} failed, ${restoreSnapshot.skippedCount} skipped.`
                )}
              </Text>
            ) : null}
          </Group>
          {shouldShowKeepAliveHint && suggestedCount ? (
            <Box className="platform-auto-restore-prompt-window__keepalive-hint">
              <Text size="xs">
                {performanceAssessmentAvailable
                  ? resolveDesktopUiBinaryValue(locale, '根据系统性能评估，为保障流畅体验，', 'Based on system performance, for a smoother experience,')
                  : resolveDesktopUiBinaryValue(locale, '为保障流畅体验，', 'For a smoother experience,')}
              </Text>
              <Text size="xs">
                {resolveDesktopUiBinaryValue(locale, `建议本次选择不要超过 ${suggestedCount} 个账号，当前已选择 ${selectedCount} 个。`, `we recommend selecting no more than ${suggestedCount} account(s); ${selectedCount} are currently selected.`)}
              </Text>
            </Box>
          ) : null}
          <Group justify="flex-end" gap="sm">
            {!restoreStarted ? (
              <Button
                className="platform-auto-restore-prompt-window__action platform-auto-restore-prompt-window__action--secondary"
                variant="default"
                disabled={Boolean(submittingAction)}
                onClick={() => void submit({ action: 'later' })}
              >
                {resolveDesktopUiBinaryValue(locale, '稍后', 'Later')}
              </Button>
            ) : null}
            <Button
              className="platform-auto-restore-prompt-window__action platform-auto-restore-prompt-window__action--primary"
              leftSection={restoreStarted ? undefined : <IconRefresh size={15} stroke={1.8} />}
              loading={!restoreStarted && submittingAction === 'restore'}
              disabled={restoreDisabled}
              onClick={() => {
                if (restoreCompleted) {
                  void submit({
                    action: 'restore',
                    selectedInstanceIds: Array.from(selectedInstanceIds),
                    completedInPrompt: true,
                    successCount: restoreSnapshot?.successCount ?? 0,
                    failedCount: restoreSnapshot?.failedCount ?? 0,
                    skippedCount: restoreSnapshot?.skippedCount ?? 0,
                    unconfirmedCount: restoreSnapshot?.unconfirmedCount ?? 0
                  });
                  return;
                }
                if (restoreStarted) {
                  void bridge.closePlatformAutoRestorePromptWindow?.();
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
