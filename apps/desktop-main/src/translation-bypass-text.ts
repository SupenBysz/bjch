const URL_LIKE_TEXT_PATTERN =
  /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,63}|(?:[A-Z][A-Z0-9+.-]{1,20}:\/\/|mailto:|tel:|wa\.me\/|t\.me\/|www\.)[^\s<>"'，。！？；、（）【】《》]+|(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+(?:[A-Z]{2,63})(?:\/[^\s<>"'，。！？；、（）【】《》]*)?/giu;

export type TranslationNeedKind = 'empty_filtered' | 'source_original' | 'media_only' | 'translate';

export interface TranslationNeedClassification {
  kind: TranslationNeedKind;
  sourceText: string;
  reasonCode:
    | 'empty_source'
    | 'source_original_email'
    | 'source_original_url'
    | 'source_original_domain'
    | 'source_original_wallet'
    | 'source_original_hash'
    | 'source_original_mention'
    | 'source_original_social_token'
    | 'source_original_file_name'
    | 'source_original_code'
    | 'source_original_number'
    | 'source_original_non_linguistic'
    | 'media_only'
    | 'text_requires_translation';
}

export function normalizeTranslationContentText(input: unknown) {
  return `${input ?? ''}`.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
}

export function hasMeaningfulTranslationContent(input: unknown) {
  return normalizeTranslationContentText(input).trim().length > 0;
}

function normalizeTranslationCompareText(input: unknown) {
  return normalizeTranslationContentText(input).trim();
}

function splitTokens(input: string) {
  return input.split(/\s+/).map((token) => token.trim()).filter(Boolean);
}

function stripTokenBoundaryPunctuation(input: string) {
  return input.replace(/^[<([{（【《"'“‘]+|[>\])}）】》"'”’.,!?;:，。！？；：、]+$/g, '');
}

function allTokensMatch(input: string, matcher: (token: string) => boolean) {
  const tokens = splitTokens(input).map(stripTokenBoundaryPunctuation).filter(Boolean);
  return tokens.length > 0 && tokens.every(matcher);
}

function removeUrlLikeText(input: string) {
  return input.replace(URL_LIKE_TEXT_PATTERN, ' ');
}

function isEmailToken(token: string) {
  return /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,63}$/i.test(token);
}

function isUrlToken(token: string) {
  return /^(?:[A-Z][A-Z0-9+.-]{1,20}:\/\/|mailto:|tel:|wa\.me\/|t\.me\/|www\.)[^\s<>"'，。！？；、（）【】《》]+$/i.test(token);
}

function isDomainToken(token: string) {
  return /^(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z]{2,63}(?:\/[^\s<>"'，。！？；、（）【】《》]*)?$/i.test(token);
}

function isWalletOrAddressToken(token: string) {
  return (
    /^0x[a-fA-F0-9]{40}$/.test(token) ||
    /^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$/.test(token) ||
    /^bc1[ac-hj-np-z02-9]{11,71}$/i.test(token) ||
    /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(token)
  );
}

function isHashToken(token: string) {
  return /^0x[a-fA-F0-9]{64}$/.test(token) || /^[a-fA-F0-9]{64}$/.test(token);
}

function isMentionToken(token: string) {
  return /^@[\p{L}\p{N}_.]{2,64}$/u.test(token);
}

function isSocialToken(token: string) {
  return /^[#$][\p{L}\p{N}_][\p{L}\p{N}_.-]{1,63}$/u.test(token);
}

function isLikelyFileNameToken(token: string) {
  return /^[^\s/\\]+\.(?:png|jpe?g|webp|gif|bmp|heic|heif|mp4|mov|m4v|webm|avi|mkv|ogg|oga|opus|mp3|wav|m4a|aac|pdf|docx?|xlsx?|pptx?|txt|zip|rar|7z)$/i.test(token);
}

function isLikelyMediaOnlyText(input: string) {
  return /^(?:photo|image|picture|pic|video|gif|sticker|voice message|audio|file|document|照片|图片|图像|视频|动图|贴纸|表情|语音消息|语音|音频|文件|文档)$/i.test(input);
}

function isNumericLikeText(input: string) {
  return /^[\d\s+().,%$€£¥₹:;/*#-]+$/.test(input);
}

function isLikelyCodeToken(token: string) {
  if (token.length < 4 || /\s/.test(token)) {
    return false;
  }
  if (/^(?:[A-Z]{2,}|[A-Z]+-\d|\d+[A-Z])[A-Z0-9._-]*\d[A-Z0-9._-]*$/i.test(token)) {
    return /[A-Z]/i.test(token) && /\d/.test(token);
  }
  return /^[A-Z0-9]{4,}(?:[-_][A-Z0-9]{2,})+$/i.test(token) && /\d/.test(token);
}

function hasTranslatableLetters(input: string) {
  return /\p{L}/u.test(removeUrlLikeText(input));
}

export function classifyTranslationNeed(input: unknown): TranslationNeedClassification {
  const sourceText = normalizeTranslationContentText(input);
  const text = normalizeTranslationCompareText(sourceText);
  if (!text) {
    return { kind: 'empty_filtered', sourceText, reasonCode: 'empty_source' };
  }
  if (allTokensMatch(text, isEmailToken)) {
    return { kind: 'source_original', sourceText, reasonCode: 'source_original_email' };
  }
  if (allTokensMatch(text, isUrlToken)) {
    return { kind: 'source_original', sourceText, reasonCode: 'source_original_url' };
  }
  if (allTokensMatch(text, isLikelyFileNameToken)) {
    return { kind: 'source_original', sourceText, reasonCode: 'source_original_file_name' };
  }
  if (allTokensMatch(text, isDomainToken)) {
    return { kind: 'source_original', sourceText, reasonCode: 'source_original_domain' };
  }
  if (allTokensMatch(text, isWalletOrAddressToken)) {
    return { kind: 'source_original', sourceText, reasonCode: 'source_original_wallet' };
  }
  if (allTokensMatch(text, isHashToken)) {
    return { kind: 'source_original', sourceText, reasonCode: 'source_original_hash' };
  }
  if (allTokensMatch(text, isMentionToken)) {
    return { kind: 'source_original', sourceText, reasonCode: 'source_original_mention' };
  }
  if (allTokensMatch(text, isSocialToken)) {
    return { kind: 'source_original', sourceText, reasonCode: 'source_original_social_token' };
  }
  if (isLikelyMediaOnlyText(text)) {
    return { kind: 'media_only', sourceText, reasonCode: 'media_only' };
  }
  if (isNumericLikeText(text)) {
    return { kind: 'source_original', sourceText, reasonCode: 'source_original_number' };
  }
  if (allTokensMatch(text, isLikelyCodeToken)) {
    return { kind: 'source_original', sourceText, reasonCode: 'source_original_code' };
  }
  if (!hasTranslatableLetters(text)) {
    return { kind: 'source_original', sourceText, reasonCode: 'source_original_non_linguistic' };
  }
  return { kind: 'translate', sourceText, reasonCode: 'text_requires_translation' };
}

export function isTranslationBypassText(input: unknown) {
  return classifyTranslationNeed(input).kind === 'source_original';
}
