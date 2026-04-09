import type {
  ConversationTranslationPreviewContextRequestV1,
  ConversationTranslationPreviewContextV1,
  LocalTranslationPreviewRequestV1,
  LocalTranslationPreviewResultV1
} from '@kt3/contracts';
import type { ContactProfileRuntime } from './contact-profile-runtime';

const PREVIEW_SOURCE_LANG = 'zh-Hans-CN';

const LANGUAGE_LABELS: Record<string, string> = {
  zh: '中文',
  'zh-cn': '简体中文',
  'zh-hans-cn': '简体中文',
  'zh-tw': '繁体中文',
  en: '英语',
  'en-us': '英语（美国）',
  'en-gb': '英语（英国）',
  'en-au': '英语（澳大利亚）',
  'en-nz': '英语（新西兰）',
  fr: '法语',
  de: '德语',
  es: '西班牙语',
  it: '意大利语',
  pt: '葡萄牙语',
  'pt-br': '葡萄牙语（巴西）',
  ru: '俄语',
  ja: '日语',
  ko: '韩语',
  vi: '越南语',
  th: '泰语',
  id: '印尼语',
  ms: '马来语',
  hi: '印地语',
  ar: '阿拉伯语',
  tr: '土耳其语',
  fa: '波斯语'
};

export function normalizePreviewLanguageCode(value?: string | null): string | null {
  const normalized = `${value ?? ''}`.trim().replace(/_/g, '-').toLowerCase();
  if (!normalized) {
    return null;
  }
  if (normalized === 'zh-hans') {
    return 'zh-hans-cn';
  }
  return normalized;
}

export function resolvePreviewLanguageLabel(value?: string | null): string | null {
  const normalized = normalizePreviewLanguageCode(value);
  if (!normalized) {
    return null;
  }
  return LANGUAGE_LABELS[normalized] ?? LANGUAGE_LABELS[normalized.split('-')[0] ?? ''] ?? normalized;
}

export async function resolveConversationTranslationPreviewContext(input: {
  platform: string;
  accountId: string;
  request: ConversationTranslationPreviewContextRequestV1;
  contactProfileRuntime: ContactProfileRuntime;
}): Promise<ConversationTranslationPreviewContextV1> {
  const sourceLang = PREVIEW_SOURCE_LANG;
  const resolved = await input.contactProfileRuntime.resolveObservedConversation({
    accountId: input.accountId,
    conversationId: input.request.conversationId,
    peerId: input.request.peerId,
    title: input.request.title
  });

  const targetLangRaw =
    typeof resolved.detail?.profileCore?.language === 'string'
      ? resolved.detail.profileCore.language
      : null;
  const targetLang = normalizePreviewLanguageCode(targetLangRaw);
  const targetLangLabel = resolvePreviewLanguageLabel(targetLang);

  return {
    platform: input.platform,
    accountId: input.accountId,
    conversationId: input.request.conversationId ?? null,
    peerId: input.request.peerId ?? null,
    title: input.request.title ?? null,
    matchedContactId: resolved.matched?.id ?? null,
    sourceLang,
    targetLang,
    targetLangLabel,
    enabled: Boolean(targetLang),
    disabledReason: targetLang ? null : 'missing_customer_language'
  };
}

export async function requestLocalTranslationPreview(
  input: LocalTranslationPreviewRequestV1
): Promise<LocalTranslationPreviewResultV1> {
  const startedAt = Date.now();
  const sourceText = `${input.sourceText ?? ''}`.trim();
  const targetLang = normalizePreviewLanguageCode(input.targetLang) ?? `${input.targetLang ?? ''}`.trim();

  if (!sourceText) {
    return {
      sourceText: '',
      sourceLangDetected: input.sourceLang,
      targetLang,
      translatedText: '',
      provider: 'mock-local-preview',
      mode: input.mode,
      elapsedMs: Date.now() - startedAt
    };
  }

  const translatedText =
    input.mode === 'backward'
      ? `[回译:${resolvePreviewLanguageLabel(input.sourceLang) ?? input.sourceLang}] ${sourceText}`
      : `[${resolvePreviewLanguageLabel(targetLang) ?? targetLang}] ${sourceText}`;

  return {
    sourceText,
    sourceLangDetected: input.sourceLang,
    targetLang,
    translatedText,
    provider: 'mock-local-preview',
    mode: input.mode,
    elapsedMs: Math.max(1, Date.now() - startedAt)
  };
}
