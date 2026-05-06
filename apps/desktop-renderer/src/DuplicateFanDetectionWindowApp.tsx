import { useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Divider,
  Group,
  Loader,
  Paper,
  Select,
  Stack,
  Tabs,
  Text,
  TextInput,
  Textarea
} from '@mantine/core';
import {
  IconAlertCircle,
  IconChecks,
  IconSearch,
  IconUsersGroup,
  IconX
} from '@tabler/icons-react';
import type {
  DesktopDuplicateFanApplyDecisionRequestV1,
  DesktopDuplicateFanApplyDecisionResponseV1,
  DesktopDuplicateFanCandidateV1,
  DesktopDuplicateFanCheckRequestV1,
  DesktopDuplicateFanCheckResponseV1,
  DesktopDuplicateFanPlatformV1,
  DesktopDuplicateFanSourceModeV1
} from '@kt4/contracts';
import { themedFieldClassNames } from './components/shared/themed-mantine';
import {
  ThemedWindowShell,
  resolveWindowTheme,
  resolveWindowThemeFromLocation,
  type DesktopWindowTheme
} from './components/shared/window-appearance';

type Locale = 'zh-CN' | 'en-US';
type DetectionState = 'idle' | 'loading' | 'success' | 'error';

interface DuplicateFanDetectionBridgeApi {
  onDuplicateFanDetectionThemeChanged?(listener: (payload: { theme: DesktopWindowTheme }) => void): () => void;
  checkDuplicateFan?(args: DesktopDuplicateFanCheckRequestV1): Promise<DesktopDuplicateFanCheckResponseV1>;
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

interface DuplicateFanIdentityDraft {
  platform: DesktopDuplicateFanPlatformV1 | '';
  externalUid: string;
  username: string;
  phone: string;
  email: string;
  displayName: string;
  conversationTitle: string;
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

function trimDraft(draft: DuplicateFanIdentityDraft): DuplicateFanIdentityDraft {
  return {
    platform: draft.platform,
    externalUid: trimString(draft.externalUid),
    username: trimString(draft.username),
    phone: trimString(draft.phone),
    email: trimString(draft.email),
    displayName: trimString(draft.displayName),
    conversationTitle: trimString(draft.conversationTitle)
  };
}

function canSubmitByFieldRule(draft: DuplicateFanIdentityDraft) {
  const normalized = trimDraft(draft);
  if (normalized.phone) {
    return true;
  }
  if (normalized.email) {
    return true;
  }
  if (normalized.platform && normalized.externalUid) {
    return true;
  }
  if (normalized.platform && normalized.username) {
    return true;
  }
  return false;
}

function buildCurrentConversationDraft(context: DuplicateFanContextPayload | null): DuplicateFanIdentityDraft {
  return {
    platform: context?.platform ?? '',
    externalUid: context?.externalUid ?? context?.peerId ?? '',
    username: context?.username ?? '',
    phone: context?.phone ?? '',
    email: '',
    displayName: context?.conversationTitle ?? '',
    conversationTitle: context?.conversationTitle ?? ''
  };
}

function buildManualDraft(context: DuplicateFanContextPayload | null): DuplicateFanIdentityDraft {
  return {
    platform: context?.platform ?? '',
    externalUid: '',
    username: '',
    phone: '',
    email: '',
    displayName: '',
    conversationTitle: ''
  };
}

function renderPlatformLabel(platform: DesktopDuplicateFanPlatformV1 | '' | null | undefined, locale: Locale) {
  if (platform === 'whatsapp') {
    return 'WhatsApp';
  }
  if (platform === 'telegram') {
    return 'Telegram';
  }
  return locale === 'zh-CN' ? '未识别' : 'Unknown';
}

function hasCurrentConversationContext(context: DuplicateFanContextPayload | null) {
  return Boolean(context?.platform) && Boolean(context?.instanceId) && Boolean(context?.conversationId);
}

function buildCheckRequest(
  sourceMode: DesktopDuplicateFanSourceModeV1,
  draft: DuplicateFanIdentityDraft,
  context: DuplicateFanContextPayload | null
): DesktopDuplicateFanCheckRequestV1 {
  const normalized = trimDraft(draft);
  return {
    platform: normalized.platform || context?.platform || 'whatsapp',
    scopeType: 'platform',
    sourceMode,
    currentAccountId: context?.accountUid ?? undefined,
    currentInstanceId: context?.instanceId ?? undefined,
    currentConversationId: context?.conversationId ?? undefined,
    sourceIdentity: {
      externalUid: normalized.externalUid || undefined,
      username: normalized.username || undefined,
      phone: normalized.phone || undefined,
      email: normalized.email || undefined,
      displayName: normalized.displayName || undefined,
      conversationTitle: normalized.conversationTitle || undefined
    }
  };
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

function resolveDecisionLabel(value: DesktopDuplicateFanCandidateV1['decisionStatus'], locale: Locale) {
  if (value === 'confirmed_duplicate') {
    return locale === 'zh-CN' ? '已确认重复' : 'Confirmed duplicate';
  }
  if (value === 'ignored') {
    return locale === 'zh-CN' ? '已忽略' : 'Ignored';
  }
  return locale === 'zh-CN' ? '未处理' : 'Unprocessed';
}

function resolveDecisionColor(value: DesktopDuplicateFanCandidateV1['decisionStatus']) {
  if (value === 'confirmed_duplicate') {
    return 'orange';
  }
  if (value === 'ignored') {
    return 'gray';
  }
  return 'blue';
}

function resolveProfileStatusLabel(value: DesktopDuplicateFanCandidateV1['profileStatus'], locale: Locale) {
  return value === 'profiled'
    ? (locale === 'zh-CN' ? '已建档' : 'Profiled')
    : (locale === 'zh-CN' ? '未建档' : 'Unprofiled');
}

function resolveConfidenceLabel(value: DesktopDuplicateFanCandidateV1['confidence'], locale: Locale) {
  if (value === 'high') {
    return locale === 'zh-CN' ? '高可信' : 'High confidence';
  }
  if (value === 'medium') {
    return locale === 'zh-CN' ? '中可信' : 'Medium confidence';
  }
  return locale === 'zh-CN' ? '低可信' : 'Low confidence';
}

function resolveConfidenceColor(value: DesktopDuplicateFanCandidateV1['confidence']) {
  if (value === 'high') {
    return 'red';
  }
  if (value === 'medium') {
    return 'yellow';
  }
  return 'gray';
}

function resolveAccessModeLabel(value: DesktopDuplicateFanCandidateV1['accessMode'], locale: Locale) {
  if (value === 'conversation') {
    return locale === 'zh-CN' ? '可跳会话' : 'Conversation';
  }
  if (value === 'profile') {
    return locale === 'zh-CN' ? '可看档案' : 'Profile';
  }
  if (value === 'restricted') {
    return locale === 'zh-CN' ? '受限' : 'Restricted';
  }
  return locale === 'zh-CN' ? '摘要' : 'Summary';
}

function resolveMatchedFieldText(
  field: DesktopDuplicateFanCandidateV1['matchedFields'][number],
  locale: Locale
) {
  const candidateValue = trimString(field.candidateValue);
  const normalizedValue = trimString(field.normalizedValue);
  const suffix = candidateValue || normalizedValue;
  if (!suffix) {
    return field.label;
  }
  return locale === 'zh-CN' ? `${field.label}：${suffix}` : `${field.label}: ${suffix}`;
}

function buildSummaryFromCandidates(candidates: DesktopDuplicateFanCandidateV1[]) {
  return {
    total: candidates.length,
    highConfidence: candidates.filter((item) => item.confidence === 'high').length,
    mediumConfidence: candidates.filter((item) => item.confidence === 'medium').length,
    lowConfidence: candidates.filter((item) => item.confidence === 'low').length,
    unprocessed: candidates.filter((item) => item.decisionStatus === 'unprocessed').length,
    confirmedDuplicate: candidates.filter((item) => item.decisionStatus === 'confirmed_duplicate').length,
    ignored: candidates.filter((item) => item.decisionStatus === 'ignored').length
  };
}

function patchCandidateDecision(
  response: DesktopDuplicateFanCheckResponseV1,
  candidateId: string,
  nextStatus: DesktopDuplicateFanCandidateV1['decisionStatus']
) {
  const nextCandidates = response.candidates.map((item) => (
    item.id === candidateId
      ? { ...item, decisionStatus: nextStatus }
      : item
  ));
  return {
    ...response,
    candidates: nextCandidates,
    summary: buildSummaryFromCandidates(nextCandidates)
  };
}

function resolveQueryErrorText(message: string, locale: Locale) {
  switch (message) {
    case 'duplicate_fan_auth_required':
      return locale === 'zh-CN' ? '当前登录态不可用，请先重新登录客户端。' : 'The current session is unavailable. Sign in again first.';
    case 'duplicate_fan_service_unavailable':
      return locale === 'zh-CN' ? '重粉检测服务当前不可用。' : 'The duplicate-fan service is unavailable right now.';
    case 'duplicate_fan_check_input_required':
      return locale === 'zh-CN' ? '至少补齐手机号、邮箱、平台 + 外部 UID 或平台 + username。' : 'Fill in phone, email, platform + external UID, or platform + username first.';
    case 'unauthorized':
    case 'forbidden':
      return locale === 'zh-CN' ? '当前账号没有重粉检测权限。' : 'The current account has no permission for duplicate-fan detection.';
    default:
      return locale === 'zh-CN' ? `检测失败：${message}` : `Detection failed: ${message}`;
  }
}

function resolveDecisionFeedbackText(
  action: DesktopDuplicateFanApplyDecisionRequestV1['action'],
  locale: Locale
) {
  if (action === 'confirm_duplicate') {
    return locale === 'zh-CN' ? '已确认重复。' : 'Marked as confirmed duplicate.';
  }
  if (action === 'ignore') {
    return locale === 'zh-CN' ? '已忽略该候选。' : 'The candidate has been ignored.';
  }
  return locale === 'zh-CN' ? '备注已保存。' : 'The note has been saved.';
}

function resolveAccessActionFeedback(candidate: DesktopDuplicateFanCandidateV1, locale: Locale) {
  if (candidate.accessMode === 'restricted') {
    return locale === 'zh-CN'
      ? '当前结果受权限限制，只能查看结果摘要。'
      : 'This candidate is restricted. Only the summary stays available.';
  }
  if (candidate.accessMode === 'conversation') {
    return locale === 'zh-CN'
      ? '服务端已声明可跳会话，但桌面端当前还没有对应句柄，先降级为摘要查看。'
      : 'The service marks this candidate as conversation-ready, but the desktop client has no matching handle yet. Falling back to summary view.';
  }
  if (candidate.accessMode === 'profile') {
    return locale === 'zh-CN'
      ? '服务端已声明可看档案，但桌面端当前还没有对应账号句柄，先降级为摘要查看。'
      : 'The service marks this candidate as profile-ready, but the desktop client has no matching account handle yet. Falling back to summary view.';
  }
  return locale === 'zh-CN'
    ? '当前候选只支持在本窗口查看摘要。'
    : 'This candidate is available as an in-window summary only.';
}

export function DuplicateFanDetectionWindowApp() {
  const bridge = (window as Window & { kt4Desktop?: DuplicateFanDetectionBridgeApi }).kt4Desktop;
  const params = new URLSearchParams(window.location.search);
  const locale = resolveLocale(params.get('locale'));
  const initialContext = useMemo(() => parseContextPayload(params.get('context')), [params]);
  const currentConversationAvailable = hasCurrentConversationContext(initialContext);
  const [theme, setTheme] = useState<DesktopWindowTheme>(() => resolveWindowThemeFromLocation());
  const [sourceMode, setSourceMode] = useState<DesktopDuplicateFanSourceModeV1>(
    currentConversationAvailable ? 'current_conversation' : 'manual'
  );
  const [currentDraft, setCurrentDraft] = useState<DuplicateFanIdentityDraft>(() => buildCurrentConversationDraft(initialContext));
  const [manualDraft, setManualDraft] = useState<DuplicateFanIdentityDraft>(() => buildManualDraft(initialContext));
  const [detectionState, setDetectionState] = useState<DetectionState>('idle');
  const [result, setResult] = useState<DesktopDuplicateFanCheckResponseV1 | null>(null);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [queryError, setQueryError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionCandidateId, setActionCandidateId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const platformOptions = useMemo(
    () => [
      { value: 'whatsapp', label: 'WhatsApp' },
      { value: 'telegram', label: 'Telegram' }
    ],
    []
  );

  const serviceReady = Boolean(bridge?.checkDuplicateFan) && Boolean(bridge?.applyDuplicateFanDecision);
  const activeDraft = sourceMode === 'current_conversation' ? currentDraft : manualDraft;
  const canSubmit = canSubmitByFieldRule(activeDraft);
  const canRunDetection = canSubmit && serviceReady && (sourceMode !== 'current_conversation' || currentConversationAvailable);
  const selectedCandidate = result?.candidates.find((item) => item.id === selectedCandidateId) ?? result?.candidates[0] ?? null;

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
    if (!currentConversationAvailable && sourceMode === 'current_conversation') {
      setSourceMode('manual');
    }
  }, [currentConversationAvailable, sourceMode]);

  useEffect(() => {
    if (!result?.candidates.length) {
      setSelectedCandidateId(null);
      return;
    }
    if (!selectedCandidateId || !result.candidates.some((item) => item.id === selectedCandidateId)) {
      setSelectedCandidateId(result.candidates[0]?.id ?? null);
    }
  }, [result, selectedCandidateId]);

  const updateActiveDraft = (patch: Partial<DuplicateFanIdentityDraft>) => {
    setActionError(null);
    setActionMessage(null);
    if (sourceMode === 'current_conversation') {
      setCurrentDraft((current) => ({ ...current, ...patch }));
      return;
    }
    setManualDraft((current) => ({ ...current, ...patch }));
  };

  const handleRunDetection = async () => {
    if (!bridge?.checkDuplicateFan || !canRunDetection) {
      return;
    }
    setDetectionState('loading');
    setQueryError(null);
    setActionError(null);
    setActionMessage(null);
    try {
      const nextResult = await bridge.checkDuplicateFan(
        buildCheckRequest(sourceMode, activeDraft, initialContext)
      );
      setResult(nextResult);
      setSelectedCandidateId(nextResult.candidates[0]?.id ?? null);
      setDetectionState('success');
    } catch (error) {
      setDetectionState('error');
      setResult(null);
      setSelectedCandidateId(null);
      setQueryError(normalizeDesktopBridgeError(error));
    }
  };

  const applyDecision = async (action: DesktopDuplicateFanApplyDecisionRequestV1['action']) => {
    if (!bridge?.applyDuplicateFanDecision || !result || !selectedCandidate) {
      return;
    }
    const note = trimString(noteDrafts[selectedCandidate.id]);
    if (action === 'add_note' && !note) {
      setActionError(locale === 'zh-CN' ? '请先填写备注。' : 'Fill in the note first.');
      return;
    }
    setActionCandidateId(selectedCandidate.id);
    setActionError(null);
    setActionMessage(null);
    try {
      const response = await bridge.applyDuplicateFanDecision({
        sourceTarget: result.sourceTarget,
        candidateTarget: selectedCandidate.candidateTarget,
        action,
        note: note || undefined
      });
      setResult((current) => {
        if (!current || !selectedCandidate) {
          return current;
        }
        return patchCandidateDecision(current, selectedCandidate.id, response.decisionStatus);
      });
      if (response.note !== undefined) {
        setNoteDrafts((current) => ({
          ...current,
          [selectedCandidate.id]: response.note ?? ''
        }));
      }
      setActionMessage(resolveDecisionFeedbackText(action, locale));
    } catch (error) {
      setActionError(resolveQueryErrorText(normalizeDesktopBridgeError(error), locale));
    } finally {
      setActionCandidateId(null);
    }
  };

  const handleAccessAction = () => {
    if (!selectedCandidate) {
      return;
    }
    setActionError(null);
    setActionMessage(resolveAccessActionFeedback(selectedCandidate, locale));
  };

  const helperText = !serviceReady
    ? locale === 'zh-CN'
      ? '当前客户端还没有接到正式检测 bridge。'
      : 'The desktop bridge for formal duplicate-fan detection is unavailable.'
    : !canSubmit
      ? locale === 'zh-CN'
        ? '至少补齐一项：手机号；邮箱；平台 + 外部 UID；平台 + username。'
        : 'Fill in at least one of: phone, email, platform + external UID, or platform + username.'
      : null;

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
                  ? '按当前会话或手动输入查询疑似重粉，并在同一窗口完成确认、忽略和备注。'
                  : 'Run duplicate-fan detection from the current conversation or manual input, then confirm, ignore, or annotate in the same window.'}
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
              <Stack gap={10}>
                <Group justify="space-between" align="flex-start" gap="sm">
                  <div>
                    <h2>{locale === 'zh-CN' ? '当前上下文' : 'Current context'}</h2>
                    <p>
                      {currentConversationAvailable
                        ? locale === 'zh-CN'
                          ? '当前会话上下文已自动带入，可直接检测，也可改写后再查。'
                          : 'The conversation context is already hydrated. Query directly or edit the fields first.'
                        : locale === 'zh-CN'
                          ? '当前没有可用会话上下文，直接改为手动检测。'
                          : 'No conversation context is available right now. Use manual detection instead.'}
                    </p>
                  </div>
                  <Group gap="xs">
                    <Badge variant="light">
                      {initialContext?.platform
                        ? renderPlatformLabel(initialContext.platform, locale)
                        : (locale === 'zh-CN' ? '无平台' : 'No platform')}
                    </Badge>
                    {initialContext?.accountDisplayName ? (
                      <Badge variant="outline">
                        {locale === 'zh-CN'
                          ? `账号：${initialContext.accountDisplayName}`
                          : `Account: ${initialContext.accountDisplayName}`}
                      </Badge>
                    ) : null}
                  </Group>
                </Group>
                {initialContext?.conversationTitle ? (
                  <Text size="sm" c="dimmed">
                    {locale === 'zh-CN'
                      ? `当前会话：${initialContext.conversationTitle}`
                      : `Current conversation: ${initialContext.conversationTitle}`}
                  </Text>
                ) : null}
              </Stack>
            </Paper>

