import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type CSSProperties,
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
  type MutableRefObject
} from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Card,
  Divider,
  Group,
  Indicator,
  Menu,
  NavLink,
  Paper,
  ScrollArea,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  UnstyledButton,
  Title,
  Tooltip
} from '@mantine/core';
import {
  IconBell,
  IconBrandChrome,
  IconBrandFacebook,
  IconBrandInstagram,
  IconBrandLine,
  IconBrandMessenger,
  IconBrandTelegram,
  IconBrandTiktok,
  IconBrandWhatsapp,
  IconBrain,
  IconLanguage,
  IconHome2,
  IconMoon,
  IconPhone,
  IconPinned,
  IconPinnedOff,
  IconSettings,
  IconSparkles,
  IconPlus,
  IconSunHigh,
  IconUserCircle,
  IconUsersGroup,
  IconVolume,
  IconVolumeOff
} from '@tabler/icons-react';
import type {
  DesktopAuthSnapshotV1,
  DesktopLocalPersistenceSnapshotV1,
  DesktopLoginDiagnosticsV1,
  DesktopPlatformInstanceV1,
  Kt3EntitlementSnapshotV1
} from '@kt3/contracts';
import chatgptIcon from './assets/platform-icons/chatgpt.svg?raw';
import facebookIcon from './assets/platform-icons/facebook.svg?raw';
import googleVoiceIcon from './assets/platform-icons/google-voice.svg?raw';
import homeIcon from './assets/platform-icons/home.svg?raw';
import instagramIcon from './assets/platform-icons/instagram.svg?raw';
import lineIcon from './assets/platform-icons/line.svg?raw';
import messengerIcon from './assets/platform-icons/messenger.svg?raw';
import skypeIcon from './assets/platform-icons/skype.svg?raw';
import telegramCnIcon from './assets/platform-icons/telegram-cn.svg?raw';
import telegramIcon from './assets/platform-icons/telegram.svg?raw';
import tiktokIcon from './assets/platform-icons/tiktok.svg?raw';
import whatsappIcon from './assets/platform-icons/whatsapp.svg?raw';
import { MobileSectionTitle } from './components/shared/MobileSectionTitle';
import { NetworkSignalIcon, type NetworkSignalTone } from './components/shared/NetworkSignalIcon';

type DesktopBridgeApi = {
  version: string;
  ping(): string;
  getAuthSnapshot(): Promise<DesktopAuthSnapshotV1>;
  getLoginDiagnostics(): Promise<DesktopLoginDiagnosticsV1>;
  login(args: { username: string; password: string }): Promise<DesktopAuthSnapshotV1>;
  logout(): Promise<DesktopAuthSnapshotV1>;
  setSecondaryNavMode(mode: 'fixed' | 'floating'): Promise<DesktopLocalPersistenceSnapshotV1>;
  setSecondaryNavWidth(width: number): Promise<DesktopLocalPersistenceSnapshotV1>;
  createPlatformInstance(args: {
    platform: string;
    displayName?: string;
    remarkColor?: string | null;
    accountLanguage?: string | null;
    customerLanguage?: string | null;
    sourceUrl?: string | null;
    proxyMode?: string | null;
    userAgent?: string | null;
    timezone?: string | null;
    geoLocation?: string | null;
    status?: DesktopPlatformInstanceV1['status'];
  }): Promise<DesktopLocalPersistenceSnapshotV1>;
  updatePlatformInstance(args: {
    instanceId: string;
    displayName: string;
    remarkColor?: string | null;
    accountLanguage?: string | null;
    customerLanguage?: string | null;
    sourceUrl?: string | null;
    proxyMode?: string | null;
    userAgent?: string | null;
    timezone?: string | null;
    geoLocation?: string | null;
  }): Promise<DesktopLocalPersistenceSnapshotV1>;
  archivePlatformInstance(args: { instanceId: string }): Promise<DesktopLocalPersistenceSnapshotV1>;
  activatePlatformInstance(args: { platform: string; instanceId?: string | null }): Promise<DesktopLocalPersistenceSnapshotV1>;
  setWorkspaceBrowserState(args: {
    requestId: number;
    visible: boolean;
    platform?: string | null;
    instanceId?: string | null;
    bounds?: {
      x: number;
      y: number;
      width: number;
      height: number;
    } | null;
  }): Promise<void>;
  getRuntimeSummary(): Promise<{
    identity: { appName: string; appVersion: string; deviceId: string };
    options: { mode: 'development' | 'production' | 'test'; runtimeMode: 'official' | 'private' };
    auth?: DesktopAuthSnapshotV1;
    entitlement?: {
      status: 'idle' | 'ready' | 'failed';
      snapshot?: Kt3EntitlementSnapshotV1;
      lastSyncAt?: string;
      lastError?: string;
    };
    localPersistence?: DesktopLocalPersistenceSnapshotV1;
    services: Array<{ serviceName: string; baseUrl: string }>;
    modules: Array<{ moduleId: string; version: string }>;
    plugins: Array<{ pluginId: string; version: string; platform: string; targetViewId: string; lifecycleStages: string[] }>;
    debug: {
      state: 'idle' | 'attached';
      pluginId?: string;
      sessionId?: string;
      runtimeInjectionDiagnostics?: {
        expectedPlatforms: string[];
        coveredPlatforms: string[];
        missingPlatforms: string[];
      };
    };
    translation?: {
      defaultProvider: string;
      fallbackChain: string[];
      availableProviders: string[];
      meteringTotals: {
        requestCount: number;
        successCount: number;
        failureCount: number;
        billableCharCount: number;
      };
    };
    proxy?: { mode: string; selectedNodeId?: string | null; candidateNodeIds: string[] };
    privateMode?: {
      runtimeMode: 'official' | 'private';
      policySource: 'local-default' | 'service-context';
      sendGatePolicy: {
        mode: string;
        requireTranslationBeforeSend: boolean;
        blockOnHighRisk: boolean;
        notifyOnRisk: boolean;
      };
      lastBlockedReason?: string;
    };
    conversationPipeline: {
      eventCount: number;
      checkpointCount: number;
      dedupe: {
        duplicateCount: number;
      };
    };
  }>;
};

type DesktopWindowState = {
  platform: NodeJS.Platform;
  isMaximized: boolean;
  isFullScreen: boolean;
  isFocused: boolean;
};

type DesktopWindowApi = {
  getState(): Promise<DesktopWindowState>;
  minimize(): Promise<void>;
  maximize(): Promise<void>;
  unmaximize(): Promise<void>;
  toggleMaximize(): Promise<DesktopWindowState>;
  close(): Promise<void>;
  onStateChanged(listener: (state: DesktopWindowState) => void): () => void;
};

type RuntimeSummary = Awaited<ReturnType<DesktopBridgeApi['getRuntimeSummary']>>;
type Locale = 'zh-CN' | 'en-US';
type LoginProxyConfig = {
  enabled: boolean;
  protocol: 'http' | 'https' | 'socks5';
  host: string;
  port: string;
  username: string;
  password: string;
};
type WorkbenchTool = 'lead-gen' | 'automation' | 'contacts' | 'settings';
type WorkspaceSection = 'home' | 'platform' | 'user' | 'settings' | 'teams';
type SecondaryNavSection = Exclude<WorkspaceSection, 'home'>;
type UserSection = 'profile' | 'workspace' | 'session';
type SettingsSection = 'network' | 'appearance' | 'notifications' | 'shortcuts';
type TeamSection = 'member' | 'owner' | 'admin';
type SecondaryNavMode = 'fixed' | 'floating';
const DEFAULT_SECONDARY_NAV_WIDTH = 150;
const MIN_SECONDARY_NAV_WIDTH = 150;
const MAX_SECONDARY_NAV_WIDTH = 320;
type FloatingSecondaryNavState = {
  section: SecondaryNavSection;
  platformId?: string;
  pinned: boolean;
};
type PlatformPortDialogDraft = {
  displayName: string;
  remarkColor: string;
  accountLanguage: string;
  customerLanguage: string;
  sourceUrl: string;
  proxyMode: string;
  userAgent: string;
  timezone: string;
  geoLocation: string;
};
type PlatformPortDialogState =
  | { type: 'create'; platformId: string }
  | { type: 'edit'; instanceId: string; platformId: string }
  | { type: 'archive'; instanceId: string; platformId: string };
type PortLanguageOption = {
  value: string;
  zh: string;
  en: string;
};
type PortLanguageGroup = {
  id: string;
  zh: string;
  en: string;
  items: PortLanguageOption[];
};
const FIRST_LOGIN_AT_KEY_PREFIX = 'kt3-desktop-first-login-at:';
const PORT_PROXY_OPTIONS = ['direct', 'inherit-client'];
const PORT_LANGUAGE_GROUPS: PortLanguageGroup[] = [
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
const PORT_LANGUAGE_OPTIONS = PORT_LANGUAGE_GROUPS.flatMap((group) => group.items);
const PORT_TIMEZONE_FALLBACK_OPTIONS = [
  'UTC',
  'Asia/Shanghai',
  'Asia/Tokyo',
  'Asia/Dubai',
  'Asia/Singapore',
  'Asia/Bangkok',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Paris',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'America/Sao_Paulo',
  'Africa/Johannesburg',
  'Australia/Sydney'
];
const PORT_TIMEZONE_OPTIONS = (() => {
  const intlWithSupportedValues = Intl as typeof Intl & {
    supportedValuesOf?: (key: string) => string[];
  };
  const runtimeOptions =
    typeof intlWithSupportedValues.supportedValuesOf === 'function'
      ? intlWithSupportedValues.supportedValuesOf('timeZone')
      : [];
  const merged = Array.from(new Set([...runtimeOptions, ...PORT_TIMEZONE_FALLBACK_OPTIONS]));
  return ['system', ...merged.filter((option) => option !== 'system').sort((left, right) => left.localeCompare(right))];
})();
const PORT_TIMEZONE_GROUP_ORDER = ['asia', 'europe', 'americas', 'middle-east', 'africa', 'oceania', 'global'] as const;
const PORT_TIMEZONE_GROUP_META: Record<(typeof PORT_TIMEZONE_GROUP_ORDER)[number], { zh: string; en: string }> = {
  asia: { zh: '亚洲', en: 'Asia' },
  europe: { zh: '欧洲', en: 'Europe' },
  americas: { zh: '美洲', en: 'Americas' },
  'middle-east': { zh: '中东', en: 'Middle East' },
  africa: { zh: '非洲', en: 'Africa' },
  oceania: { zh: '大洋洲', en: 'Oceania' },
  global: { zh: '全球 / 其它', en: 'Global / Other' }
};

function resolveTimezoneGroupId(timezone: string): (typeof PORT_TIMEZONE_GROUP_ORDER)[number] {
  if (timezone.startsWith('Europe/')) {
    return 'europe';
  }
  if (timezone.startsWith('Africa/')) {
    return 'africa';
  }
  if (timezone.startsWith('America/')) {
    return 'americas';
  }
  if (timezone.startsWith('Australia/') || timezone.startsWith('Pacific/')) {
    return 'oceania';
  }
  if (
    timezone.startsWith('Asia/Dubai') ||
    timezone.startsWith('Asia/Riyadh') ||
    timezone.startsWith('Asia/Baghdad') ||
    timezone.startsWith('Asia/Tehran') ||
    timezone.startsWith('Asia/Jerusalem') ||
    timezone.startsWith('Asia/Tel_Aviv') ||
    timezone.startsWith('Asia/Beirut') ||
    timezone.startsWith('Asia/Amman') ||
    timezone.startsWith('Asia/Damascus') ||
    timezone.startsWith('Asia/Muscat') ||
    timezone.startsWith('Asia/Aden') ||
    timezone.startsWith('Asia/Bahrain') ||
    timezone.startsWith('Asia/Qatar') ||
    timezone.startsWith('Asia/Kuwait') ||
    timezone.startsWith('Asia/Gaza') ||
    timezone.startsWith('Asia/Hebron')
  ) {
    return 'middle-east';
  }
  if (timezone.startsWith('Asia/')) {
    return 'asia';
  }
  return 'global';
}

const PORT_TIMEZONE_GROUPS = PORT_TIMEZONE_GROUP_ORDER.map((id) => ({
  id,
  ...PORT_TIMEZONE_GROUP_META[id],
  options: PORT_TIMEZONE_OPTIONS.filter((option) => option !== 'system' && resolveTimezoneGroupId(option) === id)
})).filter((group) => group.options.length > 0);
const PORT_TIMEZONE_VALUE_SET = new Set(PORT_TIMEZONE_OPTIONS);
const PORT_REMARK_COLORS = ['#ff4d4f', '#fa8c16', '#13c2c2', '#2f54eb', '#722ed1', '#7cb305'];
const PORT_SOURCE_URLS: Record<string, string> = {
  whatsapp: 'https://web.whatsapp.com',
  facebook: 'https://www.facebook.com/messages',
  messenger: 'https://www.messenger.com',
  telegram: 'https://web.telegram.org',
  'telegram-cn': 'https://web.telegram.org',
  line: 'https://line.me',
  tiktok: 'https://www.tiktok.com/messages',
  'google-voice': 'https://voice.google.com',
  instagram: 'https://www.instagram.com/direct/inbox',
  skype: 'https://web.skype.com',
  chatgpt: 'https://chat.openai.com',
  custom: '',
  'ip-check': 'https://ipinfo.io',
  'group-create': ''
};
const SAMPLE_USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_4) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Edg/122.0.0.0 Safari/537.36'
];

declare global {
  interface Window {
    kt3Desktop?: DesktopBridgeApi;
    kt3Window?: DesktopWindowApi;
  }

  namespace JSX {
    interface IntrinsicElements {
      webview: any;
    }
  }
}

const LOGIN_COPY: Record<
  Locale,
  {
    eyebrow: string;
    title: string;
    lead: string;
    chipAccount: string;
    chipSession: string;
    username: string;
    password: string;
    usernamePlaceholder: string;
    passwordPlaceholder: string;
    submit: string;
    submitting: string;
    reset: string;
    languageZh: string;
    languageEn: string;
    languageMenu: string;
    languageGroupWest: string;
    languageGroupAsia: string;
    languageGroupMiddleEast: string;
    languageGroupAfrica: string;
    languageGroupLatinAmerica: string;
    languageGroupOceania: string;
    languageComingSoon: string;
    version: string;
    network: string;
    measuring: string;
    excellent: string;
    good: string;
    normal: string;
    slow: string;
    poor: string;
    business: string;
    timeout: string;
    failed: string;
    offline: string;
    loginMissing: string;
    loginFailed: string;
    proxySettings: string;
    proxyEnabled: string;
    proxyProtocol: string;
    proxyHost: string;
    proxyPort: string;
    proxyUsername: string;
    proxyPassword: string;
    save: string;
    cancel: string;
  }
> = {
  'zh-CN': {
    eyebrow: '业务作业端',
    title: '欢迎登陆',
    lead: '控天AI智能拓客系统，聚焦社交平台客户沟通、自动翻译、推荐回复、接粉获客与自动化作业，帮助业务团队更高效地持续跟进客户。',
    chipAccount: '业务账号',
    chipSession: '多语言支持',
    username: '账号',
    password: '密码',
    usernamePlaceholder: '请输入账号',
    passwordPlaceholder: '请输入密码',
    submit: '登录',
    submitting: '登录中...',
    reset: '清空',
    languageZh: '中文',
    languageEn: 'EN',
    languageMenu: '界面语言',
    languageGroupWest: '欧美',
    languageGroupAsia: '亚洲',
    languageGroupMiddleEast: '中东',
    languageGroupAfrica: '非洲',
    languageGroupLatinAmerica: '拉美',
    languageGroupOceania: '大洋洲',
    languageComingSoon: '建设中',
    version: '版本',
    network: '网络响应',
    measuring: '测速中',
    excellent: '优秀',
    good: '良好',
    normal: '一般',
    slow: '较慢',
    poor: '很差',
    business: '业务',
    timeout: '超时',
    failed: '异常',
    offline: '离线',
    loginMissing: '请输入账号和密码',
    loginFailed: '登录失败',
    proxySettings: '代理设置',
    proxyEnabled: '启用代理',
    proxyProtocol: '协议',
    proxyHost: '地址',
    proxyPort: '端口',
    proxyUsername: '用户名',
    proxyPassword: '密码',
    save: '保存',
    cancel: '取消'
  },
  'en-US': {
    eyebrow: 'Business Workspace',
    title: 'Welcome',
    lead: 'Kontian AI Smart Growth focuses on social customer communication, auto translation, reply suggestions, lead generation, and automation to help teams follow up customers more efficiently.',
    chipAccount: 'Business Account',
    chipSession: 'Multilingual Ready',
    username: 'Username',
    password: 'Password',
    usernamePlaceholder: 'Enter username',
    passwordPlaceholder: 'Enter password',
    submit: 'Sign In',
    submitting: 'Signing in...',
    reset: 'Clear',
    languageZh: '中文',
    languageEn: 'EN',
    languageMenu: 'UI Language',
    languageGroupWest: 'Europe / Americas',
    languageGroupAsia: 'Asia',
    languageGroupMiddleEast: 'Middle East',
    languageGroupAfrica: 'Africa',
    languageGroupLatinAmerica: 'Latin America',
    languageGroupOceania: 'Oceania',
    languageComingSoon: 'Coming soon',
    version: 'Version',
    network: 'Network',
    measuring: 'Measuring',
    excellent: 'Excellent',
    good: 'Good',
    normal: 'Normal',
    slow: 'Slow',
    poor: 'Poor',
    business: 'Business',
    timeout: 'Timeout',
    failed: 'Failed',
    offline: 'Offline',
    loginMissing: 'Enter both username and password',
    loginFailed: 'Sign in failed',
    proxySettings: 'Proxy Settings',
    proxyEnabled: 'Enable Proxy',
    proxyProtocol: 'Protocol',
    proxyHost: 'Host',
    proxyPort: 'Port',
    proxyUsername: 'Username',
    proxyPassword: 'Password',
    save: 'Save',
    cancel: 'Cancel'
  }
};

