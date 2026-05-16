import { useEffect, useMemo, useState } from 'react';
import { Badge, Button, Divider, Group, Progress, Stack, Text } from '@mantine/core';
import { IconDownload, IconRefresh, IconShieldCheck, IconX } from '@tabler/icons-react';
import type { DesktopAppUpdateStateV1 } from '@kt4/contracts';
import {
  ThemedWindowShell,
  resolveWindowTheme,
  resolveWindowThemeFromLocation,
  type DesktopWindowTheme
} from './components/shared/window-appearance';

type Locale = 'zh-CN' | 'en-US';

interface AppUpdateBridgeApi {
  getAppUpdateState(): Promise<DesktopAppUpdateStateV1>;
  checkForAppUpdate(args?: { manual?: boolean }): Promise<DesktopAppUpdateStateV1>;
  downloadAppUpdate(): Promise<DesktopAppUpdateStateV1>;
  cancelAppUpdateDownload(): Promise<DesktopAppUpdateStateV1>;
  openDownloadedAppUpdate(): Promise<DesktopAppUpdateStateV1>;
  ignoreAppUpdateVersion(args?: { version?: string | null }): Promise<DesktopAppUpdateStateV1>;
  onAppUpdateStateChanged?(listener: (state: DesktopAppUpdateStateV1) => void): () => void;
  onAppUpdateThemeChanged?(listener: (payload: { theme: DesktopWindowTheme }) => void): () => void;
}

function resolveLocale(value: string | null): Locale {
  return value === 'en-US' ? 'en-US' : 'zh-CN';
}

function normalizeDesktopBridgeError(error: unknown) {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  return raw
    .replace(/^Error invoking remote method '[^']+':\s*/i, '')
    .replace(/^Error:\s*/i, '')
    .replace(/^TypeError:\s*/i, '')
    .trim() || 'request_failed';
}

