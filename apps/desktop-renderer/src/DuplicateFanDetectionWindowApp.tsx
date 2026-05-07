import { useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Divider,
  Group,
  Loader,
  Paper,
  SegmentedControl,
  Select,
  Stack,
  Text,
  Textarea,
  TextInput
} from '@mantine/core';
import {
  IconAlertCircle,
  IconChecks,
  IconCopy,
  IconListCheck,
  IconSearch,
  IconUsersGroup,
  IconX
} from '@tabler/icons-react';
import type {
  DesktopDuplicateFanActionV1,
  DesktopDuplicateFanApplyDecisionRequestV1,
  DesktopDuplicateFanApplyDecisionResponseV1,
  DesktopDuplicateFanBatchCheckRequestV1,
  DesktopDuplicateFanBatchCheckResponseV1,
  DesktopDuplicateFanBatchMatchV1,
  DesktopDuplicateFanBatchResultItemV1,
  DesktopDuplicateFanDetectionModeV1,
  DesktopDuplicateFanPlatformV1,
  DesktopDuplicateFanTargetRefV1
} from '@kt4/contracts';
import { themedFieldClassNames } from './components/shared/themed-mantine';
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
type ResultFilter = 'all' | 'hit' | 'not_hit' | 'invalid' | 'processed';
type UiResultStatus = DesktopDuplicateFanBatchResultItemV1['status'] | 'duplicate' | 'processed';

interface DuplicateFanDetectionBridgeApi {
  onDuplicateFanDetectionThemeChanged?(listener: (payload: { theme: DesktopWindowTheme }) => void): () => void;
  checkDuplicateFanBatch?(args: DesktopDuplicateFanBatchCheckRequestV1): Promise<DesktopDuplicateFanBatchCheckResponseV1>;
  applyDuplicateFanDecision?(
    args: DesktopDuplicateFanApplyDecisionRequestV1
  ): Promise<DesktopDuplicateFanApplyDecisionResponseV1>;
}

interface DuplicateFanContextPayload {
  platform?: DesktopDuplicateFanPlatformV1 | null;
  instanceId?: string | null;
  accountDisplayName?: string | null;
  accountUid?: string | null;
  conversationId?: string | null;
  peerId?: string | null;
  conversationTitle?: string | null;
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
      accountDisplayName: trimString(parsed.accountDisplayName) || null,
      accountUid: trimString(parsed.accountUid) || null,
      conversationId: trimString(parsed.conversationId) || null,
      peerId: trimString(parsed.peerId) || null,
      conversationTitle: trimString(parsed.conversationTitle) || null,
      username: trimString(parsed.username) || null,
      phone: trimString(parsed.phone) || null,
      externalUid: trimString(parsed.externalUid) || null
    };
  } catch {
    return null;
  }
}

function renderPlatformLabel(platform: DesktopDuplicateFanPlatformV1 | '' | null | undefined, locale: Locale) {
  if (platform === 'whatsapp') {
    return 'WhatsApp';
  }
  if (platform === 'telegram') {
    return 'Telegram';
  }
  return locale === 'zh-CN' ? '无平台' : 'No platform';
}