const WORKBENCH_COPY: Record<
  Locale,
  {
    searchPlaceholder: string;
    officialMode: string;
    privateMode: string;
    platformLabel: string;
    toolsLabel: string;
    workbenchTitle: string;
    workbenchLead: string;
    nativeList: string;
    nativeChat: string;
    nativeInput: string;
    seamReady: string;
    seamPending: string;
    replySuggestions: string;
    contactProfile: string;
    quickActions: string;
    sessionStatus: string;
    lifecycle: string;
    injection: string;
    translationProvider: string;
    proxyMode: string;
    pipelineState: string;
    logout: string;
    tools: Record<WorkbenchTool, string>;
    suggestionItems: string[];
    quickActionsItems: string[];
    profileSummary: string;
    profileDetail: string;
    emptyLine: string;
  }
> = {
  'zh-CN': {
    searchPlaceholder: '搜索平台、会话或联系人',
    officialMode: '官方模式',
    privateMode: '私有模式',
    platformLabel: '平台工作区',
    toolsLabel: '工具入口',
    workbenchTitle: '聊天作业台',
    workbenchLead: '中间区域将直接承载社交平台原生 Web 页面。会话列表、聊天内容和输入区都保持平台原生布局，宿主只提供外层状态与右侧辅助能力。',
    nativeList: '原生会话列表',
    nativeChat: '原生聊天内容区',
    nativeInput: '原生输入区',
    seamReady: '已接入新运行时桥',
    seamPending: '等待后续脚本方案',
    replySuggestions: '推荐回复',
    contactProfile: '客户画像',
    quickActions: '快捷动作',
    sessionStatus: '会话状态',
    lifecycle: '生命周期',
    injection: '注入状态',
    translationProvider: '翻译',
    proxyMode: '代理',
    pipelineState: '流水线',
    logout: '退出登录',
    tools: {
      'lead-gen': '接粉获客',
      automation: '自动化',
      contacts: '联系人',
      settings: '设置'
    },
    suggestionItems: ['标准欢迎语', '报价跟进回复', '催促确认话术'],
    quickActionsItems: ['重新注入', '打开调试摘要', '独立窗口预览'],
    profileSummary: '当前以业务作业为核心，监管与私有化能力不作为一级导航展示。',
    profileDetail: '后续会把联系人画像、分层标签和历史跟进摘要挂到这里。',
    emptyLine: '待接真实平台页面'
  },
  'en-US': {
    searchPlaceholder: 'Search platform, session, or contact',
    officialMode: 'Official Mode',
    privateMode: 'Private Mode',
    platformLabel: 'Platform Workspace',
    toolsLabel: 'Tools',
    workbenchTitle: 'Chat Workspace',
    workbenchLead:
      'The center area will host the native social web page directly. Session list, chat content, and input stay native to each platform while the host adds outer status and assistant capabilities.',
    nativeList: 'Native Session List',
    nativeChat: 'Native Conversation Area',
    nativeInput: 'Native Input Area',
    seamReady: 'Runtime bridge ready',
    seamPending: 'Waiting for next script plan',
    replySuggestions: 'Reply Suggestions',
    contactProfile: 'Contact Profile',
    quickActions: 'Quick Actions',
    sessionStatus: 'Session Status',
    lifecycle: 'Lifecycle',
    injection: 'Injection',
    translationProvider: 'Translation',
    proxyMode: 'Proxy',
    pipelineState: 'Pipeline',
    logout: 'Log Out',
    tools: {
      'lead-gen': 'Lead Gen',
      automation: 'Automation',
      contacts: 'Contacts',
      settings: 'Settings'
    },
    suggestionItems: ['Welcome opener', 'Pricing follow-up', 'Confirmation prompt'],
    quickActionsItems: ['Re-inject runtime', 'Open debug summary', 'Preview in window'],
    profileSummary: 'The client focuses on business chat operations. Supervision and private control stay out of first-level navigation.',
    profileDetail: 'Contact profile, tiering tags, and follow-up history will be mounted here later.',
    emptyLine: 'Waiting for real platform page'
  }
};

type SupportedPlatform = {
  id: string;
  label: string;
  icon: ComponentType<{ size?: number; stroke?: number; style?: CSSProperties }>;
  brandAsset?: string;
  brandColor?: string;
};

const SUPPORTED_PLATFORMS: SupportedPlatform[] = [
  { id: 'chatgpt', label: 'ChatGPT', icon: IconBrain, brandAsset: chatgptIcon, brandColor: '#333333' },
  { id: 'whatsapp', label: 'WhatsApp', icon: IconBrandWhatsapp, brandAsset: whatsappIcon, brandColor: '#25D366' },
  { id: 'facebook', label: 'FaceBook', icon: IconBrandFacebook, brandAsset: facebookIcon, brandColor: '#1877F2' },
  { id: 'messenger', label: 'Messenger', icon: IconBrandMessenger, brandAsset: messengerIcon, brandColor: '#0084FF' },
  { id: 'telegram', label: 'Telegram', icon: IconBrandTelegram, brandAsset: telegramIcon, brandColor: '#2AABEE' },
  { id: 'telegram-cn', label: '电报中文版', icon: IconBrandTelegram, brandAsset: telegramCnIcon, brandColor: '#2AABEE' },
  { id: 'line', label: 'Line', icon: IconBrandLine, brandAsset: lineIcon, brandColor: '#06C755' },
  { id: 'tiktok', label: 'Tiktok', icon: IconBrandTiktok, brandAsset: tiktokIcon, brandColor: '#252F3F' },
  { id: 'google-voice', label: 'Google Voice', icon: IconPhone, brandAsset: googleVoiceIcon, brandColor: '#34A853' },
  { id: 'instagram', label: 'Instagram', icon: IconBrandInstagram, brandAsset: instagramIcon, brandColor: '#EF3C3C' },
  { id: 'custom', label: 'Custom', icon: IconBrandChrome },
  { id: 'ip-check', label: 'IP检测', icon: IconSparkles },
  { id: 'skype', label: 'Skype', icon: IconSparkles, brandAsset: skypeIcon, brandColor: '#1B92D0' },
  { id: 'group-create', label: '创建分组', icon: IconSparkles }
] as const;

function PlatformGlyph({
  label,
  asset,
  Icon,
  size,
  muted = false,
  active = false,
  accentColor = '#228be6',
  scale = 1
}: {
  label: string;
  asset?: string;
  Icon: SupportedPlatform['icon'];
  size: number;
  muted?: boolean;
  active?: boolean;
  accentColor?: string;
  scale?: number;
}) {
  function isWhiteColor(value: string) {
    const normalized = value.trim().toLowerCase().replace(/\s+/g, '');
    return (
      normalized === '#fff' ||
      normalized === '#ffffff' ||
      normalized === 'white' ||
      normalized === 'rgb(255,255,255)' ||
      normalized === 'rgba(255,255,255,1)'
    );
  }

  function transformSvgMarkup(markup: string) {
    const sanitized = markup.replace(/<svg\b([^>]*)>/i, (_, attrs: string) => {
      const cleanedAttrs = attrs.replace(/\s(?:width|height)="[^"]*"/gi, '');
      return `<svg${cleanedAttrs} width="100%" height="100%" focusable="false" aria-hidden="true">`;
    });

    if (!active) {
      return sanitized;
    }

    const replacePaint = (rawValue: string) => {
      const value = rawValue.trim();
      const normalized = value.toLowerCase().replace(/\s+/g, '');
      if (normalized === 'none' || normalized.startsWith('url(') || normalized === 'currentcolor') {
        return value;
      }
      return isWhiteColor(value) ? accentColor : '#ffffff';
    };

    return sanitized
      .replace(/fill="([^"]+)"/gi, (_, value: string) => `fill="${replacePaint(value)}"`)
      .replace(/stroke="([^"]+)"/gi, (_, value: string) => `stroke="${replacePaint(value)}"`);
  }

  if (asset) {
    return (
      <Box
        aria-hidden="true"
        style={{
          width: size,
          height: size,
          display: 'block',
          lineHeight: 0,
          opacity: muted ? 0.72 : 1,
          transform: `scale(${scale})`,
          transformOrigin: 'center center'
        }}
        dangerouslySetInnerHTML={{ __html: transformSvgMarkup(asset) }}
      />
    );
  }

  return (
    <Icon
      size={size}
      stroke={1.8}
      style={{
        opacity: muted ? 0.72 : 1,
        color: active ? '#ffffff' : undefined,
        transform: `scale(${scale})`,
        transformOrigin: 'center center'
      }}
    />
  );
}

const SETTINGS_NAV: Array<{ id: SettingsSection; zh: string; en: string }> = [
  { id: 'network', zh: '网络与代理', en: 'Network & Proxy' },
  { id: 'appearance', zh: '外观与语言', en: 'Appearance & Locale' },
  { id: 'notifications', zh: '通知与声音', en: 'Notifications & Audio' },
  { id: 'shortcuts', zh: '快捷键', en: 'Shortcuts' }
];

const TEAM_NAV: Array<{ id: TeamSection; zh: string; en: string }> = [
  { id: 'member', zh: '我所在团队', en: 'Teams I belong to' },
  { id: 'owner', zh: '我负责的团队', en: 'Teams I lead' },
  { id: 'admin', zh: '我管理的团队', en: 'Teams I manage' }
];

const USER_NAV: Array<{ id: UserSection; zh: string; en: string }> = [
  { id: 'profile', zh: '基本信息', en: 'Profile' },
  { id: 'workspace', zh: '作业信息', en: 'Workspace' },
  { id: 'session', zh: '会话信息', en: 'Session' }
];

const ANNOUNCEMENTS: Record<Locale, string[]> = {
  'zh-CN': ['平台接入统一从 bus3.ktapi.org 进入', '登录后的中间区域保留原生社交平台 Web 布局'],
  'en-US': ['Platform access now enters through bus3.ktapi.org', 'The center workspace preserves native social web layouts']
};

const LOCALE_MENU_GROUPS: Array<{
  id: 'west' | 'asia' | 'middle-east' | 'africa' | 'latin-america' | 'oceania';
  zh: string;
  en: string;
  items: Array<{ value: Locale; zh: string; en: string }>;
}> = [
  {
    id: 'west',
    zh: '欧美',
    en: 'Europe / Americas',
    items: [{ value: 'en-US', zh: 'English', en: 'English' }]
  },
  {
    id: 'asia',
    zh: '亚洲',
    en: 'Asia',
    items: [{ value: 'zh-CN', zh: '简体中文', en: '简体中文' }]
  },
  {
    id: 'middle-east',
    zh: '中东',
    en: 'Middle East',
    items: []
  },
  {
    id: 'africa',
    zh: '非洲',
    en: 'Africa',
    items: []
  },
  {
    id: 'latin-america',
    zh: '拉美',
    en: 'Latin America',
    items: []
  },
  {
    id: 'oceania',
    zh: '大洋洲',
    en: 'Oceania',
    items: []
  }
];

const LOGIN_PROXY_STORAGE_KEY = 'kt3-desktop-login-proxy';

function loadProxyConfig(): LoginProxyConfig {
  if (typeof window === 'undefined') {
    return {
      enabled: false,
      protocol: 'http',
      host: '',
      port: '',
      username: '',
      password: ''
    };
  }

  try {
    const raw = window.localStorage.getItem(LOGIN_PROXY_STORAGE_KEY);
    if (!raw) {
      return {
        enabled: false,
        protocol: 'http',
        host: '',
        port: '',
        username: '',
        password: ''
      };
    }
    const parsed = JSON.parse(raw) as Partial<LoginProxyConfig>;
    return {
      enabled: parsed.enabled ?? false,
      protocol:
        parsed.protocol === 'https' || parsed.protocol === 'socks5' || parsed.protocol === 'http'
          ? parsed.protocol
          : 'http',
      host: parsed.host ?? '',
      port: parsed.port ?? '',
      username: parsed.username ?? '',
      password: parsed.password ?? ''
    };
  } catch {
    return {
      enabled: false,
      protocol: 'http',
      host: '',
      port: '',
      username: '',
      password: ''
    };
  }
}

function StatusBadge({ status }: { status?: DesktopAuthSnapshotV1['status'] }) {
  return <span className={`auth-status auth-status-${status ?? 'anonymous'}`}>{status ?? 'anonymous'}</span>;
}

function resolveLocaleLabel(locale: Locale) {
  return locale === 'zh-CN' ? '简体中文' : 'English';
}

