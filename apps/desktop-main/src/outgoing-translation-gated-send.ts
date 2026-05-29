import type {
  ConversationEventV1,
  RuntimeOutgoingPrepareRequestV1,
  RuntimeOutgoingPrepareResultV1,
  SendGateDecisionV1,
  TranslationProviderIdV1,
  TranslationRequestV1,
  TranslationResultV1,
  TranslationUsageV1
} from '@kt4/contracts';
import { isTranslationBypassText } from './translation-bypass-text';

export type OutgoingPrepareTranslationRequestV1 = TranslationRequestV1 & {
  messageId?: string;
  clientMessageId?: string;
};

export interface PrepareOutgoingMessageWithTranslationOptions {
  request: RuntimeOutgoingPrepareRequestV1;
  provider: TranslationProviderIdV1;
  appendEvent(event: ConversationEventV1): Promise<void>;
  translate?: (request: OutgoingPrepareTranslationRequestV1) => Promise<TranslationResultV1>;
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
  if (!isPreparedTranslationCredentialUsable(hint, hintProvider)) {
    return null;
  }

  return {
    translatedText: hintTranslatedText,
    detectedSourceLang: normalizeText(hint.detectedSourceLang) || undefined,
    targetLang: hintTargetLang ?? undefined,
    provider: hintProvider,
    translationId: normalizeText(hint.translationId) || undefined,
    mode: normalizeText(hint.mode) as TranslationRequestV1['mode'] | undefined,
    billingStatus: normalizeText(hint.billingStatus) as TranslationUsageV1['billingStatus'] | undefined,
    billingLedgerId: normalizeText(hint.billingLedgerId) || undefined,
    reservationId: normalizeText(hint.reservationId) || undefined,
    usageVersion: hint.usageVersion,
    executionSide: hint.executionSide,
    billableCharCount: sanitizeCount(hint.billableCharCount),
    chargedCharCount: sanitizeCount(hint.chargedCharCount),
    requestFingerprint: normalizeText(hint.requestFingerprint) || undefined
  };
}

function sanitizeCount(input: unknown) {
  const value = typeof input === 'number' ? input : Number.NaN;
  return Number.isFinite(value) && value >= 0 ? Math.floor(value) : undefined;
}

