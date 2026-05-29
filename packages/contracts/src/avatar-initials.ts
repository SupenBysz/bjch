export interface ReadableAvatarLettersOptions {
  maxLength?: number;
}

const DEFAULT_AVATAR_LETTER_COUNT = 2;
const MAX_AVATAR_LETTER_COUNT = 4;
const HAN_CHARACTER_PATTERN = /[\u3400-\u9fff\uf900-\ufaff]/;
const LATIN_LETTER_PATTERN = /[A-Za-z]/;
const DIGIT_PATTERN = /[0-9]/;

function normalizeAvatarInput(input?: string | null) {
  return String(input ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeMaxLength(maxLength?: number) {
  if (typeof maxLength !== 'number' || !Number.isFinite(maxLength)) {
    return DEFAULT_AVATAR_LETTER_COUNT;
  }
  return Math.max(1, Math.min(MAX_AVATAR_LETTER_COUNT, Math.floor(maxLength)));
}

export function splitReadableAvatarGraphemes(input: string) {
  const segmenter =
    (Intl as unknown as {
      Segmenter?: new (
        locale?: string,
        options?: { granularity?: 'grapheme' }
      ) => { segment(value: string): Iterable<{ segment: string }> };
    }).Segmenter;

  if (!segmenter) {
    return Array.from(input);
  }

  return Array.from(new segmenter(undefined, { granularity: 'grapheme' }).segment(input), (item) => item.segment);
}

function pickReadableAvatarCharacter(segment: string) {
  const han = segment.match(HAN_CHARACTER_PATTERN)?.[0];
  if (han) {
    return han;
  }

  const latin = segment.match(LATIN_LETTER_PATTERN)?.[0];
  if (latin) {
    return latin.toUpperCase();
  }

  return segment.match(DIGIT_PATTERN)?.[0] ?? '';
}

export function collectReadableAvatarCharacters(input?: string | null) {
  return splitReadableAvatarGraphemes(normalizeAvatarInput(input))
    .map((segment) => pickReadableAvatarCharacter(segment))
    .filter(Boolean);
}

function buildLatinWordInitials(input: string, maxLength: number) {
  const words = normalizeAvatarInput(input)
    .split(/\s+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .filter((part) => LATIN_LETTER_PATTERN.test(part) && !HAN_CHARACTER_PATTERN.test(part));

  if (words.length < 2) {
    return '';
  }

  return words
    .map((word) => word.match(LATIN_LETTER_PATTERN)?.[0]?.toUpperCase() ?? '')
    .filter(Boolean)
    .slice(0, maxLength)
    .join('');
}

export function buildReadableAvatarLetters(input?: string | null, options: ReadableAvatarLettersOptions = {}) {
  const normalized = normalizeAvatarInput(input);
  if (!normalized) {
    return '';
  }

  const maxLength = normalizeMaxLength(options.maxLength);
  if (!HAN_CHARACTER_PATTERN.test(normalized)) {
    const wordInitials = buildLatinWordInitials(normalized, maxLength);
    if (wordInitials) {
      return wordInitials;
    }
  }

  return collectReadableAvatarCharacters(normalized).slice(0, maxLength).join('').toUpperCase();
}

export const READABLE_AVATAR_INITIALS_BROWSER_RUNTIME_SOURCE = String.raw`
        function kt4NormalizeAvatarInitialsInput(input) {
          return typeof input === 'string' ? input.replace(/\s+/g, ' ').trim() : '';
        }

        function kt4NormalizeAvatarInitialsMaxLength(maxLength) {
          const numeric = Number(maxLength);
          if (!Number.isFinite(numeric)) {
            return 2;
          }
          return Math.max(1, Math.min(4, Math.floor(numeric)));
        }

        function kt4SplitReadableAvatarGraphemes(input) {
          if (typeof Intl !== 'undefined' && Intl && typeof Intl.Segmenter === 'function') {
            return Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(input), function(item) {
              return item.segment;
            });
          }
          return Array.from(input);
        }

        function kt4PickReadableAvatarCharacter(segment) {
          const text = String(segment || '');
          const han = text.match(/[\u3400-\u9fff\uf900-\ufaff]/);
          if (han) {
            return han[0];
          }
          const latin = text.match(/[A-Za-z]/);
          if (latin) {
            return latin[0].toUpperCase();
          }
          const digit = text.match(/[0-9]/);
          return digit ? digit[0] : '';
        }

        function kt4BuildLatinWordAvatarInitials(input, maxLength) {
          const words = kt4NormalizeAvatarInitialsInput(input)
            .split(/\s+/)
            .map(function(part) { return part.trim(); })
            .filter(Boolean)
            .filter(function(part) {
              return /[A-Za-z]/.test(part) && !/[\u3400-\u9fff\uf900-\ufaff]/.test(part);
            });
          if (words.length < 2) {
            return '';
          }
          return words
            .map(function(word) {
              const match = word.match(/[A-Za-z]/);
              return match ? match[0].toUpperCase() : '';
            })
            .filter(Boolean)
            .slice(0, maxLength)
            .join('');
        }

        function buildKt4ReadableAvatarLetters(input, maxLength) {
          const normalized = kt4NormalizeAvatarInitialsInput(input);
          if (!normalized) {
            return '';
          }
          const limit = kt4NormalizeAvatarInitialsMaxLength(maxLength);
          if (!/[\u3400-\u9fff\uf900-\ufaff]/.test(normalized)) {
            const wordInitials = kt4BuildLatinWordAvatarInitials(normalized, limit);
            if (wordInitials) {
              return wordInitials;
            }
          }
          return kt4SplitReadableAvatarGraphemes(normalized)
            .map(function(segment) { return kt4PickReadableAvatarCharacter(segment); })
            .filter(Boolean)
            .slice(0, limit)
            .join('')
            .toUpperCase();
        }
`;
