import { useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Group,
  SegmentedControl,
  Select,
  Stack,
  Text,
  Textarea
} from '@mantine/core';
import {
  IconCopy,
  IconSearch,
  IconUsersGroup,
  IconX
} from '@tabler/icons-react';
import type {
  DesktopDuplicateFanBatchCheckRequestV1,
  DesktopDuplicateFanBatchCheckResponseV1,
  DesktopDuplicateFanBatchMatchV1,
  DesktopDuplicateFanBatchResultItemV1,
  DesktopDuplicateFanDetectionModeV1,
  DesktopDuplicateFanPlatformV1
} from '@kt4/contracts';
import { themedFieldClassNames, themedSelectClassNames } from './components/shared/themed-mantine';
import {
  ThemedWindowShell,
  resolveWindowTheme,
  resolveWindowThemeFromLocation,
  type DesktopWindowTheme
} from './components/shared/window-appearance';
import {
  DUPLICATE_FAN_BATCH_LIMIT,
  parseDuplicateFanBatchInput,
  type DuplicateFanParsedInputItem
} from './duplicate-fan-batch-input';

type Locale = 'zh-CN' | 'en-US';
type DetectionState = 'idle' | 'loading' | 'success' | 'error';
type UiResultStatus = DesktopDuplicateFanBatchResultItemV1['status'] | 'duplicate';
type CopyTarget = 'clean' | 'duplicate';

interface DuplicateFanDetectionBridgeApi {
  onDuplicateFanDetectionThemeChanged?(listener: (payload: { theme: DesktopWindowTheme }) => void): () => void;
  checkDuplicateFanBatch?(args: DesktopDuplicateFanBatchCheckRequestV1): Promise<DesktopDuplicateFanBatchCheckResponseV1>;
}

interface DuplicateFanContextPayload {
  platform?: DesktopDuplicateFanPlatformV1 | null;
  instanceId?: string | null;
  accountUid?: string | null;
  conversationId?: string | null;
  peerId?: string | null;
  username?: string | null;
  phone?: string | null;
  externalUid?: string | null;
}

interface UiBatchResultItem {
  inputItemId: string;
  sourceIndex: number;
  rawInput: string;
  inputKind: DesktopDuplicateFanBatchResultItemV1['inputKind'] | null;
  platform?: DesktopDuplicateFanPlatformV1;
  normalizedValue: string;
  status: UiResultStatus;
  invalidReason?: string;
  matches: DesktopDuplicateFanBatchMatchV1[];
}

function resolveLocale(value: string | null): Locale {
  return value === 'en-US' ? 'en-US' : 'zh-CN';
}

function trimString(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeDesktopBridgeError(error: unknown) {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  return raw
    .replace(/^Error invoking remote method '[^']+':\s*/i, '')
    .replace(/^Error:\s*/i, '')
    .replace(/^TypeError:\s*/i, '')
    .trim() || 'request_failed';
}

function parseContextPayload(raw: string | null): DuplicateFanContextPayload | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as DuplicateFanContextPayload;
    return {
      platform: parsed.platform === 'whatsapp' || parsed.platform === 'telegram' ? parsed.platform : null,
      instanceId: trimString(parsed.instanceId) || null,
      accountUid: trimString(parsed.accountUid) || null,
      conversationId: trimString(parsed.conversationId) || null,
      peerId: trimString(parsed.peerId) || null,
      username: trimString(parsed.username) || null,
      phone: trimString(parsed.phone) || null,
      externalUid: trimString(parsed.externalUid) || null
    };
  } catch {
    return null;
  }
}

