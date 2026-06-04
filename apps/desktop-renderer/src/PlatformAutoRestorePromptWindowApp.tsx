import { useEffect, useState } from 'react';
import { ActionIcon, Badge, Box, Button, Group, ScrollArea, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { IconRefresh, IconUsers, IconX } from '@tabler/icons-react';
import {
  ThemedWindowShell,
  resolveWindowThemeFromLocation,
  type DesktopWindowTheme
} from './components/shared/window-appearance';

type Locale = 'zh-CN' | string;
type PlatformAutoRestorePromptAction = 'restore' | 'later' | 'closed';

interface PlatformAutoRestorePromptAccountPayload {
  platform: string;
  platformLabel: string;
  instanceId: string;
  title: string;
  subtitle?: string | null;
}

interface PlatformAutoRestorePromptWindowPayload {
  locale: Locale;
  theme?: DesktopWindowTheme;
  accounts: PlatformAutoRestorePromptAccountPayload[];
  nonce?: number;
}

interface PlatformAutoRestorePromptWindowBridge {
  getPlatformAutoRestorePromptWindowPayload(): Promise<PlatformAutoRestorePromptWindowPayload | null>;
  submitPlatformAutoRestorePromptWindow(args: { action: PlatformAutoRestorePromptAction }): Promise<void>;
  closePlatformAutoRestorePromptWindow(): Promise<void>;
  onPlatformAutoRestorePromptWindowThemeChanged(listener: (payload: { theme: DesktopWindowTheme }) => void): () => void;
}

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

export function PlatformAutoRestorePromptWindowApp() {
  const bridge = getPlatformAutoRestorePromptWindowBridge();
  const [theme, setTheme] = useState<DesktopWindowTheme>(() => resolveWindowThemeFromLocation());
  const [locale, setLocale] = useState<Locale>(() => resolveLocaleFromLocation());
  const [payload, setPayload] = useState<PlatformAutoRestorePromptWindowPayload | null>(null);
  const [submittingAction, setSubmittingAction] = useState<PlatformAutoRestorePromptAction | null>(null);
  const accounts = Array.isArray(payload?.accounts) ? payload.accounts : [];
  const isZh = isChineseLocale(locale);

  useEffect(() => {
    let active = true;
    async function loadPayload() {
      const initialPayload = await bridge.getPlatformAutoRestorePromptWindowPayload?.();
      if (!active || !initialPayload) {
        return;
      }
      setPayload(initialPayload);
      setLocale(initialPayload.locale || 'zh-CN');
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

  async function submit(action: PlatformAutoRestorePromptAction) {
    setSubmittingAction(action);
    try {
      await bridge.submitPlatformAutoRestorePromptWindow?.({ action });
    } finally {
      setSubmittingAction(null);
    }
  }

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
              {isZh ? '启动前确认是否恢复已登录账号' : 'Confirm account restore before workspace opens'}
            </Text>
          </Box>
        </Group>
        <ActionIcon
          className="window-no-drag"
          size={28}
          radius={8}
          variant="subtle"
          aria-label={isZh ? '关闭' : 'Close'}
          onClick={() => void submit('later')}
        >
          <IconX size={16} stroke={1.9} />
        </ActionIcon>
      </Box>

      <Box className="platform-auto-restore-prompt-window__body window-no-drag">
        <Stack gap="sm">
          <Text size="sm" c="dimmed">
            {isZh
              ? `检测到 ${accounts.length} 个已登录社交账号，是否自动恢复并保持在线？`
              : `${accounts.length} signed-in social account(s) were found. Restore them now?`}
          </Text>
          <ScrollArea className="platform-auto-restore-prompt-window__list kt4-themed-scrollbar">
            <Stack gap={6}>
              {accounts.slice(0, 8).map((account) => (
                <Group
                  key={`${account.platform}:${account.instanceId}`}
                  className="platform-auto-restore-prompt-window__account"
                  justify="space-between"
                  gap="sm"
                  wrap="nowrap"
                >
                  <Group gap="xs" wrap="nowrap" miw={0}>
                    <Badge size="xs" variant="light">
                      {account.platformLabel || account.platform}
                    </Badge>
                    <Text size="sm" truncate>
                      {account.title || account.instanceId}
                    </Text>
                  </Group>
                  <Text size="xs" c="dimmed" truncate>
                    {account.subtitle || account.instanceId}
                  </Text>
                </Group>
              ))}
              {accounts.length > 8 ? (
                <Text size="xs" c="dimmed">
                  {isZh
                    ? `另有 ${accounts.length - 8} 个账号将一起恢复。`
                    : `${accounts.length - 8} more account(s) will also be restored.`}
                </Text>
              ) : null}
            </Stack>
          </ScrollArea>
        </Stack>
      </Box>

      <Group className="platform-auto-restore-prompt-window__footer window-no-drag" justify="flex-end" gap="sm">
        <Button
          variant="default"
          disabled={Boolean(submittingAction)}
          onClick={() => void submit('later')}
        >
          {isZh ? '稍后' : 'Later'}
        </Button>
        <Button
          leftSection={<IconRefresh size={15} stroke={1.8} />}
          loading={submittingAction === 'restore'}
          onClick={() => void submit('restore')}
        >
          {isZh ? '立即恢复' : 'Restore'}
        </Button>
      </Group>
    </ThemedWindowShell>
  );
}
