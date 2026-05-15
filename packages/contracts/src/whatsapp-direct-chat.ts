export type WhatsAppDirectChatNormalizeFailureReason =
  | 'empty_input'
  | 'invalid_phone'
  | 'missing_country_code';

export type WhatsAppDirectChatNormalizeResult =
  | {
      ok: true;
      phone: string;
    }
  | {
      ok: false;
      reason: WhatsAppDirectChatNormalizeFailureReason;
    };


const WHATSAPP_DIRECT_CHAT_KNOWN_MULTI_DIGIT_CALLING_CODES = new Set([
  '20',
  '27',
  '30',
  '31',
  '32',
  '33',
  '34',
  '36',
  '39',
  '40',
  '41',
  '43',
  '44',
  '45',
  '46',
  '47',
  '48',
  '49',
  '52',
  '55',
  '60',
  '61',
  '62',
  '63',
  '64',
  '65',
  '66',
  '81',
  '82',
  '84',
  '86',
  '90',
  '91',
  '92',
  '93',
  '94',
  '95',
  '98',
  '212',
  '213',
  '216',
  '218',
  '220',
  '221',
  '222',
  '223',
  '224',
  '225',
  '226',
  '227',
  '228',
  '229',
  '230',
  '231',
  '232',
  '233',
  '234',
  '235',
  '236',
  '237',
  '238',
  '239',
  '240',
  '241',
  '242',
  '243',
  '244',
  '245',
  '248',
  '249',
  '250',
  '251',
  '252',
  '253',
  '254',
  '255',
  '256',
  '257',
  '258',
  '260',
  '261',
  '262',
  '263',
  '264',
  '265',
  '266',
  '267',
  '268',
  '269',
  '350',
  '351',
  '352',
  '353',
  '354',
  '355',
  '356',
  '357',
  '358',
  '359',
  '370',
  '371',
  '372',
  '373',
  '374',
  '375',
  '376',
  '377',
  '378',
  '380',
  '381',
  '382',
  '383',
  '385',
  '386',
  '387',
  '389',
  '420',
  '421',
  '423',
  '500',
  '501',
  '502',
  '503',
  '504',
  '505',
  '506',
  '507',
  '508',
  '509',
  '590',
  '591',
  '592',
  '593',
  '594',
  '595',
  '596',
  '597',
  '598',
  '599',
  '670',
  '672',
  '673',
  '674',
  '675',
  '676',
  '677',
  '678',
  '679',
  '680',
  '681',
  '682',
  '683',
  '685',
  '686',
  '687',
  '688',
  '689',
  '690',
  '691',
  '692',
  '850',
  '852',
  '853',
  '855',
  '856',
  '880',
  '886',
  '960',
  '961',
  '962',
  '963',
  '964',
  '965',
  '966',
  '967',
  '968',
  '970',
  '971',
  '972',
  '973',
  '974',
  '975',
  '976',
  '977',
  '992',
  '993',
  '994',
  '995',
  '996',
  '998'
]);

function startsWithKnownMultiDigitCallingCode(value: string) {
  for (let length = 4; length >= 2; length -= 1) {
    const prefix = value.slice(0, length);
    if (WHATSAPP_DIRECT_CHAT_KNOWN_MULTI_DIGIT_CALLING_CODES.has(prefix)) {
      return true;
    }
  }
  return false;
}

function normalizeCountryCallingCode(value?: string | null) {
  const digits = `${value ?? ''}`.replace(/\D/g, '');
  if (!digits || digits.length > 4) {
    return null;
  }
  return digits.replace(/^0+/, '') || null;
}

export function sanitizeWhatsAppDirectChatPhoneInput(value?: string | null) {
  return `${value ?? ''}`.replace(/\D/g, '');
}

function normalizeRawPhoneInput(value: string) {
  return sanitizeWhatsAppDirectChatPhoneInput(value);
}

export function isValidWhatsAppDirectChatPhone(phone: string) {
  return /^\d{6,15}$/.test(phone) && !/^0+$/.test(phone);
}

export function normalizeWhatsAppPhoneInput(input: {
  phoneInput?: string | null;
  defaultCountryCode?: string | null;
}): WhatsAppDirectChatNormalizeResult {
  const compact = normalizeRawPhoneInput(`${input.phoneInput ?? ''}`);
  if (!compact) {
    return `${input.phoneInput ?? ''}`.trim() ? { ok: false, reason: 'invalid_phone' } : { ok: false, reason: 'empty_input' };
  }

  let phoneDigits = '';
  if (compact.startsWith('00')) {
    phoneDigits = compact.slice(2);
  } else {
    const defaultCountryCode = normalizeCountryCallingCode(input.defaultCountryCode);
    if (!defaultCountryCode) {
      phoneDigits = compact;
    } else {
      phoneDigits = compact.startsWith(defaultCountryCode) || startsWithKnownMultiDigitCallingCode(compact)
        ? compact
        : `${defaultCountryCode}${compact.replace(/^0+/, '')}`;
    }
  }

  if (!isValidWhatsAppDirectChatPhone(phoneDigits)) {
    return { ok: false, reason: 'invalid_phone' };
  }

  return { ok: true, phone: phoneDigits };
}

export function buildWhatsAppDirectChatUrl(phone: string) {
  const encodedPhone = encodeURIComponent(phone);
  return `https://web.whatsapp.com/send?phone=${encodedPhone}`;
}