function resolveQueryErrorText(message: string, locale: Locale) {
  switch (message) {
    case 'empty_input':
      return locale === 'zh-CN' ? '请输入待检测内容' : 'Enter content to check';
    case 'platform_required':
    case 'duplicate_fan_batch_platform_required':
      return locale === 'zh-CN' ? '平台 ID 或 username 检测必须先选择平台。' : 'Select a platform before checking platform ID or username.';
    case 'limit_exceeded':
    case 'duplicate_fan_batch_items_limit_exceeded':
      return locale === 'zh-CN' ? `单批最多 ${DUPLICATE_FAN_BATCH_LIMIT} 条有效输入。` : `Up to ${DUPLICATE_FAN_BATCH_LIMIT} valid inputs per batch.`;
    case 'duplicate_fan_auth_required':
      return locale === 'zh-CN' ? '当前登录态不可用，请重新登录后再试。' : 'The current session is unavailable. Sign in again first.';
    case 'unauthorized':
    case 'forbidden':
      return locale === 'zh-CN' ? '当前账号没有重粉检测权限。' : 'The current account has no permission for duplicate-fan detection.';
    default:
      return locale === 'zh-CN' ? '检测失败，请稍后重试' : 'Detection failed. Try again later.';
  }
}

function buildInitialBatchInput(context: DuplicateFanContextPayload | null) {
  const candidates = [
    context?.phone,
    context?.externalUid ?? context?.peerId,
    context?.username
  ]
    .map((item) => trimString(item))
    .filter(Boolean);
  return candidates.join('\n');
}

function resolveInitialDetectionMode(context: DuplicateFanContextPayload | null): DesktopDuplicateFanDetectionModeV1 {
  if (context?.phone) {
    return 'contact';
  }
  if (context?.externalUid || context?.peerId) {
    return 'external_uid';
  }
  if (context?.username) {
    return 'username';
  }
  return 'contact';
}

function buildBatchRequest(args: {
  batchId: string;
  detectionMode: DesktopDuplicateFanDetectionModeV1;
  platform: DesktopDuplicateFanPlatformV1 | '';
  validItems: DesktopDuplicateFanBatchCheckRequestV1['items'];
  context: DuplicateFanContextPayload | null;
}): DesktopDuplicateFanBatchCheckRequestV1 {
  return {
    batchId: args.batchId,
    detectionMode: args.detectionMode,
    platform: args.detectionMode === 'contact' ? undefined : (args.platform || undefined),
    scopeType: 'platform',
    sourceMode: 'manual',
    currentAccountId: args.context?.accountUid ?? undefined,
    currentInstanceId: args.context?.instanceId ?? undefined,
    currentConversationId: args.context?.conversationId ?? undefined,
    items: args.validItems
  };
}

function mergeServerResults(
  parsedItems: DuplicateFanParsedInputItem[],
  response: DesktopDuplicateFanBatchCheckResponseV1
): UiBatchResultItem[] {
  const remoteByInputId = new Map(response.results.map((item) => [item.inputItemId, item]));
  return parsedItems.map((item) => {
    const remote = remoteByInputId.get(item.inputItemId);
    if (item.status === 'invalid' || item.status === 'duplicate') {
      return {
        inputItemId: item.inputItemId,
        sourceIndex: item.sourceIndex,
        rawInput: item.rawInput,
        inputKind: item.inputKind,
        platform: item.platform,
        normalizedValue: item.normalizedValue,
        status: item.status,
        invalidReason: item.invalidReason,
        matches: []
      };
    }
    if (!remote) {
      return {
        inputItemId: item.inputItemId,
        sourceIndex: item.sourceIndex,
        rawInput: item.rawInput,
        inputKind: item.inputKind,
        platform: item.platform,
        normalizedValue: item.normalizedValue,
        status: 'not_hit',
        matches: []
      };
    }
    return {
      inputItemId: remote.inputItemId,
      sourceIndex: remote.sourceIndex,
      rawInput: remote.rawInput,
      inputKind: remote.inputKind,
      platform: remote.platform,
      normalizedValue: remote.normalizedValue,
      status: remote.matches.length > 0 ? 'hit' : remote.status,
      invalidReason: remote.invalidReason,
      matches: remote.matches
    };
  });
}

function buildResultText(items: UiBatchResultItem[]) {
  return items.map((item) => item.rawInput).join('\n');
}

function buildInputClassNames(extraInputClassName?: string) {
  return {
    ...themedFieldClassNames,
    input: extraInputClassName
      ? `${themedFieldClassNames.input} ${extraInputClassName}`
      : themedFieldClassNames.input
  };
}

