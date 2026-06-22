import { normalizeDesktopUiLocale, resolveDesktopUiBinaryValue } from './i18n/locales';
import { useEffect, useMemo, useState } from 'react';
import { Badge, Box, Button, Group, Paper, ScrollArea, Stack, Switch, Tabs, Text, TextInput, Title, UnstyledButton } from '@mantine/core';
import type { NetworkLogChannelV1, NetworkLogEntryV1, NetworkLogSnapshotV1 } from '@kt4/contracts';

type Locale = import('./i18n/locales').DesktopUiLocale;
type NetworkLogFilter = 'host' | 'webcontents' | 'failed' | 'kt4' | 'private' | 'translation' | 'plugin';
type NetworkLogDetailTab = 'overview' | 'request' | 'response' | 'trace' | 'raw';

type NetworkLogBridge = {
  copyTextToClipboard?(args: { text: string; source?: string; occurredAt?: string }): Promise<{
    ok: boolean;
    copiedCharCount: number;
    error?: string;
  }>;
  getNetworkLogSnapshot(): Promise<NetworkLogSnapshotV1>;
  clearNetworkLogs(): Promise<NetworkLogSnapshotV1>;
  setNetworkLogEnabled(args: { enabled: boolean }): Promise<NetworkLogSnapshotV1>;
  onNetworkLogEntry(listener: (entry: NetworkLogEntryV1) => void): () => void;
};

type NetworkLogDetailRow = {
  label: string;
  value?: string | number | boolean | null;
};

const NETWORK_LOG_RENDER_LIMIT = 200;
const LOCALE_STORAGE_KEY = 'kt4-desktop-locale';
const NETWORK_LOG_REDACTED_VALUE = '[redacted]';
const NETWORK_LOG_SENSITIVE_KEY_PATTERN =
  /(authorization|cookie|token|password|secret|apikey|api-key|api_key|accessToken|refreshToken|set-cookie)/i;

const NETWORK_LOG_FILTERS: Array<{ id: NetworkLogFilter; zh: string; en: string }> = [
  { id: 'host', zh: 'Host 宿主', en: 'Host' },
  { id: 'webcontents', zh: '页面侧', en: 'WebContents' },
  { id: 'failed', zh: '失败请求', en: 'Failed' },
  { id: 'kt4', zh: 'KT4 服务', en: 'KT4 Services' },
  { id: 'private', zh: '私有化', en: 'Private' },
  { id: 'translation', zh: '翻译', en: 'Translation' },
  { id: 'plugin', zh: '插件', en: 'Plugin' }
];

const NETWORK_LOG_DETAIL_TABS: Array<{ id: NetworkLogDetailTab; zh: string; en: string }> = [
  { id: 'overview', zh: '概览', en: 'Overview' },
  { id: 'request', zh: '请求', en: 'Request' },
  { id: 'response', zh: '响应', en: 'Response' },
  { id: 'trace', zh: '链路', en: 'Trace' },
  { id: 'raw', zh: '原始 JSON', en: 'Raw JSON' }
];

function resolveLocale(): Locale {
  const params = new URLSearchParams(window.location.search);
  return (
    normalizeDesktopUiLocale(params.get('locale')) ||
    normalizeDesktopUiLocale(window.localStorage.getItem(LOCALE_STORAGE_KEY)) ||
    normalizeDesktopUiLocale(navigator.language) ||
    'zh-CN'
  );
}

function appendNetworkLogEntry(snapshot: NetworkLogSnapshotV1 | null, entry: NetworkLogEntryV1): NetworkLogSnapshotV1 {
  const currentEntries = snapshot?.entries ?? [];
  const existingIndex = currentEntries.findIndex((item) => item.id === entry.id);
  const mergedEntries =
    existingIndex >= 0
      ? currentEntries.map((item) => (item.id === entry.id ? entry : item))
      : [...currentEntries, entry].slice(-(snapshot?.capacity ?? 1000));

  return {
    enabled: snapshot?.enabled ?? true,
    capacity: snapshot?.capacity ?? 1000,
    droppedCount: snapshot?.droppedCount ?? 0,
    total: mergedEntries.length,
    updatedAt: entry.endedAt ?? entry.startedAt,
    entries: mergedEntries
  };
}

