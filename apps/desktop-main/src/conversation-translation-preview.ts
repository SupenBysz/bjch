import type {
  CreateContactProfileRequestV1,
  ComposerTranslationChannelV1,
  ConversationTranslationPreviewChannelOptionV1,
  ConversationTranslationPreviewProviderOptionV1,
  ConversationTranslationPreviewContextRequestV1,
  ConversationTranslationPreviewContextV1,
  DefaultTranslationChannelV1,
  LocalTranslationPreviewRequestV1,
  LocalTranslationPreviewResultV1,
  TranslationProviderIdV1,
  TranslationRequestV1,
  TranslationResultV1
} from '@kt4/contracts';
import type { ContactProfileRuntime } from './contact-profile-runtime';
import {
  classifyTranslationNeed,
  hasMeaningfulTranslationContent,
  normalizeTranslationContentText
} from './translation-bypass-text';
import { inferTargetLanguageFromPhone } from './phone-country-language';

const PREVIEW_SOURCE_LANG = 'zh-Hans-CN';

const LANGUAGE_LABELS: Record<string, string> = {
  auto: '自动检测',
  zh: '中文',
  'zh-cn': '简体中文',
  'zh-hans-cn': '简体中文',
  'zh-hant': '繁体中文',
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
  'ms-arab': '马来语（阿拉伯文）',
  hi: '印地语',
  'mni-mtei': '曼尼普尔语（梅泰语）',
  ar: '阿拉伯语',
  tr: '土耳其语',
  fa: '波斯语'
};

