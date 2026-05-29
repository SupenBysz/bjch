export type PhoneCountryLanguageConfidence = 'high' | 'medium' | 'low';

export interface PhoneCountryLanguageInferenceResult {
  targetLang: string;
  countryCallingCode: string;
  phoneCountryCode: string;
  confidence: PhoneCountryLanguageConfidence;
  sourceField: string;
}

interface CallingCodeLanguageRule {
  countryCode: string;
  targetLang: string;
  ambiguous?: boolean;
}

const CALLING_CODE_LANGUAGE_RULES: Record<string, CallingCodeLanguageRule> = {
  '20': { countryCode: 'EG', targetLang: 'ar' },
  '27': { countryCode: 'ZA', targetLang: 'en' },
  '30': { countryCode: 'GR', targetLang: 'el' },
  '31': { countryCode: 'NL', targetLang: 'nl' },
  '32': { countryCode: 'BE', targetLang: 'nl' },
  '33': { countryCode: 'FR', targetLang: 'fr' },
  '34': { countryCode: 'ES', targetLang: 'es' },
  '36': { countryCode: 'HU', targetLang: 'hu' },
  '39': { countryCode: 'IT', targetLang: 'it' },
  '40': { countryCode: 'RO', targetLang: 'ro' },
  '41': { countryCode: 'CH', targetLang: 'de' },
  '44': { countryCode: 'GB', targetLang: 'en-GB' },
  '45': { countryCode: 'DK', targetLang: 'da' },
  '46': { countryCode: 'SE', targetLang: 'sv' },
  '47': { countryCode: 'NO', targetLang: 'no' },
  '48': { countryCode: 'PL', targetLang: 'pl' },
  '49': { countryCode: 'DE', targetLang: 'de' },
  '51': { countryCode: 'PE', targetLang: 'es' },
  '52': { countryCode: 'MX', targetLang: 'es' },
  '54': { countryCode: 'AR', targetLang: 'es' },
  '55': { countryCode: 'BR', targetLang: 'pt-BR' },
  '56': { countryCode: 'CL', targetLang: 'es' },
  '57': { countryCode: 'CO', targetLang: 'es' },
  '58': { countryCode: 'VE', targetLang: 'es' },
  '60': { countryCode: 'MY', targetLang: 'ms' },
  '61': { countryCode: 'AU', targetLang: 'en-AU' },
  '62': { countryCode: 'ID', targetLang: 'id' },
  '63': { countryCode: 'PH', targetLang: 'fil' },
  '64': { countryCode: 'NZ', targetLang: 'en-NZ' },
  '65': { countryCode: 'SG', targetLang: 'en' },
  '66': { countryCode: 'TH', targetLang: 'th' },
  '81': { countryCode: 'JP', targetLang: 'ja' },
  '82': { countryCode: 'KR', targetLang: 'ko' },
  '84': { countryCode: 'VN', targetLang: 'vi' },
  '86': { countryCode: 'CN', targetLang: 'zh-Hans-CN' },
  '90': { countryCode: 'TR', targetLang: 'tr' },
  '91': { countryCode: 'IN', targetLang: 'hi' },
  '92': { countryCode: 'PK', targetLang: 'ur' },
  '93': { countryCode: 'AF', targetLang: 'ps' },
  '94': { countryCode: 'LK', targetLang: 'si' },
  '95': { countryCode: 'MM', targetLang: 'my' },
  '98': { countryCode: 'IR', targetLang: 'fa' },
  '212': { countryCode: 'MA', targetLang: 'ar' },
  '213': { countryCode: 'DZ', targetLang: 'ar' },
  '216': { countryCode: 'TN', targetLang: 'ar' },
  '218': { countryCode: 'LY', targetLang: 'ar' },
  '233': { countryCode: 'GH', targetLang: 'en' },
  '234': { countryCode: 'NG', targetLang: 'en' },
  '249': { countryCode: 'SD', targetLang: 'ar' },
  '251': { countryCode: 'ET', targetLang: 'am' },
  '254': { countryCode: 'KE', targetLang: 'sw' },
  '255': { countryCode: 'TZ', targetLang: 'sw' },
  '256': { countryCode: 'UG', targetLang: 'en' },
  '351': { countryCode: 'PT', targetLang: 'pt' },
  '353': { countryCode: 'IE', targetLang: 'en' },
  '354': { countryCode: 'IS', targetLang: 'is' },
  '358': { countryCode: 'FI', targetLang: 'fi' },
  '420': { countryCode: 'CZ', targetLang: 'cs' },
  '421': { countryCode: 'SK', targetLang: 'sk' },
  '502': { countryCode: 'GT', targetLang: 'es' },
  '503': { countryCode: 'SV', targetLang: 'es' },
  '504': { countryCode: 'HN', targetLang: 'es' },
  '505': { countryCode: 'NI', targetLang: 'es' },
  '506': { countryCode: 'CR', targetLang: 'es' },
  '507': { countryCode: 'PA', targetLang: 'es' },
  '591': { countryCode: 'BO', targetLang: 'es' },
  '593': { countryCode: 'EC', targetLang: 'es' },
  '595': { countryCode: 'PY', targetLang: 'es' },
  '598': { countryCode: 'UY', targetLang: 'es' },
  '673': { countryCode: 'BN', targetLang: 'ms' },
  '852': { countryCode: 'HK', targetLang: 'zh-Hant-HK' },
  '853': { countryCode: 'MO', targetLang: 'zh-Hant-HK' },
  '855': { countryCode: 'KH', targetLang: 'km' },
  '856': { countryCode: 'LA', targetLang: 'lo' },
  '880': { countryCode: 'BD', targetLang: 'bn' },
  '886': { countryCode: 'TW', targetLang: 'zh-Hant-TW' },
  '960': { countryCode: 'MV', targetLang: 'dv' },
  '961': { countryCode: 'LB', targetLang: 'ar' },
  '962': { countryCode: 'JO', targetLang: 'ar' },
  '964': { countryCode: 'IQ', targetLang: 'ar' },
  '965': { countryCode: 'KW', targetLang: 'ar' },
  '966': { countryCode: 'SA', targetLang: 'ar' },
  '968': { countryCode: 'OM', targetLang: 'ar' },
  '971': { countryCode: 'AE', targetLang: 'ar' },
  '972': { countryCode: 'IL', targetLang: 'he' },
  '973': { countryCode: 'BH', targetLang: 'ar' },
  '974': { countryCode: 'QA', targetLang: 'ar' },
  '977': { countryCode: 'NP', targetLang: 'ne' },
  '1': { countryCode: 'NANP', targetLang: 'en-US', ambiguous: true },
  '7': { countryCode: 'RU-KZ', targetLang: 'ru', ambiguous: true }
};