function formatSupportDate(value: string | null | undefined, locale: Locale) {
  if (!value) {
    return locale === 'zh-CN' ? '暂无' : 'N/A';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat(locale === 'zh-CN' ? 'zh-CN' : 'en-US', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

function resolveInputKindLabel(value: UiBatchResultItem['inputKind'], locale: Locale) {
  if (value === 'phone') {
    return locale === 'zh-CN' ? '手机号' : 'Phone';
  }
  if (value === 'email') {
    return 'Email';
  }
  if (value === 'external_uid') {
    return locale === 'zh-CN' ? '平台唯一 ID' : 'Platform ID';
  }
  if (value === 'username') {
    return 'Username';
  }
  return locale === 'zh-CN' ? '未识别' : 'Unknown';
}

function resolveStatusLabel(value: UiResultStatus, locale: Locale) {
  if (value === 'hit') {
    return locale === 'zh-CN' ? '命中重粉' : 'Duplicate hit';
  }
  if (value === 'not_hit') {
    return locale === 'zh-CN' ? '未命中' : 'Not hit';
  }
  if (value === 'duplicate') {
    return locale === 'zh-CN' ? '重复输入' : 'Duplicate input';
  }
  if (value === 'processed') {
    return locale === 'zh-CN' ? '已处理' : 'Processed';
  }
  return locale === 'zh-CN' ? '无效' : 'Invalid';
}

function resolveStatusColor(value: UiResultStatus) {
  if (value === 'hit') {
    return 'red';
  }
  if (value === 'not_hit') {
    return 'green';
  }
  if (value === 'processed') {
    return 'blue';
  }
  if (value === 'duplicate') {
    return 'yellow';
  }
  return 'gray';
}

function resolveVisibilityLabel(value: DesktopDuplicateFanBatchMatchV1['visibility'], locale: Locale) {
  if (value === 'hidden') {
    return locale === 'zh-CN' ? '不可见' : 'Hidden';
  }
  if (value === 'masked') {
    return locale === 'zh-CN' ? '脱敏' : 'Masked';
  }
  return locale === 'zh-CN' ? '明文' : 'Plain';
}

function resolveDecisionStatusLabel(value: DesktopDuplicateFanBatchMatchV1['decisionStatus'], locale: Locale) {
  if (value === 'processed' || value === 'confirmed_duplicate') {
    return locale === 'zh-CN' ? '已处理' : 'Processed';
  }
  if (value === 'ignored') {
    return locale === 'zh-CN' ? '已忽略' : 'Ignored';
  }
  return locale === 'zh-CN' ? '未处理' : 'Unprocessed';
}

function resolveQueryErrorText(message: string, locale: Locale) {
  switch (message) {
    case 'duplicate_fan_auth_required':
      return locale === 'zh-CN' ? '当前登录态不可用，请先重新登录客户端。' : 'The current session is unavailable. Sign in again first.';
    case 'duplicate_fan_service_unavailable':
      return locale === 'zh-CN' ? '重粉检测服务当前不可用。' : 'The duplicate-fan service is unavailable right now.';
    case 'duplicate_fan_batch_items_required':
      return locale === 'zh-CN' ? '请先输入至少一条有效手机号、邮箱、平台唯一 ID 或 username。' : 'Enter at least one valid phone, email, platform ID, or username.';
    case 'duplicate_fan_batch_items_limit_exceeded':
      return locale === 'zh-CN' ? `单批最多 ${DUPLICATE_FAN_BATCH_LIMIT} 条有效输入。` : `Up to ${DUPLICATE_FAN_BATCH_LIMIT} valid inputs per batch.`;
    case 'duplicate_fan_batch_platform_required':
      return locale === 'zh-CN' ? '平台唯一 ID 和 username 检测必须先选择平台。' : 'Select a platform before checking platform ID or username.';
    case 'unauthorized':
    case 'forbidden':
      return locale === 'zh-CN' ? '当前账号没有重粉检测权限。' : 'The current account has no permission for duplicate-fan detection.';
    default:
      return locale === 'zh-CN' ? `检测失败：${message}` : `Detection failed: ${message}`;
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

function buildDecisionSourceTarget(
  item: UiBatchResultItem,
  match: DesktopDuplicateFanBatchMatchV1
): DesktopDuplicateFanTargetRefV1 | undefined {
  const platform = item.platform ?? match.platform ?? match.candidateTarget.platform;
  if (!platform || !item.inputKind || !item.normalizedValue) {
    return undefined;
  }
  const sourceTarget: DesktopDuplicateFanTargetRefV1 = {
    platform
  };
  switch (item.inputKind) {
    case 'phone':
      sourceTarget.phone = item.normalizedValue;
      break;
    case 'email':
      sourceTarget.email = item.normalizedValue;
      break;
    case 'external_uid':
      sourceTarget.externalUid = item.normalizedValue;
      break;
    case 'username':
      sourceTarget.username = item.normalizedValue;
      break;
    default:
      return undefined;
  }
  return sourceTarget;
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
      status: remote.matches.some((match) => match.decisionStatus === 'processed' || match.decisionStatus === 'confirmed_duplicate')
        ? 'processed'
        : remote.status,
      invalidReason: remote.invalidReason,
      matches: remote.matches
    };
  });
}

function patchMatchDecision(
  items: UiBatchResultItem[],
  inputItemId: string,
  matchId: string,
  next: DesktopDuplicateFanApplyDecisionResponseV1
): UiBatchResultItem[] {
  return items.map((item) => {
    if (item.inputItemId !== inputItemId) {
      return item;
    }
    const matches = item.matches.map((match) => (
      match.matchId === matchId
        ? {
            ...match,
            decisionStatus: next.decisionStatus,
            note: next.note ?? match.note
          }
        : match
    ));
    return {
      ...item,
      status: matches.some((match) => match.decisionStatus === 'processed' || match.decisionStatus === 'confirmed_duplicate')
        ? 'processed'
        : item.status,
      matches
    };
  });
}

function buildCopyText(item: UiBatchResultItem, match: DesktopDuplicateFanBatchMatchV1, locale: Locale) {
  const lines = [
    `${resolveInputKindLabel(item.inputKind, locale)}: ${item.normalizedValue || item.rawInput}`,
    `${locale === 'zh-CN' ? '客户' : 'Customer'}: ${match.customerName || (locale === 'zh-CN' ? '不可见' : 'Hidden')}`,
    `${locale === 'zh-CN' ? '社交账号' : 'Social account'}: ${match.socialAccountName || match.candidateTarget.displayName || '-'}`,
    `${locale === 'zh-CN' ? '业务用户' : 'Business user'}: ${match.ownerDisplayName || '-'}`,
    `${locale === 'zh-CN' ? '可见性' : 'Visibility'}: ${resolveVisibilityLabel(match.visibility, locale)}`
  ];
  return lines.join('\n');
}

export function DuplicateFanDetectionWindowApp() {
  const bridge = (window as Window & { kt4Desktop?: DuplicateFanDetectionBridgeApi }).kt4Desktop;
  const params = new URLSearchParams(window.location.search);
  const locale = resolveLocale(params.get('locale'));
  const initialContext = useMemo(() => parseContextPayload(params.get('context')), [params]);
  const [theme, setTheme] = useState<DesktopWindowTheme>(() => resolveWindowThemeFromLocation());
  const [detectionMode, setDetectionMode] = useState<DesktopDuplicateFanDetectionModeV1>(() => resolveInitialDetectionMode(initialContext));
  const [platform, setPlatform] = useState<DesktopDuplicateFanPlatformV1 | ''>(() => initialContext?.platform ?? '');
  const [batchInput, setBatchInput] = useState(() => buildInitialBatchInput(initialContext));
  const [detectionState, setDetectionState] = useState<DetectionState>('idle');
  const [queryError, setQueryError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionKey, setActionKey] = useState<string | null>(null);
  const [resultItems, setResultItems] = useState<UiBatchResultItem[]>([]);
  const [serverResult, setServerResult] = useState<DesktopDuplicateFanBatchCheckResponseV1 | null>(null);
  const [selectedInputItemId, setSelectedInputItemId] = useState<string | null>(null);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [filter, setFilter] = useState<ResultFilter>('all');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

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

  const serviceReady = Boolean(bridge?.checkDuplicateFanBatch) && Boolean(bridge?.applyDuplicateFanDecision);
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
  const canRunDetection = serviceReady && parseResult.stats.valid > 0 && !parseResult.stats.overLimit && (!needsPlatform || Boolean(platform));
  const selectedItem = resultItems.find((item) => item.inputItemId === selectedInputItemId) ?? resultItems[0] ?? null;
  const selectedMatch = selectedItem?.matches.find((match) => match.matchId === selectedMatchId) ?? selectedItem?.matches[0] ?? null;

  const filteredResultItems = useMemo(
    () => resultItems.filter((item) => {
      if (filter === 'all') {
        return true;
      }
      return item.status === filter;
    }),
    [resultItems, filter]
  );

  const resultStats = useMemo(() => ({
    all: resultItems.length,
    hit: resultItems.filter((item) => item.status === 'hit').length,
    not_hit: resultItems.filter((item) => item.status === 'not_hit').length,
    invalid: resultItems.filter((item) => item.status === 'invalid' || item.status === 'duplicate').length,
    processed: resultItems.filter((item) => item.status === 'processed').length
  }), [resultItems]);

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

  useEffect(() => {
    if (!resultItems.length) {
      setSelectedInputItemId(null);
      setSelectedMatchId(null);
      return;
    }
    if (!selectedInputItemId || !resultItems.some((item) => item.inputItemId === selectedInputItemId)) {
      const firstHit = resultItems.find((item) => item.matches.length > 0) ?? resultItems[0];
      setSelectedInputItemId(firstHit.inputItemId);
      setSelectedMatchId(firstHit.matches[0]?.matchId ?? null);
    }
  }, [resultItems, selectedInputItemId]);

  useEffect(() => {
    if (!selectedItem?.matches.length) {
      setSelectedMatchId(null);
      return;
    }
    if (!selectedMatchId || !selectedItem.matches.some((match) => match.matchId === selectedMatchId)) {
      setSelectedMatchId(selectedItem.matches[0]?.matchId ?? null);
    }
  }, [selectedItem, selectedMatchId]);

  const handleRunDetection = async () => {
    if (!bridge?.checkDuplicateFanBatch || !canRunDetection) {
      return;
    }
    const batchId = `desktop-batch-${Date.now()}`;
    setDetectionState('loading');
    setQueryError(null);
    setActionError(null);
    setActionMessage(null);
    setServerResult(null);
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
      const merged = mergeServerResults(parseResult.items, response);
      setServerResult(response);
      setResultItems(merged);
      const firstHit = merged.find((item) => item.matches.length > 0) ?? merged[0] ?? null;
      setSelectedInputItemId(firstHit?.inputItemId ?? null);
      setSelectedMatchId(firstHit?.matches[0]?.matchId ?? null);
      setDetectionState('success');
    } catch (error) {
      setDetectionState('error');
      setServerResult(null);
      setResultItems([]);
      setSelectedInputItemId(null);
      setSelectedMatchId(null);
      setQueryError(normalizeDesktopBridgeError(error));
    }
  };

  const applyDecision = async (action: DesktopDuplicateFanActionV1) => {
    if (!bridge?.applyDuplicateFanDecision || !serverResult || !selectedItem || !selectedMatch) {
      return;
    }
    const noteKey = `${selectedItem.inputItemId}:${selectedMatch.matchId}`;
    const note = trimString(noteDrafts[noteKey]);
    if (action === 'add_note' && !note) {
      setActionError(locale === 'zh-CN' ? '请先填写备注。' : 'Fill in the note first.');
      return;
    }
    setActionKey(noteKey);
    setActionError(null);
    setActionMessage(null);
    try {
      const response = await bridge.applyDuplicateFanDecision({
        batchId: serverResult.batchId,
        sourceIndex: selectedItem.sourceIndex,
        inputItemId: selectedItem.inputItemId,
        matchId: selectedMatch.matchId,
        sourceTarget: buildDecisionSourceTarget(selectedItem, selectedMatch),
        candidateTarget: selectedMatch.candidateTarget,
        action,
        note: note || undefined
      });
      setResultItems((current) => patchMatchDecision(current, selectedItem.inputItemId, selectedMatch.matchId, response));
      if (response.note !== undefined) {
        setNoteDrafts((current) => ({
          ...current,
          [noteKey]: response.note ?? ''
        }));
      }
      setActionMessage(
        action === 'ignore'
          ? (locale === 'zh-CN' ? '已忽略本次命中。' : 'Ignored for this batch.')
          : action === 'add_note'
            ? (locale === 'zh-CN' ? '备注已保存。' : 'The note has been saved.')
            : (locale === 'zh-CN' ? '已标记处理。' : 'Marked as processed.')
      );
    } catch (error) {
      setActionError(resolveQueryErrorText(normalizeDesktopBridgeError(error), locale));
    } finally {
      setActionKey(null);
    }
  };

  const handleCopyMatch = async () => {
    if (!selectedItem || !selectedMatch) {
      return;
    }
    try {
      await navigator.clipboard.writeText(buildCopyText(selectedItem, selectedMatch, locale));
      setActionError(null);
      setActionMessage(locale === 'zh-CN' ? '命中信息已复制。' : 'Match details copied.');
    } catch {
      setActionError(locale === 'zh-CN' ? '复制失败，请手动复制。' : 'Copy failed. Copy manually instead.');
    }
  };

  const helperText = !serviceReady
    ? locale === 'zh-CN'
      ? '当前客户端还没有接到正式批量检测 bridge。'
      : 'The desktop bridge for formal batch detection is unavailable.'
    : needsPlatform && !platform
      ? locale === 'zh-CN'
        ? '平台唯一 ID 和 username 检测必须先选择平台。'
        : 'Select a platform before checking platform ID or username.'
      : parseResult.stats.overLimit
        ? locale === 'zh-CN'
          ? `单批最多 ${DUPLICATE_FAN_BATCH_LIMIT} 条有效输入，请拆分后检测。`
          : `Up to ${DUPLICATE_FAN_BATCH_LIMIT} valid inputs per batch. Split and retry.`
        : parseResult.stats.valid === 0
          ? locale === 'zh-CN'
            ? '请输入手机号、邮箱、平台唯一 ID 或 username。无效输入不会提交。'
            : 'Enter phone, email, platform ID, or username. Invalid inputs are not submitted.'
          : locale === 'zh-CN'
            ? '仅提交有效且去重后的唯一标识。'
            : 'Only valid and deduplicated identifiers are submitted.';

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
                  ? '批量粘贴唯一标识，按确定性规则检测是否已存在客户或社交关系。'
                  : 'Paste identifiers in bulk and check deterministic duplicate hits.'}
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
          <Stack gap="md">
            <Paper withBorder className="duplicate-fan-window__section">
              <Stack gap="md">
                <Group justify="space-between" align="flex-start" gap="sm">
                  <div>
                    <h2>{locale === 'zh-CN' ? '批量输入' : 'Batch input'}</h2>
                    <p>
                      {locale === 'zh-CN'
                        ? '支持换行、空格、逗号、分号或从表格复制粘贴。联系方式可混合手机号和邮箱。'
                        : 'Supports newline, spaces, commas, semicolons, and spreadsheet paste. Contact mode accepts phones and emails together.'}
                    </p>
                  </div>
                  <Badge variant="light">
                    {locale === 'zh-CN' ? `有效 ${parseResult.stats.valid}` : `Valid ${parseResult.stats.valid}`}
                  </Badge>
                </Group>

                <SegmentedControl
                  value={detectionMode}
                  onChange={(value) => {
                    setDetectionMode(value as DesktopDuplicateFanDetectionModeV1);
                    setQueryError(null);
                    setActionMessage(null);
                    setActionError(null);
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
                    onChange={(value) => setPlatform((value as DesktopDuplicateFanPlatformV1 | null) ?? '')}
                    placeholder={locale === 'zh-CN' ? '选择平台' : 'Select platform'}
                    classNames={themedFieldClassNames}
                    allowDeselect
                  />
                ) : null}

                <Textarea
                  label={locale === 'zh-CN' ? '待检测内容' : 'Inputs to check'}
                  minRows={8}
                  maxRows={14}
                  autosize
                  value={batchInput}
                  onChange={(event) => {
                    setBatchInput(event.currentTarget.value);
                    setDetectionState('idle');
                    setQueryError(null);
                    setActionError(null);
                    setActionMessage(null);
                  }}
                  placeholder={
                    detectionMode === 'contact'
                      ? (locale === 'zh-CN' ? '一行一个手机号或邮箱，也可用逗号、分号分隔' : 'One phone or email per line, comma or semicolon also works')
                      : detectionMode === 'external_uid'
                        ? (locale === 'zh-CN' ? '一行一个平台唯一 ID' : 'One platform ID per line')
                        : (locale === 'zh-CN' ? '一行一个 username，例如 @name' : 'One username per line, e.g. @name')
                  }
                  classNames={themedFieldClassNames}
                />

                <Group gap="xs">
                  <Badge variant="light" color="blue">{locale === 'zh-CN' ? `总计 ${parseResult.stats.total}` : `Total ${parseResult.stats.total}`}</Badge>
                  <Badge variant="light" color="green">{locale === 'zh-CN' ? `有效 ${parseResult.stats.valid}` : `Valid ${parseResult.stats.valid}`}</Badge>
                  <Badge variant="light" color="yellow">{locale === 'zh-CN' ? `重复 ${parseResult.stats.duplicate}` : `Duplicate ${parseResult.stats.duplicate}`}</Badge>
                  <Badge variant="light" color="gray">{locale === 'zh-CN' ? `无效 ${parseResult.stats.invalid}` : `Invalid ${parseResult.stats.invalid}`}</Badge>
                </Group>

                <Text size="sm" c="dimmed" className="duplicate-fan-window__note">
                  {helperText}
                </Text>
              </Stack>
            </Paper>

            <Paper withBorder className="duplicate-fan-window__section">
              <Stack gap="sm">
                <Group justify="space-between" align="center">
                  <h2>{locale === 'zh-CN' ? '解析预览' : 'Parsed preview'}</h2>
                  <Badge variant="outline">
                    {locale === 'zh-CN' ? `上限 ${DUPLICATE_FAN_BATCH_LIMIT}` : `Limit ${DUPLICATE_FAN_BATCH_LIMIT}`}
                  </Badge>
                </Group>
                {parseResult.items.length === 0 ? (
                  <Text size="sm" c="dimmed">
                    {locale === 'zh-CN' ? '暂无输入。' : 'No input yet.'}
                  </Text>
                ) : (
                  <div className="duplicate-fan-window__preview-list">
                    {parseResult.items.slice(0, 24).map((item) => (
                      <div key={item.inputItemId} className="duplicate-fan-window__preview-row" data-status={item.status}>
                        <div className="duplicate-fan-window__preview-main">
                          <strong>{item.rawInput}</strong>
                          <span>{item.normalizedValue || item.invalidReason || '-'}</span>
                        </div>
                        <Group gap="xs" wrap="nowrap">
                          <Badge variant="outline">{resolveInputKindLabel(item.inputKind, locale)}</Badge>
                          <Badge variant="light" color={item.status === 'valid' ? 'green' : item.status === 'duplicate' ? 'yellow' : 'gray'}>
                            {item.status === 'valid'
                              ? (locale === 'zh-CN' ? '可检测' : 'Valid')
                              : item.status === 'duplicate'
                                ? (locale === 'zh-CN' ? '重复' : 'Duplicate')
                                : (locale === 'zh-CN' ? '无效' : 'Invalid')}
                          </Badge>
                        </Group>
                      </div>
                    ))}
                    {parseResult.items.length > 24 ? (
                      <Text size="sm" c="dimmed">
                        {locale === 'zh-CN'
                          ? `还有 ${parseResult.items.length - 24} 条未在预览中展开。`
                          : `${parseResult.items.length - 24} more inputs are hidden in preview.`}
                      </Text>
                    ) : null}
                  </div>
                )}
              </Stack>
            </Paper>

            {detectionState === 'error' && queryError ? (
              <Paper withBorder className="duplicate-fan-window__section duplicate-fan-window__status-card" data-tone="danger">
                <Group gap="sm" align="flex-start" wrap="nowrap">
                  <span className="duplicate-fan-window__status-icon" aria-hidden="true">
                    <IconAlertCircle size={16} />
                  </span>
                  <div>
                    <h3>{locale === 'zh-CN' ? '检测失败' : 'Detection failed'}</h3>
                    <p>{resolveQueryErrorText(queryError, locale)}</p>
                  </div>
                </Group>
              </Paper>
            ) : null}

            {detectionState === 'loading' ? (
              <Paper withBorder className="duplicate-fan-window__section duplicate-fan-window__status-card">
                <Group gap="sm" wrap="nowrap">
                  <Loader size="sm" />
                  <div>
                    <h3>{locale === 'zh-CN' ? '正在批量检测' : 'Running batch detection'}</h3>
                    <p>
                      {locale === 'zh-CN'
                        ? '正在请求正式批量检测接口。'
                        : 'The window is requesting the formal batch detection API.'}
                    </p>
                  </div>
                </Group>
              </Paper>
            ) : null}

            {resultItems.length ? (
              <Paper withBorder className="duplicate-fan-window__section duplicate-fan-window__result-shell">
                <Stack gap="md">
                  <Group justify="space-between" align="flex-start" gap="sm">
                    <div>
                      <h2>{locale === 'zh-CN' ? '检测结果' : 'Detection results'}</h2>
                      <p>
                        {locale === 'zh-CN'
                          ? `已检测 ${serverResult?.summary.submitted ?? parseResult.stats.valid} 条有效输入，命中 ${resultStats.hit} 条。`
                          : `${serverResult?.summary.submitted ?? parseResult.stats.valid} valid inputs checked, ${resultStats.hit} hit.`}
                      </p>
                    </div>
                    <Group gap="xs">
                      <Button size="xs" variant={filter === 'all' ? 'filled' : 'light'} onClick={() => setFilter('all')}>
                        {locale === 'zh-CN' ? `全部 ${resultStats.all}` : `All ${resultStats.all}`}
                      </Button>
                      <Button size="xs" variant={filter === 'hit' ? 'filled' : 'light'} onClick={() => setFilter('hit')}>
                        {locale === 'zh-CN' ? `命中 ${resultStats.hit}` : `Hit ${resultStats.hit}`}
                      </Button>
                      <Button size="xs" variant={filter === 'not_hit' ? 'filled' : 'light'} onClick={() => setFilter('not_hit')}>
                        {locale === 'zh-CN' ? `未命中 ${resultStats.not_hit}` : `Not hit ${resultStats.not_hit}`}
                      </Button>
                      <Button size="xs" variant={filter === 'invalid' ? 'filled' : 'light'} onClick={() => setFilter('invalid')}>
                        {locale === 'zh-CN' ? `无效 ${resultStats.invalid}` : `Invalid ${resultStats.invalid}`}
                      </Button>
                      <Button size="xs" variant={filter === 'processed' ? 'filled' : 'light'} onClick={() => setFilter('processed')}>
                        {locale === 'zh-CN' ? `已处理 ${resultStats.processed}` : `Processed ${resultStats.processed}`}
                      </Button>
                    </Group>
                  </Group>

                  <div className="duplicate-fan-window__result-grid">
                    <div className="duplicate-fan-window__result-list">
                      {filteredResultItems.map((item) => {
                        const selected = item.inputItemId === selectedItem?.inputItemId;
                        return (
                          <button
                            key={item.inputItemId}
                            type="button"
                            className="duplicate-fan-window__result-card"
                            data-selected={selected ? 'true' : undefined}
                            onClick={() => {
                              setSelectedInputItemId(item.inputItemId);
                              setSelectedMatchId(item.matches[0]?.matchId ?? null);
                              setActionError(null);
                              setActionMessage(null);
                            }}
                          >
                            <Group justify="space-between" align="flex-start" gap="sm" wrap="nowrap">
                              <div className="duplicate-fan-window__result-card-main">
                                <div className="duplicate-fan-window__result-card-title">
                                  {item.rawInput}
                                </div>
                                <div className="duplicate-fan-window__result-card-meta">
                                  {resolveInputKindLabel(item.inputKind, locale)}
                                  {item.normalizedValue ? ` · ${item.normalizedValue}` : ''}
                                </div>
                              </div>
                              <Badge variant="light" color={resolveStatusColor(item.status)}>
                                {resolveStatusLabel(item.status, locale)}
                              </Badge>
                            </Group>
                            <Text size="sm" c="dimmed" mt={10}>
                              {item.status === 'hit' || item.status === 'processed'
                                ? locale === 'zh-CN'
                                  ? `命中 ${item.matches.length} 条记录`
                                  : `${item.matches.length} records hit`
                                : item.invalidReason || (locale === 'zh-CN' ? '没有命中已存在记录。' : 'No existing record hit.')}
                            </Text>
                          </button>
                        );
                      })}
                    </div>

                    {selectedItem ? (
                      <Paper withBorder className="duplicate-fan-window__detail-card">
                        <Stack gap="md">
                          <div>
                            <h3 className="duplicate-fan-window__detail-title">
                              {selectedItem.rawInput}
                            </h3>
                            <p className="duplicate-fan-window__detail-subtitle">
                              {resolveInputKindLabel(selectedItem.inputKind, locale)}
                              {selectedItem.platform ? ` · ${renderPlatformLabel(selectedItem.platform, locale)}` : ''}
                              {selectedItem.normalizedValue ? ` · ${selectedItem.normalizedValue}` : ''}
                            </p>
                          </div>

                          <Group gap="xs">
                            <Badge variant="light" color={resolveStatusColor(selectedItem.status)}>
                              {resolveStatusLabel(selectedItem.status, locale)}
                            </Badge>
                            {selectedItem.invalidReason ? <Badge variant="outline">{selectedItem.invalidReason}</Badge> : null}
                          </Group>

                          {selectedItem.matches.length ? (
                            <Stack gap="sm">
                              <div className="duplicate-fan-window__detail-label">
                                {locale === 'zh-CN' ? '命中记录' : 'Matched records'}
                              </div>
                              <div className="duplicate-fan-window__match-list">
                                {selectedItem.matches.map((match) => {
                                  const selected = match.matchId === selectedMatch?.matchId;
                                  return (
                                    <button
                                      key={match.matchId}
                                      type="button"
                                      className="duplicate-fan-window__match-card"
                                      data-selected={selected ? 'true' : undefined}
                                      onClick={() => setSelectedMatchId(match.matchId)}
                                    >
                                      <div className="duplicate-fan-window__match-title">
                                        {match.customerName || (match.visibility === 'hidden' ? (locale === 'zh-CN' ? '其它机构记录' : 'Other organization record') : (locale === 'zh-CN' ? '未命名客户' : 'Unnamed customer'))}
                                      </div>
                                      <div className="duplicate-fan-window__match-meta">
                                        {match.socialAccountName || match.candidateTarget.displayName || '-'}
                                        {match.ownerDisplayName ? ` · ${match.ownerDisplayName}` : ''}
                                      </div>
                                      <Group gap="xs" mt={8}>
                                        <Badge variant="outline">{resolveVisibilityLabel(match.visibility, locale)}</Badge>
                                        <Badge variant="outline">{resolveDecisionStatusLabel(match.decisionStatus, locale)}</Badge>
                                      </Group>
                                    </button>
                                  );
                                })}
                              </div>
                            </Stack>
                          ) : (
                            <Paper withBorder className="duplicate-fan-window__empty-card">
                              <Group gap="sm" wrap="nowrap">
                                <span className="duplicate-fan-window__status-icon" aria-hidden="true">
                                  <IconChecks size={16} />
                                </span>
                                <div>
                                  <h3>
                                    {selectedItem.status === 'not_hit'
                                      ? (locale === 'zh-CN' ? '未命中' : 'Not hit')
                                      : (locale === 'zh-CN' ? '不可检测' : 'Cannot check')}
                                  </h3>
                                  <p>
                                    {selectedItem.invalidReason || (locale === 'zh-CN'
                                      ? '该唯一标识没有命中已存在记录。'
                                      : 'This identifier does not hit an existing record.')}
                                  </p>
                                </div>
                              </Group>
                            </Paper>
                          )}

                          {selectedMatch ? (
                            <>
                              <Divider />
                              <div className="duplicate-fan-window__detail-grid">
                                <DetailItem label={locale === 'zh-CN' ? '客户名称' : 'Customer'} value={selectedMatch.customerName || (locale === 'zh-CN' ? '不可见' : 'Hidden')} />
                                <DetailItem label={locale === 'zh-CN' ? '社交账号' : 'Social account'} value={selectedMatch.socialAccountName || selectedMatch.candidateTarget.displayName || (locale === 'zh-CN' ? '暂无' : 'N/A')} />
                                <DetailItem label={locale === 'zh-CN' ? '业务用户' : 'Business user'} value={selectedMatch.ownerDisplayName || (locale === 'zh-CN' ? '暂无' : 'N/A')} />
                                <DetailItem label={locale === 'zh-CN' ? '机构 / 团队' : 'Organization / Team'} value={selectedMatch.teamName || selectedMatch.institutionName || (locale === 'zh-CN' ? '暂无' : 'N/A')} />
                                <DetailItem label={locale === 'zh-CN' ? '最近联系' : 'Latest contact'} value={formatSupportDate(selectedMatch.lastContactedAt, locale)} />
                                <DetailItem label={locale === 'zh-CN' ? '命中依据' : 'Matched by'} value={`${resolveInputKindLabel(selectedMatch.matchedField, locale)} · ${selectedMatch.normalizedValue}`} />
                              </div>

                              <div className="duplicate-fan-window__detail-block">
                                <div className="duplicate-fan-window__detail-label">
                                  {locale === 'zh-CN' ? '处理动作' : 'Actions'}
                                </div>
                                <Group gap="xs">
                                  <Button variant="light" leftSection={<IconCopy size={14} />} onClick={() => void handleCopyMatch()}>
                                    {locale === 'zh-CN' ? '复制信息' : 'Copy'}
                                  </Button>
                                  <Button
                                    color="blue"
                                    leftSection={<IconListCheck size={14} />}
                                    onClick={() => void applyDecision('mark_processed')}
                                    loading={actionKey === `${selectedItem.inputItemId}:${selectedMatch.matchId}`}
                                  >
                                    {locale === 'zh-CN' ? '标记已处理' : 'Mark processed'}
                                  </Button>
                                  <Button
                                    variant="default"
                                    onClick={() => void applyDecision('ignore')}
                                    loading={actionKey === `${selectedItem.inputItemId}:${selectedMatch.matchId}`}
                                  >
                                    {locale === 'zh-CN' ? '忽略本次' : 'Ignore this time'}
                                  </Button>
                                </Group>
                              </div>

                              <Textarea
                                label={locale === 'zh-CN' ? '备注' : 'Note'}
                                minRows={3}
                                maxRows={5}
                                autosize
                                value={noteDrafts[`${selectedItem.inputItemId}:${selectedMatch.matchId}`] ?? selectedMatch.note ?? ''}
                                onChange={(event) => {
                                  const value = event.currentTarget.value;
                                  setNoteDrafts((current) => ({
                                    ...current,
                                    [`${selectedItem.inputItemId}:${selectedMatch.matchId}`]: value
                                  }));
                                }}
                                placeholder={locale === 'zh-CN' ? '记录处理说明。' : 'Record the handling note.'}
                                classNames={themedFieldClassNames}
                              />
                              <Group justify="flex-end">
                                <Button
                                  variant="default"
                                  onClick={() => void applyDecision('add_note')}
                                  loading={actionKey === `${selectedItem.inputItemId}:${selectedMatch.matchId}`}
                                >
                                  {locale === 'zh-CN' ? '保存备注' : 'Save note'}
                                </Button>
                              </Group>
                            </>
                          ) : null}
                        </Stack>
                      </Paper>
                    ) : null}
                  </div>
                </Stack>
              </Paper>
            ) : null}

            {(actionError || actionMessage) ? (
              <Paper
                withBorder
                className="duplicate-fan-window__section duplicate-fan-window__status-card"
                data-tone={actionError ? 'danger' : 'info'}
              >
                <Group gap="sm" align="flex-start" wrap="nowrap">
                  <span className="duplicate-fan-window__status-icon" aria-hidden="true">
                    {actionError ? <IconAlertCircle size={16} /> : <IconChecks size={16} />}
                  </span>
                  <div>
                    <h3>{actionError ? (locale === 'zh-CN' ? '处理失败' : 'Action failed') : (locale === 'zh-CN' ? '处理结果' : 'Action result')}</h3>
                    <p>{actionError ?? actionMessage}</p>
                  </div>
                </Group>
              </Paper>
            ) : null}

            <Group justify="space-between" align="center" className="duplicate-fan-window__action-bar">
              <Text size="sm" c="dimmed" className="duplicate-fan-window__action-hint">
                {locale === 'zh-CN'
                  ? '命中必须来自服务端唯一标识 100% 匹配结果。'
                  : 'Hits must come from deterministic server-side identifier matches.'}
              </Text>
              <Group justify="flex-end">
                <Button variant="default" onClick={() => window.close()}>
                  {locale === 'zh-CN' ? '关闭' : 'Close'}
                </Button>
                <Button
                  leftSection={<IconSearch size={16} />}
                  disabled={!canRunDetection}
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

function DetailItem(props: { label: string; value: string }) {
  return (
    <div className="duplicate-fan-window__detail-item">
      <div className="duplicate-fan-window__detail-item-label">{props.label}</div>
      <div className="duplicate-fan-window__detail-item-value">{props.value}</div>
    </div>
  );
}