            <Tabs value={sourceMode} onChange={(value) => setSourceMode(value === 'manual' ? 'manual' : 'current_conversation')}>
              <Tabs.List>
                <Tabs.Tab value="current_conversation" disabled={!currentConversationAvailable}>
                  {locale === 'zh-CN' ? '当前会话检测' : 'Current conversation'}
                </Tabs.Tab>
                <Tabs.Tab value="manual">{locale === 'zh-CN' ? '手动检测' : 'Manual detection'}</Tabs.Tab>
              </Tabs.List>

              <Tabs.Panel value="current_conversation" pt="md">
                <Stack gap="md">
                  {!currentConversationAvailable ? (
                    <Paper withBorder className="duplicate-fan-window__section">
                      <Text size="sm" c="dimmed">
                        {locale === 'zh-CN'
                          ? '当前没有可用的 WhatsApp / Telegram 会话上下文，请切到手动检测。'
                          : 'No WhatsApp / Telegram conversation context is available. Switch to manual detection.'}
                      </Text>
                    </Paper>
                  ) : (
                    <DuplicateFanForm
                      locale={locale}
                      draft={currentDraft}
                      platformOptions={platformOptions}
                      onChange={updateActiveDraft}
                    />
                  )}
                </Stack>
              </Tabs.Panel>