const NANP_NON_US_LANGUAGE_RULES: Record<string, CallingCodeLanguageRule> = {
  // Canada
  '204': { countryCode: 'CA', targetLang: 'en-CA' },
  '226': { countryCode: 'CA', targetLang: 'en-CA' },
  '236': { countryCode: 'CA', targetLang: 'en-CA' },
  '249': { countryCode: 'CA', targetLang: 'en-CA' },
  '250': { countryCode: 'CA', targetLang: 'en-CA' },
  '263': { countryCode: 'CA', targetLang: 'en-CA' },
  '289': { countryCode: 'CA', targetLang: 'en-CA' },
  '306': { countryCode: 'CA', targetLang: 'en-CA' },
  '343': { countryCode: 'CA', targetLang: 'en-CA' },
  '354': { countryCode: 'CA', targetLang: 'fr-CA' },
  '365': { countryCode: 'CA', targetLang: 'en-CA' },
  '367': { countryCode: 'CA', targetLang: 'fr-CA' },
  '368': { countryCode: 'CA', targetLang: 'en-CA' },
  '382': { countryCode: 'CA', targetLang: 'en-CA' },
  '403': { countryCode: 'CA', targetLang: 'en-CA' },
  '416': { countryCode: 'CA', targetLang: 'en-CA' },
  '418': { countryCode: 'CA', targetLang: 'fr-CA' },
  '431': { countryCode: 'CA', targetLang: 'en-CA' },
  '437': { countryCode: 'CA', targetLang: 'en-CA' },
  '438': { countryCode: 'CA', targetLang: 'fr-CA' },
  '450': { countryCode: 'CA', targetLang: 'fr-CA' },
  '468': { countryCode: 'CA', targetLang: 'fr-CA' },
  '474': { countryCode: 'CA', targetLang: 'en-CA' },
  '506': { countryCode: 'CA', targetLang: 'en-CA' },
  '514': { countryCode: 'CA', targetLang: 'fr-CA' },
  '519': { countryCode: 'CA', targetLang: 'en-CA' },
  '548': { countryCode: 'CA', targetLang: 'en-CA' },
  '579': { countryCode: 'CA', targetLang: 'fr-CA' },
  '581': { countryCode: 'CA', targetLang: 'fr-CA' },
  '584': { countryCode: 'CA', targetLang: 'en-CA' },
  '587': { countryCode: 'CA', targetLang: 'en-CA' },
  '604': { countryCode: 'CA', targetLang: 'en-CA' },
  '613': { countryCode: 'CA', targetLang: 'en-CA' },
  '639': { countryCode: 'CA', targetLang: 'en-CA' },
  '647': { countryCode: 'CA', targetLang: 'en-CA' },
  '672': { countryCode: 'CA', targetLang: 'en-CA' },
  '683': { countryCode: 'CA', targetLang: 'en-CA' },
  '705': { countryCode: 'CA', targetLang: 'en-CA' },
  '709': { countryCode: 'CA', targetLang: 'en-CA' },
  '742': { countryCode: 'CA', targetLang: 'en-CA' },
  '753': { countryCode: 'CA', targetLang: 'en-CA' },
  '778': { countryCode: 'CA', targetLang: 'en-CA' },
  '780': { countryCode: 'CA', targetLang: 'en-CA' },
  '782': { countryCode: 'CA', targetLang: 'en-CA' },
  '807': { countryCode: 'CA', targetLang: 'en-CA' },
  '819': { countryCode: 'CA', targetLang: 'fr-CA' },
  '825': { countryCode: 'CA', targetLang: 'en-CA' },
  '867': { countryCode: 'CA', targetLang: 'en-CA' },
  '873': { countryCode: 'CA', targetLang: 'fr-CA' },
  '879': { countryCode: 'CA', targetLang: 'en-CA' },
  '902': { countryCode: 'CA', targetLang: 'en-CA' },
  '905': { countryCode: 'CA', targetLang: 'en-CA' },
  // Caribbean and NANP territories.
  '242': { countryCode: 'BS', targetLang: 'en' },
  '246': { countryCode: 'BB', targetLang: 'en' },
  '264': { countryCode: 'AI', targetLang: 'en' },
  '268': { countryCode: 'AG', targetLang: 'en' },
  '284': { countryCode: 'VG', targetLang: 'en' },
  '340': { countryCode: 'VI', targetLang: 'en-US' },
  '345': { countryCode: 'KY', targetLang: 'en' },
  '441': { countryCode: 'BM', targetLang: 'en' },
  '473': { countryCode: 'GD', targetLang: 'en' },
  '649': { countryCode: 'TC', targetLang: 'en' },
  '658': { countryCode: 'JM', targetLang: 'en' },
  '664': { countryCode: 'MS', targetLang: 'en' },
  '670': { countryCode: 'MP', targetLang: 'en' },
  '671': { countryCode: 'GU', targetLang: 'en-US' },
  '684': { countryCode: 'AS', targetLang: 'en-US' },
  '721': { countryCode: 'SX', targetLang: 'nl' },
  '758': { countryCode: 'LC', targetLang: 'en' },
  '767': { countryCode: 'DM', targetLang: 'en' },
  '784': { countryCode: 'VC', targetLang: 'en' },
  '787': { countryCode: 'PR', targetLang: 'es' },
  '809': { countryCode: 'DO', targetLang: 'es' },
  '829': { countryCode: 'DO', targetLang: 'es' },
  '849': { countryCode: 'DO', targetLang: 'es' },
  '868': { countryCode: 'TT', targetLang: 'en' },
  '869': { countryCode: 'KN', targetLang: 'en' },
  '876': { countryCode: 'JM', targetLang: 'en' },
  '939': { countryCode: 'PR', targetLang: 'es' }
};

