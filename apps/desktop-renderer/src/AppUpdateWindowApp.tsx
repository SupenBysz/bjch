import { normalizeDesktopUiLocale, resolveDateTimeLocale } from './i18n/locales';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ActionIcon, Badge, Button, Group, Progress, Stack, Switch, Text, Tooltip } from '@mantine/core';
import { IconCheck, IconCopy, IconDownload, IconRefresh, IconShieldCheck, IconX } from '@tabler/icons-react';
import type { DesktopAppUpdatePackageV1, DesktopAppUpdateStateV1 } from '@kt4/contracts';
import {
  ThemedWindowShell,
  resolveWindowTheme,
  resolveWindowThemeFromLocation,
  type DesktopWindowTheme
} from './components/shared/window-appearance';
import { useRemoteDesktopLanguageMessages } from './i18n/remote-messages';
import { t } from './i18n/t';

type Locale = import('./i18n/locales').DesktopUiLocale;

interface AppUpdateBridgeApi {
  getAppUpdateState(): Promise<DesktopAppUpdateStateV1>;
  checkForAppUpdate(args?: { manual?: boolean }): Promise<DesktopAppUpdateStateV1>;
  setBetaAppUpdateEnabled(args: { enabled: boolean }): Promise<DesktopAppUpdateStateV1>;
  loadMoreAppUpdateHistory?(): Promise<DesktopAppUpdateStateV1>;
  downloadAppUpdate(): Promise<DesktopAppUpdateStateV1>;
  openAppUpdatePackageDownload(args: { package: DesktopAppUpdatePackageV1 }): Promise<void>;
  cancelAppUpdateDownload(): Promise<DesktopAppUpdateStateV1>;
  openDownloadedAppUpdate(): Promise<DesktopAppUpdateStateV1>;
  ignoreAppUpdateVersion(args?: { version?: string | null }): Promise<DesktopAppUpdateStateV1>;
  getUiLanguageMessages?(args: { locale: Locale }): Promise<{ locale: Locale; messages?: Record<string, string> }>;
  onAppUpdateStateChanged?(listener: (state: DesktopAppUpdateStateV1) => void): () => void;
  onAppUpdateThemeChanged?(listener: (payload: { theme: DesktopWindowTheme }) => void): () => void;
}

function resolveLocale(value: string | null): Locale {
  return normalizeDesktopUiLocale(value) ?? 'zh-CN';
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
  return date.toLocaleString(resolveDateTimeLocale(locale));
}

function selectMatchingHistoryPackage(
  packages: DesktopAppUpdatePackageV1[] | undefined,
  state: DesktopAppUpdateStateV1 | null
) {
  if (!packages?.length || !state?.platform || !state?.arch) {
    return null;
  }
  return packages.find((item) => item.platform === state.platform && item.arch === state.arch) ?? null;
}

function resolvePreferredPackageDownloadUrl(packageInfo: DesktopAppUpdatePackageV1 | null | undefined) {
  if (!packageInfo) {
    return '';
  }
  const sources = Array.isArray(packageInfo.downloadSources) ? packageInfo.downloadSources : [];
  const acceleratedSources = sources.filter((source) => source.role === 'accelerated' && source.url?.startsWith('https://'));
  const githubSource = acceleratedSources.find((source) => source.type === 'github' && isStableGitHubReleaseAssetUrl(source.url));
  return githubSource?.url ||
    (isStableGitHubReleaseAssetUrl(packageInfo.downloadUrl) ? packageInfo.downloadUrl : '') ||
    acceleratedSources[0]?.url ||
    sources.find((source) => source.role === 'fallback' && source.url?.startsWith('https://'))?.url ||
    packageInfo.downloadUrl?.trim() ||
    '';
}

function isStableGitHubReleaseAssetUrl(value: string | null | undefined) {
  if (!value) {
    return false;
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'github.com') {
      return false;
    }
    return /^\/SupenBysz\/bjch\/releases\/download\/v(?!v)[^/]+\/bjch-[^/]+-(darwin|win)-(x64|arm64)\.(pkg|msi|kt4patch)$/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

function clampProgressPercent(value: number | null | undefined) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }
  return Math.min(100, Math.max(0, value));
}

function formatProgressPercent(value: number) {
  return `${Math.round(value)}%`;
}