function resolveNetworkLogChannelLabel(channel: NetworkLogChannelV1, locale: Locale) {
  return channel === 'host' ? 'Host' : resolveDesktopUiBinaryValue(locale, '页面', 'Web');
}

function resolveNetworkLogSourceLabel(entry: NetworkLogEntryV1, locale: Locale) {
  const labels: Record<NetworkLogEntryV1['source'], string> = {
    'host.fetch': 'Host fetch',
    'host.netFetch': 'Host net.fetch',
    'host.kt4Gateway': 'KT4 Gateway',
    'host.translationProvider': resolveDesktopUiBinaryValue(locale, '翻译服务', 'Translation'),
    'host.privateRuntime': resolveDesktopUiBinaryValue(locale, '私有化', 'Private'),
    'host.pluginRuntime': resolveDesktopUiBinaryValue(locale, '插件服务', 'Plugin'),
    'webcontents.session': resolveDesktopUiBinaryValue(locale, '页面 Session', 'Web Session'),
    'webcontents.cdp': resolveDesktopUiBinaryValue(locale, '页面 CDP', 'Web CDP')
  };
  return entry.serviceName ? `${labels[entry.source]} · ${entry.serviceName}` : labels[entry.source];
}

function isNetworkLogFailed(entry: NetworkLogEntryV1) {
  return Boolean(entry.error || entry.ok === false || (entry.status !== undefined && entry.status >= 400));
}

function matchesNetworkLogFilter(entry: NetworkLogEntryV1, filter: NetworkLogFilter) {
  if (filter === 'host') {
    return entry.channel === 'host';
  }
  if (filter === 'webcontents') {
    return entry.channel === 'webcontents';
  }
  if (filter === 'failed') {
    return isNetworkLogFailed(entry);
  }
  if (filter === 'kt4') {
    return entry.source === 'host.kt4Gateway' || Boolean(entry.serviceName?.startsWith('kt4-'));
  }
  if (filter === 'private') {
    return entry.source === 'host.privateRuntime' || entry.url.includes('/api/v1/privacy/');
  }
  if (filter === 'translation') {
    return entry.source === 'host.translationProvider' || entry.url.includes('/api/v1/translations/');
  }
  return entry.source === 'host.pluginRuntime' || entry.url.includes('/api/v1/plugin');
}

function formatNetworkLogTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function isNetworkLogSensitiveKey(key: string) {
  return NETWORK_LOG_SENSITIVE_KEY_PATTERN.test(key);
}

function redactNetworkLogUrl(value: string) {
  try {
    const url = new URL(value);
    url.searchParams.forEach((_value, key) => {
      if (isNetworkLogSensitiveKey(key)) {
        url.searchParams.set(key, NETWORK_LOG_REDACTED_VALUE);
      }
    });
    return url.toString();
  } catch {
    return value.replace(
      /((?:token|password|secret|apiKey|api_key|api-key|accessToken|refreshToken)=)[^&\s]+/gi,
      `$1${NETWORK_LOG_REDACTED_VALUE}`
    );
  }
}

function redactNetworkLogHeaders(headers?: Record<string, string>) {
  if (!headers) {
    return undefined;
  }
  return Object.fromEntries(
    Object.entries(headers).map(([key, value]) => [
      key,
      isNetworkLogSensitiveKey(key) ? NETWORK_LOG_REDACTED_VALUE : `${value}`
    ])
  );
}

function redactNetworkLogJsonValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => redactNetworkLogJsonValue(item));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [
        key,
        isNetworkLogSensitiveKey(key) ? NETWORK_LOG_REDACTED_VALUE : redactNetworkLogJsonValue(item)
      ])
    );
  }
  return value;
}

function redactNetworkLogText(value: string) {
  return value
    .replace(
      /("(?:authorization|cookie|token|password|secret|apiKey|api_key|api-key|accessToken|refreshToken|set-cookie)"\s*:\s*")([^"]*)(")/gi,
      `$1${NETWORK_LOG_REDACTED_VALUE}$3`
    )
    .replace(
      /((?:token|password|secret|apiKey|api_key|api-key|accessToken|refreshToken)=)[^&\s]+/gi,
      `$1${NETWORK_LOG_REDACTED_VALUE}`
    );
}