const SORTED_CALLING_CODES = Object.keys(CALLING_CODE_LANGUAGE_RULES)
  .sort((left, right) => right.length - left.length);

function normalizeLanguageCode(value?: string | null): string | null {
  const normalized = `${value ?? ''}`.trim().replace(/_/g, '-').toLowerCase();
  if (!normalized) {
    return null;
  }
  if (normalized === 'zh-hans') {
    return 'zh-hans-cn';
  }
  return normalized;
}

function normalizePhoneText(value?: string | null) {
  return `${value ?? ''}`
    .trim()
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/[（]/g, '(')
    .replace(/[）]/g, ')');
}

function normalizePhoneCandidate(value: string, allowBareInternational: boolean) {
  const normalized = normalizePhoneText(value);
  if (!normalized) {
    return null;
  }
  const compact = normalized.replace(/[^\d+]/g, '');
  if (!compact) {
    return null;
  }
  const explicitInternational = compact.startsWith('+') || compact.startsWith('00');
  if (!explicitInternational && !allowBareInternational) {
    return null;
  }
  const digits = compact.startsWith('00')
    ? compact.slice(2).replace(/\D/g, '')
    : compact.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) {
    return null;
  }
  return {
    digits,
    explicitInternational
  };
}

function resolveCallingCodeLanguage(digits: string) {
  if (digits.startsWith('1')) {
    const nanp = resolveNanpLanguage(digits);
    if (nanp) {
      return nanp;
    }
  }
  for (const callingCode of SORTED_CALLING_CODES) {
    if (digits.startsWith(callingCode)) {
      const rule = CALLING_CODE_LANGUAGE_RULES[callingCode];
      if (!rule || rule.ambiguous) {
        return null;
      }
      const targetLang = normalizeLanguageCode(rule.targetLang);
      if (!targetLang) {
        return null;
      }
      return {
        targetLang,
        countryCallingCode: `+${callingCode}`,
        phoneCountryCode: rule.countryCode
      };
    }
  }
  return null;
}

