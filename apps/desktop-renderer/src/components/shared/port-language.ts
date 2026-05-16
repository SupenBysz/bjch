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

export function resolvePortLanguageLabel(locale: string, value: string) {
  if (!value) {
    return locale === 'zh-CN' || locale === 'zh-TW' ? '未设置' : 'Not set';
  }

  const option = PORT_LANGUAGE_OPTIONS.find((item) => item.value === value);
  return option ? option[locale === 'zh-CN' || locale === 'zh-TW' ? 'zh' : 'en'] : value;
}
