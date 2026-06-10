export type DesktopSocialPlatformId = 'whatsapp' | 'whatsapp-business' | 'telegram';

export type DesktopPlatformRuntimeCapability = {
  platform: DesktopSocialPlatformId;
  displayName: string;
  supportsArchivedList: boolean;
  supportsVoiceTranslation: boolean;
  supportsQuickPhraseMedia: boolean;
  supportsGroupMention: boolean;
  identitySources: readonly string[];
};

export const desktopPlatformRuntimeCapabilities: Record<DesktopSocialPlatformId, DesktopPlatformRuntimeCapability> = {
  whatsapp: {
    platform: 'whatsapp',
    displayName: 'WhatsApp',
    supportsArchivedList: true,
    supportsVoiceTranslation: true,
    supportsQuickPhraseMedia: true,
    supportsGroupMention: true,
    identitySources: ['profile-panel', 'chat-header', 'chat-list', 'runtime-store']
  },
  'whatsapp-business': {
    platform: 'whatsapp-business',
    displayName: 'WhatsApp Business',
    supportsArchivedList: true,
    supportsVoiceTranslation: true,
    supportsQuickPhraseMedia: true,
    supportsGroupMention: true,
    identitySources: ['business-profile-panel', 'chat-header', 'chat-list', 'runtime-store']
  },
  telegram: {
    platform: 'telegram',
    displayName: 'Telegram',
    supportsArchivedList: false,
    supportsVoiceTranslation: true,
    supportsQuickPhraseMedia: true,
    supportsGroupMention: true,
    identitySources: ['app-state', 'right-column-profile', 'chat-list', 'runtime-store']
  }
};

export function getDesktopPlatformRuntimeCapability(platform: DesktopSocialPlatformId): DesktopPlatformRuntimeCapability {
  return desktopPlatformRuntimeCapabilities[platform];
}