function formatBytes(value?: number | null) {
  if (!value || !Number.isFinite(value) || value <= 0) {
    return '-';
  }
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = value;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }
  return `${size.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

function formatTime(value: string | null | undefined, locale: Locale) {
  if (!value) {
    return '-';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString(locale === 'zh-CN' ? 'zh-CN' : 'en-US');
}

function statusLabel(state: DesktopAppUpdateStateV1 | null, locale: Locale) {
  if (!state) {
    return locale === 'zh-CN' ? '读取中' : 'Loading';
  }
  const zh: Record<DesktopAppUpdateStateV1['status'], string> = {
    idle: '待检测',
    checking: '检测中',
    available: '发现新版本',
    not_available: '已是最新版本',
    downloading: '下载中',
    verifying: '校验中',
    ready_to_install: '可安装',
    failed: '检测失败'
  };
  const en: Record<DesktopAppUpdateStateV1['status'], string> = {
    idle: 'Idle',
    checking: 'Checking',
    available: 'Update available',
    not_available: 'Up to date',
    downloading: 'Downloading',
    verifying: 'Verifying',
    ready_to_install: 'Ready to install',
    failed: 'Failed'
  };
  return locale === 'zh-CN' ? zh[state.status] : en[state.status];
}

function statusTone(status: DesktopAppUpdateStateV1['status'] | undefined) {
  if (status === 'available' || status === 'ready_to_install') {
    return 'green';
  }
  if (status === 'failed') {
    return 'red';
  }
  if (status === 'downloading' || status === 'checking' || status === 'verifying') {
    return 'blue';
  }
  return 'gray';
}

export function AppUpdateWindowApp() {
  const params = new URLSearchParams(window.location.search);
  const locale = resolveLocale(params.get('locale'));
  const [theme, setTheme] = useState<DesktopWindowTheme>(() => resolveWindowThemeFromLocation());
  const [state, setState] = useState<DesktopAppUpdateStateV1 | null>(null);
  const [error, setError] = useState<string | null>(null);
  const bridge = (window as unknown as { kt4Desktop?: AppUpdateBridgeApi }).kt4Desktop;
  const busy = state?.status === 'checking' || state?.status === 'downloading' || state?.status === 'verifying';
  const packageInfo = state?.package ?? null;
  const progress = state?.progress?.percent ?? 0;
  const notes = useMemo(() => state?.releaseNotes?.filter((item) => item.trim()) ?? [], [state?.releaseNotes]);
  const isCurrentVersionNotes = state?.status === 'not_available';
  const showInstallReminder = state?.status === 'available' ||
    state?.status === 'downloading' ||
    state?.status === 'verifying' ||
    state?.status === 'ready_to_install';

  useEffect(() => {
    let mounted = true;
    bridge?.getAppUpdateState()
      .then((next) => {
        if (mounted) {
          setState(next);
        }
      })
      .catch((loadError) => {
        if (mounted) {
          setError(normalizeDesktopBridgeError(loadError));
        }
      });
    const unsubscribeState = bridge?.onAppUpdateStateChanged?.((next) => {
      setState(next);
      setError(null);
    });
    const unsubscribeTheme = bridge?.onAppUpdateThemeChanged?.((payload) => {
      setTheme(resolveWindowTheme(payload.theme));
    });
    return () => {
      mounted = false;
      unsubscribeState?.();
      unsubscribeTheme?.();
    };
  }, [bridge]);

  const runAction = async (action: () => Promise<DesktopAppUpdateStateV1>) => {
    setError(null);
    try {
      setState(await action());
    } catch (actionError) {
      setError(normalizeDesktopBridgeError(actionError));
    }
  };

  return (
    <ThemedWindowShell className="app-update-window-shell" kind="app-update" theme={theme}>
      <section className="app-update-window" role="dialog" aria-modal="true" aria-label={locale === 'zh-CN' ? '版本更新' : 'App Update'}>
        <header className="app-update-window__header window-drag-region">
          <div className="app-update-window__heading">
            <span className="app-update-window__icon" aria-hidden="true"><IconShieldCheck size={18} /></span>
            <div>
              <h1>{locale === 'zh-CN' ? '版本更新' : 'App Update'}</h1>
              <p>{locale === 'zh-CN' ? '手动检测、下载并打开安装器' : 'Check, download, and open the installer manually'}</p>
            </div>
          </div>
          <button type="button" className="app-update-window__close window-no-drag" onClick={() => window.close()} aria-label="Close">
            <IconX size={16} />
          </button>
        </header>

        <main className="app-update-window__body window-no-drag">
          <Stack gap="md">
            <Group justify="space-between" align="center" wrap="nowrap">
              <div>
                <Text size="sm" c="dimmed">{locale === 'zh-CN' ? '当前版本' : 'Current version'}</Text>
                <Text fw={800}>{state?.currentVersion ?? '-'}</Text>
              </div>
              {!isCurrentVersionNotes ? (
                <Badge color={statusTone(state?.status)} variant="light">
                  {statusLabel(state, locale)}
                </Badge>
              ) : null}
            </Group>

            {state?.latestVersion ? (
              <div className="app-update-window__release">
                <Group justify="space-between" align="flex-start" wrap="nowrap">
                  <div>
                    <Text size="sm" c="dimmed">
                      {isCurrentVersionNotes
                        ? (locale === 'zh-CN' ? '当前版本内容' : 'Current version notes')
                        : (locale === 'zh-CN' ? '新版本' : 'New version')}
                    </Text>
                    {!isCurrentVersionNotes ? (
                      <Text fw={900} size="xl">{state.latestVersion}</Text>
                    ) : null}
                  </div>
                  <div className="app-update-window__meta">
                    <Text size="sm">{formatTime(state.publishedAt, locale)}</Text>
                    {!isCurrentVersionNotes ? (
                      <>
                        <Text size="sm" c="dimmed">{packageInfo ? `${packageInfo.platform} / ${packageInfo.arch}` : '-'}</Text>
                        <Text size="sm" c="dimmed">{formatBytes(packageInfo?.size)}</Text>
                      </>
                    ) : null}
                  </div>
                </Group>
                {notes.length ? (
                  <ul className="app-update-window__notes">
                    {notes.map((note, index) => (
                      <li key={`${index}:${note}`}>{note}</li>
                    ))}
                  </ul>
                ) : (
                  <Text size="sm" c="dimmed">{locale === 'zh-CN' ? '暂无更新说明。' : 'No release notes.'}</Text>
                )}
              </div>
            ) : null}

            {state?.status === 'downloading' || state?.status === 'verifying' ? (
              <div className="app-update-window__progress">
                <Group justify="space-between" mb={6}>
                  <Text size="sm" fw={700}>{state.status === 'verifying' ? (locale === 'zh-CN' ? '正在校验' : 'Verifying') : (locale === 'zh-CN' ? '正在下载' : 'Downloading')}</Text>
                  <Text size="sm" c="dimmed">
                    {state.progress?.percent == null ? formatBytes(state.progress?.receivedBytes) : `${state.progress.percent.toFixed(1)}%`}
                  </Text>
                </Group>
                <Progress value={progress} animated={state.status === 'downloading'} radius="xl" />
              </div>
            ) : null}

            {state?.errorMessage || error ? (
              <Text size="sm" c="red">
                {error ?? state?.errorMessage}
              </Text>
            ) : null}

            <Divider />

            <Group justify="space-between" align="center" wrap="wrap">
              {showInstallReminder ? (
                <Text size="xs" c="dimmed">
                  {locale === 'zh-CN'
                    ? '安装前请保存当前工作。安装器由系统打开，不会静默安装。'
                    : 'Save your work first. The system installer opens manually.'}
                </Text>
              ) : (
                <span />
              )}
              <Group gap="xs">
                {state?.status === 'downloading' ? (
                  <Button variant="light" color="gray" onClick={() => void runAction(() => bridge!.cancelAppUpdateDownload())}>
                    {locale === 'zh-CN' ? '取消' : 'Cancel'}
                  </Button>
                ) : null}
                {state?.status === 'available' ? (
                  <Button variant="subtle" color="gray" disabled={busy} onClick={() => void runAction(() => bridge!.ignoreAppUpdateVersion({ version: state.latestVersion }))}>
                    {locale === 'zh-CN' ? '忽略本版本' : 'Ignore'}
                  </Button>
                ) : null}
                <Button
                  leftSection={<IconRefresh size={15} />}
                  variant="light"
                  loading={state?.status === 'checking'}
                  disabled={!bridge || state?.status === 'downloading' || state?.status === 'verifying'}
                  onClick={() => void runAction(() => bridge!.checkForAppUpdate({ manual: true }))}
                >
                  {isCurrentVersionNotes
                    ? (locale === 'zh-CN' ? '已是最新 · 重新检测' : 'Up to date · Check again')
                    : (locale === 'zh-CN' ? '重新检测' : 'Check again')}
                </Button>
                {state?.status === 'available' ? (
                  <Button
                    leftSection={<IconDownload size={15} />}
                    disabled={!bridge}
                    onClick={() => void runAction(() => bridge!.downloadAppUpdate())}
                  >
                    {locale === 'zh-CN' ? '下载更新' : 'Download'}
                  </Button>
                ) : null}
                {state?.status === 'ready_to_install' ? (
                  <Button disabled={!bridge} onClick={() => void runAction(() => bridge!.openDownloadedAppUpdate())}>
                    {locale === 'zh-CN' ? '打开安装器' : 'Open installer'}
                  </Button>
                ) : null}
              </Group>
            </Group>
          </Stack>
        </main>
      </section>
    </ThemedWindowShell>
  );
}
