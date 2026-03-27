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
    brandHex: '#252F3F',
    source: 'user-provided/tiktok',
    status: 'ready',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    file: 'instagram.svg',
    brandHex: '#EF3C3C',
    source: 'user-provided/instagram',
    status: 'ready',
  },
  {
    id: 'chatgpt',
    label: 'ChatGPT',
    file: 'chatgpt.svg',
    brandHex: '#333333',
    source: 'user-provided/chatgpt',
    status: 'ready',
  },
  {
    id: 'google-voice',
    label: 'Google Voice',
    file: 'google-voice.svg',
    brandHex: '#34A853',
    source: 'user-provided/google-voice',
    status: 'ready',
  },
  {
    id: 'skype',
    label: 'Skype',
    file: 'skype.svg',
    brandHex: '#1B92D0',
    source: 'user-provided/skype',
    status: 'ready',
  },
];
