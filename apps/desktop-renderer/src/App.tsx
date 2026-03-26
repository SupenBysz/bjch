import { useEffect, useState, type ComponentType, type CSSProperties, type FormEvent } from 'react';
import {
  ActionIcon,
  AppShell,
  Badge,
  Box,
  Button,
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
  ThemeIcon,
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
  IconLogout,
  IconMoon,
  IconPhone,
  IconSettings,
  IconSparkles,
  IconSunHigh,
  IconUsersGroup,
  IconVolume,
  IconVolumeOff
} from '@tabler/icons-react';
import type { DesktopAuthSnapshotV1, DesktopLoginDiagnosticsV1 } from '@kt3/contracts';
import facebookIcon from './assets/platform-icons/facebook.svg';
import instagramIcon from './assets/platform-icons/instagram.svg';
import lineIcon from './assets/platform-icons/line.svg';
import messengerIcon from './assets/platform-icons/messenger.svg';
import telegramCnIcon from './assets/platform-icons/telegram-cn.svg';
import telegramIcon from './assets/platform-icons/telegram.svg';
import tiktokIcon from './assets/platform-icons/tiktok.svg';
import whatsappIcon from './assets/platform-icons/whatsapp.svg';

type DesktopBridgeApi = {
  version: string;
  ping(): string;
  getAuthSnapshot(): Promise<DesktopAuthSnapshotV1>;
  getLoginDiagnostics(): Promise<DesktopLoginDiagnosticsV1>;
  login(args: { username: string; password: string }): Promise<DesktopAuthSnapshotV1>;
  logout(): Promise<DesktopAuthSnapshotV1>;
  getRuntimeSummary(): Promise<{
    identity: { appName: string; appVersion: string; deviceId: string };
    options: { mode: 'development' | 'production' | 'test'; runtimeMode: 'official' | 'private' };
    auth?: DesktopAuthSnapshotV1;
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
type WorkspaceSection = 'home' | 'platform' | 'settings' | 'teams';
type SettingsSection = 'network' | 'appearance' | 'notifications' | 'shortcuts';
type TeamSection = 'member' | 'owner' | 'admin';

declare global {
  interface Window {
    kt3Desktop?: DesktopBridgeApi;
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
    timeout: string;
    failed: string;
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
    timeout: '超时',
    failed: '异常',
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
    timeout: 'Timeout',
    failed: 'Failed',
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
};

const SUPPORTED_PLATFORMS: SupportedPlatform[] = [
  { id: 'chatgpt', label: 'ChatGPT', icon: IconBrain },
  { id: 'whatsapp', label: 'WhatsApp', icon: IconBrandWhatsapp, brandAsset: whatsappIcon },
  { id: 'facebook', label: 'FaceBook', icon: IconBrandFacebook, brandAsset: facebookIcon },
  { id: 'messenger', label: 'Messenger', icon: IconBrandMessenger, brandAsset: messengerIcon },
  { id: 'telegram', label: 'Telegram', icon: IconBrandTelegram, brandAsset: telegramIcon },
  { id: 'telegram-cn', label: '电报中文版', icon: IconBrandTelegram, brandAsset: telegramCnIcon },
  { id: 'line', label: 'Line', icon: IconBrandLine, brandAsset: lineIcon },
  { id: 'tiktok', label: 'Tiktok', icon: IconBrandTiktok, brandAsset: tiktokIcon },
  { id: 'google-voice', label: 'Google Voice', icon: IconPhone },
  { id: 'instagram', label: 'Instagram', icon: IconBrandInstagram, brandAsset: instagramIcon },
  { id: 'custom', label: 'Custom', icon: IconBrandChrome },
  { id: 'ip-check', label: 'IP检测', icon: IconSparkles },
  { id: 'skype', label: 'Skype', icon: IconSparkles },
  { id: 'group-create', label: '创建分组', icon: IconSparkles }
] as const;

function PlatformGlyph({
  label,
  asset,
  Icon,
  size,
  muted = false
}: {
  label: string;
  asset?: string;
  Icon: SupportedPlatform['icon'];
  size: number;
  muted?: boolean;
}) {
  if (asset) {
    return (
      <img
        src={asset}
        alt={label}
        style={{
          width: size,
          height: size,
          display: 'block',
          objectFit: 'contain',
          opacity: muted ? 0.72 : 1
        }}
      />
    );
  }

  return <Icon size={size} stroke={1.8} style={{ opacity: muted ? 0.72 : 1 }} />;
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

const ANNOUNCEMENTS: Record<Locale, string[]> = {
  'zh-CN': ['平台接入统一从 bus3.ktapi.org 进入', '登录后的中间区域保留原生社交平台 Web 布局'],
  'en-US': ['Platform access now enters through bus3.ktapi.org', 'The center workspace preserves native social web layouts']
};

const LOCALE_MENU_GROUPS: Array<{
  groupId: 'west' | 'asia' | 'middle-east' | 'africa' | 'latin-america' | 'oceania';
  items: Array<{ value: Locale; label: string }>;
}> = [
  {
    groupId: 'west',
    items: [{ value: 'en-US', label: 'English' }]
  },
  {
    groupId: 'asia',
    items: [{ value: 'zh-CN', label: '简体中文' }]
  },
  {
    groupId: 'middle-east',
    items: []
  },
  {
    groupId: 'africa',
    items: []
  },
  {
    groupId: 'latin-america',
    items: []
  },
  {
    groupId: 'oceania',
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
    <Box
      p="xs"
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
        gap: 20,
        minWidth: 760
      }}
    >
      {LOCALE_MENU_GROUPS.map((group) => (
        <Stack key={group.groupId} gap={6} style={{ minWidth: 104 }}>
          <Text size="xs" fw={700} c="dimmed">
            {group.groupId === 'west'
              ? copy.languageGroupWest
              : group.groupId === 'asia'
                ? copy.languageGroupAsia
                : group.groupId === 'middle-east'
                  ? copy.languageGroupMiddleEast
                  : group.groupId === 'africa'
                    ? copy.languageGroupAfrica
                    : group.groupId === 'latin-america'
                      ? copy.languageGroupLatinAmerica
                      : copy.languageGroupOceania}
          </Text>
          {group.items.length > 0 ? (
            group.items.map((item) => (
              <UnstyledButton
                key={item.value}
                onClick={() => onSelect(item.value)}
                style={{
                  padding: '8px 10px',
                  borderRadius: 8,
                  background: locale === item.value ? 'var(--mantine-color-blue-light)' : 'transparent'
                }}
              >
                <Text size="sm" fw={locale === item.value ? 700 : 500}>
                  {item.label}
                </Text>
              </UnstyledButton>
            ))
          ) : (
            <Text size="sm" c="dimmed">
              {copy.languageComingSoon}
            </Text>
          )}
        </Stack>
      ))}
    </Box>
  );
}

export function App() {
  const bridge = window.kt3Desktop;
  const [auth, setAuth] = useState<DesktopAuthSnapshotV1 | null>(null);
  const [summary, setSummary] = useState<RuntimeSummary | null>(null);
  const [diagnostics, setDiagnostics] = useState<DesktopLoginDiagnosticsV1 | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isProxyModalOpen, setIsProxyModalOpen] = useState(false);
  const [proxyDraft, setProxyDraft] = useState<LoginProxyConfig>(() => loadProxyConfig());
  const [selectedSection, setSelectedSection] = useState<WorkspaceSection>('home');
  const [selectedPlatform, setSelectedPlatform] = useState<string>('telegram');
  const [selectedSettingsSection, setSelectedSettingsSection] = useState<SettingsSection>('network');
  const [selectedTeamSection, setSelectedTeamSection] = useState<TeamSection>('member');
  const [isMuted, setIsMuted] = useState(false);
  const [colorMode, setColorMode] = useState<'light' | 'dark'>('light');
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
    window.localStorage.setItem('kt3-desktop-locale', locale);
  }, [locale]);

  useEffect(() => {
    const platforms = Array.from(new Set((summary?.plugins ?? []).map((plugin) => plugin.platform)));
    if (!platforms.length) {
      return;
    }
    if (!platforms.includes(selectedPlatform)) {
      setSelectedPlatform(platforms[0]);
    }
  }, [selectedPlatform, summary]);

  useEffect(() => {
    if (selectedSection === 'platform' && !selectedPlatform && summary?.plugins?.length) {
      setSelectedPlatform(summary.plugins[0].platform);
    }
  }, [selectedPlatform, selectedSection, summary]);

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

    if (!isAuthenticated) {
      void loadDiagnostics();
      timer = window.setInterval(() => {
        void loadDiagnostics();
      }, 5_000);
    }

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

  const selectedPlugin = summary?.plugins.find((plugin) => plugin.platform === selectedPlatform) ?? null;
  const selectedRuntimePlatformLabel =
    selectedPlatform === 'telegram'
      ? 'Telegram'
      : selectedPlatform === 'whatsapp'
        ? 'WhatsApp'
        : selectedPlatform === 'line'
          ? 'LINE'
          : selectedPlatform;
  const coveredPlatforms = summary?.debug.runtimeInjectionDiagnostics?.coveredPlatforms ?? [];
  const missingPlatforms = summary?.debug.runtimeInjectionDiagnostics?.missingPlatforms ?? [];
  const platformCountMap = new Map<string, number>();
  for (const plugin of summary?.plugins ?? []) {
    platformCountMap.set(plugin.platform, (platformCountMap.get(plugin.platform) ?? 0) + 1);
  }
  const homePlatformCards = SUPPORTED_PLATFORMS.map((platform) => ({
    ...platform,
    count: platformCountMap.get(platform.id) ?? 0
  }));
  const platformCards = Array.from(
    new Map(
      (summary?.plugins ?? []).map((plugin) => [
        plugin.platform,
        {
          platform: plugin.platform,
          pluginId: plugin.pluginId,
          targetViewId: plugin.targetViewId,
          lifecycleStages: plugin.lifecycleStages,
          covered: coveredPlatforms.includes(plugin.platform)
        }
      ])
    ).values()
  );
  const primaryPlatformNav = homePlatformCards.filter((platform) => platform.count > 0);
  const currentSettingsLabel =
    SETTINGS_NAV.find((item) => item.id === selectedSettingsSection)?.[locale === 'zh-CN' ? 'zh' : 'en'] ?? '-';
  const currentTeamLabel =
    TEAM_NAV.find((item) => item.id === selectedTeamSection)?.[locale === 'zh-CN' ? 'zh' : 'en'] ?? '-';
  const currentMainLabel =
    selectedSection === 'home'
      ? locale === 'zh-CN'
        ? '首页'
        : 'Home'
      : selectedSection === 'platform'
        ? selectedRuntimePlatformLabel
        : selectedSection === 'settings'
          ? locale === 'zh-CN'
            ? '设置'
            : 'Settings'
          : locale === 'zh-CN'
            ? '团队'
            : 'Teams';
  const navbarWidth = selectedSection === 'home' ? 72 : 352;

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
      <main className="screen-shell login-shell">
        <section className="login-stage">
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
            <form className="login-form" onSubmit={handleLogin}>
              <div className="login-form__toolbar">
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
    <main className="screen-shell">
      <Box style={{ width: 'min(1480px, 100%)', height: 'calc(100vh - 32px)' }}>
        <AppShell
          header={{ height: 72 }}
          navbar={{ width: navbarWidth, breakpoint: 'sm' }}
          aside={{ width: 320, breakpoint: 'lg' }}
          footer={{ height: 44 }}
          padding="md"
          styles={{
            root: { background: 'transparent' },
            main: { background: 'transparent' },
            header: { background: 'white' },
            navbar: { background: 'white' },
            aside: { background: 'white' },
            footer: { background: 'white' }
          }}
        >
          <AppShell.Header>
            <Group justify="space-between" h="100%" px="md" wrap="nowrap">
              <Group gap="sm" wrap="nowrap">
                <ThemeIcon size={38} radius="md" variant="light" color="blue">
                  <IconSparkles size={20} stroke={1.8} />
                </ThemeIcon>
                <Box>
                  <Text size="sm" fw={700}>
                    控天AI智能拓客
                  </Text>
                  <Text size="xs" c="dimmed">
                    Business Workspace
                  </Text>
                </Box>
              </Group>

              <Group gap="xs" wrap="nowrap">
                <Tooltip label={isMuted ? '取消静音' : '静音'}>
                  <ActionIcon variant="subtle" color={isMuted ? 'red' : 'gray'} onClick={() => setIsMuted((value) => !value)}>
                    {isMuted ? <IconVolumeOff size={18} /> : <IconVolume size={18} />}
                  </ActionIcon>
                </Tooltip>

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

                <Menu shadow="md" width={260} position="bottom-end">
                  <Menu.Target>
                    <Indicator inline processing size={8} offset={5} color="blue">
                      <ActionIcon variant="subtle" color="gray">
                        <IconBell size={18} />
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
                  <ActionIcon variant="subtle" color="gray" onClick={() => setColorMode((value) => (value === 'light' ? 'dark' : 'light'))}>
                    {colorMode === 'light' ? <IconMoon size={18} /> : <IconSunHigh size={18} />}
                  </ActionIcon>
                </Tooltip>

                <Menu shadow="md" width={220} position="bottom-end">
                  <Menu.Target>
                    <Button variant="subtle" color="gray" rightSection={<span aria-hidden="true">▾</span>}>
                      {auth?.username ?? summary?.auth?.username ?? '-'}
                    </Button>
                  </Menu.Target>
                  <Menu.Dropdown>
                    <Menu.Label>{locale === 'zh-CN' ? '用户信息' : 'User'}</Menu.Label>
                    <Menu.Item>{summary?.options.runtimeMode === 'private' ? workspaceCopy.privateMode : workspaceCopy.officialMode}</Menu.Item>
                    <Menu.Item>{workspaceCopy.translationProvider}: {summary?.translation?.defaultProvider ?? '-'}</Menu.Item>
                    <Menu.Divider />
                    <Menu.Item color="red" leftSection={<IconLogout size={16} />} onClick={handleLogout}>
                      {workspaceCopy.logout}
                    </Menu.Item>
                  </Menu.Dropdown>
                </Menu>
              </Group>
            </Group>
          </AppShell.Header>

          <AppShell.Navbar p={0}>
            <Group gap={0} align="stretch" wrap="nowrap" h="100%">
              <Box
                w={72}
                px="sm"
                py="md"
                style={{ borderRight: '1px solid var(--mantine-color-gray-3)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
              >
                <Stack gap="xs" align="center">
                  <Tooltip label={locale === 'zh-CN' ? '首页' : 'Home'} position="right">
                    <ActionIcon
                      size={42}
                      radius="md"
                      variant={selectedSection === 'home' ? 'filled' : 'subtle'}
                      onClick={() => setSelectedSection('home')}
                    >
                      <IconHome2 size={20} />
                    </ActionIcon>
                  </Tooltip>

                  {primaryPlatformNav.map((platform) => {
                    const active = selectedSection === 'platform' && selectedPlatform === platform.id;
                    return (
                      <Tooltip key={platform.id} label={platform.label} position="right">
                        <Indicator label={platform.count} size={16} disabled={platform.count <= 0}>
                          <ActionIcon
                            size={42}
                            radius="md"
                            variant={active ? 'filled' : 'subtle'}
                            onClick={() => {
                              setSelectedPlatform(platform.id);
                              setSelectedSection('platform');
                            }}
                          >
                            <PlatformGlyph
                              label={platform.label}
                              asset={platform.brandAsset}
                              Icon={platform.icon}
                              size={20}
                            />
                          </ActionIcon>
                        </Indicator>
                      </Tooltip>
                    );
                  })}
                </Stack>

                <Stack gap="xs" align="center">
                  <Tooltip label={locale === 'zh-CN' ? '设置' : 'Settings'} position="right">
                    <ActionIcon
                      size={42}
                      radius="md"
                      variant={selectedSection === 'settings' ? 'filled' : 'subtle'}
                      onClick={() => setSelectedSection('settings')}
                    >
                      <IconSettings size={20} />
                    </ActionIcon>
                  </Tooltip>
                  <Tooltip label={locale === 'zh-CN' ? '团队' : 'Teams'} position="right">
                    <ActionIcon
                      size={42}
                      radius="md"
                      variant={selectedSection === 'teams' ? 'filled' : 'subtle'}
                      onClick={() => setSelectedSection('teams')}
                    >
                      <IconUsersGroup size={20} />
                    </ActionIcon>
                  </Tooltip>
                  <Tooltip label={workspaceCopy.logout} position="right">
                    <ActionIcon size={42} radius="md" variant="subtle" color="red" onClick={handleLogout}>
                      <IconLogout size={20} />
                    </ActionIcon>
                  </Tooltip>
                </Stack>
              </Box>

              {selectedSection !== 'home' ? (
                <Box p="sm" style={{ flex: 1 }}>
                  <Stack gap="sm" h="100%">
                    {selectedSection === 'platform' ? (
                      <>
                        <Group justify="space-between">
                          <Text c="dimmed" size="xs" fw={700} tt="uppercase">
                            {selectedRuntimePlatformLabel}
                          </Text>
                          <Badge variant="light">{platformCountMap.get(selectedPlatform) ?? 0}</Badge>
                        </Group>
                        <ScrollArea h="100%">
                          <Stack gap="xs">
                            {Array.from({ length: Math.max(platformCountMap.get(selectedPlatform) ?? 0, 1) }).map((_, index) => (
                              <NavLink
                                key={`${selectedPlatform}-instance-${index + 1}`}
                                active={index === 0}
                                label={`${selectedRuntimePlatformLabel} 实例 ${index + 1}`}
                                description={locale === 'zh-CN' ? '已实例化' : 'Instantiated'}
                              />
                            ))}
                            <Divider my="xs" />
                            <NavLink label={`${selectedRuntimePlatformLabel} ${locale === 'zh-CN' ? '待实例化占位' : 'Pending Slot'}`} />
                          </Stack>
                        </ScrollArea>
                      </>
                    ) : null}

                    {selectedSection === 'settings' ? (
                      <>
                        <Text c="dimmed" size="xs" fw={700} tt="uppercase">
                          {locale === 'zh-CN' ? '客户端设置' : 'Client Settings'}
                        </Text>
                        <Stack gap="xs">
                          {SETTINGS_NAV.map((item) => (
                            <NavLink
                              key={item.id}
                              active={selectedSettingsSection === item.id}
                              label={item[locale === 'zh-CN' ? 'zh' : 'en']}
                              onClick={() => setSelectedSettingsSection(item.id)}
                            />
                          ))}
                        </Stack>
                      </>
                    ) : null}

                    {selectedSection === 'teams' ? (
                      <>
                        <Text c="dimmed" size="xs" fw={700} tt="uppercase">
                          {locale === 'zh-CN' ? '团队' : 'Teams'}
                        </Text>
                        <Stack gap="xs">
                          {TEAM_NAV.map((item) => (
                            <NavLink
                              key={item.id}
                              active={selectedTeamSection === item.id}
                              label={item[locale === 'zh-CN' ? 'zh' : 'en']}
                              onClick={() => setSelectedTeamSection(item.id)}
                            />
                          ))}
                        </Stack>
                      </>
                    ) : null}
                  </Stack>
                </Box>
              ) : null}
            </Group>
          </AppShell.Navbar>

          <AppShell.Aside p="sm">
            <ScrollArea h="100%">
              <Stack gap="sm">
                {selectedSection === 'home' ? (
                  <>
                    <Card withBorder>
                      <Text fw={700}>{locale === 'zh-CN' ? '平台通知 / 公告' : 'Announcements'}</Text>
                      <Stack gap={6} mt="sm">
                        {ANNOUNCEMENTS[locale].map((item) => (
                          <Text key={item} size="sm">
                            {item}
                          </Text>
                        ))}
                      </Stack>
                    </Card>
                    <Card withBorder>
                      <Text fw={700}>{locale === 'zh-CN' ? '最近活动' : 'Recent Activity'}</Text>
                      <Text size="sm" c="dimmed" mt="sm">
                        {locale === 'zh-CN'
                          ? '首页态只展示平台总览和基础状态，不进入具体社交平台作业。'
                          : 'Home shows the platform overview and basic state without entering a platform workspace.'}
                      </Text>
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
                            {locale === 'zh-CN' ? '实例' : 'Instance'}
                          </Text>
                          <Text size="sm">{selectedPlugin?.targetViewId ?? workspaceCopy.emptyLine}</Text>
                        </Group>
                        <Group justify="space-between">
                          <Text size="sm" c="dimmed">
                            {workspaceCopy.injection}
                          </Text>
                          <Text size="sm">{coveredPlatforms.includes(selectedPlatform) ? workspaceCopy.seamReady : workspaceCopy.seamPending}</Text>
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
                        {workspaceCopy.quickActionsItems.map((item) => (
                          <Text key={item} size="sm">
                            {item}
                          </Text>
                        ))}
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
          </AppShell.Aside>

          <AppShell.Main>
            <Stack gap="md" h="100%">
              {selectedSection === 'home' ? (
                <>
                  <Paper withBorder p="lg">
                    <Title order={3}>{locale === 'zh-CN' ? '平台入口总览' : 'Platform Overview'}</Title>
                    <Text c="dimmed" mt="sm">
                      {locale === 'zh-CN'
                        ? '首页展示全部支持的平台卡片。平台右上角数字表示该平台当前已开通的矩阵端口或实例数量。'
                        : 'The home view shows all supported platform cards. Numbers indicate active matrix ports or instantiated entries.'}
                    </Text>
                  </Paper>
                  <SimpleGrid cols={5} spacing={10}>
                    {homePlatformCards.map((platform) => {
                      return (
                        <Card
                          key={platform.id}
                          withBorder
                          padding={12}
                          style={{ cursor: 'pointer' }}
                          onClick={() => {
                            setSelectedPlatform(platform.id);
                            setSelectedSection('platform');
                          }}
                        >
                          <Group justify="space-between" align="flex-start">
                            <Text fw={700}>{platform.label}</Text>
                            {platform.count > 0 ? <Badge variant="outline">{platform.count}</Badge> : null}
                          </Group>
                          <Group justify="center" py={10}>
                            <Box
                              style={{
                                width: 60,
                                height: 60,
                                borderRadius: 16,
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
                                size={38}
                              />
                            </Box>
                          </Group>
                        </Card>
                      );
                    })}
                  </SimpleGrid>
                </>
              ) : null}

              {selectedSection === 'platform' ? (
                <>
                  <Paper withBorder p="lg">
                    <Group justify="space-between" align="flex-start">
                      <Box maw={680}>
                        <Text c="dimmed" size="xs" fw={700} tt="uppercase">
                          {selectedRuntimePlatformLabel}
                        </Text>
                        <Title order={3} mt={4}>
                          {selectedPlugin?.targetViewId ?? workspaceCopy.emptyLine}
                        </Title>
                        <Text c="dimmed" mt="sm">
                          {workspaceCopy.workbenchLead}
                        </Text>
                      </Box>
                      <Group grow style={{ minWidth: 320, flex: 1, maxWidth: 420 }}>
                        <Card withBorder padding="sm">
                          <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
                            {workspaceCopy.lifecycle}
                          </Text>
                          <Text fw={700} mt={8}>
                            {selectedPlugin?.lifecycleStages.length ?? 0} stages
                          </Text>
                        </Card>
                        <Card withBorder padding="sm">
                          <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
                            {workspaceCopy.injection}
                          </Text>
                          <Text fw={700} mt={8}>
                            {coveredPlatforms.includes(selectedPlatform) ? workspaceCopy.seamReady : workspaceCopy.seamPending}
                          </Text>
                        </Card>
                      </Group>
                    </Group>
                  </Paper>

                  <Paper withBorder style={{ overflow: 'hidden', flex: 1 }}>
                    <Group gap={0} align="stretch" wrap="nowrap" h="100%">
                      <Box w={240} p="md">
                        <Text c="dimmed" size="xs" fw={700} tt="uppercase" mb="sm">
                          {workspaceCopy.nativeList}
                        </Text>
                        <Stack gap="xs">
                          <NavLink active label={`${selectedRuntimePlatformLabel} / Current`} />
                          <NavLink label="Recent Session A" />
                          <NavLink label="Recent Session B" />
                          <NavLink label="Recent Session C" />
                        </Stack>
                      </Box>

                      <Divider orientation="vertical" />

                      <Stack gap={0} style={{ flex: 1 }}>
                        <Group justify="space-between" px="md" py="sm">
                          <Text fw={600}>{workspaceCopy.nativeChat}</Text>
                          <Text size="sm" c="dimmed">
                            {selectedPlugin?.pluginId ?? '-'}
                          </Text>
                        </Group>

                        <Divider />

                        <Box p="xl" style={{ minHeight: 520, flex: 1 }}>
                          <Stack gap="lg" justify="center" h="100%">
                            <Card withBorder maw={420}>
                              <Text fw={600}>{workspaceCopy.nativeChat}</Text>
                              <Text size="sm" c="dimmed" mt="xs">
                                {selectedRuntimePlatformLabel} Web will stay native here
                              </Text>
                            </Card>
                            <Card withBorder maw={420} ml="auto">
                              <Text fw={600}>{workspaceCopy.nativeInput}</Text>
                              <Text size="sm" c="dimmed" mt="xs">
                                {workspaceCopy.seamReady}
                              </Text>
                            </Card>
                          </Stack>
                        </Box>

                        <Divider />

                        <Group justify="space-between" px="md" py="sm">
                          <Text fw={600}>{workspaceCopy.nativeInput}</Text>
                          <Text size="sm" c="dimmed">
                            {workspaceCopy.pipelineState}: {summary?.conversationPipeline.eventCount ?? 0}
                          </Text>
                        </Group>
                      </Stack>
                    </Group>
                  </Paper>
                </>
              ) : null}

              {selectedSection === 'settings' ? (
                <>
                  <Paper withBorder p="lg">
                    <Title order={3}>{locale === 'zh-CN' ? '客户端设置' : 'Client Settings'}</Title>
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
                    <Title order={3}>{locale === 'zh-CN' ? '团队工作区' : 'Team Workspace'}</Title>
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
          </AppShell.Main>

          <AppShell.Footer>
            <Group justify="space-between" h="100%" px="md" wrap="nowrap">
              <Group gap="md" wrap="nowrap">
                <Text size="sm" c="dimmed">
                  {resolveNetworkText()}
                </Text>
                <Text size="sm" c="dimmed">
                  {copy.version} {diagnostics?.appVersion ?? bridge.version}
                </Text>
              </Group>

              <Group gap="md" wrap="nowrap">
                <Text size="sm" c="dimmed">
                  {locale === 'zh-CN' ? '当前区域' : 'Current'}: {currentMainLabel}
                </Text>
                <Text size="sm" c="dimmed">
                  {locale === 'zh-CN' ? '账号' : 'Account'}: {auth?.username ?? summary?.auth?.username ?? '-'}
                </Text>
                <Text size="sm" c="dimmed">
                  {locale === 'zh-CN' ? '登录状态' : 'Auth'}: {auth?.status ?? '-'}
                </Text>
                <Text size="sm" c="dimmed">
                  {workspaceCopy.proxyMode}: {summary?.proxy?.mode ?? '-'}
                </Text>
                <Text size="sm" c="dimmed">
                  {workspaceCopy.injection}: {selectedSection === 'platform' && coveredPlatforms.includes(selectedPlatform) ? workspaceCopy.seamReady : workspaceCopy.seamPending}
                </Text>
              </Group>
            </Group>
          </AppShell.Footer>
        </AppShell>
      </Box>
    </main>
  );
}
