import type { EffectiveCustomerLanguageSourceV1 } from '@kt4/contracts';
import { normalizePreviewLanguageCode, resolvePreviewLanguageLabel } from './conversation-translation-preview';

export interface EffectiveCustomerLanguageInput {
  profileLanguage?: string | null;
  portDefaultLanguage?: string | null;
  userDefaultLanguage?: string | null;
  manualOverrideLanguage?: string | null;
  phoneCountryLanguage?: string | null;
}

export interface EffectiveCustomerLanguageResult {
  targetLang: string | null;
  targetLangLabel: string | null;
  source: EffectiveCustomerLanguageSourceV1;
}

const LANGUAGE_PRIORITY: Array<{
  source: Exclude<EffectiveCustomerLanguageSourceV1, 'missing'>;
  key: keyof EffectiveCustomerLanguageInput;
}> = [
  { source: 'manual_override', key: 'manualOverrideLanguage' },
  { source: 'profile', key: 'profileLanguage' },
  { source: 'phone_country_auto', key: 'phoneCountryLanguage' },
  { source: 'user_default', key: 'userDefaultLanguage' },
  { source: 'port_default', key: 'portDefaultLanguage' }
];

export function resolveEffectiveCustomerLanguage(
  input: EffectiveCustomerLanguageInput
): EffectiveCustomerLanguageResult {
  for (const candidate of LANGUAGE_PRIORITY) {
    const normalized = normalizePreviewLanguageCode(input[candidate.key]);
    if (normalized) {
      return {
        targetLang: normalized,
        targetLangLabel: resolvePreviewLanguageLabel(normalized),
        source: candidate.source
      };
    }
  }

  return {
    targetLang: null,
    targetLangLabel: null,
    source: 'missing'
  };
}
