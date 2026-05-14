function normalizeTranslationBypassText(input: unknown) {
  return `${input ?? ''}`.trim();
}

export function isTranslationBypassText(input: unknown) {
  const text = normalizeTranslationBypassText(input);
  if (!text) {
    return false;
  }
  return !/\p{L}/u.test(text);
}