function resolveNanpLanguage(digits: string) {
  if (!/^1[2-9]\d{9}$/.test(digits)) {
    return null;
  }
  const areaCode = digits.slice(1, 4);
  const rule = NANP_NON_US_LANGUAGE_RULES[areaCode] ?? {
    countryCode: 'US',
    targetLang: 'en-US'
  };
  const targetLang = normalizeLanguageCode(rule.targetLang);
  if (!targetLang) {
    return null;
  }
  return {
    targetLang,
    countryCallingCode: `+1 ${areaCode}`,
    phoneCountryCode: rule.countryCode
  };
}

function readProfileText(profileData: Record<string, unknown> | null | undefined, keys: string[]) {
  for (const key of keys) {
    const value = profileData && profileData[key];
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }
  return '';
}

export function inferTargetLanguageFromPhone(input: {
  platform?: string | null;
  profileData?: Record<string, unknown> | null;
  conversationId?: string | null;
  peerId?: string | null;
  title?: string | null;
}): PhoneCountryLanguageInferenceResult | null {
  const platform = `${input.platform ?? ''}`.trim().toLowerCase();
  const profilePhone = readProfileText(input.profileData, [
    'phone',
    'phoneNumber',
    'phone_number',
    'mobile',
    'mobilePhone',
    'whatsapp',
    'whatsappPhone'
  ]);
  const candidates: Array<{
    sourceField: string;
    value: string;
    allowBareInternational: boolean;
  }> = [];
  if (profilePhone) {
    candidates.push({
      sourceField: 'profile.phone',
      value: profilePhone,
      allowBareInternational: true
    });
  }
  if (input.peerId) {
    candidates.push({
      sourceField: 'request.peerId',
      value: input.peerId,
      allowBareInternational: platform === 'whatsapp'
    });
  }
  if (input.conversationId) {
    candidates.push({
      sourceField: 'request.conversationId',
      value: input.conversationId,
      allowBareInternational: platform === 'whatsapp'
    });
  }
  const titleValue = normalizePhoneText(input.title);
  if (/^(?:\+|00)[\d\s().-]{7,24}$/.test(titleValue)) {
    candidates.push({
      sourceField: 'request.title',
      value: titleValue,
      allowBareInternational: false
    });
  }

  for (const candidate of candidates) {
    const phone = normalizePhoneCandidate(candidate.value, candidate.allowBareInternational);
    if (!phone) {
      continue;
    }
    const resolved = resolveCallingCodeLanguage(phone.digits);
    if (!resolved) {
      continue;
    }
    return {
      ...resolved,
      confidence: 'high',
      sourceField: candidate.sourceField
    };
  }
  return null;
}
