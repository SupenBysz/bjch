import { useEffect, useState } from 'react';
import { Badge, Box, Button, Group, ScrollArea, Stack, Text, Title } from '@mantine/core';
import { IconRefresh } from '@tabler/icons-react';
import { ThemedWindowShell, resolveWindowThemeFromLocation, type DesktopWindowTheme } from './components/shared/window-appearance';

type RuntimeDiagnosticItem = {
  key?: string;
  label?: string;
  status?: string;
  message?: string;
  platform?: string;
  pluginId?: string;
  version?: string;
};

type RuntimePlatformVersionInfo = {
  platform?: string;
  webVersion?: string;
  pluginId?: string;
  pluginName?: string;
  version?: string;
  status?: string;
  message?: string;
};

type PluginDiagnosticsReport = {
  status?: string;
  summary?: string;
  message?: string;
  collectionMethod?: string;
  items?: RuntimeDiagnosticItem[];
  platformVersions?: RuntimePlatformVersionInfo[];
};

type DesktopBridgeApi = {
  getPluginDiagnosticsReport?(): Promise<PluginDiagnosticsReport>;
};

function getBridge() {
  return (window as unknown as { kt4Desktop?: DesktopBridgeApi }).kt4Desktop;
}

function statusLabel(value?: string) {
  switch ((value || '').trim().toLowerCase()) {
    case 'ok':
    case 'success':
    case 'completed':
      return '正常';
    case 'warning':
      return '有警告';
    case 'failed':
    case 'error':
      return '失败';
    case 'missing':
      return '缺失';
    default:
      return value || '-';
  }
}

function statusColor(value?: string) {
  switch ((value || '').trim().toLowerCase()) {
    case 'ok':
    case 'success':
    case 'completed':
      return 'green';
    case 'warning':
      return 'yellow';
    case 'failed':
    case 'error':
    case 'missing':
      return 'red';
    default:
      return 'gray';
  }
}

function platformLabel(value?: string) {
  const normalized = (value || '').trim().toLowerCase();
  if (normalized === 'telegram') {
    return 'Telegram';
  }
  if (normalized === 'whatsapp') {
    return 'WhatsApp';
  }
  return value || '-';
}

function PluginVersionRow({ item }: { item: RuntimePlatformVersionInfo }) {
  return (
    <Group justify="space-between" align="flex-start" gap="md" wrap="nowrap" py={8}>
      <Box style={{ minWidth: 0 }}>
        <Text fw={700}>{platformLabel(item.platform)}</Text>
        <Text size="xs" c="dimmed" truncate>
          {item.pluginName || item.pluginId || '未匹配到插件'}
        </Text>
      </Box>
      <Stack gap={2} align="flex-end">
        <Badge color={statusColor(item.status)} variant="light">
          {statusLabel(item.status)}
        </Badge>
        <Text size="xs" c="dimmed">
          插件 {item.version || '-'} / Web {item.webVersion || '未获取'}
        </Text>
      </Stack>
    </Group>
  );
}

function DiagnosticItemRow({ item }: { item: RuntimeDiagnosticItem }) {
  return (
    <Group justify="space-between" align="flex-start" gap="md" wrap="nowrap" py={8}>
      <Box style={{ minWidth: 0 }}>
        <Text fw={600}>{item.label || item.key || '-'}</Text>
        {item.message ? (
          <Text size="xs" c="dimmed">
            {item.message}
          </Text>
        ) : null}
      </Box>
      <Badge color={statusColor(item.status)} variant="light">
        {statusLabel(item.status)}
      </Badge>
    </Group>
  );
}

export function PluginDiagnosticsWindowApp() {
  const [theme] = useState<DesktopWindowTheme>(() => resolveWindowThemeFromLocation());
  const [report, setReport] = useState<PluginDiagnosticsReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadReport() {
    setLoading(true);
    setError('');
    try {
      const bridge = getBridge();
      if (typeof bridge?.getPluginDiagnosticsReport !== 'function') {
        throw new Error('插件诊断接口不可用，请更新客户端后重试。');
      }
      const nextReport = await bridge.getPluginDiagnosticsReport();
      setReport(nextReport);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : String(loadError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadReport();
  }, []);

  const platformVersions = report?.platformVersions || [];
  const items = report?.items || [];

  return (
    <ThemedWindowShell className="plugin-diagnostics-window-shell" kind="plugin-diagnostics" theme={theme}>
      <Box
        p="lg"
        style={{
          minHeight: '100vh',
          background: theme === 'light' ? '#fff9ec' : '#171717',
          color: theme === 'light' ? '#1f2933' : '#f7efe1'
        }}
      >
        <Group justify="space-between" align="flex-start" mb="md">
          <Box>
            <Title order={3}>插件诊断</Title>
            <Text size="sm" c="dimmed">
              本页仅用于本机查看，不会主动上传诊断结果。
            </Text>
          </Box>
          <Button
            variant="light"
            color="yellow"
            leftSection={<IconRefresh size={16} />}
            loading={loading}
            onClick={() => void loadReport()}
          >
            刷新
          </Button>
        </Group>

        {error ? (
          <Box p="md" mb="md" style={{ border: '1px solid #fa5252', borderRadius: 8 }}>
            <Text c="red">{error}</Text>
          </Box>
        ) : null}

        <ScrollArea h="calc(100vh - 108px)" offsetScrollbars>
          <Stack gap="md">
            <Box p="md" style={{ border: '1px solid rgba(148, 163, 184, 0.35)', borderRadius: 8 }}>
              <Group justify="space-between" align="center">
                <Box style={{ minWidth: 0 }}>
                  <Text fw={700}>当前状态</Text>
                  <Text size="sm" c="dimmed">
                    {loading ? '正在读取诊断信息...' : report?.summary || report?.message || '暂无摘要'}
                  </Text>
                </Box>
                <Badge color={statusColor(report?.status)} variant="filled">
                  {loading ? '读取中' : statusLabel(report?.status)}
                </Badge>
              </Group>
            </Box>

            <Box p="md" style={{ border: '1px solid rgba(148, 163, 184, 0.35)', borderRadius: 8 }}>
              <Text fw={700} mb={6}>
                平台与插件版本
              </Text>
              {platformVersions.length > 0 ? (
                platformVersions.map((item) => (
                  <Box key={`${item.platform}:${item.pluginId || item.version || item.webVersion}`} style={{ borderTop: '1px solid rgba(148, 163, 184, 0.22)' }}>
                    <PluginVersionRow item={item} />
                  </Box>
                ))
              ) : (
                <Text size="sm" c="dimmed">
                  暂无平台版本信息。
                </Text>
              )}
            </Box>

            <Box p="md" style={{ border: '1px solid rgba(148, 163, 184, 0.35)', borderRadius: 8 }}>
              <Text fw={700} mb={6}>
                诊断项目
              </Text>
              {items.length > 0 ? (
                items.map((item) => (
                  <Box key={`${item.key || item.label}`} style={{ borderTop: '1px solid rgba(148, 163, 184, 0.22)' }}>
                    <DiagnosticItemRow item={item} />
                  </Box>
                ))
              ) : (
                <Text size="sm" c="dimmed">
                  暂无诊断项目。
                </Text>
              )}
            </Box>
          </Stack>
        </ScrollArea>
      </Box>
    </ThemedWindowShell>
  );
}