              <Tabs.Panel value="manual" pt="md">
                <DuplicateFanForm
                  locale={locale}
                  draft={manualDraft}
                  platformOptions={platformOptions}
                  onChange={updateActiveDraft}
                />
              </Tabs.Panel>
            </Tabs>

            {helperText ? (
              <Paper withBorder className="duplicate-fan-window__section">
                <Text size="sm" c="dimmed">{helperText}</Text>
              </Paper>
            ) : null}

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
                    <h3>{locale === 'zh-CN' ? '正在检测' : 'Running detection'}</h3>
                    <p>
                      {locale === 'zh-CN'
                        ? '正在请求正式候选结果。'
                        : 'The window is requesting the formal candidate results.'}
                    </p>
                  </div>
                </Group>
              </Paper>
            ) : null}

            {result ? (
              <Paper withBorder className="duplicate-fan-window__section duplicate-fan-window__result-shell">
                <Stack gap="md">
                  <Group justify="space-between" align="flex-start" gap="sm">
                    <div>
                      <h2>{locale === 'zh-CN' ? '检测结果' : 'Detection results'}</h2>
                      <p>
                        {locale === 'zh-CN'
                          ? `共返回 ${result.summary.total} 个候选，优先按置信等级和最近联系时间排序。`
                          : `${result.summary.total} candidates returned, ordered by confidence and latest contact time.`}
                      </p>
                    </div>
                    <Group gap="xs">
                      <Badge variant="light" color="red">{locale === 'zh-CN' ? `高可信 ${result.summary.highConfidence}` : `High ${result.summary.highConfidence}`}</Badge>
                      <Badge variant="light" color="yellow">{locale === 'zh-CN' ? `中可信 ${result.summary.mediumConfidence}` : `Medium ${result.summary.mediumConfidence}`}</Badge>
                      <Badge variant="light" color="gray">{locale === 'zh-CN' ? `未处理 ${result.summary.unprocessed}` : `Unprocessed ${result.summary.unprocessed}`}</Badge>
                    </Group>
                  </Group>

                  {result.candidates.length === 0 ? (
                    <Paper withBorder className="duplicate-fan-window__empty-card">
                      <Group gap="sm" wrap="nowrap">
                        <span className="duplicate-fan-window__status-icon" aria-hidden="true">
                          <IconChecks size={16} />
                        </span>
                        <div>
                          <h3>{locale === 'zh-CN' ? '未命中重粉候选' : 'No duplicate-fan candidates found'}</h3>
                          <p>
                            {locale === 'zh-CN'
                              ? '当前输入没有命中正式候选结果。你可以改写手机号、邮箱、外部 UID 或 username 后重新检测。'
                              : 'The current input does not hit any formal candidate. Rewrite phone, email, external UID, or username and run again if needed.'}
                          </p>
                        </div>
                      </Group>
                    </Paper>
                  ) : (
                    <div className="duplicate-fan-window__result-grid">
                      <div className="duplicate-fan-window__result-list">
                        {result.candidates.map((candidate) => {
                          const selected = candidate.id === selectedCandidate?.id;
                          return (
                            <button
                              key={candidate.id}
                              type="button"
                              className="duplicate-fan-window__result-card"
                              data-selected={selected ? 'true' : undefined}
                              onClick={() => {
                                setSelectedCandidateId(candidate.id);
                                setActionError(null);
                                setActionMessage(null);
                              }}
                            >
                              <Group justify="space-between" align="flex-start" gap="sm" wrap="nowrap">
                                <div className="duplicate-fan-window__result-card-main">
                                  <div className="duplicate-fan-window__result-card-title">
                                    {candidate.customerName || (locale === 'zh-CN' ? '未命名客户' : 'Unnamed customer')}
                                  </div>
                                  <div className="duplicate-fan-window__result-card-meta">
                                    {candidate.ownerDisplayName || (locale === 'zh-CN' ? '未分配业务员' : 'No owner')}
                                    {candidate.businessAccountDisplayName ? ` · ${candidate.businessAccountDisplayName}` : ''}
                                  </div>
                                </div>
                                <Badge variant="light" color={resolveConfidenceColor(candidate.confidence)}>
                                  {resolveConfidenceLabel(candidate.confidence, locale)}
                                </Badge>
                              </Group>
                              <Group gap="xs" mt={10}>
                                <Badge variant="outline">{resolveProfileStatusLabel(candidate.profileStatus, locale)}</Badge>
                                <Badge variant="outline" color={resolveDecisionColor(candidate.decisionStatus)}>
                                  {resolveDecisionLabel(candidate.decisionStatus, locale)}
                                </Badge>
                                <Badge variant="outline">{resolveAccessModeLabel(candidate.accessMode, locale)}</Badge>
                              </Group>
                              <Text size="sm" c="dimmed" mt={10}>
                                {candidate.summaryText || candidate.matchedFields.map((item) => item.label).join(' / ')}
                              </Text>
                              <Text size="xs" c="dimmed" mt={6}>
                                {locale === 'zh-CN'
                                  ? `最近联系：${formatSupportDate(candidate.lastContactedAt, locale)}`
                                  : `Latest contact: ${formatSupportDate(candidate.lastContactedAt, locale)}`}
                              </Text>
                            </button>
                          );
                        })}
                      </div>

                      {selectedCandidate ? (
                        <Paper withBorder className="duplicate-fan-window__detail-card">
                          <Stack gap="md">
                            <div>
                              <h3 className="duplicate-fan-window__detail-title">
                                {selectedCandidate.customerName || (locale === 'zh-CN' ? '候选详情' : 'Candidate detail')}
                              </h3>
                              <p className="duplicate-fan-window__detail-subtitle">
                                {(selectedCandidate.ownerDisplayName || (locale === 'zh-CN' ? '未分配业务员' : 'No owner'))}
                                {selectedCandidate.businessAccountDisplayName ? ` · ${selectedCandidate.businessAccountDisplayName}` : ''}
                              </p>
                            </div>

                            <Group gap="xs">
                              <Badge variant="light" color={resolveConfidenceColor(selectedCandidate.confidence)}>
                                {resolveConfidenceLabel(selectedCandidate.confidence, locale)}
                              </Badge>
                              <Badge variant="outline">{resolveProfileStatusLabel(selectedCandidate.profileStatus, locale)}</Badge>
                              <Badge variant="outline" color={resolveDecisionColor(selectedCandidate.decisionStatus)}>
                                {resolveDecisionLabel(selectedCandidate.decisionStatus, locale)}
                              </Badge>
                              <Badge variant="outline">{resolveAccessModeLabel(selectedCandidate.accessMode, locale)}</Badge>
                            </Group>

                            <div className="duplicate-fan-window__detail-block">
                              <div className="duplicate-fan-window__detail-label">
                                {locale === 'zh-CN' ? '命中依据' : 'Matched fields'}
                              </div>
                              <Stack gap={6}>
                                {selectedCandidate.matchedFields.map((field, index) => (
                                  <Text key={`${field.kind}-${field.normalizedValue ?? field.candidateValue ?? index}`} size="sm">
                                    {resolveMatchedFieldText(field, locale)}
                                  </Text>
                                ))}
                              </Stack>
                            </div>

                            <div className="duplicate-fan-window__detail-grid">
                              <DetailItem
                                label={locale === 'zh-CN' ? '客户平台' : 'Platform'}
                                value={renderPlatformLabel(selectedCandidate.platform, locale)}
                              />
                              <DetailItem
                                label={locale === 'zh-CN' ? '最近联系' : 'Latest contact'}
                                value={formatSupportDate(selectedCandidate.lastContactedAt, locale)}
                              />
                              <DetailItem
                                label={locale === 'zh-CN' ? '外部 UID' : 'External UID'}
                                value={selectedCandidate.candidateTarget.externalUid || (locale === 'zh-CN' ? '暂无' : 'N/A')}
                              />
                              <DetailItem
                                label="Username"
                                value={selectedCandidate.candidateTarget.username || (locale === 'zh-CN' ? '暂无' : 'N/A')}
                              />
                              <DetailItem
                                label={locale === 'zh-CN' ? '手机号' : 'Phone'}
                                value={selectedCandidate.candidateTarget.phone || (locale === 'zh-CN' ? '暂无' : 'N/A')}
                              />
                              <DetailItem
                                label="Email"
                                value={selectedCandidate.candidateTarget.email || (locale === 'zh-CN' ? '暂无' : 'N/A')}
                              />
                            </div>

                            <Divider />

                            <div className="duplicate-fan-window__detail-block">
                              <div className="duplicate-fan-window__detail-label">
                                {locale === 'zh-CN' ? '处理动作' : 'Actions'}
                              </div>
                              <Group gap="xs">
                                <Button
                                  variant="light"
                                  onClick={handleAccessAction}
                                  disabled={actionCandidateId === selectedCandidate.id}
                                >
                                  {selectedCandidate.accessMode === 'conversation'
                                    ? (locale === 'zh-CN' ? '尝试跳会话' : 'Open conversation')
                                    : selectedCandidate.accessMode === 'profile'
                                      ? (locale === 'zh-CN' ? '查看档案' : 'Open profile')
                                      : selectedCandidate.accessMode === 'restricted'
                                        ? (locale === 'zh-CN' ? '受限' : 'Restricted')
                                        : (locale === 'zh-CN' ? '查看摘要' : 'View summary')}
                                </Button>
                                <Button
                                  color="orange"
                                  onClick={() => void applyDecision('confirm_duplicate')}
                                  loading={actionCandidateId === selectedCandidate.id}
                                >
                                  {locale === 'zh-CN' ? '确认重复' : 'Confirm duplicate'}
                                </Button>
                                <Button
                                  variant="default"
                                  onClick={() => void applyDecision('ignore')}
                                  loading={actionCandidateId === selectedCandidate.id}
                                >
                                  {locale === 'zh-CN' ? '忽略' : 'Ignore'}
                                </Button>
                              </Group>
                            </div>

                            <Textarea
                              label={locale === 'zh-CN' ? '备注' : 'Note'}
                              minRows={3}
                              maxRows={5}
                              autosize
                              value={noteDrafts[selectedCandidate.id] ?? ''}
                              onChange={(event) => {
                                const value = event.currentTarget.value;
                                setNoteDrafts((current) => ({
                                  ...current,
                                  [selectedCandidate.id]: value
                                }));
                              }}
                              placeholder={locale === 'zh-CN' ? '记录判断依据或处理说明。' : 'Record the rationale or handling note.'}
                              classNames={themedFieldClassNames}
                            />
                            <Group justify="space-between" align="center">
                              <Text size="sm" c="dimmed">
                                {locale === 'zh-CN'
                                  ? '备注只作用于当前源对象与候选对象这条关系。'
                                  : 'The note applies to the current source-candidate pair only.'}
                              </Text>
                              <Button
                                variant="default"
                                onClick={() => void applyDecision('add_note')}
                                loading={actionCandidateId === selectedCandidate.id}
                              >
                                {locale === 'zh-CN' ? '保存备注' : 'Save note'}
                              </Button>
                            </Group>
                          </Stack>
                        </Paper>
                      ) : null}
                    </div>
                  )}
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
                {!currentConversationAvailable && sourceMode === 'current_conversation'
                  ? (locale === 'zh-CN'
                    ? '当前没有可用会话上下文，已自动切回手动检测。'
                    : 'No conversation context is available. The window falls back to manual detection.')
                  : detectionState === 'success'
                    ? (locale === 'zh-CN'
                      ? `已返回 ${result?.summary.total ?? 0} 个候选。`
                      : `${result?.summary.total ?? 0} candidates returned.`)
                    : (locale === 'zh-CN'
                      ? '不会用本地猜测代替正式检测结果。'
                      : 'The window never replaces the formal result with a local guess.')}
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

function DuplicateFanForm(props: {
  locale: Locale;
  draft: DuplicateFanIdentityDraft;
  platformOptions: Array<{ value: string; label: string }>;
  onChange: (patch: Partial<DuplicateFanIdentityDraft>) => void;
}) {
  const { locale, draft, platformOptions, onChange } = props;

  return (
    <Stack gap="md">
      <Select
        label={locale === 'zh-CN' ? '平台' : 'Platform'}
        data={platformOptions}
        value={draft.platform}
        onChange={(value) => onChange({ platform: (value as DesktopDuplicateFanPlatformV1 | null) ?? '' })}
        placeholder={locale === 'zh-CN' ? '选择平台' : 'Select platform'}
        classNames={themedFieldClassNames}
        allowDeselect
      />
      <TextInput
        label={locale === 'zh-CN' ? '外部 UID' : 'External UID'}
        value={draft.externalUid}
        onChange={(event) => onChange({ externalUid: event.currentTarget.value })}
        placeholder={locale === 'zh-CN' ? '如平台唯一 ID、peerId' : 'Platform unique id or peerId'}
        classNames={themedFieldClassNames}
      />
      <TextInput
        label="Username"
        value={draft.username}
        onChange={(event) => onChange({ username: event.currentTarget.value })}
        placeholder={locale === 'zh-CN' ? '如 @username' : 'e.g. @username'}
        classNames={themedFieldClassNames}
      />
      <TextInput
        label={locale === 'zh-CN' ? '手机号' : 'Phone'}
        value={draft.phone}
        onChange={(event) => onChange({ phone: event.currentTarget.value })}
        placeholder={locale === 'zh-CN' ? '可含国家区号' : 'Country code is allowed'}
        classNames={themedFieldClassNames}
      />
      <TextInput
        label="Email"
        value={draft.email}
        onChange={(event) => onChange({ email: event.currentTarget.value })}
        placeholder={locale === 'zh-CN' ? '邮箱地址' : 'Email address'}
        classNames={themedFieldClassNames}
      />
      <TextInput
        label={locale === 'zh-CN' ? '显示名称' : 'Display name'}
        value={draft.displayName}
        onChange={(event) => onChange({ displayName: event.currentTarget.value })}
        placeholder={locale === 'zh-CN' ? '客户名称、昵称或备注名' : 'Customer name, nickname, or note name'}
        classNames={themedFieldClassNames}
      />
      <TextInput
        label={locale === 'zh-CN' ? '会话标题' : 'Conversation title'}
        value={draft.conversationTitle}
        onChange={(event) => onChange({ conversationTitle: event.currentTarget.value })}
        placeholder={locale === 'zh-CN' ? '群名、会话标题等辅助信息' : 'Group title or conversation subject'}
        classNames={themedFieldClassNames}
      />
      <Box className="duplicate-fan-window__rule-note">
        <Text size="sm" c="dimmed">
          {locale === 'zh-CN'
            ? '正式规则：手机号；邮箱；平台 + 外部 UID；平台 + username。显示名称和会话标题只能作补充，不能单独提交。'
            : 'Formal rule: phone, email, platform + external UID, or platform + username. Display name and conversation title are supplemental only and cannot be submitted on their own.'}
        </Text>
      </Box>
    </Stack>
  );
}
