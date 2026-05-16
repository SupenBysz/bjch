import { isChineseDesktopUiLocale, normalizeDesktopUiLocale } from './i18n/locales';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Group,
  Image,
  Modal,
  Paper,
  Select,
  Stack,
  Tabs,
  Text,
  Textarea,
  TextInput
} from '@mantine/core';
import { IconLifebuoy, IconPaperclip, IconRefresh, IconX } from '@tabler/icons-react';
import type {
  DesktopSupportAttachmentPreviewV1,
  DesktopSupportCreateFeedbackInputV1,
  DesktopSupportAttachmentV1,
  DesktopSupportLocalAttachmentInputV1,
  DesktopSupportMessageV1,
  DesktopSupportTicketDetailV1,
  DesktopSupportTicketListResultV1,
  DesktopSupportTicketStatusV1,
  DesktopSupportTicketV1,
  DesktopSupportTicketTypeV1
} from '@kt4/contracts';
import { themedFieldClassNames } from './components/shared/themed-mantine';
import {
  ThemedWindowShell,
  resolveWindowTheme,
  resolveWindowThemeFromLocation,
  type DesktopWindowTheme
} from './components/shared/window-appearance';
import {
  markSupportFeedbackTicketSeen,
} from './support-feedback-state';

type Locale = import('./i18n/locales').DesktopUiLocale;

interface SupportFeedbackBridgeApi {
  selectSupportAttachments(): Promise<DesktopSupportLocalAttachmentInputV1[]>;
  createSupportTicket(args: DesktopSupportCreateFeedbackInputV1): Promise<DesktopSupportTicketDetailV1>;
  listMySupportTickets(): Promise<DesktopSupportTicketListResultV1>;
  getMySupportTicket(args: { ticketId: string }): Promise<DesktopSupportTicketDetailV1>;
  addMySupportTicketMessage(args: {
    ticketId: string;
    message: {
      content: string;
      localAttachments?: DesktopSupportLocalAttachmentInputV1[];
    };
  }): Promise<DesktopSupportTicketDetailV1>;
  getSupportAttachmentPreview(args: {
    ticketId: string;
    attachmentId: string;
  }): Promise<DesktopSupportAttachmentPreviewV1>;
  onSupportFeedbackThemeChanged?(listener: (payload: { theme: DesktopWindowTheme }) => void): () => void;
}

interface SupportFeedbackDraftStorage {
  type: DesktopSupportTicketTypeV1;
  title: string;
  description: string;
}

const SUPPORT_FEEDBACK_DRAFT_STORAGE_KEY = 'kt4-desktop-support-feedback-draft';
const SUPPORT_FEEDBACK_INCLUDE_DIAGNOSTIC = true;

function resolveLocale(value: string | null): Locale {
  return normalizeDesktopUiLocale(value) ?? 'zh-CN';
}

function isSupportTicketType(value: unknown): value is DesktopSupportTicketTypeV1 {
  return value === 'feedback' || value === 'bug' || value === 'question' || value === 'other';
}

function readSupportFeedbackDraft(): SupportFeedbackDraftStorage | null {
  const raw = window.localStorage.getItem(SUPPORT_FEEDBACK_DRAFT_STORAGE_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<SupportFeedbackDraftStorage>;
    return {
      type: isSupportTicketType(parsed.type) ? parsed.type : 'feedback',
      title: typeof parsed.title === 'string' ? parsed.title : '',
      description: typeof parsed.description === 'string' ? parsed.description : ''
    };
  } catch {
    window.localStorage.removeItem(SUPPORT_FEEDBACK_DRAFT_STORAGE_KEY);
    return null;
  }
}

function writeSupportFeedbackDraft(draft: SupportFeedbackDraftStorage) {
  const hasContent = draft.title.trim() || draft.description.trim();
  if (!hasContent && draft.type === 'feedback') {
    window.localStorage.removeItem(SUPPORT_FEEDBACK_DRAFT_STORAGE_KEY);
    return;
  }
  window.localStorage.setItem(SUPPORT_FEEDBACK_DRAFT_STORAGE_KEY, JSON.stringify(draft));
}

