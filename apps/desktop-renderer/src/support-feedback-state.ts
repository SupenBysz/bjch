import type {
  DesktopSupportMessageV1,
  DesktopSupportTicketDetailV1
} from '@kt4/contracts';

export const SUPPORT_FEEDBACK_SEEN_STORAGE_KEY = 'kt4-support-feedback-seen-public-reply-by-ticket-v1';

type SupportFeedbackSeenMap = Record<string, string>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function readSupportFeedbackSeenMap(): SupportFeedbackSeenMap {
  if (typeof window === 'undefined') {
    return {};
  }
  const raw = window.localStorage.getItem(SUPPORT_FEEDBACK_SEEN_STORAGE_KEY);
  if (!raw) {
    return {};
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!isRecord(parsed)) {
      return {};
    }
    return Object.fromEntries(
      Object.entries(parsed)
        .filter((entry): entry is [string, string] => typeof entry[0] === 'string' && typeof entry[1] === 'string' && entry[0].trim() !== '' && entry[1].trim() !== '')
    );
  } catch {
    return {};
  }
}

function writeSupportFeedbackSeenMap(value: SupportFeedbackSeenMap) {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.setItem(SUPPORT_FEEDBACK_SEEN_STORAGE_KEY, JSON.stringify(value));
}

export function resolveLatestPublicMessage(messages: DesktopSupportMessageV1[]): DesktopSupportMessageV1 | null {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const item = messages[index];
    if (item?.visibility === 'public') {
      return item;
    }
  }
  return null;
}

export function resolveLatestPublicReplyMessage(detail: DesktopSupportTicketDetailV1): DesktopSupportMessageV1 | null {
  for (let index = detail.messages.length - 1; index >= 0; index -= 1) {
    const item = detail.messages[index];
    if (item?.visibility === 'public' && item.senderType !== 'user') {
      return item;
    }
  }
  return null;
}

export function markSupportFeedbackTicketSeen(detail: DesktopSupportTicketDetailV1) {
  if (typeof window === 'undefined') {
    return;
  }
  const latestPublicMessage = resolveLatestPublicMessage(detail.messages);
  if (!latestPublicMessage?.createdAt || !detail.ticket.id) {
    return;
  }
  const next = {
    ...readSupportFeedbackSeenMap(),
    [detail.ticket.id]: latestPublicMessage.createdAt
  };
  writeSupportFeedbackSeenMap(next);
}

export function resolveSupportFeedbackSeenAt(ticketId: string): string {
  return readSupportFeedbackSeenMap()[ticketId] ?? '';
}
