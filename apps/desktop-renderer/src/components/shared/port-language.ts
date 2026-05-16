export type PortLanguageOption = {
  value: string;
  zh: string;
  en: string;
};

export type PortLanguageGroup = {
  id: string;
  zh: string;
  en: string;
  items: PortLanguageOption[];
};

export const PORT_LANGUAGE_GROUPS: PortLanguageGroup[] = [
  {
    id: 'asia',
    zh: '亚洲',
    en: 'Asia',
    items: [
      { value: 'zh-CN', zh: '简体中文', en: 'Simplified Chinese' },
      { value: 'zh-TW', zh: '繁體中文', en: 'Traditional Chinese' },
      { value: 'ja-JP', zh: '日语', en: 'Japanese' },
      { value: 'ko-KR', zh: '韩语', en: 'Korean' },
      { value: 'th-TH', zh: '泰语', en: 'Thai' },
      { value: 'vi-VN', zh: '越南语', en: 'Vietnamese' },
      { value: 'id-ID', zh: '印尼语', en: 'Indonesian' },
      { value: 'ms-MY', zh: '马来语', en: 'Malay' },
      { value: 'hi-IN', zh: '印地语', en: 'Hindi' },
      { value: 'bn-BD', zh: '孟加拉语', en: 'Bengali' },
      { value: 'ta-IN', zh: '泰米尔语', en: 'Tamil' },
      { value: 'te-IN', zh: '泰卢固语', en: 'Telugu' },
      { value: 'ur-PK', zh: '乌尔都语', en: 'Urdu' }
    ]
  },
  {
    id: 'europe',
    zh: '欧洲',
    en: 'Europe',
    items: [
      { value: 'en-GB', zh: '英语（英国）', en: 'English (UK)' },
      { value: 'fr-FR', zh: '法语', en: 'French' },
      { value: 'de-DE', zh: '德语', en: 'German' },
      { value: 'es-ES', zh: '西班牙语', en: 'Spanish' },
      { value: 'it-IT', zh: '意大利语', en: 'Italian' },
      { value: 'pt-PT', zh: '葡萄牙语（欧洲）', en: 'Portuguese (EU)' },
      { value: 'nl-NL', zh: '荷兰语', en: 'Dutch' },
      { value: 'pl-PL', zh: '波兰语', en: 'Polish' },
      { value: 'cs-CZ', zh: '捷克语', en: 'Czech' },
      { value: 'sv-SE', zh: '瑞典语', en: 'Swedish' },
      { value: 'fi-FI', zh: '芬兰语', en: 'Finnish' },
      { value: 'da-DK', zh: '丹麦语', en: 'Danish' },
      { value: 'no-NO', zh: '挪威语', en: 'Norwegian' },
      { value: 'el-GR', zh: '希腊语', en: 'Greek' },
      { value: 'uk-UA', zh: '乌克兰语', en: 'Ukrainian' },
      { value: 'ro-RO', zh: '罗马尼亚语', en: 'Romanian' },
      { value: 'hu-HU', zh: '匈牙利语', en: 'Hungarian' },
      { value: 'ru-RU', zh: '俄语', en: 'Russian' }
    ]
  },
  {
    id: 'americas',
    zh: '美洲',
    en: 'Americas',
    items: [
      { value: 'en-US', zh: '英语（美国）', en: 'English (US)' },
      { value: 'es-MX', zh: '西班牙语（拉美）', en: 'Spanish (LATAM)' },
      { value: 'pt-BR', zh: '葡萄牙语（巴西）', en: 'Portuguese (BR)' },
      { value: 'fr-CA', zh: '法语（加拿大）', en: 'French (Canada)' }
    ]
  },
  {
    id: 'middle-east',
    zh: '中东',
    en: 'Middle East',
    items: [
      { value: 'ar-SA', zh: '阿拉伯语', en: 'Arabic' },
      { value: 'he-IL', zh: '希伯来语', en: 'Hebrew' },
      { value: 'fa-IR', zh: '波斯语', en: 'Persian' },
      { value: 'tr-TR', zh: '土耳其语', en: 'Turkish' }
    ]
  },
  {
    id: 'africa',
    zh: '非洲',
    en: 'Africa',
    items: [
      { value: 'sw-KE', zh: '斯瓦希里语', en: 'Swahili' },
      { value: 'am-ET', zh: '阿姆哈拉语', en: 'Amharic' },
      { value: 'af-ZA', zh: '南非荷兰语', en: 'Afrikaans' },
      { value: 'zu-ZA', zh: '祖鲁语', en: 'Zulu' }
    ]
  },
  {
    id: 'oceania',
    zh: '大洋洲',
    en: 'Oceania',
    items: [
      { value: 'en-AU', zh: '英语（澳大利亚）', en: 'English (AU)' },
      { value: 'en-NZ', zh: '英语（新西兰）', en: 'English (NZ)' },
      { value: 'mi-NZ', zh: '毛利语', en: 'Maori' }
    ]
  }
];

export const PORT_LANGUAGE_OPTIONS = PORT_LANGUAGE_GROUPS.flatMap((group) => group.items);

const SUPPORTED_LABEL_LOCALES = [
  'zh-CN',
  'en-US',
  'zh-TW',
  'ja-JP',
  'ko-KR',
  'th-TH',
  'vi-VN',
  'id-ID',
  'es-ES',
  'pt-BR'
] as const;

