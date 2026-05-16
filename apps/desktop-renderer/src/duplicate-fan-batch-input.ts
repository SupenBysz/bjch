import { isChineseDesktopUiLocale } from './i18n/locales';
import type {
  DesktopDuplicateFanBatchInputItemV1,
  DesktopDuplicateFanDetectionModeV1,
  DesktopDuplicateFanInputKindV1,
  DesktopDuplicateFanPlatformV1
} from '@kt4/contracts';

export const DUPLICATE_FAN_BATCH_LIMIT = 100;

export type DuplicateFanLocalInputStatus =
  | 'valid'
  | 'duplicate'
  | 'invalid';

export interface DuplicateFanParsedInputItem {
  inputItemId: string;
  sourceIndex: number;
  rawInput: string;
  inputKind: DesktopDuplicateFanInputKindV1 | null;
  platform?: DesktopDuplicateFanPlatformV1;
  normalizedValue: string;
  status: DuplicateFanLocalInputStatus;
  duplicateOfInputItemId?: string;
  invalidReason?: string;
}

export interface DuplicateFanParseResult {
  items: DuplicateFanParsedInputItem[];
  validItems: DesktopDuplicateFanBatchInputItemV1[];
  stats: {
    total: number;
    valid: number;
    duplicate: number;
    invalid: number;
    overLimit: boolean;
  };
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_PATTERN = /^@?[a-zA-Z0-9_][a-zA-Z0-9_.-]{1,63}$/;

function splitInput(value: string) {
  return value
    .split(/[\s,;，；]+/g)
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeEmail(value: string) {
  const next = value.trim().toLowerCase();
  return EMAIL_PATTERN.test(next) ? next : '';
}

function normalizePhone(value: string) {
  const trimmed = value.trim();
  const hasLeadingPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/[^\d]/g, '');
  if (digits.length < 7 || digits.length > 15) {
    return '';
  }
  return `${hasLeadingPlus ? '+' : ''}${digits}`;
}

function normalizeUsername(value: string) {
  const trimmed = value.trim().replace(/^@+/, '').toLowerCase();
  if (!USERNAME_PATTERN.test(trimmed)) {
    return '';
  }
  return trimmed;
}

function normalizeExternalUid(value: string) {
  const trimmed = value.trim();
  if (trimmed.length < 3 || trimmed.length > 128 || /\s/.test(trimmed)) {
    return '';
  }
  return trimmed;
}

function buildInputItemId(sourceIndex: number, inputKind: DesktopDuplicateFanInputKindV1 | null, normalizedValue: string) {
  const safeKind = inputKind ?? 'invalid';
  const safeValue = normalizedValue.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 48) || 'empty';
  return `batch-input-${sourceIndex}-${safeKind}-${safeValue}`;
}

function resolveContactInput(rawInput: string) {
  const email = normalizeEmail(rawInput);
  if (email) {
    return {
      inputKind: 'email' as const,
      normalizedValue: email
    };
  }
  const phone = normalizePhone(rawInput);
  if (phone) {
    return {
      inputKind: 'phone' as const,
      normalizedValue: phone
    };
  }
  return null;
}

export function parseDuplicateFanBatchInput(args: {
  value: string;
  detectionMode: DesktopDuplicateFanDetectionModeV1;
  platform?: DesktopDuplicateFanPlatformV1;
  locale?: 'zh-CN' | 'en-US';
}): DuplicateFanParseResult {
  const locale = args.locale ?? 'zh-CN';
  const rawItems = splitInput(args.value);
  const seen = new Map<string, DuplicateFanParsedInputItem>();
  const items = rawItems.map((rawInput, index): DuplicateFanParsedInputItem => {
    let inputKind: DesktopDuplicateFanInputKindV1 | null = null;
    let normalizedValue = '';
    let invalidReason = '';

    if (args.detectionMode === 'contact') {
      const contact = resolveContactInput(rawInput);
      if (contact) {
        inputKind = contact.inputKind;
        normalizedValue = contact.normalizedValue;
      } else {
        invalidReason = isChineseDesktopUiLocale(locale) ? '不是有效手机号或邮箱' : 'Invalid phone or email';
      }
    } else if (!args.platform) {
      inputKind = args.detectionMode;
      invalidReason = isChineseDesktopUiLocale(locale) ? '请选择平台' : 'Select a platform first';
    } else if (args.detectionMode === 'username') {
      const username = normalizeUsername(rawInput);
      inputKind = 'username';
      if (username) {
        normalizedValue = username;
      } else {
        invalidReason = isChineseDesktopUiLocale(locale) ? '不是有效 username' : 'Invalid username';
      }
    } else {
      const externalUid = normalizeExternalUid(rawInput);
      inputKind = 'external_uid';
      if (externalUid) {
        normalizedValue = externalUid;
      } else {
        invalidReason = isChineseDesktopUiLocale(locale) ? '不是有效平台唯一 ID' : 'Invalid platform ID';
      }
    }

    const dedupeKey = inputKind && normalizedValue
      ? `${args.platform ?? 'contact'}:${inputKind}:${normalizedValue}`
      : '';
    const duplicateOf = dedupeKey ? seen.get(dedupeKey) : undefined;
    const status: DuplicateFanLocalInputStatus = invalidReason
      ? 'invalid'
      : duplicateOf
        ? 'duplicate'
        : 'valid';
    const item: DuplicateFanParsedInputItem = {
      inputItemId: buildInputItemId(index, inputKind, normalizedValue),
      sourceIndex: index,
      rawInput,
      inputKind,
      platform: args.detectionMode === 'contact' ? undefined : args.platform,
      normalizedValue,
      status,
      duplicateOfInputItemId: duplicateOf?.inputItemId,
      invalidReason: status === 'duplicate'
        ? (isChineseDesktopUiLocale(locale) ? '重复输入，已合并检测' : 'Duplicate input, merged into one check')
        : invalidReason || undefined
    };
    if (dedupeKey && status === 'valid') {
      seen.set(dedupeKey, item);
    }
    return item;
  });

  const validItems = items
    .filter((item): item is DuplicateFanParsedInputItem & {
      inputKind: DesktopDuplicateFanInputKindV1;
      normalizedValue: string;
      status: 'valid';
    } => item.status === 'valid' && Boolean(item.inputKind) && Boolean(item.normalizedValue))
    .map((item) => ({
      inputItemId: item.inputItemId,
      sourceIndex: item.sourceIndex,
      rawInput: item.rawInput,
      inputKind: item.inputKind,
      platform: item.platform,
      normalizedValue: item.normalizedValue
    }));

  return {
    items,
    validItems,
    stats: {
      total: items.length,
      valid: validItems.length,
      duplicate: items.filter((item) => item.status === 'duplicate').length,
      invalid: items.filter((item) => item.status === 'invalid').length,
      overLimit: validItems.length > DUPLICATE_FAN_BATCH_LIMIT
    }
  };
}
