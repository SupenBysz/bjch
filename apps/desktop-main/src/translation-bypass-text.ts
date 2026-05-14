function normalizeTranslationBypassText(input: unknown) {
  return `${input ?? ''}`.trim();
}

const URL_LIKE_TEXT_PATTERN =
  /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,63}|(?:[A-Z][A-Z0-9+.-]{1,20}:\/\/|mailto:|tel:|wa\.me\/|t\.me\/|www\.)[^\s<>"'，。！？；、（）【】《》]+|(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+(?:[A-Z]{2,63})(?:\/[^\s<>"'，。！？；、（）【】《》]*)?/giu;

function removeUrlLikeText(input: string) {
  return input.replace(URL_LIKE_TEXT_PATTERN, ' ');
}

export function isTranslationBypassText(input: unknown) {
  const text = normalizeTranslationBypassText(input);
  if (!text) {
    return false;
  }
  return !/\p{L}/u.test(removeUrlLikeText(text));
}