type SupportedLabelLocale = (typeof SUPPORTED_LABEL_LOCALES)[number];

const SUPPORTED_LABEL_LOCALE_SET = new Set<string>(SUPPORTED_LABEL_LOCALES);

const PORT_LANGUAGE_UNSET_LABELS: Record<SupportedLabelLocale, string> = {
  'zh-CN': '未设置',
  'en-US': 'Not set',
  'zh-TW': '未設定',
  'ja-JP': '未設定',
  'ko-KR': '설정 안 됨',
  'th-TH': 'ยังไม่ได้ตั้งค่า',
  'vi-VN': 'Chưa đặt',
  'id-ID': 'Belum diatur',
  'es-ES': 'Sin configurar',
  'pt-BR': 'Não definido'
};

const PORT_LANGUAGE_GROUP_LABELS: Record<string, Record<SupportedLabelLocale, string>> = {
  asia: {
    'zh-CN': '亚洲',
    'en-US': 'Asia',
    'zh-TW': '亞洲',
    'ja-JP': 'アジア',
    'ko-KR': '아시아',
    'th-TH': 'เอเชีย',
    'vi-VN': 'Châu Á',
    'id-ID': 'Asia',
    'es-ES': 'Asia',
    'pt-BR': 'Ásia'
  },
  europe: {
    'zh-CN': '欧洲',
    'en-US': 'Europe',
    'zh-TW': '歐洲',
    'ja-JP': 'ヨーロッパ',
    'ko-KR': '유럽',
    'th-TH': 'ยุโรป',
    'vi-VN': 'Châu Âu',
    'id-ID': 'Eropa',
    'es-ES': 'Europa',
    'pt-BR': 'Europa'
  },
  americas: {
    'zh-CN': '美洲',
    'en-US': 'Americas',
    'zh-TW': '美洲',
    'ja-JP': 'アメリカ',
    'ko-KR': '아메리카',
    'th-TH': 'อเมริกา',
    'vi-VN': 'Châu Mỹ',
    'id-ID': 'Amerika',
    'es-ES': 'Américas',
    'pt-BR': 'Américas'
  },
  'middle-east': {
    'zh-CN': '中东',
    'en-US': 'Middle East',
    'zh-TW': '中東',
    'ja-JP': '中東',
    'ko-KR': '중동',
    'th-TH': 'ตะวันออกกลาง',
    'vi-VN': 'Trung Đông',
    'id-ID': 'Timur Tengah',
    'es-ES': 'Oriente Medio',
    'pt-BR': 'Oriente Médio'
  },
  africa: {
    'zh-CN': '非洲',
    'en-US': 'Africa',
    'zh-TW': '非洲',
    'ja-JP': 'アフリカ',
    'ko-KR': '아프리카',
    'th-TH': 'แอฟริกา',
    'vi-VN': 'Châu Phi',
    'id-ID': 'Afrika',
    'es-ES': 'África',
    'pt-BR': 'África'
  },
  oceania: {
    'zh-CN': '大洋洲',
    'en-US': 'Oceania',
    'zh-TW': '大洋洲',
    'ja-JP': 'オセアニア',
    'ko-KR': '오세아니아',
    'th-TH': 'โอเชียเนีย',
    'vi-VN': 'Châu Đại Dương',
    'id-ID': 'Oseania',
    'es-ES': 'Oceanía',
    'pt-BR': 'Oceania'
  }
};

function normalizeLabelLocale(locale: string): SupportedLabelLocale {
  return SUPPORTED_LABEL_LOCALE_SET.has(locale) ? (locale as SupportedLabelLocale) : 'en-US';
}

function countryCodeToFlagEmoji(countryCode: string) {
  return countryCode
    .toUpperCase()
    .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
}

export function resolvePortLanguageFlag(value: string) {
  if (!value) {
    return '';
  }

  if (value === 'zh-CN' || value === 'zh-TW') {
    return countryCodeToFlagEmoji('CN');
  }

  const [, region] = value.split('-');
  if (!region || region.length !== 2) {
    return '';
  }

  return countryCodeToFlagEmoji(region);
}

export function resolvePortLanguageGroupLabel(locale: string, group: Pick<PortLanguageGroup, 'id' | 'zh' | 'en'>) {
  const normalizedLocale = normalizeLabelLocale(locale);

  if (normalizedLocale === 'zh-CN') {
    return group.zh;
  }

  if (normalizedLocale === 'en-US') {
    return group.en;
  }

  return PORT_LANGUAGE_GROUP_LABELS[group.id]?.[normalizedLocale] ?? group.en;
}

export function resolvePortLanguageLabel(locale: string, value: string) {
  const normalizedLocale = normalizeLabelLocale(locale);

  if (!value) {
    return PORT_LANGUAGE_UNSET_LABELS[normalizedLocale];
  }

  const option = PORT_LANGUAGE_OPTIONS.find((item) => item.value === value);
  if (!option) {
    return value;
  }

  if (normalizedLocale === 'zh-CN') {
    return option.zh;
  }

  if (normalizedLocale === 'en-US') {
    return option.en;
  }

  try {
    return new Intl.DisplayNames([normalizedLocale], { type: 'language' }).of(option.value) ?? option.en;
  } catch {
    return option.en;
  }
}
