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
    file: 'figma/whatsapp.png',
    brandHex: '#25D366',
    source: 'figma:k7LHBvo1nf8omsWXTHfDhi#12001:1017',
    status: 'ready',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    file: 'figma/facebook.png',
    brandHex: '#0866FF',
    source: 'figma:k7LHBvo1nf8omsWXTHfDhi#12001:1020',
    status: 'ready',
  },
  {
    id: 'messenger',
    label: 'Messenger',
    file: 'figma/messenger.png',
    brandHex: '#0866FF',
    source: 'figma:k7LHBvo1nf8omsWXTHfDhi#12001:1022',
    status: 'ready',
  },
  {
    id: 'telegram',
    label: 'Telegram',
    file: 'figma/telegram.png',
    brandHex: '#26A5E4',
    source: 'figma:k7LHBvo1nf8omsWXTHfDhi#12001:1023',
    status: 'ready',
  },
  {
    id: 'telegram-cn',
    label: '电报中文版',
    file: 'figma/telegram-cn.png',
    brandHex: '#26A5E4',
    source: 'figma:k7LHBvo1nf8omsWXTHfDhi#12001:1025',
    status: 'ready',
    notes: '设计稿内与 Telegram 保持同一图标风格。',
  },
  {
    id: 'line',
    label: 'LINE',
    file: 'figma/line.png',
    brandHex: '#00C300',
    source: 'figma:k7LHBvo1nf8omsWXTHfDhi#12001:1018',
    status: 'ready',
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    file: 'figma/tiktok.png',
    brandHex: '#252F3F',
    source: 'figma:k7LHBvo1nf8omsWXTHfDhi#12001:1019',
    status: 'ready',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    file: 'figma/instagram.png',
    brandHex: '#EF3C3C',
    source: 'figma:k7LHBvo1nf8omsWXTHfDhi#12001:1024',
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
    file: 'figma/google-voice.png',
    brandHex: '#34A853',
    source: 'figma:k7LHBvo1nf8omsWXTHfDhi#12001:1021',
    status: 'ready',
  },
  {
    id: 'skype',
    label: 'Skype',
    file: 'figma/skype.png',
    brandHex: '#1B92D0',
    source: 'figma:k7LHBvo1nf8omsWXTHfDhi#12001:1026',
    status: 'ready',
  },
];
