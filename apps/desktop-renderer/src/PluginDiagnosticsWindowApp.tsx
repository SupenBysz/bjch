import { useEffect, useMemo, useState } from 'react';
import { ActionIcon, Badge, Box, Button, Group, ScrollArea, Text } from '@mantine/core';
import {
  IconAlertTriangle,
  IconChevronDown,
  IconChevronRight,
  IconCircleCheck,
  IconCircleDashed,
  IconInfoCircle,
  IconMessageReport,
  IconRefresh,
  IconX
} from '@tabler/icons-react';
import { ThemedWindowShell, resolveWindowThemeFromLocation, type DesktopWindowTheme } from './components/shared/window-appearance';

const SUPPORT_FEEDBACK_DRAFT_STORAGE_KEY = 'kt4-desktop-support-feedback-draft';

type SelfCheckStatus = 'normal' | 'warning' | 'error' | 'skipped' | 'checking';

type RuntimeDiagnosticItem = {
  key?: string;
  label?: string;
  status?: string;
  message?: string;
  detail?: string;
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
  openSupportFeedbackWindow?(args: { locale: string; theme?: 'light' | 'dark' }): Promise<void>;
};

type SelfCheckNode = {
  key: string;
  label: string;
  status: SelfCheckStatus;
  message?: string;
  version?: string;
  platform?: string;
  children?: SelfCheckNode[];
};

function getBridge() {
  return (window as unknown as { kt4Desktop?: DesktopBridgeApi }).kt4Desktop;
}