export function DuplicateFanDetectionWindowApp() {
  const bridge = (window as Window & { kt4Desktop?: DuplicateFanDetectionBridgeApi }).kt4Desktop;
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const locale = resolveLocale(params.get('locale'));
  const initialContext = useMemo(() => parseContextPayload(params.get('context')), [params]);
  const [theme, setTheme] = useState<DesktopWindowTheme>(() => resolveWindowThemeFromLocation());
  const [detectionMode, setDetectionMode] = useState<DesktopDuplicateFanDetectionModeV1>(() => resolveInitialDetectionMode(initialContext));
  const [platform, setPlatform] = useState<DesktopDuplicateFanPlatformV1 | ''>(() => initialContext?.platform ?? '');
  const [batchInput, setBatchInput] = useState(() => buildInitialBatchInput(initialContext));
  const [detectionState, setDetectionState] = useState<DetectionState>('idle');
  const [queryError, setQueryError] = useState<string | null>(null);
  const [copyMessage, setCopyMessage] = useState<string | null>(null);
  const [copyTarget, setCopyTarget] = useState<CopyTarget | null>(null);
  const [resultItems, setResultItems] = useState<UiBatchResultItem[]>([]);

  const platformOptions = useMemo(
    () => [
      { value: 'whatsapp', label: 'WhatsApp' },
      { value: 'telegram', label: 'Telegram' }
    ],
    []
  );

  const detectionModeOptions = useMemo(
    () => [
      { value: 'contact', label: locale === 'zh-CN' ? '联系方式' : 'Contact' },
      { value: 'external_uid', label: locale === 'zh-CN' ? '平台 ID' : 'Platform ID' },
      { value: 'username', label: 'Username' }
    ],
    [locale]
  );

  const serviceReady = Boolean(bridge?.checkDuplicateFanBatch);
  const parseResult = useMemo(
    () => parseDuplicateFanBatchInput({
      value: batchInput,
      detectionMode,
      platform: platform || undefined,
      locale
    }),
    [batchInput, detectionMode, platform, locale]
  );
  const needsPlatform = detectionMode === 'external_uid' || detectionMode === 'username';

  const cleanItems = useMemo(
    () => resultItems.filter((item) => item.status === 'not_hit' && item.matches.length === 0),
    [resultItems]
  );
  const duplicateItems = useMemo(
    () => resultItems.filter((item) => item.status === 'hit' || item.matches.length > 0),
    [resultItems]
  );
  const cleanText = useMemo(() => buildResultText(cleanItems), [cleanItems]);
  const duplicateText = useMemo(() => buildResultText(duplicateItems), [duplicateItems]);

  const helperText = !serviceReady
    ? locale === 'zh-CN'
      ? '当前客户端未接入重粉检测服务。'
      : 'The duplicate-fan service bridge is unavailable.'
    : needsPlatform && !platform
      ? locale === 'zh-CN'
        ? '平台 ID 和 username 需要先选择平台。'
        : 'Select a platform before checking platform ID or username.'
      : parseResult.stats.overLimit
        ? locale === 'zh-CN'
          ? `单批最多 ${DUPLICATE_FAN_BATCH_LIMIT} 条有效输入。`
          : `Up to ${DUPLICATE_FAN_BATCH_LIMIT} valid inputs per batch.`
        : locale === 'zh-CN'
          ? '仅有效且去重后的唯一标识会提交检测。'
          : 'Only valid and deduplicated identifiers are submitted.';

  const queryStatusText = detectionState === 'loading'
    ? locale === 'zh-CN'
      ? '正在检测'
      : 'Checking'
    : detectionState === 'success'
      ? locale === 'zh-CN'
        ? '检测完成'
        : 'Detection complete'
      : detectionState === 'error' && queryError
        ? resolveQueryErrorText(queryError, locale)
        : helperText;

  const resetResults = () => {
    setDetectionState('idle');
    setQueryError(null);
    setCopyMessage(null);
    setCopyTarget(null);
    setResultItems([]);
  };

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

  const handleRunDetection = async () => {
    if (detectionState === 'loading') {
      return;
    }
    if (!bridge?.checkDuplicateFanBatch) {
      setDetectionState('error');
      setQueryError('duplicate_fan_service_unavailable');
      return;
    }
    if (needsPlatform && !platform) {
      setDetectionState('error');
      setQueryError('platform_required');
      return;
    }
    if (parseResult.stats.overLimit) {
      setDetectionState('error');
      setQueryError('limit_exceeded');
      return;
    }
    if (parseResult.stats.valid === 0) {
      setDetectionState('error');
      setQueryError('empty_input');
      return;
    }

    const batchId = `desktop-batch-${Date.now()}`;
    setDetectionState('loading');
    setQueryError(null);
    setCopyMessage(null);
    setCopyTarget(null);
    try {
      const response = await bridge.checkDuplicateFanBatch(
        buildBatchRequest({
          batchId,
          detectionMode,
          platform,
          validItems: parseResult.validItems,
          context: initialContext
        })
      );
      setResultItems(mergeServerResults(parseResult.items, response));
      setDetectionState('success');
    } catch (error) {
      setDetectionState('error');
      setResultItems([]);
      setQueryError(normalizeDesktopBridgeError(error));
    }
  };

  const handleCopyResult = async (target: CopyTarget, text: string) => {
    setCopyTarget(target);
    setCopyMessage(null);
    if (!text.trim()) {
      setCopyMessage(locale === 'zh-CN' ? '暂无可复制内容' : 'Nothing to copy');
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopyMessage(locale === 'zh-CN' ? '已复制' : 'Copied');
    } catch {
      setCopyMessage(locale === 'zh-CN' ? '复制失败，请手动复制' : 'Copy failed. Copy manually instead.');
    }
  };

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
                  ? '批量输入唯一标识，快速分流无重粉和重粉名单。'
                  : 'Paste identifiers in bulk and split clean and duplicate results.'}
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
          <Stack gap="sm" className="duplicate-fan-window__content">
            <div className="duplicate-fan-window__workspace">
              <section className="duplicate-fan-window__section duplicate-fan-window__input-panel">
                <Stack gap="sm">
                  <Group justify="space-between" align="flex-start" gap="sm">
                    <div>
                      <h2>{locale === 'zh-CN' ? '待检测内容' : 'Inputs to check'}</h2>
                      <p>
                        {locale === 'zh-CN'
                          ? '一行一条，也支持逗号或分号分隔。'
                          : 'One per line. Comma and semicolon separators also work.'}
                      </p>
                    </div>
                    <Badge variant="light" color="green">
                      {locale === 'zh-CN' ? `有效 ${parseResult.stats.valid}` : `Valid ${parseResult.stats.valid}`}
                    </Badge>
                  </Group>

                  <SegmentedControl
                    value={detectionMode}
                    onChange={(value) => {
                      setDetectionMode(value as DesktopDuplicateFanDetectionModeV1);
                      resetResults();
                    }}
                    data={detectionModeOptions}
                    className="duplicate-fan-window__mode-control"
                    fullWidth
                  />

                  {detectionMode !== 'contact' ? (
                    <Select
                      label={locale === 'zh-CN' ? '平台' : 'Platform'}
                      data={platformOptions}
                      value={platform}
                      onChange={(value) => {
                        setPlatform((value as DesktopDuplicateFanPlatformV1 | null) ?? '');
                        resetResults();
                      }}
                      placeholder={locale === 'zh-CN' ? '选择平台' : 'Select platform'}
                      classNames={themedSelectClassNames}
                      allowDeselect
                    />
                  ) : null}

                  <Textarea
                    minRows={13}
                    maxRows={18}
                    autosize
                    value={batchInput}
                    onChange={(event) => {
                      setBatchInput(event.currentTarget.value);
                      resetResults();
                    }}
                    placeholder={
                      detectionMode === 'contact'
                        ? (locale === 'zh-CN' ? '13800138000\nuser@example.com' : '13800138000\nuser@example.com')
                        : detectionMode === 'external_uid'
                          ? (locale === 'zh-CN' ? '一行一个平台 ID' : 'One platform ID per line')
                          : (locale === 'zh-CN' ? '@username\nusername2' : '@username\nusername2')
                    }
                    classNames={buildInputClassNames('duplicate-fan-window__textarea-input')}
                  />

                  <Group gap="xs" className="duplicate-fan-window__stat-row">
                    <Badge variant="light" color="blue">{locale === 'zh-CN' ? `共 ${parseResult.stats.total}` : `Total ${parseResult.stats.total}`}</Badge>
                    <Badge variant="light" color="green">{locale === 'zh-CN' ? `有效 ${parseResult.stats.valid}` : `Valid ${parseResult.stats.valid}`}</Badge>
                    <Badge variant="light" color="yellow">{locale === 'zh-CN' ? `去重 ${parseResult.stats.duplicate}` : `Deduped ${parseResult.stats.duplicate}`}</Badge>
                    <Badge variant="light" color="gray">{locale === 'zh-CN' ? `忽略 ${parseResult.stats.invalid}` : `Ignored ${parseResult.stats.invalid}`}</Badge>
                  </Group>

                  <Text size="sm" c="dimmed" className="duplicate-fan-window__note">
                    {queryStatusText}
                  </Text>
                </Stack>
              </section>

              <div className="duplicate-fan-window__output-panel">
                <ResultPanel
                  locale={locale}
                  title={locale === 'zh-CN' ? '无重粉' : 'No duplicate'}
                  text={cleanText}
                  tone="clean"
                  copyLabel={copyTarget === 'clean' && copyMessage ? copyMessage : null}
                  onCopy={() => void handleCopyResult('clean', cleanText)}
                />
                <ResultPanel
                  locale={locale}
                  title={locale === 'zh-CN' ? '重粉' : 'Duplicate'}
                  text={duplicateText}
                  tone="duplicate"
                  copyLabel={copyTarget === 'duplicate' && copyMessage ? copyMessage : null}
                  onCopy={() => void handleCopyResult('duplicate', duplicateText)}
                />
              </div>
            </div>

            <Group justify="space-between" align="center" className="duplicate-fan-window__action-bar">
              <Text size="sm" c="dimmed" className="duplicate-fan-window__action-hint">
                {locale === 'zh-CN'
                  ? '重粉只按唯一标识 100% 命中判定；无法检测内容不会进入结果。'
                  : 'Duplicates require exact identifier hits. Invalid inputs are excluded from results.'}
              </Text>
              <Group justify="flex-end">
                <Button variant="default" onClick={() => window.close()}>
                  {locale === 'zh-CN' ? '关闭' : 'Close'}
                </Button>
                <Button
                  leftSection={<IconSearch size={16} />}
                  loading={detectionState === 'loading'}
                  onClick={() => void handleRunDetection()}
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

function ResultPanel(props: {
  locale: Locale;
  title: string;
  text: string;
  tone: 'clean' | 'duplicate';
  copyLabel: string | null;
  onCopy: () => void;
}) {
  return (
    <section className="duplicate-fan-window__section duplicate-fan-window__result-panel" data-tone={props.tone}>
      <Stack gap="xs">
        <Group justify="space-between" align="center" gap="sm" wrap="nowrap" className="duplicate-fan-window__result-panel-header">
          <div className="duplicate-fan-window__result-header-text">
            <h2>{props.title}</h2>
          </div>
          <Button
            size="xs"
            variant="light"
            leftSection={<IconCopy size={14} />}
            onClick={props.onCopy}
          >
            {props.copyLabel ?? (props.locale === 'zh-CN' ? '复制' : 'Copy')}
          </Button>
        </Group>
        <Textarea
          minRows={6}
          maxRows={8}
          autosize
          readOnly
          value={props.text}
          placeholder={props.locale === 'zh-CN' ? '暂无结果' : 'No results'}
          classNames={buildInputClassNames('duplicate-fan-window__result-textarea-input')}
        />
      </Stack>
    </section>
  );
}
