import type {
  ConversationArchiveQueryConversationAttachmentItemV1,
  ConversationArchiveQueryConversationMessageRowV1,
  ConversationEventV1,
  RuntimeMessageDisplayTranslationRequestItemV1,
  RuntimeMessageDisplayTranslationPartV1,
  RuntimeMessageDisplayTranslationResolveRequestV1,
  RuntimeMessageDisplayTranslationResolveResultV1,
  RuntimeMessageDisplayTranslationResultItemV1,
  TranslationLocalProviderIdV1,
  TranslationModeV1,
  TranslationRequestV1,
  TranslationResultV1,
  VoiceTranslationAudioV1,
  VoiceTranslationResultV1
} from '@kt4/contracts';
import type { ConversationArchiveRuntime } from './conversation-archive-runtime';
import { buildConversationTranslationSourceTextHash } from './conversation-translation-archive';
import { createDesktopPerformanceTimer, measureDesktopPerformance } from './diagnostics/performance';
import {
  classifyTranslationNeed,
  hasMeaningfulTranslationContent,
  normalizeTranslationContentText,
  type TranslationNeedClassification
} from './translation-bypass-text';

export interface MessageDisplayTranslationResolverOptions {
  archiveRuntime: Pick<ConversationArchiveRuntime, 'findCurrentMessage' | 'findReusableTranslation' | 'queryConversationAttachments'>;
  appendEvent(event: ConversationEventV1): Promise<void>;
  translate(request: TranslationRequestV1): Promise<TranslationResultV1>;
  translateVoice?: (request: MessageDisplayVoiceTranslationRequest) => Promise<VoiceTranslationResultV1>;
  provider: TranslationLocalProviderIdV1;
  getProvider?: () => TranslationLocalProviderIdV1;
  defaultTargetLang?: string;
  defaultMode?: TranslationModeV1;
  maxConcurrency?: number | null;
  now?: () => string;
  nextSeq?: () => number;
  logger?: Pick<Console, 'warn'>;
}

export interface MessageDisplayVoiceAudioInput extends VoiceTranslationAudioV1 {
  assetLocalId?: string;
  localFilePath?: string;
  sourceUrl?: string;
  downloadUrlSnapshot?: string;
}

export interface MessageDisplayVoiceTranslationRequest {
  requestId: string;
  conversationId: string;
  messageId?: string;
  clientMessageId?: string;
  platform: 'whatsapp' | 'telegram';
  accountId: string;
  targetLang: string;
  sourceLang?: string;
  audio: MessageDisplayVoiceAudioInput;
  purpose?: 'message_display';
}

export interface MessageDisplayTranslationResolver {
  resolve(
    request: RuntimeMessageDisplayTranslationResolveRequestV1,
    options?: { awaitQueued?: boolean }
  ): Promise<RuntimeMessageDisplayTranslationResolveResultV1>;
  waitForIdle(): Promise<void>;
}

interface SourceResolution {
  messageId: string;
  clientMessageId?: string;
  sourceText: string;
  visibleText?: string;
  sourceLang?: string;
  directDisplayText?: string;
  directProvider?: string;
  reasonCode?: string;
}

interface QueuedTranslationInput {
  request: RuntimeMessageDisplayTranslationResolveRequestV1;
  item: RuntimeMessageDisplayTranslationRequestItemV1;
  source: SourceResolution;
  targetLang: string;
  mode: TranslationModeV1;
  provider: TranslationLocalProviderIdV1;
  forceRefresh?: boolean;
}

interface VoiceAttachmentResolution {
  messageId: string;
  clientMessageId?: string;
  attachment: ConversationArchiveQueryConversationAttachmentItemV1;
  audio: MessageDisplayVoiceAudioInput;
  sourceLang?: string;
}

interface QueuedVoiceTranslationInput {
  request: RuntimeMessageDisplayTranslationResolveRequestV1;
  item: RuntimeMessageDisplayTranslationRequestItemV1;
  voice: VoiceAttachmentResolution;
  targetLang: string;
}

function normalizeText(input: unknown) {
  return `${input ?? ''}`.trim();
}

function normalizeDisplayContentText(input: unknown) {
  return normalizeTranslationContentText(input);
}

function hasDisplayContentText(input: unknown) {
  return hasMeaningfulTranslationContent(input);
}

function normalizeComparableText(input: unknown) {
  return normalizeDisplayContentText(input)
    .trim()
    .replace(/[\u200B\u200C\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase();
}

function normalizeLanguageFamily(input?: string | null) {
  const value = normalizeText(input).toLocaleLowerCase().replace(/_/g, '-');
  if (!value || value === 'auto' || value === 'und' || value === 'unknown') {
    return '';
  }
  if (value === 'zh' || value.startsWith('zh-') || value.startsWith('cmn')) {
    return 'zh';
  }
  return value.split('-')[0] || '';
}

function isDisplayTextEquivalent(left: unknown, right: unknown) {
  const normalizedLeft = normalizeComparableText(left);
  const normalizedRight = normalizeComparableText(right);
  return !!normalizedLeft && normalizedLeft === normalizedRight;
}

function isLikelyChineseText(input: unknown) {
  const text = normalizeText(input);
  if (!text) {
    return false;
  }
  if (/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(text)) {
    return false;
  }
  return /\p{Script=Han}/u.test(text);
}

function shouldSkipDisplayTranslationForTarget(input: {
  sourceText: string;
  targetLang: string;
  sourceLang?: string;
}) {
  const targetFamily = normalizeLanguageFamily(input.targetLang);
  const sourceFamily = normalizeLanguageFamily(input.sourceLang);
  if (sourceFamily && sourceFamily === targetFamily) {
    if (targetFamily === 'zh') {
      return isLikelyChineseText(input.sourceText);
    }
    return true;
  }
  if (targetFamily === 'zh' && !sourceFamily && isLikelyChineseText(input.sourceText)) {
    return true;
  }
  return false;
}

function isEvmWalletAddressText(value: unknown) {
  return /^0x[0-9a-fA-F]{40}$/.test(normalizeText(value));
}

function isPureUrlText(value: unknown) {
  const tokens = normalizeText(value).split(/\s+/).filter(Boolean);
  if (!tokens.length) {
    return false;
  }
  return tokens.every((token) =>
    /^(?:https?:\/\/|www\.)[^\s@]+\.[^\s@]+(?:\/\S*)?$/i.test(token) ||
    /^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}(?:\/\S*)?$/i.test(token)
  );
}

function isPureEmailText(value: unknown) {
  const tokens = normalizeText(value).split(/\s+/).filter(Boolean);
  if (!tokens.length) {
    return false;
  }
  return tokens.every((token) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(token));
}

function isLikelyPureMediaMessageText(value: unknown) {
  const normalized = normalizeText(value).toLocaleLowerCase();
  return /^(photo|image|picture|pic|video|gif|sticker|voice message|audio|file|document|照片|图片|图像|视频|动图|贴纸|表情|语音消息|语音|音频|文件|文档)$/.test(normalized);
}

function buildLikelyMediaAttachmentFileNameTextCandidates(value: unknown) {
  const normalized = normalizeText(value)
    .replace(/[\u202a-\u202e\u2066-\u2069]/g, '')
    .trim();
  if (!normalized) {
    return [];
  }
  const candidates = [normalized];
  const separators = [normalized.lastIndexOf(':'), normalized.lastIndexOf('：')].filter(
    (index) => index > 0 && index < 64
  );
  const separatorIndex = separators.length > 0 ? Math.max(...separators) : -1;
  if (separatorIndex > 0) {
    const withoutSender = normalized.slice(separatorIndex + 1).trim();
    if (withoutSender) {
      candidates.push(withoutSender);
    }
  }
  return candidates;
}

function isLikelyMediaAttachmentFileNameTextCandidate(value: unknown) {
  const lower = normalizeText(value).toLocaleLowerCase();
  const mediaExtension = /\.(?:png|jpe?g|webp|gif|bmp|heic|heif|mp4|mov|m4v|webm|avi|mkv|ogg|oga|opus|mp3|wav|m4a|aac|pdf|docx?|xlsx?|pptx?|txt|zip|rar|7z)$/i;
  if (!mediaExtension.test(lower)) {
    return false;
  }
  if (/^(?:tg_)?(?:image|photo|video|audio|voice|sticker|gif|file|document)[-_]?[a-z0-9_. -]*\./i.test(lower)) {
    return true;
  }
  if (/^(?:img|vid|aud|ptt|stk|doc)-[a-z0-9_. -]+\./i.test(lower)) {
    return true;
  }
  if (/^whatsapp (?:image|video|audio|voice message|document) .+\./i.test(lower)) {
    return true;
  }
  return /^[^\s]+\.[a-z0-9]{2,8}$/i.test(lower);
}

function isLikelyMediaAttachmentFileNameText(value: unknown) {
  return buildLikelyMediaAttachmentFileNameTextCandidates(value).some(isLikelyMediaAttachmentFileNameTextCandidate);
}

function isSupportedVoicePlatform(value: unknown): value is 'whatsapp' | 'telegram' {
  return value === 'whatsapp' || value === 'telegram';
}

function isLikelyAudioAttachment(attachment: ConversationArchiveQueryConversationAttachmentItemV1) {
  const kind = normalizeText(attachment.kind).toLocaleLowerCase();
  const mimeType = normalizeText(attachment.mimeType).toLocaleLowerCase();
  const fileName = normalizeText(attachment.fileName).toLocaleLowerCase();
  return (
    kind === 'audio' ||
    kind === 'voice' ||
    kind.includes('audio') ||
    kind.includes('voice') ||
    mimeType.startsWith('audio/') ||
    /\.(?:ogg|oga|opus|mp3|wav|webm|m4a|aac)$/i.test(fileName)
  );
}

function normalizeHttpOrDataUrl(input?: string | null) {
  const value = normalizeText(input);
  if (!value) {
    return '';
  }
  if (/^(?:https?:|data:)/i.test(value)) {
    return value;
  }
  return '';
}

function inferAudioFormat(input: ConversationArchiveQueryConversationAttachmentItemV1) {
  const mimeType = normalizeText(input.mimeType).toLocaleLowerCase();
  const fileName = normalizeText(input.fileName).toLocaleLowerCase();
  if (mimeType.includes('ogg') || fileName.endsWith('.ogg') || fileName.endsWith('.oga') || fileName.endsWith('.opus')) {
    return 'ogg';
  }
  if (mimeType.includes('mpeg') || mimeType.includes('mp3') || fileName.endsWith('.mp3')) {
    return 'mp3';
  }
  if (mimeType.includes('wav') || fileName.endsWith('.wav')) {
    return 'wav';
  }
  if (mimeType.includes('webm') || fileName.endsWith('.webm')) {
    return 'webm';
  }
  if (mimeType.includes('mp4') || fileName.endsWith('.m4a') || fileName.endsWith('.aac')) {
    return 'm4a';
  }
  return '';
}

function normalizePositiveInteger(value: unknown) {
  const numberValue = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numberValue) || numberValue <= 0) {
    return undefined;
  }
  return Math.floor(numberValue);
}

