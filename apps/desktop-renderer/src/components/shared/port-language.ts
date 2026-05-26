export type PortLanguageOption = {
  value: string;
  zh: string;
  en: string;
  aliases?: string[];
  flagCountry?: string;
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
      { value: 'ur-PK', zh: '乌尔都语', en: 'Urdu' },
      { value: 'ace', zh: '亚齐语', en: 'Acehnese' },
      { value: 'hy', zh: '亚美尼亚语', en: 'Armenian' },
      { value: 'as', zh: '阿萨姆语', en: 'Assamese' },
      { value: 'awa', zh: '阿瓦德语', en: 'Awadhi' },
      { value: 'az', zh: '阿塞拜疆语', en: 'Azerbaijani' },
      { value: 'ban', zh: '巴厘语', en: 'Balinese' },
      { value: 'btx', zh: '巴塔克卡罗语', en: 'Batak Karo' },
      { value: 'bts', zh: '巴塔克西马伦贡语', en: 'Batak Simalungun' },
      { value: 'bbc', zh: '巴塔克托巴语', en: 'Batak Toba' },
      { value: 'bew', zh: '贝塔维语', en: 'Betawi' },
      { value: 'bho', zh: '博杰普尔语', en: 'Bhojpuri' },
      { value: 'bik', zh: '比科尔语', en: 'Bikol' },
      { value: 'bua', zh: '布里亚特语', en: 'Buryat' },
      { value: 'yue', zh: '粤语', en: 'Cantonese' },
      { value: 'ceb', zh: '宿务语', en: 'Cebuano' },
      { value: 'dv', zh: '迪维希语', en: 'Divehi' },
      { value: 'doi', zh: '多格拉语', en: 'Dogri' },
      { value: 'dz', zh: '宗卡语', en: 'Dzongkha' },
      { value: 'fil', zh: '菲律宾语（他加禄语）', en: 'Filipino (Tagalog)' },
      { value: 'ka', zh: '格鲁吉亚语', en: 'Georgian' },
      { value: 'gu', zh: '古吉拉特语', en: 'Gujarati' },
      { value: 'cnh', zh: '哈卡钦语', en: 'Hakha Chin' },
      { value: 'hil', zh: '希利盖农语', en: 'Hiligaynon' },
      { value: 'hmn', zh: '苗语', en: 'Hmong' },
      { value: 'ilo', zh: '伊洛卡诺语', en: 'Iloko' },
      { value: 'jw', zh: '爪哇语', en: 'Javanese' },
      { value: 'kn', zh: '卡纳达语', en: 'Kannada' },
      { value: 'pam', zh: '卡潘潘甘语', en: 'Kapampangan' },
      { value: 'kk', zh: '哈萨克语', en: 'Kazakh' },
      { value: 'km', zh: '高棉语', en: 'Khmer' },
      { value: 'gom', zh: '孔卡尼语', en: 'Konkani' },
      { value: 'ky', zh: '吉尔吉斯语', en: 'Kyrgyz' },
      { value: 'lo', zh: '老挝语', en: 'Lao' },
      { value: 'mai', zh: '迈蒂利语', en: 'Maithili' },
      { value: 'mak', zh: '望加锡语', en: 'Makassar' },
      { value: 'ms-Arab', zh: '马来语（爪夷文）', en: 'Malay (Jawi)' },
      { value: 'ml', zh: '马拉雅拉姆语', en: 'Malayalam' },
      { value: 'mr', zh: '马拉地语', en: 'Marathi' },
      { value: 'mni-Mtei', zh: '曼尼普尔语（梅泰语）', en: 'Meiteilon (Manipuri)' },
      { value: 'min', zh: '米南语', en: 'Minang' },
      { value: 'lus', zh: '米佐语', en: 'Mizo' },
      { value: 'mn', zh: '蒙古语', en: 'Mongolian' },
      { value: 'my', zh: '缅甸语', en: 'Myanmar (Burmese)' },
      { value: 'new', zh: '尼瓦尔语', en: 'Nepalbhasa (Newari)' },
      { value: 'ne', zh: '尼泊尔语', en: 'Nepali' },
      { value: 'or', zh: '奥里亚语', en: 'Odia (Oriya)' },
      { value: 'pag', zh: '邦阿西楠语', en: 'Pangasinan' },
      { value: 'ps', zh: '普什图语', en: 'Pashto' },
      { value: 'pa', zh: '旁遮普语', en: 'Punjabi' },
      { value: 'pa-Arab', zh: '旁遮普语（沙穆基文）', en: 'Punjabi (Shahmukhi)' },
      { value: 'sa', zh: '梵语', en: 'Sanskrit' },
      { value: 'shn', zh: '掸语', en: 'Shan' },
      { value: 'sd', zh: '信德语', en: 'Sindhi' },
      { value: 'si', zh: '僧伽罗语', en: 'Sinhala (Sinhalese)' },
      { value: 'su', zh: '巽他语', en: 'Sundanese' },
      { value: 'tg', zh: '塔吉克语', en: 'Tajik' },
      { value: 'tet', zh: '德顿语', en: 'Tetum' },
      { value: 'tk', zh: '土库曼语', en: 'Turkmen' },
      { value: 'ug', zh: '维吾尔语', en: 'Uyghur' },
      { value: 'uz', zh: '乌兹别克语', en: 'Uzbek' }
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
      { value: 'ru-RU', zh: '俄语', en: 'Russian' },
      { value: 'ab', zh: '阿布哈兹语', en: 'Abkhaz' },
      { value: 'sq', zh: '阿尔巴尼亚语', en: 'Albanian' },
      { value: 'ba', zh: '巴什基尔语', en: 'Bashkir' },
      { value: 'eu', zh: '巴斯克语', en: 'Basque' },
      { value: 'be', zh: '白俄罗斯语', en: 'Belarusian' },
      { value: 'bs', zh: '波斯尼亚语', en: 'Bosnian' },
      { value: 'br', zh: '布列塔尼语', en: 'Breton' },
      { value: 'bg', zh: '保加利亚语', en: 'Bulgarian' },
      { value: 'ca', zh: '加泰罗尼亚语', en: 'Catalan' },
      { value: 'cv', zh: '楚瓦什语', en: 'Chuvash' },
      { value: 'co', zh: '科西嘉语', en: 'Corsican' },
      { value: 'crh', zh: '克里米亚鞑靼语', en: 'Crimean Tatar' },
      { value: 'hr', zh: '克罗地亚语', en: 'Croatian' },
      { value: 'eo', zh: '世界语', en: 'Esperanto' },
      { value: 'et', zh: '爱沙尼亚语', en: 'Estonian' },
      { value: 'fy', zh: '弗里西语', en: 'Frisian' },
      { value: 'gl', zh: '加利西亚语', en: 'Galician' },
      { value: 'ga', zh: '爱尔兰语', en: 'Irish' },
      { value: 'is', zh: '冰岛语', en: 'Icelandic' },
      { value: 'ltg', zh: '拉特加莱语', en: 'Latgalian' },
      { value: 'la', zh: '拉丁语', en: 'Latin' },
      { value: 'lv', zh: '拉脱维亚语', en: 'Latvian' },
      { value: 'lij', zh: '利古里亚语', en: 'Ligurian' },
      { value: 'li', zh: '林堡语', en: 'Limburgan' },
      { value: 'lt', zh: '立陶宛语', en: 'Lithuanian' },
      { value: 'lmo', zh: '伦巴第语', en: 'Lombard' },
      { value: 'lb', zh: '卢森堡语', en: 'Luxembourgish' },
      { value: 'mk', zh: '马其顿语', en: 'Macedonian' },
      { value: 'mt', zh: '马耳他语', en: 'Maltese' },
      { value: 'chm', zh: '草原马里语', en: 'Meadow Mari' },
      { value: 'oc', zh: '奥克语', en: 'Occitan' },
      { value: 'rom', zh: '罗姆语', en: 'Romani' },
      { value: 'gd', zh: '苏格兰盖尔语', en: 'Scots Gaelic' },
      { value: 'sr', zh: '塞尔维亚语', en: 'Serbian' },
      { value: 'scn', zh: '西西里语', en: 'Sicilian' },
      { value: 'szl', zh: '西里西亚语', en: 'Silesian' },
      { value: 'sk', zh: '斯洛伐克语', en: 'Slovak' },
      { value: 'sl', zh: '斯洛文尼亚语', en: 'Slovenian' },
      { value: 'tt', zh: '鞑靼语', en: 'Tatar' },
      { value: 'cy', zh: '威尔士语', en: 'Welsh' },
      { value: 'yi', zh: '意第绪语', en: 'Yiddish' }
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
      { value: 'fr-CA', zh: '法语（加拿大）', en: 'French (Canada)' },
      { value: 'ay', zh: '艾马拉语', en: 'Aymara' },
      { value: 'gn', zh: '瓜拉尼语', en: 'Guarani' },
      { value: 'ht', zh: '海地克里奥尔语', en: 'Haitian Creole' },
      { value: 'hrx', zh: '洪斯吕克语', en: 'Hunsrik' },
      { value: 'pap', zh: '帕皮阿门托语', en: 'Papiamento' },
      { value: 'qu', zh: '克丘亚语', en: 'Quechua' },
      { value: 'yua', zh: '尤卡坦玛雅语', en: 'Yucatec Maya' }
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
      { value: 'tr-TR', zh: '土耳其语', en: 'Turkish' },
      { value: 'ku', zh: '库尔德语（库尔曼吉）', en: 'Kurdish (Kurmanji)' },
      { value: 'ckb', zh: '库尔德语（索拉尼）', en: 'Kurdish (Sorani)' }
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
      { value: 'zu-ZA', zh: '祖鲁语', en: 'Zulu' },
      { value: 'ach', zh: '阿乔利语', en: 'Acholi' },
      { value: 'alz', zh: '阿卢尔语', en: 'Alur' },
      { value: 'bm', zh: '班巴拉语', en: 'Bambara' },
      { value: 'bem', zh: '本巴语', en: 'Bemba' },
      { value: 'ny', zh: '齐切瓦语（尼扬贾语）', en: 'Chichewa (Nyanja)' },
      { value: 'din', zh: '丁卡语', en: 'Dinka' },
      { value: 'dov', zh: '多姆贝语', en: 'Dombe' },
      { value: 'ee', zh: '埃维语', en: 'Ewe' },
      { value: 'ff', zh: '富拉语', en: 'Fulfulde' },
      { value: 'gaa', zh: '加语', en: 'Ga' },
      { value: 'lg', zh: '卢干达语', en: 'Ganda (Luganda)' },
      { value: 'ha', zh: '豪萨语', en: 'Hausa' },
      { value: 'ig', zh: '伊博语', en: 'Igbo' },
      { value: 'cgg', zh: '奇加语', en: 'Kiga' },
      { value: 'rw', zh: '卢旺达语', en: 'Kinyarwanda' },
      { value: 'ktu', zh: '基图巴语', en: 'Kituba' },
      { value: 'kri', zh: '克里奥语', en: 'Krio' },
      { value: 'ln', zh: '林加拉语', en: 'Lingala' },
      { value: 'luo', zh: '卢奥语', en: 'Luo' },
      { value: 'mg', zh: '马达加斯加语', en: 'Malagasy' },
      { value: 'nr', zh: '南恩德贝莱语', en: 'Ndebele (South)' },
      { value: 'nso', zh: '北索托语（塞佩迪语）', en: 'Northern Sotho (Sepedi)' },
      { value: 'nus', zh: '努尔语', en: 'Nuer' },
      { value: 'om', zh: '奥罗莫语', en: 'Oromo' },
      { value: 'rn', zh: '基隆迪语', en: 'Rundi' },
      { value: 'sg', zh: '桑戈语', en: 'Sango' },
      { value: 'st', zh: '塞索托语', en: 'Sesotho' },
      { value: 'crs', zh: '塞舌尔克里奥尔语', en: 'Seychellois Creole' },
      { value: 'sn', zh: '绍纳语', en: 'Shona' },
      { value: 'so', zh: '索马里语', en: 'Somali' },
      { value: 'ss', zh: '斯瓦蒂语', en: 'Swati' },
      { value: 'ti', zh: '提格里尼亚语', en: 'Tigrinya' },
      { value: 'ts', zh: '聪加语', en: 'Tsonga' },
      { value: 'tn', zh: '茨瓦纳语', en: 'Tswana' },
      { value: 'ak', zh: '契维语（阿坎语）', en: 'Twi (Akan)' },
      { value: 'xh', zh: '科萨语', en: 'Xhosa' },
      { value: 'yo', zh: '约鲁巴语', en: 'Yoruba' }
    ]
  },
  {
    id: 'oceania',
    zh: '大洋洲',
    en: 'Oceania',
    items: [
      { value: 'en-AU', zh: '英语（澳大利亚）', en: 'English (AU)' },
      { value: 'en-NZ', zh: '英语（新西兰）', en: 'English (NZ)' },
      { value: 'mi-NZ', zh: '毛利语', en: 'Maori' },
      { value: 'fj', zh: '斐济语', en: 'Fijian' },
      { value: 'haw', zh: '夏威夷语', en: 'Hawaiian' },
      { value: 'sm', zh: '萨摩亚语', en: 'Samoan' }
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
  'my',
  'es-ES',
  'pt-BR'
] as const;

type SupportedLabelLocale = (typeof SUPPORTED_LABEL_LOCALES)[number];

const SUPPORTED_LABEL_LOCALE_SET = new Set<string>(SUPPORTED_LABEL_LOCALES);

const PORT_LANGUAGE_VALUE_ALIASES: Record<string, string> = {
  zh: 'zh-CN',
  'zh-cn': 'zh-CN',
  'zh-hans': 'zh-CN',
  'zh-hans-cn': 'zh-CN',
  'zh-hant': 'zh-TW',
  'zh-hant-tw': 'zh-TW',
  'zh-tw': 'zh-TW',
  en: 'en-US',
  fr: 'fr-FR',
  de: 'de-DE',
  es: 'es-ES',
  it: 'it-IT',
  pt: 'pt-PT',
  ru: 'ru-RU',
  ja: 'ja-JP',
  ko: 'ko-KR',
  vi: 'vi-VN',
  th: 'th-TH',
  id: 'id-ID',
  ms: 'ms-MY',
  hi: 'hi-IN',
  bn: 'bn-BD',
  ta: 'ta-IN',
  te: 'te-IN',
  ur: 'ur-PK',
  ar: 'ar-SA',
  he: 'he-IL',
  iw: 'he-IL',
  fa: 'fa-IR',
  tr: 'tr-TR',
  sw: 'sw-KE',
  am: 'am-ET',
  af: 'af-ZA',
  zu: 'zu-ZA',
  mi: 'mi-NZ',
  no: 'no-NO',
  tl: 'fil',
  jv: 'jw'
};

const PORT_LANGUAGE_FLAG_COUNTRIES: Record<string, string> = {
  ab: 'GE',
  ace: 'ID',
  ach: 'UG',
  af: 'ZA',
  alz: 'UG',
  am: 'ET',
  ar: 'SA',
  as: 'IN',
  awa: 'IN',
  ay: 'BO',
  ba: 'RU',
  ban: 'ID',
  bbc: 'ID',
  bem: 'ZM',
  bew: 'ID',
  bho: 'IN',
  bik: 'PH',
  bm: 'ML',
  bn: 'BD',
  br: 'FR',
  btx: 'ID',
  bts: 'ID',
  bua: 'RU',
  ceb: 'PH',
  cgg: 'UG',
  chm: 'RU',
  ckb: 'IQ',
  cnh: 'MM',
  crh: 'UA',
  crs: 'SC',
  cv: 'RU',
  cy: 'GB',
  din: 'SS',
  doi: 'IN',
  dov: 'ZW',
  dv: 'MV',
  dz: 'BT',
  ee: 'GH',
  en: 'US',
  eo: 'UN',
  eu: 'ES',
  fa: 'IR',
  ff: 'SN',
  fil: 'PH',
  fj: 'FJ',
  fy: 'NL',
  gaa: 'GH',
  gd: 'GB',
  gl: 'ES',
  gn: 'PY',
  gom: 'IN',
  gu: 'IN',
  ha: 'NG',
  haw: 'US',
  he: 'IL',
  hi: 'IN',
  hil: 'PH',
  hmn: 'CN',
  hrx: 'BR',
  ht: 'HT',
  hy: 'AM',
  ig: 'NG',
  ilo: 'PH',
  iw: 'IL',
  jw: 'ID',
  ka: 'GE',
  kk: 'KZ',
  km: 'KH',
  kn: 'IN',
  kri: 'SL',
  ktu: 'CD',
  ku: 'TR',
  ky: 'KG',
  la: 'VA',
  lb: 'LU',
  lg: 'UG',
  li: 'NL',
  lij: 'IT',
  lmo: 'IT',
  ln: 'CD',
  lo: 'LA',
  ltg: 'LV',
  luo: 'KE',
  lus: 'IN',
  mai: 'IN',
  mak: 'ID',
  mg: 'MG',
  mi: 'NZ',
  min: 'ID',
  'mni-mtei': 'IN',
  mr: 'IN',
  'ms-arab': 'MY',
  my: 'MM',
  ne: 'NP',
  new: 'NP',
  nr: 'ZA',
  nso: 'ZA',
  nus: 'SS',
  ny: 'MW',
  oc: 'FR',
  om: 'ET',
  or: 'IN',
  pa: 'IN',
  'pa-arab': 'PK',
  pag: 'PH',
  pam: 'PH',
  pap: 'CW',
  ps: 'AF',
  qu: 'PE',
  rn: 'BI',
  rom: 'RO',
  sa: 'IN',
  scn: 'IT',
  sd: 'PK',
  sg: 'CF',
  shn: 'MM',
  si: 'LK',
  sm: 'WS',
  sn: 'ZW',
  so: 'SO',
  sq: 'AL',
  sr: 'RS',
  ss: 'SZ',
  st: 'LS',
  su: 'ID',
  sw: 'KE',
  tg: 'TJ',
  ti: 'ER',
  tk: 'TM',
  tl: 'PH',
  tn: 'BW',
  ts: 'ZA',
  tt: 'RU',
  ug: 'CN',
  uz: 'UZ',
  xh: 'ZA',
  yi: 'IL',
  yo: 'NG',
  yua: 'MX',
  yue: 'HK',
  zu: 'ZA'
};

const PORT_LANGUAGE_UNSET_LABELS: Record<SupportedLabelLocale, string> = {
  'zh-CN': '未设置',
  'en-US': 'Not set',
  'zh-TW': '未設定',
  'ja-JP': '未設定',
  'ko-KR': '설정 안 됨',
  'th-TH': 'ยังไม่ได้ตั้งค่า',
  'vi-VN': 'Chưa đặt',
  'id-ID': 'Belum diatur',
    'my': 'မသတ်မှတ်ထားပါဘူး။',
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
        'my': 'အာရှ',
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
        'my': 'ဥရောပ',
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
        'my': 'အမေရိက',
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
        'my': 'အရှေ့အလယ်ပိုင်းဒေသ',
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
        'my': 'အာဖရိက',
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
        'my': 'Oceania',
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

function normalizeLanguageLookupValue(value: string) {
  return value.trim().replace(/_/g, '-').toLowerCase();
}

function resolveLanguageAlias(value: string) {
  const normalized = normalizeLanguageLookupValue(value);
  return PORT_LANGUAGE_VALUE_ALIASES[normalized] ?? value;
}

function findPortLanguageOption(value: string) {
  const normalized = normalizeLanguageLookupValue(value);
  if (!normalized) {
    return null;
  }

  const aliased = normalizeLanguageLookupValue(resolveLanguageAlias(normalized));
  return PORT_LANGUAGE_OPTIONS.find((item) => {
    if (normalizeLanguageLookupValue(item.value) === normalized || normalizeLanguageLookupValue(item.value) === aliased) {
      return true;
    }
    return (item.aliases ?? []).some((alias) => normalizeLanguageLookupValue(alias) === normalized);
  }) ?? null;
}

export function resolvePortLanguageFlag(value: string) {
  if (!value) {
    return '';
  }

  const normalized = normalizeLanguageLookupValue(value);
  if (
    normalized === 'zh-cn' ||
    normalized === 'zh-tw' ||
    normalized === 'zh' ||
    normalized.startsWith('zh-hans') ||
    normalized.startsWith('zh-hant')
  ) {
    return countryCodeToFlagEmoji('CN');
  }

  const option = findPortLanguageOption(value);
  const mappedCountry =
    option?.flagCountry ??
    PORT_LANGUAGE_FLAG_COUNTRIES[normalized] ??
    PORT_LANGUAGE_FLAG_COUNTRIES[normalizeLanguageLookupValue(resolveLanguageAlias(value))];
  if (mappedCountry) {
    return countryCodeToFlagEmoji(mappedCountry);
  }

  const [, region] = value.trim().replace(/_/g, '-').split('-');
  return region && region.length === 2 ? countryCodeToFlagEmoji(region) : '';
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

  const option = findPortLanguageOption(value);

  if (option && normalizedLocale === 'zh-CN') {
    return option.zh;
  }

  if (option && normalizedLocale === 'en-US') {
    return option.en;
  }

  const displayNames = new Intl.DisplayNames([normalizedLocale], { type: 'language' });
  const displayCodes = Array.from(new Set([value, resolveLanguageAlias(value)]));
  for (const displayCode of displayCodes) {
    try {
      const displayName = displayNames.of(displayCode);
      const languageCode = normalizeLanguageLookupValue(displayCode).split('-')[0] ?? '';
      const normalizedDisplayName = normalizeLanguageLookupValue(displayName ?? '');
      if (
        displayName &&
        normalizedDisplayName !== normalizeLanguageLookupValue(value) &&
        normalizedDisplayName !== languageCode &&
        !normalizedDisplayName.startsWith(`${languageCode}(`) &&
        !normalizedDisplayName.startsWith(`${languageCode}（`)
      ) {
        return displayName;
      }
    } catch {
      // Try the next candidate.
    }
  }

  return option?.en ?? value;
}
