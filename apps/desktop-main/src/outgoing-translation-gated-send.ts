import type {
  ConversationEventV1,
  RuntimeOutgoingPrepareRequestV1,
  RuntimeOutgoingPrepareResultV1,
  SendGateDecisionV1,
  TranslationLocalProviderIdV1,
  TranslationProviderIdV1,
  TranslationRequestV1,
  TranslationResultV1
} from '@kt4/contracts';

export type OutgoingPrepareTranslationRequestV1 = TranslationRequestV1 & {
  messageId?: string;
  clientMessageId?: string;
};

export interface PrepareOutgoingMessageWithTranslationOptions {
  request: RuntimeOutgoingPrepareRequestV1;
  provider: TranslationLocalProviderIdV1;
  appendEvent(event: ConversationEventV1): Promise<void>;
  translate(request: OutgoingPrepareTranslationRequestV1): Promise<TranslationResultV1>;
  decideSendGate(event: ConversationEventV1): Promise<SendGateDecisionV1>;
  now?: () => string;
  nextSeq?: () => number;
}

type OutgoingPrepareFailureStage = 'validation' | 'translation' | 'send_gate';

function defaultNow() {
  return new Date().toISOString();
}

function defaultNextSeq() {
  return Date.now();
}

function normalizeText(input: unknown) {
  return `${input ?? ''}`.trim();
}

