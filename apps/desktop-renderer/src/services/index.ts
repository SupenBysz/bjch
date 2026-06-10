export type DesktopFeatureServiceName =
  | 'announcements'
  | 'contactProfile'
  | 'duplicateFan'
  | 'quickPhrase'
  | 'translation'
  | 'validContact'
  | 'workspace';

export type DesktopFeatureServiceDescriptor = {
  name: DesktopFeatureServiceName;
  description: string;
  contractSource: 'packages/contracts';
  transportSource: 'packages/communication' | 'desktopBridge';
};

export const desktopFeatureServiceDescriptors: Record<DesktopFeatureServiceName, DesktopFeatureServiceDescriptor> = {
  announcements: {
    name: 'announcements',
    description: '公告、更新公告和版本跳转能力。',
    contractSource: 'packages/contracts',
    transportSource: 'desktopBridge'
  },
  contactProfile: {
    name: 'contactProfile',
    description: '客户画像、标签和目标语言能力。',
    contractSource: 'packages/contracts',
    transportSource: 'desktopBridge'
  },
  duplicateFan: {
    name: 'duplicateFan',
    description: '重粉检测和重粉详情能力。',
    contractSource: 'packages/contracts',
    transportSource: 'desktopBridge'
  },
  quickPhrase: {
    name: 'quickPhrase',
    description: '快捷话术、媒体话术和导入能力。',
    contractSource: 'packages/contracts',
    transportSource: 'desktopBridge'
  },
  translation: {
    name: 'translation',
    description: '译文预览、通道选择和对话译文能力。',
    contractSource: 'packages/contracts',
    transportSource: 'desktopBridge'
  },
  validContact: {
    name: 'validContact',
    description: '接粉工单、账号绑定和统计能力。',
    contractSource: 'packages/contracts',
    transportSource: 'desktopBridge'
  },
  workspace: {
    name: 'workspace',
    description: '端口、平台工作区和 BrowserView 协调能力。',
    contractSource: 'packages/contracts',
    transportSource: 'desktopBridge'
  }
};
