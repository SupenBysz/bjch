export type PlatformIconStatus = 'ready' | 'pending';

export type PlatformIconAsset = {
  id: string;
  label: string;
  file?: string;
  brandHex?: string;
  source: string;
  status: PlatformIconStatus;
  notes?: string;
};

export const PLATFORM_ICON_ASSETS: PlatformIconAsset[] = [
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    file: 'whatsapp.svg',
    brandHex: '#25D366',
    source: 'simple-icons/whatsapp',
    status: 'ready',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    file: 'facebook.svg',
    brandHex: '#0866FF',
    source: 'simple-icons/facebook',
    status: 'ready',
  },
  {
    id: 'messenger',
    label: 'Messenger',
    file: 'messenger.svg',
    brandHex: '#0866FF',
    source: 'simple-icons/messenger',
    status: 'ready',
  },
  {
    id: 'telegram',
    label: 'Telegram',
    file: 'telegram.svg',
    brandHex: '#26A5E4',
    source: 'simple-icons/telegram',
    status: 'ready',
  },
  {
    id: 'telegram-cn',
    label: '电报中文版',
    file: 'telegram-cn.svg',
    brandHex: '#26A5E4',
    source: 'simple-icons/telegram',
    status: 'ready',
    notes: '临时与 Telegram 共用品牌稿。',
  },
  {
    id: 'line',
    label: 'LINE',
    file: 'line.svg',
    brandHex: '#00C300',
    source: 'simple-icons/line',
    status: 'ready',
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    file: 'tiktok.svg',
    brandHex: '#000000',
    source: 'simple-icons/tiktok',
    status: 'ready',
    notes: '当前为标准品牌稿，后续可替换为官方多色稿。',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    file: 'instagram.svg',
    brandHex: '#FF0069',
    source: 'simple-icons/instagram',
    status: 'ready',
    notes: '当前为标准品牌稿，后续可替换为官方渐变稿。',
  },
  {
    id: 'google-voice',
    label: 'Google Voice',
    source: 'pending-official-source',
    status: 'pending',
    notes: '待补官方公开 SVG。',
  },
  {
    id: 'skype',
    label: 'Skype',
    source: 'pending-official-source',
    status: 'pending',
    notes: '待补官方公开 SVG。',
  },
];