function isPreparedTranslationCredentialUsable(
  hint: RuntimeOutgoingPrepareRequestV1['preparedTranslation'],
  provider: TranslationProviderIdV1
) {
  if (!hint) {
    return false;
  }
  if (provider !== 'ai-context') {
    return true;
  }

  const status = normalizeText(hint.billingStatus);
  const allowedStatuses = new Set([
    'charged',
    'consume_pending',
    'consume_retrying',
    'not_required',
    'non_billable',
    'test_non_billable'
  ]);
  if (!allowedStatuses.has(status)) {
    return false;
  }
  if (hint.usageVersion !== 'translation-usage-v1') {
    return false;
  }

  const executionSide = normalizeText(hint.executionSide);
  if (executionSide !== 'server' && executionSide !== 'client' && executionSide !== 'cache') {
    return false;
  }

  const hasCredential =
    Boolean(normalizeText(hint.translationId)) ||
    Boolean(normalizeText(hint.reservationId)) ||
    Boolean(normalizeText(hint.billingLedgerId));
  return hasCredential;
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

function buildTranslationNotRequiredUsage(input: {
  sourceText: string;
  provider: TranslationProviderIdV1;
  mode: TranslationRequestV1['mode'];
}): Pick<
  TranslationUsageV1,
  | 'sourceCharCount'
  | 'resultCharCount'
  | 'billableCharCount'
  | 'chargedCharCount'
  | 'provider'
  | 'mode'
  | 'latencyMs'
  | 'success'
  | 'billable'
  | 'billingReason'
  | 'billingStatus'
  | 'usageVersion'
  | 'executionSide'
> {
  return {
    sourceCharCount: input.sourceText.length,
    resultCharCount: input.sourceText.length,
    billableCharCount: 0,
    chargedCharCount: 0,
    provider: input.provider,
    mode: input.mode,
    latencyMs: 0,
    success: true,
    billable: false,
    billingReason: 'translation_not_required',
    billingStatus: 'not_required',
    usageVersion: 'translation-usage-v1',
    executionSide: 'client'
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

  const translationNotRequired = isTranslationBypassText(sourceText);

  if (!targetLang || targetLang === 'auto') {
    if (translationNotRequired) {
      const translationId = `${eventBase}:translation-not-required`;
      const usage = buildTranslationNotRequiredUsage({
        sourceText,
        provider,
        mode: 'translate'
      });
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
          requestId: translationId,
          text: sourceText,
          sourceLang: sourceLang ?? undefined,
          targetLang: targetLang ?? undefined,
          detectedSourceLang: sourceLang ?? undefined,
          translatedText: sourceText,
          ...usage,
          provider,
          mode: 'translate',
          translationPurpose: 'outgoing_prepare',
          translationNotRequired: true,
          translationNotRequiredReason: 'no_translatable_letters'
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
            targetLang: undefined,
            provider
          }),
          translatedText: sourceText,
          sendText: sourceText,
          deliveredText: sourceText,
          detectedSourceLang: sourceLang ?? undefined,
          translationId,
          translationStatus: 'not_required',
          translationNotRequired: true,
          translationNotRequiredReason: 'no_translatable_letters',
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
          provider,
          translatedText: sourceText,
          detectedSourceLang: sourceLang ?? undefined,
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
        translatedText: sourceText,
        sendText: sourceText,
        requestedSourceLang: request.requestedSourceLang,
        detectedSourceLang: sourceLang ?? undefined,
        targetLang: undefined,
        provider,
        translationId,
        billingStatus: 'not_required'
      };
    }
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
  let translationChargedCharCount: number | undefined;
  let translationBillingStatus: TranslationUsageV1['billingStatus'] | undefined;
  let translationBillingLedgerId: string | undefined;
  let translationReservationId: string | undefined;
  let translationUsageVersion: TranslationUsageV1['usageVersion'] | undefined;
  let translationExecutionSide: TranslationUsageV1['executionSide'] | undefined;
  let translationRequestFingerprint: string | undefined;
  let translationContextDigest: string | null = null;
  let translationPendingBackfill = false;

  if (translationNotRequired) {
    translatedText = sourceText;
    resolvedProvider = provider;
    detectedSourceLang = sourceLang || undefined;
    translationMode = 'translate';
    translationBillableCharCount = 0;
    translationChargedCharCount = 0;
    translationBillingStatus = 'not_required';
    translationUsageVersion = 'translation-usage-v1';
    translationExecutionSide = 'client';
    translationContextDigest = 'translation-not-required:no-translatable-letters';
  } else if (preparedTranslation) {
    translatedText = preparedTranslation.translatedText;
    resolvedProvider = preparedTranslation.provider;
    detectedSourceLang = preparedTranslation.detectedSourceLang || sourceLang || undefined;
    translationMode = preparedTranslation.mode ?? translationMode;
    translationBillableCharCount = preparedTranslation.billableCharCount ?? 0;
    translationChargedCharCount = preparedTranslation.chargedCharCount;
    translationBillingStatus = preparedTranslation.billingStatus;
    translationBillingLedgerId = preparedTranslation.billingLedgerId;
    translationReservationId = preparedTranslation.reservationId;
    translationUsageVersion = preparedTranslation.usageVersion;
    translationExecutionSide = preparedTranslation.executionSide;
    translationRequestFingerprint = preparedTranslation.requestFingerprint;
    translationContextDigest = 'preview-reuse';
  } else {
    translatedText = sourceText;
    resolvedProvider = provider;
    detectedSourceLang = sourceLang || undefined;
    translationMode = 'translate';
    translationBillingStatus = 'consume_pending';
    translationUsageVersion = 'translation-usage-v1';
    translationExecutionSide = 'client';
    translationContextDigest = 'send-first:translation-backfill-pending';
    translationPendingBackfill = true;
  }

  const translationId = translationNotRequired
    ? `${translationRequestId}:not-required`
    : preparedTranslation?.translationId ?? (
        translationPendingBackfill
          ? `${translationRequestId}:pending`
          : `${translationRequestId}:completed`
      );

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

  if (!translationPendingBackfill) {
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
        chargedCharCount: translationChargedCharCount,
        billingStatus: translationBillingStatus,
        billingLedgerId: translationBillingLedgerId,
        reservationId: translationReservationId,
        usageVersion: translationUsageVersion,
        executionSide: translationExecutionSide,
        credentialTranslationId: preparedTranslation?.translationId,
        contextDigest: translationContextDigest,
        requestFingerprint: translationRequestFingerprint,
        previewReused: Boolean(preparedTranslation),
        translationNotRequired,
        translationNotRequiredReason: translationNotRequired ? 'no_translatable_letters' : undefined
      }
    });
  } else {
    await options.appendEvent({
      eventId: translationId,
      conversationId: request.conversationId,
      platform: request.platform,
      accountId: request.accountId,
      eventType: 'translation.requested',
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
        translatedText: '',
        provider: resolvedProvider,
        mode: translationMode,
        translationPurpose: 'outgoing_prepare',
        billingStatus: translationBillingStatus,
        usageVersion: translationUsageVersion,
        executionSide: translationExecutionSide,
        contextDigest: translationContextDigest,
        previewReused: false,
        translationBackfillPending: true
      }
    });
  }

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
      translationStatus: translationPendingBackfill ? 'pending' : translationNotRequired ? 'not_required' : 'completed',
      translationBackfillPending: translationPendingBackfill,
      translationNotRequired,
      translationNotRequiredReason: translationNotRequired ? 'no_translatable_letters' : undefined,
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

  const allowedResult: RuntimeOutgoingPrepareResultV1 = {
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
  if (translationPendingBackfill) {
    allowedResult.billingStatus = 'consume_pending';
  } else if (preparedTranslation?.billingStatus) {
    allowedResult.billingStatus = preparedTranslation.billingStatus;
  } else if (translationNotRequired) {
    allowedResult.billingStatus = 'not_required';
  } else if (translationBillingStatus) {
    allowedResult.billingStatus = translationBillingStatus;
  }
  if (translationBillingLedgerId) {
    allowedResult.billingLedgerId = translationBillingLedgerId;
  }
  if (translationReservationId) {
    allowedResult.reservationId = translationReservationId;
  }
  return allowedResult;
}
