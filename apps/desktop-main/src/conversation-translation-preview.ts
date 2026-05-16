import type {
  CreateContactProfileRequestV1,
  ComposerTranslationChannelV1,
  ConversationTranslationPreviewChannelOptionV1,
  ConversationTranslationPreviewProviderOptionV1,
  ConversationTranslationPreviewContextRequestV1,
  ConversationTranslationPreviewContextV1,
  LocalTranslationPreviewRequestV1,
  LocalTranslationPreviewResultV1,
  TranslationProviderIdV1,
  TranslationRequestV1,
  TranslationResultV1
} from '@kt4/contracts';
import type { ContactProfileRuntime } from './contact-profile-runtime';
import { isTranslationBypassText } from './translation-bypass-text';

const PREVIEW_SOURCE_LANG = 'zh-Hans-CN';

const LANGUAGE_LABELS: Record<string, string> = {
  auto: '自动检测',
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

const LANGUAGE_REGION_FLAGS: Record<string, string> = {
  美国: '🇺🇸',
  美: '🇺🇸',
  us: '🇺🇸',
  usa: '🇺🇸',
  'united states': '🇺🇸',
  英国: '🇬🇧',
  uk: '🇬🇧',
  gb: '🇬🇧',
  britain: '🇬🇧',
  'great britain': '🇬🇧',
  'united kingdom': '🇬🇧',
  澳大利亚: '🇦🇺',
  澳洲: '🇦🇺',
  au: '🇦🇺',
  australia: '🇦🇺',
  新西兰: '🇳🇿',
  nz: '🇳🇿',
  'new zealand': '🇳🇿',
  巴西: '🇧🇷',
  br: '🇧🇷',
  brazil: '🇧🇷',
  加拿大: '🇨🇦',
  ca: '🇨🇦',
  canada: '🇨🇦'
};

const PROVIDER_LABELS: Record<'google-local' | 'gogopad-local', string> = {
  'google-local': 'Google',
  'gogopad-local': 'GoGoPad'
};

export function normalizeComposerTranslationChannel(value?: string | null): ComposerTranslationChannelV1 {
  if (value === 'gpt-input-refine-translate') {
    return 'gpt-input-refine-translate';
  }
  if (value === 'source-original') {
    return 'source-original';
  }
  return 'local-provider';
}

export function buildConversationTranslationPreviewChannelOptions(input?: {
  selectedProvider?: 'google-local' | 'gogopad-local';
  composerTranslationChannel?: ComposerTranslationChannelV1 | null;
}): ConversationTranslationPreviewChannelOptionV1[] {
  const selectedProvider = input?.selectedProvider === 'gogopad-local' ? 'gogopad-local' : 'google-local';
  const providerLabel = PROVIDER_LABELS[selectedProvider];
  return [
    {
      id: 'local-provider',
      label: providerLabel,
      description: '普通翻译通道',
      provider: selectedProvider,
      enabled: true
    },
    {
      id: 'gpt-input-refine-translate',
      label: 'GPT',
      description: 'AI 润色翻译，不读取上下文',
      provider: 'ai-context',
      enabled: true
    },
    {
      id: 'source-original',
      label: '不翻译',
      description: '按原文发送，不扣翻译字符',
      provider: selectedProvider,
      enabled: true
    }
  ];
}

export function buildConversationTranslationPreviewCreateContactPayload(input: {
  request: ConversationTranslationPreviewContextRequestV1;
  targetLang?: string | null;
}): CreateContactProfileRequestV1 | null {
  const peerId = `${input.request.peerId ?? ''}`.trim();
  const conversationId = `${input.request.conversationId ?? ''}`.trim();
  const title = `${input.request.title ?? ''}`.trim();
  const targetUid = peerId || conversationId;
  if (!targetUid) {
    return null;
  }

  const displayName = title || targetUid;
  const profileData: Record<string, unknown> = {
    name: displayName,
    peerId,
    conversationId
  };
  const nextTargetLang = normalizePreviewLanguageCode(input.targetLang) ?? `${input.targetLang ?? ''}`.trim();
  if (nextTargetLang) {
    profileData.language = nextTargetLang;
  }

  return {
    targetUid,
    displayName,
    profileData
  };
}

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

export function resolvePreviewLanguageRegionFlag(regionLabel?: string | null): string {
  const normalized = `${regionLabel ?? ''}`.trim().toLowerCase();
  if (!normalized) {
    return '';
  }
  return LANGUAGE_REGION_FLAGS[normalized] ?? '';
}

export function formatPreviewLanguageLabelForCompactDisplay(label?: string | null): string {
  const normalized = `${label ?? ''}`.trim();
  if (!normalized) {
    return '';
  }
  return normalized.replace(/\s*[（(]([^（）()]+)[）)]\s*$/, (segment, regionLabel) => {
    const flag = resolvePreviewLanguageRegionFlag(regionLabel);
    return flag ? ` ${flag}` : segment;
  });
}

export function buildConversationTranslationPreviewProviderOptions(input?: {
  selectedProvider?: 'google-local' | 'gogopad-local';
  availableProviders?: string[];
}): ConversationTranslationPreviewProviderOptionV1[] {
  const selectedProvider = input?.selectedProvider === 'gogopad-local' ? 'gogopad-local' : 'google-local';
  const availableProviders = new Set(
    Array.isArray(input?.availableProviders)
      ? input.availableProviders.filter(
          (provider): provider is 'google-local' | 'gogopad-local' =>
            provider === 'google-local' || provider === 'gogopad-local'
        )
      : ['google-local']
  );

  if (!availableProviders.has(selectedProvider)) {
    availableProviders.add(selectedProvider);
  }

  return (['google-local', 'gogopad-local'] as const)
    .filter((provider) => availableProviders.has(provider))
    .map((provider) => ({
      id: provider,
      label: PROVIDER_LABELS[provider],
      enabled: true
    }));
}

export async function resolveConversationTranslationPreviewContext(input: {
  platform: string;
  accountId: string;
  request: ConversationTranslationPreviewContextRequestV1;
  contactProfileRuntime: ContactProfileRuntime;
  selectedProvider?: 'google-local' | 'gogopad-local';
  availableProviders?: string[];
  composerTranslationChannel?: ComposerTranslationChannelV1 | null;
}): Promise<ConversationTranslationPreviewContextV1> {
  const sourceLang = PREVIEW_SOURCE_LANG;
  const sourceLangLabel = resolvePreviewLanguageLabel(sourceLang);
  const resolved = await input.contactProfileRuntime.resolveObservedConversation({
    accountId: input.accountId,
    conversationId: input.request.conversationId,
    peerId: input.request.peerId,
    title: input.request.title
  });

  const targetLangRaw =
    typeof resolved.detail?.profileData?.language === 'string'
      ? resolved.detail.profileData.language
      : null;
  const targetLang = normalizePreviewLanguageCode(targetLangRaw);
  const targetLangLabel = resolvePreviewLanguageLabel(targetLang);
  const creatablePayload = resolved.matched?.id
    ? null
    : buildConversationTranslationPreviewCreateContactPayload({ request: input.request });
  const selectedProvider = input.selectedProvider === 'gogopad-local' ? 'gogopad-local' : 'google-local';
  const composerTranslationChannel = normalizeComposerTranslationChannel(input.composerTranslationChannel);
  const availableLocalProviders = buildConversationTranslationPreviewProviderOptions({
    selectedProvider,
    availableProviders: input.availableProviders
  });
  const availableTranslationChannels = buildConversationTranslationPreviewChannelOptions({
    selectedProvider,
    composerTranslationChannel
  });

  return {
    platform: input.platform,
    accountId: input.accountId,
    conversationId: input.request.conversationId ?? null,
    peerId: input.request.peerId ?? null,
    title: input.request.title ?? null,
    matchedContactId: resolved.matched?.id ?? null,
    sourceLang,
    sourceLangLabel,
    targetLang,
    targetLangLabel,
    targetLangSource: targetLang ? 'profile' : 'missing',
    selectedProvider,
    selectedProviderLabel: PROVIDER_LABELS[selectedProvider],
    availableLocalProviders,
    composerTranslationChannel,
    availableTranslationChannels,
    enabled: Boolean(targetLang),
    disabledReason: targetLang
      ? null
      : resolved.matched?.id || creatablePayload
        ? 'missing_customer_language'
        : 'contact_not_matched'
  };
}

export async function requestLocalTranslationPreview(
  input: LocalTranslationPreviewRequestV1,
  options?: {
    executeTranslation?: (request: TranslationRequestV1) => Promise<TranslationResultV1>;
    selectedProvider?: TranslationProviderIdV1;
  }
): Promise<LocalTranslationPreviewResultV1> {
  const startedAt = Date.now();
  const sourceText = `${input.sourceText ?? ''}`.trim();
  const targetLang = normalizePreviewLanguageCode(input.targetLang) ?? `${input.targetLang ?? ''}`.trim();
  const normalizedSourceLang = normalizePreviewLanguageCode(input.sourceLang);
  const fallbackSourceLang = `${input.sourceLang ?? ''}`.trim();
  const sourceLang = normalizedSourceLang || fallbackSourceLang || 'zh-Hans-CN';
  const backwardTargetLang = sourceLang === 'auto' ? PREVIEW_SOURCE_LANG : sourceLang;

  if (!sourceText) {
    return {
      sourceText: '',
      sourceLangDetected: sourceLang,
      targetLang,
      translatedText: '',
      provider: 'mock-local-preview',
      mode: input.mode,
      elapsedMs: Date.now() - startedAt
    };
  }

  if (isTranslationBypassText(sourceText)) {
    const provider = input.provider ?? options?.selectedProvider ?? 'google-local';
    return {
      sourceText,
      sourceLangDetected: sourceLang,
      targetLang,
      translatedText: sourceText,
      provider,
      mode: input.mode,
      elapsedMs: Math.max(1, Date.now() - startedAt),
      translationId: `preview:${input.platform}:${input.accountId}:${input.conversationId ?? 'standalone'}:${input.mode}:translation-not-required`,
      usage: {
        sourceCharCount: sourceText.length,
        resultCharCount: sourceText.length,
        billableCharCount: 0,
        chargedCharCount: 0,
        provider,
        mode: 'translate',
        latencyMs: Math.max(1, Date.now() - startedAt),
        success: true,
        billable: false,
        billingReason: 'translation_not_required',
        billingStatus: 'not_required',
        usageVersion: 'translation-usage-v1',
        executionSide: 'client'
      }
    };
  }

  if (options?.executeTranslation) {
    const requestId = `preview:${input.platform}:${input.accountId}:${input.conversationId ?? 'standalone'}:${input.mode}:${Date.now()}`;
    const actualSourceLang = input.mode === 'backward' ? targetLang : sourceLang;
    const actualTargetLang = input.mode === 'backward' ? backwardTargetLang : targetLang;
    const provider = input.provider ?? options.selectedProvider;
    const contextMessages = Array.isArray(input.contextMessages)
      ? input.contextMessages.map((message) => `${message ?? ''}`.trim()).filter(Boolean)
      : [];
    const aiInputRefineTranslate = provider === 'ai-context' && input.aiMode === 'input_refine_translate';
    const result = await options.executeTranslation({
      requestId,
      conversationId: input.conversationId ?? '__preview__',
      provider,
      priority: 'high',
      purpose: provider === 'ai-context' ? 'input_gpt' : 'input_google',
      mode: provider === 'ai-context'
        ? aiInputRefineTranslate
          ? 'refine_translate'
          : 'translate_with_context'
        : 'translate',
      sourceLang: actualSourceLang,
      targetLang: actualTargetLang,
      text: sourceText,
      contextMode: aiInputRefineTranslate ? 'none' : input.contextMode,
      contextDigest: input.contextDigest,
      contextMessages: provider === 'ai-context' && !aiInputRefineTranslate
        ? contextMessages.length
          ? contextMessages
          : [`outgoing: ${sourceText}`]
        : undefined
    });

    return {
      sourceText,
      sourceLangDetected: result.detectedSourceLang ?? actualSourceLang,
      targetLang,
      translatedText: `${result.translatedText ?? ''}`.trim(),
      provider: result.usage.provider,
      mode: input.mode,
      elapsedMs: Math.max(1, Date.now() - startedAt),
      translationId: `${requestId}:completed`,
      usage: result.usage
    };
  }

  const translatedText = sourceText;

  return {
    sourceText,
    sourceLangDetected: sourceLang,
    targetLang,
    translatedText,
    provider: 'mock-local-preview',
    mode: input.mode,
    elapsedMs: Math.max(1, Date.now() - startedAt)
  };
}