function normalizeText(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function resolveLocale() {
  return new URLSearchParams(window.location.search).get('locale') || 'zh-CN';
}

function normalizeStatus(value?: string): SelfCheckStatus {
  const normalized = normalizeText(value).toLowerCase();
  switch (normalized) {
    case 'ok':
    case 'success':
    case 'completed':
    case 'ready':
      return 'normal';
    case 'warning':
    case 'degraded':
      return 'warning';
    case 'failed':
    case 'error':
      return 'error';
    case 'missing':
      return 'warning';
    case 'unsupported':
    case 'skipped':
    case 'pending':
    case 'not_available':
      return 'skipped';
    case 'checking':
    case 'loading':
      return 'checking';
    default:
      return normalized ? 'warning' : 'skipped';
  }
}

function statusLabel(status: SelfCheckStatus) {
  switch (status) {
    case 'normal':
      return '正常';
    case 'warning':
      return '有警告';
    case 'error':
      return '失败';
    case 'skipped':
      return '已跳过';
    case 'checking':
      return '自检中';
    default:
      return '-';
  }
}

function statusColor(status: SelfCheckStatus) {
  switch (status) {
    case 'normal':
      return 'green';
    case 'warning':
      return 'yellow';
    case 'error':
      return 'red';
    case 'checking':
      return 'blue';
    case 'skipped':
    default:
      return 'gray';
  }
}

function statusPriority(status: SelfCheckStatus) {
  switch (status) {
    case 'error':
      return 5;
    case 'warning':
      return 4;
    case 'checking':
      return 3;
    case 'normal':
      return 2;
    case 'skipped':
    default:
      return 1;
  }
}

function aggregateStatus(nodes: SelfCheckNode[]): SelfCheckStatus {
  if (!nodes.length) {
    return 'skipped';
  }
  return nodes.reduce<SelfCheckStatus>((current, item) => {
    return statusPriority(item.status) > statusPriority(current) ? item.status : current;
  }, 'skipped');
}

function platformLabel(value?: string) {
  const normalized = normalizeText(value).toLowerCase();
  if (normalized === 'telegram') {
    return 'Telegram';
  }
  if (normalized === 'whatsapp') {
    return 'WhatsApp';
  }
  return value || '其它平台';
}

function buildPlatformVersionNode(item: RuntimePlatformVersionInfo): SelfCheckNode {
  const platform = normalizeText(item.platform).toLowerCase() || 'unknown';
  const hasPlugin = Boolean(normalizeText(item.pluginId) || normalizeText(item.version));
  const hasWebVersion = Boolean(normalizeText(item.webVersion));
  const status = hasPlugin || hasWebVersion ? normalizeStatus(item.status) : 'skipped';
  const messageParts = [
    item.pluginName || item.pluginId || (hasPlugin ? '插件已匹配' : '未匹配到插件'),
    hasWebVersion ? `平台版本 ${item.webVersion}` : '平台版本未获取',
    item.message
  ].filter(Boolean);
  return {
    key: `platform-version:${platform}:${item.pluginId || item.version || item.webVersion || 'empty'}`,
    label: '平台与插件版本',
    status,
    platform,
    version: item.version || '-',
    message: messageParts.join(' / ')
  };
}

function buildRuntimeItemNode(item: RuntimeDiagnosticItem, index: number): SelfCheckNode {
  const platform = normalizeText(item.platform).toLowerCase();
  const messageParts = [item.message, item.detail].filter(Boolean);
  return {
    key: `runtime-item:${item.key || item.label || index}`,
    label: item.label || item.key || '自检项目',
    status: normalizeStatus(item.status),
    platform,
    version: item.version || '',
    message: messageParts.join(' / ')
  };
}

function buildTree(report: PluginDiagnosticsReport | null, loading: boolean): SelfCheckNode[] {
  if (loading && !report) {
    return [
      {
        key: 'platform:whatsapp',
        label: 'WhatsApp',
        status: 'checking',
        children: [{ key: 'platform:whatsapp:checking', label: '正在读取插件状态', status: 'checking' }]
      },
      {
        key: 'platform:telegram',
        label: 'Telegram',
        status: 'checking',
        children: [{ key: 'platform:telegram:checking', label: '正在读取插件状态', status: 'checking' }]
      }
    ];
  }

  const versionNodes = (report?.platformVersions || []).map(buildPlatformVersionNode);
  const runtimeNodes = (report?.items || []).map(buildRuntimeItemNode);
  const platformOrder = ['whatsapp', 'telegram'];
  const platformSet = new Set([
    ...platformOrder,
    ...versionNodes.map((item) => normalizeText(item.platform).toLowerCase()).filter(Boolean),
    ...runtimeNodes.map((item) => normalizeText(item.platform).toLowerCase()).filter(Boolean)
  ]);
  const nodes: SelfCheckNode[] = [];

  for (const platform of platformSet) {
    if (!platform) {
      continue;
    }
    const children = [...versionNodes, ...runtimeNodes].filter((item) => normalizeText(item.platform).toLowerCase() === platform);
    if (!children.length && (platform === 'whatsapp' || platform === 'telegram')) {
      children.push({
        key: `platform:${platform}:no-port`,
        label: '平台端口',
        status: 'skipped',
        message: '未检测到已登录端口，仅能执行基础自检。'
      });
    }
    nodes.push({
      key: `platform:${platform}`,
      label: platformLabel(platform),
      status: aggregateStatus(children),
      platform,
      message: children.some((item) => item.status === 'skipped')
        ? '如需完整自检，请先登录对应平台端口。'
        : undefined,
      children
    });
  }

  const commonChildren = runtimeNodes.filter((item) => !normalizeText(item.platform));
  if (commonChildren.length) {
    nodes.unshift({
      key: 'group:common',
      label: '通用能力',
      status: aggregateStatus(commonChildren),
      children: commonChildren
    });
  }

  return nodes;
}

function flattenNodes(nodes: SelfCheckNode[]) {
  const result: SelfCheckNode[] = [];
  const walk = (items: SelfCheckNode[]) => {
    for (const item of items) {
      result.push(item);
      if (item.children?.length) {
        walk(item.children);
      }
    }
  };
  walk(nodes);
  return result;
}

function parseSummaryCount(summary: string | undefined, label: string) {
  const text = summary || '';
  const match = text.match(new RegExp(`${label}\\s*(\\d+)`));
  if (!match) {
    return undefined;
  }
  const value = Number(match[1]);
  return Number.isFinite(value) ? value : undefined;
}

function countRuntimeInstances(report: PluginDiagnosticsReport | null, nodes: SelfCheckNode[]) {
  return parseSummaryCount(report?.summary, '运行计划') ?? nodes.filter((item) => item.key.startsWith('runtime-item:')).length;
}

function countPlugins(report: PluginDiagnosticsReport | null, nodes: SelfCheckNode[]) {
  const summaryCount = parseSummaryCount(report?.summary, '插件');
  if (typeof summaryCount === 'number' && summaryCount > 0) {
    return summaryCount;
  }
  const pluginSet = new Set<string>();
  for (const item of report?.platformVersions || []) {
    const pluginKey = normalizeText(item.pluginId) || normalizeText(item.pluginName) || normalizeText(item.version);
    if (pluginKey) {
      pluginSet.add(pluginKey);
    }
  }
  return pluginSet.size;
}

function createFeedbackDescription(report: PluginDiagnosticsReport | null, nodes: SelfCheckNode[]) {
  const failedRows = flattenNodes(nodes).filter((item) => item.status === 'error');
  const lines = [
    '插件自检发现异常，请协助排查。',
    '',
    `自检时间：${new Date().toLocaleString('zh-CN', { hour12: false })}`,
    `整体状态：${statusLabel(aggregateStatus(nodes))}`,
    report?.summary ? `原始摘要：${report.summary}` : '',
    '',
    '异常摘要：',
    ...(failedRows.length
      ? failedRows.slice(0, 12).map((item) => `- ${item.label}: ${item.message || statusLabel(item.status)}`)
      : ['- 暂无失败项，可能为警告或跳过项。'])
  ].filter((line) => line !== '');
  return lines.join('\n');
}

function writeFeedbackDraft(report: PluginDiagnosticsReport | null, nodes: SelfCheckNode[]) {
  try {
    window.localStorage.setItem(
      SUPPORT_FEEDBACK_DRAFT_STORAGE_KEY,
      JSON.stringify({
        type: 'bug',
        title: '插件自检异常反馈',
        description: createFeedbackDescription(report, nodes)
      })
    );
  } catch {
    // Draft prefill is best effort. The feedback window can still be opened manually.
  }
}

function SelfCheckStatusBadge({ status }: { status: SelfCheckStatus }) {
  return (
    <Badge color={statusColor(status)} variant={status === 'normal' ? 'light' : 'filled'} size="sm">
      {statusLabel(status)}
    </Badge>
  );
}

function SelfCheckRow({
  node,
  level,
  expandedKeys,
  onToggle
}: {
  node: SelfCheckNode;
  level: number;
  expandedKeys: Set<string>;
  onToggle(key: string): void;
}) {
  const hasChildren = Boolean(node.children?.length);
  const expanded = expandedKeys.has(node.key);
  return (
    <>
      <div className={`plugin-selfcheck-row plugin-selfcheck-row--level-${level}`}>
        <div className="plugin-selfcheck-cell plugin-selfcheck-cell--item" style={{ paddingLeft: 10 + level * 18 }}>
          {hasChildren ? (
            <button
              type="button"
              className="plugin-selfcheck-toggle"
              aria-label={expanded ? '收起' : '展开'}
              onClick={() => onToggle(node.key)}
            >
              {expanded ? <IconChevronDown size={15} /> : <IconChevronRight size={15} />}
            </button>
          ) : (
            <span className="plugin-selfcheck-toggle-spacer" />
          )}
          <div className="plugin-selfcheck-copy">
            <Text fw={level === 0 ? 760 : 620} size={level === 0 ? 'sm' : 'xs'} className="plugin-selfcheck-label">
              {node.label}
            </Text>
            {node.message ? (
              <Text size="xs" c="dimmed" className="plugin-selfcheck-message">
                {node.message}
              </Text>
            ) : null}
          </div>
        </div>
        <div className="plugin-selfcheck-cell plugin-selfcheck-cell--status">
          <SelfCheckStatusBadge status={node.status} />
        </div>
        <div className="plugin-selfcheck-cell plugin-selfcheck-cell--version">
          <Text size="xs" c="dimmed" truncate>
            {node.version || '-'}
          </Text>
        </div>
      </div>
      {hasChildren && expanded
        ? node.children?.map((child) => (
            <SelfCheckRow key={child.key} node={child} level={level + 1} expandedKeys={expandedKeys} onToggle={onToggle} />
          ))
        : null}
    </>
  );
}

export function PluginDiagnosticsWindowApp() {
  const [theme] = useState<DesktopWindowTheme>(() => resolveWindowThemeFromLocation());
  const [report, setReport] = useState<PluginDiagnosticsReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(() => new Set(['platform:whatsapp', 'platform:telegram']));
  const locale = resolveLocale();

  const nodes = useMemo(() => buildTree(report, loading), [report, loading]);
  const flatNodes = useMemo(() => flattenNodes(nodes), [nodes]);
  const leafNodes = useMemo(() => flatNodes.filter((item) => !item.children?.length), [flatNodes]);
  const pluginCount = countPlugins(report, flatNodes);
  const runtimeCount = countRuntimeInstances(report, flatNodes);
  const warningCount = leafNodes.filter((item) => item.status === 'warning').length;
  const errorCount = leafNodes.filter((item) => item.status === 'error').length;
  const skippedCount = leafNodes.filter((item) => item.status === 'skipped').length;
  const overallStatus = loading ? 'checking' : error ? 'error' : aggregateStatus(nodes);
  const hasFeedbackableError = errorCount > 0;

  async function loadReport() {
    setLoading(true);
    setError('');
    setExpandedKeys(new Set(['platform:whatsapp', 'platform:telegram', 'group:common']));
    try {
      const bridge = getBridge();
      if (typeof bridge?.getPluginDiagnosticsReport !== 'function') {
        throw new Error('插件自检接口不可用，请更新客户端后重试。');
      }
      const nextReport = await bridge.getPluginDiagnosticsReport();
      setReport(nextReport);
      setExpandedKeys(new Set());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : String(loadError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadReport();
  }, []);

  function toggleExpanded(key: string) {
    setExpandedKeys((current) => {
      const next = new Set(current);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  async function openFeedback() {
    writeFeedbackDraft(report, nodes);
    const bridge = getBridge();
    if (typeof bridge?.openSupportFeedbackWindow !== 'function') {
      setError('反馈窗口不可用，请在反馈入口手动提交。');
      return;
    }
    try {
      await bridge.openSupportFeedbackWindow({ locale, theme });
    } catch (feedbackError) {
      setError(feedbackError instanceof Error ? feedbackError.message : String(feedbackError));
    }
  }

  return (
    <ThemedWindowShell className="plugin-selfcheck-window-shell" kind="plugin-diagnostics" theme={theme}>
      <section className="plugin-selfcheck-window" role="dialog" aria-modal="false" aria-label="插件自检">
        <header className="plugin-selfcheck-window__header window-drag-region">
          <div className="plugin-selfcheck-window__heading">
            <span className="plugin-selfcheck-window__icon" aria-hidden="true">
              {overallStatus === 'normal' ? <IconCircleCheck size={18} /> : overallStatus === 'error' ? <IconAlertTriangle size={18} /> : <IconCircleDashed size={18} />}
            </span>
            <div>
              <h1>插件自检</h1>
              <p>检查当前社交平台插件、外挂元素和运行状态。</p>
            </div>
          </div>
          <div className="plugin-selfcheck-window__actions window-no-drag">
            <Button
              size="xs"
              variant="light"
              leftSection={<IconRefresh size={14} />}
              loading={loading}
              onClick={() => void loadReport()}
            >
              重新自检
            </Button>
            <ActionIcon
              variant="subtle"
              aria-label="关闭"
              className="plugin-selfcheck-window__close"
              onClick={() => window.close()}
            >
              <IconX size={18} />
            </ActionIcon>
          </div>
        </header>

        <main className="plugin-selfcheck-window__body window-no-drag">
          <Group gap={8} className="plugin-selfcheck-summary">
            <Badge variant="light" color="gray">插件 {pluginCount}</Badge>
            <Badge variant="light" color="gray">运行实例 {runtimeCount}</Badge>
            <Badge variant="light" color={errorCount ? 'red' : warningCount ? 'yellow' : 'green'}>问题 {errorCount + warningCount}</Badge>
            <Badge variant="light" color="gray">跳过 {skippedCount}</Badge>
            <SelfCheckStatusBadge status={overallStatus} />
          </Group>

          {error ? (
            <Box className="plugin-selfcheck-alert plugin-selfcheck-alert--error">
              <IconAlertTriangle size={16} />
              <Text size="sm">{error}</Text>
            </Box>
          ) : null}

          {hasFeedbackableError ? (
            <Box className="plugin-selfcheck-alert plugin-selfcheck-alert--feedback">
              <IconMessageReport size={16} />
              <Text size="sm">检测到插件能力异常，可提交反馈并附上自检结果，便于定位问题。</Text>
              <Button size="xs" variant="light" onClick={() => void openFeedback()}>
                提交反馈
              </Button>
            </Box>
          ) : (
            <Box className="plugin-selfcheck-alert plugin-selfcheck-alert--info">
              <IconInfoCircle size={16} />
              <Text size="sm">未登录对应平台端口时，仅执行基础自检；登录后重新自检可查看完整能力。</Text>
            </Box>
          )}

          <ScrollArea className="plugin-selfcheck-table-scroll" offsetScrollbars>
            <div className="plugin-selfcheck-table" role="treegrid" aria-label="插件自检结果">
              <div className="plugin-selfcheck-row plugin-selfcheck-row--head">
                <div className="plugin-selfcheck-cell plugin-selfcheck-cell--item">自检项目</div>
                <div className="plugin-selfcheck-cell plugin-selfcheck-cell--status">状态</div>
                <div className="plugin-selfcheck-cell plugin-selfcheck-cell--version">版本</div>
              </div>
              {nodes.map((node) => (
                <SelfCheckRow key={node.key} node={node} level={0} expandedKeys={expandedKeys} onToggle={toggleExpanded} />
              ))}
            </div>
          </ScrollArea>
        </main>
      </section>
    </ThemedWindowShell>
  );
}