function redactNetworkLogPreview(value: string | undefined) {
  if (!value) {
    return value;
  }
  const trimmed = value.trim();
  if (/^[\[{]/.test(trimmed)) {
    try {
      return JSON.stringify(redactNetworkLogJsonValue(JSON.parse(trimmed)), null, 2);
    } catch {
      return redactNetworkLogText(value);
    }
  }
  return redactNetworkLogText(value);
}

function redactNetworkLogEntry(entry: NetworkLogEntryV1): NetworkLogEntryV1 {
  return {
    ...entry,
    url: redactNetworkLogUrl(entry.url),
    requestHeaders: redactNetworkLogHeaders(entry.requestHeaders),
    responseHeaders: redactNetworkLogHeaders(entry.responseHeaders),
    requestBodyPreview: redactNetworkLogPreview(entry.requestBodyPreview),
    responseBodyPreview: redactNetworkLogPreview(entry.responseBodyPreview),
    redacted: true
  };
}

function formatNetworkLogJson(value: unknown) {
  return JSON.stringify(value ?? {}, null, 2);
}

function formatNetworkLogPreview(value: string | undefined, locale: Locale) {
  if (!value) {
    return resolveDesktopUiBinaryValue(locale, '无内容', 'No content');
  }
  const trimmed = value.trim();
  if (/^[\[{]/.test(trimmed)) {
    try {
      return JSON.stringify(JSON.parse(trimmed), null, 2);
    } catch {
      return value;
    }
  }
  return value;
}

function formatNetworkLogValue(value: NetworkLogDetailRow['value'], locale: Locale) {
  if (value === undefined || value === null || value === '') {
    return resolveDesktopUiBinaryValue(locale, '无', 'None');
  }
  return String(value);
}

function parseNetworkLogUrl(value: string) {
  try {
    const url = new URL(value);
    return {
      href: url.toString(),
      origin: url.origin,
      path: `${url.pathname}${url.hash}`,
      query: Array.from(url.searchParams.entries()).map(([key, itemValue]) => ({ key, value: itemValue }))
    };
  } catch {
    return {
      href: value,
      origin: '',
      path: value,
      query: [] as Array<{ key: string; value: string }>
    };
  }
}

function buildNetworkLogOverviewRows(entry: NetworkLogEntryV1, locale: Locale): NetworkLogDetailRow[] {
  return [
    { label: resolveDesktopUiBinaryValue(locale, '来源', 'Source'), value: resolveNetworkLogSourceLabel(entry, locale) },
    { label: resolveDesktopUiBinaryValue(locale, '通道', 'Channel'), value: resolveNetworkLogChannelLabel(entry.channel, locale) },
    { label: resolveDesktopUiBinaryValue(locale, '方法', 'Method'), value: entry.method },
    { label: resolveDesktopUiBinaryValue(locale, '状态', 'Status'), value: entry.status ?? (entry.error ? 'ERR' : '-') },
    { label: resolveDesktopUiBinaryValue(locale, '是否成功', 'OK'), value: entry.ok },
    { label: resolveDesktopUiBinaryValue(locale, '耗时', 'Duration'), value: entry.durationMs === undefined ? undefined : `${entry.durationMs} ms` },
    { label: resolveDesktopUiBinaryValue(locale, '开始时间', 'Started At'), value: entry.startedAt },
    { label: resolveDesktopUiBinaryValue(locale, '结束时间', 'Ended At'), value: entry.endedAt },
    { label: resolveDesktopUiBinaryValue(locale, '错误', 'Error'), value: entry.error }
  ];
}

function buildNetworkLogTraceRows(entry: NetworkLogEntryV1, locale: Locale): NetworkLogDetailRow[] {
  return [
    { label: 'id', value: entry.id },
    { label: 'sequence', value: entry.sequence },
    { label: 'traceId', value: entry.traceId },
    { label: 'correlationId', value: entry.correlationId },
    { label: resolveDesktopUiBinaryValue(locale, '服务', 'Service'), value: entry.serviceName },
    { label: resolveDesktopUiBinaryValue(locale, '平台', 'Platform'), value: entry.platform },
    {
      label: resolveDesktopUiBinaryValue(locale, '当前展示', 'Current View'),
      value: entry.redacted ? (resolveDesktopUiBinaryValue(locale, '已脱敏', 'Redacted')) : resolveDesktopUiBinaryValue(locale, '原始', 'Raw')
    }
  ];
}

function buildNetworkLogDetailJson(entry: NetworkLogEntryV1 | null, locale: Locale) {
  if (!entry) {
    return resolveDesktopUiBinaryValue(locale, '选择一条请求查看详情', 'Select a request to inspect details');
  }
  return JSON.stringify(
    {
      source: resolveNetworkLogSourceLabel(entry, locale),
      channel: entry.channel,
      method: entry.method,
      url: entry.url,
      status: entry.status,
      ok: entry.ok,
      durationMs: entry.durationMs,
      startedAt: entry.startedAt,
      endedAt: entry.endedAt,
      traceId: entry.traceId,
      correlationId: entry.correlationId,
      error: entry.error,
      requestHeaders: entry.requestHeaders,
      requestBodyPreview: entry.requestBodyPreview,
      responseHeaders: entry.responseHeaders,
      responseBodyPreview: entry.responseBodyPreview,
      redacted: entry.redacted
    },
    null,
    2
  );
}

function buildRowsText(rows: NetworkLogDetailRow[], locale: Locale) {
  return rows.map((row) => `${row.label}: ${formatNetworkLogValue(row.value, locale)}`).join('\n');
}

function buildCopyText(tab: NetworkLogDetailTab, entry: NetworkLogEntryV1 | null, locale: Locale) {
  if (!entry) {
    return '';
  }
  if (tab === 'overview') {
    return buildRowsText(buildNetworkLogOverviewRows(entry, locale), locale);
  }
  if (tab === 'request') {
    const url = parseNetworkLogUrl(entry.url);
    return [
      buildRowsText(
        [
          { label: resolveDesktopUiBinaryValue(locale, '方法', 'Method'), value: entry.method },
          { label: 'URL', value: url.href },
          { label: 'Origin', value: url.origin },
          { label: resolveDesktopUiBinaryValue(locale, '路径', 'Path'), value: url.path }
        ],
        locale
      ),
      '',
      resolveDesktopUiBinaryValue(locale, 'Query 参数:', 'Query Params:'),
      url.query.length > 0 ? url.query.map((item) => `${item.key}: ${item.value}`).join('\n') : resolveDesktopUiBinaryValue(locale, '无', 'None'),
      '',
      resolveDesktopUiBinaryValue(locale, '请求头:', 'Request Headers:'),
      formatNetworkLogJson(entry.requestHeaders),
      '',
      resolveDesktopUiBinaryValue(locale, '请求体 Preview:', 'Request Body Preview:'),
      formatNetworkLogPreview(entry.requestBodyPreview, locale)
    ].join('\n');
  }
  if (tab === 'response') {
    return [
      buildRowsText(
        [
          { label: resolveDesktopUiBinaryValue(locale, '状态', 'Status'), value: entry.status ?? (entry.error ? 'ERR' : '-') },
          { label: resolveDesktopUiBinaryValue(locale, '是否成功', 'OK'), value: entry.ok },
          { label: resolveDesktopUiBinaryValue(locale, '耗时', 'Duration'), value: entry.durationMs === undefined ? undefined : `${entry.durationMs} ms` },
          { label: resolveDesktopUiBinaryValue(locale, '错误', 'Error'), value: entry.error }
        ],
        locale
      ),
      '',
      resolveDesktopUiBinaryValue(locale, '响应头:', 'Response Headers:'),
      formatNetworkLogJson(entry.responseHeaders),
      '',
      resolveDesktopUiBinaryValue(locale, '响应体 Preview:', 'Response Body Preview:'),
      formatNetworkLogPreview(entry.responseBodyPreview, locale)
    ].join('\n');
  }
  if (tab === 'trace') {
    return buildRowsText(buildNetworkLogTraceRows(entry, locale), locale);
  }
  return buildNetworkLogDetailJson(entry, locale);
}

async function copyTextWithBrowserApi(text: string) {
  let browserCopyError: unknown = null;
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch (error) {
      browserCopyError = error;
    }
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', 'true');
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  try {
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    if (!document.execCommand('copy')) {
      throw browserCopyError instanceof Error ? browserCopyError : new Error('browser_copy_failed');
    }
  } finally {
    textarea.parentNode?.removeChild(textarea);
  }
}

async function copyText(text: string, bridge?: NetworkLogBridge) {
  let hostCopyError: unknown = null;
  if (bridge?.copyTextToClipboard) {
    try {
      const result = await bridge.copyTextToClipboard({
        text,
        source: 'network_log_detail',
        occurredAt: new Date().toISOString()
      });
      if (result?.ok) {
        return;
      }
      hostCopyError = new Error(result?.error || 'copy_failed');
    } catch (error) {
      hostCopyError = error;
    }
  }

  try {
    await copyTextWithBrowserApi(text);
  } catch (error) {
    throw hostCopyError instanceof Error ? hostCopyError : error;
  }
}

function KeyValueRows({ rows, locale }: { rows: NetworkLogDetailRow[]; locale: Locale }) {
  return (
    <Stack gap={0} className="network-log-modal__kv">
      {rows.map((row) => (
        <Group key={row.label} className="network-log-modal__kv-row" align="flex-start" wrap="nowrap">
          <Text className="network-log-modal__kv-label">{row.label}</Text>
          <Text className="network-log-modal__kv-value">{formatNetworkLogValue(row.value, locale)}</Text>
        </Group>
      ))}
    </Stack>
  );
}

export function NetworkLogWindowApp() {
  const [locale] = useState<Locale>(() => resolveLocale());
  const bridge = window.kt4Desktop as NetworkLogBridge | undefined;
  const [snapshot, setSnapshot] = useState<NetworkLogSnapshotV1 | null>(null);
  const [filter, setFilter] = useState<NetworkLogFilter>('host');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NetworkLogDetailTab>('overview');
  const [redactionEnabled, setRedactionEnabled] = useState(false);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    if (!bridge) {
      return;
    }
    let disposed = false;
    void bridge.getNetworkLogSnapshot().then((nextSnapshot) => {
      if (!disposed) {
        setSnapshot(nextSnapshot);
      }
    });
    const unsubscribe = bridge.onNetworkLogEntry((entry) => {
      if (!disposed) {
        setSnapshot((current) => appendNetworkLogEntry(current, entry));
      }
    });
    return () => {
      disposed = true;
      unsubscribe();
    };
  }, [bridge]);

  const entries = snapshot?.entries ?? [];
  const searchKeyword = search.trim().toLowerCase();
  const filteredEntries = useMemo(
    () =>
      entries
        .filter((entry) => matchesNetworkLogFilter(entry, filter))
        .filter((entry) => {
          if (!searchKeyword) {
            return true;
          }
          return [
            entry.method,
            entry.url,
            entry.serviceName,
            entry.status === undefined ? undefined : String(entry.status),
            entry.error,
            entry.traceId,
            entry.correlationId
          ]
            .filter(Boolean)
            .some((value) => `${value}`.toLowerCase().includes(searchKeyword));
        })
        .slice()
        .reverse(),
    [entries, filter, searchKeyword]
  );
  const visibleEntries = useMemo(() => filteredEntries.slice(0, NETWORK_LOG_RENDER_LIMIT), [filteredEntries]);
  const selectedEntry = filteredEntries.find((entry) => entry.id === selectedId) ?? visibleEntries[0] ?? null;
  const visibleEntry = redactionEnabled && selectedEntry ? redactNetworkLogEntry(selectedEntry) : selectedEntry;
  const visibleUrl = visibleEntry ? parseNetworkLogUrl(visibleEntry.url) : null;

  const handleCopy = async () => {
    const text = buildCopyText(activeTab, visibleEntry, locale);
    if (!text) {
      return;
    }
    try {
      await copyText(text, bridge);
      setCopyState('copied');
      window.setTimeout(() => setCopyState('idle'), 1600);
    } catch {
      setCopyState('failed');
      window.setTimeout(() => setCopyState('idle'), 2200);
    }
  };

  if (!bridge) {
    return (
      <main className="network-log-window">
        <Paper withBorder p="lg">
          <Title order={3}>{resolveDesktopUiBinaryValue(locale, '网络请求日志', 'Network Request Logs')}</Title>
          <Text c="red" mt="sm">
            preload bridge unavailable
          </Text>
        </Paper>
      </main>
    );
  }

  return (
    <main className="network-log-window">
      <Stack gap="md">
        <Group justify="space-between" align="flex-start">
          <Box>
            <Text size="xs" fw={700} c="blue" tt="uppercase">
              KT4 Debug
            </Text>
            <Title order={2}>{resolveDesktopUiBinaryValue(locale, '网络请求日志', 'Network Request Logs')}</Title>
            <Text size="sm" c="dimmed">
              {resolveDesktopUiBinaryValue(locale, '独立窗口显示 Host 与页面侧请求，不遮挡业务 webview。', 'Standalone Host and WebContents request logs without blocking business webviews.')}
            </Text>
          </Box>
          <Group gap="xs">
            <Badge color={snapshot?.enabled === false ? 'gray' : 'blue'} variant="light">
              {snapshot?.enabled === false
                ? resolveDesktopUiBinaryValue(locale, '已暂停', 'Paused')
                : resolveDesktopUiBinaryValue(locale, '记录中', 'Recording')}
            </Badge>
            <Button
              size="xs"
              variant="default"
              onClick={() => {
                void bridge.setNetworkLogEnabled({ enabled: !(snapshot?.enabled ?? true) }).then(setSnapshot);
              }}
            >
              {snapshot?.enabled === false ? (resolveDesktopUiBinaryValue(locale, '继续', 'Resume')) : resolveDesktopUiBinaryValue(locale, '暂停', 'Pause')}
            </Button>
            <Button size="xs" variant="default" onClick={() => void bridge.getNetworkLogSnapshot().then(setSnapshot)}>
              {resolveDesktopUiBinaryValue(locale, '刷新', 'Refresh')}
            </Button>
            <Button
              size="xs"
              color="red"
              variant="light"
              onClick={() => {
                setSelectedId(null);
                void bridge.clearNetworkLogs().then(setSnapshot);
              }}
            >
              {resolveDesktopUiBinaryValue(locale, '清空', 'Clear')}
            </Button>
          </Group>
        </Group>

        <Group gap={6} wrap="wrap">
          {NETWORK_LOG_FILTERS.map((item) => (
            <Button
              key={item.id}
              size="xs"
              variant={filter === item.id ? 'filled' : 'light'}
              onClick={() => {
                setFilter(item.id);
                setSelectedId(null);
              }}
            >
              {resolveDesktopUiBinaryValue(locale, item.zh, item.en)}
            </Button>
          ))}
        </Group>

        <TextInput
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
          placeholder={resolveDesktopUiBinaryValue(locale, '搜索 URL / 服务 / 状态 / traceId / correlationId', 'Search URL / service / status / traceId / correlationId')}
        />

        <Box className="network-log-modal__grid network-log-window__grid">
          <ScrollArea className="network-log-modal__list network-log-window__list">
            <Stack gap={6}>
              {visibleEntries.length > 0 ? (
                visibleEntries.map((entry) => (
                  <UnstyledButton
                    key={entry.id}
                    className="network-log-row"
                    data-selected={selectedEntry?.id === entry.id ? 'true' : undefined}
                    data-failed={isNetworkLogFailed(entry) ? 'true' : undefined}
                    onClick={() => setSelectedId(entry.id)}
                  >
                    <Group justify="space-between" wrap="nowrap" align="flex-start">
                      <Stack gap={4} style={{ minWidth: 0, flex: 1 }}>
                        <Group gap={6} wrap="nowrap">
                          <Badge size="xs" color={entry.channel === 'host' ? 'blue' : 'gray'} variant="light">
                            {resolveNetworkLogChannelLabel(entry.channel, locale)}
                          </Badge>
                          <Badge size="xs" color={isNetworkLogFailed(entry) ? 'red' : 'green'} variant="light">
                            {entry.status ?? (entry.error ? 'ERR' : '-')}
                          </Badge>
                          <Text size="xs" c="dimmed">
                            {formatNetworkLogTime(entry.startedAt)}
                          </Text>
                        </Group>
                        <Text size="sm" fw={700} truncate>
                          {entry.method} {resolveNetworkLogSourceLabel(entry, locale)}
                        </Text>
                        <Text size="xs" c="dimmed" truncate>
                          {entry.url}
                        </Text>
                        {entry.error ? (
                          <Text size="xs" c="red" truncate>
                            {entry.error}
                          </Text>
                        ) : null}
                      </Stack>
                      <Text size="xs" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
                        {entry.durationMs ?? '-'} ms
                      </Text>
                    </Group>
                  </UnstyledButton>
                ))
              ) : (
                <Paper withBorder p="md">
                  <Text size="sm" c="dimmed">
                    {resolveDesktopUiBinaryValue(locale, '暂无符合条件的网络日志', 'No matching network logs')}
                  </Text>
                </Paper>
              )}
            </Stack>
          </ScrollArea>

          <Paper withBorder className="network-log-modal__detail network-log-window__detail">
            <Group justify="space-between" align="center" mb="sm" className="network-log-modal__detail-toolbar">
              <Switch
                size="sm"
                checked={redactionEnabled}
                onChange={(event) => setRedactionEnabled(event.currentTarget.checked)}
                label={resolveDesktopUiBinaryValue(locale, '脱敏', 'Redact')}
                description={resolveDesktopUiBinaryValue(locale, '展示和复制同步隐藏敏感字段', 'Hide sensitive fields in view and copy')}
              />
              <Group gap="xs">
                {copyState !== 'idle' ? (
                  <Badge color={copyState === 'copied' ? 'green' : 'red'} variant="light">
                    {copyState === 'copied'
                      ? resolveDesktopUiBinaryValue(locale, '已复制', 'Copied')
                      : resolveDesktopUiBinaryValue(locale, '复制失败', 'Copy failed')}
                  </Badge>
                ) : null}
                <Button size="xs" disabled={!visibleEntry} onClick={() => void handleCopy()}>
                  {resolveDesktopUiBinaryValue(locale, '复制', 'Copy')}
                </Button>
              </Group>
            </Group>

            <Tabs value={activeTab} onChange={(value) => setActiveTab((value as NetworkLogDetailTab | null) ?? 'overview')}>
              <Tabs.List>
                {NETWORK_LOG_DETAIL_TABS.map((item) => (
                  <Tabs.Tab key={item.id} value={item.id}>
                    {resolveDesktopUiBinaryValue(locale, item.zh, item.en)}
                  </Tabs.Tab>
                ))}
              </Tabs.List>

              <Tabs.Panel value="overview" pt="sm">
                <ScrollArea className="network-log-window__detail-scroll">
                  {visibleEntry ? (
                    <KeyValueRows rows={buildNetworkLogOverviewRows(visibleEntry, locale)} locale={locale} />
                  ) : (
                    <Text size="sm" c="dimmed">
                      {resolveDesktopUiBinaryValue(locale, '选择一条请求查看详情', 'Select a request to inspect details')}
                    </Text>
                  )}
                </ScrollArea>
              </Tabs.Panel>

              <Tabs.Panel value="request" pt="sm">
                <ScrollArea className="network-log-window__detail-scroll">
                  {visibleEntry && visibleUrl ? (
                    <Stack gap="sm">
                      <KeyValueRows
                        locale={locale}
                        rows={[
                          { label: resolveDesktopUiBinaryValue(locale, '方法', 'Method'), value: visibleEntry.method },
                          { label: 'URL', value: visibleUrl.href },
                          { label: 'Origin', value: visibleUrl.origin },
                          { label: resolveDesktopUiBinaryValue(locale, '路径', 'Path'), value: visibleUrl.path }
                        ]}
                      />
                      <Box>
                        <Text size="xs" fw={700} mb={6}>
                          {resolveDesktopUiBinaryValue(locale, 'Query 参数', 'Query Params')}
                        </Text>
                        {visibleUrl.query.length > 0 ? (
                          <KeyValueRows rows={visibleUrl.query.map((item) => ({ label: item.key, value: item.value }))} locale={locale} />
                        ) : (
                          <Text size="xs" c="dimmed">
                            {resolveDesktopUiBinaryValue(locale, '无 Query 参数', 'No query params')}
                          </Text>
                        )}
                      </Box>
                      <Box>
                        <Text size="xs" fw={700} mb={6}>
                          {resolveDesktopUiBinaryValue(locale, '请求头', 'Request Headers')}
                        </Text>
                        <pre className="network-log-modal__code-block">{formatNetworkLogJson(visibleEntry.requestHeaders)}</pre>
                      </Box>
                      <Box>
                        <Group gap={6} mb={6}>
                          <Text size="xs" fw={700}>
                            {resolveDesktopUiBinaryValue(locale, '请求体 Preview', 'Request Body Preview')}
                          </Text>
                          {visibleEntry.requestBodyTruncated ? (
                            <Badge size="xs" color="yellow" variant="light">
                              {resolveDesktopUiBinaryValue(locale, '已截断', 'Truncated')}
                            </Badge>
                          ) : null}
                        </Group>
                        <pre className="network-log-modal__code-block">{formatNetworkLogPreview(visibleEntry.requestBodyPreview, locale)}</pre>
                      </Box>
                    </Stack>
                  ) : (
                    <Text size="sm" c="dimmed">
                      {resolveDesktopUiBinaryValue(locale, '选择一条请求查看详情', 'Select a request to inspect details')}
                    </Text>
                  )}
                </ScrollArea>
              </Tabs.Panel>

              <Tabs.Panel value="response" pt="sm">
                <ScrollArea className="network-log-window__detail-scroll">
                  {visibleEntry ? (
                    <Stack gap="sm">
                      <KeyValueRows
                        locale={locale}
                        rows={[
                          { label: resolveDesktopUiBinaryValue(locale, '状态', 'Status'), value: visibleEntry.status ?? (visibleEntry.error ? 'ERR' : '-') },
                          { label: resolveDesktopUiBinaryValue(locale, '是否成功', 'OK'), value: visibleEntry.ok },
                          { label: resolveDesktopUiBinaryValue(locale, '耗时', 'Duration'), value: visibleEntry.durationMs === undefined ? undefined : `${visibleEntry.durationMs} ms` },
                          { label: resolveDesktopUiBinaryValue(locale, '错误', 'Error'), value: visibleEntry.error }
                        ]}
                      />
                      <Box>
                        <Text size="xs" fw={700} mb={6}>
                          {resolveDesktopUiBinaryValue(locale, '响应头', 'Response Headers')}
                        </Text>
                        <pre className="network-log-modal__code-block">{formatNetworkLogJson(visibleEntry.responseHeaders)}</pre>
                      </Box>
                      <Box>
                        <Group gap={6} mb={6}>
                          <Text size="xs" fw={700}>
                            {resolveDesktopUiBinaryValue(locale, '响应体 Preview', 'Response Body Preview')}
                          </Text>
                          {visibleEntry.responseBodyTruncated ? (
                            <Badge size="xs" color="yellow" variant="light">
                              {resolveDesktopUiBinaryValue(locale, '已截断', 'Truncated')}
                            </Badge>
                          ) : null}
                        </Group>
                        <pre className="network-log-modal__code-block">{formatNetworkLogPreview(visibleEntry.responseBodyPreview, locale)}</pre>
                      </Box>
                    </Stack>
                  ) : (
                    <Text size="sm" c="dimmed">
                      {resolveDesktopUiBinaryValue(locale, '选择一条请求查看详情', 'Select a request to inspect details')}
                    </Text>
                  )}
                </ScrollArea>
              </Tabs.Panel>

              <Tabs.Panel value="trace" pt="sm">
                <ScrollArea className="network-log-window__detail-scroll">
                  {visibleEntry ? (
                    <KeyValueRows rows={buildNetworkLogTraceRows(visibleEntry, locale)} locale={locale} />
                  ) : (
                    <Text size="sm" c="dimmed">
                      {resolveDesktopUiBinaryValue(locale, '选择一条请求查看详情', 'Select a request to inspect details')}
                    </Text>
                  )}
                </ScrollArea>
              </Tabs.Panel>

              <Tabs.Panel value="raw" pt="sm">
                <ScrollArea className="network-log-window__detail-scroll">
                  <pre className="network-log-modal__code-block">{buildNetworkLogDetailJson(visibleEntry, locale)}</pre>
                </ScrollArea>
              </Tabs.Panel>
            </Tabs>
          </Paper>
        </Box>
      </Stack>
    </main>
  );
}
