import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type MutableRefObject
} from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Card,
  Divider,
  Group,
  Indicator,
  Modal,
  NavLink,
  Paper,
  ScrollArea,
  SimpleGrid,
  Stack,
  Select,
  Switch,
  Tabs,
  Text,
  Textarea,
  TextInput,
  UnstyledButton,
  Title,
  Tooltip
} from '@mantine/core';
import type {
  HostRuntimeSnapshot,
  HostPluginExecutionSnapshot,
  HostPluginObservedSnapshot,
  HostPluginResolutionSnapshot
} from '@kt4/host-core';
import {
  IconActivity,
  IconArrowRight,
  IconBell,
  IconBug,
  IconChevronDown,
  IconDownload,
  IconBrandChrome,
  IconBrandFacebook,
  IconBrandInstagram,
  IconBrandLine,
  IconBrandMessenger,
  IconBrandTelegram,
  IconBrandTiktok,
  IconBrandWhatsapp,
  IconBrain,
  IconCloudNetwork,
  IconLanguage,
  IconLifebuoy,
  IconLogout,
  IconHome2,
  IconMoon,
  IconPhone,
  IconPinned,
  IconPinnedOff,
  IconPackage,
  IconPaperclip,
  IconPlugConnected,
  IconRefresh,
  IconSettings,
  IconSparkles,
  IconPlus,
  IconSunHigh,
  IconTrash,
  IconX,
  IconUserCircle,
  IconUsersGroup,
  IconVolume,
  IconVolumeOff
} from '@tabler/icons-react';
import type {
  CreateContactProfileRequestV1,
  ContactProfileAccountV1,
  ContactProfileAccountSnapshotV1,
  ContactProfileDetailV1,
  ContactProfileEffectiveSchemasV1,
  ContactProfileFieldSchemaV1,
  ContactProfileFieldSchemaSetV1,
  ContactProfileListItemV1,
  ContactProfileListResponseV1,
  ContactProfileSyncStatusV1,
  ContactTagsResponseV1,
  ContactTagItemV1,
  ContactTagItemTypeV1,
  ContactTagOptionV1,
  ContactTagSchemaV1,
  AnnouncementLocaleV1,
  AnnouncementOpenSourceV1,
  ClientAnnouncementSnapshotV1,
  ClientAnnouncementV1,
  CreateQuickPhraseCategoryRequestV1,
  CreateQuickPhraseRequestV1,
  ConversationArchiveOpenConversationQueryInputV1,
  ConversationArchiveOpenConversationResultV1,
  ConversationArchiveQueryConversationContextInputV1,
  ConversationArchiveQueryConversationContextResultV1,
  ConversationArchiveRuntimeSnapshotV1,
  DebugSessionV1,
  DesktopAuthSnapshotV1,
  DesktopAppUpdateStateV1,
  Kt4BrandProfileV1,
  Kt4ClientThemeTokensV1,
  Kt4LocalizedTextV1,
  DesktopConsumptionModePolicyV1,
  DesktopDuplicateFanBatchCheckRequestV1,
  DesktopDuplicateFanBatchMatchV1,
  DesktopDuplicateFanBatchCheckResponseV1,
  DesktopDuplicateFanWorkbenchBatchDetailV1,
  DesktopDuplicateFanWorkbenchImportRequestV1,
  DesktopDuplicateFanWorkbenchRestoreBatchRequestV1,
  DesktopDuplicateFanWorkbenchRunRequestV1,
  DesktopDuplicateFanWorkbenchSnapshotV1,
  DesktopLocalPersistenceSnapshotV1,
  DesktopLoginDiagnosticsV1,
  DesktopNetworkEgressProbeV1,
  DesktopSystemInfoV1,
  DesktopPlatformPortDialogPayloadV1,
  DesktopPlatformPortDialogResultV1,
  DesktopPlatformPortDialogStateV1,
  DesktopPlatformInstanceV1,
  DesktopSocialProxyProtocolV1,
  DesktopResourceStatusBarSnapshotV1,
  DesktopSupportAttachmentPreviewV1,
  DesktopSupportCreateFeedbackInputV1,
  DesktopSupportLocalAttachmentInputV1,
  DesktopSupportTicketDetailV1,
  DesktopSupportTicketListResultV1,
  DesktopSupportTicketStatusV1,
  DesktopSupportTicketTypeV1,
  DesktopTeamCreateRequestV1,
  DesktopTeamDetailV1,
  DesktopTeamMemberAddRequestV1,
  DesktopTeamMemberV1,
  DesktopTeamOverviewV1,
  DesktopTeamRoleV1,
  DesktopTeamSummaryV1,
  Kt4ConsumptionModeCodeV1,
  NetworkLogChannelV1,
  NetworkLogEntryV1,
  NetworkLogSnapshotV1,
  PatchContactProfileRequestV1,
  PatchContactTagsRequestV1,
  PluginAuthStateV1,
  QuickPhraseCapabilitySnapshotV1,
  QuickPhraseCategoryListResponseV1,
  QuickPhraseCategoryV1,
  QuickPhraseExportResultV1,
  QuickPhraseImportPreviewRequestV1,
  QuickPhraseImportPreviewV1,
  QuickPhraseListRequestV1,
  QuickPhraseListResponseV1,
  QuickPhraseV1,
  ReorderQuickPhrasesRequestV1,
  ReorderQuickPhrasesResponseV1,
  UpdateContactProfileResponseV1,
  UpdateQuickPhraseCategoryRequestV1,
  UpdateQuickPhraseRequestV1,
  WhatsAppDuplicateFanDetailWindowPayloadV1
} from '@kt4/contracts';
import {
  normalizeWhatsAppPhoneInput,
  sanitizeWhatsAppDirectChatPhoneInput
} from '../../../packages/contracts/src/whatsapp-direct-chat';
import chatgptIcon from './assets/platform-icons/chatgpt.svg?raw';
import facebookIcon from './assets/platform-icons/figma/facebook.png';
import googleVoiceIcon from './assets/platform-icons/figma/google-voice.png';
import homeIcon from './assets/platform-icons/home.svg?raw';
import instagramIcon from './assets/platform-icons/figma/instagram.png';
import lineIcon from './assets/platform-icons/figma/line.png';
import messengerIcon from './assets/platform-icons/figma/messenger.png';
import skypeIcon from './assets/platform-icons/figma/skype.png';
import telegramCnIcon from './assets/platform-icons/figma/telegram-cn.png';
import telegramIcon from './assets/platform-icons/figma/telegram.png';
import tiktokIcon from './assets/platform-icons/figma/tiktok.png';
import whatsappIcon from './assets/platform-icons/figma/whatsapp.png';
import loginAccountIcon from './assets/login/login-account-icon.svg';
import loginPageBgDark from './assets/login/login-bg.jpg';
import loginPageBgLight from './assets/login/login-bg-l.jpg';
import loginCardFrame from './assets/login/login-card-frame.svg';
import loginCardFrameLight from './assets/login/login-card-frame-light.svg';
import loginDarkLanguageIcon from './assets/login/login-dark-language-icon.svg';
import loginDarkSettingsIcon from './assets/login/login-dark-settings-icon.svg';
import loginDarkSunIcon from './assets/login/login-dark-sun-icon.svg';
import loginDarkToolBg from './assets/login/login-dark-tool-bg.svg';
import loginDividerVertical from './assets/login/login-divider-vertical.svg';
import loginLightLanguageIcon from './assets/login/login-light-language-icon.svg';
import loginLightMoonIcon from './assets/login/login-light-moon-icon.svg';
import loginLightSettingsIcon from './assets/login/login-light-settings-icon.svg';
import loginLightToolBg from './assets/login/login-light-tool-bg.svg';
import loginPasswordIcon from './assets/login/login-password-icon.svg';
import homeHeroIcon from './assets/home/home-hero-icon.png';
import homeAnnouncementIcon from './assets/home/home-announcement-icon.png';
import homeNavActiveHomeIcon from './assets/home/home-nav-home-active.svg';
import homeOverviewAvatar from './assets/home/home-overview-avatar.png';
import homeOverviewIconAccount from './assets/home/home-overview-icon-account.svg';
import homeOverviewIconEntitlement from './assets/home/home-overview-icon-entitlement.svg';
import homeOverviewIconMode from './assets/home/home-overview-icon-mode.svg';
import homeOverviewIconPlatforms from './assets/home/home-overview-icon-platforms.svg';
import homeOverviewIconTeam from './assets/home/home-overview-icon-team.svg';
import homeToolIconContacts from './assets/home/tool-icons/contacts.svg';
import homeToolIconQuickPhrase from './assets/home/tool-icons/quick-phrase.svg';
import homeToolIconSettings from './assets/home/tool-icons/settings.svg';
import homeToolIconTagCenter from './assets/home/tool-icons/tag-center.svg';
import loginWindowClose from './assets/login/login-window-close.svg';
import loginWindowToggle from './assets/login/login-window-toggle.svg';
import { AnnouncementContent, isSafeAnnouncementUrl } from './components/shared/AnnouncementContent';
import { ThemedModal, themedFieldClassNames } from './components/shared/themed-mantine';
import { MobileSectionTitle } from './components/shared/MobileSectionTitle';
import { NetworkSignalIcon, type NetworkSignalTone } from './components/shared/NetworkSignalIcon';
import { QuickPhraseWorkspace } from './QuickPhraseWorkspace';
import { PORT_LANGUAGE_OPTIONS, resolvePortLanguageLabel } from './components/shared/port-language';
import {
  normalizeDesktopUiLocale,
  resolveDesktopUiLocale,
  isChineseDesktopUiLocale,
  resolveDesktopUiLocalizedText
} from './i18n/locales';
import {
  mapInstanceToPortDraft,
  PORT_SOURCE_URLS,
  resolveDefaultPortDraft,
  type Locale
} from './components/shared/platform-port-dialog';
import { ThemedWindowShell, type DesktopWindowTheme } from './components/shared/window-appearance';
import { ProxyManagementPanel } from './ProxySettingsWindowApp';
import { DuplicateFanDetectionPanel } from './DuplicateFanDetectionWindowApp';
import { isQuickPhraseVisible, quickPhraseClient } from './quickPhraseClient';
import {
  SUPPORT_FEEDBACK_SEEN_STORAGE_KEY,
  resolveLatestPublicReplyMessage,
  resolveSupportFeedbackSeenAt
} from './support-feedback-state';

interface ContactProfileCachedMatchRequest {
  accountId: string;
  peerId?: string;
  conversationId?: string;
  title?: string;
}

interface ContactProfileCachedMatchResponse {
  matched: ContactProfileListItemV1 | null;
  detail: ContactProfileDetailV1 | null;
  cachedAt?: string;
}

interface ContactProfileObservedConversationResolveResponse {
  matched: ContactProfileListItemV1 | null;
  detail: ContactProfileDetailV1 | null;
  matchSource: 'none' | 'cache' | 'live';
}

type ObservedPluginPlatformState = HostPluginObservedSnapshot['platforms'][number];

interface DesktopContactProfileObservedConversation {
  conversationId: string;
  peerId: string;
  title: string;
  kind: 'user' | 'group' | 'channel' | 'bot' | 'community' | 'broadcast';
  avatarUrl?: string;
  avatarInitials?: string;
  avatarColor?: string;
  firstVisibleMessageDate?: string;
  unreadCount?: number;
  pinned?: boolean;
}

interface DuplicateFanWindowContextPayload {
  platform?: 'whatsapp' | 'telegram' | null;
  instanceId?: string | null;
  accountDisplayName?: string | null;
  accountUid?: string | null;
  conversationId?: string | null;
  peerId?: string | null;
  conversationTitle?: string | null;
  username?: string | null;
  phone?: string | null;
  externalUid?: string | null;
}

type WhatsAppDuplicateFanBadgeState = {
  status: 'idle' | 'checking' | 'hit' | 'not_hit' | 'error';
  key: string;
  matchedBy?: 'whatsapp_id' | 'phone';
  matchCount?: number;
  tooltip?: string;
  normalizedValue?: string;
  matches?: DesktopDuplicateFanBatchMatchV1[];
};

const EMPTY_WHATSAPP_DUPLICATE_FAN_BADGE: WhatsAppDuplicateFanBadgeState = { status: 'idle', key: '' };

interface WhatsAppDuplicateFanSelfContext {
  instanceId?: string | null;
  accountDisplayName?: string | null;
  accountUid?: string | null;
  accountPhone?: string | null;
}

interface WhatsAppDuplicateFanDetailRecord {
  key: string;
  businessAccount: string;
  customerName: string;
  phone: string;
  lastContactedAt: string;
  lastContactedAtText: string;
}

function normalizeWhatsAppDuplicateFanLookupText(value: unknown) {
  return typeof value === 'string' ? value.trim().replace(/^whatsapp:/i, '') : '';
}

function normalizeWhatsAppDuplicateFanPhoneLookup(value: unknown) {
  const normalized = normalizeWhatsAppDuplicateFanLookupText(value);
  const beforeDomain = normalized.split('@')[0] || normalized;
  const digits = beforeDomain.replace(/\D/g, '');
  return digits.length >= 5 ? digits : '';
}

function normalizeWhatsAppDuplicateFanExternalUidLookup(value: unknown) {
  const normalized = normalizeWhatsAppDuplicateFanLookupText(value);
  const lowered = normalized.toLowerCase();
  if (!lowered || !lowered.includes("@") || /@g\.us\b/.test(lowered) || /@newsletter\b/.test(lowered) || /@broadcast\b/.test(lowered)) {
    return '';
  }
  return normalized;
}

function isDuplicateFanBatchResultHit(response: DesktopDuplicateFanBatchCheckResponseV1 | null | undefined) {
  const item = Array.isArray(response?.results) ? response.results[0] : null;
  return Boolean(item && (item.status === 'hit' || (Array.isArray(item.matches) && item.matches.length > 0)));
}

function buildWhatsAppDuplicateFanLookupCacheKey(key: string, selfFingerprint: string) {
  return key + '|self:' + selfFingerprint;
}

function normalizeWhatsAppDuplicateFanDetailText(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeWhatsAppDuplicateFanDetailComparable(value: unknown) {
  return normalizeWhatsAppDuplicateFanDetailText(value).toLowerCase();
}

function normalizeWhatsAppDuplicateFanDetailPhone(value: unknown) {
  const digits = normalizeWhatsAppDuplicateFanDetailComparable(value).replace(/\D/g, '');
  return digits.length >= 5 ? digits : '';
}

function buildWhatsAppDuplicateFanSelfSets(selfContext: WhatsAppDuplicateFanSelfContext) {
  const ids = new Set<string>();
  const phones = new Set<string>();
  const add = (value: unknown) => {
    const normalized = normalizeWhatsAppDuplicateFanDetailComparable(value);
    if (normalized) {
      ids.add(normalized);
    }
    const phone = normalizeWhatsAppDuplicateFanDetailPhone(value);
    if (phone) {
      phones.add(phone);
    }
  };
  [
    selfContext.instanceId,
    selfContext.accountDisplayName,
    selfContext.accountUid,
    selfContext.accountPhone
  ].forEach(add);
  return { ids, phones };
}

function isWhatsAppDuplicateFanSelfMatch(
  match: DesktopDuplicateFanBatchMatchV1,
  selfContext: WhatsAppDuplicateFanSelfContext
) {
  const self = buildWhatsAppDuplicateFanSelfSets(selfContext);
  const target = match.candidateTarget ?? { platform: 'whatsapp' as const };
  const candidates = [
    match.businessAccountId,
    match.businessAccountDisplayName,
    target.accountId,
    target.instanceId,
    target.phone,
    target.displayName
  ];
  if (candidates.some((value) => {
    const normalized = normalizeWhatsAppDuplicateFanDetailComparable(value);
    return normalized && self.ids.has(normalized);
  })) {
    return true;
  }
  return candidates.some((value) => {
    const phone = normalizeWhatsAppDuplicateFanDetailPhone(value);
    return phone && self.phones.has(phone);
  });
}

function filterWhatsAppDuplicateFanMatches(
  matches: DesktopDuplicateFanBatchMatchV1[] | null | undefined,
  selfContext: WhatsAppDuplicateFanSelfContext
) {
  const seen = new Set<string>();
  return (Array.isArray(matches) ? matches : [])
    .filter((match) => !isWhatsAppDuplicateFanSelfMatch(match, selfContext))
    .filter((match) => {
      const businessAccount = normalizeWhatsAppDuplicateFanDetailComparable(
        match.businessAccountDisplayName || match.businessAccountId || match.candidateTarget?.accountId || match.candidateTarget?.instanceId
      );
      const phone = normalizeWhatsAppDuplicateFanDetailPhone(match.normalizedValue || match.matchedValue || match.candidateTarget?.phone)
        || normalizeWhatsAppDuplicateFanDetailComparable(match.normalizedValue || match.matchedValue);
      const key = businessAccount + '|' + phone;
      if (!key || seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    })
    .sort((left, right) => {
      const leftTime = left.lastContactedAt ? Date.parse(left.lastContactedAt) : Number.NaN;
      const rightTime = right.lastContactedAt ? Date.parse(right.lastContactedAt) : Number.NaN;
      const leftValid = Number.isFinite(leftTime);
      const rightValid = Number.isFinite(rightTime);
      if (leftValid && rightValid && rightTime !== leftTime) {
        return rightTime - leftTime;
      }
      if (leftValid !== rightValid) {
        return leftValid ? -1 : 1;
      }
      return normalizeWhatsAppDuplicateFanDetailComparable(left.businessAccountDisplayName)
        .localeCompare(normalizeWhatsAppDuplicateFanDetailComparable(right.businessAccountDisplayName));
    });
}

function formatWhatsAppDuplicateFanRecentTime(value: string) {
  if (!value) {
    return '-';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString([], { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function buildWhatsAppDuplicateFanDetailRecords(
  matches: DesktopDuplicateFanBatchMatchV1[] | null | undefined,
  selfContext: WhatsAppDuplicateFanSelfContext
): WhatsAppDuplicateFanDetailRecord[] {
  return filterWhatsAppDuplicateFanMatches(matches, selfContext).map((match) => {
    const businessAccount = normalizeWhatsAppDuplicateFanDetailText(match.businessAccountDisplayName) || '-';
    const customerName =
      normalizeWhatsAppDuplicateFanDetailText(match.customerName) ||
      normalizeWhatsAppDuplicateFanDetailText(match.socialAccountName) ||
      normalizeWhatsAppDuplicateFanDetailText(match.matchedValue) ||
      '-';
    const phone =
      normalizeWhatsAppDuplicateFanDetailText(match.normalizedValue) ||
      normalizeWhatsAppDuplicateFanDetailText(match.matchedValue) ||
      '-';
    const lastContactedAt = normalizeWhatsAppDuplicateFanDetailText(match.lastContactedAt);
    return {
      key: normalizeWhatsAppDuplicateFanDetailText(match.matchId) || businessAccount + '|' + phone,
      businessAccount,
      customerName,
      phone,
      lastContactedAt,
      lastContactedAtText: formatWhatsAppDuplicateFanRecentTime(lastContactedAt)
    };
  });
}

function WhatsAppDuplicateFanIcon({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 1163 1024" width={size} height={size} aria-hidden="true" focusable="false">
      <path d="M477.090909 395.636364h69.818182v232.727272h-69.818182V395.636364z m0 279.272727h69.818182v69.864727h-69.818182V674.909091z m54.760727-570.600727L974.312727 850.385455a22.388364 22.388364 0 0 1-8.261818 30.906181 23.272727 23.272727 0 0 1-11.566545 3.072H69.515636A22.807273 22.807273 0 0 1 46.545455 861.765818c0-4.002909 1.070545-7.912727 3.118545-11.403636L492.148364 104.331636a23.179636 23.179636 0 0 1 39.703272 0z m-29.905454 145.640727L196.375273 773.771636a11.636364 11.636364 0 0 0 10.077091 17.501091h611.095272a11.636364 11.636364 0 0 0 10.053819-17.501091L522.030545 249.949091a11.636364 11.636364 0 0 0-20.084363 0z" fill="currentColor" />
    </svg>
  );
}

interface DesktopContactProfileFocusRequest {
  platform: 'telegram' | 'whatsapp';
  instanceId: string;
  matchedContactId?: string | null;
  source: 'conversation-list-edit-button';
  conversation: DesktopContactProfileObservedConversation;
}

interface DesktopContactProfileRefreshRequest {
  platform: 'telegram' | 'whatsapp';
  instanceId: string;
  contactId?: string | null;
  reason: 'translation-preview-language' | 'contact-profile-panel-save';
  conversation?: DesktopContactProfileObservedConversation | null;
}

interface PendingContactProfileContextSwitch {
  kind: 'focus';
  targetConversation: DesktopContactProfileObservedConversation | null;
  request: DesktopContactProfileFocusRequest;
}

const CONTACT_TAG_REQUIRED_SERVICE_CAPABILITIES = ['schema-driven-rendering', 'contact-tags-v1'];

type DesktopConsumptionModeSwitchResult = {
  status: 'ok' | 'policy-saved-entitlement-refresh-failed';
  policy: DesktopConsumptionModePolicyV1;
  entitlement: NonNullable<HostRuntimeSnapshot['entitlement']>;
  runtimeSummary: HostRuntimeSnapshot;
  error?: string;
};

type DesktopBridgeApi = {
  version: string;
  ping(): string;
  getAuthSnapshot(): Promise<DesktopAuthSnapshotV1>;
  setUiLocale?(args: { locale: Locale }): Promise<{ locale: Locale; appTitle: string }>;
  getLocalPersistenceSnapshot(): Promise<DesktopLocalPersistenceSnapshotV1>;
  getConversationArchiveSnapshot(): Promise<DesktopConversationArchiveSnapshot>;
  openConversationArchiveConversation(
    args: ConversationArchiveOpenConversationQueryInputV1
  ): Promise<ConversationArchiveOpenConversationResultV1>;
  queryConversationArchiveContext(
    args: ConversationArchiveQueryConversationContextInputV1
  ): Promise<ConversationArchiveQueryConversationContextResultV1>;
  getLoginDiagnostics(): Promise<DesktopLoginDiagnosticsV1>;
  login(args: { username: string; password: string }): Promise<DesktopAuthSnapshotV1>;
  changePassword(args: { currentPassword: string; newPassword: string }): Promise<void>;
  logout(): Promise<DesktopAuthSnapshotV1>;
  getMyConsumptionModePolicy(): Promise<DesktopConsumptionModePolicyV1 | null>;
  switchMyConsumptionMode(args: {
    selectedMode: Kt4ConsumptionModeCodeV1;
  }): Promise<DesktopConsumptionModeSwitchResult>;
  listMyTeams(): Promise<DesktopTeamSummaryV1[]>;
  getMyTeamOverview(): Promise<DesktopTeamOverviewV1>;
  createMyTeam(args: DesktopTeamCreateRequestV1): Promise<DesktopTeamDetailV1>;
  getMyTeamDetail(args: { teamId: string }): Promise<DesktopTeamDetailV1>;
  listMyTeamMembers(args: { teamId: string }): Promise<DesktopTeamMemberV1[]>;
  addMyTeamMember(args: DesktopTeamMemberAddRequestV1): Promise<DesktopTeamMemberV1>;
  setMyTeamMemberRole(args: { teamId: string; userId: string; role: DesktopTeamRoleV1 }): Promise<DesktopTeamMemberV1>;
  removeMyTeamMember(args: { teamId: string; userId: string }): Promise<DesktopTeamMemberV1>;
  setSecondaryNavMode(mode: 'fixed' | 'floating'): Promise<DesktopLocalPersistenceSnapshotV1>;
  setDefaultProxyAssignmentMode(mode: 'direct' | 'auto'): Promise<DesktopLocalPersistenceSnapshotV1>;
  upsertSocialProxyConfig(args: {
    id?: string;
    name: string;
    protocol: DesktopSocialProxyProtocolV1;
    host: string;
    port: number;
    username?: string | null;
    password?: string | null;
    preservePassword?: boolean;
    enabled?: boolean;
    remark?: string | null;
  }): Promise<DesktopLocalPersistenceSnapshotV1>;
  deleteSocialProxyConfig(args: { id: string }): Promise<DesktopLocalPersistenceSnapshotV1>;
  setSocialProxyEnabled(args: { id: string; enabled: boolean }): Promise<DesktopLocalPersistenceSnapshotV1>;
  testSocialProxyConfig(args: { id: string }): Promise<DesktopLocalPersistenceSnapshotV1>;
  probeNetworkEgress(): Promise<DesktopNetworkEgressProbeV1>;
  setSecondaryNavWidth(width: number): Promise<DesktopLocalPersistenceSnapshotV1>;
  setPlatformAsideWidth(width: number): Promise<DesktopLocalPersistenceSnapshotV1>;
  setWorkspaceZoomFactor(zoomFactor: number): Promise<DesktopLocalPersistenceSnapshotV1>;
  onWorkspaceZoomFactorChanged?(listener: (payload: {
    zoomFactor: number;
    localPersistence: DesktopLocalPersistenceSnapshotV1;
  }) => void): () => void;
  setWorkspaceSection(section: WorkspaceSection): Promise<DesktopLocalPersistenceSnapshotV1>;
  setDefaultCustomerLanguage(language: string | null): Promise<DesktopLocalPersistenceSnapshotV1>;
  openPlatformPortDialog(args: DesktopPlatformPortDialogPayloadV1 & { theme?: DesktopWindowTheme }): Promise<DesktopPlatformPortDialogResultV1 | null>;
  openLanguagePicker(args: {
    locale: Locale;
    field: 'account' | 'customer' | 'defaultCustomer' | 'ui';
    selectedValue?: string | null;
    theme?: DesktopWindowTheme;
  }): Promise<string | null>;
  openLoginProxySettingsWindow(args: { locale: Locale; theme?: DesktopWindowTheme }): Promise<void>;
  openRegisterAccountWindow(args: { locale: Locale; theme?: DesktopWindowTheme }): Promise<void>;
  openAnnouncementsPanel(args: { locale: Locale; theme?: DesktopWindowTheme }): Promise<void>;
  openAnnouncementsList(args: { locale: Locale; theme?: DesktopWindowTheme }): Promise<void>;
  openAnnouncementDetail(args: { announcementId: string; locale: Locale; theme?: DesktopWindowTheme }): Promise<void>;
  openAnnouncementFirstModal(args: { locale: Locale; theme?: DesktopWindowTheme }): Promise<boolean>;
  consumeFirstModalAnnouncement(args: { locale: Locale }): Promise<ClientAnnouncementV1 | null>;
  getAnnouncementsSnapshot(args: { locale: Locale; forceRefresh?: boolean }): Promise<ClientAnnouncementSnapshotV1>;
  refreshAnnouncements(args: { locale: Locale }): Promise<ClientAnnouncementSnapshotV1>;
  markAnnouncementRead(args: {
    announcementId: string;
    version: number;
    locale: Locale;
    source: 'home_card' | 'panel' | 'modal' | 'list' | 'detail';
  }): Promise<ClientAnnouncementSnapshotV1>;
  dismissAnnouncement(args: {
    announcementId: string;
    version: number;
    locale: Locale;
    source: 'home_card' | 'panel' | 'modal' | 'list' | 'detail';
  }): Promise<ClientAnnouncementSnapshotV1>;
  createSupportTicket(args: DesktopSupportCreateFeedbackInputV1): Promise<DesktopSupportTicketDetailV1>;
  selectSupportAttachments(): Promise<DesktopSupportLocalAttachmentInputV1[]>;
  listMySupportTickets(): Promise<DesktopSupportTicketListResultV1>;
  getMySupportTicket(args: { ticketId: string }): Promise<DesktopSupportTicketDetailV1>;
  addMySupportTicketMessage(args: {
    ticketId: string;
    message: {
      content: string;
      localAttachments?: DesktopSupportLocalAttachmentInputV1[];
    };
  }): Promise<DesktopSupportTicketDetailV1>;
  getSupportAttachmentPreview(args: {
    ticketId: string;
    attachmentId: string;
  }): Promise<DesktopSupportAttachmentPreviewV1>;
  onAnnouncementSnapshotChanged(listener: (snapshot: ClientAnnouncementSnapshotV1) => void): () => void;
  submitLanguagePicker(args: { value: string }): Promise<void>;
  cancelLanguagePicker(): Promise<void>;
  createPlatformInstance(args: {
    platform: string;
    displayName?: string;
    navVisible?: boolean;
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
    cachedAvatarUrl?: string | null;
    cachedDisplayName?: string | null;
    cachedUid?: string | null;
    remarkColor?: string | null;
    accountLanguage?: string | null;
    customerLanguage?: string | null;
    sourceUrl?: string | null;
    proxyMode?: string | null;
    userAgent?: string | null;
    timezone?: string | null;
    geoLocation?: string | null;
  }): Promise<DesktopLocalPersistenceSnapshotV1>;
  setPlatformInstanceNavVisibility(args: { instanceId: string; navVisible: boolean }): Promise<DesktopLocalPersistenceSnapshotV1>;
  releasePlatformInstance(args: { instanceId: string }): Promise<DesktopLocalPersistenceSnapshotV1>;
  archivePlatformInstance(args: { instanceId: string }): Promise<DesktopLocalPersistenceSnapshotV1>;
  activatePlatformInstance(args: { platform: string; instanceId?: string | null }): Promise<DesktopLocalPersistenceSnapshotV1>;
  refreshPlatformInstance(args: { platform: string; instanceId: string }): Promise<DesktopLocalPersistenceSnapshotV1>;
  resolvePluginRegistry(args?: {
    correlationId?: string;
    overrides?: Record<string, unknown>;
  }): Promise<unknown>;
  createAndAttachPluginDebugOverride(args: {
    pluginId: string;
    platform?: string;
    reason?: string;
    correlationId?: string;
    workspaceSessionId?: string;
  }): Promise<DebugSessionV1>;
  attachPluginDebugOverride(args: {
    sessionId: string;
    correlationId?: string;
  }): Promise<DebugSessionV1 | undefined>;
  clearPluginDebugOverride(): Promise<HostPluginResolutionSnapshot>;
  getPluginResolutionSnapshot(): Promise<HostPluginResolutionSnapshot>;
  upsertContactProfileAccount(args: {
    accountId: string;
    payload: ContactProfileAccountSnapshotV1;
  }): Promise<ContactProfileAccountV1>;
  getContactProfileAccount(args: { accountId: string }): Promise<ContactProfileAccountV1>;
  listContactProfiles(args: {
    accountId: string;
    keyword?: string;
    page?: number;
    pageSize?: number;
    prefetchAvatarCount?: number;
  }): Promise<ContactProfileListResponseV1>;
  findCachedContactProfileMatch(args: ContactProfileCachedMatchRequest): Promise<ContactProfileCachedMatchResponse>;
  resolveObservedContactProfileConversation(args: {
    accountId: string;
    peerId?: string;
    conversationId?: string;
    title?: string;
  }): Promise<ContactProfileObservedConversationResolveResponse>;
  hydrateContactProfileListItems(args: {
    items: ContactProfileListItemV1[];
    visibleStart?: number;
    visibleCount?: number;
  }): Promise<ContactProfileListItemV1[]>;
  getContactProfile(args: { accountId: string; contactId: string }): Promise<ContactProfileDetailV1>;
  createContactProfile(args: {
    accountId: string;
    payload: CreateContactProfileRequestV1;
  }): Promise<UpdateContactProfileResponseV1>;
  patchContactProfile(args: {
    accountId: string;
    contactId: string;
    payload: PatchContactProfileRequestV1;
  }): Promise<UpdateContactProfileResponseV1>;
  getContactProfileEffectiveSchemas(): Promise<ContactProfileEffectiveSchemasV1>;
  getContactProfileFieldSchemas(args?: { version?: string | null }): Promise<ContactProfileFieldSchemaSetV1>;
  upsertContactProfileFieldSchemas(args: { payload: ContactProfileFieldSchemaSetV1 }): Promise<ContactProfileFieldSchemaSetV1>;
  refreshContactProfileConversationDecorations(args?: {
    platform?: string | null;
    instanceId?: string | null;
  }): Promise<void>;
  getContactTagSchema(args?: { version?: string | null }): Promise<ContactTagSchemaV1>;
  upsertContactTagSchema(args: { payload: ContactTagSchemaV1 }): Promise<ContactTagSchemaV1>;
  getContactTags(args: { accountId: string; contactId: string }): Promise<ContactTagsResponseV1>;
  patchContactTags(args: {
    accountId: string;
    contactId: string;
    payload: PatchContactTagsRequestV1;
  }): Promise<ContactTagsResponseV1>;
  getContactProfileSyncStatus(args: { accountId: string }): Promise<ContactProfileSyncStatusV1>;
  getQuickPhraseCapability(args?: { forceRefresh?: boolean }): Promise<QuickPhraseCapabilitySnapshotV1>;
  listQuickPhraseCategories(): Promise<QuickPhraseCategoryListResponseV1>;
  createQuickPhraseCategory(args: { payload: CreateQuickPhraseCategoryRequestV1 }): Promise<QuickPhraseCategoryV1>;
  updateQuickPhraseCategory(args: {
    categoryId: string;
    payload: UpdateQuickPhraseCategoryRequestV1;
  }): Promise<QuickPhraseCategoryV1>;
  deleteQuickPhraseCategory(args: { categoryId: string }): Promise<{ id: string }>;
  listQuickPhrases(args: QuickPhraseListRequestV1): Promise<QuickPhraseListResponseV1>;
  createQuickPhrase(args: { payload: CreateQuickPhraseRequestV1 }): Promise<QuickPhraseV1>;
  updateQuickPhrase(args: {
    phraseId: string;
    payload: UpdateQuickPhraseRequestV1;
  }): Promise<QuickPhraseV1>;
  deleteQuickPhrase(args: { phraseId: string }): Promise<{ id: string }>;
  reorderQuickPhrases(args: ReorderQuickPhrasesRequestV1): Promise<ReorderQuickPhrasesResponseV1>;
  markQuickPhraseUsage(args: { phraseId: string }): Promise<QuickPhraseV1>;
  previewQuickPhraseImport(args: QuickPhraseImportPreviewRequestV1): Promise<QuickPhraseImportPreviewV1>;
  commitQuickPhraseImport(args: { importId: string }): Promise<QuickPhraseImportPreviewV1>;
  exportQuickPhrases(): Promise<QuickPhraseExportResultV1>;
  onQuickPhraseCapabilityChanged(
    listener: (snapshot: QuickPhraseCapabilitySnapshotV1) => void
  ): () => void;
  confirmContactProfileContextSwitch(args: {
    locale: Locale;
    targetTitle: string;
  }): Promise<'cancel' | 'discard' | 'save'>;
  forceWorkspaceRuntimeProbe(args: {
    platform: string;
    instanceId: string;
  }): Promise<{
    status: 'ok' | 'missing-handle' | 'unavailable' | 'unsupported-platform' | 'failed';
    platform: string;
    instanceId: string;
    url?: string | null;
    runtime?: unknown;
    outgoingSend?: unknown;
    error?: string;
  }>;
  forceWorkspaceRuntimeReinject(args: {
    platform: string;
    instanceId: string;
  }): Promise<{
    status: 'ok' | 'missing-handle' | 'unavailable' | 'unsupported-platform' | 'failed';
    platform: string;
    instanceId: string;
    url?: string | null;
    error?: string;
  }>;
  openSupportFeedbackWindow(args: { locale: Locale; theme?: DesktopWindowTheme }): Promise<void>;
  openAppUpdateWindow(args: { locale: Locale; theme?: DesktopWindowTheme }): Promise<void>;
  getAppUpdateState(): Promise<DesktopAppUpdateStateV1>;
  checkForAppUpdate(args?: { manual?: boolean }): Promise<DesktopAppUpdateStateV1>;
  onAppUpdateStateChanged?(listener: (state: DesktopAppUpdateStateV1) => void): () => void;
  openDuplicateFanDetectionWindow(args: {
    locale: Locale;
    theme?: DesktopWindowTheme;
    contextPayload?: DuplicateFanWindowContextPayload;
  }): Promise<void>;
  openWhatsAppDuplicateFanDetailWindow(args: WhatsAppDuplicateFanDetailWindowPayloadV1): Promise<void>;
  checkDuplicateFanBatch(args: DesktopDuplicateFanBatchCheckRequestV1): Promise<DesktopDuplicateFanBatchCheckResponseV1>;
  getDuplicateFanWorkbenchSnapshot(): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  importDuplicateFanCurrentItems(
    args: DesktopDuplicateFanWorkbenchImportRequestV1
  ): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  clearDuplicateFanCurrentItems(): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  deleteDuplicateFanCurrentItem(args: { id: string }): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  runDuplicateFanCurrentBatch(
    args?: DesktopDuplicateFanWorkbenchRunRequestV1
  ): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  getDuplicateFanBatchDetail(args: { batchId: string }): Promise<DesktopDuplicateFanWorkbenchBatchDetailV1 | null>;
  deleteDuplicateFanBatch(args: { batchId: string }): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  restoreDuplicateFanBatch(
    args: DesktopDuplicateFanWorkbenchRestoreBatchRequestV1
  ): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  openWhatsAppDirectChatByPhone(args: { instanceId: string; phone: string }): Promise<{ status: 'ok' }>;
  onContactProfileFocusRequest(
    listener: (request: DesktopContactProfileFocusRequest) => void
  ): () => void;
  onContactProfileRefreshRequest?(
    listener: (request: DesktopContactProfileRefreshRequest) => void
  ): () => void;
  getNetworkLogSnapshot(): Promise<NetworkLogSnapshotV1>;
  clearNetworkLogs(): Promise<NetworkLogSnapshotV1>;
  setNetworkLogEnabled(args: { enabled: boolean }): Promise<NetworkLogSnapshotV1>;
  openNetworkLogWindow(args: { locale: Locale }): Promise<void>;
  onNetworkLogEntry(listener: (entry: NetworkLogEntryV1) => void): () => void;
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
  setWorkspaceRuntimeTheme(args: { theme: DesktopWindowTheme }): Promise<void>;
  getRuntimeSummary(args?: { forceEntitlementRefresh?: boolean }): Promise<HostRuntimeSnapshot>;
  onEntitlementStatusBarChanged?(listener: (payload: {
    reason: string;
    entitlement: NonNullable<HostRuntimeSnapshot['entitlement']>;
  }) => void): () => void;
  onConsumptionModePolicyChanged?(listener: (payload: {
    reason: string;
    policy: DesktopConsumptionModePolicyV1 | null;
  }) => void): () => void;
};

type DesktopWindowState = {
  platform: NodeJS.Platform;
  isMaximized: boolean;
  isMaximizable: boolean;
  isFullScreen: boolean;
  isFocused: boolean;
  isAlwaysOnTop: boolean;
};

type DesktopWindowApi = {
  getState(): Promise<DesktopWindowState>;
  minimize(): Promise<void>;
  maximize(): Promise<void>;
  unmaximize(): Promise<void>;
  toggleMaximize(): Promise<DesktopWindowState>;
  toggleDevTools(): Promise<void>;
  setAlwaysOnTop(enabled: boolean): Promise<DesktopWindowState>;
  close(): Promise<void>;
  onStateChanged(listener: (state: DesktopWindowState) => void): () => void;
};

type RuntimeSummary = Awaited<ReturnType<DesktopBridgeApi['getRuntimeSummary']>>;
type QuotaStatusBarRefreshReason = 'auto' | 'manual' | 'retry' | 'event' | 'translation';
const QUOTA_STATUS_BAR_FOREGROUND_REFRESH_MS = 30_000;
const QUOTA_STATUS_BAR_BACKGROUND_REFRESH_MS = 90_000;
const QUOTA_STATUS_BAR_RETRY_MS = 15_000;

type DesktopConversationArchiveSnapshot = ConversationArchiveRuntimeSnapshotV1 & {
  schemaVersion?: number;
  userDataPath?: string;
  storageRootPath?: string;
  databasePath?: string | null;
  assetStagingPath?: string | null;
  translationReuse?: {
    reusableTranslationCacheSize?: number;
    gapFillInFlightCount?: number;
  };
};
type WorkbenchTool =
  | 'duplicate-fan'
  | 'lead-gen'
  | 'automation'
  | 'contacts'
  | 'teams'
  | 'tag-center'
  | 'proxy-management'
  | 'quick-phrase'
  | 'settings';
type AppLocalizedText = Parameters<typeof resolveDesktopUiLocalizedText>[1];
type HomeWorkspaceTabID = 'home-dashboard' | `tool:${WorkbenchTool}`;
type HomeWorkspaceTab = {
  id: HomeWorkspaceTabID;
  tool: WorkbenchTool | null;
  closable: boolean;
};
type WorkspaceSection = 'home' | 'platform' | 'user' | 'settings' | 'teams';
type PlatformAsideTab = 'contactTags' | 'platformInfo' | 'quickActions';
type NetworkLogFilter = 'host' | 'webcontents' | 'failed' | 'kt4' | 'private' | 'translation' | 'plugin';
type NetworkLogDetailTab = 'overview' | 'request' | 'response' | 'trace' | 'raw';

type NetworkLogDetailRow = {
  label: string;
  value?: string | number | boolean | null;
};

const NETWORK_LOG_FILTERS: Array<{ id: NetworkLogFilter; zh: string; en: string }> = [
  { id: 'host', zh: 'Host 宿主', en: 'Host' },
  { id: 'webcontents', zh: '页面侧', en: 'WebContents' },
  { id: 'failed', zh: '失败请求', en: 'Failed' },
  { id: 'kt4', zh: 'KT4 服务', en: 'KT4 Services' },
  { id: 'private', zh: '私有化', en: 'Private' },
  { id: 'translation', zh: '翻译', en: 'Translation' },
  { id: 'plugin', zh: '插件', en: 'Plugin' }
];

const NETWORK_LOG_DETAIL_TABS: Array<{ id: NetworkLogDetailTab; zh: string; en: string }> = [
  { id: 'overview', zh: '概览', en: 'Overview' },
  { id: 'request', zh: '请求', en: 'Request' },
  { id: 'response', zh: '响应', en: 'Response' },
  { id: 'trace', zh: '链路', en: 'Trace' },
  { id: 'raw', zh: '原始', en: 'Raw JSON' }
];

const NETWORK_LOG_RENDER_LIMIT = 200;
const NETWORK_LOG_REDACTED_VALUE = '[redacted]';
const NETWORK_LOG_SENSITIVE_KEY_PATTERN =
  /(authorization|cookie|token|password|secret|apikey|api-key|api_key|accessToken|refreshToken|set-cookie)/i;

function appendNetworkLogEntry(snapshot: NetworkLogSnapshotV1 | null, entry: NetworkLogEntryV1): NetworkLogSnapshotV1 {
  const currentEntries = snapshot?.entries ?? [];
  const existingIndex = currentEntries.findIndex((item) => item.id === entry.id);
  const mergedEntries =
    existingIndex >= 0
      ? currentEntries.map((item) => (item.id === entry.id ? entry : item))
      : [...currentEntries, entry].slice(-((snapshot?.capacity ?? 1000)));

  return {
    enabled: snapshot?.enabled ?? true,
    capacity: snapshot?.capacity ?? 1000,
    droppedCount: snapshot?.droppedCount ?? 0,
    total: mergedEntries.length,
    updatedAt: entry.endedAt ?? entry.startedAt,
    entries: mergedEntries
  };
}

function resolveNetworkLogChannelLabel(channel: NetworkLogChannelV1, locale: Locale) {
  if (channel === 'host') {
    return isChineseDesktopUiLocale(locale) ? 'Host' : 'Host';
  }
  return isChineseDesktopUiLocale(locale) ? '页面' : 'Web';
}

function resolveNetworkLogSourceLabel(entry: NetworkLogEntryV1, locale: Locale) {
  const labels: Record<NetworkLogEntryV1['source'], string> = {
    'host.fetch': isChineseDesktopUiLocale(locale) ? 'Host fetch' : 'Host fetch',
    'host.netFetch': isChineseDesktopUiLocale(locale) ? 'Host net.fetch' : 'Host net.fetch',
    'host.kt4Gateway': isChineseDesktopUiLocale(locale) ? 'KT4 Gateway' : 'KT4 Gateway',
    'host.translationProvider': isChineseDesktopUiLocale(locale) ? '翻译服务' : 'Translation',
    'host.privateRuntime': isChineseDesktopUiLocale(locale) ? '私有化' : 'Private',
    'host.pluginRuntime': isChineseDesktopUiLocale(locale) ? '插件服务' : 'Plugin',
    'webcontents.session': isChineseDesktopUiLocale(locale) ? '页面 Session' : 'Web Session',
    'webcontents.cdp': isChineseDesktopUiLocale(locale) ? '页面 CDP' : 'Web CDP'
  };
  return entry.serviceName ? `${labels[entry.source]} · ${entry.serviceName}` : labels[entry.source];
}

function isNetworkLogFailed(entry: NetworkLogEntryV1) {
  return Boolean(entry.error || entry.ok === false || (entry.status !== undefined && entry.status >= 400));
}

function matchesNetworkLogFilter(entry: NetworkLogEntryV1, filter: NetworkLogFilter) {
  if (filter === 'host') {
    return entry.channel === 'host';
  }
  if (filter === 'webcontents') {
    return entry.channel === 'webcontents';
  }
  if (filter === 'failed') {
    return isNetworkLogFailed(entry);
  }
  if (filter === 'kt4') {
    return entry.source === 'host.kt4Gateway' || Boolean(entry.serviceName?.startsWith('kt4-'));
  }
  if (filter === 'private') {
    return entry.source === 'host.privateRuntime' || entry.url.includes('/api/v1/privacy/');
  }
  if (filter === 'translation') {
    return entry.source === 'host.translationProvider' || entry.url.includes('/api/v1/translations/');
  }
  return entry.source === 'host.pluginRuntime' || entry.url.includes('/api/v1/plugin');
}

function formatNetworkLogTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function isNetworkLogSensitiveKey(key: string) {
  return NETWORK_LOG_SENSITIVE_KEY_PATTERN.test(key);
}

function redactNetworkLogUrl(value: string) {
  try {
    const url = new URL(value);
    url.searchParams.forEach((_paramValue, key) => {
      if (isNetworkLogSensitiveKey(key)) {
        url.searchParams.set(key, NETWORK_LOG_REDACTED_VALUE);
      }
    });
    return url.toString();
  } catch {
    return value.replace(
      /((?:token|password|secret|apiKey|api_key|api-key|accessToken|refreshToken)=)[^&\s]+/gi,
      `$1${NETWORK_LOG_REDACTED_VALUE}`
    );
  }
}

function redactNetworkLogHeaders(headers?: Record<string, string>) {
  if (!headers) {
    return undefined;
  }
  return Object.fromEntries(
    Object.entries(headers).map(([key, value]) => [
      key,
      isNetworkLogSensitiveKey(key) ? NETWORK_LOG_REDACTED_VALUE : `${value}`
    ])
  );
}

function redactNetworkLogJsonValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => redactNetworkLogJsonValue(item));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [
        key,
        isNetworkLogSensitiveKey(key) ? NETWORK_LOG_REDACTED_VALUE : redactNetworkLogJsonValue(item)
      ])
    );
  }
  return value;
}

function redactNetworkLogText(value: string) {
  return value
    .replace(
      /("(?:authorization|cookie|token|password|secret|apiKey|api_key|api-key|accessToken|refreshToken|set-cookie)"\s*:\s*")([^"]*)(")/gi,
      `$1${NETWORK_LOG_REDACTED_VALUE}$3`
    )
    .replace(
      /((?:token|password|secret|apiKey|api_key|api-key|accessToken|refreshToken)=)[^&\s]+/gi,
      `$1${NETWORK_LOG_REDACTED_VALUE}`
    );
}

function formatNetworkLogPreview(value: string | undefined, locale: Locale) {
  if (!value) {
    return isChineseDesktopUiLocale(locale) ? '无内容' : 'No content';
  }
  const trimmed = value.trim();
  if (/^[\[{]/.test(trimmed)) {
    try {
      return JSON.stringify(JSON.parse(trimmed), null, 2);
    } catch {
      return value;
    }
  }
  return value;
}

function redactNetworkLogPreview(value: string | undefined) {
  if (!value) {
    return value;
  }
  const trimmed = value.trim();
  if (/^[\[{]/.test(trimmed)) {
    try {
      return JSON.stringify(redactNetworkLogJsonValue(JSON.parse(trimmed)), null, 2);
    } catch {
      return redactNetworkLogText(value);
    }
  }
  return redactNetworkLogText(value);
}

function redactNetworkLogEntry(entry: NetworkLogEntryV1): NetworkLogEntryV1 {
  return {
    ...entry,
    url: redactNetworkLogUrl(entry.url),
    requestHeaders: redactNetworkLogHeaders(entry.requestHeaders),
    responseHeaders: redactNetworkLogHeaders(entry.responseHeaders),
    requestBodyPreview: redactNetworkLogPreview(entry.requestBodyPreview),
    responseBodyPreview: redactNetworkLogPreview(entry.responseBodyPreview),
    redacted: true
  };
}

function formatNetworkLogJson(value: unknown) {
  return JSON.stringify(value ?? {}, null, 2);
}

function formatNetworkLogValue(value: NetworkLogDetailRow['value'], locale: Locale) {
  if (value === undefined || value === null || value === '') {
    return isChineseDesktopUiLocale(locale) ? '无' : 'None';
  }
  return String(value);
}

function parseNetworkLogUrl(value: string) {
  try {
    const url = new URL(value);
    return {
      href: url.toString(),
      origin: url.origin,
      path: `${url.pathname}${url.hash}`,
      query: Array.from(url.searchParams.entries()).map(([key, itemValue]) => ({ key, value: itemValue }))
    };
  } catch {
    return {
      href: value,
      origin: '',
      path: value,
      query: [] as Array<{ key: string; value: string }>
    };
  }
}

function buildNetworkLogOverviewRows(entry: NetworkLogEntryV1, locale: Locale): NetworkLogDetailRow[] {
  return [
    { label: isChineseDesktopUiLocale(locale) ? '来源' : 'Source', value: resolveNetworkLogSourceLabel(entry, locale) },
    { label: isChineseDesktopUiLocale(locale) ? '通道' : 'Channel', value: resolveNetworkLogChannelLabel(entry.channel, locale) },
    { label: isChineseDesktopUiLocale(locale) ? '方法' : 'Method', value: entry.method },
    { label: isChineseDesktopUiLocale(locale) ? '状态' : 'Status', value: entry.status ?? (entry.error ? 'ERR' : '-') },
    { label: isChineseDesktopUiLocale(locale) ? '是否成功' : 'OK', value: entry.ok },
    { label: isChineseDesktopUiLocale(locale) ? '耗时' : 'Duration', value: entry.durationMs === undefined ? undefined : `${entry.durationMs} ms` },
    { label: isChineseDesktopUiLocale(locale) ? '开始时间' : 'Started At', value: entry.startedAt },
    { label: isChineseDesktopUiLocale(locale) ? '结束时间' : 'Ended At', value: entry.endedAt },
    { label: isChineseDesktopUiLocale(locale) ? '错误' : 'Error', value: entry.error }
  ];
}

function buildNetworkLogTraceRows(entry: NetworkLogEntryV1, locale: Locale): NetworkLogDetailRow[] {
  return [
    { label: 'id', value: entry.id },
    { label: 'sequence', value: entry.sequence },
    { label: 'traceId', value: entry.traceId },
    { label: 'correlationId', value: entry.correlationId },
    { label: isChineseDesktopUiLocale(locale) ? '服务' : 'Service', value: entry.serviceName },
    { label: isChineseDesktopUiLocale(locale) ? '平台' : 'Platform', value: entry.platform },
    { label: isChineseDesktopUiLocale(locale) ? '当前展示' : 'Current View', value: entry.redacted ? (isChineseDesktopUiLocale(locale) ? '已脱敏' : 'Redacted') : isChineseDesktopUiLocale(locale) ? '原始' : 'Raw' }
  ];
}

function buildNetworkLogDetailJson(entry: NetworkLogEntryV1 | null, locale: Locale) {
  if (!entry) {
    return isChineseDesktopUiLocale(locale) ? '选择一条请求查看详情' : 'Select a request to inspect details';
  }

  return JSON.stringify(
    {
      source: resolveNetworkLogSourceLabel(entry, locale),
      channel: entry.channel,
      method: entry.method,
      url: entry.url,
      status: entry.status,
      ok: entry.ok,
      durationMs: entry.durationMs,
      startedAt: entry.startedAt,
      endedAt: entry.endedAt,
      traceId: entry.traceId,
      correlationId: entry.correlationId,
      error: entry.error,
      requestHeaders: entry.requestHeaders,
      requestBodyPreview: entry.requestBodyPreview,
      responseHeaders: entry.responseHeaders,
      responseBodyPreview: entry.responseBodyPreview,
      redacted: entry.redacted
    },
    null,
    2
  );
}

function buildNetworkLogRowsText(rows: NetworkLogDetailRow[], locale: Locale) {
  return rows.map((row) => `${row.label}: ${formatNetworkLogValue(row.value, locale)}`).join('\n');
}

function buildNetworkLogDetailCopyText(tab: NetworkLogDetailTab, entry: NetworkLogEntryV1 | null, locale: Locale) {
  if (!entry) {
    return '';
  }
  if (tab === 'overview') {
    return buildNetworkLogRowsText(buildNetworkLogOverviewRows(entry, locale), locale);
  }
  if (tab === 'request') {
    const parsedUrl = parseNetworkLogUrl(entry.url);
    return [
      buildNetworkLogRowsText(
        [
          { label: isChineseDesktopUiLocale(locale) ? '方法' : 'Method', value: entry.method },
          { label: 'URL', value: parsedUrl.href },
          { label: 'Origin', value: parsedUrl.origin },
          { label: isChineseDesktopUiLocale(locale) ? '路径' : 'Path', value: parsedUrl.path }
        ],
        locale
      ),
      '',
      isChineseDesktopUiLocale(locale) ? 'Query 参数:' : 'Query Params:',
      parsedUrl.query.length > 0
        ? parsedUrl.query.map((item) => `${item.key}: ${item.value}`).join('\n')
        : isChineseDesktopUiLocale(locale)
          ? '无'
          : 'None',
      '',
      isChineseDesktopUiLocale(locale) ? '请求头:' : 'Request Headers:',
      formatNetworkLogJson(entry.requestHeaders),
      '',
      isChineseDesktopUiLocale(locale) ? '请求体 Preview:' : 'Request Body Preview:',
      formatNetworkLogPreview(entry.requestBodyPreview, locale)
    ].join('\n');
  }
  if (tab === 'response') {
    return [
      buildNetworkLogRowsText(
        [
          { label: isChineseDesktopUiLocale(locale) ? '状态' : 'Status', value: entry.status ?? (entry.error ? 'ERR' : '-') },
          { label: isChineseDesktopUiLocale(locale) ? '是否成功' : 'OK', value: entry.ok },
          { label: isChineseDesktopUiLocale(locale) ? '耗时' : 'Duration', value: entry.durationMs === undefined ? undefined : `${entry.durationMs} ms` },
          { label: isChineseDesktopUiLocale(locale) ? '错误' : 'Error', value: entry.error }
        ],
        locale
      ),
      '',
      isChineseDesktopUiLocale(locale) ? '响应头:' : 'Response Headers:',
      formatNetworkLogJson(entry.responseHeaders),
      '',
      isChineseDesktopUiLocale(locale) ? '响应体 Preview:' : 'Response Body Preview:',
      formatNetworkLogPreview(entry.responseBodyPreview, locale)
    ].join('\n');
  }
  if (tab === 'trace') {
    return buildNetworkLogRowsText(buildNetworkLogTraceRows(entry, locale), locale);
  }
  return buildNetworkLogDetailJson(entry, locale);
}

async function copyTextToClipboard(text: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', 'true');
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}
type SecondaryNavSection = Exclude<WorkspaceSection, 'home'>;
type UserSection = 'profile' | 'workspace' | 'session';
type SettingsSection =
  | 'general'
  | 'consumption'
  | 'network'
  | 'translation'
  | 'notifications'
  | 'shortcuts'
  | 'account'
  | 'about'
  | 'plugins'
  | 'engineering';
type TeamSection = 'joined' | 'created' | 'manageable';
type SecondaryNavMode = 'fixed' | 'floating';
const DEFAULT_SECONDARY_NAV_WIDTH = 150;
const MIN_SECONDARY_NAV_WIDTH = 150;
const MAX_SECONDARY_NAV_WIDTH = 320;
const COLLAPSED_PLATFORM_ASIDE_WIDTH = 52;
const DEFAULT_PLATFORM_ASIDE_WIDTH = 356;
const MIN_PLATFORM_ASIDE_WIDTH = 280;
const MAX_PLATFORM_ASIDE_WIDTH = 520;
const DEFAULT_WORKSPACE_ZOOM_FACTOR = 1;
const MIN_WORKSPACE_ZOOM_FACTOR = 0.6;
const MAX_WORKSPACE_ZOOM_FACTOR = 2;
const HOME_WORKSPACE_DEFAULT_TAB_ID: HomeWorkspaceTabID = 'home-dashboard';
const HOME_WORKSPACE_DEFAULT_TAB: HomeWorkspaceTab = {
  id: HOME_WORKSPACE_DEFAULT_TAB_ID,
  tool: null,
  closable: false
};
const HOME_WORKSPACE_BASE_TABS: HomeWorkspaceTab[] = [HOME_WORKSPACE_DEFAULT_TAB];
const HOME_SCENE_PLATFORM_COLUMNS = [
  ['whatsapp', 'line'],
  ['facebook', 'tiktok'],
  ['messenger', 'google-voice'],
  ['telegram', 'instagram'],
  ['telegram-cn', 'skype']
] as const;
type FloatingSecondaryNavState = {
  section: SecondaryNavSection;
  platformId?: string;
  pinned: boolean;
};
const FIRST_LOGIN_AT_KEY_PREFIX = 'kt4-desktop-first-login-at:';
const LEGACY_FIRST_LOGIN_AT_KEY_PREFIX = 'kt4-desktop-first-login-at:';
const LOCALE_STORAGE_KEY = 'kt4-desktop-locale';
const LEGACY_LOCALE_STORAGE_KEY = 'kt4-desktop-locale';
const ENGINEERING_MODE_STORAGE_KEY = 'kt4-desktop-engineering-mode';
const COLOR_MODE_STORAGE_KEY = 'kt4-desktop-color-mode';
const SUPPORT_FEEDBACK_DRAFT_STORAGE_KEY = 'kt4-desktop-support-feedback-draft';
const SUPPORT_FEEDBACK_INCLUDE_DIAGNOSTIC = true;
const SUPPORT_FEEDBACK_UNREAD_POLL_MS = 60_000;

const LOGIN_TOOL_VISUALS = {
  dark: {
    language: {
      bg: loginDarkToolBg,
      icon: loginDarkLanguageIcon,
      iconClassName: 'login-form__tool-button-visual-icon--language-dark'
    },
    theme: {
      bg: loginDarkToolBg,
      icon: loginDarkSunIcon,
      iconClassName: 'login-form__tool-button-visual-icon--theme-dark'
    },
    settings: {
      bg: loginDarkToolBg,
      icon: loginDarkSettingsIcon,
      iconClassName: 'login-form__tool-button-visual-icon--settings-dark'
    }
  },
  light: {
    language: {
      bg: loginLightToolBg,
      icon: loginLightLanguageIcon,
      iconClassName: 'login-form__tool-button-visual-icon--language-light'
    },
    theme: {
      bg: loginLightToolBg,
      icon: loginLightMoonIcon,
      iconClassName: 'login-form__tool-button-visual-icon--theme-light'
    },
    settings: {
      bg: loginLightToolBg,
      icon: loginLightSettingsIcon,
      iconClassName: 'login-form__tool-button-visual-icon--settings-light'
    }
  }
} as const;

declare global {
  interface Window {
    kt4Desktop?: DesktopBridgeApi;
    kt4Window?: DesktopWindowApi;
  }

  namespace JSX {
    interface IntrinsicElements {
      webview: any;
    }
  }
}

const LOGIN_COPY: Record<
  'zh-CN' | 'en-US',
  {
    eyebrow: string;
    title: string;
    lead: string;
    username: string;
    password: string;
    usernamePlaceholder: string;
    passwordPlaceholder: string;
    submit: string;
    submitting: string;
    register: string;
    registerTitle: string;
    registerLead: string;
    registerUsername: string;
    registerDisplayName: string;
    registerPassword: string;
    registerConfirmPassword: string;
    registerInviteCode: string;
    registerUsernamePlaceholder: string;
    registerDisplayNamePlaceholder: string;
    registerPasswordPlaceholder: string;
    registerConfirmPasswordPlaceholder: string;
    registerInviteCodePlaceholder: string;
    registerMissing: string;
    registerPasswordMismatch: string;
    registerPending: string;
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
    title: '欢迎登录',
    lead: '控天AI智能拓客系统，聚焦社交平台客户沟通、自动翻译、推荐回复、接粉获客与自动化作业，帮助业务团队更高效地持续跟进客户。',
    username: '账号',
    password: '密码',
    usernamePlaceholder: '请输入账号',
    passwordPlaceholder: '请输入密码',
    submit: '登录',
    submitting: '登录中...',
    register: '注册',
    registerTitle: '注册业务账号',
    registerLead: '填写账号信息后创建客户端账号；团队绑定码用于加入指定团队。',
    registerUsername: '账号',
    registerDisplayName: '姓名 / 昵称',
    registerPassword: '密码',
    registerConfirmPassword: '确认密码',
    registerInviteCode: '团队绑定码 / 邀请码',
    registerUsernamePlaceholder: '请输入登录账号',
    registerDisplayNamePlaceholder: '请输入姓名或昵称',
    registerPasswordPlaceholder: '请输入密码',
    registerConfirmPasswordPlaceholder: '请再次输入密码',
    registerInviteCodePlaceholder: '可选，已有团队绑定码时填写',
    registerMissing: '请填写账号、密码和确认密码',
    registerPasswordMismatch: '两次输入的密码不一致',
    registerPending: '注册接口待接入，当前仅完成注册表单入口。',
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
    title: 'Welcome to log in',
    lead: 'Kontian AI Smart Growth focuses on social customer communication, auto translation, reply suggestions, lead generation, and automation to help teams follow up customers more efficiently.',
    username: 'Username',
    password: 'Password',
    usernamePlaceholder: 'Enter username',
    passwordPlaceholder: 'Enter password',
    submit: 'Sign In',
    submitting: 'Signing in...',
    register: 'Register',
    registerTitle: 'Register Business Account',
    registerLead: 'Create a client account. Use a team binding or invite code to join a team.',
    registerUsername: 'Username',
    registerDisplayName: 'Name / Nickname',
    registerPassword: 'Password',
    registerConfirmPassword: 'Confirm Password',
    registerInviteCode: 'Team Binding / Invite Code',
    registerUsernamePlaceholder: 'Enter username',
    registerDisplayNamePlaceholder: 'Enter name or nickname',
    registerPasswordPlaceholder: 'Enter password',
    registerConfirmPasswordPlaceholder: 'Enter password again',
    registerInviteCodePlaceholder: 'Optional if you have a team code',
    registerMissing: 'Enter username, password, and confirmation',
    registerPasswordMismatch: 'Passwords do not match',
    registerPending: 'Registration API is not connected yet. The form entry is ready.',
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

const DEBUG_QUICK_LOGIN_ACCOUNTS: Array<{
  key: string;
  username: string;
  password: string;
  zhLabel: string;
  enLabel: string;
  zhHint: string;
  enHint: string;
}> = [];

const DEFAULT_DEBUG_LOGIN_ACCOUNT = DEBUG_QUICK_LOGIN_ACCOUNTS[0] ?? null;

const LOGIN_SCENE_COPY: Record<
  'zh-CN' | 'en-US',
  {
    title: string;
    leadLines: string[];
    username: string;
    password: string;
    usernamePlaceholder: string;
    passwordPlaceholder: string;
    submit: string;
    reset: string;
    register: string;
    version: string;
  }
> = {
  'zh-CN': {
    title: '欢迎登录',
    leadLines: [
      '宝金出海，聚焦社交平台客户沟通、自动翻译、推荐回复、接粉获客、客户运营与自动化作业，',
      '帮助业务团队更高效、持续地跟进客户。',
      ''
    ],
    username: '账号',
    password: '密码',
    usernamePlaceholder: '请输入账号',
    passwordPlaceholder: '请输入密码',
    submit: '登录',
    reset: '清空',
    register: '注册',
    version: '版本'
  },
  'en-US': {
    title: 'Welcome to log in',
    leadLines: [
      'Baojin Overseas, Focusing on Customer Communication on Social Platforms',
      'Connectivity, automatic translation, recommended replies, follower acquisition, customer engagement, and automation',
      'The assignment aims to assist the business team in more efficiently and continuously following up with clients,'
    ],
    username: 'account',
    password: 'password',
    usernamePlaceholder: 'Please enter your account',
    passwordPlaceholder: 'Please enter the password',
    submit: 'Login',
    reset: 'Clear',
    register: 'Register',
    version: 'Version'
  }
};

const WORKBENCH_COPY: Record<
  'zh-CN' | 'en-US',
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
    logoutConfirmTitle: string;
    logoutConfirmDetail: string;
    logoutConfirmCancel: string;
    logoutConfirmConfirm: string;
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
    seamReady: '已就绪',
    seamPending: '未接入',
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
    logoutConfirmTitle: '确认退出登录？',
    logoutConfirmDetail: '退出后会清理当前登录状态，并返回登录页。',
    logoutConfirmCancel: '取消',
    logoutConfirmConfirm: '确认退出',
    tools: {
      'lead-gen': '接粉获客',
      automation: '自动化',
      contacts: '客户管理',
      teams: '团队管理',
      'tag-center': '客户属性',
      'duplicate-fan': '重粉检测',
      'proxy-management': '代理管理',
      'quick-phrase': '快捷话术',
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
    seamReady: 'Ready',
    seamPending: 'Not connected',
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
    logoutConfirmTitle: 'Log out?',
    logoutConfirmDetail: 'This will clear the current session and return to the sign-in page.',
    logoutConfirmCancel: 'Cancel',
    logoutConfirmConfirm: 'Log Out',
    tools: {
      'lead-gen': 'Lead Gen',
      automation: 'Automation',
      contacts: 'Contacts',
      teams: 'Team Management',
      'tag-center': 'Customer Attributes',
      'duplicate-fan': 'Duplicate Detection',
      'proxy-management': 'Proxy Management',
      'quick-phrase': 'Quick Phrases',
      settings: 'Settings'
    },
    suggestionItems: ['Welcome opener', 'Pricing follow-up', 'Confirmation prompt'],
    quickActionsItems: ['Re-inject runtime', 'Open debug summary', 'Preview in window'],
    profileSummary: 'The client focuses on business chat operations. Supervision and private control stay out of first-level navigation.',
    profileDetail: 'Contact profile, tiering tags, and follow-up history will be mounted here later.',
    emptyLine: 'Waiting for real platform page'
  }
};

type WorkbenchCopy = typeof WORKBENCH_COPY['en-US'];
type WorkbenchTextKey = {
  [K in keyof WorkbenchCopy]: WorkbenchCopy[K] extends string ? K : never;
}[keyof WorkbenchCopy];

const WORKBENCH_TEXT_LABELS: Partial<Record<WorkbenchTextKey, AppLocalizedText>> = {
  searchPlaceholder: {
    'zh-CN': '搜索平台、会话或联系人',
    'en-US': 'Search platform, session, or contact',
    'zh-TW': '搜尋平台、會話或聯絡人',
    'ja-JP': 'プラットフォーム、セッション、連絡先を検索',
    'ko-KR': '플랫폼, 세션 또는 연락처 검색',
    'th-TH': 'ค้นหาแพลตฟอร์ม เซสชัน หรือผู้ติดต่อ',
    'vi-VN': 'Tìm nền tảng, phiên hoặc liên hệ',
    'id-ID': 'Cari platform, sesi, atau kontak',
    'es-ES': 'Buscar plataforma, sesión o contacto',
    'pt-BR': 'Buscar plataforma, sessão ou contato'
  },
  officialMode: {
    'zh-CN': '官方模式',
    'en-US': 'Official Mode',
    'zh-TW': '官方模式',
    'ja-JP': '公式モード',
    'ko-KR': '공식 모드',
    'th-TH': 'โหมดทางการ',
    'vi-VN': 'Chế độ chính thức',
    'id-ID': 'Mode resmi',
    'es-ES': 'Modo oficial',
    'pt-BR': 'Modo oficial'
  },
  privateMode: {
    'zh-CN': '私有模式',
    'en-US': 'Private Mode',
    'zh-TW': '私有模式',
    'ja-JP': 'プライベートモード',
    'ko-KR': '프라이빗 모드',
    'th-TH': 'โหมดส่วนตัว',
    'vi-VN': 'Chế độ riêng tư',
    'id-ID': 'Mode privat',
    'es-ES': 'Modo privado',
    'pt-BR': 'Modo privado'
  },
  platformLabel: {
    'zh-CN': '平台工作区',
    'en-US': 'Platform Workspace',
    'zh-TW': '平台工作區',
    'ja-JP': 'プラットフォーム作業エリア',
    'ko-KR': '플랫폼 작업 영역',
    'th-TH': 'พื้นที่ทำงานแพลตฟอร์ม',
    'vi-VN': 'Không gian nền tảng',
    'id-ID': 'Ruang kerja platform',
    'es-ES': 'Área de plataforma',
    'pt-BR': 'Área da plataforma'
  },
  toolsLabel: {
    'zh-CN': '工具入口',
    'en-US': 'Tools',
    'zh-TW': '工具入口',
    'ja-JP': 'ツール',
    'ko-KR': '도구',
    'th-TH': 'เครื่องมือ',
    'vi-VN': 'Công cụ',
    'id-ID': 'Alat',
    'es-ES': 'Herramientas',
    'pt-BR': 'Ferramentas'
  },
  workbenchTitle: {
    'zh-CN': '聊天作业台',
    'en-US': 'Chat Workspace',
    'zh-TW': '聊天作業台',
    'ja-JP': 'チャット作業台',
    'ko-KR': '채팅 작업대',
    'th-TH': 'พื้นที่งานแชต',
    'vi-VN': 'Không gian trò chuyện',
    'id-ID': 'Ruang kerja chat',
    'es-ES': 'Área de chat',
    'pt-BR': 'Área de chat'
  },
  workbenchLead: {
    'zh-CN': '中间区域直接承载社交平台原生 Web 页面。会话列表、聊天内容和输入区保持平台原生布局，宿主只提供外层状态与辅助能力。',
    'en-US': 'The center area hosts the native social web page. Session list, chat content, and input stay native while the host adds outer status and assistant capabilities.',
    'zh-TW': '中間區域直接承載社交平台原生 Web 頁面。會話列表、聊天內容和輸入區保持平台原生布局，宿主只提供外層狀態與輔助能力。',
    'ja-JP': '中央エリアにはソーシャル Web ページをそのまま表示します。会話一覧、内容、入力は原生レイアウトを保ち、ホストは外側の状態と補助機能だけを提供します。',
    'ko-KR': '중앙 영역은 소셜 Web 페이지를 원본 그대로 표시합니다. 세션 목록, 대화 내용, 입력 영역은 플랫폼 원본 레이아웃을 유지하고, 호스트는 외부 상태와 보조 기능만 제공합니다.',
    'th-TH': 'พื้นที่กลางแสดงหน้าเว็บโซเชียลดั้งเดิม รายการเซสชัน เนื้อหาแชต และช่องพิมพ์คงรูปแบบของแพลตฟอร์ม โฮสต์เพิ่มเฉพาะสถานะและผู้ช่วย',
    'vi-VN': 'Khu vực giữa hiển thị trang web xã hội gốc. Danh sách phiên, nội dung trò chuyện và nhập liệu giữ bố cục nền tảng; khung ngoài chỉ thêm trạng thái và trợ lý.',
    'id-ID': 'Area tengah menampilkan halaman web sosial asli. Daftar sesi, isi chat, dan input tetap mengikuti platform; host hanya menambahkan status luar dan bantuan.',
    'es-ES': 'El área central aloja la web social nativa. La lista de sesiones, el chat y la entrada mantienen el diseño de la plataforma; el host solo añade estado exterior y asistencia.',
    'pt-BR': 'A área central carrega a web social nativa. Lista de sessões, conversa e entrada mantêm o layout da plataforma; o host só adiciona status externo e assistência.'
  },
  nativeList: {
    'zh-CN': '原生会话列表',
    'en-US': 'Native Session List',
    'zh-TW': '原生會話列表',
    'ja-JP': '原生セッション一覧',
    'ko-KR': '기본 세션 목록',
    'th-TH': 'รายการเซสชันดั้งเดิม',
    'vi-VN': 'Danh sách phiên gốc',
    'id-ID': 'Daftar sesi native',
    'es-ES': 'Lista de sesiones nativa',
    'pt-BR': 'Lista de sessões nativa'
  },
  nativeChat: {
    'zh-CN': '原生聊天内容区',
    'en-US': 'Native Conversation Area',
    'zh-TW': '原生聊天內容區',
    'ja-JP': '原生会話エリア',
    'ko-KR': '기본 대화 영역',
    'th-TH': 'พื้นที่สนทนาดั้งเดิม',
    'vi-VN': 'Vùng hội thoại gốc',
    'id-ID': 'Area percakapan native',
    'es-ES': 'Área de conversación nativa',
    'pt-BR': 'Área de conversa nativa'
  },
  nativeInput: {
    'zh-CN': '原生输入区',
    'en-US': 'Native Input Area',
    'zh-TW': '原生輸入區',
    'ja-JP': '原生入力エリア',
    'ko-KR': '기본 입력 영역',
    'th-TH': 'พื้นที่พิมพ์ดั้งเดิม',
    'vi-VN': 'Vùng nhập liệu gốc',
    'id-ID': 'Area input native',
    'es-ES': 'Área de entrada nativa',
    'pt-BR': 'Área de entrada nativa'
  },
  logout: {
    'zh-CN': '退出登录',
    'en-US': 'Log Out',
    'zh-TW': '登出',
    'ja-JP': 'ログアウト',
    'ko-KR': '로그아웃',
    'th-TH': 'ออกจากระบบ',
    'vi-VN': 'Đăng xuất',
    'id-ID': 'Keluar',
    'es-ES': 'Cerrar sesión',
    'pt-BR': 'Sair'
  },
  logoutConfirmTitle: {
    'zh-CN': '确认退出登录？',
    'en-US': 'Log out?',
    'zh-TW': '確認登出？',
    'ja-JP': 'ログアウトしますか？',
    'ko-KR': '로그아웃할까요?',
    'th-TH': 'ออกจากระบบหรือไม่',
    'vi-VN': 'Đăng xuất?',
    'id-ID': 'Keluar?',
    'es-ES': '¿Cerrar sesión?',
    'pt-BR': 'Sair?'
  },
  logoutConfirmDetail: {
    'zh-CN': '退出后会清理当前登录状态，并返回登录页。',
    'en-US': 'This will clear the current session and return to the sign-in page.',
    'zh-TW': '登出後會清理目前登入狀態，並返回登入頁。',
    'ja-JP': '現在のログイン状態をクリアしてログイン画面に戻ります。',
    'ko-KR': '현재 로그인 상태를 지우고 로그인 화면으로 돌아갑니다.',
    'th-TH': 'จะล้างสถานะการเข้าสู่ระบบปัจจุบันและกลับไปหน้าเข้าสู่ระบบ',
    'vi-VN': 'Phiên đăng nhập hiện tại sẽ được xóa và quay lại trang đăng nhập.',
    'id-ID': 'Sesi saat ini akan dibersihkan dan kembali ke halaman masuk.',
    'es-ES': 'Se limpiará la sesión actual y volverás a la pantalla de inicio de sesión.',
    'pt-BR': 'A sessão atual será limpa e você voltará para a tela de login.'
  },
  logoutConfirmCancel: {
    'zh-CN': '取消',
    'en-US': 'Cancel',
    'zh-TW': '取消',
    'ja-JP': 'キャンセル',
    'ko-KR': '취소',
    'th-TH': 'ยกเลิก',
    'vi-VN': 'Hủy',
    'id-ID': 'Batal',
    'es-ES': 'Cancelar',
    'pt-BR': 'Cancelar'
  },
  logoutConfirmConfirm: {
    'zh-CN': '确认退出',
    'en-US': 'Log Out',
    'zh-TW': '確認登出',
    'ja-JP': 'ログアウト',
    'ko-KR': '로그아웃',
    'th-TH': 'ออกจากระบบ',
    'vi-VN': 'Đăng xuất',
    'id-ID': 'Keluar',
    'es-ES': 'Cerrar sesión',
    'pt-BR': 'Sair'
  },
  replySuggestions: {
    'zh-CN': '推荐回复',
    'en-US': 'Reply Suggestions',
    'zh-TW': '推薦回覆',
    'ja-JP': '返信候補',
    'ko-KR': '추천 답변',
    'th-TH': 'คำตอบแนะนำ',
    'vi-VN': 'Gợi ý trả lời',
    'id-ID': 'Saran balasan',
    'es-ES': 'Sugerencias de respuesta',
    'pt-BR': 'Sugestões de resposta'
  },
  contactProfile: {
    'zh-CN': '客户画像',
    'en-US': 'Contact Profile',
    'zh-TW': '客戶畫像',
    'ja-JP': '顧客プロフィール',
    'ko-KR': '고객 프로필',
    'th-TH': 'โปรไฟล์ลูกค้า',
    'vi-VN': 'Hồ sơ khách hàng',
    'id-ID': 'Profil pelanggan',
    'es-ES': 'Perfil de cliente',
    'pt-BR': 'Perfil do cliente'
  },
  quickActions: {
    'zh-CN': '快捷动作',
    'en-US': 'Quick Actions',
    'zh-TW': '快速動作',
    'ja-JP': 'クイック操作',
    'ko-KR': '빠른 작업',
    'th-TH': 'การทำงานด่วน',
    'vi-VN': 'Thao tác nhanh',
    'id-ID': 'Aksi cepat',
    'es-ES': 'Acciones rápidas',
    'pt-BR': 'Ações rápidas'
  },
  sessionStatus: {
    'zh-CN': '会话状态',
    'en-US': 'Session Status',
    'zh-TW': '會話狀態',
    'ja-JP': 'セッション状態',
    'ko-KR': '세션 상태',
    'th-TH': 'สถานะเซสชัน',
    'vi-VN': 'Trạng thái phiên',
    'id-ID': 'Status sesi',
    'es-ES': 'Estado de sesión',
    'pt-BR': 'Status da sessão'
  },
  lifecycle: {
    'zh-CN': '生命周期',
    'en-US': 'Lifecycle',
    'zh-TW': '生命週期',
    'ja-JP': 'ライフサイクル',
    'ko-KR': '수명 주기',
    'th-TH': 'วงจรชีวิต',
    'vi-VN': 'Vòng đời',
    'id-ID': 'Siklus hidup',
    'es-ES': 'Ciclo de vida',
    'pt-BR': 'Ciclo de vida'
  },
  seamReady: {
    'zh-CN': '已就绪',
    'en-US': 'Ready',
    'zh-TW': '已就緒',
    'ja-JP': '準備完了',
    'ko-KR': '준비됨',
    'th-TH': 'พร้อม',
    'vi-VN': 'Sẵn sàng',
    'id-ID': 'Siap',
    'es-ES': 'Listo',
    'pt-BR': 'Pronto'
  },
  seamPending: {
    'zh-CN': '未接入',
    'en-US': 'Not connected',
    'zh-TW': '未接入',
    'ja-JP': '未接続',
    'ko-KR': '연결 안 됨',
    'th-TH': 'ยังไม่เชื่อมต่อ',
    'vi-VN': 'Chưa kết nối',
    'id-ID': 'Belum terhubung',
    'es-ES': 'Sin conectar',
    'pt-BR': 'Não conectado'
  },
  injection: {
    'zh-CN': '注入状态',
    'en-US': 'Injection',
    'zh-TW': '注入狀態',
    'ja-JP': '注入状態',
    'ko-KR': '주입 상태',
    'th-TH': 'สถานะการฉีด',
    'vi-VN': 'Trạng thái chèn',
    'id-ID': 'Status injeksi',
    'es-ES': 'Inyección',
    'pt-BR': 'Injeção'
  },
  translationProvider: {
    'zh-CN': '翻译',
    'en-US': 'Translation',
    'zh-TW': '翻譯',
    'ja-JP': '翻訳',
    'ko-KR': '번역',
    'th-TH': 'การแปล',
    'vi-VN': 'Dịch',
    'id-ID': 'Terjemahan',
    'es-ES': 'Traducción',
    'pt-BR': 'Tradução'
  },
  proxyMode: {
    'zh-CN': '代理',
    'en-US': 'Proxy',
    'zh-TW': '代理',
    'ja-JP': 'プロキシ',
    'ko-KR': '프록시',
    'th-TH': 'พร็อกซี',
    'vi-VN': 'Proxy',
    'id-ID': 'Proxy',
    'es-ES': 'Proxy',
    'pt-BR': 'Proxy'
  },
  pipelineState: {
    'zh-CN': '流水线',
    'en-US': 'Pipeline',
    'zh-TW': '流程線',
    'ja-JP': 'パイプライン',
    'ko-KR': '파이프라인',
    'th-TH': 'ไปป์ไลน์',
    'vi-VN': 'Pipeline',
    'id-ID': 'Pipeline',
    'es-ES': 'Pipeline',
    'pt-BR': 'Pipeline'
  },
  profileSummary: {
    'zh-CN': '当前以业务作业为核心，监管与私有化能力不作为一级导航展示。',
    'en-US': 'The client focuses on business chat operations. Supervision and private control stay out of first-level navigation.',
    'zh-TW': '目前以業務作業為核心，監管與私有化能力不作為一級導航展示。',
    'ja-JP': '現在は業務チャット作業を中心にし、監査や私有化機能は第一階層ナビに出しません。',
    'ko-KR': '현재는 업무 채팅 작업을 중심으로 하며, 감독 및 사유화 기능은 1단계 내비게이션에 표시하지 않습니다.',
    'th-TH': 'ไคลเอนต์เน้นงานแชตธุรกิจ ส่วนการกำกับดูแลและความสามารถส่วนตัวไม่แสดงเป็นเมนูหลัก',
    'vi-VN': 'Ứng dụng tập trung vào thao tác trò chuyện nghiệp vụ; giám sát và riêng tư hóa không nằm ở điều hướng cấp một.',
    'id-ID': 'Klien berfokus pada operasi chat bisnis. Supervisi dan kontrol privat tidak ditampilkan di navigasi utama.',
    'es-ES': 'El cliente se centra en operaciones de chat comercial. Supervisión y control privado no aparecen en la navegación principal.',
    'pt-BR': 'O cliente foca em operações de chat comercial. Supervisão e controle privado ficam fora da navegação principal.'
  },
  profileDetail: {
    'zh-CN': '后续会把联系人画像、分层标签和历史跟进摘要挂到这里。',
    'en-US': 'Contact profile, tiering tags, and follow-up history will be mounted here later.',
    'zh-TW': '後續會把聯絡人畫像、分層標籤和歷史跟進摘要掛到這裡。',
    'ja-JP': '今後、連絡先プロフィール、階層タグ、過去のフォロー要約をここに表示します。',
    'ko-KR': '이후 연락처 프로필, 등급 태그, 과거 후속 요약을 여기에 표시합니다.',
    'th-TH': 'ภายหลังจะแสดงโปรไฟล์ผู้ติดต่อ แท็กระดับ และสรุปการติดตามไว้ที่นี่',
    'vi-VN': 'Hồ sơ liên hệ, thẻ phân tầng và tóm tắt theo dõi sẽ được gắn tại đây.',
    'id-ID': 'Profil kontak, tag tingkatan, dan ringkasan tindak lanjut akan ditampilkan di sini.',
    'es-ES': 'Aquí se mostrará después el perfil de contacto, etiquetas por nivel e historial de seguimiento.',
    'pt-BR': 'Perfil do contato, etiquetas de camada e histórico de acompanhamento aparecerão aqui.'
  },
  emptyLine: {
    'zh-CN': '待接真实平台页面',
    'en-US': 'Waiting for real platform page',
    'zh-TW': '等待接入真實平台頁面',
    'ja-JP': '実際の平台ページを待機中',
    'ko-KR': '실제 플랫폼 페이지 대기 중',
    'th-TH': 'รอหน้าแพลตฟอร์มจริง',
    'vi-VN': 'Đang chờ trang nền tảng thật',
    'id-ID': 'Menunggu halaman platform asli',
    'es-ES': 'Esperando página real de la plataforma',
    'pt-BR': 'Aguardando página real da plataforma'
  }
};

const WORKBENCH_SUGGESTION_ITEMS: Record<Locale, string[]> = {
  'zh-CN': ['标准欢迎语', '报价跟进回复', '催促确认话术'],
  'en-US': ['Welcome opener', 'Pricing follow-up', 'Confirmation prompt'],
  'zh-TW': ['標準歡迎語', '報價跟進回覆', '催促確認話術'],
  'ja-JP': ['標準の歓迎文', '見積もりフォロー', '確認催促文'],
  'ko-KR': ['표준 환영 문구', '견적 후속 답변', '확인 요청 문구'],
  'th-TH': ['คำทักทายมาตรฐาน', 'ติดตามใบเสนอราคา', 'กระตุ้นให้ยืนยัน'],
  'vi-VN': ['Lời chào chuẩn', 'Phản hồi báo giá', 'Nhắc xác nhận'],
  'id-ID': ['Sapaan standar', 'Tindak lanjut harga', 'Pengingat konfirmasi'],
  'es-ES': ['Bienvenida estándar', 'Seguimiento de precio', 'Solicitud de confirmación'],
  'pt-BR': ['Boas-vindas padrão', 'Acompanhamento de preço', 'Pedido de confirmação']
};

const WORKBENCH_QUICK_ACTION_ITEMS: Record<Locale, string[]> = {
  'zh-CN': ['重新注入', '打开调试摘要', '独立窗口预览'],
  'en-US': ['Re-inject runtime', 'Open debug summary', 'Preview in window'],
  'zh-TW': ['重新注入', '開啟除錯摘要', '獨立視窗預覽'],
  'ja-JP': ['再注入', 'デバッグ概要を開く', '別ウィンドウでプレビュー'],
  'ko-KR': ['다시 주입', '디버그 요약 열기', '별도 창 미리보기'],
  'th-TH': ['ฉีดใหม่', 'เปิดสรุปดีบัก', 'ดูตัวอย่างในหน้าต่าง'],
  'vi-VN': ['Chèn lại', 'Mở tóm tắt gỡ lỗi', 'Xem trước trong cửa sổ'],
  'id-ID': ['Suntik ulang', 'Buka ringkasan debug', 'Pratinjau di jendela'],
  'es-ES': ['Reinyectar runtime', 'Abrir resumen de depuración', 'Previsualizar en ventana'],
  'pt-BR': ['Reinjetar runtime', 'Abrir resumo de depuração', 'Pré-visualizar em janela']
};

const WORKBENCH_TOOL_LABELS: Record<WorkbenchTool, AppLocalizedText> = {
  'lead-gen': {
    'zh-CN': '接粉获客',
    'en-US': 'Lead Gen',
    'zh-TW': '接粉獲客',
    'ja-JP': 'リード獲得',
    'ko-KR': '리드 확보',
    'th-TH': 'หาลีด',
    'vi-VN': 'Tạo khách hàng',
    'id-ID': 'Lead gen',
    'es-ES': 'Captación',
    'pt-BR': 'Geração de leads'
  },
  automation: {
    'zh-CN': '自动化',
    'en-US': 'Automation',
    'zh-TW': '自動化',
    'ja-JP': '自動化',
    'ko-KR': '자동화',
    'th-TH': 'อัตโนมัติ',
    'vi-VN': 'Tự động hóa',
    'id-ID': 'Otomasi',
    'es-ES': 'Automatización',
    'pt-BR': 'Automação'
  },
  contacts: {
    'zh-CN': '客户管理',
    'en-US': 'Contacts',
    'zh-TW': '客戶管理',
    'ja-JP': '顧客管理',
    'ko-KR': '고객 관리',
    'th-TH': 'จัดการลูกค้า',
    'vi-VN': 'Quản lý khách',
    'id-ID': 'Kontak',
    'es-ES': 'Contactos',
    'pt-BR': 'Contatos'
  },
  teams: {
    'zh-CN': '团队管理',
    'en-US': 'Team Management',
    'zh-TW': '團隊管理',
    'ja-JP': 'チーム管理',
    'ko-KR': '팀 관리',
    'th-TH': 'จัดการทีม',
    'vi-VN': 'Quản lý đội nhóm',
    'id-ID': 'Manajemen tim',
    'es-ES': 'Gestión de equipo',
    'pt-BR': 'Gestão de equipe'
  },
  'tag-center': {
    'zh-CN': '客户属性',
    'en-US': 'Customer Attributes',
    'zh-TW': '客戶屬性',
    'ja-JP': '顧客属性',
    'ko-KR': '고객 속성',
    'th-TH': 'คุณสมบัติลูกค้า',
    'vi-VN': 'Thuộc tính khách',
    'id-ID': 'Atribut pelanggan',
    'es-ES': 'Atributos de cliente',
    'pt-BR': 'Atributos do cliente'
  },
  'duplicate-fan': {
    'zh-CN': '重粉检测',
    'en-US': 'Duplicate Detection',
    'zh-TW': '重粉檢測',
    'ja-JP': '重複検出',
    'ko-KR': '중복 팬 감지',
    'th-TH': 'ตรวจซ้ำ',
    'vi-VN': 'Kiểm tra trùng',
    'id-ID': 'Deteksi duplikat',
    'es-ES': 'Detección duplicada',
    'pt-BR': 'Detecção duplicada'
  },
  'proxy-management': {
    'zh-CN': '代理管理',
    'en-US': 'Proxy Management',
    'zh-TW': '代理管理',
    'ja-JP': 'プロキシ管理',
    'ko-KR': '프록시 관리',
    'th-TH': 'จัดการพร็อกซี',
    'vi-VN': 'Quản lý proxy',
    'id-ID': 'Manajemen proxy',
    'es-ES': 'Gestión de proxy',
    'pt-BR': 'Gestão de proxy'
  },
  'quick-phrase': {
    'zh-CN': '快捷话术',
    'en-US': 'Quick Phrases',
    'zh-TW': '快捷話術',
    'ja-JP': 'クイック返信',
    'ko-KR': '빠른 답변',
    'th-TH': 'คำตอบด่วน',
    'vi-VN': 'Câu trả lời nhanh',
    'id-ID': 'Frasa cepat',
    'es-ES': 'Respuestas rápidas',
    'pt-BR': 'Respostas rápidas'
  },
  settings: {
    'zh-CN': '设置',
    'en-US': 'Settings',
    'zh-TW': '設定',
    'ja-JP': '設定',
    'ko-KR': '설정',
    'th-TH': 'ตั้งค่า',
    'vi-VN': 'Cài đặt',
    'id-ID': 'Pengaturan',
    'es-ES': 'Ajustes',
    'pt-BR': 'Configurações'
  }
};

function resolveWorkbenchCopy(locale: Locale) {
  const base = WORKBENCH_COPY[isChineseDesktopUiLocale(locale) ? 'zh-CN' : 'en-US'];
  const textOverrides = Object.fromEntries(
    Object.entries(WORKBENCH_TEXT_LABELS).map(([key, value]) => [key, resolveDesktopUiLocalizedText(locale, value)])
  ) as Partial<typeof base>;
  return {
    ...base,
    ...textOverrides,
    tools: Object.fromEntries(
      Object.entries(WORKBENCH_TOOL_LABELS).map(([key, value]) => [key, resolveDesktopUiLocalizedText(locale, value)])
    ) as Record<WorkbenchTool, string>,
    suggestionItems: WORKBENCH_SUGGESTION_ITEMS[locale] ?? WORKBENCH_SUGGESTION_ITEMS['en-US'],
    quickActionsItems: WORKBENCH_QUICK_ACTION_ITEMS[locale] ?? WORKBENCH_QUICK_ACTION_ITEMS['en-US']
  };
}

type ContactTagPreviewSection = {
  id: string;
  label: string;
  items: ContactTagItemV1[];
};

type TagCenterProfileFieldSection = {
  id: string;
  label: string;
  fields: ContactProfileFieldSchemaSetV1['fields'];
};

type ContactTagDraftValue = string | string[];
type ContactTagDraftValues = Record<string, ContactTagDraftValue>;
type ContactTagDraftColors = Record<string, string>;
type ContactTagSchemaGovernanceOrigin = 'system' | 'custom' | 'unknown';
type ContactTagSchemaLockLevel = 'readonly' | 'extendable' | 'editable' | 'unknown';
type GovernedContactTagItem = ContactTagItemV1 & {
  origin?: string;
  definedScope?: string;
  inherited?: boolean;
  lockLevel?: string;
  readonlyReason?: string;
  permissions?: Partial<{
    editable: boolean;
    deletable: boolean;
    movable: boolean;
    keyEditable: boolean;
    typeEditable: boolean;
    optionEditable: boolean;
    optionAppendable: boolean;
    optionDeletable: boolean;
  }>;
};
type TagCenterSaveFeedback = {
  tone: 'success' | 'error';
  title: string;
  detail: string;
  rawDetail?: string | null;
};

type AppMessageTone = 'error' | 'info' | 'success';

type AppMessageState = {
  id: number;
  tone: AppMessageTone;
  text: string;
};

type ClientColorMode = 'light' | 'dark';

const DEFAULT_CLIENT_THEME: Record<ClientColorMode, Kt4ClientThemeTokensV1> = {
  light: {
    navShellBg: '#ffffff',
    rightShellBg: '#ffffff',
    surface: '#ffffff',
    surfaceSoft: '#f8fafc',
    surfaceStrong: '#f1f5f9',
    heroSurface: '#f6ebd0',
    asideSurface: '#ffffff',
    border: '#e2e8f0',
    divider: '#e5e7eb',
    accent: '#2563eb',
    accentStrong: '#1d4ed8',
    text: '#1f2937',
    textMuted: '#64748b',
    textSubtle: '#94a3b8',
    navActiveFg: '#ffffff',
    badgeFg: '#ffffff',
    statusBg: '#f8fafc'
  },
  dark: {
    navShellBg: '#111111',
    rightShellBg: '#111111',
    surface: '#171717',
    surfaceSoft: '#242424',
    surfaceStrong: '#333333',
    heroSurface: '#000000',
    asideSurface: '#111111',
    border: 'rgba(255, 255, 255, 0.14)',
    divider: 'rgba(255, 255, 255, 0.1)',
    accent: '#ffd47d',
    accentStrong: '#f5c26b',
    text: '#ffffff',
    textMuted: 'rgba(255, 255, 255, 0.72)',
    textSubtle: 'rgba(255, 255, 255, 0.56)',
    navActiveFg: '#111111',
    badgeFg: '#111111',
    statusBg: '#111111'
  }
};

const CLIENT_THEME_TOKEN_KEYS: Array<keyof Kt4ClientThemeTokensV1> = [
  'navShellBg',
  'rightShellBg',
  'surface',
  'surfaceSoft',
  'surfaceStrong',
  'heroSurface',
  'asideSurface',
  'border',
  'divider',
  'accent',
  'accentStrong',
  'text',
  'textMuted',
  'textSubtle',
  'navActiveFg',
  'badgeFg',
  'statusBg'
];

const CLIENT_THEME_CSS_VARIABLES: Record<keyof Kt4ClientThemeTokensV1, string> = {
  navShellBg: '--kt4-brand-nav-shell-bg',
  rightShellBg: '--kt4-brand-right-shell-bg',
  surface: '--kt4-brand-surface',
  surfaceSoft: '--kt4-brand-surface-soft',
  surfaceStrong: '--kt4-brand-surface-strong',
  heroSurface: '--kt4-brand-hero-surface',
  asideSurface: '--kt4-brand-aside-surface',
  border: '--kt4-brand-border',
  divider: '--kt4-brand-divider',
  accent: '--kt4-brand-accent',
  accentStrong: '--kt4-brand-accent-strong',
  text: '--kt4-brand-text',
  textMuted: '--kt4-brand-text-muted',
  textSubtle: '--kt4-brand-text-subtle',
  navActiveFg: '--kt4-brand-nav-active-fg',
  badgeFg: '--kt4-brand-badge-fg',
  statusBg: '--kt4-brand-status-bg'
};

const DEFAULT_DESKTOP_BRAND_PROFILE: Kt4BrandProfileV1 = {
  adminTitle: { 'zh-CN': '管理后台', 'en-US': 'Admin Console' },
  adminSubtitle: { 'zh-CN': '管理后台', 'en-US': 'Admin Console' },
  clientTitle: { 'zh-CN': '宝金出海', 'en-US': 'BJCH' },
  clientSubtitle: { 'zh-CN': '业务工作台', 'en-US': 'Business Workspace' },
  applicationTitle: { 'zh-CN': '宝金出海', 'en-US': 'BJCH' },
  textLogo: { 'zh-CN': '宝金出海', 'en-US': 'BJCH' },
  horizontalLogoUrl: '',
  squareLogoUrl: '',
  clientTheme: DEFAULT_CLIENT_THEME,
  enabled: true
};
const BRAND_LOCALIZED_FIELD_LOCALES = ['zh-CN', 'en-US', 'zh-TW', 'ja-JP', 'ko-KR', 'th-TH', 'vi-VN', 'id-ID', 'es-ES', 'pt-BR'];

function normalizeBrandText(value: unknown) {
  return `${value ?? ''}`.trim();
}

function isBrandRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function getNestedBrandRecord(value: unknown, key: string): Record<string, unknown> | undefined {
  if (!isBrandRecord(value)) {
    return undefined;
  }
  const nested = value[key];
  return isBrandRecord(nested) ? nested : undefined;
}

function collectLocalizedBrandFieldLocales(values: unknown[], fallback: Kt4LocalizedTextV1) {
  const locales = new Set<string>(BRAND_LOCALIZED_FIELD_LOCALES);
  for (const locale of Object.keys(fallback)) {
    locales.add(locale);
  }
  for (const value of values) {
    if (!isBrandRecord(value)) {
      continue;
    }
    for (const locale of Object.keys(value)) {
      locales.add(locale);
    }
  }
  return Array.from(locales);
}

function readExactLocalizedBrandFieldText(value: unknown, locale: string) {
  if (!isBrandRecord(value)) {
    return '';
  }
  return normalizeBrandText(value[locale]);
}

function readFallbackLocalizedBrandFieldText(value: unknown, locale: string) {
  const directText = typeof value === 'string' ? normalizeBrandText(value) : '';
  if (directText) {
    return directText;
  }
  if (!isBrandRecord(value)) {
    return '';
  }
  return (
    normalizeBrandText(value[locale]) ||
    normalizeBrandText(value['en-US']) ||
    normalizeBrandText(value['zh-CN'])
  );
}

function normalizeLocalizedBrandField(fallback: Kt4LocalizedTextV1, ...values: unknown[]): Kt4LocalizedTextV1 {
  const normalized: Kt4LocalizedTextV1 = {};
  for (const locale of collectLocalizedBrandFieldLocales(values, fallback)) {
    const exactText = values.map((value) => readExactLocalizedBrandFieldText(value, locale)).find(Boolean);
    const text =
      exactText ||
      values.map((value) => readFallbackLocalizedBrandFieldText(value, locale)).find(Boolean) ||
      normalizeBrandText(fallback[locale]) ||
      normalizeBrandText(fallback['en-US']) ||
      normalizeBrandText(fallback['zh-CN']);
    if (text) {
      normalized[locale] = text;
    }
  }
  return normalized;
}

function resolveLocalizedBrandText(value: Kt4LocalizedTextV1 | undefined, locale: Locale) {
  if (!isBrandRecord(value)) {
    return '';
  }
  return (
    normalizeBrandText(value[locale]) ||
    normalizeBrandText(value['en-US']) ||
    normalizeBrandText(value['zh-CN'])
  );
}

function mergeClientThemeTokens(mode: ClientColorMode, tokens: unknown): Kt4ClientThemeTokensV1 {
  const merged: Kt4ClientThemeTokensV1 = { ...DEFAULT_CLIENT_THEME[mode] };
  if (!isBrandRecord(tokens)) {
    return merged;
  }

  for (const key of CLIENT_THEME_TOKEN_KEYS) {
    const value = normalizeBrandText(tokens[key]);
    if (value) {
      merged[key] = value;
    }
  }
  return merged;
}

function resolveDesktopBrandProfile(snapshot: DesktopAuthSnapshotV1 | null | undefined): Kt4BrandProfileV1 {
  const brand = snapshot?.brand;
  const adminBrand = getNestedBrandRecord(brand, 'adminBrand');
  const clientBrand = getNestedBrandRecord(brand, 'clientBrand');
  return {
    ...DEFAULT_DESKTOP_BRAND_PROFILE,
    ...(brand ?? {}),
    adminTitle: normalizeLocalizedBrandField(
      DEFAULT_DESKTOP_BRAND_PROFILE.adminTitle as Kt4LocalizedTextV1,
      brand?.adminTitle,
      adminBrand?.title
    ),
    adminSubtitle: normalizeLocalizedBrandField(
      DEFAULT_DESKTOP_BRAND_PROFILE.adminSubtitle as Kt4LocalizedTextV1,
      brand?.adminSubtitle,
      adminBrand?.subtitle
    ),
    clientTitle: normalizeLocalizedBrandField(
      DEFAULT_DESKTOP_BRAND_PROFILE.clientTitle as Kt4LocalizedTextV1,
      brand?.clientTitle,
      clientBrand?.title
    ),
    clientSubtitle: normalizeLocalizedBrandField(
      DEFAULT_DESKTOP_BRAND_PROFILE.clientSubtitle as Kt4LocalizedTextV1,
      brand?.clientSubtitle,
      clientBrand?.subtitle
    ),
    loginDescription: normalizeLocalizedBrandField(
      {},
      brand?.loginDescription,
      clientBrand?.loginDescription
    ),
    applicationTitle: normalizeLocalizedBrandField(
      DEFAULT_DESKTOP_BRAND_PROFILE.applicationTitle as Kt4LocalizedTextV1,
      brand?.applicationTitle,
      clientBrand?.applicationTitle,
      clientBrand?.title
    ),
    textLogo: normalizeLocalizedBrandField(
      DEFAULT_DESKTOP_BRAND_PROFILE.textLogo as Kt4LocalizedTextV1,
      brand?.textLogo,
      clientBrand?.textLogo,
      adminBrand?.textLogo
    ),
    clientTheme: {
      light: mergeClientThemeTokens('light', brand?.clientTheme?.light),
      dark: mergeClientThemeTokens('dark', brand?.clientTheme?.dark)
    }
  };
}

function resolveBrandApplicationTitle(brand: Kt4BrandProfileV1, locale: Locale) {
  return (
    resolveLocalizedBrandText(brand.applicationTitle, locale) ||
    resolveLocalizedBrandText(brand.clientTitle, locale) ||
    resolveLocalizedBrandText(DEFAULT_DESKTOP_BRAND_PROFILE.applicationTitle, locale)
  );
}

function resolveBrandClientTitle(brand: Kt4BrandProfileV1, locale: Locale) {
  return resolveLocalizedBrandText(brand.clientTitle, locale) || resolveBrandApplicationTitle(brand, locale);
}

function resolveBrandClientSubtitle(brand: Kt4BrandProfileV1, locale: Locale) {
  return resolveLocalizedBrandText(brand.clientSubtitle, locale);
}

function resolveBrandLoginDescription(brand: Kt4BrandProfileV1, locale: Locale) {
  return resolveLocalizedBrandText(brand.loginDescription, locale) || resolveBrandClientSubtitle(brand, locale);
}

function containsCjkText(value: string) {
  return /[\u3400-\u9fff]/.test(value);
}

function resolveBrandTextLogo(brand: Kt4BrandProfileV1, locale: Locale) {
  const textLogo = resolveLocalizedBrandText(brand.textLogo, locale);
  if (locale === 'en-US' && textLogo) {
    const zhTextLogo = normalizeBrandText(brand.textLogo?.['zh-CN']);
    const enClientTitle = resolveLocalizedBrandText(brand.clientTitle, 'en-US');
    if (textLogo === zhTextLogo && containsCjkText(textLogo) && enClientTitle && enClientTitle !== textLogo) {
      return enClientTitle;
    }
  }
  return textLogo || resolveBrandClientTitle(brand, locale);
}

function resolveBrandHorizontalLogoUrl(brand: Kt4BrandProfileV1) {
  return normalizeBrandText(brand.horizontalLogoUrl);
}

function resolveBrandSquareLogoUrl(brand: Kt4BrandProfileV1) {
  return normalizeBrandText(brand.squareLogoUrl);
}

function resolveBrandClientTheme(brand: Kt4BrandProfileV1, mode: ClientColorMode) {
  const clientBrand = getNestedBrandRecord(brand, 'clientBrand');
  const nestedTheme = getNestedBrandRecord(clientBrand, 'theme');
  return mergeClientThemeTokens(mode, brand.clientTheme?.[mode] ?? nestedTheme?.[mode]);
}

function buildBrandThemeStyle(tokens: Kt4ClientThemeTokensV1): CSSProperties {
  const style: Record<string, string> = {};
  for (const key of CLIENT_THEME_TOKEN_KEYS) {
    style[CLIENT_THEME_CSS_VARIABLES[key]] = tokens[key];
  }
  return style as CSSProperties;
}

function isContactTagValueItemType(itemType: ContactTagItemTypeV1) {
  return itemType !== 'divider';
}

function isContactTagOptionItemType(itemType: ContactTagItemTypeV1) {
  return itemType === 'single_select' || itemType === 'multi_select';
}

function supportsContactTagValueColor(itemType: ContactTagItemTypeV1) {
  return itemType === 'text' || itemType === 'date' || itemType === 'single_select';
}

function buildDefaultContactTagOption(index: number, locale: Locale, color = TAG_CENTER_DEFAULT_COLOR): ContactTagOptionV1 {
  const label = isChineseDesktopUiLocale(locale) ? `选项 ${index}` : `Option ${index}`;
  const value = normalizeTagCenterKey(label, `option-${index}`);
  return {
    id: createTagCenterStableId('option'),
    value,
    label,
    color,
    sortOrder: index * 10,
    isEnabled: true
  };
}

function defaultPlaceholderTextForContactTagItemType(
  itemType: ContactTagItemTypeV1,
  locale: Locale,
  label?: string
) {
  const normalizedLabel = (label ?? '').trim();
  switch (itemType) {
    case 'date':
      return isChineseDesktopUiLocale(locale)
        ? `请选择${normalizedLabel || '日期'}`
        : `Select ${normalizedLabel || 'a date'}`;
    case 'single_select':
      return isChineseDesktopUiLocale(locale)
        ? `请选择${normalizedLabel || '一个选项'}`
        : `Select ${normalizedLabel || 'one option'}`;
    case 'multi_select':
      return isChineseDesktopUiLocale(locale)
        ? `可多选${normalizedLabel ? `，例如${normalizedLabel}` : ''}`
        : `Select one or more ${normalizedLabel || 'options'}`;
    case 'divider':
      return '';
    case 'text':
    default:
      return isChineseDesktopUiLocale(locale)
        ? `请输入${normalizedLabel || '内容'}`
        : `Enter ${normalizedLabel || 'text'}`;
  }
}

function contactTagItemTypeLabel(itemType: ContactTagItemTypeV1, locale: Locale) {
  switch (itemType) {
    case 'divider':
      return isChineseDesktopUiLocale(locale) ? '分割线' : 'Divider';
    case 'date':
      return isChineseDesktopUiLocale(locale) ? '日期' : 'Date';
    case 'single_select':
      return isChineseDesktopUiLocale(locale) ? '单选' : 'Single select';
    case 'multi_select':
      return isChineseDesktopUiLocale(locale) ? '多选' : 'Multi select';
    case 'text':
    default:
      return isChineseDesktopUiLocale(locale) ? '文本项' : 'Text';
  }
}

function contactTagItemTypeBadgeColor(itemType: ContactTagItemTypeV1) {
  switch (itemType) {
    case 'divider':
      return 'gray';
    case 'date':
      return 'blue';
    case 'single_select':
      return 'violet';
    case 'multi_select':
      return 'grape';
    case 'text':
    default:
      return 'teal';
  }
}

const TAG_CENTER_SYSTEM_TAG_KEYS = new Set([
  'customerType',
  'sourceChannel',
  'intentStage',
  'budgetRange',
  'priority',
  'nextAction',
  'customTags',
  'vipLevel'
]);

function normalizeTagCenterGovernanceText(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function resolveTagCenterGovernanceOrigin(item: ContactTagItemV1): ContactTagSchemaGovernanceOrigin {
  const governed = item as GovernedContactTagItem;
  const rawOrigin = normalizeTagCenterGovernanceText(governed.origin).toLowerCase();
  if (rawOrigin === 'system' || rawOrigin === 'custom') {
    return rawOrigin;
  }
  if (TAG_CENTER_SYSTEM_TAG_KEYS.has(item.key) || TAG_CENTER_SYSTEM_TAG_KEYS.has(item.id)) {
    return 'system';
  }
  return rawOrigin ? 'unknown' : 'custom';
}

function resolveTagCenterLockLevel(item: ContactTagItemV1): ContactTagSchemaLockLevel {
  const governed = item as GovernedContactTagItem;
  const rawLockLevel = normalizeTagCenterGovernanceText(governed.lockLevel).toLowerCase();
  if (rawLockLevel === 'readonly' || rawLockLevel === 'extendable' || rawLockLevel === 'editable') {
    return rawLockLevel;
  }
  return 'readonly';
}

function tagCenterOriginLabel(origin: ContactTagSchemaGovernanceOrigin, locale: Locale) {
  if (origin === 'system') {
    return isChineseDesktopUiLocale(locale) ? '系统标签' : 'System';
  }
  if (origin === 'custom') {
    return isChineseDesktopUiLocale(locale) ? '自定义标签' : 'Custom';
  }
  return isChineseDesktopUiLocale(locale) ? '来源未知' : 'Unknown origin';
}

function tagCenterOriginBadgeColor(origin: ContactTagSchemaGovernanceOrigin) {
  if (origin === 'system') {
    return 'blue';
  }
  if (origin === 'custom') {
    return 'teal';
  }
  return 'gray';
}

function tagCenterLockLevelLabel(lockLevel: ContactTagSchemaLockLevel, locale: Locale) {
  if (lockLevel === 'extendable') {
    return isChineseDesktopUiLocale(locale) ? '可扩展' : 'Extendable';
  }
  if (lockLevel === 'editable') {
    return isChineseDesktopUiLocale(locale) ? '后台可编辑' : 'Editable in admin';
  }
  if (lockLevel === 'readonly') {
    return isChineseDesktopUiLocale(locale) ? '只读' : 'Read-only';
  }
  return isChineseDesktopUiLocale(locale) ? '权限未知' : 'Unknown lock';
}

function tagCenterScopeLabel(definedScope: string, locale: Locale) {
  const normalized = definedScope.trim().toLowerCase();
  if (!normalized) {
    return isChineseDesktopUiLocale(locale) ? '当前有效作用域' : 'Effective scope';
  }
  if (normalized === 'organization' || normalized === 'org') {
    return isChineseDesktopUiLocale(locale) ? '机构' : 'Organization';
  }
  if (normalized === 'enterprise' || normalized === 'company') {
    return isChineseDesktopUiLocale(locale) ? '企业' : 'Enterprise';
  }
  if (normalized === 'team') {
    return isChineseDesktopUiLocale(locale) ? '团队' : 'Team';
  }
  if (normalized === 'employee' || normalized === 'user') {
    return isChineseDesktopUiLocale(locale) ? '员工' : 'Employee';
  }
  if (normalized === 'system') {
    return isChineseDesktopUiLocale(locale) ? '系统' : 'System';
  }
  return definedScope;
}

function resolveTagCenterItemGovernance(item: ContactTagItemV1, locale: Locale) {
  const governed = item as GovernedContactTagItem;
  const origin = resolveTagCenterGovernanceOrigin(item);
  const lockLevel = resolveTagCenterLockLevel(item);
  const inherited = Boolean(governed.inherited);
  const definedScope = normalizeTagCenterGovernanceText(governed.definedScope);
  return {
    origin,
    lockLevel,
    inherited,
    definedScope,
    originLabel: tagCenterOriginLabel(origin, locale),
    originColor: tagCenterOriginBadgeColor(origin),
    lockLabel: tagCenterLockLevelLabel(lockLevel, locale),
    scopeLabel: tagCenterScopeLabel(definedScope, locale)
  };
}

function contactProfileFieldTypeLabel(type: string, locale: Locale) {
  const normalized = type.trim().toLowerCase();
  if (normalized === 'date') {
    return isChineseDesktopUiLocale(locale) ? '日期' : 'Date';
  }
  if (normalized === 'textarea' || normalized === 'long_text' || normalized === 'multiline') {
    return isChineseDesktopUiLocale(locale) ? '多行文本' : 'Long text';
  }
  if (normalized === 'number' || normalized === 'integer') {
    return isChineseDesktopUiLocale(locale) ? '数字' : 'Number';
  }
  if (normalized === 'select' || normalized === 'single_select') {
    return isChineseDesktopUiLocale(locale) ? '单选' : 'Single select';
  }
  if (normalized === 'multi_select') {
    return isChineseDesktopUiLocale(locale) ? '多选' : 'Multi select';
  }
  if (normalized === 'boolean' || normalized === 'switch') {
    return isChineseDesktopUiLocale(locale) ? '开关' : 'Boolean';
  }
  return isChineseDesktopUiLocale(locale) ? '文本' : 'Text';
}

function contactProfileSectionOrder(position: string | undefined) {
  const normalized = (position ?? 'profile').trim().toLowerCase();
  if (normalized === 'core' || normalized === 'basic' || normalized === 'basics' || normalized === 'base') {
    return 0;
  }
  if (normalized === 'profile' || normalized === 'profiles') {
    return 1;
  }
  if (normalized === 'extension' || normalized === 'extensions' || normalized === 'extra' || normalized === 'extras') {
    return 2;
  }
  if (normalized === 'system') {
    return 4;
  }
  return 3;
}

function compareContactProfileFieldsBySection(
  left: ContactProfileFieldSchemaV1,
  right: ContactProfileFieldSchemaV1
) {
  const leftSectionOrder = contactProfileSectionOrder(left.position);
  const rightSectionOrder = contactProfileSectionOrder(right.position);
  if (leftSectionOrder !== rightSectionOrder) {
    return leftSectionOrder - rightSectionOrder;
  }
  const leftPosition = left.position?.trim() || 'profile';
  const rightPosition = right.position?.trim() || 'profile';
  if (leftPosition !== rightPosition) {
    return leftPosition.localeCompare(rightPosition);
  }
  if (left.sortOrder === right.sortOrder) {
    return left.fieldKey.localeCompare(right.fieldKey);
  }
  return left.sortOrder - right.sortOrder;
}

function buildTagCenterProfileFieldSections(
  fieldSchemas: ContactProfileFieldSchemaSetV1 | null,
  locale: Locale
): TagCenterProfileFieldSection[] {
  const sections = new Map<string, TagCenterProfileFieldSection>();
  const fields = [...(fieldSchemas?.fields ?? [])]
    .filter((field) => field.isEnabled !== false && field.fieldKey.trim())
    .sort(compareContactProfileFieldsBySection);

  for (const field of fields) {
    const sectionId = field.position?.trim() || 'profile';
    if (!sections.has(sectionId)) {
      sections.set(sectionId, {
        id: sectionId,
        label: resolveContactProfileSectionLabel(sectionId, locale),
        fields: []
      });
    }
    sections.get(sectionId)?.fields.push(field);
  }

  return Array.from(sections.values());
}

function sortContactTagOptions(options: ContactTagOptionV1[] | undefined) {
  return [...(options ?? [])].sort((left, right) => {
    if (left.sortOrder === right.sortOrder) {
      return left.id.localeCompare(right.id);
    }
    return left.sortOrder - right.sortOrder;
  });
}

function getEnabledContactTagOptions(item: Pick<ContactTagItemV1, 'options'>) {
  return sortContactTagOptions(item.options).filter((option) => option.isEnabled);
}

function resolveContactTagOptionColor(
  option: Pick<ContactTagOptionV1, 'color'>,
  item?: Pick<ContactTagItemV1, 'color'>
) {
  return option.color?.trim() || item?.color?.trim() || TAG_CENTER_DEFAULT_COLOR;
}

function normalizeContactTagScalarDraftValue(value: ContactTagDraftValue | undefined) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeContactTagDraftColor(color: string | undefined) {
  return (color ?? '').trim();
}

function contactTagDraftColorEquals(left: string | undefined, right: string | undefined) {
  return normalizeContactTagDraftColor(left) === normalizeContactTagDraftColor(right);
}

function normalizeContactTagMultiDraftValue(
  value: ContactTagDraftValue | undefined,
  item?: Pick<ContactTagItemV1, 'options'>
) {
  const rawValues = Array.isArray(value) ? value : typeof value === 'string' && value.trim() ? [value.trim()] : [];
  const dedupedValues = Array.from(
    new Set(
      rawValues
        .map((entry) => entry.trim())
        .filter(Boolean)
    )
  );
  const optionOrder = new Map(getEnabledContactTagOptions(item ?? {}).map((option, index) => [option.value.trim(), index]));
  dedupedValues.sort((left, right) => {
    const leftRank = optionOrder.get(left) ?? Number.MAX_SAFE_INTEGER;
    const rightRank = optionOrder.get(right) ?? Number.MAX_SAFE_INTEGER;
    if (leftRank === rightRank) {
      return left.localeCompare(right);
    }
    return leftRank - rightRank;
  });
  return dedupedValues;
}

function normalizeContactTagDraftValue(item: ContactTagItemV1, value: ContactTagDraftValue | undefined): ContactTagDraftValue {
  if (item.itemType === 'multi_select') {
    return normalizeContactTagMultiDraftValue(value, item);
  }
  return normalizeContactTagScalarDraftValue(value);
}

function contactTagDraftValueEquals(
  item: ContactTagItemV1,
  left: ContactTagDraftValue | undefined,
  right: ContactTagDraftValue | undefined
) {
  if (item.itemType === 'multi_select') {
    const leftValues = normalizeContactTagMultiDraftValue(left, item);
    const rightValues = normalizeContactTagMultiDraftValue(right, item);
    if (leftValues.length !== rightValues.length) {
      return false;
    }
    return leftValues.every((value, index) => value === rightValues[index]);
  }
  return normalizeContactTagScalarDraftValue(left) === normalizeContactTagScalarDraftValue(right);
}

function contactTagDraftValueHasContent(item: ContactTagItemV1, value: ContactTagDraftValue | undefined) {
  if (item.itemType === 'multi_select') {
    return normalizeContactTagMultiDraftValue(value, item).length > 0;
  }
  return normalizeContactTagScalarDraftValue(value) !== '';
}

function buildContactTagPreviewSchema(locale: Locale): ContactTagSchemaV1 {
  const isZh = isChineseDesktopUiLocale(locale);
  return {
    version: 'contact-tag-v1',
    groups: [
      {
        id: 'identity',
        key: 'identity',
        label: isZh ? '身份来源' : 'Identity',
        sortOrder: 10,
        isEnabled: true
      },
      {
        id: 'qualification',
        key: 'qualification',
        label: isZh ? '意向评估' : 'Qualification',
        sortOrder: 20,
        isEnabled: true
      },
      {
        id: 'operation',
        key: 'operation',
        label: isZh ? '跟进运营' : 'Operation',
        sortOrder: 30,
        isEnabled: true
      }
    ],
    items: [
      {
        id: 'customer-type',
        key: 'customerType',
        groupId: 'identity',
        label: isZh ? '客户类型' : 'Customer Type',
        itemType: 'single_select',
        color: '#0f766e',
        sortOrder: 10,
        showInConversationList: false,
        conversationListOrder: 10,
        placeholderText: isZh ? '请选择客户类型' : 'Select customer type',
        options: [
          { id: 'customer-type-new', value: 'new', label: isZh ? '新客户' : 'New', color: '#14b8a6', sortOrder: 10, isEnabled: true },
          { id: 'customer-type-returning', value: 'returning', label: isZh ? '复访客户' : 'Returning', color: '#0ea5e9', sortOrder: 20, isEnabled: true },
          { id: 'customer-type-vip', value: 'vip', label: 'VIP', color: '#f59e0b', sortOrder: 30, isEnabled: true }
        ],
        isEnabled: true
      },
      {
        id: 'source-channel',
        key: 'sourceChannel',
        groupId: 'identity',
        label: isZh ? '来源渠道' : 'Source Channel',
        itemType: 'single_select',
        color: '#2563eb',
        sortOrder: 20,
        showInConversationList: true,
        conversationListOrder: 20,
        placeholderText: isZh ? '请选择来源渠道' : 'Select source channel',
        options: [
          { id: 'source-channel-ads', value: 'ads', label: isZh ? '广告投放' : 'Ads', color: '#2563eb', sortOrder: 10, isEnabled: true },
          { id: 'source-channel-group', value: 'group', label: isZh ? '群组' : 'Group', color: '#6366f1', sortOrder: 20, isEnabled: true },
          { id: 'source-channel-referral', value: 'referral', label: isZh ? '转介绍' : 'Referral', color: '#10b981', sortOrder: 30, isEnabled: true },
          { id: 'source-channel-manual', value: 'manual', label: isZh ? '手动录入' : 'Manual', color: '#64748b', sortOrder: 40, isEnabled: true }
        ],
        isEnabled: true
      },
      {
        id: 'intent-stage',
        key: 'intentStage',
        groupId: 'qualification',
        label: isZh ? '意向阶段' : 'Intent Stage',
        itemType: 'single_select',
        color: '#7c3aed',
        sortOrder: 10,
        showInConversationList: true,
        conversationListOrder: 30,
        placeholderText: isZh ? '请选择意向阶段' : 'Select intent stage',
        options: [
          { id: 'intent-stage-cold', value: 'cold', label: isZh ? '冷淡' : 'Cold', color: '#64748b', sortOrder: 10, isEnabled: true },
          { id: 'intent-stage-interested', value: 'interested', label: isZh ? '有兴趣' : 'Interested', color: '#06b6d4', sortOrder: 20, isEnabled: true },
          { id: 'intent-stage-negotiating', value: 'negotiating', label: isZh ? '沟通中' : 'Negotiating', color: '#f59e0b', sortOrder: 30, isEnabled: true },
          { id: 'intent-stage-won', value: 'won', label: isZh ? '已成交' : 'Won', color: '#22c55e', sortOrder: 40, isEnabled: true }
        ],
        isEnabled: true
      },
      {
        id: 'budget-range',
        key: 'budgetRange',
        groupId: 'qualification',
        label: isZh ? '预算范围' : 'Budget Range',
        itemType: 'single_select',
        color: '#b45309',
        sortOrder: 20,
        showInConversationList: true,
        conversationListOrder: 40,
        placeholderText: isZh ? '请选择预算范围' : 'Select budget range',
        options: [
          { id: 'budget-range-low', value: 'low', label: isZh ? '低预算' : 'Low', color: '#84cc16', sortOrder: 10, isEnabled: true },
          { id: 'budget-range-mid', value: 'mid', label: isZh ? '中预算' : 'Mid', color: '#f59e0b', sortOrder: 20, isEnabled: true },
          { id: 'budget-range-high', value: 'high', label: isZh ? '高预算' : 'High', color: '#ef4444', sortOrder: 30, isEnabled: true }
        ],
        isEnabled: true
      },
      {
        id: 'priority',
        key: 'priority',
        groupId: 'operation',
        label: isZh ? '跟进优先级' : 'Priority',
        itemType: 'single_select',
        color: '#dc2626',
        sortOrder: 10,
        showInConversationList: true,
        conversationListOrder: 50,
        placeholderText: isZh ? '请选择跟进优先级' : 'Select priority',
        options: [
          { id: 'priority-low', value: 'low', label: isZh ? '低' : 'Low', color: '#64748b', sortOrder: 10, isEnabled: true },
          { id: 'priority-normal', value: 'normal', label: isZh ? '普通' : 'Normal', color: '#22c55e', sortOrder: 20, isEnabled: true },
          { id: 'priority-high', value: 'high', label: isZh ? '高' : 'High', color: '#f97316', sortOrder: 30, isEnabled: true },
          { id: 'priority-urgent', value: 'urgent', label: isZh ? '紧急' : 'Urgent', color: '#ef4444', sortOrder: 40, isEnabled: true }
        ],
        isEnabled: true
      },
      {
        id: 'next-step',
        key: 'nextStep',
        groupId: 'operation',
        label: isZh ? '下一步动作' : 'Next Step',
        itemType: 'text',
        color: '#0891b2',
        sortOrder: 20,
        showInConversationList: true,
        conversationListOrder: 60,
        placeholderText: isZh ? '例如 明天回访、发报价、拉群' : 'For example follow up tomorrow, send pricing, or start a group',
        isEnabled: true
      },
      {
        id: 'custom-tags',
        key: 'customTags',
        groupId: 'operation',
        label: isZh ? '自定义标签' : 'Custom Tags',
        itemType: 'multi_select',
        color: '#8b5cf6',
        sortOrder: 30,
        showInConversationList: false,
        conversationListOrder: 70,
        placeholderText: isZh ? '选择一个或多个自定义标签' : 'Select one or more custom tags',
        options: [
          { id: 'custom-tags-key-account', value: 'key-account', label: isZh ? '重点客户' : 'Key account', color: '#8b5cf6', sortOrder: 10, isEnabled: true },
          { id: 'custom-tags-follow-soon', value: 'follow-soon', label: isZh ? '近期跟进' : 'Follow soon', color: '#06b6d4', sortOrder: 20, isEnabled: true }
        ],
        isEnabled: true
      },
      {
        id: 'vip-level',
        key: 'vipLevel',
        groupId: 'operation',
        label: isZh ? 'VIP 等级' : 'VIP Level',
        itemType: 'single_select',
        color: '#f59e0b',
        sortOrder: 40,
        showInConversationList: true,
        conversationListOrder: 80,
        placeholderText: isZh ? '请选择 VIP 等级' : 'Select VIP level',
        options: [
          { id: 'vip-level-none', value: 'none', label: isZh ? '无' : 'None', color: '#64748b', sortOrder: 10, isEnabled: true },
          { id: 'vip-level-silver', value: 'silver', label: isZh ? '银卡' : 'Silver', color: '#94a3b8', sortOrder: 20, isEnabled: true },
          { id: 'vip-level-gold', value: 'gold', label: isZh ? '金卡' : 'Gold', color: '#f59e0b', sortOrder: 30, isEnabled: true }
        ],
        isEnabled: true
      }
    ]
  };
}
function buildContactTagPreviewSections(schema: ContactTagSchemaV1, locale: Locale): ContactTagPreviewSection[] {
  const groupMap = new Map(schema.groups.map((group) => [group.id, group]));
  const sections = schema.groups
    .filter((group) => group.isEnabled)
    .sort((left, right) => left.sortOrder - right.sortOrder)
    .map((group) => ({
      id: group.id,
      label: group.label,
      items: schema.items
        .filter((item) => item.isEnabled && item.groupId === group.id)
        .sort((left, right) => left.sortOrder - right.sortOrder)
    }))
    .filter((section) => section.items.length > 0);

  const ungroupedItems = schema.items
    .filter((item) => item.isEnabled && (!item.groupId || !groupMap.has(item.groupId)))
    .sort((left, right) => left.sortOrder - right.sortOrder);
  if (ungroupedItems.length) {
    sections.push({
      id: 'ungrouped',
      label: isChineseDesktopUiLocale(locale) ? '未分组' : 'Ungrouped',
      items: ungroupedItems
    });
  }
  return sections;
}

function buildContactTagDraftValues(valuesResponse: ContactTagsResponseV1 | null | undefined): ContactTagDraftValues {
  const nextDraft: ContactTagDraftValues = {};
  for (const entry of valuesResponse?.values ?? []) {
    const itemId = entry.itemId.trim();
    if (!itemId) {
      continue;
    }
    if (Array.isArray(entry.values) && entry.values.length > 0) {
      nextDraft[itemId] = normalizeContactTagMultiDraftValue(entry.values);
      continue;
    }
    nextDraft[itemId] = (entry.value ?? '').trim();
  }
  return nextDraft;
}

function buildContactTagDraftColors(valuesResponse: ContactTagsResponseV1 | null | undefined): ContactTagDraftColors {
  const nextDraft: ContactTagDraftColors = {};
  for (const entry of valuesResponse?.values ?? []) {
    const itemId = entry.itemId.trim();
    const color = normalizeContactTagDraftColor(entry.color);
    if (!itemId || !color) {
      continue;
    }
    nextDraft[itemId] = color;
  }
  return nextDraft;
}

function buildContactTagValuePatchRequest(
  schema: ContactTagSchemaV1,
  baseline: ContactTagsResponseV1 | null | undefined,
  draftValues: ContactTagDraftValues,
  draftColors: ContactTagDraftColors
): PatchContactTagsRequestV1 {
  const baselineMap = new Map((baseline?.values ?? []).map((entry) => [entry.itemId.trim(), entry]));
  const changes: PatchContactTagsRequestV1['changes'] = schema.items
    .filter((item) => item.isEnabled && isContactTagValueItemType(item.itemType))
    .sort((left, right) => {
      if (left.sortOrder === right.sortOrder) {
        return left.id.localeCompare(right.id);
      }
      return left.sortOrder - right.sortOrder;
    })
    .reduce<PatchContactTagsRequestV1['changes']>((acc, item) => {
      const itemId = item.id.trim();
      if (!itemId) {
        return acc;
      }
      const nextValue = normalizeContactTagDraftValue(item, draftValues[itemId]);
      const previousEntry = baselineMap.get(itemId);
      const previousValue =
        item.itemType === 'multi_select'
          ? normalizeContactTagMultiDraftValue(previousEntry?.values, item)
          : (previousEntry?.value ?? '').trim();
      const nextColor =
        supportsContactTagValueColor(item.itemType) && contactTagDraftValueHasContent(item, nextValue)
          ? normalizeContactTagDraftColor(draftColors[itemId])
          : '';
      const previousColor =
        supportsContactTagValueColor(item.itemType) && previousEntry
          ? normalizeContactTagDraftColor(previousEntry.color)
          : '';
      if (contactTagDraftValueEquals(item, nextValue, previousValue) && contactTagDraftColorEquals(nextColor, previousColor)) {
        return acc;
      }
      if (item.itemType === 'multi_select') {
        acc.push({
          itemId,
          values: normalizeContactTagMultiDraftValue(nextValue, item)
        });
        return acc;
      }
      acc.push({
        itemId,
        value: normalizeContactTagScalarDraftValue(nextValue),
        color: nextColor
      });
      return acc;
    }, []);

  return { changes };
}

function hasAnyContactTagValue(draftValues: ContactTagDraftValues, schema: ContactTagSchemaV1) {
  return schema.items.some((item) => item.isEnabled && isContactTagValueItemType(item.itemType) && contactTagDraftValueHasContent(item, draftValues[item.id]));
}

type ContactTagSectionListProps = {
  sections: ContactTagPreviewSection[];
  locale: Locale;
  draftValues: ContactTagDraftValues;
  draftColors: ContactTagDraftColors;
  preview?: boolean;
  onValueChange?: (item: ContactTagItemV1, value: ContactTagDraftValue) => void;
  onValueColorChange?: (item: ContactTagItemV1, color: string, implicitColor: string) => void;
  onMultiToggle?: (item: ContactTagItemV1, optionValue: string, checked: boolean) => void;
  onTextInputFocus?: (element: HTMLInputElement | HTMLTextAreaElement) => void;
};

function ContactTagSectionList({
  sections,
  locale,
  draftValues,
  draftColors,
  preview = false,
  onValueChange,
  onValueColorChange,
  onMultiToggle,
  onTextInputFocus
}: ContactTagSectionListProps) {
  return (
    <Stack gap={8}>
      {sections.map((section) => (
        <Stack key={section.id} gap={8} className={preview ? 'tag-center-live-preview-section' : undefined}>
          <Text size="sm" fw={700} className="workspace-contact-profile-section-title">
            {section.label}
          </Text>
          <Stack gap={8}>
            {section.items.map((item) =>
              item.itemType === 'divider' ? (
                <Box
                  key={item.id}
                  className={preview ? 'tag-center-divider-preview workspace-contact-tag-divider' : 'workspace-contact-tag-divider'}
                >
                  <Text size="xs" fw={700}>
                    {item.label}
                  </Text>
                </Box>
              ) : (
                <Box
                  key={item.id}
                  className="workspace-contact-profile-inline-field"
                  data-multiline={item.itemType === 'multi_select' ? 'true' : 'false'}
                  data-tone={item.color?.trim() ? 'accent' : 'default'}
                  data-preview={preview ? 'true' : 'false'}
                  style={
                    item.color?.trim()
                      ? ({
                          '--workspace-contact-tag-accent': item.color.trim()
                        } as CSSProperties)
                      : undefined
                  }
                >
                  <Text className="workspace-contact-profile-inline-label">{item.label}</Text>
                  {item.itemType === 'multi_select' ? (
                    <Stack
                      gap={6}
                      className={`workspace-contact-tag-option-list${preview ? ' workspace-contact-tag-option-list--preview' : ''}`}
                    >
                      {getEnabledContactTagOptions(item).map((option) => {
                        const selectedValues = normalizeContactTagMultiDraftValue(draftValues[item.id], item);
                        const isSelected = selectedValues.includes(option.value);
                        return (
                          <label
                            key={option.id}
                            className="workspace-contact-tag-option"
                            data-selected={isSelected ? 'true' : 'false'}
                            style={
                              {
                                '--workspace-contact-tag-option-accent': resolveContactTagOptionColor(option, item)
                              } as CSSProperties
                            }
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={(event) =>
                                onMultiToggle?.(item, option.value, event.currentTarget.checked)
                              }
                            />
                            <span>{option.label}</span>
                          </label>
                        );
                      })}
                      {item.placeholderText ? (
                        <Text size="xs" c="dimmed">
                          {item.placeholderText}
                        </Text>
                      ) : null}
                    </Stack>
                  ) : item.itemType === 'single_select' ? (
                    (() => {
                      const selectedValue = normalizeContactTagScalarDraftValue(draftValues[item.id]);
                      const explicitValueColor = normalizeContactTagDraftColor(draftColors[item.id]);
                      const implicitValueColor = resolveImplicitContactTagValueColor(item, draftValues);
                      const resolvedValueColor = resolveContactTagValueColor(item, draftValues, draftColors);
                      const hasSelectedValue = selectedValue !== '';
                      return (
                        <Box className="workspace-contact-tag-value-control">
                          <select
                            className="workspace-contact-profile-inline-input"
                            value={selectedValue}
                            onChange={(event) => onValueChange?.(item, event.currentTarget.value)}
                            style={
                              hasSelectedValue
                                ? ({
                                    color: resolvedValueColor,
                                    '--workspace-contact-tag-accent': resolvedValueColor
                                  } as CSSProperties)
                                : undefined
                            }
                          >
                            <option value="">
                              {item.placeholderText || (isChineseDesktopUiLocale(locale) ? '请选择' : 'Select one')}
                            </option>
                            {getEnabledContactTagOptions(item).map((option) => (
                              <option key={option.id} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                          <input
                            className="workspace-contact-tag-value-swatch"
                            type="color"
                            aria-label={isChineseDesktopUiLocale(locale) ? `${item.label}值颜色` : `${item.label} value color`}
                            value={normalizeContactTagColorInputValue(explicitValueColor, implicitValueColor)}
                            disabled={!hasSelectedValue}
                            onChange={(event) =>
                              onValueColorChange?.(item, event.currentTarget.value, implicitValueColor)
                            }
                          />
                        </Box>
                      );
                    })()
                  ) : (
                    (() => {
                      const scalarValue = normalizeContactTagScalarDraftValue(draftValues[item.id]);
                      const explicitValueColor = normalizeContactTagDraftColor(draftColors[item.id]);
                      const implicitValueColor = resolveImplicitContactTagValueColor(item, draftValues);
                      const hasScalarValue = scalarValue !== '';
                      const resolvedValueColor = explicitValueColor || implicitValueColor;
                      return (
                        <Box className="workspace-contact-tag-value-control">
                          <input
                            className="workspace-contact-profile-inline-input"
                            type={item.itemType === 'date' ? 'date' : 'text'}
                            value={scalarValue}
                            readOnly={preview}
                            onChange={(event) => onValueChange?.(item, event.currentTarget.value)}
                            onFocus={
                              item.itemType === 'text'
                                ? (event) => onTextInputFocus?.(event.currentTarget)
                                : undefined
                            }
                            placeholder={item.itemType === 'date' ? undefined : item.placeholderText}
                            style={
                              hasScalarValue
                                ? ({
                                    color: resolvedValueColor,
                                    caretColor: resolvedValueColor
                                  } as CSSProperties)
                                : undefined
                            }
                          />
                          <input
                            className="workspace-contact-tag-value-swatch"
                            type="color"
                            aria-label={isChineseDesktopUiLocale(locale) ? `${item.label}值颜色` : `${item.label} value color`}
                            value={normalizeContactTagColorInputValue(explicitValueColor, implicitValueColor)}
                            disabled={!hasScalarValue}
                            onChange={(event) =>
                              onValueColorChange?.(item, event.currentTarget.value, implicitValueColor)
                            }
                          />
                        </Box>
                      );
                    })()
                  )}
                </Box>
              )
            )}
          </Stack>
        </Stack>
      ))}
    </Stack>
  );
}

type SupportedPlatform = {
  id: string;
  label: string;
  icon: ComponentType<{ size?: number; stroke?: number; style?: CSSProperties }>;
  brandAsset?: string;
  brandAssetFit?: PlatformIconAssetFit;
  brandColor?: string;
};

type PlatformIconAssetFit = {
  offsetX?: number;
  offsetY?: number;
  radius?: number;
  scale?: number;
};

const TAG_CENTER_DEFAULT_COLOR = '#94a3b8';
const TAG_CENTER_LIVE_PREVIEW_TRANSITION_MS = 340;
const CONTACT_TAG_COLOR_INPUT_PATTERN = /^#[0-9a-f]{6}$/i;

function normalizeContactTagColorInputValue(color: string | undefined, fallback = TAG_CENTER_DEFAULT_COLOR) {
  const normalizedColor = normalizeContactTagDraftColor(color);
  if (CONTACT_TAG_COLOR_INPUT_PATTERN.test(normalizedColor)) {
    return normalizedColor.toLowerCase();
  }
  const fallbackColor = normalizeContactTagDraftColor(fallback);
  if (CONTACT_TAG_COLOR_INPUT_PATTERN.test(fallbackColor)) {
    return fallbackColor.toLowerCase();
  }
  return TAG_CENTER_DEFAULT_COLOR;
}

function resolveImplicitContactTagValueColor(
  item: Pick<ContactTagItemV1, 'id' | 'itemType' | 'color' | 'options'>,
  draftValues: ContactTagDraftValues
) {
  if (item.itemType === 'single_select') {
    const selectedValue = normalizeContactTagScalarDraftValue(draftValues[item.id]);
    const selectedOption = getEnabledContactTagOptions(item).find((option) => option.value === selectedValue);
    if (selectedOption) {
      return resolveContactTagOptionColor(selectedOption, item);
    }
  }
  return item.color?.trim() || TAG_CENTER_DEFAULT_COLOR;
}

function resolveContactTagValueColor(
  item: Pick<ContactTagItemV1, 'id' | 'itemType' | 'color' | 'options'>,
  draftValues: ContactTagDraftValues,
  draftColors: ContactTagDraftColors
) {
  const explicitColor = normalizeContactTagDraftColor(draftColors[item.id]);
  if (explicitColor) {
    return explicitColor;
  }
  return resolveImplicitContactTagValueColor(item, draftValues);
}

function cloneContactTagSchema(schema: ContactTagSchemaV1): ContactTagSchemaV1 {
  return {
    version: schema.version,
    groups: schema.groups.map((group) => ({
      ...group
    })),
    items: schema.items.map((item) => ({
      ...item,
      options: sortContactTagOptions(item.options).map((option) => ({
        ...option
      }))
    }))
  };
}

function createTagCenterStableId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeTagCenterKey(value: string, fallback: string) {
  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (normalized) {
    return normalized;
  }
  return fallback
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'untitled';
}

function normalizeContactTagSchemaDraft(schema: ContactTagSchemaV1, locale: Locale): ContactTagSchemaV1 {
  const groups = schema.groups
    .map((group) => ({
      ...group,
      groupId: undefined
    }))
    .sort((left, right) => {
      if (left.sortOrder === right.sortOrder) {
        return left.id.localeCompare(right.id);
      }
      return left.sortOrder - right.sortOrder;
    })
    .map((group, index) => ({
      ...group,
      sortOrder: (index + 1) * 10
    }));

  const validGroupIds = new Set(groups.map((group) => group.id.trim()).filter(Boolean));
  const groupOrder = new Map(groups.map((group, index) => [group.id.trim(), index]));
  const groupedItems = new Map<string, ContactTagItemV1[]>();
  groupedItems.set('', []);
  for (const group of groups) {
    groupedItems.set(group.id.trim(), []);
  }

  const sortedItems = schema.items
    .map((item) => ({
      ...item
    }))
    .sort((left, right) => {
      const leftGroup = left.groupId?.trim() ?? '';
      const rightGroup = right.groupId?.trim() ?? '';
      const leftGroupRank = groupOrder.get(leftGroup) ?? Number.MAX_SAFE_INTEGER;
      const rightGroupRank = groupOrder.get(rightGroup) ?? Number.MAX_SAFE_INTEGER;
      if (leftGroupRank !== rightGroupRank) {
        return leftGroupRank - rightGroupRank;
      }
      if (left.sortOrder === right.sortOrder) {
        return left.id.localeCompare(right.id);
      }
      return left.sortOrder - right.sortOrder;
    });

  for (const item of sortedItems) {
    const groupId = item.groupId?.trim() ?? '';
    const bucketKey = groupId && validGroupIds.has(groupId) ? groupId : '';
    const bucket = groupedItems.get(bucketKey) ?? [];
    bucket.push({
      ...item,
      groupId: bucketKey || undefined,
      color: item.color?.trim() || TAG_CENTER_DEFAULT_COLOR,
      showInConversationList: item.itemType !== 'divider' ? item.showInConversationList === true : false,
      conversationListOrder:
        typeof item.conversationListOrder === 'number' && Number.isFinite(item.conversationListOrder)
          ? Math.max(0, Math.floor(item.conversationListOrder))
          : Math.max(0, item.sortOrder),
      placeholderText:
        item.itemType === 'divider'
          ? ''
          : (item.placeholderText ?? '').trim() ||
            defaultPlaceholderTextForContactTagItemType(item.itemType, locale, item.label),
      options: isContactTagOptionItemType(item.itemType)
        ? sortContactTagOptions(item.options).map((option, optionIndex) => ({
            ...option,
            id: option.id?.trim() || normalizeTagCenterKey(option.label ?? option.value ?? '', `option-${optionIndex + 1}`),
            value:
              option.value?.trim() ||
              normalizeTagCenterKey(option.label ?? option.id ?? '', `option-${optionIndex + 1}`),
            label: option.label?.trim() || option.value?.trim() || `Option ${optionIndex + 1}`,
            color: resolveContactTagOptionColor(option, item),
            sortOrder: (optionIndex + 1) * 10,
            isEnabled: option.isEnabled !== false
          }))
        : []
    });
    groupedItems.set(bucketKey, bucket);
  }

  const items = Array.from(groupedItems.entries()).flatMap(([, bucket]) =>
    bucket.map((item, index) => ({
      ...item,
      sortOrder: (index + 1) * 10
    }))
  );

  return {
    version: schema.version?.trim() || 'contact-tag-schema-v1',
    groups,
    items
  };
}

function buildTagCenterSaveFeedback(
  locale: Locale,
  isDevelopmentOrDebugMode: boolean,
  saveError: string | null,
  saveResult: string | null
): TagCenterSaveFeedback | null {
  if (saveError) {
    const rawDetail = saveError.trim();

    if (/unknown field "color"/i.test(rawDetail)) {
      return {
        tone: 'error',
        title: isChineseDesktopUiLocale(locale) ? '联系资料服务还没更新' : 'The contact profile service is still outdated',
        detail:
          isChineseDesktopUiLocale(locale)
            ? '当前服务端还不支持标签颜色字段。重启本地 8096 服务后，再点一次保存。'
            : 'The running service does not support tag color fields yet. Restart the local 8096 service and save again.',
        rawDetail: isDevelopmentOrDebugMode ? rawDetail : null
      };
    }

    if (/ECONNREFUSED|Failed to fetch|fetch failed|NetworkError|connect/i.test(rawDetail)) {
      return {
        tone: 'error',
        title: isChineseDesktopUiLocale(locale) ? '保存失败，联系资料服务不可达' : 'Save failed because the contact-profile service is unreachable',
        detail:
          isChineseDesktopUiLocale(locale)
            ? '客户属性没有写入成功。先确认本地 8096 服务已经启动，再重新保存。'
            : 'Customer attributes could not write the schema. Make sure the local 8096 service is running, then save again.',
        rawDetail: isDevelopmentOrDebugMode ? rawDetail : null
      };
    }

    if (/invalid_request|invalid.*schema|schema.*invalid/i.test(rawDetail)) {
      return {
        tone: 'error',
        title: isChineseDesktopUiLocale(locale) ? '保存失败，当前标签项配置还不合法' : 'Save failed because the current field config is invalid',
        detail:
          isChineseDesktopUiLocale(locale)
            ? '请检查当前字段的名称、Key、类型、选项和值颜色设置后，再重新保存。'
            : 'Check the current field label, key, type, options, and value color settings, then save again.',
        rawDetail: isDevelopmentOrDebugMode ? rawDetail : null
      };
    }

    return {
      tone: 'error',
      title: isChineseDesktopUiLocale(locale) ? '客户属性保存失败' : 'Failed to save customer attributes',
      detail:
        isChineseDesktopUiLocale(locale)
          ? '这次修改还没有写入服务端。请稍后重试；如果仍然失败，再检查本地联系资料服务。'
          : 'The latest changes were not written to the service. Retry in a moment, and if it still fails, inspect the local contact-profile service.',
      rawDetail: isDevelopmentOrDebugMode ? rawDetail : null
    };
  }

  if (saveResult) {
    return {
      tone: 'success',
      title: isChineseDesktopUiLocale(locale) ? '客户属性已保存' : 'Customer attributes saved',
      detail:
        isChineseDesktopUiLocale(locale)
          ? '新的标签结构已经写入联系资料服务，右侧客户标签面板会立即按最新 schema 生效。'
          : 'The new tag schema has been written to the contact-profile service, and the right-side customer tag panel now uses the latest structure.'
    };
  }

  return null;
}

const PLATFORM_ICON_DESIGN_SIZE = 54;

const FIGMA_PLATFORM_ICON_FITS = {
  whatsapp: { offsetX: -0.96, offsetY: -0.96, scale: 55.929 / PLATFORM_ICON_DESIGN_SIZE },
  facebook: { offsetX: -2.61, offsetY: -2.61, scale: 1.0968 },
  messenger: { scale: 1 },
  telegram: { offsetX: -2.47, offsetY: -2.47, scale: 58.948 / PLATFORM_ICON_DESIGN_SIZE },
  'telegram-cn': { offsetX: -2.47, offsetY: -2.47, scale: 58.948 / PLATFORM_ICON_DESIGN_SIZE },
  line: { offsetX: -1.67, offsetY: -1.67, scale: 57.331 / PLATFORM_ICON_DESIGN_SIZE },
  tiktok: { offsetX: -1.94, offsetY: -1.94, scale: 1.0719 },
  'google-voice': { scale: 1 },
  instagram: { offsetX: -1.45, offsetY: -1.45, scale: 56.906 / PLATFORM_ICON_DESIGN_SIZE },
  skype: { offsetX: -2.23, offsetY: -2.23, scale: 58.459 / PLATFORM_ICON_DESIGN_SIZE }
} satisfies Record<string, PlatformIconAssetFit>;

const SUPPORTED_PLATFORMS: SupportedPlatform[] = [
  { id: 'chatgpt', label: 'ChatGPT', icon: IconBrain, brandAsset: chatgptIcon, brandColor: '#333333' },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    icon: IconBrandWhatsapp,
    brandAsset: whatsappIcon,
    brandAssetFit: FIGMA_PLATFORM_ICON_FITS.whatsapp,
    brandColor: '#25D366'
  },
  {
    id: 'facebook',
    label: 'FaceBook',
    icon: IconBrandFacebook,
    brandAsset: facebookIcon,
    brandAssetFit: FIGMA_PLATFORM_ICON_FITS.facebook,
    brandColor: '#1877F2'
  },
  {
    id: 'messenger',
    label: 'Messenger',
    icon: IconBrandMessenger,
    brandAsset: messengerIcon,
    brandAssetFit: FIGMA_PLATFORM_ICON_FITS.messenger,
    brandColor: '#0084FF'
  },
  {
    id: 'telegram',
    label: 'Telegram',
    icon: IconBrandTelegram,
    brandAsset: telegramIcon,
    brandAssetFit: FIGMA_PLATFORM_ICON_FITS.telegram,
    brandColor: '#2AABEE'
  },
  {
    id: 'telegram-cn',
    label: '电报中文版',
    icon: IconBrandTelegram,
    brandAsset: telegramCnIcon,
    brandAssetFit: FIGMA_PLATFORM_ICON_FITS['telegram-cn'],
    brandColor: '#2AABEE'
  },
  {
    id: 'line',
    label: 'Line',
    icon: IconBrandLine,
    brandAsset: lineIcon,
    brandAssetFit: FIGMA_PLATFORM_ICON_FITS.line,
    brandColor: '#06C755'
  },
  {
    id: 'tiktok',
    label: 'Tiktok',
    icon: IconBrandTiktok,
    brandAsset: tiktokIcon,
    brandAssetFit: FIGMA_PLATFORM_ICON_FITS.tiktok,
    brandColor: '#252F3F'
  },
  {
    id: 'google-voice',
    label: 'Google Voice',
    icon: IconPhone,
    brandAsset: googleVoiceIcon,
    brandAssetFit: FIGMA_PLATFORM_ICON_FITS['google-voice'],
    brandColor: '#34A853'
  },
  {
    id: 'instagram',
    label: 'Instagram',
    icon: IconBrandInstagram,
    brandAsset: instagramIcon,
    brandAssetFit: FIGMA_PLATFORM_ICON_FITS.instagram,
    brandColor: '#EF3C3C'
  },
  { id: 'custom', label: 'Custom', icon: IconBrandChrome },
  { id: 'ip-check', label: 'IP检测', icon: IconSparkles },
  {
    id: 'skype',
    label: 'Skype',
    icon: IconSparkles,
    brandAsset: skypeIcon,
    brandAssetFit: FIGMA_PLATFORM_ICON_FITS.skype,
    brandColor: '#1B92D0'
  },
  { id: 'group-create', label: '创建分组', icon: IconSparkles }
] as const;

const SUPPORTED_PLATFORM_IDS = new Set(SUPPORTED_PLATFORMS.map((platform) => platform.id));
const TOOL_PLATFORM_IDS = new Set(['chatgpt', 'custom', 'ip-check', 'group-create']);

function PlatformGlyph({
  label,
  asset,
  assetFit,
  Icon,
  size,
  muted = false,
  active = false,
  accentColor = '#228be6',
  scale = 1
}: {
  label: string;
  asset?: string;
  assetFit?: PlatformIconAssetFit;
  Icon?: SupportedPlatform['icon'];
  size: number;
  muted?: boolean;
  active?: boolean;
  accentColor?: string;
  scale?: number;
}) {
  const FallbackIcon = Icon ?? IconSparkles;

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
    const normalizedAsset = asset.trimStart();
    const isSvgMarkup = normalizedAsset.startsWith('<svg');
    const assetScale = assetFit?.scale ?? 1;
    const sizeRatio = size / PLATFORM_ICON_DESIGN_SIZE;
    const assetRadius = assetFit?.radius ?? Math.max(4, (10 * size) / PLATFORM_ICON_DESIGN_SIZE);

    if (!isSvgMarkup) {
      return (
        <Box
          aria-hidden="true"
          style={{
            width: size,
            height: size,
            display: 'block',
            lineHeight: 0,
            opacity: muted ? 0.72 : 1,
            overflow: 'hidden',
            position: 'relative',
            borderRadius: assetRadius,
            transform: `scale(${scale})`,
            transformOrigin: 'center center'
          }}
        >
          <img
            alt=""
            draggable={false}
            src={asset}
            style={{
              position: 'absolute',
              left: (assetFit?.offsetX ?? 0) * sizeRatio,
              top: (assetFit?.offsetY ?? 0) * sizeRatio,
              width: size * assetScale,
              height: size * assetScale,
              maxWidth: 'none',
              objectFit: 'cover',
              pointerEvents: 'none',
              userSelect: 'none'
            }}
          />
        </Box>
      );
    }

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
    <FallbackIcon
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

const SHOW_TRANSLATION_SETTINGS = true;

const SETTINGS_NAV: Array<{ id: SettingsSection; label: AppLocalizedText; engineeringOnly?: boolean }> = [
  {
    id: 'general',
    label: {
      'zh-CN': '通用设置',
      'en-US': 'General',
      'zh-TW': '通用設定',
      'ja-JP': '一般設定',
      'ko-KR': '일반 설정',
      'th-TH': 'ตั้งค่าทั่วไป',
      'vi-VN': 'Cài đặt chung',
      'id-ID': 'Umum',
      'es-ES': 'General',
      'pt-BR': 'Geral'
    }
  },
  {
    id: 'consumption',
    label: {
      'zh-CN': '消费偏好',
      'en-US': 'Consumption',
      'zh-TW': '消費偏好',
      'ja-JP': '利用設定',
      'ko-KR': '사용량 설정',
      'th-TH': 'การใช้งาน',
      'vi-VN': 'Mức sử dụng',
      'id-ID': 'Konsumsi',
      'es-ES': 'Consumo',
      'pt-BR': 'Consumo'
    }
  },
  {
    id: 'network',
    label: {
      'zh-CN': '网络与代理',
      'en-US': 'Network & Proxy',
      'zh-TW': '網路與代理',
      'ja-JP': 'ネットワークとプロキシ',
      'ko-KR': '네트워크 및 프록시',
      'th-TH': 'เครือข่ายและพร็อกซี',
      'vi-VN': 'Mạng và proxy',
      'id-ID': 'Jaringan & proxy',
      'es-ES': 'Red y proxy',
      'pt-BR': 'Rede e proxy'
    }
  },
  {
    id: 'translation',
    label: {
      'zh-CN': '翻译设置',
      'en-US': 'Translation',
      'zh-TW': '翻譯設定',
      'ja-JP': '翻訳設定',
      'ko-KR': '번역 설정',
      'th-TH': 'ตั้งค่าการแปล',
      'vi-VN': 'Cài đặt dịch',
      'id-ID': 'Terjemahan',
      'es-ES': 'Traducción',
      'pt-BR': 'Tradução'
    }
  },
  {
    id: 'notifications',
    label: {
      'zh-CN': '通知与声音',
      'en-US': 'Notifications & Audio',
      'zh-TW': '通知與聲音',
      'ja-JP': '通知と音声',
      'ko-KR': '알림 및 소리',
      'th-TH': 'การแจ้งเตือนและเสียง',
      'vi-VN': 'Thông báo và âm thanh',
      'id-ID': 'Notifikasi & audio',
      'es-ES': 'Notificaciones y sonido',
      'pt-BR': 'Notificações e áudio'
    }
  },
  {
    id: 'shortcuts',
    label: {
      'zh-CN': '快捷键',
      'en-US': 'Shortcuts',
      'zh-TW': '快捷鍵',
      'ja-JP': 'ショートカット',
      'ko-KR': '단축키',
      'th-TH': 'ปุ่มลัด',
      'vi-VN': 'Phím tắt',
      'id-ID': 'Pintasan',
      'es-ES': 'Atajos',
      'pt-BR': 'Atalhos'
    }
  },
  {
    id: 'account',
    label: {
      'zh-CN': '账号与安全',
      'en-US': 'Account & Security',
      'zh-TW': '帳號與安全',
      'ja-JP': 'アカウントと安全',
      'ko-KR': '계정 및 보안',
      'th-TH': 'บัญชีและความปลอดภัย',
      'vi-VN': 'Tài khoản và bảo mật',
      'id-ID': 'Akun & keamanan',
      'es-ES': 'Cuenta y seguridad',
      'pt-BR': 'Conta e segurança'
    }
  },
  {
    id: 'plugins',
    label: {
      'zh-CN': '插件列表',
      'en-US': 'Plugins',
      'zh-TW': '外掛列表',
      'ja-JP': 'プラグイン',
      'ko-KR': '플러그인',
      'th-TH': 'ปลั๊กอิน',
      'vi-VN': 'Plugin',
      'id-ID': 'Plugin',
      'es-ES': 'Plugins',
      'pt-BR': 'Plugins'
    },
    engineeringOnly: true
  },
  {
    id: 'about',
    label: {
      'zh-CN': '关于宝金出海',
      'en-US': 'About',
      'zh-TW': '關於寶金出海',
      'ja-JP': 'アプリについて',
      'ko-KR': '앱 정보',
      'th-TH': 'เกี่ยวกับแอป',
      'vi-VN': 'Giới thiệu',
      'id-ID': 'Tentang',
      'es-ES': 'Acerca de',
      'pt-BR': 'Sobre'
    }
  }
];

const TEAM_NAV: Array<{ id: TeamSection; label: AppLocalizedText }> = [
  {
    id: 'joined',
    label: {
      'zh-CN': '我所在团队',
      'en-US': 'Teams I belong to',
      'zh-TW': '我所在團隊',
      'ja-JP': '所属チーム',
      'ko-KR': '내가 속한 팀',
      'th-TH': 'ทีมของฉัน',
      'vi-VN': 'Đội của tôi',
      'id-ID': 'Tim saya',
      'es-ES': 'Mis equipos',
      'pt-BR': 'Minhas equipes'
    }
  },
  {
    id: 'created',
    label: {
      'zh-CN': '我创建的团队',
      'en-US': 'Teams I created',
      'zh-TW': '我建立的團隊',
      'ja-JP': '作成したチーム',
      'ko-KR': '내가 만든 팀',
      'th-TH': 'ทีมที่สร้าง',
      'vi-VN': 'Đội đã tạo',
      'id-ID': 'Tim yang dibuat',
      'es-ES': 'Equipos creados',
      'pt-BR': 'Equipes criadas'
    }
  },
  {
    id: 'manageable',
    label: {
      'zh-CN': '我负责的团队',
      'en-US': 'Teams I lead',
      'zh-TW': '我負責的團隊',
      'ja-JP': '管理中のチーム',
      'ko-KR': '내가 담당한 팀',
      'th-TH': 'ทีมที่ดูแล',
      'vi-VN': 'Đội phụ trách',
      'id-ID': 'Tim yang dikelola',
      'es-ES': 'Equipos a cargo',
      'pt-BR': 'Equipes sob minha gestão'
    }
  }
];

function createEmptyTeamOverview(): DesktopTeamOverviewV1 {
  return {
    joinedTeams: [],
    createdTeams: [],
    ownerTeams: [],
    manageableTeams: []
  };
}

function normalizeTeamOverview(overview: DesktopTeamOverviewV1): DesktopTeamOverviewV1 {
  return {
    joinedTeams: Array.isArray(overview.joinedTeams) ? overview.joinedTeams : [],
    createdTeams: Array.isArray(overview.createdTeams) ? overview.createdTeams : [],
    ownerTeams: Array.isArray(overview.ownerTeams) ? overview.ownerTeams : [],
    manageableTeams: Array.isArray(overview.manageableTeams) ? overview.manageableTeams : []
  };
}

function resolveTeamSectionItems(overview: DesktopTeamOverviewV1, section: TeamSection): DesktopTeamSummaryV1[] {
  if (section === 'created') {
    return overview.createdTeams;
  }
  if (section === 'manageable') {
    return overview.manageableTeams;
  }
  return overview.joinedTeams;
}

function mergeTeamIntoOverview(overview: DesktopTeamOverviewV1, team: DesktopTeamSummaryV1): DesktopTeamOverviewV1 {
  const replaceTeam = (items: DesktopTeamSummaryV1[]) =>
    items.map((item) => (item.id === team.id ? { ...item, ...team } : item));

  return {
    joinedTeams: replaceTeam(overview.joinedTeams),
    createdTeams: replaceTeam(overview.createdTeams),
    ownerTeams: replaceTeam(overview.ownerTeams),
    manageableTeams: replaceTeam(overview.manageableTeams)
  };
}

function resolveUniqueTeamCount(overview: DesktopTeamOverviewV1) {
  return new Set(
    [...overview.joinedTeams, ...overview.createdTeams, ...overview.manageableTeams].map((team) => team.id)
  ).size;
}

function resolveTeamTypeLabel(teamType: DesktopTeamSummaryV1['teamType'] | undefined, locale: Locale) {
  if (teamType === 'company') {
    return isChineseDesktopUiLocale(locale) ? '公司' : 'Company';
  }
  if (teamType === 'department') {
    return isChineseDesktopUiLocale(locale) ? '部门' : 'Department';
  }
  return isChineseDesktopUiLocale(locale) ? '小组' : 'Group';
}

function resolveTeamRoleLabel(role: DesktopTeamRoleV1 | undefined, locale: Locale) {
  if (role === 'owner') {
    return isChineseDesktopUiLocale(locale) ? '所有者' : 'Owner';
  }
  if (role === 'admin') {
    return isChineseDesktopUiLocale(locale) ? '管理员' : 'Admin';
  }
  return isChineseDesktopUiLocale(locale) ? '成员' : 'Member';
}

const USER_NAV: Array<{ id: UserSection; label: AppLocalizedText }> = [
  {
    id: 'profile',
    label: {
      'zh-CN': '基本信息',
      'en-US': 'Profile',
      'zh-TW': '基本資訊',
      'ja-JP': 'プロフィール',
      'ko-KR': '기본 정보',
      'th-TH': 'โปรไฟล์',
      'vi-VN': 'Hồ sơ',
      'id-ID': 'Profil',
      'es-ES': 'Perfil',
      'pt-BR': 'Perfil'
    }
  },
  {
    id: 'workspace',
    label: {
      'zh-CN': '作业信息',
      'en-US': 'Workspace',
      'zh-TW': '作業資訊',
      'ja-JP': '作業情報',
      'ko-KR': '작업 정보',
      'th-TH': 'พื้นที่ทำงาน',
      'vi-VN': 'Không gian làm việc',
      'id-ID': 'Ruang kerja',
      'es-ES': 'Espacio de trabajo',
      'pt-BR': 'Área de trabalho'
    }
  },
  {
    id: 'session',
    label: {
      'zh-CN': '会话信息',
      'en-US': 'Session',
      'zh-TW': '會話資訊',
      'ja-JP': 'セッション情報',
      'ko-KR': '세션 정보',
      'th-TH': 'ข้อมูลเซสชัน',
      'vi-VN': 'Thông tin phiên',
      'id-ID': 'Sesi',
      'es-ES': 'Sesión',
      'pt-BR': 'Sessão'
    }
  }
];

function resolveSettingsNavLabel(locale: Locale, section: SettingsSection) {
  const item = SETTINGS_NAV.find((entry) => entry.id === section);
  return item ? resolveDesktopUiLocalizedText(locale, item.label) : '-';
}

function resolveTeamNavLabel(locale: Locale, section: TeamSection) {
  const item = TEAM_NAV.find((entry) => entry.id === section);
  return item ? resolveDesktopUiLocalizedText(locale, item.label) : '-';
}

function resolveUserNavLabel(locale: Locale, section: UserSection) {
  const item = USER_NAV.find((entry) => entry.id === section);
  return item ? resolveDesktopUiLocalizedText(locale, item.label) : '-';
}

function readLocalStorageWithLegacyFallback(primaryKey: string, legacyKey?: string) {
  if (typeof window === 'undefined') {
    return null;
  }

  const primaryValue = window.localStorage.getItem(primaryKey);
  if (primaryValue != null) {
    return primaryValue;
  }

  if (!legacyKey) {
    return null;
  }

  return window.localStorage.getItem(legacyKey);
}

function writeLocalStorageWithLegacyMirror(primaryKey: string, value: string, legacyKey?: string) {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(primaryKey, value);
  if (legacyKey) {
    window.localStorage.setItem(legacyKey, value);
  }
}

interface SupportFeedbackDraftStorage {
  type: DesktopSupportTicketTypeV1;
  title: string;
  description: string;
}

function isSupportTicketType(value: unknown): value is DesktopSupportTicketTypeV1 {
  return value === 'feedback' || value === 'bug' || value === 'question' || value === 'other';
}

function readSupportFeedbackDraft(): SupportFeedbackDraftStorage | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const raw = window.localStorage.getItem(SUPPORT_FEEDBACK_DRAFT_STORAGE_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<SupportFeedbackDraftStorage>;
    return {
      type: isSupportTicketType(parsed.type) ? parsed.type : 'feedback',
      title: typeof parsed.title === 'string' ? parsed.title : '',
      description: typeof parsed.description === 'string' ? parsed.description : ''
    };
  } catch {
    window.localStorage.removeItem(SUPPORT_FEEDBACK_DRAFT_STORAGE_KEY);
    return null;
  }
}

function writeSupportFeedbackDraft(draft: SupportFeedbackDraftStorage) {
  if (typeof window === 'undefined') {
    return;
  }
  const hasContent = draft.title.trim() || draft.description.trim();
  if (!hasContent && draft.type === 'feedback') {
    window.localStorage.removeItem(SUPPORT_FEEDBACK_DRAFT_STORAGE_KEY);
    return;
  }
  window.localStorage.setItem(SUPPORT_FEEDBACK_DRAFT_STORAGE_KEY, JSON.stringify(draft));
}

function buildSupportFeedbackSubmitInput(input: {
  type: DesktopSupportTicketTypeV1;
  title: string;
  description: string;
  localAttachments: DesktopSupportLocalAttachmentInputV1[];
}): DesktopSupportCreateFeedbackInputV1 {
  return {
    type: input.type,
    title: input.title,
    description: input.description,
    includeDiagnostic: SUPPORT_FEEDBACK_INCLUDE_DIAGNOSTIC,
    includeScreenshot: true,
    localAttachments: input.localAttachments
  };
}

function setSupportFeedbackCaptureMode(enabled: boolean) {
  if (typeof document === 'undefined') {
    return;
  }
  if (enabled) {
    document.documentElement.setAttribute('data-kt4-support-capture', 'true');
    return;
  }
  document.documentElement.removeAttribute('data-kt4-support-capture');
}

function waitForSupportFeedbackCaptureFrame() {
  if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
    return Promise.resolve();
  }
  return new Promise<void>((resolve) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => resolve());
    });
  });
}

function clearSupportFeedbackDraft() {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(SUPPORT_FEEDBACK_DRAFT_STORAGE_KEY);
  }
}

function formatSupportAttachmentSize(sizeBytes: number) {
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return '-';
  }
  if (sizeBytes >= 1024 * 1024) {
    return `${(sizeBytes / 1024 / 1024).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;
}

function StatusBadge({ status }: { status?: DesktopAuthSnapshotV1['status'] }) {
  return <span className={`auth-status auth-status-${status ?? 'anonymous'}`}>{status ?? 'anonymous'}</span>;
}

function resolveFirstLoginStorageKey(userId?: string, username?: string) {
  const identity = userId?.trim() || username?.trim();
  if (!identity) {
    return null;
  }
  return {
    primary: `${FIRST_LOGIN_AT_KEY_PREFIX}${identity}`,
    legacy: `${LEGACY_FIRST_LOGIN_AT_KEY_PREFIX}${identity}`
  };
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

function WindowControlButtons({
  windowBridge,
  windowState,
  allowMaximize = true
}: {
  windowBridge?: DesktopWindowApi;
  windowState: DesktopWindowState | null;
  allowMaximize?: boolean;
}) {
  const isMaximized = Boolean(windowState?.isMaximized);
  const canMaximize = allowMaximize && windowState?.isMaximizable !== false;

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
      {canMaximize ? (
        <button
          type="button"
          className="window-control-button window-control-button-toggle"
          aria-label={isMaximized ? 'Restore window' : 'Maximize window'}
          onClick={() => void windowBridge?.toggleMaximize()}
        >
          <span aria-hidden="true">{isMaximized ? '❐' : '□'}</span>
        </button>
      ) : null}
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

function isLoggedInPlatformInstance(instance: DesktopPlatformInstanceV1) {
  return instance.status === 'authenticated';
}

function isExpiredPlatformInstance(instance: DesktopPlatformInstanceV1) {
  return instance.status === 'expired';
}

function formatWhatsAppDirectChatNormalizeError(reason: string, locale: Locale) {
  if (reason === 'missing_country_code') {
    return isChineseDesktopUiLocale(locale)
      ? '请输入带国家码的手机号，例如 +8613812345678。'
      : 'Enter a phone number with country code, for example +8613812345678.';
  }
  if (reason === 'empty_input') {
    return isChineseDesktopUiLocale(locale) ? '请输入手机号。' : 'Enter a phone number.';
  }
  return isChineseDesktopUiLocale(locale) ? '手机号格式不正确。' : 'Invalid phone number.';
}

function isNotLoggedInPlatformInstance(instance: DesktopPlatformInstanceV1) {
  return !isLoggedInPlatformInstance(instance) && !isExpiredPlatformInstance(instance) && instance.status !== 'archived';
}

function shouldShowPlatformInstanceInSecondaryNav(instance: DesktopPlatformInstanceV1) {
  return isLoggedInPlatformInstance(instance) || instance.navVisible;
}

function cleanupDragListeners(cleanupRef: MutableRefObject<(() => void) | null>) {
  cleanupRef.current?.();
  cleanupRef.current = null;
}

const USER_AVATAR_COLOR_PALETTE = [
  '#2563eb',
  '#0891b2',
  '#0f766e',
  '#16a34a',
  '#ca8a04',
  '#ea580c',
  '#dc2626',
  '#db2777',
  '#7c3aed',
  '#4f46e5'
];

function hashAvatarSeed(input: string) {
  let hash = 0;
  for (let index = 0; index < input.length; index += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash);
}

function isChineseCharacter(input: string) {
  return /[\u3400-\u9fff]/.test(input);
}

function pickFirstLatinLetter(input: string) {
  const match = input.match(/[A-Za-z]/);
  return match ? match[0].toUpperCase() : null;
}

function buildUserAvatarLetters(input?: string | null) {
  const normalized = input?.trim();
  if (!normalized) {
    return null;
  }

  const firstChar = Array.from(normalized)[0] ?? '';
  const containsChinese = /[\u3400-\u9fff]/.test(normalized);
  const englishWords = normalized
    .split(/\s+/)
    .map((segment) => segment.trim())
    .filter(Boolean)
    .filter((segment) => /[A-Za-z]/.test(segment) && !/[\u3400-\u9fff]/.test(segment));

  if (!containsChinese && englishWords.length >= 2) {
    const first = pickFirstLatinLetter(englishWords[0]);
    const second = pickFirstLatinLetter(englishWords[1]);
    const letters = `${first ?? ''}${second ?? ''}`.trim();
    if (letters) {
      return letters.toUpperCase();
    }
  }

  if (containsChinese && isChineseCharacter(firstChar)) {
    return firstChar;
  }

  const firstLatinLetter = pickFirstLatinLetter(normalized);
  if (firstLatinLetter) {
    return firstLatinLetter.toUpperCase();
  }

  return firstChar || null;
}

function resolveUserAvatarBackground(seed?: string | null) {
  const normalized = seed?.trim();
  if (!normalized) {
    return USER_AVATAR_COLOR_PALETTE[0];
  }
  return USER_AVATAR_COLOR_PALETTE[hashAvatarSeed(normalized) % USER_AVATAR_COLOR_PALETTE.length];
}

function normalizeIdentityAvatarUrl(input?: string | null) {
  const normalized = input?.trim();
  if (!normalized) {
    return null;
  }

  if (/https:\/\/web\.telegram\.org\/a\/blank\.[^/?#]+\.(png|webp|jpg|jpeg)$/i.test(normalized)) {
    return null;
  }

  return normalized;
}

function normalizePersistableObservedAvatarUrl(input?: string | null) {
  const normalized = normalizeIdentityAvatarUrl(input);
  if (!normalized) {
    return undefined;
  }

  if (/^blob:/i.test(normalized)) {
    return undefined;
  }

  return normalized;
}

function clampSecondaryNavWidth(value: number) {
  return Math.max(MIN_SECONDARY_NAV_WIDTH, Math.min(MAX_SECONDARY_NAV_WIDTH, Math.round(value)));
}

function clampPlatformAsideWidth(value: number) {
  return Math.max(MIN_PLATFORM_ASIDE_WIDTH, Math.min(MAX_PLATFORM_ASIDE_WIDTH, Math.round(value)));
}

function clampWorkspaceZoomFactor(value: number) {
  if (Number.isNaN(value)) {
    return DEFAULT_WORKSPACE_ZOOM_FACTOR;
  }

  return Math.max(
    MIN_WORKSPACE_ZOOM_FACTOR,
    Math.min(MAX_WORKSPACE_ZOOM_FACTOR, Math.round(value * 100) / 100)
  );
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

function inferPluginIdFromPlatform(platform: string) {
  return platform ? `${platform}-adapter` : 'telegram-adapter';
}

function buildContactProfileAccountId(platform: string, instanceId: string | null | undefined) {
  const normalizedPlatform = platform.trim();
  const normalizedInstanceId = instanceId?.trim();
  if (!normalizedPlatform || !normalizedInstanceId) {
    return null;
  }
  return `${normalizedPlatform}:${normalizedInstanceId}`;
}

function hasRenderableProfileValue(value: unknown) {
  if (value == null) {
    return false;
  }
  if (typeof value === 'string') {
    return value.trim().length > 0;
  }
  if (Array.isArray(value)) {
    return value.length > 0;
  }
  if (typeof value === 'object') {
    return Object.keys(value as Record<string, unknown>).length > 0;
  }
  return true;
}

function formatProfileValue(value: unknown): string {
  if (typeof value === 'string') {
    return value.trim();
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value
      .map((entry): string => formatProfileValue(entry))
      .filter(Boolean)
      .join(' / ');
  }
  if (value && typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      return '[object]';
    }
  }
  return '';
}

const CONTACT_PROFILE_FIRST_CONTACT_FIELD_KEY = 'beginTime';
const CONTACT_PROFILE_FIRST_CONTACT_FIELD_KEYS = [
  CONTACT_PROFILE_FIRST_CONTACT_FIELD_KEY,
  'firstContactDate',
  'firstContactAt',
  'firstContactTime',
  'firstContactedAt',
  'firstObservedAt'
];

function normalizeContactProfileDateOnly(value: unknown) {
  const normalized = formatProfileValue(value);
  if (!normalized) {
    return '';
  }

  const dateOnlyMatch = normalized.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (dateOnlyMatch) {
    const year = Number.parseInt(dateOnlyMatch[1], 10);
    const month = Number.parseInt(dateOnlyMatch[2], 10);
    const day = Number.parseInt(dateOnlyMatch[3], 10);
    if (
      Number.isFinite(year) &&
      Number.isFinite(month) &&
      Number.isFinite(day) &&
      month >= 1 &&
      month <= 12 &&
      day >= 1 &&
      day <= 31
    ) {
      return [
        String(year).padStart(4, '0'),
        String(month).padStart(2, '0'),
        String(day).padStart(2, '0')
      ].join('-');
    }
  }

  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }

  return [
    String(parsed.getFullYear()).padStart(4, '0'),
    String(parsed.getMonth() + 1).padStart(2, '0'),
    String(parsed.getDate()).padStart(2, '0')
  ].join('-');
}

function resolveContactProfileFirstContactFieldKey(fieldSchemas?: ContactProfileFieldSchemaSetV1 | null) {
  const enabledFields = (fieldSchemas?.fields ?? [])
    .filter((field) => field?.isEnabled !== false && formatProfileValue(field?.fieldKey));
  if (enabledFields.length <= 0) {
    return CONTACT_PROFILE_FIRST_CONTACT_FIELD_KEY;
  }

  const aliasSet = new Set(CONTACT_PROFILE_FIRST_CONTACT_FIELD_KEYS.map((fieldKey) => fieldKey.toLowerCase()));
  const aliasField = enabledFields.find((field) => aliasSet.has(formatProfileValue(field.fieldKey).toLowerCase()));
  if (aliasField) {
    return formatProfileValue(aliasField.fieldKey);
  }

  const matchedField = enabledFields.find((field) => {
    const fieldKey = formatProfileValue(field.fieldKey);
    const label = formatProfileValue(field.label);
    const haystack = `${fieldKey} ${label}`.toLowerCase();
    return (
      /first.*contact|contact.*first|first.*observed|begin.*time|started.*at|contact.*date/.test(haystack) ||
      haystack.includes('首次接触') ||
      haystack.includes('开始时间') ||
      haystack.includes('对接日期') ||
      haystack.includes('对接时间')
    );
  });

  return matchedField ? formatProfileValue(matchedField.fieldKey) : '';
}

function buildContactProfileAllowedFieldKeys(fieldSchemas?: ContactProfileFieldSchemaSetV1 | null) {
  if (!fieldSchemas || !Array.isArray(fieldSchemas.fields)) {
    return null;
  }
  return new Set(
    fieldSchemas.fields
      .filter((field) => field?.isEnabled !== false)
      .map((field) => formatProfileValue(field?.fieldKey))
      .filter(Boolean)
  );
}

function sanitizeContactProfileDataForSchema(
  profileData: Record<string, unknown> | null | undefined,
  fieldSchemas?: ContactProfileFieldSchemaSetV1 | null
) {
  const allowedFieldKeys = buildContactProfileAllowedFieldKeys(fieldSchemas);
  if (!allowedFieldKeys) {
    return {};
  }
  const nextProfileData: Record<string, unknown> = {};
  for (const [fieldKey, value] of Object.entries(profileData ?? {})) {
    const normalizedFieldKey = formatProfileValue(fieldKey);
    if (!normalizedFieldKey || (allowedFieldKeys && !allowedFieldKeys.has(normalizedFieldKey))) {
      continue;
    }
    nextProfileData[normalizedFieldKey] = value;
  }
  return nextProfileData;
}

function canWriteContactProfileField(fieldKey: string, fieldSchemas?: ContactProfileFieldSchemaSetV1 | null) {
  const normalizedFieldKey = formatProfileValue(fieldKey);
  if (!normalizedFieldKey) {
    return false;
  }
  const allowedFieldKeys = buildContactProfileAllowedFieldKeys(fieldSchemas);
  return !!allowedFieldKeys && allowedFieldKeys.has(normalizedFieldKey);
}

function readContactProfileFirstContactDate(
  profileData: Record<string, unknown> | null | undefined,
  fieldSchemas?: ContactProfileFieldSchemaSetV1 | null
) {
  if (!profileData) {
    return '';
  }

  const candidateKeys: string[] = [];
  const pushCandidateKey = (fieldKey: string | undefined) => {
    const normalizedFieldKey = formatProfileValue(fieldKey);
    if (normalizedFieldKey && !candidateKeys.includes(normalizedFieldKey)) {
      candidateKeys.push(normalizedFieldKey);
    }
  };
  const schemaFieldKey = resolveContactProfileFirstContactFieldKey(fieldSchemas);
  pushCandidateKey(schemaFieldKey);
  CONTACT_PROFILE_FIRST_CONTACT_FIELD_KEYS.forEach(pushCandidateKey);

  let earliestDate = '';
  for (const fieldKey of candidateKeys) {
    const dateOnly = normalizeContactProfileDateOnly(profileData[fieldKey]);
    if (dateOnly) {
      earliestDate = !earliestDate || dateOnly < earliestDate ? dateOnly : earliestDate;
    }
  }
  return earliestDate;
}

function resolveExistingContactProfileFirstContactFieldKey(
  profileData: Record<string, unknown> | null | undefined,
  fieldSchemas?: ContactProfileFieldSchemaSetV1 | null
) {
  if (!profileData) {
    return '';
  }
  const candidateKeys: string[] = [];
  const pushCandidateKey = (fieldKey: string | undefined) => {
    const normalizedFieldKey = formatProfileValue(fieldKey);
    if (normalizedFieldKey && !candidateKeys.includes(normalizedFieldKey)) {
      candidateKeys.push(normalizedFieldKey);
    }
  };
  pushCandidateKey(resolveContactProfileFirstContactFieldKey(fieldSchemas));
  CONTACT_PROFILE_FIRST_CONTACT_FIELD_KEYS.forEach(pushCandidateKey);
  return candidateKeys.find((fieldKey) => normalizeContactProfileDateOnly(profileData[fieldKey])) ?? '';
}

function buildContactProfileEngagementDayLabel(value: unknown, locale: Locale) {
  const dateOnly = normalizeContactProfileDateOnly(value);
  if (!dateOnly) {
    return '';
  }

  const [year, month, day] = dateOnly.split('-').map((part) => Number.parseInt(part, 10));
  const now = new Date();
  const dayMs = 24 * 60 * 60 * 1000;
  const contactDayUtc = Date.UTC(year, month - 1, day);
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const dayIndex = Math.max(1, Math.floor((todayUtc - contactDayUtc) / dayMs) + 1);
  return isChineseDesktopUiLocale(locale) ? `第${dayIndex}天` : `Day ${dayIndex}`;
}

function buildContactProfileEngagementDayLabelFromProfile(
  profileData: Record<string, unknown> | null | undefined,
  locale: Locale,
  fieldSchemas?: ContactProfileFieldSchemaSetV1 | null
) {
  return buildContactProfileEngagementDayLabel(readContactProfileFirstContactDate(profileData, fieldSchemas), locale);
}

type ContactProfileFormEntry = {
  fieldKey: string;
  label: string;
  value: string;
  color?: string;
  schemaEditable?: boolean;
  multiline?: boolean;
  inputType: 'text' | 'date' | 'select';
  options?: Array<{ value: string; label: string }>;
};

type ContactProfileFormSection = {
  id: string;
  label: string;
  entries: ContactProfileFormEntry[];
};

type ContactProfileRefreshStatus = 'idle' | 'syncing-local' | 'updated' | 'up-to-date' | 'updates-available';

function resolveContactProfileSectionLabel(position: string | undefined, locale: Locale) {
  const normalized = (position ?? '').trim().toLowerCase();
  if (normalized === 'core') {
    return isChineseDesktopUiLocale(locale) ? '基础资料' : 'Basic Info';
  }
  if (normalized === 'extension' || normalized === 'extensions') {
    return isChineseDesktopUiLocale(locale) ? '扩展资料' : 'Extended Info';
  }
  if (normalized === 'system') {
    return isChineseDesktopUiLocale(locale) ? '系统字段' : 'System Fields';
  }
  return isChineseDesktopUiLocale(locale) ? '资料信息' : 'Profile Info';
}

function normalizeContactProfileAvatarUrl(value: string | null | undefined) {
  const normalized = (value ?? '').trim();
  if (!normalized) {
    return undefined;
  }
  if (
    normalized === 'true' ||
    normalized === 'false' ||
    normalized === 'null' ||
    normalized === 'undefined'
  ) {
    return undefined;
  }
  return normalized;
}

function normalizeContactProfileLanguageCode(value: string) {
  const raw = value.trim().replace(/_/g, '-');
  if (!raw) {
    return '';
  }

  const matchedOption = PORT_LANGUAGE_OPTIONS.find((item) => item.value.toLowerCase() === raw.toLowerCase());
  if (matchedOption) {
    return matchedOption.value;
  }

  const normalized = raw.toLowerCase();
  if (!normalized) {
    return '';
  }
  const directMap: Record<string, string> = {
    zh: 'zh-CN',
    'zh-cn': 'zh-CN',
    'zh-tw': 'zh-TW',
    en: 'en-US',
    fr: 'fr-FR',
    de: 'de-DE',
    es: 'es-ES',
    it: 'it-IT',
    pt: 'pt-BR',
    ru: 'ru-RU',
    ja: 'ja-JP',
    ko: 'ko-KR',
    vi: 'vi-VN',
    th: 'th-TH',
    id: 'id-ID',
    ms: 'ms-MY',
    hi: 'hi-IN',
    ar: 'ar-SA',
    tr: 'tr-TR',
    fa: 'fa-IR'
  };
  const directMatch = directMap[normalized];
  if (directMatch) {
    return directMatch;
  }

  return raw
    .split('-')
    .filter(Boolean)
    .map((segment, index) => {
      if (index === 0) {
        return segment.toLowerCase();
      }
      if (segment.length === 4) {
        return `${segment.charAt(0).toUpperCase()}${segment.slice(1).toLowerCase()}`;
      }
      if (segment.length === 2 || segment.length === 3) {
        return segment.toUpperCase();
      }
      return segment;
    })
    .join('-');
}

function normalizeContactProfileDraftValue(fieldKey: string, value: unknown) {
  const normalized = formatProfileValue(value).trim();
  if (!normalized) {
    return '';
  }

  if (fieldKey === 'language') {
    return normalizeContactProfileLanguageCode(normalized);
  }

  if (fieldKey === 'beginTime' || fieldKey === 'remarkBirthday') {
    const dateOnly = normalizeContactProfileDateOnly(normalized);
    if (dateOnly) {
      return dateOnly;
    }
  }

  return normalized;
}

function resolveContactProfileFieldMeta(
  field: Pick<ContactProfileFieldSchemaSetV1['fields'][number], 'fieldKey' | 'type'>
): Pick<ContactProfileFormEntry, 'inputType' | 'multiline' | 'options'> {
  const type = field.type.trim().toLowerCase();
  if (type === 'date') {
    return { inputType: 'date' };
  }
  if (type === 'textarea' || type === 'long_text' || type === 'multiline') {
    return { inputType: 'text', multiline: true };
  }
  return { inputType: 'text' };
}

function buildContactProfileDraftData(detail: ContactProfileDetailV1 | null) {
  const profileData = detail?.profileData ?? {};
  const nextDraft: Record<string, string> = {};
  for (const [fieldKey, value] of Object.entries(profileData)) {
    nextDraft[fieldKey] = normalizeContactProfileDraftValue(fieldKey, value);
  }
  return nextDraft;
}

function buildObservedConversationDraftData(currentConversation: DesktopContactProfileObservedConversation | undefined) {
  if (!currentConversation) {
    return {} as Record<string, string>;
  }

  const title = currentConversation.title.trim();
  const peerId = currentConversation.peerId.trim();
  const conversationId = currentConversation.conversationId.trim();
  const nextDraft: Record<string, string> = {};

  nextDraft.name = title;
  nextDraft.peerId = peerId;
  nextDraft.conversationId = conversationId;
  nextDraft.kind = currentConversation.kind;
  return nextDraft;
}

function buildContactProfileFormSections(
  draftProfileData: Record<string, string>,
  fieldSchemas: ContactProfileFieldSchemaSetV1 | null,
  locale: Locale
) {
  const fields = [...(fieldSchemas?.fields ?? [])]
    .filter((field) => field.isEnabled !== false && field.fieldKey.trim())
    .sort(compareContactProfileFieldsBySection);
  const fallbackFields: ContactProfileFieldSchemaSetV1['fields'] =
    fields.length > 0
      ? fields
      : Object.keys(draftProfileData).map((fieldKey, index) => ({
          fieldKey,
          label: fieldKey,
          type: fieldKey === 'language' ? 'text' : 'text',
          position: 'profile',
          sortOrder: (index + 1) * 10,
          isEnabled: true
        }));
  const sections = new Map<string, ContactProfileFormSection>();

  for (const field of fallbackFields) {
    const fieldKey = field.fieldKey.trim();
    if (!fieldKey) {
      continue;
    }
    const sectionId = field.position?.trim() || 'profile';
    if (!sections.has(sectionId)) {
      sections.set(sectionId, {
        id: sectionId,
        label: resolveContactProfileSectionLabel(field.position, locale),
        entries: []
      });
    }
    const meta = resolveContactProfileFieldMeta(field);
    sections.get(sectionId)?.entries.push({
      fieldKey,
      label: field.label?.trim() || fieldKey,
      value:
        fieldKey === 'language'
          ? normalizeContactProfileLanguageCode(draftProfileData[fieldKey] ?? '')
          : draftProfileData[fieldKey] ?? '',
      color: normalizeContactTagDraftColor(field.color) || undefined,
      schemaEditable: Boolean(fieldSchemas),
      multiline: meta.multiline,
      inputType: meta.inputType,
      options: meta.options
    });
  }

  return [...sections.values()].filter((section) => section.entries.length > 0);
}

function stableSerialize(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map((item) => stableSerialize(item)).join(',')}]`;
  }

  const entries = Object.entries(value as Record<string, unknown>).sort(([left], [right]) => left.localeCompare(right));
  return `{${entries.map(([key, entryValue]) => `${JSON.stringify(key)}:${stableSerialize(entryValue)}`).join(',')}}`;
}

function normalizeRuntimeSummaryRenderSignatureValue(value: unknown): unknown {
  if (value === null || typeof value !== 'object') {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => normalizeRuntimeSummaryRenderSignatureValue(item));
  }

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .filter(([key]) => !/(?:At|Date)$/.test(key))
      .map(([key, entryValue]) => [key, normalizeRuntimeSummaryRenderSignatureValue(entryValue)])
  );
}

function buildRuntimeSummaryRenderSignature(value: RuntimeSummary | null | undefined): string {
  return stableSerialize(normalizeRuntimeSummaryRenderSignatureValue(value ?? null));
}

function buildContactProfileDetailSignature(detail: ContactProfileDetailV1 | null | undefined) {
  if (!detail) {
    return '';
  }

  return stableSerialize({
    contact: detail.contact,
    profileData: detail.profileData ?? {},
    schemaVersion: detail.schemaVersion ?? null,
    tagSchemaVersion: detail.tagSchemaVersion ?? null,
    tagValues: detail.tagValues ?? []
  });
}

function isObservedConversationUidMatch(
  targetUid: string | null | undefined,
  currentConversation: DesktopContactProfileObservedConversation | undefined
) {
  const normalizedTargetUid = targetUid?.trim() ?? '';
  if (!normalizedTargetUid || !currentConversation) {
    return false;
  }

  return [currentConversation.peerId, currentConversation.conversationId]
    .map((value) => value.trim())
    .filter(Boolean)
    .includes(normalizedTargetUid);
}

function resolveObservedConversationDisplayName(
  contact:
    | Pick<ContactProfileListItemV1, 'displayName' | 'targetUid'>
    | null
    | undefined,
  currentConversation: DesktopContactProfileObservedConversation | undefined
) {
  const latestTitle = currentConversation?.title.trim() ?? '';
  if (latestTitle) {
    return latestTitle;
  }

  const displayName = contact?.displayName?.trim() ?? '';
  return displayName || '';
}

function readProfileDataString(profileData: Record<string, unknown> | null | undefined, key: string) {
  const value = profileData?.[key];
  return typeof value === 'string' ? value.trim() : '';
}

function buildObservedConversationMergePayload(
  detail: ContactProfileDetailV1,
  currentConversation: DesktopContactProfileObservedConversation | undefined,
  firstContactDate?: string,
  fieldSchemas?: ContactProfileFieldSchemaSetV1 | null
) {
  if (!isObservedConversationUidMatch(detail.contact.targetUid, currentConversation)) {
    return null;
  }

  const nextProfileData = sanitizeContactProfileDataForSchema(detail.profileData, fieldSchemas);
  const latestTitle = currentConversation?.title.trim() ?? '';
  let changed = false;

  const assignIfChanged = (key: string, value: string) => {
    if (!value) {
      return;
    }
    if (!canWriteContactProfileField(key, fieldSchemas)) {
      return;
    }
    if (readProfileDataString(nextProfileData, key) === value) {
      return;
    }
    nextProfileData[key] = value;
    changed = true;
  };

  assignIfChanged('name', latestTitle);
  assignIfChanged('peerId', currentConversation?.peerId.trim() ?? '');
  assignIfChanged('conversationId', currentConversation?.conversationId.trim() ?? '');
  assignIfChanged('kind', currentConversation?.kind.trim() ?? '');

  const normalizedFirstContactDate = normalizeContactProfileDateOnly(firstContactDate);
  const firstContactFieldKey = resolveContactProfileFirstContactFieldKey(fieldSchemas);
  const writableFirstContactFieldKey =
    firstContactFieldKey || resolveExistingContactProfileFirstContactFieldKey(nextProfileData, fieldSchemas);
  const currentFirstContactDate = readContactProfileFirstContactDate(nextProfileData, fieldSchemas);
  if (
    normalizedFirstContactDate &&
    writableFirstContactFieldKey &&
    canWriteContactProfileField(writableFirstContactFieldKey, fieldSchemas) &&
    !currentFirstContactDate
  ) {
    nextProfileData[writableFirstContactFieldKey] = normalizedFirstContactDate;
    changed = true;
  }

  if (!changed) {
    return null;
  }

  return {
    profileData: nextProfileData
  } satisfies PatchContactProfileRequestV1;
}

function buildCreateContactProfilePayload(
  currentConversation: DesktopContactProfileObservedConversation | undefined,
  draftData: Record<string, string>,
  firstContactDate?: string,
  fieldSchemas?: ContactProfileFieldSchemaSetV1 | null
): CreateContactProfileRequestV1 | null {
  if (!currentConversation) {
    return null;
  }

  const targetUid = currentConversation.peerId.trim() || currentConversation.conversationId.trim();
  if (!targetUid) {
    return null;
  }

  const title = currentConversation.title.trim();
  const nextProfileData = sanitizeContactProfileDataForSchema(draftData, fieldSchemas);
  if (canWriteContactProfileField('name', fieldSchemas)) {
    nextProfileData.name = String(nextProfileData.name ?? title).trim() || title;
  }
  if (canWriteContactProfileField('peerId', fieldSchemas)) {
    nextProfileData.peerId = currentConversation.peerId.trim();
  }
  if (canWriteContactProfileField('conversationId', fieldSchemas)) {
    nextProfileData.conversationId = currentConversation.conversationId.trim();
  }
  if (canWriteContactProfileField('kind', fieldSchemas)) {
    nextProfileData.kind = currentConversation.kind;
  }
  const normalizedFirstContactDate = normalizeContactProfileDateOnly(firstContactDate);
  const firstContactFieldKey = resolveContactProfileFirstContactFieldKey(fieldSchemas);
  const writableFirstContactFieldKey =
    firstContactFieldKey || resolveExistingContactProfileFirstContactFieldKey(nextProfileData, fieldSchemas);
  const currentFirstContactDate = readContactProfileFirstContactDate(nextProfileData, fieldSchemas);
  if (
    normalizedFirstContactDate &&
    writableFirstContactFieldKey &&
    canWriteContactProfileField(writableFirstContactFieldKey, fieldSchemas) &&
    !currentFirstContactDate
  ) {
    nextProfileData[writableFirstContactFieldKey] = normalizedFirstContactDate;
  }

  return {
    targetUid,
    displayName: String(nextProfileData.name ?? '').trim() || targetUid,
    avatarUrl: normalizePersistableObservedAvatarUrl(currentConversation.avatarUrl),
    profileData: nextProfileData
  };
}

function buildContactProfileUpdatePayloadIfChanged(
  detail: ContactProfileDetailV1,
  draftData: Record<string, string>,
  firstContactDate?: string,
  fieldSchemas?: ContactProfileFieldSchemaSetV1 | null
): PatchContactProfileRequestV1 | null {
  const nextProfileData = sanitizeContactProfileDataForSchema(detail.profileData, fieldSchemas);
  for (const [fieldKey, value] of Object.entries(draftData)) {
    const normalizedFieldKey = formatProfileValue(fieldKey);
    if (!normalizedFieldKey || !canWriteContactProfileField(normalizedFieldKey, fieldSchemas)) {
      continue;
    }
    nextProfileData[normalizedFieldKey] = value;
  }
  const normalizedFirstContactDate = normalizeContactProfileDateOnly(firstContactDate);
  const firstContactFieldKey = resolveContactProfileFirstContactFieldKey(fieldSchemas);
  const writableFirstContactFieldKey =
    firstContactFieldKey || resolveExistingContactProfileFirstContactFieldKey(nextProfileData, fieldSchemas);
  const currentFirstContactDate = readContactProfileFirstContactDate(nextProfileData, fieldSchemas);
  if (
    normalizedFirstContactDate &&
    writableFirstContactFieldKey &&
    canWriteContactProfileField(writableFirstContactFieldKey, fieldSchemas) &&
    !currentFirstContactDate
  ) {
    nextProfileData[writableFirstContactFieldKey] = normalizedFirstContactDate;
  }

  const didChange =
    stableSerialize(nextProfileData) !== stableSerialize(sanitizeContactProfileDataForSchema(detail.profileData, fieldSchemas));
  if (!didChange) {
    return null;
  }

  return {
    profileData: nextProfileData
  };
}

function didContactProfileListItemsChange(left: ContactProfileListItemV1[], right: ContactProfileListItemV1[]) {
  if (left.length !== right.length) {
    return true;
  }

  for (let index = 0; index < left.length; index += 1) {
    if (stableSerialize(left[index]) !== stableSerialize(right[index])) {
      return true;
    }
  }

  return false;
}

function replaceContactProfileListItem(
  items: ContactProfileListItemV1[],
  nextItem: ContactProfileListItemV1
): { items: ContactProfileListItemV1[]; found: boolean } {
  let found = false;
  let changed = false;
  const nextItems = items.map((item) => {
    if (item.id !== nextItem.id) {
      return item;
    }
    found = true;
    const merged = {
      ...item,
      ...nextItem
    };
    if (stableSerialize(item) !== stableSerialize(merged)) {
      changed = true;
    }
    return merged;
  });
  return {
    items: changed ? nextItems : items,
    found
  };
}

function buildObservedConversationSignature(conversation: DesktopContactProfileObservedConversation | null | undefined) {
  if (!conversation) {
    return '';
  }

  return [
    conversation.peerId.trim(),
    conversation.conversationId.trim(),
    conversation.title.trim(),
    conversation.firstVisibleMessageDate?.trim() ?? ''
  ].join('|');
}

interface RuntimeMessageObservationSummary {
  total: number;
  incomingCount: number;
  outgoingCount: number;
  duplicateCount: number;
  lastConversationId?: string;
  lastMessageId?: string;
  lastDirection?: 'incoming' | 'outgoing';
  lastTextCharCount?: number;
  lastObservedAt?: string;
  lastSourceSignals?: string[];
  lastConfidence?: number;
}

interface RuntimeSignalSummary {
  authState?: string;
  conversationId?: string;
  chatId?: string;
  conversationTitle?: string;
  inputSelector?: string;
  inputKind?: string;
  lastSignalType?: string;
  lastOccurredAt?: string;
  pageRuntimeArtifact?: boolean;
}

interface RuntimeOutgoingSendElementSummary {
  selector?: string;
  textLength?: number;
}

interface RuntimeOutgoingSendSummary {
  status: string;
  bindCount: number;
  prepareCount: number;
  blockedCount: number;
  failedCount: number;
  replayCount: number;
  echoMatchedCount: number;
  pendingEchoCount: number;
  preparing?: boolean;
  replayInProgress?: boolean;
  input?: RuntimeOutgoingSendElementSummary | null;
  sendButton?: RuntimeOutgoingSendElementSummary | null;
  lastUpdatedAt?: string;
  lastReason?: string;
  lastPrepareAllowed?: boolean;
  lastPrepareMode?: string;
  lastPrepareReasonCode?: string;
  lastTrigger?: string;
  lastTranslationId?: string;
  lastNativeReplaySuccess?: boolean;
  lastEchoMatchedAt?: string;
  lastEchoMessageId?: string;
}

interface RuntimeValidationSummary {
  status: string;
  retryCount: number;
  lastCheckedAt?: string;
  lastScheduledAt?: string;
  lastInstalledAt?: string;
  lastRetryAt?: string;
  lastError?: string;
  lastUrl?: string;
  lastManualProbeAt?: string;
  lastManualProbeStatus?: string;
  lastManualProbeRuntimeInstalled?: boolean;
  lastManualProbeOutgoingSendInstalled?: boolean;
  lastManualReinjectAt?: string;
  lastManualReinjectStatus?: string;
}

function readRuntimeMessageObservationNumber(source: Record<string, unknown>, key: string) {
  const value = source[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function readRuntimeMessageObservationString(source: Record<string, unknown>, key: string) {
  const value = source[key];
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function normalizeRuntimeMessageObservation(input: unknown): RuntimeMessageObservationSummary | null {
  if (!input || typeof input !== 'object') {
    return null;
  }

  const source = input as Record<string, unknown>;
  const total = readRuntimeMessageObservationNumber(source, 'total') ?? 0;
  const incomingCount = readRuntimeMessageObservationNumber(source, 'incomingCount') ?? 0;
  const outgoingCount = readRuntimeMessageObservationNumber(source, 'outgoingCount') ?? 0;
  const duplicateCount = readRuntimeMessageObservationNumber(source, 'duplicateCount') ?? 0;
  const lastDirection = readRuntimeMessageObservationString(source, 'lastDirection');
  const lastSourceSignals = Array.isArray(source.lastSourceSignals)
    ? source.lastSourceSignals.filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
    : undefined;

  return {
    total,
    incomingCount,
    outgoingCount,
    duplicateCount,
    lastConversationId: readRuntimeMessageObservationString(source, 'lastConversationId'),
    lastMessageId: readRuntimeMessageObservationString(source, 'lastMessageId'),
    lastDirection: lastDirection === 'incoming' || lastDirection === 'outgoing' ? lastDirection : undefined,
    lastTextCharCount: readRuntimeMessageObservationNumber(source, 'lastTextCharCount'),
    lastObservedAt: readRuntimeMessageObservationString(source, 'lastObservedAt'),
    lastSourceSignals,
    lastConfidence: readRuntimeMessageObservationNumber(source, 'lastConfidence')
  };
}

function readRuntimeSignalBoolean(source: Record<string, unknown>, key: string) {
  const value = source[key];
  return typeof value === 'boolean' ? value : undefined;
}

function normalizeRuntimeSignalSummary(input: unknown): RuntimeSignalSummary | null {
  if (!input || typeof input !== 'object') {
    return null;
  }

  const source = input as Record<string, unknown>;
  const summary: RuntimeSignalSummary = {
    authState: readRuntimeMessageObservationString(source, 'authState'),
    conversationId: readRuntimeMessageObservationString(source, 'conversationId'),
    chatId: readRuntimeMessageObservationString(source, 'chatId'),
    conversationTitle: readRuntimeMessageObservationString(source, 'conversationTitle'),
    inputSelector: readRuntimeMessageObservationString(source, 'inputSelector'),
    inputKind: readRuntimeMessageObservationString(source, 'inputKind'),
    lastSignalType: readRuntimeMessageObservationString(source, 'lastSignalType'),
    lastOccurredAt: readRuntimeMessageObservationString(source, 'lastOccurredAt'),
    pageRuntimeArtifact: readRuntimeSignalBoolean(source, 'pageRuntimeArtifact')
  };

  return Object.values(summary).some((value) => value !== undefined) ? summary : null;
}

function normalizeRuntimeOutgoingSendElementSummary(input: unknown): RuntimeOutgoingSendElementSummary | null {
  if (!input || typeof input !== 'object') {
    return null;
  }
  const source = input as Record<string, unknown>;
  const summary: RuntimeOutgoingSendElementSummary = {
    selector: readRuntimeMessageObservationString(source, 'selector'),
    textLength: readRuntimeMessageObservationNumber(source, 'textLength')
  };
  return Object.values(summary).some((value) => value !== undefined) ? summary : null;
}

function normalizeRuntimeOutgoingSendSummary(input: unknown): RuntimeOutgoingSendSummary | null {
  if (!input || typeof input !== 'object') {
    return null;
  }

  const source = input as Record<string, unknown>;
  const status = readRuntimeMessageObservationString(source, 'status');
  if (!status) {
    return null;
  }

  return {
    status,
    bindCount: readRuntimeMessageObservationNumber(source, 'bindCount') ?? 0,
    prepareCount: readRuntimeMessageObservationNumber(source, 'prepareCount') ?? 0,
    blockedCount: readRuntimeMessageObservationNumber(source, 'blockedCount') ?? 0,
    failedCount: readRuntimeMessageObservationNumber(source, 'failedCount') ?? 0,
    replayCount: readRuntimeMessageObservationNumber(source, 'replayCount') ?? 0,
    echoMatchedCount: readRuntimeMessageObservationNumber(source, 'echoMatchedCount') ?? 0,
    pendingEchoCount: readRuntimeMessageObservationNumber(source, 'pendingEchoCount') ?? 0,
    preparing: readRuntimeSignalBoolean(source, 'preparing'),
    replayInProgress: readRuntimeSignalBoolean(source, 'replayInProgress'),
    input: normalizeRuntimeOutgoingSendElementSummary(source.input),
    sendButton: normalizeRuntimeOutgoingSendElementSummary(source.sendButton),
    lastUpdatedAt: readRuntimeMessageObservationString(source, 'lastUpdatedAt'),
    lastReason: readRuntimeMessageObservationString(source, 'lastReason'),
    lastPrepareAllowed:
      typeof source.lastPrepareAllowed === 'boolean' ? source.lastPrepareAllowed : undefined,
    lastPrepareMode: readRuntimeMessageObservationString(source, 'lastPrepareMode'),
    lastPrepareReasonCode: readRuntimeMessageObservationString(source, 'lastPrepareReasonCode'),
    lastTrigger: readRuntimeMessageObservationString(source, 'lastTrigger'),
    lastTranslationId: readRuntimeMessageObservationString(source, 'lastTranslationId'),
    lastNativeReplaySuccess:
      typeof source.lastNativeReplaySuccess === 'boolean' ? source.lastNativeReplaySuccess : undefined,
    lastEchoMatchedAt: readRuntimeMessageObservationString(source, 'lastEchoMatchedAt'),
    lastEchoMessageId: readRuntimeMessageObservationString(source, 'lastEchoMessageId')
  };
}

function normalizeRuntimeValidationSummary(input: unknown): RuntimeValidationSummary | null {
  if (!input || typeof input !== 'object') {
    return null;
  }

  const source = input as Record<string, unknown>;
  const status = readRuntimeMessageObservationString(source, 'status');
  const retryCount = readRuntimeMessageObservationNumber(source, 'retryCount') ?? 0;

  if (!status && retryCount <= 0) {
    return null;
  }

  return {
    status: status ?? 'idle',
    retryCount,
    lastCheckedAt: readRuntimeMessageObservationString(source, 'lastCheckedAt'),
    lastScheduledAt: readRuntimeMessageObservationString(source, 'lastScheduledAt'),
    lastInstalledAt: readRuntimeMessageObservationString(source, 'lastInstalledAt'),
    lastRetryAt: readRuntimeMessageObservationString(source, 'lastRetryAt'),
    lastError: readRuntimeMessageObservationString(source, 'lastError'),
    lastUrl: readRuntimeMessageObservationString(source, 'lastUrl'),
    lastManualProbeAt: readRuntimeMessageObservationString(source, 'lastManualProbeAt'),
    lastManualProbeStatus: readRuntimeMessageObservationString(source, 'lastManualProbeStatus'),
    lastManualProbeRuntimeInstalled: readRuntimeSignalBoolean(source, 'lastManualProbeRuntimeInstalled'),
    lastManualProbeOutgoingSendInstalled: readRuntimeSignalBoolean(
      source,
      'lastManualProbeOutgoingSendInstalled'
    ),
    lastManualReinjectAt: readRuntimeMessageObservationString(source, 'lastManualReinjectAt'),
    lastManualReinjectStatus: readRuntimeMessageObservationString(source, 'lastManualReinjectStatus')
  };
}

function resolveRuntimeValidationStatusLabel(status: string, locale: Locale) {
  switch (status) {
    case 'idle':
      return isChineseDesktopUiLocale(locale) ? '空闲' : 'Idle';
    case 'scheduled':
      return isChineseDesktopUiLocale(locale) ? '已排队' : 'Scheduled';
    case 'installed':
      return isChineseDesktopUiLocale(locale) ? '已安装' : 'Installed';
    case 'retrying':
      return isChineseDesktopUiLocale(locale) ? '重试中' : 'Retrying';
    case 'exhausted':
      return isChineseDesktopUiLocale(locale) ? '重试耗尽' : 'Exhausted';
    case 'probe_failed':
      return isChineseDesktopUiLocale(locale) ? '探针失败' : 'Probe failed';
    case 'injection_failed':
      return isChineseDesktopUiLocale(locale) ? '注入失败' : 'Injection failed';
    default:
      return status;
  }
}

function resolveRuntimeValidationActionLabel(status: string, locale: Locale) {
  switch (status) {
    case 'ok':
      return isChineseDesktopUiLocale(locale) ? '成功' : 'OK';
    case 'failed':
      return isChineseDesktopUiLocale(locale) ? '失败' : 'Failed';
    case 'unavailable':
      return isChineseDesktopUiLocale(locale) ? '不可用' : 'Unavailable';
    default:
      return status;
  }
}

interface ConversationArchiveDebugReadbackRequest {
  platform: string;
  accountId: string;
  conversationId: string;
}

type ConversationArchiveDebugReadbackState =
  | {
      status: 'idle';
      key: null;
    }
  | {
      status: 'loading';
      key: string;
      requestedAt: string;
    }
  | {
      status: 'ready';
      key: string;
      checkedAt: string;
      snapshot: DesktopConversationArchiveSnapshot;
      openResult: ConversationArchiveOpenConversationResultV1;
      contextResult: ConversationArchiveQueryConversationContextResultV1;
    }
  | {
      status: 'failed';
      key: string;
      checkedAt: string;
      error: string;
    };

type RuntimeProbeActionState =
  | {
      status: 'idle';
      key: null;
    }
  | {
      status: 'running';
      key: string;
      requestedAt: string;
    }
  | {
      status: 'ready';
      key: string;
      checkedAt: string;
      message: string;
    }
  | {
      status: 'failed';
      key: string;
      checkedAt: string;
      error: string;
    };

type RuntimeReinjectActionState =
  | {
      status: 'idle';
      key: null;
    }
  | {
      status: 'running';
      key: string;
      requestedAt: string;
    }
  | {
      status: 'ready';
      key: string;
      checkedAt: string;
      message: string;
    }
  | {
      status: 'failed';
      key: string;
      checkedAt: string;
      error: string;
    };

function buildConversationArchiveReadbackKey(input: {
  platform?: string | null;
  accountId?: string | null;
  conversationId?: string | null;
}) {
  const platform = input.platform?.trim();
  const accountId = input.accountId?.trim();
  const conversationId = input.conversationId?.trim();
  if (!platform || !accountId || !conversationId) {
    return null;
  }
  return `${platform}:${accountId}:${conversationId}`;
}

function buildRuntimeProbeKey(input: {
  platform?: string | null;
  instanceId?: string | null;
}) {
  const platform = input.platform?.trim();
  const instanceId = input.instanceId?.trim();
  if (!platform || !instanceId) {
    return null;
  }
  return `${platform}:${instanceId}`;
}

function resolveConsumptionModeCodeFromSnapshot(consumeMode?: number | null): Kt4ConsumptionModeCodeV1 | null {
  switch (consumeMode) {
    case 1:
      return 'day';
    case 2:
      return 'character';
    case 3:
      return 'port';
    default:
      return null;
  }
}

function formatConsumptionModeLabel(mode: Kt4ConsumptionModeCodeV1 | null | undefined, locale: Locale) {
  switch (mode) {
    case 'day':
      return isChineseDesktopUiLocale(locale) ? '按天' : 'By day';
    case 'character':
      return isChineseDesktopUiLocale(locale) ? '按字符' : 'By characters';
    case 'port':
      return isChineseDesktopUiLocale(locale) ? '按端口' : 'By ports';
    default:
      return '-';
  }
}

function formatConsumptionModeLockedReason(reason: string | undefined, locale: Locale) {
  switch (reason) {
    case 'locked_by_institution':
      return isChineseDesktopUiLocale(locale) ? '机构已锁定消费模式' : 'Locked by institution';
    case 'single_mode_only':
      return isChineseDesktopUiLocale(locale) ? '当前机构只开放了 1 种消费模式' : 'Single mode only';
    default:
      return isChineseDesktopUiLocale(locale) ? '当前不可切换' : 'Switching unavailable';
  }
}

function formatQuotaStatusBarAmount(value: number | undefined) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '-';
  }
  return new Intl.NumberFormat('zh-CN').format(Math.max(0, Math.floor(value)));
}

function formatSystemBytes(value: number | null | undefined, locale: Locale) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return '-';
  }

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let amount = value;
  let unitIndex = 0;
  while (amount >= 1024 && unitIndex < units.length - 1) {
    amount /= 1024;
    unitIndex += 1;
  }

  return `${new Intl.NumberFormat(isChineseDesktopUiLocale(locale) ? 'zh-CN' : 'en-US', {
    maximumFractionDigits: amount >= 10 || unitIndex === 0 ? 0 : 1
  }).format(amount)} ${units[unitIndex]}`;
}

function formatPlatformLabel(system: DesktopSystemInfoV1 | null | undefined, locale: Locale) {
  if (!system) {
    return '-';
  }

  const platformLabel =
    system.platform === 'win32'
      ? 'Windows'
      : system.platform === 'darwin'
        ? 'macOS'
        : system.platform === 'linux'
          ? 'Linux'
          : system.osType || system.platform;
  const release = system.osRelease ? ` ${system.osRelease}` : '';
  const arch = system.arch ? ` (${system.arch})` : '';
  return `${platformLabel}${release}${arch}`.trim() || (isChineseDesktopUiLocale(locale) ? '未知系统' : 'Unknown OS');
}

function formatCpuLabel(system: DesktopSystemInfoV1 | null | undefined, locale: Locale) {
  if (!system) {
    return '-';
  }

  const model = system.cpuModel?.trim() || (isChineseDesktopUiLocale(locale) ? '未知 CPU' : 'Unknown CPU');
  const cores =
    typeof system.cpuLogicalCores === 'number' && system.cpuLogicalCores > 0
      ? isChineseDesktopUiLocale(locale)
        ? `${system.cpuLogicalCores} 核`
        : `${system.cpuLogicalCores} cores`
      : '-';
  return `${model} · ${cores}`;
}

function formatNetworkTypeLabel(type: DesktopSystemInfoV1['networkType'] | undefined, locale: Locale) {
  switch (type) {
    case 'wifi':
      return isChineseDesktopUiLocale(locale) ? '无线网络' : 'Wi-Fi';
    case 'ethernet':
      return isChineseDesktopUiLocale(locale) ? '有线网络' : 'Ethernet';
    case 'cellular':
      return isChineseDesktopUiLocale(locale) ? '蜂窝网络' : 'Cellular';
    case 'vpn':
      return 'VPN';
    case 'loopback':
      return isChineseDesktopUiLocale(locale) ? '本机回环' : 'Loopback';
    case 'offline':
      return isChineseDesktopUiLocale(locale) ? '离线' : 'Offline';
    case 'unknown':
      return isChineseDesktopUiLocale(locale) ? '未知网络' : 'Unknown';
    default:
      return '-';
  }
}

function formatNetworkSummary(system: DesktopSystemInfoV1 | null | undefined, locale: Locale) {
  if (!system) {
    return '-';
  }

  const typeLabel = formatNetworkTypeLabel(system.networkType, locale);
  if (system.networkType !== 'unknown') {
    return typeLabel;
  }

  const interfaceText = system.networkInterfaceNames.slice(0, 2).join(', ');
  return interfaceText ? `${typeLabel} · ${interfaceText}` : typeLabel;
}

function formatDiskSummary(system: DesktopSystemInfoV1 | null | undefined, locale: Locale) {
  if (!system) {
    return '-';
  }
  if (system.disk.error) {
    return isChineseDesktopUiLocale(locale) ? '暂不可用' : 'Unavailable';
  }

  const free = formatSystemBytes(system.disk.freeBytes, locale);
  const total = formatSystemBytes(system.disk.totalBytes, locale);
  return isChineseDesktopUiLocale(locale) ? `${free} 可用 / ${total}` : `${free} available / ${total}`;
}

function formatMemorySummary(system: DesktopSystemInfoV1 | null | undefined, locale: Locale) {
  if (!system) {
    return '-';
  }

  const free = formatSystemBytes(system.freeMemoryBytes, locale);
  const total = formatSystemBytes(system.totalMemoryBytes, locale);
  return isChineseDesktopUiLocale(locale) ? `${free} 可用 / ${total}` : `${free} available / ${total}`;
}

function formatProcessMemorySummary(system: DesktopSystemInfoV1 | null | undefined, locale: Locale) {
  if (!system) {
    return '-';
  }

  const value = system.processMemory.appWorkingSetBytes ?? system.processMemory.rssBytes;
  return formatSystemBytes(value, locale);
}

function formatAuthStatusLabel(status: string | null | undefined, locale: Locale) {
  switch (status) {
    case 'authenticated':
      return isChineseDesktopUiLocale(locale) ? '已登录' : 'Signed in';
    case 'anonymous':
    case 'unauthenticated':
    case 'signed_out':
      return isChineseDesktopUiLocale(locale) ? '未登录' : 'Signed out';
    case 'expired':
      return isChineseDesktopUiLocale(locale) ? '已失效' : 'Expired';
    case 'failed':
    case 'error':
      return isChineseDesktopUiLocale(locale) ? '登录失败' : 'Sign-in failed';
    default:
      return status || '-';
  }
}

function formatAuthLastLoginAt(value: string | null | undefined, locale: Locale) {
  if (!value) {
    return '-';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString(isChineseDesktopUiLocale(locale) ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
}

function resolveQuotaStatusBarUnit(resourceType: DesktopResourceStatusBarSnapshotV1['displayResourceType'], locale: Locale) {
  switch (resourceType) {
    case 'port':
      return isChineseDesktopUiLocale(locale) ? '个端口' : 'ports';
    case 'day':
      return isChineseDesktopUiLocale(locale) ? '天' : 'days';
    case 'character':
    default:
      return isChineseDesktopUiLocale(locale) ? '字符' : 'characters';
  }
}

function resolveQuotaPrimaryLabel(
  resourceType: DesktopResourceStatusBarSnapshotV1['displayResourceType'] | Kt4ConsumptionModeCodeV1 | null | undefined,
  locale: Locale
) {
  switch (resourceType) {
    case 'port':
      return isChineseDesktopUiLocale(locale) ? '剩余端口' : 'Remaining Ports';
    case 'day':
      return isChineseDesktopUiLocale(locale) ? '可用天数' : 'Available Days';
    case 'character':
      return isChineseDesktopUiLocale(locale) ? '可用字符' : 'Available Characters';
    default:
      return isChineseDesktopUiLocale(locale) ? '可用额度' : 'Available Quota';
  }
}

type EntitlementSnapshotForQuotaDisplay = NonNullable<RuntimeSummary['entitlement']>['snapshot'];

function parseQuotaDisplayNumber(value: string | number | null | undefined) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value !== 'string') {
    return null;
  }
  const normalized = value.trim();
  if (!normalized) {
    return null;
  }
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function resolveQuotaDisplayAmountForMode(
  statusBarSnapshot: DesktopResourceStatusBarSnapshotV1 | null | undefined,
  entitlementSnapshot: EntitlementSnapshotForQuotaDisplay | null | undefined,
  effectiveMode: Kt4ConsumptionModeCodeV1 | null | undefined
) {
  const mode = effectiveMode ?? statusBarSnapshot?.displayResourceType ?? null;
  if (!mode) {
    return null;
  }

  if (mode === 'day') {
    const dayAmount = parseQuotaDisplayNumber(entitlementSnapshot?.quotaDay);
    if (dayAmount !== null) {
      return { amount: dayAmount, resourceType: mode };
    }
  }

  if (mode === 'port') {
    const portAmount = parseQuotaDisplayNumber(entitlementSnapshot?.portCount);
    if (portAmount !== null) {
      return { amount: portAmount, resourceType: mode };
    }
  }

  if (mode === 'character') {
    const characterAmount = statusBarSnapshot?.displayResourceType === 'character'
      ? parseQuotaDisplayNumber(statusBarSnapshot.displayAmount)
      : null;
    if (characterAmount !== null) {
      return { amount: characterAmount, resourceType: mode };
    }
    const fallbackCharacterAmount = parseQuotaDisplayNumber(entitlementSnapshot?.quotaChar);
    if (fallbackCharacterAmount !== null) {
      return { amount: fallbackCharacterAmount, resourceType: mode };
    }
  }

  if (statusBarSnapshot?.displayResourceType === mode) {
    const statusBarAmount = parseQuotaDisplayNumber(statusBarSnapshot.displayAmount);
    if (statusBarAmount !== null) {
      return { amount: statusBarAmount, resourceType: mode };
    }
  }

  return null;
}

function isQuotaStatusBarUnavailable(snapshot: DesktopResourceStatusBarSnapshotV1 | null | undefined) {
  return (
    !snapshot ||
    snapshot.status === 'degraded' ||
    snapshot.status === 'unavailable' ||
    snapshot.status === 'insufficient' ||
    snapshot.status === 'expired' ||
    snapshot.status === 'blocked'
  );
}

function resolveQuotaStatusBarTextForConsumptionMode(
  statusBarSnapshot: DesktopResourceStatusBarSnapshotV1 | null | undefined,
  entitlementSnapshot: EntitlementSnapshotForQuotaDisplay | null | undefined,
  effectiveMode: Kt4ConsumptionModeCodeV1 | null | undefined,
  locale: Locale
) {
  const resolved = resolveQuotaDisplayAmountForMode(statusBarSnapshot, entitlementSnapshot, effectiveMode);
  const statusBlocksCurrentDisplay =
    isQuotaStatusBarUnavailable(statusBarSnapshot) &&
    (!effectiveMode || statusBarSnapshot?.displayResourceType === resolved?.resourceType);
  if (!resolved || statusBlocksCurrentDisplay) {
    return resolveQuotaStatusBarText(statusBarSnapshot, locale);
  }

  const amount = formatQuotaStatusBarAmount(resolved.amount);
  const unit = resolveQuotaStatusBarUnit(resolved.resourceType, locale);
  if (resolved.resourceType === 'port') {
    return isChineseDesktopUiLocale(locale) ? `可用 ${amount} ${unit}` : `${amount} ${unit} available`;
  }
  return isChineseDesktopUiLocale(locale) ? `${amount} ${unit}` : `${amount} ${unit}`;
}

function resolveQuotaStatusBarText(snapshot: DesktopResourceStatusBarSnapshotV1 | null | undefined, locale: Locale) {
  if (!snapshot) {
    return isChineseDesktopUiLocale(locale) ? '配额状态暂不可用' : 'Quota unavailable';
  }
  if (snapshot.status === 'degraded' || snapshot.status === 'unavailable') {
    return isChineseDesktopUiLocale(locale) ? '配额状态暂不可用' : 'Quota unavailable';
  }
  if (snapshot.status === 'insufficient') {
    return isChineseDesktopUiLocale(locale) ? '额度不足' : 'Insufficient quota';
  }
  if (snapshot.status === 'expired') {
    return isChineseDesktopUiLocale(locale) ? '额度已过期' : 'Quota expired';
  }
  if (snapshot.status === 'blocked') {
    return isChineseDesktopUiLocale(locale) ? '额度已阻断' : 'Quota blocked';
  }
  const amount = formatQuotaStatusBarAmount(snapshot.displayAmount);
  const unit = resolveQuotaStatusBarUnit(snapshot.displayResourceType, locale);
  if (snapshot.displayResourceType === 'port') {
    return isChineseDesktopUiLocale(locale) ? `可用 ${amount} ${unit}` : `${amount} ${unit} available`;
  }
  return isChineseDesktopUiLocale(locale) ? `${amount} ${unit}` : `${amount} ${unit}`;
}

function resolveQuotaOwnershipDisplayLabel(
  snapshot: DesktopResourceStatusBarSnapshotV1 | null | undefined,
  locale: Locale
) {
  if (snapshot?.quotaOwnershipMode === 'allocated' || snapshot?.displayScope === 'member' || snapshot?.displayScope === 'member_allocated') {
    return isChineseDesktopUiLocale(locale) ? '个人可用额度' : 'Personal available quota';
  }
  if (snapshot?.quotaOwnershipMode === 'shared' || snapshot?.displayScope === 'institution' || snapshot?.displayScope === 'institution_shared') {
    return isChineseDesktopUiLocale(locale) ? '机构共享额度' : 'Institution shared quota';
  }
  if (snapshot?.quotaSourceMode === 'personal') {
    return isChineseDesktopUiLocale(locale) ? '个人可用额度' : 'Personal available quota';
  }
  return isChineseDesktopUiLocale(locale) ? '机构共享额度' : 'Institution shared quota';
}

function renderQuotaAmountValue(
  snapshot: DesktopResourceStatusBarSnapshotV1 | null | undefined,
  locale: Locale,
  fallbackText: string
) {
  if (
    !snapshot ||
    snapshot.status === 'degraded' ||
    snapshot.status === 'unavailable' ||
    snapshot.status === 'insufficient' ||
    snapshot.status === 'expired' ||
    snapshot.status === 'blocked'
  ) {
    return fallbackText;
  }

  const amount = formatQuotaStatusBarAmount(snapshot.displayAmount);
  const unit = resolveQuotaStatusBarUnit(snapshot.displayResourceType, locale);
  const suffix = locale === 'en-US' && snapshot.displayResourceType === 'port' ? 'available' : '';

  return (
    <span className="quota-amount-text">
      <span className="quota-amount-text__number">{amount}</span>
      <span className="quota-amount-text__unit">{unit}</span>
      {suffix ? <span className="quota-amount-text__suffix">{suffix}</span> : null}
    </span>
  );
}

function renderQuotaAmountValueForConsumptionMode(
  statusBarSnapshot: DesktopResourceStatusBarSnapshotV1 | null | undefined,
  entitlementSnapshot: EntitlementSnapshotForQuotaDisplay | null | undefined,
  effectiveMode: Kt4ConsumptionModeCodeV1 | null | undefined,
  locale: Locale,
  fallbackText: string
) {
  const resolved = resolveQuotaDisplayAmountForMode(statusBarSnapshot, entitlementSnapshot, effectiveMode);
  if (!resolved) {
    if (isQuotaStatusBarUnavailable(statusBarSnapshot)) {
      return fallbackText;
    }
    return renderQuotaAmountValue(statusBarSnapshot, locale, fallbackText);
  }

  const statusBlocksCurrentDisplay =
    isQuotaStatusBarUnavailable(statusBarSnapshot) &&
    (!effectiveMode || statusBarSnapshot?.displayResourceType === resolved.resourceType);
  if (statusBlocksCurrentDisplay) {
    return fallbackText;
  }

  const amount = formatQuotaStatusBarAmount(resolved.amount);
  const unit = resolveQuotaStatusBarUnit(resolved.resourceType, locale);
  const suffix = locale === 'en-US' && resolved.resourceType === 'port' ? 'available' : '';

  return (
    <span className="quota-amount-text">
      <span className="quota-amount-text__number">{amount}</span>
      <span className="quota-amount-text__unit">{unit}</span>
      {suffix ? <span className="quota-amount-text__suffix">{suffix}</span> : null}
    </span>
  );
}

function resolveQuotaStatusBarTone(snapshot: DesktopResourceStatusBarSnapshotV1 | null | undefined) {
  if (!snapshot || snapshot.stale || snapshot.status === 'degraded' || snapshot.status === 'unavailable') {
    return 'degraded';
  }
  if (snapshot.status === 'insufficient' || snapshot.status === 'expired' || snapshot.status === 'blocked') {
    return 'blocked';
  }
  if (snapshot.quotaOwnershipMode === 'allocated' || snapshot.displayScope === 'member' || snapshot.displayScope === 'member_allocated' || snapshot.quotaSourceMode === 'personal') {
    return 'personal';
  }
  return 'inherited';
}

function resolveQuotaStatusBarSourceLabel(snapshot: DesktopResourceStatusBarSnapshotV1 | null | undefined, locale: Locale) {
  return resolveQuotaOwnershipDisplayLabel(snapshot, locale);
}

function resolveQuotaStatusBarTooltip(
  snapshot: DesktopResourceStatusBarSnapshotV1 | null | undefined,
  locale: Locale,
  displayValue?: string
) {
  if (!snapshot) {
    return isChineseDesktopUiLocale(locale) ? '配额状态暂不可用' : 'Quota status is unavailable';
  }
  const source = resolveQuotaStatusBarSourceLabel(snapshot, locale);
  const value = displayValue ?? resolveQuotaStatusBarText(snapshot, locale);
  const updatedAt = snapshot.updatedAt ? new Date(snapshot.updatedAt).toLocaleTimeString(locale) : '-';
  const ownershipVersion = snapshot.quotaOwnershipVersion ? `v${snapshot.quotaOwnershipVersion}` : '';
  const parts =
    (isChineseDesktopUiLocale(locale)
      ? [`口径：${source}`, `余额：${value}`, ownershipVersion ? `策略版本：${ownershipVersion}` : '', `更新时间：${updatedAt}`]
      : [`Scope: ${source}`, `Balance: ${value}`, ownershipVersion ? `Policy version: ${ownershipVersion}` : '', `Updated: ${updatedAt}`]
    ).filter(Boolean);
  if (snapshot.message || snapshot.stale) {
    parts.push(
      isChineseDesktopUiLocale(locale)
        ? `状态：${snapshot.stale ? '状态可能已过期' : snapshot.message}`
        : `Status: ${snapshot.stale ? 'May be stale' : snapshot.message}`
    );
  }
  return parts.join('\n');
}

const CONTACT_PROFILE_CANDIDATE_ROW_HEIGHT = 68;
const CONTACT_PROFILE_CANDIDATE_OVERSCAN = 2;
const CONTACT_PROFILE_CANDIDATE_INITIAL_VISIBLE_COUNT = 6;
const CONTACTS_TOOL_PAGE_SIZE = 36;

function buildHomeWorkspaceToolTabId(tool: WorkbenchTool): HomeWorkspaceTabID {
  return `tool:${tool}`;
}

function formatNetworkGeoLabel(value: string | null | undefined, locale: Locale) {
  const normalized = `${value ?? ''}`.trim();
  if (!normalized) {
    return '';
  }

  const legacyCountryCode =
    normalized.match(/^(?:国家\/地区|country\/region|region)\s+([a-z]{2})$/i)?.[1] ??
    (normalized.match(/^[a-z]{2}$/i)?.[0] ?? '');
  if (legacyCountryCode) {
    const countryCode = legacyCountryCode.toUpperCase();
    try {
      return new Intl.DisplayNames([isChineseDesktopUiLocale(locale) ? 'zh-CN' : 'en-US'], { type: 'region' }).of(countryCode) ?? countryCode;
    } catch {
      return countryCode;
    }
  }

  if (normalized === '连接成功') {
    return '';
  }

  return normalized;
}

export function App() {
  const bridge = window.kt4Desktop;
  const windowBridge = window.kt4Window;
  const [auth, setAuth] = useState<DesktopAuthSnapshotV1 | null>(null);
  const [summary, setSummary] = useState<RuntimeSummary | null>(null);
  const [consumptionModePolicy, setConsumptionModePolicy] = useState<DesktopConsumptionModePolicyV1 | null>(null);
  const [consumptionModeActionState, setConsumptionModeActionState] = useState<'idle' | 'switching'>('idle');
  const [pendingConsumptionMode, setPendingConsumptionMode] = useState<Kt4ConsumptionModeCodeV1 | null>(null);
  const [quotaStatusBarRefreshState, setQuotaStatusBarRefreshState] = useState<'idle' | 'refreshing'>('idle');
  const [quotaStatusBarNextRefreshAt, setQuotaStatusBarNextRefreshAt] = useState<number | null>(null);
  const [quotaStatusBarCountdownSeconds, setQuotaStatusBarCountdownSeconds] = useState<number | null>(null);
  const [quotaStatusBarLastRefreshError, setQuotaStatusBarLastRefreshError] = useState<string | null>(null);
  const [restoredLocalPersistence, setRestoredLocalPersistence] = useState<DesktopLocalPersistenceSnapshotV1 | null>(null);
  const [diagnostics, setDiagnostics] = useState<DesktopLoginDiagnosticsV1 | null>(null);
  const [duplicateFanWorkspaceContext, setDuplicateFanWorkspaceContext] = useState<DuplicateFanWindowContextPayload | null>(null);
  const [directEgressProbe, setDirectEgressProbe] = useState<DesktopNetworkEgressProbeV1 | null>(null);
  const [directEgressProbeState, setDirectEgressProbeState] = useState<'idle' | 'probing'>('idle');
  const [networkEgressRefreshState, setNetworkEgressRefreshState] = useState<'idle' | 'refreshing'>('idle');
  const [appUpdateState, setAppUpdateState] = useState<DesktopAppUpdateStateV1 | null>(null);
  const [appUpdateCheckState, setAppUpdateCheckState] = useState<'idle' | 'checking'>('idle');
  const [windowState, setWindowState] = useState<DesktopWindowState | null>(null);
  const [pluginResolutionSnapshot, setPluginResolutionSnapshot] = useState<HostPluginResolutionSnapshot | null>(null);
  const authRenderSignatureRef = useRef('');
  const summaryRenderSignatureRef = useRef('');
  const pluginResolutionRenderSignatureRef = useRef('');
  const quotaStatusBarRefreshInFlightRef = useRef(false);

  const commitAuth = (nextAuth: DesktopAuthSnapshotV1 | null) => {
    const nextSignature = stableSerialize(nextAuth);
    if (authRenderSignatureRef.current === nextSignature) {
      return;
    }
    authRenderSignatureRef.current = nextSignature;
    setAuth(nextAuth);
  };

  const commitSummary = (nextSummary: RuntimeSummary | null) => {
    const nextSignature = buildRuntimeSummaryRenderSignature(nextSummary);
    if (summaryRenderSignatureRef.current === nextSignature) {
      return;
    }
    summaryRenderSignatureRef.current = nextSignature;
    setSummary(nextSummary);
  };

  const commitEntitlementSummary = (nextEntitlement: NonNullable<RuntimeSummary['entitlement']>) => {
    setSummary((current) => {
      if (!current) {
        return current;
      }
      const nextSummary = {
        ...current,
        entitlement: nextEntitlement
      };
      const nextSignature = buildRuntimeSummaryRenderSignature(nextSummary);
      if (summaryRenderSignatureRef.current === nextSignature) {
        return current;
      }
      summaryRenderSignatureRef.current = nextSignature;
      return nextSummary;
    });
  };

  const commitPluginResolutionSnapshot = (nextSnapshot: HostPluginResolutionSnapshot | null) => {
    const nextSignature = stableSerialize(nextSnapshot);
    if (pluginResolutionRenderSignatureRef.current === nextSignature) {
      return;
    }
    pluginResolutionRenderSignatureRef.current = nextSignature;
    setPluginResolutionSnapshot(nextSnapshot);
  };
  const [pluginDebugPluginId, setPluginDebugPluginId] = useState('');
  const [pluginDebugPlatform, setPluginDebugPlatform] = useState('');
  const [pluginDebugSessionId, setPluginDebugSessionId] = useState('');
  const [pluginDebugReason, setPluginDebugReason] = useState('');
  const [pluginCorrelationId, setPluginCorrelationId] = useState('');
  const [pluginActionState, setPluginActionState] = useState<'idle' | 'refreshing' | 'resolving' | 'creating' | 'attaching' | 'clearing'>('idle');
  const [pluginActionError, setPluginActionError] = useState<string | null>(null);
  const [pluginActionResult, setPluginActionResult] = useState<string | null>(null);
  const [conversationArchiveReadback, setConversationArchiveReadback] =
    useState<ConversationArchiveDebugReadbackState>({ status: 'idle', key: null });
  const [runtimeProbeState, setRuntimeProbeState] = useState<RuntimeProbeActionState>({
    status: 'idle',
    key: null
  });
  const [runtimeReinjectState, setRuntimeReinjectState] = useState<RuntimeReinjectActionState>({
    status: 'idle',
    key: null
  });
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [quickLoginKey, setQuickLoginKey] = useState<string | null>(null);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
  const [isLogoutSubmitting, setIsLogoutSubmitting] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [changePasswordCurrent, setChangePasswordCurrent] = useState('');
  const [changePasswordNext, setChangePasswordNext] = useState('');
  const [changePasswordConfirm, setChangePasswordConfirm] = useState('');
  const [changePasswordSubmitting, setChangePasswordSubmitting] = useState(false);
  const [changePasswordError, setChangePasswordError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [appMessage, setAppMessage] = useState<AppMessageState | null>(null);
  const [isNetworkLogOpen, setIsNetworkLogOpen] = useState(false);
  const [networkLogSnapshot, setNetworkLogSnapshot] = useState<NetworkLogSnapshotV1 | null>(null);
  const [networkLogFilter, setNetworkLogFilter] = useState<NetworkLogFilter>('host');
  const [networkLogSearch, setNetworkLogSearch] = useState('');
  const [selectedNetworkLogId, setSelectedNetworkLogId] = useState<string | null>(null);
  const [networkLogActiveTab, setNetworkLogActiveTab] = useState<NetworkLogDetailTab>('overview');
  const [networkLogRedactionEnabled, setNetworkLogRedactionEnabled] = useState(false);
  const [selectedSection, setSelectedSection] = useState<WorkspaceSection>('home');
  const [homeWorkspaceTabs, setHomeWorkspaceTabs] = useState<HomeWorkspaceTab[]>(() => HOME_WORKSPACE_BASE_TABS);
  const [activeHomeWorkspaceTabId, setActiveHomeWorkspaceTabId] = useState<HomeWorkspaceTabID>(
    HOME_WORKSPACE_DEFAULT_TAB_ID
  );
  const homeWorkspaceTabsListRef = useRef<HTMLDivElement | null>(null);
  const homeWorkspaceTabShellRefs = useRef<Partial<Record<HomeWorkspaceTabID, HTMLDivElement | null>>>({});
  const homeProxyPanelRef = useRef<HTMLDivElement | null>(null);
  const [homeProxyAddSignal, setHomeProxyAddSignal] = useState(0);
  const [homeProxyStrategySignal, setHomeProxyStrategySignal] = useState(0);
  const [homeWorkspaceTabIndicator, setHomeWorkspaceTabIndicator] = useState<{
    left: number;
    width: number;
    ready: boolean;
  }>({
    left: 0,
    width: 0,
    ready: false
  });
  const [selectedPlatformAsideTab, setSelectedPlatformAsideTab] = useState<PlatformAsideTab>('platformInfo');
  const [isPlatformAsideExpanded, setIsPlatformAsideExpanded] = useState(false);
  const [contactProfileAccount, setContactProfileAccount] = useState<ContactProfileAccountV1 | null>(null);
  const [contactProfileFieldSchemas, setContactProfileFieldSchemas] = useState<ContactProfileFieldSchemaSetV1 | null>(null);
  const [contactProfileFieldSchemaSavingFieldKey, setContactProfileFieldSchemaSavingFieldKey] = useState<string | null>(null);
  const [contactProfileFieldSchemaSaveError, setContactProfileFieldSchemaSaveError] = useState<string | null>(null);
  const [contactTagSchema, setContactTagSchema] = useState<ContactTagSchemaV1 | null>(null);
  const [contactTagSchemaLoading, setContactTagSchemaLoading] = useState(false);
  const [contactTagSchemaError, setContactTagSchemaError] = useState<string | null>(null);
  const [tagCenterDraftSchema, setTagCenterDraftSchema] = useState<ContactTagSchemaV1 | null>(null);
  const [tagCenterDraftDirty, setTagCenterDraftDirty] = useState(false);
  const [tagCenterSaving, setTagCenterSaving] = useState(false);
  const [tagCenterSaveError, setTagCenterSaveError] = useState<string | null>(null);
  const [tagCenterSaveResult, setTagCenterSaveResult] = useState<string | null>(null);
  const [tagCenterSelectedItemId, setTagCenterSelectedItemId] = useState<string | null>(null);
  const [tagCenterItemEditTab, setTagCenterItemEditTab] = useState<'basic' | 'options' | 'more'>('basic');
  const [isTagCenterItemModalOpen, setIsTagCenterItemModalOpen] = useState(false);
  const [isTagCenterGroupModalOpen, setIsTagCenterGroupModalOpen] = useState(false);
  const [tagCenterGroupDraft, setTagCenterGroupDraft] = useState({ label: '', key: '' });
  const [isTagCenterLivePreviewMounted, setIsTagCenterLivePreviewMounted] = useState(false);
  const [isTagCenterLivePreviewVisible, setIsTagCenterLivePreviewVisible] = useState(false);
  const [contactProfileTagValues, setContactProfileTagValues] = useState<ContactTagsResponseV1 | null>(null);
  const [contactProfileTagValuesContactId, setContactProfileTagValuesContactId] = useState<string | null>(null);
  const [contactProfileTagValuesLoading, setContactProfileTagValuesLoading] = useState(false);
  const [contactProfileTagValuesError, setContactProfileTagValuesError] = useState<string | null>(null);
  const [contactProfileSyncStatus, setContactProfileSyncStatus] = useState<ContactProfileSyncStatusV1 | null>(null);
  const [contactProfileDetail, setContactProfileDetail] = useState<ContactProfileDetailV1 | null>(null);
  const [contactProfileMatchedContact, setContactProfileMatchedContact] = useState<ContactProfileListItemV1 | null>(null);
  const [contactProfileFocusRequest, setContactProfileFocusRequest] = useState<DesktopContactProfileFocusRequest | null>(null);
  const [contactProfilePendingContextSwitch, setContactProfilePendingContextSwitch] = useState<PendingContactProfileContextSwitch | null>(null);
  const [contactProfileExternalRefreshNonce, setContactProfileExternalRefreshNonce] = useState(0);
  const [contactProfileCandidateItems, setContactProfileCandidateItems] = useState<ContactProfileListItemV1[]>([]);
  const [contactProfileLoading, setContactProfileLoading] = useState(false);
  const [contactProfileRefreshStatus, setContactProfileRefreshStatus] = useState<ContactProfileRefreshStatus>('idle');
  const [contactProfileError, setContactProfileError] = useState<string | null>(null);
  const [contactProfileDraftCore, setContactProfileDraftCore] = useState<Record<string, string>>({});
  const [contactProfileDraftTagsText, setContactProfileDraftTagsText] = useState('');
  const [contactProfileDraftTagValues, setContactProfileDraftTagValues] = useState<ContactTagDraftValues>({});
  const [contactProfileDraftTagValueColors, setContactProfileDraftTagValueColors] = useState<ContactTagDraftColors>({});
  const [contactProfileDraftDirty, setContactProfileDraftDirty] = useState(false);
  const [contactProfileSaving, setContactProfileSaving] = useState(false);
  const [contactProfileSaveError, setContactProfileSaveError] = useState<string | null>(null);
  const [contactProfileImporting, setContactProfileImporting] = useState(false);
  const [contactProfileImportError, setContactProfileImportError] = useState<string | null>(null);
  const [contactProfileCandidateViewport, setContactProfileCandidateViewport] = useState({
    start: 0,
    count: CONTACT_PROFILE_CANDIDATE_INITIAL_VISIBLE_COUNT
  });
  const [contactsToolInstanceId, setContactsToolInstanceId] = useState<string | null>(null);
  const [contactsToolKeywordInput, setContactsToolKeywordInput] = useState('');
  const [contactsToolKeyword, setContactsToolKeyword] = useState('');
  const [contactsToolPage, setContactsToolPage] = useState(1);
  const [contactsToolAccount, setContactsToolAccount] = useState<ContactProfileAccountV1 | null>(null);
  const [contactsToolList, setContactsToolList] = useState<ContactProfileListResponseV1 | null>(null);
  const [contactsToolSyncStatus, setContactsToolSyncStatus] = useState<ContactProfileSyncStatusV1 | null>(null);
  const [contactsToolSelectedContactId, setContactsToolSelectedContactId] = useState<string | null>(null);
  const [contactsToolDetail, setContactsToolDetail] = useState<ContactProfileDetailV1 | null>(null);
  const [contactsToolLoading, setContactsToolLoading] = useState(false);
  const [contactsToolError, setContactsToolError] = useState<string | null>(null);
  const [contactsToolDetailLoading, setContactsToolDetailLoading] = useState(false);
  const [contactsToolDetailError, setContactsToolDetailError] = useState<string | null>(null);
  const [contactsToolImporting, setContactsToolImporting] = useState(false);
  const [contactsToolImportError, setContactsToolImportError] = useState<string | null>(null);
  const [quickPhraseCapability, setQuickPhraseCapability] = useState<QuickPhraseCapabilitySnapshotV1 | null>(null);
  const [quickPhraseCapabilityError, setQuickPhraseCapabilityError] = useState<string | null>(null);
  const [contactsToolViewport, setContactsToolViewport] = useState({
    start: 0,
    count: CONTACT_PROFILE_CANDIDATE_INITIAL_VISIBLE_COUNT
  });
  const contactProfileLoadedKeyRef = useRef<string | null>(null);
  const contactProfileAutoImportRequestedRef = useRef<string | null>(null);
  const contactProfileAutoMergeSignatureRef = useRef<string | null>(null);
  const contactProfileDraftContactIdRef = useRef<string | null>(null);
  const contactProfileFieldSchemaSaveTimerRef = useRef<number | null>(null);
  const contactProfileFieldSchemaSaveRequestIdRef = useRef(0);
  const contactProfileCandidateListRef = useRef<HTMLDivElement | null>(null);
  const contactsToolAutoImportRequestedRef = useRef<string | null>(null);
  const contactsToolListRef = useRef<HTMLDivElement | null>(null);
  const contactProfileRefreshStatusTimerRef = useRef<number | null>(null);
  const contactProfileDraftDirtyRef = useRef(false);
  const contactProfileDetailRef = useRef<ContactProfileDetailV1 | null>(null);
  const [selectedPlatform, setSelectedPlatform] = useState<string>('telegram');
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  const [expandedPrimaryPlatformMap, setExpandedPrimaryPlatformMap] = useState<Record<string, boolean>>({});
  const [selectedUserSection, setSelectedUserSection] = useState<UserSection>('profile');
  const [selectedSettingsSection, setSelectedSettingsSection] = useState<SettingsSection>('general');
  const [selectedTeamSection, setSelectedTeamSection] = useState<TeamSection>('joined');
  const [teamOverview, setTeamOverview] = useState<DesktopTeamOverviewV1>(() => createEmptyTeamOverview());
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [teamMembers, setTeamMembers] = useState<DesktopTeamMemberV1[]>([]);
  const [teamLoading, setTeamLoading] = useState(false);
  const [teamMemberLoading, setTeamMemberLoading] = useState(false);
  const [teamError, setTeamError] = useState<string | null>(null);
  const [teamReadOnly, setTeamReadOnly] = useState(false);
  const [teamCreateName, setTeamCreateName] = useState('');
  const [teamMemberUsername, setTeamMemberUsername] = useState('');
  const [teamMemberDisplayName, setTeamMemberDisplayName] = useState('');
  const [teamMemberInitialPassword, setTeamMemberInitialPassword] = useState('');
  const [secondaryNavMode, setSecondaryNavMode] = useState<SecondaryNavMode>('fixed');
  const [secondaryNavWidth, setSecondaryNavWidth] = useState<number>(DEFAULT_SECONDARY_NAV_WIDTH);
  const [platformAsideWidth, setPlatformAsideWidth] = useState<number>(DEFAULT_PLATFORM_ASIDE_WIDTH);
  const [workspaceZoomFactor, setWorkspaceZoomFactor] = useState<number>(DEFAULT_WORKSPACE_ZOOM_FACTOR);
  const [floatingNav, setFloatingNav] = useState<FloatingSecondaryNavState | null>(null);
  const [platformHostBounds, setPlatformHostBounds] = useState<{ x: number; y: number; width: number; height: number }>({
    x: 0,
    y: 0,
    width: 0,
    height: 0
  });
  const [firstLoginAt, setFirstLoginAt] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [colorMode, setColorMode] = useState<'light' | 'dark'>(() => {
    const persisted = readLocalStorageWithLegacyFallback(COLOR_MODE_STORAGE_KEY);
    return persisted === 'light' ? 'light' : 'dark';
  });
  const floatingNavCloseTimerRef = useRef<number | null>(null);
  const appMessageTimerRef = useRef<number | null>(null);
  const secondaryNavResizeCleanupRef = useRef<(() => void) | null>(null);
  const platformAsideResizeCleanupRef = useRef<(() => void) | null>(null);
  const isResizingSecondaryNavRef = useRef(false);
  const isResizingPlatformAsideRef = useRef(false);
  const secondaryNavWidthRef = useRef(secondaryNavWidth);
  const platformAsideWidthRef = useRef(platformAsideWidth);
  const platformSelectionMemoryRef = useRef<Record<string, string | null>>({});
  const primaryNavPointerIntentRef = useRef<string | null>(null);
  const workspaceSelectionRestoredForUserRef = useRef<string | null>(null);
  const workspaceBrowserRestoreKickKeyRef = useRef<string | null>(null);
  const platformWebviewHostRef = useRef<HTMLDivElement | null>(null);
  const workspaceBrowserStateRequestIdRef = useRef(0);
  const tagCenterLivePreviewTimerRef = useRef<number | null>(null);
  const tagCenterSaveFeedbackTimerRef = useRef<number | null>(null);
  const [workspaceBrowserStateRefreshNonce, setWorkspaceBrowserStateRefreshNonce] = useState(0);
  const [locale, setLocale] = useState<Locale>(() => {
    if (typeof window === 'undefined') {
      return 'zh-CN';
    }
    const persisted = readLocalStorageWithLegacyFallback(LOCALE_STORAGE_KEY, LEGACY_LOCALE_STORAGE_KEY);
    return normalizeDesktopUiLocale(persisted) ?? resolveDesktopUiLocale(navigator.language, 'zh-CN');
  });
  const [announcementSnapshot, setAnnouncementSnapshot] = useState<ClientAnnouncementSnapshotV1 | null>(null);
  const [announcementModalItem, setAnnouncementModalItem] = useState<ClientAnnouncementV1 | null>(null);
  const [announcementModalSource, setAnnouncementModalSource] = useState<AnnouncementOpenSourceV1>('home_card');
  const announcementFirstModalKeyRef = useRef<string | null>(null);
  const announcementModalReadKeyRef = useRef<string | null>(null);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [supportActiveTab, setSupportActiveTab] = useState<'create' | 'tickets'>('create');
  const supportInitialDraftRef = useRef<SupportFeedbackDraftStorage | null>(readSupportFeedbackDraft());
  const [supportDraftType, setSupportDraftType] = useState<DesktopSupportTicketTypeV1>(
    () => supportInitialDraftRef.current?.type ?? 'feedback'
  );
  const [supportDraftTitle, setSupportDraftTitle] = useState(() => supportInitialDraftRef.current?.title ?? '');
  const [supportDraftDescription, setSupportDraftDescription] = useState(
    () => supportInitialDraftRef.current?.description ?? ''
  );
  const [supportDraftAttachments, setSupportDraftAttachments] = useState<DesktopSupportLocalAttachmentInputV1[]>([]);
  const [supportSubmitting, setSupportSubmitting] = useState(false);
  const [supportReplySubmitting, setSupportReplySubmitting] = useState(false);
  const [supportReplyDraft, setSupportReplyDraft] = useState('');
  const [supportLoadingTickets, setSupportLoadingTickets] = useState(false);
  const [supportTickets, setSupportTickets] = useState<DesktopSupportTicketListResultV1 | null>(null);
  const [supportSelectedTicket, setSupportSelectedTicket] = useState<DesktopSupportTicketDetailV1 | null>(null);
  const [supportError, setSupportError] = useState<string | null>(null);
  const [supportUnreadCount, setSupportUnreadCount] = useState(0);
  const [whatsappDirectChatPhoneInput, setWhatsappDirectChatPhoneInput] = useState('');
  const [whatsappDirectChatOpening, setWhatsappDirectChatOpening] = useState(false);
  const [whatsappDirectChatDuplicateFan, setWhatsappDirectChatDuplicateFan] =
    useState<WhatsAppDuplicateFanBadgeState>(EMPTY_WHATSAPP_DUPLICATE_FAN_BADGE);
  const [whatsappCurrentConversationDuplicateFan, setWhatsappCurrentConversationDuplicateFan] =
    useState<WhatsAppDuplicateFanBadgeState>(EMPTY_WHATSAPP_DUPLICATE_FAN_BADGE);
  const whatsappDirectChatLastOpenedPhoneRef = useRef<string | null>(null);
  const whatsappDuplicateFanLookupCacheRef = useRef(new Map<string, WhatsAppDuplicateFanBadgeState>());
  const whatsappDuplicateFanLookupSeqRef = useRef(0);
  const supportUnreadRefreshSeqRef = useRef(0);
  const [engineeringModePreference, setEngineeringModePreference] = useState(false);
  const engineeringUnlockClickRef = useRef({ count: 0, lastClickAt: 0 });

  const isAuthenticated = auth?.status === 'authenticated';
  const copyLocale: AnnouncementLocaleV1 = isChineseDesktopUiLocale(locale) ? 'zh-CN' : 'en-US';
  const copy = LOGIN_COPY[copyLocale];
  const loginSceneCopy = LOGIN_SCENE_COPY[copyLocale];
  const loginSceneThemeToggleLabel =
    colorMode === 'light'
      ? isChineseDesktopUiLocale(locale)
        ? '切换暗色登录'
        : 'Switch to dark login'
      : isChineseDesktopUiLocale(locale)
        ? '切换亮色登录'
        : 'Switch to light login';
  const loginSceneBackgroundSrc = colorMode === 'light' ? loginPageBgLight : loginPageBgDark;
  const loginSceneCardFrameSrc = colorMode === 'light' ? loginCardFrameLight : loginCardFrame;
  const loginSceneToolVisuals = colorMode === 'light' ? LOGIN_TOOL_VISUALS.light : LOGIN_TOOL_VISUALS.dark;
  const workspaceCopy = resolveWorkbenchCopy(locale);
  const effectiveBrand = resolveDesktopBrandProfile(auth);
  const effectiveApplicationTitle = resolveBrandApplicationTitle(effectiveBrand, locale);
  const effectiveClientTitle = resolveBrandClientTitle(effectiveBrand, locale);
  const effectiveClientSubtitle = resolveBrandClientSubtitle(effectiveBrand, locale);
  const effectiveLoginDescription = resolveBrandLoginDescription(effectiveBrand, locale);
  const effectiveTextLogo = resolveBrandTextLogo(effectiveBrand, locale);
  const effectiveHorizontalLogoUrl = resolveBrandHorizontalLogoUrl(effectiveBrand);
  const effectiveSquareLogoUrl = resolveBrandSquareLogoUrl(effectiveBrand);
  const effectiveClientTheme = resolveBrandClientTheme(effectiveBrand, colorMode);
  const brandThemeStyle = buildBrandThemeStyle(effectiveClientTheme);
  const loginSceneLeadLines = effectiveLoginDescription ? [effectiveLoginDescription] : loginSceneCopy.leadLines;
  const effectiveLocalPersistence = summary?.localPersistence ?? restoredLocalPersistence;
  const effectiveWorkspacePreference = effectiveLocalPersistence?.workspacePreference;
  const defaultCustomerLanguage = effectiveWorkspacePreference?.defaultCustomerLanguage ?? '';
  const defaultCustomerLanguageLabel = resolvePortLanguageLabel(locale, defaultCustomerLanguage);
  const isLocalPersistenceRestoring = isAuthenticated && !effectiveLocalPersistence;
  const activeHomeWorkspaceTab =
    homeWorkspaceTabs.find((tab) => tab.id === activeHomeWorkspaceTabId) ?? HOME_WORKSPACE_DEFAULT_TAB;
  const selectedWorkbenchTool = activeHomeWorkspaceTab.tool;
  const isMac = windowState?.platform === 'darwin';
  const isWindows = windowState?.platform === 'win32';
  const currentWorkspaceUserId = auth?.userId ?? effectiveLocalPersistence?.currentUserId ?? null;
  const inferredPluginPlatform = selectedPlatform || 'telegram';
  const inferredPluginId = inferPluginIdFromPlatform(inferredPluginPlatform);
  const isDevelopmentOrDebugMode =
    summary?.options.mode === 'development' ||
    summary?.options.mode === 'test' ||
    import.meta.env.DEV;
  const isEngineeringModeEnabled = engineeringModePreference;
  const shouldShowTopBarDebugControls = isDevelopmentOrDebugMode || isEngineeringModeEnabled;
  const shouldAutofillDebugCredentials =
    !isAuthenticated && (isDevelopmentOrDebugMode || isEngineeringModeEnabled);
  const effectiveSelectedSettingsSection =
    selectedSettingsSection === 'engineering'
      ? isEngineeringModeEnabled
        ? 'plugins'
        : 'general'
      : (selectedSettingsSection === 'plugins' && !isEngineeringModeEnabled) ||
    (selectedSettingsSection === 'translation' && !SHOW_TRANSLATION_SETTINGS)
      ? 'general'
      : selectedSettingsSection;
  const isNetworkSettingsActive =
    effectiveSelectedSettingsSection === 'network' &&
    (selectedSection === 'settings' || (selectedSection === 'home' && selectedWorkbenchTool === 'settings'));
  const shouldShowDebugQuickLogin =
    !isAuthenticated && isDevelopmentOrDebugMode && DEBUG_QUICK_LOGIN_ACCOUNTS.length > 0;
  const didAutofillDebugCredentialsRef = useRef(false);

  useEffect(() => {
    document.title = effectiveApplicationTitle;
  }, [effectiveApplicationTitle]);

  useEffect(() => {
    writeSupportFeedbackDraft({
      type: supportDraftType,
      title: supportDraftTitle,
      description: supportDraftDescription
    });
  }, [supportDraftDescription, supportDraftTitle, supportDraftType]);

  useEffect(() => {
    if (!shouldAutofillDebugCredentials || !DEFAULT_DEBUG_LOGIN_ACCOUNT) {
      didAutofillDebugCredentialsRef.current = false;
      return;
    }
    if (didAutofillDebugCredentialsRef.current) {
      return;
    }

    const canAutofillUsername =
      username.trim().length === 0 || username === DEFAULT_DEBUG_LOGIN_ACCOUNT.username;
    const canAutofillPassword =
      password.length === 0 || password === DEFAULT_DEBUG_LOGIN_ACCOUNT.password;
    if (!canAutofillUsername || !canAutofillPassword) {
      return;
    }

    setUsername(DEFAULT_DEBUG_LOGIN_ACCOUNT.username);
    setPassword(DEFAULT_DEBUG_LOGIN_ACCOUNT.password);
    didAutofillDebugCredentialsRef.current = true;
  }, [password, shouldAutofillDebugCredentials, username]);

  const clearTagCenterLivePreviewTimer = () => {
    if (tagCenterLivePreviewTimerRef.current) {
      window.clearTimeout(tagCenterLivePreviewTimerRef.current);
      tagCenterLivePreviewTimerRef.current = null;
    }
  };

  const clearTagCenterSaveFeedbackTimer = () => {
    if (tagCenterSaveFeedbackTimerRef.current) {
      window.clearTimeout(tagCenterSaveFeedbackTimerRef.current);
      tagCenterSaveFeedbackTimerRef.current = null;
    }
  };

  const clearAppMessageTimer = () => {
    if (appMessageTimerRef.current) {
      window.clearTimeout(appMessageTimerRef.current);
      appMessageTimerRef.current = null;
    }
  };

  const showAppMessage = (text: string, tone: AppMessageTone = 'info') => {
    const normalized = text.trim();
    if (!normalized) {
      return;
    }
    clearAppMessageTimer();
    setAppMessage({
      id: Date.now(),
      tone,
      text: normalized
    });
    appMessageTimerRef.current = window.setTimeout(() => {
      setAppMessage(null);
      appMessageTimerRef.current = null;
    }, 3_600);
  };

  const showAppError = (text: string) => {
    setError(text);
    showAppMessage(text, 'error');
  };

  const clearAppError = () => {
    setError(null);
    clearAppMessageTimer();
    setAppMessage(null);
  };

  const supportTicketTypeOptions = useMemo(
    () => [
      { value: 'feedback', label: isChineseDesktopUiLocale(locale) ? '意见' : 'Feedback' },
      { value: 'bug', label: isChineseDesktopUiLocale(locale) ? '故障' : 'Bug' },
      { value: 'question', label: isChineseDesktopUiLocale(locale) ? '咨询' : 'Question' },
      { value: 'other', label: isChineseDesktopUiLocale(locale) ? '其它' : 'Other' }
    ],
    [locale]
  );

  const resolveSupportTicketStatusLabel = (status: DesktopSupportTicketStatusV1) => {
    const zh: Record<DesktopSupportTicketStatusV1, string> = {
      open: '待处理',
      processing: '处理中',
      waiting_user: '待补充',
      resolved: '已解决',
      closed: '已关闭'
    };
    const en: Record<DesktopSupportTicketStatusV1, string> = {
      open: 'Open',
      processing: 'Processing',
      waiting_user: 'Waiting',
      resolved: 'Resolved',
      closed: 'Closed'
    };
    return isChineseDesktopUiLocale(locale) ? zh[status] : en[status];
  };

  const loadSupportTickets = useCallback(async () => {
    if (!bridge || !isAuthenticated) {
      return;
    }
    setSupportLoadingTickets(true);
    setSupportError(null);
    try {
      const result = await bridge.listMySupportTickets();
      setSupportTickets(result);
      if (supportSelectedTicket) {
        const refreshed = result.items.find((item) => item.id === supportSelectedTicket.ticket.id);
        if (!refreshed) {
          setSupportSelectedTicket(null);
        }
      }
    } catch (loadError) {
      setSupportError(normalizeDesktopBridgeError(loadError));
    } finally {
      setSupportLoadingTickets(false);
    }
  }, [bridge, isAuthenticated, supportSelectedTicket]);

  const refreshSupportUnreadState = useCallback(async () => {
    if (!bridge || !isAuthenticated) {
      setSupportUnreadCount(0);
      return;
    }
    const refreshSeq = ++supportUnreadRefreshSeqRef.current;
    try {
      const result = await bridge.listMySupportTickets();
      let unreadCount = 0;
      for (const ticket of result.items) {
        const seenAt = resolveSupportFeedbackSeenAt(ticket.id);
        if (seenAt && seenAt >= ticket.updatedAt) {
          continue;
        }
        const detail = await bridge.getMySupportTicket({ ticketId: ticket.id });
        if (refreshSeq !== supportUnreadRefreshSeqRef.current) {
          return;
        }
        const latestReply = resolveLatestPublicReplyMessage(detail);
        if (latestReply?.createdAt && latestReply.createdAt > seenAt) {
          unreadCount += 1;
        }
      }
      if (refreshSeq === supportUnreadRefreshSeqRef.current) {
        setSupportUnreadCount(unreadCount);
      }
    } catch {
      if (refreshSeq === supportUnreadRefreshSeqRef.current) {
        setSupportUnreadCount(0);
      }
    }
  }, [bridge, isAuthenticated]);

  const openSupportModal = () => {
    setSupportModalOpen(true);
    setSupportError(null);
    void loadSupportTickets();
  };

  const openSupportEntry = async () => {
    if (!bridge) {
      showAppMessage('preload bridge unavailable', 'error');
      return;
    }
    try {
      await bridge.openSupportFeedbackWindow({ locale, theme: colorMode });
    } catch (error) {
      showAppMessage(normalizeDesktopBridgeError(error), 'error');
    }
  };

  const openAppUpdateEntry = async () => {
    if (!bridge) {
      showAppMessage('preload bridge unavailable', 'error');
      return;
    }
    try {
      await bridge.openAppUpdateWindow({ locale, theme: colorMode });
    } catch (error) {
      showAppMessage(normalizeDesktopBridgeError(error), 'error');
    }
  };

  const handleManualAppUpdateCheck = async () => {
    if (!bridge?.checkForAppUpdate) {
      showAppMessage('preload bridge unavailable', 'error');
      return;
    }
    setAppUpdateCheckState('checking');
    try {
      const nextState = await bridge.checkForAppUpdate({ manual: true });
      setAppUpdateState(nextState);
      await openAppUpdateEntry();
    } catch (error) {
      showAppMessage(normalizeDesktopBridgeError(error), 'error');
    } finally {
      setAppUpdateCheckState('idle');
    }
  };

  const handleToggleMainWindowAlwaysOnTop = async () => {
    if (!windowBridge?.setAlwaysOnTop) {
      return;
    }
    try {
      const nextState = await windowBridge.setAlwaysOnTop(!isMainWindowAlwaysOnTop);
      setWindowState(nextState);
    } catch (error) {
      showAppMessage(normalizeDesktopBridgeError(error), 'error');
    }
  };

  const buildCurrentDuplicateFanContextPayload = (): DuplicateFanWindowContextPayload | null => {
    const duplicateFanContextPayload: DuplicateFanWindowContextPayload | undefined =
      selectedSection === 'platform' && (selectedPlatform === 'telegram' || selectedPlatform === 'whatsapp') && selectedInstance
        ? {
            platform: selectedPlatform,
            instanceId: selectedInstance.instanceId,
            accountDisplayName: selectedInstanceIdentityName,
            accountUid: selectedInstanceIdentityUid,
            conversationId: contactProfileObservedConversation?.conversationId ?? null,
            peerId: contactProfileObservedConversation?.peerId ?? null,
            conversationTitle: contactProfileObservedConversation?.title ?? null,
            username:
              typeof selectedObservedIdentity?.username === 'string' ? selectedObservedIdentity.username : null,
            phone:
              typeof selectedObservedIdentity?.phone === 'string' ? selectedObservedIdentity.phone : null,
            externalUid:
              typeof selectedObservedIdentity?.uid === 'string'
                ? selectedObservedIdentity.uid
                : contactProfileObservedConversation?.peerId ?? null
          }
        : undefined;
    return duplicateFanContextPayload ?? null;
  };

  const openDuplicateFanDetectionEntry = () => {
    setDuplicateFanWorkspaceContext(buildCurrentDuplicateFanContextPayload());
    openWorkbenchTool('duplicate-fan');
  };

  useEffect(() => {
    if (!isAuthenticated) {
      setSupportUnreadCount(0);
      return undefined;
    }
    void refreshSupportUnreadState();
    const intervalId = window.setInterval(() => {
      void refreshSupportUnreadState();
    }, SUPPORT_FEEDBACK_UNREAD_POLL_MS);
    const handleStorage = (event: StorageEvent) => {
      if (event.key === SUPPORT_FEEDBACK_SEEN_STORAGE_KEY) {
        void refreshSupportUnreadState();
      }
    };
    const handleFocus = () => {
      void refreshSupportUnreadState();
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', handleFocus);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleFocus);
    };
  }, [isAuthenticated, refreshSupportUnreadState]);

  const handleSelectSupportAttachments = async () => {
    if (!bridge) {
      setSupportError('preload bridge unavailable');
      return;
    }
    setSupportError(null);
    try {
      const selected = await bridge.selectSupportAttachments();
      setSupportDraftAttachments((current) => {
        const byPath = new Map(current.map((item) => [item.filePath, item] as const));
        for (const item of selected) {
          byPath.set(item.filePath, item);
        }
        return Array.from(byPath.values()).slice(0, 10);
      });
    } catch (selectError) {
      setSupportError(normalizeDesktopBridgeError(selectError));
    }
  };

  const handleRemoveSupportAttachment = (attachmentId: string) => {
    setSupportDraftAttachments((current) => current.filter((item) => item.id !== attachmentId));
  };

  const handleSubmitSupportTicket = async () => {
    if (!bridge) {
      showAppError('preload bridge unavailable');
      return;
    }
    const title = supportDraftTitle.trim();
    const description = supportDraftDescription.trim();
    if (!title || !description) {
      setSupportError(isChineseDesktopUiLocale(locale) ? '请填写标题和内容' : 'Title and description are required.');
      return;
    }
    setSupportSubmitting(true);
    setSupportError(null);
    setSupportFeedbackCaptureMode(true);
    try {
      await waitForSupportFeedbackCaptureFrame();
      const detail = await bridge.createSupportTicket(buildSupportFeedbackSubmitInput({
        type: supportDraftType,
        title,
        description,
        localAttachments: supportDraftAttachments
      }));
      clearSupportFeedbackDraft();
      setSupportDraftType('feedback');
      setSupportDraftTitle('');
      setSupportDraftDescription('');
      setSupportDraftAttachments([]);
      setSupportSelectedTicket(detail);
      setSupportActiveTab('tickets');
      showAppMessage(
        isChineseDesktopUiLocale(locale)
          ? `反馈已提交：${detail.ticket.ticketNo || detail.ticket.id}`
          : `Feedback submitted: ${detail.ticket.ticketNo || detail.ticket.id}`,
        'success'
      );
      await loadSupportTickets();
    } catch (submitError) {
      setSupportError(
        `${normalizeDesktopBridgeError(submitError)}${isChineseDesktopUiLocale(locale) ? '，草稿已保留' : ', draft saved'}`
      );
    } finally {
      setSupportFeedbackCaptureMode(false);
      setSupportSubmitting(false);
    }
  };

  const handleOpenSupportTicket = async (ticketId: string) => {
    if (!bridge) {
      return;
    }
    setSupportError(null);
    try {
      const detail = await bridge.getMySupportTicket({ ticketId });
      setSupportSelectedTicket(detail);
    } catch (detailError) {
      setSupportError(normalizeDesktopBridgeError(detailError));
    }
  };

  const handleSubmitSupportReply = async () => {
    if (!bridge || !supportSelectedTicket) {
      return;
    }
    const content = supportReplyDraft.trim();
    if (!content) {
      setSupportError(isChineseDesktopUiLocale(locale) ? '请填写补充内容' : 'Reply content is required.');
      return;
    }
    setSupportReplySubmitting(true);
    setSupportError(null);
    try {
      const detail = await bridge.addMySupportTicketMessage({
        ticketId: supportSelectedTicket.ticket.id,
        message: { content }
      });
      setSupportReplyDraft('');
      setSupportSelectedTicket(detail);
      await loadSupportTickets();
      showAppMessage(isChineseDesktopUiLocale(locale) ? '已补充反馈' : 'Reply added', 'success');
    } catch (replyError) {
      setSupportError(normalizeDesktopBridgeError(replyError));
    } finally {
      setSupportReplySubmitting(false);
    }
  };

  const clearQuotaStatusBarRefreshSchedule = () => {
    setQuotaStatusBarNextRefreshAt(null);
    setQuotaStatusBarCountdownSeconds(null);
  };

  const resolveQuotaStatusBarAutoRefreshDelayMs = () => (
    windowState?.isFocused === false
      ? QUOTA_STATUS_BAR_BACKGROUND_REFRESH_MS
      : QUOTA_STATUS_BAR_FOREGROUND_REFRESH_MS
  );

  const scheduleQuotaStatusBarRefresh = (delayMs = resolveQuotaStatusBarAutoRefreshDelayMs()) => {
    if (!isAuthenticated) {
      clearQuotaStatusBarRefreshSchedule();
      return;
    }
    const normalizedDelay = Math.max(1_000, delayMs);
    setQuotaStatusBarNextRefreshAt(Date.now() + normalizedDelay);
    setQuotaStatusBarCountdownSeconds(Math.max(0, Math.ceil(normalizedDelay / 1000)));
  };

  const openTagCenterLivePreview = () => {
    clearTagCenterLivePreviewTimer();
    setIsTagCenterLivePreviewMounted(true);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setIsTagCenterLivePreviewVisible(true);
      });
    });
  };

  const closeTagCenterLivePreview = () => {
    clearTagCenterLivePreviewTimer();
    setIsTagCenterLivePreviewVisible(false);
    tagCenterLivePreviewTimerRef.current = window.setTimeout(() => {
      setIsTagCenterLivePreviewMounted(false);
      tagCenterLivePreviewTimerRef.current = null;
    }, TAG_CENTER_LIVE_PREVIEW_TRANSITION_MS);
  };

  const clearContactProfileRefreshStatusTimer = () => {
    if (contactProfileRefreshStatusTimerRef.current) {
      window.clearTimeout(contactProfileRefreshStatusTimerRef.current);
      contactProfileRefreshStatusTimerRef.current = null;
    }
  };

  const showContactProfileRefreshStatus = (
    status: ContactProfileRefreshStatus,
    options?: {
      transient?: boolean;
      timeoutMs?: number;
    }
  ) => {
    clearContactProfileRefreshStatusTimer();
    setContactProfileRefreshStatus(status);
    if (!options?.transient || status === 'idle' || status === 'updates-available') {
      return;
    }
    contactProfileRefreshStatusTimerRef.current = window.setTimeout(() => {
      setContactProfileRefreshStatus('idle');
      contactProfileRefreshStatusTimerRef.current = null;
    }, options.timeoutMs ?? 2_800);
  };

  useEffect(() => {
    secondaryNavWidthRef.current = secondaryNavWidth;
  }, [secondaryNavWidth]);

  useEffect(() => {
    platformAsideWidthRef.current = platformAsideWidth;
  }, [platformAsideWidth]);

  useEffect(() => {
    contactProfileDraftDirtyRef.current = contactProfileDraftDirty;
  }, [contactProfileDraftDirty]);

  useEffect(() => {
    contactProfileDetailRef.current = contactProfileDetail;
  }, [contactProfileDetail]);

  useEffect(() => {
    return () => {
      clearContactProfileRefreshStatusTimer();
      clearTagCenterSaveFeedbackTimer();
      clearAppMessageTimer();
    };
  }, []);

  useEffect(() => {
    if (!error && auth?.lastError && auth.status !== 'authenticated') {
      showAppMessage(formatLoginRequestError(auth.lastError), 'error');
    }
  }, [auth?.lastError, auth?.status, error]);

  useEffect(() => {
    if (isAuthenticated) {
      clearAppMessageTimer();
      setAppMessage(null);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!bridge) {
      return undefined;
    }
    let active = true;
    bridge.getAppUpdateState()
      .then((nextState) => {
        if (active) {
          setAppUpdateState(nextState);
        }
      })
      .catch(() => undefined);

    const unsubscribe = bridge.onAppUpdateStateChanged?.((nextState) => {
      setAppUpdateState(nextState);
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [bridge]);

  useEffect(() => {
    return () => {
      cleanupDragListeners(secondaryNavResizeCleanupRef);
    };
  }, []);

  useEffect(() => {
    return () => {
      cleanupDragListeners(platformAsideResizeCleanupRef);
    };
  }, []);

  useEffect(() => {
    clearTagCenterSaveFeedbackTimer();
    if (!tagCenterSaveResult) {
      return;
    }

    tagCenterSaveFeedbackTimerRef.current = window.setTimeout(() => {
      setTagCenterSaveResult(null);
      tagCenterSaveFeedbackTimerRef.current = null;
    }, 3200);
  }, [tagCenterSaveResult]);

  useEffect(() => {
    let active = true;
    let timer: number | undefined;

    async function load() {
      if (!bridge) {
        if (active) {
          showAppError('preload bridge unavailable');
        }
        return;
      }

      try {
        const [authSnapshot, unauthenticatedRuntimeSummary] = await Promise.all([
          bridge.getAuthSnapshot(),
          bridge.getRuntimeSummary().catch(() => null)
        ]);
        if (!active) {
          return;
        }
        commitAuth(authSnapshot);
        if (unauthenticatedRuntimeSummary) {
          commitSummary(unauthenticatedRuntimeSummary);
        }

        if (authSnapshot.status === 'authenticated') {
          const localPersistencePromise = bridge.getLocalPersistenceSnapshot().catch(() => null);
          void localPersistencePromise.then((localPersistence) => {
            if (!active || !localPersistence) {
              return;
            }
            const persistedNavMode = localPersistence.workspacePreference?.secondaryNavMode;
            const persistedNavWidth = localPersistence.workspacePreference?.secondaryNavWidth;
            const persistedPlatformAsideWidth = localPersistence.workspacePreference?.platformAsideWidth;
            const persistedZoomFactor = localPersistence.workspacePreference?.zoomFactor;
            if (persistedNavMode === 'fixed' || persistedNavMode === 'floating') {
              setSecondaryNavMode(persistedNavMode);
            }
            if (typeof persistedNavWidth === 'number' && !isResizingSecondaryNavRef.current) {
              setSecondaryNavWidth(clampSecondaryNavWidth(persistedNavWidth));
            }
            if (typeof persistedPlatformAsideWidth === 'number' && !isResizingPlatformAsideRef.current) {
              setPlatformAsideWidth(clampPlatformAsideWidth(persistedPlatformAsideWidth));
            }
            if (typeof persistedZoomFactor === 'number') {
              setWorkspaceZoomFactor(clampWorkspaceZoomFactor(persistedZoomFactor));
            }
            setRestoredLocalPersistence(localPersistence);
          });
          const [runtimeSummary, pluginResolution] = await Promise.all([
            unauthenticatedRuntimeSummary ? Promise.resolve(unauthenticatedRuntimeSummary) : bridge.getRuntimeSummary(),
            bridge.getPluginResolutionSnapshot().catch(() => null)
          ]);
          if (!active) {
            return;
          }
          const persistedNavMode = runtimeSummary.localPersistence?.workspacePreference?.secondaryNavMode;
          const persistedNavWidth = runtimeSummary.localPersistence?.workspacePreference?.secondaryNavWidth;
          const persistedPlatformAsideWidth = runtimeSummary.localPersistence?.workspacePreference?.platformAsideWidth;
          const persistedZoomFactor = runtimeSummary.localPersistence?.workspacePreference?.zoomFactor;
          if (persistedNavMode === 'fixed' || persistedNavMode === 'floating') {
            setSecondaryNavMode(persistedNavMode);
          }
          if (typeof persistedNavWidth === 'number' && !isResizingSecondaryNavRef.current) {
            setSecondaryNavWidth(clampSecondaryNavWidth(persistedNavWidth));
          }
          if (typeof persistedPlatformAsideWidth === 'number' && !isResizingPlatformAsideRef.current) {
            setPlatformAsideWidth(clampPlatformAsideWidth(persistedPlatformAsideWidth));
          }
          if (typeof persistedZoomFactor === 'number') {
            setWorkspaceZoomFactor(clampWorkspaceZoomFactor(persistedZoomFactor));
          }
          setRestoredLocalPersistence(runtimeSummary.localPersistence ?? null);
          commitSummary(runtimeSummary);
          commitPluginResolutionSnapshot(pluginResolution ?? runtimeSummary.pluginResolution ?? null);
        } else {
          setRestoredLocalPersistence(null);
          commitSummary(unauthenticatedRuntimeSummary ?? null);
          commitPluginResolutionSnapshot(null);
          setWorkspaceZoomFactor(DEFAULT_WORKSPACE_ZOOM_FACTOR);
        }
      } catch (loadError) {
        if (active) {
          showAppError(loadError instanceof Error ? loadError.message : 'desktop runtime load failed');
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
    if (!bridge?.onEntitlementStatusBarChanged) {
      return undefined;
    }

    return bridge.onEntitlementStatusBarChanged((payload) => {
      if (!payload?.entitlement) {
        return;
      }
      quotaStatusBarRefreshInFlightRef.current = false;
      setQuotaStatusBarRefreshState('idle');
      setQuotaStatusBarLastRefreshError(null);
      scheduleQuotaStatusBarRefresh();
      commitEntitlementSummary(payload.entitlement);
    });
  }, [bridge, isAuthenticated, windowState?.isFocused]);

  useEffect(() => {
    if (!bridge?.onConsumptionModePolicyChanged) {
      return undefined;
    }
    return bridge.onConsumptionModePolicyChanged((payload) => {
      setConsumptionModePolicy(payload?.policy ?? null);
    });
  }, [bridge]);

  useEffect(() => {
    if (!isAuthenticated) {
      quotaStatusBarRefreshInFlightRef.current = false;
      setQuotaStatusBarRefreshState('idle');
      setQuotaStatusBarLastRefreshError(null);
      clearQuotaStatusBarRefreshSchedule();
      return;
    }

    scheduleQuotaStatusBarRefresh();
  }, [isAuthenticated, windowState?.isFocused]);

  useEffect(() => {
    if (!isAuthenticated || typeof quotaStatusBarNextRefreshAt !== 'number') {
      return undefined;
    }

    const tick = () => {
      const remainingSeconds = Math.max(0, Math.ceil((quotaStatusBarNextRefreshAt - Date.now()) / 1000));
      setQuotaStatusBarCountdownSeconds(remainingSeconds);
      if (remainingSeconds > 0 || quotaStatusBarRefreshInFlightRef.current) {
        return;
      }
      void refreshQuotaStatusBar(quotaStatusBarLastRefreshError ? 'retry' : 'auto');
    };

    tick();
    const timer = window.setInterval(tick, 1_000);
    return () => {
      window.clearInterval(timer);
    };
  }, [bridge, isAuthenticated, quotaStatusBarNextRefreshAt, quotaStatusBarLastRefreshError]);

  useEffect(() => {
    const persistedNavWidth = effectiveWorkspacePreference?.secondaryNavWidth;
    if (typeof persistedNavWidth === 'number' && !isResizingSecondaryNavRef.current) {
      setSecondaryNavWidth(clampSecondaryNavWidth(persistedNavWidth));
    }
  }, [effectiveWorkspacePreference?.secondaryNavWidth]);

  useEffect(() => {
    const persistedPlatformAsideWidth = effectiveWorkspacePreference?.platformAsideWidth;
    if (typeof persistedPlatformAsideWidth === 'number' && !isResizingPlatformAsideRef.current) {
      setPlatformAsideWidth(clampPlatformAsideWidth(persistedPlatformAsideWidth));
    }
  }, [effectiveWorkspacePreference?.platformAsideWidth]);

  useEffect(() => {
    const persistedZoomFactor = effectiveWorkspacePreference?.zoomFactor;
    if (typeof persistedZoomFactor === 'number') {
      setWorkspaceZoomFactor(clampWorkspaceZoomFactor(persistedZoomFactor));
      return;
    }

    if (!isAuthenticated) {
      setWorkspaceZoomFactor(DEFAULT_WORKSPACE_ZOOM_FACTOR);
    }
  }, [effectiveWorkspacePreference?.zoomFactor, isAuthenticated]);

  useEffect(() => {
    if (!bridge?.onWorkspaceZoomFactorChanged) {
      return undefined;
    }

    return bridge.onWorkspaceZoomFactorChanged(({ zoomFactor, localPersistence }) => {
      setWorkspaceZoomFactor(clampWorkspaceZoomFactor(zoomFactor));
      applyLocalPersistenceSnapshot(localPersistence);
    });
  }, [bridge]);

  useEffect(() => {
    if (!bridge || !isAuthenticated) {
      setTeamOverview(createEmptyTeamOverview());
      setTeamMembers([]);
      setSelectedTeamId(null);
      setTeamError(null);
      setTeamReadOnly(false);
      return;
    }

    void loadMyTeams();
  }, [bridge, isAuthenticated]);

  useEffect(() => {
    const items = resolveTeamSectionItems(teamOverview, selectedTeamSection);
    setSelectedTeamId((current) => {
      if (current && items.some((item) => item.id === current)) {
        return current;
      }
      return items[0]?.id ?? null;
    });
  }, [selectedTeamSection, teamOverview]);

  useEffect(() => {
    if (!bridge || !isAuthenticated || !selectedTeamId) {
      setTeamMembers([]);
      return;
    }

    void loadTeamMembers(selectedTeamId);
  }, [bridge, isAuthenticated, selectedTeamId]);

  useEffect(() => {
    writeLocalStorageWithLegacyMirror(LOCALE_STORAGE_KEY, locale, LEGACY_LOCALE_STORAGE_KEY);
    void bridge?.setUiLocale?.({ locale });
  }, [bridge, locale]);

  useEffect(() => {
    window.localStorage.removeItem(ENGINEERING_MODE_STORAGE_KEY);
  }, []);

  useEffect(() => {
    writeLocalStorageWithLegacyMirror(COLOR_MODE_STORAGE_KEY, colorMode);
  }, [colorMode]);

  useEffect(() => {
    if (!bridge || !isAuthenticated) {
      return;
    }
    void bridge.setWorkspaceRuntimeTheme({ theme: colorMode });
  }, [bridge, colorMode, isAuthenticated]);

  useEffect(() => {
    if (selectedSettingsSection === 'engineering') {
      setSelectedSettingsSection(isEngineeringModeEnabled ? 'plugins' : 'general');
      return;
    }
    if (!isEngineeringModeEnabled && selectedSettingsSection === 'plugins') {
      setSelectedSettingsSection('general');
    }
  }, [isEngineeringModeEnabled, selectedSettingsSection]);

  function handleAboutClientUnlockClick() {
    if (isEngineeringModeEnabled) {
      return;
    }

    const now = Date.now();
    const unlockState = engineeringUnlockClickRef.current;
    unlockState.count = now - unlockState.lastClickAt <= 1800 ? unlockState.count + 1 : 1;
    unlockState.lastClickAt = now;

    if (unlockState.count >= 6) {
      unlockState.count = 0;
      setEngineeringModePreference(true);
      setSelectedSettingsSection('plugins');
      showAppMessage(isChineseDesktopUiLocale(locale) ? '诊断模式已开启。' : 'Diagnostic mode enabled.', 'success');
    }
  }

  async function handleOpenUiLanguagePicker() {
    if (!bridge?.openLanguagePicker) {
      setLocale((value: Locale) => (value === 'zh-CN' ? 'en-US' : 'zh-CN'));
      return;
    }

    const nextValue = await bridge.openLanguagePicker({
      locale,
      field: 'ui',
      selectedValue: locale,
      theme: colorMode
    });
    const nextLocale = normalizeDesktopUiLocale(nextValue);
    if (!nextLocale || nextLocale === locale) {
      return;
    }
    setLocale(nextLocale);
  }


  function openAnnouncementContentModal(item: ClientAnnouncementV1, source: AnnouncementOpenSourceV1) {
    setAnnouncementModalItem(item);
    setAnnouncementModalSource(source);
  }

  function closeAnnouncementContentModal() {
    setAnnouncementModalItem(null);
  }

  function handleAnnouncementModalAction(item: ClientAnnouncementV1) {
    if (!item.action || item.action.type === 'none') {
      return;
    }
    if (item.action.type === 'external_url' && isSafeAnnouncementUrl(item.action.url)) {
      window.open(item.action.url, '_blank', 'noopener,noreferrer');
      return;
    }
    if (item.action.type === 'internal_route' && item.action.route === 'quick-phrases') {
      openWorkbenchTool('quick-phrase');
      closeAnnouncementContentModal();
    }
  }

  function handleAnnouncementModalDismiss(item: ClientAnnouncementV1) {
    void bridge?.dismissAnnouncement({
      announcementId: item.id,
      version: item.version,
      locale,
      source: announcementModalSource
    }).then((nextSnapshot) => {
      setAnnouncementSnapshot(nextSnapshot);
      closeAnnouncementContentModal();
    });
  }

  async function inspectConversationArchiveReadback(request: ConversationArchiveDebugReadbackRequest) {
    if (!bridge) {
      return;
    }

    const platform = request.platform.trim();
    const accountId = request.accountId.trim();
    const conversationId = request.conversationId.trim();
    const key = buildConversationArchiveReadbackKey({ platform, accountId, conversationId });
    if (!key) {
      return;
    }

    const targetLang = isChineseDesktopUiLocale(locale) ? 'zh-CN' : 'en-US';
    const mode = 'translate';
    const requestedAt = new Date().toISOString();
    setConversationArchiveReadback({
      status: 'loading',
      key,
      requestedAt
    });

    try {
      const [snapshot, openResult, contextResult] = await Promise.all([
        bridge.getConversationArchiveSnapshot(),
        bridge.openConversationArchiveConversation({
          platform,
          accountId,
          conversationId,
          recentMessageLimit: 30,
          historicalTranslationLimit: 50,
          targetLang,
          mode
        }),
        bridge.queryConversationArchiveContext({
          platform,
          accountId,
          conversationId,
          messageLimit: 30,
          translatedMessageLimit: 30,
          attachmentLimit: 20,
          targetLang,
          mode
        })
      ]);

      setConversationArchiveReadback({
        status: 'ready',
        key,
        checkedAt: new Date().toISOString(),
        snapshot,
        openResult,
        contextResult
      });
    } catch (readbackError) {
      setConversationArchiveReadback({
        status: 'failed',
        key,
        checkedAt: new Date().toISOString(),
        error: readbackError instanceof Error ? readbackError.message : String(readbackError)
      });
    }
  }

  async function forceWorkspaceRuntimeProbe(args: { platform: string; instanceId: string }) {
    if (!bridge) {
      return;
    }

    const key = buildRuntimeProbeKey(args);
    if (!key) {
      return;
    }

    setRuntimeProbeState({
      status: 'running',
      key,
      requestedAt: new Date().toISOString()
    });

    try {
      const result = await bridge.forceWorkspaceRuntimeProbe({
        platform: args.platform,
        instanceId: args.instanceId
      });
      const runtimeSummary = await bridge.getRuntimeSummary();
      commitSummary(runtimeSummary);

      if (result.status === 'ok') {
        const runtimeAvailable = result.runtime && typeof result.runtime === 'object';
        const outgoingAvailable = result.outgoingSend && typeof result.outgoingSend === 'object';
        setRuntimeProbeState({
          status: 'ready',
          key,
          checkedAt: new Date().toISOString(),
          message:
            isChineseDesktopUiLocale(locale)
              ? `探针完成 · runtime ${runtimeAvailable ? 'ok' : 'n/a'} · outgoing ${outgoingAvailable ? 'ok' : 'n/a'}`
              : `Probe completed · runtime ${runtimeAvailable ? 'ok' : 'n/a'} · outgoing ${outgoingAvailable ? 'ok' : 'n/a'}`
        });
        return;
      }

      setRuntimeProbeState({
        status: 'failed',
        key,
        checkedAt: new Date().toISOString(),
        error:
          result.error ||
          (isChineseDesktopUiLocale(locale)
            ? `探针未完成：${result.status}`
            : `Probe did not complete: ${result.status}`)
      });
    } catch (probeError) {
      setRuntimeProbeState({
        status: 'failed',
        key,
        checkedAt: new Date().toISOString(),
        error: probeError instanceof Error ? probeError.message : String(probeError)
      });
    }
  }

  async function forceWorkspaceRuntimeReinject(args: { platform: string; instanceId: string }) {
    if (!bridge) {
      return;
    }

    const key = buildRuntimeProbeKey(args);
    if (!key) {
      return;
    }

    setRuntimeReinjectState({
      status: 'running',
      key,
      requestedAt: new Date().toISOString()
    });

    try {
      const result = await bridge.forceWorkspaceRuntimeReinject({
        platform: args.platform,
        instanceId: args.instanceId
      });
      const runtimeSummary = await bridge.getRuntimeSummary();
      commitSummary(runtimeSummary);

      if (result.status === 'ok') {
        setRuntimeReinjectState({
          status: 'ready',
          key,
          checkedAt: new Date().toISOString(),
          message:
            isChineseDesktopUiLocale(locale)
              ? `已触发重新注入 · ${result.url || ''}`.trim()
              : `Runtime reinjection triggered · ${result.url || ''}`.trim()
        });
        return;
      }

      setRuntimeReinjectState({
        status: 'failed',
        key,
        checkedAt: new Date().toISOString(),
        error:
          result.error ||
          (isChineseDesktopUiLocale(locale)
            ? `重新注入未完成：${result.status}`
            : `Runtime reinjection did not complete: ${result.status}`)
      });
    } catch (reinjectError) {
      setRuntimeReinjectState({
        status: 'failed',
        key,
        checkedAt: new Date().toISOString(),
        error: reinjectError instanceof Error ? reinjectError.message : String(reinjectError)
      });
    }
  }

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

    const persisted = readLocalStorageWithLegacyFallback(storageKey.primary, storageKey.legacy);
    const candidate = auth?.lastLoginAt ?? new Date().toISOString();

    if (!persisted) {
      writeLocalStorageWithLegacyMirror(storageKey.primary, candidate, storageKey.legacy);
      setFirstLoginAt(candidate);
      return;
    }

    const persistedTime = new Date(persisted).getTime();
    const candidateTime = new Date(candidate).getTime();
    if (!Number.isNaN(candidateTime) && (Number.isNaN(persistedTime) || candidateTime < persistedTime)) {
      writeLocalStorageWithLegacyMirror(storageKey.primary, candidate, storageKey.legacy);
      setFirstLoginAt(candidate);
      return;
    }

    setFirstLoginAt(persisted);
  }, [auth, isAuthenticated]);

  useEffect(() => {
    if (!bridge?.getAnnouncementsSnapshot) {
      return;
    }

    let cancelled = false;
    bridge.getAnnouncementsSnapshot({ locale })
      .then((snapshot) => {
        if (!cancelled) {
          setAnnouncementSnapshot(snapshot);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAnnouncementSnapshot(null);
        }
      });

    const unsubscribe = bridge.onAnnouncementSnapshotChanged?.((snapshot) => {
      if (snapshot.locale === locale) {
        setAnnouncementSnapshot(snapshot);
      }
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [auth?.userId, bridge, isAuthenticated, locale]);

  useEffect(() => {
    if (!bridge?.consumeFirstModalAnnouncement || !isAuthenticated || !auth?.userId) {
      return;
    }

    const modalKey = `${auth.userId}:${locale}`;
    if (announcementFirstModalKeyRef.current === modalKey) {
      return;
    }
    announcementFirstModalKeyRef.current = modalKey;
    void bridge.consumeFirstModalAnnouncement({ locale }).then((item) => {
      if (item) {
        openAnnouncementContentModal(item, 'modal');
      }
    });
  }, [auth?.userId, bridge, isAuthenticated, locale]);

  useEffect(() => {
    if (!bridge || !announcementModalItem || announcementModalItem.readAt) {
      return;
    }
    const readKey = `${announcementModalItem.id}:${announcementModalItem.version}`;
    if (announcementModalReadKeyRef.current === readKey) {
      return;
    }
    announcementModalReadKeyRef.current = readKey;
    void bridge.markAnnouncementRead({
      announcementId: announcementModalItem.id,
      version: announcementModalItem.version,
      locale,
      source: announcementModalSource
    }).then((nextSnapshot) => {
      setAnnouncementSnapshot(nextSnapshot);
    });
  }, [announcementModalItem, announcementModalSource, bridge, locale]);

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
    if (!bridge || !isNetworkLogOpen) {
      return;
    }

    let active = true;
    let unsubscribe: (() => void) | undefined;

    void bridge.getNetworkLogSnapshot().then((snapshot) => {
      if (active) {
        setNetworkLogSnapshot(snapshot);
      }
    });

    unsubscribe = bridge.onNetworkLogEntry((entry) => {
      if (active) {
        setNetworkLogSnapshot((current) => appendNetworkLogEntry(current, entry));
      }
    });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [bridge, isNetworkLogOpen]);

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

  useEffect(() => {
    let active = true;

    async function loadConsumptionModePolicy() {
      if (!bridge || auth?.status !== 'authenticated') {
        if (active) {
          setConsumptionModePolicy(null);
        }
        return;
      }

      try {
        const policy = await bridge.getMyConsumptionModePolicy();
        if (active) {
          setConsumptionModePolicy(policy);
        }
      } catch {
        if (active) {
          setConsumptionModePolicy(null);
        }
      }
    }

    void loadConsumptionModePolicy();

    return () => {
      active = false;
    };
  }, [bridge, auth?.status, auth?.userId]);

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
      return `${copy.network}${quality}(${latency}ms)`;
    }

    if (probes.some((entry) => entry.status === 'timeout')) {
      return `${copy.network}${copy.timeout}`;
    }

    if (probes.length > 0) {
      return `${copy.network}${copy.failed}`;
    }

    return `${copy.network}${copy.measuring}`;
  }

  async function performLogin(loginUsername: string, loginPassword: string, options?: { quickLoginKey?: string }) {
    if (!bridge) {
      showAppError('preload bridge unavailable');
      return;
    }
    const normalizedUsername = loginUsername.trim();
    const normalizedPassword = loginPassword.trim();
    if (!normalizedUsername || !normalizedPassword) {
      showAppError(copy.loginMissing);
      return;
    }

    setSubmitting(true);
    setQuickLoginKey(options?.quickLoginKey ?? null);
    clearAppError();
    try {
      const snapshot = await bridge.login({
        username: normalizedUsername,
        password: normalizedPassword
      });
      commitAuth(snapshot);
      if (snapshot.status !== 'authenticated') {
        showAppError(formatLoginRequestError(snapshot.lastError ?? '登录失败'));
        return;
      }
      const [runtimeSummary, pluginResolution] = await Promise.all([
        bridge.getRuntimeSummary(),
        bridge.getPluginResolutionSnapshot().catch(() => null)
      ]);
      commitSummary(runtimeSummary);
      commitPluginResolutionSnapshot(pluginResolution ?? runtimeSummary.pluginResolution ?? null);
      setPassword('');
    } catch (loginError) {
      showAppError(formatLoginRequestError(loginError));
    } finally {
      setSubmitting(false);
      setQuickLoginKey(null);
    }
  }

  async function handleSwitchConsumptionMode(selectedMode: Kt4ConsumptionModeCodeV1) {
    if (!bridge) {
      showAppError('preload bridge unavailable');
      return;
    }
    if (consumptionModeActionState === 'switching') {
      return;
    }

    setConsumptionModeActionState('switching');
    setPendingConsumptionMode(selectedMode);
    clearAppError();
    showAppMessage(
      isChineseDesktopUiLocale(locale)
        ? `正在保存消费偏好：${formatConsumptionModeLabel(selectedMode, locale)}`
        : `Saving consumption preference: ${formatConsumptionModeLabel(selectedMode, locale)}`,
      'info'
    );
    try {
      const result = await bridge.switchMyConsumptionMode({ selectedMode });
      setConsumptionModePolicy(result.policy);
      commitSummary(result.runtimeSummary);
      quotaStatusBarRefreshInFlightRef.current = false;
      setQuotaStatusBarRefreshState('idle');
      if (result.status === 'policy-saved-entitlement-refresh-failed') {
        const refreshError =
          result.error ??
          (isChineseDesktopUiLocale(locale) ? '额度状态刷新失败' : 'Quota status refresh failed');
        setQuotaStatusBarLastRefreshError(refreshError);
        scheduleQuotaStatusBarRefresh(QUOTA_STATUS_BAR_RETRY_MS);
        showAppMessage(
          isChineseDesktopUiLocale(locale)
            ? '消费模式已保存，额度状态刷新失败，稍后自动重试。'
            : 'Consumption mode saved; quota status refresh failed and will retry.',
          'error'
        );
        return;
      }
      setQuotaStatusBarLastRefreshError(null);
      scheduleQuotaStatusBarRefresh();
      showAppMessage(
        isChineseDesktopUiLocale(locale)
          ? `消费模式已切换为${formatConsumptionModeLabel(selectedMode, locale)}`
          : `Consumption mode switched to ${formatConsumptionModeLabel(selectedMode, locale)}`,
        'success'
      );
    } catch (error) {
      showAppError(error instanceof Error ? error.message : 'consumption mode switch failed');
    } finally {
      setConsumptionModeActionState('idle');
      setPendingConsumptionMode(null);
    }
  }

  async function refreshQuotaStatusBar(reason: QuotaStatusBarRefreshReason = 'manual') {
    if (!bridge || !isAuthenticated || quotaStatusBarRefreshInFlightRef.current) {
      return;
    }

    quotaStatusBarRefreshInFlightRef.current = true;
    setQuotaStatusBarRefreshState('refreshing');
    try {
      const runtimeSummary = await bridge.getRuntimeSummary({ forceEntitlementRefresh: true });
      commitSummary(runtimeSummary);
      setQuotaStatusBarLastRefreshError(null);
      scheduleQuotaStatusBarRefresh();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'quota status refresh failed';
      setQuotaStatusBarLastRefreshError(message);
      if (reason === 'manual') {
        showAppError(message);
      } else {
        showAppMessage(
          isChineseDesktopUiLocale(locale) ? '配额刷新失败，将自动重试。' : 'Quota refresh failed; retrying automatically.',
          'error'
        );
      }
      scheduleQuotaStatusBarRefresh(QUOTA_STATUS_BAR_RETRY_MS);
    } finally {
      quotaStatusBarRefreshInFlightRef.current = false;
      setQuotaStatusBarRefreshState('idle');
    }
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await performLogin(username, password);
  }

  async function handleQuickLogin(account: (typeof DEBUG_QUICK_LOGIN_ACCOUNTS)[number]) {
    setUsername(account.username);
    setPassword('');
    await performLogin(account.username, account.password, { quickLoginKey: account.key });
  }

  function handleOpenRegisterModal() {
    if (!bridge) {
      return;
    }

    void bridge.openRegisterAccountWindow({ locale, theme: colorMode });
  }

  async function handleLogout() {
    if (!bridge) {
      return;
    }
    const snapshot = await bridge.logout();
    commitAuth(snapshot);
    commitSummary(null);
    commitPluginResolutionSnapshot(null);
    setPluginDebugSessionId('');
    setPluginActionError(null);
    setPluginActionResult(null);
    if ((isDevelopmentOrDebugMode || isEngineeringModeEnabled) && DEFAULT_DEBUG_LOGIN_ACCOUNT) {
      setUsername(DEFAULT_DEBUG_LOGIN_ACCOUNT.username);
      setPassword(DEFAULT_DEBUG_LOGIN_ACCOUNT.password);
      didAutofillDebugCredentialsRef.current = true;
      return;
    }
    setPassword('');
  }

  async function handleConfirmLogout() {
    if (isLogoutSubmitting) {
      return;
    }

    setIsLogoutSubmitting(true);
    try {
      await handleLogout();
      setIsLogoutConfirmOpen(false);
    } finally {
      setIsLogoutSubmitting(false);
    }
  }

  function resetChangePasswordForm() {
    setChangePasswordCurrent('');
    setChangePasswordNext('');
    setChangePasswordConfirm('');
    setChangePasswordError(null);
  }

  function closeChangePasswordModal() {
    if (changePasswordSubmitting) {
      return;
    }
    setIsChangePasswordOpen(false);
    resetChangePasswordForm();
  }

  function formatChangePasswordError(error: unknown) {
    const message = error instanceof Error ? error.message : String(error ?? '');
    const normalized = message.toLowerCase();
    if (normalized.includes('invalid_credentials') || normalized.includes('auth_invalid_credentials')) {
      return isChineseDesktopUiLocale(locale) ? '当前密码不正确。' : 'Current password is incorrect.';
    }
    if (normalized.includes('authentication required') || normalized.includes('invalid token')) {
      return isChineseDesktopUiLocale(locale) ? '登录状态已失效，请重新登录后再修改密码。' : 'Session expired. Sign in again before changing password.';
    }
    if (normalized.includes('new_password_must_be_different')) {
      return isChineseDesktopUiLocale(locale) ? '新密码不能与当前密码相同。' : 'New password must be different from the current password.';
    }
    return message || (isChineseDesktopUiLocale(locale) ? '修改密码失败。' : 'Failed to change password.');
  }

  async function handleChangePasswordSubmit() {
    if (!bridge || changePasswordSubmitting) {
      return;
    }

    const currentPassword = changePasswordCurrent.trim();
    const newPassword = changePasswordNext.trim();
    const confirmPassword = changePasswordConfirm.trim();
    if (!currentPassword || !newPassword || !confirmPassword) {
      setChangePasswordError(isChineseDesktopUiLocale(locale) ? '请完整填写当前密码、新密码和确认密码。' : 'Enter current password, new password, and confirmation.');
      return;
    }
    if (newPassword.length < 6) {
      setChangePasswordError(isChineseDesktopUiLocale(locale) ? '新密码至少需要 6 位。' : 'New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setChangePasswordError(isChineseDesktopUiLocale(locale) ? '两次输入的新密码不一致。' : 'New password confirmation does not match.');
      return;
    }
    if (newPassword === currentPassword) {
      setChangePasswordError(isChineseDesktopUiLocale(locale) ? '新密码不能与当前密码相同。' : 'New password must be different from the current password.');
      return;
    }

    setChangePasswordSubmitting(true);
    setChangePasswordError(null);
    try {
      await bridge.changePassword({
        currentPassword,
        newPassword
      });
      setIsChangePasswordOpen(false);
      resetChangePasswordForm();
      showAppMessage(isChineseDesktopUiLocale(locale) ? '登录密码已修改。' : 'Password changed.', 'success');
    } catch (changeError) {
      setChangePasswordError(formatChangePasswordError(changeError));
    } finally {
      setChangePasswordSubmitting(false);
    }
  }

  async function refreshPluginResolutionSnapshot() {
    if (!bridge || !isAuthenticated) {
      return;
    }

    setPluginActionState('refreshing');
    setPluginActionError(null);
    try {
      const snapshot = await bridge.getPluginResolutionSnapshot();
      commitPluginResolutionSnapshot(snapshot);
      setPluginActionResult(isChineseDesktopUiLocale(locale) ? '已刷新插件解析快照' : 'Plugin resolution snapshot refreshed');
    } catch (actionError) {
      setPluginActionError(actionError instanceof Error ? actionError.message : 'plugin_resolution_snapshot_failed');
      setPluginActionResult(null);
    } finally {
      setPluginActionState('idle');
    }
  }

  async function handleResolvePluginRegistry() {
    if (!bridge || !isAuthenticated) {
      return;
    }

    setPluginActionState('resolving');
    setPluginActionError(null);
    setPluginActionResult(null);
    try {
      await bridge.resolvePluginRegistry(
        pluginCorrelationId.trim()
          ? {
              correlationId: pluginCorrelationId.trim()
            }
          : undefined
      );
      const snapshot = await bridge.getPluginResolutionSnapshot();
      commitPluginResolutionSnapshot(snapshot);
      setPluginActionResult(isChineseDesktopUiLocale(locale) ? '已触发正式插件解析' : 'Official plugin resolve triggered');
    } catch (actionError) {
      setPluginActionError(actionError instanceof Error ? actionError.message : 'plugin_registry_resolve_failed');
    } finally {
      setPluginActionState('idle');
    }
  }

  async function handleAttachPluginDebugOverride() {
    if (!bridge || !isAuthenticated) {
      return;
    }

    if (!pluginDebugSessionId.trim()) {
      setPluginActionError(isChineseDesktopUiLocale(locale) ? '请输入调试会话 ID' : 'Enter a debug session ID');
      return;
    }

    setPluginActionState('attaching');
    setPluginActionError(null);
    setPluginActionResult(null);
    try {
      await bridge.attachPluginDebugOverride({
        sessionId: pluginDebugSessionId.trim(),
        correlationId: pluginCorrelationId.trim() || undefined
      });
      const snapshot = await bridge.getPluginResolutionSnapshot();
      commitPluginResolutionSnapshot(snapshot);
      setPluginActionResult(isChineseDesktopUiLocale(locale) ? '已挂载调试覆盖' : 'Debug override attached');
    } catch (actionError) {
      setPluginActionError(actionError instanceof Error ? actionError.message : 'plugin_debug_override_attach_failed');
    } finally {
      setPluginActionState('idle');
    }
  }

  async function handleCreatePluginDebugOverride() {
    if (!bridge || !isAuthenticated) {
      return;
    }

    const resolvedPluginId = pluginDebugPluginId.trim() || inferredPluginId;
    const resolvedPlatform = pluginDebugPlatform.trim() || inferredPluginPlatform;
    if (!resolvedPluginId) {
      setPluginActionError(isChineseDesktopUiLocale(locale) ? '请输入插件 ID' : 'Enter a plugin ID');
      return;
    }

    setPluginActionState('creating');
    setPluginActionError(null);
    setPluginActionResult(null);
    try {
      const session = await bridge.createAndAttachPluginDebugOverride({
        pluginId: resolvedPluginId,
        platform: resolvedPlatform || undefined,
        reason: pluginDebugReason.trim() || undefined,
        correlationId: pluginCorrelationId.trim() || undefined
      });
      setPluginDebugSessionId(session.sessionId);
      const snapshot = await bridge.getPluginResolutionSnapshot();
      commitPluginResolutionSnapshot(snapshot);
      setPluginActionResult(isChineseDesktopUiLocale(locale) ? '已创建并挂载调试会话' : 'Debug session created and attached');
    } catch (actionError) {
      setPluginActionError(actionError instanceof Error ? actionError.message : 'plugin_debug_session_create_failed');
    } finally {
      setPluginActionState('idle');
    }
  }

  async function handleClearPluginDebugOverride() {
    if (!bridge || !isAuthenticated) {
      return;
    }

    setPluginActionState('clearing');
    setPluginActionError(null);
    setPluginActionResult(null);
    try {
      const snapshot = await bridge.clearPluginDebugOverride();
      commitPluginResolutionSnapshot(snapshot);
      setPluginActionResult(isChineseDesktopUiLocale(locale) ? '已清除调试覆盖' : 'Debug override cleared');
    } catch (actionError) {
      setPluginActionError(actionError instanceof Error ? actionError.message : 'plugin_debug_override_clear_failed');
    } finally {
      setPluginActionState('idle');
    }
  }

  function handleReset() {
    setUsername('');
    setPassword('');
    clearAppError();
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

  async function persistPlatformAsideWidth(width: number) {
    if (!bridge || !isAuthenticated) {
      return;
    }

    try {
      const localPersistence = await bridge.setPlatformAsideWidth(clampPlatformAsideWidth(width));
      setSummary((current) => (current ? { ...current, localPersistence } : current));
    } catch {
      // keep local UI responsive even if persistence write fails
    }
  }

  async function persistWorkspaceZoomFactor(zoomFactor: number) {
    if (!bridge || !isAuthenticated) {
      return;
    }

    try {
      const localPersistence = await bridge.setWorkspaceZoomFactor(clampWorkspaceZoomFactor(zoomFactor));
      applyLocalPersistenceSnapshot(localPersistence);
    } catch {
      // keep local UI responsive even if persistence write fails
    }
  }

  function handleWorkspaceZoomStep(step: number) {
    if (selectedSection === 'home') {
      return;
    }

    setWorkspaceZoomFactor((current) => {
      const nextZoomFactor = clampWorkspaceZoomFactor(current + step);
      void persistWorkspaceZoomFactor(nextZoomFactor);
      return nextZoomFactor;
    });
  }

  function handleWorkspaceZoomReset() {
    if (selectedSection === 'home') {
      return;
    }

    const nextZoomFactor = DEFAULT_WORKSPACE_ZOOM_FACTOR;
    setWorkspaceZoomFactor(nextZoomFactor);
    void persistWorkspaceZoomFactor(nextZoomFactor);
  }

  async function persistWorkspaceSection(section: WorkspaceSection) {
    if (!bridge || !isAuthenticated) {
      return;
    }

    try {
      const localPersistence = await bridge.setWorkspaceSection(section);
      setSummary((current) => (current ? { ...current, localPersistence } : current));
    } catch {
      // keep local UI responsive even if persistence write fails
    }
  }

  async function handleOpenDefaultCustomerLanguagePicker() {
    if (!bridge || !isAuthenticated) {
      return;
    }

    const nextValue = await bridge.openLanguagePicker({
      locale,
      field: 'defaultCustomer',
      selectedValue: defaultCustomerLanguage || undefined,
      theme: colorMode
    });

    if (nextValue === null) {
      return;
    }

    try {
      const localPersistence = await bridge.setDefaultCustomerLanguage(nextValue);
      applyLocalPersistenceSnapshot(localPersistence);
    } catch (saveError) {
      showAppError(saveError instanceof Error ? saveError.message : 'default customer language save failed');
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

  function handlePlatformAsideResizeMouseDown(event: ReactMouseEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    cleanupDragListeners(platformAsideResizeCleanupRef);

    isResizingPlatformAsideRef.current = true;
    const startX = event.clientX;
    const originWidth = platformAsideWidth;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const nextWidth = clampPlatformAsideWidth(originWidth - (moveEvent.clientX - startX));
      setPlatformAsideWidth(nextWidth);
    };

    const handleMouseUp = () => {
      isResizingPlatformAsideRef.current = false;
      cleanupDragListeners(platformAsideResizeCleanupRef);
      void persistPlatformAsideWidth(platformAsideWidthRef.current);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    platformAsideResizeCleanupRef.current = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }

  function applyLocalPersistenceSnapshot(localPersistence: DesktopLocalPersistenceSnapshotV1) {
    setRestoredLocalPersistence(localPersistence);
    setSummary((current) => (current ? { ...current, localPersistence } : current));
  }

  async function openPlatformPortDialogWindow(dialog: DesktopPlatformPortDialogStateV1, instance?: DesktopPlatformInstanceV1) {
    if (!bridge) {
      return;
    }

    const nextIndex = (platformInstanceMap.get(dialog.platformId)?.length ?? 0) + 1;
    const defaultPortDraft = resolveDefaultPortDraft(dialog.platformId, resolvePlatformLabel(dialog.platformId), nextIndex);
    const defaultProxyMode = restoredLocalPersistence?.workspacePreference?.defaultProxyAssignmentMode ?? 'direct';
    const enabledSocialProxies = restoredLocalPersistence?.socialProxies?.filter((proxy) => proxy.enabled) ?? [];
    if (!instance && defaultProxyMode === 'auto' && enabledSocialProxies.length > 0) {
      defaultPortDraft.proxyAssignmentMode = 'auto';
      defaultPortDraft.proxyMode = 'inherit-client';
    }
    const payload: DesktopPlatformPortDialogPayloadV1 & { theme: DesktopWindowTheme } = {
      locale,
      theme: colorMode,
      dialog,
      platformLabel: resolvePlatformLabel(dialog.platformId),
      draft: instance ? mapInstanceToPortDraft(instance) : defaultPortDraft,
      socialProxies: restoredLocalPersistence?.socialProxies ?? summary?.localPersistence?.socialProxies ?? []
    };

    const result = await bridge.openPlatformPortDialog(payload);
    if (!result) {
      return;
    }

    applyLocalPersistenceSnapshot(result.localPersistence);
    if (result.selectedSection) {
      setSelectedSection(result.selectedSection);
    }
    if (typeof result.selectedPlatform === 'string' && result.selectedPlatform.length > 0) {
      setSelectedPlatform(result.selectedPlatform);
    }
    if (typeof result.selectedInstanceId !== 'undefined') {
      setSelectedInstanceId(result.selectedInstanceId);
    }
  }

  function openCreatePlatformPortDialog(platformId: string) {
    void openPlatformPortDialogWindow({ type: 'create', platformId });
  }

  function openEditPlatformPortDialog(instance: DesktopPlatformInstanceV1) {
    void openPlatformPortDialogWindow({ type: 'edit', instanceId: instance.instanceId, platformId: instance.platform }, instance);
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

  function markManualWorkspaceSelection() {
    if (currentWorkspaceUserId) {
      workspaceSelectionRestoredForUserRef.current = currentWorkspaceUserId;
    }
    workspaceBrowserRestoreKickKeyRef.current = null;
  }

  function openPlatformWorkspace(platformId: string) {
    markManualWorkspaceSelection();
    const rememberedInstanceId = platformSelectionMemoryRef.current[platformId];
    const visibleInstances = (platformInstanceMap.get(platformId) ?? []).filter(shouldShowPlatformInstanceInSecondaryNav);
    const nextInstanceId =
      rememberedInstanceId && visibleInstances.some((instance) => instance.instanceId === rememberedInstanceId)
        ? rememberedInstanceId
        : null;

    setSelectedPlatform(platformId);
    setSelectedInstanceId(nextInstanceId);
    setSelectedSection('platform');
    setExpandedPrimaryPlatformMap((current) => ({ ...current, [platformId]: true }));
    void persistWorkspaceSection('platform');
  }

  function openPlatformHomeFromPrimary(platformId: string) {
    markManualWorkspaceSelection();
    setSelectedPlatform(platformId);
    setSelectedInstanceId(null);
    setSelectedSection('platform');
    setFloatingNav(null);
    setExpandedPrimaryPlatformMap((current) => ({ ...current, [platformId]: true }));
    void persistWorkspaceSection('platform');
  }

  function openPlatformInstanceFromPrimary(instance: DesktopPlatformInstanceV1) {
    markManualWorkspaceSelection();
    setSelectedPlatform(instance.platform);
    setSelectedInstanceId(instance.instanceId);
    setSelectedSection('platform');
    setFloatingNav(null);
    setExpandedPrimaryPlatformMap((current) => ({ ...current, [instance.platform]: true }));
    void persistWorkspaceSection('platform');
  }

  function openHomeWorkspaceTab(tabId: HomeWorkspaceTabID) {
    markManualWorkspaceSelection();
    setActiveHomeWorkspaceTabId(tabId);
    setSelectedSection('home');
    setFloatingNav(null);
    void persistWorkspaceSection('home');
  }

  function closeHomeWorkspaceTab(tabId: HomeWorkspaceTabID) {
    if (tabId === HOME_WORKSPACE_DEFAULT_TAB_ID) {
      return;
    }

    const nextTabs = homeWorkspaceTabs.filter((tab) => tab.id !== tabId);
    setHomeWorkspaceTabs(nextTabs.length ? nextTabs : HOME_WORKSPACE_BASE_TABS);

    if (activeHomeWorkspaceTabId === tabId) {
      const closedIndex = homeWorkspaceTabs.findIndex((tab) => tab.id === tabId);
      const fallbackId =
        nextTabs[closedIndex - 1]?.id ??
        nextTabs[closedIndex]?.id ??
        HOME_WORKSPACE_DEFAULT_TAB_ID;
      setActiveHomeWorkspaceTabId(fallbackId);
    }
  }

  function openWorkbenchTool(tool: WorkbenchTool) {
    const effectiveTool: WorkbenchTool = tool === 'contacts' ? 'teams' : tool;
    if (effectiveTool === 'quick-phrase' && quickPhraseCapability?.status === 'uninstalled') {
      return;
    }

    const tabId = buildHomeWorkspaceToolTabId(effectiveTool);
    setHomeWorkspaceTabs((current) =>
      current.some((tab) => tab.id === tabId)
        ? current
        : [
            ...current,
            {
              id: tabId,
              tool: effectiveTool,
              closable: true
            }
          ]
    );
    openHomeWorkspaceTab(tabId);
    if (effectiveTool === "proxy-management") {
      window.requestAnimationFrame(() => {
        homeProxyPanelRef.current?.scrollTo({ top: 0, left: 0 });
      });
    }
  }

  function openHomeWorkspace() {
    openHomeWorkspaceTab(HOME_WORKSPACE_DEFAULT_TAB_ID);
  }

  function openUserWorkspace() {
    markManualWorkspaceSelection();
    setSelectedSection('user');
    setFloatingNav(null);
    void persistWorkspaceSection('user');
  }

  function openSettingsWorkspace() {
    openWorkbenchTool('settings');
  }

  function openTeamsWorkspace() {
    markManualWorkspaceSelection();
    setSelectedSection('teams');
    setFloatingNav(null);
    void persistWorkspaceSection('teams');
  }

  function normalizeDesktopBridgeError(error: unknown) {
    const raw = error instanceof Error ? error.message : String(error ?? '');
    return raw
      .replace(/^Error invoking remote method '[^']+':\s*/i, '')
      .replace(/^Error:\s*/i, '')
      .replace(/^TypeError:\s*/i, '')
      .trim() || 'request_failed';
  }

  function formatLoginRequestError(error: unknown) {
    const message = normalizeDesktopBridgeError(error);
    const lower = message.toLowerCase();
    if (
      lower.includes('fetch failed') ||
      lower.includes('failed to fetch') ||
      lower.includes('networkerror') ||
      lower.includes('network error') ||
      lower.includes('econnrefused') ||
      lower.includes('etimedout') ||
      lower.includes('timeout') ||
      lower.includes('could not connect') ||
      lower.includes('connect')
    ) {
      return isChineseDesktopUiLocale(locale)
        ? '无法连接登录服务，请检查网络、代理设置或业务服务地址后重试。'
        : 'Cannot reach the sign-in service. Check network, proxy settings, or service URL and try again.';
    }
    return message || copy.loginFailed;
  }

  function isAuthSessionExpiredError(error: unknown) {
    const message = normalizeDesktopBridgeError(error).toLowerCase();
    return (
      message.includes('auth_session_expired') ||
      message.includes('auth_required') ||
      message.includes('auth_invalid_token') ||
      message.includes('authorization token is invalid') ||
      message.includes('invalid token') ||
      message.includes('token is invalid') ||
      message.includes('unauthorized')
    );
  }

  function authSessionExpiredMessage() {
    return isChineseDesktopUiLocale(locale)
      ? '登录已过期，请重新登录。'
      : 'Your session has expired. Please sign in again.';
  }

  function isTeamServiceUnavailableError(error: unknown) {
    const message = normalizeDesktopBridgeError(error).toLowerCase();
    return (
      message.includes('gateway_org_upstream_unavailable') ||
      message.includes('gateway_auth_upstream_unavailable') ||
      message.includes('org_service_auth_unavailable') ||
      message.includes('org_service_auth_failed') ||
      message.includes('org_service_unreachable') ||
      message.includes('fetch failed') ||
      message.includes('failed to fetch') ||
      message.includes('networkerror') ||
      message.includes('network error') ||
      message.includes('upstream_unavailable') ||
      message.includes('service unavailable') ||
      message.includes('econnrefused') ||
      message.includes('502') ||
      message.includes('503') ||
      message.includes('504')
    );
  }

  function formatTeamRequestError(error: unknown) {
    const message = normalizeDesktopBridgeError(error);
    const lower = message.toLowerCase();
    if (lower.includes('invalid_argument')) {
      return isChineseDesktopUiLocale(locale)
        ? '参数不完整：如果是新账号，请填写初始密码。'
        : 'Invalid input: enter an initial password when creating a new account.';
    }
    if (lower.includes('org_forbidden') || lower.includes('forbidden')) {
      return isChineseDesktopUiLocale(locale) ? '当前账号没有执行该团队操作的权限。' : 'You do not have permission for this team action.';
    }
    if (lower.includes('org_team_not_found')) {
      return isChineseDesktopUiLocale(locale) ? '团队不存在或已不可见，请刷新团队列表。' : 'The team is no longer available. Refresh the list.';
    }
    if (lower.includes('org_team_conflict')) {
      return isChineseDesktopUiLocale(locale) ? '团队或成员状态已变化，请刷新后重试。' : 'The team or member state changed. Refresh and try again.';
    }
    if (lower.includes('org_service_route_not_found') || lower.includes('404 page not found')) {
      return isChineseDesktopUiLocale(locale)
        ? '组织服务地址未配置或网关未接入组织服务，请检查 KT4_ORG_SERVICE_URL。'
        : 'Organization service route is unavailable. Check KT4_ORG_SERVICE_URL.';
    }
    if (lower.includes('org_service_auth_unavailable') || lower.includes('org_service_auth_failed')) {
      return isChineseDesktopUiLocale(locale)
        ? '团队服务暂时无法使用当前登录态，已降级为只读，不影响登录。'
        : 'Team service cannot use the current session. It is degraded to read-only and will not affect sign-in.';
    }
    if (lower.includes('org_service_unreachable') || lower.includes('fetch failed') || lower.includes('failed to fetch')) {
      return isChineseDesktopUiLocale(locale)
        ? '组织服务暂不可达，团队管理已降级，不影响登录和其它功能。'
        : 'Organization service is unreachable. Team management is degraded and will not affect sign-in or other features.';
    }
    if (isTeamServiceUnavailableError(error)) {
      return isChineseDesktopUiLocale(locale)
        ? '组织服务暂不可用，当前仅展示已加载团队数据。'
        : 'Organization service is unavailable. Showing loaded team data only.';
    }
    return message;
  }

  async function handleTeamRequestError(error: unknown) {
    if (!isAuthSessionExpiredError(error)) {
      return false;
    }

    setTeamOverview(createEmptyTeamOverview());
    setTeamMembers([]);
    setSelectedTeamId(null);
    setTeamError(null);
    setTeamReadOnly(false);
    commitSummary(null);
    commitPluginResolutionSnapshot(null);
    setPluginActionError(null);
    setPluginActionResult(null);

    if (bridge) {
      try {
        const snapshot = await bridge.getAuthSnapshot();
        if (snapshot.status === 'authenticated') {
          await handleLogout();
        } else {
          commitAuth(snapshot);
        }
      } catch {
        await handleLogout();
      }
    }

    showAppError(authSessionExpiredMessage());
    return true;
  }

  async function loadMyTeams(preferredTeamId?: string, preferredSection?: TeamSection) {
    if (!bridge || !isAuthenticated) {
      return;
    }

    setTeamLoading(true);
    setTeamError(null);
    try {
      const overview = normalizeTeamOverview(await bridge.getMyTeamOverview());
      const section = preferredSection ?? selectedTeamSection;
      const items = resolveTeamSectionItems(overview, section);
      setTeamOverview(overview);
      setTeamReadOnly(false);
      if (preferredSection) {
        setSelectedTeamSection(preferredSection);
      }
      setSelectedTeamId((current) => {
        if (preferredTeamId && items.some((item) => item.id === preferredTeamId)) {
          return preferredTeamId;
        }
        if (current && items.some((item) => item.id === current)) {
          return current;
        }
        return items[0]?.id ?? null;
      });
    } catch (teamLoadError) {
      if (!(await handleTeamRequestError(teamLoadError))) {
        if (isTeamServiceUnavailableError(teamLoadError)) {
          setTeamReadOnly(true);
        }
        setTeamError(formatTeamRequestError(teamLoadError));
      }
    } finally {
      setTeamLoading(false);
    }
  }

  async function loadTeamMembers(teamId: string) {
    if (!bridge || !isAuthenticated || !teamId) {
      return;
    }

    setTeamMemberLoading(true);
    setTeamError(null);
    try {
      const [detail, members] = await Promise.all([
        bridge.getMyTeamDetail({ teamId }),
        bridge.listMyTeamMembers({ teamId })
      ]);
      setTeamOverview((current) => mergeTeamIntoOverview(current, detail.team));
      setTeamMembers(Array.isArray(detail.members) ? detail.members : members);
      setTeamReadOnly(false);
    } catch (memberLoadError) {
      setTeamMembers([]);
      if (!(await handleTeamRequestError(memberLoadError))) {
        if (isTeamServiceUnavailableError(memberLoadError)) {
          setTeamReadOnly(true);
        }
        setTeamError(formatTeamRequestError(memberLoadError));
      }
    } finally {
      setTeamMemberLoading(false);
    }
  }

  async function handleCreateTeam() {
    if (!bridge || !isAuthenticated) {
      return;
    }

    const name = teamCreateName.trim();
    if (!name) {
      setTeamError(isChineseDesktopUiLocale(locale) ? '请输入团队名称' : 'Enter a team name');
      return;
    }

    setTeamLoading(true);
    setTeamError(null);
    try {
      const detail = await bridge.createMyTeam({ name });
      setTeamCreateName('');
      await loadMyTeams(detail.team.id, 'created');
    } catch (createError) {
      if (!(await handleTeamRequestError(createError))) {
        if (isTeamServiceUnavailableError(createError)) {
          setTeamReadOnly(true);
        }
        setTeamError(formatTeamRequestError(createError));
      }
    } finally {
      setTeamLoading(false);
    }
  }

  async function handleAddTeamMember() {
    if (!bridge || !isAuthenticated || !selectedTeamId) {
      return;
    }

    const usernameValue = teamMemberUsername.trim();
    const passwordValue = teamMemberInitialPassword.trim();
    if (!usernameValue) {
      setTeamError(isChineseDesktopUiLocale(locale) ? '请输入成员账号' : 'Enter a username');
      return;
    }

    const displayNameValue = teamMemberDisplayName.trim();
    const request: DesktopTeamMemberAddRequestV1 = {
      teamId: selectedTeamId,
      username: usernameValue,
      teamRole: 'member'
    };
    if (displayNameValue) {
      request.displayName = displayNameValue;
    }
    if (passwordValue) {
      request.initialPassword = passwordValue;
    }

    setTeamMemberLoading(true);
    setTeamError(null);
    try {
      await bridge.addMyTeamMember(request);
      setTeamMemberUsername('');
      setTeamMemberDisplayName('');
      setTeamMemberInitialPassword('');
      await Promise.all([loadMyTeams(), loadTeamMembers(selectedTeamId)]);
    } catch (addError) {
      if (!(await handleTeamRequestError(addError))) {
        if (isTeamServiceUnavailableError(addError)) {
          setTeamReadOnly(true);
        }
        setTeamError(formatTeamRequestError(addError));
      }
    } finally {
      setTeamMemberLoading(false);
    }
  }

  async function handleSetTeamMemberRole(member: DesktopTeamMemberV1, role: DesktopTeamRoleV1) {
    if (!bridge || !isAuthenticated || !selectedTeamId) {
      return;
    }

    setTeamMemberLoading(true);
    setTeamError(null);
    try {
      await bridge.setMyTeamMemberRole({
        teamId: selectedTeamId,
        userId: member.userId,
        role
      });
      await loadTeamMembers(selectedTeamId);
    } catch (roleError) {
      if (!(await handleTeamRequestError(roleError))) {
        if (isTeamServiceUnavailableError(roleError)) {
          setTeamReadOnly(true);
        }
        setTeamError(formatTeamRequestError(roleError));
      }
    } finally {
      setTeamMemberLoading(false);
    }
  }

  async function handleRemoveTeamMember(member: DesktopTeamMemberV1) {
    if (!bridge || !isAuthenticated || !selectedTeamId) {
      return;
    }

    setTeamMemberLoading(true);
    setTeamError(null);
    try {
      await bridge.removeMyTeamMember({
        teamId: selectedTeamId,
        userId: member.userId
      });
      await Promise.all([loadMyTeams(), loadTeamMembers(selectedTeamId)]);
    } catch (removeError) {
      if (!(await handleTeamRequestError(removeError))) {
        if (isTeamServiceUnavailableError(removeError)) {
          setTeamReadOnly(true);
        }
        setTeamError(formatTeamRequestError(removeError));
      }
    } finally {
      setTeamMemberLoading(false);
    }
  }

  function triggerPrimaryNavPointerIntent(key: string, action: () => void) {
    primaryNavPointerIntentRef.current = key;
    window.setTimeout(() => {
      if (primaryNavPointerIntentRef.current === key) {
        primaryNavPointerIntentRef.current = null;
      }
    }, 350);
    action();
  }

  function consumePrimaryNavClickIntent(key: string) {
    if (primaryNavPointerIntentRef.current === key) {
      primaryNavPointerIntentRef.current = null;
      return true;
    }
    return false;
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

  const supportedPlatformMap = new Map(SUPPORTED_PLATFORMS.map((platform) => [platform.id, platform]));
  const resolvePlatformLabel = (platformId: string) => supportedPlatformMap.get(platformId)?.label ?? platformId;
  const normalizeAccountIdentityText = (value?: string | null) => value?.trim() ?? '';
  const isGenericPlatformIdentityName = (platformId: string, value?: string | null) => {
    const normalized = normalizeAccountIdentityText(value);
    if (!normalized) {
      return true;
    }

    const normalizedLower = normalized.toLowerCase();
    if (
      [
        'light',
        'dark',
        'theme',
        'system',
        'default',
        'auto',
        'true',
        'false',
        'null',
        'undefined'
      ].includes(normalizedLower)
    ) {
      return true;
    }
    const platformLabelLower = resolvePlatformLabel(platformId).trim().toLowerCase();
    if (!platformLabelLower) {
      return false;
    }

    if (
      normalizedLower === platformLabelLower ||
      normalizedLower === `${platformLabelLower} port` ||
      normalizedLower === `${platformLabelLower} 端口`
    ) {
      return true;
    }

    const suffix = normalizedLower.startsWith(`${platformLabelLower} `)
      ? normalizedLower.slice(platformLabelLower.length + 1).trim()
      : '';
    return Boolean(suffix && /^\d+$/.test(suffix));
  };
  const firstMeaningfulAccountIdentityText = (platformId: string, values: Array<string | null | undefined>) => {
    for (const value of values) {
      const normalized = normalizeAccountIdentityText(value);
      if (normalized && !isGenericPlatformIdentityName(platformId, normalized)) {
        return normalized;
      }
    }

    return null;
  };
  const resolvePlatformAccountIdentityDisplay = (
    instance: DesktopPlatformInstanceV1,
    observedState: ObservedPluginPlatformState | null | undefined,
    effectiveStatus: DesktopPlatformInstanceV1['status']
  ) => {
    const socialName = firstMeaningfulAccountIdentityText(instance.platform, [
      observedState?.identity?.displayName,
      observedState?.identity?.username,
      instance.cachedDisplayName
    ]);
    const isTelegramPlatform = instance.platform === 'telegram' || instance.platform === 'telegram-cn';
    const socialUserIdCandidates = isTelegramPlatform
      ? [
          observedState?.identity?.phone,
          observedState?.identity?.username,
          instance.cachedUid,
          observedState?.identity?.uid,
          observedState?.identity?.accountId
        ]
      : [
          observedState?.identity?.uid,
          observedState?.identity?.username,
          observedState?.identity?.phone,
          instance.cachedUid,
          observedState?.identity?.accountId
        ];
    const socialUserId = firstMeaningfulAccountIdentityText(instance.platform, socialUserIdCandidates);
    const title = socialName ?? socialUserId ?? instance.instanceId;
    const subtitle = socialUserId && socialUserId !== title ? socialUserId : resolveInstanceStatusLabel(effectiveStatus);

    return {
      title,
      subtitle,
      socialName,
      socialUserId,
      avatarName: socialName ?? title,
      avatarLetters: buildUserAvatarLetters(socialName ?? observedState?.identity?.username ?? instance.cachedDisplayName ?? title),
      avatarUid: socialUserId ?? observedState?.identity?.uid ?? instance.cachedUid ?? instance.instanceId
    };
  };
  const localInstances = effectiveLocalPersistence?.instances ?? [];
  const activeLocalInstances = localInstances.filter((instance) => instance.status !== 'archived' && !instance.archivedAt);
  const platformInstanceMap = new Map<string, DesktopPlatformInstanceV1[]>();
  for (const instance of activeLocalInstances) {
    const existing = platformInstanceMap.get(instance.platform) ?? [];
    existing.push(instance);
    platformInstanceMap.set(instance.platform, existing);
  }
  for (const instances of platformInstanceMap.values()) {
    instances.sort((left, right) => left.sortOrder - right.sortOrder);
  }
  const registeredPlatforms = Array.from(platformInstanceMap.keys());
  const primaryNavPlatformInstanceMap = new Map<string, DesktopPlatformInstanceV1[]>();
  for (const [platformId, instances] of platformInstanceMap.entries()) {
    const visibleInstances = instances.filter(shouldShowPlatformInstanceInSecondaryNav);
    if (visibleInstances.length > 0) {
      primaryNavPlatformInstanceMap.set(platformId, visibleInstances);
    }
  }
  const primaryNavPlatformIds = Array.from(primaryNavPlatformInstanceMap.keys());
  const primaryNavPlatformIdSet = new Set(primaryNavPlatformIds);
  const selectedPlatformAllInstances = platformInstanceMap.get(selectedPlatform) ?? [];
  const selectedPlatformVisibleInstances = selectedPlatformAllInstances.filter(shouldShowPlatformInstanceInSecondaryNav);

  async function promotePlatformInstanceToNav(instance: DesktopPlatformInstanceV1) {
    if (!bridge) {
      return;
    }

    const localPersistence = await bridge.setPlatformInstanceNavVisibility({
      instanceId: instance.instanceId,
      navVisible: true
    });
    const activatedLocalPersistence = await bridge.activatePlatformInstance({
      platform: instance.platform,
      instanceId: instance.instanceId
    });
    applyLocalPersistenceSnapshot(activatedLocalPersistence ?? localPersistence);
    workspaceBrowserRestoreKickKeyRef.current = null;
    setSelectedSection('platform');
    setSelectedPlatform(instance.platform);
    setSelectedInstanceId(instance.instanceId);
    setWorkspaceBrowserStateRefreshNonce((current) => current + 1);
    closeFloatingNav(true);
  }

  async function releasePlatformInstanceToHomepage(instance: DesktopPlatformInstanceV1) {
    if (!bridge) {
      return;
    }

    const localPersistence = await bridge.releasePlatformInstance({
      instanceId: instance.instanceId
    });
    applyLocalPersistenceSnapshot(localPersistence);
    setSelectedSection('platform');
    setSelectedPlatform(instance.platform);
    if (selectedInstanceId === instance.instanceId) {
      setSelectedInstanceId(null);
    }
    closeFloatingNav(true);
  }

  async function archivePlatformInstanceFromHomepage(instance: DesktopPlatformInstanceV1) {
    if (!bridge) {
      return;
    }

    const localPersistence = await bridge.archivePlatformInstance({
      instanceId: instance.instanceId
    });
    applyLocalPersistenceSnapshot(localPersistence);
    setSelectedSection('platform');
    setSelectedPlatform(instance.platform);
    if (selectedInstanceId === instance.instanceId) {
      setSelectedInstanceId(null);
    }
    closeFloatingNav(true);
  }

  async function refreshPlatformInstanceView(instance: DesktopPlatformInstanceV1) {
    if (!bridge) {
      return;
    }

    const localPersistence = await bridge.refreshPlatformInstance({
      platform: instance.platform,
      instanceId: instance.instanceId
    });
    applyLocalPersistenceSnapshot(localPersistence);
    setSelectedSection('platform');
    setSelectedPlatform(instance.platform);
    setSelectedInstanceId(instance.instanceId);
    workspaceBrowserRestoreKickKeyRef.current = null;
    setWorkspaceBrowserStateRefreshNonce((current) => current + 1);
    closeFloatingNav(true);
  }

  useEffect(() => {
    if (!isAuthenticated) {
      workspaceSelectionRestoredForUserRef.current = null;
      workspaceBrowserRestoreKickKeyRef.current = null;
      return;
    }

    const currentUserId = auth?.userId ?? effectiveLocalPersistence?.currentUserId ?? null;
    if (
      currentUserId &&
      workspaceSelectionRestoredForUserRef.current &&
      workspaceSelectionRestoredForUserRef.current !== currentUserId
    ) {
      workspaceSelectionRestoredForUserRef.current = null;
      workspaceBrowserRestoreKickKeyRef.current = null;
    }
  }, [auth?.userId, isAuthenticated, effectiveLocalPersistence?.currentUserId]);

  useEffect(() => {
    if (!isAuthenticated || !registeredPlatforms.length) {
      return;
    }

    const currentUserId = auth?.userId ?? effectiveLocalPersistence?.currentUserId ?? null;
    if (!currentUserId || workspaceSelectionRestoredForUserRef.current === currentUserId) {
      return;
    }

    workspaceSelectionRestoredForUserRef.current = currentUserId;

    const lastSection = effectiveWorkspacePreference?.lastSection ?? 'home';
    if (lastSection === 'settings' || lastSection === 'teams') {
      const restoredTool: WorkbenchTool = lastSection === 'teams' ? 'teams' : 'settings';
      const settingsTabId = buildHomeWorkspaceToolTabId(restoredTool);
      setHomeWorkspaceTabs((current) =>
        current.some((tab) => tab.id === settingsTabId)
          ? current
          : [
              ...current,
              {
                id: settingsTabId,
                tool: restoredTool,
                closable: true
              }
            ]
      );
      setSelectedSection('home');
      setActiveHomeWorkspaceTabId(settingsTabId);
      return;
    }

    if (lastSection === 'home' || lastSection === 'user') {
      setSelectedSection('home');
      setActiveHomeWorkspaceTabId(HOME_WORKSPACE_DEFAULT_TAB_ID);
      return;
    }

    const lastPlatform = effectiveWorkspacePreference?.lastPlatform;
    if (!lastPlatform || !SUPPORTED_PLATFORM_IDS.has(lastPlatform)) {
      return;
    }

    const candidateInstances = primaryNavPlatformInstanceMap.get(lastPlatform) ?? [];
    if (candidateInstances.length === 0) {
      setSelectedSection('home');
      setActiveHomeWorkspaceTabId(HOME_WORKSPACE_DEFAULT_TAB_ID);
      return;
    }

    const preferredInstanceId = effectiveWorkspacePreference?.lastInstanceId ?? null;
    const targetInstanceId =
      preferredInstanceId && candidateInstances.some((instance) => instance.instanceId === preferredInstanceId)
        ? preferredInstanceId
        : null;

    setSelectedSection('platform');
    setSelectedPlatform(lastPlatform);
    setSelectedInstanceId(targetInstanceId);
  }, [
    auth?.userId,
    isAuthenticated,
    platformInstanceMap,
    primaryNavPlatformInstanceMap,
    registeredPlatforms,
    effectiveLocalPersistence?.currentUserId,
    effectiveWorkspacePreference?.lastInstanceId,
    effectiveWorkspacePreference?.lastSection,
    effectiveWorkspacePreference?.lastPlatform
  ]);

  useEffect(() => {
    if (!primaryNavPlatformIds.length) {
      return;
    }
    if (!SUPPORTED_PLATFORM_IDS.has(selectedPlatform) || !primaryNavPlatformIdSet.has(selectedPlatform)) {
      setSelectedPlatform(primaryNavPlatformIds[0]);
    }
  }, [primaryNavPlatformIdSet, primaryNavPlatformIds, selectedPlatform]);

  useEffect(() => {
    if (selectedSection !== 'platform') {
      return;
    }
    if (selectedPlatform && primaryNavPlatformIdSet.has(selectedPlatform)) {
      return;
    }
    if (primaryNavPlatformIds.length > 0) {
      setSelectedPlatform(primaryNavPlatformIds[0]);
      return;
    }
    setSelectedInstanceId(null);
    setSelectedSection('home');
    setActiveHomeWorkspaceTabId(HOME_WORKSPACE_DEFAULT_TAB_ID);
  }, [primaryNavPlatformIdSet, primaryNavPlatformIds, selectedPlatform, selectedSection]);

  useEffect(() => {
    if (selectedInstanceId && !selectedPlatformVisibleInstances.some((instance) => instance.instanceId === selectedInstanceId)) {
      setSelectedInstanceId(null);
    }
  }, [selectedInstanceId, selectedPlatformVisibleInstances]);

  useEffect(() => {
    if (selectedSection !== 'platform' || !selectedPlatform) {
      return;
    }

    platformSelectionMemoryRef.current[selectedPlatform] = selectedInstanceId ?? null;
  }, [selectedInstanceId, selectedPlatform, selectedSection]);

  const selectedInstance =
    selectedPlatformVisibleInstances.find((instance) => instance.instanceId === selectedInstanceId) ??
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
    if (selectedSection !== 'platform' || !selectedInstance) {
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
  }, [selectedSection, selectedInstance?.instanceId]);

  useEffect(() => {
    if (!bridge) {
      return;
    }

    const floatingNavOffsetWidth =
      selectedSection === 'platform' && secondaryNavMode === 'floating' && floatingNav && floatingNav.section !== 'platform'
        ? secondaryNavWidth
        : 0;
    const effectiveBounds =
      floatingNavOffsetWidth > 0
        ? {
            x: platformHostBounds.x + floatingNavOffsetWidth,
            y: platformHostBounds.y,
            width: Math.max(0, platformHostBounds.width - floatingNavOffsetWidth),
            height: platformHostBounds.height
          }
        : platformHostBounds;

    if (!isAuthenticated || selectedSection !== 'platform' || !selectedInstance) {
      workspaceBrowserStateRequestIdRef.current += 1;
      void bridge.setWorkspaceBrowserState({ requestId: workspaceBrowserStateRequestIdRef.current, visible: false });
      return;
    }

    if (effectiveBounds.width <= 0 || effectiveBounds.height <= 0) {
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
    platformHostBounds.x,
    platformHostBounds.y,
    platformHostBounds.width,
    platformHostBounds.height,
    workspaceBrowserStateRefreshNonce
  ]);

  useEffect(() => {
    if (!isAuthenticated || selectedSection !== 'platform' || !selectedInstance) {
      workspaceBrowserRestoreKickKeyRef.current = null;
      return;
    }

    if (platformHostBounds.width <= 0 || platformHostBounds.height <= 0) {
      return;
    }

    const kickKey = `${selectedPlatform}:${selectedInstance.instanceId}:${platformHostBounds.width}x${platformHostBounds.height}`;
    if (workspaceBrowserRestoreKickKeyRef.current === kickKey) {
      return;
    }

    workspaceBrowserRestoreKickKeyRef.current = kickKey;
    const retryDelays = [220, 720, 1600];
    const timers = retryDelays.map((delay) =>
      window.setTimeout(() => {
        setWorkspaceBrowserStateRefreshNonce((current) => current + 1);
      }, delay)
    );

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [
    isAuthenticated,
    selectedInstance?.instanceId,
    selectedPlatform,
    selectedSection,
    platformHostBounds.width,
    platformHostBounds.height
  ]);

  const selectedPlugin = summary?.plugins.find((plugin) => plugin.platform === selectedPlatform) ?? null;
  const selectedRuntimePlatformLabel = resolvePlatformLabel(selectedPlatform);
  const networkLogEntries = isNetworkLogOpen ? (networkLogSnapshot?.entries ?? []) : [];
  const networkLogSearchKeyword = networkLogSearch.trim().toLowerCase();
  const filteredNetworkLogEntries = useMemo(() => {
    if (!isNetworkLogOpen) {
      return [];
    }

    return networkLogEntries
      .filter((entry) => matchesNetworkLogFilter(entry, networkLogFilter))
      .filter((entry) => {
        if (!networkLogSearchKeyword) {
          return true;
        }
        return [
          entry.method,
          entry.url,
          entry.serviceName,
          entry.status === undefined ? undefined : String(entry.status),
          entry.error,
          entry.traceId,
          entry.correlationId
        ]
          .filter(Boolean)
          .some((value) => `${value}`.toLowerCase().includes(networkLogSearchKeyword));
      })
      .slice()
      .reverse();
  }, [isNetworkLogOpen, networkLogEntries, networkLogFilter, networkLogSearchKeyword]);
  const visibleNetworkLogEntries = useMemo(
    () => filteredNetworkLogEntries.slice(0, NETWORK_LOG_RENDER_LIMIT),
    [filteredNetworkLogEntries]
  );
  const selectedNetworkLogEntry =
    filteredNetworkLogEntries.find((entry) => entry.id === selectedNetworkLogId) ??
    visibleNetworkLogEntries[0] ??
    null;
  const visibleNetworkLogEntry =
    networkLogRedactionEnabled && selectedNetworkLogEntry ? redactNetworkLogEntry(selectedNetworkLogEntry) : selectedNetworkLogEntry;
  const visibleNetworkLogUrl = visibleNetworkLogEntry ? parseNetworkLogUrl(visibleNetworkLogEntry.url) : null;
  const visibleNetworkLogOverviewRows = visibleNetworkLogEntry ? buildNetworkLogOverviewRows(visibleNetworkLogEntry, locale) : [];
  const visibleNetworkLogTraceRows = visibleNetworkLogEntry ? buildNetworkLogTraceRows(visibleNetworkLogEntry, locale) : [];
  const handleCopyNetworkLogDetail = async () => {
    const text = buildNetworkLogDetailCopyText(networkLogActiveTab, visibleNetworkLogEntry, locale);
    if (!text) {
      return;
    }
    try {
      await copyTextToClipboard(text);
      showAppMessage(isChineseDesktopUiLocale(locale) ? '网络日志已复制' : 'Network log copied', 'success');
    } catch {
      showAppMessage(isChineseDesktopUiLocale(locale) ? '复制网络日志失败' : 'Failed to copy network log', 'error');
    }
  };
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
  const normalizeUnreadCount = (value?: number | null) =>
    typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  const formatUnreadCount = (count: number) => (count > 99 ? '99+' : String(count));
  const observedPlatformStateByInstance = new Map<string, ObservedPluginPlatformState>();
  for (const platformState of summary?.pluginObserved?.platforms ?? []) {
    if (!platformState.accountId) {
      continue;
    }
    observedPlatformStateByInstance.set(`${platformState.targetPlatform}:${platformState.accountId}`, platformState);
  }
  const resolveObservedPlatformInstanceState = (platformId: string, instanceId: string) =>
    observedPlatformStateByInstance.get(`${platformId}:${instanceId}`) ?? null;
  const resolvePlatformInstanceUnreadCount = (platformId: string, instanceId: string) =>
    normalizeUnreadCount(resolveObservedPlatformInstanceState(platformId, instanceId)?.unreadCount);
  const platformUnreadCountMap = new Map<string, number>();
  for (const [platformId, instances] of platformInstanceMap.entries()) {
    platformUnreadCountMap.set(
      platformId,
      instances
        .filter(shouldShowPlatformInstanceInSecondaryNav)
        .reduce((total, instance) => total + resolvePlatformInstanceUnreadCount(platformId, instance.instanceId), 0)
    );
  }
  const renderUnreadCountBadge = (
    count: number,
    variant: 'primary' | 'primary-child' | 'secondary'
  ) =>
    count > 0 ? (
      <span className={`workspace-unread-badge workspace-unread-badge--${variant}`}>{formatUnreadCount(count)}</span>
    ) : null;
  const homeSocialPlatformCards = homePlatformCards.filter((platform) => !TOOL_PLATFORM_IDS.has(platform.id));
  const contactTagPreviewSchema = normalizeContactTagSchemaDraft(
    contactTagSchema ?? buildContactTagPreviewSchema(locale),
    locale
  );
  const tagCenterWorkingSchema = contactTagPreviewSchema;
  const contactTagPreviewSchemaSignature = stableSerialize(normalizeContactTagSchemaDraft(contactTagPreviewSchema, locale));
  const tagCenterSortedGroups = [...tagCenterWorkingSchema.groups].sort((left, right) => left.sortOrder - right.sortOrder);
  const tagCenterEditorSections = [
    ...tagCenterSortedGroups.map((group) => ({
      id: group.id,
      label: group.label,
      groupId: group.id as string | null,
      items: tagCenterWorkingSchema.items
        .filter((item) => (item.groupId ?? '') === group.id)
        .sort((left, right) => left.sortOrder - right.sortOrder)
    })),
    {
      id: 'ungrouped',
      label: isChineseDesktopUiLocale(locale) ? '未分组' : 'Ungrouped',
      groupId: null as string | null,
      items: tagCenterWorkingSchema.items
        .filter((item) => !item.groupId)
        .sort((left, right) => left.sortOrder - right.sortOrder)
    }
  ];
  const tagCenterEditorItemEntries = tagCenterEditorSections.flatMap((section) =>
    section.items.map((item) => ({
      sectionId: section.id,
      sectionLabel: section.label,
      groupId: section.groupId,
      item
    }))
  );
  const tagCenterSelectedItem =
    tagCenterEditorItemEntries.find((entry) => entry.item.id === tagCenterSelectedItemId) ?? null;
  const tagCenterSelectedItemHasOptions = tagCenterSelectedItem
    ? isContactTagOptionItemType(tagCenterSelectedItem.item.itemType)
    : false;
  const tagCenterPreviewSections = buildContactTagPreviewSections(tagCenterWorkingSchema, locale);
  const tagCenterPreviewValueItems = tagCenterWorkingSchema.items.filter(
    (item) => item.isEnabled && isContactTagValueItemType(item.itemType)
  );
  const tagCenterProfileFieldSections = buildTagCenterProfileFieldSections(contactProfileFieldSchemas, locale);
  const tagCenterProfileFieldCount = tagCenterProfileFieldSections.reduce(
    (total, section) => total + section.fields.length,
    0
  );
  const tagCenterHasUnsavedChanges = false;
  const contactTagPreviewSections = buildContactTagPreviewSections(contactTagPreviewSchema, locale);
  const contactTagPreviewValueItems = contactTagPreviewSchema.items.filter(
    (item) => item.isEnabled && isContactTagValueItemType(item.itemType)
  );
  const tagCenterSaveFeedback = buildTagCenterSaveFeedback(
    locale,
    isDevelopmentOrDebugMode,
    tagCenterSaveError,
    tagCenterSaveResult
  );
  const isContactTagSchemaFromService = Boolean(contactTagSchema);
  const contactProfileService =
    summary?.services.find((service) => service.serviceName === 'kt4-contact-profile-service') ??
    summary?.services.find((service) => service.serviceName === 'kt4-contact-profile-service') ??
    null;
  const contactTagMissingServiceCapabilities = (contactProfileService?.missingCapabilities ?? []).filter((capability) =>
    CONTACT_TAG_REQUIRED_SERVICE_CAPABILITIES.includes(capability)
  );
  const isContactTagServiceIncompatible =
    contactProfileService?.status === 'incompatible' || contactTagMissingServiceCapabilities.length > 0;
  const isContactTagServiceUnavailable = contactProfileService?.status === 'unavailable';
  const contactProfileServiceFailureHints = [
    contactProfileService?.lastError ?? '',
    contactProfileError ?? '',
    contactProfileImportError ?? ''
  ]
    .join(' ')
    .toLowerCase();
  const isEffectiveContactProfileServiceUnavailable =
    isContactTagServiceUnavailable ||
    /fetch failed|failed to fetch|failed to connect|econnrefused|couldn't connect|networkerror|network error|operation was aborted|aborterror|not_configured/.test(
      contactProfileServiceFailureHints
    );
  const contactTagServiceGuardMessage = isContactTagServiceIncompatible
    ? isChineseDesktopUiLocale(locale)
      ? `当前 kt4-contact-profile-service 版本过旧，缺少 ${contactTagMissingServiceCapabilities.join('、') || CONTACT_TAG_REQUIRED_SERVICE_CAPABILITIES.join('、')}。当前只展示本地 fallback，保存标签前请先切到当前工作树版本。`
      : `The current kt4-contact-profile-service is too old and is missing ${contactTagMissingServiceCapabilities.join(', ') || CONTACT_TAG_REQUIRED_SERVICE_CAPABILITIES.join(', ')}. The local fallback is shown for now. Switch to the current workspace service before saving tag values.`
    : isContactTagServiceUnavailable
      ? isChineseDesktopUiLocale(locale)
        ? `当前无法连接 kt4-contact-profile-service，标签 schema 会退回本地 fallback。${contactProfileService?.lastError ? `错误：${contactProfileService.lastError}` : ''}`
        : `kt4-contact-profile-service is currently unreachable, so the tag schema falls back locally.${contactProfileService?.lastError ? ` Error: ${contactProfileService.lastError}` : ''}`
      : null;
  const contactProfileServiceGuardMessage = isEffectiveContactProfileServiceUnavailable
    ? isChineseDesktopUiLocale(locale)
      ? `当前无法连接 kt4-contact-profile-service，右侧客户资料和客户列表附加信息都无法完整加载。请先启动 contact-profile 服务。${
          contactProfileService?.lastError ? `错误：${contactProfileService.lastError}` : ''
        }`
      : `kt4-contact-profile-service is currently unreachable, so the customer profile panel and conversation-list decorations cannot fully load. Start the contact-profile service first.${
          contactProfileService?.lastError ? ` Error: ${contactProfileService.lastError}` : ''
        }`
    : null;
  const contactTagServiceGuardColor = isContactTagServiceIncompatible ? 'orange' : isContactTagServiceUnavailable ? 'red' : null;
  const isTagCenterSaveBlocked = !bridge || !isAuthenticated || isContactTagServiceIncompatible || isContactTagServiceUnavailable;
  const primaryPlatformNav = homePlatformCards.filter((platform) => primaryNavPlatformIdSet.has(platform.id));
  const selectedPortLabel =
    selectedInstance?.cachedDisplayName ??
    selectedInstance?.displayName ??
    `${selectedRuntimePlatformLabel}${isChineseDesktopUiLocale(locale) ? ' 端口' : ' Port'}`;
  const visibleSettingsNav = SETTINGS_NAV.filter(
    (item) =>
      (SHOW_TRANSLATION_SETTINGS || item.id !== 'translation') &&
      (!item.engineeringOnly || isEngineeringModeEnabled)
  );
  const currentSettingsLabel = resolveSettingsNavLabel(locale, effectiveSelectedSettingsSection);
  const currentUserLabel = resolveUserNavLabel(locale, selectedUserSection);
  const currentTeamLabel = resolveTeamNavLabel(locale, selectedTeamSection);
  const teamItems = resolveTeamSectionItems(teamOverview, selectedTeamSection);
  const teamOverviewTotalCount = resolveUniqueTeamCount(teamOverview);
  const selectedTeam = teamItems.find((item) => item.id === selectedTeamId) ?? teamItems[0] ?? null;
  const selectedTeamRole = selectedTeam?.myRole ?? 'member';
  const selectedTeamRoleLabel = resolveTeamRoleLabel(selectedTeamRole, locale);
  const selectedTeamIsWritableGroup = selectedTeam?.teamType === 'group';
  const canManageSelectedTeam = !teamReadOnly && selectedTeamIsWritableGroup && (selectedTeamRole === 'owner' || selectedTeamRole === 'admin');
  const canManageSelectedTeamRoles = canManageSelectedTeam && selectedTeamRole === 'owner';
  const entitlementState = summary?.entitlement;
  const entitlementSnapshot = entitlementState?.snapshot;
  const quotaStatusBarSnapshot = entitlementState?.statusBar ?? null;
  const effectiveConsumptionMode =
    consumptionModePolicy?.effectiveMode ?? resolveConsumptionModeCodeFromSnapshot(entitlementSnapshot?.consumeMode);
  const quotaStatusBarText = isAuthenticated
    ? resolveQuotaStatusBarTextForConsumptionMode(
        quotaStatusBarSnapshot,
        entitlementSnapshot,
        effectiveConsumptionMode,
        locale
      )
    : isChineseDesktopUiLocale(locale)
      ? '未登录'
      : 'Not signed in';
  const quotaStatusBarScopeLabel = isAuthenticated
    ? resolveQuotaStatusBarSourceLabel(quotaStatusBarSnapshot, locale)
    : isChineseDesktopUiLocale(locale)
      ? '配额'
      : 'Quota';
  const quotaStatusBarDisplayValue = renderQuotaAmountValueForConsumptionMode(
    quotaStatusBarSnapshot,
    entitlementSnapshot,
    effectiveConsumptionMode,
    locale,
    quotaStatusBarText
  );
  const quotaStatusBarTone = isAuthenticated ? resolveQuotaStatusBarTone(quotaStatusBarSnapshot) : 'degraded';
  const quotaStatusBarScopeIcon =
    quotaStatusBarTone === 'personal' ? (
      <IconUserCircle size={15} stroke={1.85} />
    ) : quotaStatusBarTone === 'inherited' ? (
      <IconUsersGroup size={15} stroke={1.85} />
    ) : (
      <IconActivity size={15} stroke={1.85} />
    );
  const quotaStatusBarTooltip = isAuthenticated
    ? resolveQuotaStatusBarTooltip(quotaStatusBarSnapshot, locale, quotaStatusBarText)
    : isChineseDesktopUiLocale(locale)
      ? '登录后显示当前配额'
      : 'Current quota is shown after sign-in';
  const quotaStatusBarCountdownValue =
    typeof quotaStatusBarCountdownSeconds === 'number'
      ? Math.max(0, quotaStatusBarCountdownSeconds)
      : null;
  const quotaStatusBarCountdownShort = isAuthenticated && quotaStatusBarCountdownValue !== null
    ? `${quotaStatusBarCountdownValue}s`
    : '';
  const quotaStatusBarRefreshHint = isAuthenticated
    ? quotaStatusBarRefreshState === 'refreshing'
      ? isChineseDesktopUiLocale(locale)
        ? '正在刷新配额...'
        : 'Refreshing quota...'
      : quotaStatusBarLastRefreshError
        ? isChineseDesktopUiLocale(locale)
          ? `上次刷新失败：${quotaStatusBarLastRefreshError}\n${quotaStatusBarCountdownValue ?? 0} 秒后重试，点击立即刷新`
          : `Last refresh failed: ${quotaStatusBarLastRefreshError}\nRetrying in ${quotaStatusBarCountdownValue ?? 0}s; click to refresh now`
        : quotaStatusBarCountdownValue !== null
          ? isChineseDesktopUiLocale(locale)
            ? `${quotaStatusBarCountdownValue} 秒后自动刷新\n点击立即刷新配额`
            : `Auto-refresh in ${quotaStatusBarCountdownValue}s\nClick to refresh quota now`
      : isChineseDesktopUiLocale(locale)
        ? '点击刷新配额'
        : 'Click to refresh quota'
    : '';
  const quotaStatusBarInteractiveTooltip = quotaStatusBarRefreshHint
    ? `${quotaStatusBarTooltip}\n${quotaStatusBarRefreshHint}`
    : quotaStatusBarTooltip;
  const pluginResolution = pluginResolutionSnapshot ?? summary?.pluginResolution ?? null;
  const pluginExecution = summary?.pluginExecution ?? null;
  const pluginListRows = (() => {
    const rows = new Map<
      string,
      {
        key: string;
        pluginId: string;
        platform: string;
        version: string;
        source: string;
        activationPolicy?: string;
        targetPlatforms: string[];
        targetViewIds: string[];
        effective: boolean;
        loaded: boolean;
      }
    >();

    for (const plugin of pluginResolution?.effective.plugins ?? []) {
      const key = `${plugin.pluginId}:${plugin.version}:${plugin.platform}`;
      rows.set(key, {
        key,
        pluginId: plugin.pluginId,
        platform: plugin.platform,
        version: plugin.version,
        source: plugin.source,
        activationPolicy: plugin.activationPolicy,
        targetPlatforms: [],
        targetViewIds: [],
        effective: true,
        loaded: false
      });
    }

    for (const plugin of summary?.plugins ?? []) {
      const key = `${plugin.pluginId}:${plugin.version}:${plugin.platform}`;
      const existing = rows.get(key);
      const targetPlatforms = [...(existing?.targetPlatforms ?? [])];
      if (plugin.targetPlatform && !targetPlatforms.includes(plugin.targetPlatform)) {
        targetPlatforms.push(plugin.targetPlatform);
      }
      const targetViewIds = [...(existing?.targetViewIds ?? [])];
      if (plugin.targetViewId && !targetViewIds.includes(plugin.targetViewId)) {
        targetViewIds.push(plugin.targetViewId);
      }
      rows.set(key, {
        key,
        pluginId: plugin.pluginId,
        platform: plugin.platform,
        version: plugin.version,
        source: existing?.source ?? plugin.source,
        activationPolicy: existing?.activationPolicy ?? plugin.activationPolicy,
        targetPlatforms,
        targetViewIds,
        effective: existing?.effective ?? false,
        loaded: true
      });
    }

    return [...rows.values()].sort((left, right) => {
      const platformCompare = left.platform.localeCompare(right.platform);
      if (platformCompare !== 0) {
        return platformCompare;
      }
      return left.pluginId.localeCompare(right.pluginId);
    });
  })();
  const entitlementModeLabel = formatConsumptionModeLabel(effectiveConsumptionMode, locale);
  const entitlementPrimaryLabel = resolveQuotaPrimaryLabel(
    effectiveConsumptionMode ?? quotaStatusBarSnapshot?.displayResourceType,
    locale
  );
  const networkProbe =
    diagnostics?.probes.find((probe) => probe.probeId === 'network') ??
    diagnostics?.probes.find((probe) => probe.probeId === 'kt4-auth');
  const businessProbe = diagnostics?.probes.find((probe) => probe.probeId === 'business');
  const homeHeaderMetrics = [
    {
      id: 'mode',
      label: isChineseDesktopUiLocale(locale) ? '模式' : 'Mode',
      value: entitlementModeLabel
    },
    {
      id: 'platforms',
      label: isChineseDesktopUiLocale(locale) ? '平台' : 'Platforms',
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
            isChineseDesktopUiLocale(locale)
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
            isChineseDesktopUiLocale(locale)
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
            isChineseDesktopUiLocale(locale)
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
            isChineseDesktopUiLocale(locale)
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
          isChineseDesktopUiLocale(locale)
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
        title: isChineseDesktopUiLocale(locale) ? `${subject}超时` : `${subject} timeout`
      };
    }

    if (probe) {
      return {
        bars: 0,
        tone: 'offline',
        showOffline: true,
        animated: false,
        text: copy.offline,
        title: isChineseDesktopUiLocale(locale) ? `${subject}离线` : `${subject} offline`
      };
    }

    return {
      bars: 1,
      tone: 'measuring',
      showOffline: false,
      animated: true,
      text: copy.measuring,
      title: isChineseDesktopUiLocale(locale) ? `${subject}测速中` : `${subject} check in progress`
    };
  }

  const networkStatusDisplay = resolveProbeSignalDisplay(networkProbe, isChineseDesktopUiLocale(locale) ? '网络' : 'Network');
  const businessStatusDisplay = resolveProbeSignalDisplay(businessProbe, isChineseDesktopUiLocale(locale) ? '业务' : 'Business');
  const visibleLatencyDisplay = businessProbe ? businessStatusDisplay : networkStatusDisplay;
  const connectionLatencyRows = [
    {
      id: 'network',
      label: isChineseDesktopUiLocale(locale) ? '网络延时' : 'Network latency',
      display: networkStatusDisplay
    },
    {
      id: 'business',
      label: isChineseDesktopUiLocale(locale) ? '业务延时' : 'Business latency',
      display: businessStatusDisplay
    }
  ];
  const networkTooltipLabel = (
    <Stack gap={2}>
      <Text size="xs">{isChineseDesktopUiLocale(locale) ? `网络延时：${networkStatusDisplay.text}` : `Network latency: ${networkStatusDisplay.text}`}</Text>
      <Text size="xs">{isChineseDesktopUiLocale(locale) ? `业务延时：${businessStatusDisplay.text}` : `Business latency: ${businessStatusDisplay.text}`}</Text>
    </Stack>
  );
  const visibleLatencyColor = resolveSignalToneColor(visibleLatencyDisplay.tone);
  const socialProxyConfigs = restoredLocalPersistence?.socialProxies ?? summary?.localPersistence?.socialProxies ?? [];
  const selectedInstanceProxyMode =
    selectedInstance?.proxyAssignmentMode ?? (selectedInstance?.proxyMode === 'inherit-client' ? 'auto' : 'direct');
  const selectedInstanceProxyConfig =
    selectedInstanceProxyMode === 'manual'
      ? socialProxyConfigs.find((proxy) => proxy.id === selectedInstance?.manualProxyId)
      : selectedInstanceProxyMode === 'auto' && selectedInstance
        ? selectedInstance.resolvedProxyId
          ? socialProxyConfigs.find((proxy) => proxy.id === selectedInstance.resolvedProxyId) ?? null
          : socialProxyConfigs.filter((proxy) => proxy.enabled)[
              Math.max(0, activeLocalInstances.findIndex((instance) => instance.instanceId === selectedInstance.instanceId)) %
                Math.max(1, socialProxyConfigs.filter((proxy) => proxy.enabled).length)
            ] ?? null
        : null;
  const proxyModeDisplay = selectedInstance?.proxyBindingPending
    ? isChineseDesktopUiLocale(locale)
      ? '待下次打开生效'
      : 'Pending next open'
    : selectedInstanceProxyConfig
    ? selectedInstanceProxyConfig.lastEgressIp
      ? `${selectedInstanceProxyConfig.lastEgressIp}${selectedInstanceProxyConfig.lastGeoText ? ` · ${selectedInstanceProxyConfig.lastGeoText}` : ''}`
      : selectedInstanceProxyConfig.name
    : selectedInstanceProxyMode === 'auto'
      ? isChineseDesktopUiLocale(locale)
        ? '自动分配'
        : 'Auto'
      : isChineseDesktopUiLocale(locale)
        ? '直连'
        : 'Direct';
  const networkProxyModeLabel = selectedInstance?.proxyBindingPending
    ? isChineseDesktopUiLocale(locale)
      ? '待下次打开生效'
      : 'Pending next open'
    : selectedInstanceProxyConfig
      ? selectedInstanceProxyConfig.name
      : selectedInstanceProxyMode === 'auto'
        ? isChineseDesktopUiLocale(locale)
          ? '自动分配'
          : 'Auto'
        : isChineseDesktopUiLocale(locale)
          ? '直连'
          : 'Direct';
  const currentNetworkEgressIp = selectedInstanceProxyConfig?.lastEgressIp ?? directEgressProbe?.egressIp ?? '';
  const currentNetworkGeoText =
    formatNetworkGeoLabel(
      selectedInstanceProxyConfig?.lastGeoText ?? directEgressProbe?.geoText ?? directEgressProbe?.countryCode,
      locale
    ) ||
    (directEgressProbeState === 'probing'
      ? isChineseDesktopUiLocale(locale)
        ? '检测中'
        : 'Checking'
      : '');
  const currentNetworkEgressError =
    selectedInstanceProxyConfig?.lastCheckStatus === 'failed'
      ? selectedInstanceProxyConfig.lastGeoText
      : !selectedInstanceProxyConfig && directEgressProbe?.status === 'failed'
        ? directEgressProbe.error
        : '';
  const currentNetworkEgressRows = [
    {
      id: 'mode',
      label: isChineseDesktopUiLocale(locale) ? '当前模式' : 'Current mode',
      value: networkProxyModeLabel
    },
    {
      id: 'geo',
      label: isChineseDesktopUiLocale(locale) ? '当前地区' : 'Region',
      value:
        currentNetworkGeoText ||
        (selectedInstanceProxyConfig
          ? isChineseDesktopUiLocale(locale)
            ? '未检测'
            : 'Unchecked'
          : isChineseDesktopUiLocale(locale)
            ? '检测中'
            : 'Checking')
    },
    {
      id: 'ip',
      label: isChineseDesktopUiLocale(locale) ? '出口外网 IP' : 'Egress IP',
      value:
        currentNetworkEgressIp ||
        (directEgressProbeState === 'probing'
          ? isChineseDesktopUiLocale(locale)
            ? '检测中'
            : 'Checking'
          : isChineseDesktopUiLocale(locale)
            ? '未检测'
            : 'Unchecked')
    }
  ];
  const isNetworkEgressRefreshing = networkEgressRefreshState === 'refreshing' || directEgressProbeState === 'probing';

  async function refreshNetworkEgressInfo() {
    if (!bridge || !isAuthenticated || networkEgressRefreshState === 'refreshing') {
      return;
    }

    setNetworkEgressRefreshState('refreshing');
    if (!selectedInstanceProxyConfig) {
      setDirectEgressProbeState('probing');
    }

    try {
      if (selectedInstanceProxyConfig?.id) {
        const localPersistence = await bridge.testSocialProxyConfig({ id: selectedInstanceProxyConfig.id });
        applyLocalPersistenceSnapshot(localPersistence);
        return;
      }

      const result = await bridge.probeNetworkEgress();
      setDirectEgressProbe(result);
    } catch (error) {
      if (!selectedInstanceProxyConfig) {
        setDirectEgressProbe({
          status: 'failed',
          checkedAt: new Date().toISOString(),
          egressIp: null,
          geoText: null,
          latencyMs: null,
          error: normalizeDesktopBridgeError(error)
        });
      } else {
        showAppMessage(normalizeDesktopBridgeError(error), 'error');
      }
    } finally {
      setNetworkEgressRefreshState('idle');
      setDirectEgressProbeState('idle');
    }
  }

  useEffect(() => {
    if (!bridge || !isAuthenticated || !isNetworkSettingsActive) {
      return;
    }

    let active = true;
    setNetworkEgressRefreshState('refreshing');
    if (!selectedInstanceProxyConfig) {
      setDirectEgressProbeState('probing');
    }

    const run = async () => {
      try {
        if (selectedInstanceProxyConfig?.id) {
          const localPersistence = await bridge.testSocialProxyConfig({ id: selectedInstanceProxyConfig.id });
          if (active) {
            applyLocalPersistenceSnapshot(localPersistence);
          }
          return;
        }

        const result = await bridge.probeNetworkEgress();
        if (active) {
          setDirectEgressProbe(result);
        }
      } catch (error) {
        if (active && !selectedInstanceProxyConfig) {
          setDirectEgressProbe({
            status: 'failed',
            checkedAt: new Date().toISOString(),
            egressIp: null,
            geoText: null,
            latencyMs: null,
            error: normalizeDesktopBridgeError(error)
          });
        }
      } finally {
        if (active) {
          setNetworkEgressRefreshState('idle');
          setDirectEgressProbeState('idle');
        }
      }
    };

    void run();

    return () => {
      active = false;
    };
  }, [bridge, isAuthenticated, isNetworkSettingsActive, selectedInstanceProxyConfig?.id]);

  const showFixedSecondaryNav = selectedSection !== 'home' && selectedSection !== 'platform' && secondaryNavMode === 'fixed';
  const isHomeScene = selectedSection === 'home';
  const shouldCollapseHomeAside = isHomeScene;
  const isWorkspaceZoomDisabled = isHomeScene;
  const isInnerScene = selectedSection === 'platform';
  const isWideNavScene = isHomeScene || isInnerScene;
  const effectiveSecondaryNavWidth = secondaryNavWidth;
  const navAccentColor = '#228be6';
  const isMainWindowAlwaysOnTop = windowState?.isAlwaysOnTop === true;
  const mainWindowAlwaysOnTopLabel = isMainWindowAlwaysOnTop
    ? isChineseDesktopUiLocale(locale)
      ? '取消置顶'
      : 'Disable always on top'
    : isChineseDesktopUiLocale(locale)
      ? '置顶窗口'
      : 'Always on top';
  const wealthJourneyDay = resolveJourneyDay(firstLoginAt);
  const currentAccountUsername = auth?.username ?? summary?.auth?.username ?? '-';
  const currentAccountStatusLabel = formatAuthStatusLabel(auth?.status ?? summary?.auth?.status, locale);
  const currentStatusBarUsername = isAuthenticated
    ? currentAccountUsername
    : isChineseDesktopUiLocale(locale)
      ? '未登录'
      : 'Signed out';
  const currentStatusBarUserTooltip =
    isChineseDesktopUiLocale(locale)
      ? `当前登录用户：${currentStatusBarUsername}`
      : `Current user: ${currentStatusBarUsername}`;
  const currentAccountLastLoginText = formatAuthLastLoginAt(auth?.lastLoginAt ?? summary?.auth?.lastLoginAt, locale);
  const resolveInstanceStatusLabel = (status: DesktopPlatformInstanceV1['status']) => {
    if (isChineseDesktopUiLocale(locale)) {
      switch (status) {
        case 'authenticated':
          return '已登录';
        case 'placeholder':
        case 'initialized':
          return '未登录';
        case 'expired':
          return '已失效';
        default:
          return '已停用';
      }
    }

    switch (status) {
      case 'authenticated':
        return 'Signed in';
      case 'placeholder':
      case 'initialized':
        return 'Not signed in';
      case 'expired':
        return 'Expired';
      default:
        return 'Disabled';
    }
  };
  const mapObservedAuthStateToInstanceStatus = (
    authState?: PluginAuthStateV1
  ): DesktopPlatformInstanceV1['status'] | null => {
    switch (authState) {
      case 'logged_in':
        return 'authenticated';
      case 'logged_out':
        return 'initialized';
      case 'expired':
        return 'expired';
      default:
        return null;
    }
  };
  const resolvePlatformInstanceEffectiveStatus = (instance: DesktopPlatformInstanceV1) =>
    mapObservedAuthStateToInstanceStatus(
      resolveObservedPlatformInstanceState(instance.platform, instance.instanceId)?.authState
    ) ?? instance.status;
  const withEffectivePlatformInstanceStatus = (instance: DesktopPlatformInstanceV1): DesktopPlatformInstanceV1 => ({
    ...instance,
    status: resolvePlatformInstanceEffectiveStatus(instance)
  });
  const selectedPlatformLoggedInInstances = selectedPlatformAllInstances.filter(
    (instance) => isLoggedInPlatformInstance(withEffectivePlatformInstanceStatus(instance))
  );
  const selectedPlatformNotLoggedInInstances = selectedPlatformAllInstances.filter(
    (instance) => isNotLoggedInPlatformInstance(withEffectivePlatformInstanceStatus(instance))
  );
  const selectedPlatformExpiredInstances = selectedPlatformAllInstances.filter(
    (instance) => isExpiredPlatformInstance(withEffectivePlatformInstanceStatus(instance))
  );
  const selectedObservedPlatformState =
    selectedSection === 'platform'
      ? summary?.pluginObserved?.platforms.find(
          (platformState) =>
            platformState.targetPlatform === selectedPlatform &&
            (!selectedInstance || !platformState.accountId || platformState.accountId === selectedInstance.instanceId)
        ) ?? null
      : null;
  const selectedObservedIdentity = selectedObservedPlatformState?.identity;
  const selectedObservedInstanceStatus =
    mapObservedAuthStateToInstanceStatus(selectedObservedPlatformState?.authState) ?? null;
  const selectedEffectiveInstanceStatus =
    selectedInstance && selectedObservedInstanceStatus ? selectedObservedInstanceStatus : selectedInstance?.status;
  const selectedInstanceIdentityName =
    selectedObservedIdentity?.displayName ??
    selectedObservedIdentity?.username ??
    selectedInstance?.cachedDisplayName ??
    selectedInstance?.displayName ??
    null;
  const selectedInstanceIsTelegram =
    selectedInstance?.platform === 'telegram' || selectedInstance?.platform === 'telegram-cn';
  const selectedInstanceIdentityUid =
    selectedInstanceIsTelegram
      ? selectedObservedIdentity?.phone ??
        selectedObservedIdentity?.username ??
        selectedInstance?.cachedUid ??
        selectedObservedIdentity?.uid ??
        null
      : selectedObservedIdentity?.uid ??
        selectedObservedIdentity?.username ??
        selectedObservedIdentity?.phone ??
        selectedInstance?.cachedUid ??
        null;
  const selectedInstanceIdentityLabel =
    selectedInstanceIsTelegram &&
    selectedObservedIdentity?.phone &&
    selectedInstanceIdentityUid === selectedObservedIdentity.phone
      ? isChineseDesktopUiLocale(locale)
        ? '手机号'
        : 'Phone'
      : 'UID';
  const selectedInstanceIdentityAvatarUrl =
    selectedObservedIdentity?.avatarUrl ??
    selectedInstance?.cachedAvatarUrl ??
    null;
  const selectedInstanceAvatarLetters = buildUserAvatarLetters(
    selectedInstanceIdentityName ?? selectedObservedIdentity?.username ?? selectedInstance?.cachedDisplayName
  );
  const selectedInstanceIdentitySubtitle = selectedInstance
    ? selectedInstanceIdentityUid ||
      resolveInstanceStatusLabel(selectedEffectiveInstanceStatus ?? selectedInstance.status)
    : isChineseDesktopUiLocale(locale)
      ? '未选择端口'
      : 'No port selected';
  const selectedInstanceIdentityDetail = selectedInstance
    ? selectedInstanceIdentityUid
      ? isChineseDesktopUiLocale(locale)
        ? `${selectedInstanceIdentityLabel}：${selectedInstanceIdentityUid}`
        : `${selectedInstanceIdentityLabel}: ${selectedInstanceIdentityUid}`
      : isChineseDesktopUiLocale(locale)
        ? `状态：${resolveInstanceStatusLabel(selectedEffectiveInstanceStatus ?? selectedInstance.status)}`
        : `Status: ${resolveInstanceStatusLabel(selectedEffectiveInstanceStatus ?? selectedInstance.status)}`
    : workspaceCopy.profileSummary;
  const whatsappDuplicateFanSelfContext = useMemo<WhatsAppDuplicateFanSelfContext>(() => ({
    instanceId: selectedInstance?.instanceId ?? null,
    accountDisplayName: selectedInstanceIdentityName,
    accountUid: selectedInstanceIdentityUid,
    accountPhone: selectedPlatform === 'whatsapp' ? selectedObservedIdentity?.phone ?? selectedInstanceIdentityUid : null
  }), [
    selectedInstance?.instanceId,
    selectedInstanceIdentityName,
    selectedInstanceIdentityUid,
    selectedObservedIdentity?.phone,
    selectedPlatform
  ]);
  const whatsappDuplicateFanSelfFingerprint = useMemo(() => JSON.stringify([
    whatsappDuplicateFanSelfContext.instanceId ?? '',
    whatsappDuplicateFanSelfContext.accountDisplayName ?? '',
    whatsappDuplicateFanSelfContext.accountUid ?? '',
    whatsappDuplicateFanSelfContext.accountPhone ?? ''
  ]), [whatsappDuplicateFanSelfContext]);
  const shouldShowWhatsAppDirectChatEntry = Boolean(
    selectedSection === 'platform' &&
      selectedPlatform === 'whatsapp'
  );
  const canUseWhatsAppDirectChatEntry = Boolean(
    bridge &&
      selectedInstance &&
      selectedEffectiveInstanceStatus === 'authenticated'
  );
  const whatsappDirectChatPlaceholder = isChineseDesktopUiLocale(locale) ? '手机号（含国家码）' : 'Phone with country code';

  async function openWhatsAppDirectChatByPhone(options?: { silentInvalid?: boolean; force?: boolean }) {
    if (whatsappDirectChatOpening) {
      return;
    }
    if (!bridge || !selectedInstance || selectedEffectiveInstanceStatus !== 'authenticated') {
      if (!options?.silentInvalid) {
        showAppMessage(isChineseDesktopUiLocale(locale) ? '请先登录当前 WhatsApp 账号。' : 'Sign in to the current WhatsApp account first.', 'info');
      }
      return;
    }

    const normalized = normalizeWhatsAppPhoneInput({
      phoneInput: whatsappDirectChatPhoneInput
    });
    if (!normalized.ok) {
      if (!options?.silentInvalid) {
        showAppMessage(formatWhatsAppDirectChatNormalizeError(normalized.reason, locale), 'info');
      }
      return;
    }
    if (!options?.force && whatsappDirectChatLastOpenedPhoneRef.current === normalized.phone) {
      return;
    }

    whatsappDirectChatLastOpenedPhoneRef.current = normalized.phone;
    setWhatsappDirectChatOpening(true);
    try {
      await bridge.openWhatsAppDirectChatByPhone({
        instanceId: selectedInstance.instanceId,
        phone: normalized.phone
      });
      setWhatsappDirectChatPhoneInput('');
      showAppMessage(isChineseDesktopUiLocale(locale) ? '已打开 WhatsApp 会话。' : 'WhatsApp chat opened.', 'success');
    } catch (openError) {
      whatsappDirectChatLastOpenedPhoneRef.current = null;
      showAppMessage(normalizeDesktopBridgeError(openError), 'error');
    } finally {
      setWhatsappDirectChatOpening(false);
    }
  }

  function handleOpenWhatsAppDirectChatByPhone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void openWhatsAppDirectChatByPhone({ force: true });
  }

  function handleWhatsAppDirectChatKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter') {
      return;
    }
    event.preventDefault();
    void openWhatsAppDirectChatByPhone({ force: true });
  }

  const checkWhatsAppDuplicateFanBadge = useCallback(async (lookup: {
    key: string;
    rawInput: string;
    normalizedValue: string;
    inputKind: 'external_uid' | 'phone';
    matchedBy: 'whatsapp_id' | 'phone';
    conversationId?: string | null;
  }): Promise<WhatsAppDuplicateFanBadgeState> => {
    const cacheKey = buildWhatsAppDuplicateFanLookupCacheKey(lookup.key, whatsappDuplicateFanSelfFingerprint);
    const cached = whatsappDuplicateFanLookupCacheRef.current.get(cacheKey);
    if (cached) {
      return cached;
    }
    if (!bridge || !selectedInstance) {
      return EMPTY_WHATSAPP_DUPLICATE_FAN_BADGE;
    }
    try {
      const response = await bridge.checkDuplicateFanBatch({
        batchId: `desktop-whatsapp-duplicate-fan-badge-${Date.now()}`,
        detectionMode: lookup.inputKind === 'external_uid' ? 'external_uid' : 'contact',
        platform: 'whatsapp',
        sourceMode: 'manual',
        currentAccountId: selectedInstance.instanceId,
        currentInstanceId: selectedInstance.instanceId,
        currentConversationId: lookup.conversationId ?? undefined,
        items: [{
          inputItemId: 'whatsapp-badge:0',
          sourceIndex: 0,
          rawInput: lookup.rawInput,
          inputKind: lookup.inputKind,
          platform: 'whatsapp',
          normalizedValue: lookup.normalizedValue
        }]
      });
      const item = Array.isArray(response.results) ? response.results[0] : null;
      const matches = filterWhatsAppDuplicateFanMatches(item?.matches, whatsappDuplicateFanSelfContext);
      const isHit = isDuplicateFanBatchResultHit(response) && matches.length > 0;
      const nextState: WhatsAppDuplicateFanBadgeState = isHit
        ? {
            status: 'hit',
            key: lookup.key,
            matchedBy: lookup.matchedBy,
            matchCount: matches.length,
            normalizedValue: lookup.normalizedValue,
            matches,
            tooltip: '查看重粉记录'
          }
        : {
            status: 'not_hit',
            key: lookup.key,
            matchedBy: lookup.matchedBy,
            normalizedValue: lookup.normalizedValue,
            matches: []
          };
      whatsappDuplicateFanLookupCacheRef.current.set(cacheKey, nextState);
      return nextState;
    } catch {
      return {
        status: 'error',
        key: lookup.key,
        matchedBy: lookup.matchedBy,
        normalizedValue: lookup.normalizedValue,
        matches: [],
        tooltip: '重粉记录加载失败'
      };
    }
  }, [bridge, selectedInstance, whatsappDuplicateFanSelfContext, whatsappDuplicateFanSelfFingerprint]);

  useEffect(() => {
    const phone = normalizeWhatsAppDuplicateFanPhoneLookup(whatsappDirectChatPhoneInput);
    if (!shouldShowWhatsAppDirectChatEntry || !canUseWhatsAppDirectChatEntry || !phone) {
      setWhatsappDirectChatDuplicateFan(EMPTY_WHATSAPP_DUPLICATE_FAN_BADGE);
      return undefined;
    }
    const key = 'whatsapp:phone:' + phone;
    const cacheKey = buildWhatsAppDuplicateFanLookupCacheKey(key, whatsappDuplicateFanSelfFingerprint);
    const cached = whatsappDuplicateFanLookupCacheRef.current.get(cacheKey);
    if (cached) {
      setWhatsappDirectChatDuplicateFan(cached);
      return undefined;
    }
    const seq = ++whatsappDuplicateFanLookupSeqRef.current;
    setWhatsappDirectChatDuplicateFan({ status: 'checking', key, matchedBy: 'phone' });
    const sanitizedPhoneInput = sanitizeWhatsAppDirectChatPhoneInput(whatsappDirectChatPhoneInput);
    const timer = window.setTimeout(() => {
      void checkWhatsAppDuplicateFanBadge({
        key,
        rawInput: sanitizedPhoneInput,
        normalizedValue: phone,
        inputKind: 'phone',
        matchedBy: 'phone'
      }).then((nextState) => {
        if (whatsappDuplicateFanLookupSeqRef.current === seq) {
          setWhatsappDirectChatDuplicateFan(nextState);
        }
      });
    }, 240);
    return () => window.clearTimeout(timer);
  }, [
    canUseWhatsAppDirectChatEntry,
    checkWhatsAppDuplicateFanBadge,
    shouldShowWhatsAppDirectChatEntry,
    whatsappDirectChatPhoneInput,
    whatsappDuplicateFanSelfFingerprint
  ]);
  const selectedContactProfileAccountId = buildContactProfileAccountId(selectedPlatform, selectedInstance?.instanceId);
  const effectiveContactProfileFocusRequest =
    contactProfileFocusRequest &&
    selectedPlatform === contactProfileFocusRequest.platform &&
    selectedInstance?.instanceId === contactProfileFocusRequest.instanceId
      ? contactProfileFocusRequest
      : null;
  const contactProfileObservedConversation = effectiveContactProfileFocusRequest?.conversation ?? null;
  const whatsappCurrentConversationDuplicateFanLookup = useMemo(() => {
    if (
      selectedSection !== 'platform' ||
      selectedPlatform !== 'whatsapp' ||
      !selectedInstance ||
      selectedEffectiveInstanceStatus !== 'authenticated'
    ) {
      return null;
    }
    const observedConversation = (selectedObservedPlatformState?.currentConversation ?? null) as {
      conversationId?: string;
      peerId?: string;
      chatId?: string;
      title?: string;
    } | null;
    const conversationId =
      contactProfileObservedConversation?.conversationId ??
      observedConversation?.conversationId ??
      selectedObservedPlatformState?.activeConversationId ??
      selectedObservedPlatformState?.conversationId ??
      '';
    const rawPeer =
      contactProfileObservedConversation?.peerId ??
      observedConversation?.peerId ??
      observedConversation?.chatId ??
      conversationId;
    const externalUid = normalizeWhatsAppDuplicateFanExternalUidLookup(rawPeer);
    if (externalUid) {
      return {
        key: 'whatsapp:external_uid:' + externalUid,
        rawInput: externalUid,
        normalizedValue: externalUid,
        inputKind: 'external_uid' as const,
        matchedBy: 'whatsapp_id' as const,
        conversationId
      };
    }
    const phone = normalizeWhatsAppDuplicateFanPhoneLookup(rawPeer || conversationId);
    if (!phone) {
      return null;
    }
    return {
      key: 'whatsapp:phone:' + phone,
      rawInput: phone,
      normalizedValue: phone,
      inputKind: 'phone' as const,
      matchedBy: 'phone' as const,
      conversationId
    };
  }, [
    contactProfileObservedConversation?.conversationId,
    contactProfileObservedConversation?.peerId,
    selectedEffectiveInstanceStatus,
    selectedInstance,
    selectedObservedPlatformState?.activeConversationId,
    selectedObservedPlatformState?.conversationId,
    selectedObservedPlatformState?.currentConversation,
    selectedPlatform,
    selectedSection
  ]);

  useEffect(() => {
    if (!whatsappCurrentConversationDuplicateFanLookup) {
      setWhatsappCurrentConversationDuplicateFan(EMPTY_WHATSAPP_DUPLICATE_FAN_BADGE);
      return;
    }
    const cacheKey = buildWhatsAppDuplicateFanLookupCacheKey(
      whatsappCurrentConversationDuplicateFanLookup.key,
      whatsappDuplicateFanSelfFingerprint
    );
    const cached = whatsappDuplicateFanLookupCacheRef.current.get(cacheKey);
    if (cached) {
      setWhatsappCurrentConversationDuplicateFan(cached);
      return;
    }
    let active = true;
    setWhatsappCurrentConversationDuplicateFan({
      status: 'checking',
      key: whatsappCurrentConversationDuplicateFanLookup.key,
      matchedBy: whatsappCurrentConversationDuplicateFanLookup.matchedBy
    });
    void checkWhatsAppDuplicateFanBadge(whatsappCurrentConversationDuplicateFanLookup).then((nextState) => {
      if (active) {
        setWhatsappCurrentConversationDuplicateFan(nextState);
      }
    });
    return () => {
      active = false;
    };
  }, [checkWhatsAppDuplicateFanBadge, whatsappCurrentConversationDuplicateFanLookup, whatsappDuplicateFanSelfFingerprint]);
  const whatsappCurrentConversationDuplicateFanVisibleCount = useMemo(() => {
    if (whatsappCurrentConversationDuplicateFan.status !== 'hit') {
      return 0;
    }
    return buildWhatsAppDuplicateFanDetailRecords(
      whatsappCurrentConversationDuplicateFan.matches,
      whatsappDuplicateFanSelfContext
    ).length;
  }, [whatsappCurrentConversationDuplicateFan, whatsappDuplicateFanSelfContext]);
  const openWhatsAppDuplicateFanDetailWindow = useCallback((
    state: WhatsAppDuplicateFanBadgeState,
    fallbackPhone?: string
  ) => {
    if (state.status !== 'hit') {
      return;
    }
    const records = buildWhatsAppDuplicateFanDetailRecords(state.matches, whatsappDuplicateFanSelfContext);
    if (!records.length) {
      return;
    }
    if (!bridge?.openWhatsAppDuplicateFanDetailWindow) {
      return;
    }
    void bridge.openWhatsAppDuplicateFanDetailWindow({
      locale,
      theme: colorMode,
      source: fallbackPhone ? 'top-search-badge' : 'statusbar-badge',
      phone:
        normalizeWhatsAppDuplicateFanDetailText(fallbackPhone) ||
        normalizeWhatsAppDuplicateFanDetailText(state.normalizedValue) ||
        normalizeWhatsAppDuplicateFanDetailText(records[0]?.phone) ||
        '-',
      records
    });
  }, [bridge, colorMode, locale, whatsappDuplicateFanSelfContext]);
  const contactProfileObservedConversationSignature = buildObservedConversationSignature(contactProfileObservedConversation);
  const contactProfileFocusedMatchedContactId =
    typeof effectiveContactProfileFocusRequest?.matchedContactId === 'string'
      ? effectiveContactProfileFocusRequest.matchedContactId.trim()
      : '';
  const contactsToolInstances: Array<{
    accountId: string;
    instance: DesktopPlatformInstanceV1;
    identityName: string;
    identityUid: string;
    avatarLetters?: string | null;
    avatarUrl?: string;
    platformLabel: string;
    loggedIn: boolean;
    authState: DesktopPlatformInstanceV1['status'];
  }> = activeLocalInstances
    .flatMap((instance) => {
      const accountId = buildContactProfileAccountId(instance.platform, instance.instanceId);
      if (!accountId) {
        return [];
      }

      const observedState = resolveObservedPlatformInstanceState(instance.platform, instance.instanceId);
      const effectiveStatus = mapObservedAuthStateToInstanceStatus(observedState?.authState) ?? instance.status;
      const identityDisplay = resolvePlatformAccountIdentityDisplay(instance, observedState, effectiveStatus);
      const identityName = identityDisplay.title || instance.displayName;
      return [{
        accountId,
        instance,
        identityName,
        identityUid: identityDisplay.socialUserId ?? '',
        avatarLetters: identityDisplay.avatarLetters,
        avatarUrl: observedState?.identity?.avatarUrl ?? instance.cachedAvatarUrl ?? undefined,
        platformLabel: resolvePlatformLabel(instance.platform),
        loggedIn: effectiveStatus === 'authenticated',
        authState: effectiveStatus
      }];
    })
    .sort((left, right) => {
      const loggedInDelta = Number(right.loggedIn) - Number(left.loggedIn);
      if (loggedInDelta !== 0) {
        return loggedInDelta;
      }

      const platformDelta = left.platformLabel.localeCompare(right.platformLabel);
      if (platformDelta !== 0) {
        return platformDelta;
      }

      return left.identityName.localeCompare(right.identityName);
    });
  const preferredContactsToolInstanceId =
    (selectedInstance?.instanceId &&
    contactsToolInstances.some((entry) => entry.instance.instanceId === selectedInstance.instanceId)
      ? selectedInstance.instanceId
      : null) ??
    contactsToolInstances.find((entry) => entry.loggedIn)?.instance.instanceId ??
    contactsToolInstances[0]?.instance.instanceId ??
    null;
  const selectedContactsToolEntry =
    contactsToolInstances.find((entry) => entry.instance.instanceId === contactsToolInstanceId) ?? null;
  const selectedContactsToolInstance = selectedContactsToolEntry?.instance ?? null;
  const selectedContactsToolPlatformId = selectedContactsToolInstance?.platform ?? null;
  const selectedContactsToolDisplayName =
    selectedContactsToolEntry?.identityName ??
    selectedContactsToolInstance?.cachedDisplayName ??
    selectedContactsToolInstance?.displayName ??
    (isChineseDesktopUiLocale(locale) ? '未选择账号' : 'No account selected');
  const selectedContactsToolUid = selectedContactsToolEntry?.identityUid ?? selectedContactsToolInstance?.cachedUid ?? '';
  const selectedContactsToolAvatarUrl = selectedContactsToolEntry?.avatarUrl ?? undefined;
  const selectedContactsToolAccountId = selectedContactsToolEntry?.accountId ?? null;
  const quickPhraseCapabilityStatus = quickPhraseCapability?.status ?? 'enabled';
  const quickPhraseCapabilityLabel =
    quickPhraseCapabilityStatus === 'read_only'
      ? isChineseDesktopUiLocale(locale)
        ? '只读'
        : 'Read only'
      : quickPhraseCapabilityStatus === 'degraded'
        ? isChineseDesktopUiLocale(locale)
          ? '缓存'
          : 'Cached'
        : quickPhraseCapabilityStatus === 'disabled'
          ? isChineseDesktopUiLocale(locale)
            ? '已停用'
            : 'Disabled'
          : quickPhraseCapabilityStatus === 'uninstalled'
            ? isChineseDesktopUiLocale(locale)
              ? '未安装'
              : 'Uninstalled'
            : isChineseDesktopUiLocale(locale)
              ? '可用'
              : 'Enabled';
  const quickPhraseEntryVisible = isQuickPhraseVisible(quickPhraseCapability);
  const quickPhraseEntryDisabled = quickPhraseCapabilityStatus === 'uninstalled';
  const quickPhraseEntryLead = quickPhraseCapabilityError
    ? quickPhraseCapabilityError
    : quickPhraseCapabilityStatus === 'degraded'
      ? isChineseDesktopUiLocale(locale)
        ? '服务暂不可用，正在使用缓存视图。'
        : 'Service unavailable; using cached view.'
      : quickPhraseCapabilityStatus === 'read_only'
        ? isChineseDesktopUiLocale(locale)
          ? '查看和导出个人话术库，写操作已禁用。'
          : 'View and export personal phrases; writes are disabled.'
        : quickPhraseCapabilityStatus === 'disabled'
          ? isChineseDesktopUiLocale(locale)
            ? '快捷话术能力已停用，可打开查看当前状态。'
            : 'Quick phrases are disabled; open to view the current status.'
          : isChineseDesktopUiLocale(locale)
            ? '管理个人快捷话术、分类、导入导出和平台范围。'
            : 'Manage personal phrases, categories, imports, exports, and platform scope.';
  const homeWorkbenchCards: Array<{
    tool: WorkbenchTool;
    label: string;
    lead: string;
    accentColor: string;
    iconSrc: string;
    badge: string;
    disabled?: boolean;
  }> = [
    {
      tool: 'duplicate-fan' as const,
      label: workspaceCopy.tools['duplicate-fan'],
      lead:
        isChineseDesktopUiLocale(locale)
          ? '批量检测手机号、邮箱和平台唯一 ID，快速分流无重粉与重粉名单。'
          : 'Check phones, emails, and platform IDs in bulk, then split clean and duplicate lists.',
      accentColor: '#d49a3d',
      iconSrc: homeToolIconContacts,
      badge: isChineseDesktopUiLocale(locale) ? '批量检测' : 'Batch check'
    },
    {
      tool: 'teams' as const,
      label: workspaceCopy.tools.teams,
      lead:
        isChineseDesktopUiLocale(locale)
          ? '管理小组、成员和团队角色，按组织服务团队概览展示。'
          : 'Manage groups, members, and team roles from the org team overview.',
      accentColor: '#228be6',
      iconSrc: homeToolIconContacts,
      badge: isChineseDesktopUiLocale(locale) ? `${teamOverviewTotalCount} 个团队` : `${teamOverviewTotalCount} teams`
    },
    {
      tool: 'tag-center' as const,
      label: workspaceCopy.tools['tag-center'],
      lead:
        isChineseDesktopUiLocale(locale)
          ? '管理客户标签分组、标签项、选项、颜色和会话列表展示规则。'
          : 'Manage customer tag groups, tag items, options, colors, and conversation-list display rules.',
      accentColor: '#7c3aed',
      iconSrc: homeToolIconTagCenter,
      badge:
        isChineseDesktopUiLocale(locale)
          ? `${contactTagPreviewValueItems.length} 个字段`
          : `${contactTagPreviewValueItems.length} fields`
    },
    {
      tool: 'proxy-management' as const,
      label: workspaceCopy.tools['proxy-management'],
      lead:
        isChineseDesktopUiLocale(locale)
          ? '代理配置与端口绑定。'
          : 'Proxy configs and port binding.',
      accentColor: '#0f9f7a',
      iconSrc: homeToolIconSettings,
      badge:
        isChineseDesktopUiLocale(locale)
          ? `${socialProxyConfigs.length} 个代理`
          : `${socialProxyConfigs.length} proxies`
    },
    ...(quickPhraseEntryVisible
      ? [{
          tool: 'quick-phrase' as const,
          label: workspaceCopy.tools['quick-phrase'],
          lead: quickPhraseEntryLead,
          accentColor: '#d49a3d',
          iconSrc: homeToolIconQuickPhrase,
          badge: quickPhraseCapabilityLabel,
          disabled: quickPhraseEntryDisabled
        }]
      : []),
    {
      tool: 'settings' as const,
      label: workspaceCopy.tools.settings,
      lead:
        isChineseDesktopUiLocale(locale)
          ? '在首页标签页中管理语言、导航、消费模式、网络、通知和账号安全。'
          : 'Manage language, navigation, consumption mode, network, notifications, and account security in a home tab.',
      accentColor: '#475569',
      iconSrc: homeToolIconSettings,
      badge: isChineseDesktopUiLocale(locale) ? '宝金出海' : 'BJCH'
    }
  ];
  const homeWorkbenchCardMap = new Map(homeWorkbenchCards.map((card) => [card.tool, card]));
  const homeWorkspaceTabItems = homeWorkspaceTabs.map((tab) => {
    const card = tab.tool ? homeWorkbenchCardMap.get(tab.tool) ?? null : null;
    return {
      ...tab,
      label: tab.tool
        ? workspaceCopy.tools[tab.tool]
        : resolveDesktopUiLocalizedText(locale, {
            'zh-CN': '首页',
            'en-US': 'Home',
            'zh-TW': '首頁',
            'ja-JP': 'ホーム',
            'ko-KR': '홈',
            'th-TH': 'หน้าแรก',
            'vi-VN': 'Trang chủ',
            'id-ID': 'Beranda',
            'es-ES': 'Inicio',
            'pt-BR': 'Início'
          }),
      lead:
        card?.lead ??
        resolveDesktopUiLocalizedText(locale, {
          'zh-CN': '平台入口、工具入口和快捷操作会固定留在这个默认页签里。',
          'en-US': 'Platform entries, tool entries, and quick actions stay pinned in this default tab.',
          'zh-TW': '平台入口、工具入口與快捷操作會固定保留在這個預設頁籤。',
          'ja-JP': 'プラットフォーム入口、ツール入口、クイック操作はこの既定タブに固定されます。',
          'ko-KR': '플랫폼入口, 도구入口, 빠른 작업은 이 기본 탭에 고정됩니다.',
          'th-TH': 'ทางเข้าแพลตฟอร์ม เครื่องมือ และการทำงานด่วนจะอยู่ในแท็บเริ่มต้นนี้',
          'vi-VN': 'Lối vào nền tảng, công cụ và thao tác nhanh được ghim trong tab mặc định này.',
          'id-ID': 'Akses platform, alat, dan tindakan cepat disematkan di tab default ini.',
          'es-ES': 'Los accesos de plataforma, herramientas y acciones rápidas quedan fijados en esta pestaña predeterminada.',
          'pt-BR': 'Entradas de plataforma, ferramentas e ações rápidas ficam fixadas nesta aba padrão.'
        }),
      accentColor: card?.accentColor ?? '#2563eb'
    };
  });
  const duplicateFanNavLabel = workspaceCopy.tools['duplicate-fan'];
  const quickPhraseNavLabel = workspaceCopy.tools['quick-phrase'];
  const teamsNavLabel = workspaceCopy.tools.teams;
  const proxyManagementNavLabel = workspaceCopy.tools['proxy-management'];
  const preferencesNavLabel = workspaceCopy.tools.settings;
  const proxyManagementNavTitle = resolveDesktopUiLocalizedText(locale, {
    'zh-CN': '代理配置、检测与端口绑定',
    'en-US': 'Proxy configs, checks, and port binding',
    'zh-TW': '代理設定、檢測與端口綁定',
    'ja-JP': 'プロキシ設定、検査、ポート紐付け',
    'ko-KR': '프록시 설정, 검사 및 포트 연결',
    'th-TH': 'ตั้งค่าพร็อกซี ตรวจสอบ และผูกพอร์ต',
    'vi-VN': 'Cấu hình proxy, kiểm tra và gắn cổng',
    'id-ID': 'Konfigurasi proxy, pemeriksaan, dan pengikatan port',
    'es-ES': 'Configuración de proxy, comprobaciones y vinculación de puertos',
    'pt-BR': 'Configuração de proxy, verificações e vínculo de portas'
  });
  const primaryBottomNavItems = [
    {
      id: 'duplicate-fan',
      label: duplicateFanNavLabel,
      title: duplicateFanNavLabel,
      Icon: IconUsersGroup,
      active: selectedSection === 'home' && selectedWorkbenchTool === 'duplicate-fan',
      onClick: () => {
        openDuplicateFanDetectionEntry();
      }
    },
    ...(quickPhraseEntryVisible
      ? [{
          id: 'quick-phrase',
          label: quickPhraseNavLabel,
          title: quickPhraseEntryLead,
          Icon: IconSparkles,
          active: selectedSection === 'home' && selectedWorkbenchTool === 'quick-phrase',
          disabled: quickPhraseEntryDisabled,
          onClick: () => {
            openWorkbenchTool('quick-phrase');
          }
        }]
      : []),
    {
      id: 'teams',
      label: teamsNavLabel,
      title: currentTeamLabel,
      Icon: IconUserCircle,
      active: selectedSection === 'home' && selectedWorkbenchTool === 'teams',
      onClick: () => {
        openWorkbenchTool('teams');
      }
    },
    {
      id: 'proxy-management',
      label: proxyManagementNavLabel,
      title: proxyManagementNavTitle,
      Icon: IconCloudNetwork,
      active: selectedSection === 'home' && selectedWorkbenchTool === 'proxy-management',
      onClick: () => {
        openWorkbenchTool('proxy-management');
      }
    },
    {
      id: 'preferences',
      label: preferencesNavLabel,
      title: currentSettingsLabel,
      Icon: IconSettings,
      active: (selectedSection === 'home' && selectedWorkbenchTool === 'settings') || selectedSection === 'settings',
      onClick: () => {
        openWorkbenchTool('settings');
      }
    }
  ] satisfies Array<{
    id: string;
    label: string;
    title: string;
    Icon: ComponentType<{ size?: number; stroke?: number }>;
    active: boolean;
    disabled?: boolean;
    onClick: () => void;
  }>;
  const homeSocialPlatformCardMap = new Map(homeSocialPlatformCards.map((platform) => [platform.id, platform] as const));
  const homePlatformColumns = HOME_SCENE_PLATFORM_COLUMNS.map((column) =>
    column.flatMap((platformId) => {
      const platform = homeSocialPlatformCardMap.get(platformId);
      return platform ? [platform] : [];
    })
  ).filter((column) => column.length > 0);
  const homeOverviewRows = [
    {
      id: 'account',
      label: isChineseDesktopUiLocale(locale) ? '当前账号' : 'Current Account',
      value: auth?.username ?? summary?.auth?.username ?? '-',
      iconSrc: homeOverviewIconAccount
    },
    {
      id: 'team',
      label: isChineseDesktopUiLocale(locale) ? '当前团队' : 'Current Team',
      value: selectedTeam?.name ?? '-',
      iconSrc: homeOverviewIconTeam
    },
    {
      id: 'platforms',
      label: isChineseDesktopUiLocale(locale) ? '已开通平台' : 'Opened Platforms',
      value: String(registeredPlatforms.length),
      iconSrc: homeOverviewIconPlatforms
    },
    {
      id: 'mode',
      label: isChineseDesktopUiLocale(locale) ? '消费模式' : 'Consume Mode',
      value: entitlementModeLabel,
      iconSrc: homeOverviewIconMode
    },
    {
      id: 'entitlement',
      label: entitlementPrimaryLabel,
      value: quotaStatusBarDisplayValue,
      iconSrc: homeOverviewIconEntitlement
    }
  ];
  const homeOverviewPrimaryRows = homeOverviewRows.slice(0, 2);
  const homeOverviewMetricRows = homeOverviewRows.slice(2);
  const homeOverviewCard = (
    <Box className="home-aside-card home-aside-card--overview">
      <Box className="home-overview-card__primary">
        <Group justify="space-between" align="flex-start" wrap="nowrap" className="home-aside-card__header">
          <Text className="home-aside-card__title">{isChineseDesktopUiLocale(locale) ? '今日概览' : 'Today Overview'}</Text>
          <Box className="home-aside-card__avatar" aria-hidden="true">
            <img src={homeOverviewAvatar} alt="" />
          </Box>
        </Group>
        <Stack gap={0} className="home-overview-list home-overview-list--primary">
          {homeOverviewPrimaryRows.map((row) => (
            <Group
              key={row.id}
              justify="space-between"
              align="flex-start"
              wrap="nowrap"
              className="home-overview-row"
              data-overview-row={row.id}
            >
              <Box className="home-overview-row__label-group">
                <img className="home-overview-row__icon" src={row.iconSrc} alt="" aria-hidden="true" />
                <Text className="home-overview-row__label">{row.label}</Text>
              </Box>
              <Text className="home-overview-row__value">{row.value}</Text>
            </Group>
          ))}
        </Stack>
      </Box>
      <Box className="home-overview-card__metrics">
        <Stack gap={0} className="home-overview-list home-overview-list--metrics">
          {homeOverviewMetricRows.map((row) => (
            <Group
              key={row.id}
              justify="space-between"
              align="flex-start"
              wrap="nowrap"
              className="home-overview-row"
              data-overview-row={row.id}
            >
              <Box className="home-overview-row__label-group">
                <img className="home-overview-row__icon" src={row.iconSrc} alt="" aria-hidden="true" />
                <Text className="home-overview-row__label">{row.label}</Text>
              </Box>
              <Text className="home-overview-row__value">{row.value}</Text>
            </Group>
          ))}
        </Stack>
      </Box>
    </Box>
  );
  const homeAnnouncementItem: ClientAnnouncementV1 | null = announcementSnapshot?.homeItem ?? null;
  const announcementUnreadCount = normalizeUnreadCount(announcementSnapshot?.unreadCount);
  const homeAnnouncementFallbackText = isChineseDesktopUiLocale(locale) ? '暂无公告' : 'No announcements';
  const homeAnnouncementDisplayText = homeAnnouncementItem
    ? homeAnnouncementItem.summary || homeAnnouncementItem.title
    : announcementSnapshot
      ? isChineseDesktopUiLocale(locale) ? '暂无公告' : 'No announcements'
      : homeAnnouncementFallbackText;
  const homeSceneTitle =
    isChineseDesktopUiLocale(locale) ? `今天是不断变富有的第${wealthJourneyDay}天` : `Today is day ${wealthJourneyDay} of getting wealthier`;
  const homeSceneRestoreHint =
    isChineseDesktopUiLocale(locale)
      ? '正在恢复本地平台端口与一级菜单...'
      : 'Restoring local platform ports and primary navigation...';
  const showStatusBarInjection = selectedSection === 'platform' && !TOOL_PLATFORM_IDS.has(selectedPlatform);
  const statusBarInjectionValue = coveredPlatforms.includes(selectedPlatform)
    ? workspaceCopy.seamReady
    : workspaceCopy.seamPending;
  const statusBarInjectionTooltip = coveredPlatforms.includes(selectedPlatform)
    ? isChineseDesktopUiLocale(locale)
      ? '页面能力已接入，翻译和客户识别可用'
      : 'Page capabilities are ready for translation and contact recognition'
    : isChineseDesktopUiLocale(locale)
      ? '当前页面能力未接入，相关辅助功能可能不可用'
      : 'Page capabilities are not connected; assistant features may be unavailable';

  useLayoutEffect(() => {
    const listNode = homeWorkspaceTabsListRef.current;
    const activeShell = homeWorkspaceTabShellRefs.current[activeHomeWorkspaceTabId] ?? null;
    if (!listNode || !activeShell) {
      setHomeWorkspaceTabIndicator((current) =>
        current.ready ? { left: current.left, width: current.width, ready: false } : current
      );
      return undefined;
    }

    const updateIndicator = () => {
      const nextListNode = homeWorkspaceTabsListRef.current;
      const nextActiveShell = homeWorkspaceTabShellRefs.current[activeHomeWorkspaceTabId] ?? null;
      if (!nextListNode || !nextActiveShell) {
        setHomeWorkspaceTabIndicator((current) =>
          current.ready ? { left: current.left, width: current.width, ready: false } : current
        );
        return;
      }
      const listRect = nextListNode.getBoundingClientRect();
      const shellRect = nextActiveShell.getBoundingClientRect();
      const nextLeft = Math.round(shellRect.left - listRect.left);
      const nextWidth = Math.round(shellRect.width);
      setHomeWorkspaceTabIndicator((current) => {
        if (current.ready && current.left === nextLeft && current.width === nextWidth) {
          return current;
        }
        return {
          left: nextLeft,
          width: nextWidth,
          ready: true
        };
      });
    };

    updateIndicator();
    const frameId = window.requestAnimationFrame(updateIndicator);
    const resizeObserver =
      typeof ResizeObserver === 'function'
        ? new ResizeObserver(() => {
            updateIndicator();
          })
        : null;
    resizeObserver?.observe(listNode);
    resizeObserver?.observe(activeShell);
    window.addEventListener('resize', updateIndicator);

    return () => {
      window.cancelAnimationFrame(frameId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', updateIndicator);
    };
  }, [activeHomeWorkspaceTabId, homeWorkspaceTabs, selectedSection]);
  const selectedWorkbenchCard =
    homeWorkbenchCards.find((card) => card.tool === selectedWorkbenchTool) ?? null;
  const contactsToolTotalPages = Math.max(
    1,
    Math.ceil((contactsToolList?.total ?? 0) / Math.max(1, contactsToolList?.pageSize ?? CONTACTS_TOOL_PAGE_SIZE))
  );
  const contactsToolHasPendingTasks = Boolean(contactsToolSyncStatus?.pendingTasks);
  const contactsToolHasFailedTasks = Boolean(contactsToolSyncStatus?.failedTasks);
  const contactsToolHasImported = Boolean(contactsToolSyncStatus?.lastImportAt);
  const contactsToolCanTriggerLegacyImport = false;
  const contactsToolSyncBadge = contactsToolImporting
    ? {
        color: 'blue',
        label: isChineseDesktopUiLocale(locale) ? '启动同步' : 'Starting sync'
      }
    : contactsToolHasFailedTasks
      ? {
          color: 'red',
          label: isChineseDesktopUiLocale(locale) ? '同步失败' : 'Sync failed'
        }
      : contactsToolHasPendingTasks
        ? {
            color: 'yellow',
            label: isChineseDesktopUiLocale(locale) ? '同步中' : 'Syncing'
          }
        : contactsToolHasImported
          ? {
              color: 'green',
              label: isChineseDesktopUiLocale(locale) ? '已同步' : 'Synced'
            }
          : {
              color: 'gray',
              label: isChineseDesktopUiLocale(locale) ? '待同步' : 'Pending sync'
            };
  const contactsToolImportActionLabel = contactsToolHasFailedTasks
    ? isChineseDesktopUiLocale(locale)
      ? '重试同步'
      : 'Retry sync'
    : isChineseDesktopUiLocale(locale)
      ? '开始同步'
      : 'Start sync';
  const contactsToolSyncErrorMessage = contactsToolImportError ?? contactsToolSyncStatus?.lastError ?? null;
  const contactsToolDetailSections = buildContactProfileFormSections(
    buildContactProfileDraftData(contactsToolDetail),
    null,
    locale
  )
    .map((section) => ({
      ...section,
      entries: section.entries.filter((entry) => entry.value)
    }))
    .filter((section) => section.entries.length > 0);
  const contactProfileObservedConversationForDisplay = contactProfileObservedConversation ?? undefined;
  const contactPanelIdentityName =
    resolveObservedConversationDisplayName(contactProfileDetail?.contact, contactProfileObservedConversationForDisplay) ||
    resolveObservedConversationDisplayName(contactProfileMatchedContact, contactProfileObservedConversationForDisplay) ||
    selectedInstanceIdentityName ||
    selectedRuntimePlatformLabel;
  const contactPanelIdentityUid =
    contactProfileDetail?.contact.targetUid ||
    contactProfileMatchedContact?.targetUid ||
    contactProfileObservedConversation?.peerId.trim() ||
    contactProfileObservedConversation?.conversationId.trim() ||
    '';
  const contactPanelAvatarUrl =
    normalizeContactProfileAvatarUrl(contactProfileDetail?.contact.avatarUrl) ??
    normalizeContactProfileAvatarUrl(contactProfileMatchedContact?.avatarUrl) ??
    normalizeContactProfileAvatarUrl(contactProfileObservedConversation?.avatarUrl);
  const contactPanelAvatarLetters = contactProfileObservedConversation?.avatarInitials?.trim() ?? null;
  const contactPanelAvatarColor = contactProfileObservedConversation?.avatarColor?.trim() ?? null;
  const contactsToolDetailDayLabel = buildContactProfileEngagementDayLabelFromProfile(
    contactsToolDetail?.profileData,
    locale
  );
  const contactPanelDayLabel = buildContactProfileEngagementDayLabelFromProfile(
    contactProfileDetail?.profileData ?? contactProfileMatchedContact?.profileSummary,
    locale,
    contactProfileFieldSchemas
  );
  const resolveObservedConversationFirstContactDate = useCallback(
    async (currentConversation: DesktopContactProfileObservedConversation | null | undefined) => {
      if (!bridge || !selectedInstance?.instanceId || !currentConversation?.conversationId.trim()) {
        return '';
      }

      const contextResult = await bridge.queryConversationArchiveContext({
        platform: selectedPlatform,
        accountId: selectedInstance.instanceId,
        conversationId: currentConversation.conversationId.trim(),
        messageLimit: 1000,
        translatedMessageLimit: 0,
        attachmentLimit: 0,
        targetLang: isChineseDesktopUiLocale(locale) ? 'zh-CN' : 'en-US',
        mode: 'translate'
      });
      const messageDates = contextResult.messages
        .map((message) => normalizeContactProfileDateOnly(message.sentAt ?? message.updatedAt))
        .filter((date): date is string => Boolean(date));
      const threadDate = normalizeContactProfileDateOnly(contextResult.thread?.firstObservedAt);
      const visibleDate = normalizeContactProfileDateOnly(currentConversation.firstVisibleMessageDate);
      const candidateDates = [
        visibleDate,
        threadDate,
        ...messageDates
      ].filter((date): date is string => Boolean(date));
      return candidateDates.reduce<string>((earliest, current) => (!earliest || current < earliest ? current : earliest), '');
    },
    [bridge, locale, selectedInstance?.instanceId, selectedPlatform]
  );
  const contactProfilePendingSwitchTargetTitle =
    contactProfilePendingContextSwitch?.targetConversation?.title.trim() ||
    (isChineseDesktopUiLocale(locale) ? '新的客户会话' : 'the next customer conversation');
  const isResolvedContactProfileDetailReady = Boolean(
    contactProfileMatchedContact &&
      contactProfileDetail &&
      contactProfileDetail.contact.id === contactProfileMatchedContact.id
  );
  const canCreateContactProfileForCurrentConversation = Boolean(
    contactProfileObservedConversation &&
      !contactProfileMatchedContact &&
      !contactProfileLoading &&
      !contactProfileError &&
      selectedContactProfileAccountId &&
      !isEffectiveContactProfileServiceUnavailable
  );
  const shouldRenderContactProfileForm = Boolean(isResolvedContactProfileDetailReady || canCreateContactProfileForCurrentConversation);
  const contactPanelTagSections = buildContactTagPreviewSections(contactTagPreviewSchema, locale);
  const contactPanelHasTagValues = hasAnyContactTagValue(contactProfileDraftTagValues, contactTagPreviewSchema);
  const effectiveContactTagValuesBaseline =
    contactProfileTagValuesContactId && contactProfileTagValuesContactId === contactProfileDetail?.contact.id
      ? contactProfileTagValues
      : null;
  const pendingContactTagValuePatchRequest = buildContactTagValuePatchRequest(
    contactTagPreviewSchema,
    effectiveContactTagValuesBaseline,
    contactProfileDraftTagValues,
    contactProfileDraftTagValueColors
  );
  const hasPendingContactTagValueChanges = pendingContactTagValuePatchRequest.changes.length > 0;
  const shouldBlockIncompatibleContactTagSave =
    hasPendingContactTagValueChanges && isContactTagServiceIncompatible;
  const contactPanelFormSections = buildContactProfileFormSections(
    contactProfileDraftCore,
    contactProfileFieldSchemas,
    locale
  );
  const contactProfileHasPendingTasks = Boolean(contactProfileSyncStatus?.pendingTasks);
  const contactProfileHasFailedTasks = Boolean(contactProfileSyncStatus?.failedTasks);
  const contactProfileHasImported = Boolean(contactProfileSyncStatus?.lastImportAt);
  const contactProfileResetActionLabel =
    contactProfileRefreshStatus === 'updates-available'
      ? isChineseDesktopUiLocale(locale)
        ? '载入最新'
        : 'Load latest'
      : isChineseDesktopUiLocale(locale)
        ? '重置'
        : 'Reset';
  const contactProfileCanTriggerLegacyImport = false;
  const contactProfileSyncErrorMessage = contactProfileImportError ?? contactProfileSyncStatus?.lastError ?? null;
  const contactProfileRefreshFeedback =
    contactProfileError || !isResolvedContactProfileDetailReady
      ? null
      : contactProfileRefreshStatus === 'syncing-local'
        ? {
            tone: 'neutral' as const,
            color: 'dimmed' as const,
            label:
              isChineseDesktopUiLocale(locale)
                ? '已加载本地资料，正在同步最新信息…'
                : 'Loaded local profile data and syncing the latest information...'
          }
        : contactProfileRefreshStatus === 'updated'
          ? {
              tone: 'success' as const,
              color: 'teal' as const,
              label:
                isChineseDesktopUiLocale(locale) ? '已同步到最新资料' : 'Updated to the latest profile information'
            }
          : contactProfileRefreshStatus === 'up-to-date'
            ? {
                tone: 'neutral' as const,
                color: 'dimmed' as const,
                label:
                  isChineseDesktopUiLocale(locale) ? '当前资料已经是最新' : 'The current profile data is already up to date'
              }
            : contactProfileRefreshStatus === 'updates-available'
              ? {
                  tone: 'warning' as const,
                  color: 'orange' as const,
                  label:
                    isChineseDesktopUiLocale(locale)
                      ? '后台同步到了新资料，当前先保留你的编辑；点“载入最新”可切回最新信息。'
                      : 'New profile data is available in the background. Your draft is preserved; load the latest data when needed.'
                }
              : null;
  const contactProfileSyncBadge = contactProfileSaving
    ? {
        color: 'blue',
        label: isChineseDesktopUiLocale(locale) ? '保存中' : 'Saving'
      }
    : isEffectiveContactProfileServiceUnavailable
      ? {
          color: 'red',
          label: isChineseDesktopUiLocale(locale) ? '服务离线' : 'Service offline'
        }
    : contactProfileImporting
      ? null
    : contactProfileSaveError
      ? {
          color: 'red',
          label: isChineseDesktopUiLocale(locale) ? '保存失败' : 'Save failed'
        }
      : contactProfileHasFailedTasks
        ? {
            color: 'red',
            label: isChineseDesktopUiLocale(locale) ? '导入失败' : 'Import failed'
          }
        : contactProfileHasPendingTasks
          ? null
          : contactProfileHasImported
            ? {
                color: 'green',
                label: isChineseDesktopUiLocale(locale) ? '已同步' : 'Synced'
              }
            : null;
  const contactProfileImportActionLabel = contactProfileHasFailedTasks
    ? isChineseDesktopUiLocale(locale)
      ? '重试导入'
      : 'Retry import'
    : isChineseDesktopUiLocale(locale)
      ? '开始导入'
      : 'Start import';

  useEffect(() => {
    if (selectedWorkbenchTool !== 'tag-center') {
      setContactTagSchemaLoading(false);
      return;
    }

    if (!bridge || !isAuthenticated) {
      setContactTagSchemaLoading(false);
      return;
    }

    let active = true;
    setContactTagSchemaLoading(true);
    setContactTagSchemaError(null);

    void bridge
      .getContactProfileEffectiveSchemas()
      .then((schemas) => {
        if (!active) {
          return;
        }
        setContactProfileFieldSchemas(schemas.fieldSchema ?? null);
        setContactTagSchema(schemas.tagSchema);
        setContactTagSchemaError(null);
      })
      .catch((loadError) => {
        if (!active) {
          return;
        }
        setContactTagSchemaError(loadError instanceof Error ? loadError.message : 'contact_tag_schema_load_failed');
      })
      .finally(() => {
        if (active) {
          setContactTagSchemaLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [bridge, isAuthenticated, selectedWorkbenchTool]);

  useEffect(() => {
    if (selectedWorkbenchTool !== 'tag-center') {
      return;
    }
    if (tagCenterDraftDirty) {
      return;
    }
    setTagCenterDraftSchema(cloneContactTagSchema(contactTagPreviewSchema));
    setTagCenterSaveError(null);
    setTagCenterSaveResult(null);
  }, [contactTagPreviewSchemaSignature, selectedWorkbenchTool, tagCenterDraftDirty]);

  function updateTagCenterDraft(mutator: (schema: ContactTagSchemaV1) => ContactTagSchemaV1) {
    setTagCenterDraftSchema((current) =>
      normalizeContactTagSchemaDraft(mutator(cloneContactTagSchema(current ?? contactTagPreviewSchema)), locale)
    );
    setTagCenterDraftDirty(true);
    setTagCenterSaveError(null);
    setTagCenterSaveResult(null);
  }

  function handleTagCenterReset() {
    setTagCenterDraftSchema(cloneContactTagSchema(contactTagPreviewSchema));
    setTagCenterDraftDirty(false);
    setTagCenterSaveError(null);
    setTagCenterSaveResult(null);
  }

  useEffect(() => {
    if (selectedWorkbenchTool !== 'tag-center') {
      return;
    }
    if (!tagCenterEditorItemEntries.length) {
      if (tagCenterSelectedItemId !== null) {
        setTagCenterSelectedItemId(null);
      }
      if (isTagCenterItemModalOpen) {
        setIsTagCenterItemModalOpen(false);
      }
      return;
    }
    if (tagCenterSelectedItemId && tagCenterEditorItemEntries.some((entry) => entry.item.id === tagCenterSelectedItemId)) {
      return;
    }
    setTagCenterSelectedItemId(tagCenterEditorItemEntries[0]?.item.id ?? null);
  }, [isTagCenterItemModalOpen, selectedWorkbenchTool, tagCenterEditorItemEntries, tagCenterSelectedItemId]);

  useEffect(() => {
    if (!isTagCenterItemModalOpen) {
      if (tagCenterItemEditTab !== 'basic') {
        setTagCenterItemEditTab('basic');
      }
      return;
    }
    if (tagCenterItemEditTab === 'options' && !tagCenterSelectedItemHasOptions) {
      setTagCenterItemEditTab('basic');
    }
  }, [isTagCenterItemModalOpen, tagCenterItemEditTab, tagCenterSelectedItemHasOptions, tagCenterSelectedItemId]);

  useEffect(() => {
    if (selectedWorkbenchTool === "tag-center") {
      return;
    }
    setIsTagCenterItemModalOpen(false);
    clearTagCenterLivePreviewTimer();
    setIsTagCenterLivePreviewVisible(false);
    setIsTagCenterLivePreviewMounted(false);
  }, [selectedWorkbenchTool]);

  useLayoutEffect(() => {
    if (selectedWorkbenchTool !== "proxy-management") {
      return;
    }
    homeProxyPanelRef.current?.scrollTo({ top: 0, left: 0 });
  }, [selectedWorkbenchTool]);

  useEffect(() => {
    return () => {
      clearTagCenterLivePreviewTimer();
    };
  }, []);

  function openTagCenterAddGroupModal() {
    const nextIndex = tagCenterWorkingSchema.groups.length + 1;
    const label = isChineseDesktopUiLocale(locale) ? `新分组 ${nextIndex}` : `New Group ${nextIndex}`;
    setTagCenterGroupDraft({
      label,
      key: normalizeTagCenterKey(label, `group-${nextIndex}`)
    });
    setIsTagCenterGroupModalOpen(true);
  }

  function closeTagCenterAddGroupModal() {
    setIsTagCenterGroupModalOpen(false);
  }

  function handleTagCenterCreateGroup(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const fallbackIndex = tagCenterWorkingSchema.groups.length + 1;
    const label = tagCenterGroupDraft.label.trim() || (isChineseDesktopUiLocale(locale) ? `新分组 ${fallbackIndex}` : `New Group ${fallbackIndex}`);
    const baseKey = normalizeTagCenterKey(tagCenterGroupDraft.key || label, `group-${fallbackIndex}`);
    updateTagCenterDraft((schema) => {
      const existingKeys = new Set(schema.groups.map((group) => group.key.trim()).filter(Boolean));
      let key = baseKey;
      let suffix = 2;
      while (existingKeys.has(key)) {
        key = `${baseKey}-${suffix}`;
        suffix += 1;
      }
      const maxSortOrder = schema.groups.reduce((max, group) => Math.max(max, group.sortOrder || 0), 0);
      schema.groups.push({
        id: createTagCenterStableId('group'),
        key,
        label,
        sortOrder: maxSortOrder + 10,
        isEnabled: true
      });
      return schema;
    });
    setIsTagCenterGroupModalOpen(false);
  }

  function handleTagCenterMoveGroup(groupId: string, direction: -1 | 1) {
    updateTagCenterDraft((schema) => {
      const groups = [...schema.groups].sort((left, right) => left.sortOrder - right.sortOrder);
      const index = groups.findIndex((group) => group.id === groupId);
      const targetIndex = index + direction;
      if (index < 0 || targetIndex < 0 || targetIndex >= groups.length) {
        return schema;
      }
      const [current] = groups.splice(index, 1);
      groups.splice(targetIndex, 0, current);
      schema.groups = groups;
      return schema;
    });
  }

  function handleTagCenterRemoveGroup(groupId: string) {
    updateTagCenterDraft((schema) => {
      schema.groups = schema.groups.filter((group) => group.id !== groupId);
      schema.items = schema.items.map((item) =>
        item.groupId === groupId
          ? {
              ...item,
              groupId: undefined
            }
          : item
      );
      return schema;
    });
  }

  function handleTagCenterGroupChange(
    groupId: string,
    field: 'label' | 'key' | 'isEnabled',
    value: string | boolean
  ) {
    updateTagCenterDraft((schema) => {
      schema.groups = schema.groups.map((group) =>
        group.id === groupId
          ? {
              ...group,
              [field]: value
            }
          : group
      );
      return schema;
    });
  }

  function handleTagCenterAddItem(groupId: string | null, itemType: ContactTagItemTypeV1) {
    const nextItemID = createTagCenterStableId(itemType);
    setTagCenterSelectedItemId(nextItemID);
    setTagCenterItemEditTab('basic');
    setIsTagCenterItemModalOpen(true);
    updateTagCenterDraft((schema) => {
      const peerCount = schema.items.filter((item) => (item.groupId ?? '') === (groupId ?? '')).length + 1;
      const baseLabel =
        itemType === 'divider'
          ? isChineseDesktopUiLocale(locale)
            ? `分割线 ${peerCount}`
            : `Divider ${peerCount}`
          : isChineseDesktopUiLocale(locale)
            ? `新标签项 ${peerCount}`
            : `New Tag Item ${peerCount}`;
      schema.items.push({
        id: nextItemID,
        key: normalizeTagCenterKey(baseLabel, `${itemType}-${peerCount}`),
        groupId: groupId ?? undefined,
        label: baseLabel,
        itemType,
        color: TAG_CENTER_DEFAULT_COLOR,
        sortOrder: (peerCount + 1) * 10,
        showInConversationList: false,
        conversationListOrder: (peerCount + 1) * 10,
        placeholderText: defaultPlaceholderTextForContactTagItemType(itemType, locale, baseLabel),
        options: isContactTagOptionItemType(itemType)
          ? [buildDefaultContactTagOption(1, locale, TAG_CENTER_DEFAULT_COLOR)]
          : [],
        isEnabled: true
      });
      return schema;
    });
  }

  function handleTagCenterMoveItem(itemId: string, direction: -1 | 1) {
    updateTagCenterDraft((schema) => {
      const currentItem = schema.items.find((item) => item.id === itemId);
      if (!currentItem) {
        return schema;
      }
      const peerItems = schema.items
        .filter((item) => (item.groupId ?? '') === (currentItem.groupId ?? ''))
        .sort((left, right) => left.sortOrder - right.sortOrder);
      const index = peerItems.findIndex((item) => item.id === itemId);
      const targetIndex = index + direction;
      if (index < 0 || targetIndex < 0 || targetIndex >= peerItems.length) {
        return schema;
      }
      const [movingItem] = peerItems.splice(index, 1);
      peerItems.splice(targetIndex, 0, movingItem);
      const peerOrderMap = new Map(peerItems.map((item, peerIndex) => [item.id, (peerIndex + 1) * 10]));
      schema.items = schema.items.map((item) =>
        peerOrderMap.has(item.id)
          ? {
              ...item,
              sortOrder: peerOrderMap.get(item.id) ?? item.sortOrder
            }
          : item
      );
      return schema;
    });
  }

  function handleTagCenterRemoveItem(itemId: string) {
    if (tagCenterSelectedItemId === itemId) {
      setIsTagCenterItemModalOpen(false);
    }
    updateTagCenterDraft((schema) => {
      schema.items = schema.items.filter((item) => item.id !== itemId);
      return schema;
    });
  }

  function confirmTagCenterRemoveItem(item: Pick<ContactTagItemV1, 'id' | 'label'>) {
    const confirmed = window.confirm(
      isChineseDesktopUiLocale(locale)
        ? `确认删除「${item.label}」？已有客户的这个标签值可能不再展示。`
        : `Delete "${item.label}"? Existing customer values for this tag may no longer be displayed.`
    );
    if (!confirmed) {
      return;
    }
    handleTagCenterRemoveItem(item.id);
  }

  function handleTagCenterAddOption(itemId: string) {
    updateTagCenterDraft((schema) => {
      schema.items = schema.items.map((item) => {
        if (item.id !== itemId || !isContactTagOptionItemType(item.itemType)) {
          return item;
        }
        const nextIndex = sortContactTagOptions(item.options).length + 1;
        return {
          ...item,
          options: [
            ...sortContactTagOptions(item.options),
            buildDefaultContactTagOption(nextIndex, locale, item.color?.trim() || TAG_CENTER_DEFAULT_COLOR)
          ]
        };
      });
      return schema;
    });
  }

  function handleTagCenterMoveOption(itemId: string, optionId: string, direction: -1 | 1) {
    updateTagCenterDraft((schema) => {
      schema.items = schema.items.map((item) => {
        if (item.id !== itemId || !isContactTagOptionItemType(item.itemType)) {
          return item;
        }
        const options = sortContactTagOptions(item.options);
        const index = options.findIndex((option) => option.id === optionId);
        const targetIndex = index + direction;
        if (index < 0 || targetIndex < 0 || targetIndex >= options.length) {
          return item;
        }
        const [movingOption] = options.splice(index, 1);
        options.splice(targetIndex, 0, movingOption);
        return {
          ...item,
          options: options.map((option, optionIndex) => ({
            ...option,
            sortOrder: (optionIndex + 1) * 10
          }))
        };
      });
      return schema;
    });
  }

  function handleTagCenterRemoveOption(itemId: string, optionId: string) {
    updateTagCenterDraft((schema) => {
      schema.items = schema.items.map((item) => {
        if (item.id !== itemId || !isContactTagOptionItemType(item.itemType)) {
          return item;
        }
        return {
          ...item,
          options: sortContactTagOptions(item.options).filter((option) => option.id !== optionId)
        };
      });
      return schema;
    });
  }

  function handleTagCenterOptionChange(
    itemId: string,
    optionId: string,
    field: 'label' | 'value' | 'color' | 'isEnabled',
    value: string | boolean
  ) {
    updateTagCenterDraft((schema) => {
      schema.items = schema.items.map((item) => {
        if (item.id !== itemId || !isContactTagOptionItemType(item.itemType)) {
          return item;
        }
        return {
          ...item,
          options: sortContactTagOptions(item.options).map((option) =>
            option.id === optionId
              ? {
                  ...option,
                  [field]: value
                }
              : option
          )
        };
      });
      return schema;
    });
  }

  function handleTagCenterItemChange(
    itemId: string,
    field:
      | 'label'
      | 'key'
      | 'groupId'
      | 'itemType'
      | 'color'
      | 'showInConversationList'
      | 'conversationListOrder'
      | 'placeholderText'
      | 'isEnabled',
    value: string | boolean
  ) {
    updateTagCenterDraft((schema) => {
      schema.items = schema.items.map((item) => {
        if (item.id !== itemId) {
          return item;
        }
        const nextItem = {
          ...item,
          [field]:
            field === 'groupId'
              ? String(value).trim() || undefined
              : field === 'conversationListOrder'
                ? Math.max(0, Number.parseInt(String(value), 10) || 0)
              : value
        };
        if (field === 'itemType') {
          const nextItemType = value as ContactTagItemTypeV1;
          nextItem.placeholderText = defaultPlaceholderTextForContactTagItemType(
            nextItemType,
            locale,
            nextItem.label
          );
          if (nextItemType === 'divider') {
            nextItem.options = [];
            nextItem.showInConversationList = false;
          } else if (isContactTagOptionItemType(nextItemType)) {
            nextItem.options = sortContactTagOptions(item.options);
            if (!nextItem.options.length) {
              nextItem.options = [buildDefaultContactTagOption(1, locale, nextItem.color?.trim() || TAG_CENTER_DEFAULT_COLOR)];
            }
          } else {
            nextItem.options = [];
          }
        }
        if (field === 'showInConversationList' && value && (!nextItem.conversationListOrder || nextItem.conversationListOrder < 0)) {
          nextItem.conversationListOrder = Math.max(0, nextItem.sortOrder);
        }
        if (field === 'color' && !String(value).trim()) {
          nextItem.color = TAG_CENTER_DEFAULT_COLOR;
        }
        if (nextItem.itemType === 'divider') {
          nextItem.showInConversationList = false;
        }
        return nextItem;
      });
      return schema;
    });
  }

  async function handleTagCenterSave() {
    if (!bridge || !isAuthenticated) {
      return;
    }
    if (isTagCenterSaveBlocked) {
      setTagCenterSaveError(
        contactTagServiceGuardMessage ??
          (isChineseDesktopUiLocale(locale)
            ? '当前联系资料服务不可用，无法保存标签 schema。'
            : 'The contact profile service is unavailable, so the tag schema cannot be saved.')
      );
      return;
    }

    setTagCenterSaving(true);
    setTagCenterSaveError(null);
    setTagCenterSaveResult(null);
    try {
      const savedSchema = await bridge.upsertContactTagSchema({
        payload: normalizeContactTagSchemaDraft(tagCenterWorkingSchema, locale)
      });
      setContactTagSchema(savedSchema);
      setTagCenterDraftSchema(cloneContactTagSchema(savedSchema));
      setTagCenterDraftDirty(false);
      setContactTagSchemaError(null);
      setTagCenterSaveResult(isChineseDesktopUiLocale(locale) ? '标签 schema 已保存' : 'Tag schema saved');
    } catch (saveError) {
      setTagCenterSaveError(
        saveError instanceof Error ? saveError.message : 'contact_tag_schema_save_failed'
      );
    } finally {
      setTagCenterSaving(false);
    }
  }

  useEffect(() => {
    if (selectedWorkbenchTool !== 'contacts') {
      return;
    }

    if (!contactsToolInstances.length) {
      setContactsToolInstanceId(null);
      return;
    }

    if (contactsToolInstanceId && contactsToolInstances.some((entry) => entry.instance.instanceId === contactsToolInstanceId)) {
      return;
    }

    setContactsToolInstanceId(preferredContactsToolInstanceId);
  }, [
    contactsToolInstanceId,
    contactsToolInstances,
    preferredContactsToolInstanceId,
    selectedWorkbenchTool
  ]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const normalizedKeyword = contactsToolKeywordInput.trim();
      setContactsToolKeyword((current) => (current === normalizedKeyword ? current : normalizedKeyword));
      setContactsToolPage(1);
    }, 240);

    return () => {
      window.clearTimeout(timer);
    };
  }, [contactsToolKeywordInput]);

  useEffect(() => {
    contactsToolAutoImportRequestedRef.current = null;
    setContactsToolImportError(null);
    setContactsToolAccount(null);
    setContactsToolList(null);
    setContactsToolSyncStatus(null);
    setContactsToolSelectedContactId(null);
    setContactsToolDetail(null);
    setContactsToolDetailError(null);
    setContactsToolViewport({
      start: 0,
      count: CONTACT_PROFILE_CANDIDATE_INITIAL_VISIBLE_COUNT
    });
    if (contactsToolListRef.current) {
      contactsToolListRef.current.scrollTop = 0;
    }
  }, [selectedContactsToolAccountId]);

  useEffect(() => {
    if (selectedWorkbenchTool !== 'contacts') {
      return;
    }

    const timer = window.requestAnimationFrame(() => {
      updateContactsToolViewport();
    });

    return () => {
      window.cancelAnimationFrame(timer);
    };
  }, [contactsToolList?.items.length, selectedWorkbenchTool]);

  useEffect(() => {
    if (selectedWorkbenchTool !== 'contacts' || !bridge || !contactsToolList?.items.length) {
      return;
    }

    let active = true;

    void bridge
      .hydrateContactProfileListItems({
        items: contactsToolList.items,
        visibleStart: contactsToolViewport.start,
        visibleCount: contactsToolViewport.count
      })
      .then((hydratedItems) => {
        if (!active || !contactsToolList || !didContactProfileListItemsChange(contactsToolList.items, hydratedItems)) {
          return;
        }

        setContactsToolList({
          ...contactsToolList,
          items: hydratedItems
        });
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [
    bridge,
    contactsToolList,
    contactsToolViewport.count,
    contactsToolViewport.start,
    selectedWorkbenchTool
  ]);

  useEffect(() => {
    let active = true;
    let timer: number | undefined;

    async function loadContactsTool() {
      if (!bridge || selectedWorkbenchTool !== 'contacts' || !selectedContactsToolInstance || !selectedContactsToolAccountId) {
        if (active) {
          setContactsToolLoading(false);
          setContactsToolError(null);
        }
        return;
      }

      setContactsToolLoading(true);
      setContactsToolError(null);

      try {
        const accountSnapshotPayload: ContactProfileAccountSnapshotV1 = {
          platform: selectedContactsToolInstance.platform,
          instanceId: selectedContactsToolInstance.instanceId,
          sessionId: selectedContactsToolInstance.instanceId,
          externalAccountUid: selectedContactsToolUid || selectedContactsToolInstance.cachedUid || undefined,
          displayName: selectedContactsToolDisplayName || selectedContactsToolInstance.displayName,
          avatarUrl: selectedContactsToolAvatarUrl,
          authState: selectedContactsToolEntry?.authState ?? selectedContactsToolInstance.status,
          capturedAt: new Date().toISOString()
        };

        const [account, syncStatus, response] = await Promise.all([
          bridge.upsertContactProfileAccount({
            accountId: selectedContactsToolAccountId,
            payload: accountSnapshotPayload
          }),
          bridge.getContactProfileSyncStatus({ accountId: selectedContactsToolAccountId }),
          bridge.listContactProfiles({
            accountId: selectedContactsToolAccountId,
            keyword: contactsToolKeyword || undefined,
            page: contactsToolPage,
            pageSize: CONTACTS_TOOL_PAGE_SIZE,
            prefetchAvatarCount: 0
          })
        ]);

        if (!active) {
          return;
        }

        setContactsToolAccount(account);
        setContactsToolSyncStatus(syncStatus);
        setContactsToolImportError(null);
        setContactsToolList(response);
        setContactsToolSelectedContactId((current) => {
          if (current && response.items.some((item) => item.id === current)) {
            return current;
          }
          return response.items[0]?.id ?? null;
        });
      } catch (loadError) {
        if (!active) {
          return;
        }
        setContactsToolError(loadError instanceof Error ? loadError.message : 'contacts_tool_load_failed');
        setContactsToolList(null);
        setContactsToolSelectedContactId(null);
        setContactsToolDetail(null);
      } finally {
        if (active) {
          setContactsToolLoading(false);
        }
      }
    }

    void loadContactsTool();
    if (bridge && selectedWorkbenchTool === 'contacts' && selectedContactsToolAccountId) {
      timer = window.setInterval(() => {
        void loadContactsTool();
      }, 8_000);
    }

    return () => {
      active = false;
      if (timer) {
        window.clearInterval(timer);
      }
    };
  }, [
    bridge,
    contactsToolKeyword,
    contactsToolPage,
    selectedContactsToolAccountId,
    selectedContactsToolInstance?.cachedAvatarUrl,
    selectedContactsToolInstance?.cachedDisplayName,
    selectedContactsToolInstance?.cachedUid,
    selectedContactsToolInstance?.displayName,
    selectedContactsToolInstance?.instanceId,
    selectedContactsToolInstance?.platform,
    selectedContactsToolInstance?.status,
    selectedWorkbenchTool
  ]);

  useEffect(() => {
    if (
      selectedWorkbenchTool !== 'contacts' ||
      !bridge ||
      !selectedContactsToolAccountId ||
      contactsToolImporting ||
      contactsToolHasPendingTasks ||
      contactsToolHasFailedTasks ||
      contactsToolHasImported
    ) {
      return;
    }

    if (contactsToolAutoImportRequestedRef.current === selectedContactsToolAccountId) {
      return;
    }

    contactsToolAutoImportRequestedRef.current = selectedContactsToolAccountId;
    void handleTriggerContactsToolLegacyImport('auto');
  }, [
    bridge,
    contactsToolHasFailedTasks,
    contactsToolHasImported,
    contactsToolHasPendingTasks,
    contactsToolImporting,
    selectedContactsToolAccountId,
    selectedWorkbenchTool
  ]);

  useEffect(() => {
    let active = true;

    async function loadContactsToolDetail() {
      if (!bridge || selectedWorkbenchTool !== 'contacts' || !selectedContactsToolAccountId || !contactsToolSelectedContactId) {
        if (active) {
          setContactsToolDetail(null);
          setContactsToolDetailError(null);
          setContactsToolDetailLoading(false);
        }
        return;
      }

      setContactsToolDetailLoading(true);
      setContactsToolDetailError(null);

      try {
        const detail = await bridge.getContactProfile({
          accountId: selectedContactsToolAccountId,
          contactId: contactsToolSelectedContactId
        });
        if (!active) {
          return;
        }
        setContactsToolDetail(detail);
      } catch (detailError) {
        if (!active) {
          return;
        }
        setContactsToolDetail(null);
        setContactsToolDetailError(detailError instanceof Error ? detailError.message : 'contacts_tool_detail_failed');
      } finally {
        if (active) {
          setContactsToolDetailLoading(false);
        }
      }
    }

    void loadContactsToolDetail();

    return () => {
      active = false;
    };
  }, [
    bridge,
    contactsToolSelectedContactId,
    selectedContactsToolAccountId,
    selectedWorkbenchTool
  ]);

  useEffect(() => {
    contactProfileAutoImportRequestedRef.current = null;
    contactProfileAutoMergeSignatureRef.current = null;
    setContactProfileImportError(null);
    setContactProfileCandidateItems([]);
    setContactProfileCandidateViewport({
      start: 0,
      count: CONTACT_PROFILE_CANDIDATE_INITIAL_VISIBLE_COUNT
    });
  }, [selectedContactProfileAccountId]);

  useEffect(() => {
    const timer = window.requestAnimationFrame(() => {
      refreshContactProfileCandidateViewport();
    });
    return () => {
      window.cancelAnimationFrame(timer);
    };
  }, [contactProfileCandidateItems.length, isPlatformAsideExpanded, selectedPlatformAsideTab]);

  useEffect(() => {
    if (!bridge || contactProfileCandidateItems.length === 0) {
      return;
    }

    let active = true;

    void bridge
      .hydrateContactProfileListItems({
        items: contactProfileCandidateItems,
        visibleStart: contactProfileCandidateViewport.start,
        visibleCount: contactProfileCandidateViewport.count
      })
      .then((hydratedItems) => {
        if (!active || !didContactProfileListItemsChange(contactProfileCandidateItems, hydratedItems)) {
          return;
        }
        setContactProfileCandidateItems(hydratedItems);
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [
    bridge,
    contactProfileCandidateItems,
    contactProfileCandidateViewport.start,
    contactProfileCandidateViewport.count
  ]);

  useEffect(() => {
    if (
      !bridge ||
      !selectedContactProfileAccountId ||
      !contactProfileDetail ||
      !contactProfileObservedConversation ||
      contactProfileDraftDirty ||
      contactProfileSaving
    ) {
      return;
    }

    let active = true;

    void (async () => {
      const firstContactDate = await resolveObservedConversationFirstContactDate(contactProfileObservedConversation)
        .catch((error) => {
          console.warn('contact_profile_first_contact_date_resolve_failed', error);
          return '';
        });

      if (!active) {
        return;
      }

      const mergePayload = buildObservedConversationMergePayload(
        contactProfileDetail,
        contactProfileObservedConversation,
        firstContactDate,
        contactProfileFieldSchemas
      );
      if (!mergePayload) {
        contactProfileAutoMergeSignatureRef.current = null;
        return;
      }

      const signature = JSON.stringify([
        selectedContactProfileAccountId,
        contactProfileDetail.contact.id,
        mergePayload.profileData.name ?? '',
        mergePayload.profileData.peerId ?? '',
        mergePayload.profileData.conversationId ?? '',
        mergePayload.profileData.kind ?? '',
        mergePayload.profileData[CONTACT_PROFILE_FIRST_CONTACT_FIELD_KEY] ?? ''
      ]);
      if (contactProfileAutoMergeSignatureRef.current === signature) {
        return;
      }

      contactProfileAutoMergeSignatureRef.current = signature;
      const result = await bridge.patchContactProfile({
        accountId: selectedContactProfileAccountId,
        contactId: contactProfileDetail.contact.id,
        payload: mergePayload
      });

      if (!active) {
        return;
      }
      applyContactProfileUpdateResult(result);
      setContactProfileDraftDirty(false);
      if (
        (selectedPlatform === 'telegram' || selectedPlatform === 'whatsapp') &&
        selectedInstance?.instanceId
      ) {
        await bridge
          .refreshContactProfileConversationDecorations({
            platform: selectedPlatform,
            instanceId: selectedInstance.instanceId
          })
          .catch((error) => {
            console.warn('contact_profile_auto_merge_decoration_refresh_failed', error);
          });
      }
    })()
      .catch((error) => {
        if (!active) {
          return;
        }
        contactProfileAutoMergeSignatureRef.current = null;
        console.warn('contact_profile_auto_merge_failed', error);
      });

    return () => {
      active = false;
    };
  }, [
    bridge,
    contactProfileDetail,
    contactProfileFieldSchemas,
    contactProfileDraftDirty,
    contactProfileSaving,
    resolveObservedConversationFirstContactDate,
    selectedContactProfileAccountId,
    selectedInstance?.instanceId,
    selectedPlatform,
    contactProfileObservedConversation
  ]);

  useEffect(() => {
    const nextDraftSourceId =
      contactProfileDetail?.contact.id ??
      (contactProfileObservedConversation && !contactProfileMatchedContact && selectedContactProfileAccountId
        ? `draft:${selectedContactProfileAccountId}|${contactProfileObservedConversation.peerId}|${contactProfileObservedConversation.conversationId}|${contactProfileObservedConversation.title}`
        : null);
    const didContactChange = contactProfileDraftContactIdRef.current !== nextDraftSourceId;
    contactProfileDraftContactIdRef.current = nextDraftSourceId;

    if (!contactProfileDetail) {
      if (contactProfileObservedConversation && !contactProfileMatchedContact) {
        if (!didContactChange && contactProfileDraftDirty) {
          return;
        }
        setContactProfileDraftCore(buildObservedConversationDraftData(contactProfileObservedConversation));
        setContactProfileDraftTagsText('');
        setContactProfileDraftTagValues({});
        setContactProfileDraftTagValueColors({});
        setContactProfileDraftDirty(false);
        setContactProfileSaveError(null);
        return;
      }
      setContactProfileDraftCore({});
      setContactProfileDraftTagsText('');
      setContactProfileDraftTagValues({});
      setContactProfileDraftTagValueColors({});
      setContactProfileDraftDirty(false);
      setContactProfileSaveError(null);
      return;
    }

    if (!didContactChange && contactProfileDraftDirty) {
      return;
    }

    setContactProfileDraftCore(buildContactProfileDraftData(contactProfileDetail));
    setContactProfileDraftTagsText('');
    setContactProfileDraftTagValues(
      buildContactTagDraftValues(
        contactProfileTagValuesContactId === contactProfileDetail.contact.id ? contactProfileTagValues : null
      )
    );
    setContactProfileDraftTagValueColors(
      buildContactTagDraftColors(
        contactProfileTagValuesContactId === contactProfileDetail.contact.id ? contactProfileTagValues : null
      )
    );
    setContactProfileDraftDirty(false);
    setContactProfileSaveError(null);
  }, [
    contactProfileDetail,
    contactProfileDraftDirty,
    contactProfileMatchedContact,
    contactProfileTagValues,
    contactProfileTagValuesContactId,
    selectedContactProfileAccountId,
    contactProfileObservedConversation
  ]);

  const resetContactProfilePanelForContextSwitch = (conversation: DesktopContactProfileObservedConversation | null | undefined) => {
    setContactProfileMatchedContact(null);
    setContactProfileDetail(null);
    setContactProfileCandidateItems([]);
    setContactProfileTagValues(null);
    setContactProfileTagValuesContactId(null);
    setContactProfileTagValuesError(null);
    setContactProfileError(null);
    setContactProfileSaveError(null);
    setContactProfileImportError(null);
    setContactProfileLoading(
      Boolean(
        bridge &&
          selectedSection === 'platform' &&
          isPlatformAsideExpanded &&
          selectedPlatformAsideTab === 'contactTags' &&
          selectedContactProfileAccountId &&
          conversation
      )
    );
    setContactProfileDraftCore(conversation ? buildObservedConversationDraftData(conversation) : {});
    setContactProfileDraftTagsText('');
    setContactProfileDraftTagValues({});
    setContactProfileDraftTagValueColors({});
    setContactProfileDraftDirty(false);
    contactProfileLoadedKeyRef.current = null;
    showContactProfileRefreshStatus('idle');
  };

  const applyContactProfileFocusContext = (request: DesktopContactProfileFocusRequest) => {
    markManualWorkspaceSelection();
    workspaceBrowserRestoreKickKeyRef.current = null;
    setSelectedSection('platform');
    setSelectedPlatform(request.platform);
    setSelectedInstanceId(request.instanceId);
    setSelectedPlatformAsideTab('contactTags');
    setIsPlatformAsideExpanded(true);
    setFloatingNav(null);
    setContactProfileFocusRequest(request);
    resetContactProfilePanelForContextSwitch(request.conversation);
    void persistWorkspaceSection('platform');
  };

  const platformAsideTabs: Array<{
    id: PlatformAsideTab;
    label: string;
    Icon: ComponentType<{ size?: number; stroke?: number }>;
    disabled?: boolean;
  }> = [
    {
      id: 'platformInfo',
      label: isChineseDesktopUiLocale(locale) ? '平台信息' : 'Platform Info',
      Icon: IconSparkles
    },
    {
      id: 'quickActions',
      label: workspaceCopy.quickActions,
      Icon: IconSettings
    }
  ];

  const handlePlatformAsideTabToggle = (tabId: PlatformAsideTab) => {
    if (selectedPlatformAsideTab === tabId) {
      setIsPlatformAsideExpanded((current) => !current);
      return;
    }

    if (tabId !== 'contactTags') {
      setContactProfilePendingContextSwitch(null);
      setContactProfileFocusRequest(null);
    }
    setSelectedPlatformAsideTab(tabId);
    setIsPlatformAsideExpanded(true);
  };

  useEffect(() => {
    if (!bridge || typeof bridge.onContactProfileFocusRequest !== 'function') {
      return;
    }

    return bridge.onContactProfileFocusRequest((request) => {
      if (!request || (request.platform !== 'telegram' && request.platform !== 'whatsapp') || !request.instanceId) {
        return;
      }

      const nextConversationSignature = buildObservedConversationSignature(request.conversation);
      if (contactProfileDraftDirtyRef.current && nextConversationSignature !== contactProfileObservedConversationSignature) {
        setContactProfilePendingContextSwitch({
          kind: 'focus',
          request,
          targetConversation: request.conversation
        });
        return;
      }

      setContactProfilePendingContextSwitch(null);
      applyContactProfileFocusContext(request);
    });
  }, [applyContactProfileFocusContext, bridge, contactProfileObservedConversationSignature]);

  useEffect(() => {
    if (
      selectedSection !== 'platform' ||
      !isPlatformAsideExpanded ||
      selectedPlatformAsideTab !== 'contactTags' ||
      (selectedPlatform !== 'telegram' && selectedPlatform !== 'whatsapp') ||
      !selectedInstance?.instanceId ||
      contactProfileDraftDirty ||
      contactProfileSaving ||
      contactProfilePendingContextSwitch
    ) {
      return;
    }

    const observedConversation = selectedObservedPlatformState?.currentConversation as
      | (Partial<DesktopContactProfileObservedConversation> & { chatId?: string })
      | undefined;
    if (!observedConversation) {
      return;
    }

    const conversationId = String(observedConversation.conversationId ?? '').trim();
    const peerId = String(observedConversation.peerId ?? observedConversation.chatId ?? conversationId).trim();
    const title = String(observedConversation.title ?? '').trim();
    if (!conversationId || !title) {
      return;
    }

    const rawKind = String(observedConversation.kind ?? 'user').trim();
    const kind: DesktopContactProfileObservedConversation['kind'] =
      rawKind === 'group' ||
      rawKind === 'channel' ||
      rawKind === 'bot' ||
      rawKind === 'community' ||
      rawKind === 'broadcast'
        ? rawKind
        : 'user';
    const conversation: DesktopContactProfileObservedConversation = {
      conversationId,
      peerId: peerId || conversationId,
      title,
      kind,
      avatarUrl: typeof observedConversation.avatarUrl === 'string' ? observedConversation.avatarUrl : undefined,
      avatarInitials:
        typeof observedConversation.avatarInitials === 'string' ? observedConversation.avatarInitials : undefined,
      avatarColor: typeof observedConversation.avatarColor === 'string' ? observedConversation.avatarColor : undefined,
      firstVisibleMessageDate:
        typeof observedConversation.firstVisibleMessageDate === 'string'
          ? observedConversation.firstVisibleMessageDate
          : undefined,
      unreadCount: typeof observedConversation.unreadCount === 'number' ? observedConversation.unreadCount : undefined,
      pinned: typeof observedConversation.pinned === 'boolean' ? observedConversation.pinned : undefined
    };

    const nextSignature = buildObservedConversationSignature(conversation);
    if (!nextSignature || nextSignature === contactProfileObservedConversationSignature) {
      return;
    }

    applyContactProfileFocusContext({
      platform: selectedPlatform,
      instanceId: selectedInstance.instanceId,
      matchedContactId: null,
      source: 'conversation-list-edit-button',
      conversation
    });
  }, [
    applyContactProfileFocusContext,
    contactProfileDraftDirty,
    contactProfileObservedConversationSignature,
    contactProfilePendingContextSwitch,
    contactProfileSaving,
    isPlatformAsideExpanded,
    selectedInstance?.instanceId,
    selectedObservedPlatformState?.currentConversation,
    selectedPlatform,
    selectedPlatformAsideTab,
    selectedSection
  ]);

  useEffect(() => {
    if (!bridge || typeof bridge.onContactProfileRefreshRequest !== 'function') {
      return;
    }

    return bridge.onContactProfileRefreshRequest((request) => {
      if (!request || selectedPlatform !== request.platform || selectedInstance?.instanceId !== request.instanceId) {
        return;
      }
      if (selectedSection !== 'platform' || !isPlatformAsideExpanded || selectedPlatformAsideTab !== 'contactTags') {
        return;
      }

      const requestContactId = typeof request.contactId === 'string' ? request.contactId.trim() : '';
      const currentContactIds = [
        contactProfileDetailRef.current?.contact.id,
        contactProfileMatchedContact?.id,
        contactProfileFocusedMatchedContactId
      ].filter((value): value is string => Boolean(value));
      if (requestContactId && currentContactIds.length > 0 && !currentContactIds.includes(requestContactId)) {
        return;
      }

      if (!requestContactId && request.conversation) {
        const requestConversationSignature = buildObservedConversationSignature(request.conversation);
        if (
          contactProfileObservedConversationSignature &&
          requestConversationSignature &&
          contactProfileObservedConversationSignature !== requestConversationSignature
        ) {
          return;
        }
      }

      setContactProfileExternalRefreshNonce((current) => current + 1);
    });
  }, [
    bridge,
    contactProfileFocusedMatchedContactId,
    contactProfileMatchedContact?.id,
    contactProfileObservedConversationSignature,
    isPlatformAsideExpanded,
    selectedInstance?.instanceId,
    selectedPlatform,
    selectedPlatformAsideTab,
    selectedSection
  ]);

  useEffect(() => {
    if (!bridge || !isAuthenticated || typeof bridge.getQuickPhraseCapability !== 'function') {
      setQuickPhraseCapability(null);
      return;
    }

    let active = true;
    quickPhraseClient
      .getCapability()
      .then((snapshot) => {
        if (active) {
          setQuickPhraseCapability(snapshot);
          setQuickPhraseCapabilityError(null);
        }
      })
      .catch((capabilityError) => {
        if (active) {
          setQuickPhraseCapabilityError(normalizeDesktopBridgeError(capabilityError));
        }
      });

    if (typeof bridge.onQuickPhraseCapabilityChanged !== 'function') {
      return () => {
        active = false;
      };
    }

    const off = quickPhraseClient.onCapabilityChanged((snapshot) => {
      setQuickPhraseCapability(snapshot);
      setQuickPhraseCapabilityError(null);
    });

    return () => {
      active = false;
      off();
    };
  }, [bridge, isAuthenticated]);

  useEffect(() => {
    if (!effectiveContactProfileFocusRequest && selectedPlatformAsideTab === 'contactTags') {
      setSelectedPlatformAsideTab('platformInfo');
    }
  }, [effectiveContactProfileFocusRequest, selectedPlatformAsideTab]);

  const handleContactProfileFieldChange = (fieldKey: string, value: string) => {
    setContactProfileDraftCore((current) => ({
      ...current,
      [fieldKey]: value
    }));
    setContactProfileDraftDirty(true);
    setContactProfileSaveError(null);
  };

  const handleContactTagValueChange = (item: ContactTagItemV1, value: ContactTagDraftValue) => {
    const nextValue = normalizeContactTagDraftValue(item, value);
    setContactProfileDraftTagValues((current) => ({
      ...current,
      [item.id]: nextValue
    }));
    setContactProfileDraftDirty(true);
    setContactProfileSaveError(null);
  };

  const handleContactTagValueColorChange = (item: ContactTagItemV1, color: string, implicitColor?: string) => {
    if (!supportsContactTagValueColor(item.itemType)) {
      return;
    }
    const normalizedColor = normalizeContactTagDraftColor(color);
    const fallbackColor = normalizeContactTagDraftColor(implicitColor);
    const nextColor = fallbackColor && normalizedColor.toLowerCase() === fallbackColor.toLowerCase() ? '' : normalizedColor;
    setContactProfileDraftTagValueColors((current) => {
      const nextDraft = { ...current };
      if (nextColor) {
        nextDraft[item.id] = nextColor;
      } else {
        delete nextDraft[item.id];
      }
      return nextDraft;
    });
    setContactProfileDraftDirty(true);
    setContactProfileSaveError(null);
  };

  const handleContactTagMultiSelectToggle = (item: ContactTagItemV1, optionValue: string, checked: boolean) => {
    const currentValues = normalizeContactTagMultiDraftValue(contactProfileDraftTagValues[item.id], item);
    const nextValues = checked
      ? [...currentValues, optionValue]
      : currentValues.filter((value) => value !== optionValue);
    handleContactTagValueChange(item, nextValues);
  };

  async function handleOpenContactProfileLanguagePicker() {
    if (!bridge) {
      return;
    }

    const nextValue = await bridge.openLanguagePicker({
      locale,
      field: 'customer',
      selectedValue: contactProfileDraftCore.language || undefined,
      theme: colorMode
    });

    if (nextValue === null) {
      return;
    }

    handleContactProfileFieldChange('language', nextValue);
  }

  const handleInlineTextFieldFocus = (target: HTMLInputElement | HTMLTextAreaElement) => {
    window.requestAnimationFrame(() => {
      target.select();
    });
  };

  const resetContactProfileDraft = () => {
    if (!contactProfileDetail) {
      if (!contactProfileObservedConversation) {
        return;
      }
      setContactProfileDraftCore(buildObservedConversationDraftData(contactProfileObservedConversation));
      setContactProfileDraftTagsText('');
      setContactProfileDraftTagValues({});
      setContactProfileDraftTagValueColors({});
      setContactProfileDraftDirty(false);
      setContactProfileSaveError(null);
      return;
    }

    setContactProfileDraftCore(buildContactProfileDraftData(contactProfileDetail));
    setContactProfileDraftTagsText('');
    setContactProfileDraftTagValues(
      buildContactTagDraftValues(
        contactProfileTagValuesContactId === contactProfileDetail.contact.id ? contactProfileTagValues : null
      )
    );
    setContactProfileDraftTagValueColors(
      buildContactTagDraftColors(
        contactProfileTagValuesContactId === contactProfileDetail.contact.id ? contactProfileTagValues : null
      )
    );
    setContactProfileDraftDirty(false);
    setContactProfileSaveError(null);
    showContactProfileRefreshStatus(contactProfileRefreshStatus === 'updates-available' ? 'updated' : 'up-to-date', {
      transient: true
    });
  };

  const handleTriggerContactProfileLegacyImport = async (mode: 'auto' | 'manual' = 'manual') => {
    if (!selectedContactProfileAccountId || contactProfileImporting) {
      return;
    }
    const message =
      isChineseDesktopUiLocale(locale)
        ? '联系人快照会由平台运行时按新模型同步。'
        : 'Legacy import has been removed. Contact snapshots are synchronized by the platform runtime.';
    setContactProfileImportError(message);
    if (mode === 'manual') {
      setContactProfileError(message);
    }
  };

  const handleTriggerContactsToolLegacyImport = async (mode: 'auto' | 'manual' = 'manual') => {
    if (!selectedContactsToolAccountId || contactsToolImporting) {
      return;
    }
    const message =
      isChineseDesktopUiLocale(locale)
        ? '联系人快照会由平台运行时按新模型同步。'
        : 'Legacy import has been removed. Contact snapshots are synchronized by the platform runtime.';
    setContactsToolImportError(message);
    if (mode === 'manual') {
      setContactsToolError(message);
    }
  };

  const updateContactsToolViewport = () => {
    const container = contactsToolListRef.current;
    if (!container) {
      setContactsToolViewport({
        start: 0,
        count: CONTACT_PROFILE_CANDIDATE_INITIAL_VISIBLE_COUNT
      });
      return;
    }

    const visibleStart = Math.max(
      0,
      Math.floor(container.scrollTop / CONTACT_PROFILE_CANDIDATE_ROW_HEIGHT) - CONTACT_PROFILE_CANDIDATE_OVERSCAN
    );
    const visibleCount = Math.max(
      CONTACT_PROFILE_CANDIDATE_INITIAL_VISIBLE_COUNT,
      Math.ceil(container.clientHeight / CONTACT_PROFILE_CANDIDATE_ROW_HEIGHT) + CONTACT_PROFILE_CANDIDATE_OVERSCAN * 2
    );
    setContactsToolViewport((current) =>
      current.start === visibleStart && current.count === visibleCount
        ? current
        : {
            start: visibleStart,
            count: visibleCount
          }
    );
  };

  const refreshContactProfileCandidateViewport = () => {
    const container = contactProfileCandidateListRef.current;
    if (!container) {
      setContactProfileCandidateViewport({
        start: 0,
        count: CONTACT_PROFILE_CANDIDATE_INITIAL_VISIBLE_COUNT
      });
      return;
    }

    const visibleStart = Math.max(
      0,
      Math.floor(container.scrollTop / CONTACT_PROFILE_CANDIDATE_ROW_HEIGHT) - CONTACT_PROFILE_CANDIDATE_OVERSCAN
    );
    const visibleCount = Math.max(
      CONTACT_PROFILE_CANDIDATE_INITIAL_VISIBLE_COUNT,
      Math.ceil(container.clientHeight / CONTACT_PROFILE_CANDIDATE_ROW_HEIGHT) + CONTACT_PROFILE_CANDIDATE_OVERSCAN * 2
    );
    setContactProfileCandidateViewport((current) =>
      current.start === visibleStart && current.count === visibleCount
        ? current
        : {
            start: visibleStart,
            count: visibleCount
          }
    );
  };

  const handleSelectContactsToolCandidate = (candidate: ContactProfileListItemV1) => {
    setContactsToolSelectedContactId(candidate.id);
    setContactsToolDetail(null);
    setContactsToolDetailError(null);
  };

  const handleSelectContactProfileCandidate = async (candidate: ContactProfileListItemV1) => {
    if (!bridge || !selectedContactProfileAccountId) {
      return;
    }

    setContactProfileMatchedContact(candidate);
    setContactProfileLoading(true);
    setContactProfileError(null);

    try {
      const detail = await bridge.getContactProfile({
        accountId: selectedContactProfileAccountId,
        contactId: candidate.id
      });
      setContactProfileDetail(detail);
      setContactProfileMatchedContact(detail.contact);
    } catch (detailError) {
      setContactProfileError(detailError instanceof Error ? detailError.message : 'contact_profile_get_contact_failed');
    } finally {
      setContactProfileLoading(false);
    }
  };

  const handleContactProfileFieldColorChange = async (fieldKey: string, color: string) => {
    if (!bridge || !contactProfileFieldSchemas) {
      return;
    }

    const normalizedColor = normalizeContactTagColorInputValue(color, TAG_CENTER_DEFAULT_COLOR);
    const currentColor =
      contactProfileFieldSchemas.fields.find((field) => field.fieldKey === fieldKey)?.color?.trim() || '';
    if (normalizedColor === currentColor) {
      return;
    }

    const previousSchemas = contactProfileFieldSchemas;
    const nextPayload: ContactProfileFieldSchemaSetV1 = {
      ...previousSchemas,
      fields: previousSchemas.fields.map((field) =>
        field.fieldKey === fieldKey
          ? {
              ...field,
              color: normalizedColor
            }
          : field
      )
    };

    setContactProfileFieldSchemas(nextPayload);
    setContactProfileFieldSchemaSavingFieldKey(fieldKey);
    setContactProfileFieldSchemaSaveError(null);
    const requestId = contactProfileFieldSchemaSaveRequestIdRef.current + 1;
    contactProfileFieldSchemaSaveRequestIdRef.current = requestId;

    if (contactProfileFieldSchemaSaveTimerRef.current !== null) {
      window.clearTimeout(contactProfileFieldSchemaSaveTimerRef.current);
    }

    contactProfileFieldSchemaSaveTimerRef.current = window.setTimeout(() => {
      void bridge
        .upsertContactProfileFieldSchemas({
          payload: nextPayload
        })
        .then((result) => {
          if (contactProfileFieldSchemaSaveRequestIdRef.current !== requestId) {
            return;
          }
          setContactProfileFieldSchemas(result);
          if (
            (selectedPlatform === 'telegram' || selectedPlatform === 'whatsapp') &&
            selectedInstance?.instanceId
          ) {
            void bridge.refreshContactProfileConversationDecorations({
              platform: selectedPlatform,
              instanceId: selectedInstance.instanceId
            });
          }
        })
        .catch((saveError) => {
          if (contactProfileFieldSchemaSaveRequestIdRef.current !== requestId) {
            return;
          }
          setContactProfileFieldSchemas((current) => (current === nextPayload ? previousSchemas : current));
          setContactProfileFieldSchemaSaveError(saveError instanceof Error ? saveError.message : String(saveError));
        })
        .finally(() => {
          if (contactProfileFieldSchemaSaveRequestIdRef.current !== requestId) {
            return;
          }
          setContactProfileFieldSchemaSavingFieldKey((current) => (current === fieldKey ? null : current));
          contactProfileFieldSchemaSaveTimerRef.current = null;
        });
    }, 180);
  };

  const syncContactProfileListSnapshots = (detail: ContactProfileDetailV1, options?: { ensureCandidate?: boolean }) => {
    const nextContact: ContactProfileListItemV1 = {
      ...detail.contact,
      profileSummary: {
        ...(detail.contact.profileSummary ?? {}),
        ...(detail.profileData ?? {})
      },
      tagSummary: detail.tagValues ?? detail.contact.tagSummary
    };
    setContactProfileCandidateItems((current) => {
      const replaced = replaceContactProfileListItem(current, nextContact);
      if (replaced.found) {
        return replaced.items;
      }
      if (options?.ensureCandidate) {
        return [nextContact, ...current];
      }
      return current;
    });
    setContactsToolList((current) => {
      if (!current) {
        return current;
      }
      const replaced = replaceContactProfileListItem(current.items, nextContact);
      return replaced.found && replaced.items !== current.items
        ? {
            ...current,
            items: replaced.items
          }
        : current;
    });
    setContactsToolDetail((current) => (
      current?.contact.id === nextContact.id ? detail : current
    ));
  };

  const applyContactProfileUpdateResult = (result: UpdateContactProfileResponseV1) => {
    setContactProfileDetail(result.profile);
    setContactProfileMatchedContact(result.profile.contact);
    syncContactProfileListSnapshots(result.profile, { ensureCandidate: true });
    showContactProfileRefreshStatus('up-to-date', {
      transient: true
    });
    setContactProfileSyncStatus((current) => ({
      accountId: selectedContactProfileAccountId ?? current?.accountId ?? '',
      lastImportAt: current?.lastImportAt,
      lastWritebackAt: new Date().toISOString(),
      pendingTasks: 0,
      failedTasks: result.compatibility.syncStatus === 'failed' ? 1 : 0,
      lastError: result.compatibility.syncStatus === 'failed'
        ? isChineseDesktopUiLocale(locale)
          ? '联系人资料保存后同步失败'
          : 'Contact profile sync failed after save'
        : undefined
    }));
  };

  const handleContactProfileSave = async () => {
    if (!bridge || !selectedContactProfileAccountId) {
      return false;
    }

    if (shouldBlockIncompatibleContactTagSave) {
      setContactProfileSaveError(
        isChineseDesktopUiLocale(locale)
          ? '当前 kt4-contact-profile-service 版本过旧，缺少标签保存接口。请先切到当前工作树版本后再保存标签。'
          : 'The current kt4-contact-profile-service is too old for tag-value saves. Switch to the current workspace service before saving tags.'
      );
      return false;
    }

    setContactProfileSaving(true);
    setContactProfileSaveError(null);

    try {
      let result: UpdateContactProfileResponseV1 | null = null;
      const tagPatchRequest = pendingContactTagValuePatchRequest;
      const firstContactProfileDataForSave = {
        ...(contactProfileDetail?.profileData ?? {}),
        ...contactProfileDraftCore
      };
      const firstContactDateForSave =
        contactProfileObservedConversation &&
        !readContactProfileFirstContactDate(firstContactProfileDataForSave, contactProfileFieldSchemas)
          ? await resolveObservedConversationFirstContactDate(contactProfileObservedConversation).catch((error) => {
              console.warn('contact_profile_first_contact_date_resolve_failed', error);
              return '';
            })
          : '';
      if (contactProfileDetail) {
        const updatePayload = buildContactProfileUpdatePayloadIfChanged(
          contactProfileDetail,
          contactProfileDraftCore,
          firstContactDateForSave,
          contactProfileFieldSchemas
        );

        if (updatePayload) {
          result = await bridge.patchContactProfile({
            accountId: selectedContactProfileAccountId,
            contactId: contactProfileDetail.contact.id,
            payload: updatePayload
          });
        }
      } else {
        const payload = buildCreateContactProfilePayload(
          contactProfileObservedConversation ?? undefined,
          contactProfileDraftCore,
          firstContactDateForSave,
          contactProfileFieldSchemas
        );
        if (!payload) {
          throw new Error(isChineseDesktopUiLocale(locale) ? '当前会话缺少可保存的客户标识' : 'The current conversation has no savable contact identifier');
        }
        result = await bridge.createContactProfile({
          accountId: selectedContactProfileAccountId,
          payload
        });
      }

      let nextTagValues = effectiveContactTagValuesBaseline;
      if (tagPatchRequest.changes.length) {
        const targetContactId = (result?.profile.contact.id ?? contactProfileDetail?.contact.id ?? '').trim();
        nextTagValues = await bridge.patchContactTags({
          accountId: selectedContactProfileAccountId,
          contactId: targetContactId,
          payload: tagPatchRequest
        });
        if (targetContactId) {
          const refreshedDetail = await bridge.getContactProfile({
            accountId: selectedContactProfileAccountId,
            contactId: targetContactId
          });
          if (result) {
            result = {
              ...result,
              profile: refreshedDetail
            };
          } else {
            setContactProfileDetail(refreshedDetail);
            setContactProfileMatchedContact(refreshedDetail.contact);
            syncContactProfileListSnapshots(refreshedDetail, { ensureCandidate: true });
          }
          const nextSyncStatus = await bridge
            .getContactProfileSyncStatus({
              accountId: selectedContactProfileAccountId
            })
            .catch(() => null);
          if (nextSyncStatus) {
            setContactProfileSyncStatus(nextSyncStatus);
          }
        }
      }

      if (result) {
        applyContactProfileUpdateResult(result);
      }
      if (nextTagValues) {
        setContactProfileTagValues(nextTagValues);
        setContactProfileTagValuesContactId((result?.profile.contact.id ?? contactProfileDetail?.contact.id ?? '').trim() || null);
        setContactProfileDraftTagValues(buildContactTagDraftValues(nextTagValues));
        setContactProfileDraftTagValueColors(buildContactTagDraftColors(nextTagValues));
      }
      if (
        (selectedPlatform === 'telegram' || selectedPlatform === 'whatsapp') &&
        selectedInstance?.instanceId &&
        (Boolean(result) || tagPatchRequest.changes.length > 0)
      ) {
        await bridge.refreshContactProfileConversationDecorations({
          platform: selectedPlatform,
          instanceId: selectedInstance.instanceId
        });
      }
      setContactProfileDraftDirty(false);
      return true;
    } catch (saveError) {
      setContactProfileSaveError(saveError instanceof Error ? saveError.message : String(saveError));
      return false;
    } finally {
      setContactProfileSaving(false);
    }
  };

  const applyPendingContactProfileContextSwitch = (pendingSwitch: PendingContactProfileContextSwitch) => {
    applyContactProfileFocusContext(pendingSwitch.request);
  };

  useEffect(() => {
    if (!bridge || !contactProfilePendingContextSwitch || contactProfileSaving) {
      return;
    }

    let active = true;

    void bridge
      .confirmContactProfileContextSwitch({
        locale,
        targetTitle: contactProfilePendingSwitchTargetTitle
      })
      .then(async (action) => {
        if (!active) {
          return;
        }

        if (action === 'save') {
          const didSave = await handleContactProfileSave();
          if (!active) {
            return;
          }
          if (!didSave) {
            setContactProfilePendingContextSwitch(null);
            return;
          }
          applyPendingContactProfileContextSwitch(contactProfilePendingContextSwitch);
          setContactProfilePendingContextSwitch(null);
          return;
        }

        if (action === 'discard') {
          setContactProfileSaveError(null);
          setContactProfileDraftDirty(false);
          applyPendingContactProfileContextSwitch(contactProfilePendingContextSwitch);
          setContactProfilePendingContextSwitch(null);
          return;
        }

        setContactProfilePendingContextSwitch(null);
      })
      .catch(() => {
        if (!active) {
          return;
        }
        setContactProfilePendingContextSwitch(null);
      });

    return () => {
      active = false;
    };
  }, [
    bridge,
    contactProfilePendingContextSwitch,
    contactProfilePendingSwitchTargetTitle,
    contactProfileSaving,
    locale
  ]);

  useEffect(() => {
    return () => {
      if (contactProfileFieldSchemaSaveTimerRef.current !== null) {
        window.clearTimeout(contactProfileFieldSchemaSaveTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
    let timer: number | undefined;

    async function loadContactProfile() {
      const requestKey = [
        selectedContactProfileAccountId ?? '',
        contactProfileObservedConversation?.peerId ?? '',
        contactProfileObservedConversation?.conversationId ?? '',
        contactProfileObservedConversation?.title ?? '',
        contactProfileFocusedMatchedContactId
      ].join('|');
      const isBackgroundRefresh = contactProfileLoadedKeyRef.current === requestKey;

      if (
        !bridge ||
        selectedSection !== 'platform' ||
        !isPlatformAsideExpanded ||
        selectedPlatformAsideTab !== 'contactTags' ||
        !selectedContactProfileAccountId
      ) {
        if (active) {
          setContactProfileAccount(null);
          setContactProfileFieldSchemas(null);
          setContactProfileFieldSchemaSaveError(null);
          setContactProfileFieldSchemaSavingFieldKey(null);
          setContactProfileTagValues(null);
          setContactProfileTagValuesContactId(null);
          setContactProfileTagValuesError(null);
          setContactProfileTagValuesLoading(false);
          setContactProfileSyncStatus(null);
          setContactProfileDetail(null);
          setContactProfileMatchedContact(null);
          setContactProfileCandidateItems([]);
          showContactProfileRefreshStatus('idle');
          setContactProfileError(null);
          setContactProfileImportError(null);
          setContactProfileImporting(false);
          setContactProfileLoading(false);
          contactProfileLoadedKeyRef.current = null;
        }
        return;
      }

      if (active && !isBackgroundRefresh) {
        setContactProfileLoading(true);
        setContactProfileError(null);
      }

      let cachedDetail: ContactProfileDetailV1 | null = null;
      let cachedMatchedContact: ContactProfileListItemV1 | null = null;
      let resolvedObservedConversation: ContactProfileObservedConversationResolveResponse | null = null;

      try {
        if (!selectedInstance) {
          setContactProfileAccount(null);
          setContactProfileFieldSchemas(null);
          setContactProfileFieldSchemaSaveError(null);
          setContactProfileFieldSchemaSavingFieldKey(null);
          setContactProfileSyncStatus(null);
          setContactProfileMatchedContact(null);
          setContactProfileDetail(null);
          setContactProfileCandidateItems([]);
          showContactProfileRefreshStatus('idle');
          setContactProfileImportError(null);
          setContactProfileImporting(false);
          setContactProfileLoading(false);
          return;
        }

        if (!isBackgroundRefresh) {
          if (contactProfileObservedConversation) {
            resolvedObservedConversation = await bridge
              .resolveObservedContactProfileConversation({
                accountId: selectedContactProfileAccountId,
                peerId: contactProfileObservedConversation.peerId,
                conversationId: contactProfileObservedConversation.conversationId,
                title: contactProfileObservedConversation.title
              })
              .catch(() => null);
            if (!active) {
              return;
            }
            cachedMatchedContact = resolvedObservedConversation?.matched ?? null;
            setContactProfileMatchedContact(cachedMatchedContact);
            setContactProfileDetail(resolvedObservedConversation?.detail ?? null);
            cachedDetail = resolvedObservedConversation?.detail ?? null;
            showContactProfileRefreshStatus(cachedDetail ? 'syncing-local' : 'idle');
          } else {
            setContactProfileMatchedContact(null);
            setContactProfileDetail(null);
            showContactProfileRefreshStatus('idle');
          }
        }

        const accountSnapshotPayload: ContactProfileAccountSnapshotV1 = {
          platform: selectedPlatform,
          instanceId: selectedInstance.instanceId,
          sessionId: selectedInstance.instanceId,
          externalAccountUid: selectedInstanceIdentityUid ?? undefined,
          displayName:
            selectedInstanceIdentityName ??
            selectedInstance.cachedDisplayName ??
            selectedInstance.displayName,
          avatarUrl: selectedInstanceIdentityAvatarUrl ?? undefined,
          authState: selectedEffectiveInstanceStatus ?? selectedInstance.status,
          capturedAt: new Date().toISOString()
        };

        const account = await bridge.upsertContactProfileAccount({
          accountId: selectedContactProfileAccountId,
          payload: accountSnapshotPayload
        });

        if (!active) {
          return;
        }

        const [effectiveSchemasResult, syncStatus] = await Promise.all([
          bridge
            .getContactProfileEffectiveSchemas()
            .then((schemas) => ({
              schemas,
              error: null as string | null
            }))
            .catch((loadError) => ({
              schemas: null,
              error: loadError instanceof Error ? loadError.message : 'contact_profile_effective_schemas_load_failed'
            })),
          bridge.getContactProfileSyncStatus({ accountId: selectedContactProfileAccountId })
        ]);

        if (!active) {
          return;
        }

        setContactProfileAccount(account);
        setContactProfileFieldSchemas(effectiveSchemasResult.schemas?.fieldSchema ?? null);
        setContactProfileFieldSchemaSaveError(null);
        if (effectiveSchemasResult.schemas?.tagSchema) {
          setContactTagSchema(effectiveSchemasResult.schemas.tagSchema);
          setContactTagSchemaError(null);
        } else if (effectiveSchemasResult.error) {
          setContactTagSchemaError(effectiveSchemasResult.error);
        }
        setContactProfileSyncStatus(syncStatus);
        setContactProfileImportError(null);

        if (!contactProfileObservedConversation) {
          setContactProfileMatchedContact(null);
          setContactProfileDetail(null);
          setContactProfileCandidateItems([]);
          showContactProfileRefreshStatus('idle');
          return;
        }

        if (contactProfileFocusedMatchedContactId) {
          const focusedDetail = await bridge.getContactProfile({
            accountId: selectedContactProfileAccountId,
            contactId: contactProfileFocusedMatchedContactId
          });
          if (!active) {
            return;
          }
          setContactProfileMatchedContact(focusedDetail.contact);
          setContactProfileDetail(focusedDetail);
          setContactProfileCandidateItems([focusedDetail.contact]);
          showContactProfileRefreshStatus('idle');
          contactProfileLoadedKeyRef.current = requestKey;
          return;
        }

        const observedResolution =
          resolvedObservedConversation ??
          (await bridge.resolveObservedContactProfileConversation({
            accountId: selectedContactProfileAccountId,
            peerId: contactProfileObservedConversation.peerId,
            conversationId: contactProfileObservedConversation.conversationId,
            title: contactProfileObservedConversation.title
          }));
        if (!active) {
          return;
        }

        if (!isBackgroundRefresh) {
          setContactProfileCandidateViewport({
            start: 0,
            count: CONTACT_PROFILE_CANDIDATE_INITIAL_VISIBLE_COUNT
          });
          if (contactProfileCandidateListRef.current) {
            contactProfileCandidateListRef.current.scrollTop = 0;
          }
        }
        setContactProfileCandidateItems(observedResolution.matched ? [observedResolution.matched] : []);
        const matched = observedResolution.matched;
        setContactProfileMatchedContact(matched);

        if (!matched) {
          const firstContactDate = await resolveObservedConversationFirstContactDate(contactProfileObservedConversation)
            .catch((error) => {
              console.warn('contact_profile_auto_create_first_contact_date_resolve_failed', error);
              return '';
            });
          if (!active) {
            return;
          }

          const createPayload = buildCreateContactProfilePayload(
            contactProfileObservedConversation,
            buildObservedConversationDraftData(contactProfileObservedConversation),
            firstContactDate,
            effectiveSchemasResult.schemas?.fieldSchema ?? null
          );
          if (!createPayload) {
            setContactProfileDetail(null);
            showContactProfileRefreshStatus('idle');
            contactProfileLoadedKeyRef.current = requestKey;
            return;
          }

          try {
            const created = await bridge.createContactProfile({
              accountId: selectedContactProfileAccountId,
              payload: createPayload
            });
            if (!active) {
              return;
            }
            setContactProfileMatchedContact(created.profile.contact);
            setContactProfileDetail(created.profile);
            setContactProfileCandidateItems([created.profile.contact]);
            showContactProfileRefreshStatus('updated', {
              transient: true
            });
            if (
              (selectedPlatform === 'telegram' || selectedPlatform === 'whatsapp') &&
              selectedInstance?.instanceId
            ) {
              await bridge
                .refreshContactProfileConversationDecorations({
                  platform: selectedPlatform,
                  instanceId: selectedInstance.instanceId
                })
                .catch((error) => {
                  console.warn('contact_profile_auto_create_decoration_refresh_failed', error);
                });
            }
          } catch (error) {
            if (!active) {
              return;
            }
            console.warn('contact_profile_auto_create_failed', error);
            setContactProfileDetail(null);
            showContactProfileRefreshStatus('idle');
          }
          contactProfileLoadedKeyRef.current = requestKey;
          return;
        }

        const baselineDetail =
          cachedDetail?.contact.id === matched.id
            ? cachedDetail
            : contactProfileDetailRef.current?.contact.id === matched.id
              ? contactProfileDetailRef.current
              : null;
        const baselineSignature = buildContactProfileDetailSignature(baselineDetail);

        const resolvedDetail =
          observedResolution.detail && observedResolution.detail.contact.id === matched.id
            ? observedResolution.detail
            : null;
        setContactProfileDetail((current) =>
          resolvedDetail ? resolvedDetail : current?.contact.id === matched.id ? current : null
        );

        const detail =
          resolvedDetail ??
          (await bridge.getContactProfile({
            accountId: selectedContactProfileAccountId,
            contactId: matched.id
          }));
        if (!active) {
          return;
        }
        const nextSignature = buildContactProfileDetailSignature(detail);
        const didRemoteChange = Boolean(baselineSignature) && baselineSignature !== nextSignature;
        const isEditingCurrentContact =
          contactProfileDraftDirtyRef.current && contactProfileDraftContactIdRef.current === detail.contact.id;
        setContactProfileDetail(detail);
        if (isEditingCurrentContact && didRemoteChange) {
          showContactProfileRefreshStatus('updates-available');
        } else if (!isBackgroundRefresh && baselineSignature) {
          showContactProfileRefreshStatus(didRemoteChange ? 'updated' : 'up-to-date', {
            transient: true
          });
        } else if (isBackgroundRefresh && didRemoteChange) {
          showContactProfileRefreshStatus('updated', {
            transient: true
          });
        } else if (!isBackgroundRefresh) {
          showContactProfileRefreshStatus('idle');
        }
        contactProfileLoadedKeyRef.current = requestKey;
      } catch (loadError) {
        if (!active) {
          return;
        }
        const message = loadError instanceof Error ? loadError.message : 'contact_profile_load_failed';
        if (cachedDetail || cachedMatchedContact) {
          setContactProfileError(null);
          setContactProfileMatchedContact(cachedMatchedContact);
          setContactProfileDetail(cachedDetail);
          setContactProfileCandidateItems(cachedMatchedContact ? [cachedMatchedContact] : []);
          showContactProfileRefreshStatus('idle');
          contactProfileLoadedKeyRef.current = requestKey;
        } else {
          setContactProfileError(message);
          setContactProfileMatchedContact(null);
          setContactProfileDetail(null);
          setContactProfileCandidateItems([]);
          showContactProfileRefreshStatus('idle');
          contactProfileLoadedKeyRef.current = null;
        }
      } finally {
        if (active && !isBackgroundRefresh) {
          setContactProfileLoading(false);
        }
      }
    }

    void loadContactProfile();
    if (
      bridge &&
      selectedSection === 'platform' &&
      isPlatformAsideExpanded &&
      selectedPlatformAsideTab === 'contactTags' &&
      selectedContactProfileAccountId
    ) {
      timer = window.setInterval(() => {
        void loadContactProfile();
      }, 8_000);
    }

    return () => {
      active = false;
      if (timer) {
        window.clearInterval(timer);
      }
    };
  }, [
    bridge,
    selectedSection,
    selectedPlatform,
    isPlatformAsideExpanded,
    selectedPlatformAsideTab,
    contactProfileExternalRefreshNonce,
    selectedContactProfileAccountId,
    selectedEffectiveInstanceStatus,
    selectedInstanceIdentityName,
    selectedInstanceIdentityUid,
    selectedInstanceIdentityAvatarUrl,
    selectedInstance?.instanceId,
    selectedInstance?.displayName,
    selectedInstance?.cachedDisplayName,
    selectedInstance?.cachedUid,
    selectedInstance?.cachedAvatarUrl,
    selectedInstance?.status,
    contactProfileFocusedMatchedContactId,
    contactProfileObservedConversation?.peerId,
    contactProfileObservedConversation?.conversationId,
    contactProfileObservedConversation?.title
  ]);

  useEffect(() => {
    if (
      !bridge ||
      selectedSection !== 'platform' ||
      !isPlatformAsideExpanded ||
      selectedPlatformAsideTab !== 'contactTags' ||
      !selectedContactProfileAccountId ||
      !contactProfileDetail?.contact.id
    ) {
      setContactProfileTagValuesLoading(false);
      setContactProfileTagValuesError(null);
      if (!contactProfileDetail?.contact.id) {
        setContactProfileTagValues(null);
        setContactProfileTagValuesContactId(null);
      }
      return;
    }

    let active = true;
    setContactProfileTagValuesLoading(true);
    setContactProfileTagValuesError(null);

    void bridge
      .getContactTags({
        accountId: selectedContactProfileAccountId,
        contactId: contactProfileDetail.contact.id
      })
      .then((response) => {
        if (!active) {
          return;
        }
        setContactProfileTagValues(response);
        setContactProfileTagValuesContactId(contactProfileDetail.contact.id);
      })
      .catch((loadError) => {
        if (!active) {
          return;
        }
        setContactProfileTagValuesError(loadError instanceof Error ? loadError.message : 'contact_tag_values_load_failed');
        setContactProfileTagValues({
          version: contactTagPreviewSchema.version,
          values: []
        });
        setContactProfileTagValuesContactId(contactProfileDetail.contact.id);
      })
      .finally(() => {
        if (active) {
          setContactProfileTagValuesLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [
    bridge,
    contactProfileDetail?.contact.id,
    contactTagPreviewSchema.version,
    isPlatformAsideExpanded,
    selectedContactProfileAccountId,
    selectedPlatformAsideTab,
    selectedSection
  ]);

  useEffect(() => {
    if (
      !bridge ||
      selectedSection !== 'platform' ||
      !isPlatformAsideExpanded ||
      selectedPlatformAsideTab !== 'contactTags' ||
      !selectedContactProfileAccountId ||
      !contactProfileSyncStatus ||
      contactProfileImporting ||
      isEffectiveContactProfileServiceUnavailable ||
      contactProfileHasPendingTasks ||
      contactProfileHasFailedTasks ||
      contactProfileHasImported
    ) {
      return;
    }

    if (contactProfileAutoImportRequestedRef.current === selectedContactProfileAccountId) {
      return;
    }

    contactProfileAutoImportRequestedRef.current = selectedContactProfileAccountId;
    void handleTriggerContactProfileLegacyImport('auto');
  }, [
    bridge,
    selectedSection,
    isPlatformAsideExpanded,
    selectedPlatformAsideTab,
    selectedContactProfileAccountId,
    contactProfileSyncStatus,
    contactProfileImporting,
    isEffectiveContactProfileServiceUnavailable,
    contactProfileHasPendingTasks,
    contactProfileHasFailedTasks,
    contactProfileHasImported
  ]);

  const resolvePortGroupLabel = (group: 'logged-in' | 'not-logged-in' | 'expired') => {
    if (isChineseDesktopUiLocale(locale)) {
      if (group === 'logged-in') return '已登录';
      if (group === 'not-logged-in') return '未登录';
      return '失效';
    }
    if (group === 'logged-in') return 'Signed in';
    if (group === 'not-logged-in') return 'Not signed in';
    return 'Expired';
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
  const navTextActionStyles = (active: boolean): CSSProperties => ({
    width: '100%',
    minWidth: 0,
    height: isChineseDesktopUiLocale(locale) ? 36 : 32,
    minHeight: isChineseDesktopUiLocale(locale) ? 36 : 32,
    margin: 0,
    borderRadius: 10,
    padding: '0 6px',
    color: active ? '#ffffff' : 'var(--mantine-color-gray-7)',
    background: active ? navAccentColor : 'transparent',
    border: 'none',
    boxShadow: 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: isChineseDesktopUiLocale(locale) ? 13 : 11,
    fontWeight: 700,
    lineHeight: 1,
    whiteSpace: 'nowrap',
    transition: 'background-color 140ms ease, color 140ms ease, transform 140ms ease',
    ['--workspace-nav-text-hover' as string]: hexToRgba(navAccentColor, 0.12),
    ['--workspace-nav-text-hover-color' as string]: navAccentColor
  });
  const platformNavActionStyles = (active: boolean, accentColor: string): CSSProperties => ({
    ...navActionStyles(active),
    color: active ? '#ffffff' : 'var(--mantine-color-gray-7)',
    background: active ? accentColor : 'transparent'
  });
  const renderSecondaryNavIdentity = (args: {
    title: string;
    subtitle: string;
    platformId?: string;
    avatarUrl?: string | null;
    identitySeed?: string | null;
    accountId?: string | null;
    loggedIn?: boolean;
    preferPlatformGlyph?: boolean;
    active?: boolean;
    onClick?: () => void;
  }) => {
    const identityPlatform = args.platformId ? supportedPlatformMap.get(args.platformId) ?? null : null;
    const identityAccent = identityPlatform?.brandColor ?? navAccentColor;
    const normalizedAvatarUrl = normalizeIdentityAvatarUrl(args.avatarUrl);
    const avatarLetters = args.loggedIn ? buildUserAvatarLetters(args.title) : null;
    const avatarSeed = args.identitySeed ?? args.accountId ?? args.title;
    const userAvatarBackground = resolveUserAvatarBackground(avatarSeed);
    const identityContent = (
      <>
        <Box
          className="workspace-secondary-nav__identity-avatar"
          style={
            identityPlatform
              ? {
                  width: 45,
                  height: 45,
                  borderRadius: '50%',
                  background: args.preferPlatformGlyph ? '#f8fafc' : identityAccent,
                  borderColor: args.preferPlatformGlyph ? '#e5e7eb' : identityAccent,
                  color: args.preferPlatformGlyph ? identityAccent : '#ffffff'
                }
              : undefined
          }
        >
          {args.preferPlatformGlyph && identityPlatform ? (
            <PlatformGlyph
              label={identityPlatform.label}
              asset={identityPlatform.brandAsset}
              assetFit={identityPlatform.brandAssetFit}
              Icon={identityPlatform.icon}
              size={32}
              active={false}
              accentColor={identityAccent}
              scale={1.04}
            />
          ) : normalizedAvatarUrl ? (
            <img src={normalizedAvatarUrl} alt={args.title} className="platform-identity-avatar__image" />
          ) : args.loggedIn && avatarLetters ? (
            <Box
              className="platform-identity-avatar__fallback"
              style={{ background: userAvatarBackground, color: '#ffffff' }}
            >
              <span className="platform-identity-avatar__text">{avatarLetters}</span>
            </Box>
          ) : identityPlatform ? (
            <PlatformGlyph
              label={identityPlatform.label}
              asset={identityPlatform.brandAsset}
              assetFit={identityPlatform.brandAssetFit}
              Icon={identityPlatform.icon}
              size={32}
              active
              accentColor={navAccentColor}
              scale={1.04}
            />
          ) : (
            <IconSparkles size={24} stroke={1.8} />
          )}
        </Box>
        <Box className="workspace-secondary-nav__identity-copy">
          <Text className="workspace-secondary-nav__identity-title">{args.title}</Text>
          <Text className="workspace-secondary-nav__identity-subtitle">{args.subtitle}</Text>
        </Box>
      </>
    );

    if (args.onClick) {
      return (
        <UnstyledButton
          className="workspace-secondary-nav__identity workspace-secondary-nav__identity--interactive"
          data-active={args.active ? 'true' : 'false'}
          onClick={args.onClick}
        >
          {identityContent}
        </UnstyledButton>
      );
    }

    return (
      <Group gap="sm" wrap="nowrap" className="workspace-secondary-nav__identity">
        {identityContent}
      </Group>
    );
  };

  const renderPlatformInstanceAvatarContent = (args: {
    platformId: string;
    platformLabel: string;
    avatarUrl?: string | null;
    fallbackLetters?: string | null;
    fallbackColor?: string | null;
    identityName?: string | null;
    identityUid?: string | null;
    accountId?: string | null;
    loggedIn?: boolean;
    preferPlatformGlyphFallback?: boolean;
    size: number;
  }) => {
    const normalizedAvatarUrl = normalizeIdentityAvatarUrl(args.avatarUrl);
    if (normalizedAvatarUrl) {
      return <img src={normalizedAvatarUrl} alt={args.platformLabel} className="platform-identity-avatar__image" />;
    }

    const platformConfig = supportedPlatformMap.get(args.platformId);
    const avatarLetters =
      (args.fallbackLetters?.trim() || '').slice(0, 2) || (args.loggedIn ? buildUserAvatarLetters(args.identityName) : null);
    if (args.preferPlatformGlyphFallback && !avatarLetters) {
      return (
        <PlatformGlyph
          label={args.platformLabel}
          asset={platformConfig?.brandAsset}
          assetFit={platformConfig?.brandAssetFit}
          Icon={platformConfig?.icon}
          size={args.size}
        />
      );
    }

    if (avatarLetters) {
      return (
        <Box
          className="platform-identity-avatar__fallback"
          style={{
            background:
              args.fallbackColor?.trim() ||
              resolveUserAvatarBackground(args.identityUid ?? args.accountId ?? args.identityName),
            color: '#ffffff'
          }}
        >
          <span className="platform-identity-avatar__text">{avatarLetters}</span>
        </Box>
      );
    }

    return (
      <PlatformGlyph
        label={args.platformLabel}
        asset={platformConfig?.brandAsset}
        assetFit={platformConfig?.brandAssetFit}
        Icon={platformConfig?.icon}
        size={args.size}
      />
    );
  };

  const resolveArtifactFailureReasonLabel = (
    reason: NonNullable<HostPluginExecutionSnapshot['platforms'][number]['loadedArtifactFailureReasons'][number]>
  ) => {
    if (isChineseDesktopUiLocale(locale)) {
      switch (reason) {
        case 'artifact-missing-runtime':
          return '缺少运行时资源';
        case 'artifact-invalid-entry':
          return '入口无效';
        case 'artifact-evaluation-failed':
          return '运行时代码评估失败';
        case 'artifact-bootstrap-failed':
          return '运行时启动失败';
        default:
          return reason;
      }
    }

    switch (reason) {
      case 'artifact-missing-runtime':
        return 'Missing runtime artifact';
      case 'artifact-invalid-entry':
        return 'Invalid runtime entry';
      case 'artifact-evaluation-failed':
        return 'Runtime evaluation failed';
      case 'artifact-bootstrap-failed':
        return 'Runtime bootstrap failed';
      default:
        return reason;
    }
  };

  const resolveExecutionIssueReasonLabel = (
    reason: HostPluginExecutionSnapshot['issues'][number]['reason']
  ) => {
    if (isChineseDesktopUiLocale(locale)) {
      switch (reason) {
        case 'missing-local-implementation':
          return '缺少本地实现';
        case 'missing-dependency':
          return '缺少依赖';
        case 'unsupported-runtime-mode':
          return '运行模式不兼容';
        case 'artifact-prepare-failed':
          return '资源准备失败';
        case 'artifact-missing-runtime':
          return '缺少运行时资源';
        case 'artifact-invalid-entry':
          return '运行时入口无效';
        case 'artifact-evaluation-failed':
          return '运行时代码评估失败';
        case 'artifact-bootstrap-failed':
          return '运行时启动失败';
        default:
          return reason;
      }
    }

    switch (reason) {
      case 'missing-local-implementation':
        return 'Missing local implementation';
      case 'missing-dependency':
        return 'Missing dependency';
      case 'unsupported-runtime-mode':
        return 'Unsupported runtime mode';
      case 'artifact-prepare-failed':
        return 'Artifact prepare failed';
      case 'artifact-missing-runtime':
        return 'Missing runtime artifact';
      case 'artifact-invalid-entry':
        return 'Invalid runtime entry';
      case 'artifact-evaluation-failed':
        return 'Runtime evaluation failed';
      case 'artifact-bootstrap-failed':
        return 'Runtime bootstrap failed';
      default:
        return reason;
    }
  };

  const resolveObservedAuthStateLabel = (
    authState?: HostPluginObservedSnapshot['platforms'][number]['authState']
  ) => {
    if (!authState) {
      return isChineseDesktopUiLocale(locale) ? '未识别' : 'Unknown';
    }

    if (isChineseDesktopUiLocale(locale)) {
      switch (authState) {
        case 'logged_in':
          return '已登录';
        case 'logged_out':
          return '未登录';
        case 'expired':
          return '已过期';
        case 'unknown':
        default:
          return '未识别';
      }
    }

    switch (authState) {
      case 'logged_in':
        return 'Logged in';
      case 'logged_out':
        return 'Logged out';
      case 'expired':
        return 'Expired';
      case 'unknown':
      default:
        return 'Unknown';
    }
  };

  const resolveObservedSourceLabel = (
    source?: 'transport' | 'dom' | 'runtime'
  ) => {
    if (!source) {
      return isChineseDesktopUiLocale(locale) ? '未知来源' : 'Unknown source';
    }

    if (isChineseDesktopUiLocale(locale)) {
      switch (source) {
        case 'transport':
          return '传输层';
        case 'dom':
          return 'DOM';
        case 'runtime':
        default:
          return '运行时';
      }
    }

    switch (source) {
      case 'transport':
        return 'Transport';
      case 'dom':
        return 'DOM';
      case 'runtime':
      default:
        return 'Runtime';
    }
  };

  const formatObservedSignals = (signals?: string[]) => {
    if (!signals?.length) {
      return '';
    }

    const trimmed = signals.slice(0, 3).join(', ');
    if (signals.length <= 3) {
      return trimmed;
    }
    return `${trimmed} +${signals.length - 3}`;
  };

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
    const modeToggleLabel =
      secondaryNavMode === 'fixed'
        ? isChineseDesktopUiLocale(locale)
          ? '已钉住，点击切换为悬浮二级导航'
          : 'Pinned. Click to switch to floating secondary nav'
        : isChineseDesktopUiLocale(locale)
          ? '未钉住，点击切换为固定二级导航'
          : 'Unpinned. Click to switch to fixed secondary nav';
    const modeToggle = showModeToggle ? (
      <ActionIcon
        size={28}
        radius="md"
        variant="subtle"
        color="gray"
        onClick={handleToggleSecondaryNavMode}
        title={modeToggleLabel}
        aria-label={modeToggleLabel}
      >
        {secondaryNavMode === 'fixed' ? (
          <IconPinned size={16} stroke={1.6} />
        ) : (
          <IconPinnedOff size={16} stroke={1.6} />
        )}
      </ActionIcon>
    ) : null;

    if (section === 'platform') {
      const platformId = options?.platformId ?? selectedPlatform;
      const platformLabel = resolvePlatformLabel(platformId);
      const platformInstances = (platformInstanceMap.get(platformId) ?? []).filter(shouldShowPlatformInstanceInSecondaryNav);
      const rememberedInstanceId = platformSelectionMemoryRef.current[platformId] ?? null;
      const effectiveSelectedInstanceId =
        selectedSection === 'platform' && selectedPlatform === platformId
          ? selectedInstanceId
          : rememberedInstanceId && platformInstances.some((instance) => instance.instanceId === rememberedInstanceId)
            ? rememberedInstanceId
            : null;
      const isPlatformHomeActive =
        selectedSection === 'platform' && selectedPlatform === platformId && selectedInstanceId === null;
      const secondaryIdentityTitle = platformLabel;
      const secondaryIdentitySubtitle =
        isChineseDesktopUiLocale(locale) ? '平台主页 · 全部端口总览' : 'Platform home · All ports';

      return (
        <Stack gap="sm" h="100%">
          {renderSecondaryNavIdentity({
            title: secondaryIdentityTitle,
            subtitle: secondaryIdentitySubtitle,
            platformId,
            avatarUrl: null,
            identitySeed: null,
            accountId: null,
            loggedIn: false,
            preferPlatformGlyph: isPlatformHomeActive,
            active: isPlatformHomeActive,
            onClick: () => {
              markManualWorkspaceSelection();
              setSelectedSection('platform');
              setSelectedPlatform(platformId);
              setSelectedInstanceId(null);
              void persistWorkspaceSection('platform');
              closeIfNeeded();
            }
          })}
          <Group justify="space-between">
            <Text c="dimmed" size="xs" fw={700} tt="uppercase">
              {platformLabel}
            </Text>
            {modeToggle}
          </Group>
          <ScrollArea h="100%">
            <Stack gap="xs">
              {platformInstances.map((instance) => {
                const isActive = effectiveSelectedInstanceId === instance.instanceId;
                const observedState = resolveObservedPlatformInstanceState(platformId, instance.instanceId);
                const unreadCount = normalizeUnreadCount(observedState?.unreadCount);
                const effectiveStatus =
                  mapObservedAuthStateToInstanceStatus(observedState?.authState) ?? instance.status;
                const isDimmed = effectiveStatus !== 'authenticated';
                const identityDisplay = resolvePlatformAccountIdentityDisplay(instance, observedState, effectiveStatus);

                return (
                  <UnstyledButton
                    key={instance.instanceId}
                    className="workspace-port-nav-item"
                    data-active={isActive ? 'true' : 'false'}
                    onClick={() => {
                      markManualWorkspaceSelection();
                      setSelectedSection('platform');
                      setSelectedPlatform(platformId);
                      setSelectedInstanceId(instance.instanceId);
                      void persistWorkspaceSection('platform');
                      closeIfNeeded();
                    }}
                  >
                    <Group justify="space-between" align="center" gap="xs" wrap="nowrap">
                      <Group gap="sm" wrap="nowrap" className="workspace-port-nav-item__main">
                        <Box className={`workspace-port-nav-item__icon${isDimmed ? ' is-dimmed' : ''}`}>
                          {renderPlatformInstanceAvatarContent({
                            platformId,
                            platformLabel,
                            avatarUrl: observedState?.identity?.avatarUrl ?? instance.cachedAvatarUrl,
                            fallbackLetters: identityDisplay.avatarLetters,
                            identityName: identityDisplay.avatarName,
                            identityUid: identityDisplay.avatarUid,
                            accountId: instance.instanceId,
                            loggedIn: effectiveStatus === 'authenticated',
                            size: 70
                          })}
                          {renderUnreadCountBadge(unreadCount, 'secondary')}
                        </Box>
                        <Box className="workspace-port-nav-item__copy">
                          <Text className="workspace-port-nav-item__label">{identityDisplay.title}</Text>
                          <Text className="workspace-port-nav-item__description">
                            {identityDisplay.subtitle}
                          </Text>
                        </Box>
                      </Group>
                      <Box className="workspace-port-nav-item__actions">
                        <ActionIcon
                          size={22}
                          radius={3}
                          variant="subtle"
                          color="blue"
                          title={isChineseDesktopUiLocale(locale) ? '刷新端口' : 'Refresh port'}
                          aria-label={isChineseDesktopUiLocale(locale) ? '刷新端口' : 'Refresh port'}
                          onClick={(event) => {
                            event.stopPropagation();
                            void refreshPlatformInstanceView(instance);
                          }}
                        >
                          <IconRefresh size={14} stroke={1.7} />
                        </ActionIcon>
                        <ActionIcon
                          size={22}
                          radius={3}
                          variant="subtle"
                          color="gray"
                          title={isChineseDesktopUiLocale(locale) ? '端口设置' : 'Port settings'}
                          aria-label={isChineseDesktopUiLocale(locale) ? '端口设置' : 'Port settings'}
                          onClick={(event) => {
                            event.stopPropagation();
                            closeIfNeeded();
                            openEditPlatformPortDialog(instance);
                          }}
                        >
                          <IconSettings size={14} stroke={1.7} />
                        </ActionIcon>
                        <ActionIcon
                          size={22}
                          radius={3}
                          variant="subtle"
                          color="red"
                          title={isChineseDesktopUiLocale(locale) ? '释放端口' : 'Release port'}
                          aria-label={isChineseDesktopUiLocale(locale) ? '释放端口' : 'Release port'}
                          onClick={(event) => {
                            event.stopPropagation();
                            closeIfNeeded();
                            void releasePlatformInstanceToHomepage(instance);
                          }}
                        >
                          <IconTrash size={14} stroke={1.7} />
                        </ActionIcon>
                      </Box>
                    </Group>
                  </UnstyledButton>
                );
              })}
            </Stack>
          </ScrollArea>
        </Stack>
      );
    }

    if (section === 'user') {
      return (
        <Stack gap="sm" h="100%" style={{ minHeight: 0 }}>
          {renderSecondaryNavIdentity({
            title: isChineseDesktopUiLocale(locale) ? '我的' : 'User',
            subtitle: isChineseDesktopUiLocale(locale) ? '用户工作区' : 'User workspace'
          })}
          <Group justify="space-between" align="center">
            <Text c="dimmed" size="xs" fw={700} tt="uppercase">
              {isChineseDesktopUiLocale(locale) ? '用户信息' : 'User'}
            </Text>
            {modeToggle}
          </Group>
          <Stack gap="xs">
            {USER_NAV.map((item) => (
              <NavLink
                key={item.id}
                active={selectedUserSection === item.id}
                label={resolveUserNavLabel(locale, item.id)}
                onClick={() => {
                  openUserWorkspace();
                  setSelectedUserSection(item.id);
                  closeIfNeeded();
                }}
              />
            ))}
          </Stack>
          <Stack gap="xs">
            <Divider />
            <Button
              fullWidth
              color="red"
              variant="light"
              justify="flex-start"
              leftSection={<IconLogout size={16} stroke={1.75} />}
              onClick={() => {
                closeIfNeeded();
                setIsLogoutConfirmOpen(true);
              }}
            >
              {workspaceCopy.logout}
            </Button>
          </Stack>
        </Stack>
      );
    }

    if (section === 'settings') {
      return (
        <Stack gap="sm" h="100%">
          {renderSecondaryNavIdentity({
            title: isChineseDesktopUiLocale(locale) ? '设置' : 'Setting',
            subtitle: isChineseDesktopUiLocale(locale) ? '客户端配置' : 'Client configuration'
          })}
          <Group justify="space-between" align="center">
            <Text c="dimmed" size="xs" fw={700} tt="uppercase">
              {isChineseDesktopUiLocale(locale) ? '偏好设置' : 'Preferences'}
            </Text>
            {modeToggle}
          </Group>
          <Stack gap="xs">
            {visibleSettingsNav.map((item) => (
              <NavLink
                key={item.id}
                active={effectiveSelectedSettingsSection === item.id}
                label={resolveSettingsNavLabel(locale, item.id)}
                onClick={() => {
                  openSettingsWorkspace();
                  if (item.id === 'about') {
                    handleAboutClientUnlockClick();
                  }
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
        {renderSecondaryNavIdentity({
          title: isChineseDesktopUiLocale(locale) ? '团队' : 'Team',
          subtitle: isChineseDesktopUiLocale(locale) ? '团队工作区' : 'Team workspace'
        })}
        <Group justify="space-between" align="center">
          <Text c="dimmed" size="xs" fw={700} tt="uppercase">
            {isChineseDesktopUiLocale(locale) ? '团队' : 'Teams'}
          </Text>
          {modeToggle}
        </Group>
        <Stack gap="xs">
          {TEAM_NAV.map((item) => (
            <NavLink
              key={item.id}
              active={selectedTeamSection === item.id}
              label={resolveTeamNavLabel(locale, item.id)}
              onClick={() => {
                openTeamsWorkspace();
                setSelectedTeamSection(item.id);
                closeIfNeeded();
              }}
            />
          ))}
        </Stack>
      </Stack>
    );
  }

  function renderTeamWorkspaceContent() {
    return (
      <Box className="team-workspace">
        <Box className="team-workspace__hero">
          <Group justify="space-between" align="flex-start" gap="md" wrap="nowrap">
            <Box>
              <MobileSectionTitle
                className="mobile-section-title--page"
                icon={<IconUsersGroup size={18} stroke={1.55} />}
                title={isChineseDesktopUiLocale(locale) ? '团队管理' : 'Team Management'}
              />
              <Text c="dimmed" mt={6} size="sm">
                {isChineseDesktopUiLocale(locale)
                  ? '管理小组与成员，组织同步团队仅查看。'
                  : 'Manage groups and members. Synced organization teams are read-only.'}
              </Text>
            </Box>
            <Group gap="xs" wrap="nowrap" className="team-workspace__hero-badges">
              <Badge variant="light">
                {teamOverviewTotalCount} {isChineseDesktopUiLocale(locale) ? '团队' : 'teams'}
              </Badge>
              {teamReadOnly ? <Badge variant="light">{isChineseDesktopUiLocale(locale) ? '只读' : 'Read only'}</Badge> : null}
            </Group>
          </Group>

          <Box className="team-workspace__section-tabs" data-active-section={selectedTeamSection}>
            {TEAM_NAV.map((item) => (
              <UnstyledButton
                key={item.id}
                type="button"
                className="team-workspace__section-tab"
                data-active={selectedTeamSection === item.id ? 'true' : 'false'}
                onClick={() => setSelectedTeamSection(item.id)}
              >
                {resolveTeamNavLabel(locale, item.id)}
              </UnstyledButton>
            ))}
          </Box>

          <Group mt="md" align="flex-end" className="team-workspace__create-row">
            <TextInput
              label={isChineseDesktopUiLocale(locale) ? '小组名称' : 'Group Name'}
              placeholder={isChineseDesktopUiLocale(locale) ? '例如：香港客户运营组' : 'e.g. Hong Kong Customer Ops'}
              value={teamCreateName}
              onChange={(event) => setTeamCreateName(event.currentTarget.value)}
              style={{ flex: 1, minWidth: 220 }}
            />
            <Button
              leftSection={<IconPlus size={14} stroke={2} />}
              onClick={() => void handleCreateTeam()}
              loading={teamLoading}
              disabled={teamReadOnly}
            >
              {isChineseDesktopUiLocale(locale) ? '创建小组' : 'Create Group'}
            </Button>
            <Button
              variant="default"
              leftSection={<IconRefresh size={14} stroke={1.9} />}
              onClick={() => void loadMyTeams()}
              loading={teamLoading}
            >
              {isChineseDesktopUiLocale(locale) ? '刷新' : 'Refresh'}
            </Button>
          </Group>

          {teamError ? (
            <Box className="team-workspace__feedback" data-tone={teamReadOnly ? 'warning' : 'error'}>
              {teamError}
            </Box>
          ) : null}
        </Box>

        <Box className="team-workspace__content">
          <Box className="team-workspace__list-panel">
            <Group justify="space-between" align="center" className="team-workspace__panel-head">
              <Box>
                <Text fw={800}>{currentTeamLabel}</Text>
                <Text size="xs" c="dimmed">
                  {isChineseDesktopUiLocale(locale) ? '来自团队概览' : 'From team overview'}
                </Text>
              </Box>
              <Badge variant="light">{teamItems.length}</Badge>
            </Group>

            <ScrollArea className="team-workspace__team-scroll" type="auto">
              <Stack gap={8} className="team-workspace__team-list">
                {teamItems.length > 0 ? (
                  teamItems.map((team) => (
                    <UnstyledButton
                      key={team.id}
                      type="button"
                      className="team-workspace__team-row"
                      data-active={selectedTeam?.id === team.id ? 'true' : 'false'}
                      data-readonly={team.teamType === 'group' ? 'false' : 'true'}
                      onClick={() => setSelectedTeamId(team.id)}
                    >
                      <Box className="team-workspace__team-copy">
                        <Group gap={7} wrap="nowrap">
                          <Text fw={850} truncate>
                            {team.name}
                          </Text>
                          <Badge variant="light">{resolveTeamTypeLabel(team.teamType, locale)}</Badge>
                        </Group>
                        <Text size="xs" c="dimmed" truncate>
                          {isChineseDesktopUiLocale(locale) ? '所有者' : 'Owner'}: {team.ownerUsername || team.ownerUserId}
                        </Text>
                      </Box>
                      <Box className="team-workspace__team-meta">
                        <Badge variant="light">{resolveTeamRoleLabel(team.myRole, locale)}</Badge>
                        <Text size="xs" c="dimmed">
                          {team.memberCount} {isChineseDesktopUiLocale(locale) ? '人' : 'members'}
                        </Text>
                      </Box>
                    </UnstyledButton>
                  ))
                ) : (
                  <Box className="team-workspace__empty">
                    {teamLoading
                      ? isChineseDesktopUiLocale(locale)
                        ? '正在加载团队...'
                        : 'Loading teams...'
                      : isChineseDesktopUiLocale(locale)
                        ? '当前分类暂无团队。'
                        : 'No teams in this section.'}
                  </Box>
                )}
              </Stack>
            </ScrollArea>
          </Box>

          <Box className="team-workspace__detail-panel">
            {selectedTeam ? (
              <>
                <Group justify="space-between" align="flex-start" gap="md" wrap="nowrap" className="team-workspace__detail-head">
                  <Box className="team-workspace__detail-title">
                    <Group gap={8} wrap="nowrap">
                      <Text fw={880} size="lg" truncate>
                        {selectedTeam.name}
                      </Text>
                      <Badge variant="light">{resolveTeamTypeLabel(selectedTeam.teamType, locale)}</Badge>
                    </Group>
                    <Text size="sm" c="dimmed">
                      {isChineseDesktopUiLocale(locale) ? '当前角色' : 'Current role'}: {selectedTeamRoleLabel}
                      {' · '}
                      {selectedTeam.memberCount} {isChineseDesktopUiLocale(locale) ? '成员' : 'members'}
                    </Text>
                  </Box>
                  {teamMemberLoading ? <Badge variant="light">{isChineseDesktopUiLocale(locale) ? '同步中' : 'Syncing'}</Badge> : null}
                </Group>

                {!selectedTeamIsWritableGroup || teamReadOnly ? (
                  <Box className="team-workspace__notice">
                    {!selectedTeamIsWritableGroup
                      ? isChineseDesktopUiLocale(locale)
                        ? '该团队类型由后台维护，客户端仅支持查看成员。'
                        : 'This team type is maintained in admin and is read-only in the client.'
                      : isChineseDesktopUiLocale(locale)
                        ? '组织服务暂不可用，写操作已临时禁用。'
                        : 'Organization service is unavailable, so write actions are disabled.'}
                  </Box>
                ) : null}

                {canManageSelectedTeam ? (
                  <Box className="team-workspace__member-form">
                    <Group justify="space-between" align="center">
                      <Text fw={850}>{isChineseDesktopUiLocale(locale) ? '添加成员' : 'Add Member'}</Text>
                      <Text size="xs" c="dimmed">
                        {isChineseDesktopUiLocale(locale) ? '新账号才需要初始密码' : 'Initial password is only needed for new accounts'}
                      </Text>
                    </Group>
                    <SimpleGrid cols={{ base: 1, md: 3 }} spacing="sm">
                      <TextInput
                        label={isChineseDesktopUiLocale(locale) ? '登录账号' : 'Username'}
                        value={teamMemberUsername}
                        onChange={(event) => setTeamMemberUsername(event.currentTarget.value)}
                      />
                      <TextInput
                        label={isChineseDesktopUiLocale(locale) ? '显示名称' : 'Display Name'}
                        value={teamMemberDisplayName}
                        onChange={(event) => setTeamMemberDisplayName(event.currentTarget.value)}
                      />
                      <TextInput
                        label={isChineseDesktopUiLocale(locale) ? '初始密码' : 'Initial Password'}
                        placeholder={isChineseDesktopUiLocale(locale) ? '已有账号可留空' : 'Optional for existing users'}
                        value={teamMemberInitialPassword}
                        onChange={(event) => setTeamMemberInitialPassword(event.currentTarget.value)}
                      />
                    </SimpleGrid>
                    <Group justify="flex-end">
                      <Button onClick={() => void handleAddTeamMember()} loading={teamMemberLoading}>
                        {isChineseDesktopUiLocale(locale) ? '添加成员' : 'Add Member'}
                      </Button>
                    </Group>
                  </Box>
                ) : null}

                <Box className="team-workspace__members">
                  <Group justify="space-between" align="center" className="team-workspace__section-head">
                    <Text fw={850}>{isChineseDesktopUiLocale(locale) ? '成员列表' : 'Members'}</Text>
                    <Badge variant="light">{teamMembers.length}</Badge>
                  </Group>
                  <ScrollArea className="team-workspace__member-scroll" type="auto">
                    <Stack gap={8}>
                      {teamMembers.length > 0 ? (
                        teamMembers.map((member) => (
                          <Box key={member.userId} className="team-workspace__member-row">
                            <Box className="team-workspace__member-copy">
                              <Group gap={7} wrap="nowrap">
                                <Text fw={850} truncate>
                                  {member.displayName || member.username}
                                </Text>
                                <Badge variant="light">{resolveTeamRoleLabel(member.teamRole, locale)}</Badge>
                              </Group>
                              <Text size="xs" c="dimmed" truncate>
                                {member.username}
                                {member.allowedClientTypes?.length ? ` · ${member.allowedClientTypes.join(', ')}` : ''}
                              </Text>
                            </Box>
                            {canManageSelectedTeam && member.teamRole !== 'owner' ? (
                              <Group gap={6} wrap="nowrap" className="team-workspace__member-actions">
                                {canManageSelectedTeamRoles && member.teamRole === 'member' ? (
                                  <Button
                                    size="xs"
                                    variant="light"
                                    onClick={() => void handleSetTeamMemberRole(member, 'admin')}
                                  >
                                    {isChineseDesktopUiLocale(locale) ? '设为管理员' : 'Make Admin'}
                                  </Button>
                                ) : null}
                                {canManageSelectedTeamRoles && member.teamRole === 'admin' ? (
                                  <Button
                                    size="xs"
                                    variant="light"
                                    onClick={() => void handleSetTeamMemberRole(member, 'member')}
                                  >
                                    {isChineseDesktopUiLocale(locale) ? '降为成员' : 'Make Member'}
                                  </Button>
                                ) : null}
                                {member.teamRole === 'member' ? (
                                  <Button
                                    size="xs"
                                    color="red"
                                    variant="subtle"
                                    onClick={() => {
                                      const confirmed = window.confirm(
                                        isChineseDesktopUiLocale(locale) ? '确认移除该成员？' : 'Remove this member?'
                                      );
                                      if (confirmed) {
                                        void handleRemoveTeamMember(member);
                                      }
                                    }}
                                  >
                                    {isChineseDesktopUiLocale(locale) ? '移除' : 'Remove'}
                                  </Button>
                                ) : null}
                              </Group>
                            ) : null}
                          </Box>
                        ))
                      ) : (
                        <Box className="team-workspace__empty">
                          {teamMemberLoading
                            ? isChineseDesktopUiLocale(locale)
                              ? '正在加载成员...'
                              : 'Loading members...'
                            : isChineseDesktopUiLocale(locale)
                              ? '暂无成员数据。'
                              : 'No member data.'}
                        </Box>
                      )}
                    </Stack>
                  </ScrollArea>
                </Box>
              </>
            ) : (
              <Box className="team-workspace__empty team-workspace__empty--detail">
                {isChineseDesktopUiLocale(locale) ? '请选择一个团队查看成员。' : 'Select a team to view members.'}
              </Box>
            )}
          </Box>
        </Box>
      </Box>
    );
  }

  if (!bridge) {
    return (
      <main className="screen-shell">
        <section className="screen-card">
          <h1>{effectiveClientTitle}</h1>
          <p className="muted">preload bridge unavailable</p>
        </section>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="screen-shell login-shell window-drag-region" data-login-theme={colorMode} style={brandThemeStyle}>
        <section className="login-stage">
          {appMessage ? (
            <div className="app-message-layer window-no-drag" role="presentation">
              <div key={appMessage.id} className="app-message" data-tone={appMessage.tone} role="alert">
                {appMessage.text}
              </div>
            </div>
          ) : null}
          <div className="login-stage__scene">
            <div className="login-stage__canvas">
              <div className="login-stage__background" aria-hidden="true">
                <img className="login-stage__background-image" src={loginSceneBackgroundSrc} alt="" />
                <div className="login-stage__background-overlay" />
              </div>
              <div className="login-stage__drag-surface" aria-hidden="true" />

	              <div className="login-window-controls">
	                <button
	                  type="button"
	                  className="login-window-control login-window-control--minimize window-no-drag"
	                  aria-label="Minimize window"
	                  onClick={() => void windowBridge?.minimize()}
	                >
                  <span className="login-window-control__minimize-line" aria-hidden="true" />
                </button>
	                <button
	                  type="button"
	                  className="login-window-control login-window-control--toggle window-no-drag"
	                  aria-label={windowState?.isMaximized ? 'Restore window' : 'Maximize window'}
	                  disabled={windowState?.isMaximizable === false}
	                  onClick={() => void windowBridge?.toggleMaximize()}
                >
                  <img className="login-window-control__icon" src={loginWindowToggle} alt="" aria-hidden="true" />
                </button>
	                <button
	                  type="button"
	                  className="login-window-control login-window-control--close window-no-drag"
	                  aria-label="Close window"
	                  onClick={() => void windowBridge?.close()}
	                >
                  <img className="login-window-control__icon" src={loginWindowClose} alt="" aria-hidden="true" />
                </button>
              </div>

              <div className="login-stage__brand" aria-label={effectiveClientTitle}>
                {effectiveHorizontalLogoUrl || effectiveSquareLogoUrl ? (
                  <img
                    className="login-stage__brand-image"
                    src={effectiveHorizontalLogoUrl || effectiveSquareLogoUrl}
                    alt={effectiveClientTitle}
                  />
                ) : (
                  <span className="login-stage__brand-text">{effectiveTextLogo}</span>
                )}
              </div>
              <h1 className="login-stage__headline">{effectiveClientTitle || loginSceneCopy.title}</h1>
              <div className="login-stage__lead">
                {loginSceneLeadLines.map((line, index) => (
                  <p key={`${index}:${line}`}>{line}</p>
                ))}
              </div>

              <div className="login-stage__card-frame" aria-hidden="true">
                <img className="login-stage__card-frame-image" src={loginSceneCardFrameSrc} alt="" />
              </div>

              <form className="login-form" onSubmit={handleLogin}>
                <div className="login-form__tools window-no-drag">
                  <button
                    className="login-form__tool-button login-form__tool-button--language"
                    type="button"
                    aria-label={isChineseDesktopUiLocale(locale) ? '选择界面语言' : 'Select interface language'}
                    title={isChineseDesktopUiLocale(locale) ? '选择界面语言' : 'Select interface language'}
                    onClick={() => void handleOpenUiLanguagePicker()}
                  >
                    <span className="login-form__tool-button-visual" aria-hidden="true">
                      <img
                        className="login-form__tool-button-visual-bg"
                        src={loginSceneToolVisuals.language.bg}
                        alt=""
                      />
                      <span className={loginSceneToolVisuals.language.iconClassName}>
                        <img className="login-form__tool-button-visual-icon" src={loginSceneToolVisuals.language.icon} alt="" />
                      </span>
                    </span>
                  </button>
                  <button
                    className="login-form__tool-button login-form__tool-button--theme"
                    type="button"
                    aria-label={loginSceneThemeToggleLabel}
                    title={loginSceneThemeToggleLabel}
                    onClick={() => setColorMode((value) => (value === 'light' ? 'dark' : 'light'))}
                  >
                    <span className="login-form__tool-button-visual" aria-hidden="true">
                      <img className="login-form__tool-button-visual-bg" src={loginSceneToolVisuals.theme.bg} alt="" />
                      <span className={loginSceneToolVisuals.theme.iconClassName}>
                        <img className="login-form__tool-button-visual-icon" src={loginSceneToolVisuals.theme.icon} alt="" />
                      </span>
                    </span>
                  </button>
                  <button
                    className="login-form__tool-button login-form__tool-button--settings"
                    type="button"
                    aria-label={copy.proxySettings}
                    title={copy.proxySettings}
                    onClick={() => void bridge?.openLoginProxySettingsWindow({ locale, theme: colorMode })}
                  >
                    <span className="login-form__tool-button-visual" aria-hidden="true">
                      <img
                        className="login-form__tool-button-visual-bg"
                        src={loginSceneToolVisuals.settings.bg}
                        alt=""
                      />
                      <span className={loginSceneToolVisuals.settings.iconClassName}>
                        <img className="login-form__tool-button-visual-icon" src={loginSceneToolVisuals.settings.icon} alt="" />
                      </span>
                    </span>
                  </button>
                </div>

                <label className="login-form__field login-form__field--account window-no-drag">
                  <span className="login-form__field-label">
                    <img className="login-form__field-icon" src={loginAccountIcon} alt="" aria-hidden="true" />
                    {loginSceneCopy.username}
                  </span>
                  <input
                    className="login-form__field-input"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    placeholder={loginSceneCopy.usernamePlaceholder}
                    autoComplete="username"
                  />
                </label>
                <label className="login-form__field login-form__field--password window-no-drag">
                  <span className="login-form__field-label">
                    <img className="login-form__field-icon" src={loginPasswordIcon} alt="" aria-hidden="true" />
                    {loginSceneCopy.password}
                  </span>
                  <input
                    className="login-form__field-input"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={loginSceneCopy.passwordPlaceholder}
                    autoComplete="current-password"
                  />
                </label>

                <div className="login-form__actions window-no-drag">
                  <button className="login-submit-button" type="submit" disabled={submitting}>
                    {submitting ? copy.submitting : loginSceneCopy.submit}
                  </button>
                  <button className="login-reset-button" type="button" onClick={handleReset}>
                    {loginSceneCopy.reset}
                  </button>
                </div>
                <div className="login-form__account-actions window-no-drag">
                  <button className="login-register-text-button" type="button" onClick={handleOpenRegisterModal}>
                    {loginSceneCopy.register}
                  </button>
                </div>
                {shouldShowDebugQuickLogin ? (
                  <div className="login-form__debug-actions window-no-drag">
                    {DEBUG_QUICK_LOGIN_ACCOUNTS.map((account) => {
                      const isLoading = submitting && quickLoginKey === account.key;
                      return (
                        <div key={account.key} className="login-form__account-debug-item">
                          <img className="login-form__account-divider" src={loginDividerVertical} alt="" aria-hidden="true" />
                          <button
                            className="login-debug-account-link"
                            type="button"
                            title={isChineseDesktopUiLocale(locale) ? account.zhHint : account.enHint}
                            disabled={submitting}
                            onClick={() => void handleQuickLogin(account)}
                          >
                            {isLoading ? (isChineseDesktopUiLocale(locale) ? `${account.username} 登录中…` : `${account.username} signing in…`) : account.username}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </form>

              <div className="login-stage__footer">
                <span className="login-stage__footer-network">{resolveNetworkText()}</span>
                <img className="login-stage__footer-divider" src={loginDividerVertical} alt="" aria-hidden="true" />
                <span className="login-stage__footer-version">
                  {loginSceneCopy.version} {diagnostics?.appVersion ?? bridge.version}
                </span>
              </div>
            </div>
          </div>
        </section>

      </main>
    );
  }

  return (
    <main className="screen-shell workspace-screen-shell">
      <Box
        className="workspace-shell workspace-shell-frame"
        data-home-scene={isHomeScene ? 'true' : 'false'}
        data-inner-scene={isInnerScene ? 'true' : 'false'}
        data-workspace-theme={colorMode}
        style={{ ...brandThemeStyle, width: '100vw', height: '100vh', padding: 0, overflow: 'hidden' }}
      >
        <Box className="workspace-top-shell window-drag-region workspace-header">
          <Box className="workspace-window-controls window-no-drag">
            <WindowControlButtons windowBridge={windowBridge} windowState={windowState} />
          </Box>
          {shouldShowWhatsAppDirectChatEntry ? (
            <form className="workspace-whatsapp-direct-chat window-no-drag" onSubmit={handleOpenWhatsAppDirectChatByPhone}>
              <TextInput
                aria-label={isChineseDesktopUiLocale(locale) ? '输入 WhatsApp 手机号' : 'Enter WhatsApp phone'}
                value={whatsappDirectChatPhoneInput}
                onChange={(event) => setWhatsappDirectChatPhoneInput(sanitizeWhatsAppDirectChatPhoneInput(event.currentTarget.value))}
                onKeyDown={handleWhatsAppDirectChatKeyDown}
                placeholder={whatsappDirectChatPlaceholder}
                size="xs"
                radius="xl"
	                leftSection={<IconPhone size={16} stroke={1.55} />}
	                rightSection={
	                  <Group gap={2} wrap="nowrap">
                    {whatsappDirectChatDuplicateFan.status === 'hit' ? (
                      <Tooltip label="查看重粉记录" withArrow openDelay={120}>
                        <button
                          type="button"
                          className="workspace-whatsapp-direct-chat__duplicate-fan"
                          aria-label="查看重粉记录"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            openWhatsAppDuplicateFanDetailWindow(
                              whatsappDirectChatDuplicateFan,
                              normalizeWhatsAppDuplicateFanPhoneLookup(whatsappDirectChatPhoneInput)
                            );
                          }}
                        >
                          <WhatsAppDuplicateFanIcon size={15} />
                        </button>
                      </Tooltip>
                    ) : null}
	                    {whatsappDirectChatPhoneInput ? (
	                      <ActionIcon
	                        type="button"
	                        size={22}
	                        radius="xl"
	                        variant="subtle"
	                        color="gray"
	                        onMouseDown={(event) => event.preventDefault()}
	                        onClick={() => {
	                          whatsappDirectChatLastOpenedPhoneRef.current = null;
	                          setWhatsappDirectChatPhoneInput('');
	                        }}
	                        aria-label={isChineseDesktopUiLocale(locale) ? '清除手机号' : 'Clear phone number'}
	                        title={isChineseDesktopUiLocale(locale) ? '清除手机号' : 'Clear phone number'}
	                      >
	                        <IconX size={13} stroke={1.8} />
	                      </ActionIcon>
	                    ) : null}
	                    <ActionIcon
	                      type="button"
	                      size={24}
	                      radius="xl"
	                      variant="filled"
	                      color="yellow"
	                      disabled={!canUseWhatsAppDirectChatEntry || whatsappDirectChatOpening}
	                      onClick={() => void openWhatsAppDirectChatByPhone({ force: true })}
	                      aria-label={isChineseDesktopUiLocale(locale) ? '打开 WhatsApp 会话' : 'Open WhatsApp chat'}
	                      title={isChineseDesktopUiLocale(locale) ? '打开 WhatsApp 会话' : 'Open WhatsApp chat'}
	                    >
	                      <IconArrowRight size={15} stroke={1.8} />
	                    </ActionIcon>
	                  </Group>
	                }
	                rightSectionWidth={whatsappDirectChatPhoneInput ? (whatsappDirectChatDuplicateFan.status === 'hit' ? 80 : 58) : 34}
	                rightSectionPointerEvents="auto"
	                disabled={!canUseWhatsAppDirectChatEntry}
	              />
            </form>
          ) : null}
          <Box className="workspace-utility-controls window-no-drag">
            <Group gap={6} wrap="nowrap">
              {shouldShowTopBarDebugControls ? (
                <>
                  <ActionIcon
                    size={42}
                    variant="subtle"
                    color="gray"
                    aria-label={isChineseDesktopUiLocale(locale) ? '打开调试工具' : 'Toggle DevTools'}
                    title={isChineseDesktopUiLocale(locale) ? '打开调试工具' : 'Toggle DevTools'}
                    onClick={() => void windowBridge?.toggleDevTools()}
                  >
                    <IconBug size={24} stroke={1.45} />
                  </ActionIcon>

                  <Indicator
                    inline
                    disabled={!networkLogEntries.some((entry) => isNetworkLogFailed(entry))}
                    size={8}
                    offset={5}
                    color="red"
                  >
                    <ActionIcon
                      size={42}
                      variant="subtle"
                      color="gray"
                      aria-label={isChineseDesktopUiLocale(locale) ? '查看网络请求日志' : 'Open network request logs'}
                      title={isChineseDesktopUiLocale(locale) ? '查看网络请求日志' : 'Open network request logs'}
                      onClick={() => {
                        void bridge.openNetworkLogWindow({ locale }).catch(() => {
                          setIsNetworkLogOpen(true);
                        });
                      }}
                    >
                      <IconActivity size={24} stroke={1.45} />
                    </ActionIcon>
                  </Indicator>
                </>
              ) : null}

              <Indicator inline processing={supportUnreadCount > 0} disabled={supportUnreadCount <= 0} size={8} offset={5} color="red">
                <ActionIcon
                  size={42}
                  variant="subtle"
                  color="gray"
                  aria-label={isChineseDesktopUiLocale(locale) ? '反馈' : 'Support'}
                  title={isChineseDesktopUiLocale(locale) ? '反馈' : 'Support'}
                  onClick={() => void openSupportEntry()}
                >
                  <IconLifebuoy size={25} stroke={1.35} />
                </ActionIcon>
              </Indicator>

              <Tooltip label={mainWindowAlwaysOnTopLabel} withArrow openDelay={300}>
                <ActionIcon
                  className="workspace-topbar-pin-action"
                  data-active={isMainWindowAlwaysOnTop ? 'true' : undefined}
                  size={42}
                  variant="subtle"
                  color={isMainWindowAlwaysOnTop ? 'yellow' : 'gray'}
                  aria-label={mainWindowAlwaysOnTopLabel}
                  title={mainWindowAlwaysOnTopLabel}
                  onClick={() => void handleToggleMainWindowAlwaysOnTop()}
                >
                  {isMainWindowAlwaysOnTop ? <IconPinnedOff size={25} stroke={1.35} /> : <IconPinned size={25} stroke={1.35} />}
                </ActionIcon>
              </Tooltip>

              <ActionIcon
                size={42}
                variant="subtle"
                color={isMuted ? 'red' : 'gray'}
                aria-label={isMuted ? '取消静音' : '静音'}
                title={isMuted ? '取消静音' : '静音'}
                onClick={() => setIsMuted((value) => !value)}
              >
                {isMuted ? <IconVolumeOff size={26} stroke={1.35} /> : <IconVolume size={26} stroke={1.35} />}
              </ActionIcon>

              <ActionIcon
                variant="subtle"
                color="gray"
                size={42}
                aria-label={isChineseDesktopUiLocale(locale) ? '选择界面语言' : 'Select interface language'}
                title={isChineseDesktopUiLocale(locale) ? '选择界面语言' : 'Select interface language'}
                onClick={() => void handleOpenUiLanguagePicker()}
              >
                <IconLanguage size={26} stroke={1.35} />
              </ActionIcon>

              <Indicator inline processing={announcementUnreadCount > 0} disabled={announcementUnreadCount <= 0} size={8} offset={5} color="blue">
                <ActionIcon
                  size={42}
                  variant="subtle"
                  color="gray"
                  aria-label={isChineseDesktopUiLocale(locale) ? '平台通知' : 'Announcements'}
                  title={isChineseDesktopUiLocale(locale) ? '平台通知' : 'Announcements'}
                  onClick={() => void bridge?.openAnnouncementsList({ locale, theme: colorMode })}
                >
                  <IconBell size={26} stroke={1.35} />
                </ActionIcon>
              </Indicator>

              <ActionIcon
                size={42}
                variant="subtle"
                color="gray"
                aria-label={colorMode === 'light' ? '切换暗色' : '切换亮色'}
                title={colorMode === 'light' ? '切换暗色' : '切换亮色'}
                onClick={() => setColorMode((value) => (value === 'light' ? 'dark' : 'light'))}
              >
                {colorMode === 'light' ? <IconMoon size={26} stroke={1.35} /> : <IconSunHigh size={26} stroke={1.35} />}
              </ActionIcon>
            </Group>
          </Box>
          <Box className="workspace-branding" pl={16} pr={8}>
            {isWideNavScene ? (
              <span className="workspace-branding__logo workspace-branding__logo--home" aria-label={effectiveClientTitle} role="img">
                {effectiveHorizontalLogoUrl ? (
                  <img className="workspace-branding__logo-image" src={effectiveHorizontalLogoUrl} alt={effectiveClientTitle} />
                ) : (
                  <span className="workspace-branding__text-logo">{effectiveTextLogo}</span>
                )}
              </span>
            ) : (
              <Group gap={12} wrap="nowrap">
                {effectiveSquareLogoUrl || effectiveHorizontalLogoUrl ? (
                  <img
                    className="workspace-branding__logo-image workspace-branding__logo-image--compact"
                    src={effectiveSquareLogoUrl || effectiveHorizontalLogoUrl}
                    alt={effectiveClientTitle}
                  />
                ) : (
                  <Box className="workspace-branding__fallback-logo">{effectiveTextLogo}</Box>
                )}
                <Stack gap={2}>
                  <Text fw={800} style={{ fontSize: 24, lineHeight: 1.04 }}>
                    {effectiveClientTitle}
                  </Text>
                  {effectiveClientSubtitle ? (
                    <Text size="sm" c="dimmed">
                      {effectiveClientSubtitle}
                    </Text>
                  ) : null}
                </Stack>
              </Group>
            )}
          </Box>
        </Box>

        <Box className="workspace-content-shell">
          <Box
            className="workspace-content-main"
            style={{
              gridTemplateColumns:
                isHomeScene
                  ? 'var(--workspace-primary-nav-width) minmax(0, 1fr)'
                  : isInnerScene
                    ? 'var(--workspace-primary-nav-width) minmax(0, 1fr) 0px'
                    : 'var(--workspace-primary-nav-width) minmax(0, 1fr) 320px'
            }}
          >
            <Box
              className="workspace-primary-nav"
              onMouseEnter={secondaryNavMode === 'floating' ? clearFloatingNavCloseTimer : undefined}
              onMouseLeave={secondaryNavMode === 'floating' ? scheduleFloatingNavClose : undefined}
            >
            <Stack gap={isWideNavScene ? 10 : 'xs'} align={isWideNavScene ? 'stretch' : 'center'} className="workspace-primary-nav__top">
              {isWideNavScene ? (
                <UnstyledButton
                  className="home-primary-nav-action"
                  data-active={selectedSection === 'home' ? 'true' : 'false'}
                  onMouseDown={(event) => {
                    if (event.button !== 0) {
                      return;
                    }
                    event.preventDefault();
                    triggerPrimaryNavPointerIntent('primary:home', () => {
                      openHomeWorkspace();
                    });
                  }}
                  onClick={() => {
                    if (consumePrimaryNavClickIntent('primary:home')) {
                      return;
                    }
                    openHomeWorkspace();
                  }}
                >
                  <span
                    className={`home-primary-nav-action__icon${
                      selectedSection === 'home' ? ' home-primary-nav-action__icon--home-active' : ''
                    }`}
                  >
                    {selectedSection === 'home' ? (
                      <img
                        alt=""
                        aria-hidden="true"
                        className="home-primary-nav-action__icon-image"
                        src={homeNavActiveHomeIcon}
                      />
                    ) : (
                      <PlatformGlyph
                        label={isChineseDesktopUiLocale(locale) ? '首页' : 'Home'}
                        asset={homeIcon}
                        Icon={IconHome2}
                        size={28}
                        active={false}
                        accentColor={navAccentColor}
                        scale={1.06}
                      />
                    )}
                  </span>
                  <span className="home-primary-nav-action__label">{isChineseDesktopUiLocale(locale) ? '首页' : 'Home'}</span>
                  {selectedSection === 'home' ? <span aria-hidden="true" className="home-primary-nav-action__highlight" /> : null}
                </UnstyledButton>
              ) : (
                <ActionIcon
                  size={56}
                  radius="md"
                  variant="transparent"
                  style={navActionStyles(false)}
                  onMouseDown={(event) => {
                    if (event.button !== 0) {
                      return;
                    }
                    event.preventDefault();
                    triggerPrimaryNavPointerIntent('primary:home', () => {
                      openHomeWorkspace();
                    });
                  }}
                  onClick={() => {
                    if (consumePrimaryNavClickIntent('primary:home')) {
                      return;
                    }
                    openHomeWorkspace();
                  }}
                >
                  <PlatformGlyph
                    label={isChineseDesktopUiLocale(locale) ? '首页' : 'Home'}
                    asset={homeIcon}
                    Icon={IconHome2}
                    size={40}
                    active={false}
                    accentColor={navAccentColor}
                    scale={1.14}
                  />
                </ActionIcon>
              )}

              {isLocalPersistenceRestoring ? (
                <Text size="xs" c="dimmed" ta="center" className="workspace-primary-nav__restore-hint">
                  {isChineseDesktopUiLocale(locale) ? '正在恢复平台菜单...' : 'Restoring platforms...'}
                </Text>
              ) : null}

              {primaryPlatformNav.map((platform) => {
                const active = selectedSection === 'platform' && selectedPlatform === platform.id;
                const platformInstances = (platformInstanceMap.get(platform.id) ?? []).filter(shouldShowPlatformInstanceInSecondaryNav);
                const hasPlatformInstances = platformInstances.length > 0;
                const platformUnreadCount = platformUnreadCountMap.get(platform.id) ?? 0;
                const isPlatformBranchExpanded = expandedPrimaryPlatformMap[platform.id] ?? active;
                const handleOpenPlatformHome = () => {
                  openPlatformHomeFromPrimary(platform.id);
                };
                const handleTogglePlatformBranch = () => {
                  setExpandedPrimaryPlatformMap((current) => ({
                    ...current,
                    [platform.id]: !(current[platform.id] ?? active)
                  }));
                };
                const platformBranch = isWideNavScene ? (
                  <Box
                    className="workspace-primary-platform-branch"
                    data-active={active ? 'true' : 'false'}
                    data-expanded={isPlatformBranchExpanded ? 'true' : 'false'}
                  >
                    <UnstyledButton
                      className="home-primary-nav-action workspace-primary-platform-action"
                      data-active={active ? 'true' : 'false'}
                      aria-expanded={hasPlatformInstances ? isPlatformBranchExpanded : undefined}
                      style={{ ['--platform-nav-accent' as string]: platform.brandColor ?? navAccentColor } as CSSProperties}
                      onMouseDown={(event) => {
                        if (event.button !== 0) {
                          return;
                        }
                        event.preventDefault();
                        triggerPrimaryNavPointerIntent(`primary:platform:${platform.id}`, handleOpenPlatformHome);
                      }}
                      onClick={() => {
                        if (consumePrimaryNavClickIntent(`primary:platform:${platform.id}`)) {
                          return;
                        }
                        handleOpenPlatformHome();
                      }}
                    >
                      <span className="home-primary-nav-action__icon">
                        <PlatformGlyph
                          label={platform.label}
                          asset={platform.brandAsset}
                          assetFit={platform.brandAssetFit}
                          Icon={platform.icon}
                          size={28}
                          active={active}
                          accentColor={platform.brandColor ?? navAccentColor}
                          scale={1.06}
                        />
                        {renderUnreadCountBadge(platformUnreadCount, 'primary')}
                      </span>
                      <span className="home-primary-nav-action__label">{platform.label}</span>
                    </UnstyledButton>
                    {hasPlatformInstances ? (
                      <ActionIcon
                        className="workspace-primary-platform-toggle"
                        data-expanded={isPlatformBranchExpanded ? 'true' : 'false'}
                        size={24}
                        radius="xl"
                        variant="transparent"
                        aria-label={
                          isPlatformBranchExpanded
                            ? isChineseDesktopUiLocale(locale)
                              ? `收起 ${platform.label} 端口`
                              : `Collapse ${platform.label} ports`
                            : isChineseDesktopUiLocale(locale)
                              ? `展开 ${platform.label} 端口`
                              : `Expand ${platform.label} ports`
                        }
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          handleTogglePlatformBranch();
                        }}
                      >
                        <IconChevronDown size={14} stroke={2} />
                      </ActionIcon>
                    ) : null}
                    {hasPlatformInstances && isPlatformBranchExpanded ? (
                      <Box className="workspace-primary-platform-children">
                        {platformInstances.map((instance) => {
                          const childActive = active && selectedInstanceId === instance.instanceId;
                          const observedState = resolveObservedPlatformInstanceState(platform.id, instance.instanceId);
                          const unreadCount = normalizeUnreadCount(observedState?.unreadCount);
                          const effectiveStatus = mapObservedAuthStateToInstanceStatus(observedState?.authState) ?? instance.status;
                          const isDimmed = effectiveStatus !== 'authenticated';
                          const identityDisplay = resolvePlatformAccountIdentityDisplay(instance, observedState, effectiveStatus);
                          const selectInstance = () => {
                            openPlatformInstanceFromPrimary(instance);
                          };

                          return (
                            <Box
                              key={instance.instanceId}
                              role="button"
                              tabIndex={0}
                              className="workspace-primary-platform-child"
                              data-active={childActive ? 'true' : 'false'}
                              data-dimmed={isDimmed ? 'true' : 'false'}
                              title={identityDisplay.title}
                              onClick={selectInstance}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter' || event.key === ' ') {
                                  event.preventDefault();
                                  selectInstance();
                                }
                              }}
                            >
                              <span
                                className="workspace-primary-platform-child__icon"
                                style={
                                  {
                                    '--platform-avatar-border': platform.brandColor ?? navAccentColor
                                  } as React.CSSProperties
                                }
                              >
                                {renderPlatformInstanceAvatarContent({
                                  platformId: platform.id,
                                  platformLabel: platform.label,
                                  avatarUrl: observedState?.identity?.avatarUrl ?? instance.cachedAvatarUrl,
                                  fallbackLetters: identityDisplay.avatarLetters,
                                  identityName: identityDisplay.avatarName,
                                  identityUid: identityDisplay.avatarUid,
                                  accountId: instance.instanceId,
                                  loggedIn: effectiveStatus === 'authenticated',
                                  preferPlatformGlyphFallback: true,
                                  size: 35
                                })}
                                {renderUnreadCountBadge(unreadCount, 'primary-child')}
                              </span>
                              <span className="workspace-primary-platform-child__copy">
                                <span className="workspace-primary-platform-child__title">{identityDisplay.title}</span>
                                <span className="workspace-primary-platform-child__subtitle">{identityDisplay.subtitle}</span>
                              </span>
                              <span className="workspace-primary-platform-child__actions">
                                <ActionIcon
                                  size={18}
                                  radius={5}
                                  variant="subtle"
                                  color="blue"
                                  title={isChineseDesktopUiLocale(locale) ? '刷新端口' : 'Refresh port'}
                                  aria-label={isChineseDesktopUiLocale(locale) ? '刷新端口' : 'Refresh port'}
                                  onClick={(event) => {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    void refreshPlatformInstanceView(instance);
                                  }}
                                >
                                  <IconRefresh size={11} stroke={1.8} />
                                </ActionIcon>
                                <ActionIcon
                                  size={18}
                                  radius={5}
                                  variant="subtle"
                                  color="gray"
                                  title={isChineseDesktopUiLocale(locale) ? '端口设置' : 'Port settings'}
                                  aria-label={isChineseDesktopUiLocale(locale) ? '端口设置' : 'Port settings'}
                                  onClick={(event) => {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    openEditPlatformPortDialog(instance);
                                  }}
                                >
                                  <IconSettings size={11} stroke={1.8} />
                                </ActionIcon>
                                <ActionIcon
                                  size={18}
                                  radius={5}
                                  variant="subtle"
                                  color="red"
                                  title={isChineseDesktopUiLocale(locale) ? '释放端口' : 'Release port'}
                                  aria-label={isChineseDesktopUiLocale(locale) ? '释放端口' : 'Release port'}
                                  onClick={(event) => {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    void releasePlatformInstanceToHomepage(instance);
                                  }}
                                >
                                  <IconTrash size={11} stroke={1.8} />
                                </ActionIcon>
                              </span>
                            </Box>
                          );
                        })}
                      </Box>
                    ) : null}
                  </Box>
                ) : isHomeScene ? (
                  <UnstyledButton
                    className="home-primary-nav-action"
                    data-active={active ? 'true' : 'false'}
                    style={{ ['--platform-nav-accent' as string]: platform.brandColor ?? navAccentColor } as CSSProperties}
                    onMouseDown={(event) => {
                      if (event.button !== 0) {
                        return;
                      }
                      event.preventDefault();
                      triggerPrimaryNavPointerIntent(`primary:platform:${platform.id}`, handleOpenPlatformHome);
                    }}
                    onClick={() => {
                      if (consumePrimaryNavClickIntent(`primary:platform:${platform.id}`)) {
                        return;
                      }
                      handleOpenPlatformHome();
                    }}
                  >
                    <span className="home-primary-nav-action__icon">
                      <PlatformGlyph
                        label={platform.label}
                        asset={platform.brandAsset}
                        assetFit={platform.brandAssetFit}
                        Icon={platform.icon}
                        size={28}
                        active={active}
                        accentColor={platform.brandColor ?? navAccentColor}
                        scale={1.06}
                      />
                      {renderUnreadCountBadge(platformUnreadCount, 'primary')}
                    </span>
                    <span className="home-primary-nav-action__label">{platform.label}</span>
                  </UnstyledButton>
                ) : (
                  <Indicator label={formatUnreadCount(platformUnreadCount)} size={16} disabled={platformUnreadCount <= 0}>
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
                      onMouseDown={(event) => {
                        if (event.button !== 0) {
                          return;
                        }
                        event.preventDefault();
                        triggerPrimaryNavPointerIntent(`primary:platform:${platform.id}`, handleOpenPlatformHome);
                      }}
                      onClick={() => {
                        if (consumePrimaryNavClickIntent(`primary:platform:${platform.id}`)) {
                          return;
                        }
                        handleOpenPlatformHome();
                      }}
                    >
                      <PlatformGlyph
                        label={platform.label}
                        asset={platform.brandAsset}
                        assetFit={platform.brandAssetFit}
                        Icon={platform.icon}
                        size={40}
                        active={active}
                        accentColor={navAccentColor}
                        scale={1.12}
                      />
                    </ActionIcon>
                  </Indicator>
                );

                return <Box key={platform.id}>{platformBranch}</Box>;
              })}
            </Stack>

            <Box className="workspace-primary-nav__bottom">
              <Stack gap={6} className="workspace-primary-nav__bottom-actions">
                {primaryBottomNavItems.map((item) => {
                  const Icon = item.Icon;
                  return (
                    <UnstyledButton
                      key={item.id}
                      type="button"
                      className="workspace-primary-bottom-action"
                      data-active={item.active ? 'true' : 'false'}
                      data-disabled={item.disabled ? 'true' : 'false'}
                      disabled={item.disabled}
                      title={item.title}
                      aria-label={item.title}
                      onClick={() => {
                        if (item.disabled) {
                          return;
                        }
                        item.onClick();
                      }}
                    >
                      <span className="workspace-primary-bottom-action__icon" aria-hidden="true">
                        <Icon size={16} stroke={1.75} />
                      </span>
                      <span className="workspace-primary-bottom-action__label">{item.label}</span>
                    </UnstyledButton>
                  );
                })}
              </Stack>
            </Box>
            </Box>
            <Box className="workspace-center-shell">
              {secondaryNavMode === 'floating' && floatingNav && floatingNav.section !== 'platform' ? (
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
                      closeOnSelect: true,
                      showModeToggle: true
                    })}
                  </Box>
                  <Box
                    className="workspace-secondary-nav-resize-handle"
                    role="separator"
                    aria-orientation="vertical"
                    aria-label={isChineseDesktopUiLocale(locale) ? '调整二级导航宽度' : 'Resize secondary navigation'}
                    onMouseDown={handleSecondaryNavResizeMouseDown}
                  />
                </Box>
              ) : null}
              <Box
                className="workspace-middle-shell"
                style={{
                  gridTemplateColumns: showFixedSecondaryNav ? `${effectiveSecondaryNavWidth}px minmax(0, 1fr)` : 'minmax(0, 1fr)'
                }}
              >
                {showFixedSecondaryNav ? (
                  <Box className="workspace-secondary-nav workspace-secondary-nav--resizable" p="sm">
                    {renderSecondaryNavContent(selectedSection as SecondaryNavSection, {
                      showModeToggle: true
                    })}
                    <Box
                      className="workspace-secondary-nav-resize-handle"
                      role="separator"
                      aria-orientation="vertical"
                      aria-label={isChineseDesktopUiLocale(locale) ? '调整二级导航宽度' : 'Resize secondary navigation'}
                      onMouseDown={handleSecondaryNavResizeMouseDown}
                    />
                  </Box>
                ) : null}
                <Box
                  className={
                    selectedSection === 'platform'
                      ? `workspace-center-pane workspace-center-pane--platform${selectedInstance ? ' workspace-center-pane--platform-browser' : ''}`
                      : 'workspace-center-pane'
                  }
                >
                  {selectedSection === 'platform' ? (
                    <Paper
                      withBorder={!selectedInstance}
                      className={`platform-workspace-shell${selectedInstance ? ' platform-workspace-shell--browser' : ''}`}
                      style={{ overflow: 'hidden' }}
                    >
                      {!selectedInstance ? (
                        <Box p="md" className="platform-home">
                          <Group justify="space-between" align="center" className="platform-home__header">
                            <Box>
                              <Text className="platform-home__title">
                                {isChineseDesktopUiLocale(locale) ? `${selectedRuntimePlatformLabel} 平台主页` : `${selectedRuntimePlatformLabel} Home`}
                              </Text>
                              <Text className="platform-home__subtitle">
                                {isChineseDesktopUiLocale(locale)
                                  ? '双击未登录或失效端口后，将加入二级导航并自动打开登录页。'
                                  : 'Double-click not-signed-in or expired ports to add them into secondary navigation and open the login page.'}
                              </Text>
                            </Box>
                            <button
                              className="primary-button"
                              type="button"
                              onClick={() => openCreatePlatformPortDialog(selectedPlatform)}
                            >
                              {isChineseDesktopUiLocale(locale) ? '新增端口' : 'Add port'}
                            </button>
                          </Group>

                          {!selectedPlatformAllInstances.length ? (
                            <Box className="native-stage__empty-state">
                              <Card withBorder maw={460}>
                                <Text fw={600}>
                                  {isChineseDesktopUiLocale(locale)
                                    ? `新增 ${selectedRuntimePlatformLabel} 端口`
                                    : `Add ${selectedRuntimePlatformLabel} port`}
                                </Text>
                                <Text size="sm" c="dimmed" mt="xs">
                                  {isChineseDesktopUiLocale(locale)
                                    ? '当前平台还没有已配置端口。新增端口后会自动打开对应平台的 Web 登录页。'
                                    : 'This platform has no configured port yet. Add one and the corresponding platform web login page will open automatically.'}
                                </Text>
                              </Card>
                            </Box>
                          ) : (
                            <Stack gap="md" className="platform-home__groups">
                              {([
                                ['logged-in', selectedPlatformLoggedInInstances],
                                ['not-logged-in', selectedPlatformNotLoggedInInstances],
                                ['expired', selectedPlatformExpiredInstances]
                              ] as const).map(([groupId, instances]) => (
                                <Box key={groupId} className="platform-home__group">
                                  <Group justify="space-between" align="center" className="platform-home__group-header">
                                    <Text className="platform-home__group-title">
                                      {resolvePortGroupLabel(groupId)}
                                    </Text>
                                    <Badge variant="light">{instances.length}</Badge>
                                  </Group>
                                  {instances.length ? (
                                    <SimpleGrid cols={3} spacing="sm" className="platform-home__card-grid">
                                      {instances.map((instance) => {
                                        const observedState = resolveObservedPlatformInstanceState(
                                          instance.platform,
                                          instance.instanceId
                                        );
                                        const effectiveStatus =
                                          mapObservedAuthStateToInstanceStatus(observedState?.authState) ?? instance.status;
                                        const isLoggedIn = effectiveStatus === 'authenticated';
                                        const isExpired = effectiveStatus === 'expired';
                                        const identityDisplay = resolvePlatformAccountIdentityDisplay(
                                          instance,
                                          observedState,
                                          effectiveStatus
                                        );
                                        const identityName = identityDisplay.title;
                                        const identityUid =
                                          identityDisplay.socialUserId ?? (isChineseDesktopUiLocale(locale) ? '暂无 UID' : 'UID unavailable');
                                        const cardActionHint = isLoggedIn
                                          ? isChineseDesktopUiLocale(locale)
                                            ? '点击打开'
                                            : 'Click to open'
                                          : isChineseDesktopUiLocale(locale)
                                            ? '双击加入导航并登录'
                                            : 'Double-click to add and sign in';

                                        return (
                                          <Card
                                            key={instance.instanceId}
                                            withBorder
                                            className={`platform-home__card${!isLoggedIn ? ' is-dimmed' : ''}${isExpired ? ' is-expired' : ''}`}
                                            title={cardActionHint}
                                            onClick={() => {
                                              if (!isLoggedIn) {
                                                return;
                                              }
                                              openPlatformWorkspace(instance.platform);
                                              setSelectedInstanceId(instance.instanceId);
                                            }}
                                            onDoubleClick={() => {
                                              if (isLoggedIn) {
                                                openPlatformWorkspace(instance.platform);
                                                setSelectedInstanceId(instance.instanceId);
                                                return;
                                              }
                                              void promotePlatformInstanceToNav(instance);
                                            }}
                                          >
                                            <Group justify="space-between" align="flex-start" wrap="nowrap">
                                              <Group gap="sm" wrap="nowrap" align="flex-start">
                                                <Box className={`platform-home__card-avatar${!isLoggedIn ? ' is-dimmed' : ''}`}>
                                                  {renderPlatformInstanceAvatarContent({
                                                    platformId: instance.platform,
                                                    platformLabel: selectedRuntimePlatformLabel,
                                                    avatarUrl: observedState?.identity?.avatarUrl ?? instance.cachedAvatarUrl,
                                                    fallbackLetters: identityDisplay.avatarLetters,
                                                    identityName,
                                                    identityUid,
                                                    accountId: instance.instanceId,
                                                    loggedIn: isLoggedIn,
                                                    size: 70
                                                  })}
                                                </Box>
                                                <Box className="platform-home__card-copy">
                                                  <Text className="platform-home__card-title">{identityName}</Text>
                                                  <Text className="platform-home__card-subtitle">{instance.displayName}</Text>
                                                  <Text className="platform-home__card-meta">{identityUid}</Text>
                                                </Box>
                                              </Group>
                                              <Box className="platform-home__card-side">
                                                <Group gap={4} wrap="nowrap" className="platform-home__card-actions">
                                                  <ActionIcon
                                                    size={22}
                                                    radius={3}
                                                    variant="subtle"
                                                    color="gray"
                                                    title={isChineseDesktopUiLocale(locale) ? '端口设置' : 'Port settings'}
                                                    aria-label={isChineseDesktopUiLocale(locale) ? '端口设置' : 'Port settings'}
                                                    onClick={(event) => {
                                                      event.stopPropagation();
                                                      openEditPlatformPortDialog(instance);
                                                    }}
                                                  >
                                                    <IconSettings size={14} stroke={1.7} />
                                                  </ActionIcon>
                                                  <ActionIcon
                                                    size={22}
                                                    radius={3}
                                                    variant="subtle"
                                                    color="red"
                                                    title={isChineseDesktopUiLocale(locale) ? '删除端口' : 'Delete port'}
                                                    aria-label={isChineseDesktopUiLocale(locale) ? '删除端口' : 'Delete port'}
                                                    onClick={(event) => {
                                                      event.stopPropagation();
                                                      void archivePlatformInstanceFromHomepage(instance);
                                                    }}
                                                  >
                                                    <IconTrash size={14} stroke={1.7} />
                                                  </ActionIcon>
                                                </Group>
                                              </Box>
                                            </Group>
                                          </Card>
                                        );
                                      })}
                                    </SimpleGrid>
                                  ) : (
                                    <Box className="platform-home__group-empty">
                                      <Text size="sm" c="dimmed">
                                        {isChineseDesktopUiLocale(locale) ? '暂无端口' : 'No ports'}
                                      </Text>
                                    </Box>
                                  )}
                                </Box>
                              ))}
                            </Stack>
                          )}
                        </Box>
                      ) : null}
                      {selectedInstance ? (
                        <Box ref={platformWebviewHostRef} className="native-stage__viewport native-stage__viewport--fill">
                          <Box className="native-stage__placeholder">
                            <Text size="sm" c="dimmed">
                              {isChineseDesktopUiLocale(locale)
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
                      <Box className="home-workspace-shell">
                        <Paper withBorder className="home-workspace-tabs-bar">
                          <ScrollArea type="never" className="home-workspace-tabs-scroll">
                            <Box
                              className="home-workspace-tabs-root"
                              role="tablist"
                              aria-label={isChineseDesktopUiLocale(locale) ? '首页工作区页签' : 'Home workspace tabs'}
                            >
                              <Box
                                className="home-workspace-tabs"
                                data-indicator-ready={homeWorkspaceTabIndicator.ready ? 'true' : 'false'}
                                ref={homeWorkspaceTabsListRef}
                              >
                                <Box
                                  className="home-workspace-tab-indicator"
                                  data-ready={homeWorkspaceTabIndicator.ready ? 'true' : 'false'}
                                  style={{
                                    width: `${homeWorkspaceTabIndicator.width}px`,
                                    transform: `translateX(${homeWorkspaceTabIndicator.left}px)`
                                  }}
                                />
                                {homeWorkspaceTabItems.map((tab) => {
                                  const isActive = tab.id === activeHomeWorkspaceTabId;
                                  return (
                                    <Box
                                      key={tab.id}
                                      className="home-workspace-tab-shell"
                                      data-active={isActive ? 'true' : 'false'}
                                      data-closable={tab.closable ? 'true' : 'false'}
                                      ref={(node) => {
                                        homeWorkspaceTabShellRefs.current[tab.id] = node;
                                      }}
                                      onClick={() => {
                                        openHomeWorkspaceTab(tab.id);
                                      }}
                                    >
                                      <UnstyledButton
                                        type="button"
                                        className="home-workspace-tab"
                                        role="tab"
                                        aria-selected={isActive}
                                        data-active={isActive ? 'true' : 'false'}
                                        onClick={() => {
                                          openHomeWorkspaceTab(tab.id);
                                        }}
                                      >
                                        <span className="home-workspace-tab__content">
                                          <span className="home-workspace-tab__label">{tab.label}</span>
                                        </span>
                                      </UnstyledButton>
                                      <Box className="home-workspace-tab__close-slot" aria-hidden={tab.closable ? undefined : true}>
                                        {tab.closable ? (
                                          <ActionIcon
                                            size={18}
                                            radius="xl"
                                            variant="subtle"
                                            color="gray"
                                            className="home-workspace-tab__close"
                                            aria-label={isChineseDesktopUiLocale(locale) ? `关闭 ${tab.label}` : `Close ${tab.label}`}
                                            onClick={(event) => {
                                              event.preventDefault();
                                              event.stopPropagation();
                                              closeHomeWorkspaceTab(tab.id);
                                            }}
                                          >
                                            <IconX size={12} stroke={2.1} />
                                          </ActionIcon>
                                        ) : (
                                          <span className="home-workspace-tab__close-placeholder" />
                                        )}
                                      </Box>
                                    </Box>
                                  );
                                })}
                              </Box>
                            </Box>
                          </ScrollArea>
                        </Paper>
                        <Box className="home-workspace-panel kt4-themed-scrollbar">
                          {selectedWorkbenchTool === 'teams' ? (
                            renderTeamWorkspaceContent()
                          ) : selectedWorkbenchTool === 'contacts' ? (
                        <Box className="contacts-tool-workspace">
                          <Paper withBorder p="lg" className="tag-center-hero">
                            <Group justify="space-between" align="flex-start" wrap="nowrap">
                              <Box maw={720}>
                                <Title order={3}>
                                  {isChineseDesktopUiLocale(locale) ? '联系人工作台' : 'Contacts Workspace'}
                                </Title>
                                <Text c="dimmed" mt="xs">
                                  {isChineseDesktopUiLocale(locale)
                                    ? '这里统一浏览各端口在 kt4-contact-profile-service 中的联系人档案，列表头像仍然只按当前可见区做本地化，不会整页预拉。'
                                    : 'Browse account contacts from kt4-contact-profile-service here. List avatars still localize only for the visible slice instead of prefetching a full page.'}
                                </Text>
                              </Box>
                              <Stack gap={6} align="flex-end">
                                <Badge color={contactsToolSyncBadge.color} variant="light">
                                  {contactsToolSyncBadge.label}
                                </Badge>
                                {contactsToolCanTriggerLegacyImport ? (
                                  <Button
                                    size="compact-xs"
                                    variant="subtle"
                                    onClick={() => {
                                      void handleTriggerContactsToolLegacyImport('manual');
                                    }}
                                  >
                                    {contactsToolImportActionLabel}
                                  </Button>
                                ) : null}
                              </Stack>
                            </Group>
                          </Paper>

                          {!contactsToolInstances.length ? (
                            <Paper withBorder p="xl" className="contacts-tool-empty-state">
                              <Stack gap="sm" align="center">
                                <Text fw={700}>
                                  {isChineseDesktopUiLocale(locale) ? '还没有可用端口' : 'No account is available yet'}
                                </Text>
                                <Text size="sm" c="dimmed" ta="center" maw={460}>
                                  {isChineseDesktopUiLocale(locale)
                                    ? '先新增并登录一个平台端口，联系人工作台才会挂载对应的 contact-profile 账号。'
                                    : 'Add and sign in a platform port first, then the contacts workspace can mount its contact-profile account.'}
                                </Text>
                              </Stack>
                            </Paper>
                          ) : (
                            <Box className="contacts-tool-grid">
                              <Paper withBorder p="md" className="contacts-tool-list-panel">
                                <Stack gap="md" h="100%">
                                  <Box>
                                    <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '账号范围' : 'Account scope'}</Text>
                                    <Text size="sm" c="dimmed" mt={4}>
                                      {isChineseDesktopUiLocale(locale)
                                        ? '选择一个已登录或保留缓存身份的端口，再浏览对应联系人。'
                                        : 'Choose a signed-in or cached port first, then browse its contacts.'}
                                    </Text>
                                  </Box>

                                  <ScrollArea type="never">
                                    <Group gap="sm" wrap="nowrap" className="contacts-tool-account-strip">
                                      {contactsToolInstances.map((entry) => {
                                        const isActive = entry.instance.instanceId === contactsToolInstanceId;
                                        return (
                                          <UnstyledButton
                                            key={entry.instance.instanceId}
                                            type="button"
                                            className="contacts-tool-account-chip"
                                            data-active={isActive ? 'true' : 'false'}
                                            onClick={() => {
                                              setContactsToolInstanceId(entry.instance.instanceId);
                                              setContactsToolPage(1);
                                            }}
                                          >
                                            <Group gap="sm" wrap="nowrap" align="center">
                                              <Box className={`platform-home__card-avatar${!entry.loggedIn ? ' is-dimmed' : ''}`}>
                                                {renderPlatformInstanceAvatarContent({
                                                  platformId: entry.instance.platform,
                                                  platformLabel: entry.platformLabel,
                                                  avatarUrl: entry.avatarUrl,
                                                  fallbackLetters: entry.avatarLetters,
                                                  identityName: entry.identityName,
                                                  identityUid: entry.identityUid,
                                                  accountId: entry.instance.instanceId,
                                                  loggedIn: entry.loggedIn,
                                                  size: 28
                                                })}
                                              </Box>
                                              <Box className="contacts-tool-account-copy">
                                                <Text className="contacts-tool-account-title">{entry.identityName}</Text>
                                                <Text className="contacts-tool-account-subtitle">
                                                  {entry.identityUid || entry.platformLabel}
                                                </Text>
                                              </Box>
                                            </Group>
                                          </UnstyledButton>
                                        );
                                      })}
                                    </Group>
                                  </ScrollArea>

                                  <TextInput
                                    value={contactsToolKeywordInput}
                                    onChange={(event) => setContactsToolKeywordInput(event.currentTarget.value)}
                                    placeholder={
                                      isChineseDesktopUiLocale(locale)
                                        ? '搜索 UID、昵称或备注名'
                                        : 'Search by UID, display name, or remark name'
                                    }
                                  />

                                  {contactsToolError ? (
                                    <Text size="sm" c="red">
                                      {contactsToolError}
                                    </Text>
                                  ) : null}

                                  {!contactsToolError && contactsToolSyncErrorMessage ? (
                                    <Text size="sm" c="red">
                                      {contactsToolSyncErrorMessage}
                                    </Text>
                                  ) : null}

                                  <Group justify="space-between" align="center">
                                    <Text size="sm" fw={700}>
                                      {isChineseDesktopUiLocale(locale) ? '联系人列表' : 'Contacts'}
                                    </Text>
                                    <Text size="xs" c="dimmed">
                                      {contactsToolList
                                        ? isChineseDesktopUiLocale(locale)
                                          ? `共 ${contactsToolList.total} 条`
                                          : `${contactsToolList.total} total`
                                        : isChineseDesktopUiLocale(locale)
                                          ? '等待加载'
                                          : 'Waiting for load'}
                                    </Text>
                                  </Group>

                                  <Box className="contacts-tool-list-shell">
                                    <Box
                                      ref={contactsToolListRef}
                                      className="contacts-tool-list"
                                      onScroll={updateContactsToolViewport}
                                    >
                                      <Stack gap={6}>
                                        {contactsToolLoading && !contactsToolList ? (
                                          <Text size="sm" c="dimmed">
                                            {isChineseDesktopUiLocale(locale) ? '正在加载联系人…' : 'Loading contacts...'}
                                          </Text>
                                        ) : null}

	                                        {contactsToolList?.items.length ? (
	                                          contactsToolList.items.map((item) => {
	                                            const isActive = item.id === contactsToolSelectedContactId;
	                                            const dayLabel = buildContactProfileEngagementDayLabelFromProfile(
	                                              item.profileSummary,
	                                              locale
	                                            );
	                                            return (
	                                              <UnstyledButton
                                                key={item.id}
                                                type="button"
                                                className="contacts-tool-contact-item"
                                                data-active={isActive ? 'true' : 'false'}
                                                onClick={() => {
                                                  handleSelectContactsToolCandidate(item);
                                                }}
                                              >
                                                <Group justify="space-between" align="center" wrap="nowrap">
                                                  <Group gap="sm" wrap="nowrap" align="center" style={{ minWidth: 0, flex: '1 1 auto' }}>
                                                    <Box className="platform-home__card-avatar">
                                                      {renderPlatformInstanceAvatarContent({
                                                        platformId: selectedContactsToolPlatformId ?? 'custom',
                                                        platformLabel: selectedContactsToolEntry?.platformLabel ?? selectedRuntimePlatformLabel,
                                                        avatarUrl: normalizeContactProfileAvatarUrl(item.avatarUrl),
                                                        identityName: item.displayName,
                                                        identityUid: item.targetUid,
                                                        accountId: item.id,
                                                        loggedIn: true,
                                                        size: 28
                                                      })}
                                                    </Box>
                                                    <Box className="contacts-tool-contact-copy">
	                                                      <Text className="contacts-tool-contact-title">
	                                                        {item.displayName}
	                                                      </Text>
	                                                      <Text className="contacts-tool-contact-subtitle">{item.targetUid}</Text>
	                                                      {dayLabel ? (
	                                                        <Group gap={4} mt={4} wrap="wrap">
	                                                          <Badge size="xs" variant="light" color="violet">
	                                                            {dayLabel}
	                                                          </Badge>
	                                                        </Group>
	                                                      ) : null}
	                                                    </Box>
	                                                  </Group>
                                                  <Badge size="xs" variant={isActive ? 'filled' : 'light'} color={isActive ? 'blue' : 'gray'}>
                                                    {item.tagSummary?.length ?? 0}
                                                  </Badge>
                                                </Group>
                                              </UnstyledButton>
                                            );
                                          })
                                        ) : !contactsToolLoading ? (
                                          <Text size="sm" c="dimmed">
                                            {contactsToolKeyword
                                              ? isChineseDesktopUiLocale(locale)
                                                ? '当前搜索条件没有命中联系人。'
                                                : 'No contacts matched the current query.'
                                              : contactsToolHasPendingTasks
                                                ? isChineseDesktopUiLocale(locale)
                                                  ? '联系人快照正在同步，列表会在完成后自动刷新。'
                                                  : 'Contact snapshots are syncing. The list will refresh automatically.'
                                                : contactsToolHasFailedTasks
                                                  ? isChineseDesktopUiLocale(locale)
                                                    ? '联系人同步失败，请稍后重试。'
                                                    : 'Contact sync failed. Retry later.'
                                                  : !contactsToolHasImported
                                                    ? isChineseDesktopUiLocale(locale)
                                                      ? '当前账号还没有完成联系人快照同步。'
                                                      : 'This account has not completed contact snapshot sync yet.'
                                                    : isChineseDesktopUiLocale(locale)
                                                      ? '当前账号还没有联系人资料。'
                                                      : 'This account has no contact data yet.'}
                                          </Text>
                                        ) : null}
                                      </Stack>
                                    </Box>
                                  </Box>

                                  <Group justify="space-between" align="center">
                                    <Text size="xs" c="dimmed">
                                      {contactsToolList
                                        ? isChineseDesktopUiLocale(locale)
                                          ? `第 ${contactsToolPage} / ${contactsToolTotalPages} 页`
                                          : `Page ${contactsToolPage} / ${contactsToolTotalPages}`
                                        : isChineseDesktopUiLocale(locale)
                                          ? '尚未加载分页'
                                          : 'Pagination unavailable'}
                                    </Text>
                                    <Group gap="xs">
                                      <Button
                                        size="compact-xs"
                                        variant="default"
                                        disabled={contactsToolPage <= 1 || contactsToolLoading}
                                        onClick={() => {
                                          setContactsToolPage((current) => Math.max(1, current - 1));
                                        }}
                                      >
                                        {isChineseDesktopUiLocale(locale) ? '上一页' : 'Prev'}
                                      </Button>
                                      <Button
                                        size="compact-xs"
                                        variant="default"
                                        disabled={
                                          contactsToolLoading ||
                                          !contactsToolList?.items.length ||
                                          contactsToolPage >= contactsToolTotalPages
                                        }
                                        onClick={() => {
                                          setContactsToolPage((current) => Math.min(contactsToolTotalPages, current + 1));
                                        }}
                                      >
                                        {isChineseDesktopUiLocale(locale) ? '下一页' : 'Next'}
                                      </Button>
                                    </Group>
                                  </Group>
                                </Stack>
                              </Paper>

                              <Paper withBorder p="md" className="contacts-tool-detail-panel">
                                <Stack gap="md" h="100%">
                                  <Group justify="space-between" align="flex-start" wrap="nowrap">
                                    <Group gap="sm" wrap="nowrap" align="center">
                                      <Box className={`platform-home__card-avatar${selectedContactsToolEntry && !selectedContactsToolEntry.loggedIn ? ' is-dimmed' : ''}`}>
                                        {renderPlatformInstanceAvatarContent({
                                          platformId: selectedContactsToolPlatformId ?? 'custom',
                                          platformLabel: selectedContactsToolEntry?.platformLabel ?? (isChineseDesktopUiLocale(locale) ? '联系人' : 'Contacts'),
                                          avatarUrl:
                                            normalizeContactProfileAvatarUrl(contactsToolDetail?.contact.avatarUrl) ??
                                            selectedContactsToolAvatarUrl,
                                          identityName:
                                            contactsToolDetail?.contact.displayName ||
                                            selectedContactsToolDisplayName,
                                          identityUid: contactsToolDetail?.contact.targetUid || selectedContactsToolUid,
                                          accountId: contactsToolDetail?.contact.id ?? contactsToolInstanceId,
                                          loggedIn: selectedContactsToolEntry?.loggedIn ?? false,
                                          size: 32
                                        })}
                                      </Box>
                                      <Box className="contacts-tool-detail-heading">
                                        <Text className="contacts-tool-detail-title">
                                          {contactsToolDetail?.contact.displayName ||
                                            selectedContactsToolDisplayName}
                                        </Text>
                                        <Text className="contacts-tool-detail-subtitle">
                                          {contactsToolDetail?.contact.targetUid ||
                                            selectedContactsToolUid ||
                                            selectedContactsToolEntry?.platformLabel}
                                        </Text>
                                      </Box>
                                    </Group>
                                    <Badge variant="outline">
                                      {contactsToolAccount?.platform ?? selectedContactsToolEntry?.platformLabel ?? '-'}
                                    </Badge>
                                  </Group>

                                  {contactsToolDetailLoading ? (
                                    <Text size="sm" c="dimmed">
                                      {isChineseDesktopUiLocale(locale) ? '正在加载联系人详情…' : 'Loading contact detail...'}
                                    </Text>
                                  ) : null}

                                  {contactsToolDetailError ? (
                                    <Text size="sm" c="red">
                                      {contactsToolDetailError}
                                    </Text>
                                  ) : null}

                                  {!contactsToolDetailLoading && !contactsToolDetailError && !contactsToolDetail ? (
                                    <Text size="sm" c="dimmed">
                                      {isChineseDesktopUiLocale(locale)
                                        ? '先从左侧列表选择一个联系人，再在这里查看档案详情。'
                                        : 'Select a contact from the left list to inspect the profile detail here.'}
                                    </Text>
                                  ) : null}

                                  {contactsToolDetail ? (
                                    <ScrollArea h="100%">
	                                      <Stack gap="md" pr="xs">
	                                        <Group gap={6} wrap="wrap">
	                                          {contactsToolDetailDayLabel ? (
	                                            <Badge variant="light" color="violet">
	                                              {contactsToolDetailDayLabel}
	                                            </Badge>
	                                          ) : null}
	                                          {(contactsToolDetail.tagValues ?? contactsToolDetail.contact.tagSummary ?? []).length ? (
	                                            (contactsToolDetail.tagValues ?? contactsToolDetail.contact.tagSummary ?? []).map((tag, index) => (
	                                              <Badge key={`${tag.itemId}-${index}`} variant="light" color="blue">
	                                                {tag.conversationListText || tag.value || tag.values?.join(' / ') || tag.itemId}
	                                              </Badge>
	                                            ))
	                                          ) : !contactsToolDetailDayLabel ? (
	                                            <Badge variant="light" color="gray">
	                                              {isChineseDesktopUiLocale(locale) ? '暂无标签' : 'No tags'}
	                                            </Badge>
	                                          ) : null}
	                                        </Group>

                                        <Group gap="md" wrap="wrap">
                                          <Badge variant="outline">
                                            {isChineseDesktopUiLocale(locale)
                                              ? `同步状态：${contactsToolDetail.contact.syncStatus}`
                                              : `Sync: ${contactsToolDetail.contact.syncStatus}`}
                                          </Badge>
                                          {contactsToolDetail.schemaVersion ? (
                                            <Badge variant="outline">
                                              {isChineseDesktopUiLocale(locale)
                                                ? `Schema：${contactsToolDetail.schemaVersion}`
                                                : `Schema: ${contactsToolDetail.schemaVersion}`}
                                            </Badge>
                                          ) : null}
                                        </Group>

                                        {contactsToolDetailSections.length ? (
                                          contactsToolDetailSections.map((section) => (
                                            <Stack key={section.id} gap={8}>
                                              <Text size="sm" fw={700} className="workspace-contact-profile-section-title">
                                                {section.label}
                                              </Text>
                                              <Stack gap={8}>
                                                {section.entries.map((entry) => (
                                                  <Box
                                                    key={entry.fieldKey}
                                                    className="workspace-contact-profile-inline-field"
                                                    data-multiline={entry.multiline ? 'true' : 'false'}
                                                  >
                                                    <Text className="workspace-contact-profile-inline-label">
                                                      {entry.label}
                                                    </Text>
                                                    <Text className="contacts-tool-detail-value">
                                                      {entry.fieldKey === 'language'
                                                        ? resolvePortLanguageLabel(locale, entry.value)
                                                        : entry.value}
                                                    </Text>
                                                  </Box>
                                                ))}
                                              </Stack>
                                            </Stack>
                                          ))
                                        ) : (
                                          <Text size="sm" c="dimmed">
                                            {isChineseDesktopUiLocale(locale) ? '当前联系人还没有更多资料字段。' : 'No extra profile fields are available yet.'}
                                          </Text>
                                        )}
                                      </Stack>
                                    </ScrollArea>
                                  ) : null}
                                </Stack>
                              </Paper>
                            </Box>
                          )}
                        </Box>
                      ) : selectedWorkbenchTool === 'tag-center' ? (
                        <Box className="tag-center-workspace">
                          <Paper withBorder p="lg" className="tag-center-hero">
                            <Group justify="space-between" align="flex-start" wrap="nowrap">
	                              <Box maw={760}>
	                                <Title order={3}>
	                                  {workspaceCopy.tools['tag-center']}
	                                </Title>
	                                <Group gap={8} wrap="wrap" mt="sm" className="tag-center-header-badges">
	                                  {contactTagSchemaLoading ? (
	                                    <Badge color="blue" variant="light">
	                                      {isChineseDesktopUiLocale(locale) ? '加载中' : 'Loading'}
                                    </Badge>
                                  ) : null}
	                                  <Badge color="blue" variant="light">
	                                    {isChineseDesktopUiLocale(locale)
	                                      ? `${tagCenterPreviewSections.length} 个分组`
	                                      : `${tagCenterPreviewSections.length} groups`}
                                  </Badge>
                                  <Badge color="teal" variant="light">
                                    {isChineseDesktopUiLocale(locale)
	                                      ? `${tagCenterPreviewValueItems.length} 个标签项`
	                                      : `${tagCenterPreviewValueItems.length} tag items`}
	                                  </Badge>
	                                  <Badge color="cyan" variant="light">
	                                    {isChineseDesktopUiLocale(locale)
	                                      ? `${tagCenterProfileFieldCount} 个客户信息字段`
	                                      : `${tagCenterProfileFieldCount} customer fields`}
	                                  </Badge>
	                                </Group>
                                {contactTagServiceGuardMessage ? (
                                  <Text size="sm" c={contactTagServiceGuardColor ?? 'orange'} mt="sm">
                                    {contactTagServiceGuardMessage}
                                  </Text>
                                ) : null}
                                {contactTagSchemaError ? (
                                  <Text size="sm" c="red" mt="sm">
                                    {isChineseDesktopUiLocale(locale)
                                      ? `标签 schema 读取失败，当前展示本地 fallback：${contactTagSchemaError}`
                                      : `Failed to load the tag schema. The local fallback is shown now: ${contactTagSchemaError}`}
                                  </Text>
                                ) : null}
                              </Box>
	                              <Stack gap={8} align="flex-end">
	                                <Button
	                                  size="compact-sm"
	                                  variant="subtle"
	                                  onClick={openTagCenterLivePreview}
	                                >
	                                  {isChineseDesktopUiLocale(locale) ? '客户表单预览' : 'Customer form preview'}
	                                </Button>
	                              </Stack>
                            </Group>
                          </Paper>

	                          <Stack gap="md" className="tag-center-tabs tag-center-shell">
	                                <Box className="tag-center-editor-shell">
	                                  <Paper withBorder p="md" className="tag-center-panel tag-center-browser">
	                                    <Stack gap="md">
		                                      <ScrollArea className="tag-center-browser-scroll">
	                                        <Stack gap="md" pr="xs" className="tag-center-browser-content">
	                                          <Stack gap="sm" className="tag-center-schema-block">
	                                            <Group justify="space-between" align="center" wrap="nowrap">
	                                              <Text size="sm" fw={800} className="workspace-contact-profile-section-title">
	                                                {isChineseDesktopUiLocale(locale) ? '标签字段' : 'Tag fields'}
	                                              </Text>
	                                              <Badge color="teal" variant="outline">
	                                                {isChineseDesktopUiLocale(locale)
	                                                  ? `${tagCenterPreviewValueItems.length} 项`
	                                                  : `${tagCenterPreviewValueItems.length} items`}
	                                              </Badge>
	                                            </Group>
	                                            {tagCenterEditorSections.map((section) => (
	                                              <Stack key={section.id} gap={8} className="tag-center-browser-section">
	                                              <Group justify="space-between" align="center" wrap="nowrap">
	                                                <Text size="sm" fw={700} className="workspace-contact-profile-section-title">
	                                                  {section.label}
	                                                </Text>
                                                <Badge color="gray" variant="outline">
                                                  {isChineseDesktopUiLocale(locale)
                                                    ? `${section.items.length} 项`
                                                    : `${section.items.length} items`}
                                                </Badge>
                                              </Group>
                                              {section.items.length ? (
                                                <Stack gap={8}>
                                                  {section.items.map((item) => {
                                                    const governance = resolveTagCenterItemGovernance(item, locale);
                                                    const openItemViewer = () => {
                                                      setTagCenterSelectedItemId(item.id);
                                                      setIsTagCenterItemModalOpen(true);
                                                    };
                                                    return (
                                                      <Box
                                                        key={item.id}
                                                        className="tag-center-browser-item"
                                                        role="button"
                                                        tabIndex={0}
                                                        data-active={tagCenterSelectedItem?.item.id === item.id}
                                                        data-readonly="true"
                                                        onClick={openItemViewer}
                                                        onKeyDown={(event) => {
                                                          if (event.key === 'Enter' || event.key === ' ') {
                                                            event.preventDefault();
                                                            openItemViewer();
                                                          }
                                                        }}
                                                      >
                                                        <Group justify="space-between" align="flex-start" wrap="nowrap">
                                                          <Box className="tag-center-browser-item__copy">
                                                            <Text fw={700} size="sm">
                                                              {item.label}
                                                            </Text>
	                                                            <Text size="xs" c="dimmed">
	                                                              {item.key}
	                                                            </Text>
	                                                          </Box>
	                                                          <Group gap={6} wrap="wrap" justify="flex-end">
                                                            <Badge
                                                              variant="light"
                                                              color={contactTagItemTypeBadgeColor(item.itemType)}
                                                            >
                                                              {contactTagItemTypeLabel(item.itemType, locale)}
                                                            </Badge>
                                                            <Badge variant="light" color={governance.originColor}>
                                                              {governance.originLabel}
                                                            </Badge>
                                                            {governance.inherited ? (
                                                              <Badge variant="outline" color="orange">
                                                                {isChineseDesktopUiLocale(locale) ? '继承' : 'Inherited'}
                                                              </Badge>
                                                            ) : null}
                                                            <Badge variant="outline" color="gray">
                                                              {governance.lockLabel}
                                                            </Badge>
                                                            {!item.isEnabled ? (
                                                              <Badge variant="outline" color="gray">
                                                                {isChineseDesktopUiLocale(locale) ? '停用' : 'Disabled'}
                                                              </Badge>
                                                            ) : null}
                                                            <Button
                                                              size="compact-xs"
                                                              variant="light"
                                                              onClick={(event) => {
                                                                event.stopPropagation();
                                                                openItemViewer();
                                                              }}
                                                            >
                                                              {isChineseDesktopUiLocale(locale) ? '查看' : 'View'}
                                                            </Button>
                                                          </Group>
                                                        </Group>
                                                      </Box>
                                                    );
                                                  })}
                                                </Stack>
                                              ) : (
                                                <Text size="sm" c="dimmed">
                                                  {isChineseDesktopUiLocale(locale)
                                                    ? '当前分组没有有效标签项。'
                                                    : 'No effective tag items in this group.'}
                                                </Text>
                                              )}
	                                              </Stack>
	                                            ))}
	                                          </Stack>

	                                          <Stack gap="sm" className="tag-center-schema-block">
	                                            <Group justify="space-between" align="center" wrap="nowrap">
	                                              <Text size="sm" fw={800} className="workspace-contact-profile-section-title">
	                                                {isChineseDesktopUiLocale(locale) ? '客户信息字段' : 'Customer profile fields'}
	                                              </Text>
	                                              <Badge color="cyan" variant="outline">
	                                                {isChineseDesktopUiLocale(locale)
	                                                  ? `${tagCenterProfileFieldCount} 项`
	                                                  : `${tagCenterProfileFieldCount} items`}
	                                              </Badge>
	                                            </Group>
	                                            {tagCenterProfileFieldSections.length ? (
	                                              tagCenterProfileFieldSections.map((section) => (
	                                                <Stack key={section.id} gap={8} className="tag-center-browser-section">
	                                                  <Group justify="space-between" align="center" wrap="nowrap">
	                                                    <Text size="sm" fw={700} className="workspace-contact-profile-section-title">
	                                                      {section.label}
	                                                    </Text>
	                                                    <Badge color="gray" variant="outline">
	                                                      {isChineseDesktopUiLocale(locale)
	                                                        ? `${section.fields.length} 项`
	                                                        : `${section.fields.length} items`}
	                                                    </Badge>
	                                                  </Group>
	                                                  <Stack gap={8}>
	                                                    {section.fields.map((field) => (
	                                                      <Box key={field.fieldKey} className="tag-center-profile-field-item">
	                                                        <Group justify="space-between" align="flex-start" wrap="nowrap">
	                                                          <Box className="tag-center-profile-field-item__copy">
	                                                            <Text fw={700} size="sm">
	                                                              {field.label?.trim() || field.fieldKey}
	                                                            </Text>
	                                                            <Text size="xs" c="dimmed">
	                                                              {field.fieldKey}
	                                                            </Text>
	                                                          </Box>
	                                                          <Group gap={6} wrap="wrap" justify="flex-end">
	                                                            <Badge variant="light" color="cyan">
	                                                              {contactProfileFieldTypeLabel(field.type, locale)}
	                                                            </Badge>
	                                                            {field.required ? (
	                                                              <Badge variant="outline" color="orange">
	                                                                {isChineseDesktopUiLocale(locale) ? '必填' : 'Required'}
	                                                              </Badge>
	                                                            ) : null}
	                                                            {field.searchable ? (
	                                                              <Badge variant="outline" color="blue">
	                                                                {isChineseDesktopUiLocale(locale) ? '可搜索' : 'Searchable'}
	                                                              </Badge>
	                                                            ) : null}
	                                                            {field.filterable ? (
	                                                              <Badge variant="outline" color="teal">
	                                                                {isChineseDesktopUiLocale(locale) ? '可筛选' : 'Filterable'}
	                                                              </Badge>
	                                                            ) : null}
	                                                            {field.sortable ? (
	                                                              <Badge variant="outline" color="gray">
	                                                                {isChineseDesktopUiLocale(locale) ? '可排序' : 'Sortable'}
	                                                              </Badge>
	                                                            ) : null}
	                                                          </Group>
	                                                        </Group>
	                                                      </Box>
	                                                    ))}
	                                                  </Stack>
	                                                </Stack>
	                                              ))
	                                            ) : (
	                                              <Box className="tag-center-profile-field-empty">
	                                                <Text size="sm" c="dimmed">
	                                                  {isChineseDesktopUiLocale(locale)
	                                                    ? '当前没有可展示的客户信息字段 schema。'
	                                                    : 'No customer profile field schema is available.'}
	                                                </Text>
	                                              </Box>
	                                            )}
	                                          </Stack>
	                                        </Stack>
	                                      </ScrollArea>
                                    </Stack>
                                  </Paper>

                                  <ThemedModal
                                    theme={colorMode}
                                    opened={isTagCenterItemModalOpen && Boolean(tagCenterSelectedItem)}
                                    onClose={() => setIsTagCenterItemModalOpen(false)}
                                    title={isChineseDesktopUiLocale(locale) ? '查看标签项' : 'View Tag Item'}
                                    size="lg"
                                    centered
                                    classNames={{
                                      overlay: 'tag-center-edit-modal-overlay',
                                      content: 'tag-center-edit-modal-content',
                                      header: 'tag-center-edit-modal-header',
                                      title: 'tag-center-edit-modal-title',
                                      close: 'tag-center-edit-modal-close',
                                      body: 'tag-center-edit-modal-shell'
                                    }}
                                  >
                                    <Box className="tag-center-edit-modal-body">
                                    {tagCenterSelectedItem ? (() => {
                                      const item = tagCenterSelectedItem.item;
                                      const governance = resolveTagCenterItemGovernance(item, locale);
	                                      const options = sortContactTagOptions(item.options);
	                                      const itemColor = item.color?.trim() || TAG_CENTER_DEFAULT_COLOR;
	                                      const listDisplayText = item.showInConversationList
	                                        ? isChineseDesktopUiLocale(locale)
	                                          ? '客户列表显示'
	                                          : 'Visible in customer list'
	                                        : isChineseDesktopUiLocale(locale)
	                                          ? '客户列表隐藏'
	                                          : 'Hidden from customer list';
	                                      return (
	                                        <section className="tag-center-inspector">
	                                          <div className="tag-center-inspector__heading">
	                                            <div className="tag-center-inspector__eyebrow">
	                                              <span>{contactTagItemTypeLabel(item.itemType, locale)}</span>
	                                              <span className="tag-center-inspector__pill">{governance.originLabel}</span>
	                                              {governance.inherited ? (
	                                                <span className="tag-center-inspector__pill">
	                                                  {isChineseDesktopUiLocale(locale) ? '继承' : 'Inherited'}
	                                                </span>
	                                              ) : null}
	                                              <span className="tag-center-inspector__pill">{governance.lockLabel}</span>
	                                              {!item.isEnabled ? (
	                                                <span className="tag-center-inspector__pill">
	                                                  {isChineseDesktopUiLocale(locale) ? '停用' : 'Disabled'}
	                                                </span>
	                                              ) : null}
	                                            </div>
	                                            <h2>{item.label}</h2>
	                                            <div className="tag-center-inspector__meta">
	                                              <span>{tagCenterSelectedItem.sectionLabel}</span>
	                                              <span>{item.key}</span>
	                                              <span>{governance.scopeLabel}</span>
	                                            </div>
	                                          </div>

	                                          <section className="tag-center-inspector__summary">
	                                            <span className="tag-center-inspector__section-label">
	                                              {isChineseDesktopUiLocale(locale) ? '摘要' : 'Summary'}
	                                            </span>
	                                            <p>
	                                              {isChineseDesktopUiLocale(locale)
	                                                ? `${governance.originLabel}，${listDisplayText}，默认颜色 ${itemColor}。`
	                                                : `${governance.originLabel}, ${listDisplayText}, default color ${itemColor}.`}
	                                            </p>
	                                          </section>

	                                          <article className="tag-center-inspector__body">
	                                            <span className="tag-center-inspector__section-label">
	                                              {isChineseDesktopUiLocale(locale) ? '字段信息' : 'Field info'}
	                                            </span>
	                                            <dl className="tag-center-inspector__definition-list">
	                                              <div>
	                                                <dt>Key</dt>
	                                                <dd>{item.key}</dd>
	                                              </div>
	                                              <div>
	                                                <dt>{isChineseDesktopUiLocale(locale) ? '定义作用域' : 'Defined scope'}</dt>
	                                                <dd>{governance.scopeLabel}</dd>
	                                              </div>
	                                              <div>
	                                                <dt>{isChineseDesktopUiLocale(locale) ? '客户列表展示' : 'Customer list'}</dt>
	                                                <dd>{listDisplayText}</dd>
	                                              </div>
	                                              <div>
	                                                <dt>{isChineseDesktopUiLocale(locale) ? '默认颜色' : 'Default color'}</dt>
	                                                <dd>
	                                                  <span className="tag-center-inspector__color" style={{ background: itemColor }} />
	                                                  <span>{itemColor}</span>
	                                                </dd>
	                                              </div>
	                                              {item.placeholderText ? (
	                                                <div className="tag-center-inspector__definition-row--wide">
	                                                  <dt>{isChineseDesktopUiLocale(locale) ? '空值提示' : 'Empty-state hint'}</dt>
	                                                  <dd>{item.placeholderText}</dd>
	                                                </div>
	                                              ) : null}
	                                            </dl>
	                                          </article>

	                                          {isContactTagOptionItemType(item.itemType) ? (
	                                            <article className="tag-center-inspector__body">
	                                              <div className="tag-center-inspector__section-heading">
	                                                <span className="tag-center-inspector__section-label">
	                                                  {isChineseDesktopUiLocale(locale) ? '选项列表' : 'Options'}
	                                                </span>
	                                                <span className="tag-center-inspector__count">
	                                                  {isChineseDesktopUiLocale(locale) ? `${options.length} 个选项` : `${options.length} options`}
	                                                </span>
	                                              </div>
	                                              {options.length ? (
	                                                <div className="tag-center-inspector__option-list">
	                                                  {options.map((option) => {
	                                                    const optionColor = resolveContactTagOptionColor(option, item);
	                                                    return (
	                                                      <div key={option.id} className="tag-center-inspector__option">
	                                                        <div className="tag-center-inspector__option-main">
	                                                          <span className="tag-center-inspector__color" style={{ background: optionColor }} />
	                                                          <span>
	                                                            <strong>{option.label}</strong>
	                                                            <small>{option.value}</small>
	                                                          </span>
	                                                        </div>
	                                                        {!option.isEnabled ? (
	                                                          <span className="tag-center-inspector__pill">
	                                                            {isChineseDesktopUiLocale(locale) ? '停用' : 'Disabled'}
	                                                          </span>
	                                                        ) : null}
	                                                      </div>
	                                                    );
	                                                  })}
	                                                </div>
	                                              ) : (
	                                                <p className="tag-center-inspector__empty">
	                                                  {isChineseDesktopUiLocale(locale) ? '当前标签没有固定选项。' : 'This tag has no fixed options.'}
	                                                </p>
	                                              )}
	                                            </article>
	                                          ) : null}

	                                          <footer className="tag-center-inspector__footer">
	                                            <button
	                                              type="button"
	                                              className="tag-center-inspector__dismiss"
	                                              onClick={() => setIsTagCenterItemModalOpen(false)}
	                                            >
	                                              {isChineseDesktopUiLocale(locale) ? '关闭' : 'Close'}
	                                            </button>
	                                          </footer>
	                                        </section>
	                                      );
                                    })() : (
                                      <Stack gap="sm" className="tag-center-detail-placeholder">
                                        <Text fw={700}>
                                          {isChineseDesktopUiLocale(locale) ? '先选择一个标签项' : 'Select a tag item first'}
                                        </Text>
                                        <Text size="sm" c="dimmed">
                                          {isChineseDesktopUiLocale(locale)
                                            ? '左侧会列出当前账号有效的标签项。选中后在这里查看来源、权限和选项。'
                                            : 'The list shows effective tag items for the current account. Select one to view origin, permissions, and options.'}
                                        </Text>
                                      </Stack>
                                    )}
                                    </Box>
                                  </ThemedModal>
                                </Box>
                                {isTagCenterLivePreviewMounted ? (
                                  <div
                                    className="tag-center-live-preview-backdrop"
                                    data-state={isTagCenterLivePreviewVisible ? 'open' : 'closed'}
                                    role="presentation"
                                    onClick={closeTagCenterLivePreview}
                                  >
                                    <Paper
                                      withBorder
                                      p="md"
                                      className="tag-center-live-preview-drawer"
                                      role="dialog"
                                      aria-modal="true"
                                      aria-label={isChineseDesktopUiLocale(locale) ? '客户表单预览' : 'Customer form preview'}
                                      onClick={(event) => event.stopPropagation()}
                                    >
                                      <Stack gap="md" h="100%" className="tag-center-live-preview-shell">
                                        <Group
                                          justify="space-between"
                                          align="flex-start"
                                          wrap="nowrap"
                                          className="tag-center-live-preview-header"
                                        >
                                          <Box>
                                            <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '客户表单预览' : 'Customer Form Preview'}</Text>
                                            <Text size="sm" c="dimmed" mt={4}>
                                              {isChineseDesktopUiLocale(locale)
                                                ? '这里模拟右侧客户标签面板的真实效果。'
                                                : 'This simulates the real right-side customer tag panel.'}
                                            </Text>
                                          </Box>
                                          <Button
                                            size="compact-sm"
                                            variant="subtle"
                                            onClick={closeTagCenterLivePreview}
                                          >
                                            {isChineseDesktopUiLocale(locale) ? '关闭' : 'Close'}
                                          </Button>
	                                        </Group>
	                                        <ScrollArea className="tag-center-live-preview-scroll">
	                                          <Stack gap="md" pr="xs" className="tag-center-live-preview-content">
	                                            {tagCenterProfileFieldSections.length ? (
	                                              <Stack gap="sm">
	                                                <Text size="sm" fw={800} className="workspace-contact-profile-section-title">
	                                                  {isChineseDesktopUiLocale(locale) ? '客户信息' : 'Customer info'}
	                                                </Text>
	                                                {tagCenterProfileFieldSections.map((section) => (
	                                                  <Stack key={section.id} gap={8}>
	                                                    <Text size="xs" fw={700} c="dimmed">
	                                                      {section.label}
	                                                    </Text>
	                                                    <Stack gap={8}>
	                                                      {section.fields.map((field) => (
	                                                        <Box
	                                                          key={field.fieldKey}
	                                                          className="workspace-contact-profile-inline-field"
	                                                          data-multiline={field.type === 'textarea' || field.type === 'long_text' ? 'true' : 'false'}
	                                                        >
	                                                          <Text className="workspace-contact-profile-inline-label">
	                                                            {field.label?.trim() || field.fieldKey}
	                                                          </Text>
	                                                          <Text className="contacts-tool-detail-value">
	                                                            {contactProfileFieldTypeLabel(field.type, locale)}
	                                                          </Text>
	                                                        </Box>
	                                                      ))}
	                                                    </Stack>
	                                                  </Stack>
	                                                ))}
	                                              </Stack>
	                                            ) : null}
	                                            <Text size="sm" fw={800} className="workspace-contact-profile-section-title">
	                                              {isChineseDesktopUiLocale(locale) ? '客户标签' : 'Customer tags'}
	                                            </Text>
	                                            <ContactTagSectionList
	                                              sections={tagCenterPreviewSections}
	                                              locale={locale}
                                              draftValues={{}}
                                              draftColors={{}}
                                              preview
                                            />
                                          </Stack>
                                        </ScrollArea>
                                      </Stack>
                                    </Paper>
                                  </div>
                                ) : null}
                              </Stack>
                        </Box>
                      ) : selectedWorkbenchTool === 'duplicate-fan' ? (
                        <ThemedWindowShell className="home-duplicate-fan-workspace" kind="duplicate-fan-detection" theme={colorMode}>
                          <DuplicateFanDetectionPanel
                            bridge={bridge}
                            locale={locale}
                            theme={colorMode}
                            initialContext={duplicateFanWorkspaceContext}
                            embedded
                          />
                        </ThemedWindowShell>
                      ) : selectedWorkbenchTool === 'proxy-management' ? (
                        <ThemedWindowShell className="home-proxy-workspace" kind="home-proxy" theme={colorMode}>
                          <Paper withBorder className="home-proxy-hero">
                            <Group justify="space-between" align="center" wrap="nowrap">
                              <Box>
                                <Title order={3}>{workspaceCopy.tools['proxy-management']}</Title>
                              </Box>
                              <Group gap={8} wrap="nowrap">
                                <Button
                                  className="home-proxy-hero__add"
                                  leftSection={<IconPlus size={15} stroke={2} />}
                                  onClick={() => setHomeProxyAddSignal((value) => value + 1)}
                                >
                                  {isChineseDesktopUiLocale(locale) ? '添加代理' : 'Add Proxy'}
                                </Button>
                                <Tooltip label={isChineseDesktopUiLocale(locale) ? '新端口默认策略' : 'Default strategy for new ports'}>
                                  <ActionIcon
                                    className="home-proxy-hero__settings"
                                    variant="light"
                                    aria-label={isChineseDesktopUiLocale(locale) ? '新端口默认策略' : 'Default strategy for new ports'}
                                    onClick={() => setHomeProxyStrategySignal((value) => value + 1)}
                                  >
                                    <IconSettings size={17} stroke={1.9} />
                                  </ActionIcon>
                                </Tooltip>
                              </Group>
                            </Group>
                          </Paper>
                          <Box className="home-proxy-panel kt4-themed-scrollbar" ref={homeProxyPanelRef}>
                            <ProxyManagementPanel
                              bridge={bridge}
                              embedded
                              locale={locale}
                              theme={colorMode}
                              openAddProxySignal={homeProxyAddSignal}
                              openDefaultStrategySignal={homeProxyStrategySignal}
                            />
                          </Box>
                        </ThemedWindowShell>
                      ) : selectedWorkbenchTool === 'quick-phrase' ? (
                        <QuickPhraseWorkspace
                          locale={locale}
                          platform={selectedPlatform}
                          capability={quickPhraseCapability}
                          theme={colorMode}
                        />
                      ) : selectedWorkbenchTool === 'settings' ? (
                        <Box className="home-settings-workspace">
                          <Paper withBorder className="home-settings-hero">
                            <Group justify="space-between" align="flex-start" wrap="nowrap">
                              <Box>
                                <Title order={3}>{isChineseDesktopUiLocale(locale) ? '偏好设置' : 'Preferences'}</Title>
                                <Text c="dimmed" mt={6} size="sm">
                                  {isChineseDesktopUiLocale(locale)
                                    ? '客户端偏好作为首页标签页管理。消费模式只按你的显式选择生效，默认不自动切换到其它可用额度。'
                                    : 'Client preferences live as a home tab. Consumption mode follows your explicit preference and never auto-switches to another available quota by default.'}
                                </Text>
                              </Box>
                            </Group>
                          </Paper>

                          <Box className="home-settings-layout">
                            <Paper withBorder className="home-settings-nav">
                              <Stack gap={8}>
                                {visibleSettingsNav.map((item) => {
                                  const active = effectiveSelectedSettingsSection === item.id;
                                  return (
                                    <UnstyledButton
                                      key={item.id}
                                      type="button"
                                      className="home-settings-nav__item"
                                      data-active={active ? 'true' : 'false'}
                                      onClick={() => {
                                        if (item.id === 'about') {
                                          handleAboutClientUnlockClick();
                                        }
                                        setSelectedSettingsSection(item.id);
                                      }}
                                    >
                                      {resolveSettingsNavLabel(locale, item.id)}
                                    </UnstyledButton>
                                  );
                                })}
                              </Stack>
                            </Paper>

                            <Paper withBorder className="home-settings-panel">
                              <Stack gap="lg">
                                <Group justify="space-between" align="flex-start" wrap="nowrap">
                                  <Box>
                                    <Text
                                      className="home-settings-panel__title"
                                      onClick={
                                        effectiveSelectedSettingsSection === 'about'
                                          ? handleAboutClientUnlockClick
                                          : undefined
                                      }
                                      style={effectiveSelectedSettingsSection === 'about' ? { cursor: 'default' } : undefined}
                                    >
                                      {currentSettingsLabel}
                                    </Text>
                                    <Text c="dimmed" size="sm" mt={4}>
                                      {effectiveSelectedSettingsSection === 'consumption'
                                        ? isChineseDesktopUiLocale(locale)
                                          ? '选择你优先消费的额度类型。未设置时只使用组织默认消费模式，不自动改用其它可用额度。'
                                          : 'Choose the quota type you prefer to consume. Without a preference, the organization default stays in effect.'
                                        : effectiveSelectedSettingsSection === 'general'
                                          ? isChineseDesktopUiLocale(locale)
                                            ? '查看当前界面语言，并调整工作区显示比例。'
                                            : 'View the current interface language and adjust workspace zoom.'
                                          : effectiveSelectedSettingsSection === 'network'
                                            ? isChineseDesktopUiLocale(locale)
                                              ? '配置代理和连接检测，确保客户端稳定访问社交平台与 KT4 服务。'
                                              : 'Configure proxy and connectivity checks for stable social-platform and KT4 access.'
                                            : effectiveSelectedSettingsSection === 'translation'
                                              ? isChineseDesktopUiLocale(locale)
                                                ? '查看当前翻译通道和发送前译文预览策略。'
                                                : 'Review translation provider and pre-send preview behavior.'
                                              : effectiveSelectedSettingsSection === 'notifications'
                                                ? isChineseDesktopUiLocale(locale)
                                                  ? '控制客户端声音提醒，业务通知仍跟随对应社交平台。'
                                                  : 'Control client sound alerts; business notifications follow each social platform.'
                                                : effectiveSelectedSettingsSection === 'shortcuts'
                                                  ? isChineseDesktopUiLocale(locale)
                                                    ? '查看常用输入、缩放和窗口操作快捷方式。'
                                                    : 'Review common input, zoom, and window shortcuts.'
                                                  : effectiveSelectedSettingsSection === 'account'
                                                    ? isChineseDesktopUiLocale(locale)
                                                      ? '查看当前登录状态，并执行退出登录等安全操作。'
                                                      : 'View current sign-in status and perform account security actions.'
                                                    : effectiveSelectedSettingsSection === 'about'
                                                      ? isChineseDesktopUiLocale(locale)
                                                        ? '查看客户端版本、系统和运行状态信息。'
                                                        : 'View client version, system, and runtime information.'
                                                      : effectiveSelectedSettingsSection === 'plugins'
                                                        ? isChineseDesktopUiLocale(locale)
                                                          ? '查看客户端当前插件解析、加载和平台运行情况。'
                                                          : 'View current client plugin resolution, loading, and platform runtime status.'
                                                      : isChineseDesktopUiLocale(locale)
                                                        ? '诊断入口，仅用于排查插件、运行时和网络请求问题。'
                                                        : 'Diagnostics for plugin, runtime, and network request investigation.'}
                                    </Text>
                                  </Box>
                                  <Group gap="xs" wrap="nowrap">
                                    {effectiveSelectedSettingsSection === 'consumption' ? (
                                      <Button
                                        size="compact-sm"
                                        variant="light"
                                        loading={quotaStatusBarRefreshState === 'refreshing'}
                                        disabled={consumptionModeActionState === 'switching'}
                                        onClick={() => void refreshQuotaStatusBar()}
                                      >
                                        {isChineseDesktopUiLocale(locale) ? '刷新额度' : 'Refresh quota'}
                                      </Button>
                                    ) : null}
                                    {effectiveSelectedSettingsSection === 'network' ? (
                                      <>
                                        <Button size="compact-sm" variant="light" onClick={() => openWorkbenchTool('proxy-management')}>
                                          {isChineseDesktopUiLocale(locale) ? '打开代理管理' : 'Open Proxy Management'}
                                        </Button>
                                        <Button
                                          size="compact-sm"
                                          variant="light"
                                          leftSection={<IconRefresh size={14} stroke={1.9} />}
                                          loading={isNetworkEgressRefreshing}
                                          onClick={() => void refreshNetworkEgressInfo()}
                                        >
                                          {isChineseDesktopUiLocale(locale) ? '刷新' : 'Refresh'}
                                        </Button>
                                      </>
                                    ) : null}
                                    {effectiveSelectedSettingsSection === 'translation' ? (
                                      <>
                                        <Button size="compact-sm" variant="light" onClick={() => void handleOpenDefaultCustomerLanguagePicker()}>
                                          {isChineseDesktopUiLocale(locale) ? '选择语言' : 'Choose language'}
                                        </Button>
                                        {defaultCustomerLanguage ? (
                                          <Button
                                            size="compact-sm"
                                            variant="subtle"
                                            color="gray"
                                            onClick={() => {
                                              void bridge?.setDefaultCustomerLanguage(null).then(applyLocalPersistenceSnapshot);
                                            }}
                                          >
                                            {isChineseDesktopUiLocale(locale) ? '清除' : 'Clear'}
                                          </Button>
                                        ) : null}
                                      </>
                                    ) : null}
                                    {isEngineeringModeEnabled ? (
                                      <Badge color="blue" variant="light">
                                        {isChineseDesktopUiLocale(locale) ? '诊断模式' : 'Diagnostic'}
                                      </Badge>
                                    ) : null}
                                  </Group>
                                </Group>

                                {effectiveSelectedSettingsSection === 'consumption' ? (
                                  <Stack gap="md">
                                    <SimpleGrid cols={3} spacing="md">
                                      <Card withBorder className="home-settings-metric-card">
                                        <Text size="xs" c="dimmed">
                                          {isChineseDesktopUiLocale(locale) ? '当前生效' : 'Effective'}
                                        </Text>
                                        <Text fw={800} mt={4}>
                                          {formatConsumptionModeLabel(consumptionModePolicy?.effectiveMode ?? effectiveConsumptionMode, locale)}
                                        </Text>
                                      </Card>
                                      <Card withBorder className="home-settings-metric-card">
                                        <Text size="xs" c="dimmed">
                                          {isChineseDesktopUiLocale(locale) ? '个人偏好' : 'Preference'}
                                        </Text>
                                        <Text fw={800} mt={4}>
                                          {consumptionModePolicy?.selectedMode
                                            ? formatConsumptionModeLabel(consumptionModePolicy.selectedMode, locale)
                                            : isChineseDesktopUiLocale(locale)
                                              ? '未设置'
                                              : 'Not set'}
                                        </Text>
                                      </Card>
                                      <Card withBorder className="home-settings-metric-card">
                                        <Text size="xs" c="dimmed">
                                          {isChineseDesktopUiLocale(locale) ? '状态栏额度' : 'Status quota'}
                                        </Text>
                                        <Text fw={800} mt={4} className="quota-amount-display quota-amount-display--settings">
                                          {quotaStatusBarDisplayValue}
                                        </Text>
                                      </Card>
                                    </SimpleGrid>

                                    <Card withBorder className="home-settings-consumption-card">
                                      <Stack gap="sm">
                                        <Group justify="space-between" align="center">
                                          <Box>
                                            <Text fw={800}>{isChineseDesktopUiLocale(locale) ? '消费模式偏好' : 'Consumption mode preference'}</Text>
                                            <Text size="sm" c="dimmed" mt={4}>
                                              {consumptionModePolicy?.editable
                                                ? isChineseDesktopUiLocale(locale)
                                                  ? '点击一种模式后，后端会按该模式解析额度；不点击则保持组织默认模式。'
                                                  : 'Click a mode to make the backend resolve quota by that mode; otherwise the organization default stays in effect.'
                                                : formatConsumptionModeLockedReason(consumptionModePolicy?.lockedReason, locale)}
                                            </Text>
                                          </Box>
                                        </Group>
                                        <Group gap={10} wrap="wrap">
                                          {(consumptionModePolicy?.availableModes ?? []).map((mode) => {
                                            const active = consumptionModePolicy?.effectiveMode === mode;
                                            const selected = consumptionModePolicy?.selectedMode === mode;
                                            const switching = pendingConsumptionMode === mode;
                                            return (
                                              <UnstyledButton
                                                key={mode}
                                                type="button"
                                                className="home-settings-consumption-option"
                                                data-active={active ? 'true' : 'false'}
                                                data-selected={selected ? 'true' : 'false'}
                                                data-loading={switching ? 'true' : 'false'}
                                                aria-busy={switching}
                                                disabled={!consumptionModePolicy?.editable || consumptionModeActionState === 'switching'}
                                                onClick={() => {
                                                  if (!selected) {
                                                    void handleSwitchConsumptionMode(mode);
                                                  }
                                                }}
                                              >
                                                <Text fw={800}>{formatConsumptionModeLabel(mode, locale)}</Text>
                                                <Text size="xs" c="dimmed">
                                                  {selected
                                                    ? isChineseDesktopUiLocale(locale)
                                                      ? '个人偏好'
                                                      : 'Preference'
                                                    : switching
                                                      ? isChineseDesktopUiLocale(locale)
                                                        ? '正在切换'
                                                        : 'Switching'
                                                    : active
                                                      ? isChineseDesktopUiLocale(locale)
                                                        ? '当前生效'
                                                        : 'Effective'
                                                      : isChineseDesktopUiLocale(locale)
                                                        ? '可选择'
                                                        : 'Available'}
                                                </Text>
                                              </UnstyledButton>
                                            );
                                          })}
                                          {!consumptionModePolicy?.availableModes?.length ? (
                                            <Text size="sm" c="dimmed">
                                              {isChineseDesktopUiLocale(locale) ? '消费模式暂不可用。' : 'Consumption modes are unavailable.'}
                                            </Text>
                                          ) : null}
                                        </Group>
                                      </Stack>
                                    </Card>
                                  </Stack>
                                ) : effectiveSelectedSettingsSection === 'general' ? (
                                  <SimpleGrid cols={2} spacing="md">
                                    <Card withBorder className="home-settings-action-card">
                                      <Text fw={800}>{isChineseDesktopUiLocale(locale) ? '界面语言' : 'Interface Language'}</Text>
                                      <Text size="sm" c="dimmed" mt={4}>
                                        {isChineseDesktopUiLocale(locale) ? '当前：简体中文' : 'Current: English'}
                                      </Text>
                                    </Card>
                                    <Card withBorder className="home-settings-action-card">
                                      <Text fw={800}>{isChineseDesktopUiLocale(locale) ? '工作区缩放' : 'Workspace Zoom'}</Text>
                                      <Text size="sm" c="dimmed" mt={4}>
                                        {Math.round(workspaceZoomFactor * 100)}%
                                      </Text>
                                      <Group gap="xs" mt="md" className="home-settings-zoom-controls">
                                        <Button size="compact-sm" variant="light" disabled={isWorkspaceZoomDisabled || workspaceZoomFactor <= MIN_WORKSPACE_ZOOM_FACTOR} onClick={() => handleWorkspaceZoomStep(-0.1)}>-</Button>
                                        <Button size="compact-sm" variant="light" disabled={isWorkspaceZoomDisabled || workspaceZoomFactor === DEFAULT_WORKSPACE_ZOOM_FACTOR} onClick={handleWorkspaceZoomReset}>
                                          {isChineseDesktopUiLocale(locale) ? '默认' : 'Reset'}
                                        </Button>
                                        <Button size="compact-sm" variant="light" disabled={isWorkspaceZoomDisabled || workspaceZoomFactor >= MAX_WORKSPACE_ZOOM_FACTOR} onClick={() => handleWorkspaceZoomStep(0.1)}>+</Button>
                                      </Group>
                                    </Card>
                                  </SimpleGrid>
                                ) : effectiveSelectedSettingsSection === 'network' ? (
                                  <SimpleGrid cols={2} spacing="md">
                                    <Card withBorder className="home-settings-action-card">
                                      <Text fw={800}>{isChineseDesktopUiLocale(locale) ? '网络出口' : 'Network Egress'}</Text>
                                      <Stack gap={6} mt={8}>
                                        {currentNetworkEgressRows.map((row) => (
                                          <Group key={row.id} justify="space-between" align="center" wrap="nowrap">
                                            <Text size="sm" c="dimmed">{row.label}</Text>
                                            <Text size="sm" fw={800}>{row.value}</Text>
                                          </Group>
                                        ))}
                                        {currentNetworkEgressError ? (
                                          <Text size="xs" c="dimmed">
                                            {isChineseDesktopUiLocale(locale) ? `检测状态：${currentNetworkEgressError}` : `Check status: ${currentNetworkEgressError}`}
                                          </Text>
                                        ) : null}
                                      </Stack>
                                    </Card>
                                    <Card withBorder className="home-settings-action-card">
                                      <Text fw={800}>{isChineseDesktopUiLocale(locale) ? '连接状态' : 'Connection Status'}</Text>
                                      <Stack gap={6} mt={6}>
                                        {connectionLatencyRows.map((row) => (
                                          <Box key={row.id}>
                                            <Group justify="space-between" align="center" wrap="nowrap">
                                              <Text size="sm" c="dimmed">{row.label}</Text>
                                              <Text size="sm" fw={800}>{row.display.text}</Text>
                                            </Group>
                                          </Box>
                                        ))}
                                      </Stack>
                                    </Card>
                                  </SimpleGrid>
                                ) : effectiveSelectedSettingsSection === 'translation' ? (
                                  <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
                                    <Card withBorder className="home-settings-action-card">
                                      <Text fw={800}>{isChineseDesktopUiLocale(locale) ? '默认翻译目标语言' : 'Default Translation Target'}</Text>
                                      <Text size="sm" c="dimmed" mt={4}>
                                        {isChineseDesktopUiLocale(locale)
                                          ? `当前：${defaultCustomerLanguageLabel}`
                                          : `Current: ${defaultCustomerLanguageLabel}`}
                                      </Text>
                                      <Tooltip
                                        label={
                                          isChineseDesktopUiLocale(locale)
                                            ? '客户未建档或未设置客户语言时，会用这里作为翻译目标；不会写入客户档案。'
                                            : 'Used as the translation target when the customer is unprofiled or has no language; it is not written to the profile.'
                                        }
                                        withArrow
                                        openDelay={120}
                                      >
                                        <Text size="xs" c="dimmed" mt={4} style={{ width: 'fit-content' }}>
                                          {isChineseDesktopUiLocale(locale) ? '客户语言未知时使用' : 'Fallback for unknown customer language'}
                                        </Text>
                                      </Tooltip>
                                    </Card>
                                    <Card withBorder className="home-settings-action-card">
                                      <Text fw={800}>{isChineseDesktopUiLocale(locale) ? '发送前预览' : 'Pre-send Preview'}</Text>
                                      <Text size="sm" c="dimmed" mt={4}>
                                        {isChineseDesktopUiLocale(locale)
                                          ? '发送按钮只使用已生成的译文预览；译文未就绪时会阻止发送。'
                                          : 'Send uses the ready preview only; sending is blocked until the translation is ready.'}
                                      </Text>
                                    </Card>
                                  </SimpleGrid>
                                ) : effectiveSelectedSettingsSection === 'notifications' ? (
                                  <Card withBorder className="home-settings-action-card">
                                    <Group justify="space-between" align="center">
                                      <Box>
                                        <Text fw={800}>{isChineseDesktopUiLocale(locale) ? '声音提醒' : 'Sound Alerts'}</Text>
                                        <Text size="sm" c="dimmed" mt={4}>
                                          {isMuted
                                            ? isChineseDesktopUiLocale(locale)
                                              ? '当前已静音。'
                                              : 'Muted currently.'
                                            : isChineseDesktopUiLocale(locale)
                                              ? '当前允许客户端声音提醒。'
                                              : 'Client sound alerts are enabled.'}
                                        </Text>
                                      </Box>
                                      <Switch
                                        className="home-settings-theme-switch"
                                        checked={!isMuted}
                                        onChange={(event) => setIsMuted(!event.currentTarget.checked)}
                                      />
                                    </Group>
                                  </Card>
                                ) : effectiveSelectedSettingsSection === 'shortcuts' ? (
                                  <SimpleGrid cols={2} spacing="md">
                                    <Card withBorder className="home-settings-action-card">
                                      <Text fw={800}>{isChineseDesktopUiLocale(locale) ? '输入操作' : 'Input'}</Text>
                                      <Text size="sm" c="dimmed" mt={8}>Enter：{isChineseDesktopUiLocale(locale) ? '发送消息' : 'Send message'}</Text>
                                      <Text size="sm" c="dimmed">Shift + Enter：{isChineseDesktopUiLocale(locale) ? '换行' : 'New line'}</Text>
                                    </Card>
                                    <Card withBorder className="home-settings-action-card">
                                      <Text fw={800}>{isChineseDesktopUiLocale(locale) ? '工作区缩放' : 'Workspace Zoom'}</Text>
                                      <Text size="sm" c="dimmed" mt={8}>⌘ / Ctrl + +：{isChineseDesktopUiLocale(locale) ? '放大' : 'Zoom in'}</Text>
                                      <Text size="sm" c="dimmed">⌘ / Ctrl + -：{isChineseDesktopUiLocale(locale) ? '缩小' : 'Zoom out'}</Text>
                                    </Card>
                                  </SimpleGrid>
                                ) : effectiveSelectedSettingsSection === 'account' ? (
                                  <SimpleGrid cols={2} spacing="md">
                                    <Card withBorder className="home-settings-action-card">
                                      <Text fw={800}>{isChineseDesktopUiLocale(locale) ? '当前账号' : 'Current Account'}</Text>
                                      <Text size="sm" c="dimmed" mt={4}>
                                        {isChineseDesktopUiLocale(locale) ? `用户名：${currentAccountUsername}` : `Username: ${currentAccountUsername}`}
                                      </Text>
                                      <Text size="sm" c="dimmed">
                                        {isChineseDesktopUiLocale(locale) ? `登录状态：${currentAccountStatusLabel}` : `Status: ${currentAccountStatusLabel}`}
                                      </Text>
                                      <Text size="sm" c="dimmed">
                                        {isChineseDesktopUiLocale(locale)
                                          ? `最后登录时间：${currentAccountLastLoginText}`
                                          : `Last sign-in: ${currentAccountLastLoginText}`}
                                      </Text>
                                    </Card>
                                    <Card withBorder className="home-settings-action-card home-settings-account-security-card">
                                      <Group justify="space-between" align="flex-start" gap="md">
                                        <Box>
                                          <Text fw={800}>{isChineseDesktopUiLocale(locale) ? '登录密码' : 'Login Password'}</Text>
                                          <Text size="sm" c="dimmed" mt={4}>
                                            {isChineseDesktopUiLocale(locale)
                                              ? '定期更新密码，保护当前客户端账号。'
                                              : 'Update your password regularly to protect this account.'}
                                          </Text>
                                        </Box>
                                        <Button size="compact-sm" variant="light" onClick={() => setIsChangePasswordOpen(true)}>
                                          {isChineseDesktopUiLocale(locale) ? '修改密码' : 'Change password'}
                                        </Button>
                                      </Group>
                                      <Divider my="md" />
                                      <Group justify="space-between" align="center" gap="md">
                                        <Box>
                                          <Text fw={800}>{isChineseDesktopUiLocale(locale) ? '退出登录' : 'Sign out'}</Text>
                                          <Text size="sm" c="dimmed" mt={4}>
                                            {isChineseDesktopUiLocale(locale)
                                              ? '退出前会二次确认，不会清除本机偏好设置。'
                                              : 'Requires confirmation and keeps local preferences.'}
                                          </Text>
                                        </Box>
                                        <Button
                                          size="compact-sm"
                                          className="home-settings-logout-button"
                                          variant="light"
                                          onClick={() => setIsLogoutConfirmOpen(true)}
                                        >
                                          {workspaceCopy.logout}
                                        </Button>
                                      </Group>
                                    </Card>
                                  </SimpleGrid>
                                ) : effectiveSelectedSettingsSection === 'about' ? (
                                  <Card withBorder className="home-settings-action-card">
                                    <Stack gap="sm">
                                      <Text fw={800}>{isChineseDesktopUiLocale(locale) ? '客户端信息' : 'Client Info'}</Text>
                                      <Text size="sm" c="dimmed" mt={4}>
                                        {isChineseDesktopUiLocale(locale) ? `运行模式：${summary?.options.runtimeMode ?? '-'}` : `Runtime mode: ${summary?.options.runtimeMode ?? '-'}`}
                                      </Text>
                                      <Text size="sm" c="dimmed">
                                        {isChineseDesktopUiLocale(locale) ? `设备 ID：${summary?.identity.deviceId ?? '-'}` : `Device ID: ${summary?.identity.deviceId ?? '-'}`}
                                      </Text>
                                      <Text size="sm" c="dimmed">
                                        {isChineseDesktopUiLocale(locale)
                                          ? `系统：${formatPlatformLabel(diagnostics?.system, locale)}`
                                          : `System: ${formatPlatformLabel(diagnostics?.system, locale)}`}
                                      </Text>
                                      <Text size="sm" c="dimmed">
                                        {isChineseDesktopUiLocale(locale)
                                          ? `CPU：${formatCpuLabel(diagnostics?.system, locale)}`
                                          : `CPU: ${formatCpuLabel(diagnostics?.system, locale)}`}
                                      </Text>
                                      <Text size="sm" c="dimmed">
                                        {isChineseDesktopUiLocale(locale)
                                          ? `内存：${formatMemorySummary(diagnostics?.system, locale)}`
                                          : `Memory: ${formatMemorySummary(diagnostics?.system, locale)}`}
                                      </Text>
                                      <Text size="sm" c="dimmed">
                                        {isChineseDesktopUiLocale(locale)
                                          ? `网络类型：${formatNetworkSummary(diagnostics?.system, locale)}`
                                          : `Network: ${formatNetworkSummary(diagnostics?.system, locale)}`}
                                      </Text>
                                      <Text size="sm" c="dimmed">
                                        {isChineseDesktopUiLocale(locale)
                                          ? `磁盘可用空间：${formatDiskSummary(diagnostics?.system, locale)}`
                                          : `Disk free: ${formatDiskSummary(diagnostics?.system, locale)}`}
                                      </Text>
                                      <Text size="sm" c="dimmed">
                                        {isChineseDesktopUiLocale(locale)
                                          ? `客户端进程内存：${formatProcessMemorySummary(diagnostics?.system, locale)}`
                                          : `Client process memory: ${formatProcessMemorySummary(diagnostics?.system, locale)}`}
                                      </Text>
                                      <Divider />
                                      <Group justify="space-between" align="center" wrap="nowrap">
                                        <Box>
                                          <Group gap={8} align="center">
                                            <Text fw={800}>{isChineseDesktopUiLocale(locale) ? '版本信息' : 'Version'}</Text>
                                            {appUpdateState?.status === 'available' || appUpdateState?.status === 'ready_to_install' ? (
                                              <Badge size="sm" color="green" variant="light">
                                                {isChineseDesktopUiLocale(locale) ? '有新版本' : 'New'}
                                              </Badge>
                                            ) : null}
                                          </Group>
                                          <Text size="sm" c="dimmed" mt={4}>
                                            {isChineseDesktopUiLocale(locale) ? `版本：${diagnostics?.appVersion ?? bridge.version}` : `Version: ${diagnostics?.appVersion ?? bridge.version}`}
                                          </Text>
                                        </Box>
                                        <Button
                                          size="compact-sm"
                                          variant="light"
                                          leftSection={<IconDownload size={14} stroke={1.9} />}
                                          loading={appUpdateCheckState === 'checking' || appUpdateState?.status === 'checking'}
                                          onClick={() => void handleManualAppUpdateCheck()}
                                        >
                                          {isChineseDesktopUiLocale(locale) ? '检查更新' : 'Check update'}
                                        </Button>
                                      </Group>
                                    </Stack>
                                  </Card>
                                ) : effectiveSelectedSettingsSection === 'plugins' && isEngineeringModeEnabled ? (
                                  <Stack gap="sm">
                                    <Group gap="xs" className="plugin-list-compact-summary">
                                      <Badge size="sm" variant="light">{isChineseDesktopUiLocale(locale) ? '生效' : 'Effective'} {pluginResolution?.effective.plugins.length ?? 0}</Badge>
                                      <Badge size="sm" variant="light" color="green">{isChineseDesktopUiLocale(locale) ? '已加载' : 'Loaded'} {summary?.plugins.length ?? 0}</Badge>
                                      <Badge size="sm" variant="light" color={(pluginExecution?.issueCount ?? 0) > 0 ? 'orange' : 'gray'}>
                                        {isChineseDesktopUiLocale(locale) ? '问题' : 'Issues'} {pluginExecution?.issueCount ?? 0}
                                      </Badge>
                                    </Group>
                                    <Card withBorder p="sm" className="plugin-debug-card plugin-list-compact-card">
                                      <Stack gap="sm">
                                        <Group justify="space-between" align="center">
                                          <Box>
                                            <Text fw={800}>{isChineseDesktopUiLocale(locale) ? '插件列表' : 'Plugin List'}</Text>
                                            <Text size="xs" c="dimmed" mt={2}>
                                              {isChineseDesktopUiLocale(locale)
                                                ? '当前解析生效与客户端加载状态。'
                                                : 'Effective and loaded client plugins.'}
                                            </Text>
                                          </Box>
                                          <Group gap="xs">
                                            <Button size="compact-sm" variant="light" onClick={() => void refreshPluginResolutionSnapshot()}>
                                              {isChineseDesktopUiLocale(locale) ? '刷新' : 'Refresh'}
                                            </Button>
                                            <Button
                                              size="compact-sm"
                                              variant="subtle"
                                              color="gray"
                                              onClick={() => {
                                                setEngineeringModePreference(false);
                                                setSelectedSettingsSection('about');
                                              }}
                                            >
                                              {isChineseDesktopUiLocale(locale) ? '关闭诊断模式' : 'Disable'}
                                            </Button>
                                          </Group>
                                        </Group>
                                        <Stack gap={4} className="plugin-list-compact-rows">
                                          {pluginListRows.map((plugin) => (
                                            <Group key={`plugin-list:${plugin.key}`} justify="space-between" className="plugin-debug-card__plugin-row plugin-list-compact-row">
                                              <Box>
                                                <Text size="xs" fw={800}>{plugin.pluginId} · {plugin.platform}</Text>
                                                <Text size="xs" c="dimmed">
                                                  {plugin.version} · {plugin.source}
                                                  {plugin.activationPolicy ? ` · ${plugin.activationPolicy}` : ''}
                                                  {plugin.targetPlatforms.length
                                                    ? ` · ${isChineseDesktopUiLocale(locale) ? '应用于' : 'Used by'}: ${plugin.targetPlatforms.join(', ')}`
                                                    : ''}
                                                </Text>
                                                {plugin.targetViewIds.length ? (
                                                  <Text size="xs" c="dimmed">{plugin.targetViewIds.join(' · ')}</Text>
                                                ) : null}
                                              </Box>
                                              <Group gap={4}>
                                                {plugin.effective ? (
                                                  <Badge size="xs" variant="light">{isChineseDesktopUiLocale(locale) ? '生效' : 'Effective'}</Badge>
                                                ) : null}
                                                {plugin.loaded ? (
                                                  <Badge size="xs" color="green" variant="light">{isChineseDesktopUiLocale(locale) ? '已加载' : 'Loaded'}</Badge>
                                                ) : null}
                                              </Group>
                                            </Group>
                                          ))}
                                          {!pluginListRows.length ? (
                                            <Text size="sm" c="dimmed">
                                              {isChineseDesktopUiLocale(locale) ? '当前没有插件运行记录。' : 'No plugin runtime records currently.'}
                                            </Text>
                                          ) : null}
                                        </Stack>
                                      </Stack>
                                    </Card>
                                  </Stack>
                                ) : (
                                  <Card withBorder className="home-settings-action-card">
                                    <Text fw={800}>{isChineseDesktopUiLocale(locale) ? '诊断调试' : 'Diagnostics'}</Text>
                                    <Text size="sm" c="dimmed" mt={4}>
                                      {isChineseDesktopUiLocale(locale)
                                        ? '诊断工具仍保留在原调试面板中。'
                                        : 'Diagnostics remain in the original debug panel.'}
                                    </Text>
                                  </Card>
                                )}
                              </Stack>
                            </Paper>
                          </Box>
                        </Box>
                      ) : selectedWorkbenchTool ? (
                        <Box className="workbench-placeholder-shell">
                          <Paper withBorder p="lg">
                            <Title order={3}>
                              {selectedWorkbenchCard?.label ?? workspaceCopy.tools[selectedWorkbenchTool]}
                            </Title>
                            <Text c="dimmed" mt="xs">
                              {selectedWorkbenchTool === 'automation'
                                ? isChineseDesktopUiLocale(locale)
                                  ? '自动化工作台会在后续把标签表单和动作编排连起来，这一版先预留入口。'
                                  : 'Automation will later connect tag forms with action orchestration. This slice keeps the entry reserved.'
                                : selectedWorkbenchTool === 'lead-gen'
                                  ? isChineseDesktopUiLocale(locale)
                                    ? '接粉获客工作台仍保留为独立工具，后续再决定如何消费客户标签。'
                                    : 'Lead-gen remains a separate tool. Its tag-form integration will be decided later.'
                                  : isChineseDesktopUiLocale(locale)
                                    ? '设置仍然有独立工作区，这里先作为统一工具入口保留。'
                                    : 'Settings still has its own workspace. This entry stays as a unified tool access point for now.'}
                            </Text>
                          </Paper>
                        </Box>
                      ) : (
                      <>
                        <Box className="home-dashboard">
                          <Box className="home-dashboard__main">
                            <Box className="home-scene-hero-card">
                              <Box className="home-scene-hero-card__copy">
                                <Group gap="md" wrap="nowrap" align="center" className="home-scene-hero-card__headline">
                                  <Box className="home-scene-hero-card__headline-icon" aria-hidden="true">
                                    <img src={homeHeroIcon} alt="" />
                                  </Box>
                                  <Text className="home-scene-hero-card__title">{homeSceneTitle}</Text>
                                </Group>
                                <Box className="home-scene-hero-card__metrics">
                                  <Box className="home-scene-hero-card__metric home-scene-hero-card__metric--primary">
                                    <Text className="home-scene-hero-card__metric-label">{entitlementPrimaryLabel}</Text>
                                    <Text className="home-scene-hero-card__metric-value home-scene-hero-card__metric-value--quota">
                                      {quotaStatusBarDisplayValue}
                                    </Text>
                                  </Box>
                                  {homeHeaderMetrics.map((metric) => (
                                    <Box key={metric.id} className="home-scene-hero-card__metric">
                                      <Text className="home-scene-hero-card__metric-label">{metric.label}</Text>
                                      <Text className="home-scene-hero-card__metric-value">{metric.value}</Text>
                                    </Box>
                                  ))}
                                </Box>
                              </Box>
                              <Box className="home-scene-hero-card__brand" aria-hidden="true">
                                {effectiveSquareLogoUrl || effectiveHorizontalLogoUrl ? (
                                  <img src={effectiveSquareLogoUrl || effectiveHorizontalLogoUrl} alt="" />
                                ) : (
                                  <span className="home-scene-hero-card__brand-text">{effectiveTextLogo}</span>
                                )}
                              </Box>
                            </Box>

                            <Box
                              className="home-announcement-card"
                              role="button"
                              tabIndex={0}
                              onClick={() => {
                                if (homeAnnouncementItem) {
                                  openAnnouncementContentModal(homeAnnouncementItem, 'home_card');
                                } else {
                                  void bridge?.openAnnouncementsList({ locale, theme: colorMode });
                                }
                              }}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter' || event.key === ' ') {
                                  event.preventDefault();
                                  if (homeAnnouncementItem) {
                                    openAnnouncementContentModal(homeAnnouncementItem, 'home_card');
                                  } else {
                                    void bridge?.openAnnouncementsList({ locale, theme: colorMode });
                                  }
                                }
                              }}
                            >
                              <Text className="home-announcement-card__label">{isChineseDesktopUiLocale(locale) ? '公告：' : 'Notice:'}</Text>
                              <Text className="home-announcement-card__content" title={homeAnnouncementDisplayText}>
                                {homeAnnouncementDisplayText}
                              </Text>
                              <Box className="home-announcement-card__icon" aria-hidden="true">
                                <img src={homeAnnouncementIcon} alt="" />
                              </Box>
                            </Box>

                            <Box className="home-scene-section">
                              <Group justify="space-between" align="flex-end" wrap="nowrap" className="home-scene-section__header">
                                <Text className="home-scene-section__title">{workspaceCopy.platformLabel}</Text>
                                {isLocalPersistenceRestoring ? (
                                  <Text className="home-scene-section__hint">{homeSceneRestoreHint}</Text>
                                ) : null}
                              </Group>
                              <Box className="home-platform-matrix">
                                {homePlatformColumns.map((column, columnIndex) => (
                                  <Box
                                    key={column.map((platform) => platform.id).join(':')}
                                    className="home-platform-matrix__column"
                                    data-first-column={columnIndex === 0 ? 'true' : 'false'}
                                  >
                                    {column.map((platform, itemIndex) => {
                                      const badgeCount = platform.count;
                                      return (
                                        <Box
                                          key={platform.id}
                                          role="button"
                                          tabIndex={0}
                                          className="home-platform-matrix__item"
                                          data-row={itemIndex === 0 ? 'top' : 'bottom'}
                                          onClick={() => {
                                            openPlatformWorkspace(platform.id);
                                          }}
                                          onKeyDown={(event) => {
                                            if (event.key === 'Enter' || event.key === ' ') {
                                              event.preventDefault();
                                              openPlatformWorkspace(platform.id);
                                            }
                                          }}
                                        >
                                          <div className="home-platform-matrix__header">
                                            <Text className="home-platform-matrix__label">{platform.label}</Text>
                                            {badgeCount > 0 ? <Text className="home-platform-matrix__badge">{badgeCount}</Text> : null}
                                          </div>
                                          <div className="home-platform-matrix__stage">
                                            <div className="home-platform-matrix__primary">
                                              <Box
                                                className="home-platform-matrix__icon"
                                                data-brand-kind={platform.brandAssetFit ? 'figma' : platform.brandAsset ? 'asset' : 'fallback'}
                                              >
                                                <PlatformGlyph
                                                  label={platform.label}
                                                  asset={platform.brandAsset}
                                                  assetFit={platform.brandAssetFit}
                                                  Icon={platform.icon}
                                                  size={PLATFORM_ICON_DESIGN_SIZE}
                                                  active={platform.count > 0}
                                                  accentColor={platform.brandColor ?? navAccentColor}
                                                  scale={1}
                                                />
                                              </Box>
                                            </div>
                                            <div className="home-platform-matrix__actions">
                                              <button
                                                className="home-platform-matrix__action home-platform-matrix__action--home"
                                                type="button"
                                                aria-label={
                                                  isChineseDesktopUiLocale(locale)
                                                    ? `打开 ${platform.label} 平台主页`
                                                    : `Open ${platform.label} platform home`
                                                }
                                                onClick={(event) => {
                                                  event.preventDefault();
                                                  event.stopPropagation();
                                                  openPlatformWorkspace(platform.id);
                                                }}
                                              >
                                                <span
                                                  className="home-platform-matrix__action-shell"
                                                  data-brand-kind={platform.brandAssetFit ? 'figma' : platform.brandAsset ? 'asset' : 'fallback'}
                                                >
                                                  <PlatformGlyph
                                                    label={platform.label}
                                                    asset={platform.brandAsset}
                                                    assetFit={platform.brandAssetFit}
                                                    Icon={platform.icon}
                                                    size={PLATFORM_ICON_DESIGN_SIZE}
                                                    active={platform.count > 0}
                                                    accentColor={platform.brandColor ?? navAccentColor}
                                                    scale={1}
                                                  />
                                                </span>
                                                <span className="home-platform-matrix__action-label">
                                                  {isChineseDesktopUiLocale(locale) ? '平台主页' : 'Platform'}
                                                </span>
                                              </button>
                                              <button
                                                className="home-platform-matrix__action home-platform-matrix__action--add"
                                                type="button"
                                                aria-label={isChineseDesktopUiLocale(locale) ? `新增 ${platform.label} 端口` : `Add ${platform.label} port`}
                                                onClick={(event) => {
                                                  event.preventDefault();
                                                  event.stopPropagation();
                                                  openCreatePlatformPortDialog(platform.id);
                                                }}
                                              >
                                                <span className="home-platform-matrix__action-shell home-platform-matrix__action-shell--add">
                                                  <IconPlus size={26} stroke={2.1} />
                                                </span>
                                                <span className="home-platform-matrix__action-label">
                                                  {isChineseDesktopUiLocale(locale) ? '新增端口' : 'Add port'}
                                                </span>
                                              </button>
                                            </div>
                                          </div>
                                        </Box>
                                      );
                                    })}
                                  </Box>
                                ))}
                              </Box>
                            </Box>
                          </Box>

                          <Box className="home-dashboard__overview">
                            {homeOverviewCard}
                          </Box>
                        </Box>
                      </>
                          )}
                        </Box>
                      </Box>
                    ) : null}

                    {selectedSection === 'user' ? (
                      <>
                        <Paper withBorder p="lg">
                          <MobileSectionTitle
                            className="mobile-section-title--page"
                            icon={<IconUserCircle size={18} stroke={1.55} />}
                            title={isChineseDesktopUiLocale(locale) ? '用户工作区' : 'User Workspace'}
                          />
                          <Text c="dimmed" mt="sm">
                            {isChineseDesktopUiLocale(locale)
                              ? '用户信息不再通过弹出菜单承载，而是进入独立工作区，通过二级菜单查看基本信息、作业信息和会话信息。'
                              : 'User information now lives in a dedicated workspace instead of a popup menu.'}
                          </Text>
                        </Paper>
                        <Paper withBorder p="lg" style={{ flex: 1 }}>
                          <Text fw={700}>{currentUserLabel}</Text>
                          <Stack gap="sm" mt="sm">
                            <Group justify="space-between">
                              <Text c="dimmed">{isChineseDesktopUiLocale(locale) ? '用户名' : 'Username'}</Text>
                              <Text>{auth?.username ?? summary?.auth?.username ?? '-'}</Text>
                            </Group>
                            <Group justify="space-between">
                              <Text c="dimmed">{isChineseDesktopUiLocale(locale) ? '运行模式' : 'Runtime Mode'}</Text>
                              <Text>{summary?.options.runtimeMode === 'private' ? workspaceCopy.privateMode : workspaceCopy.officialMode}</Text>
                            </Group>
                            <Group justify="space-between">
                              <Text c="dimmed">{isChineseDesktopUiLocale(locale) ? '设备 ID' : 'Device ID'}</Text>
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
                            title={isChineseDesktopUiLocale(locale) ? '偏好设置' : 'Preferences'}
                          />
                          <Text c="dimmed" mt="sm">
                            {isChineseDesktopUiLocale(locale)
                              ? '管理客户端体验、网络、通知和账号安全。'
                              : 'Manage client experience, network, notifications, and account security.'}
                          </Text>
                        </Paper>
                        <Paper withBorder p="lg" style={{ flex: 1 }}>
                          <Stack gap="lg">
                            <Box>
                              <Group justify="space-between" align="flex-start">
                                <Box>
                                  <Text
                                    fw={700}
                                    onClick={
                                      effectiveSelectedSettingsSection === 'about'
                                        ? handleAboutClientUnlockClick
                                        : undefined
                                    }
                                    style={effectiveSelectedSettingsSection === 'about' ? { cursor: 'default' } : undefined}
                                  >
                                    {currentSettingsLabel}
                                  </Text>
                                  <Text c="dimmed" mt="sm">
                                    {effectiveSelectedSettingsSection === 'consumption'
                                      ? isChineseDesktopUiLocale(locale)
                                        ? '选择你优先消费的额度类型。未设置时只使用组织默认消费模式，不自动改用其它可用额度。'
                                        : 'Choose the quota type you prefer to consume. Without a preference, the organization default stays in effect.'
                                      : effectiveSelectedSettingsSection === 'general'
                                      ? isChineseDesktopUiLocale(locale)
                                        ? '查看当前界面语言，并调整工作区显示比例。'
                                        : 'View the current interface language and adjust workspace zoom.'
                                      : effectiveSelectedSettingsSection === 'network'
                                        ? isChineseDesktopUiLocale(locale)
                                          ? '配置代理和连接检测，确保客户端稳定访问社交平台与 KT4 服务。'
                                          : 'Configure proxy and connectivity checks for stable social-platform and KT4 access.'
                                        : effectiveSelectedSettingsSection === 'translation'
                                          ? isChineseDesktopUiLocale(locale)
                                            ? '设置默认翻译目标语言和发送前译文预览策略。'
                                            : 'Configure default translation target and pre-send preview behavior.'
                                          : effectiveSelectedSettingsSection === 'notifications'
                                            ? isChineseDesktopUiLocale(locale)
                                              ? '控制客户端声音提醒，业务通知仍跟随对应社交平台。'
                                              : 'Control client sound alerts; business notifications follow each social platform.'
                                            : effectiveSelectedSettingsSection === 'shortcuts'
                                              ? isChineseDesktopUiLocale(locale)
                                                ? '查看常用输入、缩放和窗口操作快捷方式。'
                                                : 'Review common input, zoom, and window shortcuts.'
                                              : effectiveSelectedSettingsSection === 'account'
                                                ? isChineseDesktopUiLocale(locale)
                                                  ? '查看当前登录状态，并执行退出登录等安全操作。'
                                                  : 'View current sign-in status and perform account security actions.'
                                                : effectiveSelectedSettingsSection === 'about'
                                                  ? isChineseDesktopUiLocale(locale)
                                                    ? '查看客户端版本、系统和运行状态信息。'
                                                    : 'View client version, system, and runtime information.'
                                                  : effectiveSelectedSettingsSection === 'plugins'
                                                    ? isChineseDesktopUiLocale(locale)
                                                      ? '查看客户端当前插件解析、加载和平台运行情况。'
                                                      : 'View current client plugin resolution, loading, and platform runtime status.'
                                                  : isChineseDesktopUiLocale(locale)
                                                    ? '诊断入口，仅用于排查插件、运行时和网络请求问题。'
                                                    : 'Diagnostics for plugin, runtime, and network request investigation.'}
                                  </Text>
                                </Box>
                                <Group gap="xs" wrap="nowrap">
                                  {effectiveSelectedSettingsSection === 'consumption' ? (
                                    <Button
                                      size="xs"
                                      variant="light"
                                      loading={quotaStatusBarRefreshState === 'refreshing'}
                                      disabled={consumptionModeActionState === 'switching'}
                                      onClick={() => void refreshQuotaStatusBar()}
                                    >
                                      {isChineseDesktopUiLocale(locale) ? '刷新额度' : 'Refresh quota'}
                                    </Button>
                                  ) : null}
                                  {effectiveSelectedSettingsSection === 'network' ? (
                                    <>
                                      <Button size="xs" variant="light" onClick={() => openWorkbenchTool('proxy-management')}>
                                        {isChineseDesktopUiLocale(locale) ? '打开代理管理' : 'Open Proxy Management'}
                                      </Button>
                                      <Button
                                        size="xs"
                                        variant="light"
                                        leftSection={<IconRefresh size={13} stroke={1.9} />}
                                        loading={isNetworkEgressRefreshing}
                                        onClick={() => void refreshNetworkEgressInfo()}
                                      >
                                        {isChineseDesktopUiLocale(locale) ? '刷新' : 'Refresh'}
                                      </Button>
                                    </>
                                  ) : null}
                                  {effectiveSelectedSettingsSection === 'translation' ? (
                                    <>
                                      <Button size="xs" variant="light" onClick={() => void handleOpenDefaultCustomerLanguagePicker()}>
                                        {isChineseDesktopUiLocale(locale) ? '选择语言' : 'Choose Language'}
                                      </Button>
                                      {defaultCustomerLanguage ? (
                                        <Button
                                          size="xs"
                                          variant="subtle"
                                          color="gray"
                                          onClick={() => {
                                            void bridge?.setDefaultCustomerLanguage(null).then(applyLocalPersistenceSnapshot);
                                          }}
                                        >
                                          {isChineseDesktopUiLocale(locale) ? '清除' : 'Clear'}
                                        </Button>
                                      ) : null}
                                    </>
                                  ) : null}
                                  {isEngineeringModeEnabled ? (
                                    <Badge color="blue" variant="light">
                                      {isChineseDesktopUiLocale(locale) ? '诊断模式' : 'Diagnostic'}
                                    </Badge>
                                  ) : null}
                                </Group>
                              </Group>
                            </Box>
                            {effectiveSelectedSettingsSection === 'consumption' ? (
                              <Stack gap="md">
                                <SimpleGrid cols={3} spacing="md">
                                  <Card withBorder>
                                    <Stack gap={4}>
                                      <Text size="xs" c="dimmed">
                                        {isChineseDesktopUiLocale(locale) ? '当前生效' : 'Effective'}
                                      </Text>
                                      <Text fw={800}>
                                        {formatConsumptionModeLabel(consumptionModePolicy?.effectiveMode ?? effectiveConsumptionMode, locale)}
                                      </Text>
                                    </Stack>
                                  </Card>
                                  <Card withBorder>
                                    <Stack gap={4}>
                                      <Text size="xs" c="dimmed">
                                        {isChineseDesktopUiLocale(locale) ? '个人偏好' : 'Preference'}
                                      </Text>
                                      <Text fw={800}>
                                        {consumptionModePolicy?.selectedMode
                                          ? formatConsumptionModeLabel(consumptionModePolicy.selectedMode, locale)
                                          : isChineseDesktopUiLocale(locale)
                                            ? '未设置'
                                            : 'Not set'}
                                      </Text>
                                    </Stack>
                                  </Card>
                                  <Card withBorder>
                                    <Stack gap={4}>
                                      <Text size="xs" c="dimmed">
                                        {isChineseDesktopUiLocale(locale) ? '状态栏额度' : 'Status quota'}
                                      </Text>
                                      <Text fw={800} className="quota-amount-display quota-amount-display--settings">
                                        {quotaStatusBarDisplayValue}
                                      </Text>
                                    </Stack>
                                  </Card>
                                </SimpleGrid>
                                <Card withBorder className="home-settings-consumption-card">
                                  <Stack gap="sm">
                                    <Group justify="space-between" align="center">
                                      <Box>
                                        <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '消费模式偏好' : 'Consumption mode preference'}</Text>
                                        <Text size="sm" c="dimmed" mt={4}>
                                          {consumptionModePolicy?.editable
                                            ? isChineseDesktopUiLocale(locale)
                                              ? '点击一种模式后，后端会按该模式解析额度；不点击则保持组织默认模式。'
                                              : 'Click a mode to make the backend resolve quota by that mode; otherwise the organization default stays in effect.'
                                            : formatConsumptionModeLockedReason(consumptionModePolicy?.lockedReason, locale)}
                                        </Text>
                                      </Box>
                                    </Group>
                                    <Group gap="xs" wrap="wrap">
                                      {(consumptionModePolicy?.availableModes ?? []).map((mode) => {
                                        const active = consumptionModePolicy?.effectiveMode === mode;
                                        const selected = consumptionModePolicy?.selectedMode === mode;
                                        const switching = pendingConsumptionMode === mode;
                                        return (
                                          <Button
                                            key={mode}
                                            size="xs"
                                            variant={active ? 'filled' : 'light'}
                                            loading={switching}
                                            disabled={!consumptionModePolicy?.editable || consumptionModeActionState === 'switching'}
                                            onClick={() => {
                                              if (!selected) {
                                                void handleSwitchConsumptionMode(mode);
                                              }
                                            }}
                                          >
                                            {formatConsumptionModeLabel(mode, locale)}
                                            {selected ? (isChineseDesktopUiLocale(locale) ? ' · 偏好' : ' · Preference') : ''}
                                          </Button>
                                        );
                                      })}
                                      {!consumptionModePolicy?.availableModes?.length ? (
                                        <Text size="sm" c="dimmed">
                                          {isChineseDesktopUiLocale(locale) ? '消费模式暂不可用。' : 'Consumption modes are unavailable.'}
                                        </Text>
                                      ) : null}
                                    </Group>
                                  </Stack>
                                </Card>
                              </Stack>
                            ) : null}
                            {effectiveSelectedSettingsSection === 'general' ? (
                              <SimpleGrid cols={2} spacing="md">
                                <Card withBorder>
                                  <Stack gap="xs">
                                    <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '界面语言' : 'Interface Language'}</Text>
                                    <Text size="sm" c="dimmed">
                                      {isChineseDesktopUiLocale(locale) ? '当前：简体中文' : 'Current: English'}
                                    </Text>
                                  </Stack>
                                </Card>
                                <Card withBorder>
                                  <Stack gap="xs">
                                    <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '工作区缩放' : 'Workspace Zoom'}</Text>
                                    <Text size="sm" c="dimmed">
                                      {isChineseDesktopUiLocale(locale)
                                        ? `当前显示比例：${Math.round(workspaceZoomFactor * 100)}%`
                                        : `Current scale: ${Math.round(workspaceZoomFactor * 100)}%`}
                                    </Text>
                                    <Group gap="xs" className="home-settings-zoom-controls">
                                      <Button size="xs" variant="light" disabled={isWorkspaceZoomDisabled || workspaceZoomFactor <= MIN_WORKSPACE_ZOOM_FACTOR} onClick={() => handleWorkspaceZoomStep(-0.1)}>
                                        -
                                      </Button>
                                      <Button size="xs" variant="light" disabled={isWorkspaceZoomDisabled || workspaceZoomFactor === DEFAULT_WORKSPACE_ZOOM_FACTOR} onClick={handleWorkspaceZoomReset}>
                                        {isChineseDesktopUiLocale(locale) ? '恢复默认' : 'Reset'}
                                      </Button>
                                      <Button size="xs" variant="light" disabled={isWorkspaceZoomDisabled || workspaceZoomFactor >= MAX_WORKSPACE_ZOOM_FACTOR} onClick={() => handleWorkspaceZoomStep(0.1)}>
                                        +
                                      </Button>
                                    </Group>
                                  </Stack>
                                </Card>
                              </SimpleGrid>
                            ) : null}
                            {effectiveSelectedSettingsSection === 'network' ? (
                              <SimpleGrid cols={2} spacing="md">
                                <Card withBorder>
                                  <Stack gap="xs">
                                    <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '网络出口' : 'Network Egress'}</Text>
                                    <Stack gap={6}>
                                      {currentNetworkEgressRows.map((row) => (
                                        <Group key={row.id} justify="space-between" align="center" wrap="nowrap">
                                          <Text size="sm" c="dimmed">{row.label}</Text>
                                          <Text size="sm" fw={700}>{row.value}</Text>
                                        </Group>
                                      ))}
                                      {currentNetworkEgressError ? (
                                        <Text size="xs" c="dimmed">
                                          {isChineseDesktopUiLocale(locale) ? `检测状态：${currentNetworkEgressError}` : `Check status: ${currentNetworkEgressError}`}
                                        </Text>
                                      ) : null}
                                    </Stack>
                                  </Stack>
                                </Card>
                                <Card withBorder>
                                  <Stack gap="xs">
                                    <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '连接状态' : 'Connection Status'}</Text>
                                    <Stack gap={6}>
                                      {connectionLatencyRows.map((row) => (
                                        <Box key={row.id}>
                                          <Group justify="space-between" align="center" wrap="nowrap">
                                            <Text size="sm" c="dimmed">{row.label}</Text>
                                            <Text size="sm" fw={700}>{row.display.text}</Text>
                                          </Group>
                                        </Box>
                                      ))}
                                    </Stack>
                                    {isEngineeringModeEnabled ? (
                                      <Button
                                        size="xs"
                                        variant="light"
                                        onClick={() => {
                                          void bridge.openNetworkLogWindow({ locale }).catch(() => {
                                            setIsNetworkLogOpen(true);
                                          });
                                        }}
                                      >
                                        {isChineseDesktopUiLocale(locale) ? '查看网络请求日志' : 'Open Network Logs'}
                                      </Button>
                                    ) : null}
                                  </Stack>
                                </Card>
                              </SimpleGrid>
                            ) : null}
                            {effectiveSelectedSettingsSection === 'translation' ? (
                              <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
                                <Card withBorder>
                                  <Stack gap="xs">
                                    <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '默认翻译目标语言' : 'Default Translation Target'}</Text>
                                    <Text size="sm" c="dimmed">
                                      {isChineseDesktopUiLocale(locale)
                                        ? `当前：${defaultCustomerLanguageLabel}`
                                        : `Current: ${defaultCustomerLanguageLabel}`}
                                    </Text>
                                    <Tooltip
                                      label={
                                        isChineseDesktopUiLocale(locale)
                                          ? '客户未建档或未设置客户语言时，会用这里作为翻译目标；不会写入客户档案。'
                                          : 'Used as the translation target when the customer is unprofiled or has no language; it is not written to the profile.'
                                      }
                                      withArrow
                                      openDelay={120}
                                    >
                                      <Text size="xs" c="dimmed" style={{ width: 'fit-content' }}>
                                        {isChineseDesktopUiLocale(locale) ? '客户语言未知时使用' : 'Fallback for unknown customer language'}
                                      </Text>
                                    </Tooltip>
                                  </Stack>
                                </Card>
                                <Card withBorder>
                                  <Stack gap="xs">
                                    <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '发送前预览' : 'Pre-send Preview'}</Text>
                                    <Text size="sm" c="dimmed">
                                      {isChineseDesktopUiLocale(locale)
                                        ? '发送按钮只使用已生成的译文预览；译文未就绪时会阻止发送。'
                                        : 'Send uses the ready preview only; sending is blocked until the translation is ready.'}
                                    </Text>
                                  </Stack>
                                </Card>
                              </SimpleGrid>
                            ) : null}
                            {effectiveSelectedSettingsSection === 'notifications' ? (
                              <SimpleGrid cols={2} spacing="md">
                                <Card withBorder>
                                  <Group justify="space-between" align="center">
                                    <Box>
                                      <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '声音提醒' : 'Sound Alerts'}</Text>
                                      <Text size="sm" c="dimmed" mt={4}>
                                        {isMuted
                                          ? isChineseDesktopUiLocale(locale)
                                            ? '当前已静音。'
                                            : 'Muted currently.'
                                          : isChineseDesktopUiLocale(locale)
                                            ? '当前允许客户端声音提醒。'
                                            : 'Client sound alerts are enabled.'}
                                      </Text>
                                    </Box>
                                    <Switch
                                      className="home-settings-theme-switch"
                                      checked={!isMuted}
                                      onChange={(event) => setIsMuted(!event.currentTarget.checked)}
                                    />
                                  </Group>
                                </Card>
                              </SimpleGrid>
                            ) : null}
                            {effectiveSelectedSettingsSection === 'shortcuts' ? (
                              <SimpleGrid cols={2} spacing="md">
                                <Card withBorder>
                                  <Stack gap="xs">
                                    <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '输入操作' : 'Input'}</Text>
                                    <Text size="sm" c="dimmed">Enter：{isChineseDesktopUiLocale(locale) ? '发送消息' : 'Send message'}</Text>
                                    <Text size="sm" c="dimmed">Shift + Enter：{isChineseDesktopUiLocale(locale) ? '换行' : 'New line'}</Text>
                                  </Stack>
                                </Card>
                                <Card withBorder>
                                  <Stack gap="xs">
                                    <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '工作区缩放' : 'Workspace Zoom'}</Text>
                                    <Text size="sm" c="dimmed">⌘ / Ctrl + +：{isChineseDesktopUiLocale(locale) ? '放大' : 'Zoom in'}</Text>
                                    <Text size="sm" c="dimmed">⌘ / Ctrl + -：{isChineseDesktopUiLocale(locale) ? '缩小' : 'Zoom out'}</Text>
                                  </Stack>
                                </Card>
                              </SimpleGrid>
                            ) : null}
                            {effectiveSelectedSettingsSection === 'account' ? (
                              <SimpleGrid cols={2} spacing="md">
                                <Card withBorder>
                                  <Stack gap="xs">
                                    <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '当前账号' : 'Current Account'}</Text>
                                    <Text size="sm" c="dimmed">
                                      {isChineseDesktopUiLocale(locale) ? `用户名：${currentAccountUsername}` : `Username: ${currentAccountUsername}`}
                                    </Text>
                                    <Text size="sm" c="dimmed">
                                      {isChineseDesktopUiLocale(locale) ? `登录状态：${currentAccountStatusLabel}` : `Status: ${currentAccountStatusLabel}`}
                                    </Text>
                                    <Text size="sm" c="dimmed">
                                      {isChineseDesktopUiLocale(locale)
                                        ? `最后登录时间：${currentAccountLastLoginText}`
                                        : `Last sign-in: ${currentAccountLastLoginText}`}
                                    </Text>
                                  </Stack>
                                </Card>
                                <Card withBorder className="home-settings-account-security-card">
                                  <Stack gap="sm">
                                    <Group justify="space-between" align="center">
                                      <Box>
                                        <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '登录密码' : 'Login Password'}</Text>
                                        <Text size="sm" c="dimmed" mt={4}>
                                          {isChineseDesktopUiLocale(locale)
                                            ? '修改当前客户端账号的登录密码。'
                                            : 'Change the login password for this client account.'}
                                        </Text>
                                      </Box>
                                      <Button size="xs" variant="light" onClick={() => setIsChangePasswordOpen(true)}>
                                        {isChineseDesktopUiLocale(locale) ? '修改密码' : 'Change'}
                                      </Button>
                                    </Group>
                                    <Divider />
                                    <Group justify="space-between" align="center">
                                      <Box>
                                        <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '退出登录' : 'Sign out'}</Text>
                                        <Text size="sm" c="dimmed" mt={4}>
                                          {isChineseDesktopUiLocale(locale)
                                            ? '退出前会弹出确认，避免误操作。'
                                            : 'Sign-out requires confirmation to prevent accidental operation.'}
                                        </Text>
                                      </Box>
                                      <Button
                                        size="xs"
                                        className="home-settings-logout-button"
                                        variant="light"
                                        onClick={() => setIsLogoutConfirmOpen(true)}
                                      >
                                        {workspaceCopy.logout}
                                      </Button>
                                    </Group>
                                  </Stack>
                                </Card>
                              </SimpleGrid>
                            ) : null}
                            {effectiveSelectedSettingsSection === 'about' ? (
                              <Card withBorder>
                                <Stack gap="sm">
                                  <Box>
                                    <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '客户端信息' : 'Client Info'}</Text>
                                    <Text size="sm" c="dimmed" mt={4}>
                                      {isChineseDesktopUiLocale(locale)
                                        ? `运行模式：${summary?.options.runtimeMode ?? '-'}`
                                        : `Runtime mode: ${summary?.options.runtimeMode ?? '-'}`}
                                    </Text>
                                    <Text size="sm" c="dimmed">
                                      {isChineseDesktopUiLocale(locale)
                                        ? `设备 ID：${summary?.identity.deviceId ?? '-'}`
                                        : `Device ID: ${summary?.identity.deviceId ?? '-'}`}
                                    </Text>
                                    <Text size="sm" c="dimmed">
                                      {isChineseDesktopUiLocale(locale)
                                        ? `系统：${formatPlatformLabel(diagnostics?.system, locale)}`
                                        : `System: ${formatPlatformLabel(diagnostics?.system, locale)}`}
                                    </Text>
                                    <Text size="sm" c="dimmed">
                                      {isChineseDesktopUiLocale(locale)
                                        ? `CPU：${formatCpuLabel(diagnostics?.system, locale)}`
                                        : `CPU: ${formatCpuLabel(diagnostics?.system, locale)}`}
                                    </Text>
                                    <Text size="sm" c="dimmed">
                                      {isChineseDesktopUiLocale(locale)
                                        ? `内存：${formatMemorySummary(diagnostics?.system, locale)}`
                                        : `Memory: ${formatMemorySummary(diagnostics?.system, locale)}`}
                                    </Text>
                                    <Text size="sm" c="dimmed">
                                      {isChineseDesktopUiLocale(locale)
                                        ? `网络类型：${formatNetworkSummary(diagnostics?.system, locale)}`
                                        : `Network: ${formatNetworkSummary(diagnostics?.system, locale)}`}
                                    </Text>
                                    <Text size="sm" c="dimmed">
                                      {isChineseDesktopUiLocale(locale)
                                        ? `磁盘可用空间：${formatDiskSummary(diagnostics?.system, locale)}`
                                        : `Disk free: ${formatDiskSummary(diagnostics?.system, locale)}`}
                                    </Text>
                                    <Text size="sm" c="dimmed">
                                      {isChineseDesktopUiLocale(locale)
                                        ? `客户端进程内存：${formatProcessMemorySummary(diagnostics?.system, locale)}`
                                        : `Client process memory: ${formatProcessMemorySummary(diagnostics?.system, locale)}`}
                                    </Text>
                                  </Box>
                                  <Divider />
                                  <Group justify="space-between" align="center" wrap="nowrap">
                                    <Box>
                                      <Group gap={8} align="center">
                                        <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '版本信息' : 'Version'}</Text>
                                        {appUpdateState?.status === 'available' || appUpdateState?.status === 'ready_to_install' ? (
                                          <Badge size="sm" color="green" variant="light">
                                            {isChineseDesktopUiLocale(locale) ? '有新版本' : 'New'}
                                          </Badge>
                                        ) : null}
                                      </Group>
                                      <Text size="sm" c="dimmed" mt={4}>
                                        {isChineseDesktopUiLocale(locale) ? `版本：${diagnostics?.appVersion ?? bridge.version}` : `Version: ${diagnostics?.appVersion ?? bridge.version}`}
                                      </Text>
                                    </Box>
                                    <Button
                                      size="xs"
                                      variant="light"
                                      leftSection={<IconDownload size={13} stroke={1.9} />}
                                      loading={appUpdateCheckState === 'checking' || appUpdateState?.status === 'checking'}
                                      onClick={() => void handleManualAppUpdateCheck()}
                                    >
                                      {isChineseDesktopUiLocale(locale) ? '检查更新' : 'Check update'}
                                    </Button>
                                  </Group>
                                </Stack>
                              </Card>
                            ) : null}
                            {effectiveSelectedSettingsSection === 'plugins' && isEngineeringModeEnabled ? (
                              <Stack gap="sm">
                                <Group gap="xs" className="plugin-list-compact-summary">
                                  <Badge size="sm" variant="light">{isChineseDesktopUiLocale(locale) ? '生效' : 'Effective'} {pluginResolution?.effective.plugins.length ?? 0}</Badge>
                                  <Badge size="sm" variant="light" color="green">{isChineseDesktopUiLocale(locale) ? '已加载' : 'Loaded'} {summary?.plugins.length ?? 0}</Badge>
                                  <Badge size="sm" variant="light" color={(pluginExecution?.issueCount ?? 0) > 0 ? 'orange' : 'gray'}>
                                    {isChineseDesktopUiLocale(locale) ? '问题' : 'Issues'} {pluginExecution?.issueCount ?? 0}
                                  </Badge>
                                </Group>
                                <Card withBorder p="sm" className="plugin-debug-card plugin-list-compact-card">
                                  <Stack gap="sm">
                                    <Group justify="space-between" align="center">
                                      <Box>
                                        <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '插件列表' : 'Plugin List'}</Text>
                                        <Text size="xs" c="dimmed" mt={2}>
                                          {isChineseDesktopUiLocale(locale)
                                            ? '当前解析生效与客户端加载状态。'
                                            : 'Effective and loaded client plugins.'}
                                        </Text>
                                      </Box>
                                      <Group gap="xs">
                                        <Button size="xs" variant="light" onClick={() => void refreshPluginResolutionSnapshot()}>
                                          {isChineseDesktopUiLocale(locale) ? '刷新' : 'Refresh'}
                                        </Button>
                                        <Button
                                          size="xs"
                                          variant="subtle"
                                          color="gray"
                                          onClick={() => {
                                            setEngineeringModePreference(false);
                                            setSelectedSettingsSection('about');
                                          }}
                                        >
                                          {isChineseDesktopUiLocale(locale) ? '关闭' : 'Disable'}
                                        </Button>
                                      </Group>
                                    </Group>
                                    <Stack gap={4} className="plugin-list-compact-rows">
                                      {pluginListRows.map((plugin) => (
                                        <Group key={`mobile-plugin-list:${plugin.key}`} justify="space-between" className="plugin-debug-card__plugin-row plugin-list-compact-row">
                                          <Box>
                                            <Text size="xs" fw={800}>{plugin.pluginId} · {plugin.platform}</Text>
                                            <Text size="xs" c="dimmed">
                                              {plugin.version} · {plugin.source}
                                              {plugin.activationPolicy ? ` · ${plugin.activationPolicy}` : ''}
                                              {plugin.targetPlatforms.length
                                                ? ` · ${isChineseDesktopUiLocale(locale) ? '应用于' : 'Used by'}: ${plugin.targetPlatforms.join(', ')}`
                                                : ''}
                                            </Text>
                                            {plugin.targetViewIds.length ? (
                                              <Text size="xs" c="dimmed">{plugin.targetViewIds.join(' · ')}</Text>
                                            ) : null}
                                          </Box>
                                          <Group gap={4}>
                                            {plugin.effective ? (
                                              <Badge size="xs" variant="light">{isChineseDesktopUiLocale(locale) ? '生效' : 'Effective'}</Badge>
                                            ) : null}
                                            {plugin.loaded ? (
                                              <Badge size="xs" color="green" variant="light">{isChineseDesktopUiLocale(locale) ? '已加载' : 'Loaded'}</Badge>
                                            ) : null}
                                          </Group>
                                        </Group>
                                      ))}
                                      {!pluginListRows.length ? (
                                        <Text size="sm" c="dimmed">
                                          {isChineseDesktopUiLocale(locale) ? '当前没有插件运行记录。' : 'No plugin runtime records currently.'}
                                        </Text>
                                      ) : null}
                                    </Stack>
                                  </Stack>
                                </Card>
                              </Stack>
                            ) : null}
                            {selectedSettingsSection === 'engineering' && isEngineeringModeEnabled ? (
                            <Card withBorder className="plugin-debug-card">
                              <Stack gap="md">
                                <Box>
                                  <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '插件运行时调试' : 'Plugin Runtime Debug'}</Text>
                                  <Text c="dimmed" size="sm" mt={6}>
                                    {isChineseDesktopUiLocale(locale)
                                      ? '内部面板。手动触发正式 resolve、挂载调试覆盖、清除覆盖，并直接查看当前解析快照。'
                                      : 'Internal panel for manual official resolve, debug override attach/clear, and runtime snapshot inspection.'}
                                  </Text>
                                </Box>
                                <SimpleGrid cols={2} spacing="md" verticalSpacing="sm">
                                  <TextInput
                                    label={isChineseDesktopUiLocale(locale) ? '插件 ID' : 'Plugin ID'}
                                    placeholder={inferredPluginId}
                                    value={pluginDebugPluginId}
                                    onChange={(event) => setPluginDebugPluginId(event.currentTarget.value)}
                                  />
                                  <TextInput
                                    label={isChineseDesktopUiLocale(locale) ? '平台' : 'Platform'}
                                    placeholder={inferredPluginPlatform}
                                    value={pluginDebugPlatform}
                                    onChange={(event) => setPluginDebugPlatform(event.currentTarget.value)}
                                  />
                                  <TextInput
                                    label={isChineseDesktopUiLocale(locale) ? '调试原因' : 'Debug Reason'}
                                    placeholder={isChineseDesktopUiLocale(locale) ? '可选，默认 manual_debug_override' : 'Optional, defaults to manual_debug_override'}
                                    value={pluginDebugReason}
                                    onChange={(event) => setPluginDebugReason(event.currentTarget.value)}
                                  />
                                  <TextInput
                                    label={isChineseDesktopUiLocale(locale) ? '调试会话 ID' : 'Debug Session ID'}
                                    placeholder={isChineseDesktopUiLocale(locale) ? '输入 control-service 会话 ID' : 'Enter control-service session ID'}
                                    value={pluginDebugSessionId}
                                    onChange={(event) => setPluginDebugSessionId(event.currentTarget.value)}
                                  />
                                  <TextInput
                                    label={isChineseDesktopUiLocale(locale) ? '相关请求 ID' : 'Correlation ID'}
                                    placeholder={isChineseDesktopUiLocale(locale) ? '可选，留空自动生成' : 'Optional, auto-generated when empty'}
                                    value={pluginCorrelationId}
                                    onChange={(event) => setPluginCorrelationId(event.currentTarget.value)}
                                  />
                                </SimpleGrid>
                                <Group gap="sm">
                                  <button
                                    className="secondary-button"
                                    type="button"
                                    disabled={pluginActionState !== 'idle'}
                                    onClick={() => {
                                      void refreshPluginResolutionSnapshot();
                                    }}
                                  >
                                    {isChineseDesktopUiLocale(locale) ? '刷新快照' : 'Refresh Snapshot'}
                                  </button>
                                  <button
                                    className="secondary-button"
                                    type="button"
                                    disabled={pluginActionState !== 'idle'}
                                    onClick={() => {
                                      void handleResolvePluginRegistry();
                                    }}
                                  >
                                    {isChineseDesktopUiLocale(locale) ? '执行 Resolve' : 'Run Resolve'}
                                  </button>
                                  <button
                                    className="secondary-button"
                                    type="button"
                                    disabled={pluginActionState !== 'idle'}
                                    onClick={() => {
                                      void handleCreatePluginDebugOverride();
                                    }}
                                  >
                                    {isChineseDesktopUiLocale(locale) ? '创建并挂载调试会话' : 'Create And Attach Debug Session'}
                                  </button>
                                  <button
                                    className="secondary-button"
                                    type="button"
                                    disabled={pluginActionState !== 'idle'}
                                    onClick={() => {
                                      void handleAttachPluginDebugOverride();
                                    }}
                                  >
                                    {isChineseDesktopUiLocale(locale) ? '挂载调试覆盖' : 'Attach Debug Override'}
                                  </button>
                                  <button
                                    className="secondary-button secondary-button-ghost"
                                    type="button"
                                    disabled={pluginActionState !== 'idle'}
                                    onClick={() => {
                                      void handleClearPluginDebugOverride();
                                    }}
                                  >
                                    {isChineseDesktopUiLocale(locale) ? '清除调试覆盖' : 'Clear Debug Override'}
                                  </button>
                                </Group>
                                {pluginActionError ? (
                                  <Box className="error-message error-message--compact">{pluginActionError}</Box>
                                ) : null}
                                {pluginActionResult ? (
                                  <Text size="sm" c="dimmed">
                                    {pluginActionResult}
                                  </Text>
                                ) : null}
                                <SimpleGrid cols={2} spacing="md" className="plugin-debug-card__meta">
                                  <Box>
                                    <Text className="plugin-debug-card__label">
                                      {isChineseDesktopUiLocale(locale) ? '正式解析' : 'Official Resolve'}
                                    </Text>
                                    <Stack gap={4} mt={8}>
                                      <Text size="sm">
                                        {isChineseDesktopUiLocale(locale) ? '状态：' : 'Status: '}
                                        <Text span fw={700}>{pluginResolution?.official.status ?? '-'}</Text>
                                      </Text>
                                      <Text size="sm">
                                        {isChineseDesktopUiLocale(locale) ? '解析插件数：' : 'Plugin count: '}
                                        <Text span fw={700}>{pluginResolution?.official.pluginCount ?? 0}</Text>
                                      </Text>
                                      <Text size="sm">
                                        {isChineseDesktopUiLocale(locale) ? '资源状态：' : 'Artifacts: '}
                                        <Text span fw={700}>{pluginResolution?.official.artifactStatus ?? '-'}</Text>
                                      </Text>
                                      <Text size="sm">
                                        {isChineseDesktopUiLocale(locale) ? '资源准备：' : 'Prepared: '}
                                        <Text span fw={700}>
                                          {pluginResolution?.official.preparedPluginCount ?? 0}
                                          {' / '}
                                          {pluginResolution?.official.failedPluginCount ?? 0}
                                        </Text>
                                      </Text>
                                      <Text size="sm">
                                        {isChineseDesktopUiLocale(locale) ? '撤销插件数：' : 'Revoked count: '}
                                        <Text span fw={700}>{pluginResolution?.official.revokedPluginCount ?? 0}</Text>
                                      </Text>
                                      <Text size="sm">
                                        {isChineseDesktopUiLocale(locale) ? '工作区会话：' : 'Workspace session: '}
                                        <Text span fw={700}>{pluginResolution?.official.lastRequest?.workspaceSessionId ?? '-'}</Text>
                                      </Text>
                                      <Text size="sm">
                                        {isChineseDesktopUiLocale(locale) ? '过期时间：' : 'Expires at: '}
                                        <Text span fw={700}>{pluginResolution?.official.expiresAt ?? '-'}</Text>
                                      </Text>
                                      <Text size="sm">
                                        {isChineseDesktopUiLocale(locale) ? '错误：' : 'Error: '}
                                        <Text span fw={700}>{pluginResolution?.official.lastError ?? '-'}</Text>
                                      </Text>
                                    </Stack>
                                    {pluginResolution?.official.failedPlugins?.length ? (
                                      <Stack gap={6} mt="sm">
                                        <Text size="xs" fw={700} c="dimmed">
                                          {isChineseDesktopUiLocale(locale) ? '失败插件' : 'Failed plugins'}
                                        </Text>
                                        {pluginResolution.official.failedPlugins.map((plugin) => (
                                          <Text
                                            key={`official-failed:${plugin.pluginId}:${plugin.version}:${plugin.platform}`}
                                            size="xs"
                                            c="dimmed"
                                          >
                                            {plugin.pluginId} · {plugin.platform} · {plugin.reason}
                                          </Text>
                                        ))}
                                      </Stack>
                                    ) : null}
                                  </Box>
                                  <Box>
                                    <Text className="plugin-debug-card__label">
                                      {isChineseDesktopUiLocale(locale) ? '调试覆盖' : 'Debug Override'}
                                    </Text>
                                    <Stack gap={4} mt={8}>
                                      <Text size="sm">
                                        {isChineseDesktopUiLocale(locale) ? '状态：' : 'Status: '}
                                        <Text span fw={700}>{pluginResolution?.debug.status ?? '-'}</Text>
                                      </Text>
                                      <Text size="sm">
                                        {isChineseDesktopUiLocale(locale) ? '会话 ID：' : 'Session ID: '}
                                        <Text span fw={700}>{pluginResolution?.debug.sessionId ?? pluginResolution?.debug.requestedSessionId ?? '-'}</Text>
                                      </Text>
                                      <Text size="sm">
                                        {isChineseDesktopUiLocale(locale) ? '插件：' : 'Plugin: '}
                                        <Text span fw={700}>{pluginResolution?.debug.pluginId ?? '-'}</Text>
                                      </Text>
                                      <Text size="sm">
                                        {isChineseDesktopUiLocale(locale) ? '平台：' : 'Platform: '}
                                        <Text span fw={700}>{pluginResolution?.debug.platform ?? '-'}</Text>
                                      </Text>
                                      <Text size="sm">
                                        {isChineseDesktopUiLocale(locale) ? '工作区会话：' : 'Workspace session: '}
                                        <Text span fw={700}>{pluginResolution?.debug.workspaceSessionId ?? '-'}</Text>
                                      </Text>
                                      <Text size="sm">
                                        {isChineseDesktopUiLocale(locale) ? '资源状态：' : 'Artifacts: '}
                                        <Text span fw={700}>{pluginResolution?.debug.artifactStatus ?? '-'}</Text>
                                      </Text>
                                      <Text size="sm">
                                        {isChineseDesktopUiLocale(locale) ? '资源大小：' : 'Artifact bytes: '}
                                        <Text span fw={700}>
                                          {pluginResolution?.debug.runtimeBytes ?? 0}
                                          {pluginResolution?.debug.stylesBytes ? ` / ${pluginResolution.debug.stylesBytes}` : ''}
                                        </Text>
                                      </Text>
                                      <Text size="sm">
                                        {isChineseDesktopUiLocale(locale) ? '错误：' : 'Error: '}
                                        <Text span fw={700}>{pluginResolution?.debug.lastError ?? '-'}</Text>
                                      </Text>
                                    </Stack>
                                  </Box>
                                </SimpleGrid>
                                <Box>
                                  <Text className="plugin-debug-card__label">
                                    {isChineseDesktopUiLocale(locale) ? '当前生效插件' : 'Effective Plugins'}
                                  </Text>
                                  <Stack gap={8} mt="sm">
                                    {pluginResolution?.effective.plugins.length ? (
                                      pluginResolution.effective.plugins.map((plugin) => (
                                        <Group key={`${plugin.pluginId}:${plugin.version}:${plugin.platform}`} justify="space-between" className="plugin-debug-card__plugin-row">
                                          <Box>
                                            <Text size="sm" fw={700}>
                                              {plugin.pluginId} · {plugin.platform}
                                            </Text>
                                            <Text size="xs" c="dimmed">
                                              {plugin.version} · {plugin.source} · {plugin.activationPolicy}
                                            </Text>
                                          </Box>
                                          <Badge variant="light">{plugin.priority ?? 0}</Badge>
                                        </Group>
                                      ))
                                    ) : (
                                      <Text size="sm" c="dimmed">
                                        {isChineseDesktopUiLocale(locale) ? '当前没有生效插件。' : 'No effective plugins currently.'}
                                      </Text>
                                    )}
                                  </Stack>
                                </Box>
                                <Box>
                                  <Text className="plugin-debug-card__label">
                                    {isChineseDesktopUiLocale(locale) ? '平台执行状态' : 'Platform Runtime Status'}
                                  </Text>
                                  <Stack gap={8} mt="sm">
                                    {pluginExecution?.platforms.length ? (
                                      pluginExecution.platforms.map((platformState) => {
                                        const detailLabel =
                                          platformState.detail === 'resolved-registry'
                                            ? isChineseDesktopUiLocale(locale)
                                              ? '正式解析'
                                              : 'Registry resolved'
                                            : platformState.detail === 'resolved-debug-override'
                                              ? isChineseDesktopUiLocale(locale)
                                                ? '调试覆盖'
                                                : 'Debug override'
                                            : platformState.detail === 'fallback-local-root'
                                              ? isChineseDesktopUiLocale(locale)
                                                ? '本地根回退'
                                                : 'Local root fallback'
                                                : platformState.detail === 'degraded-artifact-prepare-failed'
                                                  ? isChineseDesktopUiLocale(locale)
                                                    ? '资源准备失败'
                                                    : 'Artifact prepare failed'
                                                : platformState.detail === 'degraded-artifact-missing-runtime'
                                                  ? isChineseDesktopUiLocale(locale)
                                                    ? '缺少运行时资源'
                                                    : 'Missing runtime artifact'
                                                : platformState.detail === 'degraded-artifact-invalid-entry'
                                                  ? isChineseDesktopUiLocale(locale)
                                                    ? '运行时入口无效'
                                                    : 'Invalid runtime entry'
                                                : platformState.detail === 'degraded-artifact-evaluation-failed'
                                                  ? isChineseDesktopUiLocale(locale)
                                                    ? '运行时代码评估失败'
                                                    : 'Runtime evaluation failed'
                                                : platformState.detail === 'degraded-artifact-bootstrap-failed'
                                                  ? isChineseDesktopUiLocale(locale)
                                                    ? '运行时启动失败'
                                                    : 'Runtime bootstrap failed'
                                                : platformState.detail === 'degraded-missing-local-implementation'
                                                  ? isChineseDesktopUiLocale(locale)
                                                    ? '缺少本地实现'
                                                    : 'Missing local implementation'
                                                : platformState.detail === 'degraded-missing-dependency'
                                                    ? isChineseDesktopUiLocale(locale)
                                                      ? '缺少依赖'
                                                      : 'Missing dependency'
                                                    : platformState.detail === 'degraded-unsupported-runtime-mode'
                                                      ? isChineseDesktopUiLocale(locale)
                                                        ? '运行模式不兼容'
                                                        : 'Unsupported runtime mode'
                                                    : platformState.detail === 'degraded-mixed'
                                                      ? isChineseDesktopUiLocale(locale)
                                                        ? '多重降级'
                                                        : 'Multiple degradation'
                                                      : isChineseDesktopUiLocale(locale)
                                                        ? '缺少根插件'
                                                        : 'Missing root';
                                        const badgeLabel =
                                          platformState.status === 'resolved'
                                            ? isChineseDesktopUiLocale(locale)
                                              ? '已解析'
                                              : 'Resolved'
                                            : platformState.status === 'fallback'
                                              ? isChineseDesktopUiLocale(locale)
                                                ? '本地回退'
                                                : 'Fallback'
                                              : platformState.status === 'degraded'
                                                ? isChineseDesktopUiLocale(locale)
                                                  ? '降级'
                                                  : 'Degraded'
                                                : isChineseDesktopUiLocale(locale)
                                                  ? '缺失'
                                                  : 'Missing';
                                        const badgeColor =
                                          platformState.status === 'resolved'
                                            ? 'green'
                                            : platformState.status === 'fallback'
                                              ? 'yellow'
                                              : platformState.status === 'degraded'
                                                ? 'orange'
                                                : 'red';
                                        const loadedLabel =
                                          platformState.loadedStatus === 'loaded'
                                            ? isChineseDesktopUiLocale(locale)
                                              ? '已加载'
                                              : 'Loaded'
                                            : platformState.loadedStatus === 'partial'
                                              ? isChineseDesktopUiLocale(locale)
                                                ? '部分加载'
                                                : 'Partially loaded'
                                              : isChineseDesktopUiLocale(locale)
                                                ? '未加载'
                                                : 'Not loaded';

                                        return (
                                          <Group
                                            key={`platform-execution:${platformState.targetPlatform}`}
                                            justify="space-between"
                                            className="plugin-debug-card__plugin-row"
                                          >
                                            <Box>
                                              <Text size="sm" fw={700}>
                                                {platformState.targetPlatform}
                                              </Text>
                                              <Text size="xs" c="dimmed">
                                                {platformState.pluginId ?? '-'}
                                                {platformState.source ? ` · ${platformState.source}` : ''}
                                                {platformState.resolution ? ` · ${platformState.resolution}` : ''}
                                              </Text>
                                              <Text size="xs" c="dimmed">
                                                {detailLabel}
                                              </Text>
                                              {platformState.expectedSource &&
                                              (platformState.expectedSource !== platformState.source ||
                                                platformState.expectedPluginId !== platformState.pluginId) ? (
                                                <Text size="xs" c="dimmed">
                                                  {isChineseDesktopUiLocale(locale) ? '期望：' : 'Expected: '}
                                                  {platformState.expectedPluginId ?? '-'}
                                                  {platformState.expectedSource ? ` · ${platformState.expectedSource}` : ''}
                                                </Text>
                                              ) : null}
                                              {platformState.issueCount > 0 ? (
                                                <Text size="xs" c="dimmed">
                                                  {isChineseDesktopUiLocale(locale) ? '问题：' : 'Issues: '}
                                                  {platformState.issueReasons
                                                    .map((reason) => resolveExecutionIssueReasonLabel(reason))
                                                    .join(', ') || '-'}
                                                </Text>
                                              ) : null}
                                              <Text size="xs" c="dimmed">
                                                {isChineseDesktopUiLocale(locale) ? '加载：' : 'Loaded: '}
                                                {loadedLabel}
                                                {platformState.loadedHandleCount > 0
                                                  ? ` · ${platformState.loadedHandleCount}`
                                                  : ''}
                                                {platformState.loadedPluginIds.length > 0
                                                  ? ` · ${platformState.loadedPluginIds.join(', ')}`
                                                  : ''}
                                              </Text>
                                              {platformState.loadedExecutionPaths.length > 0 ? (
                                                <Text size="xs" c="dimmed">
                                                  {isChineseDesktopUiLocale(locale) ? '执行路径：' : 'Execution path: '}
                                                  {platformState.loadedExecutionPaths.join(', ')}
                                                </Text>
                                              ) : null}
                                              {platformState.loadedArtifactFailureReasons.length > 0 ? (
                                                <Text size="xs" c="dimmed">
                                                  {isChineseDesktopUiLocale(locale) ? '失败分类：' : 'Failure reason: '}
                                                  {platformState.loadedArtifactFailureReasons
                                                    .map((reason) => resolveArtifactFailureReasonLabel(reason))
                                                    .join(', ')}
                                                </Text>
                                              ) : null}
                                              {platformState.loadedArtifactErrors.length > 0 ? (
                                                <Text size="xs" c="dimmed">
                                                  {isChineseDesktopUiLocale(locale) ? '执行错误：' : 'Execution error: '}
                                                  {platformState.loadedArtifactErrors.join(' | ')}
                                                </Text>
                                              ) : null}
                                            </Box>
                                            <Badge color={badgeColor} variant="light">
                                              {badgeLabel}
                                            </Badge>
                                          </Group>
                                        );
                                      })
                                    ) : (
                                      <Text size="sm" c="dimmed">
                                        {isChineseDesktopUiLocale(locale)
                                          ? '当前没有平台执行状态。'
                                          : 'No platform execution status currently.'}
                                      </Text>
                                    )}
                                  </Stack>
                                </Box>
                                <Box>
                                  <Text className="plugin-debug-card__label">
                                    {isChineseDesktopUiLocale(locale) ? '平台运行时观测' : 'Platform Runtime Observed State'}
                                  </Text>
                                  <Stack gap={8} mt="sm">
                                    {summary?.pluginObserved?.platforms.length ? (
                                      summary.pluginObserved.platforms.map((platformState) => (
                                        <Group
                                          key={`observed:${platformState.targetPlatform}`}
                                          justify="space-between"
                                          align="flex-start"
                                          className="plugin-debug-card__plugin-row"
                                        >
                                          <Box>
                                            <Text size="sm" fw={700}>
                                              {platformState.targetPlatform}
                                            </Text>
                                            <Text size="xs" c="dimmed">
                                              {isChineseDesktopUiLocale(locale) ? '登录态：' : 'Auth: '}
                                              {resolveObservedAuthStateLabel(platformState.authState)}
                                              {platformState.authObservation?.source
                                                ? ` · ${resolveObservedSourceLabel(platformState.authObservation.source)}`
                                                : ''}
                                              {typeof platformState.authObservation?.confidence === 'number'
                                                ? ` · ${platformState.authObservation.confidence.toFixed(2)}`
                                                : ''}
                                              {platformState.accountId
                                                ? ` · ${isChineseDesktopUiLocale(locale) ? '账号：' : 'Account: '}${platformState.accountId}`
                                                : ''}
                                            </Text>
                                            {platformState.identity ? (
                                              <Text size="xs" c="dimmed">
                                                {isChineseDesktopUiLocale(locale) ? '身份：' : 'Identity: '}
                                                {platformState.identity.displayName ||
                                                  platformState.identity.uid ||
                                                  platformState.identity.accountId}
                                                {platformState.identityObservation?.source
                                                  ? ` · ${resolveObservedSourceLabel(platformState.identityObservation.source)}`
                                                  : ''}
                                                {typeof platformState.identityObservation?.confidence === 'number'
                                                  ? ` · ${platformState.identityObservation.confidence.toFixed(2)}`
                                                  : ''}
                                                {platformState.identity.uid
                                                  ? ` · UID ${platformState.identity.uid}`
                                                  : ''}
                                              </Text>
                                            ) : null}
                                            {platformState.currentConversation ? (
                                              <Text size="xs" c="dimmed">
                                                {isChineseDesktopUiLocale(locale) ? '当前会话：' : 'Conversation: '}
                                                {platformState.currentConversation.title}
                                                {platformState.conversationObservation?.source
                                                  ? ` · ${resolveObservedSourceLabel(platformState.conversationObservation.source)}`
                                                  : ''}
                                                {typeof platformState.conversationObservation?.confidence === 'number'
                                                  ? ` · ${platformState.conversationObservation.confidence.toFixed(2)}`
                                                  : ''}
                                                {platformState.currentConversation.conversationId
                                                  ? ` · ${platformState.currentConversation.conversationId}`
                                                  : ''}
                                              </Text>
                                            ) : null}
                                            {platformState.conversationObservation?.sourceSignals?.length ? (
                                              <Text size="xs" c="dimmed">
                                                {isChineseDesktopUiLocale(locale) ? '会话信号：' : 'Conversation signals: '}
                                                {formatObservedSignals(
                                                  platformState.conversationObservation.sourceSignals
                                                )}
                                              </Text>
                                            ) : null}
                                            <Text size="xs" c="dimmed">
                                              {isChineseDesktopUiLocale(locale) ? '输入区：' : 'Input: '}
                                              {platformState.isReady
                                                ? isChineseDesktopUiLocale(locale)
                                                  ? '可用'
                                                  : 'Ready'
                                                : isChineseDesktopUiLocale(locale)
                                                  ? '未就绪'
                                                  : 'Not ready'}
                                              {platformState.inputObservation?.source
                                                ? ` · ${resolveObservedSourceLabel(platformState.inputObservation.source)}`
                                                : ''}
                                              {typeof platformState.inputObservation?.confidence === 'number'
                                                ? ` · ${platformState.inputObservation.confidence.toFixed(2)}`
                                                : ''}
                                              {platformState.inputReady?.inputKind
                                                ? ` · ${platformState.inputReady.inputKind}`
                                                : ''}
                                              {platformState.inputReady?.selector
                                                ? ` · ${platformState.inputReady.selector}`
                                                : ''}
                                            </Text>
                                            {platformState.inputObservation?.sourceSignals?.length ? (
                                              <Text size="xs" c="dimmed">
                                                {isChineseDesktopUiLocale(locale) ? '输入信号：' : 'Input signals: '}
                                                {formatObservedSignals(platformState.inputObservation.sourceSignals)}
                                              </Text>
                                            ) : null}
                                            {platformState.runtimeState ? (
                                              <Text size="xs" c="dimmed">
                                                {isChineseDesktopUiLocale(locale) ? '运行时：' : 'Runtime: '}
                                                {platformState.runtimeState.pluginId}
                                                {platformState.runtimeState.version
                                                  ? ` · ${platformState.runtimeState.version}`
                                                  : ''}
                                                {platformState.updatedAt
                                                  ? ` · ${platformState.updatedAt}`
                                                  : ''}
                                              </Text>
                                            ) : null}
                                            {(() => {
                                              const runtimeValidation = normalizeRuntimeValidationSummary(
                                                platformState.runtimeState?.extra?.runtimeValidation
                                              );
                                              if (!runtimeValidation) {
                                                return null;
                                              }

                                              return (
                                                <>
                                                  <Text size="xs" c="dimmed">
                                                    {isChineseDesktopUiLocale(locale) ? '运行时校验：' : 'Runtime validation: '}
                                                    {resolveRuntimeValidationStatusLabel(
                                                      runtimeValidation.status,
                                                      locale
                                                    )}
                                                    {runtimeValidation.retryCount > 0
                                                      ? ` · ${isChineseDesktopUiLocale(locale) ? '重试' : 'retry'} ${runtimeValidation.retryCount}`
                                                      : ''}
                                                    {runtimeValidation.lastCheckedAt
                                                      ? ` · ${runtimeValidation.lastCheckedAt}`
                                                      : ''}
                                                  </Text>
                                                  {runtimeValidation.lastScheduledAt ||
                                                  runtimeValidation.lastInstalledAt ||
                                                  runtimeValidation.lastRetryAt ? (
                                                    <Text size="xs" c="dimmed">
                                                      {isChineseDesktopUiLocale(locale) ? '校验时间：' : 'Validation timing: '}
                                                      {runtimeValidation.lastScheduledAt
                                                        ? `${isChineseDesktopUiLocale(locale) ? '排队' : 'scheduled'} ${runtimeValidation.lastScheduledAt}`
                                                        : isChineseDesktopUiLocale(locale)
                                                          ? '排队 -'
                                                          : 'scheduled -'}
                                                      {runtimeValidation.lastInstalledAt
                                                        ? ` · ${isChineseDesktopUiLocale(locale) ? '安装' : 'installed'} ${runtimeValidation.lastInstalledAt}`
                                                        : ''}
                                                      {runtimeValidation.lastRetryAt
                                                        ? ` · ${isChineseDesktopUiLocale(locale) ? '重试' : 'retry'} ${runtimeValidation.lastRetryAt}`
                                                        : ''}
                                                    </Text>
                                                  ) : null}
                                                  {runtimeValidation.lastManualProbeAt ||
                                                  runtimeValidation.lastManualReinjectAt ? (
                                                    <Text size="xs" c="dimmed">
                                                      {isChineseDesktopUiLocale(locale) ? '手动操作：' : 'Manual actions: '}
                                                      {runtimeValidation.lastManualProbeAt
                                                        ? `${isChineseDesktopUiLocale(locale) ? '探针' : 'probe'} ${resolveRuntimeValidationActionLabel(runtimeValidation.lastManualProbeStatus || 'ok', locale)} · ${runtimeValidation.lastManualProbeAt}`
                                                        : isChineseDesktopUiLocale(locale)
                                                          ? '探针 -'
                                                          : 'probe -'}
                                                      {typeof runtimeValidation.lastManualProbeRuntimeInstalled ===
                                                      'boolean'
                                                        ? ` · runtime ${runtimeValidation.lastManualProbeRuntimeInstalled ? 'yes' : 'no'}`
                                                        : ''}
                                                      {typeof runtimeValidation.lastManualProbeOutgoingSendInstalled ===
                                                      'boolean'
                                                        ? ` · outgoing ${runtimeValidation.lastManualProbeOutgoingSendInstalled ? 'yes' : 'no'}`
                                                        : ''}
                                                      {runtimeValidation.lastManualReinjectAt
                                                        ? ` · ${isChineseDesktopUiLocale(locale) ? '重注入' : 'reinject'} ${resolveRuntimeValidationActionLabel(runtimeValidation.lastManualReinjectStatus || 'ok', locale)} · ${runtimeValidation.lastManualReinjectAt}`
                                                        : ''}
                                                    </Text>
                                                  ) : null}
                                                  {runtimeValidation.lastError || runtimeValidation.lastUrl ? (
                                                    <Text size="xs" c="dimmed">
                                                      {isChineseDesktopUiLocale(locale) ? '校验上下文：' : 'Validation context: '}
                                                      {runtimeValidation.lastError
                                                        ? runtimeValidation.lastError
                                                        : isChineseDesktopUiLocale(locale)
                                                          ? '无错误'
                                                          : 'no error'}
                                                      {runtimeValidation.lastUrl
                                                        ? ` · ${runtimeValidation.lastUrl}`
                                                        : ''}
                                                    </Text>
                                                  ) : null}
                                                </>
                                              );
                                            })()}
                                            {(() => {
                                              const runtimeSignals = normalizeRuntimeSignalSummary(
                                                platformState.runtimeState?.extra?.runtimeSignals
                                              );
                                              if (!runtimeSignals) {
                                                return null;
                                              }

                                              return (
                                                <>
                                                  <Text size="xs" c="dimmed">
                                                    {isChineseDesktopUiLocale(locale) ? '运行时信号：' : 'Runtime signals: '}
                                                    {runtimeSignals.authState
                                                      ? `${runtimeSignals.authState}`
                                                      : isChineseDesktopUiLocale(locale)
                                                        ? '未上报'
                                                        : 'n/a'}
                                                    {runtimeSignals.lastSignalType
                                                      ? ` · ${runtimeSignals.lastSignalType}`
                                                      : ''}
                                                    {runtimeSignals.lastOccurredAt
                                                      ? ` · ${runtimeSignals.lastOccurredAt}`
                                                      : ''}
                                                    {runtimeSignals.pageRuntimeArtifact
                                                      ? isChineseDesktopUiLocale(locale)
                                                        ? ' · artifact'
                                                        : ' · artifact'
                                                      : ''}
                                                  </Text>
                                                  {runtimeSignals.conversationTitle ||
                                                  runtimeSignals.conversationId ||
                                                  runtimeSignals.chatId ? (
                                                    <Text size="xs" c="dimmed">
                                                      {isChineseDesktopUiLocale(locale) ? '运行时会话：' : 'Runtime conversation: '}
                                                      {runtimeSignals.conversationTitle ||
                                                        runtimeSignals.conversationId ||
                                                        runtimeSignals.chatId}
                                                      {runtimeSignals.conversationId &&
                                                      runtimeSignals.conversationId !==
                                                        runtimeSignals.conversationTitle
                                                        ? ` · ${runtimeSignals.conversationId}`
                                                        : ''}
                                                      {runtimeSignals.chatId ? ` · ${runtimeSignals.chatId}` : ''}
                                                    </Text>
                                                  ) : null}
                                                  {runtimeSignals.inputSelector || runtimeSignals.inputKind ? (
                                                    <Text size="xs" c="dimmed">
                                                      {isChineseDesktopUiLocale(locale) ? '运行时输入：' : 'Runtime input: '}
                                                      {runtimeSignals.inputKind || (isChineseDesktopUiLocale(locale) ? '未知' : 'unknown')}
                                                      {runtimeSignals.inputSelector
                                                        ? ` · ${runtimeSignals.inputSelector}`
                                                        : ''}
                                                    </Text>
                                                  ) : null}
                                                </>
                                              );
                                            })()}
                                            {(() => {
                                              const outgoingSend = normalizeRuntimeOutgoingSendSummary(
                                                platformState.runtimeState?.extra?.outgoingSend
                                              );
                                              if (!outgoingSend) {
                                                return null;
                                              }

                                              return (
                                                <>
                                                  <Text size="xs" c="dimmed">
                                                    {isChineseDesktopUiLocale(locale) ? '发送诊断：' : 'Outgoing send: '}
                                                    {outgoingSend.status}
                                                    {outgoingSend.preparing ? ' · preparing' : ''}
                                                    {outgoingSend.replayInProgress ? ' · replay' : ''}
                                                    {outgoingSend.lastUpdatedAt
                                                      ? ` · ${outgoingSend.lastUpdatedAt}`
                                                      : ''}
                                                  </Text>
                                                  <Text size="xs" c="dimmed">
                                                    {isChineseDesktopUiLocale(locale)
                                                      ? `绑定 ${outgoingSend.bindCount} · 预处理 ${outgoingSend.prepareCount} · 阻断 ${outgoingSend.blockedCount} · 失败 ${outgoingSend.failedCount} · 回放 ${outgoingSend.replayCount} · echo ${outgoingSend.echoMatchedCount} · 待匹配 ${outgoingSend.pendingEchoCount}`
                                                      : `Bind ${outgoingSend.bindCount} · Prepare ${outgoingSend.prepareCount} · Blocked ${outgoingSend.blockedCount} · Failed ${outgoingSend.failedCount} · Replay ${outgoingSend.replayCount} · Echo ${outgoingSend.echoMatchedCount} · Pending ${outgoingSend.pendingEchoCount}`}
                                                  </Text>
                                                  {outgoingSend.input || outgoingSend.sendButton ? (
                                                    <Text size="xs" c="dimmed">
                                                      {isChineseDesktopUiLocale(locale) ? '发送节点：' : 'Send nodes: '}
                                                      {outgoingSend.input
                                                        ? `input ${outgoingSend.input.selector || '-'}${typeof outgoingSend.input.textLength === 'number' ? ` · ${outgoingSend.input.textLength} chars` : ''}`
                                                        : 'input -'}
                                                      {outgoingSend.sendButton
                                                        ? ` · button ${outgoingSend.sendButton.selector || '-'}${typeof outgoingSend.sendButton.textLength === 'number' ? ` · ${outgoingSend.sendButton.textLength} chars` : ''}`
                                                        : ''}
                                                    </Text>
                                                  ) : null}
                                                  {outgoingSend.lastPrepareMode ||
                                                  outgoingSend.lastPrepareReasonCode ||
                                                  outgoingSend.lastTrigger ||
                                                  outgoingSend.lastTranslationId ? (
                                                    <Text size="xs" c="dimmed">
                                                      {isChineseDesktopUiLocale(locale) ? '最近发送：' : 'Last send: '}
                                                      {typeof outgoingSend.lastPrepareAllowed === 'boolean'
                                                        ? outgoingSend.lastPrepareAllowed
                                                          ? isChineseDesktopUiLocale(locale)
                                                            ? '允许'
                                                            : 'allowed'
                                                          : isChineseDesktopUiLocale(locale)
                                                            ? '阻断'
                                                            : 'blocked'
                                                        : isChineseDesktopUiLocale(locale)
                                                          ? '未知'
                                                          : 'unknown'}
                                                      {outgoingSend.lastPrepareMode
                                                        ? ` · ${outgoingSend.lastPrepareMode}`
                                                        : ''}
                                                      {outgoingSend.lastPrepareReasonCode
                                                        ? ` · ${outgoingSend.lastPrepareReasonCode}`
                                                        : ''}
                                                      {outgoingSend.lastTrigger
                                                        ? ` · ${outgoingSend.lastTrigger}`
                                                        : ''}
                                                      {outgoingSend.lastTranslationId
                                                        ? ` · ${outgoingSend.lastTranslationId}`
                                                        : ''}
                                                      {typeof outgoingSend.lastNativeReplaySuccess === 'boolean'
                                                        ? outgoingSend.lastNativeReplaySuccess
                                                          ? ' · replay-ok'
                                                          : ' · replay-failed'
                                                        : ''}
                                                    </Text>
                                                  ) : null}
                                                  {outgoingSend.lastEchoMatchedAt ||
                                                  outgoingSend.lastEchoMessageId ||
                                                  outgoingSend.lastReason ? (
                                                    <Text size="xs" c="dimmed">
                                                      {isChineseDesktopUiLocale(locale) ? '发送结果：' : 'Send result: '}
                                                      {outgoingSend.lastReason || (isChineseDesktopUiLocale(locale) ? '未知' : 'unknown')}
                                                      {outgoingSend.lastEchoMessageId
                                                        ? ` · ${outgoingSend.lastEchoMessageId}`
                                                        : ''}
                                                      {outgoingSend.lastEchoMatchedAt
                                                        ? ` · ${outgoingSend.lastEchoMatchedAt}`
                                                        : ''}
                                                    </Text>
                                                  ) : null}
                                                </>
                                              );
                                            })()}
                                            {(() => {
                                              const messageObservation = normalizeRuntimeMessageObservation(
                                                platformState.runtimeState?.extra?.messageObservation
                                              );
                                              if (!messageObservation) {
                                                return null;
                                              }

                                              return (
                                                <>
                                                  <Text size="xs" c="dimmed">
                                                    {isChineseDesktopUiLocale(locale) ? '消息观测：' : 'Messages: '}
                                                    {isChineseDesktopUiLocale(locale)
                                                      ? `总数 ${messageObservation.total} · 收到 ${messageObservation.incomingCount} · 发出 ${messageObservation.outgoingCount} · 重复 ${messageObservation.duplicateCount}`
                                                      : `Total ${messageObservation.total} · Incoming ${messageObservation.incomingCount} · Outgoing ${messageObservation.outgoingCount} · Duplicates ${messageObservation.duplicateCount}`}
                                                  </Text>
                                                  {messageObservation.lastMessageId ? (
                                                    <Text size="xs" c="dimmed">
                                                      {isChineseDesktopUiLocale(locale) ? '最近消息：' : 'Last message: '}
                                                      {messageObservation.lastDirection
                                                        ? `${messageObservation.lastDirection} · `
                                                        : ''}
                                                      {messageObservation.lastMessageId}
                                                      {typeof messageObservation.lastTextCharCount === 'number'
                                                        ? ` · ${messageObservation.lastTextCharCount} chars`
                                                        : ''}
                                                      {typeof messageObservation.lastConfidence === 'number'
                                                        ? ` · ${messageObservation.lastConfidence.toFixed(2)}`
                                                        : ''}
                                                      {messageObservation.lastObservedAt
                                                        ? ` · ${messageObservation.lastObservedAt}`
                                                        : ''}
                                                    </Text>
                                                  ) : null}
                                                  {messageObservation.lastConversationId ? (
                                                    <Text size="xs" c="dimmed">
                                                      {isChineseDesktopUiLocale(locale) ? '消息会话：' : 'Message conversation: '}
                                                      {messageObservation.lastConversationId}
                                                    </Text>
                                                  ) : null}
                                                  {messageObservation.lastSourceSignals?.length ? (
                                                    <Text size="xs" c="dimmed">
                                                      {isChineseDesktopUiLocale(locale) ? '消息信号：' : 'Message signals: '}
                                                      {formatObservedSignals(messageObservation.lastSourceSignals)}
                                                    </Text>
                                                  ) : null}
                                                </>
                                              );
                                            })()}
                                            {(() => {
                                              const messageObservation = normalizeRuntimeMessageObservation(
                                                platformState.runtimeState?.extra?.messageObservation
                                              );
                                              const conversationId =
                                                messageObservation?.lastConversationId ??
                                                platformState.currentConversation?.conversationId ??
                                                '';
                                              const accountId = platformState.accountId ?? '';
                                              const readbackKey = buildConversationArchiveReadbackKey({
                                                platform: platformState.targetPlatform,
                                                accountId,
                                                conversationId
                                              });
                                              const readbackState =
                                                readbackKey && conversationArchiveReadback.key === readbackKey
                                                  ? conversationArchiveReadback
                                                  : null;
                                              const canReadback = Boolean(bridge && readbackKey);
                                              const isReadbackLoading = readbackState?.status === 'loading';
                                              const runtimeProbeKey = buildRuntimeProbeKey({
                                                platform: platformState.targetPlatform,
                                                instanceId: platformState.accountId ?? ''
                                              });
                                              const runtimeProbeCurrentState =
                                                runtimeProbeKey && runtimeProbeState.key === runtimeProbeKey
                                                  ? runtimeProbeState
                                                  : null;
                                              const runtimeProbeLoading =
                                                runtimeProbeCurrentState?.status === 'running';
                                              const runtimeReinjectCurrentState =
                                                runtimeProbeKey && runtimeReinjectState.key === runtimeProbeKey
                                                  ? runtimeReinjectState
                                                  : null;
                                              const runtimeReinjectLoading =
                                                runtimeReinjectCurrentState?.status === 'running';
                                              const canForceRuntimeProbe = Boolean(
                                                bridge &&
                                                  platformState.targetPlatform === 'whatsapp' &&
                                                  platformState.accountId
                                              );

                                              return (
                                                <Stack gap={4} mt={6}>
                                                  <Group gap={8}>
                                                    {platformState.targetPlatform === 'whatsapp' ? (
                                                      <>
                                                        <Button
                                                          size="xs"
                                                          variant="light"
                                                          loading={runtimeProbeLoading}
                                                          disabled={!canForceRuntimeProbe}
                                                          onClick={() => {
                                                            if (!platformState.accountId) {
                                                              return;
                                                            }
                                                            void forceWorkspaceRuntimeProbe({
                                                              platform: platformState.targetPlatform,
                                                              instanceId: platformState.accountId
                                                            });
                                                          }}
                                                        >
                                                          {isChineseDesktopUiLocale(locale) ? '强制探针' : 'Force Probe'}
                                                        </Button>
                                                        <Button
                                                          size="xs"
                                                          variant="light"
                                                          loading={runtimeReinjectLoading}
                                                          disabled={!canForceRuntimeProbe}
                                                          onClick={() => {
                                                            if (!platformState.accountId) {
                                                              return;
                                                            }
                                                            void forceWorkspaceRuntimeReinject({
                                                              platform: platformState.targetPlatform,
                                                              instanceId: platformState.accountId
                                                            });
                                                          }}
                                                        >
                                                          {isChineseDesktopUiLocale(locale) ? '重新注入' : 'Reinject Runtime'}
                                                        </Button>
                                                      </>
                                                    ) : null}
                                                    <Button
                                                      size="xs"
                                                      variant="light"
                                                      loading={isReadbackLoading}
                                                      disabled={!canReadback}
                                                      onClick={() => {
                                                        if (!readbackKey || !conversationId || !accountId) {
                                                          return;
                                                        }
                                                        void inspectConversationArchiveReadback({
                                                          platform: platformState.targetPlatform,
                                                          accountId,
                                                          conversationId
                                                        });
                                                      }}
                                                    >
                                                      {isChineseDesktopUiLocale(locale) ? '检查本地归档' : 'Check Local Archive'}
                                                    </Button>
                                                    {!readbackKey ? (
                                                      <Text size="xs" c="dimmed">
                                                        {isChineseDesktopUiLocale(locale)
                                                          ? '等待会话观测。'
                                                          : 'Waiting for conversation observation.'}
                                                      </Text>
                                                    ) : null}
                                                  </Group>
                                                  {runtimeProbeCurrentState?.status === 'ready' ? (
                                                    <Text size="xs" c="dimmed">
                                                      {runtimeProbeCurrentState.message}
                                                      {runtimeProbeCurrentState.checkedAt
                                                        ? ` · ${runtimeProbeCurrentState.checkedAt}`
                                                        : ''}
                                                    </Text>
                                                  ) : null}
                                                  {runtimeProbeCurrentState?.status === 'failed' ? (
                                                    <Text size="xs" c="red">
                                                      {runtimeProbeCurrentState.error}
                                                    </Text>
                                                  ) : null}
                                                  {runtimeReinjectCurrentState?.status === 'ready' ? (
                                                    <Text size="xs" c="dimmed">
                                                      {runtimeReinjectCurrentState.message}
                                                      {runtimeReinjectCurrentState.checkedAt
                                                        ? ` · ${runtimeReinjectCurrentState.checkedAt}`
                                                        : ''}
                                                    </Text>
                                                  ) : null}
                                                  {runtimeReinjectCurrentState?.status === 'failed' ? (
                                                    <Text size="xs" c="red">
                                                      {runtimeReinjectCurrentState.error}
                                                    </Text>
                                                  ) : null}
                                                  {readbackState?.status === 'ready' ? (
                                                    <>
                                                      <Text size="xs" c="dimmed">
                                                        {isChineseDesktopUiLocale(locale) ? '本地归档：' : 'Archive: '}
                                                        {isChineseDesktopUiLocale(locale)
                                                          ? `最近 ${readbackState.openResult.summary.recentMessageCount} · 收到 ${readbackState.openResult.summary.incomingMessageCount} · 发出 ${readbackState.openResult.summary.outgoingMessageCount} · 上下文 ${readbackState.contextResult.summary.messageCount}`
                                                          : `Recent ${readbackState.openResult.summary.recentMessageCount} · Incoming ${readbackState.openResult.summary.incomingMessageCount} · Outgoing ${readbackState.openResult.summary.outgoingMessageCount} · Context ${readbackState.contextResult.summary.messageCount}`}
                                                      </Text>
                                                      <Text size="xs" c="dimmed">
                                                        {isChineseDesktopUiLocale(locale) ? '落库计数：' : 'Persisted counts: '}
                                                        {isChineseDesktopUiLocale(locale)
                                                          ? `事件 ${readbackState.snapshot.counts.messageEventCount} · 当前 ${readbackState.snapshot.counts.currentMessageCount} · 翻译 ${readbackState.snapshot.counts.translationCount}`
                                                          : `Events ${readbackState.snapshot.counts.messageEventCount} · Current ${readbackState.snapshot.counts.currentMessageCount} · Translations ${readbackState.snapshot.counts.translationCount}`}
                                                      </Text>
                                                      <Text size="xs" c="dimmed">
                                                        {isChineseDesktopUiLocale(locale) ? '检查时间：' : 'Checked: '}
                                                        {readbackState.checkedAt}
                                                      </Text>
                                                    </>
                                                  ) : null}
                                                  {readbackState?.status === 'failed' ? (
                                                    <Text size="xs" c="red">
                                                      {isChineseDesktopUiLocale(locale) ? '归档检查失败：' : 'Archive check failed: '}
                                                      {readbackState.error}
                                                    </Text>
                                                  ) : null}
                                                </Stack>
                                              );
                                            })()}
                                          </Box>
                                          <Badge
                                            color={platformState.isReady ? 'green' : 'gray'}
                                            variant="light"
                                          >
                                            {platformState.isReady
                                              ? isChineseDesktopUiLocale(locale)
                                                ? '已就绪'
                                                : 'Ready'
                                              : isChineseDesktopUiLocale(locale)
                                                ? '观测中'
                                                : 'Observed'}
                                          </Badge>
                                        </Group>
                                      ))
                                    ) : (
                                      <Text size="sm" c="dimmed">
                                        {isChineseDesktopUiLocale(locale)
                                          ? '当前没有平台运行时观测。'
                                          : 'No platform runtime observation currently.'}
                                      </Text>
                                    )}
                                  </Stack>
                                </Box>
                                <Box>
                                  <Text className="plugin-debug-card__label">
                                    {isChineseDesktopUiLocale(locale) ? '当前执行计划' : 'Execution Plan'}
                                  </Text>
                                  <Stack gap={8} mt="sm">
                                    <SimpleGrid cols={3} spacing="md" className="plugin-debug-card__meta">
                                      <Text size="sm">
                                        {isChineseDesktopUiLocale(locale) ? '计划数：' : 'Plans: '}
                                        <Text span fw={700}>{pluginExecution?.planCount ?? 0}</Text>
                                      </Text>
                                      <Text size="sm">
                                        {isChineseDesktopUiLocale(locale) ? '回退数：' : 'Fallbacks: '}
                                        <Text span fw={700}>{pluginExecution?.fallbackCount ?? 0}</Text>
                                      </Text>
                                      <Text size="sm">
                                        {isChineseDesktopUiLocale(locale) ? '问题数：' : 'Issues: '}
                                        <Text span fw={700}>{pluginExecution?.issueCount ?? 0}</Text>
                                      </Text>
                                    </SimpleGrid>
                                    {pluginExecution?.plans.length ? (
                                      pluginExecution.plans.map((plan) => (
                                        <Group
                                          key={`${plan.targetPlatform}:${plan.pluginId}:${plan.source}:${plan.resolution}`}
                                          justify="space-between"
                                          className="plugin-debug-card__plugin-row"
                                        >
                                          <Box>
                                            <Text size="sm" fw={700}>
                                              {plan.pluginId} · {plan.targetPlatform}
                                            </Text>
                                            <Text size="xs" c="dimmed">
                                              {plan.platform}
                                              {' · '}
                                              {plan.source}
                                              {' · '}
                                              {plan.resolution}
                                              {' · '}
                                              {plan.activationPolicy}
                                            </Text>
                                          </Box>
                                          <Badge variant={plan.resolution === 'resolved' ? 'light' : 'outline'}>
                                            {plan.resolution}
                                          </Badge>
                                        </Group>
                                      ))
                                    ) : (
                                      <Text size="sm" c="dimmed">
                                        {isChineseDesktopUiLocale(locale) ? '当前没有生成执行计划。' : 'No execution plans currently.'}
                                      </Text>
                                    )}
                                    {pluginExecution?.issues.length ? (
                                      <Box>
                                        <Text className="plugin-debug-card__label">
                                          {isChineseDesktopUiLocale(locale) ? '执行问题' : 'Execution Issues'}
                                        </Text>
                                        <Stack gap={8} mt="sm">
                                          {pluginExecution.issues.map((issue, index) => (
                                            <Group
                                              key={`${issue.pluginId}:${issue.targetPlatform}:${issue.reason}:${index}`}
                                              justify="space-between"
                                              className="plugin-debug-card__plugin-row"
                                            >
                                              <Box>
                                                <Text size="sm" fw={700}>
                                                  {issue.pluginId} · {issue.targetPlatform}
                                                </Text>
                                                <Text size="xs" c="dimmed">
                                                  {resolveExecutionIssueReasonLabel(issue.reason)}
                                                  {issue.dependencyId ? ` · ${issue.dependencyId}` : ''}
                                                  {issue.expectedSource ? ` · ${issue.expectedSource}` : ''}
                                                </Text>
                                              </Box>
                                              <Badge color="red" variant="light">
                                                {isChineseDesktopUiLocale(locale) ? '异常' : 'Issue'}
                                              </Badge>
                                            </Group>
                                          ))}
                                        </Stack>
                                      </Box>
                                    ) : null}
                                  </Stack>
                                </Box>
                                <Box>
                                  <Text className="plugin-debug-card__label">
                                    {isChineseDesktopUiLocale(locale) ? '当前已加载运行时插件' : 'Loaded Runtime Plugins'}
                                  </Text>
                                  <Stack gap={8} mt="sm">
                                    {summary?.plugins.length ? (
                                      summary.plugins.map((plugin) => (
                                        <Group
                                          key={plugin.handleId}
                                          justify="space-between"
                                          className="plugin-debug-card__plugin-row"
                                        >
                                          <Box>
                                            <Text size="sm" fw={700}>
                                              {plugin.pluginId} · {plugin.platform}
                                            </Text>
                                            <Text size="xs" c="dimmed">
                                              {plugin.version}
                                              {' · '}
                                              {plugin.source}
                                              {' · '}
                                              {plugin.activationPolicy}
                                              {' · '}
                                              {isChineseDesktopUiLocale(locale) ? '目标平台' : 'Target'}
                                              {': '}
                                              {plugin.targetPlatform}
                                            </Text>
                                            <Text size="xs" c="dimmed">
                                              {plugin.targetViewId}
                                            </Text>
                                          </Box>
                                          <Badge variant="light">{plugin.lifecycleStages.length}</Badge>
                                        </Group>
                                      ))
                                    ) : (
                                      <Text size="sm" c="dimmed">
                                        {isChineseDesktopUiLocale(locale) ? '当前没有已加载运行时插件。' : 'No loaded runtime plugins currently.'}
                                      </Text>
                                    )}
                                  </Stack>
                                </Box>
                              </Stack>
                            </Card>
                            ) : null}
                          </Stack>
                        </Paper>
                      </>
                    ) : null}

                    {selectedSection === 'teams' ? (
                      <Box className="team-workspace">
                        <Box className="team-workspace__hero">
                          <Group justify="space-between" align="flex-start" gap="md" wrap="nowrap">
                            <Box>
                              <MobileSectionTitle
                                className="mobile-section-title--page"
                                icon={<IconUsersGroup size={18} stroke={1.55} />}
                                title={isChineseDesktopUiLocale(locale) ? '团队管理' : 'Team Management'}
                              />
                              <Text c="dimmed" mt={6} size="sm">
                                {isChineseDesktopUiLocale(locale)
                                  ? '创建小组并管理小组成员；公司和部门仅按组织服务结果只读展示。'
                                  : 'Create groups and manage group members. Companies and departments are read-only.'}
                              </Text>
                            </Box>
                            <Group gap="xs" wrap="nowrap" className="team-workspace__hero-badges">
                              <Badge variant="light">
                                {teamOverviewTotalCount} {isChineseDesktopUiLocale(locale) ? '团队' : 'teams'}
                              </Badge>
                              {teamReadOnly ? <Badge variant="light">{isChineseDesktopUiLocale(locale) ? '只读' : 'Read only'}</Badge> : null}
                            </Group>
                          </Group>

                          <Group mt="md" align="flex-end" className="team-workspace__create-row">
                            <TextInput
                              label={isChineseDesktopUiLocale(locale) ? '小组名称' : 'Group Name'}
                              placeholder={isChineseDesktopUiLocale(locale) ? '例如：香港客户运营组' : 'e.g. Hong Kong Customer Ops'}
                              value={teamCreateName}
                              onChange={(event) => setTeamCreateName(event.currentTarget.value)}
                              style={{ flex: 1, minWidth: 220 }}
                            />
                            <Button onClick={() => void handleCreateTeam()} loading={teamLoading} disabled={teamReadOnly}>
                              {isChineseDesktopUiLocale(locale) ? '创建小组' : 'Create Group'}
                            </Button>
                            <Button variant="default" onClick={() => void loadMyTeams()} loading={teamLoading}>
                              {isChineseDesktopUiLocale(locale) ? '刷新' : 'Refresh'}
                            </Button>
                          </Group>

                          {teamError ? (
                            <Box className="team-workspace__feedback" data-tone={teamReadOnly ? 'warning' : 'error'}>
                              {teamError}
                            </Box>
                          ) : null}
                        </Box>

                        <Box className="team-workspace__content">
                          <Box className="team-workspace__list-panel">
                            <Group justify="space-between" align="center" className="team-workspace__panel-head">
                              <Box>
                                <Text fw={800}>{currentTeamLabel}</Text>
                                <Text size="xs" c="dimmed">
                                  {isChineseDesktopUiLocale(locale) ? '来自团队概览' : 'From team overview'}
                                </Text>
                              </Box>
                              <Badge variant="light">{teamItems.length}</Badge>
                            </Group>

                            <ScrollArea className="team-workspace__team-scroll" type="auto">
                              <Stack gap={8} className="team-workspace__team-list">
                                {teamItems.length > 0 ? (
                                  teamItems.map((team) => (
                                    <UnstyledButton
                                      key={team.id}
                                      type="button"
                                      className="team-workspace__team-row"
                                      data-active={selectedTeam?.id === team.id ? 'true' : 'false'}
                                      data-readonly={team.teamType === 'group' ? 'false' : 'true'}
                                      onClick={() => setSelectedTeamId(team.id)}
                                    >
                                      <Box className="team-workspace__team-copy">
                                        <Group gap={7} wrap="nowrap">
                                          <Text fw={850} truncate>
                                            {team.name}
                                          </Text>
                                          <Badge variant="light">{resolveTeamTypeLabel(team.teamType, locale)}</Badge>
                                        </Group>
                                        <Text size="xs" c="dimmed" truncate>
                                          {isChineseDesktopUiLocale(locale) ? '所有者' : 'Owner'}: {team.ownerUsername || team.ownerUserId}
                                        </Text>
                                      </Box>
                                      <Box className="team-workspace__team-meta">
                                        <Badge variant="light">{resolveTeamRoleLabel(team.myRole, locale)}</Badge>
                                        <Text size="xs" c="dimmed">
                                          {team.memberCount} {isChineseDesktopUiLocale(locale) ? '人' : 'members'}
                                        </Text>
                                      </Box>
                                    </UnstyledButton>
                                  ))
                                ) : (
                                  <Box className="team-workspace__empty">
                                    {teamLoading
                                      ? isChineseDesktopUiLocale(locale)
                                        ? '正在加载团队...'
                                        : 'Loading teams...'
                                      : isChineseDesktopUiLocale(locale)
                                        ? '当前分类暂无团队。'
                                        : 'No teams in this section.'}
                                  </Box>
                                )}
                              </Stack>
                            </ScrollArea>
                          </Box>

                          <Box className="team-workspace__detail-panel">
                            {selectedTeam ? (
                              <>
                                <Group justify="space-between" align="flex-start" gap="md" wrap="nowrap" className="team-workspace__detail-head">
                                  <Box className="team-workspace__detail-title">
                                    <Group gap={8} wrap="nowrap">
                                      <Text fw={880} size="lg" truncate>
                                        {selectedTeam.name}
                                      </Text>
                                      <Badge variant="light">{resolveTeamTypeLabel(selectedTeam.teamType, locale)}</Badge>
                                    </Group>
                                    <Text size="sm" c="dimmed">
                                      {isChineseDesktopUiLocale(locale) ? '当前角色' : 'Current role'}: {selectedTeamRoleLabel}
                                      {' · '}
                                      {selectedTeam.memberCount} {isChineseDesktopUiLocale(locale) ? '成员' : 'members'}
                                    </Text>
                                  </Box>
                                  {teamMemberLoading ? <Badge variant="light">{isChineseDesktopUiLocale(locale) ? '同步中' : 'Syncing'}</Badge> : null}
                                </Group>

                                {!selectedTeamIsWritableGroup || teamReadOnly ? (
                                  <Box className="team-workspace__notice">
                                    {!selectedTeamIsWritableGroup
                                      ? isChineseDesktopUiLocale(locale)
                                        ? '该团队类型由后台维护，客户端仅支持查看成员。'
                                        : 'This team type is maintained in admin and is read-only in the client.'
                                      : isChineseDesktopUiLocale(locale)
                                        ? '组织服务暂不可用，写操作已临时禁用。'
                                        : 'Organization service is unavailable, so write actions are disabled.'}
                                  </Box>
                                ) : null}

                                {canManageSelectedTeam ? (
                                  <Box className="team-workspace__member-form">
                                    <Group justify="space-between" align="center">
                                      <Text fw={850}>{isChineseDesktopUiLocale(locale) ? '添加成员' : 'Add Member'}</Text>
                                      <Text size="xs" c="dimmed">
                                        {isChineseDesktopUiLocale(locale) ? '新账号才需要初始密码' : 'Initial password is only needed for new accounts'}
                                      </Text>
                                    </Group>
                                    <SimpleGrid cols={{ base: 1, md: 3 }} spacing="sm">
                                      <TextInput
                                        label={isChineseDesktopUiLocale(locale) ? '登录账号' : 'Username'}
                                        value={teamMemberUsername}
                                        onChange={(event) => setTeamMemberUsername(event.currentTarget.value)}
                                      />
                                      <TextInput
                                        label={isChineseDesktopUiLocale(locale) ? '显示名称' : 'Display Name'}
                                        value={teamMemberDisplayName}
                                        onChange={(event) => setTeamMemberDisplayName(event.currentTarget.value)}
                                      />
                                      <TextInput
                                        label={isChineseDesktopUiLocale(locale) ? '初始密码' : 'Initial Password'}
                                        placeholder={isChineseDesktopUiLocale(locale) ? '已有账号可留空' : 'Optional for existing users'}
                                        value={teamMemberInitialPassword}
                                        onChange={(event) => setTeamMemberInitialPassword(event.currentTarget.value)}
                                      />
                                    </SimpleGrid>
                                    <Group justify="flex-end">
                                      <Button onClick={() => void handleAddTeamMember()} loading={teamMemberLoading}>
                                        {isChineseDesktopUiLocale(locale) ? '添加成员' : 'Add Member'}
                                      </Button>
                                    </Group>
                                  </Box>
                                ) : null}

                                <Box className="team-workspace__members">
                                  <Group justify="space-between" align="center" className="team-workspace__section-head">
                                    <Text fw={850}>{isChineseDesktopUiLocale(locale) ? '成员列表' : 'Members'}</Text>
                                    <Badge variant="light">{teamMembers.length}</Badge>
                                  </Group>
                                  <ScrollArea className="team-workspace__member-scroll" type="auto">
                                    <Stack gap={8}>
                                      {teamMembers.length > 0 ? (
                                        teamMembers.map((member) => (
                                          <Box key={member.userId} className="team-workspace__member-row">
                                            <Box className="team-workspace__member-copy">
                                              <Group gap={7} wrap="nowrap">
                                                <Text fw={850} truncate>
                                                  {member.displayName || member.username}
                                                </Text>
                                                <Badge variant="light">{resolveTeamRoleLabel(member.teamRole, locale)}</Badge>
                                              </Group>
                                              <Text size="xs" c="dimmed" truncate>
                                                {member.username}
                                                {member.allowedClientTypes?.length ? ` · ${member.allowedClientTypes.join(', ')}` : ''}
                                              </Text>
                                            </Box>
                                            {canManageSelectedTeam && member.teamRole !== 'owner' ? (
                                              <Group gap={6} wrap="nowrap" className="team-workspace__member-actions">
                                                {canManageSelectedTeamRoles && member.teamRole === 'member' ? (
                                                  <Button
                                                    size="xs"
                                                    variant="light"
                                                    onClick={() => void handleSetTeamMemberRole(member, 'admin')}
                                                  >
                                                    {isChineseDesktopUiLocale(locale) ? '设为管理员' : 'Make Admin'}
                                                  </Button>
                                                ) : null}
                                                {canManageSelectedTeamRoles && member.teamRole === 'admin' ? (
                                                  <Button
                                                    size="xs"
                                                    variant="light"
                                                    onClick={() => void handleSetTeamMemberRole(member, 'member')}
                                                  >
                                                    {isChineseDesktopUiLocale(locale) ? '降为成员' : 'Make Member'}
                                                  </Button>
                                                ) : null}
                                                {member.teamRole === 'member' ? (
                                                  <Button
                                                    size="xs"
                                                    color="red"
                                                    variant="subtle"
                                                    onClick={() => {
                                                      const confirmed = window.confirm(
                                                        isChineseDesktopUiLocale(locale) ? '确认移除该成员？' : 'Remove this member?'
                                                      );
                                                      if (confirmed) {
                                                        void handleRemoveTeamMember(member);
                                                      }
                                                    }}
                                                  >
                                                    {isChineseDesktopUiLocale(locale) ? '移除' : 'Remove'}
                                                  </Button>
                                                ) : null}
                                              </Group>
                                            ) : null}
                                          </Box>
                                        ))
                                      ) : (
                                        <Box className="team-workspace__empty">
                                          {teamMemberLoading
                                            ? isChineseDesktopUiLocale(locale)
                                              ? '正在加载成员...'
                                              : 'Loading members...'
                                            : isChineseDesktopUiLocale(locale)
                                              ? '暂无成员数据。'
                                              : 'No member data.'}
                                        </Box>
                                      )}
                                    </Stack>
                                  </ScrollArea>
                                </Box>
                              </>
                            ) : (
                              <Box className="team-workspace__empty team-workspace__empty--detail">
                                {isChineseDesktopUiLocale(locale) ? '请选择一个团队查看成员。' : 'Select a team to view members.'}
                              </Box>
                            )}
                          </Box>
                        </Box>
                      </Box>
                    ) : null}
                  </Stack>
                  )}
                </Box>
              </Box>
            </Box>

            <Box
              className="workspace-aside-shell"
              data-home-scene={isHomeScene ? 'true' : 'false'}
              data-platform-collapsed={selectedSection === 'platform' && !isPlatformAsideExpanded ? 'true' : 'false'}
              style={
                selectedSection === 'platform' || shouldCollapseHomeAside
                  ? {
                      top: 0,
                      right: 0,
                      bottom: 0,
                      width: 0,
                      display: 'none',
                      zIndex: 6
                    }
                  : {
                      top: 0,
                      right: 0,
                      bottom: 0,
                      width: isHomeScene ? 380 : 320
                    }
              }
            >
              {selectedSection === 'platform' ? (
                <Box className="workspace-aside-tabs-layout" data-collapsed={isPlatformAsideExpanded ? 'false' : 'true'}>
                  {isPlatformAsideExpanded ? (
                    <Box
                      className="workspace-aside-resize-handle"
                      role="separator"
                      aria-orientation="vertical"
                      aria-label={isChineseDesktopUiLocale(locale) ? '调整客户标签面板宽度' : 'Resize contact tag panel'}
                      onMouseDown={handlePlatformAsideResizeMouseDown}
                    />
                  ) : null}
                  <Box className="workspace-aside-tab-panel" style={{ display: isPlatformAsideExpanded ? 'block' : 'none' }}>
                    <ScrollArea h="100%">
                      <Box className="workspace-aside-panel-box">
                        {selectedPlatformAsideTab === 'contactTags' ? (
                          <Stack gap="sm">
                            {selectedInstance ? (
                              <Box className="workspace-contact-profile-shell">
                                <Stack gap="sm">
                                  {contactProfileMatchedContact || contactProfileObservedConversation ? (
                                    <Group justify="space-between" align="flex-start" wrap="nowrap" className="workspace-contact-profile-header">
                                      <Group gap="sm" wrap="nowrap" align="center" className="workspace-contact-profile-header__identity">
                                        <Box
                                          className={`platform-home__card-avatar${!isLoggedInPlatformInstance(selectedInstance) ? ' is-dimmed' : ''}`}
                                        >
                                          {renderPlatformInstanceAvatarContent({
                                            platformId: selectedPlatform,
                                            platformLabel: selectedRuntimePlatformLabel,
                                            avatarUrl: contactPanelAvatarUrl,
                                            fallbackLetters: contactPanelAvatarLetters,
                                            fallbackColor: contactPanelAvatarColor,
                                            identityName: contactPanelIdentityName,
                                            identityUid: contactPanelIdentityUid,
                                            accountId: contactProfileMatchedContact?.id ?? contactPanelIdentityUid,
                                            loggedIn: true,
                                            size: 28
                                          })}
                                        </Box>
                                        <Box className="workspace-aside-identity-copy">
                                          <Text className="workspace-aside-identity-title">
                                            {contactPanelIdentityName}
                                          </Text>
                                          <Text className="workspace-aside-identity-subtitle">
                                            {contactPanelIdentityUid}
                                          </Text>
                                        </Box>
	                                      </Group>
	                                      <Stack gap={6} align="flex-end">
	                                        {contactPanelDayLabel ? (
	                                          <Badge color="violet" variant="light">
	                                            {contactPanelDayLabel}
	                                          </Badge>
	                                        ) : null}
	                                        {contactProfileSyncBadge ? (
	                                          <Badge
                                            className="workspace-contact-profile-sync-badge"
                                            color={contactProfileSyncBadge.color}
                                            variant="light"
                                          >
                                            {contactProfileSyncBadge.label}
                                          </Badge>
                                        ) : null}
                                        {contactProfileCanTriggerLegacyImport && (!contactProfileHasImported || contactProfileHasFailedTasks) ? (
                                          <Button
                                            size="compact-xs"
                                            variant="subtle"
                                            onClick={() => {
                                              void handleTriggerContactProfileLegacyImport('manual');
                                            }}
                                          >
                                            {contactProfileImportActionLabel}
                                          </Button>
                                        ) : null}
                                      </Stack>
                                    </Group>
                                  ) : null}

                                  {contactProfileServiceGuardMessage ? (
                                    <Text size="sm" c="red">
                                      {contactProfileServiceGuardMessage}
                                    </Text>
                                  ) : null}

                                  {contactProfileLoading && !contactProfileMatchedContact && !isEffectiveContactProfileServiceUnavailable ? (
                                    <Text size="sm" c="dimmed">
                                      {contactProfileObservedConversation
                                        ? isChineseDesktopUiLocale(locale)
                                          ? '正在识别并加载当前客户资料…'
                                          : 'Resolving and loading the current customer profile...'
                                        : isChineseDesktopUiLocale(locale)
                                          ? '正在加载当前客户资料…'
                                          : 'Loading current customer profile...'}
                                    </Text>
                                  ) : null}

                                  {contactProfileError && !isEffectiveContactProfileServiceUnavailable ? (
                                    <Text size="sm" c="red">
                                      {contactProfileError}
                                    </Text>
                                  ) : null}

                                  {!contactProfileError && contactProfileSyncErrorMessage && !isEffectiveContactProfileServiceUnavailable ? (
                                    <Text size="sm" c="red">
                                      {contactProfileSyncErrorMessage}
                                    </Text>
                                  ) : null}

                                  {contactProfileRefreshFeedback ? (
                                    <Group
                                      justify="space-between"
                                      align="flex-start"
                                      wrap="nowrap"
                                      className="workspace-contact-profile-refresh-note"
                                      data-tone={contactProfileRefreshFeedback.tone}
                                    >
                                      <Text size="sm" c={contactProfileRefreshFeedback.color}>
                                        {contactProfileRefreshFeedback.label}
                                      </Text>
                                      {contactProfileRefreshStatus === 'updates-available' ? (
                                        <Button
                                          size="compact-xs"
                                          variant="light"
                                          onClick={resetContactProfileDraft}
                                          disabled={contactProfileSaving}
                                        >
                                          {isChineseDesktopUiLocale(locale) ? '载入最新' : 'Load latest'}
                                        </Button>
                                      ) : null}
                                    </Group>
                                  ) : null}

                                  {!contactProfileLoading && !contactProfileError && !contactProfileObservedConversation ? (
                                    <Text size="sm" c="dimmed">
                                      {isChineseDesktopUiLocale(locale)
                                        ? '当前没有识别到会话客户。先进入一个聊天，再在这里展示客户标签和资料。'
                                        : 'No active customer conversation is detected yet. Open a chat first to load tags and profile details here.'}
                                    </Text>
                                  ) : null}

                                  {!contactProfileLoading &&
                                  !contactProfileError &&
                                  contactProfileObservedConversation &&
                                  !contactProfileMatchedContact ? (
                                    <Text size="sm" c="dimmed">
                                      {isEffectiveContactProfileServiceUnavailable
                                        ? isChineseDesktopUiLocale(locale)
                                          ? '当前会话已识别，但 contact-profile 服务不可用，无法继续匹配或加载客户资料。'
                                          : 'The current conversation is detected, but the contact-profile service is unavailable, so the customer profile cannot be resolved yet.'
                                        : contactProfileHasPendingTasks
                                        ? isChineseDesktopUiLocale(locale)
                                          ? '已识别当前会话，联系人快照仍在后台同步，先显示空结果。'
                                          : 'The current conversation is detected. Contact snapshots are still syncing, so the panel may stay empty for now.'
                                        : contactProfileHasFailedTasks
                                          ? isChineseDesktopUiLocale(locale)
                                            ? '联系人同步失败，稍后再尝试匹配当前客户。'
                                            : 'Contact sync failed. Retry before matching the current conversation again.'
                                          : !contactProfileHasImported
                                            ? isChineseDesktopUiLocale(locale)
                                              ? '当前账号还没完成联系人快照同步。'
                                              : 'This account has not completed contact snapshot sync yet.'
                                            : isChineseDesktopUiLocale(locale)
                                              ? '已识别当前会话，但还没在 contact-profile 中匹配到该客户。你现在可以直接补标签和资料，保存后会新建客户档案。'
                                              : 'The current conversation is detected, but no matching contact profile was found yet. You can still fill in tags and profile data now, and saving will create a new contact profile.'}
                                    </Text>
                                  ) : null}

                                  {contactProfileMatchedContact && !contactProfileError && !isResolvedContactProfileDetailReady ? (
                                    <Stack gap={8} className="workspace-contact-profile-loading-shell">
                                      <Text size="sm" c="dimmed">
                                        {isChineseDesktopUiLocale(locale)
                                          ? '已命中当前客户，正在同步最新资料…'
                                          : 'Matched the current customer and syncing the latest profile...'}
                                      </Text>
                                      <Box className="workspace-contact-profile-loading-card">
                                        <Box className="workspace-contact-profile-loading-line workspace-contact-profile-loading-line--short" />
                                        <Box className="workspace-contact-profile-loading-line workspace-contact-profile-loading-line--full" />
                                        <Box className="workspace-contact-profile-loading-line workspace-contact-profile-loading-line--full" />
                                        <Box className="workspace-contact-profile-loading-line workspace-contact-profile-loading-line--medium" />
                                      </Box>
                                    </Stack>
                                  ) : null}

                                  {shouldRenderContactProfileForm ? (
                                    <Stack gap={10}>
                                      {canCreateContactProfileForCurrentConversation ? (
                                        <Text size="sm" c="dimmed">
                                          {isChineseDesktopUiLocale(locale)
                                            ? '当前会话还没建档。补充标签或资料后点保存，会自动为这个 UID 新建客户档案。'
                                            : 'The current conversation has not been added yet. Fill in tags or profile fields and save to create a contact profile for this UID.'}
                                        </Text>
                                      ) : null}

                                      <Stack gap={8}>
                                        <Group justify="flex-end" align="center" wrap="nowrap">
                                          <Badge color={isContactTagSchemaFromService ? 'teal' : 'gray'} variant="light">
                                            {isContactTagSchemaFromService
                                              ? isChineseDesktopUiLocale(locale)
                                                ? '服务端 schema'
                                                : 'Service schema'
                                              : isChineseDesktopUiLocale(locale)
                                                ? '本地 fallback'
                                                : 'Local fallback'}
                                          </Badge>
                                        </Group>
                                        {contactProfileTagValuesLoading && contactProfileDetail ? (
                                          <Text size="sm" c="dimmed">
                                            {isChineseDesktopUiLocale(locale)
                                              ? '正在加载这个客户的标签值…'
                                              : 'Loading customer tag values...'}
                                          </Text>
                                        ) : null}
                                        {contactProfileTagValuesError ? (
                                          <Text size="sm" c="red">
                                            {contactProfileTagValuesError}
                                          </Text>
                                        ) : null}
                                        {contactTagServiceGuardMessage ? (
                                          <Text size="sm" c={contactTagServiceGuardColor ?? 'orange'}>
                                            {contactTagServiceGuardMessage}
                                          </Text>
                                        ) : null}
                                        {contactProfileFieldSchemaSaveError ? (
                                          <Text size="sm" c="red">
                                            {contactProfileFieldSchemaSaveError}
                                          </Text>
                                        ) : null}
                                      </Stack>

                                      {contactPanelFormSections.map((section) => (
                                        <Stack key={section.id} gap={8}>
                                          <Text size="sm" fw={700} className="workspace-contact-profile-section-title">
                                            {section.label}
                                          </Text>
                                          <Stack gap={8}>
                                            {section.entries.map((entry) => (
                                              <Box
                                                key={entry.fieldKey}
                                                className="workspace-contact-profile-inline-field"
                                                data-multiline={entry.multiline ? 'true' : 'false'}
                                              >
                                                <Text className="workspace-contact-profile-inline-label">
                                                  {entry.label}
                                                </Text>
                                                <Box className="workspace-contact-profile-inline-control">
                                                  {entry.multiline ? (
                                                    <textarea
                                                      className="workspace-contact-profile-inline-input workspace-contact-profile-inline-input--textarea"
                                                      value={entry.value}
                                                      onChange={(event) =>
                                                        handleContactProfileFieldChange(entry.fieldKey, event.currentTarget.value)
                                                      }
                                                      onFocus={(event) => handleInlineTextFieldFocus(event.currentTarget)}
                                                      rows={3}
                                                    />
                                                  ) : entry.inputType === 'select' ? (
                                                    <select
                                                      className="workspace-contact-profile-inline-input"
                                                      value={entry.value}
                                                      onChange={(event) =>
                                                        handleContactProfileFieldChange(entry.fieldKey, event.currentTarget.value)
                                                      }
                                                    >
                                                      <option value="">
                                                        {isChineseDesktopUiLocale(locale) ? '请选择' : 'Select'}
                                                      </option>
                                                      {(entry.options ?? []).map((option) => (
                                                        <option key={option.value} value={option.value}>
                                                          {option.label}
                                                        </option>
                                                      ))}
                                                    </select>
                                                  ) : entry.fieldKey === 'language' ? (
                                                    <button
                                                      type="button"
                                                      className="workspace-contact-profile-inline-input workspace-contact-profile-inline-input--picker"
                                                      onClick={() => {
                                                        void handleOpenContactProfileLanguagePicker();
                                                      }}
                                                      title={isChineseDesktopUiLocale(locale) ? '选择语种' : 'Select language'}
                                                    >
                                                      {entry.value
                                                        ? resolvePortLanguageLabel(locale, entry.value)
                                                        : isChineseDesktopUiLocale(locale)
                                                          ? '请选择'
                                                          : 'Select'}
                                                    </button>
                                                  ) : (
                                                    <input
                                                      className="workspace-contact-profile-inline-input"
                                                      type={entry.inputType === 'date' ? 'date' : 'text'}
                                                      value={entry.value}
                                                      onChange={(event) =>
                                                        handleContactProfileFieldChange(entry.fieldKey, event.currentTarget.value)
                                                      }
                                                      onFocus={(event) => {
                                                        if (event.currentTarget.type === 'text') {
                                                          handleInlineTextFieldFocus(event.currentTarget);
                                                        }
                                                      }}
                                                    />
                                                  )}
                                                </Box>
                                                <Box
                                                  className="workspace-contact-profile-inline-swatch-shell"
                                                >
                                                  <input
                                                    className="workspace-contact-profile-inline-swatch"
                                                    type="color"
                                                    aria-label={
                                                      isChineseDesktopUiLocale(locale)
                                                        ? `${entry.label}字段颜色`
                                                        : `${entry.label} field color`
                                                    }
                                                    value={normalizeContactTagColorInputValue(
                                                      entry.color,
                                                      TAG_CENTER_DEFAULT_COLOR
                                                    )}
                                                    disabled={
                                                      !entry.schemaEditable ||
                                                      contactProfileFieldSchemaSavingFieldKey === entry.fieldKey
                                                    }
                                                    onInput={(event) => {
                                                      void handleContactProfileFieldColorChange(
                                                        entry.fieldKey,
                                                        event.currentTarget.value
                                                      );
                                                    }}
                                                    onChange={(event) => {
                                                      void handleContactProfileFieldColorChange(
                                                        entry.fieldKey,
                                                        event.currentTarget.value
                                                      );
                                                    }}
                                                  />
                                                </Box>
                                              </Box>
                                            ))}
                                          </Stack>
                                        </Stack>
                                      ))}

                                      <ContactTagSectionList
                                        sections={contactPanelTagSections}
                                        locale={locale}
                                        draftValues={contactProfileDraftTagValues}
                                        draftColors={contactProfileDraftTagValueColors}
                                        onValueChange={handleContactTagValueChange}
                                        onValueColorChange={handleContactTagValueColorChange}
                                        onMultiToggle={handleContactTagMultiSelectToggle}
                                        onTextInputFocus={handleInlineTextFieldFocus}
                                      />

                                      {!contactPanelHasTagValues &&
                                      !contactPanelFormSections.some((section) => section.entries.some((entry) => entry.value)) ? (
                                        <Text size="sm" c="dimmed">
                                          {isChineseDesktopUiLocale(locale) ? '暂无标签或资料' : 'No tags or profile data yet'}
                                        </Text>
                                      ) : null}

                                      {contactProfileSaveError ? (
                                        <Text size="sm" c="red">
                                          {contactProfileSaveError}
                                        </Text>
                                      ) : null}

                                      <Group justify="flex-end">
                                        <Button
                                          variant="default"
                                          onClick={resetContactProfileDraft}
                                          disabled={!contactProfileDraftDirty || contactProfileSaving}
                                        >
                                          {contactProfileResetActionLabel}
                                        </Button>
                                        <Button
                                          onClick={handleContactProfileSave}
                                          loading={contactProfileSaving}
                                          disabled={!contactProfileDraftDirty || shouldBlockIncompatibleContactTagSave}
                                        >
                                          {isChineseDesktopUiLocale(locale) ? '保存' : 'Save'}
                                        </Button>
                                      </Group>
                                    </Stack>
                                  ) : null}
                                </Stack>
                              </Box>
                            ) : (
                              <Text size="sm" c="dimmed">
                                {isChineseDesktopUiLocale(locale)
                                  ? '先选择一个端口和当前客户，右侧再挂当前客户的标签与画像。'
                                  : 'Select a port and customer first, then the right panel will mount customer tags and profile details.'}
                              </Text>
                            )}
                          </Stack>
                        ) : null}

                        {selectedPlatformAsideTab === 'platformInfo' ? (
                          <Stack gap="sm">
                            <Card withBorder>
                              <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '当前平台信息' : 'Current Platform'}</Text>
                              <Group gap="sm" mt="sm" wrap="nowrap" align="center">
                                <Box className={`platform-home__card-avatar${selectedInstance && !isLoggedInPlatformInstance(selectedInstance) ? ' is-dimmed' : ''}`}>
                                  {renderPlatformInstanceAvatarContent({
                                    platformId: selectedPlatform,
                                    platformLabel: selectedRuntimePlatformLabel,
                                    avatarUrl: selectedInstanceIdentityAvatarUrl,
                                    fallbackLetters: selectedInstanceAvatarLetters,
                                    identityName: selectedInstanceIdentityName,
                                    identityUid: selectedInstanceIdentityUid,
                                    accountId: selectedInstance?.instanceId ?? null,
                                    loggedIn: (selectedEffectiveInstanceStatus ?? selectedInstance?.status) === 'authenticated',
                                    size: 30
                                  })}
                                </Box>
                                <Box className="workspace-aside-identity-copy">
                                  <Text className="workspace-aside-identity-title">
                                    {selectedInstanceIdentityName ?? selectedRuntimePlatformLabel}
                                  </Text>
                                  <Text className="workspace-aside-identity-subtitle">
                                    {selectedInstanceIdentitySubtitle}
                                  </Text>
                                </Box>
                              </Group>
                              <Stack gap="xs" mt="sm">
                                <Group justify="space-between">
                                  <Text size="sm" c="dimmed">
                                    {isChineseDesktopUiLocale(locale) ? '平台' : 'Platform'}
                                  </Text>
                                  <Text size="sm">{selectedRuntimePlatformLabel}</Text>
                                </Group>
                                <Group justify="space-between">
                                  <Text size="sm" c="dimmed">
                                    {isChineseDesktopUiLocale(locale) ? '当前端口' : 'Current Port'}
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
                                    {isChineseDesktopUiLocale(locale) ? '主页' : 'Home URL'}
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
                          </Stack>
                        ) : null}

                        {selectedPlatformAsideTab === 'quickActions' ? (
                          <Stack gap="sm">
                            <Card withBorder>
                              <Text fw={700}>{workspaceCopy.quickActions}</Text>
                              <Stack gap={6} mt="sm">
                                {selectedInstance ? (
                                  <Text size="sm" style={{ cursor: 'pointer' }} onClick={() => openEditPlatformPortDialog(selectedInstance)}>
                                    {isChineseDesktopUiLocale(locale) ? '端口设置' : 'Port settings'}
                                  </Text>
                                ) : null}
                                {selectedInstance ? (
                                  <Text size="sm" c="red" style={{ cursor: 'pointer' }} onClick={() => void releasePlatformInstanceToHomepage(selectedInstance)}>
                                    {isChineseDesktopUiLocale(locale) ? '释放端口' : 'Release port'}
                                  </Text>
                                ) : null}
                                {workspaceCopy.quickActionsItems.map((item) => (
                                  <Text key={item} size="sm">
                                    {item}
                                  </Text>
                                ))}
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
                          </Stack>
                        ) : null}
                      </Box>
                    </ScrollArea>
                  </Box>

                  <Box className="workspace-aside-tab-rail">
                    {platformAsideTabs.map((tab) => (
                      <Tooltip
                        key={tab.id}
                        label={
                          tab.disabled
                            ? isChineseDesktopUiLocale(locale)
                              ? '当前会话未识别到客户资料'
                              : 'Current conversation is not matched to a contact profile'
                            : tab.label
                        }
                        position="left"
                        withArrow
                        openDelay={120}
                      >
                        <UnstyledButton
                          type="button"
                          title={tab.label}
                          className="workspace-aside-tab-button"
                          data-active={selectedPlatformAsideTab === tab.id}
                          data-disabled={tab.disabled ? 'true' : 'false'}
                          disabled={tab.disabled}
                          onClick={() => handlePlatformAsideTabToggle(tab.id)}
                        >
                          <tab.Icon size={18} stroke={1.7} />
                        </UnstyledButton>
                      </Tooltip>
                    ))}
                  </Box>
                </Box>
              ) : (
                <ScrollArea h="100%">
                  <Box p="sm">
                    <Stack gap="sm">
                  {selectedSection === 'user' ? (
                    <>
                      <Card withBorder>
                        <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '账号摘要' : 'Account Summary'}</Text>
                        <Stack gap="xs" mt="sm">
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {isChineseDesktopUiLocale(locale) ? '账号' : 'Account'}
                            </Text>
                            <Text size="sm">{auth?.username ?? summary?.auth?.username ?? '-'}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {isChineseDesktopUiLocale(locale) ? '登录状态' : 'Status'}
                            </Text>
                            <Text size="sm">{auth?.status ?? '-'}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {isChineseDesktopUiLocale(locale) ? '当前角色' : 'Current Scope'}
                            </Text>
                            <Text size="sm">{currentUserLabel}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {isChineseDesktopUiLocale(locale) ? '消费模式' : 'Consume Mode'}
                            </Text>
                            <Text size="sm">{entitlementModeLabel}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {entitlementPrimaryLabel}
                            </Text>
                            <Text size="sm" className="quota-amount-display quota-amount-display--inline">
                              {quotaStatusBarDisplayValue}
                            </Text>
                          </Group>
                        </Stack>
                      </Card>
                      <Card withBorder>
                        <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '工作区状态' : 'Workspace State'}</Text>
                        <Stack gap={6} mt="sm">
                          <Text size="sm">{workspaceCopy.proxyMode}: {proxyModeDisplay}</Text>
                          <Text size="sm">{workspaceCopy.injection}: {workspaceCopy.seamPending}</Text>
                        </Stack>
                      </Card>
                    </>
                  ) : null}

                  {selectedSection === 'settings' ? (
                    <>
                      <Card withBorder>
                        <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '设置概览' : 'Settings Overview'}</Text>
                        <Stack gap="xs" mt="sm">
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {isChineseDesktopUiLocale(locale) ? '当前页面' : 'Current Page'}
                            </Text>
                            <Text size="sm">{currentSettingsLabel}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {isChineseDesktopUiLocale(locale) ? '版本' : 'Version'}
                            </Text>
                            <Text size="sm">{diagnostics?.appVersion ?? bridge.version}</Text>
                          </Group>
                        </Stack>
                      </Card>
                      <Card withBorder>
                        <Group justify="space-between" align="center">
                          <Box>
                            <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '诊断模式' : 'Diagnostic Mode'}</Text>
                            <Text size="sm" c="dimmed" mt={4}>
                              {isEngineeringModeEnabled
                                ? isChineseDesktopUiLocale(locale)
                                  ? '诊断工具已显示。'
                                  : 'Diagnostic tools are visible.'
                                : isChineseDesktopUiLocale(locale)
                                  ? '普通用户视图，不显示内部运行信息。'
                                  : 'User view. Internal runtime details are hidden.'}
                            </Text>
                          </Box>
                          <Badge color={isEngineeringModeEnabled ? 'blue' : 'gray'} variant="light">
                            {isEngineeringModeEnabled
                              ? isChineseDesktopUiLocale(locale)
                                ? '已开启'
                                : 'On'
                              : isChineseDesktopUiLocale(locale)
                                ? '关闭'
                                : 'Off'}
                          </Badge>
                        </Group>
                      </Card>
                      {isEngineeringModeEnabled ? (
                        <Card withBorder>
                          <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '诊断信息' : 'Diagnostics'}</Text>
                          <Stack gap={6} mt="sm">
                            <Text size="sm" c="dimmed">{workspaceCopy.proxyMode}: {proxyModeDisplay}</Text>
                            <Text size="sm" c="dimmed">{workspaceCopy.injection}: {workspaceCopy.seamPending}</Text>
                          </Stack>
                        </Card>
                      ) : null}
                    </>
                  ) : null}

                  {selectedSection === 'teams' ? (
                    <>
                      <Card withBorder>
                        <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '团队基本信息' : 'Team Basics'}</Text>
                        <Stack gap="xs" mt="sm">
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {isChineseDesktopUiLocale(locale) ? '当前团队' : 'Current Team'}
                            </Text>
                            <Text size="sm">{selectedTeam?.name ?? '-'}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {isChineseDesktopUiLocale(locale) ? '所有者' : 'Owner'}
                            </Text>
                            <Text size="sm">{selectedTeam?.ownerUsername || selectedTeam?.ownerUserId || '-'}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {isChineseDesktopUiLocale(locale) ? '成员数' : 'Members'}
                            </Text>
                            <Text size="sm">{selectedTeam?.memberCount ?? 0}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                              {isChineseDesktopUiLocale(locale) ? '我的角色' : 'My Role'}
                            </Text>
                            <Text size="sm">{selectedTeam ? selectedTeamRoleLabel : '-'}</Text>
                          </Group>
                        </Stack>
                      </Card>
                      <Card withBorder>
                        <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '团队权限' : 'Team Permissions'}</Text>
                        <Stack gap={6} mt="sm">
                          <Text size="sm">
                            {canManageSelectedTeam
                              ? isChineseDesktopUiLocale(locale)
                                ? '可添加和移除客户端成员'
                                : 'Can add and remove client members'
                              : isChineseDesktopUiLocale(locale)
                                ? '仅可查看所在团队'
                                : 'Can only view joined teams'}
                          </Text>
                          <Text size="sm">
                            {canManageSelectedTeamRoles
                              ? isChineseDesktopUiLocale(locale)
                                ? '可设置团队管理员'
                                : 'Can manage team administrators'
                              : isChineseDesktopUiLocale(locale)
                                ? '不可设置团队管理员'
                                : 'Cannot manage team administrators'}
                          </Text>
                          <Text size="sm" c="dimmed">
                            {isChineseDesktopUiLocale(locale)
                              ? '团队成员只能登录客户端，不能登录管理后台。'
                              : 'Team members can sign in to clients only, not admin web.'}
                          </Text>
                        </Stack>
                      </Card>
                    </>
                  ) : null}
                    </Stack>
                  </Box>
                </ScrollArea>
              )}
            </Box>
          </Box>

          <Box className="workspace-bottom-shell">
            <Box className="workspace-bottom-scroll">
              <Group className="workspace-statusbar" h="100%" wrap="nowrap" style={{ minWidth: 860 }}>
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
                  <Tooltip label={currentStatusBarUserTooltip} withArrow openDelay={120}>
                    <Box
                      className="workspace-statusbar__account"
                      data-authenticated={isAuthenticated ? 'true' : 'false'}
                      aria-label={currentStatusBarUserTooltip}
                    >
                      <span className="workspace-statusbar__account-icon" aria-hidden="true">
                        <IconUserCircle size={16} stroke={1.85} />
                      </span>
                      <Text span className="workspace-statusbar__value workspace-statusbar__account-name">
                        {currentStatusBarUsername}
                      </Text>
                    </Box>
                  </Tooltip>
                  <Text className="workspace-statusbar__separator" size="sm">|</Text>
                  <Tooltip label={isChineseDesktopUiLocale(locale) ? '点击配置代理' : 'Click to configure proxy'} withArrow openDelay={120}>
                    <button
                      type="button"
                      className="workspace-statusbar__item workspace-statusbar__button workspace-statusbar__proxy"
                      aria-label={isChineseDesktopUiLocale(locale) ? '打开代理设置' : 'Open proxy settings'}
                      onClick={() => openWorkbenchTool('proxy-management')}
                    >
                      <span className="workspace-statusbar__meta-icon" aria-hidden="true" title={isChineseDesktopUiLocale(locale) ? '代理' : 'Proxy'}>
                        <IconCloudNetwork size={16} stroke={1.85} />
                      </span>
                      <Text span className="workspace-statusbar__value">{proxyModeDisplay}</Text>
                    </button>
                  </Tooltip>
                  <Text className="workspace-statusbar__separator" size="sm">|</Text>
                  <Text
                    className="workspace-statusbar__item workspace-statusbar__version"
                    size="sm"
                    aria-label={`${copy.version} ${diagnostics?.appVersion ?? bridge.version}`}
                  >
                    <span className="workspace-statusbar__meta-icon" aria-hidden="true" title={copy.version}>
                      <IconPackage size={16} stroke={1.85} />
                    </span>
                    <Text span className="workspace-statusbar__value">{diagnostics?.appVersion ?? bridge.version}</Text>
                  </Text>
                </Group>

                <Group gap={10} wrap="nowrap" className="workspace-statusbar__segment">
                  <Tooltip label={<span style={{ whiteSpace: 'pre-line' }}>{quotaStatusBarInteractiveTooltip}</span>} withArrow openDelay={120}>
                    <button
                      type="button"
                      className="workspace-statusbar__quota"
                      data-tone={quotaStatusBarTone}
                      data-refreshing={quotaStatusBarRefreshState === 'refreshing' ? 'true' : undefined}
                      aria-label={quotaStatusBarInteractiveTooltip}
                      aria-busy={quotaStatusBarRefreshState === 'refreshing'}
                      aria-disabled={!isAuthenticated || quotaStatusBarRefreshState === 'refreshing'}
                      onClick={() => {
                        void refreshQuotaStatusBar('manual');
                      }}
                    >
                      <span className="workspace-statusbar__quota-scope-icon" aria-hidden="true" title={quotaStatusBarScopeLabel}>
                        {quotaStatusBarScopeIcon}
                      </span>
                      <Text span className="workspace-statusbar__value workspace-statusbar__quota-value">
                        {quotaStatusBarDisplayValue}
                      </Text>
                      {quotaStatusBarCountdownShort ? (
                        <Text span className="workspace-statusbar__countdown" aria-hidden="true">
                          {quotaStatusBarCountdownShort}
                        </Text>
                      ) : null}
                    </button>
                  </Tooltip>
                  {whatsappCurrentConversationDuplicateFanVisibleCount > 0 ? (
                    <>
                      <Text className="workspace-statusbar__separator" size="sm">|</Text>
                      <Tooltip label={`查看 ${whatsappCurrentConversationDuplicateFanVisibleCount} 条重粉记录`} withArrow openDelay={120}>
                        <button
                          type="button"
                          className="workspace-statusbar__item workspace-statusbar__duplicate-fan"
                          aria-label={`查看 ${whatsappCurrentConversationDuplicateFanVisibleCount} 条重粉记录`}
                          onClick={() => openWhatsAppDuplicateFanDetailWindow(
                            whatsappCurrentConversationDuplicateFan,
                            whatsappCurrentConversationDuplicateFanLookup?.normalizedValue
                          )}
                        >
                          <span className="workspace-statusbar__meta-icon workspace-statusbar__duplicate-fan-icon" aria-hidden="true">
                            <WhatsAppDuplicateFanIcon size={16} />
                          </span>
                          <Text span className="workspace-statusbar__value">重粉 {whatsappCurrentConversationDuplicateFanVisibleCount}</Text>
                        </button>
                      </Tooltip>
                    </>
                  ) : null}
                </Group>

                <Group gap={10} wrap="nowrap" className="workspace-statusbar__segment">
                  {showStatusBarInjection ? (
                    <>
                      <Tooltip label={statusBarInjectionTooltip} withArrow openDelay={120}>
                        <Text
                          className="workspace-statusbar__item workspace-statusbar__injection"
                          size="sm"
                          aria-label={`${workspaceCopy.injection} ${statusBarInjectionValue}: ${statusBarInjectionTooltip}`}
                        >
                          <span className="workspace-statusbar__meta-icon" aria-hidden="true" title={workspaceCopy.injection}>
                            <IconPlugConnected size={16} stroke={1.85} />
                          </span>
                          <Text span className="workspace-statusbar__value">
                            {statusBarInjectionValue}
                          </Text>
                        </Text>
                      </Tooltip>
                      <Text className="workspace-statusbar__separator" size="sm">|</Text>
                    </>
                  ) : null}
                  <Group gap={4} wrap="nowrap" className="workspace-statusbar__zoom">
                    <UnstyledButton
                      type="button"
                      className="workspace-statusbar__zoom-button"
                      aria-label={isChineseDesktopUiLocale(locale) ? '缩小工作区' : 'Zoom out workspace'}
                      disabled={isWorkspaceZoomDisabled || workspaceZoomFactor <= MIN_WORKSPACE_ZOOM_FACTOR}
                      onClick={() => handleWorkspaceZoomStep(-0.1)}
                    >
                      -
                    </UnstyledButton>
                    <UnstyledButton
                      type="button"
                      className="workspace-statusbar__zoom-value"
                      aria-label={isChineseDesktopUiLocale(locale) ? '重置工作区缩放' : 'Reset workspace zoom'}
                      disabled={isWorkspaceZoomDisabled || workspaceZoomFactor === DEFAULT_WORKSPACE_ZOOM_FACTOR}
                      onClick={handleWorkspaceZoomReset}
                    >
                      {Math.round(workspaceZoomFactor * 100)}%
                    </UnstyledButton>
                    <UnstyledButton
                      type="button"
                      className="workspace-statusbar__zoom-button"
                      aria-label={isChineseDesktopUiLocale(locale) ? '放大工作区' : 'Zoom in workspace'}
                      disabled={isWorkspaceZoomDisabled || workspaceZoomFactor >= MAX_WORKSPACE_ZOOM_FACTOR}
                      onClick={() => handleWorkspaceZoomStep(0.1)}
                    >
                      +
                    </UnstyledButton>
                  </Group>
                </Group>
              </Group>
            </Box>
          </Box>
        </Box>
        </Box>
      <ThemedModal
        theme={colorMode}
        opened={supportModalOpen}
        onClose={() => setSupportModalOpen(false)}
        title={isChineseDesktopUiLocale(locale) ? '反馈' : 'Support'}
        size="lg"
        centered
        classNames={{ root: 'support-feedback-modal' }}
      >
        <Tabs value={supportActiveTab} onChange={(value) => setSupportActiveTab(value === 'tickets' ? 'tickets' : 'create')}>
          <Tabs.List>
            <Tabs.Tab value="create">{isChineseDesktopUiLocale(locale) ? '提交' : 'Submit'}</Tabs.Tab>
            <Tabs.Tab value="tickets">{isChineseDesktopUiLocale(locale) ? '记录' : 'Tickets'}</Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="create" pt="md">
            <Stack gap="md" className="support-feedback-form">
              <Select
                label={isChineseDesktopUiLocale(locale) ? '类型' : 'Type'}
                data={supportTicketTypeOptions}
                value={supportDraftType}
                onChange={(value) => setSupportDraftType((value as DesktopSupportTicketTypeV1 | null) ?? 'feedback')}
                classNames={themedFieldClassNames}
                allowDeselect={false}
              />
              <TextInput
                label={isChineseDesktopUiLocale(locale) ? '标题' : 'Title'}
                value={supportDraftTitle}
                onChange={(event) => setSupportDraftTitle(event.currentTarget.value)}
                placeholder={isChineseDesktopUiLocale(locale) ? '简要描述问题或建议' : 'Briefly describe the issue or suggestion'}
                classNames={themedFieldClassNames}
              />
              <Textarea
                label={isChineseDesktopUiLocale(locale) ? '内容' : 'Description'}
                value={supportDraftDescription}
                onChange={(event) => setSupportDraftDescription(event.currentTarget.value)}
                placeholder={isChineseDesktopUiLocale(locale) ? '补充复现步骤、期望结果或影响范围' : 'Add steps, expected result, or impact'}
                minRows={5}
                autosize
                classNames={themedFieldClassNames}
              />
              <Paper withBorder className="support-feedback-attachments">
                <Group justify="space-between" align="center" gap="sm" wrap="nowrap">
                  <Stack gap={2}>
                    <Text size="sm" fw={700}>{isChineseDesktopUiLocale(locale) ? '附件' : 'Attachments'}</Text>
                    <Text size="sm" c="dimmed">
                      {isChineseDesktopUiLocale(locale)
                        ? '支持图片、PDF、日志和压缩包，最多 10 个。'
                        : 'Images, PDF, logs, and zip files. Up to 10.'}
                    </Text>
                  </Stack>
                  <Button
                    size="xs"
                    variant="default"
                    leftSection={<IconPaperclip size={14} />}
                    disabled={supportSubmitting || supportDraftAttachments.length >= 10}
                    onClick={() => void handleSelectSupportAttachments()}
                  >
                    {isChineseDesktopUiLocale(locale) ? '添加' : 'Add'}
                  </Button>
                </Group>
                {supportDraftAttachments.length > 0 ? (
                  <Stack gap={6} mt="sm" className="support-feedback-attachment-list">
                    {supportDraftAttachments.map((attachment) => (
                      <Group
                        key={attachment.id}
                        justify="space-between"
                        align="center"
                        gap="sm"
                        wrap="nowrap"
                        className="support-feedback-attachment-row"
                      >
                        <Box className="support-feedback-attachment-row__main">
                          <Text size="sm" fw={700} truncate>{attachment.fileName}</Text>
                          <Text size="xs" c="dimmed">
                            {attachment.contentType} · {formatSupportAttachmentSize(attachment.sizeBytes)}
                          </Text>
                        </Box>
                        <ActionIcon
                          size="sm"
                          variant="subtle"
                          color="gray"
                          aria-label={isChineseDesktopUiLocale(locale) ? '移除附件' : 'Remove attachment'}
                          onClick={() => handleRemoveSupportAttachment(attachment.id)}
                        >
                          <IconX size={14} />
                        </ActionIcon>
                      </Group>
                    ))}
                  </Stack>
                ) : null}
              </Paper>
              {supportError ? <Text c="red" size="sm">{supportError}</Text> : null}
              <Group justify="flex-end" gap="sm">
                <Button variant="default" onClick={() => setSupportModalOpen(false)}>
                  {isChineseDesktopUiLocale(locale) ? '取消' : 'Cancel'}
                </Button>
                <Button
                  leftSection={<IconLifebuoy size={16} />}
                  loading={supportSubmitting}
                  disabled={!supportDraftTitle.trim() || !supportDraftDescription.trim()}
                  onClick={() => void handleSubmitSupportTicket()}
                >
                  {isChineseDesktopUiLocale(locale) ? '提交反馈' : 'Submit'}
                </Button>
              </Group>
            </Stack>
          </Tabs.Panel>
          <Tabs.Panel value="tickets" pt="md">
            <Stack gap="sm">
              <Group justify="space-between" align="center">
                <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '我的反馈' : 'My tickets'}</Text>
                <Button size="xs" variant="default" loading={supportLoadingTickets} onClick={() => void loadSupportTickets()}>
                  {isChineseDesktopUiLocale(locale) ? '刷新' : 'Refresh'}
                </Button>
              </Group>
              {supportError ? <Text c="red" size="sm">{supportError}</Text> : null}
              <Box className="support-ticket-list">
                {(supportTickets?.items ?? []).length === 0 ? (
                  <Text c="dimmed" size="sm">
                    {supportLoadingTickets
                      ? isChineseDesktopUiLocale(locale) ? '正在加载...' : 'Loading...'
                      : isChineseDesktopUiLocale(locale) ? '暂无反馈记录' : 'No support tickets yet'}
                  </Text>
                ) : (
                  (supportTickets?.items ?? []).map((ticket) => (
                    <button
                      key={ticket.id}
                      type="button"
                      className="support-ticket-row"
                      data-active={supportSelectedTicket?.ticket.id === ticket.id ? 'true' : undefined}
                      onClick={() => void handleOpenSupportTicket(ticket.id)}
                    >
                      <span className="support-ticket-row__main">
                        <span className="support-ticket-row__title">{ticket.title}</span>
                        <span className="support-ticket-row__meta">{ticket.ticketNo || ticket.id}</span>
                      </span>
                      <Badge variant="light">{resolveSupportTicketStatusLabel(ticket.status)}</Badge>
                    </button>
                  ))
                )}
              </Box>
              {supportSelectedTicket ? (
                <Paper withBorder className="support-ticket-detail">
                  <Group justify="space-between" align="center">
                    <Text fw={800}>{supportSelectedTicket.ticket.title}</Text>
                    <Badge>{resolveSupportTicketStatusLabel(supportSelectedTicket.ticket.status)}</Badge>
                  </Group>
                  <Stack gap="xs" mt="sm">
                    {supportSelectedTicket.messages.map((message) => (
                      <Box
                        key={message.id}
                        className="support-ticket-message"
                        data-sender={message.senderType === 'support' ? 'support' : 'user'}
                      >
                        <Text size="sm">{message.content}</Text>
                        <Text size="xs" c="dimmed">{message.createdAt}</Text>
                      </Box>
                    ))}
                  </Stack>
                  <Stack gap="xs" mt="md" className="support-ticket-reply">
                    <Textarea
                      label={isChineseDesktopUiLocale(locale) ? '补充说明' : 'Add reply'}
                      value={supportReplyDraft}
                      onChange={(event) => setSupportReplyDraft(event.currentTarget.value)}
                      placeholder={isChineseDesktopUiLocale(locale) ? '继续补充问题、截图说明或处理结果反馈' : 'Add details or follow-up feedback'}
                      minRows={3}
                      autosize
                      classNames={themedFieldClassNames}
                    />
                    <Group justify="flex-end">
                      <Button
                        size="xs"
                        loading={supportReplySubmitting}
                        disabled={!supportReplyDraft.trim()}
                        onClick={() => void handleSubmitSupportReply()}
                      >
                        {isChineseDesktopUiLocale(locale) ? '发送补充' : 'Send reply'}
                      </Button>
                    </Group>
                  </Stack>
                </Paper>
              ) : null}
            </Stack>
          </Tabs.Panel>
        </Tabs>
      </ThemedModal>
      <ThemedModal
        theme={colorMode}
        opened={isTagCenterGroupModalOpen}
        onClose={closeTagCenterAddGroupModal}
        title={isChineseDesktopUiLocale(locale) ? '新增标签分组' : 'Add Tag Group'}
        size="sm"
        centered
      >
        <form className="tag-center-group-form" onSubmit={handleTagCenterCreateGroup}>
          <Stack gap="md">
            <TextInput
              label={isChineseDesktopUiLocale(locale) ? '分组名称' : 'Group name'}
              value={tagCenterGroupDraft.label}
              onChange={(event) =>
                setTagCenterGroupDraft((current) => ({
                  ...current,
                  label: event.currentTarget.value
                }))
              }
              classNames={themedFieldClassNames}
              autoFocus
              required
            />
            <TextInput
              label="Key"
              description={isChineseDesktopUiLocale(locale) ? '用于保存到 schema，留空会按分组名称自动生成。' : 'Stored in the schema. Leave empty to generate from the group name.'}
              value={tagCenterGroupDraft.key}
              onChange={(event) =>
                setTagCenterGroupDraft((current) => ({
                  ...current,
                  key: normalizeTagCenterKey(event.currentTarget.value, current.label || 'group')
                }))
              }
              classNames={themedFieldClassNames}
            />
            <Group justify="flex-end" gap="sm" wrap="nowrap">
              <Button type="button" variant="default" onClick={closeTagCenterAddGroupModal}>
                {isChineseDesktopUiLocale(locale) ? '取消' : 'Cancel'}
              </Button>
              <Button type="submit" disabled={!tagCenterGroupDraft.label.trim()}>
                {isChineseDesktopUiLocale(locale) ? '添加分组' : 'Add group'}
              </Button>
            </Group>
          </Stack>
        </form>
      </ThemedModal>
      <ThemedModal
        theme={colorMode}
        opened={Boolean(announcementModalItem)}
        onClose={closeAnnouncementContentModal}
        title={isChineseDesktopUiLocale(locale) ? '公告详情' : 'Announcement detail'}
        size="lg"
        centered
      >
        <AnnouncementContent
          item={announcementModalItem}
          locale={copyLocale}
          variant="modal"
          emptyTitle={isChineseDesktopUiLocale(locale) ? '公告不存在或已过期' : 'Announcement unavailable'}
          emptyDescription={isChineseDesktopUiLocale(locale) ? '可以从顶部公告中心查看其它公告。' : 'Open the announcement center for other announcements.'}
          onDismiss={handleAnnouncementModalDismiss}
          onAction={handleAnnouncementModalAction}
        />
      </ThemedModal>
      <Modal
        opened={isNetworkLogOpen}
        onClose={() => setIsNetworkLogOpen(false)}
        title={isChineseDesktopUiLocale(locale) ? '网络请求日志' : 'Network Request Logs'}
        size="92vw"
        centered
        className="network-log-modal"
      >
        {isNetworkLogOpen ? <Stack gap="md">
          <Group justify="space-between" align="center" gap="sm">
            <Group gap={6} wrap="wrap">
              {NETWORK_LOG_FILTERS.map((item) => (
                <Button
                  key={item.id}
                  size="xs"
                  variant={networkLogFilter === item.id ? 'filled' : 'light'}
                  onClick={() => {
                    setNetworkLogFilter(item.id);
                    setSelectedNetworkLogId(null);
                  }}
                >
                  {isChineseDesktopUiLocale(locale) ? item.zh : item.en}
                </Button>
              ))}
            </Group>
            <Group gap="xs" wrap="nowrap">
              <Badge color={networkLogSnapshot?.enabled === false ? 'gray' : 'blue'} variant="light">
                {networkLogSnapshot?.enabled === false
                  ? isChineseDesktopUiLocale(locale)
                    ? '已暂停'
                    : 'Paused'
                  : isChineseDesktopUiLocale(locale)
                    ? '记录中'
                    : 'Recording'}
              </Badge>
              <Button
                size="xs"
                variant="default"
                onClick={() => {
                  void bridge.setNetworkLogEnabled({ enabled: !(networkLogSnapshot?.enabled ?? true) }).then(setNetworkLogSnapshot);
                }}
              >
                {networkLogSnapshot?.enabled === false
                  ? isChineseDesktopUiLocale(locale)
                    ? '继续'
                    : 'Resume'
                  : isChineseDesktopUiLocale(locale)
                    ? '暂停'
                    : 'Pause'}
              </Button>
              <Button
                size="xs"
                variant="default"
                onClick={() => {
                  void bridge.getNetworkLogSnapshot().then(setNetworkLogSnapshot);
                }}
              >
                {isChineseDesktopUiLocale(locale) ? '刷新' : 'Refresh'}
              </Button>
              <Button
                size="xs"
                color="red"
                variant="light"
                onClick={() => {
                  setSelectedNetworkLogId(null);
                  void bridge.clearNetworkLogs().then(setNetworkLogSnapshot);
                }}
              >
                {isChineseDesktopUiLocale(locale) ? '清空' : 'Clear'}
              </Button>
            </Group>
          </Group>

          <TextInput
            value={networkLogSearch}
            onChange={(event) => setNetworkLogSearch(event.currentTarget.value)}
            placeholder={isChineseDesktopUiLocale(locale) ? '搜索 URL / 服务 / 状态 / traceId / correlationId' : 'Search URL / service / status / traceId / correlationId'}
          />

          <Box className="network-log-modal__grid">
            <ScrollArea className="network-log-modal__list" h={460}>
              <Stack gap={6}>
                {visibleNetworkLogEntries.length > 0 ? (
                  visibleNetworkLogEntries.map((entry) => (
                    <UnstyledButton
                      key={entry.id}
                      className="network-log-row"
                      data-selected={selectedNetworkLogEntry?.id === entry.id ? 'true' : undefined}
                      data-failed={isNetworkLogFailed(entry) ? 'true' : undefined}
                      onClick={() => setSelectedNetworkLogId(entry.id)}
                    >
                      <Group justify="space-between" wrap="nowrap" align="flex-start">
                        <Stack gap={4} style={{ minWidth: 0, flex: 1 }}>
                          <Group gap={6} wrap="nowrap">
                            <Badge size="xs" color={entry.channel === 'host' ? 'blue' : 'gray'} variant="light">
                              {resolveNetworkLogChannelLabel(entry.channel, locale)}
                            </Badge>
                            <Badge size="xs" color={isNetworkLogFailed(entry) ? 'red' : 'green'} variant="light">
                              {entry.status ?? (entry.error ? 'ERR' : '-')}
                            </Badge>
                            <Text size="xs" c="dimmed">
                              {formatNetworkLogTime(entry.startedAt)}
                            </Text>
                          </Group>
                          <Text size="sm" fw={700} truncate>
                            {entry.method} {resolveNetworkLogSourceLabel(entry, locale)}
                          </Text>
                          <Text size="xs" c="dimmed" truncate>
                            {entry.url}
                          </Text>
                          {entry.error ? (
                            <Text size="xs" c="red" truncate>
                              {entry.error}
                            </Text>
                          ) : null}
                        </Stack>
                        <Text size="xs" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
                          {entry.durationMs ?? '-'} ms
                        </Text>
                      </Group>
                    </UnstyledButton>
                  ))
                ) : (
                  <Paper withBorder p="md">
                    <Text size="sm" c="dimmed">
                      {isChineseDesktopUiLocale(locale) ? '暂无符合条件的网络日志' : 'No matching network logs'}
                    </Text>
                  </Paper>
                )}
              </Stack>
            </ScrollArea>

            <Paper withBorder className="network-log-modal__detail">
              <Group justify="space-between" align="center" mb="sm" className="network-log-modal__detail-toolbar">
                <Switch
                  size="sm"
                  checked={networkLogRedactionEnabled}
                  onChange={(event) => setNetworkLogRedactionEnabled(event.currentTarget.checked)}
                  label={isChineseDesktopUiLocale(locale) ? '脱敏' : 'Redact'}
                  description={isChineseDesktopUiLocale(locale) ? '展示和复制同步隐藏敏感字段' : 'Hide sensitive fields in view and copy'}
                />
                <Button size="xs" variant="filled" disabled={!visibleNetworkLogEntry} onClick={() => void handleCopyNetworkLogDetail()}>
                  {isChineseDesktopUiLocale(locale) ? '复制' : 'Copy'}
                </Button>
              </Group>

              <Tabs
                value={networkLogActiveTab}
                onChange={(value) => setNetworkLogActiveTab((value as NetworkLogDetailTab | null) ?? 'overview')}
                className="network-log-modal__tabs"
              >
                <Tabs.List>
                  {NETWORK_LOG_DETAIL_TABS.map((item) => (
                    <Tabs.Tab key={item.id} value={item.id}>
                      {isChineseDesktopUiLocale(locale) ? item.zh : item.en}
                    </Tabs.Tab>
                  ))}
                </Tabs.List>

                <Tabs.Panel value="overview" pt="sm">
                  <ScrollArea h={350}>
                    {visibleNetworkLogEntry ? (
                      <Stack gap={0} className="network-log-modal__kv">
                        {visibleNetworkLogOverviewRows.map((row) => (
                          <Group key={row.label} className="network-log-modal__kv-row" align="flex-start" wrap="nowrap">
                            <Text className="network-log-modal__kv-label">{row.label}</Text>
                            <Text className="network-log-modal__kv-value">{formatNetworkLogValue(row.value, locale)}</Text>
                          </Group>
                        ))}
                      </Stack>
                    ) : (
                      <Text size="sm" c="dimmed">
                        {isChineseDesktopUiLocale(locale) ? '选择一条请求查看详情' : 'Select a request to inspect details'}
                      </Text>
                    )}
                  </ScrollArea>
                </Tabs.Panel>

                <Tabs.Panel value="request" pt="sm">
                  <ScrollArea h={350}>
                    {visibleNetworkLogEntry && visibleNetworkLogUrl ? (
                      <Stack gap="sm">
                        <Stack gap={0} className="network-log-modal__kv">
                          {[
                            { label: isChineseDesktopUiLocale(locale) ? '方法' : 'Method', value: visibleNetworkLogEntry.method },
                            { label: 'URL', value: visibleNetworkLogUrl.href },
                            { label: 'Origin', value: visibleNetworkLogUrl.origin },
                            { label: isChineseDesktopUiLocale(locale) ? '路径' : 'Path', value: visibleNetworkLogUrl.path }
                          ].map((row) => (
                            <Group key={row.label} className="network-log-modal__kv-row" align="flex-start" wrap="nowrap">
                              <Text className="network-log-modal__kv-label">{row.label}</Text>
                              <Text className="network-log-modal__kv-value">{formatNetworkLogValue(row.value, locale)}</Text>
                            </Group>
                          ))}
                        </Stack>
                        <Box>
                          <Text size="xs" fw={700} mb={6}>
                            {isChineseDesktopUiLocale(locale) ? 'Query 参数' : 'Query Params'}
                          </Text>
                          {visibleNetworkLogUrl.query.length > 0 ? (
                            <Stack gap={0} className="network-log-modal__kv">
                              {visibleNetworkLogUrl.query.map((item) => (
                                <Group key={`${item.key}:${item.value}`} className="network-log-modal__kv-row" align="flex-start" wrap="nowrap">
                                  <Text className="network-log-modal__kv-label">{item.key}</Text>
                                  <Text className="network-log-modal__kv-value">{item.value}</Text>
                                </Group>
                              ))}
                            </Stack>
                          ) : (
                            <Text size="xs" c="dimmed">
                              {isChineseDesktopUiLocale(locale) ? '无 Query 参数' : 'No query params'}
                            </Text>
                          )}
                        </Box>
                        <Box>
                          <Text size="xs" fw={700} mb={6}>
                            {isChineseDesktopUiLocale(locale) ? '请求头' : 'Request Headers'}
                          </Text>
                          <pre className="network-log-modal__code-block">
                            {formatNetworkLogJson(visibleNetworkLogEntry.requestHeaders)}
                          </pre>
                        </Box>
                        <Box>
                          <Group gap={6} mb={6}>
                            <Text size="xs" fw={700}>
                              {isChineseDesktopUiLocale(locale) ? '请求体 Preview' : 'Request Body Preview'}
                            </Text>
                            {visibleNetworkLogEntry.requestBodyTruncated ? (
                              <Badge size="xs" color="yellow" variant="light">
                                {isChineseDesktopUiLocale(locale) ? '已截断' : 'Truncated'}
                              </Badge>
                            ) : null}
                          </Group>
                          <pre className="network-log-modal__code-block">
                            {formatNetworkLogPreview(visibleNetworkLogEntry.requestBodyPreview, locale)}
                          </pre>
                        </Box>
                      </Stack>
                    ) : (
                      <Text size="sm" c="dimmed">
                        {isChineseDesktopUiLocale(locale) ? '选择一条请求查看详情' : 'Select a request to inspect details'}
                      </Text>
                    )}
                  </ScrollArea>
                </Tabs.Panel>

                <Tabs.Panel value="response" pt="sm">
                  <ScrollArea h={350}>
                    {visibleNetworkLogEntry ? (
                      <Stack gap="sm">
                        <Stack gap={0} className="network-log-modal__kv">
                          {[
                            { label: isChineseDesktopUiLocale(locale) ? '状态' : 'Status', value: visibleNetworkLogEntry.status ?? (visibleNetworkLogEntry.error ? 'ERR' : '-') },
                            { label: isChineseDesktopUiLocale(locale) ? '是否成功' : 'OK', value: visibleNetworkLogEntry.ok },
                            {
                              label: isChineseDesktopUiLocale(locale) ? '耗时' : 'Duration',
                              value:
                                visibleNetworkLogEntry.durationMs === undefined
                                  ? undefined
                                  : `${visibleNetworkLogEntry.durationMs} ms`
                            },
                            { label: isChineseDesktopUiLocale(locale) ? '错误' : 'Error', value: visibleNetworkLogEntry.error }
                          ].map((row) => (
                            <Group key={row.label} className="network-log-modal__kv-row" align="flex-start" wrap="nowrap">
                              <Text className="network-log-modal__kv-label">{row.label}</Text>
                              <Text className="network-log-modal__kv-value">{formatNetworkLogValue(row.value, locale)}</Text>
                            </Group>
                          ))}
                        </Stack>
                        <Box>
                          <Text size="xs" fw={700} mb={6}>
                            {isChineseDesktopUiLocale(locale) ? '响应头' : 'Response Headers'}
                          </Text>
                          <pre className="network-log-modal__code-block">
                            {formatNetworkLogJson(visibleNetworkLogEntry.responseHeaders)}
                          </pre>
                        </Box>
                        <Box>
                          <Group gap={6} mb={6}>
                            <Text size="xs" fw={700}>
                              {isChineseDesktopUiLocale(locale) ? '响应体 Preview' : 'Response Body Preview'}
                            </Text>
                            {visibleNetworkLogEntry.responseBodyTruncated ? (
                              <Badge size="xs" color="yellow" variant="light">
                                {isChineseDesktopUiLocale(locale) ? '已截断' : 'Truncated'}
                              </Badge>
                            ) : null}
                          </Group>
                          <pre className="network-log-modal__code-block">
                            {formatNetworkLogPreview(visibleNetworkLogEntry.responseBodyPreview, locale)}
                          </pre>
                        </Box>
                      </Stack>
                    ) : (
                      <Text size="sm" c="dimmed">
                        {isChineseDesktopUiLocale(locale) ? '选择一条请求查看详情' : 'Select a request to inspect details'}
                      </Text>
                    )}
                  </ScrollArea>
                </Tabs.Panel>

                <Tabs.Panel value="trace" pt="sm">
                  <ScrollArea h={350}>
                    {visibleNetworkLogEntry ? (
                      <Stack gap={0} className="network-log-modal__kv">
                        {visibleNetworkLogTraceRows.map((row) => (
                          <Group key={row.label} className="network-log-modal__kv-row" align="flex-start" wrap="nowrap">
                            <Text className="network-log-modal__kv-label">{row.label}</Text>
                            <Text className="network-log-modal__kv-value">{formatNetworkLogValue(row.value, locale)}</Text>
                          </Group>
                        ))}
                      </Stack>
                    ) : (
                      <Text size="sm" c="dimmed">
                        {isChineseDesktopUiLocale(locale) ? '选择一条请求查看详情' : 'Select a request to inspect details'}
                      </Text>
                    )}
                  </ScrollArea>
                </Tabs.Panel>

                <Tabs.Panel value="raw" pt="sm">
                  <ScrollArea h={350}>
                    <pre className="network-log-modal__code-block">
                      {buildNetworkLogDetailJson(visibleNetworkLogEntry, locale)}
                    </pre>
                  </ScrollArea>
                </Tabs.Panel>
              </Tabs>
            </Paper>
          </Box>
        </Stack> : null}
      </Modal>
      <Modal
        opened={isChangePasswordOpen}
        onClose={closeChangePasswordModal}
        title={isChineseDesktopUiLocale(locale) ? '修改登录密码' : 'Change login password'}
        centered
        withCloseButton={!changePasswordSubmitting}
      >
        <Stack gap="md">
          <Text size="sm" c="dimmed">
            {isChineseDesktopUiLocale(locale)
              ? '请输入当前密码并设置新密码。修改成功后当前会话保持登录。'
              : 'Enter your current password and set a new one. The current session stays signed in after success.'}
          </Text>
          <TextInput
            label={isChineseDesktopUiLocale(locale) ? '当前密码' : 'Current password'}
            type="password"
            autoComplete="current-password"
            value={changePasswordCurrent}
            disabled={changePasswordSubmitting}
            onChange={(event) => setChangePasswordCurrent(event.currentTarget.value)}
          />
          <TextInput
            label={isChineseDesktopUiLocale(locale) ? '新密码' : 'New password'}
            type="password"
            autoComplete="new-password"
            value={changePasswordNext}
            disabled={changePasswordSubmitting}
            onChange={(event) => setChangePasswordNext(event.currentTarget.value)}
          />
          <TextInput
            label={isChineseDesktopUiLocale(locale) ? '确认新密码' : 'Confirm new password'}
            type="password"
            autoComplete="new-password"
            value={changePasswordConfirm}
            disabled={changePasswordSubmitting}
            onChange={(event) => setChangePasswordConfirm(event.currentTarget.value)}
          />
          {changePasswordError ? (
            <Text size="sm" c="red">
              {changePasswordError}
            </Text>
          ) : null}
          <Group justify="flex-end" gap="sm">
            <Button variant="default" disabled={changePasswordSubmitting} onClick={closeChangePasswordModal}>
              {isChineseDesktopUiLocale(locale) ? '取消' : 'Cancel'}
            </Button>
            <Button loading={changePasswordSubmitting} onClick={() => void handleChangePasswordSubmit()}>
              {isChineseDesktopUiLocale(locale) ? '保存新密码' : 'Save password'}
            </Button>
          </Group>
        </Stack>
      </Modal>
      <Modal
        opened={isLogoutConfirmOpen}
        onClose={() => {
          if (!isLogoutSubmitting) {
            setIsLogoutConfirmOpen(false);
          }
        }}
        title={
          isChineseDesktopUiLocale(locale)
            ? `确认退出 ${effectiveClientTitle}？`
            : `Log out of ${effectiveClientTitle}?`
        }
        centered
        withCloseButton={!isLogoutSubmitting}
      >
        <Stack gap="md">
          <Text size="sm" c="dimmed">
            {isChineseDesktopUiLocale(locale)
              ? `退出后会清理当前登录状态，并返回 ${effectiveClientTitle} 登录页。`
              : `This will clear the current session and return to the ${effectiveClientTitle} sign-in page.`}
          </Text>
          <Group justify="flex-end" gap="sm">
            <Button
              variant="default"
              disabled={isLogoutSubmitting}
              onClick={() => setIsLogoutConfirmOpen(false)}
            >
              {workspaceCopy.logoutConfirmCancel}
            </Button>
            <Button
              color="red"
              loading={isLogoutSubmitting}
              onClick={() => void handleConfirmLogout()}
            >
              {workspaceCopy.logoutConfirmConfirm}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </main>
  );
}