function resolveFirstLoginStorageKey(userId?: string, username?: string) {
  const identity = userId?.trim() || username?.trim();
  return identity ? `${FIRST_LOGIN_AT_KEY_PREFIX}${identity}` : null;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function resolveJourneyDay(firstLoginAt: string | null) {
  if (!firstLoginAt) {
    return 1;
  }

  const parsed = new Date(firstLoginAt);
  if (Number.isNaN(parsed.getTime())) {
    return 1;
  }

  const diff = Math.floor((startOfDay(new Date()) - startOfDay(parsed)) / 86_400_000);
  return Math.max(1, diff + 1);
}

function hexToRgba(hex: string, alpha: number) {
  const normalized = hex.replace('#', '');
  if (normalized.length !== 6) {
    return `rgba(34, 139, 230, ${alpha})`;
  }

  const r = Number.parseInt(normalized.slice(0, 2), 16);
  const g = Number.parseInt(normalized.slice(2, 4), 16);
  const b = Number.parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function GroupedValueMenuColumns<T extends string>({
  locale,
  groups,
  selectedValue,
  onSelect,
  emptyText,
  minWidth = 760
}: {
  locale: Locale;
  groups: Array<{
    id: string;
    zh: string;
    en: string;
    items: Array<{ value: T; zh: string; en: string }>;
  }>;
  selectedValue: T;
  onSelect: (value: T) => void;
  emptyText: string;
  minWidth?: number;
}) {
  return (
    <Box
      p="xs"
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${Math.max(1, groups.length)}, minmax(0, 1fr))`,
        gap: 20,
        minWidth
      }}
    >
      {groups.map((group) => (
        <Stack key={group.id} gap={6} style={{ minWidth: 104 }}>
          <Text size="xs" fw={700} c="dimmed">
            {group[locale === 'zh-CN' ? 'zh' : 'en']}
          </Text>
          {group.items.length > 0 ? (
            group.items.map((item) => (
              <UnstyledButton
                key={item.value}
                onClick={() => onSelect(item.value)}
                style={{
                  padding: '8px 10px',
                  borderRadius: 8,
                  background: selectedValue === item.value ? 'var(--mantine-color-blue-light)' : 'transparent'
                }}
              >
                <Text size="sm" fw={selectedValue === item.value ? 700 : 500}>
                  {item[locale === 'zh-CN' ? 'zh' : 'en']}
                </Text>
              </UnstyledButton>
            ))
          ) : (
            <Text size="sm" c="dimmed">
              {emptyText}
            </Text>
          )}
        </Stack>
      ))}
    </Box>
  );
}

function LocaleMenuColumns({
  locale,
  onSelect,
  copy
}: {
  locale: Locale;
  onSelect: (value: Locale) => void;
  copy: (typeof LOGIN_COPY)[Locale];
}) {
  return (
    <GroupedValueMenuColumns
      locale={locale}
      groups={LOCALE_MENU_GROUPS}
      selectedValue={locale}
      onSelect={onSelect}
      emptyText={copy.languageComingSoon}
      minWidth={760}
    />
  );
}

function WindowControlButtons({
  windowBridge,
  windowState
}: {
  windowBridge?: DesktopWindowApi;
  windowState: DesktopWindowState | null;
}) {
  const isMaximized = Boolean(windowState?.isMaximized);

  return (
    <Group gap={0} wrap="nowrap" className="window-no-drag window-controls">
      <button
        type="button"
        className="window-control-button window-control-button-minimize"
        aria-label="Minimize window"
        onClick={() => void windowBridge?.minimize()}
      >
        <span aria-hidden="true">−</span>
      </button>
      <button
        type="button"
        className="window-control-button window-control-button-toggle"
        aria-label={isMaximized ? 'Restore window' : 'Maximize window'}
        onClick={() => void windowBridge?.toggleMaximize()}
      >
        <span aria-hidden="true">{isMaximized ? '❐' : '□'}</span>
      </button>
      <button
        type="button"
        className="window-control-button window-control-button-danger window-control-button-close"
        aria-label="Close window"
        onClick={() => void windowBridge?.close()}
      >
        <span aria-hidden="true">×</span>
      </button>
    </Group>
  );
}

function resolveDefaultPortName(platformLabel: string, nextIndex: number) {
  return nextIndex <= 1 ? platformLabel : `${platformLabel} ${nextIndex}`;
}

function resolvePortLanguageLabel(locale: Locale, value: string) {
  if (!value) {
    return locale === 'zh-CN' ? '未设置' : 'Not set';
  }

  const option = PORT_LANGUAGE_OPTIONS.find((item) => item.value === value);
  return option ? option[locale === 'zh-CN' ? 'zh' : 'en'] : value;
}

function resolveDefaultPortDraft(platformId: string, platformLabel: string, nextIndex: number): PlatformPortDialogDraft {
  return {
    displayName: resolveDefaultPortName(platformLabel, nextIndex),
    remarkColor: PORT_REMARK_COLORS[0],
    accountLanguage: '',
    customerLanguage: '',
    sourceUrl: PORT_SOURCE_URLS[platformId] ?? '',
    proxyMode: 'direct',
    userAgent: SAMPLE_USER_AGENTS[0],
    timezone: 'system',
    geoLocation: ''
  };
}

function mapInstanceToPortDraft(instance: DesktopPlatformInstanceV1): PlatformPortDialogDraft {
  return {
    displayName: instance.displayName,
    remarkColor: instance.remarkColor ?? PORT_REMARK_COLORS[0],
    accountLanguage: instance.accountLanguage ?? '',
    customerLanguage: instance.customerLanguage ?? '',
    sourceUrl: instance.sourceUrl ?? PORT_SOURCE_URLS[instance.platform] ?? '',
    proxyMode: instance.proxyMode ?? 'direct',
    userAgent: instance.userAgent ?? SAMPLE_USER_AGENTS[0],
    timezone: instance.timezone ?? 'system',
    geoLocation: instance.geoLocation ?? ''
  };
}

function pickRandomUserAgent(currentValue: string) {
  const candidates = SAMPLE_USER_AGENTS.filter((item) => item !== currentValue);
  if (!candidates.length) {
    return currentValue;
  }
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function resolvePlatformHomeInstanceId(instances: DesktopPlatformInstanceV1[]) {
  return instances.find((instance) => instance.status !== 'archived')?.instanceId ?? instances[0]?.instanceId ?? null;
}

function formatDetectedGeoLocation(position: GeolocationPosition, locale: Locale) {
  const latitude = position.coords.latitude.toFixed(6);
  const longitude = position.coords.longitude.toFixed(6);
  const accuracy = Math.max(1, Math.round(position.coords.accuracy));
  return locale === 'zh-CN'
    ? `纬度 ${latitude}，经度 ${longitude}（±${accuracy}m）`
    : `Lat ${latitude}, Lng ${longitude} (±${accuracy}m)`;
}

async function resolveAutoRecognizedGeo(locale: Locale, currentGeoLocation: string) {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'system';
  if (typeof navigator === 'undefined') {
    return {
      timezone: timeZone,
      geoLocation: currentGeoLocation,
      error: locale === 'zh-CN' ? '当前环境不支持地理位置自动识别' : 'This environment does not support geolocation detection'
    };
  }

  const permissionsApi = (navigator as Navigator & {
    permissions?: {
      query: (descriptor: PermissionDescriptor) => Promise<{ state: PermissionState }>;
    };
  }).permissions;

  if (permissionsApi?.query) {
    try {
      const status = await permissionsApi.query({ name: 'geolocation' as PermissionName });
      if (status.state === 'denied') {
        return {
          timezone: timeZone,
          geoLocation: currentGeoLocation,
          error: locale === 'zh-CN' ? '当前系统未允许定位权限' : 'Location permission is blocked by the system'
        };
      }
    } catch {
      // best effort
    }
  }

  if (!navigator.geolocation) {
    return {
      timezone: timeZone,
      geoLocation: currentGeoLocation,
      error: locale === 'zh-CN' ? '当前环境不支持地理位置自动识别' : 'This environment does not support geolocation detection'
    };
  }

  try {
    const position = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: false,
        timeout: 15000,
        maximumAge: 600000
      });
    });

    return {
      timezone: timeZone,
      geoLocation: formatDetectedGeoLocation(position, locale)
    };
  } catch (geoError) {
    const message =
      geoError instanceof GeolocationPositionError
        ? geoError.code === geoError.PERMISSION_DENIED
          ? locale === 'zh-CN'
            ? '需要允许定位权限后才能自动识别'
            : 'Location permission is required for auto detect'
          : geoError.code === geoError.TIMEOUT
            ? locale === 'zh-CN'
              ? '自动识别超时，请稍后重试'
              : 'Auto detect timed out, please try again'
            : locale === 'zh-CN'
              ? '无法自动识别当前位置'
              : 'Unable to detect the current location'
        : locale === 'zh-CN'
          ? '无法自动识别当前位置'
          : 'Unable to detect the current location';

    return {
      timezone: timeZone,
      geoLocation: currentGeoLocation,
      error: message
    };
  }

}

type PlatformPortDialogOffset = {
  x: number;
  y: number;
};

function isHTMLElement(value: EventTarget | null): value is HTMLElement {
  return value instanceof HTMLElement;
}

function cleanupDragListeners(cleanupRef: MutableRefObject<(() => void) | null>) {
  cleanupRef.current?.();
  cleanupRef.current = null;
}

function clampSecondaryNavWidth(value: number) {
  return Math.max(MIN_SECONDARY_NAV_WIDTH, Math.min(MAX_SECONDARY_NAV_WIDTH, Math.round(value)));
}

function resolveSignalToneColor(tone: NetworkSignalTone) {
  return tone === 'excellent'
    ? '#17835c'
    : tone === 'good'
      ? '#4fb68a'
      : tone === 'normal'
        ? '#c89a2b'
        : tone === 'slow'
          ? '#d97a1e'
          : tone === 'poor' || tone === 'offline'
            ? '#c94b49'
            : '#8ba3bd';
}

function resolveDialogInteractiveTarget(target: EventTarget | null) {
  if (!isHTMLElement(target)) {
    return false;
  }

  return Boolean(target.closest('button, input, select, textarea, a'));
}

export function App() {
  const bridge = window.kt3Desktop;
  const windowBridge = window.kt3Window;
  const [auth, setAuth] = useState<DesktopAuthSnapshotV1 | null>(null);
  const [summary, setSummary] = useState<RuntimeSummary | null>(null);
  const [diagnostics, setDiagnostics] = useState<DesktopLoginDiagnosticsV1 | null>(null);
  const [windowState, setWindowState] = useState<DesktopWindowState | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isProxyModalOpen, setIsProxyModalOpen] = useState(false);
  const [proxyDraft, setProxyDraft] = useState<LoginProxyConfig>(() => loadProxyConfig());
  const [selectedSection, setSelectedSection] = useState<WorkspaceSection>('home');
  const [selectedPlatform, setSelectedPlatform] = useState<string>('telegram');
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  const [selectedUserSection, setSelectedUserSection] = useState<UserSection>('profile');
  const [selectedSettingsSection, setSelectedSettingsSection] = useState<SettingsSection>('network');
  const [selectedTeamSection, setSelectedTeamSection] = useState<TeamSection>('member');
  const [secondaryNavMode, setSecondaryNavMode] = useState<SecondaryNavMode>('fixed');
  const [secondaryNavWidth, setSecondaryNavWidth] = useState<number>(DEFAULT_SECONDARY_NAV_WIDTH);
  const [floatingNav, setFloatingNav] = useState<FloatingSecondaryNavState | null>(null);
  const [platformPortDialog, setPlatformPortDialog] = useState<PlatformPortDialogState | null>(null);
  const [platformPortDraft, setPlatformPortDraft] = useState<PlatformPortDialogDraft>(() =>
    resolveDefaultPortDraft('whatsapp', 'WhatsApp', 1)
  );
  const [platformPortDialogOffset, setPlatformPortDialogOffset] = useState<PlatformPortDialogOffset>({ x: 0, y: 0 });
  const [isDraggingPlatformPortDialog, setIsDraggingPlatformPortDialog] = useState(false);
  const [platformPortDialogError, setPlatformPortDialogError] = useState<string | null>(null);
  const [autoDetectingGeo, setAutoDetectingGeo] = useState(false);
  const [instanceActionSubmitting, setInstanceActionSubmitting] = useState(false);
  const [platformHostBounds, setPlatformHostBounds] = useState<{ x: number; y: number; width: number; height: number }>({
    x: 0,
    y: 0,
    width: 0,
    height: 0
  });
  const [firstLoginAt, setFirstLoginAt] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [colorMode, setColorMode] = useState<'light' | 'dark'>('light');
  const floatingNavCloseTimerRef = useRef<number | null>(null);
  const secondaryNavResizeCleanupRef = useRef<(() => void) | null>(null);
  const isResizingSecondaryNavRef = useRef(false);
  const secondaryNavWidthRef = useRef(secondaryNavWidth);
  const platformPortDialogDragCleanupRef = useRef<(() => void) | null>(null);
  const platformWebviewHostRef = useRef<HTMLDivElement | null>(null);
  const workspaceBrowserStateRequestIdRef = useRef(0);
  const [locale, setLocale] = useState<Locale>(() => {
    if (typeof window === 'undefined') {
      return 'zh-CN';
    }
    const persisted = window.localStorage.getItem('kt3-desktop-locale');
    if (persisted === 'zh-CN' || persisted === 'en-US') {
      return persisted;
    }
    return navigator.language.toLowerCase().startsWith('en') ? 'en-US' : 'zh-CN';
  });

  const isAuthenticated = auth?.status === 'authenticated';
  const copy = LOGIN_COPY[locale];
  const workspaceCopy = WORKBENCH_COPY[locale];
  const isMac = windowState?.platform === 'darwin';
  const isWindows = windowState?.platform === 'win32';

  useEffect(() => {
    secondaryNavWidthRef.current = secondaryNavWidth;
  }, [secondaryNavWidth]);

  useEffect(() => {
    return () => {
      cleanupDragListeners(platformPortDialogDragCleanupRef);
      cleanupDragListeners(secondaryNavResizeCleanupRef);
    };
  }, []);

  useEffect(() => {
    if (!platformPortDialog) {
      setPlatformPortDialogOffset({ x: 0, y: 0 });
      setIsDraggingPlatformPortDialog(false);
      setPlatformPortDialogError(null);
      setAutoDetectingGeo(false);
      cleanupDragListeners(platformPortDialogDragCleanupRef);
      return;
    }

    setPlatformPortDialogOffset({ x: 0, y: 0 });
    setIsDraggingPlatformPortDialog(false);
    setPlatformPortDialogError(null);
    setAutoDetectingGeo(false);
  }, [platformPortDialog]);

  useEffect(() => {
    let active = true;
    let timer: number | undefined;

    async function load() {
      if (!bridge) {
        if (active) {
          setError('preload bridge unavailable');
        }
        return;
      }

      try {
        const authSnapshot = await bridge.getAuthSnapshot();
        if (!active) {
          return;
        }
        setAuth(authSnapshot);

        if (authSnapshot.status === 'authenticated') {
          const runtimeSummary = await bridge.getRuntimeSummary();
          if (!active) {
            return;
          }
          const persistedNavMode = runtimeSummary.localPersistence?.workspacePreference?.secondaryNavMode;
          const persistedNavWidth = runtimeSummary.localPersistence?.workspacePreference?.secondaryNavWidth;
          if (persistedNavMode === 'fixed' || persistedNavMode === 'floating') {
            setSecondaryNavMode(persistedNavMode);
          }
          if (typeof persistedNavWidth === 'number' && !isResizingSecondaryNavRef.current) {
            setSecondaryNavWidth(clampSecondaryNavWidth(persistedNavWidth));
          }
          setSummary(runtimeSummary);
        } else {
          setSummary(null);
        }
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'desktop runtime load failed');
        }
      }
    }

    void load();
    timer = window.setInterval(() => {
      void load();
    }, 2_000);

    return () => {
      active = false;
      if (timer) {
        window.clearInterval(timer);
      }
    };
  }, [bridge]);

  useEffect(() => {
    const persistedNavWidth = summary?.localPersistence?.workspacePreference?.secondaryNavWidth;
    if (typeof persistedNavWidth === 'number' && !isResizingSecondaryNavRef.current) {
      setSecondaryNavWidth(clampSecondaryNavWidth(persistedNavWidth));
    }
  }, [summary?.localPersistence?.workspacePreference?.secondaryNavWidth]);

  useEffect(() => {
    window.localStorage.setItem('kt3-desktop-locale', locale);
  }, [locale]);

  useEffect(() => {
    if (secondaryNavMode === 'fixed') {
      setFloatingNav(null);
    }
  }, [secondaryNavMode]);

  useEffect(() => {
    return () => {
      if (floatingNavCloseTimerRef.current) {
        window.clearTimeout(floatingNavCloseTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setFirstLoginAt(null);
      return;
    }

    const currentUserId = auth?.userId ?? auth?.session?.userId;
    const currentUsername = auth?.username ?? auth?.session?.username;
    const storageKey = resolveFirstLoginStorageKey(currentUserId, currentUsername);

    if (!storageKey) {
      setFirstLoginAt(null);
      return;
    }

    const persisted = window.localStorage.getItem(storageKey);
    const candidate = auth?.lastLoginAt ?? new Date().toISOString();

    if (!persisted) {
      window.localStorage.setItem(storageKey, candidate);
      setFirstLoginAt(candidate);
      return;
    }

    const persistedTime = new Date(persisted).getTime();
    const candidateTime = new Date(candidate).getTime();
    if (!Number.isNaN(candidateTime) && (Number.isNaN(persistedTime) || candidateTime < persistedTime)) {
      window.localStorage.setItem(storageKey, candidate);
      setFirstLoginAt(candidate);
      return;
    }

    setFirstLoginAt(persisted);
  }, [auth, isAuthenticated]);

  useEffect(() => {
    if (!windowBridge) {
      return;
    }

    let active = true;
    let unsubscribe: (() => void) | undefined;

    void windowBridge.getState().then((state) => {
      if (active) {
        setWindowState(state);
      }
    });

    unsubscribe = windowBridge.onStateChanged((state) => {
      if (active) {
        setWindowState(state);
      }
    });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [windowBridge]);

  useEffect(() => {
    let active = true;
    let timer: number | undefined;

    async function loadDiagnostics() {
      if (!bridge) {
        return;
      }

      try {
        const result = await bridge.getLoginDiagnostics();
        if (active) {
          setDiagnostics(result);
        }
      } catch {
        if (active) {
          setDiagnostics(null);
        }
      }
    }

    void loadDiagnostics();
    timer = window.setInterval(() => {
      void loadDiagnostics();
    }, 5_000);

    return () => {
      active = false;
      if (timer) {
        window.clearInterval(timer);
      }
    };
  }, [bridge, isAuthenticated]);

  function handleSaveProxy() {
    window.localStorage.setItem(LOGIN_PROXY_STORAGE_KEY, JSON.stringify(proxyDraft));
    setIsProxyModalOpen(false);
  }

  function resolveNetworkText() {
    const probes = diagnostics?.probes ?? [];
    const successfulLatencies = probes
      .filter((entry) => entry.status === 'ok' && typeof entry.latencyMs === 'number')
      .map((entry) => entry.latencyMs as number);

    if (successfulLatencies.length > 0) {
      const latency = Math.max(...successfulLatencies);
      const quality =
        latency <= 120
          ? copy.excellent
          : latency <= 220
            ? copy.good
            : latency <= 420
              ? copy.normal
              : copy.slow;
      return `${copy.network}${quality} (${latency}ms)`;
    }

    if (probes.some((entry) => entry.status === 'timeout')) {
      return `${copy.network}${copy.timeout}`;
    }

    if (probes.length > 0) {
      return `${copy.network}${copy.failed}`;
    }

    return `${copy.network}${copy.measuring}`;
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!bridge) {
      setError('preload bridge unavailable');
      return;
    }
    if (!username.trim() || !password.trim()) {
      setError(copy.loginMissing);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const snapshot = await bridge.login({
        username: username.trim(),
        password: password.trim()
      });
      setAuth(snapshot);
      if (snapshot.status !== 'authenticated') {
        setError(snapshot.lastError ?? '登录失败');
        return;
      }
      const runtimeSummary = await bridge.getRuntimeSummary();
      setSummary(runtimeSummary);
      setPassword('');
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : copy.loginFailed);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    if (!bridge) {
      return;
    }
    const snapshot = await bridge.logout();
    setAuth(snapshot);
    setSummary(null);
    setPassword('');
  }

  function handleReset() {
    setUsername('');
    setPassword('');
    setError(null);
  }

  async function handleToggleSecondaryNavMode() {
    const nextMode: SecondaryNavMode = secondaryNavMode === 'fixed' ? 'floating' : 'fixed';
    setSecondaryNavMode(nextMode);

    if (!bridge || !isAuthenticated) {
      return;
    }

    try {
      const localPersistence = await bridge.setSecondaryNavMode(nextMode);
      setSummary((current) => (current ? { ...current, localPersistence } : current));
    } catch {
      // keep local UI responsive even if persistence write fails
    }
  }

  async function persistSecondaryNavWidth(width: number) {
    if (!bridge || !isAuthenticated) {
      return;
    }

    try {
      const localPersistence = await bridge.setSecondaryNavWidth(clampSecondaryNavWidth(width));
      setSummary((current) => (current ? { ...current, localPersistence } : current));
    } catch {
      // keep local UI responsive even if persistence write fails
    }
  }

  function handleSecondaryNavResizeMouseDown(event: ReactMouseEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    cleanupDragListeners(secondaryNavResizeCleanupRef);

    isResizingSecondaryNavRef.current = true;
    const startX = event.clientX;
    const originWidth = secondaryNavWidth;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const nextWidth = clampSecondaryNavWidth(originWidth + (moveEvent.clientX - startX));
      setSecondaryNavWidth(nextWidth);
    };

    const handleMouseUp = () => {
      isResizingSecondaryNavRef.current = false;
      cleanupDragListeners(secondaryNavResizeCleanupRef);
      void persistSecondaryNavWidth(secondaryNavWidthRef.current);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    secondaryNavResizeCleanupRef.current = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }

  function applyLocalPersistenceSnapshot(localPersistence: DesktopLocalPersistenceSnapshotV1) {
    setSummary((current) => (current ? { ...current, localPersistence } : current));
  }

  function openCreatePlatformPortDialog(platformId: string) {
    const nextIndex = (platformInstanceMap.get(platformId)?.length ?? 0) + 1;
    setPlatformPortDraft(resolveDefaultPortDraft(platformId, resolvePlatformLabel(platformId), nextIndex));
    setPlatformPortDialogError(null);
    setPlatformPortDialog({ type: 'create', platformId });
  }

  function openEditPlatformPortDialog(instance: DesktopPlatformInstanceV1) {
    setPlatformPortDraft(mapInstanceToPortDraft(instance));
    setPlatformPortDialogError(null);
    setPlatformPortDialog({ type: 'edit', instanceId: instance.instanceId, platformId: instance.platform });
  }

  function openArchivePlatformPortDialog(instance: DesktopPlatformInstanceV1) {
    setPlatformPortDraft(mapInstanceToPortDraft(instance));
    setPlatformPortDialogError(null);
    setPlatformPortDialog({ type: 'archive', instanceId: instance.instanceId, platformId: instance.platform });
  }

  function closePlatformPortDialog() {
    if (instanceActionSubmitting) {
      return;
    }
    cleanupDragListeners(platformPortDialogDragCleanupRef);
    setPlatformPortDialog(null);
  }

  function handlePlatformPortDialogHeaderMouseDown(event: ReactMouseEvent<HTMLDivElement>) {
    if (!platformPortDialog || resolveDialogInteractiveTarget(event.target)) {
      return;
    }

    event.preventDefault();
    cleanupDragListeners(platformPortDialogDragCleanupRef);

    const startX = event.clientX;
    const startY = event.clientY;
    const origin = platformPortDialogOffset;
    setIsDraggingPlatformPortDialog(true);

    const handleMouseMove = (moveEvent: MouseEvent) => {
      setPlatformPortDialogOffset({
        x: origin.x + moveEvent.clientX - startX,
        y: origin.y + moveEvent.clientY - startY
      });
    };

    const handleMouseUp = () => {
      setIsDraggingPlatformPortDialog(false);
      cleanupDragListeners(platformPortDialogDragCleanupRef);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    platformPortDialogDragCleanupRef.current = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }

  async function handleAutoDetectGeo() {
    setAutoDetectingGeo(true);
    setPlatformPortDialogError(null);
    const recognized = await resolveAutoRecognizedGeo(locale, platformPortDraft.geoLocation);
    setPlatformPortDraft((current) => ({
      ...current,
      timezone: PORT_TIMEZONE_VALUE_SET.has(recognized.timezone) ? recognized.timezone : current.timezone,
      geoLocation: recognized.geoLocation
    }));
    if ('error' in recognized && recognized.error) {
      setPlatformPortDialogError(recognized.error);
    }
    setAutoDetectingGeo(false);
  }

  async function handleSubmitPlatformPortDialog() {
    if (!bridge || !platformPortDialog) {
      return;
    }

    setInstanceActionSubmitting(true);
    try {
      const nextDisplayName = platformPortDraft.displayName.trim();
      if (!nextDisplayName) {
        throw new Error(locale === 'zh-CN' ? '备注不能为空' : 'Port remark is required');
      }

      if (platformPortDialog.type === 'create') {
        const localPersistence = await bridge.createPlatformInstance({
          platform: platformPortDialog.platformId,
          displayName: nextDisplayName,
          remarkColor: platformPortDraft.remarkColor,
          accountLanguage: platformPortDraft.accountLanguage || null,
          customerLanguage: platformPortDraft.customerLanguage || null,
          sourceUrl: platformPortDraft.sourceUrl.trim() || null,
          proxyMode: platformPortDraft.proxyMode,
          userAgent: platformPortDraft.userAgent.trim() || null,
          timezone: platformPortDraft.timezone || null,
          geoLocation: platformPortDraft.geoLocation.trim() || null,
          status: 'initialized'
        });
        applyLocalPersistenceSnapshot(localPersistence);
        const createdInstance = [...localPersistence.instances]
          .filter((instance) => instance.platform === platformPortDialog.platformId && !instance.archivedAt)
          .sort((left, right) => left.sortOrder - right.sortOrder)
          .at(-1);
        setSelectedSection('platform');
        setSelectedPlatform(platformPortDialog.platformId);
        setSelectedInstanceId(createdInstance?.instanceId ?? null);
      } else if (platformPortDialog.type === 'edit') {
        const localPersistence = await bridge.updatePlatformInstance({
          instanceId: platformPortDialog.instanceId,
          displayName: nextDisplayName,
          remarkColor: platformPortDraft.remarkColor,
          accountLanguage: platformPortDraft.accountLanguage || null,
          customerLanguage: platformPortDraft.customerLanguage || null,
          sourceUrl: platformPortDraft.sourceUrl.trim() || null,
          proxyMode: platformPortDraft.proxyMode,
          userAgent: platformPortDraft.userAgent.trim() || null,
          timezone: platformPortDraft.timezone || null,
          geoLocation: platformPortDraft.geoLocation.trim() || null
        });
        applyLocalPersistenceSnapshot(localPersistence);
      } else {
        const localPersistence = await bridge.archivePlatformInstance({
          instanceId: platformPortDialog.instanceId
        });
        applyLocalPersistenceSnapshot(localPersistence);
        if (selectedInstanceId === platformPortDialog.instanceId) {
          setSelectedInstanceId(null);
        }
      }

      setPlatformPortDialog(null);
    } catch (instanceError) {
      setPlatformPortDialogError(
        instanceError instanceof Error ? instanceError.message : locale === 'zh-CN' ? '平台端口操作失败' : 'Platform port action failed'
      );
    } finally {
      setInstanceActionSubmitting(false);
    }
  }

  function clearFloatingNavCloseTimer() {
    if (floatingNavCloseTimerRef.current) {
      window.clearTimeout(floatingNavCloseTimerRef.current);
      floatingNavCloseTimerRef.current = null;
    }
  }

  function scheduleFloatingNavClose() {
    clearFloatingNavCloseTimer();
    floatingNavCloseTimerRef.current = window.setTimeout(() => {
      setFloatingNav((current) => (current?.pinned ? current : null));
      floatingNavCloseTimerRef.current = null;
    }, 120);
  }

  function openFloatingNav(section: SecondaryNavSection, options?: { platformId?: string; pinned?: boolean }) {
    clearFloatingNavCloseTimer();
    setFloatingNav({
      section,
      platformId: options?.platformId,
      pinned: options?.pinned ?? false
    });
  }

  function openPlatformWorkspace(platformId: string) {
    const platformInstances = platformInstanceMap.get(platformId) ?? [];
    setSelectedPlatform(platformId);
    setSelectedInstanceId(resolvePlatformHomeInstanceId(platformInstances));
    setSelectedSection('platform');
  }

  function closeFloatingNav(force = false) {
    clearFloatingNavCloseTimer();
    setFloatingNav((current) => {
      if (!current) {
        return null;
      }
      if (force || !current.pinned) {
        return null;
      }
      return current;
    });
  }

  function togglePinnedFloatingNav(section: SecondaryNavSection, options?: { platformId?: string }) {
    const isSamePinned =
      floatingNav?.pinned &&
      floatingNav.section === section &&
      (section !== 'platform' || floatingNav.platformId === options?.platformId);

    if (isSamePinned) {
      setFloatingNav(null);
      return;
    }

    openFloatingNav(section, {
      platformId: options?.platformId,
      pinned: true
    });
  }

  const supportedPlatformMap = new Map(SUPPORTED_PLATFORMS.map((platform) => [platform.id, platform]));
  const resolvePlatformLabel = (platformId: string) => supportedPlatformMap.get(platformId)?.label ?? platformId;
  const localInstances = summary?.localPersistence?.instances ?? [];
  const activeLocalInstances = localInstances.filter((instance) => instance.status !== 'archived' && !instance.archivedAt);
  const platformInstanceMap = new Map<string, DesktopPlatformInstanceV1[]>();
  for (const instance of activeLocalInstances) {
    const existing = platformInstanceMap.get(instance.platform) ?? [];
    existing.push(instance);
    platformInstanceMap.set(instance.platform, existing);
  }
  const registeredPlatforms = Array.from(platformInstanceMap.keys());

  useEffect(() => {
    if (!registeredPlatforms.length) {
      return;
    }
    if (!registeredPlatforms.includes(selectedPlatform)) {
      setSelectedPlatform(registeredPlatforms[0]);
    }
  }, [registeredPlatforms, selectedPlatform]);

  useEffect(() => {
    if (selectedSection === 'platform' && !selectedPlatform && registeredPlatforms.length) {
      setSelectedPlatform(registeredPlatforms[0]);
    }
  }, [registeredPlatforms, selectedPlatform, selectedSection]);

  const selectedPlatformInstances = platformInstanceMap.get(selectedPlatform) ?? [];

  useEffect(() => {
    if (!selectedPlatformInstances.length) {
      if (selectedInstanceId !== null) {
        setSelectedInstanceId(null);
      }
      return;
    }
    if (!selectedInstanceId || !selectedPlatformInstances.some((instance) => instance.instanceId === selectedInstanceId)) {
      setSelectedInstanceId(selectedPlatformInstances[0].instanceId);
    }
  }, [selectedInstanceId, selectedPlatformInstances]);

  const selectedInstance =
    selectedPlatformInstances.find((instance) => instance.instanceId === selectedInstanceId) ??
    selectedPlatformInstances[0] ??
    null;

  useEffect(() => {
    let active = true;

    async function activateSelectedPlatformInstance() {
      if (!bridge || !isAuthenticated || selectedSection !== 'platform') {
        return;
      }

      try {
        const localPersistence = await bridge.activatePlatformInstance({
          platform: selectedPlatform,
          instanceId: selectedInstance?.instanceId ?? null
        });
        if (active) {
          applyLocalPersistenceSnapshot(localPersistence);
        }
      } catch {
        // keep selection responsive; runtime activation is best-effort until BrowserView lands
      }
    }

    void activateSelectedPlatformInstance();

    return () => {
      active = false;
    };
  }, [bridge, isAuthenticated, selectedSection, selectedPlatform, selectedInstance?.instanceId]);

  useEffect(() => {
    if (selectedSection !== 'platform' || platformPortDialog || !selectedInstance) {
      setPlatformHostBounds({ x: 0, y: 0, width: 0, height: 0 });
      return;
    }

    const host = platformWebviewHostRef.current;
    if (!host) {
      return;
    }

    const updateSize = () => {
      const rect = host.getBoundingClientRect();
      const nextBounds = {
        x: Math.floor(rect.x),
        y: Math.floor(rect.y),
        width: Math.max(0, Math.floor(rect.width)),
        height: Math.max(0, Math.floor(rect.height))
      };
      setPlatformHostBounds((current) =>
        current.x === nextBounds.x &&
        current.y === nextBounds.y &&
        current.width === nextBounds.width &&
        current.height === nextBounds.height
          ? current
          : nextBounds
      );
    };

    updateSize();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateSize);
      return () => {
        window.removeEventListener('resize', updateSize);
      };
    }

    const observer = new ResizeObserver(() => {
      updateSize();
    });
    observer.observe(host);
    window.addEventListener('resize', updateSize);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [selectedSection, selectedInstance?.instanceId, platformPortDialog]);

  useEffect(() => {
    if (!bridge) {
      return;
    }

    const floatingNavOffsetWidth =
      selectedSection === 'platform' && secondaryNavMode === 'floating' && floatingNav ? secondaryNavWidth : 0;
    const effectiveBounds =
      floatingNavOffsetWidth > 0
        ? {
            x: platformHostBounds.x + floatingNavOffsetWidth,
            y: platformHostBounds.y,
            width: Math.max(0, platformHostBounds.width - floatingNavOffsetWidth),
            height: platformHostBounds.height
          }
        : platformHostBounds;

    if (
      !isAuthenticated ||
      selectedSection !== 'platform' ||
      platformPortDialog ||
      !selectedInstance ||
      effectiveBounds.width <= 0 ||
      effectiveBounds.height <= 0
    ) {
      workspaceBrowserStateRequestIdRef.current += 1;
      void bridge.setWorkspaceBrowserState({ requestId: workspaceBrowserStateRequestIdRef.current, visible: false });
      return;
    }

    workspaceBrowserStateRequestIdRef.current += 1;
    void bridge.setWorkspaceBrowserState({
      requestId: workspaceBrowserStateRequestIdRef.current,
      visible: true,
      platform: selectedPlatform,
      instanceId: selectedInstance.instanceId,
      bounds: effectiveBounds
    });
  }, [
    bridge,
    isAuthenticated,
    selectedSection,
    secondaryNavMode,
    floatingNav?.section,
    floatingNav?.platformId,
    floatingNav?.pinned,
    selectedPlatform,
    selectedInstance?.instanceId,
    platformPortDialog,
    platformHostBounds.x,
    platformHostBounds.y,
    platformHostBounds.width,
    platformHostBounds.height
  ]);

  const selectedPlugin = summary?.plugins.find((plugin) => plugin.platform === selectedPlatform) ?? null;
  const selectedRuntimePlatformLabel = resolvePlatformLabel(selectedPlatform);
  const coveredPlatforms = summary?.debug.runtimeInjectionDiagnostics?.coveredPlatforms ?? [];
  const missingPlatforms = summary?.debug.runtimeInjectionDiagnostics?.missingPlatforms ?? [];
  const platformCountMap = new Map<string, number>();
  for (const [platformId, instances] of platformInstanceMap.entries()) {
    platformCountMap.set(platformId, instances.length);
  }
  const homePlatformCards = SUPPORTED_PLATFORMS.map((platform) => ({
    ...platform,
    count: platformCountMap.get(platform.id) ?? 0
  }));
  const toolPlatformIds = new Set(['chatgpt', 'custom', 'ip-check', 'group-create']);
  const homeSocialPlatformCards = homePlatformCards.filter((platform) => !toolPlatformIds.has(platform.id));
  const homeToolCards = homePlatformCards.filter((platform) => toolPlatformIds.has(platform.id));
  const primaryPlatformNav = homePlatformCards.filter((platform) => platform.count > 0);
  const selectedPortLabel =
    selectedInstance?.displayName ??
    `${selectedRuntimePlatformLabel}${locale === 'zh-CN' ? ' 端口' : ' Port'}`;
  const currentSettingsLabel =
    SETTINGS_NAV.find((item) => item.id === selectedSettingsSection)?.[locale === 'zh-CN' ? 'zh' : 'en'] ?? '-';
  const currentUserLabel =
    USER_NAV.find((item) => item.id === selectedUserSection)?.[locale === 'zh-CN' ? 'zh' : 'en'] ?? '-';
  const currentTeamLabel =
    TEAM_NAV.find((item) => item.id === selectedTeamSection)?.[locale === 'zh-CN' ? 'zh' : 'en'] ?? '-';
  const entitlementState = summary?.entitlement;
  const entitlementSnapshot = entitlementState?.snapshot;
  const entitlementModeLabel =
    entitlementSnapshot?.consumeMode === 1
      ? locale === 'zh-CN'
        ? '按天'
        : 'By day'
      : entitlementSnapshot?.consumeMode === 2
        ? locale === 'zh-CN'
          ? '按字符'
          : 'By characters'
        : entitlementSnapshot?.consumeMode === 3
          ? locale === 'zh-CN'
            ? '按端口'
            : 'By ports'
          : '-';
  const entitlementPrimaryLabel = entitlementSnapshot?.primaryDisplay.label ?? '-';
  const entitlementPrimaryValue = entitlementSnapshot?.primaryDisplay.value ?? '-';
  const networkProbe =
    diagnostics?.probes.find((probe) => probe.probeId === 'network') ??
    diagnostics?.probes.find((probe) => probe.probeId === 'kt3-auth');
  const businessProbe = diagnostics?.probes.find((probe) => probe.probeId === 'business');
  const homeHeaderMetrics = [
    {
      id: 'network',
      label: locale === 'zh-CN' ? '网络' : 'Network',
      value:
        networkProbe?.status === 'ok' && typeof networkProbe.latencyMs === 'number'
          ? `${networkProbe.latencyMs}ms`
          : resolveNetworkText()
    },
    {
      id: 'mode',
      label: locale === 'zh-CN' ? '模式' : 'Mode',
      value: entitlementModeLabel
    },
    {
      id: 'platforms',
      label: locale === 'zh-CN' ? '平台' : 'Platforms',
      value: String(registeredPlatforms.length)
    }
  ];
  function resolveProbeSignalDisplay(
    probe: typeof networkProbe,
    subject: string
  ): {
    bars: number;
    tone: NetworkSignalTone;
    showOffline: boolean;
    animated: boolean;
    text: string;
    title: string;
  } {
    if (probe?.status === 'ok' && typeof probe.latencyMs === 'number') {
      if (probe.latencyMs <= 180) {
        return {
          bars: 5,
          tone: 'excellent',
          showOffline: false,
          animated: false,
          text: `${probe.latencyMs}ms`,
          title:
            locale === 'zh-CN'
              ? `${subject}${copy.excellent}，延时 ${probe.latencyMs}ms`
              : `${subject} ${copy.excellent.toLowerCase()}, latency ${probe.latencyMs}ms`
        };
      }
      if (probe.latencyMs <= 450) {
        return {
          bars: 4,
          tone: 'good',
          showOffline: false,
          animated: false,
          text: `${probe.latencyMs}ms`,
          title:
            locale === 'zh-CN'
              ? `${subject}${copy.good}，延时 ${probe.latencyMs}ms`
              : `${subject} ${copy.good.toLowerCase()}, latency ${probe.latencyMs}ms`
        };
      }
      if (probe.latencyMs <= 900) {
        return {
          bars: 3,
          tone: 'normal',
          showOffline: false,
          animated: false,
          text: `${probe.latencyMs}ms`,
          title:
            locale === 'zh-CN'
              ? `${subject}${copy.normal}，延时 ${probe.latencyMs}ms`
              : `${subject} ${copy.normal.toLowerCase()}, latency ${probe.latencyMs}ms`
        };
      }
      if (probe.latencyMs <= 1800) {
        return {
          bars: 2,
          tone: 'slow',
          showOffline: false,
          animated: false,
          text: `${probe.latencyMs}ms`,
          title:
            locale === 'zh-CN'
              ? `${subject}${copy.slow}，延时 ${probe.latencyMs}ms`
              : `${subject} ${copy.slow.toLowerCase()}, latency ${probe.latencyMs}ms`
        };
      }
      return {
        bars: 1,
        tone: 'poor',
        showOffline: false,
        animated: false,
        text: `${probe.latencyMs}ms`,
        title:
          locale === 'zh-CN'
            ? `${subject}${copy.poor}，延时 ${probe.latencyMs}ms`
            : `${subject} ${copy.poor.toLowerCase()}, latency ${probe.latencyMs}ms`
      };
    }

    if (probe?.status === 'timeout') {
      return {
        bars: 0,
        tone: 'offline',
        showOffline: true,
        animated: false,
        text: copy.timeout,
        title: locale === 'zh-CN' ? `${subject}超时` : `${subject} timeout`
      };
    }

    if (probe) {
      return {
        bars: 0,
        tone: 'offline',
        showOffline: true,
        animated: false,
        text: copy.offline,
        title: locale === 'zh-CN' ? `${subject}离线` : `${subject} offline`
      };
    }

    return {
      bars: 1,
      tone: 'measuring',
      showOffline: false,
      animated: true,
      text: copy.measuring,
      title: locale === 'zh-CN' ? `${subject}测速中` : `${subject} check in progress`
    };
  }

  const networkStatusDisplay = resolveProbeSignalDisplay(networkProbe, locale === 'zh-CN' ? '网络' : 'Network');
  const businessStatusDisplay = resolveProbeSignalDisplay(businessProbe, locale === 'zh-CN' ? '业务' : 'Business');
  const visibleLatencyDisplay = businessProbe ? businessStatusDisplay : networkStatusDisplay;
  const networkTooltipLabel = (
    <Stack gap={2}>
      <Text size="xs">{locale === 'zh-CN' ? `网络延时：${networkStatusDisplay.text}` : `Network latency: ${networkStatusDisplay.text}`}</Text>
      <Text size="xs">{locale === 'zh-CN' ? `业务延时：${businessStatusDisplay.text}` : `Business latency: ${businessStatusDisplay.text}`}</Text>
    </Stack>
  );
  const visibleLatencyColor = resolveSignalToneColor(visibleLatencyDisplay.tone);
  const proxyModeDisplay =
    !summary?.proxy?.mode || summary.proxy.mode === 'direct' || summary.proxy.mode === 'platform_sticky'
      ? locale === 'zh-CN'
        ? '未设置'
        : 'Not set'
      : summary.proxy.mode;
  const showFixedSecondaryNav = selectedSection !== 'home' && secondaryNavMode === 'fixed';
  const floatingPlatformId = floatingNav?.section === 'platform' ? floatingNav.platformId ?? selectedPlatform : selectedPlatform;
  const floatingPlatformLabel = resolvePlatformLabel(floatingPlatformId);
  const currentMainLabel =
    selectedSection === 'home'
      ? locale === 'zh-CN'
        ? '首页'
        : 'Home'
      : selectedSection === 'platform'
        ? selectedRuntimePlatformLabel
        : selectedSection === 'user'
          ? locale === 'zh-CN'
            ? '用户'
            : 'User'
        : selectedSection === 'settings'
          ? locale === 'zh-CN'
            ? '设置'
            : 'Settings'
          : locale === 'zh-CN'
            ? '团队'
            : 'Teams';
  const navAccentColor = '#228be6';
  const wealthJourneyDay = resolveJourneyDay(firstLoginAt);
  const resolveInstanceStatusLabel = (status: DesktopPlatformInstanceV1['status']) => {
    if (locale === 'zh-CN') {
      switch (status) {
        case 'authenticated':
          return '已登录';
        case 'initialized':
          return '已配置';
        case 'placeholder':
          return '待配置';
        case 'expired':
          return '已失效';
        default:
          return '已停用';
      }
    }

    switch (status) {
      case 'authenticated':
        return 'Signed in';
      case 'initialized':
        return 'Configured';
      case 'placeholder':
        return 'Pending setup';
      case 'expired':
        return 'Expired';
      default:
        return 'Disabled';
    }
  };
  const navActionStyles = (active: boolean, danger = false): CSSProperties => ({
    width: 56,
    height: 56,
    minWidth: 56,
    minHeight: 56,
    borderRadius: 14,
    padding: 0,
    color: active ? '#ffffff' : danger ? 'var(--mantine-color-red-6)' : 'var(--mantine-color-gray-7)',
    background: active ? navAccentColor : 'transparent',
    border: 'none',
    boxShadow: 'none'
  });
  const platformNavActionStyles = (active: boolean, accentColor: string): CSSProperties => ({
    ...navActionStyles(active),
    color: active ? '#ffffff' : 'var(--mantine-color-gray-7)',
    background: active ? accentColor : 'transparent'
  });

  function renderSecondaryNavContent(
    section: SecondaryNavSection,
    options?: { platformId?: string; closeOnSelect?: boolean; showModeToggle?: boolean }
  ) {
    const closeOnSelect = options?.closeOnSelect ?? false;
    const showModeToggle = options?.showModeToggle ?? false;
    const closeIfNeeded = () => {
      if (closeOnSelect) {
        setFloatingNav(null);
      }
    };
    const modeToggle = showModeToggle ? (
      <Tooltip
        label={
          secondaryNavMode === 'fixed'
            ? locale === 'zh-CN'
              ? '已钉住，点击切换为悬浮二级导航'
              : 'Pinned. Click to switch to floating secondary nav'
            : locale === 'zh-CN'
              ? '未钉住，点击切换为固定二级导航'
              : 'Unpinned. Click to switch to fixed secondary nav'
        }
        position="left"
      >
        <ActionIcon size={28} radius="md" variant="subtle" color="gray" onClick={handleToggleSecondaryNavMode}>
          {secondaryNavMode === 'fixed' ? (
            <IconPinned size={16} stroke={1.6} />
          ) : (
            <IconPinnedOff size={16} stroke={1.6} />
          )}
        </ActionIcon>
      </Tooltip>
    ) : null;

    if (section === 'platform') {
      const platformId = options?.platformId ?? selectedPlatform;
      const platformLabel = resolvePlatformLabel(platformId);
      const platformInstances = platformInstanceMap.get(platformId) ?? [];

      return (
        <Stack gap="sm" h="100%">
          <Group justify="space-between">
            <Text c="dimmed" size="xs" fw={700} tt="uppercase">
              {platformLabel}
            </Text>
            {modeToggle}
          </Group>
          <ScrollArea h="100%">
            <Stack gap="xs">
              {platformInstances.map((instance) => (
                <NavLink
                  key={instance.instanceId}
                  active={
                    selectedSection === 'platform' &&
                    selectedPlatform === platformId &&
                    selectedInstanceId === instance.instanceId
                  }
                  label={instance.displayName}
                  description={resolveInstanceStatusLabel(instance.status)}
                  onClick={() => {
                    setSelectedSection('platform');
                    setSelectedPlatform(platformId);
                    setSelectedInstanceId(instance.instanceId);
                    closeIfNeeded();
                  }}
                />
              ))}
            </Stack>
          </ScrollArea>
        </Stack>
      );
    }

    if (section === 'user') {
      return (
        <Stack gap="sm" h="100%">
          <Group justify="space-between" align="center">
            <Text c="dimmed" size="xs" fw={700} tt="uppercase">
              {locale === 'zh-CN' ? '用户信息' : 'User'}
            </Text>
            {modeToggle}
          </Group>
          <Stack gap="xs">
            {USER_NAV.map((item) => (
              <NavLink
                key={item.id}
                active={selectedUserSection === item.id}
                label={item[locale === 'zh-CN' ? 'zh' : 'en']}
                onClick={() => {
                  setSelectedSection('user');
                  setSelectedUserSection(item.id);
                  closeIfNeeded();
                }}
              />
            ))}
          </Stack>
        </Stack>
      );
    }

    if (section === 'settings') {
      return (
        <Stack gap="sm" h="100%">
          <Group justify="space-between" align="center">
            <Text c="dimmed" size="xs" fw={700} tt="uppercase">
              {locale === 'zh-CN' ? '客户端设置' : 'Client Settings'}
            </Text>
            {modeToggle}
          </Group>
          <Stack gap="xs">
            {SETTINGS_NAV.map((item) => (
              <NavLink
                key={item.id}
                active={selectedSettingsSection === item.id}
                label={item[locale === 'zh-CN' ? 'zh' : 'en']}
                onClick={() => {
                  setSelectedSection('settings');
                  setSelectedSettingsSection(item.id);
                  closeIfNeeded();
                }}
              />
            ))}
          </Stack>
        </Stack>
      );
    }

    return (
      <Stack gap="sm" h="100%">
        <Group justify="space-between" align="center">
          <Text c="dimmed" size="xs" fw={700} tt="uppercase">
            {locale === 'zh-CN' ? '团队' : 'Teams'}
          </Text>
          {modeToggle}
        </Group>
        <Stack gap="xs">
          {TEAM_NAV.map((item) => (
            <NavLink
              key={item.id}
              active={selectedTeamSection === item.id}
              label={item[locale === 'zh-CN' ? 'zh' : 'en']}
              onClick={() => {
                setSelectedSection('teams');
                setSelectedTeamSection(item.id);
                closeIfNeeded();
              }}
            />
          ))}
        </Stack>
      </Stack>
    );
  }

  if (!bridge) {
    return (
      <main className="screen-shell">
        <section className="screen-card">
          <h1>KT3 Desktop</h1>
          <p className="muted">preload bridge unavailable</p>
        </section>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="screen-shell login-shell window-drag-region">
        <section className="login-stage window-no-drag">
          <aside className="login-stage__aside">
            <div>
              <p className="eyebrow login-stage__eyebrow">{copy.eyebrow}</p>
              <h1>{copy.title}</h1>
              <p className="muted login-stage__lead">{copy.lead}</p>
            </div>

            <div className="login-stage__chips">
              <span className="status-pill status-pill-blue">{copy.chipAccount}</span>
              <span className="status-pill status-pill-amber">{copy.chipSession}</span>
            </div>

              <div className="login-stage__meta">
                <div className="network-indicator">
                  <span className="network-indicator__value">{resolveNetworkText()}</span>
                </div>
                <span className="login-version">
                  {copy.version} {diagnostics?.appVersion ?? bridge.version}
                </span>
              </div>
          </aside>

          <section className="login-pane">
            <div className="login-window-controls window-no-drag">
              <WindowControlButtons windowBridge={windowBridge} windowState={windowState} />
            </div>
            <form className="login-form" onSubmit={handleLogin}>
              <div className="login-form__toolbar">
                <Group gap="xs" wrap="nowrap">
                  <Menu shadow="md" width={840} position="bottom-start">
                    <Menu.Target>
                      <ActionIcon variant="subtle" color="gray" size={36} aria-label={copy.languageMenu}>
                        <IconLanguage size={18} />
                      </ActionIcon>
                    </Menu.Target>
                    <Menu.Dropdown>
                      <Menu.Label>{copy.languageMenu}</Menu.Label>
                      <LocaleMenuColumns locale={locale} onSelect={setLocale} copy={copy} />
                    </Menu.Dropdown>
                  </Menu>
                  <button className="settings-icon-button" type="button" onClick={() => setIsProxyModalOpen(true)} aria-label={copy.proxySettings}>
                    <span aria-hidden="true">⚙</span>
                  </button>
                </Group>
              </div>

              <label className="field">
                <span>{copy.username}</span>
                <input value={username} onChange={(event) => setUsername(event.target.value)} placeholder={copy.usernamePlaceholder} />
              </label>
              <label className="field">
                <span>{copy.password}</span>
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={copy.passwordPlaceholder}
                />
              </label>

              {error ? <p className="error-message">{error}</p> : null}
              {auth?.lastError && !error ? <p className="error-message">{auth.lastError}</p> : null}

              <div className="login-form__actions">
                <button className="primary-button" type="submit" disabled={submitting}>
                  {submitting ? copy.submitting : copy.submit}
                </button>
                <button className="secondary-button secondary-button-ghost" type="button" onClick={handleReset}>
                  {copy.reset}
                </button>
              </div>
            </form>
          </section>
        </section>

        {isProxyModalOpen ? (
          <div className="modal-backdrop" role="presentation" onClick={() => setIsProxyModalOpen(false)}>
            <section className="modal-card" role="dialog" aria-modal="true" aria-label={copy.proxySettings} onClick={(event) => event.stopPropagation()}>
              <div className="modal-card__header">
                <h2>{copy.proxySettings}</h2>
              </div>
              <div className="modal-card__body">
                <label className="switch-field">
                  <input
                    type="checkbox"
                    checked={proxyDraft.enabled}
                    onChange={(event) => setProxyDraft((current) => ({ ...current, enabled: event.target.checked }))}
                  />
                  <span>{copy.proxyEnabled}</span>
                </label>
                <div className="modal-grid">
                  <label className="field">
                    <span>{copy.proxyProtocol}</span>
                    <select
                      value={proxyDraft.protocol}
                      onChange={(event) =>
                        setProxyDraft((current) => ({
                          ...current,
                          protocol: event.target.value as LoginProxyConfig['protocol']
                        }))
                      }
                    >
                      <option value="http">HTTP</option>
                      <option value="https">HTTPS</option>
                      <option value="socks5">SOCKS5</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>{copy.proxyPort}</span>
                    <input
                      value={proxyDraft.port}
                      onChange={(event) => setProxyDraft((current) => ({ ...current, port: event.target.value }))}
                      placeholder="7890"
                    />
                  </label>
                </div>
                <label className="field">
                  <span>{copy.proxyHost}</span>
                  <input
                    value={proxyDraft.host}
                    onChange={(event) => setProxyDraft((current) => ({ ...current, host: event.target.value }))}
                    placeholder={locale === 'zh-CN' ? '请输入代理地址' : 'Enter proxy host'}
                  />
                </label>
                <div className="modal-grid">
                  <label className="field">
                    <span>{copy.proxyUsername}</span>
                    <input
                      value={proxyDraft.username}
                      onChange={(event) => setProxyDraft((current) => ({ ...current, username: event.target.value }))}
                      placeholder={locale === 'zh-CN' ? '可选' : 'Optional'}
                    />
                  </label>
                  <label className="field">
                    <span>{copy.proxyPassword}</span>
                    <input
                      type="password"
                      value={proxyDraft.password}
                      onChange={(event) => setProxyDraft((current) => ({ ...current, password: event.target.value }))}
                      placeholder={locale === 'zh-CN' ? '可选' : 'Optional'}
                    />
                  </label>
                </div>
              </div>
              <div className="modal-card__actions">
                <button className="secondary-button secondary-button-ghost" type="button" onClick={() => setIsProxyModalOpen(false)}>
                  {copy.cancel}
                </button>
                <button className="primary-button" type="button" onClick={handleSaveProxy}>
                  {copy.save}
                </button>
              </div>
            </section>
          </div>
        ) : null}
      </main>
    );
  }

  return (
    <main className="screen-shell workspace-screen-shell">
      <Box className="workspace-shell workspace-shell-frame" style={{ width: '100vw', height: '100vh', padding: 0, overflow: 'hidden' }}>
        <Box className="workspace-top-shell window-drag-region workspace-header">
          <Box className="workspace-window-controls window-no-drag">
            <WindowControlButtons windowBridge={windowBridge} windowState={windowState} />
          </Box>
          <Box className="workspace-utility-controls window-no-drag">
            <Group gap={6} wrap="nowrap">
              <Tooltip label={isMuted ? '取消静音' : '静音'}>
                <ActionIcon size={42} variant="subtle" color={isMuted ? 'red' : 'gray'} onClick={() => setIsMuted((value) => !value)}>
                  {isMuted ? <IconVolumeOff size={26} stroke={1.35} /> : <IconVolume size={26} stroke={1.35} />}
                </ActionIcon>
              </Tooltip>

              <Menu shadow="md" width={840} position="bottom-start">
                <Menu.Target>
                  <ActionIcon variant="subtle" color="gray" size={42} aria-label={copy.languageMenu}>
                    <IconLanguage size={26} stroke={1.35} />
                  </ActionIcon>
                </Menu.Target>
                <Menu.Dropdown>
                  <Menu.Label>{copy.languageMenu}</Menu.Label>
                  <LocaleMenuColumns locale={locale} onSelect={setLocale} copy={copy} />
                </Menu.Dropdown>
              </Menu>

              <Menu shadow="md" width={260} position="bottom-end">
                <Menu.Target>
                  <Indicator inline processing size={8} offset={5} color="blue">
                    <ActionIcon size={42} variant="subtle" color="gray">
                      <IconBell size={26} stroke={1.35} />
                    </ActionIcon>
                  </Indicator>
                </Menu.Target>
                <Menu.Dropdown>
                  <Menu.Label>{locale === 'zh-CN' ? '平台通知' : 'Announcements'}</Menu.Label>
                  {ANNOUNCEMENTS[locale].map((item) => (
                    <Menu.Item key={item}>{item}</Menu.Item>
                  ))}
                </Menu.Dropdown>
              </Menu>

              <Tooltip label={colorMode === 'light' ? '切换暗色' : '切换亮色'}>
                <ActionIcon size={42} variant="subtle" color="gray" onClick={() => setColorMode((value) => (value === 'light' ? 'dark' : 'light'))}>
                  {colorMode === 'light' ? <IconMoon size={26} stroke={1.35} /> : <IconSunHigh size={26} stroke={1.35} />}
                </ActionIcon>
              </Tooltip>
            </Group>
          </Box>
          <Box className="workspace-branding" pl={16} pr={8}>
            <Group gap={12} wrap="nowrap">
              <Box
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 11,
                  background: 'var(--mantine-color-blue-light)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--mantine-color-blue-6)',
                  flexShrink: 0
                }}
              >
                <IconSparkles size={24} stroke={1.8} />
              </Box>
              <Text fw={800} style={{ fontSize: 24, lineHeight: 1.04 }}>
                {locale === 'zh-CN'
                  ? '控天AI智能拓客'
                  : 'Kontian AI Smart Growth'}
              </Text>
            </Group>
          </Box>
        </Box>

        <Box className="workspace-content-shell">
          <Box className="workspace-content-main">
            <Box
              className="workspace-primary-nav"
              onMouseEnter={secondaryNavMode === 'floating' ? clearFloatingNavCloseTimer : undefined}
              onMouseLeave={secondaryNavMode === 'floating' ? scheduleFloatingNavClose : undefined}
            >
            <Stack gap="xs" align="center" className="workspace-primary-nav__top">
              <Tooltip label={locale === 'zh-CN' ? '首页' : 'Home'} position="right">
                <ActionIcon
                  size={56}
                  radius="md"
                  variant="transparent"
                  style={navActionStyles(selectedSection === 'home')}
                  onClick={() => {
                    setSelectedSection('home');
                    setFloatingNav(null);
                  }}
                >
                  <PlatformGlyph
                    label={locale === 'zh-CN' ? '首页' : 'Home'}
                    asset={homeIcon}
                    Icon={IconHome2}
                    size={40}
                    active={false}
                    accentColor={navAccentColor}
                    scale={1.14}
                  />
                </ActionIcon>
              </Tooltip>

              {primaryPlatformNav.map((platform) => {
                const active = selectedSection === 'platform' && selectedPlatform === platform.id;
                return (
                  <Box key={platform.id}>
                    <Indicator label={platform.count} size={16} disabled={platform.count <= 0}>
                      <ActionIcon
                        className="workspace-platform-nav-action"
                        data-active={active ? 'true' : 'false'}
                        size={56}
                        radius="md"
                        variant="transparent"
                        style={{
                          ...platformNavActionStyles(active, platform.brandColor ?? navAccentColor),
                          ['--platform-nav-accent' as string]: platform.brandColor ?? navAccentColor,
                          ['--platform-nav-hover' as string]: hexToRgba(platform.brandColor ?? navAccentColor, 0.14)
                        }}
                        onMouseEnter={() => {
                          if (secondaryNavMode === 'floating') {
                            if (floatingNav?.pinned && floatingNav.section === 'platform' && floatingNav.platformId === platform.id) {
                              return;
                            }
                            openFloatingNav('platform', { platformId: platform.id, pinned: false });
                          }
                        }}
                        onClick={() => {
                          if (secondaryNavMode === 'floating') {
                            togglePinnedFloatingNav('platform', { platformId: platform.id });
                          } else {
                            setSelectedPlatform(platform.id);
                            setSelectedSection('platform');
                            setFloatingNav(null);
                          }
                        }}
                      >
                        <PlatformGlyph
                          label={platform.label}
                          asset={platform.brandAsset}
                          Icon={platform.icon}
                          size={40}
                          active={active}
                          accentColor={navAccentColor}
                          scale={1.12}
                        />
                      </ActionIcon>
                    </Indicator>
                  </Box>
                );
              })}
            </Stack>

            <Stack gap="xs" align="center" className="workspace-primary-nav__bottom">
              <Tooltip label={locale === 'zh-CN' ? '用户信息' : 'User'} position="right">
                <ActionIcon
                  size={56}
                  radius="md"
                  variant="transparent"
                  style={navActionStyles(selectedSection === 'user')}
                  onMouseEnter={() => {
                    if (secondaryNavMode === 'floating') {
                      if (floatingNav?.pinned && floatingNav.section === 'user') {
                        return;
                      }
                      openFloatingNav('user', { pinned: false });
                    }
                  }}
                  onClick={() => {
                    if (secondaryNavMode === 'floating') {
                      togglePinnedFloatingNav('user');
                    } else {
                      setSelectedSection('user');
                      setFloatingNav(null);
                    }
                  }}
                >
                  <IconUserCircle size={40} stroke={1.35} style={{ color: selectedSection === 'user' ? '#ffffff' : undefined }} />
                </ActionIcon>
              </Tooltip>

              <Tooltip label={locale === 'zh-CN' ? '设置' : 'Settings'} position="right">
                <ActionIcon
                  size={56}
                  radius="md"
                  variant="transparent"
                  style={navActionStyles(selectedSection === 'settings')}
                  onMouseEnter={() => {
                    if (secondaryNavMode === 'floating') {
                      if (floatingNav?.pinned && floatingNav.section === 'settings') {
                        return;
                      }
                      openFloatingNav('settings', { pinned: false });
                    }
                  }}
                  onClick={() => {
                    if (secondaryNavMode === 'floating') {
                      togglePinnedFloatingNav('settings');
                    } else {
                      setSelectedSection('settings');
                      setFloatingNav(null);
                    }
                  }}
                >
                  <IconSettings size={40} stroke={1.35} style={{ color: selectedSection === 'settings' ? '#ffffff' : undefined }} />
                </ActionIcon>
              </Tooltip>

              <Tooltip label={locale === 'zh-CN' ? '团队' : 'Teams'} position="right">
                <ActionIcon
                  size={56}
                  radius="md"
                  variant="transparent"
                  style={navActionStyles(selectedSection === 'teams')}
                  onMouseEnter={() => {
                    if (secondaryNavMode === 'floating') {
                      if (floatingNav?.pinned && floatingNav.section === 'teams') {
                        return;
                      }
                      openFloatingNav('teams', { pinned: false });
                    }
                  }}
                  onClick={() => {
                    if (secondaryNavMode === 'floating') {
                      togglePinnedFloatingNav('teams');
                    } else {
                      setSelectedSection('teams');
                      setFloatingNav(null);
                    }
                  }}
                >
                  <IconUsersGroup size={40} stroke={1.35} style={{ color: selectedSection === 'teams' ? '#ffffff' : undefined }} />
                </ActionIcon>
              </Tooltip>
            </Stack>
            </Box>
            <Box className="workspace-center-shell">
              {secondaryNavMode === 'floating' && floatingNav ? (
                <Box
                  className="workspace-floating-secondary-nav"
                  style={{ width: secondaryNavWidth }}
                  onMouseEnter={clearFloatingNavCloseTimer}
                  onMouseLeave={() => {
                    if (floatingNav.pinned) {
                      return;
                    }
                    closeFloatingNav(true);
                  }}
                >
                  <Box className="workspace-secondary-nav" p="sm">
                    {renderSecondaryNavContent(floatingNav.section, {
                      platformId: floatingNav.section === 'platform' ? floatingNav.platformId ?? selectedPlatform : undefined,
                      closeOnSelect: true,
                      showModeToggle: true
                    })}
                  </Box>
                  <Box
                    className="workspace-secondary-nav-resize-handle"
                    role="separator"
                    aria-orientation="vertical"
                    aria-label={locale === 'zh-CN' ? '调整二级导航宽度' : 'Resize secondary navigation'}
                    onMouseDown={handleSecondaryNavResizeMouseDown}
                  />
                </Box>
              ) : null}
              <Box
                className="workspace-middle-shell"
                style={{
                  gridTemplateColumns: showFixedSecondaryNav ? `${secondaryNavWidth}px minmax(0, 1fr)` : 'minmax(0, 1fr)'
                }}
              >
                {showFixedSecondaryNav ? (
                  <Box className="workspace-secondary-nav workspace-secondary-nav--resizable" p="sm">
                    {renderSecondaryNavContent(selectedSection as SecondaryNavSection, {
                      platformId: selectedSection === 'platform' ? selectedPlatform : undefined,
                      showModeToggle: true
                    })}
                    <Box
                      className="workspace-secondary-nav-resize-handle"
                      role="separator"
                      aria-orientation="vertical"
                      aria-label={locale === 'zh-CN' ? '调整二级导航宽度' : 'Resize secondary navigation'}
                      onMouseDown={handleSecondaryNavResizeMouseDown}
                    />
                  </Box>
                ) : null}
                <Box className={selectedSection === 'platform' ? 'workspace-center-pane workspace-center-pane--platform' : 'workspace-center-pane'}>
                  {selectedSection === 'platform' ? (
                    <Paper withBorder className="platform-workspace-shell" style={{ overflow: 'hidden' }}>
                      {!selectedInstance ? (
                        <Box p="md" className="native-stage__empty-state">
                          <Card withBorder maw={460}>
                            <Text fw={600}>
                              {locale === 'zh-CN'
                                ? `新增 ${selectedRuntimePlatformLabel} 端口`
                                : `Add ${selectedRuntimePlatformLabel} port`}
                            </Text>
                            <Text size="sm" c="dimmed" mt="xs">
                              {locale === 'zh-CN'
                                ? '当前平台还没有已配置端口。新增端口后会自动打开对应平台的 Web 登录页。'
                                : 'This platform has no configured port yet. Add one and the corresponding platform web login page will open automatically.'}
                            </Text>
                            <Group mt="md">
                              <button
                                className="primary-button"
                                type="button"
                                onClick={() => openCreatePlatformPortDialog(selectedPlatform)}
                              >
                                {locale === 'zh-CN' ? '新增端口' : 'Add port'}
                              </button>
                            </Group>
                          </Card>
                        </Box>
                      ) : null}
                      {selectedInstance && !platformPortDialog ? (
                        <Box ref={platformWebviewHostRef} className="native-stage__viewport native-stage__viewport--fill">
                          <Box className="native-stage__placeholder">
                            <Text size="sm" c="dimmed">
                              {locale === 'zh-CN'
                                ? `正在打开 ${selectedRuntimePlatformLabel} 平台主页...`
                                : `Opening ${selectedRuntimePlatformLabel} homepage...`}
                            </Text>
                          </Box>
                        </Box>
                      ) : null}
                    </Paper>
                  ) : (
                  <Stack gap="md" h="100%">
                    {selectedSection === 'home' ? (
                      <>
                        <Box className="home-hero">
                          <Text className="home-hero__title">
                            {locale === 'zh-CN'
                              ? `今天是不断变富有的第${wealthJourneyDay}天`
                              : `Today is day ${wealthJourneyDay} of getting wealthier`}
                          </Text>
                          <Divider className="home-hero__divider" />
                          <Box className="home-hero__meta">
                            <Box className="home-hero__primary">
                              <Text className="home-hero__primary-label">{entitlementPrimaryLabel}</Text>
                              <Text className="home-hero__primary-value">{entitlementPrimaryValue}</Text>
                            </Box>
                            <Group gap="sm" className="home-hero__metrics" wrap="nowrap">
                              {homeHeaderMetrics.map((metric) => (
                                <Box key={metric.id} className="home-hero__metric">
                                  <Text className="home-hero__metric-value">{metric.value}</Text>
                                  <Text className="home-hero__metric-label">{metric.label}</Text>
                                </Box>
                              ))}
                            </Group>
                          </Box>
                        </Box>

                        <Box className="home-section">
                          <MobileSectionTitle className="mobile-section-title--section" title={workspaceCopy.platformLabel} />
                          <Divider className="home-section__divider" />
                          <SimpleGrid cols={5} spacing={10}>
                            {homeSocialPlatformCards.map((platform) => (
                              <Card
                                key={platform.id}
                                padding={10}
                                className="home-platform-card"
                                style={{ cursor: 'pointer' }}
                                onClick={() => {
                                  openPlatformWorkspace(platform.id);
                                }}
                              >
                                <Group justify="space-between" align="flex-start">
                                  <Text fw={700} className="home-platform-card__title">
                                    {platform.label}
                                  </Text>
                                  {platform.count > 0 ? <Badge variant="outline">{platform.count}</Badge> : null}
                                </Group>
                                <Group justify="center" py={4}>
                                  <div className="home-platform-card__split-stage">
                                    <div className="home-platform-card__primary">
                                      <Box
                                        className="home-platform-card__icon-shell"
                                        style={{
                                          width: 56,
                                          height: 56,
                                          borderRadius: 15,
                                          background: 'var(--mantine-color-gray-0)',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          boxShadow: 'inset 0 0 0 1px var(--mantine-color-gray-2)'
                                        }}
                                      >
                                        <PlatformGlyph
                                          label={platform.label}
                                          asset={platform.brandAsset}
                                          Icon={platform.icon}
                                          size={36}
                                        />
                                      </Box>
                                    </div>
                                    <div className="home-platform-card__actions">
                                      <button
                                        className="home-platform-card__action home-platform-card__action--home"
                                        type="button"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          openPlatformWorkspace(platform.id);
                                        }}
                                      >
                                        <span className="home-platform-card__action-shell">
                                          <PlatformGlyph
                                            label={platform.label}
                                            asset={platform.brandAsset}
                                            Icon={platform.icon}
                                            size={36}
                                          />
                                        </span>
                                        <span className="home-platform-card__action-label">
                                          {locale === 'zh-CN' ? '平台主页' : 'Platform'}
                                        </span>
                                      </button>
                                      <button
                                        className="home-platform-card__action home-platform-card__action--add"
                                        type="button"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          openCreatePlatformPortDialog(platform.id);
                                        }}
                                        >
                                          <span className="home-platform-card__action-shell home-platform-card__action-shell--add">
                                          <IconPlus size={28} stroke={2.05} />
                                        </span>
                                        <span className="home-platform-card__action-label">
                                          {locale === 'zh-CN' ? '新增端口' : 'Add port'}
                                        </span>
                                      </button>
                                    </div>
                                  </div>
                                </Group>
                              </Card>
                            ))}
                          </SimpleGrid>
                        </Box>

                        <Box className="home-section">
                          <MobileSectionTitle
                            className="mobile-section-title--section"
                            icon={<IconSparkles size={16} stroke={1.6} />}
                            title={workspaceCopy.toolsLabel}
                          />
                          <Divider className="home-section__divider" />
                          <SimpleGrid cols={4} spacing={10}>
                            {homeToolCards.map((platform) => (
                              <Card
                                key={platform.id}
                                padding={10}
                                className="home-tool-card"
                              >
                                <Group justify="space-between" align="flex-start">
                                  <Text fw={700}>{platform.label}</Text>
                                  {platform.count > 0 ? <Badge variant="outline">{platform.count}</Badge> : null}
                                </Group>
                                <Group justify="center" py={4}>
                                  <Box
                                    className="home-tool-card__icon-shell"
                                    style={{
                                      width: 56,
                                      height: 56,
                                      borderRadius: 15,
                                      background: 'var(--mantine-color-gray-0)',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      boxShadow: 'inset 0 0 0 1px var(--mantine-color-gray-2)'
                                    }}
                                  >
                                    <PlatformGlyph
                                      label={platform.label}
                                      asset={platform.brandAsset}
                                      Icon={platform.icon}
                                      size={36}
                                    />
                                  </Box>
                                </Group>
                              </Card>
                            ))}
                          </SimpleGrid>
                        </Box>
                      </>
                    ) : null}

                    {selectedSection === 'user' ? (
                      <>
                        <Paper withBorder p="lg">
                          <MobileSectionTitle
                            className="mobile-section-title--page"
                            icon={<IconUserCircle size={18} stroke={1.55} />}
                            title={locale === 'zh-CN' ? '用户工作区' : 'User Workspace'}
                          />
                          <Text c="dimmed" mt="sm">
                            {locale === 'zh-CN'
                              ? '用户信息不再通过弹出菜单承载，而是进入独立工作区，通过二级菜单查看基本信息、作业信息和会话信息。'
                              : 'User information now lives in a dedicated workspace instead of a popup menu.'}
                          </Text>
                        </Paper>
                        <Paper withBorder p="lg" style={{ flex: 1 }}>
                          <Text fw={700}>{currentUserLabel}</Text>
                          <Stack gap="sm" mt="sm">
                            <Group justify="space-between">
                              <Text c="dimmed">{locale === 'zh-CN' ? '用户名' : 'Username'}</Text>
                              <Text>{auth?.username ?? summary?.auth?.username ?? '-'}</Text>
                            </Group>
                            <Group justify="space-between">
                              <Text c="dimmed">{locale === 'zh-CN' ? '运行模式' : 'Runtime Mode'}</Text>
                              <Text>{summary?.options.runtimeMode === 'private' ? workspaceCopy.privateMode : workspaceCopy.officialMode}</Text>
                            </Group>
                            <Group justify="space-between">
                              <Text c="dimmed">{locale === 'zh-CN' ? '翻译提供方' : 'Translation Provider'}</Text>
                              <Text>{summary?.translation?.defaultProvider ?? '-'}</Text>
                            </Group>
                            <Group justify="space-between">
                              <Text c="dimmed">{locale === 'zh-CN' ? '设备 ID' : 'Device ID'}</Text>
                              <Text>{summary?.identity.deviceId ?? '-'}</Text>
                            </Group>
                          </Stack>
                        </Paper>
                      </>
                    ) : null}

                    {selectedSection === 'settings' ? (
                      <>
                        <Paper withBorder p="lg">
                          <MobileSectionTitle
                            className="mobile-section-title--page"
                            icon={<IconSettings size={18} stroke={1.55} />}
                            title={locale === 'zh-CN' ? '客户端设置' : 'Client Settings'}
                          />
                          <Text c="dimmed" mt="sm">
                            {locale === 'zh-CN'
                              ? '这里承载客户端全局设置，不进入平台内设置，也不展示监管和私有化管理。'
                              : 'This workspace holds client-wide settings only, not platform-internal settings or supervision views.'}
                          </Text>
                        </Paper>
                        <Paper withBorder p="lg" style={{ flex: 1 }}>
                          <Text fw={700}>{currentSettingsLabel}</Text>
                          <Text c="dimmed" mt="sm">
                            {selectedSettingsSection === 'network'
                              ? locale === 'zh-CN'
                                ? '网络与代理设置会落在这里。'
                                : 'Network and proxy settings will live here.'
                              : selectedSettingsSection === 'appearance'
                                ? locale === 'zh-CN'
                                  ? '外观与语言设置会落在这里。'
                                  : 'Appearance and locale settings will live here.'
                                : selectedSettingsSection === 'notifications'
                                  ? locale === 'zh-CN'
                                    ? '通知与声音设置会落在这里。'
                                    : 'Notification and audio settings will live here.'
                                  : locale === 'zh-CN'
                                    ? '快捷键设置会落在这里。'
                                    : 'Shortcut settings will live here.'}
                          </Text>
                        </Paper>
                      </>
                    ) : null}

                    {selectedSection === 'teams' ? (
                      <>
                        <Paper withBorder p="lg">
                          <MobileSectionTitle
                            className="mobile-section-title--page"
                            icon={<IconUsersGroup size={18} stroke={1.55} />}
                            title={locale === 'zh-CN' ? '团队工作区' : 'Team Workspace'}
                          />
                          <Text c="dimmed" mt="sm">
                            {locale === 'zh-CN'
                              ? '团队模块暂时只展示基本信息和基础管理入口，不展开复杂作业统计。'
                              : 'The team workspace currently shows only basic information and entry actions.'}
                          </Text>
                        </Paper>
                        <Paper withBorder p="lg" style={{ flex: 1 }}>
                          <Stack gap="sm">
                            <Group justify="space-between">
                              <Text c="dimmed">{locale === 'zh-CN' ? '当前分组' : 'Current Group'}</Text>
                              <Text>{currentTeamLabel}</Text>
                            </Group>
                            <Group justify="space-between">
                              <Text c="dimmed">{locale === 'zh-CN' ? '负责人' : 'Owner'}</Text>
                              <Text>{auth?.username ?? '-'}</Text>
                            </Group>
                            <Group justify="space-between">
                              <Text c="dimmed">{locale === 'zh-CN' ? '成员数量' : 'Member Count'}</Text>
                              <Text>18</Text>
                            </Group>
                            <Group justify="space-between">
                              <Text c="dimmed">{locale === 'zh-CN' ? '当前角色' : 'Role'}</Text>
                              <Text>
                                {selectedTeamSection === 'owner'
                                  ? locale === 'zh-CN'
                                    ? '负责人'
                                    : 'Owner'
                                  : selectedTeamSection === 'admin'
                                    ? locale === 'zh-CN'
                                      ? '管理员'
                                      : 'Admin'
                                    : locale === 'zh-CN'
                                      ? '成员'
                                      : 'Member'}
                              </Text>
                            </Group>
                          </Stack>
                        </Paper>
                      </>
                    ) : null}
                  </Stack>
                  )}
                </Box>
              </Box>
            </Box>

            <Box className="workspace-aside-shell" p="sm">
              <ScrollArea h="100%">
                <Stack gap="sm">
                  {selectedSection === 'home' ? (
                    <>
                      <Card withBorder>
                        <MobileSectionTitle
                          className="mobile-section-title--card"
                          icon={<IconUserCircle size={16} stroke={1.55} />}
                          title={locale === 'zh-CN' ? '今日概览' : 'Today Overview'}
                        />
                        <Stack gap="xs" mt="sm">
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {locale === 'zh-CN' ? '当前账号' : 'Current Account'}
                            </Text>
                            <Text size="sm">{auth?.username ?? summary?.auth?.username ?? '-'}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {locale === 'zh-CN' ? '当前团队' : 'Current Team'}
                            </Text>
                            <Text size="sm">{locale === 'zh-CN' ? '公司团队111' : 'Company Team 111'}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {locale === 'zh-CN' ? '已开通平台' : 'Opened Platforms'}
                            </Text>
                            <Text size="sm">{registeredPlatforms.length}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {locale === 'zh-CN' ? '消费模式' : 'Consume Mode'}
                            </Text>
                            <Text size="sm">{entitlementModeLabel}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {entitlementPrimaryLabel}
                            </Text>
                            <Text size="sm">{entitlementPrimaryValue}</Text>
                          </Group>
                        </Stack>
                      </Card>
                      <Card withBorder>
                        <MobileSectionTitle
                          className="mobile-section-title--card"
                          icon={<IconBell size={16} stroke={1.55} />}
                          title={locale === 'zh-CN' ? '平台通知 / 公告' : 'Announcements'}
                        />
                        <Stack gap={6} mt="sm">
                          {ANNOUNCEMENTS[locale].map((item) => (
                            <Text key={item} size="sm">
                              {item}
                            </Text>
                          ))}
                        </Stack>
                      </Card>
                      <Card withBorder>
                        <MobileSectionTitle
                          className="mobile-section-title--card"
                          icon={<IconSparkles size={16} stroke={1.55} />}
                          title={locale === 'zh-CN' ? '快捷入口' : 'Quick Entry'}
                        />
                        <Stack gap={6} mt="sm">
                          <Text size="sm">{locale === 'zh-CN' ? '最近使用平台' : 'Recent Platforms'}</Text>
                          <Text size="sm">{locale === 'zh-CN' ? '团队工作区' : 'Team Workspace'}</Text>
                          <Text size="sm">{locale === 'zh-CN' ? '客户端设置' : 'Client Settings'}</Text>
                        </Stack>
                      </Card>
                    </>
                  ) : null}

                  {selectedSection === 'platform' ? (
                    <>
                      <Card withBorder>
                        <Text fw={700}>{locale === 'zh-CN' ? '当前平台信息' : 'Current Platform'}</Text>
                        <Stack gap="xs" mt="sm">
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {locale === 'zh-CN' ? '平台' : 'Platform'}
                            </Text>
                            <Text size="sm">{selectedRuntimePlatformLabel}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {locale === 'zh-CN' ? '当前端口' : 'Current Port'}
                            </Text>
                            <Text size="sm">{selectedPortLabel}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {workspaceCopy.injection}
                            </Text>
                            <Text size="sm">{coveredPlatforms.includes(selectedPlatform) ? workspaceCopy.seamReady : workspaceCopy.seamPending}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {workspaceCopy.lifecycle}
                            </Text>
                            <Text size="sm">{selectedPlugin?.lifecycleStages.length ?? 0} stages</Text>
                          </Group>
                          <Group justify="space-between" align="flex-start">
                            <Text size="sm" c="dimmed">
                              {locale === 'zh-CN' ? '主页' : 'Home URL'}
                            </Text>
                            <Text size="sm" ta="right" maw={160}>
                              {selectedInstance?.sourceUrl ?? PORT_SOURCE_URLS[selectedPlatform] ?? '-'}
                            </Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {workspaceCopy.pipelineState}
                            </Text>
                            <Text size="sm">{summary?.conversationPipeline.eventCount ?? 0}</Text>
                          </Group>
                        </Stack>
                      </Card>

                      <Card withBorder>
                        <Text fw={700}>{workspaceCopy.replySuggestions}</Text>
                        <Stack gap={6} mt="sm">
                          {workspaceCopy.suggestionItems.map((item) => (
                            <Text key={item} size="sm">
                              {item}
                            </Text>
                          ))}
                        </Stack>
                      </Card>

                      <Card withBorder>
                        <Text fw={700}>{workspaceCopy.contactProfile}</Text>
                        <Text size="sm" c="dimmed" mt="sm">
                          {workspaceCopy.profileSummary}
                        </Text>
                        <Text size="sm" c="dimmed" mt="xs">
                          {workspaceCopy.profileDetail}
                        </Text>
                      </Card>

                      <Card withBorder>
                        <Text fw={700}>{workspaceCopy.quickActions}</Text>
                        <Stack gap={6} mt="sm">
                          {selectedInstance ? (
                            <Text size="sm" style={{ cursor: 'pointer' }} onClick={() => openEditPlatformPortDialog(selectedInstance)}>
                              {locale === 'zh-CN' ? '端口设置' : 'Port settings'}
                            </Text>
                          ) : null}
                          {selectedInstance ? (
                            <Text size="sm" c="red" style={{ cursor: 'pointer' }} onClick={() => openArchivePlatformPortDialog(selectedInstance)}>
                              {locale === 'zh-CN' ? '停用端口' : 'Disable port'}
                            </Text>
                          ) : null}
                          {workspaceCopy.quickActionsItems.map((item) => (
                            <Text key={item} size="sm">
                              {item}
                            </Text>
                          ))}
                        </Stack>
                      </Card>
                    </>
                  ) : null}

                  {selectedSection === 'user' ? (
                    <>
                      <Card withBorder>
                        <Text fw={700}>{locale === 'zh-CN' ? '账号摘要' : 'Account Summary'}</Text>
                        <Stack gap="xs" mt="sm">
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {locale === 'zh-CN' ? '账号' : 'Account'}
                            </Text>
                            <Text size="sm">{auth?.username ?? summary?.auth?.username ?? '-'}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {locale === 'zh-CN' ? '登录状态' : 'Status'}
                            </Text>
                            <Text size="sm">{auth?.status ?? '-'}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {locale === 'zh-CN' ? '当前角色' : 'Current Scope'}
                            </Text>
                            <Text size="sm">{currentUserLabel}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {locale === 'zh-CN' ? '消费模式' : 'Consume Mode'}
                            </Text>
                            <Text size="sm">{entitlementModeLabel}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {entitlementPrimaryLabel}
                            </Text>
                            <Text size="sm">{entitlementPrimaryValue}</Text>
                          </Group>
                        </Stack>
                      </Card>
                      <Card withBorder>
                        <Text fw={700}>{locale === 'zh-CN' ? '工作区状态' : 'Workspace State'}</Text>
                        <Stack gap={6} mt="sm">
                          <Text size="sm">{workspaceCopy.translationProvider}: {summary?.translation?.defaultProvider ?? '-'}</Text>
                    <Text size="sm">{workspaceCopy.proxyMode}: {proxyModeDisplay}</Text>
                          <Text size="sm">{workspaceCopy.injection}: {workspaceCopy.seamPending}</Text>
                        </Stack>
                      </Card>
                    </>
                  ) : null}

                  {selectedSection === 'settings' ? (
                    <>
                      <Card withBorder>
                        <Text fw={700}>{locale === 'zh-CN' ? '当前设置分组' : 'Current Setting Group'}</Text>
                        <Text size="sm" mt="sm">
                          {currentSettingsLabel}
                        </Text>
                      </Card>
                      <Card withBorder>
                        <Text fw={700}>{locale === 'zh-CN' ? '说明' : 'Notes'}</Text>
                        <Text size="sm" c="dimmed" mt="sm">
                          {locale === 'zh-CN'
                            ? '设置只承载客户端全局配置，例如网络与代理、外观与语言、通知与声音、快捷键。'
                            : 'Settings only contain client-wide configuration such as network, appearance, notifications, and shortcuts.'}
                        </Text>
                      </Card>
                    </>
                  ) : null}

                  {selectedSection === 'teams' ? (
                    <>
                      <Card withBorder>
                        <Text fw={700}>{locale === 'zh-CN' ? '团队基本信息' : 'Team Basics'}</Text>
                        <Stack gap="xs" mt="sm">
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {locale === 'zh-CN' ? '当前入口' : 'Current Group'}
                            </Text>
                            <Text size="sm">{currentTeamLabel}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {locale === 'zh-CN' ? '负责人' : 'Owner'}
                            </Text>
                            <Text size="sm">{auth?.username ?? '-'}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {locale === 'zh-CN' ? '成员数' : 'Members'}
                            </Text>
                            <Text size="sm">18</Text>
                          </Group>
                        </Stack>
                      </Card>
                      <Card withBorder>
                        <Text fw={700}>{locale === 'zh-CN' ? '团队操作' : 'Team Actions'}</Text>
                        <Stack gap={6} mt="sm">
                          <Text size="sm">{locale === 'zh-CN' ? '创建团队' : 'Create team'}</Text>
                          <Text size="sm">{locale === 'zh-CN' ? '创建成员' : 'Create member'}</Text>
                          <Text size="sm">{locale === 'zh-CN' ? '设置管理员' : 'Set administrators'}</Text>
                        </Stack>
                      </Card>
                    </>
                  ) : null}
                </Stack>
              </ScrollArea>
            </Box>
          </Box>

          <Box className="workspace-bottom-shell">
            <Box className="workspace-bottom-scroll">
              <Group className="workspace-statusbar" h="100%" wrap="nowrap" style={{ minWidth: 1120 }}>
                <Group gap={10} wrap="nowrap" className="workspace-statusbar__segment">
                  <Tooltip label={networkTooltipLabel} withArrow openDelay={120}>
                    <Box className="workspace-statusbar__network" style={{ color: visibleLatencyColor }}>
                      <NetworkSignalIcon
                        bars={visibleLatencyDisplay.bars}
                        tone={visibleLatencyDisplay.tone}
                        showOffline={visibleLatencyDisplay.showOffline}
                        animated={visibleLatencyDisplay.animated}
                        size={24}
                        title={visibleLatencyDisplay.title}
                      />
                      <Text className="workspace-statusbar__network-value" size="sm">
                        {visibleLatencyDisplay.text}
                      </Text>
                    </Box>
                  </Tooltip>
                  <Text className="workspace-statusbar__separator" size="sm">|</Text>
                  <Text className="workspace-statusbar__item" size="sm">
                    <Text span className="workspace-statusbar__label">{locale === 'zh-CN' ? '代理' : 'Proxy'}</Text>
                    <Text span className="workspace-statusbar__value">{proxyModeDisplay}</Text>
                  </Text>
                  <Text className="workspace-statusbar__separator" size="sm">|</Text>
                  <Text className="workspace-statusbar__item" size="sm">
                    <Text span className="workspace-statusbar__label">{copy.version}</Text>
                    <Text span className="workspace-statusbar__value">{diagnostics?.appVersion ?? bridge.version}</Text>
                  </Text>
                </Group>

                <Group gap={10} wrap="nowrap" className="workspace-statusbar__segment">
                  <Text className="workspace-statusbar__item" size="sm">
                    <Text span className="workspace-statusbar__value">{currentMainLabel}</Text>
                  </Text>
                  {selectedSection === 'platform' ? (
                    <>
                      <Text className="workspace-statusbar__separator" size="sm">|</Text>
                      <Text className="workspace-statusbar__item" size="sm">
                        <Text span className="workspace-statusbar__label">{locale === 'zh-CN' ? '端口' : 'Port'}</Text>
                        <Text span className="workspace-statusbar__value">{selectedPortLabel}</Text>
                      </Text>
                    </>
                  ) : null}
                  <Text className="workspace-statusbar__separator" size="sm">|</Text>
                  <Text className="workspace-statusbar__item" size="sm">
                    <Text span className="workspace-statusbar__label">{locale === 'zh-CN' ? '账号' : 'Account'}</Text>
                    <Text span className="workspace-statusbar__value">{auth?.username ?? summary?.auth?.username ?? '-'}</Text>
                  </Text>
                </Group>

                <Group gap={10} wrap="nowrap" className="workspace-statusbar__segment">
                  <Text className="workspace-statusbar__item" size="sm">
                    <Text span className="workspace-statusbar__label">{locale === 'zh-CN' ? '认证' : 'Auth'}</Text>
                    <Text span className="workspace-statusbar__value">{auth?.status ?? '-'}</Text>
                  </Text>
                  <Text className="workspace-statusbar__separator" size="sm">|</Text>
                  <Text className="workspace-statusbar__item" size="sm">
                    <Text span className="workspace-statusbar__label">{workspaceCopy.injection}</Text>
                    <Text span className="workspace-statusbar__value">
                      {selectedSection === 'platform' && coveredPlatforms.includes(selectedPlatform) ? workspaceCopy.seamReady : workspaceCopy.seamPending}
                    </Text>
                  </Text>
                </Group>
              </Group>
            </Box>
          </Box>
          {platformPortDialog ? (
            <div className="modal-backdrop" role="presentation" onClick={closePlatformPortDialog}>
              <section
                className={`modal-card modal-card--compact window-no-drag${isDraggingPlatformPortDialog ? ' is-dragging' : ''}`}
                role="dialog"
                aria-modal="true"
                aria-label={
                  platformPortDialog.type === 'create'
                    ? locale === 'zh-CN'
                      ? `新增${resolvePlatformLabel(platformPortDialog.platformId)}端口`
                      : `Add ${resolvePlatformLabel(platformPortDialog.platformId)} port`
                    : platformPortDialog.type === 'edit'
                      ? locale === 'zh-CN'
                        ? `${resolvePlatformLabel(platformPortDialog.platformId)}端口设置`
                        : `${resolvePlatformLabel(platformPortDialog.platformId)} port settings`
                      : locale === 'zh-CN'
                        ? `停用${resolvePlatformLabel(platformPortDialog.platformId)}端口`
                        : `Disable ${resolvePlatformLabel(platformPortDialog.platformId)} port`
                }
                onClick={(event) => event.stopPropagation()}
                style={{ transform: `translate3d(${platformPortDialogOffset.x}px, ${platformPortDialogOffset.y}px, 0)` }}
              >
                <div className="modal-card__header modal-card__header--draggable" onMouseDown={handlePlatformPortDialogHeaderMouseDown}>
                  <h2>
                    {platformPortDialog.type === 'create'
                      ? locale === 'zh-CN'
                        ? `新增 ${resolvePlatformLabel(platformPortDialog.platformId)} 端口`
                        : `Add ${resolvePlatformLabel(platformPortDialog.platformId)} port`
                      : platformPortDialog.type === 'edit'
                        ? locale === 'zh-CN'
                          ? `${resolvePlatformLabel(platformPortDialog.platformId)} 端口设置`
                          : `${resolvePlatformLabel(platformPortDialog.platformId)} port settings`
                        : locale === 'zh-CN'
                          ? `停用 ${resolvePlatformLabel(platformPortDialog.platformId)} 端口`
                          : `Disable ${resolvePlatformLabel(platformPortDialog.platformId)} port`}
                  </h2>
                </div>
                <div className="modal-card__body">
                  {platformPortDialog.type === 'archive' ? (
                    <Text c="dimmed">
                      {locale === 'zh-CN'
                        ? `停用后，该端口会从首页和一级导航中隐藏。确认停用“${platformPortDraft.displayName}”吗？`
                        : `Disabling will hide this port from home and primary navigation. Disable "${platformPortDraft.displayName}"?`}
                    </Text>
                  ) : (
                    <Stack gap="md">
                      <div className="modal-section-title">{locale === 'zh-CN' ? '基础设置' : 'Basic settings'}</div>
                      <label className="field">
                        <span>{locale === 'zh-CN' ? '备注' : 'Remark'}</span>
                        <div className="field-inline">
                          <input
                            value={platformPortDraft.displayName}
                            onChange={(event) =>
                              setPlatformPortDraft((current) => ({
                                ...current,
                                displayName: event.target.value
                              }))
                            }
                            placeholder={locale === 'zh-CN' ? '请输入端口备注' : 'Enter port remark'}
                          />
                          <input
                            className="field-color-input"
                            type="color"
                            value={platformPortDraft.remarkColor}
                            onChange={(event) =>
                              setPlatformPortDraft((current) => ({
                                ...current,
                                remarkColor: event.target.value
                              }))
                            }
                            aria-label={locale === 'zh-CN' ? '备注颜色' : 'Remark color'}
                          />
                        </div>
                      </label>
                      <div className="modal-grid">
                        <label className="field">
                          <span>{locale === 'zh-CN' ? '账号语言' : 'Account language'}</span>
                          <Menu shadow="md" width={760} position="bottom-start" withinPortal={false}>
                            <Menu.Target>
                              <button className="field-menu-trigger" type="button">
                                <span className="field-menu-trigger__value">{resolvePortLanguageLabel(locale, platformPortDraft.accountLanguage)}</span>
                                <span className="field-menu-trigger__caret" aria-hidden="true">▾</span>
                              </button>
                            </Menu.Target>
                            <Menu.Dropdown>
                              <Menu.Label>{locale === 'zh-CN' ? '账号语言' : 'Account language'}</Menu.Label>
                              <GroupedValueMenuColumns
                                locale={locale}
                                groups={PORT_LANGUAGE_GROUPS}
                                selectedValue={platformPortDraft.accountLanguage}
                                onSelect={(value) =>
                                  setPlatformPortDraft((current) => ({
                                    ...current,
                                    accountLanguage: value
                                  }))
                                }
                                emptyText={locale === 'zh-CN' ? '建设中' : 'Coming soon'}
                                minWidth={720}
                              />
                            </Menu.Dropdown>
                          </Menu>
                        </label>
                        <label className="field">
                          <span>{locale === 'zh-CN' ? '客户语言' : 'Customer language'}</span>
                          <Menu shadow="md" width={760} position="bottom-start" withinPortal={false}>
                            <Menu.Target>
                              <button className="field-menu-trigger" type="button">
                                <span className="field-menu-trigger__value">{resolvePortLanguageLabel(locale, platformPortDraft.customerLanguage)}</span>
                                <span className="field-menu-trigger__caret" aria-hidden="true">▾</span>
                              </button>
                            </Menu.Target>
                            <Menu.Dropdown>
                              <Menu.Label>{locale === 'zh-CN' ? '客户语言' : 'Customer language'}</Menu.Label>
                              <GroupedValueMenuColumns
                                locale={locale}
                                groups={PORT_LANGUAGE_GROUPS}
                                selectedValue={platformPortDraft.customerLanguage}
                                onSelect={(value) =>
                                  setPlatformPortDraft((current) => ({
                                    ...current,
                                    customerLanguage: value
                                  }))
                                }
                                emptyText={locale === 'zh-CN' ? '建设中' : 'Coming soon'}
                                minWidth={720}
                              />
                            </Menu.Dropdown>
                          </Menu>
                        </label>
                      </div>
                      <label className="field">
                        <span>{locale === 'zh-CN' ? '代理' : 'Proxy'}</span>
                        <select
                          value={platformPortDraft.proxyMode}
                          onChange={(event) =>
                            setPlatformPortDraft((current) => ({
                              ...current,
                              proxyMode: event.target.value
                            }))
                          }
                        >
                          {PORT_PROXY_OPTIONS.map((option) => (
                            <option key={option} value={option}>
                              {option === 'direct'
                                ? locale === 'zh-CN'
                                  ? '直连'
                                  : 'Direct'
                                : locale === 'zh-CN'
                                  ? '沿用客户端设置'
                                  : 'Use client default'}
                            </option>
                          ))}
                        </select>
                      </label>

                      <div className="modal-section-title">{locale === 'zh-CN' ? '网络与环境' : 'Network & Environment'}</div>
                      <label className="field">
                        <span>{locale === 'zh-CN' ? '来源' : 'Source URL'}</span>
                        <input
                          value={platformPortDraft.sourceUrl}
                          onChange={(event) =>
                            setPlatformPortDraft((current) => ({
                              ...current,
                              sourceUrl: event.target.value
                            }))
                          }
                          placeholder="https://"
                        />
                      </label>
                      <label className="field">
                        <span>{locale === 'zh-CN' ? 'UA头' : 'User-Agent'}</span>
                        <div className="field-inline field-inline-top">
                          <textarea
                            rows={3}
                            value={platformPortDraft.userAgent}
                            onChange={(event) =>
                              setPlatformPortDraft((current) => ({
                                ...current,
                                userAgent: event.target.value
                              }))
                            }
                            placeholder={locale === 'zh-CN' ? '请输入 UA 头' : 'Enter a user agent'}
                          />
                          <button
                            className="secondary-button secondary-button-ghost field-inline-button"
                            type="button"
                            onClick={() =>
                              setPlatformPortDraft((current) => ({
                                ...current,
                                userAgent: pickRandomUserAgent(current.userAgent)
                              }))
                            }
                          >
                            {locale === 'zh-CN' ? '随机' : 'Random'}
                          </button>
                        </div>
                      </label>
                      <div className="modal-grid">
                        <label className="field">
                          <span>{locale === 'zh-CN' ? '时区' : 'Timezone'}</span>
                          <select
                            value={platformPortDraft.timezone}
                            onChange={(event) =>
                              setPlatformPortDraft((current) => ({
                                ...current,
                                timezone: event.target.value
                              }))
                            }
                          >
                            <option value="system">{locale === 'zh-CN' ? '系统默认' : 'System default'}</option>
                            {PORT_TIMEZONE_GROUPS.map((group) => (
                              <optgroup key={group.id} label={group[locale === 'zh-CN' ? 'zh' : 'en']}>
                                {group.options.map((option) => (
                                  <option key={option} value={option}>
                                    {option}
                                  </option>
                                ))}
                              </optgroup>
                            ))}
                          </select>
                        </label>
                        <label className="field">
                          <span>{locale === 'zh-CN' ? '地理位置' : 'Geo location'}</span>
                          <div className="field-inline">
                            <input
                              value={platformPortDraft.geoLocation}
                              onChange={(event) =>
                                setPlatformPortDraft((current) => ({
                                  ...current,
                                  geoLocation: event.target.value
                                }))
                              }
                              placeholder={locale === 'zh-CN' ? '请输入地理位置' : 'Enter geo location'}
                            />
                            <button
                              className="secondary-button secondary-button-ghost field-inline-button"
                              type="button"
                              disabled={autoDetectingGeo}
                              onClick={() => void handleAutoDetectGeo()}
                            >
                              {autoDetectingGeo ? (locale === 'zh-CN' ? '识别中...' : 'Detecting...') : locale === 'zh-CN' ? '自动识别' : 'Auto'}
                            </button>
                          </div>
                        </label>
                      </div>
                      {platformPortDialogError ? <p className="error-message error-message--compact">{platformPortDialogError}</p> : null}
                    </Stack>
                  )}
                </div>
                <div className="modal-card__actions">
                  <button className="secondary-button secondary-button-ghost" type="button" onClick={closePlatformPortDialog}>
                    {copy.cancel}
                  </button>
                  <button className="primary-button" type="button" disabled={instanceActionSubmitting} onClick={handleSubmitPlatformPortDialog}>
                    {instanceActionSubmitting
                      ? locale === 'zh-CN'
                        ? '处理中...'
                        : 'Processing...'
                      : platformPortDialog.type === 'create'
                        ? locale === 'zh-CN'
                          ? '新增'
                          : 'Add'
                        : platformPortDialog.type === 'edit'
                          ? locale === 'zh-CN'
                            ? '保存'
                            : 'Save'
                          : locale === 'zh-CN'
                            ? '停用'
                            : 'Disable'}
                  </button>
                </div>
              </section>
            </div>
          ) : null}
        </Box>
        </Box>
    </main>
  );
}