function buildVoiceAudioInput(
  attachment: ConversationArchiveQueryConversationAttachmentItemV1
): MessageDisplayVoiceAudioInput | null {
  const downloadUrlSnapshot = normalizeHttpOrDataUrl(attachment.downloadUrlSnapshot);
  const sourceUrl = normalizeHttpOrDataUrl(attachment.sourceUrl);
  const localFilePath = normalizeText(attachment.localStagingPath) || normalizeText(attachment.plannedLocalStagingPath);
  const dataURL = downloadUrlSnapshot.startsWith('data:') ? downloadUrlSnapshot : sourceUrl.startsWith('data:') ? sourceUrl : '';
  const url = dataURL ? '' : downloadUrlSnapshot || sourceUrl;
  if (!url && !dataURL && !localFilePath) {
    return null;
  }
  const mimeType = normalizeText(attachment.mimeType) || undefined;
  const format = inferAudioFormat(attachment) || undefined;
  return {
    type: 'audio',
    assetLocalId: normalizeText(attachment.assetLocalId) || undefined,
    url: url || undefined,
    dataURL: dataURL || undefined,
    localFilePath: localFilePath || undefined,
    sourceUrl: sourceUrl || undefined,
    downloadUrlSnapshot: downloadUrlSnapshot || undefined,
    format,
    mimeType,
    sha256: normalizeText(attachment.sha256) || undefined,
    sizeBytes: normalizePositiveInteger(attachment.sizeBytes)
  };
}

function buildVoiceAttachmentKey(voice: VoiceAttachmentResolution) {
  return (
    normalizeText(voice.audio.sha256) ||
    normalizeText(voice.audio.assetLocalId) ||
    normalizeText(voice.attachment.objectKey) ||
    normalizeText(voice.attachment.sourceUrl) ||
    normalizeText(voice.attachment.localStagingPath) ||
    voice.messageId
  );
}

function resolveNonLinguisticDisplaySkipReason(value: unknown) {
  const classification = classifyTranslationNeed(value);
  const text = normalizeText(classification.sourceText);
  if (classification.kind === 'empty_filtered') {
    return 'empty_source';
  }
  if (classification.kind === 'media_only') {
    return 'pure_media_message';
  }
  if (classification.kind === 'source_original') {
    return classification.reasonCode;
  }
  if (isEvmWalletAddressText(text)) {
    return 'wallet_address';
  }
  if (isPureUrlText(text)) {
    return 'url_text';
  }
  if (isPureEmailText(text)) {
    return 'email_text';
  }
  if (isLikelyPureMediaMessageText(text)) {
    return 'pure_media_message';
  }
  if (isLikelyMediaAttachmentFileNameText(text)) {
    return 'media_file_name';
  }
  const compact = text.replace(/\s+/g, '');
  if (!compact) {
    return 'empty_source';
  }
  if (!/[\p{L}]/u.test(compact)) {
    return 'non_linguistic_content';
  }
  return '';
}

function isSourceOriginalClassification(classification: TranslationNeedClassification) {
  return classification.kind === 'source_original';
}

function canUseOutgoingSourceAsDisplay(input: {
  sourceText: string;
  targetLang: string;
  sourceLang?: string;
  forceRefresh?: boolean;
}) {
  if (input.forceRefresh === true) {
    return false;
  }
  return shouldSkipDisplayTranslationForTarget({
    sourceText: input.sourceText,
    targetLang: input.targetLang,
    sourceLang: input.sourceLang
  });
}

function normalizeTrustedSourceLangForText(input: {
  sourceText: string;
  sourceLang?: string;
}) {
  const sourceLang = normalizeText(input.sourceLang);
  if (!sourceLang) {
    return undefined;
  }
  const sourceFamily = normalizeLanguageFamily(sourceLang);
  if (sourceFamily === 'zh' && !isLikelyChineseText(input.sourceText)) {
    return undefined;
  }
  return sourceLang;
}

function normalizeMode(input?: string | null): TranslationModeV1 {
  return input === 'translate_with_context' || input === 'reply_suggest' ? input : 'translate';
}

function isAuthSessionExpiredTranslationError(error: unknown) {
  const message = normalizeText(error instanceof Error ? error.message : String(error ?? '')).toLowerCase();
  return (
    message.includes('auth_session_expired') ||
    message.includes('gateway_auth_invalid') ||
    message.includes('auth_invalid_token') ||
    message.includes('authorization token is invalid') ||
    message.includes('invalid token') ||
    message.includes('token is invalid') ||
    message.includes('unauthorized')
  );
}

function isAuthSessionExpiredResult(item: RuntimeMessageDisplayTranslationResultItemV1 | null | undefined) {
  return item?.status === 'failed' && item.reasonCode === 'auth_session_expired';
}

function buildAuthSessionExpiredResult(
  item: RuntimeMessageDisplayTranslationRequestItemV1,
  targetLang: string
): RuntimeMessageDisplayTranslationResultItemV1 {
  const messageId = normalizeText(item.messageId);
  const clientMessageId = normalizeText(item.clientMessageId);
  const sourceText = normalizeText(item.sourceText) || normalizeText(item.observedText) || undefined;
  return {
    messageId: messageId || undefined,
    clientMessageId: clientMessageId || undefined,
    status: 'failed',
    sourceText,
    targetLang,
    reasonCode: 'auth_session_expired'
  };
}

function normalizeMaxConcurrency(input?: number | null) {
  if (input == null) {
    return 3;
  }
  if (input === Number.POSITIVE_INFINITY || input <= 0) {
    return Number.POSITIVE_INFINITY;
  }
  if (!Number.isFinite(input)) {
    return 3;
  }
  return Math.max(1, Math.floor(input));
}

function normalizeCircuitBreakerWorkerCount(maxConcurrency: number, itemCount: number) {
  if (itemCount <= 0) {
    return 0;
  }
  if (maxConcurrency === Number.POSITIVE_INFINITY) {
    return itemCount;
  }
  return Math.max(1, Math.min(itemCount, Math.floor(maxConcurrency)));
}

function normalizeDirection(
  item: RuntimeMessageDisplayTranslationRequestItemV1,
  archivedMessage: ConversationArchiveQueryConversationMessageRowV1 | null
) {
  if (item.direction === 'incoming' || item.direction === 'outgoing') {
    return item.direction;
  }
  return archivedMessage?.direction === 'outgoing' ? 'outgoing' : 'incoming';
}