function clearSupportFeedbackDraft() {
  window.localStorage.removeItem(SUPPORT_FEEDBACK_DRAFT_STORAGE_KEY);
}

function normalizeDesktopBridgeError(error: unknown) {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  return raw
    .replace(/^Error invoking remote method '[^']+':\s*/i, '')
    .replace(/^Error:\s*/i, '')
    .replace(/^TypeError:\s*/i, '')
    .trim() || 'request_failed';
}

function formatSupportAttachmentSize(sizeBytes: number) {
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return '-';
  }
  if (sizeBytes >= 1024 * 1024) {
    return `${(sizeBytes / 1024 / 1024).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;
}

function formatSupportDate(value: string | null | undefined, locale: Locale) {
  if (!value) {
    return '-';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat(isChineseDesktopUiLocale(locale) ? 'zh-CN' : 'en-US', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

function isPreviewableImageAttachment(attachment: DesktopSupportAttachmentV1) {
  return attachment.contentType.toLowerCase().startsWith('image/');
}

function buildSupportFeedbackSubmitInput(input: {
  type: DesktopSupportTicketTypeV1;
  title: string;
  description: string;
  localAttachments: DesktopSupportLocalAttachmentInputV1[];
}): DesktopSupportCreateFeedbackInputV1 {
  return {
    type: input.type,
    title: input.title,
    description: input.description,
    includeDiagnostic: SUPPORT_FEEDBACK_INCLUDE_DIAGNOSTIC,
    includeScreenshot: true,
    localAttachments: input.localAttachments
  };
}

export function SupportFeedbackWindowApp() {
  const bridge = (window as Window & { kt4Desktop?: SupportFeedbackBridgeApi }).kt4Desktop;
  const params = new URLSearchParams(window.location.search);
  const locale = resolveLocale(params.get('locale'));
  const [theme, setTheme] = useState<DesktopWindowTheme>(() => resolveWindowThemeFromLocation());
  const initialDraftRef = useRef(readSupportFeedbackDraft());
  const [activeTab, setActiveTab] = useState<'create' | 'tickets'>('create');
  const [draftType, setDraftType] = useState<DesktopSupportTicketTypeV1>(
    initialDraftRef.current?.type ?? 'feedback'
  );
  const [draftTitle, setDraftTitle] = useState(initialDraftRef.current?.title ?? '');
  const [draftDescription, setDraftDescription] = useState(initialDraftRef.current?.description ?? '');
  const [draftAttachments, setDraftAttachments] = useState<DesktopSupportLocalAttachmentInputV1[]>([]);
  const [tickets, setTickets] = useState<DesktopSupportTicketListResultV1 | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<DesktopSupportTicketDetailV1 | null>(null);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [replyDraft, setReplyDraft] = useState('');
  const [replyAttachments, setReplyAttachments] = useState<DesktopSupportLocalAttachmentInputV1[]>([]);
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [previewAttachment, setPreviewAttachment] = useState<DesktopSupportAttachmentPreviewV1 | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const ticketTypeOptions = useMemo(
    () => [
      { value: 'feedback', label: isChineseDesktopUiLocale(locale) ? '意见' : 'Feedback' },
      { value: 'bug', label: isChineseDesktopUiLocale(locale) ? '故障' : 'Bug' },
      { value: 'question', label: isChineseDesktopUiLocale(locale) ? '咨询' : 'Question' },
      { value: 'other', label: isChineseDesktopUiLocale(locale) ? '其它' : 'Other' }
    ],
    [locale]
  );

  const resolveStatusLabel = (status: DesktopSupportTicketStatusV1) => {
    const zh: Record<DesktopSupportTicketStatusV1, string> = {
      open: '待处理',
      processing: '处理中',
      waiting_user: '待补充',
      resolved: '已解决',
      closed: '已关闭'
    };
    const en: Record<DesktopSupportTicketStatusV1, string> = {
      open: 'Open',
      processing: 'Processing',
      waiting_user: 'Waiting',
      resolved: 'Resolved',
      closed: 'Closed'
    };
    return isChineseDesktopUiLocale(locale) ? zh[status] : en[status];
  };

  const resolveTypeLabel = (type: DesktopSupportTicketTypeV1) => {
    const option = ticketTypeOptions.find((item) => item.value === type);
    return option?.label ?? type;
  };

  const resolveSenderLabel = (senderType: DesktopSupportMessageV1['senderType']) => {
    if (senderType === 'support') {
      return isChineseDesktopUiLocale(locale) ? '客服' : 'Support';
    }
    if (senderType === 'system') {
      return isChineseDesktopUiLocale(locale) ? '系统' : 'System';
    }
    return isChineseDesktopUiLocale(locale) ? '我' : 'Me';
  };

  const resolveStatusSummary = (ticket: DesktopSupportTicketV1) => {
    if (selectedTicket?.ticket.id === ticket.id) {
      const latestMessage = [...selectedTicket.messages]
        .filter((item) => item.visibility === 'public')
        .at(-1);
      if (latestMessage?.content?.trim()) {
        return `${resolveSenderLabel(latestMessage.senderType)}：${latestMessage.content.trim()}`;
      }
    }

    if (ticket.status === 'waiting_user') {
      return isChineseDesktopUiLocale(locale) ? '等待你补充信息' : 'Waiting for your update';
    }
    if (ticket.status === 'processing') {
      return isChineseDesktopUiLocale(locale) ? '客服正在处理' : 'Support is working on it';
    }
    if (ticket.status === 'resolved') {
      return isChineseDesktopUiLocale(locale) ? '问题已解决' : 'Resolved';
    }
    if (ticket.status === 'closed') {
      return isChineseDesktopUiLocale(locale) ? '工单已关闭' : 'Closed';
    }
    return isChineseDesktopUiLocale(locale) ? '已提交，等待客服处理' : 'Submitted, waiting for support';
  };

  const initialSelectedTicketMessage = useMemo(() => {
    if (!selectedTicket) {
      return null;
    }
    return selectedTicket.messages.find((item) => {
      return item.visibility === 'public' &&
        item.senderType === 'user' &&
        item.content.trim() === selectedTicket.ticket.description.trim();
    }) ?? selectedTicket.messages.find((item) => item.visibility === 'public' && item.senderType === 'user') ?? null;
  }, [selectedTicket]);

  const initialSelectedTicketAttachments = useMemo(() => {
    if (!selectedTicket) {
      return [];
    }
    if (initialSelectedTicketMessage?.attachments?.length) {
      return initialSelectedTicketMessage.attachments;
    }
    return (selectedTicket.attachments ?? []).filter((item) => {
      if (!initialSelectedTicketMessage?.id) {
        return true;
      }
      return !item.messageId || item.messageId === initialSelectedTicketMessage.id;
    });
  }, [initialSelectedTicketMessage, selectedTicket]);

  const renderAttachmentList = (
    attachments: DesktopSupportAttachmentV1[] | undefined,
    ticketId?: string
  ) => {
    if (!attachments?.length) {
      return null;
    }
    return (
      <div className="support-ticket-attachments">
        {attachments.map((attachment) => (
          <button
            key={attachment.id}
            className="support-ticket-attachment-chip"
            data-role={attachment.attachmentRole ?? 'user_attachment'}
            data-clickable={ticketId && isPreviewableImageAttachment(attachment) ? 'true' : undefined}
            title={attachment.fileName}
            type="button"
            disabled={!ticketId || !isPreviewableImageAttachment(attachment)}
            onClick={() => {
              if (!bridge || !ticketId || !isPreviewableImageAttachment(attachment)) {
                return;
              }
              setPreviewAttachment(null);
              setPreviewError(null);
              setPreviewLoading(true);
              void bridge.getSupportAttachmentPreview({
                ticketId,
                attachmentId: attachment.id
              })
                .then((preview) => {
                  setPreviewAttachment(preview);
                })
                .catch((previewLoadError) => {
                  setPreviewError(normalizeDesktopBridgeError(previewLoadError));
                })
                .finally(() => {
                  setPreviewLoading(false);
                });
            }}
          >
            <span className="support-ticket-attachment-chip__name">{attachment.fileName}</span>
            <span className="support-ticket-attachment-chip__meta">
              {attachment.attachmentRole === 'system_screenshot'
                ? isChineseDesktopUiLocale(locale) ? '界面截图' : 'Screenshot'
                : `${formatSupportAttachmentSize(attachment.sizeBytes)}${isPreviewableImageAttachment(attachment) ? ` · ${isChineseDesktopUiLocale(locale) ? '查看' : 'View'}` : ''}`}
            </span>
          </button>
        ))}
      </div>
    );
  };

  const loadTickets = useCallback(async () => {
    if (!bridge) {
      setError('preload bridge unavailable');
      return;
    }
    setLoadingTickets(true);
    setError(null);
    try {
      const result = await bridge.listMySupportTickets();
      setTickets(result);
      if (selectedTicket && !result.items.some((item) => item.id === selectedTicket.ticket.id)) {
        setSelectedTicket(null);
      }
    } catch (loadError) {
      setError(normalizeDesktopBridgeError(loadError));
    } finally {
      setLoadingTickets(false);
    }
  }, [bridge, selectedTicket]);

  useEffect(() => {
    document.title = isChineseDesktopUiLocale(locale) ? '反馈' : 'Support';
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
    return bridge?.onSupportFeedbackThemeChanged?.((payload) => {
      setTheme(resolveWindowTheme(payload.theme));
    });
  }, [bridge]);

  useEffect(() => {
    document.documentElement.classList.add('support-feedback-scroll-page');
    document.body.classList.add('support-feedback-scroll-page');
    return () => {
      document.documentElement.classList.remove('support-feedback-scroll-page');
      document.body.classList.remove('support-feedback-scroll-page');
    };
  }, []);

  useEffect(() => {
    writeSupportFeedbackDraft({
      type: draftType,
      title: draftTitle,
      description: draftDescription
    });
  }, [draftDescription, draftTitle, draftType]);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  useEffect(() => {
    if (!selectedTicket) {
      return;
    }
    markSupportFeedbackTicketSeen(selectedTicket);
  }, [selectedTicket]);

  const handleSelectAttachments = async () => {
    if (!bridge) {
      setError('preload bridge unavailable');
      return;
    }
    setError(null);
    try {
      const selected = await bridge.selectSupportAttachments();
      setDraftAttachments((current) => {
        const byPath = new Map(current.map((item) => [item.filePath, item] as const));
        for (const item of selected) {
          byPath.set(item.filePath, item);
        }
        return Array.from(byPath.values()).slice(0, 10);
      });
    } catch (selectError) {
      setError(normalizeDesktopBridgeError(selectError));
    }
  };

  const handleSelectReplyAttachments = async () => {
    if (!bridge) {
      setError('preload bridge unavailable');
      return;
    }
    setError(null);
    try {
      const selected = await bridge.selectSupportAttachments();
      setReplyAttachments((current) => {
        const byPath = new Map(current.map((item) => [item.filePath, item] as const));
        for (const item of selected) {
          byPath.set(item.filePath, item);
        }
        return Array.from(byPath.values()).slice(0, 10);
      });
    } catch (selectError) {
      setError(normalizeDesktopBridgeError(selectError));
    }
  };

  const scrollTicketCardIntoView = (ticketId: string) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const ticketCard = Array.from(document.querySelectorAll<HTMLElement>('.support-ticket-card'))
          .find((item) => item.dataset.supportTicketId === ticketId);
        if (!ticketCard) {
          return;
        }

        const headerHeight = document.querySelector<HTMLElement>('.support-feedback-window__header')
          ?.getBoundingClientRect().height ?? 72;
        const targetTop = Math.max(0, window.scrollY + ticketCard.getBoundingClientRect().top - headerHeight - 10);
        window.scrollTo({ top: targetTop, behavior: 'smooth' });
      });
    });
  };

  const handleSubmitTicket = async () => {
    if (!bridge) {
      setError('preload bridge unavailable');
      return;
    }
    const title = draftTitle.trim();
    const description = draftDescription.trim();
    if (!title || !description) {
      setError(isChineseDesktopUiLocale(locale) ? '请填写标题和内容' : 'Title and description are required.');
      return;
    }
    setSubmitting(true);
    setError(null);
    setMessage(null);
    try {
      const detail = await bridge.createSupportTicket(buildSupportFeedbackSubmitInput({
        type: draftType,
        title,
        description,
        localAttachments: draftAttachments
      }));
      clearSupportFeedbackDraft();
      setDraftType('feedback');
      setDraftTitle('');
      setDraftDescription('');
      setDraftAttachments([]);
      setSelectedTicket(detail);
      setActiveTab('tickets');
      setMessage(isChineseDesktopUiLocale(locale) ? '反馈已提交' : 'Feedback submitted');
      await loadTickets();
    } catch (submitError) {
      setError(`${normalizeDesktopBridgeError(submitError)}${isChineseDesktopUiLocale(locale) ? '，草稿已保留' : ', draft saved'}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleTicket = async (ticketId: string) => {
    if (!bridge) {
      return;
    }
    if (selectedTicket?.ticket.id === ticketId) {
      setSelectedTicket(null);
      setReplyDraft('');
      setReplyAttachments([]);
      scrollTicketCardIntoView(ticketId);
      return;
    }
    setError(null);
    try {
      setSelectedTicket(await bridge.getMySupportTicket({ ticketId }));
      setReplyAttachments([]);
      setPreviewAttachment(null);
      setPreviewError(null);
    } catch (detailError) {
      setError(normalizeDesktopBridgeError(detailError));
    }
  };

  const handleSubmitReply = async () => {
    if (!bridge || !selectedTicket) {
      return;
    }
    const content = replyDraft.trim();
    if (!content) {
      setError(isChineseDesktopUiLocale(locale) ? '请填写补充内容' : 'Reply content is required.');
      return;
    }
    setReplySubmitting(true);
    setError(null);
    try {
      setSelectedTicket(await bridge.addMySupportTicketMessage({
        ticketId: selectedTicket.ticket.id,
        message: {
          content,
          localAttachments: replyAttachments
        }
      }));
      setReplyDraft('');
      setReplyAttachments([]);
      await loadTickets();
      setMessage(isChineseDesktopUiLocale(locale) ? '已补充反馈' : 'Reply added');
    } catch (replyError) {
      setError(normalizeDesktopBridgeError(replyError));
    } finally {
      setReplySubmitting(false);
    }
  };

  return (
    <ThemedWindowShell className="support-feedback-window-shell" kind="support-feedback" theme={theme}>
      <Modal
        opened={previewLoading || Boolean(previewAttachment) || Boolean(previewError)}
        onClose={() => {
          setPreviewAttachment(null);
          setPreviewError(null);
          setPreviewLoading(false);
        }}
        title={previewAttachment?.fileName ?? (isChineseDesktopUiLocale(locale) ? '图片预览' : 'Image preview')}
        centered
        size="auto"
      >
        {previewLoading ? (
          <Text size="sm" c="dimmed">{isChineseDesktopUiLocale(locale) ? '正在加载图片...' : 'Loading image...'}</Text>
        ) : null}
        {previewError ? (
          <Text size="sm" c="red">{previewError}</Text>
        ) : null}
        {previewAttachment ? (
          <Image
            src={previewAttachment.url}
            alt={previewAttachment.fileName}
            fit="contain"
            mah="70vh"
            maw="78vw"
          />
        ) : null}
      </Modal>
      <section className="support-feedback-window" role="dialog" aria-modal="true" aria-label={isChineseDesktopUiLocale(locale) ? '反馈' : 'Support'}>
        <header className="support-feedback-window__header window-drag-region">
          <div className="support-feedback-window__heading">
            <span className="support-feedback-window__icon" aria-hidden="true"><IconLifebuoy size={18} /></span>
            <div>
              <h1>{isChineseDesktopUiLocale(locale) ? '反馈' : 'Support'}</h1>
              <p>{isChineseDesktopUiLocale(locale) ? '提交意见、故障和补充记录' : 'Submit feedback, issues, and follow-ups'}</p>
            </div>
          </div>
          <button type="button" className="support-feedback-window__close window-no-drag" onClick={() => window.close()} aria-label="Close">
            <IconX size={16} />
          </button>
        </header>
        <main className="support-feedback-window__body window-no-drag">
          <Tabs value={activeTab} onChange={(value) => setActiveTab(value === 'tickets' ? 'tickets' : 'create')}>
            <Tabs.List>
              <Tabs.Tab value="create">{isChineseDesktopUiLocale(locale) ? '提交' : 'Submit'}</Tabs.Tab>
              <Tabs.Tab value="tickets">{isChineseDesktopUiLocale(locale) ? '记录' : 'Tickets'}</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="create" pt="md">
              <Stack gap="md" className="support-feedback-form">
                <Select
                  label={isChineseDesktopUiLocale(locale) ? '类型' : 'Type'}
                  data={ticketTypeOptions}
                  value={draftType}
                  onChange={(value) => setDraftType((value as DesktopSupportTicketTypeV1 | null) ?? 'feedback')}
                  classNames={themedFieldClassNames}
                  allowDeselect={false}
                />
                <TextInput
                  label={isChineseDesktopUiLocale(locale) ? '标题' : 'Title'}
                  value={draftTitle}
                  onChange={(event) => setDraftTitle(event.currentTarget.value)}
                  placeholder={isChineseDesktopUiLocale(locale) ? '简要描述问题或建议' : 'Briefly describe the issue or suggestion'}
                  classNames={themedFieldClassNames}
                />
                <Textarea
                  label={isChineseDesktopUiLocale(locale) ? '内容' : 'Description'}
                  value={draftDescription}
                  onChange={(event) => setDraftDescription(event.currentTarget.value)}
                  placeholder={isChineseDesktopUiLocale(locale) ? '补充复现步骤、期望结果或影响范围' : 'Add steps, expected result, or impact'}
                  minRows={5}
                  autosize
                  classNames={themedFieldClassNames}
                />
                <Paper withBorder className="support-feedback-attachments">
                  <Group justify="space-between" align="center" gap="sm" wrap="nowrap">
                    <Stack gap={2}>
                      <Text size="sm" fw={700}>{isChineseDesktopUiLocale(locale) ? '附件' : 'Attachments'}</Text>
                      <Text size="sm" c="dimmed">
                        {isChineseDesktopUiLocale(locale)
                          ? '支持图片、PDF、日志和压缩包，最多 10 个。'
                          : 'Images, PDF, logs, and zip files. Up to 10.'}
                      </Text>
                    </Stack>
                    <Button
                      size="xs"
                      variant="default"
                      leftSection={<IconPaperclip size={14} />}
                      disabled={submitting || draftAttachments.length >= 10}
                      onClick={() => void handleSelectAttachments()}
                    >
                      {isChineseDesktopUiLocale(locale) ? '添加' : 'Add'}
                    </Button>
                  </Group>
                  {draftAttachments.length > 0 ? (
                    <Stack gap={6} mt="sm" className="support-feedback-attachment-list">
                      {draftAttachments.map((attachment) => (
                        <Group key={attachment.id} justify="space-between" align="center" gap="sm" wrap="nowrap" className="support-feedback-attachment-row">
                          <Box className="support-feedback-attachment-row__main">
                            <Text size="sm" fw={700} truncate>{attachment.fileName}</Text>
                            <Text size="xs" c="dimmed">
                              {attachment.contentType} · {formatSupportAttachmentSize(attachment.sizeBytes)}
                            </Text>
                          </Box>
                          <ActionIcon
                            size="sm"
                            variant="subtle"
                            color="gray"
                            aria-label={isChineseDesktopUiLocale(locale) ? '移除附件' : 'Remove attachment'}
                            onClick={() => setDraftAttachments((current) => current.filter((item) => item.id !== attachment.id))}
                          >
                            <IconX size={14} />
                          </ActionIcon>
                        </Group>
                      ))}
                    </Stack>
                  ) : null}
                </Paper>
                {error ? <Text c="red" size="sm">{error}</Text> : null}
                {message ? <Text c="green" size="sm">{message}</Text> : null}
                <Group justify="flex-end" gap="sm">
                  <Button variant="default" onClick={() => window.close()}>
                    {isChineseDesktopUiLocale(locale) ? '取消' : 'Cancel'}
                  </Button>
                  <Button
                    leftSection={<IconLifebuoy size={16} />}
                    loading={submitting}
                    disabled={!draftTitle.trim() || !draftDescription.trim()}
                    onClick={() => void handleSubmitTicket()}
                  >
                    {isChineseDesktopUiLocale(locale) ? '提交反馈' : 'Submit'}
                  </Button>
                </Group>
              </Stack>
            </Tabs.Panel>
            <Tabs.Panel value="tickets" pt="md">
              <Stack gap="sm">
                <Group justify="space-between" align="center">
                  <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '我的反馈' : 'My tickets'}</Text>
                  <Button size="xs" variant="default" leftSection={<IconRefresh size={14} />} loading={loadingTickets} onClick={() => void loadTickets()}>
                    {isChineseDesktopUiLocale(locale) ? '刷新' : 'Refresh'}
                  </Button>
                </Group>
                {error ? <Text c="red" size="sm">{error}</Text> : null}
                {message ? <Text c="green" size="sm">{message}</Text> : null}
                <Box className="support-ticket-timeline">
                  {(tickets?.items ?? []).length === 0 ? (
                    <Text c="dimmed" size="sm">
                      {loadingTickets
                        ? isChineseDesktopUiLocale(locale) ? '正在加载...' : 'Loading...'
                        : isChineseDesktopUiLocale(locale) ? '暂无反馈记录' : 'No support tickets yet'}
                    </Text>
                ) : (
                  (tickets?.items ?? []).map((ticket) => (
                      <article
                        key={ticket.id}
                        className="support-ticket-card"
                        data-support-ticket-id={ticket.id}
                        data-expanded={selectedTicket?.ticket.id === ticket.id ? 'true' : undefined}
                      >
                        <button
                          type="button"
                          className="support-ticket-row"
                          data-active={selectedTicket?.ticket.id === ticket.id ? 'true' : undefined}
                          onClick={() => void handleToggleTicket(ticket.id)}
                        >
                          <span className="support-ticket-row__status-dot" data-status={ticket.status} aria-hidden="true" />
                          <span className="support-ticket-row__main">
                            <span className="support-ticket-row__title">{ticket.title}</span>
                            <span className="support-ticket-row__meta">
                              {resolveTypeLabel(ticket.type)} · {ticket.ticketNo || ticket.id} · {formatSupportDate(ticket.updatedAt, locale)}
                            </span>
                            <span className="support-ticket-row__summary">{resolveStatusSummary(ticket)}</span>
                          </span>
                          <span className="support-ticket-row__side">
                            <Badge variant="light">{resolveStatusLabel(ticket.status)}</Badge>
                            <span className="support-ticket-row__chevron" aria-hidden="true" />
                          </span>
                        </button>
                        {selectedTicket?.ticket.id === ticket.id ? (
                          <div className="support-ticket-thread">
                            <div className="support-ticket-thread__inner">
                              <div className="support-ticket-thread__meta">
                                <span>{resolveTypeLabel(selectedTicket.ticket.type)}</span>
                                <span>{resolveStatusLabel(selectedTicket.ticket.status)}</span>
                                <span>{selectedTicket.ticket.ticketNo || selectedTicket.ticket.id}</span>
                                <span>
                                  {isChineseDesktopUiLocale(locale) ? '创建' : 'Created'} {formatSupportDate(selectedTicket.ticket.createdAt, locale)}
                                </span>
                              </div>
                              <div className="support-ticket-message-list">
                                <Box className="support-ticket-message" data-sender="user">
                                  <div className="support-ticket-message__head">
                                    <span>{isChineseDesktopUiLocale(locale) ? '我提交的反馈' : 'My feedback'}</span>
                                    <span>{formatSupportDate(selectedTicket.ticket.createdAt, locale)}</span>
                                  </div>
                                  <Text size="sm">{selectedTicket.ticket.description}</Text>
                                  {renderAttachmentList(initialSelectedTicketAttachments, selectedTicket.ticket.id)}
                                </Box>
                                {selectedTicket.messages
                                  .filter((item) => {
                                    if (item.visibility !== 'public') {
                                      return false;
                                    }
                                    return !(initialSelectedTicketMessage && item.id === initialSelectedTicketMessage.id);
                                  })
                                  .map((item) => (
                                    <Box key={item.id} className="support-ticket-message" data-sender={item.senderType}>
                                      <div className="support-ticket-message__head">
                                        <span>{resolveSenderLabel(item.senderType)}</span>
                                        <span>{formatSupportDate(item.createdAt, locale)}</span>
                                      </div>
                                      <Text size="sm">{item.content}</Text>
                                      {renderAttachmentList(item.attachments, selectedTicket.ticket.id)}
                                    </Box>
                                  ))}
                              </div>
                              {selectedTicket.ticket.status === 'closed' || selectedTicket.ticket.status === 'resolved' ? (
                                <div className="support-ticket-closed-note">
                                  {isChineseDesktopUiLocale(locale)
                                    ? '该工单已收口，如需继续反馈请提交新工单。'
                                    : 'This ticket is closed. Submit a new ticket for further feedback.'}
                                </div>
                              ) : (
                                <Stack gap="xs" className="support-ticket-reply">
                                  <Textarea
                                    label={isChineseDesktopUiLocale(locale) ? '补充说明' : 'Add reply'}
                                    value={replyDraft}
                                    onChange={(event) => setReplyDraft(event.currentTarget.value)}
                                    placeholder={isChineseDesktopUiLocale(locale) ? '继续补充问题、截图说明或处理结果反馈' : 'Add details or follow-up feedback'}
                                    minRows={3}
                                    autosize
                                    classNames={themedFieldClassNames}
                                  />
                                  <Paper withBorder className="support-feedback-attachments support-feedback-attachments--reply">
                                    <Group justify="space-between" align="center" gap="sm" wrap="nowrap">
                                      <Stack gap={2}>
                                        <Text size="sm" fw={700}>{isChineseDesktopUiLocale(locale) ? '附件（可选）' : 'Attachments (optional)'}</Text>
                                        <Text size="sm" c="dimmed">
                                          {isChineseDesktopUiLocale(locale)
                                            ? '补充说明可继续添加附件，最多 10 个。'
                                            : 'You can continue adding attachments, up to 10.'}
                                        </Text>
                                      </Stack>
                                      <Button
                                        size="xs"
                                        variant="default"
                                        leftSection={<IconPaperclip size={14} />}
                                        disabled={replySubmitting || replyAttachments.length >= 10}
                                        onClick={() => void handleSelectReplyAttachments()}
                                      >
                                        {replyAttachments.length > 0
                                          ? (isChineseDesktopUiLocale(locale) ? '继续添加' : 'Add more')
                                          : (isChineseDesktopUiLocale(locale) ? '添加附件' : 'Add')}
                                      </Button>
                                    </Group>
                                    {replyAttachments.length > 0 ? (
                                      <Stack gap={6} mt="sm" className="support-feedback-attachment-list">
                                        {replyAttachments.map((attachment) => (
                                          <Group key={attachment.id} justify="space-between" align="center" gap="sm" wrap="nowrap" className="support-feedback-attachment-row">
                                            <Box className="support-feedback-attachment-row__main">
                                              <Text size="sm" fw={700} truncate>{attachment.fileName}</Text>
                                              <Text size="xs" c="dimmed">
                                                {attachment.contentType} · {formatSupportAttachmentSize(attachment.sizeBytes)}
                                              </Text>
                                            </Box>
                                            <ActionIcon
                                              size="sm"
                                              variant="subtle"
                                              color="gray"
                                              aria-label={isChineseDesktopUiLocale(locale) ? '移除附件' : 'Remove attachment'}
                                              onClick={() => setReplyAttachments((current) => current.filter((item) => item.id !== attachment.id))}
                                            >
                                              <IconX size={14} />
                                            </ActionIcon>
                                          </Group>
                                        ))}
                                      </Stack>
                                    ) : null}
                                  </Paper>
                                  <Group justify="flex-end">
                                    <Button size="xs" loading={replySubmitting} disabled={!replyDraft.trim()} onClick={() => void handleSubmitReply()}>
                                      {isChineseDesktopUiLocale(locale) ? '发送补充' : 'Send reply'}
                                    </Button>
                                  </Group>
                                </Stack>
                              )}
                            </div>
                          </div>
                        ) : null}
                      </article>
                    ))
                  )}
                </Box>
              </Stack>
            </Tabs.Panel>
          </Tabs>
        </main>
      </section>
    </ThemedWindowShell>
  );
}
