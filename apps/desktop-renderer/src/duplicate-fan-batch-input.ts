import { resolveDesktopUiLocalizedText, type DesktopUiLocale } from './i18n/locales';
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

const DUPLICATE_FAN_PARSE_MESSAGES = {
  invalidContact: {
    'zh-CN': '不是有效手机号或邮箱',
    'en-US': 'Invalid phone or email',
    'zh-TW': '不是有效手機號或信箱',
    'ja-JP': '有効な電話番号またはメールではありません',
    'ko-KR': '유효한 전화번호 또는 이메일이 아닙니다',
    'th-TH': 'ไม่ใช่เบอร์โทรหรืออีเมลที่ถูกต้อง',
    'vi-VN': 'Không phải số điện thoại hoặc email hợp lệ',
    'id-ID': 'Bukan nomor telepon atau email yang valid',
        'my': 'တရားဝင် မိုဘိုင်းဖုန်းနံပါတ် သို့မဟုတ် အီးမေးလ်လိပ်စာ မဟုတ်ပါ။',
'es-ES': 'Teléfono o correo no válido',
    'pt-BR': 'Telefone ou email inválido'
  },
  selectPlatform: {
    'zh-CN': '请选择平台',
    'en-US': 'Select a platform first',
    'zh-TW': '請選擇平台',
    'ja-JP': '先にプラットフォームを選択してください',
    'ko-KR': '먼저 플랫폼을 선택하세요',
    'th-TH': 'เลือกแพลตฟอร์มก่อน',
    'vi-VN': 'Chọn nền tảng trước',
    'id-ID': 'Pilih platform terlebih dahulu',
        'my': 'ပလက်ဖောင်းတစ်ခုကို ရွေးပါ။',
'es-ES': 'Selecciona primero una plataforma',
    'pt-BR': 'Selecione uma plataforma primeiro'
  },
  invalidUsername: {
    'zh-CN': '不是有效 username',
    'en-US': 'Invalid username',
    'zh-TW': '不是有效 username',
    'ja-JP': '有効な username ではありません',
    'ko-KR': '유효한 username이 아닙니다',
    'th-TH': 'username ไม่ถูกต้อง',
    'vi-VN': 'Username không hợp lệ',
    'id-ID': 'Username tidak valid',
        'my': 'မှန်ကန်သော အသုံးပြုသူအမည် မဟုတ်ပါ။',
'es-ES': 'Username no válido',
    'pt-BR': 'Username inválido'
  },
  invalidExternalUid: {
    'zh-CN': '不是有效平台唯一 ID',
    'en-US': 'Invalid platform ID',
    'zh-TW': '不是有效平台唯一 ID',
    'ja-JP': '有効なプラットフォーム ID ではありません',
    'ko-KR': '유효한 플랫폼 ID가 아닙니다',
    'th-TH': 'ID แพลตฟอร์มไม่ถูกต้อง',
    'vi-VN': 'ID nền tảng không hợp lệ',
    'id-ID': 'ID platform tidak valid',
        'my': 'မှန်ကန်သော ပလပ်ဖောင်း သီးသန့် ID မဟုတ်ပါ။',
'es-ES': 'ID de plataforma no válido',
    'pt-BR': 'ID da plataforma inválido'
  },
  duplicateInput: {
    'zh-CN': '重复输入，已合并检测',
    'en-US': 'Duplicate input, merged into one check',
    'zh-TW': '重複輸入，已合併檢測',
    'ja-JP': '重複入力のため、1 件にまとめて確認します',
    'ko-KR': '중복 입력은 하나로 합쳐 검사합니다',
    'th-TH': 'ข้อมูลซ้ำ รวมเป็นรายการเดียวเพื่อตรวจ',
    'vi-VN': 'Dữ liệu trùng, đã gộp để kiểm tra',
    'id-ID': 'Input duplikat, digabung untuk pemeriksaan',
        'my': 'ကူးယူထည့်သွင်းမှု၊ ပေါင်းစပ်သိရှိမှု',
'es-ES': 'Entrada duplicada, combinada en una comprobación',
    'pt-BR': 'Entrada duplicada, mesclada em uma verificação'
  }
} as const;

function resolveParseMessage(locale: DesktopUiLocale, key: keyof typeof DUPLICATE_FAN_PARSE_MESSAGES) {
  return resolveDesktopUiLocalizedText(locale, DUPLICATE_FAN_PARSE_MESSAGES[key]);
}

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
  locale?: DesktopUiLocale;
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
        invalidReason = resolveParseMessage(locale, 'invalidContact');
      }
    } else if (!args.platform) {
      inputKind = args.detectionMode;
      invalidReason = resolveParseMessage(locale, 'selectPlatform');
    } else if (args.detectionMode === 'username') {
      const username = normalizeUsername(rawInput);
      inputKind = 'username';
      if (username) {
        normalizedValue = username;
      } else {
        invalidReason = resolveParseMessage(locale, 'invalidUsername');
      }
    } else {
      const externalUid = normalizeExternalUid(rawInput);
      inputKind = 'external_uid';
      if (externalUid) {
        normalizedValue = externalUid;
      } else {
        invalidReason = resolveParseMessage(locale, 'invalidExternalUid');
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
        ? resolveParseMessage(locale, 'duplicateInput')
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