function buildResultSummary(items: RuntimeMessageDisplayTranslationResultItemV1[]) {
  return {
    totalCount: items.length,
    readyCount: items.filter((item) => item.status === 'ready').length,
    pendingCount: items.filter((item) => item.status === 'pending').length,
    skippedCount: items.filter((item) => item.status === 'skipped').length,
    failedCount: items.filter((item) => item.status === 'failed').length,
    cachedCount: items.filter((item) => normalizeText(item.reasonCode).startsWith('cached_')).length,
    queuedCount: items.filter(
      (item) => item.reasonCode === 'translation_queued' || item.reasonCode === 'translation_in_flight'
    ).length
  };
}

function resolveReusableTranslationReason(input: {
  provider?: string | null;
  translationId?: string | null;
}) {
  if (normalizeText(input.provider) === 'message_latest' || !normalizeText(input.translationId)) {
    return 'cached_latest_translation';
  }
  return 'cached_gap_fill_translation';
}

function buildInFlightKey(input: {
  platform: string;
  accountId: string;
  conversationId: string;
  messageId: string;
  clientMessageId?: string;
  sourceText: string;
  targetLang: string;
  mode: TranslationModeV1;
}) {
  const messageIdentity = normalizeText(input.clientMessageId)
    ? `client:${normalizeText(input.clientMessageId)}`
    : `message:${input.messageId}`;
  return [
    'message_display',
    input.platform,
    input.accountId,
    input.conversationId,
    messageIdentity,
    buildConversationTranslationSourceTextHash(input.sourceText),
    input.targetLang,
    input.mode
  ].join('::');
}

const SETTLED_NOOP_RESULT_TTL_MS = 10 * 60 * 1000;
const RESOLVED_DISPLAY_RESULT_TTL_MS = 10 * 60 * 1000;
const SETTLED_VOICE_READY_RESULT_TTL_MS = 30 * 60 * 1000;
const SETTLED_VOICE_FAILED_RESULT_TTL_MS = 30 * 1000;
const SETTLED_VOICE_SKIPPED_RESULT_TTL_MS = 5 * 60 * 1000;
const SETTLED_VOICE_RESULT_CACHE_MAX = 200;

function buildSettledNoopKey(input: {
  platform: string;
  accountId: string;
  conversationId: string;
  provider: string;
  sourceText: string;
  targetLang: string;
  mode: TranslationModeV1;
}) {
  return [
    'message_display_noop',
    input.platform,
    input.accountId,
    input.conversationId,
    input.provider,
    buildConversationTranslationSourceTextHash(input.sourceText),
    input.targetLang,
    input.mode
  ].join('::');
}

function buildTranslationRequestId(input: {
  platform: string;
  accountId: string;
  conversationId: string;
  messageId: string;
  sourceText: string;
  targetLang: string;
  mode: TranslationModeV1;
}) {
  return [
    'message-display',
    input.platform,
    input.accountId,
    input.conversationId,
    input.messageId,
    buildConversationTranslationSourceTextHash(input.sourceText),
    input.targetLang,
    input.mode
  ].join(':');
}

function buildVoiceTranslationRequestId(input: {
  platform: string;
  accountId: string;
  conversationId: string;
  messageId: string;
  voiceKey: string;
  targetLang: string;
}) {
  return [
    'message-display-voice',
    input.platform,
    input.accountId,
    input.conversationId,
    input.messageId,
    buildConversationTranslationSourceTextHash(input.voiceKey),
    input.targetLang
  ].join(':');
}

function buildVoiceInFlightKey(input: {
  platform: string;
  accountId: string;
  conversationId: string;
  messageId: string;
  clientMessageId?: string;
  voiceKey: string;
  targetLang: string;
}) {
  const messageIdentity = normalizeText(input.clientMessageId)
    ? `client:${normalizeText(input.clientMessageId)}`
    : `message:${input.messageId}`;
  return [
    'message_display_voice',
    input.platform,
    input.accountId,
    input.conversationId,
    messageIdentity,
    buildConversationTranslationSourceTextHash(input.voiceKey),
    normalizeVoiceResultTargetLang(input.targetLang)
  ].join('::');
}

function normalizeVoiceResultTargetLang(value: unknown) {
  const normalized = normalizeText(value).replace(/_/g, '-').toLocaleLowerCase();
  if (normalized === 'zh-hans') {
    return 'zh-hans-cn';
  }
  return normalized;
}

function buildSettledVoiceResultKey(input: {
  platform: string;
  accountId: string;
  conversationId: string;
  messageId: string;
  clientMessageId?: string;
  voiceKey: string;
  targetLang: string;
}) {
  const messageIdentity = normalizeText(input.clientMessageId)
    ? `client:${normalizeText(input.clientMessageId)}`
    : `message:${input.messageId}`;
  return [
    'message_display_voice_settled',
    input.platform,
    input.accountId,
    input.conversationId,
    messageIdentity,
    buildConversationTranslationSourceTextHash(input.voiceKey),
    normalizeVoiceResultTargetLang(input.targetLang)
  ].join('::');
}

function buildResolvedDisplayResultKey(input: {
  platform: string;
  accountId: string;
  conversationId: string;
  messageId: string;
  clientMessageId?: string;
  sourceText: string;
  targetLang: string;
  mode: TranslationModeV1;
}) {
  const messageIdentity = normalizeText(input.clientMessageId)
    ? `client:${normalizeText(input.clientMessageId)}`
    : `message:${input.messageId}`;
  return [
    'message_display_resolved',
    input.platform,
    input.accountId,
    input.conversationId,
    messageIdentity,
    buildConversationTranslationSourceTextHash(input.sourceText),
    input.targetLang,
    input.mode
  ].join(':');
}

function resolveDisplaySource(input: {
  item: RuntimeMessageDisplayTranslationRequestItemV1;
  archivedMessage: ConversationArchiveQueryConversationMessageRowV1 | null;
}): SourceResolution | null {
  const archivedMessage = input.archivedMessage;
  const item = input.item;
  const messageId = normalizeText(archivedMessage?.messageId || item.messageId);
  const clientMessageId = normalizeText(archivedMessage?.clientMessageId || item.clientMessageId) || undefined;
  const observedText = normalizeDisplayContentText(item.observedText);
  const archivedSourceText = normalizeDisplayContentText(archivedMessage?.sourceText);
  const itemSourceText = normalizeDisplayContentText(item.sourceText);
  const itemTranslatedText = normalizeDisplayContentText(item.translatedText);
  const itemTranslationStatus = normalizeText(item.translationStatus);
  const direction = normalizeDirection(item, archivedMessage);
  const archivedSourceLang = normalizeText(archivedMessage?.sourceLangDetected) || undefined;
  const runtimeSourceLang = normalizeText(item.detectedSourceLang || item.sourceLang) || undefined;
  const incomingSourceLang = normalizeTrustedSourceLangForText({
    sourceText: observedText || archivedSourceText || itemSourceText,
    sourceLang: archivedSourceLang || runtimeSourceLang
  });
  const outgoingArchivedSourceLang = normalizeTrustedSourceLangForText({
    sourceText: archivedSourceText || observedText || itemSourceText,
    sourceLang: archivedSourceLang || runtimeSourceLang
  });
  const outgoingRuntimeSourceLang = normalizeTrustedSourceLangForText({
    sourceText: itemSourceText || observedText || archivedSourceText,
    sourceLang: runtimeSourceLang || archivedSourceLang
  });
  const outgoingObservedSourceLang = normalizeTrustedSourceLangForText({
    sourceText: observedText || archivedSourceText || itemSourceText,
    sourceLang: normalizeText(archivedMessage?.deliveredLang || item.deliveredLang) || undefined
  });

  if (!messageId) {
    return null;
  }

  if (direction === 'outgoing') {
    if (hasDisplayContentText(archivedSourceText)) {
      const canReuseArchivedSourceAsDisplay =
        !hasDisplayContentText(observedText) || !isDisplayTextEquivalent(archivedSourceText, observedText);
      return {
        messageId,
        clientMessageId,
        sourceText: archivedSourceText,
        visibleText: observedText,
        sourceLang: outgoingArchivedSourceLang,
        directDisplayText: canReuseArchivedSourceAsDisplay ? archivedSourceText : undefined,
        directProvider: canReuseArchivedSourceAsDisplay ? 'archive-source' : undefined,
        reasonCode: canReuseArchivedSourceAsDisplay
          ? 'archived_outgoing_source'
          : 'outgoing_source_same_as_visible'
      };
    }
    if (hasDisplayContentText(itemSourceText)) {
      const canReuseRuntimeSourceAsDisplay =
        !hasDisplayContentText(observedText) || !isDisplayTextEquivalent(itemSourceText, observedText);
      return {
        messageId,
        clientMessageId,
        sourceText: itemSourceText,
        visibleText: observedText,
        sourceLang: outgoingRuntimeSourceLang,
        directDisplayText: canReuseRuntimeSourceAsDisplay ? itemSourceText : undefined,
        directProvider: canReuseRuntimeSourceAsDisplay ? 'runtime-source' : undefined,
        reasonCode: canReuseRuntimeSourceAsDisplay
          ? 'runtime_outgoing_source'
          : 'outgoing_source_same_as_visible'
      };
    }
    if (hasDisplayContentText(observedText)) {
      if (hasDisplayContentText(itemTranslatedText) || itemTranslationStatus === 'not_required') {
        return {
          messageId,
          clientMessageId,
          sourceText: observedText,
          visibleText: observedText,
          sourceLang: outgoingObservedSourceLang,
          reasonCode: itemTranslationStatus === 'not_required'
            ? 'outgoing_translation_not_required'
            : 'outgoing_source_metadata_missing'
        };
      }
      return {
        messageId,
        clientMessageId,
        sourceText: observedText,
        visibleText: observedText,
        sourceLang: outgoingObservedSourceLang,
        reasonCode: 'outgoing_source_metadata_missing'
      };
    }
    return null;
  }

  if (hasDisplayContentText(archivedSourceText)) {
    return {
      messageId,
      clientMessageId,
      sourceText: archivedSourceText,
      visibleText: observedText,
      sourceLang: incomingSourceLang,
      reasonCode: 'archived_incoming_source'
    };
  }
  if (hasDisplayContentText(observedText)) {
    return {
      messageId,
      clientMessageId,
      sourceText: observedText,
      visibleText: observedText,
      sourceLang: incomingSourceLang,
      reasonCode: 'observed_incoming_text'
    };
  }
  return null;
}

