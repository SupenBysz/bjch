import { useEffect, useMemo, useState } from 'react';
import { Box, Button, Group, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { IconAlertTriangle, IconLogout, IconTrash, IconX } from '@tabler/icons-react';
import { normalizeDesktopUiLocale, type DesktopUiLocale } from './i18n/locales';
import {
  ThemedWindowShell,
  resolveWindowThemeFromLocation,
  type DesktopWindowTheme
} from './components/shared/window-appearance';
import { useRemoteDesktopLanguageMessages } from './i18n/remote-messages';
import { t } from './i18n/t';

type DesktopConfirmWindowKind = 'logout-and-quit' | 'quit-client' | 'delete-platform-instance';
type DesktopConfirmWindowTone = 'danger' | 'default';

interface DesktopConfirmWindowPayload {
  kind: DesktopConfirmWindowKind;
  locale: DesktopUiLocale;
  theme?: DesktopWindowTheme;
  tone: DesktopConfirmWindowTone;
  nonce?: number;
}

interface DesktopConfirmWindowResult {
  confirmed: boolean;
  action?: 'confirm' | 'cancel' | 'closed';
}

interface DesktopConfirmWindowBridge {
  getDesktopConfirmWindowPayload(): Promise<DesktopConfirmWindowPayload | null>;
  submitDesktopConfirmWindow(args: DesktopConfirmWindowResult): Promise<void>;
  closeDesktopConfirmWindow(): Promise<void>;
  getUiLanguageMessages?(args: { locale: DesktopUiLocale }): Promise<{ locale: DesktopUiLocale; messages?: Record<string, string> }>;
  onDesktopConfirmWindowThemeChanged?(listener: (payload: { theme: DesktopWindowTheme }) => void): () => void;
}

function getDesktopConfirmWindowBridge(): Partial<DesktopConfirmWindowBridge> {
  return (window as Window & { kt4Desktop?: Partial<DesktopConfirmWindowBridge> }).kt4Desktop ?? {};
}

function resolveLocale(value: string | null | undefined): DesktopUiLocale {
  return normalizeDesktopUiLocale(value) ?? 'zh-CN';
}

function normalizeDesktopBridgeError(error: unknown) {
  return (error instanceof Error ? error.message : String(error ?? ''))
    .replace(/^Error invoking remote method '[^']+':\s*/i, '')
    .replace(/^Error:\s*/i, '')
    .replace(/^TypeError:\s*/i, '')
    .trim() || 'request_failed';
}

function normalizeDesktopConfirmWindowKind(value: unknown): DesktopConfirmWindowKind {
  if (value === 'quit-client' || value === 'delete-platform-instance') {
    return value;
  }
  return 'logout-and-quit';
}

function resolveDesktopConfirmTextKeys(kind: DesktopConfirmWindowKind) {
  switch (kind) {
    case 'quit-client':
      return {
        title: 'desktopConfirm.quitClient.title',
        message: 'desktopConfirm.quitClient.message',
        confirm: 'desktopConfirm.quitClient.confirm'
      } as const;
    case 'delete-platform-instance':
      return {
        title: 'desktopConfirm.deletePlatformInstance.title',
        message: 'desktopConfirm.deletePlatformInstance.message',
        confirm: 'desktopConfirm.deletePlatformInstance.confirm'
      } as const;
    case 'logout-and-quit':
    default:
      return {
        title: 'desktopConfirm.logoutAndQuit.title',
        message: 'desktopConfirm.logoutAndQuit.message',
        confirm: 'desktopConfirm.logoutAndQuit.confirm'
      } as const;
  }
}

export function DesktopConfirmWindowApp() {
  const params = new URLSearchParams(window.location.search);
  const bridge = useMemo(() => getDesktopConfirmWindowBridge(), []);
  const [theme, setTheme] = useState<DesktopWindowTheme>(() => resolveWindowThemeFromLocation());
  const [payload, setPayload] = useState<DesktopConfirmWindowPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [submittingAction, setSubmittingAction] = useState<'confirm' | 'cancel' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const locale = resolveLocale(payload?.locale ?? params.get('locale'));

  useRemoteDesktopLanguageMessages(bridge, locale);

  useEffect(() => {
    let cancelled = false;

    async function loadPayload() {
      try {
        const nextPayload = await bridge.getDesktopConfirmWindowPayload?.();
        if (!cancelled) {
          setPayload(nextPayload ?? null);
          if (nextPayload?.theme) {
            setTheme(nextPayload.theme);
          }
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(normalizeDesktopBridgeError(loadError));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadPayload();
    const offTheme = bridge.onDesktopConfirmWindowThemeChanged?.((event) => {
      setTheme(event.theme);
      setPayload((current) => current ? { ...current, theme: event.theme } : current);
    });

    return () => {
      cancelled = true;
      offTheme?.();
    };
  }, [bridge]);

  const kind = normalizeDesktopConfirmWindowKind(payload?.kind);
  const textKeys = resolveDesktopConfirmTextKeys(kind);
  const title = t(locale, textKeys.title);
  const message = t(locale, textKeys.message);
  const confirmText = t(locale, textKeys.confirm);
  const tone = payload?.tone === 'default' ? 'default' : 'danger';
  const icon = useMemo(() => (
    kind === 'logout-and-quit'
      ? <IconLogout size={20} stroke={1.9} />
      : kind === 'delete-platform-instance'
        ? <IconTrash size={20} stroke={1.9} />
        : <IconAlertTriangle size={20} stroke={1.9} />
  ), [kind]);

  async function submit(confirmed: boolean) {
    if (submittingAction || !bridge.submitDesktopConfirmWindow) {
      return;
    }

    const action = confirmed ? 'confirm' : 'cancel';
    setSubmittingAction(action);
    setError(null);
    try {
      await bridge.submitDesktopConfirmWindow({
        confirmed,
        action
      });
    } catch (submitError) {
      setSubmittingAction(null);
      setError(normalizeDesktopBridgeError(submitError));
    }
  }

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submittingAction) {
        event.preventDefault();
        void submit(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  return (
    <ThemedWindowShell className="desktop-confirm-window-shell" kind="desktop-confirm" theme={theme}>
      <section className="desktop-confirm-window" role="dialog" aria-modal="true" aria-label={title}>
        <header className="desktop-confirm-window__header window-drag-region">
          <Group gap="sm" wrap="nowrap" miw={0}>
            <ThemeIcon
              className="desktop-confirm-window__icon"
              data-tone={tone}
              size={38}
              radius={12}
              variant="light"
              color={tone === 'danger' ? 'red' : 'blue'}
            >
              {icon}
            </ThemeIcon>
            <Box miw={0}>
              <Title order={4}>{title}</Title>
              <Text size="xs" c="dimmed" truncate>
                {t(locale, 'desktopConfirm.subtitle')}
              </Text>
            </Box>
          </Group>
          <button
            type="button"
            className="desktop-confirm-window__close window-no-drag"
            disabled={Boolean(submittingAction)}
            aria-label={t(locale, 'common.close')}
            onClick={() => void submit(false)}
          >
            <IconX size={16} stroke={1.9} />
          </button>
        </header>

        <main className="desktop-confirm-window__body window-no-drag">
          <Stack gap="xs">
            <Text size="sm" className="desktop-confirm-window__message">
              {loading ? t(locale, 'desktopConfirm.loading') : message}
            </Text>
            {error ? (
              <Text size="xs" c="red" className="desktop-confirm-window__error">
                {error}
              </Text>
            ) : null}
          </Stack>
        </main>

        <footer className="desktop-confirm-window__footer window-no-drag">
          <Group justify="flex-end" gap="sm" wrap="nowrap">
            <Button
              variant="default"
              disabled={loading || Boolean(submittingAction)}
              onClick={() => void submit(false)}
            >
              {t(locale, 'common.cancel')}
            </Button>
            <Button
              color={tone === 'danger' ? 'red' : 'blue'}
              loading={submittingAction === 'confirm'}
              disabled={loading || submittingAction === 'cancel'}
              onClick={() => void submit(true)}
            >
              {confirmText}
            </Button>
          </Group>
        </footer>
      </section>
    </ThemedWindowShell>
  );
}