function hashStableText(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

function normalizeEventIdSegment(input: unknown, fallback: string) {
  const normalized = normalizeText(input).replace(/\s+/g, ' ');
  if (!normalized) {
    return fallback;
  }
  if (/^[A-Za-z0-9._~-]{1,96}$/.test(normalized)) {
    return normalized;
  }

  const slug = normalized
    .replace(/[^\x20-\x7e]+/g, '-')
    .replace(/[^A-Za-z0-9._~-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  const hash = hashStableText(normalized);
  return slug ? `${fallback}-${slug}-${hash}` : `${fallback}-${hash}`;
}

function normalizeOutgoingLanguageCode(input?: string | null) {
  const normalized = normalizeText(input).replace(/_/g, '-').toLowerCase();
  if (!normalized) {
    return null;
  }
  if (normalized === 'zh-hans') {
    return 'zh-hans-cn';
  }
  return normalized;
}

function resolvePreparedTranslationHint(input: {
  request: RuntimeOutgoingPrepareRequestV1;
  sourceText: string;
  targetLang?: string | null;
  provider: TranslationProviderIdV1;
}) {
  const hint = input.request.preparedTranslation;
  if (!hint) {
    return null;
  }

  const hintSourceText = normalizeText(hint.sourceText);
  const hintTranslatedText = normalizeText(hint.translatedText);
  const hintTargetLang = normalizeOutgoingLanguageCode(hint.targetLang) ?? input.targetLang ?? null;
  const hintProvider = hint.provider ?? input.provider;
  if (!hintSourceText || !hintTranslatedText) {
    return null;
  }
  if (hintSourceText !== input.sourceText) {
    return null;
  }
  if ((hintTargetLang ?? null) !== (input.targetLang ?? null)) {
    return null;
  }
  if (normalizeText(hintProvider) !== normalizeText(input.provider)) {
    return null;
  }

  return {
    translatedText: hintTranslatedText,
    detectedSourceLang: normalizeText(hint.detectedSourceLang) || undefined,
    targetLang: hintTargetLang ?? undefined,
    provider: hintProvider
  };
}

function buildEventBase(request: RuntimeOutgoingPrepareRequestV1) {
  return [
    'outgoing-prepare',
    normalizeEventIdSegment(request.platform, 'platform'),
    normalizeEventIdSegment(request.accountId, 'account'),
    normalizeEventIdSegment(request.conversationId, 'conversation'),
    normalizeEventIdSegment(request.clientMessageId, 'message')
  ].join(':');
}

function buildCommonPayload(input: {
  request: RuntimeOutgoingPrepareRequestV1;
  sourceText: string;
  sourceLang?: string;
  targetLang?: string | null;
  provider: TranslationProviderIdV1;
}) {
  return {
    text: input.sourceText,
    sourceText: input.sourceText,
    clientMessageId: input.request.clientMessageId,
    sourceMode: input.request.sourceMode,
    requestedSourceLang: input.request.requestedSourceLang,
    sourceLang: input.sourceLang,
    targetLang: input.targetLang ?? undefined,
    provider: input.provider,
    replyToMessageId: input.request.replyToMessageId
  };
}

function buildMessageEvent(input: {
  request: RuntimeOutgoingPrepareRequestV1;
  eventId: string;
  eventType: ConversationEventV1['eventType'];
  occurredAt: string;
  seq: number;
  payload: Record<string, unknown>;
}): ConversationEventV1 {
  return {
    eventId: input.eventId,
    conversationId: input.request.conversationId,
    platform: input.request.platform,
    accountId: input.request.accountId,
    eventType: input.eventType,
    direction: 'outgoing',
    clientMessageId: input.request.clientMessageId,
    seq: input.seq,
    occurredAt: input.occurredAt,
    payload: input.payload
  };
}

async function appendFailedEvent(input: {
  request: RuntimeOutgoingPrepareRequestV1;
  eventBase: string;
  appendEvent(event: ConversationEventV1): Promise<void>;
  now: () => string;
  nextSeq: () => number;
  sourceText: string;
  sourceLang?: string;
  targetLang?: string | null;
  provider: TranslationProviderIdV1;
  translatedText?: string;
  detectedSourceLang?: string;
  failureStage: OutgoingPrepareFailureStage;
  reasonCode: string;
  message: string;
  mode?: SendGateDecisionV1['mode'];
  sendGateDecision?: SendGateDecisionV1;
}): Promise<RuntimeOutgoingPrepareResultV1> {
  await input.appendEvent(
    buildMessageEvent({
      request: input.request,
      eventId: `${input.eventBase}:failed:${input.reasonCode}`,
      eventType: 'message.outgoing.failed',
      occurredAt: input.now(),
      seq: input.nextSeq(),
      payload: {
        ...buildCommonPayload({
          request: input.request,
          sourceText: input.sourceText,
          sourceLang: input.sourceLang,
          targetLang: input.targetLang,
          provider: input.provider
        }),
        translatedText: input.translatedText,
        detectedSourceLang: input.detectedSourceLang,
        translationStatus: input.translatedText ? 'completed' : input.failureStage === 'translation' ? 'failed' : 'pending',
        deliveryStatus: 'failed',
        failureStage: input.failureStage,
        reasonCode: input.reasonCode,
        message: input.message,
        sendGateDecision: input.sendGateDecision
      }
    })
  );

  return {
    allowed: false,
    mode: input.mode ?? 'strict',
    clientMessageId: input.request.clientMessageId,
    sourceText: input.sourceText,
    translatedText: input.translatedText,
    requestedSourceLang: input.request.requestedSourceLang,
    detectedSourceLang: input.detectedSourceLang,
    targetLang: input.targetLang ?? undefined,
    provider: input.provider,
    reasonCode: input.reasonCode,
    message: input.message
  };
}

export async function prepareOutgoingMessageWithTranslation(
  options: PrepareOutgoingMessageWithTranslationOptions
): Promise<RuntimeOutgoingPrepareResultV1> {
  const now = options.now ?? defaultNow;
  const nextSeq = options.nextSeq ?? defaultNextSeq;
  const request = options.request;
  const eventBase = buildEventBase(request);
  const sourceText = normalizeText(request.sourceText);
  const provider = request.provider ?? options.provider;
  const targetLang = normalizeOutgoingLanguageCode(request.targetLang);
  const requestedSourceLang = normalizeOutgoingLanguageCode(request.requestedSourceLang);
  const sourceLang = request.sourceMode === 'specified' ? requestedSourceLang : 'auto';
  const preparedTranslation = resolvePreparedTranslationHint({
    request,
    sourceText,
    targetLang,
    provider
  });

  await options.appendEvent(
    buildMessageEvent({
      request,
      eventId: `${eventBase}:draft`,
      eventType: 'message.outgoing.draft',
      occurredAt: now(),
      seq: nextSeq(),
      payload: {
        ...buildCommonPayload({
          request,
          sourceText,
          sourceLang: sourceLang ?? undefined,
          targetLang,
          provider
        }),
        translationStatus: 'pending',
        deliveryStatus: 'draft'
      }
    })
  );

  if (!sourceText) {
    return appendFailedEvent({
      request,
      eventBase,
      appendEvent: options.appendEvent,
      now,
      nextSeq,
      sourceText,
      sourceLang: sourceLang ?? undefined,
      targetLang,
      provider,
      failureStage: 'validation',
      reasonCode: 'empty_source_text',
      message: 'source text is empty'
    });
  }

  if (request.sourceMode === 'specified' && (!sourceLang || sourceLang === 'auto')) {
    return appendFailedEvent({
      request,
      eventBase,
      appendEvent: options.appendEvent,
      now,
      nextSeq,
      sourceText,
      sourceLang: sourceLang ?? undefined,
      targetLang,
      provider,
      failureStage: 'validation',
      reasonCode: 'source_language_required',
      message: 'source language is required when source mode is specified'
    });
  }

  if (!targetLang || targetLang === 'auto') {
    return appendFailedEvent({
      request,
      eventBase,
      appendEvent: options.appendEvent,
      now,
      nextSeq,
      sourceText,
      sourceLang: sourceLang ?? undefined,
      targetLang,
      provider,
      failureStage: 'validation',
      reasonCode: 'missing_customer_language',
      message: 'target customer language is missing'
    });
  }

  const translationRequestId = `${eventBase}:translation`;
  let translatedText = '';
  let resolvedProvider: TranslationProviderIdV1 = provider;
  let detectedSourceLang = sourceLang || undefined;
  let translationMode: TranslationRequestV1['mode'] = 'translate';
  let translationBillableCharCount = 0;
  let translationContextDigest: string | null = null;
  let translationRequested = false;

  if (preparedTranslation) {
    translatedText = preparedTranslation.translatedText;
    resolvedProvider = preparedTranslation.provider;
    detectedSourceLang = preparedTranslation.detectedSourceLang || sourceLang || undefined;
    translationContextDigest = 'preview-reuse';
  } else {
    const translationRequest: OutgoingPrepareTranslationRequestV1 = {
      requestId: translationRequestId,
      conversationId: request.conversationId,
      messageId: request.clientMessageId,
      clientMessageId: request.clientMessageId,
      provider,
      mode: 'translate',
      sourceLang: sourceLang ?? undefined,
      targetLang,
      text: sourceText,
      contextMessages: [`platform:${request.platform}`]
    };

    await options.appendEvent({
      eventId: `${translationRequest.requestId}:requested`,
      conversationId: request.conversationId,
      platform: request.platform,
      accountId: request.accountId,
      eventType: 'translation.requested',
      messageId: request.clientMessageId,
      clientMessageId: request.clientMessageId,
      seq: nextSeq(),
      occurredAt: now(),
      payload: {
        requestId: translationRequest.requestId,
        provider,
        mode: translationRequest.mode,
        sourceLang: translationRequest.sourceLang,
        targetLang,
        text: sourceText,
        sourceMode: request.sourceMode,
        contextMessages: translationRequest.contextMessages
      }
    });
    translationRequested = true;

    let translationResult: TranslationResultV1;
    try {
      translationResult = await options.translate(translationRequest);
    } catch (error) {
      return appendFailedEvent({
        request,
        eventBase,
        appendEvent: options.appendEvent,
        now,
        nextSeq,
        sourceText,
        sourceLang: sourceLang ?? undefined,
        targetLang,
        provider,
        failureStage: 'translation',
        reasonCode: 'translation_failed',
        message: error instanceof Error ? error.message : 'translation failed'
      });
    }

    translatedText = normalizeText(translationResult.translatedText);
    resolvedProvider = translationResult.usage.provider;
    detectedSourceLang = normalizeText(translationResult.detectedSourceLang) || sourceLang || undefined;
    translationMode = translationResult.usage.mode;
    translationBillableCharCount = translationResult.usage.billableCharCount;
    translationContextDigest = translationRequest.contextMessages?.join('\n') ?? null;
  }

  const translationId = `${translationRequestId}:completed`;

  if (!translatedText) {
    return appendFailedEvent({
      request,
      eventBase,
      appendEvent: options.appendEvent,
      now,
      nextSeq,
      sourceText,
      sourceLang: sourceLang ?? undefined,
      targetLang,
      provider: resolvedProvider,
      detectedSourceLang,
      failureStage: 'translation',
      reasonCode: 'empty_translated_text',
      message: 'translated text is empty'
    });
  }

  await options.appendEvent({
    eventId: translationId,
    conversationId: request.conversationId,
    platform: request.platform,
    accountId: request.accountId,
    eventType: 'translation.completed',
    messageId: request.clientMessageId,
    clientMessageId: request.clientMessageId,
    seq: nextSeq(),
    occurredAt: now(),
    payload: {
      requestId: translationRequestId,
      text: sourceText,
      sourceLang: sourceLang ?? undefined,
      targetLang,
      detectedSourceLang,
      translatedText,
      provider: resolvedProvider,
      mode: translationMode,
      translationPurpose: 'outgoing_prepare',
      billableCharCount: translationBillableCharCount,
      contextDigest: translationContextDigest,
      previewReused: preparedTranslation ? true : undefined,
      translationRequested: translationRequested ? true : undefined
    }
  });

  const preflightEvent = buildMessageEvent({
    request,
    eventId: `${eventBase}:preflight`,
    eventType: 'message.outgoing.preflight',
    occurredAt: now(),
    seq: nextSeq(),
    payload: {
      ...buildCommonPayload({
        request,
        sourceText,
        sourceLang: sourceLang ?? undefined,
        targetLang,
        provider: resolvedProvider
      }),
      translatedText,
      sendText: translatedText,
      deliveredText: translatedText,
      detectedSourceLang,
      translationId,
      translationStatus: 'completed',
      deliveryStatus: 'preflight'
    }
  });

  const sendGateDecision = await options.decideSendGate(preflightEvent);
  if (!sendGateDecision.allowed) {
    return appendFailedEvent({
      request,
      eventBase,
      appendEvent: options.appendEvent,
      now,
      nextSeq,
      sourceText,
      sourceLang: sourceLang ?? undefined,
      targetLang,
      provider: resolvedProvider,
      translatedText,
      detectedSourceLang,
      failureStage: 'send_gate',
      reasonCode: sendGateDecision.reasonCode ?? 'send_gate_blocked',
      message: sendGateDecision.message ?? 'send gate blocked outgoing message',
      mode: sendGateDecision.mode,
      sendGateDecision
    });
  }

  await options.appendEvent({
    ...preflightEvent,
    payload: {
      ...preflightEvent.payload,
      sendGateDecision
    }
  });

  return {
    allowed: true,
    mode: sendGateDecision.mode,
    clientMessageId: request.clientMessageId,
    sourceText,
    translatedText,
    sendText: translatedText,
    requestedSourceLang: request.requestedSourceLang,
    detectedSourceLang,
    targetLang,
    provider: resolvedProvider,
    translationId
  };
}