const LANGUAGE_LABEL_ALIASES: Record<string, string> = {
  'zh-hans': 'zh-hans-cn',
  'zh-hant-tw': 'zh-tw',
  'zh-hant-hk': 'zh-tw',
  iw: 'he',
  jv: 'jw',
  tl: 'fil'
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

const LANGUAGE_FLAG_COUNTRIES: Record<string, string> = {
  ab: 'GE',
  ace: 'ID',
  ach: 'UG',
  af: 'ZA',
  alz: 'UG',
  am: 'ET',
  ar: 'SA',
  as: 'IN',
  awa: 'IN',
  ay: 'BO',
  ba: 'RU',
  ban: 'ID',
  bbc: 'ID',
  bem: 'ZM',
  bew: 'ID',
  bho: 'IN',
  bik: 'PH',
  bm: 'ML',
  bn: 'BD',
  br: 'FR',
  btx: 'ID',
  bts: 'ID',
  bua: 'RU',
  ceb: 'PH',
  cgg: 'UG',
  chm: 'RU',
  ckb: 'IQ',
  cnh: 'MM',
  crh: 'UA',
  crs: 'SC',
  cs: 'CZ',
  cv: 'RU',
  cy: 'GB',
  da: 'DK',
  de: 'DE',
  din: 'SS',
  doi: 'IN',
  dov: 'ZW',
  dv: 'MV',
  dz: 'BT',
  ee: 'GH',
  el: 'GR',
  en: 'US',
  eo: 'UN',
  es: 'ES',
  eu: 'ES',
  fa: 'IR',
  ff: 'SN',
  fil: 'PH',
  fi: 'FI',
  fj: 'FJ',
  fr: 'FR',
  fy: 'NL',
  gaa: 'GH',
  gd: 'GB',
  gl: 'ES',
  gn: 'PY',
  gom: 'IN',
  gu: 'IN',
  ha: 'NG',
  haw: 'US',
  he: 'IL',
  hi: 'IN',
  hil: 'PH',
  hmn: 'CN',
  hrx: 'BR',
  ht: 'HT',
  hu: 'HU',
  hy: 'AM',
  ig: 'NG',
  ilo: 'PH',
  it: 'IT',
  iw: 'IL',
  ja: 'JP',
  jw: 'ID',
  ka: 'GE',
  kk: 'KZ',
  km: 'KH',
  kn: 'IN',
  ko: 'KR',
  kri: 'SL',
  ktu: 'CD',
  ku: 'TR',
  ky: 'KG',
  la: 'VA',
  lb: 'LU',
  lg: 'UG',
  li: 'NL',
  lij: 'IT',
  lmo: 'IT',
  ln: 'CD',
  lo: 'LA',
  ltg: 'LV',
  luo: 'KE',
  lus: 'IN',
  mai: 'IN',
  mak: 'ID',
  mg: 'MG',
  mi: 'NZ',
  min: 'ID',
  'mni-mtei': 'IN',
  mr: 'IN',
  'ms-arab': 'MY',
  ms: 'MY',
  my: 'MM',
  ne: 'NP',
  new: 'NP',
  nl: 'NL',
  no: 'NO',
  nr: 'ZA',
  nso: 'ZA',
  nus: 'SS',
  ny: 'MW',
  oc: 'FR',
  om: 'ET',
  or: 'IN',
  pa: 'IN',
  'pa-arab': 'PK',
  pag: 'PH',
  pam: 'PH',
  pap: 'CW',
  pl: 'PL',
  ps: 'AF',
  pt: 'PT',
  qu: 'PE',
  rn: 'BI',
  ro: 'RO',
  rom: 'RO',
  ru: 'RU',
  sa: 'IN',
  scn: 'IT',
  sd: 'PK',
  sg: 'CF',
  shn: 'MM',
  si: 'LK',
  sm: 'WS',
  sn: 'ZW',
  so: 'SO',
  sq: 'AL',
  sr: 'RS',
  ss: 'SZ',
  st: 'LS',
  su: 'ID',
  sv: 'SE',
  sw: 'KE',
  ta: 'IN',
  tg: 'TJ',
  te: 'IN',
  ti: 'ER',
  tk: 'TM',
  tl: 'PH',
  tn: 'BW',
  ts: 'ZA',
  tt: 'RU',
  ug: 'CN',
  uk: 'UA',
  ur: 'PK',
  uz: 'UZ',
  vi: 'VN',
  xh: 'ZA',
  yi: 'IL',
  yo: 'NG',
  yua: 'MX',
  yue: 'HK',
  zu: 'ZA'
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

export function normalizeDefaultTranslationChannel(value?: string | null): DefaultTranslationChannelV1 {
  if (value === 'google-local' || value === 'gogopad-local') {
    return value;
  }
  if (value === 'gpt-input-refine-translate' || value === 'source-original') {
    return value;
  }
  return 'auto';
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

function toIntlLanguageCode(value: string) {
  return value
    .split('-')
    .filter(Boolean)
    .map((segment, index) => {
      if (index === 0) {
        return segment.toLowerCase();
      }
      if (segment.length === 4) {
        return `${segment.charAt(0).toUpperCase()}${segment.slice(1).toLowerCase()}`;
      }
      return segment.toUpperCase();
    })
    .join('-');
}

function resolveIntlLanguageLabel(value: string) {
  try {
    const label = new Intl.DisplayNames(['zh-CN'], { type: 'language' }).of(toIntlLanguageCode(value));
    const languageCode = value.split('-')[0]?.toLowerCase() ?? '';
    const normalizedLabel = `${label ?? ''}`.trim().toLowerCase();
    if (
      label &&
      normalizedLabel !== value.toLowerCase() &&
      normalizedLabel !== languageCode &&
      !normalizedLabel.startsWith(`${languageCode}(`) &&
      !normalizedLabel.startsWith(`${languageCode}（`)
    ) {
      return label;
    }
  } catch {
    return null;
  }
  return null;
}

export function resolvePreviewLanguageLabel(value?: string | null): string | null {
  const normalized = normalizePreviewLanguageCode(value);
  if (!normalized) {
    return null;
  }
  const aliased = LANGUAGE_LABEL_ALIASES[normalized] ?? normalized;
  return (
    LANGUAGE_LABELS[normalized] ??
    LANGUAGE_LABELS[aliased] ??
    LANGUAGE_LABELS[normalized.split('-')[0] ?? ''] ??
    resolveIntlLanguageLabel(aliased) ??
    normalized
  );
}

export function resolvePreviewLanguageRegionFlag(regionLabel?: string | null): string {
  const normalized = `${regionLabel ?? ''}`.trim().toLowerCase();
  if (!normalized) {
    return '';
  }
  return LANGUAGE_REGION_FLAGS[normalized] ?? '';
}

function countryCodeToFlagEmoji(countryCode: string) {
  const normalized = `${countryCode ?? ''}`.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(normalized)) {
    return '';
  }
  return normalized.replace(/[A-Z]/g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
}

function stripLeadingPreviewLanguageFlag(value: string) {
  const chars = Array.from(value.trim());
  if (chars.length < 2) {
    return value.trim();
  }
  const first = chars[0].codePointAt(0) ?? 0;
  const second = chars[1].codePointAt(0) ?? 0;
  if (first >= 0x1f1e6 && first <= 0x1f1ff && second >= 0x1f1e6 && second <= 0x1f1ff) {
    return chars.slice(2).join('').trim();
  }
  return value.trim();
}

export function resolvePreviewLanguageCodeFlag(value?: string | null): string {
  const normalized = normalizePreviewLanguageCode(value);
  if (!normalized || normalized === 'auto') {
    return '';
  }
  if (
    normalized === 'zh' ||
    normalized === 'zh-cn' ||
    normalized.startsWith('zh-hans') ||
    normalized === 'zh-tw' ||
    normalized.startsWith('zh-hant')
  ) {
    return countryCodeToFlagEmoji('CN');
  }

  const aliased = LANGUAGE_LABEL_ALIASES[normalized] ?? normalized;
  const languageRoot = normalized.split('-')[0] ?? '';
  const aliasedRoot = aliased.split('-')[0] ?? '';
  const mappedCountry =
    LANGUAGE_FLAG_COUNTRIES[normalized] ??
    LANGUAGE_FLAG_COUNTRIES[aliased] ??
    LANGUAGE_FLAG_COUNTRIES[languageRoot] ??
    LANGUAGE_FLAG_COUNTRIES[aliasedRoot];
  if (mappedCountry) {
    return countryCodeToFlagEmoji(mappedCountry);
  }

  const segments = normalized.split('-');
  const region = segments.length > 1 ? segments[segments.length - 1] : '';
  return /^[a-z]{2}$/.test(region) ? countryCodeToFlagEmoji(region) : '';
}

export function formatPreviewLanguageLabelForCompactDisplay(
  label?: string | null,
  languageCode?: string | null
): string {
  const normalized = `${label ?? ''}`.trim();
  if (!normalized) {
    return '';
  }
  let regionFlag = '';
  const displayText = normalized.replace(/\s*[（(]([^（）()]+)[）)]\s*$/, (segment, regionLabel) => {
    const flag = resolvePreviewLanguageRegionFlag(regionLabel);
    if (flag) {
      regionFlag = flag;
      return '';
    }
    return segment;
  }).trim();
  const flag = regionFlag || resolvePreviewLanguageCodeFlag(languageCode);
  const cleanDisplayText = stripLeadingPreviewLanguageFlag(displayText);
  return flag ? `${flag} ${cleanDisplayText}` : cleanDisplayText;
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
  translationPreferenceScope?: ConversationTranslationPreviewContextV1['translationPreferenceScope'];
  translationPreferenceUpdatedAt?: string | null;
  defaultTranslationChannel?: DefaultTranslationChannelV1 | null;
  forceDefaultTranslationChannel?: boolean | null;
  hasConversationPreference?: boolean | null;
  conversationPreferenceSuppressed?: boolean | null;
}): Promise<ConversationTranslationPreviewContextV1> {
  const sourceLang = PREVIEW_SOURCE_LANG;
  const sourceLangLabel = resolvePreviewLanguageLabel(sourceLang);
  const resolved = await input.contactProfileRuntime.resolveObservedConversation({
    accountId: input.accountId,
    conversationId: input.request.conversationId,
    peerId: input.request.peerId,
    title: input.request.title
  });

  const profileData = resolved.detail?.profileData && typeof resolved.detail.profileData === 'object'
    ? resolved.detail.profileData as Record<string, unknown>
    : null;
  const targetLangRaw =
    typeof resolved.detail?.profileData?.language === 'string'
      ? resolved.detail.profileData.language
      : null;
  const profileTargetLang = normalizePreviewLanguageCode(targetLangRaw);
  const phoneLanguage = profileTargetLang
    ? null
    : inferTargetLanguageFromPhone({
        platform: input.platform,
        profileData,
        conversationId: input.request.conversationId,
        peerId: input.request.peerId,
        title: input.request.title
      });
  const targetLang = profileTargetLang ?? phoneLanguage?.targetLang ?? null;
  const targetLangLabel = resolvePreviewLanguageLabel(targetLang);
  const targetLangSource = profileTargetLang
    ? 'profile'
    : phoneLanguage
      ? 'phone_country_auto'
      : 'missing';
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
    targetLangSource,
    targetLangConfidence: phoneLanguage?.confidence ?? null,
    phoneCountryCode: phoneLanguage?.countryCallingCode ?? null,
    selectedProvider,
    selectedProviderLabel: PROVIDER_LABELS[selectedProvider],
    availableLocalProviders,
    composerTranslationChannel,
    translationPreferenceScope: input.translationPreferenceScope ?? 'workspace',
    translationPreferenceUpdatedAt: input.translationPreferenceUpdatedAt ?? null,
    defaultTranslationChannel: normalizeDefaultTranslationChannel(input.defaultTranslationChannel),
    forceDefaultTranslationChannel: input.forceDefaultTranslationChannel === true,
    hasConversationPreference: input.hasConversationPreference === true,
    conversationPreferenceSuppressed: input.conversationPreferenceSuppressed === true,
    availableTranslationChannels,
    enabled: Boolean(targetLang),
    disabledReason: targetLang
      ? null
      : resolved.matched?.id || creatablePayload
        ? 'missing_customer_language'
        : 'contact_not_matched'
  };
}

function normalizePreviewRequestText(input: unknown) {
  return normalizeTranslationContentText(input);
}

export async function requestLocalTranslationPreview(
  input: LocalTranslationPreviewRequestV1,
  options?: {
    executeTranslation?: (request: TranslationRequestV1) => Promise<TranslationResultV1>;
    selectedProvider?: TranslationProviderIdV1;
  }
): Promise<LocalTranslationPreviewResultV1> {
  const startedAt = Date.now();
  const sourceText = normalizePreviewRequestText(input.sourceText);
  const sourceClassification = classifyTranslationNeed(sourceText);
  const targetLang = normalizePreviewLanguageCode(input.targetLang) ?? `${input.targetLang ?? ''}`.trim();
  const normalizedSourceLang = normalizePreviewLanguageCode(input.sourceLang);
  const fallbackSourceLang = `${input.sourceLang ?? ''}`.trim();
  const sourceLang = normalizedSourceLang || fallbackSourceLang || 'zh-Hans-CN';
  const backwardTargetLang = sourceLang === 'auto' ? PREVIEW_SOURCE_LANG : sourceLang;

  if (!hasMeaningfulTranslationContent(sourceText)) {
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

  if (sourceClassification.kind === 'source_original' || sourceClassification.kind === 'media_only') {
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
        billingReason: sourceClassification.reasonCode,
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
      translatedText: normalizePreviewRequestText(result.translatedText),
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