function isDownloadRetryable(errorCode: DesktopAppUpdateStateV1['errorCode']) {
  return errorCode === 'download_failed' ||
    errorCode === 'download_cancelled' ||
    errorCode === 'checksum_failed';
}

function isSafeMarkdownUrl(value: string) {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function renderInlineMarkdown(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenPattern = /(`[^`]+`|\*\*[^*]+\*\*|~~[^~]+~~|\[[^\]]+\]\([^)]+\)|\*[^*]+\*)/g;
  let cursor = 0;
  let tokenIndex = 0;

  for (const match of text.matchAll(tokenPattern)) {
    const token = match[0];
    const index = match.index ?? 0;
    if (index > cursor) {
      nodes.push(text.slice(cursor, index));
    }
    const key = `${keyPrefix}:inline:${tokenIndex}`;
    tokenIndex += 1;

    if (token.startsWith('`')) {
      nodes.push(<code key={key}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith('**')) {
      nodes.push(<strong key={key}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('~~')) {
      nodes.push(<del key={key}>{token.slice(2, -2)}</del>);
    } else if (token.startsWith('*')) {
      nodes.push(<em key={key}>{token.slice(1, -1)}</em>);
    } else {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      const label = linkMatch?.[1] ?? token;
      const href = linkMatch?.[2]?.trim() ?? '';
      nodes.push(isSafeMarkdownUrl(href)
        ? <a key={key} href={href} target="_blank" rel="noreferrer">{label}</a>
        : label);
    }
    cursor = index + token.length;
  }

  if (cursor < text.length) {
    nodes.push(text.slice(cursor));
  }
  return nodes;
}

function renderInlineMarkdownWithBreaks(text: string, keyPrefix: string): ReactNode[] {
  return text.split('\n').flatMap((line, index) => {
    const rendered = renderInlineMarkdown(line, `${keyPrefix}:line:${index}`);
    return index === 0 ? rendered : [<br key={`${keyPrefix}:br:${index}`} />, ...rendered];
  });
}

function renderMarkdownBlocks(markdown: string) {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let paragraph: string[] = [];
  let quote: string[] = [];
  let listType: 'ul' | 'ol' | null = null;
  let listItems: string[] = [];
  let codeLines: string[] | null = null;

  const flushParagraph = () => {
    if (!paragraph.length) {
      return;
    }
    const key = `p:${blocks.length}`;
    blocks.push(<p key={key}>{renderInlineMarkdownWithBreaks(paragraph.join('\n'), key)}</p>);
    paragraph = [];
  };
  const flushQuote = () => {
    if (!quote.length) {
      return;
    }
    const key = `quote:${blocks.length}`;
    blocks.push(<blockquote key={key}>{renderInlineMarkdownWithBreaks(quote.join('\n'), key)}</blockquote>);
    quote = [];
  };
  const flushList = () => {
    if (!listType || !listItems.length) {
      return;
    }
    const key = `list:${blocks.length}`;
    const children = listItems.map((item, index) => (
      <li key={`${key}:${index}`}>{renderInlineMarkdown(item, `${key}:${index}`)}</li>
    ));
    blocks.push(listType === 'ol' ? <ol key={key}>{children}</ol> : <ul key={key}>{children}</ul>);
    listType = null;
    listItems = [];
  };
  const flushCode = () => {
    if (!codeLines) {
      return;
    }
    blocks.push(
      <pre key={`code:${blocks.length}`}>
        <code>{codeLines.join('\n')}</code>
      </pre>
    );
    codeLines = null;
  };
  const flushAll = () => {
    flushParagraph();
    flushQuote();
    flushList();
    flushCode();
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (codeLines) {
      if (trimmed.startsWith('```')) {
        flushCode();
      } else {
        codeLines.push(line);
      }
      continue;
    }
    if (trimmed.startsWith('```')) {
      flushParagraph();
      flushQuote();
      flushList();
      codeLines = [];
      continue;
    }
    if (!trimmed) {
      flushAll();
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      flushAll();
      const level = headingMatch[1].length;
      const key = `h:${blocks.length}`;
      const content = renderInlineMarkdown(headingMatch[2], key);
      blocks.push(level === 1 ? <h3 key={key}>{content}</h3> : level === 2 ? <h4 key={key}>{content}</h4> : <h5 key={key}>{content}</h5>);
      continue;
    }

    const unorderedMatch = line.match(/^\s*[-*]\s+(.+)$/);
    const orderedMatch = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (unorderedMatch || orderedMatch) {
      flushParagraph();
      flushQuote();
      const nextListType = orderedMatch ? 'ol' : 'ul';
      if (listType && listType !== nextListType) {
        flushList();
      }
      listType = nextListType;
      listItems.push((orderedMatch?.[1] ?? unorderedMatch?.[1] ?? '').trim());
      continue;
    }

    const quoteMatch = line.match(/^\s*>\s?(.*)$/);
    if (quoteMatch) {
      flushParagraph();
      flushList();
      quote.push(quoteMatch[1]);
      continue;
    }

    flushQuote();
    flushList();
    paragraph.push(line.trimEnd());
  }

  flushAll();
  return blocks;
}

function MarkdownReleaseNotes({
  markdown,
  fallbackNotes,
  fallbackClassName,
  compact = false
}: {
  markdown?: string | null;
  fallbackNotes: string[];
  fallbackClassName: string;
  compact?: boolean;
}) {
  const normalizedMarkdown = markdown?.trim() ?? '';
  if (normalizedMarkdown) {
    return (
      <div className={`app-update-window__markdown ${fallbackClassName}`} data-compact={compact ? 'true' : 'false'}>
        {renderMarkdownBlocks(normalizedMarkdown)}
      </div>
    );
  }
  if (!fallbackNotes.length) {
    return null;
  }
  return (
    <ul className={fallbackClassName}>
      {fallbackNotes.map((note, index) => (
        <li key={`${index}:${note}`}>{note}</li>
      ))}
    </ul>
  );
}

export function AppUpdateWindowApp() {
  const params = new URLSearchParams(window.location.search);
  const locale = resolveLocale(params.get('locale'));
  const [theme, setTheme] = useState<DesktopWindowTheme>(() => resolveWindowThemeFromLocation());
  const [state, setState] = useState<DesktopAppUpdateStateV1 | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [historyPageLoading, setHistoryPageLoading] = useState(false);
  const [openingHistoryDownloadVersion, setOpeningHistoryDownloadVersion] = useState<string | null>(null);
  const [copiedDownloadKey, setCopiedDownloadKey] = useState<string | null>(null);
  const [betaPreferenceSaving, setBetaPreferenceSaving] = useState(false);
  const [installStarting, setInstallStarting] = useState(false);
  const bodyRef = useRef<HTMLElement | null>(null);
  const bridge = (window as unknown as { kt4Desktop?: AppUpdateBridgeApi }).kt4Desktop;
  useRemoteDesktopLanguageMessages(bridge, locale);
  const busy = state?.status === 'checking' || state?.status === 'downloading' || state?.status === 'verifying';
  const packageInfo = state?.package ?? null;
  const progressPercent = clampProgressPercent(state?.progress?.percent);
  const notes = useMemo(() => state?.releaseNotes?.filter((item) => item.trim()) ?? [], [state?.releaseNotes]);
  const releaseNotesMarkdown = state?.releaseNotesFormat === 'markdown'
    ? state.releaseNotesMarkdown?.trim() ?? ''
    : '';
  const historyItems = useMemo(() => {
    const latestVersion = state?.latestVersion?.trim() ?? null;
    const seen = new Set<string>();
    return (state?.updateHistory ?? [])
      .filter((item) => item.version.trim() && item.version !== latestVersion)
      .filter((item) => {
        const key = item.version.toLowerCase();
        if (seen.has(key)) {
          return false;
        }
        seen.add(key);
        return true;
      });
  }, [state?.latestVersion, state?.updateHistory]);
  const visibleHistoryItems = historyItems;
  const hasMoreHistory = Boolean(state?.updateHistoryHasMore);
  const isHistoryLoading = !state ||
    (!state.updateHistoryLoadedAt &&
      !state.updateHistoryErrorMessage &&
      state.status !== 'failed' &&
      (state.status === 'checking' || !state.checkedAt));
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

  const handleHistoryScroll = useCallback(() => {
    const body = bodyRef.current;
    if (!body || !hasMoreHistory || historyPageLoading || !bridge?.loadMoreAppUpdateHistory) {
      return;
    }
    if (body.scrollTop + body.clientHeight >= body.scrollHeight - 24) {
      setHistoryPageLoading(true);
      bridge.loadMoreAppUpdateHistory()
        .then((next) => {
          setState(next);
          setError(null);
        })
        .catch((loadError) => {
          setError(normalizeDesktopBridgeError(loadError));
        })
        .finally(() => {
          setHistoryPageLoading(false);
        });
    }
  }, [bridge, hasMoreHistory, historyPageLoading]);

  const runAction = async (action: () => Promise<DesktopAppUpdateStateV1>) => {
    setError(null);
    try {
      setState(await action());
    } catch (actionError) {
      setError(normalizeDesktopBridgeError(actionError));
    }
  };

  const openHistoryPackageDownload = async (version: string, packageInfo: DesktopAppUpdatePackageV1) => {
    if (!bridge?.openAppUpdatePackageDownload) {
      setError('preload bridge unavailable');
      return;
    }
    setError(null);
    setOpeningHistoryDownloadVersion(version);
    try {
      await bridge.openAppUpdatePackageDownload({ package: packageInfo });
    } catch (downloadError) {
      setError(normalizeDesktopBridgeError(downloadError));
    } finally {
      setOpeningHistoryDownloadVersion(null);
    }
  };

  const showHistoryPackageDownloadUnavailable = () => {
    setError(t(locale, 'appUpdate.historyDownloadUnavailable'));
  };

  const copyPackageDownloadLink = async (key: string, packageInfo: DesktopAppUpdatePackageV1 | null | undefined) => {
    const downloadUrl = resolvePreferredPackageDownloadUrl(packageInfo);
    if (!downloadUrl) {
      showHistoryPackageDownloadUnavailable();
      return;
    }
    if (!navigator.clipboard?.writeText) {
      setError(t(locale, 'appUpdate.copyDownloadLinkFailed'));
      return;
    }
    try {
      await navigator.clipboard.writeText(downloadUrl);
      setCopiedDownloadKey(key);
      window.setTimeout(() => {
        setCopiedDownloadKey((current) => (current === key ? null : current));
      }, 1800);
      setError(null);
    } catch {
      setError(t(locale, 'appUpdate.copyDownloadLinkFailed'));
    }
  };

  const updateBetaPreference = async (enabled: boolean) => {
    if (!bridge?.setBetaAppUpdateEnabled) {
      setError('preload bridge unavailable');
      return;
    }
    setError(null);
    setBetaPreferenceSaving(true);
    try {
      setState(await bridge.setBetaAppUpdateEnabled({ enabled }));
    } catch (preferenceError) {
      setError(normalizeDesktopBridgeError(preferenceError));
    } finally {
      setBetaPreferenceSaving(false);
    }
  };

  const restartAndInstall = async () => {
    if (!bridge?.openDownloadedAppUpdate || installStarting) {
      return;
    }
    setError(null);
    setInstallStarting(true);
    try {
      setState(await bridge.openDownloadedAppUpdate());
    } catch (installError) {
      setError(normalizeDesktopBridgeError(installError));
    } finally {
      setInstallStarting(false);
    }
  };

  const retryFailedUpdate = async () => {
    if (!bridge || !state) {
      throw new Error('preload bridge unavailable');
    }
    if (isDownloadRetryable(state.errorCode) && state.package) {
      return bridge.downloadAppUpdate();
    }
    if (state.errorCode === 'open_installer_failed') {
      return bridge.openDownloadedAppUpdate();
    }
    return bridge.checkForAppUpdate({ manual: true });
  };

  const primaryActionLabel = (() => {
    switch (state?.status) {
      case 'checking':
        return `${t(locale, 'appUpdate.status.checking')}...`;
      case 'downloading':
        return progressPercent == null
          ? `${t(locale, 'appUpdate.status.downloading')}...`
          : `${t(locale, 'appUpdate.status.downloading')} ${formatProgressPercent(progressPercent)}`;
      case 'verifying':
        return `${t(locale, 'appUpdate.status.verifying')}...`;
      case 'available':
        return t(locale, 'appUpdate.download');
      case 'ready_to_install':
        return t(locale, 'appUpdate.openInstaller');
      case 'failed':
        return `${t(locale, 'appUpdate.status.failed')} · ${t(locale, 'common.retry')}`;
      case 'not_available':
        return t(locale, 'appUpdate.upToDateCheckAgain');
      default:
        return t(locale, 'appUpdate.checkAgain');
    }
  })();

  const primaryActionIcon = (() => {
    switch (state?.status) {
      case 'available':
      case 'downloading':
        return <IconDownload size={15} />;
      case 'ready_to_install':
        return null;
      default:
        return <IconRefresh size={15} />;
    }
  })();

  const primaryActionDisabled = !bridge ||
    installStarting ||
    state?.status === 'checking' ||
    state?.status === 'downloading' ||
    state?.status === 'verifying';
  const primaryActionIndeterminate = state?.status === 'checking' ||
    state?.status === 'verifying' ||
    (state?.status === 'downloading' && progressPercent == null);
  const primaryActionClassName = [
    'app-update-window__primary-action',
    state?.status === 'downloading' ? 'app-update-window__primary-action--progress' : '',
    primaryActionIndeterminate ? 'app-update-window__primary-action--indeterminate' : '',
    state?.status === 'failed' ? 'app-update-window__primary-action--failed' : ''
  ].filter(Boolean).join(' ');
  const primaryActionStyle = {
    '--app-update-action-progress': `${state?.status === 'downloading' && progressPercent != null ? progressPercent : 0}%`
  } as CSSProperties;
  const runPrimaryAction = () => {
    if (!bridge || primaryActionDisabled) {
      return;
    }
    if (state?.status === 'available') {
      void runAction(() => bridge.downloadAppUpdate());
      return;
    }
    if (state?.status === 'ready_to_install') {
      void restartAndInstall();
      return;
    }
    if (state?.status === 'failed') {
      void runAction(retryFailedUpdate);
      return;
    }
    void runAction(() => bridge.checkForAppUpdate({ manual: true }));
  };

  const actions = (
    <Group gap="xs" justify="flex-end" wrap="wrap" className="app-update-window__actions">
      {state?.status === 'downloading' ? (
        <Button variant="light" color="gray" onClick={() => void runAction(() => bridge!.cancelAppUpdateDownload())}>
          {t(locale, 'common.cancel')}
        </Button>
      ) : null}
      {state?.status === 'available' ? (
        <Button
          variant="subtle"
          color="gray"
          disabled={busy}
          onClick={() => void runAction(() => bridge!.ignoreAppUpdateVersion({ version: state.latestVersion }))}
        >
          {t(locale, 'appUpdate.ignore')}
        </Button>
      ) : null}
      <Button
        leftSection={primaryActionIcon}
        variant={state?.status === 'failed' ? 'light' : 'filled'}
        className={primaryActionClassName}
        style={primaryActionStyle}
        disabled={primaryActionDisabled}
        onClick={runPrimaryAction}
      >
        <span className="app-update-window__primary-action-label">{primaryActionLabel}</span>
      </Button>
    </Group>
  );

  return (
    <ThemedWindowShell className="app-update-window-shell" kind="app-update" theme={theme}>
      <section className="app-update-window" role="dialog" aria-modal="true" aria-label={t(locale, 'appUpdate.title')}>
        <header className="app-update-window__header window-drag-region">
          <div className="app-update-window__heading">
            <span className="app-update-window__icon" aria-hidden="true"><IconShieldCheck size={18} /></span>
            <div>
              <h1>{t(locale, 'appUpdate.title')}</h1>
              <p>{t(locale, 'appUpdate.subtitle')}</p>
            </div>
          </div>
          <button type="button" className="app-update-window__close window-no-drag" onClick={() => window.close()} aria-label={t(locale, 'common.close')}>
            <IconX size={16} />
          </button>
        </header>

        <main ref={bodyRef} className="app-update-window__body window-no-drag" onScroll={handleHistoryScroll}>
          <Stack gap="md">
            <Group justify="space-between" align="center" wrap="wrap" className="app-update-window__summary-row">
              <div>
                <Text size="sm" c="dimmed">{t(locale, 'appUpdate.currentVersion')}</Text>
                <Text fw={800}>{state?.currentVersion ?? '-'}</Text>
              </div>
              {actions}
            </Group>

            <Group justify="space-between" align="flex-start" wrap="nowrap" className="app-update-window__beta-row">
              <div>
                <Text size="sm" fw={800}>{t(locale, 'appUpdate.betaToggle')}</Text>
                <Text size="xs" c="dimmed">{t(locale, 'appUpdate.betaToggleDescription')}</Text>
              </div>
              <Switch
                size="sm"
                checked={Boolean(state?.betaUpdatesEnabled)}
                disabled={!bridge || betaPreferenceSaving || busy}
                onChange={(event) => void updateBetaPreference(event.currentTarget.checked)}
                aria-label={t(locale, 'appUpdate.betaToggle')}
              />
            </Group>

            {state?.latestVersion ? (
              <div className="app-update-window__release">
                <Group justify="space-between" align="flex-start" wrap="nowrap">
                  <div>
                    <Text size="sm" c="dimmed">
                      {isCurrentVersionNotes
                        ? t(locale, 'appUpdate.currentVersionNotes')
                        : t(locale, 'appUpdate.newVersion')}
                    </Text>
                    {!isCurrentVersionNotes ? (
                      <Group gap={8} align="center" wrap="wrap">
                        <Text fw={900} size="xl">{state.latestVersion}</Text>
                        {state.channel === 'beta' ? (
                          <Badge size="sm" color="yellow" variant="light">
                            {t(locale, 'appUpdate.betaBadge')}
                          </Badge>
                        ) : null}
                      </Group>
                    ) : null}
                  </div>
                  <div className="app-update-window__meta">
                    <Text size="sm">{formatTime(state.publishedAt, locale)}</Text>
                    {!isCurrentVersionNotes ? (
                      <>
                        <Text size="sm" c="dimmed">{packageInfo ? `${packageInfo.platform} / ${packageInfo.arch}` : '-'}</Text>
                        <Group gap={6} justify="flex-end" wrap="nowrap">
                          <Text size="sm" c="dimmed">{formatBytes(packageInfo?.size)}</Text>
                          <Tooltip
                            label={packageInfo
                              ? t(locale, copiedDownloadKey === 'latest' ? 'appUpdate.copyDownloadLinkDone' : 'appUpdate.copyDownloadLink')
                              : t(locale, 'appUpdate.historyDownloadUnavailable')}
                            withArrow
                            openDelay={120}
                          >
                            <ActionIcon
                              type="button"
                              size="sm"
                              radius="xl"
                              variant={packageInfo ? 'light' : 'subtle'}
                              color={copiedDownloadKey === 'latest' ? 'green' : packageInfo ? 'blue' : 'gray'}
                              aria-label={packageInfo
                                ? t(locale, 'appUpdate.copyDownloadLink')
                                : t(locale, 'appUpdate.historyDownloadUnavailable')}
                              onClick={() => void copyPackageDownloadLink('latest', packageInfo)}
                            >
                              {copiedDownloadKey === 'latest' ? <IconCheck size={13} /> : <IconCopy size={13} />}
                            </ActionIcon>
                          </Tooltip>
                        </Group>
                      </>
                    ) : null}
                  </div>
                </Group>
                {releaseNotesMarkdown || notes.length ? (
                  <MarkdownReleaseNotes
                    markdown={releaseNotesMarkdown}
                    fallbackNotes={notes}
                    fallbackClassName="app-update-window__notes"
                  />
                ) : (
                  <Text size="sm" c="dimmed">{t(locale, 'appUpdate.noReleaseNotes')}</Text>
                )}
                {showInstallReminder ? (
                  <Text className="app-update-window__install-reminder">
                    {t(locale, 'appUpdate.installReminder')}
                  </Text>
                ) : null}
              </div>
            ) : null}

            {state ? (
              <div className="app-update-window__history">
                <Group justify="space-between" align="center" wrap="nowrap" mb={8}>
                  <Text size="sm" fw={800}>{t(locale, 'appUpdate.historyTitle')}</Text>
                  {historyItems.length ? (
                    <Badge color="gray" variant="light">
                      {visibleHistoryItems.length}/{state.updateHistoryTotal ?? historyItems.length}
                    </Badge>
                  ) : null}
                </Group>
                {state.updateHistoryErrorMessage ? (
                  <Text size="xs" c="dimmed" mb={8}>
                    {t(locale, 'appUpdate.historyLoadFailed')}
                  </Text>
                ) : null}
                {isHistoryLoading ? (
                  <Stack gap={8} className="app-update-window__history-loading">
                    <Text size="sm" c="dimmed">{t(locale, 'appUpdate.historyLoading')}</Text>
                    <Progress value={100} animated radius="xl" />
                  </Stack>
                ) : historyItems.length ? (
                  <div className="app-update-window__history-list">
                    {visibleHistoryItems.map((item) => {
                      const itemNotes = item.releaseNotes.filter((note) => note.trim());
                      const itemMarkdown = item.releaseNotesFormat === 'markdown'
                        ? item.releaseNotesMarkdown?.trim() ?? ''
                        : '';
                      const itemPackage = selectMatchingHistoryPackage(item.packages, state);
                      return (
                        <article key={item.version} className="app-update-window__history-item">
                          <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
                            <Group gap={6} align="center" wrap="nowrap" className="app-update-window__history-title">
                              <Text fw={800} className="app-update-window__history-version">{item.version}</Text>
                              <Tooltip
                                label={itemPackage
                                  ? t(locale, 'appUpdate.historyDownload')
                                  : t(locale, 'appUpdate.historyDownloadUnavailable')}
                                withArrow
                                openDelay={120}
                              >
                                <ActionIcon
                                  type="button"
                                  size="sm"
                                  radius="xl"
                                  variant={itemPackage ? 'light' : 'subtle'}
                                  color={itemPackage ? 'blue' : 'gray'}
                                  loading={openingHistoryDownloadVersion === item.version}
                                  aria-label={itemPackage
                                    ? t(locale, 'appUpdate.historyDownload')
                                    : t(locale, 'appUpdate.historyDownloadUnavailable')}
                                  onClick={() => {
                                    if (itemPackage) {
                                      void openHistoryPackageDownload(item.version, itemPackage);
                                    } else {
                                      showHistoryPackageDownloadUnavailable();
                                    }
                                  }}
                                >
                                  <IconDownload size={13} />
                                </ActionIcon>
                              </Tooltip>
                              <Tooltip
                                label={itemPackage
                                  ? t(locale, copiedDownloadKey === `history:${item.version}` ? 'appUpdate.copyDownloadLinkDone' : 'appUpdate.copyDownloadLink')
                                  : t(locale, 'appUpdate.historyDownloadUnavailable')}
                                withArrow
                                openDelay={120}
                              >
                                <ActionIcon
                                  type="button"
                                  size="sm"
                                  radius="xl"
                                  variant={itemPackage ? 'light' : 'subtle'}
                                  color={copiedDownloadKey === `history:${item.version}` ? 'green' : itemPackage ? 'blue' : 'gray'}
                                  aria-label={itemPackage
                                    ? t(locale, 'appUpdate.copyDownloadLink')
                                    : t(locale, 'appUpdate.historyDownloadUnavailable')}
                                  onClick={() => void copyPackageDownloadLink(`history:${item.version}`, itemPackage)}
                                >
                                  {copiedDownloadKey === `history:${item.version}` ? <IconCheck size={13} /> : <IconCopy size={13} />}
                                </ActionIcon>
                              </Tooltip>
                            </Group>
                            <Group gap="xs" justify="flex-end" wrap="nowrap" className="app-update-window__history-action">
                              <Text size="xs" c="dimmed" ta="right">{formatTime(item.publishedAt, locale)}</Text>
                            </Group>
                          </Group>
                          {itemMarkdown || itemNotes.length ? (
                            <MarkdownReleaseNotes
                              markdown={itemMarkdown}
                              fallbackNotes={itemNotes}
                              fallbackClassName="app-update-window__history-notes"
                              compact
                            />
                          ) : (
                            <Text size="xs" c="dimmed">{t(locale, 'appUpdate.noReleaseNotes')}</Text>
                          )}
                        </article>
                      );
                    })}
                    <Text className="app-update-window__history-end">
                      {historyPageLoading
                        ? t(locale, 'appUpdate.historyLoading')
                        : hasMoreHistory
                        ? t(locale, 'appUpdate.historyScrollForMore')
                        : t(locale, 'appUpdate.historyNoMore')}
                    </Text>
                  </div>
                ) : (
                  <Text size="sm" c="dimmed">{t(locale, 'appUpdate.historyEmpty')}</Text>
                )}
              </div>
            ) : null}

            {state?.errorMessage || error ? (
              <Text size="sm" c="red">
                {error ?? state?.errorMessage}
              </Text>
            ) : null}
          </Stack>
        </main>
      </section>
    </ThemedWindowShell>
  );
}