export function createMessageDisplayTranslationResolver(
  options: MessageDisplayTranslationResolverOptions
): MessageDisplayTranslationResolver {
  const now = options.now ?? (() => new Date().toISOString());
  const nextSeq = options.nextSeq ?? (() => Date.now());
  const maxConcurrency = normalizeMaxConcurrency(options.maxConcurrency);
  const defaultTargetLang = normalizeText(options.defaultTargetLang) || 'zh-CN';
  const defaultMode = normalizeMode(options.defaultMode);
  const logger = options.logger ?? console;
  const inFlight = new Map<string, Promise<RuntimeMessageDisplayTranslationResultItemV1>>();
  const settledNoopResults = new Map<string, {
    expiresAt: number;
    item: RuntimeMessageDisplayTranslationResultItemV1;
  }>();
  const resolvedDisplayResults = new Map<string, {
    expiresAt: number;
    item: RuntimeMessageDisplayTranslationResultItemV1;
  }>();
  const settledVoiceResults = new Map<string, {
    expiresAt: number;
    item: RuntimeMessageDisplayTranslationResultItemV1;
  }>();
  const queue: Array<() => void> = [];
  let activeCount = 0;

  function resolveProvider() {
    return options.getProvider?.() ?? options.provider;
  }

  function runQueued<T>(task: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      const run = () => {
        activeCount += 1;
        task()
          .then(resolve, reject)
          .finally(() => {
            activeCount -= 1;
            const next = queue.shift();
            if (next) {
              next();
            }
          });
      };

      if (activeCount < maxConcurrency) {
        run();
        return;
      }
      queue.push(run);
    });
  }

  function getSettledNoopResult(key: string) {
    const entry = settledNoopResults.get(key);
    if (!entry) {
      return null;
    }
    if (entry.expiresAt <= Date.now()) {
      settledNoopResults.delete(key);
      return null;
    }
    return { ...entry.item };
  }

  function rememberSettledNoopResult(
    key: string,
    item: RuntimeMessageDisplayTranslationResultItemV1
  ) {
    if (item.status !== 'skipped' || item.reasonCode !== 'same_language_or_same_text') {
      return;
    }
    settledNoopResults.set(key, {
      expiresAt: Date.now() + SETTLED_NOOP_RESULT_TTL_MS,
      item: { ...item }
    });
  }

  function getResolvedDisplayResult(key: string) {
    const entry = resolvedDisplayResults.get(key);
    if (!entry) {
      return null;
    }
    if (entry.expiresAt <= Date.now()) {
      resolvedDisplayResults.delete(key);
      return null;
    }
    return { ...entry.item };
  }

  function rememberResolvedDisplayResult(
    key: string,
    item: RuntimeMessageDisplayTranslationResultItemV1
  ) {
    if (item.status !== 'ready' && item.status !== 'skipped') {
      return;
    }
    resolvedDisplayResults.set(key, {
      expiresAt: Date.now() + RESOLVED_DISPLAY_RESULT_TTL_MS,
      item: { ...item }
    });
  }

  function getSettledVoiceResult(key: string) {
    const entry = settledVoiceResults.get(key);
    if (!entry) {
      return null;
    }
    if (entry.expiresAt <= Date.now()) {
      settledVoiceResults.delete(key);
      return null;
    }
    return { ...entry.item };
  }

  function rememberSettledVoiceResult(
    key: string,
    item: RuntimeMessageDisplayTranslationResultItemV1
  ) {
    let ttlMs = 0;
    if (item.status === 'ready') {
      ttlMs = SETTLED_VOICE_READY_RESULT_TTL_MS;
    } else if (item.status === 'failed') {
      ttlMs = SETTLED_VOICE_FAILED_RESULT_TTL_MS;
    } else if (item.status === 'skipped') {
      ttlMs = SETTLED_VOICE_SKIPPED_RESULT_TTL_MS;
    }
    if (ttlMs <= 0) {
      return;
    }
    settledVoiceResults.set(key, {
      expiresAt: Date.now() + ttlMs,
      item: { ...item }
    });
    while (settledVoiceResults.size > SETTLED_VOICE_RESULT_CACHE_MAX) {
      const firstKey = settledVoiceResults.keys().next().value;
      if (!firstKey) {
        break;
      }
      settledVoiceResults.delete(firstKey);
    }
  }

  function withVoiceIdentity(
    item: RuntimeMessageDisplayTranslationResultItemV1,
    voice: VoiceAttachmentResolution,
    targetLang: string
  ): RuntimeMessageDisplayTranslationResultItemV1 {
    return {
      ...item,
      messageId: voice.messageId,
      clientMessageId: voice.clientMessageId,
      targetLang
    };
  }

  async function appendTranslationEvent(input: QueuedTranslationInput, result: TranslationResultV1) {
    const translatedText = normalizeDisplayContentText(result.translatedText);
    const translationRequestId = buildTranslationRequestId({
      platform: input.request.platform,
      accountId: input.request.accountId,
      conversationId: input.request.conversationId,
      messageId: input.source.messageId,
      sourceText: input.source.sourceText,
      targetLang: input.targetLang,
      mode: input.mode
    });
    const translationId = input.forceRefresh
      ? `${translationRequestId}:completed:${nextSeq()}`
      : `${translationRequestId}:completed`;

    await options.appendEvent({
      eventId: translationId,
      conversationId: input.request.conversationId,
      platform: input.request.platform,
      accountId: input.request.accountId,
      eventType: 'translation.completed',
      messageId: input.source.messageId,
      clientMessageId: input.source.clientMessageId,
      seq: nextSeq(),
      occurredAt: now(),
      payload: {
        requestId: translationRequestId,
        text: input.source.sourceText,
        sourceLang: input.source.sourceLang,
        targetLang: input.targetLang,
        detectedSourceLang: result.detectedSourceLang,
        translatedText,
        provider: result.usage.provider,
        mode: result.usage.mode,
        translationPurpose: 'message_display',
        billableCharCount: result.usage.billableCharCount,
        contextDigest: `message-display:${input.request.platform}`
      }
    });

    return translationId;
  }

  async function translateAndPersist(input: QueuedTranslationInput): Promise<RuntimeMessageDisplayTranslationResultItemV1> {
    const translationRequestId = buildTranslationRequestId({
      platform: input.request.platform,
      accountId: input.request.accountId,
      conversationId: input.request.conversationId,
      messageId: input.source.messageId,
      sourceText: input.source.sourceText,
      targetLang: input.targetLang,
      mode: input.mode
    });

    try {
      const result = await measureDesktopPerformance(
        'message-display-translation',
        'translate',
        () => options.translate({
          requestId: translationRequestId,
          conversationId: input.request.conversationId,
          messageId: input.source.messageId,
          clientMessageId: input.source.clientMessageId,
          provider: input.provider,
          mode: input.mode,
          sourceLang: input.source.sourceLang,
          targetLang: input.targetLang,
          text: input.source.sourceText,
          contextMessages: [`platform:${input.request.platform}`, 'purpose:message_display']
        }),
        800,
        {
          platform: input.request.platform,
          itemCount: 1,
          mode: input.mode,
          provider: input.provider
        }
      );
      const translatedText = normalizeDisplayContentText(result.translatedText);
      if (!hasDisplayContentText(translatedText)) {
        return {
          messageId: input.source.messageId,
          clientMessageId: input.source.clientMessageId,
          status: 'failed',
          sourceText: input.source.sourceText,
          targetLang: input.targetLang,
          provider: result.usage.provider,
          reasonCode: 'empty_translated_text'
        };
      }
      if (isDisplayTextEquivalent(translatedText, input.source.sourceText)) {
        return {
          messageId: input.source.messageId,
          clientMessageId: input.source.clientMessageId,
          status: 'skipped',
          sourceText: input.source.sourceText,
          targetLang: input.targetLang,
          provider: result.usage.provider,
          reasonCode: 'same_language_or_same_text'
        };
      }

      const translationId = await appendTranslationEvent(input, result);
      return {
        messageId: input.source.messageId,
        clientMessageId: input.source.clientMessageId,
        status: 'ready',
        sourceText: input.source.sourceText,
        displayText: translatedText,
        targetLang: input.targetLang,
        provider: result.usage.provider,
        translationId,
        reasonCode: 'translated_message_display'
      };
    } catch (error) {
      logger.warn('[message-display-translation] translation failed', {
        platform: input.request.platform,
        accountId: input.request.accountId,
        conversationId: input.request.conversationId,
        messageId: input.source.messageId,
        error: error instanceof Error ? error.message : String(error)
      });
      return {
        messageId: input.source.messageId,
        clientMessageId: input.source.clientMessageId,
        status: 'failed',
        sourceText: input.source.sourceText,
        targetLang: input.targetLang,
        provider: input.provider,
        reasonCode: isAuthSessionExpiredTranslationError(error) ? 'auth_session_expired' : 'translation_failed'
      };
    }
  }

  async function resolveVoiceAttachment(
    request: RuntimeMessageDisplayTranslationResolveRequestV1,
    item: RuntimeMessageDisplayTranslationRequestItemV1,
    archivedMessage: ConversationArchiveQueryConversationMessageRowV1 | null
  ): Promise<VoiceAttachmentResolution | null> {
    if (!options.translateVoice || !isSupportedVoicePlatform(request.platform)) {
      return null;
    }
    const direction = normalizeDirection(item, archivedMessage);
    if (direction && direction !== 'incoming' && direction !== 'outgoing') {
      return null;
    }
    const messageId = normalizeText(archivedMessage?.messageId || item.messageId);
    const clientMessageId = normalizeText(archivedMessage?.clientMessageId || item.clientMessageId) || undefined;
    if (!messageId && !clientMessageId) {
      return null;
    }
    const attachments = await options.archiveRuntime.queryConversationAttachments({
      platform: request.platform,
      accountId: request.accountId,
      conversationId: request.conversationId,
      attachmentLimit: 50
    }).catch((error) => {
      logger.warn('[message-display-translation] voice attachment lookup failed', {
        platform: request.platform,
        accountId: request.accountId,
        conversationId: request.conversationId,
        messageId: messageId || undefined,
        clientMessageId,
        error: error instanceof Error ? error.message : String(error)
      });
      return [] as ConversationArchiveQueryConversationAttachmentItemV1[];
    });
    const candidates = attachments
      .filter((attachment) => {
        const attachmentMessageId = normalizeText(attachment.messageId);
        if (messageId && attachmentMessageId && attachmentMessageId !== messageId) {
          return false;
        }
        if (!messageId && clientMessageId && attachmentMessageId && attachmentMessageId !== clientMessageId) {
          return false;
        }
        return isLikelyAudioAttachment(attachment);
      })
      .map((attachment) => ({
        attachment,
        audio: buildVoiceAudioInput(attachment)
      }))
      .filter((entry): entry is { attachment: ConversationArchiveQueryConversationAttachmentItemV1; audio: MessageDisplayVoiceAudioInput } =>
        Boolean(entry.audio)
      );
    const selected = candidates[0];
    if (!selected) {
      return null;
    }
    const sourceLang = normalizeTrustedSourceLangForText({
      sourceText: normalizeText(item.observedText || archivedMessage?.sourceText || item.sourceText),
      sourceLang: normalizeText(item.detectedSourceLang || item.sourceLang || archivedMessage?.sourceLangDetected) || undefined
    });
    return {
      messageId: messageId || normalizeText(selected.attachment.messageId) || clientMessageId || '',
      clientMessageId,
      attachment: selected.attachment,
      audio: selected.audio,
      sourceLang
    };
  }

  async function appendVoiceTranslationEvent(
    input: QueuedVoiceTranslationInput,
    result: VoiceTranslationResultV1,
    transcript: string,
    translatedText: string
  ) {
    const voiceKey = buildVoiceAttachmentKey(input.voice);
    const translationRequestId = buildVoiceTranslationRequestId({
      platform: input.request.platform,
      accountId: input.request.accountId,
      conversationId: input.request.conversationId,
      messageId: input.voice.messageId,
      voiceKey,
      targetLang: input.targetLang
    });
    const translationId = input.item.forceRefresh === true
      ? `${translationRequestId}:completed:${nextSeq()}`
      : `${translationRequestId}:completed`;
    await options.appendEvent({
      eventId: translationId,
      conversationId: input.request.conversationId,
      platform: input.request.platform,
      accountId: input.request.accountId,
      eventType: 'translation.completed',
      messageId: input.voice.messageId,
      clientMessageId: input.voice.clientMessageId,
      seq: nextSeq(),
      occurredAt: now(),
      payload: {
        requestId: translationRequestId,
        text: transcript,
        sourceLang: input.voice.sourceLang,
        targetLang: input.targetLang,
        detectedSourceLang: result.detectedSourceLang,
        translatedText,
        provider: result.usage.provider,
        mode: result.usage.mode,
        translationPurpose: 'message_display',
        billableCharCount: result.usage.billableCharCount,
        contextDigest: `message-display-voice:${input.request.platform}`,
        mediaKind: 'audio',
        mediaAssetLocalId: input.voice.audio.assetLocalId,
        mediaSha256: input.voice.audio.sha256,
        mediaMimeType: input.voice.audio.mimeType,
        mediaSizeBytes: input.voice.audio.sizeBytes,
        voiceTaskId: result.taskId
      }
    });
    return translationId;
  }

  async function resolveReusableVoiceTranslation(
    input: {
      request: RuntimeMessageDisplayTranslationResolveRequestV1;
      voice: VoiceAttachmentResolution;
      targetLang: string;
    }
  ): Promise<RuntimeMessageDisplayTranslationResultItemV1 | null> {
    const voiceKey = buildVoiceAttachmentKey(input.voice);
    const cachedVoiceTranslation = await options.archiveRuntime.findReusableTranslation({
      platform: input.request.platform,
      accountId: input.request.accountId,
      conversationId: input.request.conversationId,
      messageId: input.voice.messageId,
      sourceText: voiceKey,
      targetLang: input.targetLang,
      mode: 'speech_translate',
      translationPurpose: 'message_display'
    }).catch((error) => {
      logger.warn('[message-display-translation] voice translation lookup failed', {
        platform: input.request.platform,
        accountId: input.request.accountId,
        conversationId: input.request.conversationId,
        messageId: input.voice.messageId,
        error: error instanceof Error ? error.message : String(error)
      });
      return null;
    });
    if (cachedVoiceTranslation && normalizeText(cachedVoiceTranslation.translatedText)) {
      return {
        messageId: input.voice.messageId,
        clientMessageId: input.voice.clientMessageId,
        status: 'ready',
        sourceText: normalizeText(cachedVoiceTranslation.sourceText) || undefined,
        displayText: cachedVoiceTranslation.translatedText,
        targetLang: input.targetLang,
        provider: cachedVoiceTranslation.provider,
        translationId: cachedVoiceTranslation.translationId ?? undefined,
        reasonCode: 'cached_voice_message_display'
      };
    }
    return null;
  }

  async function translateVoiceAndPersist(input: QueuedVoiceTranslationInput): Promise<RuntimeMessageDisplayTranslationResultItemV1> {
    const voiceKey = buildVoiceAttachmentKey(input.voice);
    const translationRequestId = buildVoiceTranslationRequestId({
      platform: input.request.platform,
      accountId: input.request.accountId,
      conversationId: input.request.conversationId,
      messageId: input.voice.messageId,
      voiceKey,
      targetLang: input.targetLang
    });
    const settledVoiceResultKey = buildSettledVoiceResultKey({
      platform: input.request.platform,
      accountId: input.request.accountId,
      conversationId: input.request.conversationId,
      messageId: input.voice.messageId,
      clientMessageId: input.voice.clientMessageId,
      voiceKey,
      targetLang: input.targetLang
    });
    try {
      if (input.item.forceRefresh !== true) {
        const reusableVoiceTranslation = await resolveReusableVoiceTranslation({
          request: input.request,
          voice: input.voice,
          targetLang: input.targetLang
        });
        if (reusableVoiceTranslation) {
          rememberSettledVoiceResult(settledVoiceResultKey, reusableVoiceTranslation);
          return reusableVoiceTranslation;
        }
      }
      if (!options.translateVoice || !isSupportedVoicePlatform(input.request.platform)) {
        const skippedResult = {
          messageId: input.voice.messageId,
          clientMessageId: input.voice.clientMessageId,
          status: 'skipped',
          targetLang: input.targetLang,
          reasonCode: 'voice_translation_unavailable'
        } satisfies RuntimeMessageDisplayTranslationResultItemV1;
        rememberSettledVoiceResult(settledVoiceResultKey, skippedResult);
        return skippedResult;
      }
      const result = await measureDesktopPerformance(
        'message-display-translation',
        'translateVoice',
        () => options.translateVoice!({
          requestId: translationRequestId,
          conversationId: input.request.conversationId,
          messageId: input.voice.messageId,
          clientMessageId: input.voice.clientMessageId,
          platform: input.request.platform === 'telegram' ? 'telegram' : 'whatsapp',
          accountId: input.request.accountId,
          sourceLang: input.voice.sourceLang,
          targetLang: input.targetLang,
          audio: input.voice.audio,
          purpose: 'message_display'
        }),
        1200,
        {
          platform: input.request.platform,
          itemCount: 1,
          provider: 'voice'
        }
      );
      if (result.status === 'skipped') {
        const skippedResult = {
          messageId: input.voice.messageId,
          clientMessageId: input.voice.clientMessageId,
          status: 'skipped',
          targetLang: input.targetLang,
          provider: result.usage.provider,
          reasonCode: result.reasonCode || 'voice_translation_skipped'
        } satisfies RuntimeMessageDisplayTranslationResultItemV1;
        rememberSettledVoiceResult(settledVoiceResultKey, skippedResult);
        return skippedResult;
      }
      const transcript = normalizeText(result.transcript);
      const translatedText = normalizeText(result.translatedText);
      if (!transcript || !translatedText) {
        const failedResult = {
          messageId: input.voice.messageId,
          clientMessageId: input.voice.clientMessageId,
          status: 'failed',
          sourceText: transcript || undefined,
          targetLang: input.targetLang,
          provider: result.usage.provider,
          reasonCode: !transcript ? 'empty_voice_transcript' : 'empty_translated_text'
        } satisfies RuntimeMessageDisplayTranslationResultItemV1;
        rememberSettledVoiceResult(settledVoiceResultKey, failedResult);
        return failedResult;
      }
      const translationId = await appendVoiceTranslationEvent(input, result, transcript, translatedText);
      const readyResult = {
        messageId: input.voice.messageId,
        clientMessageId: input.voice.clientMessageId,
        status: 'ready',
        sourceText: transcript,
        displayText: translatedText,
        targetLang: input.targetLang,
        provider: result.usage.provider,
        translationId,
        reasonCode: 'translated_voice_message_display'
      } satisfies RuntimeMessageDisplayTranslationResultItemV1;
      rememberSettledVoiceResult(settledVoiceResultKey, readyResult);
      return readyResult;
    } catch (error) {
      logger.warn('[message-display-translation] voice translation failed', {
        platform: input.request.platform,
        accountId: input.request.accountId,
        conversationId: input.request.conversationId,
        messageId: input.voice.messageId,
        error: error instanceof Error ? error.message : String(error)
      });
      const failedResult = {
        messageId: input.voice.messageId,
        clientMessageId: input.voice.clientMessageId,
        status: 'failed',
        targetLang: input.targetLang,
        reasonCode: isAuthSessionExpiredTranslationError(error) ? 'auth_session_expired' : 'voice_translation_failed'
      } satisfies RuntimeMessageDisplayTranslationResultItemV1;
      rememberSettledVoiceResult(settledVoiceResultKey, failedResult);
      return failedResult;
    }
  }

  async function resolveVoiceItem(
    request: RuntimeMessageDisplayTranslationResolveRequestV1,
    item: RuntimeMessageDisplayTranslationRequestItemV1,
    voice: VoiceAttachmentResolution,
    targetLang: string,
    awaitQueued: boolean
  ): Promise<RuntimeMessageDisplayTranslationResultItemV1> {
    const voiceKey = buildVoiceAttachmentKey(voice);
    const settledVoiceResultKey = buildSettledVoiceResultKey({
      platform: request.platform,
      accountId: request.accountId,
      conversationId: request.conversationId,
      messageId: voice.messageId,
      clientMessageId: voice.clientMessageId,
      voiceKey,
      targetLang
    });
    if (item.forceRefresh !== true) {
      const settledVoiceResult = getSettledVoiceResult(settledVoiceResultKey);
      if (settledVoiceResult) {
        return withVoiceIdentity(settledVoiceResult, voice, targetLang);
      }
      const reusableVoiceTranslation = await resolveReusableVoiceTranslation({
        request,
        voice,
        targetLang
      });
      if (reusableVoiceTranslation) {
        rememberSettledVoiceResult(settledVoiceResultKey, reusableVoiceTranslation);
        return reusableVoiceTranslation;
      }
    }
    const inFlightKey = buildVoiceInFlightKey({
      platform: request.platform,
      accountId: request.accountId,
      conversationId: request.conversationId,
      messageId: voice.messageId,
      clientMessageId: voice.clientMessageId,
      voiceKey,
      targetLang
    });
    const existing = inFlight.get(inFlightKey);
    if (existing) {
      if (awaitQueued) {
        return existing;
      }
      return {
        messageId: voice.messageId,
        clientMessageId: voice.clientMessageId,
        status: 'pending',
        targetLang,
        reasonCode: 'voice_translation_in_flight'
      };
    }
    const queued = runQueued(() => translateVoiceAndPersist({
      request,
      item,
      voice,
      targetLang
    })).finally(() => {
      inFlight.delete(inFlightKey);
    });
    inFlight.set(inFlightKey, queued);
    if (awaitQueued) {
      return queued;
    }
    return {
      messageId: voice.messageId,
      clientMessageId: voice.clientMessageId,
      status: 'pending',
      targetLang,
      reasonCode: 'voice_translation_queued'
    };
  }

  async function resolveQuotedVoiceItem(
    request: RuntimeMessageDisplayTranslationResolveRequestV1,
    item: RuntimeMessageDisplayTranslationRequestItemV1,
    targetLang: string,
    awaitQueued: boolean
  ): Promise<RuntimeMessageDisplayTranslationResultItemV1 | null> {
    const quotedVoiceMessageId = normalizeText(item.quotedVoiceMessageId);
    if (!quotedVoiceMessageId) {
      return null;
    }
    const displayMessageId = normalizeText(item.messageId);
    const displayClientMessageId = normalizeText(item.clientMessageId) || undefined;
    const voiceLookupItem: RuntimeMessageDisplayTranslationRequestItemV1 = {
      ...item,
      messageId: quotedVoiceMessageId,
      clientMessageId: undefined,
      observedText: 'voice message',
      sourceText: undefined,
      translatedText: undefined,
      deliveredText: undefined,
      translationStatus: undefined,
      deliveryStatus: undefined
    };
    const voice = await resolveVoiceAttachment(request, voiceLookupItem, null);
    if (!voice) {
      return null;
    }
    const result = await resolveVoiceItem(request, voiceLookupItem, voice, targetLang, awaitQueued);
    return {
      ...result,
      messageId: displayMessageId || result.messageId,
      clientMessageId: displayClientMessageId,
      reasonCode: result.reasonCode
        ? `quoted_${result.reasonCode}`
        : 'quoted_voice_translation'
    };
  }

  function buildMessageDisplayPartsFallback(parts: RuntimeMessageDisplayTranslationPartV1[]) {
    return parts
      .map((part) => normalizeText(part.text))
      .filter(Boolean)
      .join('\n\n────────\n\n');
  }

  function buildQuotedVoiceDisplayPart(
    result: RuntimeMessageDisplayTranslationResultItemV1
  ): RuntimeMessageDisplayTranslationPartV1 | null {
    if (result.status === 'ready') {
      const text = normalizeText(result.displayText);
      if (!text) {
        return null;
      }
      return {
        kind: 'voice',
        status: 'ready',
        text,
        sourceText: normalizeText(result.sourceText) || undefined,
        targetLang: result.targetLang,
        provider: result.provider,
        translationId: result.translationId,
        reasonCode: result.reasonCode
      };
    }
    if (result.status === 'pending') {
      return {
        kind: 'voice',
        status: 'pending',
        text: '语音翻译中…',
        targetLang: result.targetLang,
        provider: result.provider,
        translationId: result.translationId,
        reasonCode: result.reasonCode
      };
    }
    return null;
  }

  function buildQuotedVoiceTextDisplayPart(
    result: RuntimeMessageDisplayTranslationResultItemV1 | null
  ): RuntimeMessageDisplayTranslationPartV1 | null {
    if (!result) {
      return null;
    }
    if (result.status === 'ready') {
      const text = normalizeText(result.displayText);
      if (!text) {
        return null;
      }
      return {
        kind: 'text',
        status: 'ready',
        text,
        sourceText: normalizeText(result.sourceText) || undefined,
        targetLang: result.targetLang,
        provider: result.provider,
        translationId: result.translationId,
        reasonCode: result.reasonCode
      };
    }
    if (result.status === 'skipped' && result.reasonCode === 'same_language_or_same_text') {
      const sourceText = normalizeText(result.sourceText);
      if (!sourceText || resolveNonLinguisticDisplaySkipReason(sourceText)) {
        return null;
      }
      return {
        kind: 'text',
        status: 'ready',
        text: sourceText,
        sourceText,
        targetLang: result.targetLang,
        provider: result.provider || 'source-original',
        translationId: result.translationId,
        reasonCode: 'same_language_or_same_text'
      };
    }
    if (result.status === 'pending') {
      return {
        kind: 'text',
        status: 'pending',
        text: '文本翻译中…',
        sourceText: normalizeText(result.sourceText) || undefined,
        targetLang: result.targetLang,
        provider: result.provider,
        translationId: result.translationId,
        reasonCode: result.reasonCode
      };
    }
    return null;
  }

  function combineQuotedVoiceDisplayResult(input: {
    item: RuntimeMessageDisplayTranslationRequestItemV1;
    voiceResult: RuntimeMessageDisplayTranslationResultItemV1;
    textResult?: RuntimeMessageDisplayTranslationResultItemV1 | null;
    targetLang: string;
  }): RuntimeMessageDisplayTranslationResultItemV1 {
    const voicePart = buildQuotedVoiceDisplayPart(input.voiceResult);
    const textPart = buildQuotedVoiceTextDisplayPart(input.textResult || null);
    const parts = [voicePart, textPart].filter(Boolean) as RuntimeMessageDisplayTranslationPartV1[];
    if (!parts.length) {
      return input.voiceResult;
    }
    const hasPending = parts.some((part) => part.status === 'pending');
    const status = hasPending ? 'pending' : 'ready';
    const displayText = buildMessageDisplayPartsFallback(parts);
    return {
      messageId: normalizeText(input.item.messageId) || input.voiceResult.messageId,
      clientMessageId: normalizeText(input.item.clientMessageId) || input.voiceResult.clientMessageId,
      status,
      sourceText: [
        normalizeText(input.voiceResult.sourceText),
        normalizeText(input.textResult && input.textResult.sourceText)
      ].filter(Boolean).join('\n\n') || undefined,
      displayText,
      displayParts: parts,
      targetLang: input.voiceResult.targetLang || input.textResult?.targetLang || input.targetLang,
      provider: input.voiceResult.provider || input.textResult?.provider,
      translationId: input.voiceResult.translationId || input.textResult?.translationId,
      reasonCode: textPart
        ? (hasPending ? 'quoted_voice_with_text_pending' : 'quoted_voice_with_text_display')
        : (input.voiceResult.reasonCode || 'quoted_voice_display')
    };
  }

  async function resolveItem(
    request: RuntimeMessageDisplayTranslationResolveRequestV1,
    item: RuntimeMessageDisplayTranslationRequestItemV1,
    targetLang: string,
    mode: TranslationModeV1,
    awaitQueued: boolean
  ): Promise<RuntimeMessageDisplayTranslationResultItemV1> {
    const itemMessageId = normalizeText(item.messageId);
    const itemClientMessageId = normalizeText(item.clientMessageId);
    if (!itemMessageId && !itemClientMessageId) {
      return {
        messageId: itemMessageId || undefined,
        clientMessageId: itemClientMessageId || undefined,
        status: 'skipped',
        targetLang,
        reasonCode: 'missing_message_identity'
      };
    }

    const lookupObservedText = normalizeDisplayContentText(item.observedText);
    const archivedMessage = await options.archiveRuntime.findCurrentMessage({
      platform: request.platform,
      accountId: request.accountId,
      conversationId: request.conversationId,
      messageId: itemMessageId || undefined,
      clientMessageId: itemClientMessageId || undefined,
      observedText: hasDisplayContentText(lookupObservedText) ? lookupObservedText : undefined
    }).catch((error) => {
      logger.warn('[message-display-translation] archive message lookup failed', {
        platform: request.platform,
        accountId: request.accountId,
        conversationId: request.conversationId,
        messageId: itemMessageId || undefined,
        clientMessageId: itemClientMessageId || undefined,
        error: error instanceof Error ? error.message : String(error)
      });
      return null;
    });

    const quotedVoiceResult = await resolveQuotedVoiceItem(request, item, targetLang, awaitQueued);
    if (quotedVoiceResult) {
      const textResult = normalizeText(item.observedText) || normalizeText(item.sourceText)
        ? await resolveItem(request, {
          ...item,
          quotedMessageId: undefined,
          quotedMessageType: undefined,
          quotedVoiceMessageId: undefined
        }, targetLang, mode, awaitQueued)
        : null;
      return combineQuotedVoiceDisplayResult({
        item,
        voiceResult: quotedVoiceResult,
        textResult,
        targetLang
      });
    }

    const source = resolveDisplaySource({ item, archivedMessage });
    if (!source) {
      const voice = await resolveVoiceAttachment(request, item, archivedMessage);
      if (voice) {
        return resolveVoiceItem(request, item, voice, targetLang, awaitQueued);
      }
      return {
        messageId: itemMessageId || archivedMessage?.messageId,
        clientMessageId: itemClientMessageId || archivedMessage?.clientMessageId || undefined,
        status: 'skipped',
        targetLang,
        reasonCode: archivedMessage ? 'missing_source_text' : 'message_not_archived'
      };
    }

    const resolvedDisplayResultKey = buildResolvedDisplayResultKey({
      platform: request.platform,
      accountId: request.accountId,
      conversationId: request.conversationId,
      messageId: source.messageId,
      clientMessageId: source.clientMessageId,
      sourceText: source.sourceText,
      targetLang,
      mode
    });
    const rememberResolved = (
      result: RuntimeMessageDisplayTranslationResultItemV1
    ): RuntimeMessageDisplayTranslationResultItemV1 => {
      rememberResolvedDisplayResult(resolvedDisplayResultKey, result);
      return result;
    };
    if (item.forceRefresh !== true) {
      const resolvedDisplayResult = getResolvedDisplayResult(resolvedDisplayResultKey);
      if (resolvedDisplayResult) {
        return {
          ...resolvedDisplayResult,
          messageId: source.messageId,
          clientMessageId: source.clientMessageId
        };
      }
    }

    const sourceClassification = classifyTranslationNeed(source.sourceText);
    if (sourceClassification.kind === 'empty_filtered' || sourceClassification.kind === 'media_only') {
      if (sourceClassification.kind === 'media_only') {
        const voice = await resolveVoiceAttachment(request, item, archivedMessage);
        if (voice) {
          return resolveVoiceItem(request, item, voice, targetLang, awaitQueued);
        }
      }
      return rememberResolved({
        messageId: source.messageId,
        clientMessageId: source.clientMessageId,
        status: 'skipped',
        sourceText: source.sourceText,
        targetLang,
        reasonCode: sourceClassification.kind === 'media_only' ? 'pure_media_message' : sourceClassification.reasonCode
      });
    }
    if (isSourceOriginalClassification(sourceClassification)) {
      return rememberResolved({
        messageId: source.messageId,
        clientMessageId: source.clientMessageId,
        status: 'ready',
        sourceText: source.sourceText,
        displayText: source.sourceText,
        targetLang,
        provider: 'source-original',
        reasonCode: sourceClassification.reasonCode
      });
    }
    const legacyNonLinguisticReason = resolveNonLinguisticDisplaySkipReason(source.sourceText);
    if (legacyNonLinguisticReason) {
      if (legacyNonLinguisticReason === 'pure_media_message') {
        const voice = await resolveVoiceAttachment(request, item, archivedMessage);
        if (voice) {
          return resolveVoiceItem(request, item, voice, targetLang, awaitQueued);
        }
        return rememberResolved({
          messageId: source.messageId,
          clientMessageId: source.clientMessageId,
          status: 'skipped',
          sourceText: source.sourceText,
          targetLang,
          reasonCode: legacyNonLinguisticReason
        });
      }
      return rememberResolved({
        messageId: source.messageId,
        clientMessageId: source.clientMessageId,
        status: 'ready',
        sourceText: source.sourceText,
        displayText: source.sourceText,
        targetLang,
        provider: 'source-original',
        reasonCode: legacyNonLinguisticReason === 'media_file_name'
          ? 'source_original_file_name'
          : legacyNonLinguisticReason
      });
    }

    if (
      source.directDisplayText &&
      canUseOutgoingSourceAsDisplay({
        sourceText: source.directDisplayText,
        targetLang,
        sourceLang: source.sourceLang,
        forceRefresh: item.forceRefresh
      })
    ) {
      if (isDisplayTextEquivalent(source.directDisplayText, source.visibleText)) {
        return rememberResolved({
          messageId: source.messageId,
          clientMessageId: source.clientMessageId,
          status: 'skipped',
          sourceText: source.sourceText,
          targetLang,
          provider: source.directProvider,
          reasonCode: 'same_language_or_same_text'
        });
      }
      return rememberResolved({
        messageId: source.messageId,
        clientMessageId: source.clientMessageId,
        status: 'ready',
        sourceText: source.sourceText,
        displayText: source.directDisplayText,
        targetLang,
        provider: source.directProvider,
        reasonCode: source.reasonCode
      });
    }

    if (shouldSkipDisplayTranslationForTarget({
      sourceText: source.sourceText,
      targetLang,
      sourceLang: source.sourceLang
    })) {
      return rememberResolved({
        messageId: source.messageId,
        clientMessageId: source.clientMessageId,
        status: 'skipped',
        sourceText: source.sourceText,
        targetLang,
        reasonCode: 'same_language_or_same_text'
      });
    }

    const inFlightKey = buildInFlightKey({
      platform: request.platform,
      accountId: request.accountId,
      conversationId: request.conversationId,
      messageId: source.messageId,
      clientMessageId: source.clientMessageId,
      sourceText: source.sourceText,
      targetLang,
      mode
    });
    const provider = resolveProvider();
    const settledNoopKey = buildSettledNoopKey({
      platform: request.platform,
      accountId: request.accountId,
      conversationId: request.conversationId,
      provider,
      sourceText: source.sourceText,
      targetLang,
      mode
    });

    const settledNoop = item.forceRefresh === true ? null : getSettledNoopResult(settledNoopKey);
    if (settledNoop) {
      return {
        ...settledNoop,
        messageId: source.messageId,
        clientMessageId: source.clientMessageId
      };
    }

    const cached = await options.archiveRuntime.findReusableTranslation({
      platform: request.platform,
      accountId: request.accountId,
      conversationId: request.conversationId,
      messageId: source.messageId,
      sourceText: source.sourceText,
      targetLang,
      mode,
      translationPurpose: 'message_display'
    }).catch((error) => {
      logger.warn('[message-display-translation] display translation lookup failed', {
        platform: request.platform,
        accountId: request.accountId,
        conversationId: request.conversationId,
        messageId: source.messageId,
        error: error instanceof Error ? error.message : String(error)
      });
      return null;
    });

    if (cached && !item.forceRefresh) {
      if (isDisplayTextEquivalent(cached.translatedText, source.sourceText)) {
        return rememberResolved({
          messageId: source.messageId,
          clientMessageId: source.clientMessageId,
          status: 'skipped',
          sourceText: source.sourceText,
          targetLang,
          provider: cached.provider,
          translationId: cached.translationId ?? undefined,
          reasonCode: 'same_language_or_same_text'
        });
      }
      return rememberResolved({
        messageId: source.messageId,
        clientMessageId: source.clientMessageId,
        status: 'ready',
        sourceText: source.sourceText,
        displayText: cached.translatedText,
        targetLang,
        provider: cached.provider,
        translationId: cached.translationId ?? undefined,
        reasonCode: 'cached_message_display'
      });
    }

    const reusable = item.forceRefresh === true ? null : await options.archiveRuntime.findReusableTranslation({
      platform: request.platform,
      accountId: request.accountId,
      conversationId: request.conversationId,
      messageId: source.messageId,
      sourceText: source.sourceText,
      targetLang,
      mode
    }).catch((error) => {
      logger.warn('[message-display-translation] reusable translation lookup failed', {
        platform: request.platform,
        accountId: request.accountId,
        conversationId: request.conversationId,
        messageId: source.messageId,
        error: error instanceof Error ? error.message : String(error)
      });
      return null;
    });

    if (reusable) {
      if (isDisplayTextEquivalent(reusable.translatedText, source.sourceText)) {
        return rememberResolved({
          messageId: source.messageId,
          clientMessageId: source.clientMessageId,
          status: 'skipped',
          sourceText: source.sourceText,
          targetLang,
          provider: reusable.provider,
          translationId: reusable.translationId ?? undefined,
          reasonCode: 'same_language_or_same_text'
        });
      }
      return rememberResolved({
        messageId: source.messageId,
        clientMessageId: source.clientMessageId,
        status: 'ready',
        sourceText: source.sourceText,
        displayText: reusable.translatedText,
        targetLang,
        provider: reusable.provider,
        translationId: reusable.translationId ?? undefined,
        reasonCode: resolveReusableTranslationReason(reusable)
      });
    }

    const existing = inFlight.get(inFlightKey);
    if (existing) {
      if (awaitQueued) {
        return existing;
      }
      return {
        messageId: source.messageId,
        clientMessageId: source.clientMessageId,
        status: 'pending',
        sourceText: source.sourceText,
        targetLang,
        reasonCode: 'translation_in_flight'
      };
    }

    const queued = runQueued(() => translateAndPersist({
      request,
      item,
      source,
      targetLang,
      mode,
      provider,
      forceRefresh: item.forceRefresh === true
    }).then((result) => {
      rememberSettledNoopResult(settledNoopKey, result);
      return result;
    })).finally(() => {
      inFlight.delete(inFlightKey);
    });
    inFlight.set(inFlightKey, queued);

    if (awaitQueued) {
      return queued;
    }
    return {
      messageId: source.messageId,
      clientMessageId: source.clientMessageId,
      status: 'pending',
      sourceText: source.sourceText,
      targetLang,
      provider,
      reasonCode: 'translation_queued'
    };
  }

  async function resolveItemsWithBoundedWorkers(
    request: RuntimeMessageDisplayTranslationResolveRequestV1,
    items: RuntimeMessageDisplayTranslationRequestItemV1[],
    targetLang: string,
    mode: TranslationModeV1,
    awaitQueued: boolean,
    stopAfterAuthSessionExpired: boolean
  ) {
    if (items.length === 0) {
      return [];
    }

    const resolvedItems = new Array<RuntimeMessageDisplayTranslationResultItemV1>(items.length);
    const workerCount = normalizeCircuitBreakerWorkerCount(maxConcurrency, items.length);
    let nextIndex = 0;
    let authSessionExpired = false;

    async function runWorker() {
      while (nextIndex < items.length) {
        const index = nextIndex;
        nextIndex += 1;
        const item = items[index];
        if (!item) {
          continue;
        }
        if (stopAfterAuthSessionExpired && authSessionExpired) {
          resolvedItems[index] = buildAuthSessionExpiredResult(item, targetLang);
          continue;
        }
        const result = await resolveItem(request, item, targetLang, mode, awaitQueued);
        resolvedItems[index] = result;
        if (stopAfterAuthSessionExpired && isAuthSessionExpiredResult(result)) {
          authSessionExpired = true;
        }
      }
    }

    await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
    return resolvedItems.map((item, index): RuntimeMessageDisplayTranslationResultItemV1 => {
      if (item) {
        return item;
      }
      const sourceItem = items[index];
      if (sourceItem && stopAfterAuthSessionExpired) {
        return buildAuthSessionExpiredResult(sourceItem, targetLang);
      }
      return {
        messageId: sourceItem ? normalizeText(sourceItem.messageId) || undefined : undefined,
        clientMessageId: sourceItem ? normalizeText(sourceItem.clientMessageId) || undefined : undefined,
        status: 'failed',
        targetLang,
        reasonCode: sourceItem ? 'message_display_resolve_missing_result' : 'message_display_invalid_item'
      };
    });
  }

  return {
    async resolve(request, resolveOptions) {
      const targetLang = normalizeText(request.targetLang) || defaultTargetLang;
      const mode = normalizeMode(request.mode ?? defaultMode);
      const items = Array.isArray(request.items) ? request.items : [];
      const awaitQueued = Boolean(resolveOptions?.awaitQueued);
      const resolveTimer = createDesktopPerformanceTimer('message-display-translation', 'resolve', 500);
      const resolvedItems = await resolveItemsWithBoundedWorkers(
        request,
        items,
        targetLang,
        mode,
        awaitQueued,
        awaitQueued
      );
      const summary = buildResultSummary(resolvedItems);
      resolveTimer.finish({
        platform: request.platform,
        itemCount: items.length,
        readyCount: summary.readyCount,
        pendingCount: summary.pendingCount,
        skippedCount: summary.skippedCount,
        failedCount: summary.failedCount,
        cachedCount: summary.cachedCount,
        queuedCount: summary.queuedCount
      });

      return {
        platform: request.platform,
        viewId: request.viewId,
        accountId: request.accountId,
        conversationId: request.conversationId,
        targetLang,
        mode,
        resolvedAt: now(),
        items: resolvedItems,
        summary
      };
    },
    async waitForIdle() {
      while (inFlight.size > 0) {
        await Promise.allSettled([...inFlight.values()]);
      }
    }
  };
}
