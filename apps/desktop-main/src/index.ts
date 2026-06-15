import { app, BrowserView, BrowserWindow, clipboard, dialog, ipcMain, nativeImage, nativeTheme, net, protocol, session, shell, webContents, type BrowserWindowConstructorOptions, type MessageBoxOptions, type Session, type WebContents } from 'electron';
import { Buffer } from 'node:buffer';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { Resolver, lookup } from 'node:dns/promises';
import { existsSync } from 'node:fs';
import { mkdir, readFile, statfs, unlink, writeFile } from 'node:fs/promises';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import type {
  HostPluginExecutionIssueSnapshot,
  HostPluginExecutionPlatformSnapshot,
  HostPluginExecutionSnapshot,
  HostPluginObservedIdentitySnapshot,
  HostPluginObservedPlatformSnapshot,
  HostRuntimeSnapshot
} from '@kt4/host-core';
import { createHostRuntimeSkeleton, type HostPluginResolutionSnapshot, type HostRuntimeContext } from '@kt4/host-core';
import {
  createAuthClient,
  createAssetClient,
  createContactProfileClient,
  createConsumptionModeClient,
  createEntitlementClient,
  createQuickPhraseClient,
  createAnnouncementClient,
  createSupportClient,
  createDuplicateFanClient,
  buildKt4PrivateEventMirrorPayload,
  createPluginControlClient,
  createPrivateServiceClient,
  createRegistryClient,
  createDeviceRuntimeClient,
  businessDnsFetch,
  clearBusinessDnsAddressFamilyPreferences,
  getBusinessDnsRuntimePreference,
  probeBusinessDnsProviders,
  sanitizeHttpHeaders,
  setBusinessDnsAddressFamilyPreference,
  setBusinessDnsProbeHostnames,
  setBusinessDnsRuntimePreference,
  setCommunicationNetworkLogObserver,
  type AssetServiceAuthContext,
  type DeviceRuntimeDiagnosticReportRequest,
  type DeviceRuntimeCommandStatusReport,
  type DeviceRuntimeCommandView,
  type DeviceRuntimeEffectiveKeepAliveConfig,
  type DeviceRuntimeSummary,
  type PrivateServiceClient
} from '@kt4/communication';
import { createConversationPipelineSkeleton } from '@kt4/conversation-pipeline';
import { createDebugAgentSkeleton } from '@kt4/debug-agent';
import type {
  AnnouncementLocaleV1,
  ConversationArchiveQueryAssetUploadQueueInputV1,
  DesktopUiLocale,
  ConversationArchiveQueryAssetUploadQueueResultV1,
  ConversationArchiveQueryConversationContextInputV1,
  ConversationArchiveQueryConversationMessageRowV1,
  ConversationArchiveQueryConversationContextResultV1,
  ConversationArchiveOpenConversationQueryInputV1,
  ConversationArchiveOpenConversationResultV1,
  ConversationTranslationArchiveRecordV1,
  ComposerTranslationChannelV1,
  ConversationTranslationPreviewContextRequestV1,
  ConversationTranslationPreviewContextV1,
  ConversationTranslationPreviewLanguageSelectionRequestV1,
  ConversationTranslationPreviewLanguageSelectionResultV1,
  ConversationTranslationPreviewProviderSelectionRequestV1,
  ConversationTranslationPreviewProviderSelectionResultV1,
  CreateContactProfileRequestV1,
  ContactProfileAccountV1,
  ContactProfileAccountSnapshotV1,
  ContactProfileDetailV1,
  ContactProfileFieldSchemaSetV1,
  ContactProfileListRequestV1,
  ContactProfileListItemV1,
  ContactProfileListResponseV1,
  ContactProfileSyncStatusV1,
  PatchContactProfileRequestV1,
  ConversationEventV1,
  DesktopAuthSnapshotV1,
  DesktopAppUpdatePackageV1,
  DesktopAppUpdateStateV1,
  DesktopBusinessDnsModeV1,
  DesktopBusinessDnsProviderIdV1,
  DesktopLoginNetworkAddressFamilyV1,
  DesktopLoginNetworkProbeErrorKindV1,
  DesktopSupportLocalAttachmentInputV1,
  DesktopDuplicateFanApplyDecisionRequestV1,
  DesktopDuplicateFanApplyDecisionResponseV1,
  DesktopDuplicateFanBatchCheckRequestV1,
  DesktopDuplicateFanBatchCheckResponseV1,
  DesktopDuplicateFanBatchInputItemV1,
  DesktopDuplicateFanBatchMatchV1,
  DesktopDuplicateFanBatchResultItemV1,
  DesktopDuplicateFanCheckRequestV1,
  DesktopDuplicateFanCheckResponseV1,
  DesktopDuplicateFanWorkbenchBatchDetailV1,
  DesktopDuplicateFanWorkbenchImportRequestV1,
  DesktopDuplicateFanWorkbenchRestoreBatchRequestV1,
  DesktopDuplicateFanWorkbenchRunRequestV1,
  DesktopDuplicateFanWorkbenchSnapshotV1,
  DefaultTranslationChannelV1,
  DesktopValidContactAccountBindingListResponseV1,
  DesktopValidContactAccountBindingV1,
  DesktopValidContactAddedContactListRequestV1,
  DesktopValidContactAddedContactListResponseV1,
  DesktopValidContactBindableTicketListRequestV1,
  DesktopValidContactBindableTicketListResponseV1,
  DesktopValidContactTicketStatsTreeResponseV1,
  DesktopValidContactPlatformAccountCandidateListRequestV1,
  DesktopValidContactPlatformAccountCandidateListResponseV1,
  DesktopValidContactBindSelectedPlatformAccountRequestV1,
  DesktopValidContactDeleteAccountBindingRequestV1,
  DesktopValidContactDeleteAccountBindingResponseV1,
  DesktopValidContactPatchAccountBindingRequestV1,
  DesktopValidContactPatchAccountBindingSnapshotRequestV1,
  DesktopValidContactRuntimeContactSyncRecordV1,
  DesktopValidContactRuntimePlatformAccountSnapshotRequestV1,
  DesktopConsumptionModePolicyV1,
  DesktopLocalPersistenceSnapshotV1,
  DesktopLoginNetworkProbeV1,
  DesktopNetworkEgressProbeV1,
  DesktopQuickPhraseCustomerSendStateListRequestV1,
  DesktopQuickPhraseCustomerSendStateUpsertRequestV1,
  DesktopQuickPhraseCustomerSendStateV1,
  DesktopRuntimePerformanceSnapshotV1,
  DesktopSystemInfoV1,
  DesktopSystemNetworkTypeV1,
  DesktopPlatformInstanceV1,
  DesktopPlatformPortDialogPayloadV1,
  DesktopPlatformPortDialogResultV1,
  DesktopPlatformPortDialogSubmitArgsV1,
  DesktopTeamCreateRequestV1,
  DesktopTeamDetailV1,
  DesktopTeamMemberAddRequestV1,
  DesktopTeamMemberV1,
  DesktopTeamOverviewV1,
  DesktopTeamRoleV1,
  DesktopTeamSummaryV1,
  DebugSessionV1,
  Kt4BrandProfileV1,
  Kt4LocalizedTextV1,
  Kt4ConsumptionModeCodeV1,
  Kt4InvitationAcceptRequestV1,
  Kt4InvitationAcceptResultV1,
  Kt4InvitationVerifyRequestV1,
  Kt4InvitationVerifyResultV1,
  PluginHostApiV1,
  RegistryResolveRequestV1,
  RegistryResolveResponseV1,
  ResolvedPluginV1,
  RuntimeBridgeLogSignalV1,
  RuntimeContactProfilePanelLoadRequestV1,
  RuntimeContactProfilePanelLoadResultV1,
  RuntimeContactProfilePanelSaveRequestV1,
  RuntimeContactProfilePanelSaveResultV1,
  RuntimeConversationListDecorationsRequestV1,
  RuntimeConversationListDecorationsResultV1,
  RuntimeComposerTextInjectionRequestV1,
  RuntimeComposerTextInjectionResultV1,
  RuntimeExternalLinkOpenRequestV1,
  RuntimeExternalLinkOpenResultV1,
  RuntimeInjectionSignalV1,
  RuntimeBridgeTargetMetaV1,
  WhatsAppDuplicateFanDetailRecordV1,
  WhatsAppDuplicateFanDetailWindowPayloadV1,
  RuntimeAIComposerAssistAvailabilityRequestV1,
  RuntimeAIComposerAssistAvailabilityResultV1,
  RuntimeAIComposerAssistModeV1,
  RuntimeAIComposerAssistReasonCodeV1,
  RuntimeAIComposerAssistRequestV1,
  RuntimeAIComposerAssistResultV1,
  RuntimeAIMessageDisplayRetranslateAvailabilityRequestV1,
  RuntimeAIMessageDisplayRetranslateAvailabilityResultV1,
  RuntimeAIMessageDisplayRetranslateRequestV1,
  RuntimeAIMessageDisplayRetranslateResultV1,
  RuntimeMessageDisplayTranslationResolveRequestV1,
  RuntimeMessageDisplayTranslationResolveResultV1,
  RuntimeOutgoingPrepareRequestV1,
  RuntimeOutgoingPrepareResultV1,
  RuntimeSendGateRequestV1,
  RuntimeSendGateResultV1,
  SendGateDecisionV1,
  PrivateSessionContextV1,
  PrivateRiskEvaluateRequestV1,
  LocalTranslationPreviewRequestV1,
  LocalTranslationPreviewResultV1,
  TranslationClientExecutionCompleteRequestV1,
  TranslationClientExecutionFailRequestV1,
  TranslationClientExecutionPrepareRequestV1,
  TranslationClientExecutionPrepareResultV1,
  TranslationClientExecutionResultV1,
  TranslationClientExecutionSettleRequestV1,
  TranslationRequestV1,
  TranslationResultV1,
  TranslationUsageV1,
  VoiceTranslationAudioV1,
  VoiceTranslationRequestV1,
  PluginExecutionContextV1,
  PluginAuthStateV1,
  PluginRuntimeStateSnapshotV1,
  PluginTransportTapConfigV1,
  PluginTransportTapRuleV1,
  UpdateContactProfileResponseV1,
  TelegramConversationSnapshotV1
} from '@kt4/contracts';
import type {
  QuickPhraseCapabilitySnapshotV1,
  QuickPhraseCapabilityStatusV1,
  QuickPhraseCategoryListResponseV1,
  QuickPhraseListRequestV1,
  QuickPhraseListResponseV1,
  QuickPhraseV1
} from '@kt4/contracts';
import {
  READABLE_AVATAR_INITIALS_BROWSER_RUNTIME_SOURCE,
  buildWhatsAppDirectChatUrl,
  isChineseDesktopUiLocale,
  normalizeDesktopUiLocale,
  normalizeWhatsAppPhoneInput,
  resolveDesktopUiLocale,
  resolveDisplayTranslationTargetLanguage
} from '@kt4/contracts';
import type { PluginLoadPlan, PluginPreparedArtifacts } from '@kt4/plugin-host';
import type { PrivateMirrorIntentV1, PrivateNotificationIntentV1, PrivateRiskIntentV1 } from '@kt4/private-mode';
import { createPrivateModeModuleSkeleton } from '@kt4/private-mode';
import { createProxySelectorSkeleton, type ProxyAssignmentPolicy } from '@kt4/proxy';
import {
  createTranslationOrchestratorSkeleton,
  type TranslationPolicy,
  type TranslationProvider
} from '@kt4/translation';
import { createAuthRuntime } from './auth-runtime';
import { createClientLanguageRuntime } from './client-language-runtime';
import { createAvatarCacheRuntime } from './avatar-cache-runtime';
import {
  createContactProfileCacheRuntime,
  type ContactProfileCachedMatchRequest,
  type ContactProfileCachedMatchResponse
} from './contact-profile-cache-runtime';
import { registerContactProfileIpcHandlers } from './contact-profile-ipc';
import { createContactProfileRuntime } from './contact-profile-runtime';
import { registerQuickPhraseIpcHandlers } from './quick-phrase-ipc';
import { createQuickPhraseRuntime } from './quick-phrase-runtime';
import { registerAnnouncementIpcHandlers } from './announcement-ipc';
import { createAnnouncementRuntime } from './announcement-runtime';
import { registerSupportIpcHandlers } from './support-ipc';
import { createSupportRuntime } from './support-runtime';
import { createDuplicateFanRuntime } from './duplicate-fan-runtime';
import { createDuplicateFanWorkbenchRuntime } from './duplicate-fan-workbench-runtime';
import { createValidContactRuntimeContactSyncOutbox } from './valid-contact-runtime-sync-outbox';
import { createEntitlementRuntime } from './entitlement-runtime';
import { createConsumptionModeRuntime } from './consumption-mode-runtime';
import { buildConversationArchiveGapFillTranslationRequests } from './conversation-archive-gap-fill';
import {
  createConversationArchiveRuntime,
  type ConversationPrivateSyncOutboxItem,
  type ConversationRiskMirrorOutboxItem
} from './conversation-archive-runtime';
import {
  buildConversationTranslationPreviewChannelOptions,
  formatPreviewLanguageLabelForCompactDisplay,
  normalizeComposerTranslationChannel,
  normalizeDefaultTranslationChannel,
  normalizePreviewLanguageCode,
  requestLocalTranslationPreview,
  resolvePreviewLanguageLabel,
  resolveConversationTranslationPreviewContext
} from './conversation-translation-preview';
import { resolveEffectiveCustomerLanguage } from './effective-customer-language';
import { createGoogleLocalTranslationWebApiClient } from './google-local-translation-api';
import { createGoogleLocalTranslationDriver } from './google-local-translation-driver';
import { createGoogleLocalTranslationSurfaceManager } from './google-local-translation-surface';
import { prepareOutgoingMessageWithTranslation } from './outgoing-translation-gated-send';
import {
  createMessageDisplayTranslationResolver,
  type MessageDisplayVoiceTranslationRequest
} from './message-display-translation-resolver';
import { createDesktopRuntimePerformanceMonitor } from './diagnostics/runtime-performance';
import { createPrivateModeOutboxRuntime } from './private-mode-outbox-runtime';
import {
  createRemoteRuntimeVoiceTranslationClient,
  createRemoteRuntimeTranslationProvider,
  REMOTE_RUNTIME_GATEWAY_PATH
} from './remote-runtime-translation-provider';
import {
  createConversationAssetRecordFromArchiveItem,
  createConversationAssetRuntime
} from './conversation-asset-runtime';
import { buildConversationAssetProcessingSnapshot } from './conversation-asset-processing';
import {
  advanceConversationAssetReadyForUploadAuthorization,
  expireConversationAssetUploadAuthorizations,
  invalidateConversationAssetMissingLocalStaging,
  prepareConversationAssetLocalStaging,
  retryConversationAssetLocalProcessingFailures
} from './conversation-asset-processing-driver';
import { enrichConversationArchiveAttachmentViewWithProcessing } from './conversation-asset-query-enrichment';
import { buildConversationAssetObjectUploadPreparationResult } from './conversation-asset-object-upload-preparation';
import { buildConversationAssetExecutionPlan } from './conversation-asset-execution-plan';
import { buildConversationArchiveAttachmentControlSurface } from './conversation-asset-query-control';
import { buildConversationAssetRegistrationPreparationResult } from './conversation-asset-registration-preparation';
import { buildConversationAssetUploadPreparationResult } from './conversation-asset-upload-preparation';
import {
  buildConversationArchiveAssetUploadRecordPatch
} from './conversation-asset-runtime-sync';
import { buildConversationTranslationReuseKey } from './conversation-translation-archive';
import {
  buildArchiveReusableTranslationCacheKey,
  buildConversationArchiveHydrationStateKey,
  clearConversationArchiveGapFillInFlightForMessage,
  clearConversationArchiveReusableTranslationCacheForMessage,
  resetConversationArchiveTranslationReuseState
} from './conversation-archive-reuse-state';
import { createLocalPersistenceRuntime } from './local-persistence-runtime';
import {
  createRuntimeControlRuntime,
  type RuntimeControlAuthSessionVerification,
  type RuntimeControlCommandExecutionContext
} from './runtime-control-runtime';
import { createRuntimeIdentityRuntime } from './runtime-identity';
import {
  getLocalPilotPluginById,
  getLocalPilotPluginByPlatform,
  getLocalPilotPluginDefinitions,
  getLocalPilotPreparedArtifacts,
  getLocalPilotPlatformAdapterDefinitions,
  type LocalPilotPlatform
} from './local-plugin-registry';
import { createPluginResolutionRuntime } from './plugin-resolution-runtime';
import { createTelegramRuntimeInjectionController, type TelegramRuntimeInjectionController } from './telegram-runtime-injection';
import { createWhatsAppRuntimeInjectionController, type WhatsAppRuntimeInjectionController } from './whatsapp-runtime-injection';
import { loadDesktopEnv } from './dotenv';
import { createNetworkLogRuntime } from './network-log-runtime';
import { createDesktopAppUpdateRuntime, type DesktopAppUpdateRuntime } from './app-update-runtime';
import {
  createStartupSecurityPendingChecks,
  createStartupSecurityRuntime,
  type StartupSecurityCheckSnapshot,
  type StartupSecurityReport
} from './startup-security-runtime';
import { GENERATED_APP_VERSION } from './generated-app-version';
import { startInstallerShutdownListener, type InstallerShutdownListener } from './installer-shutdown-runtime';

loadDesktopEnv();

const DEFAULT_APP_DISPLAY_NAME = '宝金出海';
const APP_VERSION = GENERATED_APP_VERSION;
const execFileAsync = promisify(execFile);
type DesktopBrandLocale = DesktopUiLocale;
let desktopBrandLocaleOverride: DesktopBrandLocale | null = null;
const BRAND_LOCALIZED_FIELD_LOCALES = ['zh-CN', 'en-US', 'zh-TW', 'ja-JP', 'ko-KR', 'th-TH', 'vi-VN', 'id-ID', 'my', 'es-ES', 'pt-BR'];

function toAnnouncementLocale(locale: DesktopBrandLocale): AnnouncementLocaleV1 {
  return locale === 'en-US' ? 'en-US' : 'zh-CN';
}

const DEFAULT_DESKTOP_BRAND_PROFILE: Kt4BrandProfileV1 = {
  adminTitle: { 'zh-CN': '管理后台', 'en-US': 'Admin Console' },
  adminSubtitle: { 'zh-CN': '管理后台', 'en-US': 'Admin Console' },
  clientTitle: { 'zh-CN': '宝金出海', 'en-US': 'BJCH' },
  clientSubtitle: { 'zh-CN': '业务工作台', 'en-US': 'Business Workspace' },
  applicationTitle: { 'zh-CN': '宝金出海', 'en-US': 'BJCH' },
  textLogo: { 'zh-CN': '宝金出海', 'en-US': 'BJCH' },
  horizontalLogoUrl: '',
  squareLogoUrl: '',
  enabled: true
};
type DesktopWindowTheme = 'light' | 'dark';
type ProxySettingsWindowPanel = 'login-proxy' | 'proxy' | 'business-dns';

function normalizeIpcAuthErrorText(error: unknown) {
  const candidate = error as {
    code?: unknown;
    status?: unknown;
    message?: unknown;
    name?: unknown;
  };
  return [
    candidate?.name,
    candidate?.code,
    candidate?.status,
    candidate?.message,
    error instanceof Error ? error.stack : undefined,
    `${error ?? ''}`
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

function isIpcAuthInvalidError(error: unknown) {
  const candidate = error as { status?: unknown };
  const status = Number(candidate?.status);
  const text = normalizeIpcAuthErrorText(error);
  return (
    status === 401 ||
    text.includes('401') ||
    text.includes('auth_required') ||
    text.includes('auth_invalid_token') ||
    text.includes('auth_session_expired') ||
    text.includes('auth_refresh_expired') ||
    text.includes('auth_session_replaced') ||
    text.includes('gateway_auth_invalid') ||
    text.includes('org_service_auth_failed') ||
    text.includes('support_auth_required') ||
    text.includes('authorization token is invalid') ||
    text.includes('invalid token') ||
    text.includes('token is invalid') ||
    text.includes('inactive session') ||
    text.includes('inactive token') ||
    text.includes('session replaced') ||
    text.includes('replaced_by_new_login') ||
    text.includes('账号已在其他位置登录') ||
    text.includes('unauthorized')
  );
}

function shouldForceLogoutForIpcAuthError(channel: string, error: unknown) {
  const normalizedChannel = channel.trim().toLowerCase();
  if (!normalizedChannel.startsWith('kt4-desktop:')) {
    return false;
  }
  if (
    normalizedChannel === 'kt4-desktop:auth-login' ||
    normalizedChannel === 'kt4-desktop:auth-logout' ||
    normalizedChannel === 'kt4-desktop:auth-force-logout' ||
    normalizedChannel === 'kt4-desktop:auth-change-password' ||
    normalizedChannel === 'kt4-desktop:get-auth-snapshot'
  ) {
    return false;
  }
  return isIpcAuthInvalidError(error);
}

async function forceLogoutForIpcAuthError(channel: string, error: unknown) {
  if (!shouldForceLogoutForIpcAuthError(channel, error)) {
    return;
  }
  const snapshot = authRuntime.snapshot();
  const text = normalizeIpcAuthErrorText(error);
  const reason =
    text.includes('replaced') ||
    text.includes('kicked') ||
    text.includes('new_login') ||
    text.includes('账号已在其他位置登录')
      ? 'auth_session_replaced'
      : 'auth_session_expired';
  console.warn('[auth] ipc auth invalid detected', {
    channel,
    reason,
    status: (error as { status?: unknown })?.status,
    code: (error as { code?: unknown })?.code,
    message: error instanceof Error ? error.message : String(error ?? '')
  });
  await forceLogoutForAuthSessionExpired(
    reason,
    `ipc:${channel.replace(/^kt4-desktop:/, '')}`,
    error instanceof Error ? error.message : String(error ?? ''),
    snapshot.session?.sessionId
  );
}

function installIpcHandleRegistrationGuard(target: Pick<typeof ipcMain, 'handle'>) {
  const originalHandle = target.handle.bind(target);
  const registeredChannels = new Set<string>();

  target.handle = ((channel: string, listener: (...args: any[]) => unknown) => {
    if (registeredChannels.has(channel)) {
      return;
    }
    registeredChannels.add(channel);
    originalHandle(channel, async (...args: any[]) => {
      try {
        return await listener(...args);
      } catch (error) {
        await forceLogoutForIpcAuthError(channel, error);
        throw error;
      }
    });
  }) as typeof target.handle;
}

function sendDesktopChannel(target: WebContents, channel: string, ...args: unknown[]) {
  target.send(channel, ...args);
}

installIpcHandleRegistrationGuard(ipcMain);

const networkLogRuntime = createNetworkLogRuntime({
  onEntry(entry) {
    for (const window of BrowserWindow.getAllWindows()) {
      if (!window.isDestroyed()) {
        sendDesktopChannel(window.webContents, 'kt4-desktop:network-log-entry', entry);
      }
    }
  }
});

networkLogRuntime.installHostFetchHook();
networkLogRuntime.installNetFetchHook(net);
setCommunicationNetworkLogObserver((entry) => {
  networkLogRuntime.append(entry);
});

const startupSecurityRuntime = createStartupSecurityRuntime({ app });
let appUpdateRuntime: DesktopAppUpdateRuntime | null = null;
let appUpdateInstallInFlight = false;

function broadcastAppUpdateState(state: DesktopAppUpdateStateV1) {
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) {
      sendDesktopChannel(window.webContents, 'kt4-desktop:app-update-state-changed', state);
    }
  }
}

function getAppUpdateRuntime() {
  if (appUpdateRuntime) {
    return appUpdateRuntime;
  }

  appUpdateRuntime = createDesktopAppUpdateRuntime({
    currentVersion: APP_VERSION,
    userDataPath: app.getPath('userData'),
    channel: process.env.KT4_DESKTOP_UPDATE_CHANNEL || 'stable',
    manifestUrl: process.env.KT4_DESKTOP_UPDATE_MANIFEST_URL || null,
    betaManifestUrl: process.env.KT4_DESKTOP_BETA_UPDATE_MANIFEST_URL || null,
    getAccessToken: () => authRuntime.getAccessToken(),
    openPath: (filePath) => shell.openPath(filePath),
    onStateChanged: broadcastAppUpdateState
  });
  return appUpdateRuntime;
}

function collectAppUpdateInstallRiskMessages(locale: DesktopBrandLocale) {
  const isZh = isChineseDesktopUiLocale(locale);
  const risks: string[] = [];
  try {
    const archiveSnapshot = conversationArchiveRuntime.snapshot();
    const pendingCaptureCount = archiveSnapshot.assetUploadSummary.pendingCaptureCount;
    const pendingUploadCount = archiveSnapshot.assetUploadSummary.pendingUploadCount;
    const pendingAssetCount = pendingCaptureCount + pendingUploadCount;
    if (pendingAssetCount > 0) {
      risks.push(isZh
        ? `仍有 ${pendingAssetCount} 个会话附件待处理或上传。`
        : `${pendingAssetCount} conversation attachment(s) are still pending processing or upload.`);
    }
  } catch {
    risks.push(isZh
      ? '暂时无法确认会话附件上传状态。'
      : 'Conversation attachment upload status could not be confirmed.');
  }

  if (privateConversationSyncFlushInFlight) {
    risks.push(isZh ? '会话同步任务仍在执行。' : 'Conversation sync is still running.');
  }
  if (riskMirrorFlushInFlight) {
    risks.push(isZh ? '运行数据同步任务仍在执行。' : 'Runtime data sync is still running.');
  }
  return risks;
}

async function confirmAppUpdateInstall(ownerWindow: BrowserWindow | null, locale: DesktopBrandLocale, version?: string | null) {
  const isZh = isChineseDesktopUiLocale(locale);
  const normalizedVersion = `${version ?? ''}`.trim();
  const firstOptions: MessageBoxOptions = {
    type: 'question',
    buttons: [isZh ? '稍后安装' : 'Later', isZh ? '重启并安装' : 'Restart and install'],
    defaultId: 1,
    cancelId: 0,
    noLink: true,
    title: isZh ? '更新已准备好' : 'Update is ready',
    message: isZh ? '更新已准备好' : 'Update is ready',
    detail: isZh
      ? `新版本${normalizedVersion ? ` V${normalizedVersion}` : ''} 已下载完成。安装更新需要关闭并重新启动软件，是否现在安装？`
      : `Version${normalizedVersion ? ` ${normalizedVersion}` : ''} has been downloaded. Installing the update requires closing and restarting the app. Install now?`
  };
  const firstResult = ownerWindow
    ? await dialog.showMessageBox(ownerWindow, firstOptions)
    : await dialog.showMessageBox(firstOptions);
  if (firstResult.response !== 1) {
    return false;
  }

  const risks = collectAppUpdateInstallRiskMessages(locale);
  if (risks.length === 0) {
    return true;
  }

  const riskOptions: MessageBoxOptions = {
    type: 'warning',
    buttons: [isZh ? '取消' : 'Cancel', isZh ? '继续安装' : 'Continue installation'],
    defaultId: 1,
    cancelId: 0,
    noLink: true,
    title: isZh ? '仍有未完成任务' : 'Tasks still running',
    message: isZh ? '仍有未完成任务' : 'Tasks still running',
    detail: isZh
      ? `当前仍有未完成任务，立即安装可能会中断处理。\n\n${risks.join('\n')}\n\n是否继续关闭软件并安装更新？`
      : `Some tasks are still running. Installing now may interrupt processing.\n\n${risks.join('\n')}\n\nContinue closing the app and installing the update?`
  };
  const riskResult = ownerWindow
    ? await dialog.showMessageBox(ownerWindow, riskOptions)
    : await dialog.showMessageBox(riskOptions);
  return riskResult.response === 1;
}

async function confirmAndOpenDownloadedAppUpdate(ownerWindow: BrowserWindow | null): Promise<DesktopAppUpdateStateV1> {
  const runtime = getAppUpdateRuntime();
  if (appUpdateInstallInFlight) {
    return runtime.getState();
  }

  const locale = resolveDesktopBrandLocale();
  const confirmed = await confirmAppUpdateInstall(ownerWindow, locale, runtime.getState().latestVersion);
  if (!confirmed) {
    return runtime.getState();
  }

  appUpdateInstallInFlight = true;
  try {
    const nextState = await runtime.openDownloadedUpdate();
    if (nextState.status === 'failed') {
      appUpdateInstallInFlight = false;
      return nextState;
    }
    setTimeout(() => {
      void exitApplication('app_update_install');
    }, 120);
    return nextState;
  } catch (error) {
    appUpdateInstallInFlight = false;
    throw error;
  }
}

function scheduleStartupAppUpdateCheck() {
  setTimeout(() => {
    getAppUpdateRuntime().checkForUpdates({ manual: false }).catch((error) => {
      console.warn('[app-update] startup check failed', {
        error: error instanceof Error ? error.message : String(error)
      });
    });
  }, 2500);
}

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'kt4-media',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true
    }
  }
]);
const IS_DESKTOP_DEV_MODE =
  resolveRuntimeBootstrapMode() !== 'production' ||
  Boolean(process.env.KT4_RENDERER_DEV_URL || process.env.KT4_RENDERER_DEV_URL);
const IS_DESKTOP_REMOTE_DEBUGGING_EXPLICITLY_ENABLED = /^(1|true|yes|on)$/i.test(
  String(process.env.KT4_DESKTOP_ENABLE_REMOTE_DEBUGGING ?? '').trim()
);
const DESKTOP_REMOTE_DEBUGGING_PORT = Number.parseInt(
  process.env.KT4_REMOTE_DEBUGGING_PORT ?? process.env.KT4_REMOTE_DEBUGGING_PORT ?? '9222',
  10
);
interface DesktopWindowState {
  platform: NodeJS.Platform;
  isMaximized: boolean;
  isMaximizable: boolean;
  isFullScreen: boolean;
  isFocused: boolean;
  isAlwaysOnTop: boolean;
}

type DesktopStartupPhase =
  | 'starting'
  | 'security-checking'
  | 'restoring-auth'
  | 'loading-local-data'
  | 'opening-login'
  | 'opening-workspace'
  | 'failed';

interface DesktopStartupStatusPayload {
  phase: DesktopStartupPhase;
  message?: string | null;
  target?: 'unknown' | 'login' | 'workspace' | 'failed';
  updatedAt: string;
  error?: string | null;
  securityChecks?: StartupSecurityCheckSnapshot[];
  securitySummary?: {
    status: StartupSecurityReport['status'];
    blockingCount: number;
    warningCount: number;
  } | null;
  securityConfirmationRequired?: boolean;
  securityAutoContinueAt?: string | null;
}

type TranslationArchiveAwareRequest = TranslationRequestV1 & {
  messageId?: string;
  clientMessageId?: string;
  translationPurpose?: ConversationTranslationArchiveRecordV1['translationPurpose'];
};

function coerceTranslationProviderId(
  provider?: string | null
): 'google-local' | 'gogopad-local' | 'remote-runtime' | 'ai-context' {
  if (provider === 'p2p-assist') {
    return 'remote-runtime';
  }

  if (
    provider === 'google-local' ||
    provider === 'gogopad-local' ||
    provider === 'remote-runtime' ||
    provider === 'ai-context'
  ) {
    return provider;
  }
  return 'ai-context';
}

function coerceSelectedLocalTranslationProviderId(provider?: string | null): 'google-local' | 'gogopad-local' {
  return provider === 'gogopad-local' ? 'gogopad-local' : 'google-local';
}

function createArchiveReusableTranslationFromOpenConversationItem(
  item: ConversationArchiveOpenConversationResultV1['items'][number],
  targetLang: string,
  mode: string
): ConversationTranslationArchiveRecordV1 | null {
  if (item.reusableTranslation) {
    return item.reusableTranslation;
  }
  if (item.translationResolution !== 'message_latest') {
    return null;
  }

  const sourceText = `${item.message.sourceText ?? ''}`.trim();
  const translatedText = `${item.resolvedTranslatedText ?? ''}`.trim();
  if (!sourceText || !translatedText) {
    return null;
  }

  return {
    translationId: null,
    requestId: null,
    platform: item.reuseKey.platform,
    accountId: item.reuseKey.accountId,
    conversationId: item.reuseKey.conversationId,
    messageId: item.reuseKey.messageId,
    sourceText,
    sourceLang: item.message.sourceLangDetected ?? null,
    targetLang,
    translatedText,
    provider: 'message_latest',
    mode,
    translationPurpose: 'gap_fill',
    contextDigest: null,
    createdAt: `${item.message.updatedAt ?? item.message.sentAt ?? ''}`.trim() || new Date().toISOString(),
    reuseKey: item.reuseKey
  };
}

app.setName(DEFAULT_APP_DISPLAY_NAME);

function configureGeolocationPermissions() {
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    if (permission === 'geolocation') {
      callback(true);
      return;
    }
    callback(false);
  });
}

interface PilotHostBinding {
  platform: 'telegram' | 'whatsapp' | 'line';
  accountId: string;
  instanceId?: string;
  viewId?: string;
  sessionId?: string;
  workspaceSessionId?: string;
  partitionKey?: string;
  sourceUrl?: string;
}

type RuntimePlatform = 'telegram' | 'whatsapp';
type RuntimeInjectionController = TelegramRuntimeInjectionController | WhatsAppRuntimeInjectionController;

interface RuntimeWindowBinding extends PilotHostBinding {
  platform: RuntimePlatform;
  instanceId: string;
  viewId: string;
  partitionKey: string;
  userAgent?: string | null;
}

interface RuntimeWindowHandle {
  binding: RuntimeWindowBinding;
  window: BrowserWindow;
  controller: RuntimeInjectionController;
}

interface RuntimePagePluginSelection {
  plugin: ResolvedPluginV1;
  source: 'registry' | 'debug-override' | 'local-fallback';
  preparedArtifacts?: PluginPreparedArtifacts;
  context: PluginExecutionContextV1;
}

interface WorkspaceBrowserBinding {
  userId: string;
  platform: string;
  instanceId: string;
  partitionKey: string;
  sourceUrl: string;
  proxyBindingSignature?: string | null;
  proxyConfig?: WorkspaceSocialProxyBindingConfig | null;
  userAgent?: string | null;
  runtimeBinding?: RuntimeWindowBinding | null;
  runtimeSelectionSignature?: string | null;
}

interface WorkspaceBrowserWarmResult {
  status: 'ready' | 'skipped';
  platform: string;
  instanceId: string;
  message?: string;
  url?: string | null;
  warmedAt?: string;
}

interface WorkspaceSocialProxyBindingConfig {
  id: string;
  name: string;
  protocol: 'http' | 'https' | 'socks5';
  host: string;
  port: number;
  username?: string | null;
  password?: string | null;
}

interface WorkspaceBrowserBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface WorkspaceBrowserViewHandle {
  binding: WorkspaceBrowserBinding;
  view: BrowserView;
  generation: number;
  currentUrl: string;
  attached: boolean;
  lastActivatedAt: number;
  runtimeController?: RuntimeInjectionController;
  runtimeControllerKey?: string;
  runtimeSelectionSignature?: string | null;
  runtimeInjectedUrl?: string | null;
  runtimeInjectedTargetKey?: string | null;
  runtimeInjectionPromise?: Promise<void> | null;
  runtimeInjectionTargetKey?: string | null;
  runtimeInjectionPendingForce?: boolean;
  navigationTargetUrl?: string | null;
  navigationPromise?: Promise<void> | null;
  runtimeThemeApplyPromise?: Promise<void> | null;
  runtimeThemeApplyTarget?: DesktopWindowTheme | null;
  runtimeThemePendingTarget?: DesktopWindowTheme | null;
}

type WorkspaceBrowserRecoveryLevel = 'L0' | 'L1' | 'L2' | 'L3';
type WorkspaceBrowserRecoveryAction = 'observe' | 'autofix' | 'delayed_reload' | 'hard_rebuild';
type WorkspaceBrowserRecoveryTimerPurpose = 'probe' | 'hard-resync' | 'takeover';

interface WorkspaceBrowserRecoveryDetectorSnapshot {
  hasError?: boolean;
  hasBrokenLogin?: boolean;
  hasTakeoverPrompt?: boolean;
  hasQr?: boolean;
  hasPaneSide?: boolean;
  hasMessageList?: boolean;
  hasComposer?: boolean;
  hasRuntimeInstalled?: boolean;
  hasConversationSnapshot?: boolean;
  hasVisibleDialog?: boolean;
  hasNormalSignal?: boolean;
  hasRealBusinessSignal?: boolean;
  responseStatus?: number | null;
  looksLikeSyncLoading?: boolean;
  readyState?: string;
  elapsedMs?: number;
  serviceWorkerState?: string;
  serviceWorkerError?: string | null;
  title?: string;
  url?: string;
  textPreview?: string;
  visibleDialogTextPreview?: string;
}

interface WorkspaceBrowserRecoveryInputSnapshot {
  draftLength: number;
  nativeDraftLength: number;
  composing: boolean;
  activeElement?: string | null;
  draftStateReadable: boolean;
}

interface WorkspaceBrowserRecoverySnapshot {
  detectorSnapshot: WorkspaceBrowserRecoveryDetectorSnapshot;
  inputSnapshot: WorkspaceBrowserRecoveryInputSnapshot;
}

interface WorkspaceBrowserRecoveryTimerRecord {
  purpose: WorkspaceBrowserRecoveryTimerPurpose;
  timer: NodeJS.Timeout;
}

interface WorkspaceBrowserRecoveryState {
  generation: number;
  inFlight: boolean;
  lastAction?: WorkspaceBrowserRecoveryAction;
  lastReason?: string;
  lastDetectorSnapshot?: WorkspaceBrowserRecoveryDetectorSnapshot;
  lastBlockedByDraftAt?: string;
  platformErrorStableCount: number;
  brokenLoginStableCount: number;
  takeoverStableCount: number;
  timers: WorkspaceBrowserRecoveryTimerRecord[];
}

interface WorkspaceRuntimePreferredColorSchemeState {
  platform: string;
  targetTheme: DesktopWindowTheme;
  attemptedAt: string;
  appliedAt?: string;
  skippedReason?: 'unsupported_social_platform' | 'webcontents_destroyed';
  debuggerAttachState?: 'attached' | 'already_attached' | 'failed';
  ownsDebugger?: boolean;
  whatsappThemeSyncStatus?: 'applied' | 'skipped' | 'failed';
  whatsappThemeSyncAt?: string;
  whatsappThemeSyncReason?: string;
  whatsappThemeLocalStorageBefore?: string | null;
  whatsappThemeBodyDarkBefore?: boolean | null;
  whatsappThemeLocalStorageAfter?: string | null;
  whatsappThemeBodyDarkAfter?: boolean | null;
  whatsappThemeError?: string | null;
  lastError?: string | null;
}

type WorkspaceBrowserLifecycleReason = string;
type WorkspaceBrowserLifecycleDetails = Record<string, unknown>;

interface DesktopWorkspaceRuntimeProbeResult {
  status: 'ok' | 'missing-handle' | 'unavailable' | 'unsupported-platform' | 'failed';
  platform: string;
  instanceId: string;
  url?: string | null;
  runtime?: unknown;
  outgoingSend?: unknown;
  error?: string;
}

interface DesktopWorkspaceRuntimeReinjectResult {
  status: 'ok' | 'missing-handle' | 'unavailable' | 'unsupported-platform' | 'failed';
  platform: string;
  instanceId: string;
  url?: string | null;
  error?: string;
}

interface LanguagePickerWindowHandle {
  window: BrowserWindow;
  resolve: (value: string | null) => void;
  settled: boolean;
}

interface PlatformPortDialogWindowHandle {
  window: BrowserWindow;
  payload: DesktopPlatformPortDialogPayloadV1;
  resolve: (value: DesktopPlatformPortDialogResultV1 | null) => void;
  settled: boolean;
}

interface LoginProxySettingsWindowHandle {
  window: BrowserWindow;
  locale: DesktopBrandLocale;
  panel: ProxySettingsWindowPanel;
}

interface AnnouncementsPanelWindowHandle {
  window: BrowserWindow;
  locale: DesktopBrandLocale;
}

interface AnnouncementDetailWindowHandle {
  window: BrowserWindow;
  locale: DesktopBrandLocale;
  announcementId: string;
}

interface RegisterAccountWindowHandle {
  window: BrowserWindow;
  locale: DesktopBrandLocale;
}

interface NetworkLogWindowHandle {
  window: BrowserWindow;
  locale: DesktopBrandLocale;
}

interface AppUpdateWindowHandle {
  window: BrowserWindow;
  locale: DesktopBrandLocale;
  theme: DesktopWindowTheme;
}

interface PluginDiagnosticsWindowHandle {
  window: BrowserWindow;
  locale: DesktopBrandLocale;
  theme: DesktopWindowTheme;
}

interface SupportFeedbackWindowHandle {
  window: BrowserWindow;
  locale: DesktopBrandLocale;
  theme: DesktopWindowTheme;
}

interface DuplicateFanDetectionWindowHandle {
  window: BrowserWindow;
  locale: DesktopBrandLocale;
  theme: DesktopWindowTheme;
}

interface WhatsAppDuplicateFanDetailWindowHandle {
  window: BrowserWindow;
  locale: DesktopBrandLocale;
  theme: DesktopWindowTheme;
  payload: WhatsAppDuplicateFanDetailWindowPayloadV1;
}

interface QuickPhraseEditWindowPayload {
  mode: 'create' | 'edit';
  phrase?: QuickPhraseV1 | null;
  locale: DesktopBrandLocale;
  theme: DesktopWindowTheme;
  platform?: string | null;
  defaultReplyType?: 'text' | 'image' | 'voice' | 'video';
  defaultCategoryId?: string;
  defaultTags?: string[];
  defaultPlatformScope?: string[];
  nonce: number;
}

interface QuickPhraseEditWindowHandle {
  window: BrowserWindow;
  locale: DesktopBrandLocale;
  theme: DesktopWindowTheme;
  payload: QuickPhraseEditWindowPayload;
}

interface PlatformAutoRestorePromptAccountPayload {
  platform: string;
  platformLabel: string;
  instanceId: string;
  title: string;
  subtitle?: string | null;
  avatarUrl?: string | null;
  avatarLetters?: string | null;
  avatarColor?: string | null;
}

interface PlatformAutoRestorePromptWindowPayload {
  locale: DesktopBrandLocale;
  theme: DesktopWindowTheme;
  accounts: PlatformAutoRestorePromptAccountPayload[];
  keepAliveRecommendationCount?: number | null;
  performanceAssessmentAvailable?: boolean;
  nonce: number;
}

type PlatformAutoRestorePromptAction = 'restore' | 'later' | 'closed';

interface PlatformAutoRestorePromptWindowResult {
  action: PlatformAutoRestorePromptAction;
  selectedInstanceIds?: string[];
  completedInPrompt?: boolean;
  successCount?: number;
  failedCount?: number;
  skippedCount?: number;
  unconfirmedCount?: number;
}

interface PlatformAutoRestorePromptWindowHandle {
  window: BrowserWindow;
  locale: DesktopBrandLocale;
  theme: DesktopWindowTheme;
  payload: PlatformAutoRestorePromptWindowPayload;
  resolve: (value: PlatformAutoRestorePromptWindowResult) => void;
  settled: boolean;
}

function resolveRuntimeBootstrapMode(): HostRuntimeContext['options']['mode'] {
  if (process.env.KT4_ENGINEERING_MODE === '1' || process.env.KT4_ENGINEERING_MODE === 'true') {
    return 'development';
  }
  if (process.env.NODE_ENV === 'test') {
    return 'test';
  }
  if (process.env.NODE_ENV === 'development') {
    return 'development';
  }
  if (isRunningPackagedAppFromGitWorkspace()) {
    return 'development';
  }
  if (process.env.NODE_ENV === 'production' || app.isPackaged) {
    return 'production';
  }
  return 'development';
}

function isRunningPackagedAppFromGitWorkspace() {
  if (!app.isPackaged) {
    return false;
  }

  let currentDir = app.getAppPath();
  for (let depth = 0; depth < 8; depth += 1) {
    if (existsSync(path.join(currentDir, '.git'))) {
      return true;
    }
    const parentDir = path.dirname(currentDir);
    if (parentDir === currentDir) {
      return false;
    }
    currentDir = parentDir;
  }
  return false;
}

const runtimeContext: HostRuntimeContext = {
  identity: {
    appName: DEFAULT_APP_DISPLAY_NAME,
    appVersion: APP_VERSION,
    deviceId: 'bootstrap-device'
  },
  options: {
    mode: resolveRuntimeBootstrapMode(),
    runtimeMode:
      (process.env.KT4_RUNTIME_MODE as 'official' | 'private' | undefined) ??
      (process.env.KT4_RUNTIME_MODE as 'official' | 'private' | undefined) ??
      'official'
  }
};

function buildCorrelationId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

function encodeSemanticHeaderValue(value: string | undefined | null) {
  const normalized = `${value ?? ''}`.trim();
  return normalized ? encodeURIComponent(normalized) : '';
}

function normalizeConfiguredBaseUrl(value: string | undefined | null) {
  const trimmed = value?.trim();
  if (!trimmed) {
    return null;
  }
  return trimmed.replace(/\/+$/, '');
}

function normalizeConfiguredText(value: string | undefined | null) {
  const trimmed = value?.trim();
  return trimmed || undefined;
}

interface NetworkProbeDnsTarget {
  dnsServer: string;
  lookupHost: string;
}

interface NetworkProbeHttpTarget {
  url: string;
}

function resolveUrlHostname(value: string | undefined | null) {
  const normalized = normalizeConfiguredBaseUrl(value);
  if (!normalized) {
    return null;
  }
  try {
    return new URL(normalized).hostname;
  } catch {
    return null;
  }
}

function uniqueNonEmptyValues(values: Array<string | null | undefined>) {
  return Array.from(
    new Set(
      values
        .map((value) => `${value ?? ''}`.trim())
        .filter(Boolean)
    )
  );
}

function buildNetworkProbeSystemLookupHosts(authServiceBaseUrl: string) {
  return uniqueNonEmptyValues([
    resolveUrlHostname(authServiceBaseUrl),
    'www.aliyun.com',
    'www.qq.com',
    'www.cloudflare.com'
  ]);
}

function buildNetworkProbeHttpTargets(configuredTargets: string | undefined, authServiceBaseUrl: string): NetworkProbeHttpTarget[] {
  const authHealthUrl = `${authServiceBaseUrl.replace(/\/$/, '')}/healthz`;
  const rawTargets = `${configuredTargets ?? ''}`.trim()
    ? `${configuredTargets ?? ''}`.split(/[,\n;，；|]/g)
    : [
        'https://www.aliyun.com',
        'https://www.qq.com',
        authHealthUrl,
        'https://www.cloudflare.com/cdn-cgi/trace'
      ];
  const seen = new Set<string>();
  return rawTargets
    .map((item) => normalizeConfiguredBaseUrl(item))
    .filter((item): item is string => Boolean(item))
    .filter((url) => {
      try {
        return new URL(url).protocol === 'https:';
      } catch {
        return false;
      }
    })
    .filter((url) => {
      if (seen.has(url)) {
        return false;
      }
      seen.add(url);
      return true;
    })
    .map((url) => ({ url }));
}

function buildNetworkProbeDnsTargets(configuredTargets: string | undefined): NetworkProbeDnsTarget[] {
  const rawTargets = `${configuredTargets ?? ''}`.trim()
    ? `${configuredTargets ?? ''}`.split(/[,\n;，；|]/g)
    : [
        '223.5.5.5:www.aliyun.com',
        '119.29.29.29:www.qq.com',
        '1.1.1.1:one.one.one.one'
      ];
  const targets = rawTargets
    .map((item) => {
      const [dnsServer, lookupHost] = item.split(':').map((part) => part.trim());
      return dnsServer && lookupHost ? { dnsServer, lookupHost } : null;
    })
    .filter((item): item is NetworkProbeDnsTarget => Boolean(item));
  const seen = new Set<string>();
  return targets.filter((target) => {
    const key = `${target.dnsServer}|${target.lookupHost}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

const DEFAULT_PUBLIC_BACKEND_BASE_URL = 'https://api.bjch.cc';
const DEFAULT_PUBLIC_DEVICE_BASE_URL = 'https://device.bjch.cc';

const kt4BackendBaseUrl =
  normalizeConfiguredBaseUrl(process.env.KT4_BACKEND_BASE_URL) ??
  DEFAULT_PUBLIC_BACKEND_BASE_URL;

function resolveKt4ServiceBaseUrl(...candidates: Array<string | undefined>) {
  for (const candidate of candidates) {
    const normalized = normalizeConfiguredBaseUrl(candidate);
    if (normalized) {
      return normalized;
    }
  }
  return kt4BackendBaseUrl;
}

function resolveOptionalKt4ServiceBaseUrl(...candidates: Array<string | undefined>) {
  for (const candidate of candidates) {
    const normalized = normalizeConfiguredBaseUrl(candidate);
    if (normalized) {
      return normalized;
    }
  }
  return null;
}

const authBaseUrl =
  resolveKt4ServiceBaseUrl(process.env.KT4_AUTH_SERVICE_URL, process.env.KT4_AUTH_BASE_URL);
const publicBrandScopeType = normalizeConfiguredText(process.env.KT4_PUBLIC_BRAND_SCOPE_TYPE);
const publicBrandInstitutionId = normalizeConfiguredText(process.env.KT4_PUBLIC_BRAND_INSTITUTION_ID);
const orgBaseUrl = resolveKt4ServiceBaseUrl(process.env.KT4_ORG_SERVICE_URL);
const entitlementBaseUrl = resolveKt4ServiceBaseUrl(process.env.KT4_RESOURCE_SERVICE_URL);
const billingServiceBaseUrl = resolveKt4ServiceBaseUrl(
  process.env.KT4_BILLING_SERVICE_URL,
  process.env.KT4_BILLING_BASE_URL
);
const privateServiceBaseUrl = resolveKt4ServiceBaseUrl(process.env.KT4_PRIVATE_SERVICE_URL);
const privateServiceConfigured = Boolean(
  normalizeConfiguredBaseUrl(process.env.KT4_PRIVATE_SERVICE_URL) ??
  normalizeConfiguredBaseUrl(process.env.KT4_BACKEND_BASE_URL)
);
const deviceServiceBaseUrl = resolveOptionalKt4ServiceBaseUrl(
  process.env.KT4_DEVICE_SERVICE_URL,
  process.env.KT4_DEVICE_RUNTIME_BASE_URL,
  process.env.KT4_DEVICE_RUNTIME_PUBLIC_BASE_URL,
  process.env.KT4_DEVICE_BASE_URL,
  process.env.KT4_RUNTIME_CONTROL_SERVICE_URL
) ?? DEFAULT_PUBLIC_DEVICE_BASE_URL;
const deviceRuntimeServiceConfigured = Boolean(deviceServiceBaseUrl);
const pluginServiceBaseUrl = resolveKt4ServiceBaseUrl(process.env.KT4_PLUGIN_SERVICE_URL);
const gatewayBaseUrl = resolveKt4ServiceBaseUrl(process.env.KT4_GATEWAY_BASE_URL);
const contactProfileServiceBaseUrl = resolveKt4ServiceBaseUrl(process.env.KT4_CONTACT_PROFILE_SERVICE_URL);
const duplicateFanServiceBaseUrl = resolveKt4ServiceBaseUrl(
  process.env.KT4_DUPLICATE_FAN_SERVICE_URL,
  process.env.KT4_DUPLICATE_FAN_BASE_URL
);
const quickPhraseServiceBaseUrl = resolveKt4ServiceBaseUrl(process.env.KT4_QUICK_PHRASE_SERVICE_URL);
const customerInsightServiceBaseUrl = resolveKt4ServiceBaseUrl(
  process.env.KT4_CUSTOMER_INSIGHT_SERVICE_URL,
  process.env.KT4_CUSTOMER_PORTRAIT_SERVICE_URL
);
const announcementConfiguredBaseUrl =
  normalizeConfiguredBaseUrl(process.env.KT4_ANNOUNCEMENT_SERVICE_URL) ??
  normalizeConfiguredBaseUrl(process.env.KT4_ANNOUNCEMENT_BASE_URL) ??
  normalizeConfiguredBaseUrl(process.env.KT4_BACKEND_BASE_URL) ??
  DEFAULT_PUBLIC_DEVICE_BASE_URL;
const announcementServiceBaseUrl = announcementConfiguredBaseUrl ?? kt4BackendBaseUrl;
const announcementServiceConfigured = Boolean(announcementConfiguredBaseUrl);
const announcementPollIntervalMs = Number(process.env.KT4_ANNOUNCEMENT_POLL_INTERVAL_MS);
const supportServiceBaseUrl =
  normalizeConfiguredBaseUrl(process.env.KT4_SUPPORT_SERVICE_URL) ??
  normalizeConfiguredBaseUrl(process.env.KT4_SUPPORT_BASE_URL) ??
  kt4BackendBaseUrl;
const supportServiceConfigured = Boolean(supportServiceBaseUrl);
const assetServiceBaseUrl = resolveKt4ServiceBaseUrl(process.env.KT4_ASSET_SERVICE_URL);
setBusinessDnsProbeHostnames([
  authBaseUrl,
  kt4BackendBaseUrl,
  deviceServiceBaseUrl,
  pluginServiceBaseUrl,
  gatewayBaseUrl,
  contactProfileServiceBaseUrl,
  duplicateFanServiceBaseUrl,
  quickPhraseServiceBaseUrl,
  announcementServiceBaseUrl,
  supportServiceBaseUrl,
  assetServiceBaseUrl
]);
const businessProbeTargetUrl = `${authBaseUrl.replace(/\/$/, '')}/healthz`;
const NETWORK_PROBE_HTTP_TIMEOUT_MS = 2_500;
const NETWORK_PROBE_DNS_TIMEOUT_MS = 1_800;
const NETWORK_PROBE_STABLE_FAILURE_THRESHOLD = 3;
const NETWORK_PROBE_LAST_OK_TTL_MS = 60_000;
const networkProbeHttpTargets = buildNetworkProbeHttpTargets(process.env.KT4_NETWORK_PROBE_HTTP_TARGETS, authBaseUrl);
const networkProbeSystemLookupHosts = buildNetworkProbeSystemLookupHosts(authBaseUrl);
const networkProbeDnsTargets = buildNetworkProbeDnsTargets(process.env.KT4_NETWORK_PROBE_DNS_TARGETS);
const BUSINESS_ENDPOINT_PROBE_TIMEOUT_MS = 4_000;
const BUSINESS_ENDPOINT_DNS_TIMEOUT_MS = 1_800;
const PLATFORM_SOURCE_URLS: Record<string, string> = {
  whatsapp: 'https://web.whatsapp.com',
  facebook: 'https://www.facebook.com/messages',
  messenger: 'https://www.messenger.com',
  telegram: 'https://web.telegram.org/a',
  'telegram-cn': 'https://web.telegram.org/a',
  line: 'https://line.me',
  tiktok: 'https://www.tiktok.com',
  instagram: 'https://www.instagram.com',
  'google-voice': 'https://voice.google.com',
  skype: 'https://web.skype.com'
};

const registryClient = createRegistryClient({
  baseUrl: pluginServiceBaseUrl,
  contractMode: 'kt4'
});

const authClient = createAuthClient({
  authBaseUrl,
  clientMode: runtimeContext.options.runtimeMode,
  clientTag: 'kt4-desktop-client',
  clientBranch: 'mainline',
  contractMode: 'kt4',
  clientType: 'desktop-client',
  clientVersion: APP_VERSION
});

const entitlementClient = createEntitlementClient({
  baseUrl: entitlementBaseUrl,
  contractMode: 'kt4'
});

const consumptionModeClient = createConsumptionModeClient({
  baseUrl: billingServiceBaseUrl
});

const pluginControlClient = createPluginControlClient({
  baseUrl: pluginServiceBaseUrl,
  contractMode: 'kt4'
});

const assetClient = createAssetClient({
  baseUrl: assetServiceBaseUrl,
  contractMode: 'kt4'
});

const contactProfileClient = createContactProfileClient({
  baseUrl: contactProfileServiceBaseUrl,
  contractMode: 'kt4'
});

const quickPhraseClient = createQuickPhraseClient({
  baseUrl: quickPhraseServiceBaseUrl
});

const announcementClient = createAnnouncementClient({
  baseUrl: announcementServiceBaseUrl
});

const supportClient = createSupportClient({
  baseUrl: supportServiceBaseUrl
});

const duplicateFanClient = createDuplicateFanClient({
  baseUrl: duplicateFanServiceBaseUrl
});

const privateServiceClients = new Map<string, PrivateServiceClient>();

function resolveRuntimePrivateServiceBaseUrl() {
  const runtime = authRuntime.snapshot().privateRuntime;
  if (runtime?.enabled && runtime.mirrorBaseUrl) {
    return resolveKt4ServiceBaseUrl(runtime.mirrorBaseUrl);
  }
  return privateServiceBaseUrl;
}

function resolvePrivateServiceClient() {
  const baseUrl = resolveRuntimePrivateServiceBaseUrl();
  const cached = privateServiceClients.get(baseUrl);
  if (cached) {
    return cached;
  }
  const client = createPrivateServiceClient({
    baseUrl,
    contractMode: 'kt4'
  });
  privateServiceClients.set(baseUrl, client);
  return client;
}

const privateServiceClient: PrivateServiceClient = {
  info() {
    return resolvePrivateServiceClient().info();
  },
  getSessionContext(correlationId, identity) {
    return resolvePrivateServiceClient().getSessionContext(correlationId, identity);
  },
  mirrorConversationEvents(batch, correlationId, identity) {
    return resolvePrivateServiceClient().mirrorConversationEvents(batch, correlationId, identity);
  },
  dispatchRiskIntents(batch, correlationId, identity) {
    return resolvePrivateServiceClient().dispatchRiskIntents(batch, correlationId, identity);
  },
  evaluateRisk(request, correlationId, identity) {
    return resolvePrivateServiceClient().evaluateRisk(request, correlationId, identity);
  },
  dispatchNotificationIntents(batch, correlationId, identity) {
    return resolvePrivateServiceClient().dispatchNotificationIntents(batch, correlationId, identity);
  }
};

const authRuntime = createAuthRuntime({
  authBaseUrl,
  clientMode: runtimeContext.options.runtimeMode,
  clientTag: 'kt4-desktop-client',
  clientBranch: 'mainline',
  contractMode: 'kt4',
  clientType: 'desktop-client',
  clientVersion: APP_VERSION,
  publicBrandScopeType,
  publicBrandInstitutionId
});

const clientLanguageRuntime = createClientLanguageRuntime({
  authClient: createAuthClient({
    authBaseUrl,
    clientMode: runtimeContext.options.runtimeMode,
    clientTag: 'kt4-desktop-client',
    clientBranch: 'mainline',
    contractMode: 'kt4',
    clientType: 'desktop-client',
    clientVersion: APP_VERSION
  }),
  appVersion: APP_VERSION,
  cacheFilePath: () => path.join(app.getPath('userData'), 'state', 'client-ui-languages.json')
});

function isDesktopBrandRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function getNestedDesktopBrandRecord(value: unknown, key: string): Record<string, unknown> | undefined {
  if (!isDesktopBrandRecord(value)) {
    return undefined;
  }
  const nested = value[key];
  return isDesktopBrandRecord(nested) ? nested : undefined;
}

function collectLocalizedDesktopBrandLocales(values: unknown[], fallback: Kt4LocalizedTextV1) {
  const locales = new Set<string>(BRAND_LOCALIZED_FIELD_LOCALES);
  for (const locale of Object.keys(fallback)) {
    locales.add(locale);
  }
  for (const value of values) {
    if (!isDesktopBrandRecord(value)) {
      continue;
    }
    for (const locale of Object.keys(value)) {
      locales.add(locale);
    }
  }
  return Array.from(locales);
}

function readExactLocalizedDesktopBrandText(value: unknown, locale: string) {
  if (!isDesktopBrandRecord(value)) {
    return '';
  }
  return normalizeRuntimeText(value[locale]);
}

function readFallbackLocalizedDesktopBrandText(value: unknown, locale: string) {
  const directText = typeof value === 'string' ? normalizeRuntimeText(value) : '';
  if (directText) {
    return directText;
  }

  if (!isDesktopBrandRecord(value)) {
    return '';
  }
  return (
    normalizeRuntimeText(value[locale]) ||
    normalizeRuntimeText(value['en-US']) ||
    normalizeRuntimeText(value['zh-CN'])
  );
}

function normalizeLocalizedBrandFields(fallback: Kt4LocalizedTextV1, ...values: unknown[]): Kt4LocalizedTextV1 {
  const normalized: Kt4LocalizedTextV1 = {};
  for (const locale of collectLocalizedDesktopBrandLocales(values, fallback)) {
    const exactText = values.map((value) => readExactLocalizedDesktopBrandText(value, locale)).find(Boolean);
    const text =
      exactText ||
      values.map((value) => readFallbackLocalizedDesktopBrandText(value, locale)).find(Boolean) ||
      normalizeRuntimeText(fallback[locale]) ||
      normalizeRuntimeText(fallback['en-US']) ||
      normalizeRuntimeText(fallback['zh-CN']);
    if (text) {
      normalized[locale] = text;
    }
  }
  return normalized;
}

function normalizeDesktopBrandLocale(value: unknown): DesktopBrandLocale | null {
  return normalizeDesktopUiLocale(value);
}

function isDesktopBrandLocaleAvailable(locale: DesktopBrandLocale | null | undefined) {
  if (!locale) {
    return false;
  }
  return clientLanguageRuntime.snapshot().options.some((option) => option.value === locale);
}

function resolveDesktopBrandLocale(): DesktopBrandLocale {
  if (desktopBrandLocaleOverride && isDesktopBrandLocaleAvailable(desktopBrandLocaleOverride)) {
    return desktopBrandLocaleOverride;
  }
  const snapshot = clientLanguageRuntime.snapshot();
  const systemLocale = normalizeDesktopUiLocale(app.getLocale());
  if (systemLocale && isDesktopBrandLocaleAvailable(systemLocale)) {
    return systemLocale;
  }
  return snapshot.defaultLocale || 'zh-CN';
}

function resolveLocalizedBrandText(value: Kt4LocalizedTextV1 | undefined, locale: DesktopBrandLocale) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return '';
  }
  return (
    normalizeRuntimeText(value[locale]) ||
    normalizeRuntimeText(value['en-US']) ||
    normalizeRuntimeText(value['zh-CN'])
  );
}

function resolveDesktopBrandProfile(snapshot: DesktopAuthSnapshotV1 | null | undefined): Kt4BrandProfileV1 {
  const brand = snapshot?.brand;
  const adminBrand = getNestedDesktopBrandRecord(brand, 'adminBrand');
  const clientBrand = getNestedDesktopBrandRecord(brand, 'clientBrand');
  return {
    ...DEFAULT_DESKTOP_BRAND_PROFILE,
    ...(brand ?? {}),
    adminTitle: normalizeLocalizedBrandFields(
      DEFAULT_DESKTOP_BRAND_PROFILE.adminTitle as Kt4LocalizedTextV1,
      brand?.adminTitle,
      adminBrand?.title
    ),
    adminSubtitle: normalizeLocalizedBrandFields(
      DEFAULT_DESKTOP_BRAND_PROFILE.adminSubtitle as Kt4LocalizedTextV1,
      brand?.adminSubtitle,
      adminBrand?.subtitle
    ),
    clientTitle: normalizeLocalizedBrandFields(
      DEFAULT_DESKTOP_BRAND_PROFILE.clientTitle as Kt4LocalizedTextV1,
      brand?.clientTitle,
      clientBrand?.title
    ),
    clientSubtitle: normalizeLocalizedBrandFields(
      DEFAULT_DESKTOP_BRAND_PROFILE.clientSubtitle as Kt4LocalizedTextV1,
      brand?.clientSubtitle,
      clientBrand?.subtitle
    ),
    applicationTitle: normalizeLocalizedBrandFields(
      DEFAULT_DESKTOP_BRAND_PROFILE.applicationTitle as Kt4LocalizedTextV1,
      brand?.applicationTitle,
      clientBrand?.applicationTitle,
      clientBrand?.title
    ),
    textLogo: normalizeLocalizedBrandFields(
      DEFAULT_DESKTOP_BRAND_PROFILE.textLogo as Kt4LocalizedTextV1,
      brand?.textLogo,
      clientBrand?.textLogo,
      adminBrand?.textLogo
    )
  };
}

function resolveDesktopAppTitle(snapshot: DesktopAuthSnapshotV1 | null | undefined = authRuntime.snapshot()) {
  const brand = resolveDesktopBrandProfile(snapshot);
  const locale = resolveDesktopBrandLocale();
  return (
    resolveLocalizedBrandText(brand.applicationTitle, locale) ||
    resolveLocalizedBrandText(brand.clientTitle, locale) ||
    DEFAULT_APP_DISPLAY_NAME
  );
}

function resolveDesktopBrandLogoRendererQuery(snapshot: DesktopAuthSnapshotV1 | null | undefined = authRuntime.snapshot()) {
  const brand = resolveDesktopBrandProfile(snapshot);
  const locale = resolveDesktopBrandLocale();
  const logoUrl = normalizeConfiguredText(brand.squareLogoUrl) || normalizeConfiguredText(brand.horizontalLogoUrl);
  const logoText =
    resolveLocalizedBrandText(brand.textLogo, locale) ||
    resolveLocalizedBrandText(brand.clientTitle, locale) ||
    resolveLocalizedBrandText(brand.applicationTitle, locale) ||
    DEFAULT_APP_DISPLAY_NAME;

  return {
    ...(logoUrl ? { brandLogoUrl: logoUrl } : {}),
    brandLogoText: logoText
  };
}

function syncDesktopBrandPresentation(snapshot: DesktopAuthSnapshotV1 | null | undefined = authRuntime.snapshot()) {
  const appTitle = resolveDesktopAppTitle(snapshot);
  app.setName(appTitle);
  runtimeContext.identity.appName = appTitle;

  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) {
      window.setTitle(appTitle);
    }
  }
}

function setDesktopBrandLocale(locale: DesktopBrandLocale) {
  desktopBrandLocaleOverride = locale;
  syncDesktopBrandPresentation();
}

const runtimeControlClient = createDeviceRuntimeClient({
  baseUrl: deviceServiceBaseUrl ?? 'https://device-runtime.example.invalid',
  getDeviceToken: () => authRuntime.ensureDeviceToken(),
  getAccessToken: () => authRuntime.getAccessToken(),
  getDeviceId: () => authRuntime.snapshot().deviceId
});

interface Kt4ApiEnvelope<T> {
  success?: boolean;
  code?: string;
  message?: string;
  data?: T;
  trace_id?: string;
  request_id?: string;
  correlationId?: string;
}

interface Kt4AuthSessionStateData {
  state?: string;
  revocation_reason?: string;
  revocationReason?: string;
  session?: {
    id?: string;
    status?: string;
    revocation_reason?: string;
    revocationReason?: string;
    replaced_by_session?: string;
    replacedBySession?: string;
  } | null;
}

function normalizeAuthSessionStateText(input: unknown) {
  return `${input ?? ''}`.trim().toLowerCase();
}

function resolveAuthSessionStateInvalidReason(
  response: Response,
  payload: Kt4ApiEnvelope<Kt4AuthSessionStateData>,
  data?: Kt4AuthSessionStateData
) {
  const state = normalizeAuthSessionStateText(data?.state);
  const sessionStatus = normalizeAuthSessionStateText(data?.session?.status);
  const text = [
    response.status,
    payload.code,
    payload.message,
    data?.state,
    data?.revocation_reason,
    data?.revocationReason,
    data?.session?.status,
    data?.session?.revocation_reason,
    data?.session?.revocationReason,
    data?.session?.replaced_by_session,
    data?.session?.replacedBySession
  ].map((item) => `${item ?? ''}`).join(' ').toLowerCase();
  const inactiveByState = Boolean(state && state !== 'active');
  const inactiveBySession = Boolean(sessionStatus && sessionStatus !== 'active');
  const failedByEnvelope = payload.success === false || Boolean(payload.code && payload.code !== 'OK');

  if (!response.ok || failedByEnvelope || inactiveByState || inactiveBySession) {
    if (
      text.includes('auth_session_replaced') ||
      text.includes('replaced_by_new_login') ||
      text.includes('replaced_by_session') ||
      text.includes('new_login') ||
      text.includes('账号已在其他位置登录')
    ) {
      return 'auth_session_replaced';
    }
    return 'auth_session_expired';
  }

  return undefined;
}

async function verifyAuthSessionStateForRuntimeControl(
  correlationId: string
): Promise<RuntimeControlAuthSessionVerification> {
  const authSnapshot = authRuntime.snapshot();
  const accessToken = authRuntime.getAccessToken();
  const sessionId = authSnapshot.session?.sessionId;
  if (authSnapshot.status !== 'authenticated' || !accessToken || !sessionId) {
    return {
      active: true,
      sessionId
    };
  }

  const response = await fetch(`${authSnapshot.authBaseUrl.replace(/\/$/, '')}/api/v1/auth/session-state`, {
    method: 'GET',
    headers: sanitizeHttpHeaders({
      Authorization: `Bearer ${accessToken}`,
      'X-Trace-ID': correlationId,
      'X-Correlation-Id': correlationId,
      'X-KTC-Device-Id': authSnapshot.deviceId
    })
  });
  const text = await response.text();
  let payload: Kt4ApiEnvelope<Kt4AuthSessionStateData>;
  try {
    payload = text.trim()
      ? (JSON.parse(text) as Kt4ApiEnvelope<Kt4AuthSessionStateData>)
      : ({} as Kt4ApiEnvelope<Kt4AuthSessionStateData>);
  } catch {
    payload = {
      message: text.trim()
    } as Kt4ApiEnvelope<Kt4AuthSessionStateData>;
  }

  const reason = resolveAuthSessionStateInvalidReason(response, payload, payload.data);
  if (reason) {
    return {
      active: false,
      reason,
      message: payload.message || payload.code,
      sessionId
    };
  }

  return {
    active: true,
    sessionId
  };
}

interface Kt4ListEnvelope<T> {
  items: T[];
}

function buildTeamOverviewFromTeamList(items: DesktopTeamSummaryV1[]): DesktopTeamOverviewV1 {
  const authSnapshot = authRuntime.snapshot();
  const userId = authSnapshot.userId;
  const joinedTeams = Array.isArray(items) ? items : [];
  const createdTeams = joinedTeams.filter((team) => team.createdBy === userId || team.ownerUserId === userId);
  const ownerTeams = joinedTeams.filter((team) => team.myRole === 'owner' || team.ownerUserId === userId);
  const manageableTeams = joinedTeams.filter((team) => team.myRole === 'owner' || team.myRole === 'admin');

  return {
    joinedTeams,
    createdTeams,
    ownerTeams,
    manageableTeams,
    capabilities: {
      clientTeamManagementEnabled: true
    }
  };
}

function isTeamGatewayAuthFailure(response: Response, payload: Kt4ApiEnvelope<unknown>) {
  const code = `${payload.code ?? ''}`.trim().toLowerCase();
  const message = `${payload.message ?? ''}`.trim().toLowerCase();
  return (
    response.status === 401 ||
    code.includes('auth_invalid_token') ||
    code.includes('invalid_token') ||
    code.includes('unauthorized') ||
    message.includes('authorization token is invalid') ||
    message.includes('invalid token') ||
    message.includes('token is invalid') ||
    message.includes('unauthorized')
  );
}

interface DesktopAuthSessionExpiredPayload {
  reason: string;
  source: string;
  occurredAt: string;
  userId?: string | null;
  message?: string;
}

const AUTH_SESSION_EXPIRED_SINGLEFLIGHT_COOLDOWN_MS = 30_000;
let authSessionExpiredSingleflightState: {
  prompted: boolean;
  userId: string | null;
  notifiedAt: number;
  reason: string;
  source: string;
} = {
  prompted: false,
  userId: null,
  notifiedAt: 0,
  reason: '',
  source: ''
};
let authSessionExpiredForceLogoutInFlight: Promise<DesktopAuthSnapshotV1> | null = null;

function resetAuthSessionExpiredSingleflight() {
  authSessionExpiredSingleflightState = {
    prompted: false,
    userId: null,
    notifiedAt: 0,
    reason: '',
    source: ''
  };
  authSessionExpiredForceLogoutInFlight = null;
}

function broadcastAuthSessionExpiredOnce(reason: string, source: string, message?: string) {
  const now = Date.now();
  const authSnapshot = authRuntime.snapshot();
  const userId = authSnapshot.userId ?? null;
  const last = authSessionExpiredSingleflightState;
  if (
    last.prompted &&
    last.userId === userId &&
    now - last.notifiedAt < AUTH_SESSION_EXPIRED_SINGLEFLIGHT_COOLDOWN_MS
  ) {
    return false;
  }

  authSessionExpiredSingleflightState = {
    prompted: true,
    userId,
    notifiedAt: now,
    reason,
    source
  };

  const payload: DesktopAuthSessionExpiredPayload = {
    reason,
    source,
    occurredAt: new Date(now).toISOString(),
    userId,
    message
  };

  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) {
      sendDesktopChannel(window.webContents, 'kt4-desktop:auth-session-expired', payload);
    }
  }
  return true;
}

async function forceLogoutForAuthSessionExpired(
  reason: string,
  source: string,
  message?: string,
  expectedSessionId?: string
) {
  const before = authRuntime.snapshot();
  const guardSessionId = expectedSessionId ?? before.session?.sessionId;
  if (expectedSessionId && before.status === 'authenticated' && before.session?.sessionId !== expectedSessionId) {
    return before;
  }
  if (authSessionExpiredForceLogoutInFlight) {
    return authSessionExpiredForceLogoutInFlight;
  }

  broadcastAuthSessionExpiredOnce(reason, source, message);
  authSessionExpiredForceLogoutInFlight = (async () => {
    const current = authRuntime.snapshot();
    if (current.status !== 'authenticated') {
      await clearSignedInDesktopState();
      applyPrimaryWindowSizingForAuthState(primaryWindow, false);
      void setPrimaryWindowAlwaysOnTop(false, false);
      return current;
    }
    if (guardSessionId && current.session?.sessionId !== guardSessionId) {
      return current;
    }

    const snapshot = await authRuntime.forceLogout(reason);
    const publicBrandSnapshot = await authRuntime.refreshPublicBrandProfile({
      status: snapshot.status,
      lastError: snapshot.lastError
    });
    syncDesktopBrandPresentation(publicBrandSnapshot);
    await clearSignedInDesktopState();
    applyPrimaryWindowSizingForAuthState(primaryWindow, false);
    void setPrimaryWindowAlwaysOnTop(false, false);
    return publicBrandSnapshot;
  })().finally(() => {
    authSessionExpiredForceLogoutInFlight = null;
  });

  return authSessionExpiredForceLogoutInFlight;
}

function isTranslationGatewayAuthFailure(response: Response, payload: Kt4ApiEnvelope<unknown>) {
  const code = `${payload.code ?? ''}`.trim().toLowerCase();
  const message = `${payload.message ?? ''}`.trim().toLowerCase();
  const source = `${code} ${message}`;
  return (
    response.status === 401 ||
    code.includes('gateway_auth_invalid') ||
    code.includes('auth_invalid_token') ||
    code.includes('invalid_token') ||
    code.includes('unauthorized') ||
    message.includes('authorization token is invalid') ||
    message.includes('invalid token') ||
    message.includes('token is invalid') ||
    message.includes('unauthorized') ||
    (response.status === 403 && (source.includes('auth') || source.includes('token') || source.includes('authorization')))
  );
}

async function refreshTranslationGatewayAccessToken(reason: string) {
  try {
    return normalizeRuntimeText(await authRuntime.refreshAccessToken());
  } catch (error) {
    if (isIpcAuthInvalidError(error)) {
      const text = normalizeIpcAuthErrorText(error);
      const forcedLogoutReason =
        text.includes('replaced') ||
        text.includes('kicked') ||
        text.includes('new_login') ||
        text.includes('账号已在其他位置登录')
          ? 'auth_session_replaced'
          : 'auth_session_expired';
      await forceLogoutForAuthSessionExpired(
        forcedLogoutReason,
        reason,
        error instanceof Error ? error.message : String(error ?? ''),
        authRuntime.snapshot().session?.sessionId
      );
    }
    console.warn('[translation] gateway access token refresh failed', {
      reason,
      error: error instanceof Error ? error.message : String(error)
    });
    return '';
  }
}

async function sendTeamGatewayRequest<T>(args: {
  method?: 'GET' | 'POST' | 'PUT';
  endpoint: string;
  payload?: unknown;
}): Promise<T> {
  const accessToken = authRuntime.getAccessToken();
  const authSnapshot = authRuntime.snapshot();
  if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId || !accessToken) {
    throw new Error('org_service_auth_unavailable');
  }
  const identity = runtimeIdentityRuntime.snapshot().identity;
  const correlationId = buildCorrelationId('desktop-team');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
    'X-Trace-ID': correlationId,
    'X-Correlation-Id': correlationId,
    'X-KTC-Device-Id': authSnapshot.deviceId,
    'X-KT4-Actor-User-Id': authSnapshot.userId
  };
  const encodedUserId = encodeSemanticHeaderValue(authSnapshot.userId);
  if (encodedUserId) {
    headers['X-KT4-Actor-User-Id-Encoded'] = encodedUserId;
  }
  if (authSnapshot.username) {
    headers['X-KT4-Actor-Username'] = authSnapshot.username;
    headers['X-KT4-Actor-Username-Encoded'] = encodeSemanticHeaderValue(authSnapshot.username);
  }
  if (identity?.tenantId ?? authSnapshot.privateRuntime?.tenantId) {
    headers['X-KT4-Actor-Org-Id'] = identity?.tenantId ?? authSnapshot.privateRuntime?.tenantId ?? '';
  }
  if (identity?.memberId ?? authSnapshot.privateRuntime?.memberId) {
    headers['X-KT4-Actor-Employee-Id'] = identity?.memberId ?? authSnapshot.privateRuntime?.memberId ?? '';
  }
  const safeHeaders = sanitizeHttpHeaders(headers);
  let response: Response;
  try {
    response = await fetch(`${orgBaseUrl.replace(/\/$/, '')}${args.endpoint}`, {
      method: args.method ?? 'GET',
      headers: safeHeaders,
      body: args.payload === undefined ? undefined : JSON.stringify(args.payload)
    });
  } catch {
    throw new Error('org_service_unreachable');
  }
  const text = await response.text();
  let payload: Kt4ApiEnvelope<T>;
  try {
    payload = text.trim() ? (JSON.parse(text) as Kt4ApiEnvelope<T>) : ({} as Kt4ApiEnvelope<T>);
  } catch {
    payload = { message: text.trim() } as Kt4ApiEnvelope<T>;
  }
  if (!response.ok || (payload.code && payload.code !== 'OK')) {
    if (isTeamGatewayAuthFailure(response, payload as Kt4ApiEnvelope<unknown>)) {
      await forceLogoutForAuthSessionExpired(
        'org_service_auth_failed',
        'desktop-team',
        payload.message || payload.code,
        authSnapshot.session?.sessionId
      );
      throw new Error('org_service_auth_failed');
    }
    const rawMessage = payload.message || payload.code || `${response.status} ${response.statusText}`;
    const normalizedMessage = rawMessage.toLowerCase();
    if (response.status === 404 && normalizedMessage.includes('page not found')) {
      throw new Error('org_service_route_not_found');
    }
    throw new Error(rawMessage);
  }
  if (payload.data === undefined) {
    throw new Error('team_api_empty_response');
  }
  return payload.data;
}

async function sendTranslationGatewayRequest<T>(args: {
  method?: 'GET' | 'POST';
  endpoint: string;
  payload?: unknown;
  tracePrefix?: string;
}): Promise<T> {
  const initialAccessToken = authRuntime.getAccessToken();
  const authSnapshot = authRuntime.snapshot();
  if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId || !initialAccessToken) {
    await forceLogoutForAuthSessionExpired(
      'translation_gateway_auth_unavailable',
      args.tracePrefix ?? 'desktop-translation',
      'translation_client_execution_auth_unavailable'
    );
    throw new Error('auth_session_expired');
  }
  const authUserId = authSnapshot.userId;
  const correlationId = buildCorrelationId(args.tracePrefix ?? 'desktop-translation');
  const buildHeaders = (accessToken: string): Record<string, string> => sanitizeHttpHeaders({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
    'X-Trace-ID': correlationId,
    'X-Correlation-Id': correlationId,
    'X-KTC-Device-Id': authSnapshot.deviceId,
    'X-KT4-Actor-User-Id': authUserId,
    'X-KT4-Client-Version': APP_VERSION,
    ...(authSnapshot.username ? { 'X-KT4-Actor-Username': authSnapshot.username } : {})
  });

  const perform = async (accessToken: string) => {
    const response = await fetch(`${gatewayBaseUrl.replace(/\/$/, '')}${args.endpoint}`, {
      method: args.method ?? 'POST',
      headers: buildHeaders(accessToken),
      body: args.payload === undefined ? undefined : JSON.stringify(args.payload)
    });
    const text = await response.text();
    let payload: Kt4ApiEnvelope<T>;
    try {
      payload = text.trim() ? (JSON.parse(text) as Kt4ApiEnvelope<T>) : ({} as Kt4ApiEnvelope<T>);
    } catch {
      payload = { message: text.trim() } as Kt4ApiEnvelope<T>;
    }
    return { response, payload };
  };

  let result = await perform(initialAccessToken);
  let retriedAfterAuthFailure = false;
  if (
    (!result.response.ok || (result.payload.code && result.payload.code !== 'OK')) &&
    isTranslationGatewayAuthFailure(result.response, result.payload as Kt4ApiEnvelope<unknown>)
  ) {
    const refreshedAccessToken = await refreshTranslationGatewayAccessToken(args.tracePrefix ?? 'desktop-translation');
    if (refreshedAccessToken) {
      result = await perform(refreshedAccessToken);
      retriedAfterAuthFailure = true;
    }

    if (
      !refreshedAccessToken ||
      ((!result.response.ok || (result.payload.code && result.payload.code !== 'OK')) &&
        isTranslationGatewayAuthFailure(result.response, result.payload as Kt4ApiEnvelope<unknown>))
    ) {
      const code = `${result.payload.code ?? ''}`.trim();
      const message = result.payload.message || code || `${result.response.status} ${result.response.statusText}`;
      await forceLogoutForAuthSessionExpired(
        'translation_gateway_auth_expired',
        args.tracePrefix ?? 'desktop-translation',
        code ? `${code}:${message}` : message,
        authSnapshot.session?.sessionId
      );
      throw new Error('auth_session_expired');
    }
  }

  const { response, payload } = result;
  if (!response.ok || (payload.code && payload.code !== 'OK')) {
    const code = `${payload.code ?? ''}`.trim();
    const message = payload.message || code || `${response.status} ${response.statusText}`;
    throw new Error(code ? `${code}:${message}` : message);
  }
  if (payload.data === undefined) {
    throw new Error('translation_client_execution_empty_response');
  }
  if (retriedAfterAuthFailure) {
    resetAuthSessionExpiredSingleflight();
  }
  return payload.data;
}

function buildLocalTranslationPreparePayload(request: TranslationRequestV1): TranslationClientExecutionPrepareRequestV1 {
  const authSnapshot = authRuntime.snapshot();
  const identity = runtimeIdentityRuntime.snapshot().identity;
  const expectedQuotaOwnershipVersion = resolveCurrentQuotaOwnershipVersion(request.expectedQuotaOwnershipVersion);
  const observedConsumptionMode = normalizeConsumptionModeCode(request.observedConsumptionMode ?? resolveCurrentConsumptionMode());
  return {
    requestId: request.requestId,
    conversationId: request.conversationId,
    messageId: request.messageId,
    clientMessageId: request.clientMessageId,
    institutionId: identity?.tenantId ?? authSnapshot.privateRuntime?.tenantId ?? undefined,
    employeeId: identity?.memberId ?? authSnapshot.privateRuntime?.memberId ?? undefined,
    userId: authSnapshot.userId,
    username: authSnapshot.username,
    deviceId: authSnapshot.deviceId,
    mode: 'translate',
    sourceLang: request.sourceLang,
    targetLang: request.targetLang,
    text: request.text,
    observedConsumptionMode,
    ...(observedConsumptionMode === 'character' && typeof expectedQuotaOwnershipVersion === 'number'
      ? { expectedQuotaOwnershipVersion }
      : {})
  };
}

async function prepareLocalTranslationExecution(request: TranslationRequestV1) {
  return sendTranslationGatewayRequest<TranslationClientExecutionPrepareResultV1>({
    endpoint: '/api/v1/translations/client-executions/prepare',
    payload: buildLocalTranslationPreparePayload(request),
    tracePrefix: 'desktop-translation-prepare'
  });
}

async function completeLocalTranslationExecution(
  execution: TranslationClientExecutionPrepareResultV1,
  payload: TranslationClientExecutionCompleteRequestV1
) {
  return sendTranslationGatewayRequest<TranslationClientExecutionResultV1>({
    endpoint: `/api/v1/translations/client-executions/${encodeURIComponent(execution.executionId)}/complete`,
    payload,
    tracePrefix: 'desktop-translation-complete'
  });
}

async function failLocalTranslationExecution(
  execution: TranslationClientExecutionPrepareResultV1,
  payload: TranslationClientExecutionFailRequestV1
) {
  return sendTranslationGatewayRequest<TranslationClientExecutionResultV1>({
    endpoint: `/api/v1/translations/client-executions/${encodeURIComponent(execution.executionId)}/fail`,
    payload,
    tracePrefix: 'desktop-translation-fail'
  });
}

function countTranslationChars(input: unknown) {
  return Array.from(`${input ?? ''}`.trim()).length;
}

function normalizeTranslationLanguageForComparison(input?: string | null) {
  const normalized = `${input ?? ''}`.trim().replace(/_/g, '-').toLowerCase();
  if (!normalized) {
    return '';
  }
  if (normalized === 'zh-hans' || normalized === 'zh-cn') {
    return 'zh-hans-cn';
  }
  return normalized;
}

function translationLanguageFamily(input?: string | null) {
  const normalized = normalizeTranslationLanguageForComparison(input);
  if (!normalized || normalized === 'auto') {
    return '';
  }
  if (normalized.startsWith('zh-') || normalized === 'zh') {
    return 'zh';
  }
  return normalized.split('-')[0] ?? normalized;
}

function isLikelyChineseText(input: string) {
  const text = `${input ?? ''}`.trim();
  return /[\u3400-\u9fff]/u.test(text) && !/[A-Za-z]{3,}/u.test(text);
}

function shouldBypassLocalTranslationProvider(request: TranslationRequestV1) {
  const sourceFamily = translationLanguageFamily(request.sourceLang);
  const targetFamily = translationLanguageFamily(request.targetLang);
  if (sourceFamily && targetFamily && sourceFamily === targetFamily) {
    return true;
  }
  return targetFamily === 'zh' && isLikelyChineseText(request.text);
}

function buildLocalPreviewUsage(input: {
  request: TranslationRequestV1;
  translatedText: string;
  provider: TranslationUsageV1['provider'];
  providerLatencyMs?: number;
  totalMs: number;
  detectedSourceLang?: string;
  notRequired?: boolean;
}): TranslationUsageV1 {
  const sourceCharCount = countTranslationChars(input.request.text);
  const resultCharCount = countTranslationChars(input.translatedText);
  const notRequired =
    input.notRequired === true ||
    `${input.request.text ?? ''}`.trim() === `${input.translatedText ?? ''}`.trim();
  return {
    sourceCharCount,
    contextCharCount: 0,
    resultCharCount,
    billableCharCount: notRequired ? 0 : sourceCharCount,
    chargedCharCount: notRequired ? 0 : sourceCharCount,
    provider: input.provider,
    mode: input.request.mode,
    latencyMs: Math.max(1, input.totalMs),
    queueWaitMs: 0,
    providerLatencyMs: Math.max(0, input.providerLatencyMs ?? input.totalMs),
    billingMs: 0,
    totalMs: Math.max(1, input.totalMs),
    success: true,
    billable: !notRequired && sourceCharCount > 0,
    billingReason: notRequired ? 'not_required' : 'settle',
    billingStatus: notRequired ? 'not_required' : 'consume_pending',
    usageVersion: 'translation-usage-v1',
    executionSide: notRequired ? 'cache' : 'client',
    cachePolicy: notRequired ? 'hit' : 'miss'
  };
}

function buildLocalTranslationSettlePayload(
  request: TranslationRequestV1,
  previewRequest: LocalTranslationPreviewRequestV1 & RuntimeBridgeTargetMetaV1,
  result: TranslationResultV1
): TranslationClientExecutionSettleRequestV1 {
  const authSnapshot = authRuntime.snapshot();
  const identity = runtimeIdentityRuntime.snapshot().identity;
  const expectedQuotaOwnershipVersion = resolveCurrentQuotaOwnershipVersion(request.expectedQuotaOwnershipVersion);
  const observedConsumptionMode = normalizeConsumptionModeCode(request.observedConsumptionMode ?? resolveCurrentConsumptionMode());
  return {
    requestId: request.requestId,
    conversationId: request.conversationId,
    messageId: request.messageId,
    clientMessageId: request.clientMessageId,
    institutionId: identity?.tenantId ?? authSnapshot.privateRuntime?.tenantId ?? undefined,
    employeeId: identity?.memberId ?? authSnapshot.privateRuntime?.memberId ?? undefined,
    userId: authSnapshot.userId,
    username: authSnapshot.username,
    deviceId: authSnapshot.deviceId,
    platform: previewRequest.platform,
    platformAccountId: previewRequest.accountId,
    provider: result.usage.provider,
    purpose: request.purpose,
    contextMode: request.contextMode,
    contextDigest: request.contextDigest,
    mode: request.mode,
    sourceLang: request.sourceLang,
    targetLang: request.targetLang,
    text: request.text,
    contextMessages: request.contextMessages,
    translatedText: result.translatedText ?? '',
    detectedSourceLang: result.detectedSourceLang,
    latencyMs: result.usage.totalMs ?? result.usage.latencyMs,
    observedConsumptionMode,
    ...(observedConsumptionMode === 'character' && typeof expectedQuotaOwnershipVersion === 'number'
      ? { expectedQuotaOwnershipVersion }
      : {})
  };
}

async function settleLocalTranslationExecution(
  request: TranslationRequestV1,
  previewRequest: LocalTranslationPreviewRequestV1 & RuntimeBridgeTargetMetaV1,
  result: TranslationResultV1
) {
  return sendTranslationGatewayRequest<TranslationClientExecutionResultV1>({
    endpoint: '/api/v1/translations/client-executions/settle',
    payload: buildLocalTranslationSettlePayload(request, previewRequest, result),
    tracePrefix: 'desktop-translation-settle'
  });
}

type CustomerInsightChartPreference = 'auto' | 'radar' | 'horizontal_bar';
type CustomerInsightMode = 'chart' | 'data_collection' | 'boundary' | 'out_of_scope';

interface CustomerInsightMessageWindowItem {
  messageId?: string;
  clientMessageId?: string;
  direction: 'customer' | 'business';
  text: string;
  occurredAt?: string;
}

interface CustomerInsightMetric {
  key: string;
  label: string;
  score: number;
  maxScore?: number;
  reason?: string;
  evidenceRefs?: string[];
  messageRefs?: string[];
}

interface CustomerInsightEvaluation {
  summary?: string;
  positiveSignals?: string[];
  riskSignals?: string[];
  nextActions?: string[];
  evidenceRefs?: string[];
}

interface CustomerInsightQuickReply {
  title?: string;
  goal?: string;
  tone?: string;
  text: string;
}

interface CustomerInsightQuickReplyGroup {
  style?: string;
  label?: string;
  description?: string;
  replies?: CustomerInsightQuickReply[];
}

interface CustomerInsightEvidence {
  messageId?: string;
  clientMessageId?: string;
  direction?: 'customer' | 'business';
  text?: string;
  occurredAt?: string;
}

interface CustomerInsightPortraitV1 {
  portraitId?: string;
  id?: string;
  mode: CustomerInsightMode;
  title?: string;
  chartType?: 'radar' | 'horizontal_bar' | '';
  userIntent?: string;
  metrics?: CustomerInsightMetric[];
  evaluation?: CustomerInsightEvaluation | string;
  quickReplyGroups?: CustomerInsightQuickReplyGroup[];
  evidence?: CustomerInsightEvidence[];
  confidence?: number;
  completeness?: number;
  missingSignals?: string[];
  message?: string;
  isPrimary?: boolean;
  generatedAt?: string;
  updatedAt?: string;
}

interface CustomerInsightPortraitListResultV1 {
  items: CustomerInsightPortraitV1[];
  total: number;
  limit: number;
  offset: number;
}

interface RuntimeCustomerPortraitTabV1 {
  id: string;
  serverPortraitId?: string;
  mode: CustomerInsightMode;
  title: string;
  status: 'temporary' | 'pinned';
  chartType?: 'radar' | 'horizontal_bar';
  userIntent: string;
  generatedAt?: string;
  updatedAt?: string;
  result: {
    metrics?: CustomerInsightMetric[];
    evaluation?: string;
    quickReplyGroups?: CustomerInsightQuickReplyGroup[];
    evidence?: CustomerInsightEvidence[];
    confidence?: number;
    completeness?: number;
    missingSignals?: string[];
  };
  message?: string;
}

function normalizeCustomerInsightText(value: unknown) {
  const text = typeof value === 'string' ? value.trim() : '';
  return text || undefined;
}

function normalizeCustomerInsightChartPreference(value: unknown): CustomerInsightChartPreference {
  return value === 'radar' || value === 'horizontal_bar' ? value : 'auto';
}

function normalizeCustomerInsightCompleteness(value: unknown) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return 0;
  }
  return numeric <= 1 ? Math.round(numeric * 100) : Math.round(numeric);
}

function normalizeCustomerInsightLimit(value: unknown) {
  const numeric = Number(value ?? 20);
  if (!Number.isFinite(numeric)) {
    return 20;
  }
  return Math.min(50, Math.max(1, Math.floor(numeric)));
}

function normalizeCustomerInsightOffset(value: unknown) {
  const numeric = Number(value ?? 0);
  if (!Number.isFinite(numeric)) {
    return 0;
  }
  return Math.max(0, Math.floor(numeric));
}

function formatCustomerInsightEvaluation(value: CustomerInsightEvaluation | string | undefined, fallback: string) {
  if (typeof value === 'string') {
    return value.trim() || fallback;
  }
  const lines: string[] = [];
  if (value?.summary) {
    lines.push(value.summary);
  }
  if (value?.positiveSignals?.length) {
    lines.push(`积极信号：${value.positiveSignals.join('；')}`);
  }
  if (value?.riskSignals?.length) {
    lines.push(`风险信号：${value.riskSignals.join('；')}`);
  }
  if (value?.nextActions?.length) {
    lines.push(`下一步：${value.nextActions.join('；')}`);
  }
  return lines.join('\n').trim() || fallback;
}

function buildCustomerInsightFallbackTarget(request: RuntimeBridgeTargetMetaV1) {
  return `${request.platform}:${request.accountId}:${request.viewId}`;
}

function buildRuntimeCustomerPortraitTab(
  portrait: CustomerInsightPortraitV1,
  requestFallback: { userIntent?: string; fallbackTargetId?: string }
): RuntimeCustomerPortraitTabV1 {
  const mode = portrait.mode === 'out_of_scope' ? 'boundary' : portrait.mode;
  const serverPortraitId = normalizeCustomerInsightText(portrait.portraitId ?? portrait.id);
  const fallbackId = normalizeCustomerInsightText(requestFallback.fallbackTargetId) ?? buildCorrelationId('customer-portrait');
  const id = serverPortraitId ?? fallbackId;
  const userIntent = normalizeCustomerInsightText(portrait.userIntent) ?? normalizeCustomerInsightText(requestFallback.userIntent) ?? '客户画像';
  const title = normalizeCustomerInsightText(portrait.title) ?? (mode === 'data_collection' ? '画像信息不足' : '客户画像');
  return {
    id,
    ...(serverPortraitId ? { serverPortraitId } : {}),
    mode,
    title,
    status: portrait.isPrimary === true ? 'pinned' : 'temporary',
    ...(portrait.chartType === 'radar' || portrait.chartType === 'horizontal_bar'
      ? { chartType: portrait.chartType }
      : {}),
    userIntent,
    generatedAt: normalizeCustomerInsightText(portrait.generatedAt),
    updatedAt: normalizeCustomerInsightText(portrait.updatedAt),
    result: {
      metrics: Array.isArray(portrait.metrics) ? portrait.metrics : [],
      evaluation: formatCustomerInsightEvaluation(
        portrait.evaluation,
        mode === 'data_collection' ? '当前信息不足，建议先补齐关键沟通信号。' : '暂无评价'
      ),
      quickReplyGroups: Array.isArray(portrait.quickReplyGroups) ? portrait.quickReplyGroups : [],
      evidence: Array.isArray(portrait.evidence) ? portrait.evidence : [],
      confidence: typeof portrait.confidence === 'number' ? portrait.confidence : undefined,
      completeness: normalizeCustomerInsightCompleteness(portrait.completeness),
      missingSignals: Array.isArray(portrait.missingSignals) ? portrait.missingSignals : []
    },
    message: normalizeCustomerInsightText(portrait.message)
  };
}

function buildCustomerInsightHeaders(correlationId: string) {
  const accessToken = authRuntime.getAccessToken();
  const authSnapshot = authRuntime.snapshot();
  if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId || !accessToken) {
    throw new Error('customer_insight_auth_unavailable');
  }
  const identity = runtimeIdentityRuntime.snapshot().identity;
  const orgId = identity?.tenantId ?? authSnapshot.privateRuntime?.tenantId;
  const teamId = identity?.customerId ?? authSnapshot.privateRuntime?.customerId;
  const employeeId = identity?.memberId ?? authSnapshot.privateRuntime?.memberId;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
    'X-Trace-ID': correlationId,
    'X-Correlation-Id': correlationId,
    'X-KTC-Device-Id': authSnapshot.deviceId,
    'X-KT4-Actor-User-Id': authSnapshot.userId
  };
  if (authSnapshot.username) {
    headers['X-KT4-Actor-Username'] = authSnapshot.username;
  }
  if (orgId) {
    headers['X-KT4-Actor-Org-Id'] = orgId;
  }
  if (teamId) {
    headers['X-KT4-Actor-Team-Id'] = teamId;
  }
  if (employeeId) {
    headers['X-KT4-Actor-Employee-Id'] = employeeId;
  }
  return sanitizeHttpHeaders(headers);
}

async function sendCustomerInsightGatewayRequest<T>(args: {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  endpoint: string;
  query?: Record<string, string | number | boolean | undefined>;
  payload?: unknown;
}): Promise<T> {
  const correlationId = buildCorrelationId('desktop-customer-insight');
  const url = new URL(`${customerInsightServiceBaseUrl.replace(/\/$/, '')}${args.endpoint}`);
  Object.entries(args.query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      url.searchParams.set(key, String(value));
    }
  });
  const headers = buildCustomerInsightHeaders(correlationId);
  const body = args.payload === undefined ? undefined : JSON.stringify(args.payload);

  let response: Response;
  try {
    response = await fetch(url, {
      method: args.method ?? 'GET',
      headers,
      body
    });
  } catch {
    throw new Error('customer_insight_service_unreachable');
  }

  const text = await response.text();
  let payload: Kt4ApiEnvelope<T>;
  try {
    payload = text.trim() ? (JSON.parse(text) as Kt4ApiEnvelope<T>) : ({} as Kt4ApiEnvelope<T>);
  } catch {
    payload = { message: text.trim().slice(0, 500) } as Kt4ApiEnvelope<T>;
  }

  const failed = !response.ok || payload.success === false || (payload.code !== undefined && payload.code !== 'OK');
  if (failed) {
    const rawMessage = payload.message || payload.code || `${response.status} ${response.statusText}`;
    const normalizedMessage = rawMessage.toLowerCase();
    if (response.status === 401 || normalizedMessage.includes('token') || normalizedMessage.includes('unauthorized')) {
      throw new Error('customer_insight_auth_failed');
    }
    if (response.status === 404 && normalizedMessage.includes('page not found')) {
      throw new Error('customer_insight_route_not_found');
    }
    if (normalizedMessage.startsWith('<!doctype') || normalizedMessage.startsWith('<html')) {
      throw new Error('customer_insight_service_invalid_response');
    }
    throw new Error(rawMessage);
  }

  if (payload.data === undefined) {
    return {} as T;
  }
  return payload.data;
}

function buildCustomerInsightTargetPayload(request: RuntimeBridgeTargetMetaV1 & {
  conversationId?: string;
  contactId?: string;
  targetUid?: string;
}) {
  const fallback = buildCustomerInsightFallbackTarget(request);
  return {
    platform: request.platform,
    accountId: request.accountId,
    conversationId: normalizeCustomerInsightText(request.conversationId) ?? fallback,
    contactId: normalizeCustomerInsightText(request.contactId),
    targetUid: normalizeCustomerInsightText(request.targetUid)
  };
}
async function listMyTeams(): Promise<DesktopTeamSummaryV1[]> {
  const result = await sendTeamGatewayRequest<Kt4ListEnvelope<DesktopTeamSummaryV1>>({
    endpoint: '/api/v1/org/my/teams'
  });
  return result.items;
}

async function getMyTeamOverview(): Promise<DesktopTeamOverviewV1> {
  try {
    return await sendTeamGatewayRequest<DesktopTeamOverviewV1>({
      endpoint: '/api/v1/org/my/team-overview'
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error ?? '');
    if (!message.includes('org_service_route_not_found')) {
      throw error;
    }
    return buildTeamOverviewFromTeamList(await listMyTeams());
  }
}

async function getMyTeamMembershipOverview(): Promise<DesktopTeamOverviewV1> {
  try {
    return await sendTeamGatewayRequest<DesktopTeamOverviewV1>({
      endpoint: '/api/v1/org/my/team-membership-overview'
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error ?? '');
    if (!message.includes('org_service_route_not_found')) {
      throw error;
    }
    return getMyTeamOverview();
  }
}

async function createMyTeam(request: DesktopTeamCreateRequestV1): Promise<DesktopTeamDetailV1> {
  const payload: DesktopTeamCreateRequestV1 = {
    name: request.name
  };
  if (request.parentTeamId) {
    payload.parentTeamId = request.parentTeamId;
  }
  return sendTeamGatewayRequest<DesktopTeamDetailV1>({
    method: 'POST',
    endpoint: '/api/v1/org/my/teams',
    payload
  });
}

async function getMyTeamDetail(teamId: string): Promise<DesktopTeamDetailV1> {
  return sendTeamGatewayRequest<DesktopTeamDetailV1>({
    endpoint: `/api/v1/org/my/teams/${encodeURIComponent(teamId)}`
  });
}

async function listMyTeamMembers(teamId: string): Promise<DesktopTeamMemberV1[]> {
  const result = await sendTeamGatewayRequest<Kt4ListEnvelope<DesktopTeamMemberV1>>({
    endpoint: `/api/v1/org/my/teams/${encodeURIComponent(teamId)}/members`
  });
  return result.items;
}

async function addMyTeamMember(request: DesktopTeamMemberAddRequestV1): Promise<DesktopTeamMemberV1> {
  const payload: {
    username: string;
    displayName?: string;
    initialPassword?: string;
    teamRole: DesktopTeamRoleV1;
  } = {
    username: request.username,
    teamRole: request.teamRole ?? 'member'
  };
  if (request.displayName) {
    payload.displayName = request.displayName;
  }
  if (request.initialPassword) {
    payload.initialPassword = request.initialPassword;
  }
  return sendTeamGatewayRequest<DesktopTeamMemberV1>({
    method: 'POST',
    endpoint: `/api/v1/org/my/teams/${encodeURIComponent(request.teamId)}/members`,
    payload
  });
}

async function setMyTeamMemberRole(teamId: string, userId: string, role: DesktopTeamRoleV1): Promise<DesktopTeamMemberV1> {
  const action = role === 'admin' ? 'promote-admin' : 'demote-member';
  return sendTeamGatewayRequest<DesktopTeamMemberV1>({
    method: 'POST',
    endpoint: `/api/v1/org/my/teams/${encodeURIComponent(teamId)}/members/${encodeURIComponent(userId)}/${action}`
  });
}

async function removeMyTeamMember(teamId: string, userId: string): Promise<DesktopTeamMemberV1> {
  return sendTeamGatewayRequest<DesktopTeamMemberV1>({
    method: 'POST',
    endpoint: `/api/v1/org/my/teams/${encodeURIComponent(teamId)}/members/${encodeURIComponent(userId)}/remove`
  });
}
const runtimeIdentityRuntime = createRuntimeIdentityRuntime({
  baseUrl: orgBaseUrl,
  authRuntime
});
const entitlementRuntime = createEntitlementRuntime({
  client: entitlementClient,
  authRuntime,
  identityRuntime: runtimeIdentityRuntime
});
const ENTITLEMENT_CHARGED_TRANSLATION_REFRESH_COALESCE_MS = 1_000;
let chargedTranslationEntitlementRefreshTimer: NodeJS.Timeout | null = null;
let chargedTranslationEntitlementRefreshReason: string | null = null;

function resolveCurrentQuotaOwnershipVersion(preferredVersion?: number) {
  if (typeof preferredVersion === 'number' && Number.isFinite(preferredVersion) && preferredVersion > 0) {
    return Math.floor(preferredVersion);
  }
  const statusBarVersion = entitlementRuntime.snapshot().statusBar?.quotaOwnershipVersion;
  return typeof statusBarVersion === 'number' && Number.isFinite(statusBarVersion) && statusBarVersion > 0
    ? Math.floor(statusBarVersion)
    : undefined;
}

function normalizeConsumptionModeCode(value?: string): Kt4ConsumptionModeCodeV1 {
  return value === 'port' || value === 'day' || value === 'character' ? value : 'character';
}

function resolveCurrentConsumptionMode(): Kt4ConsumptionModeCodeV1 {
  return normalizeConsumptionModeCode(consumptionModeRuntime.snapshot().policy?.effectiveMode);
}

function withCurrentTranslationConsumptionMode<T extends TranslationRequestV1>(request: T): T {
  const observedConsumptionMode = normalizeConsumptionModeCode(request.observedConsumptionMode ?? resolveCurrentConsumptionMode());
  const expectedQuotaOwnershipVersion = resolveCurrentQuotaOwnershipVersion(request.expectedQuotaOwnershipVersion);
  const next: T = {
    ...request,
    observedConsumptionMode
  };
  if (observedConsumptionMode !== 'character') {
    delete next.expectedQuotaOwnershipVersion;
    return next;
  }
  if (typeof expectedQuotaOwnershipVersion === 'number') {
    next.expectedQuotaOwnershipVersion = expectedQuotaOwnershipVersion;
  }
  return next;
}

function isConsumptionModeChangedError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return message.includes('translation consumption mode changed') || message.includes('translation_consumption_mode_changed');
}

async function translateWithCurrentConsumptionMode(
  request: TranslationRequestV1,
  reason: string
): Promise<TranslationResultV1> {
  try {
    return await translationOrchestrator.translate(withCurrentTranslationConsumptionMode(request));
  } catch (error) {
    if (!isConsumptionModeChangedError(error)) {
      throw error;
    }
    await consumptionModeRuntime.sync(buildCorrelationId(`desktop-consumption-mode-refresh-${reason}`)).catch((syncError) => {
      console.warn('[consumption-mode] refresh after mode change failed', {
        reason,
        error: syncError instanceof Error ? syncError.message : String(syncError)
      });
    });
    const retryRequest = { ...request };
    delete retryRequest.observedConsumptionMode;
    return await translationOrchestrator.translate(withCurrentTranslationConsumptionMode(retryRequest));
  }
}

function refreshEntitlementAfterChargedTranslation(result: TranslationResultV1, reason: string) {
  const chargedCharCount = result.usage?.chargedCharCount ?? 0;
  if (result.usage?.billingStatus !== 'charged' || chargedCharCount <= 0) {
    return;
  }

  chargedTranslationEntitlementRefreshReason = reason;
  if (chargedTranslationEntitlementRefreshTimer) {
    return;
  }

  chargedTranslationEntitlementRefreshTimer = setTimeout(() => {
    const refreshReason = chargedTranslationEntitlementRefreshReason ?? reason;
    chargedTranslationEntitlementRefreshTimer = null;
    chargedTranslationEntitlementRefreshReason = null;
    void refreshEntitlementRuntime(refreshReason);
  }, ENTITLEMENT_CHARGED_TRANSLATION_REFRESH_COALESCE_MS);
}

interface DesktopConsumptionModeSwitchResult {
  status: 'ok' | 'policy-saved-entitlement-refresh-failed';
  policy: DesktopConsumptionModePolicyV1;
  entitlement: ReturnType<typeof entitlementRuntime.snapshot>;
  runtimeSummary: HostRuntimeSnapshot;
  error?: string;
}

function broadcastEntitlementStatusBarChanged(reason: string, entitlement: ReturnType<typeof entitlementRuntime.snapshot>) {
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) {
      sendDesktopChannel(window.webContents, 'kt4-desktop:entitlement-statusbar-changed', {
        reason,
        entitlement
      });
    }
  }
}

function broadcastConsumptionModePolicyChanged(reason: string, policy: DesktopConsumptionModePolicyV1 | null) {
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) {
      sendDesktopChannel(window.webContents, 'kt4-desktop:consumption-mode-policy-changed', {
        reason,
        policy
      });
    }
  }
}

async function refreshEntitlementRuntime(correlationId: string) {
  const snapshot = await entitlementRuntime.sync(correlationId).catch((error) => {
    console.warn('[entitlement-runtime] refresh failed', {
      correlationId,
      error: error instanceof Error ? error.message : String(error)
    });
    return entitlementRuntime.snapshot();
  });
  broadcastEntitlementStatusBarChanged(correlationId, snapshot);
  return snapshot;
}
const consumptionModeRuntime = createConsumptionModeRuntime({
  client: consumptionModeClient,
  authRuntime,
  identityRuntime: runtimeIdentityRuntime
});
const avatarCacheRuntime = createAvatarCacheRuntime({
  assetClient,
  authRuntime
});
const contactProfileCacheRuntime = createContactProfileCacheRuntime({
  authRuntime
});
const contactProfileRuntime = createContactProfileRuntime({
  client: contactProfileClient,
  authRuntime,
  avatarCacheRuntime,
  cacheRuntime: contactProfileCacheRuntime
});
const quickPhraseRuntime = createQuickPhraseRuntime({
  client: quickPhraseClient,
  assetClient,
  authRuntime,
  identityRuntime: runtimeIdentityRuntime,
  initialStatus: process.env.KT4_QUICK_PHRASE_CAPABILITY_STATUS as QuickPhraseCapabilityStatusV1 | undefined,
  disabledReason: process.env.KT4_QUICK_PHRASE_CAPABILITY_REASON
});
const announcementRuntime = createAnnouncementRuntime({
  client: announcementClient,
  authRuntime,
  clientVersion: APP_VERSION,
  serviceConfigured: announcementServiceConfigured,
  pollIntervalMs: Number.isFinite(announcementPollIntervalMs) ? announcementPollIntervalMs : undefined
});
const supportRuntime = createSupportRuntime({
  client: supportClient,
  assetClient,
  authRuntime,
  clientVersion: APP_VERSION,
  serviceConfigured: supportServiceConfigured,
  diagnosticsProvider: buildDesktopSystemInfo,
  screenshotProvider: captureSupportFeedbackScreenshot,
  correlationIdFactory: buildCorrelationId
});
const duplicateFanRuntime = createDuplicateFanRuntime({
  client: duplicateFanClient,
  authRuntime,
  serviceConfigured: Boolean(duplicateFanServiceBaseUrl),
  correlationIdFactory: buildCorrelationId
});
const validContactRuntimeContactSyncOutbox = createValidContactRuntimeContactSyncOutbox({
  authRuntime,
  duplicateFanRuntime
});
const duplicateFanWorkbenchRuntime = createDuplicateFanWorkbenchRuntime({
  authRuntime,
  duplicateFanRuntime
});
const localPersistenceRuntime = createLocalPersistenceRuntime({
  defaultSecondaryNavMode: 'fixed'
});
const runtimeControlRuntime = createRuntimeControlRuntime({
  client: runtimeControlClient,
  authRuntime,
  clientVersion: APP_VERSION,
  platform: process.platform,
  serviceConfigured: deviceRuntimeServiceConfigured,
  verifyAuthSession: verifyAuthSessionStateForRuntimeControl,
  onForcedLogout: async (reason, sessionId) => {
    await handleForcedLogout(reason, 'runtime-control', sessionId);
  },
  onRuntimeConfig: async (config) => {
    applyWorkspaceBrowserKeepaliveConfig(config);
  },
  runtimeSummaryProvider: buildDeviceRuntimeSummary,
  onCommand: handleDeviceRuntimeCommand
});

const DEFAULT_WORKSPACE_ZOOM_FACTOR = 1;
const MIN_WORKSPACE_ZOOM_FACTOR = 0.6;
const MAX_WORKSPACE_ZOOM_FACTOR = 2;
type WorkspaceZoomShortcutAction = 'increase' | 'decrease' | 'reset';
let currentAppliedWorkspaceZoomFactor: number | null = null;

function clampWorkspaceZoomFactor(value?: number | null) {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return DEFAULT_WORKSPACE_ZOOM_FACTOR;
  }

  return Math.max(
    MIN_WORKSPACE_ZOOM_FACTOR,
    Math.min(MAX_WORKSPACE_ZOOM_FACTOR, Math.round(value * 100) / 100)
  );
}

function getCurrentWorkspaceZoomFactor() {
  return clampWorkspaceZoomFactor(
    currentAppliedWorkspaceZoomFactor ?? localPersistenceRuntime.snapshot().workspacePreference?.zoomFactor
  );
}

function applyZoomFactorToWebContents(target: WebContents | null | undefined, zoomFactor: number) {
  if (!target || target.isDestroyed()) {
    return;
  }

  const nextZoomFactor = clampWorkspaceZoomFactor(zoomFactor);
  try {
    target.setZoomFactor(nextZoomFactor);
  } catch (error) {
    console.warn('[workspace-zoom] failed to apply zoom factor', {
      zoomFactor: nextZoomFactor,
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

function applyWorkspaceZoomFactor(zoomFactor: number) {
  const nextZoomFactor = clampWorkspaceZoomFactor(zoomFactor);
  currentAppliedWorkspaceZoomFactor = nextZoomFactor;
  for (const handle of workspaceBrowserViewHandles.values()) {
    applyZoomFactorToWebContents(handle.view?.webContents, nextZoomFactor);
  }
  if (quickPhraseEditWindowHandle && !quickPhraseEditWindowHandle.window.isDestroyed()) {
    applyZoomFactorToWebContents(quickPhraseEditWindowHandle.window.webContents, nextZoomFactor);
  }
  if (platformAutoRestorePromptWindowHandle && !platformAutoRestorePromptWindowHandle.window.isDestroyed()) {
    applyZoomFactorToWebContents(platformAutoRestorePromptWindowHandle.window.webContents, nextZoomFactor);
  }
  return nextZoomFactor;
}

function emitWorkspaceZoomFactorChanged(args: {
  zoomFactor: number;
  localPersistence: Awaited<ReturnType<typeof localPersistenceRuntime.setWorkspacePreference>>;
}) {
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) {
      sendDesktopChannel(window.webContents, 'kt4-desktop:workspace-zoom-factor-changed', args);
    }
  }
}

async function setWorkspaceZoomFactorAndPersist(zoomFactor: number) {
  const nextZoomFactor = applyWorkspaceZoomFactor(zoomFactor);
  const localPersistence = await localPersistenceRuntime.setWorkspacePreference({
    userId: authRuntime.snapshot().userId,
    zoomFactor: nextZoomFactor
  });
  emitWorkspaceZoomFactorChanged({
    zoomFactor: nextZoomFactor,
    localPersistence
  });
  return localPersistence;
}

function resolveWorkspaceZoomShortcutAction(input: {
  type?: string;
  key?: string;
  code?: string;
  control?: boolean;
  meta?: boolean;
  alt?: boolean;
}): WorkspaceZoomShortcutAction | null {
  if (input.type && input.type !== 'keyDown') {
    return null;
  }
  if (!input.control && !input.meta) {
    return null;
  }
  if (input.alt) {
    return null;
  }

  const key = (input.key ?? '').toLowerCase();
  const code = input.code ?? '';
  if (key === '+' || key === '=' || code === 'Equal' || code === 'NumpadAdd') {
    return 'increase';
  }
  if (key === '-' || key === '_' || code === 'Minus' || code === 'NumpadSubtract') {
    return 'decrease';
  }
  if (key === '0' || code === 'Digit0' || code === 'Numpad0') {
    return 'reset';
  }
  return null;
}

function registerWorkspaceZoomShortcutHandler(target: WebContents) {
  target.on('before-input-event', (event, input) => {
    const action = resolveWorkspaceZoomShortcutAction(input);
    if (!action) {
      return;
    }

    event.preventDefault();
    if (
      primaryWindow &&
      !primaryWindow.isDestroyed() &&
      primaryWindow.webContents === target &&
      (localPersistenceRuntime.snapshot().workspacePreference?.lastSection ?? 'home') === 'home'
    ) {
      return;
    }

    const currentZoomFactor = getCurrentWorkspaceZoomFactor();
    const nextZoomFactor =
      action === 'increase'
        ? clampWorkspaceZoomFactor(currentZoomFactor + 0.1)
        : action === 'decrease'
          ? clampWorkspaceZoomFactor(currentZoomFactor - 0.1)
          : DEFAULT_WORKSPACE_ZOOM_FACTOR;

    if (nextZoomFactor === currentZoomFactor) {
      return;
    }

    void setWorkspaceZoomFactorAndPersist(nextZoomFactor).catch((error) => {
      console.warn('[workspace-zoom] shortcut zoom persistence failed', {
        zoomFactor: nextZoomFactor,
        error: error instanceof Error ? error.message : String(error)
      });
    });
  });
}
const conversationArchiveRuntime = createConversationArchiveRuntime({
  userDataPath: app.getPath('userData')
});
const conversationAssetRuntime = createConversationAssetRuntime();
const pluginResolutionRuntime = createPluginResolutionRuntime({
  registryClient,
  pluginControlClient,
  desktopVersion: APP_VERSION,
  pluginApiVersion: '1.0',
  releaseChannel: (process.env.KT4_RELEASE_CHANNEL as 'stable' | 'beta' | 'alpha' | 'debug' | undefined) ?? 'stable',
  runtimeMode: runtimeContext.options.runtimeMode,
  artifactCacheDir: path.join(app.getPath('userData'), 'plugin-cache'),
  getAuthSnapshot: () => authRuntime.snapshot(),
  getWorkspaceSessionId: () => {
    const authSnapshot = authRuntime.snapshot();
    const persistenceSnapshot = localPersistenceRuntime.snapshot();
    const workspacePreference = persistenceSnapshot.workspacePreference;

    if (
      authSnapshot.status !== 'authenticated' ||
      !authSnapshot.userId ||
      workspacePreference?.lastSection !== 'platform' ||
      !workspacePreference?.lastPlatform
    ) {
      return undefined;
    }

    const lastInstanceSegment = workspacePreference.lastInstanceId?.trim() || 'platform-home';
    return `ws:${authSnapshot.userId}:${workspacePreference.lastPlatform}:${lastInstanceSegment}`;
  }
});
runtimeContext.identity.deviceId = runtimeIdentityRuntime.deviceId();

let lastConversationAssetProcessingReconcile: {
  at: string;
  invalidatedCount: number;
  invalidatedAssetLocalIds: string[];
  expiredCount: number;
  expiredAssetLocalIds: string[];
  retriedCount: number;
  retriedAssetLocalIds: string[];
  preparedCount: number;
  preparedAssetLocalIds: string[];
  capturedCount: number;
  capturedAssetLocalIds: string[];
  advancedCount: number;
  advancedAssetLocalIds: string[];
  authorizedCount: number;
  authorizedAssetLocalIds: string[];
  objectUploadedCount: number;
  objectUploadedAssetLocalIds: string[];
  registeredCount: number;
  registeredAssetLocalIds: string[];
} | null = null;

function buildConversationAssetServiceAuthContext(): AssetServiceAuthContext | null {
  const authSnapshot = authRuntime.snapshot();
  const accessToken = authRuntime.getAccessToken();

  if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
    return null;
  }

  return {
    accessToken,
    deviceId: authSnapshot.deviceId,
    userId: authSnapshot.userId,
    username: authSnapshot.username,
    tenantId: runtimeIdentityRuntime.snapshot().identity?.tenantId ?? authSnapshot.userId
  };
}

async function syncConversationAssetRuntimeFromArchiveQueue() {
  const authSnapshot = authRuntime.snapshot();

  if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
    conversationAssetRuntime.clear();
    return;
  }

  try {
    const queue = await conversationArchiveRuntime.queryAssetUploadQueue({
      limit: 1000,
      statuses: ['pending_capture', 'pending_upload', 'failed']
    });

    await conversationAssetRuntime.hydrate(
      queue.items.map((item) => createConversationAssetRecordFromArchiveItem(item))
    );
    await reconcileConversationAssetLocalProcessingFromRuntime();
  } catch (error) {
    console.warn('[kt4-desktop-client] conversation-asset-runtime-sync-failed', {
      userId: authSnapshot.userId,
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

async function reconcileConversationAssetLocalProcessingFromRuntime() {
  const archiveSnapshot = conversationArchiveRuntime.snapshot();

  if (archiveSnapshot.status !== 'ready' || !archiveSnapshot.assetStagingPath) {
    const result = {
      invalidatedCount: 0,
      invalidatedAssetLocalIds: [],
      expiredCount: 0,
      expiredAssetLocalIds: [],
      retriedCount: 0,
      retriedAssetLocalIds: [],
      preparedCount: 0,
      preparedAssetLocalIds: [],
      capturedCount: 0,
      capturedAssetLocalIds: [],
      advancedCount: 0,
      advancedAssetLocalIds: [],
      authorizedCount: 0,
      authorizedAssetLocalIds: [],
      objectUploadedCount: 0,
      objectUploadedAssetLocalIds: [],
      registeredCount: 0,
      registeredAssetLocalIds: []
    };
    lastConversationAssetProcessingReconcile = {
      at: new Date().toISOString(),
      ...result
    };
    return result;
  }

  const invalidated = await invalidateConversationAssetMissingLocalStaging({
    runtime: conversationAssetRuntime,
    stagingRootPath: archiveSnapshot.assetStagingPath,
    persistRecord: persistConversationAssetRuntimeRecord
  });

  const expired = await expireConversationAssetUploadAuthorizations({
    runtime: conversationAssetRuntime,
    stagingRootPath: archiveSnapshot.assetStagingPath,
    persistRecord: persistConversationAssetRuntimeRecord
  });

  const retried = await retryConversationAssetLocalProcessingFailures({
    runtime: conversationAssetRuntime,
    stagingRootPath: archiveSnapshot.assetStagingPath,
    persistRecord: persistConversationAssetRuntimeRecord
  });

  const prepared = await prepareConversationAssetLocalStaging({
    runtime: conversationAssetRuntime,
    stagingRootPath: archiveSnapshot.assetStagingPath,
    persistRecord: persistConversationAssetRuntimeRecord
  });

  const advanced = await advanceConversationAssetReadyForUploadAuthorization({
    runtime: conversationAssetRuntime,
    stagingRootPath: archiveSnapshot.assetStagingPath,
    persistRecord: persistConversationAssetRuntimeRecord
  });

  const buildPendingUploadPreparations = async () => {
    const pendingUploadQueue = await conversationArchiveRuntime.queryAssetUploadQueue({
      limit: 50,
      statuses: ['pending_upload']
    });
    const runtimeSnapshot = conversationAssetRuntime.snapshot();
    const enrichedPendingUploadItems = enrichConversationArchiveAttachmentViewWithProcessing(pendingUploadQueue.items, {
      runtimeSnapshot,
      stagingRootPath: archiveSnapshot.assetStagingPath
    });

    return {
      runtimeSnapshot,
      uploadPreparation: buildConversationAssetUploadPreparationResult(
        {
          limit: 50
        },
        enrichedPendingUploadItems
      ),
      objectUploadPreparation: buildConversationAssetObjectUploadPreparationResult(
        {
          limit: 50
        },
        enrichedPendingUploadItems,
        runtimeSnapshot
      ),
      registrationPreparation: buildConversationAssetRegistrationPreparationResult(
        {
          limit: 50
        },
        enrichedPendingUploadItems
      )
    };
  };

  const authorizedAssetLocalIds: string[] = [];
  const assetServiceAuth = buildConversationAssetServiceAuthContext();

  if (assetServiceAuth) {
    const { uploadPreparation } = await buildPendingUploadPreparations();

    for (const item of uploadPreparation.items) {
      const material = item.authorizationMaterial;
      if (!item.readyForAuthorization || !material) {
        continue;
      }

      try {
        const authorization = await assetClient.createUploadSession(
          {
            platform: material.platform,
            instanceId: material.instanceId,
            accountId: material.accountId,
            conversationId: material.conversationId,
            messageId: material.messageId ?? undefined,
            kind: material.kind,
            purpose: 'conversation_asset',
            preferredUploadMode: 'proxy',
            businessRefType: 'conversation_asset',
            businessRefId: material.assetLocalId,
            mimeType: material.mimeType ?? undefined,
            fileName: material.fileName ?? undefined,
            sizeBytes: material.localFileSizeBytes,
            sha256: material.sha256 ?? undefined
          },
          assetServiceAuth,
          buildCorrelationId('conversation-asset-upload-session')
        );

        const transitioned = await transitionConversationAssetUploadRuntime({
          assetLocalId: item.assetLocalId,
          transition: {
            type: 'issue-upload-authorization',
            uploadSessionId: authorization.uploadSessionId,
            authorizationId: authorization.uploadAuthorizationId,
            authorizationExpiresAt: authorization.uploadAuthorizationExpiresAt,
            objectKey: authorization.objectKey
          }
        });

        if (transitioned) {
          authorizedAssetLocalIds.push(item.assetLocalId);
        }
      } catch (error) {
        await transitionConversationAssetUploadRuntime({
          assetLocalId: item.assetLocalId,
          transition: {
            type: 'mark-retryable-failure',
            error: error instanceof Error ? error.message : 'asset_upload_session_failed'
          }
        });
      }
    }
  }

  const objectUploadedAssetLocalIds: string[] = [];
  {
    const { objectUploadPreparation } = await buildPendingUploadPreparations();

    for (const item of objectUploadPreparation.items) {
      if (!item.objectUploadReady) {
        continue;
      }

      try {
        const started = await transitionConversationAssetUploadRuntime({
          assetLocalId: item.assetLocalId,
          transition: {
            type: 'begin-object-storage-upload'
          }
        });

        if (!started) {
          continue;
        }

        const material = item.objectUploadMaterial;
        const uploadSessionId = `${started.uploadState.uploadSessionId ?? ''}`.trim();
        if (!material || !assetServiceAuth || !uploadSessionId) {
          await transitionConversationAssetUploadRuntime({
            assetLocalId: item.assetLocalId,
            transition: {
              type: 'mark-retryable-failure',
              error: 'asset_object_upload_material_missing'
            }
          });
          continue;
        }

        const content = await readFile(material.localStagingPath);
        const uploadResult = await assetClient.uploadObject(
          uploadSessionId,
          {
            uploadMode: 'proxy',
            content: content as unknown as BodyInit,
            contentType: material.mimeType ?? 'application/octet-stream',
            contentLength: content.byteLength,
            sha256: material.sha256 ?? undefined
          },
          assetServiceAuth,
          buildCorrelationId('conversation-asset-object-upload')
        );
        const objectKey = `${uploadResult.objectKey ?? item.objectKey ?? started.uploadState.objectKey ?? ''}`.trim();
        if (!objectKey) {
          await transitionConversationAssetUploadRuntime({
            assetLocalId: item.assetLocalId,
            transition: {
              type: 'mark-retryable-failure',
              error: 'asset_object_key_missing'
            }
          });
          continue;
        }

        const completed = await transitionConversationAssetUploadRuntime({
          assetLocalId: item.assetLocalId,
          transition: {
            type: 'complete-object-storage-upload',
            objectKey
          }
        });

        if (completed) {
          objectUploadedAssetLocalIds.push(item.assetLocalId);
        }
      } catch (error) {
        await transitionConversationAssetUploadRuntime({
          assetLocalId: item.assetLocalId,
          transition: {
            type: 'mark-retryable-failure',
            error: error instanceof Error ? error.message : 'asset_object_upload_failed'
          }
        });
      }
    }
  }

  const registeredAssetLocalIds: string[] = [];
  if (assetServiceAuth) {
    const { runtimeSnapshot, registrationPreparation } = await buildPendingUploadPreparations();
    const runtimeRecordByAssetLocalId = new Map(
      runtimeSnapshot.records.map((record) => [record.assetLocalId, record] as const)
    );

    for (const item of registrationPreparation.items) {
      const material = item.registrationMaterial;
      if (!item.registrationReady || !material) {
        continue;
      }

      const runtimeRecord = runtimeRecordByAssetLocalId.get(item.assetLocalId);
      const uploadSessionId = `${runtimeRecord?.uploadState.uploadSessionId ?? ''}`.trim();
      if (!uploadSessionId) {
        await transitionConversationAssetUploadRuntime({
          assetLocalId: item.assetLocalId,
          transition: {
            type: 'mark-retryable-failure',
            error: 'asset_upload_session_missing'
          }
        });
        continue;
      }

      const started = await transitionConversationAssetUploadRuntime({
        assetLocalId: item.assetLocalId,
        transition: {
          type: 'begin-asset-service-registration'
        }
      });

      if (!started) {
        continue;
      }

      try {
        const completion = await assetClient.completeUploadSession(
          uploadSessionId,
          {
            objectKey: material.objectKey,
            sizeBytes: typeof material.sizeBytes === 'number' ? material.sizeBytes : undefined,
            sha256: material.sha256 ?? undefined
          },
          assetServiceAuth,
          buildCorrelationId('conversation-asset-upload-complete')
        );

        const completed = await transitionConversationAssetUploadRuntime({
          assetLocalId: item.assetLocalId,
          transition: {
            type: 'complete-asset-service-registration',
            assetServiceAssetId: completion.assetId,
            objectKey: completion.objectKey
          }
        });

        if (completed) {
          registeredAssetLocalIds.push(item.assetLocalId);
        }
      } catch (error) {
        await transitionConversationAssetUploadRuntime({
          assetLocalId: item.assetLocalId,
          transition: {
            type: 'mark-retryable-failure',
            error: error instanceof Error ? error.message : 'asset_service_registration_failed'
          }
        });
      }
    }
  }

  const result = {
    ...invalidated,
    ...expired,
    ...retried,
    ...prepared,
    ...advanced,
    authorizedCount: authorizedAssetLocalIds.length,
    authorizedAssetLocalIds,
    objectUploadedCount: objectUploadedAssetLocalIds.length,
    objectUploadedAssetLocalIds,
    registeredCount: registeredAssetLocalIds.length,
    registeredAssetLocalIds
  };
  lastConversationAssetProcessingReconcile = {
    at: new Date().toISOString(),
    ...result
  };
  return result;
}

async function persistConversationAssetRuntimeRecord(record: ReturnType<typeof conversationAssetRuntime.get>) {
  if (!record) {
    return null;
  }

  try {
    return await conversationArchiveRuntime.updateAssetUploadRecord(
      buildConversationArchiveAssetUploadRecordPatch(record)
    );
  } catch (error) {
    console.warn('[kt4-desktop-client] conversation-asset-runtime-persist-failed', {
      assetLocalId: record.assetLocalId,
      status: record.uploadState.status,
      error: error instanceof Error ? error.message : String(error)
    });
    return null;
  }
}

async function transitionConversationAssetUploadRuntime(args: {
  assetLocalId: string;
  transition: Parameters<typeof conversationAssetRuntime.transition>[1];
}) {
  const assetLocalId = `${args.assetLocalId ?? ''}`.trim();

  if (!assetLocalId) {
    return null;
  }

  const transitioned = await conversationAssetRuntime.transition(assetLocalId, args.transition);

  if (!transitioned) {
    return null;
  }

  await persistConversationAssetRuntimeRecord(transitioned);

  return transitioned;
}

function classifyBusinessProbeErrorKind(
  error: unknown,
  addressFamily?: DesktopLoginNetworkAddressFamilyV1
): DesktopLoginNetworkProbeErrorKindV1 {
  const message = error instanceof Error ? `${error.name}:${error.message}` : String(error ?? '');
  const normalized = message.toLowerCase();
  if (normalized.includes('dns_probe_timeout') || normalized.includes('business_dns_resolve_timeout')) {
    return 'dns_timeout';
  }
  if (normalized.includes('enotfound') || normalized.includes('enodata') || normalized.includes('dns')) {
    return 'dns_failed';
  }
  if (normalized.includes('abort') || normalized.includes('timeout') || normalized.includes('timed out')) {
    if (addressFamily === 'ipv4') {
      return 'ipv4_timeout';
    }
    if (addressFamily === 'ipv6') {
      return 'ipv6_timeout';
    }
    return 'request_timeout';
  }
  if (normalized.includes('tls') || normalized.includes('ssl') || normalized.includes('certificate')) {
    return 'tls_failed';
  }
  if (addressFamily === 'ipv4') {
    return 'ipv4_failed';
  }
  if (addressFamily === 'ipv6') {
    return 'ipv6_failed';
  }
  return 'unknown';
}

function timeoutError(message: string) {
  const error = new Error(message);
  error.name = 'AbortError';
  return error;
}

function withBusinessProbeTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  return new Promise<T>((resolve, reject) => {
    timer = setTimeout(() => reject(timeoutError(message)), timeoutMs);
    promise.then(resolve, reject).finally(() => {
      if (timer) {
        clearTimeout(timer);
      }
    });
  });
}

function resolveBusinessDnsProviderDiagnostic() {
  const preference = getBusinessDnsRuntimePreference();
  const providerId =
    preference.mode === 'off'
      ? 'system'
      : preference.mode === 'enabled'
        ? preference.selectedProviderId ?? preference.recommendedProviderId ?? 'cloudflare'
        : preference.recommendedProviderId ?? 'system';
  const result = preference.results.find((item) => item.providerId === providerId);
  return {
    providerId,
    providerName: result?.providerName ?? (
      providerId === 'system'
        ? '系统 DNS'
        : providerId === 'cloudflare'
          ? 'Cloudflare'
          : providerId === 'google'
            ? 'Google'
            : providerId === 'ali'
              ? '阿里 DNS'
              : providerId === 'tencent'
                ? '腾讯 DNS'
                : undefined
    )
  };
}

function hasProxyEnvironmentHint() {
  return Boolean(
    process.env.HTTP_PROXY ||
    process.env.HTTPS_PROXY ||
    process.env.ALL_PROXY ||
    process.env.http_proxy ||
    process.env.https_proxy ||
    process.env.all_proxy
  );
}

async function detectProxyForBusinessUrl(targetUrl: string) {
  const envProxyDetected = hasProxyEnvironmentHint();
  try {
    const proxyText = await withBusinessProbeTimeout(session.defaultSession.resolveProxy(targetUrl), 600, 'proxy_probe_timeout');
    return envProxyDetected || !/^direct\b/i.test(proxyText.trim());
  } catch {
    return envProxyDetected;
  }
}

async function measureBusinessDnsFetchLatency(
  label: string,
  targetUrl: string,
  transformLatencyMs: (rttMs: number) => number,
  proxyDetected: boolean,
  vpnDetected: boolean
): Promise<DesktopLoginNetworkProbeV1> {
  const startedAt = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), BUSINESS_ENDPOINT_PROBE_TIMEOUT_MS);
  const dnsProvider = resolveBusinessDnsProviderDiagnostic();

  try {
    const response = await businessDnsFetch(targetUrl, {
      method: 'GET',
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'Cache-Control': 'no-cache'
      }
    });
    await response.text().catch(() => '');
    const latencyMs = Math.max(1, transformLatencyMs(Date.now() - startedAt));
    const status: DesktopLoginNetworkProbeV1['status'] = response.ok ? 'ok' : 'failed';
    const errorKind: DesktopLoginNetworkProbeErrorKindV1 | undefined = response.ok ? undefined : 'http_error';

    return {
      probeId: 'business',
      label,
      latencyMs,
      status,
      error: response.ok ? undefined : `business_probe_http_${response.status}`,
      errorKind,
      addressFamily: 'system',
      dnsProviderId: dnsProvider.providerId,
      dnsProviderName: dnsProvider.providerName,
      proxyDetected,
      vpnDetected,
      details: [
        {
          kind: 'business-http',
          target: targetUrl,
          label,
          latencyMs: Date.now() - startedAt,
          status,
          error: response.ok ? undefined : `business_probe_http_${response.status}`,
          errorKind,
          addressFamily: 'system',
          dnsProviderId: dnsProvider.providerId,
          dnsProviderName: dnsProvider.providerName,
          proxyDetected,
          vpnDetected
        }
      ]
    };
  } catch (error) {
    const errorKind = classifyBusinessProbeErrorKind(error, 'system');
    const status = errorKind === 'request_timeout' ? 'timeout' : 'failed';
    return {
      probeId: 'business',
      label,
      latencyMs: Date.now() - startedAt,
      status,
      error: error instanceof Error ? error.message : 'network_probe_failed',
      errorKind,
      addressFamily: 'system',
      dnsProviderId: dnsProvider.providerId,
      dnsProviderName: dnsProvider.providerName,
      proxyDetected,
      vpnDetected,
      details: [
        {
          kind: 'business-http',
          target: targetUrl,
          label,
          latencyMs: Date.now() - startedAt,
          status,
          error: error instanceof Error ? error.message : 'network_probe_failed',
          errorKind,
          addressFamily: 'system',
          dnsProviderId: dnsProvider.providerId,
          dnsProviderName: dnsProvider.providerName,
          proxyDetected,
          vpnDetected
        }
      ]
    };
  } finally {
    clearTimeout(timer);
  }
}

async function measureBusinessAddressFamilyLatency(args: {
  label: string;
  targetUrl: string;
  addressFamily: Exclude<DesktopLoginNetworkAddressFamilyV1, 'system'>;
  proxyDetected: boolean;
  vpnDetected: boolean;
}): Promise<NonNullable<DesktopLoginNetworkProbeV1['details']>[number]> {
  const startedAt = Date.now();
  const url = new URL(args.targetUrl);
  const family = args.addressFamily === 'ipv6' ? 6 : 4;
  const detailBase = {
    kind: 'business-http' as const,
    target: `${url.origin}${url.pathname}#${args.addressFamily}`,
    label: `${args.label} ${args.addressFamily.toUpperCase()}`,
    addressFamily: args.addressFamily,
    dnsProviderId: 'system',
    dnsProviderName: '系统 DNS',
    proxyDetected: args.proxyDetected,
    vpnDetected: args.vpnDetected,
    referenceOnly: true
  };

  try {
    const lookupResult = await withBusinessProbeTimeout(
      lookup(url.hostname, { family }),
      BUSINESS_ENDPOINT_DNS_TIMEOUT_MS,
      `dns_probe_timeout_${args.addressFamily}`
    );

    await withBusinessProbeTimeout(new Promise<void>((resolve, reject) => {
      const request = https.request(
        {
          protocol: 'https:',
          hostname: lookupResult.address,
          port: url.port ? Number(url.port) : 443,
          path: `${url.pathname}${url.search}`,
          method: 'GET',
          headers: {
            Host: url.host,
            'Cache-Control': 'no-cache'
          },
          servername: url.hostname,
          rejectUnauthorized: true
        },
        (response) => {
          response.resume();
          response.on('end', () => {
            if ((response.statusCode ?? 599) >= 200 && (response.statusCode ?? 599) < 400) {
              resolve();
            } else {
              reject(new Error(`business_probe_http_${response.statusCode ?? 599}`));
            }
          });
        }
      );
      request.setTimeout(BUSINESS_ENDPOINT_PROBE_TIMEOUT_MS, () => {
        request.destroy(timeoutError(`business_probe_timeout_${args.addressFamily}`));
      });
      request.on('error', reject);
      request.end();
    }), BUSINESS_ENDPOINT_PROBE_TIMEOUT_MS, `business_probe_timeout_${args.addressFamily}`);

    return {
      ...detailBase,
      latencyMs: Date.now() - startedAt,
      status: 'ok'
    };
  } catch (error) {
    const errorKind = classifyBusinessProbeErrorKind(error, args.addressFamily);
    return {
      ...detailBase,
      latencyMs: Date.now() - startedAt,
      status: errorKind === 'ipv4_timeout' || errorKind === 'ipv6_timeout' || errorKind === 'dns_timeout' ? 'timeout' : 'failed',
      error: error instanceof Error ? error.message : 'business_family_probe_failed',
      errorKind
    };
  }
}

function buildBusinessProbeFromAddressFamily(args: {
  label: string;
  transformLatencyMs: (rttMs: number) => number;
  selected: NonNullable<DesktopLoginNetworkProbeV1['details']>[number];
  details: NonNullable<DesktopLoginNetworkProbeV1['details']>;
  proxyDetected: boolean;
  vpnDetected: boolean;
}) {
  return {
    probeId: 'business' as const,
    label: args.label,
    latencyMs: Math.max(1, args.transformLatencyMs(args.selected.latencyMs)),
    status: 'ok' as const,
    addressFamily: args.selected.addressFamily,
    dnsProviderId: args.selected.dnsProviderId,
    dnsProviderName: args.selected.dnsProviderName,
    proxyDetected: args.proxyDetected,
    vpnDetected: args.vpnDetected,
    details: args.details
  } satisfies DesktopLoginNetworkProbeV1;
}

async function measureBusinessEndpointLatency(
  label: string,
  targetUrl: string,
  transformLatencyMs: (rttMs: number) => number = (rttMs) => rttMs
): Promise<DesktopLoginNetworkProbeV1> {
  const url = new URL(targetUrl);
  const activeNetworkInterfaceNames = resolveActiveNetworkInterfaceNames();
  const vpnDetected = activeNetworkInterfaceNames.some(isVpnNetworkInterfaceName);
  const proxyDetected = await detectProxyForBusinessUrl(targetUrl);
  const [businessDnsProbe, ipv4Probe, ipv6Probe] = await Promise.all([
    measureBusinessDnsFetchLatency(label, targetUrl, transformLatencyMs, proxyDetected, vpnDetected),
    measureBusinessAddressFamilyLatency({ label, targetUrl, addressFamily: 'ipv4', proxyDetected, vpnDetected }),
    measureBusinessAddressFamilyLatency({ label, targetUrl, addressFamily: 'ipv6', proxyDetected, vpnDetected })
  ]);
  const details = [
    ...(businessDnsProbe.details ?? []),
    ipv4Probe,
    ipv6Probe
  ];

  if (ipv4Probe.status === 'ok' && ipv6Probe.status !== 'ok') {
    setBusinessDnsAddressFamilyPreference(url.hostname, 4, { reason: 'ipv6_unavailable' });
    return buildBusinessProbeFromAddressFamily({
      label,
      transformLatencyMs,
      selected: ipv4Probe,
      details,
      proxyDetected,
      vpnDetected
    });
  }

  if (ipv6Probe.status === 'ok' && ipv4Probe.status !== 'ok') {
    setBusinessDnsAddressFamilyPreference(url.hostname, 6, { reason: 'ipv4_unavailable' });
    return buildBusinessProbeFromAddressFamily({
      label,
      transformLatencyMs,
      selected: ipv6Probe,
      details,
      proxyDetected,
      vpnDetected
    });
  }

  if (ipv4Probe.status === 'ok' && ipv6Probe.status === 'ok') {
    clearBusinessDnsAddressFamilyPreferences(url.hostname);
  }

  if (businessDnsProbe.status === 'ok') {
    return {
      ...businessDnsProbe,
      details
    };
  }

  const bestAddressFamilyProbe = [ipv4Probe, ipv6Probe]
    .filter((probe) => probe.status === 'ok')
    .sort((left, right) => left.latencyMs - right.latencyMs)[0];
  if (bestAddressFamilyProbe) {
    return buildBusinessProbeFromAddressFamily({
      label,
      transformLatencyMs,
      selected: bestAddressFamilyProbe,
      details,
      proxyDetected,
      vpnDetected
    });
  }

  return {
    ...businessDnsProbe,
    details
  };
}

function parseCloudflareTrace(traceText: string) {
  return new Map(
    traceText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const separatorIndex = line.indexOf('=');
        return separatorIndex > 0
          ? [line.slice(0, separatorIndex), line.slice(separatorIndex + 1)]
          : [line, ''];
      })
  );
}

function resolveNetworkCountryLabel(countryCode?: string | null) {
  const normalized = `${countryCode ?? ''}`.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(normalized)) {
    return null;
  }

  try {
    return new Intl.DisplayNames(['zh-CN'], { type: 'region' }).of(normalized) ?? normalized;
  } catch {
    return normalized;
  }
}

async function probeDirectNetworkEgress(): Promise<DesktopNetworkEgressProbeV1> {
  const checkedAt = new Date().toISOString();
  const startedAt = Date.now();
  const businessProbe = await measureBusinessEndpointLatency('业务连通', businessProbeTargetUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5_000);

  try {
    const response = await net.fetch('https://www.cloudflare.com/cdn-cgi/trace', {
      headers: {
        'Cache-Control': 'no-cache'
      },
      signal: controller.signal
    } as RequestInit);
    if (!response.ok) {
      throw new Error(`egress_probe_http_${response.status}`);
    }

    const traceEntries = parseCloudflareTrace(await response.text());
    const egressIp = traceEntries.get('ip') ?? null;
    const countryCode = traceEntries.get('loc') ?? null;
    const countryLabel = resolveNetworkCountryLabel(countryCode);
    return {
      status: 'ok',
      egressIp,
      countryCode,
      geoText: countryLabel,
      latencyMs: Date.now() - startedAt,
      checkedAt,
      businessStatus: businessProbe.status,
      businessLatencyMs: businessProbe.latencyMs ?? null,
      referenceStatus: 'ok',
      referenceLatencyMs: Date.now() - startedAt
    };
  } catch (error) {
    const referenceStatus = error instanceof Error && error.name === 'AbortError' ? 'timeout' : 'failed';
    if (businessProbe.status === 'ok') {
      return {
        status: 'degraded',
        egressIp: null,
        countryCode: null,
        geoText: null,
        latencyMs: businessProbe.latencyMs ?? Date.now() - startedAt,
        checkedAt,
        error: null,
        businessStatus: businessProbe.status,
        businessLatencyMs: businessProbe.latencyMs ?? null,
        referenceStatus,
        referenceLatencyMs: Date.now() - startedAt,
        referenceError: error instanceof Error ? error.message : 'egress_probe_failed'
      };
    }
    return {
      status: 'failed',
      egressIp: null,
      countryCode: null,
      geoText: null,
      latencyMs: Date.now() - startedAt,
      checkedAt,
      error: error instanceof Error ? error.message : 'egress_probe_failed',
      businessStatus: businessProbe.status,
      businessLatencyMs: businessProbe.latencyMs ?? null,
      referenceStatus,
      referenceLatencyMs: Date.now() - startedAt,
      referenceError: error instanceof Error ? error.message : 'egress_probe_failed'
    };
  } finally {
    clearTimeout(timer);
  }
}

interface NetworkProbeAttemptResult {
  status: DesktopLoginNetworkProbeV1['status'];
  latencyMs: number;
  kind: NonNullable<DesktopLoginNetworkProbeV1['details']>[number]['kind'];
  target: string;
  label?: string;
  error?: string;
  referenceOnly?: boolean;
}

interface StableNetworkProbeState {
  lastOk?: DesktopLoginNetworkProbeV1;
  lastOkAt?: number;
  failureCount: number;
}

const stableNetworkProbeStates = new Map<DesktopLoginNetworkProbeV1['probeId'], StableNetworkProbeState>();

function toNetworkProbeDetail(attempt: NetworkProbeAttemptResult): NonNullable<DesktopLoginNetworkProbeV1['details']>[number] {
  return {
    kind: attempt.kind,
    target: attempt.target,
    label: attempt.label,
    latencyMs: attempt.latencyMs,
    status: attempt.status,
    error: attempt.error,
    referenceOnly: attempt.referenceOnly
  };
}

function emitDnsProbeNetworkLog(attempt: NetworkProbeAttemptResult) {
  if (attempt.kind !== 'dns' && attempt.kind !== 'system-dns') {
    return;
  }
  const endedAt = Date.now();
  networkLogRuntime.append({
    channel: 'host',
    source: 'host.fetch',
    serviceName: 'kt4-network-probe',
    method: 'LOOKUP',
    url: `dns://${attempt.target}`,
    ok: attempt.status === 'ok',
    durationMs: attempt.latencyMs,
    startedAt: new Date(Math.max(0, endedAt - attempt.latencyMs)).toISOString(),
    endedAt: new Date(endedAt).toISOString(),
    responseBodyPreview: `${attempt.kind}:${attempt.status}`,
    error: attempt.error,
    redacted: false
  });
}

function stabilizeNetworkProbe(probe: DesktopLoginNetworkProbeV1): DesktopLoginNetworkProbeV1 {
  const current = stableNetworkProbeStates.get(probe.probeId) ?? { failureCount: 0 };
  if (probe.status === 'ok') {
    stableNetworkProbeStates.set(probe.probeId, {
      lastOk: probe,
      lastOkAt: Date.now(),
      failureCount: 0
    });
    return probe;
  }

  const failureCount = current.failureCount + 1;
  const lastOk = current.lastOk;
  const lastOkFresh =
    lastOk &&
    typeof current.lastOkAt === 'number' &&
    Date.now() - current.lastOkAt <= NETWORK_PROBE_LAST_OK_TTL_MS;

  if (lastOk && lastOkFresh && failureCount < NETWORK_PROBE_STABLE_FAILURE_THRESHOLD) {
    const stabilized: DesktopLoginNetworkProbeV1 = {
      ...lastOk,
      stale: true,
      degraded: true,
      failureCount,
      error: probe.error,
      details: probe.details ?? lastOk.details
    };
    stableNetworkProbeStates.set(probe.probeId, {
      ...current,
      failureCount
    });
    return stabilized;
  }

  const failedProbe: DesktopLoginNetworkProbeV1 = {
    ...probe,
    failureCount
  };
  stableNetworkProbeStates.set(probe.probeId, {
    ...current,
    failureCount
  });
  return failedProbe;
}

async function measureNetworkHttpProbe(target: NetworkProbeHttpTarget): Promise<NetworkProbeAttemptResult> {
  const startedAt = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NETWORK_PROBE_HTTP_TIMEOUT_MS);

  try {
    await fetch(target.url, {
      method: 'GET',
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'Cache-Control': 'no-cache'
      }
    });

    return {
      latencyMs: Date.now() - startedAt,
      status: 'ok',
      kind: 'external-http',
      target: target.url,
      referenceOnly: true
    };
  } catch (error) {
    return {
      latencyMs: Date.now() - startedAt,
      status: error instanceof Error && error.name === 'AbortError' ? 'timeout' : 'failed',
      kind: 'external-http',
      target: target.url,
      error: error instanceof Error ? error.message : 'network_http_probe_failed',
      referenceOnly: true
    };
  } finally {
    clearTimeout(timer);
  }
}

async function measureSystemLookupProbe(lookupHost: string): Promise<NetworkProbeAttemptResult> {
  const startedAt = Date.now();
  let timer: NodeJS.Timeout | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('dns_probe_timeout')), NETWORK_PROBE_DNS_TIMEOUT_MS);
  });

  try {
    await Promise.race([lookup(lookupHost), timeoutPromise]);
    const result: NetworkProbeAttemptResult = {
      latencyMs: Date.now() - startedAt,
      status: 'ok',
      kind: 'system-dns',
      target: lookupHost,
      referenceOnly: true
    };
    emitDnsProbeNetworkLog(result);
    return result;
  } catch (error) {
    const result: NetworkProbeAttemptResult = {
      latencyMs: Date.now() - startedAt,
      status: error instanceof Error && error.message === 'dns_probe_timeout' ? 'timeout' : 'failed',
      kind: 'system-dns',
      target: lookupHost,
      error: error instanceof Error ? error.message : 'dns_probe_failed',
      referenceOnly: true
    };
    emitDnsProbeNetworkLog(result);
    return result;
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}

async function measureDnsTargetProbe(target: NetworkProbeDnsTarget): Promise<NetworkProbeAttemptResult> {
  const startedAt = Date.now();
  const resolver = new Resolver();
  resolver.setServers([target.dnsServer]);
  let timedOut = false;

  let timer: NodeJS.Timeout | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      timedOut = true;
      resolver.cancel();
      reject(new Error('dns_probe_timeout'));
    }, NETWORK_PROBE_DNS_TIMEOUT_MS);
  });

  try {
    await Promise.race([resolver.resolve4(target.lookupHost), timeoutPromise]);
    const result: NetworkProbeAttemptResult = {
      latencyMs: Date.now() - startedAt,
      status: 'ok',
      kind: 'dns',
      target: `${target.dnsServer}:${target.lookupHost}`,
      label: target.lookupHost,
      referenceOnly: true
    };
    emitDnsProbeNetworkLog(result);
    return result;
  } catch (error) {
    const result: NetworkProbeAttemptResult = {
      latencyMs: Date.now() - startedAt,
      status: error instanceof Error && error.message === 'dns_probe_timeout' ? 'timeout' : 'failed',
      kind: 'dns',
      target: `${target.dnsServer}:${target.lookupHost}`,
      label: target.lookupHost,
      error: error instanceof Error ? error.message : 'dns_probe_failed',
      referenceOnly: true
    };
    emitDnsProbeNetworkLog(result);
    return result;
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
    if (timedOut) {
      resolver.cancel();
    }
  }
}

async function measureNetworkLatency(probeId: 'network', label: string): Promise<DesktopLoginNetworkProbeV1> {
  const httpAttempts = await Promise.all(networkProbeHttpTargets.map((target) => measureNetworkHttpProbe(target)));
  const httpDetails = httpAttempts.map(toNetworkProbeDetail);
  const successfulHttpLatencies = httpAttempts
    .filter((attempt) => attempt.status === 'ok')
    .map((attempt) => attempt.latencyMs)
    .sort((left, right) => left - right);
  const selectedHttpLatency = successfulHttpLatencies[Math.floor(Math.max(0, successfulHttpLatencies.length - 1) / 2)];
  if (selectedHttpLatency != null) {
    return stabilizeNetworkProbe({
      probeId,
      label,
      latencyMs: Math.max(1, selectedHttpLatency),
      status: 'ok',
      details: httpDetails
    });
  }

  const dnsAttempts = await Promise.all([
    ...networkProbeSystemLookupHosts.map((lookupHost) => measureSystemLookupProbe(lookupHost)),
    ...networkProbeDnsTargets.map((target) => measureDnsTargetProbe(target))
  ]);
  const dnsDetails = dnsAttempts.map(toNetworkProbeDetail);
  const successfulDnsAttempts = dnsAttempts
    .filter((attempt) => attempt.status === 'ok')
    .sort((left, right) => left.latencyMs - right.latencyMs);
  const firstHttpAttempt = httpAttempts[0];
  const bestDnsAttempt = successfulDnsAttempts[0];
  const hasTimeout = httpAttempts.some((attempt) => attempt.status === 'timeout') || dnsAttempts.some((attempt) => attempt.status === 'timeout');

  return stabilizeNetworkProbe({
    probeId,
    label,
    latencyMs: firstHttpAttempt?.latencyMs ?? bestDnsAttempt?.latencyMs ?? NETWORK_PROBE_HTTP_TIMEOUT_MS,
    status: hasTimeout ? 'timeout' : 'failed',
    error: firstHttpAttempt?.error ?? (bestDnsAttempt ? 'network_http_probe_failed_dns_ok' : 'network_probe_failed'),
    details: [...httpDetails, ...dnsDetails]
  });
}

function resolveActiveNetworkInterfaceNames() {
  return Object.entries(os.networkInterfaces())
    .filter(([, addresses]) => (addresses ?? []).some((address) => !address.internal && Boolean(address.address)))
    .map(([name]) => name)
    .sort((left, right) => left.localeCompare(right));
}

function isVpnNetworkInterfaceName(name: string) {
  return /(^|[-_.])(vpn|tailscale|zerotier)([-_.]|$)|^(tun|tap|utun|wg|ppp|ipsec)/.test(name.toLowerCase());
}

function isNoisyNetworkInterfaceName(name: string) {
  const normalizedName = name.toLowerCase();
  return (
    /^(lo|awdl|llw|bridge|br-|veth|docker|vmnet|vboxnet|virbr|gif|stf|anpi|ap|p2p)/.test(normalizedName) ||
    isVpnNetworkInterfaceName(normalizedName)
  );
}

function normalizeNetworkInterfaceDisplayName(name: string) {
  const normalizedName = name.toLowerCase();
  if (/wi-?fi|wifi|wlan|wireless|airport|^wl/.test(normalizedName)) {
    return 'Wi-Fi';
  }
  if (process.platform === 'darwin' && normalizedName === 'en0') {
    return 'Wi-Fi';
  }
  if (/wwan|cell|cellular|pdp_ip|rmnet|ccmni/.test(normalizedName)) {
    return 'Cellular';
  }
  if (/ethernet|^eth|^en|lan/.test(normalizedName)) {
    return 'Ethernet';
  }
  return name;
}

function resolveUserFacingNetworkInterfaceNames(interfaceNames: string[]) {
  const displayNames = interfaceNames
    .filter((name) => !isNoisyNetworkInterfaceName(name))
    .map(normalizeNetworkInterfaceDisplayName);
  return [...new Set(displayNames)].sort((left, right) => left.localeCompare(right));
}

function classifyNetworkType(
  userFacingInterfaceNames: string[],
  activeInterfaceNames: string[]
): DesktopSystemNetworkTypeV1 {
  if (activeInterfaceNames.length === 0) {
    const hasLoopback = Object.values(os.networkInterfaces()).some((addresses) =>
      (addresses ?? []).some((address) => address.internal)
    );
    return hasLoopback ? 'offline' : 'unknown';
  }

  const normalizedNames = userFacingInterfaceNames.map((name) => name.toLowerCase());
  if (normalizedNames.some((name) => /wi-?fi|wifi|wlan|wireless|airport|^wl/.test(name))) {
    return 'wifi';
  }
  if (normalizedNames.some((name) => /wwan|cell|cellular|pdp_ip|rmnet|ccmni/.test(name))) {
    return 'cellular';
  }
  if (normalizedNames.some((name) => /ethernet|^eth|^en|lan/.test(name))) {
    return 'ethernet';
  }
  if (activeInterfaceNames.some(isVpnNetworkInterfaceName)) {
    return 'vpn';
  }
  return 'unknown';
}

async function readWindowsDiskInfo(diskPath: string) {
  const drive = (path.parse(diskPath).root.replace(/[\\/]+$/, '') || process.env.SystemDrive || 'C:').replace(/'/g, "''");
  const { stdout } = await execFileAsync(
    'powershell.exe',
    [
      '-NoProfile',
      '-Command',
      `Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='${drive}'" | Select-Object -First 1 -Property FreeSpace,Size | ConvertTo-Json -Compress`
    ],
    { timeout: 2_500, windowsHide: true }
  );
  const raw = stdout.trim();
  if (!raw) {
    throw new Error('windows_disk_probe_empty');
  }
  const parsed = JSON.parse(raw) as { FreeSpace?: number | string; Size?: number | string };
  return {
    path: diskPath,
    freeBytes: Number(parsed.FreeSpace),
    totalBytes: Number(parsed.Size)
  };
}

async function readDiskInfo(diskPath: string): Promise<DesktopSystemInfoV1['disk']> {
  try {
    const stats = await statfs(diskPath);
    return {
      path: diskPath,
      freeBytes: Number(stats.bavail) * Number(stats.bsize),
      totalBytes: Number(stats.blocks) * Number(stats.bsize)
    };
  } catch (error) {
    if (process.platform === 'win32') {
      try {
        return await readWindowsDiskInfo(diskPath);
      } catch (windowsError) {
        return {
          path: diskPath,
          error: windowsError instanceof Error ? windowsError.message : 'windows_disk_probe_failed'
        };
      }
    }
    return {
      path: diskPath,
      error: error instanceof Error ? error.message : 'disk_probe_failed'
    };
  }
}

async function buildDesktopSystemInfo(): Promise<DesktopSystemInfoV1> {
  const cpus = os.cpus();
  const memoryUsage = process.memoryUsage();
  const appWorkingSetBytes = app
    .getAppMetrics()
    .reduce((sum, metric) => sum + (metric.memory?.workingSetSize ?? 0) * 1024, 0);
  const activeNetworkInterfaceNames = resolveActiveNetworkInterfaceNames();
  const networkInterfaceNames = resolveUserFacingNetworkInterfaceNames(activeNetworkInterfaceNames);
  const diskPath = app.getPath('userData') || os.homedir() || process.cwd();

  return {
    platform: process.platform,
    osType: os.type(),
    osRelease: os.release(),
    arch: process.arch,
    hostname: os.hostname(),
    cpuModel: cpus[0]?.model,
    cpuLogicalCores: cpus.length,
    totalMemoryBytes: os.totalmem(),
    freeMemoryBytes: os.freemem(),
    networkType: classifyNetworkType(networkInterfaceNames, activeNetworkInterfaceNames),
    networkInterfaceNames,
    disk: await readDiskInfo(diskPath),
    processMemory: {
      rssBytes: memoryUsage.rss,
      heapTotalBytes: memoryUsage.heapTotal,
      heapUsedBytes: memoryUsage.heapUsed,
      externalBytes: memoryUsage.external,
      arrayBuffersBytes: memoryUsage.arrayBuffers,
      appWorkingSetBytes
    }
  };
}

const SUPPORT_SCREENSHOT_MAX_EDGE = 1920;
const SUPPORT_SCREENSHOT_JPEG_QUALITY = 80;

function resolveSupportScreenshotWindow() {
  const supportWindow = supportFeedbackWindowHandle?.window;
  if (primaryWindow && !primaryWindow.isDestroyed()) {
    return primaryWindow;
  }
  const focusedWindow = BrowserWindow.getFocusedWindow();
  if (focusedWindow && !focusedWindow.isDestroyed() && focusedWindow !== supportWindow) {
    return focusedWindow;
  }
  return BrowserWindow.getAllWindows().find((window) => !window.isDestroyed() && window !== supportWindow) ?? null;
}

async function captureSupportFeedbackScreenshot(): Promise<DesktopSupportLocalAttachmentInputV1 | null> {
  const targetWindow = resolveSupportScreenshotWindow();
  if (!targetWindow) {
    return null;
  }

  const image = await targetWindow.capturePage();
  const size = image.getSize();
  if (size.width <= 0 || size.height <= 0) {
    return null;
  }

  const maxEdge = Math.max(size.width, size.height);
  const normalizedImage = maxEdge > SUPPORT_SCREENSHOT_MAX_EDGE
    ? image.resize({
        width: size.width >= size.height
          ? SUPPORT_SCREENSHOT_MAX_EDGE
          : Math.max(1, Math.round(size.width * SUPPORT_SCREENSHOT_MAX_EDGE / size.height)),
        height: size.height >= size.width
          ? SUPPORT_SCREENSHOT_MAX_EDGE
          : Math.max(1, Math.round(size.height * SUPPORT_SCREENSHOT_MAX_EDGE / size.width))
      })
    : image;
  const content = normalizedImage.toJPEG(SUPPORT_SCREENSHOT_JPEG_QUALITY);
  if (!content.length) {
    return null;
  }

  const directory = path.join(app.getPath('temp'), 'bjch-support-feedback');
  await mkdir(directory, { recursive: true });
  const timestamp = Date.now();
  const fileName = `support-screenshot-${timestamp}.jpg`;
  const filePath = path.join(directory, fileName);
  await writeFile(filePath, content);

  return {
    id: `support-system-screenshot-${timestamp}`,
    filePath,
    fileName,
    contentType: 'image/jpeg',
    sizeBytes: content.length,
    attachmentRole: 'system_screenshot',
    deleteAfterUpload: true
  };
}

async function measureLoginDiagnostics() {
  const [networkProbe, rawBusinessProbe, system] = await Promise.all([
    measureNetworkLatency('network', '公网出口参考'),
    measureBusinessEndpointLatency('业务延时', businessProbeTargetUrl, (rttMs) => Math.round(rttMs / 2)),
    buildDesktopSystemInfo().catch((error) => {
      console.warn('[login-diagnostics] system probe failed', error);
      return undefined;
    })
  ]);
  const businessProbe = stabilizeNetworkProbe(rawBusinessProbe);

  return {
    appName: resolveDesktopAppTitle(authRuntime.snapshot()),
    appVersion: APP_VERSION,
    probes: [businessProbe, networkProbe],
    system,
    measuredAt: new Date().toISOString()
  };
}

const PRIVATE_SESSION_CONTEXT_SYNC_TTL_MS = 30_000;
const DEFAULT_WORKSPACE_BROWSER_KEEPALIVE_LIMIT = 3;
const MAX_WORKSPACE_BROWSER_KEEPALIVE_LIMIT = 128;

function resolveWorkspaceBrowserKeepaliveLimitFallback() {
  const configured = process.env.KT4_WORKSPACE_BROWSER_KEEPALIVE_LIMIT?.trim();
  if (!configured) {
    return DEFAULT_WORKSPACE_BROWSER_KEEPALIVE_LIMIT;
  }
  const parsed = Number.parseInt(configured, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_WORKSPACE_BROWSER_KEEPALIVE_LIMIT;
  }
  return Math.min(Math.max(parsed, 1), MAX_WORKSPACE_BROWSER_KEEPALIVE_LIMIT);
}

let workspaceBrowserKeepaliveLimit = resolveWorkspaceBrowserKeepaliveLimitFallback();

function getWorkspaceBrowserKeepaliveLimit() {
  return Math.min(Math.max(workspaceBrowserKeepaliveLimit, 1), MAX_WORKSPACE_BROWSER_KEEPALIVE_LIMIT);
}

function applyWorkspaceBrowserKeepaliveConfig(config?: DeviceRuntimeEffectiveKeepAliveConfig) {
  const previousLimit = getWorkspaceBrowserKeepaliveLimit();
  const nextLimit = config
    ? config.enabled === false
      ? 1
      : Math.min(
          Math.max(Number.isFinite(config.keep_alive_count) ? Math.trunc(config.keep_alive_count) : previousLimit, 1),
          Math.max(1, Math.min(config.max_keep_alive_count || MAX_WORKSPACE_BROWSER_KEEPALIVE_LIMIT, MAX_WORKSPACE_BROWSER_KEEPALIVE_LIMIT))
        )
    : resolveWorkspaceBrowserKeepaliveLimitFallback();
  workspaceBrowserKeepaliveLimit = nextLimit;
  if (nextLimit !== previousLimit) {
    console.info('[workspace-browser] keepalive limit updated', {
      previousLimit,
      nextLimit,
      source: config?.config_source ?? 'local_fallback',
      sourceLabel: config?.config_source_label ?? null,
      matchedRule: config?.matched_rule_label ?? null,
      memoryTotal: config?.memory_total ?? null
    });
  }
  enforceWorkspaceBrowserPoolLimit(activeWorkspaceBrowserInstanceId ?? '');
}

const GOOGLE_LOCAL_TRANSLATION_PARTITION = 'persist:kt4-google-local-translation';
const LOCAL_TRANSLATION_PREVIEW_CACHE_TTL_MS = 5 * 60_000;
const googleLocalTranslationFetch = ((
  input: Parameters<typeof fetch>[0],
  init?: Parameters<typeof fetch>[1]
) =>
  net.fetch(
    input as Parameters<typeof net.fetch>[0],
    init as Parameters<typeof net.fetch>[1]
  ) as unknown as ReturnType<typeof fetch>) as typeof fetch;
const aiMessageDisplayRetranslateAvailabilityTtlMs = 30_000;
let aiMessageDisplayRetranslateAvailabilityCache:
  | RuntimeAIMessageDisplayRetranslateAvailabilityResultV1
  | null = null;
let aiMessageDisplayRetranslateAvailabilityPromise:
  | Promise<RuntimeAIMessageDisplayRetranslateAvailabilityResultV1>
  | null = null;
let aiComposerAssistAvailabilityCache: RuntimeAIComposerAssistAvailabilityResultV1 | null = null;
let aiComposerAssistAvailabilityPromise: Promise<RuntimeAIComposerAssistAvailabilityResultV1> | null = null;
const localTranslationPreviewResultCache = new Map<
  string,
  {
    expiresAt: number;
    result: TranslationResultV1;
  }
>();

const AI_CONTEXT_NO_MEANINGFUL_CONTENT_MARKER = '__KT4_AI_NO_MEANINGFUL_CONTENT__';

function isAIContextPlaceholderText(sourceText: string, translatedText?: string | null) {
  const normalizedSourceText = normalizeRuntimeText(sourceText);
  const normalizedTranslatedText = normalizeRuntimeText(translatedText);
  if (!normalizedSourceText || !normalizedTranslatedText) {
    return false;
  }
  if (normalizedTranslatedText === `[ai-context] ${normalizedSourceText}`) {
    return true;
  }
  return isAIContextClarificationText(normalizedTranslatedText);
}

const aiContextClarificationResponsePatterns = [
  /does not (?:appear to )?contain meaningful content/i,
  /could you please provide (?:a )?(?:different|clearer|meaningful) (?:message|text|input)/i,
  /clarify what you would like to convey/i,
  /please provide[^.?!]*(?:message|text|input)[^.?!]*(?:translate|convey|clarify)/i,
  /(?:cannot|cant) translate[^.?!]*(?:provided|given) (?:text|message|input)/i
];

function isAIContextClarificationText(translatedText?: string | null) {
  const normalizedTranslatedText = normalizeRuntimeText(translatedText);
  if (!normalizedTranslatedText) {
    return false;
  }
  if (normalizedTranslatedText === AI_CONTEXT_NO_MEANINGFUL_CONTENT_MARKER) {
    return true;
  }
  return aiContextClarificationResponsePatterns.some((pattern) => pattern.test(normalizedTranslatedText));
}

function shouldBypassConversationArchiveReusableTranslation(request: TranslationArchiveAwareRequest) {
  return request.provider === 'ai-context' && request.translationPurpose !== 'message_display';
}

function buildTranslationContextDigest(contextMode?: string | null, contextMessages?: string[] | null) {
  const normalizedMode = normalizeRuntimeText(contextMode) || 'none';
  const normalizedMessages = Array.isArray(contextMessages)
    ? contextMessages.map((message) => normalizeRuntimeText(message)).filter(Boolean)
    : [];
  if (!normalizedMessages.length) {
    return `${normalizedMode}:none`;
  }
  const digest = createHash('sha256').update(JSON.stringify({ contextMode: normalizedMode, contextMessages: normalizedMessages })).digest('hex').slice(0, 20);
  return `${normalizedMode}:${digest}`;
}

function shouldUseContextFreeLocalTranslationPreviewCache(
  request: LocalTranslationPreviewRequestV1,
  selectedProvider: string,
  contextMessages: string[]
) {
  const provider = `${request.provider ?? selectedProvider}`.trim();
  if (provider !== 'google-local' && provider !== 'gogopad-local') {
    return false;
  }
  if (request.aiMode || contextMessages.length > 0) {
    return false;
  }
  if (`${request.contextDigest ?? ''}`.trim()) {
    return false;
  }
  const contextMode = `${request.contextMode ?? ''}`.trim();
  return !contextMode || contextMode === 'none';
}

function buildLocalTranslationPreviewResultCacheKey(
  request: LocalTranslationPreviewRequestV1,
  selectedProvider: string
) {
  const contextMessages = Array.isArray(request.contextMessages)
    ? request.contextMessages.map((message) => `${message ?? ''}`.trim()).filter(Boolean)
    : [];
  const provider = `${request.provider ?? selectedProvider}`.trim();
  const sourceText = `${request.sourceText ?? ''}`.trim();

  if (shouldUseContextFreeLocalTranslationPreviewCache(request, selectedProvider, contextMessages)) {
    return JSON.stringify({
      scope: 'context-free-local-preview-v1',
      platform: request.platform,
      accountId: request.accountId,
      conversationId: request.conversationId ?? '',
      provider,
      mode: request.mode,
      sourceLang: request.sourceLang,
      targetLang: request.targetLang,
      sourceText
    });
  }

  return JSON.stringify({
    platform: request.platform,
    accountId: request.accountId,
    conversationId: request.conversationId ?? '',
    provider,
    aiMode: request.aiMode ?? '',
    mode: request.mode,
    purpose: request.purpose ?? '',
    contextMode: request.contextMode ?? '',
    contextDigest: request.contextDigest ?? '',
    sourceLang: request.sourceLang,
    targetLang: request.targetLang,
    sourceText,
    contextMessages
  });
}

function readLocalTranslationPreviewResultCache(
  cacheKey: string,
  request: TranslationRequestV1
): TranslationResultV1 | null {
  const entry = localTranslationPreviewResultCache.get(cacheKey);
  if (!entry) {
    return null;
  }
  if (entry.expiresAt <= Date.now()) {
    localTranslationPreviewResultCache.delete(cacheKey);
    return null;
  }
  const translatedText = `${entry.result.translatedText ?? ''}`;
  return {
    ...entry.result,
    requestId: request.requestId,
    confidence: entry.result.confidence ?? 1,
    contextUsed: entry.result.contextUsed,
    usage: {
      sourceCharCount: `${request.text ?? ''}`.trim().length,
      contextCharCount: 0,
      resultCharCount: translatedText.length,
      billableCharCount: 0,
      chargedCharCount: 0,
      provider: entry.result.usage.provider,
      mode: request.mode,
      latencyMs: 0,
      queueWaitMs: 0,
      providerLatencyMs: 0,
      billingMs: 0,
      totalMs: 0,
      success: true,
      billingStatus: 'non_billable',
      executionSide: 'cache',
      cachePolicy: 'hit',
      usageVersion: entry.result.usage.usageVersion
    }
  };
}

function writeLocalTranslationPreviewResultCache(cacheKey: string, result: TranslationResultV1) {
  if (!`${result.translatedText ?? ''}`.trim()) {
    return;
  }
  localTranslationPreviewResultCache.set(cacheKey, {
    expiresAt: Date.now() + LOCAL_TRANSLATION_PREVIEW_CACHE_TTL_MS,
    result
  });
}

function isReusableAIContextPlaceholderTranslation(
  sourceText: string,
  translation: ConversationTranslationArchiveRecordV1
) {
  const provider = normalizeRuntimeText(translation.provider);
  return (
    (provider === 'ai-context' || provider === 'message_latest') &&
    isAIContextPlaceholderText(sourceText, translation.translatedText)
  );
}

const googleLocalTranslationSurfaceManager = createGoogleLocalTranslationSurfaceManager({
  createWindow: () => {
    const window = new BrowserWindow({
      show: false,
      frame: false,
      transparent: false,
      skipTaskbar: true,
      focusable: false,
      width: 1280,
      height: 900,
      autoHideMenuBar: true,
      backgroundColor: '#ffffff',
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false,
        webviewTag: false,
        partition: GOOGLE_LOCAL_TRANSLATION_PARTITION
      }
    });

    window.webContents.setAudioMuted(true);
    return window;
  }
});

const googleLocalTranslationWebApiClient = createGoogleLocalTranslationWebApiClient({
  fetchImpl: googleLocalTranslationFetch,
  timeoutMs: 12_000
});

const googleLocalTranslationDriver = createGoogleLocalTranslationDriver({
  webApiClient: googleLocalTranslationWebApiClient,
  surfaceManager: googleLocalTranslationSurfaceManager,
  browserSurfaceFallbackEnabled: process.env.KT4_GOOGLE_LOCAL_BROWSER_FALLBACK === '1'
});

async function executeFastLocalComposerTranslationPreview(
  request: TranslationRequestV1,
  previewRequest: LocalTranslationPreviewRequestV1 & RuntimeBridgeTargetMetaV1
): Promise<TranslationResultV1> {
  const startedAt = Date.now();
  const provider = request.provider === 'gogopad-local' ? 'gogopad-local' : 'google-local';
  if (shouldBypassLocalTranslationProvider(request)) {
    const usage = buildLocalPreviewUsage({
      request,
      translatedText: request.text,
      provider,
      totalMs: Math.max(1, Date.now() - startedAt),
      detectedSourceLang: request.sourceLang,
      notRequired: true
    });
    return {
      requestId: request.requestId,
      translatedText: request.text,
      detectedSourceLang: request.sourceLang ?? 'auto',
      confidence: 1,
      contextUsed: false,
      usage
    };
  }

  const providerStartedAt = Date.now();
  const execution = await googleLocalTranslationDriver.translate({
    requestId: request.requestId,
    text: request.text,
    sourceLanguage: request.sourceLang ?? 'auto',
    targetLanguage: request.targetLang
  });
  const providerMs = Math.max(1, Date.now() - providerStartedAt);
  const translatedText = `${execution.translatedText ?? ''}`.trim();
  const notRequired = translatedText === `${request.text ?? ''}`.trim();
  const result: TranslationResultV1 = {
    requestId: request.requestId,
    translatedText,
    detectedSourceLang: execution.detectedSourceLang ?? request.sourceLang ?? 'auto',
    confidence: 0.9,
    contextUsed: false,
    usage: buildLocalPreviewUsage({
      request,
      translatedText,
      provider,
      providerLatencyMs: providerMs,
      totalMs: Math.max(1, Date.now() - startedAt),
      detectedSourceLang: execution.detectedSourceLang ?? request.sourceLang ?? 'auto',
      notRequired
    })
  };
  if (!notRequired) {
    void settleLocalTranslationExecution(request, previewRequest, result)
      .then((settled) => {
        refreshEntitlementAfterChargedTranslation(
          settled.translationResult ?? {
            requestId: request.requestId,
            translatedText,
            detectedSourceLang: result.detectedSourceLang,
            contextUsed: false,
            usage: settled.usage
          },
          'desktop-entitlement-after-translation-preview-settle'
        );
      })
      .catch((error) => {
        console.warn('[translation] local preview async settlement failed', {
          requestId: request.requestId,
          provider,
          platform: previewRequest.platform,
          accountId: previewRequest.accountId,
          conversationId: previewRequest.conversationId,
          error: error instanceof Error ? error.message : String(error)
        });
      });
  }
  return result;
}

const googleLocalTranslationProvider: TranslationProvider = {
  id: 'google-local',
  capabilities: {
    modes: ['translate'],
    supportsContext: false,
    supportsReplySuggestions: false
  },
  async translate(request) {
    const startedAt = Date.now();
    let prepareMs = 0;
    let providerMs = 0;
    let completeMs = 0;
    let serverExecution: TranslationClientExecutionPrepareResultV1 | null = null;
    try {
      const prepareStartedAt = Date.now();
      serverExecution = await prepareLocalTranslationExecution(request);
      prepareMs = Math.max(1, Date.now() - prepareStartedAt);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`translation_client_execution_prepare_failed:${message}`);
    }

    try {
      const providerStartedAt = Date.now();
      const execution = await googleLocalTranslationDriver.translate({
        requestId: request.requestId,
        text: request.text,
        sourceLanguage: request.sourceLang ?? 'auto',
        targetLanguage: request.targetLang
      });
      providerMs = Math.max(1, Date.now() - providerStartedAt);

      const completeStartedAt = Date.now();
      const committed = await completeLocalTranslationExecution(serverExecution, {
        ticket: serverExecution.ticket,
        requestFingerprint: serverExecution.requestFingerprint,
        provider: 'google-local',
        translatedText: execution.translatedText,
        detectedSourceLang: execution.detectedSourceLang ?? request.sourceLang ?? 'auto',
        latencyMs: Math.max(1, Date.now() - startedAt)
      });
      completeMs = Math.max(1, Date.now() - completeStartedAt);
      if (committed.translationResult) {
        return {
          ...committed.translationResult,
          usage: {
            ...committed.translationResult.usage,
            providerLatencyMs: providerMs,
            billingMs: completeMs,
            totalMs: Math.max(1, Date.now() - startedAt)
          }
        };
      }
      return {
        requestId: request.requestId,
        translatedText: execution.translatedText,
        detectedSourceLang: execution.detectedSourceLang ?? request.sourceLang ?? 'auto',
        confidence: 0.9,
        contextUsed: false,
        usage: {
          ...committed.usage,
          queueWaitMs: prepareMs,
          providerLatencyMs: providerMs,
          billingMs: completeMs,
          totalMs: Math.max(1, Date.now() - startedAt)
        }
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (serverExecution) {
        try {
          await failLocalTranslationExecution(serverExecution, {
            ticket: serverExecution.ticket,
            provider: 'google-local',
            errorCode: 'google_local_translation_failed',
            errorMessage: message,
            latencyMs: Math.max(1, Date.now() - startedAt)
          });
        } catch (failError) {
          console.warn('[translation] local execution fail report failed', failError);
        }
      }
      throw error;
    }
  }
};

const remoteRuntimeTranslationProvider: TranslationProvider = createRemoteRuntimeTranslationProvider({
  gatewayBaseUrl,
  clientVersion: APP_VERSION,
  getAccessToken: () => authRuntime.getAccessToken(),
  refreshAccessToken: () => authRuntime.refreshAccessToken(),
  onAuthSessionExpired: (event) => {
    void forceLogoutForAuthSessionExpired(event.reason, event.source, event.message);
  }
});

const REMOTE_RUNTIME_CAPABILITIES_PATH = '/api/v1/translations/capabilities';

const aiContextTranslationProvider: TranslationProvider = createRemoteRuntimeTranslationProvider({
  gatewayBaseUrl,
  clientVersion: APP_VERSION,
  getAccessToken: () => authRuntime.getAccessToken(),
  refreshAccessToken: () => authRuntime.refreshAccessToken(),
  onAuthSessionExpired: (event) => {
    void forceLogoutForAuthSessionExpired(event.reason, event.source, event.message);
  },
  providerHint: 'ai-context',
  modes: ['translate_with_context', 'refine_translate', 'reply_suggest'],
  supportsContext: true,
  supportsReplySuggestions: true,
  timeoutMs: 18_000
});

const remoteRuntimeVoiceTranslationClient = createRemoteRuntimeVoiceTranslationClient({
  gatewayBaseUrl,
  clientVersion: APP_VERSION,
  getAccessToken: () => authRuntime.getAccessToken(),
  refreshAccessToken: () => authRuntime.refreshAccessToken(),
  onAuthSessionExpired: (event) => {
    void forceLogoutForAuthSessionExpired(event.reason, event.source, event.message);
  },
  timeoutMs: 90_000
});

const translationExecutionPolicy: TranslationPolicy = {
  selectedPrimaryProvider: 'google-local',
  remoteFallbackProvider: 'remote-runtime',
  remoteFallbackEnabled: true,
  defaultProvider: 'google-local',
  fallbackChain: ['remote-runtime'],
  modeProviders: {
    translate_with_context: 'ai-context',
    refine_translate: 'ai-context',
    reply_suggest: 'ai-context'
  }
};

const translationOrchestrator = createTranslationOrchestratorSkeleton({
  providers: {
    'google-local': googleLocalTranslationProvider,
    'remote-runtime': remoteRuntimeTranslationProvider,
    'ai-context': aiContextTranslationProvider
  },
  policy: translationExecutionPolicy
});

function getAvailableLocalTranslationProviderIds(): ('google-local' | 'gogopad-local')[] {
  return translationOrchestrator
    .snapshot()
    .availableProviders.filter(
      (provider): provider is 'google-local' | 'gogopad-local' =>
        provider === 'google-local' || provider === 'gogopad-local'
    );
}

function setSelectedLocalTranslationProvider(provider: 'google-local' | 'gogopad-local') {
  const availableProviders = getAvailableLocalTranslationProviderIds();
  translationExecutionPolicy.selectedPrimaryProvider = availableProviders.includes(provider)
    ? provider
    : 'google-local';
}

const proxyPolicy: ProxyAssignmentPolicy = {
  mode: 'platform_sticky',
  nodes: [
    {
      id: 'proxy-node-1',
      endpoint: 'http://127.0.0.1:7890',
      protocol: 'http',
      healthy: true
    }
  ]
};

const proxySelector = createProxySelectorSkeleton(proxyPolicy);
const conversationPipeline = createConversationPipelineSkeleton();
const privateModeOutboxRuntime = createPrivateModeOutboxRuntime({
  userDataPath: app.getPath('userData')
});

interface PrivateDispatchConfirmationProof {
  confirmationId: string;
  confirmedAt: string;
}

interface PrivateConfirmationQueryPayload {
  success?: boolean;
  code?: string;
  message?: string;
  data?: {
    confirmation?: {
      confirmationId?: string;
      confirmedAt?: string;
    };
  };
}

const PRIVATE_CHAT_SYNC_EVENT_TYPES = new Set<ConversationEventV1['eventType']>([
  'message.incoming',
  'message.outgoing.sent',
  'message.outgoing.failed',
  'message.deleted',
  'message.edited',
  'translation.completed'
]);

class PrivateConversationSyncError extends Error {
  retryable: boolean;

  constructor(message: string, retryable = true) {
    super(message);
    this.name = 'PrivateConversationSyncError';
    this.retryable = retryable;
  }
}
class RiskMirrorSyncError extends Error {
  retryable: boolean;

  constructor(message: string, retryable = true) {
    super(message);
    this.name = 'RiskMirrorSyncError';
    this.retryable = retryable;
  }
}

function hashPrivateConversationSyncPayload(payloadJson: string) {
  return createHash('sha256').update(payloadJson).digest('hex');
}
function hashRiskMirrorPayload(payloadJson: string) {
  return createHash('sha256').update(payloadJson).digest('hex');
}

function nextPrivateConversationSyncAttemptAt(attemptCount: number) {
  const retryDelayMs = Math.min(5 * 60 * 1000, Math.max(1000, 2 ** Math.min(attemptCount, 8) * 1000));
  return new Date(Date.now() + retryDelayMs).toISOString();
}
function nextRiskMirrorAttemptAt(attemptCount: number) {
  const retryDelayMs = Math.min(5 * 60 * 1000, Math.max(1000, 2 ** Math.min(attemptCount, 8) * 1000));
  return new Date(Date.now() + retryDelayMs).toISOString();
}

function assertPrivateDispatchAccepted(
  result: { accepted: boolean; acceptedCount: number; rejectedCount: number },
  fallbackCode: string
) {
  if (!result.accepted || result.acceptedCount < 1 || result.rejectedCount > 0) {
    throw new Error(fallbackCode);
  }
}

async function queryPrivateConfirmation(
  resourceType: 'event-mirror' | 'risk-intent' | 'notification-intent',
  resourceId: string,
  correlationId: string,
  identity: { memberId: string; tenantId: string }
): Promise<PrivateDispatchConfirmationProof> {
  const baseUrl = privateServiceClient.info().baseUrl.replace(/\/$/, '');
  const url = new URL(`${baseUrl}/api/v1/privacy/confirmations/${encodeURIComponent(resourceType)}/${encodeURIComponent(resourceId)}`);
  url.searchParams.set('memberId', identity.memberId);
  url.searchParams.set('tenantId', identity.tenantId);

  const response = await fetch(url, {
    method: 'GET',
    headers: sanitizeHttpHeaders({
      'X-Trace-ID': correlationId,
      'X-Correlation-Id': correlationId
    })
  });

  const payload = (await response.json()) as PrivateConfirmationQueryPayload;
  const confirmation = payload.data?.confirmation;
  if (!response.ok || !payload.success || !confirmation?.confirmationId || !confirmation.confirmedAt) {
    throw new Error(payload.message ?? payload.code ?? 'private_confirmation_query_failed');
  }

  return {
    confirmationId: confirmation.confirmationId,
    confirmedAt: confirmation.confirmedAt
  };
}

function buildRiskMirrorRequestHeaders(correlationId: string, requireAuth: boolean) {
  const accessToken = authRuntime.getAccessToken();
  if (requireAuth && !accessToken) {
    throw new RiskMirrorSyncError('risk_mirror_auth_unavailable', true);
  }

  return sanitizeHttpHeaders({
    'Content-Type': 'application/json',
    'X-Trace-ID': correlationId,
    'X-Correlation-Id': correlationId,
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {})
  });
}

async function queryRiskMirrorConfirmation(
  baseUrl: string,
  item: ConversationRiskMirrorOutboxItem,
  correlationId: string
): Promise<PrivateDispatchConfirmationProof> {
  const url = new URL(`${baseUrl.replace(/\/$/, '')}/api/v1/privacy/confirmations/event-mirror/${encodeURIComponent(item.eventId)}`);
  url.searchParams.set('memberId', item.memberId);
  url.searchParams.set('tenantId', item.tenantId);

  const response = await fetch(url, {
    method: 'GET',
    headers: buildRiskMirrorRequestHeaders(correlationId, item.targetType === 'platform')
  });

  const payload = (await response.json().catch(() => ({}))) as PrivateConfirmationQueryPayload;
  const confirmation = payload.data?.confirmation;
  if (!response.ok || !payload.success || !confirmation?.confirmationId || !confirmation.confirmedAt) {
    throw new RiskMirrorSyncError(payload.message ?? payload.code ?? 'risk_mirror_confirmation_query_failed', response.status !== 404);
  }

  return {
    confirmationId: confirmation.confirmationId,
    confirmedAt: confirmation.confirmedAt
  };
}

async function dispatchPrivateConversationSyncOutboxItem(
  item: ConversationPrivateSyncOutboxItem,
  correlationId: string
): Promise<PrivateDispatchConfirmationProof> {
  let payload: Record<string, unknown>;
  try {
    const parsed = JSON.parse(item.payloadJson) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('private_sync_payload_invalid');
    }
    payload = parsed as Record<string, unknown>;
  } catch (error) {
    throw new PrivateConversationSyncError(
      error instanceof Error ? error.message : 'private_sync_payload_invalid',
      false
    );
  }

  const baseUrl = privateServiceClient.info().baseUrl.replace(/\/$/, '');
  const response = await fetch(`${baseUrl}/api/v1/privacy/events/mirror`, {
    method: 'POST',
    headers: sanitizeHttpHeaders({
      'Content-Type': 'application/json',
      'X-Trace-ID': correlationId,
      'X-Correlation-Id': correlationId
    }),
    body: JSON.stringify({
      eventId: item.eventId,
      memberId: item.memberId,
      tenantId: item.tenantId,
      sourceType: `desktop.${item.platform}`,
      payload,
      occurredAt: item.occurredAt
    })
  });

  const body = (await response.json().catch(() => ({}))) as {
    success?: boolean;
    code?: string;
    message?: string;
  };
  if (!response.ok || body.success === false) {
    throw new PrivateConversationSyncError(
      body.message ?? body.code ?? `private_event_mirror_failed_${response.status}`,
      response.status !== 409
    );
  }

  return queryPrivateConfirmation('event-mirror', item.eventId, `${correlationId}-confirmation`, {
    memberId: item.memberId,
    tenantId: item.tenantId
  });
}

function resolveRiskMirrorDispatchBaseUrl(item: ConversationRiskMirrorOutboxItem) {
  if (item.targetType === 'platform') {
    if (!privateServiceConfigured) {
      throw new RiskMirrorSyncError('risk_mirror_platform_config_missing', true);
    }
    return privateServiceBaseUrl;
  }

  const runtime = authRuntime.snapshot().privateRuntime;
  if (runtime?.enabled && runtime.runtimeMode === 'private' && runtime.mirrorBaseUrl) {
    return resolveKt4ServiceBaseUrl(runtime.mirrorBaseUrl);
  }

  throw new RiskMirrorSyncError('risk_mirror_private_target_unavailable', true);
}

async function dispatchRiskMirrorOutboxItem(
  item: ConversationRiskMirrorOutboxItem,
  correlationId: string
): Promise<PrivateDispatchConfirmationProof> {
  let payload: Record<string, unknown>;
  try {
    const parsed = JSON.parse(item.payloadJson) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('risk_mirror_payload_invalid');
    }
    payload = parsed as Record<string, unknown>;
  } catch (error) {
    throw new RiskMirrorSyncError(error instanceof Error ? error.message : 'risk_mirror_payload_invalid', false);
  }

  const baseUrl = resolveRiskMirrorDispatchBaseUrl(item);
  const response = await fetch(`${baseUrl.replace(/\/$/, '')}/api/v1/privacy/events/mirror`, {
    method: 'POST',
    headers: buildRiskMirrorRequestHeaders(correlationId, item.targetType === 'platform'),
    body: JSON.stringify({
      eventId: item.eventId,
      memberId: item.memberId,
      tenantId: item.tenantId,
      sourceType: `desktop.${item.platform}`,
      payload,
      occurredAt: item.occurredAt
    })
  });

  const body = (await response.json().catch(() => ({}))) as {
    success?: boolean;
    code?: string;
    message?: string;
  };

  if (response.status === 409) {
    try {
      return await queryRiskMirrorConfirmation(baseUrl, item, `${correlationId}-confirmation`);
    } catch (error) {
      throw new RiskMirrorSyncError(
        error instanceof Error ? error.message : 'risk_mirror_conflict_unconfirmed',
        false
      );
    }
  }

  if (!response.ok || body.success === false) {
    throw new RiskMirrorSyncError(
      body.message ?? body.code ?? `risk_mirror_failed_${response.status}`,
      response.status >= 500 || response.status === 408 || response.status === 429
    );
  }

  return queryRiskMirrorConfirmation(baseUrl, item, `${correlationId}-confirmation`);
}

const privateModeModule = createPrivateModeModuleSkeleton({
  runtimeMode: runtimeContext.options.runtimeMode,
  sendGatePolicy: {
    mode: runtimeContext.options.runtimeMode === 'private' ? 'strict' : 'assist',
    requireTranslationBeforeSend: runtimeContext.options.runtimeMode === 'private',
    blockOnHighRisk: runtimeContext.options.runtimeMode === 'private',
    notifyOnRisk: runtimeContext.options.runtimeMode === 'private'
  },
  initialState: privateModeOutboxRuntime.loadInitialState(),
  mirrorConversationEvents: false,
  onPersistState: (state) => privateModeOutboxRuntime.persist(state),
  async onMirrorIntentQueued(intent: PrivateMirrorIntentV1) {
    try {
      const identity = await ensureRuntimeIdentityProjection(`mirror-${intent.intentId}-identity`);
      const result = await privateServiceClient.mirrorConversationEvents(
        {
          deviceId: runtimeIdentityRuntime.deviceId(),
          events: [intent.conversationEvent]
        },
        `mirror-${intent.intentId}`,
        identity
      );
      assertPrivateDispatchAccepted(result, 'private_event_mirror_dispatch_rejected');

      privateSyncSnapshot = {
        status: 'success',
        lastBatchSize: 1,
        acceptedCount: result.acceptedCount,
        rejectedCount: result.rejectedCount
      };

      return queryPrivateConfirmation('event-mirror', intent.eventId, `mirror-${intent.intentId}-confirmation`, identity);
    } catch (error) {
      privateSyncSnapshot = {
        status: 'failed',
        lastBatchSize: 1,
        lastError: error instanceof Error ? error.message : 'private_event_mirror_failed'
      };
      throw error;
    }
  },
  async onRiskIntentQueued(intent: PrivateRiskIntentV1) {
    try {
      const identity = await ensureRuntimeIdentityProjection(`risk-${intent.intentId}-identity`);
      const result = await privateServiceClient.dispatchRiskIntents(
        {
          deviceId: runtimeIdentityRuntime.deviceId(),
          intents: [
            {
              intentId: intent.intentId,
              eventId: intent.eventId,
              conversationId: intent.conversationId,
              severity: intent.severity,
              ruleId: intent.ruleId,
              createdAt: intent.createdAt
            }
          ]
        },
        `risk-${intent.intentId}`,
        identity
      );
      assertPrivateDispatchAccepted(result, 'private_risk_intent_dispatch_rejected');

      return queryPrivateConfirmation('risk-intent', intent.intentId, `risk-${intent.intentId}-confirmation`, identity);
    } catch (error) {
      privateSyncSnapshot = {
        status: 'failed',
        lastBatchSize: 1,
        lastError: error instanceof Error ? error.message : 'private_risk_intent_dispatch_failed'
      };
      throw error;
    }
  },
  async onNotificationIntentQueued(intent: PrivateNotificationIntentV1) {
    try {
      const identity = await ensureRuntimeIdentityProjection(`notify-${intent.intentId}-identity`);
      const result = await privateServiceClient.dispatchNotificationIntents(
        {
          deviceId: runtimeIdentityRuntime.deviceId(),
          intents: [
            {
              intentId: intent.intentId,
              eventId: intent.eventId,
              conversationId: intent.conversationId,
              kind: intent.kind,
              createdAt: intent.createdAt
            }
          ]
        },
        `notify-${intent.intentId}`,
        identity
      );
      assertPrivateDispatchAccepted(result, 'private_notification_intent_dispatch_rejected');

      return queryPrivateConfirmation('notification-intent', intent.intentId, `notify-${intent.intentId}-confirmation`, identity);
    } catch (error) {
      privateSyncSnapshot = {
        status: 'failed',
        lastBatchSize: 1,
        lastError: error instanceof Error ? error.message : 'private_notification_intent_dispatch_failed'
      };
      throw error;
    }
  }
});

let translationSnapshot = translationOrchestrator.snapshot();
const conversationArchiveGapFillInFlight = new Set<string>();
const conversationArchiveReusableTranslationCache = new Map<string, ConversationTranslationArchiveRecordV1>();
const conversationArchiveHydrationInFlight = new Map<string, Promise<void>>();

function normalizeVoiceAudioMimeType(audio: MessageDisplayVoiceTranslationRequest['audio']) {
  const mimeType = `${audio.mimeType ?? ''}`.trim();
  if (mimeType) {
    return mimeType;
  }
  const format = `${audio.format ?? ''}`.trim().toLowerCase();
  switch (format) {
    case 'ogg':
      return 'audio/ogg';
    case 'mp3':
      return 'audio/mpeg';
    case 'wav':
      return 'audio/wav';
    case 'webm':
      return 'audio/webm';
    case 'm4a':
      return 'audio/mp4';
    default:
      return 'audio/ogg';
  }
}

function normalizeVoiceAudioFormatFromMime(input: {
  mimeType?: string;
  format?: string;
  localFilePath?: string;
}) {
  const explicitFormat = `${input.format ?? ''}`.trim().toLowerCase();
  if (explicitFormat) {
    return explicitFormat;
  }
  const mimeType = `${input.mimeType ?? ''}`.trim().toLowerCase();
  const localFilePath = `${input.localFilePath ?? ''}`.trim().toLowerCase();
  if (mimeType.includes('ogg') || localFilePath.endsWith('.ogg') || localFilePath.endsWith('.oga') || localFilePath.endsWith('.opus')) {
    return 'ogg';
  }
  if (mimeType.includes('mpeg') || mimeType.includes('mp3') || localFilePath.endsWith('.mp3')) {
    return 'mp3';
  }
  if (mimeType.includes('wav') || localFilePath.endsWith('.wav')) {
    return 'wav';
  }
  if (mimeType.includes('webm') || localFilePath.endsWith('.webm')) {
    return 'webm';
  }
  if (mimeType.includes('mp4') || localFilePath.endsWith('.m4a') || localFilePath.endsWith('.aac')) {
    return 'm4a';
  }
  return 'ogg';
}

async function buildVoiceTranslationRequestForGateway(
  request: MessageDisplayVoiceTranslationRequest
): Promise<VoiceTranslationRequestV1> {
  const sourceAudio = request.audio;
  const localFilePath = `${sourceAudio.localFilePath ?? ''}`.trim();
  const audio: VoiceTranslationAudioV1 = {
    type: 'audio',
    url: `${sourceAudio.url ?? ''}`.trim() || undefined,
    dataURL: `${sourceAudio.dataURL ?? ''}`.trim() || undefined,
    base64: `${sourceAudio.base64 ?? ''}`.trim() || undefined,
    mimeType: `${sourceAudio.mimeType ?? ''}`.trim() || undefined,
    format: normalizeVoiceAudioFormatFromMime({
      mimeType: sourceAudio.mimeType,
      format: sourceAudio.format,
      localFilePath
    }),
    sha256: `${sourceAudio.sha256 ?? ''}`.trim() || undefined,
    sizeBytes: typeof sourceAudio.sizeBytes === 'number' && Number.isFinite(sourceAudio.sizeBytes)
      ? Math.max(0, Math.floor(sourceAudio.sizeBytes))
      : undefined,
    durationMs: typeof sourceAudio.durationMs === 'number' && Number.isFinite(sourceAudio.durationMs)
      ? Math.max(0, Math.floor(sourceAudio.durationMs))
      : undefined
  };

  if (!audio.url && !audio.dataURL && !audio.base64 && localFilePath) {
    const content = await readFile(localFilePath);
    audio.base64 = content.toString('base64');
    audio.sha256 = audio.sha256 || createHash('sha256').update(content).digest('hex');
    audio.sizeBytes = audio.sizeBytes || content.byteLength;
    audio.mimeType = audio.mimeType || normalizeVoiceAudioMimeType(sourceAudio);
  }

  return {
    requestId: request.requestId,
    conversationId: request.conversationId,
    messageId: request.messageId,
    clientMessageId: request.clientMessageId,
    platform: request.platform,
    accountId: request.accountId,
    sourceLang: request.sourceLang,
    targetLang: request.targetLang,
    audio,
    purpose: request.purpose ?? 'message_display'
  };
}

const messageDisplayTranslationResolver = createMessageDisplayTranslationResolver({
  archiveRuntime: conversationArchiveRuntime,
  appendEvent: processConversationEvent,
  provider: 'google-local',
  getProvider: () => coerceSelectedLocalTranslationProviderId(
    translationOrchestrator.snapshot().selectedPrimaryProvider
  ),
  defaultTargetLang: resolveConversationArchiveTargetLang(),
  defaultMode: 'translate',
  maxConcurrency: 0,
  async translate(request) {
    try {
      const result = await translateWithCurrentConsumptionMode(request, 'message-display-translation');
      refreshEntitlementAfterChargedTranslation(result, 'desktop-entitlement-after-message-display-translation');
      return result;
    } finally {
      translationSnapshot = translationOrchestrator.snapshot();
    }
  },
  async translateVoice(request) {
    try {
      const result = await remoteRuntimeVoiceTranslationClient.translateVoice(
        await buildVoiceTranslationRequestForGateway(request)
      );
      refreshEntitlementAfterChargedTranslation(
        result as unknown as TranslationResultV1,
        'desktop-entitlement-after-voice-message-display-translation'
      );
      return result;
    } finally {
      translationSnapshot = translationOrchestrator.snapshot();
    }
  }
});
let lastConversationArchiveHydrationState:
  | {
      platform: string;
      accountId: string;
      conversationId: string;
      targetLang: string;
      mode: string;
      recentMessageCount: number;
      itemCount: number;
      archivedTranslationCount: number;
      messageLatestTranslationCount: number;
      gapFillRequestCount: number;
      messageDisplayPrewarmCount?: number;
      messageDisplayPrewarmReadyCount?: number;
      messageDisplayPrewarmSkippedCount?: number;
      messageDisplayPrewarmError?: string | null;
      hydratedAt: string;
      lastError?: string | null;
    }
  | null = null;

function resolveConversationArchiveTranslationMode(platform: string): TranslationRequestV1['mode'] {
  return platform === 'whatsapp' ? 'translate_with_context' : 'translate';
}

function resolveConversationArchiveTargetLang() {
  return 'zh-CN';
}

let privateSyncSnapshot: {
  status: 'idle' | 'success' | 'failed';
  lastBatchSize: number;
  acceptedCount?: number;
  rejectedCount?: number;
  recoveredCount?: number;
  recoverableCount?: number;
  lastError?: string;
} = {
  status: 'idle',
  lastBatchSize: 0
};
let privateConversationSyncFlushInFlight: Promise<void> | null = null;
let riskMirrorSnapshot: {
  status: 'idle' | 'success' | 'failed';
  lastBatchSize: number;
  platformAcceptedCount?: number;
  platformRejectedCount?: number;
  privateAcceptedCount?: number;
  privateRejectedCount?: number;
  recoveredCount?: number;
  recoverableCount?: number;
  lastError?: string;
} = {
  status: 'idle',
  lastBatchSize: 0
};
let riskMirrorFlushInFlight: Promise<void> | null = null;
const pluginObservedPlatformStates = new Map<string, HostPluginObservedPlatformSnapshot>();
let lastPrivateServiceContextSyncAt = 0;
const runtimeWindowHandles = new Map<RuntimePlatform, RuntimeWindowHandle>();
const runtimeInjectionControllers = new Map<string, RuntimeInjectionController>();
let runtimePagePluginSelections = new Map<RuntimePlatform, RuntimePagePluginSelection>();
const workspaceBrowserViewHandles = new Map<string, WorkspaceBrowserViewHandle>();
const workspaceBrowserViewAllHandles = new Set<WorkspaceBrowserViewHandle>();
const workspaceBrowserViewEnsureInFlight = new Map<string, Promise<WorkspaceBrowserViewHandle>>();
let workspaceBrowserGenerationCounter = 0;
const workspaceBrowserRecoveryStates = new Map<string, WorkspaceBrowserRecoveryState>();
const workspaceBrowserPhoneDirectNavigationExpiries = new Map<string, number>();
const workspaceManagedBrowserRequestHeaderHookKeys = new Set<string>();
const workspaceManagedBrowserRequestHeaderUserAgents = new Map<string, string>();
const workspaceWhatsAppLoginRedirectRecoveryAttempts = new Map<string, number>();
const WHATSAPP_DIRECT_CHAT_NAVIGATION_TTL_MS = 45_000;
const WHATSAPP_LOGIN_REDIRECT_RECOVERY_COOLDOWN_MS = 15_000;
let activeWorkspaceBrowserInstanceId: string | null = null;
const runtimePerformanceMonitor = createDesktopRuntimePerformanceMonitor({
  getAppMetrics: () => app.getAppMetrics(),
  getProcessMemory: () => process.memoryUsage(),
  getUptimeSeconds: () => process.uptime(),
  getPlatform: () => process.platform,
  getArch: () => process.arch,
  getPid: () => process.pid,
  getUserDataPath: () => app.getPath('userData'),
  getWindows: () => BrowserWindow.getAllWindows(),
  getWebContents: () => webContents.getAllWebContents(),
  getActiveHandleCount: () => {
    const processWithHandles = process as typeof process & {
      _getActiveHandles?: () => unknown[];
    };
    return processWithHandles._getActiveHandles?.().length;
  },
  getActiveRequestCount: () => {
    const processWithRequests = process as typeof process & {
      _getActiveRequests?: () => unknown[];
    };
    return processWithRequests._getActiveRequests?.().length;
  },
  collectWorkspaceBrowserMetrics: () => {
    const handles = listWorkspaceBrowserViewHandles();
    return {
      activeCount: workspaceBrowserViewHandles.size,
      allCount: workspaceBrowserViewAllHandles.size,
      attachedCount: handles.filter(isWorkspaceBrowserViewActuallyAttached).length,
      ensureInFlightCount: workspaceBrowserViewEnsureInFlight.size,
      recoveryStateCount: workspaceBrowserRecoveryStates.size,
      navigationInFlightCount: handles.filter((handle) => Boolean(handle.navigationPromise)).length,
      runtimeControllerCount: runtimeInjectionControllers.size,
      activeInstancePresent: Boolean(activeWorkspaceBrowserInstanceId)
    };
  }
});
let workspaceRuntimeTheme: DesktopWindowTheme = 'dark';
const workspaceRuntimePreferredColorSchemeStates = new Map<string, WorkspaceRuntimePreferredColorSchemeState>();
let latestWorkspaceBrowserStateRequestId = 0;
let latestWorkspaceBrowserDesiredState:
  | {
      requestId: number;
      userId: string;
      visible: boolean;
      platform?: string | null;
      instanceId?: string | null;
      bounds?: WorkspaceBrowserBounds | null;
    }
  | null = null;
let workspaceBrowserRetryTimers: NodeJS.Timeout[] = [];
const workspaceBrowserLoadWatchTimers = new Map<string, NodeJS.Timeout>();
const workspaceBrowserRuntimeValidationTimers = new Map<string, NodeJS.Timeout[]>();
const workspaceBrowserRuntimeValidationRetryCounts = new Map<string, number>();
const workspaceTelegramIdentityProbeTimers = new Map<string, NodeJS.Timeout[]>();
const workspaceTelegramConversationProbeTimers = new Map<string, NodeJS.Timeout[]>();
const WHATSAPP_RUNTIME_THEME_COMPENSATION_DELAYS_MS = [300, 1000, 2500] as const;

function buildWorkspaceRuntimeThemeScript(theme: DesktopWindowTheme) {
  const serializedTheme = JSON.stringify(theme);
  return `(() => {
    try {
      const theme = ${serializedTheme};
      const applyTheme = () => {
        window.__kt4DesktopTheme = theme;
        window.__kt4WorkspaceTheme = theme;
        if (document && document.documentElement) {
          document.documentElement.setAttribute('data-kt4-desktop-theme', theme);
        }
        if (document && document.body) {
          document.body.setAttribute('data-kt4-desktop-theme', theme);
        }
        if (typeof window.__kt4SetDesktopTheme === 'function') {
          window.__kt4SetDesktopTheme(theme);
        }
        if (typeof CustomEvent === 'function') {
          const event = new CustomEvent('kt4-desktop-theme-change', { detail: { theme } });
          document.dispatchEvent(event);
          window.dispatchEvent(new CustomEvent('kt4-desktop-theme-change', { detail: { theme } }));
        }
      };
      applyTheme();
      if (document && document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', applyTheme, { once: true });
      }
      return true;
    } catch (_error) {
      return false;
    }
  })()`;
}

function buildWhatsAppRuntimeInternalThemeSyncScript(theme: DesktopWindowTheme, reason: string) {
  const serializedPayload = JSON.stringify({ theme, reason });
  return `(() => {
    try {
      const payload = ${serializedPayload};
      const targetTheme = payload.theme === 'light' ? 'light' : 'dark';
      const isDark = targetTheme === 'dark';
      const expectedStoredTheme = JSON.stringify(targetTheme);
      const result = {
        ok: true,
        reason: payload.reason || 'unknown',
        changed: false,
        beforeTheme: null,
        afterTheme: null,
        beforeBodyDark: null,
        afterBodyDark: null,
        storageError: null
      };

      const normalizeStoredTheme = (value) => {
        if (value === 'light' || value === 'dark') {
          return value;
        }
        try {
          const parsed = JSON.parse(value);
          return parsed === 'light' || parsed === 'dark' ? parsed : null;
        } catch (_error) {
          return null;
        }
      };

      window.__kt4DesktopTheme = targetTheme;
      window.__kt4WorkspaceTheme = targetTheme;
      if (document && document.documentElement) {
        document.documentElement.setAttribute('data-kt4-desktop-theme', targetTheme);
      }
      if (document && document.body) {
        result.beforeBodyDark = document.body.classList.contains('dark');
        document.body.setAttribute('data-kt4-desktop-theme', targetTheme);
        document.body.classList.add('color-refresh');
        document.body.classList.toggle('dark', isDark);
        result.afterBodyDark = document.body.classList.contains('dark');
        if (result.beforeBodyDark !== result.afterBodyDark) {
          result.changed = true;
        }
      }

      try {
        result.beforeTheme = localStorage.getItem('theme');
        if (normalizeStoredTheme(result.beforeTheme) !== targetTheme) {
          localStorage.setItem('theme', expectedStoredTheme);
          result.changed = true;
        }
        result.afterTheme = localStorage.getItem('theme');
      } catch (error) {
        result.storageError = error instanceof Error ? error.message : String(error);
      }

      if (typeof window.__kt4SetDesktopTheme === 'function') {
        window.__kt4SetDesktopTheme(targetTheme);
      }
      if (typeof CustomEvent === 'function') {
        const themeEvent = new CustomEvent('kt4-desktop-theme-change', { detail: { theme: targetTheme } });
        document.dispatchEvent(themeEvent);
        window.dispatchEvent(new CustomEvent('kt4-desktop-theme-change', { detail: { theme: targetTheme } }));
      }
      try {
        window.dispatchEvent(new StorageEvent('storage', {
          key: 'theme',
          oldValue: result.beforeTheme,
          newValue: expectedStoredTheme,
          storageArea: localStorage
        }));
      } catch (_error) {
        window.dispatchEvent(new Event('storage'));
      }
      window.dispatchEvent(new Event('resize'));
      return result;
    } catch (error) {
      return {
        ok: false,
        reason: ${JSON.stringify(reason)},
        error: error instanceof Error ? error.message : String(error)
      };
    }
  })()`;
}

function buildWorkspaceRuntimeUiLocaleScript(locale: DesktopUiLocale) {
  const targetLang = resolveDisplayTranslationTargetLanguage(locale);
  const serializedPayload = JSON.stringify({ locale, targetLang });
  return `(() => {
    try {
      const payload = ${serializedPayload};
      const applyLocale = () => {
        window.__kt4DesktopUiLocale = payload.locale;
        window.__kt4WorkspaceUiLocale = payload.locale;
        window.__kt4MessageDisplayTranslationTargetLang = payload.targetLang;
        if (document && document.documentElement) {
          document.documentElement.setAttribute('data-kt4-desktop-ui-locale', payload.locale);
          document.documentElement.setAttribute('data-kt4-message-display-target-lang', payload.targetLang);
        }
        if (document && document.body) {
          document.body.setAttribute('data-kt4-desktop-ui-locale', payload.locale);
          document.body.setAttribute('data-kt4-message-display-target-lang', payload.targetLang);
        }
        if (typeof window.__kt4SetMessageDisplayTranslationLocale === 'function') {
          window.__kt4SetMessageDisplayTranslationLocale(payload);
        }
        if (typeof CustomEvent === 'function') {
          const event = new CustomEvent('kt4-desktop-ui-locale-change', { detail: payload });
          document.dispatchEvent(event);
          window.dispatchEvent(new CustomEvent('kt4-desktop-ui-locale-change', { detail: payload }));
        }
      };
      applyLocale();
      if (document && document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', applyLocale, { once: true });
      }
      return true;
    } catch (_error) {
      return false;
    }
  })()`;
}

async function applyWorkspaceRuntimeUiLocaleToWebContents(
  targetWebContents: WebContents,
  locale: DesktopUiLocale = resolveDesktopBrandLocale()
) {
  if (targetWebContents.isDestroyed()) {
    return;
  }
  await targetWebContents.executeJavaScript(buildWorkspaceRuntimeUiLocaleScript(locale), true);
}

async function applyWorkspaceRuntimeUiLocaleToHandle(
  handle: WorkspaceBrowserViewHandle,
  locale: DesktopUiLocale = resolveDesktopBrandLocale()
) {
  const targetWebContents = getLiveWorkspaceBrowserWebContents(handle);
  if (!targetWebContents) {
    return;
  }
  try {
    await applyWorkspaceRuntimeUiLocaleToWebContents(targetWebContents, locale);
  } catch (error) {
    console.warn('[workspace-browser] apply runtime ui locale failed', {
      instanceId: handle.binding.instanceId,
      platform: handle.binding.platform,
      locale,
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

async function applyWorkspaceRuntimeUiLocaleToAll(locale: DesktopUiLocale = resolveDesktopBrandLocale()) {
  await Promise.all([
    ...Array.from(workspaceBrowserViewHandles.values()).map((handle) => applyWorkspaceRuntimeUiLocaleToHandle(handle, locale)),
    ...Array.from(runtimeWindowHandles.values()).map(async (handle) => {
      try {
        await applyWorkspaceRuntimeUiLocaleToWebContents(handle.window.webContents, locale);
      } catch (error) {
        console.warn('[runtime-window] apply runtime ui locale failed', {
          platform: handle.binding.platform,
          locale,
          error: error instanceof Error ? error.message : String(error)
        });
      }
    })
  ]);
}

function mergeWorkspaceRuntimeThemeState(
  instanceId: string,
  patch: Partial<WorkspaceRuntimePreferredColorSchemeState> & {
    platform: string;
    targetTheme: DesktopWindowTheme;
  }
) {
  const previous = workspaceRuntimePreferredColorSchemeStates.get(instanceId);
  workspaceRuntimePreferredColorSchemeStates.set(instanceId, {
    ...previous,
    attemptedAt: previous?.attemptedAt ?? new Date().toISOString(),
    ...patch
  });
}

function getLiveWorkspaceBrowserWebContents(handle: WorkspaceBrowserViewHandle): WebContents | null {
  const targetWebContents = handle.view?.webContents;
  if (!targetWebContents || targetWebContents.isDestroyed()) {
    return null;
  }
  return targetWebContents;
}

async function applyWhatsAppRuntimeInternalThemeSyncToHandle(
  handle: WorkspaceBrowserViewHandle,
  theme: DesktopWindowTheme = workspaceRuntimeTheme,
  reason = 'theme_apply'
) {
  const instanceId = handle.binding.instanceId;
  const platform = handle.binding.platform;
  if (platform !== 'whatsapp') {
    return;
  }
  const targetWebContents = getLiveWorkspaceBrowserWebContents(handle);
  if (!targetWebContents) {
    mergeWorkspaceRuntimeThemeState(instanceId, {
      platform,
      targetTheme: theme,
      whatsappThemeSyncStatus: 'skipped',
      whatsappThemeSyncAt: new Date().toISOString(),
      whatsappThemeSyncReason: reason,
      whatsappThemeError: 'webcontents_destroyed'
    });
    return;
  }

  try {
    const result = (await targetWebContents.executeJavaScript(
      buildWhatsAppRuntimeInternalThemeSyncScript(theme, reason),
      true
    )) as
      | {
          ok?: boolean;
          changed?: boolean;
          beforeTheme?: string | null;
          afterTheme?: string | null;
          beforeBodyDark?: boolean | null;
          afterBodyDark?: boolean | null;
          storageError?: string | null;
          error?: string | null;
        }
      | null;
    const failed = result?.ok === false || Boolean(result?.storageError);
    mergeWorkspaceRuntimeThemeState(instanceId, {
      platform,
      targetTheme: theme,
      whatsappThemeSyncStatus: failed ? 'failed' : result?.changed ? 'applied' : 'skipped',
      whatsappThemeSyncAt: new Date().toISOString(),
      whatsappThemeSyncReason: reason,
      whatsappThemeLocalStorageBefore: result?.beforeTheme ?? null,
      whatsappThemeBodyDarkBefore: result?.beforeBodyDark ?? null,
      whatsappThemeLocalStorageAfter: result?.afterTheme ?? null,
      whatsappThemeBodyDarkAfter: result?.afterBodyDark ?? null,
      whatsappThemeError: result?.storageError ?? result?.error ?? null
    });
    if (failed) {
      console.warn('[workspace-browser] whatsapp internal theme sync failed', {
        instanceId,
        platform,
        theme,
        reason,
        error: result?.storageError ?? result?.error ?? 'unknown'
      });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    mergeWorkspaceRuntimeThemeState(instanceId, {
      platform,
      targetTheme: theme,
      whatsappThemeSyncStatus: 'failed',
      whatsappThemeSyncAt: new Date().toISOString(),
      whatsappThemeSyncReason: reason,
      whatsappThemeError: message
    });
    console.warn('[workspace-browser] whatsapp internal theme sync failed', {
      instanceId,
      platform,
      theme,
      reason,
      error: message
    });
  }
}

function scheduleWhatsAppRuntimeInternalThemeCompensation(
  handle: WorkspaceBrowserViewHandle,
  theme: DesktopWindowTheme = workspaceRuntimeTheme,
  reason = 'theme_apply'
) {
  if (handle.binding.platform !== 'whatsapp') {
    return;
  }
  for (const delayMs of WHATSAPP_RUNTIME_THEME_COMPENSATION_DELAYS_MS) {
    const timer = setTimeout(() => {
      const targetWebContents = getLiveWorkspaceBrowserWebContents(handle);
      if (workspaceRuntimeTheme !== theme || !targetWebContents) {
        return;
      }
      void applyWhatsAppRuntimeInternalThemeSyncToHandle(handle, theme, `${reason}_${delayMs}ms`);
    }, delayMs);
    timer.unref?.();
  }
}

async function applyWorkspaceRuntimeThemeToHandle(
  handle: WorkspaceBrowserViewHandle,
  theme: DesktopWindowTheme = workspaceRuntimeTheme
) {
  const initialWebContents = getLiveWorkspaceBrowserWebContents(handle);
  if (!initialWebContents) {
    return;
  }

  if (handle.runtimeThemeApplyPromise) {
    handle.runtimeThemePendingTarget = theme;
    return handle.runtimeThemeApplyPromise;
  }

  const applyPromise = (async () => {
    let nextTheme: DesktopWindowTheme | null = theme;
    while (nextTheme) {
      const targetTheme = nextTheme;
      handle.runtimeThemeApplyTarget = targetTheme;
      handle.runtimeThemePendingTarget = null;

      const targetWebContents = getLiveWorkspaceBrowserWebContents(handle);
      if (!targetWebContents) {
        return;
      }

      try {
        await targetWebContents.executeJavaScript(buildWorkspaceRuntimeThemeScript(targetTheme), true);
      } catch (error) {
        console.warn('[workspace-browser] apply runtime theme failed', {
          instanceId: handle.binding.instanceId,
          platform: handle.binding.platform,
          theme: targetTheme,
          error: error instanceof Error ? error.message : String(error)
        });
      }

      await applyWorkspaceRuntimePreferredColorSchemeToHandle(handle, targetTheme);
      await applyWhatsAppRuntimeInternalThemeSyncToHandle(handle, targetTheme, 'theme_apply');
      scheduleWhatsAppRuntimeInternalThemeCompensation(handle, targetTheme, 'theme_apply');
      if (handle.runtimeThemePendingTarget && handle.runtimeThemePendingTarget !== targetTheme) {
        nextTheme = handle.runtimeThemePendingTarget;
        continue;
      }
      nextTheme = null;
    }
  })().finally(() => {
    if (handle.runtimeThemeApplyPromise === applyPromise) {
      handle.runtimeThemeApplyPromise = null;
      handle.runtimeThemeApplyTarget = null;
      handle.runtimeThemePendingTarget = null;
    }
  });

  handle.runtimeThemeApplyPromise = applyPromise;
  return applyPromise;
}

async function applyWorkspaceRuntimeThemeToWorkspaceViews(theme: DesktopWindowTheme = workspaceRuntimeTheme) {
  await Promise.all(
    Array.from(workspaceBrowserViewHandles.values()).map((handle) => applyWorkspaceRuntimeThemeToHandle(handle, theme))
  );
}

async function applyWorkspaceRuntimePreferredColorSchemeToHandle(
  handle: WorkspaceBrowserViewHandle,
  theme: DesktopWindowTheme = workspaceRuntimeTheme
) {
  const attemptedAt = new Date().toISOString();
  const instanceId = handle.binding.instanceId;
  const platform = handle.binding.platform;
  const previousState = workspaceRuntimePreferredColorSchemeStates.get(instanceId);

  if (platform !== 'whatsapp' && platform !== 'telegram') {
    workspaceRuntimePreferredColorSchemeStates.set(instanceId, {
      platform,
      targetTheme: theme,
      attemptedAt,
      skippedReason: 'unsupported_social_platform',
      ownsDebugger: previousState?.ownsDebugger ?? false,
      lastError: null
    });
    return;
  }

  const targetWebContents = getLiveWorkspaceBrowserWebContents(handle);
  if (!targetWebContents) {
    workspaceRuntimePreferredColorSchemeStates.set(instanceId, {
      platform,
      targetTheme: theme,
      attemptedAt,
      skippedReason: 'webcontents_destroyed',
      ownsDebugger: previousState?.ownsDebugger ?? false,
      lastError: null
    });
    return;
  }

  let ownsDebugger = previousState?.ownsDebugger ?? false;
  let debuggerAttachState: WorkspaceRuntimePreferredColorSchemeState['debuggerAttachState'] = ownsDebugger
    ? 'attached'
    : 'already_attached';

  try {
    const debuggerApi = targetWebContents.debugger;

    if (!debuggerApi.isAttached()) {
      debuggerApi.attach('1.3');
      ownsDebugger = true;
      debuggerAttachState = 'attached';
    }

    await debuggerApi.sendCommand('Emulation.setEmulatedMedia', {
      features: [
        {
          name: 'prefers-color-scheme',
          value: theme
        }
      ]
    });

    workspaceRuntimePreferredColorSchemeStates.set(instanceId, {
      platform,
      targetTheme: theme,
      attemptedAt,
      appliedAt: new Date().toISOString(),
      debuggerAttachState,
      ownsDebugger,
      lastError: null
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    workspaceRuntimePreferredColorSchemeStates.set(instanceId, {
      platform,
      targetTheme: theme,
      attemptedAt,
      debuggerAttachState: 'failed',
      ownsDebugger,
      lastError: message
    });
    console.warn('[workspace-browser] apply runtime preferred color scheme failed', {
      instanceId,
      platform,
      theme,
      error: message
    });
  }
}

function clearWorkspaceRuntimePreferredColorSchemeState(handle: WorkspaceBrowserViewHandle) {
  const state = workspaceRuntimePreferredColorSchemeStates.get(handle.binding.instanceId);
  workspaceRuntimePreferredColorSchemeStates.delete(handle.binding.instanceId);

  const targetWebContents = getLiveWorkspaceBrowserWebContents(handle);
  if (!state?.ownsDebugger || !targetWebContents) {
    return;
  }

  try {
    const debuggerApi = targetWebContents.debugger;
    if (debuggerApi.isAttached()) {
      debuggerApi.detach();
    }
  } catch (error) {
    console.warn('[workspace-browser] detach runtime preferred color scheme debugger failed', {
      instanceId: handle.binding.instanceId,
      platform: handle.binding.platform,
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

function normalizeWorkspaceWebLink(url: string | undefined | null): string | null {
  const rawUrl = `${url ?? ''}`.trim();
  if (!rawUrl) {
    return null;
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function redactWorkspaceUrlForLog(url: string | undefined | null) {
  const rawUrl = `${url ?? ''}`.trim();
  if (!rawUrl) {
    return null;
  }

  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname === 'web.whatsapp.com' && parsed.searchParams.has('phone')) {
      parsed.searchParams.set('phone', '[redacted]');
    }
    return parsed.toString();
  } catch {
    return rawUrl.replace(/([?&]phone=)[^&]+/i, '$1[redacted]');
  }
}

function isWorkspaceWhatsAppDirectChatUrl(url: string | undefined | null) {
  const rawUrl = `${url ?? ''}`.trim();
  if (!rawUrl) {
    return false;
  }

  try {
    const parsed = new URL(rawUrl);
    return parsed.hostname === 'web.whatsapp.com' && (parsed.pathname === '/send' || parsed.pathname === '/send/') && parsed.searchParams.has('phone');
  } catch {
    return /https:\/\/web\.whatsapp\.com\/send\/?\?[^\s]*phone=/i.test(rawUrl);
  }
}

function markWorkspacePhoneDirectNavigation(instanceId: string) {
  const expiresAt = Date.now() + WHATSAPP_DIRECT_CHAT_NAVIGATION_TTL_MS;
  workspaceBrowserPhoneDirectNavigationExpiries.set(instanceId, expiresAt);
  setTimeout(() => {
    if (workspaceBrowserPhoneDirectNavigationExpiries.get(instanceId) === expiresAt) {
      workspaceBrowserPhoneDirectNavigationExpiries.delete(instanceId);
    }
  }, WHATSAPP_DIRECT_CHAT_NAVIGATION_TTL_MS + 1_000).unref?.();
}

function isWorkspacePhoneDirectNavigationActive(input: WorkspaceBrowserViewHandle | string) {
  const instanceId = typeof input === 'string' ? input : input.binding.instanceId;
  const expiresAt = workspaceBrowserPhoneDirectNavigationExpiries.get(instanceId);
  if (!expiresAt) {
    return false;
  }
  if (expiresAt <= Date.now()) {
    workspaceBrowserPhoneDirectNavigationExpiries.delete(instanceId);
    return false;
  }
  return true;
}

function isSameOriginWorkspaceNavigation(url: string, sourceUrl: string) {
  const normalizedUrl = normalizeWorkspaceWebLink(url);
  const normalizedSourceUrl = normalizeWorkspaceWebLink(sourceUrl);
  if (!normalizedUrl || !normalizedSourceUrl) {
    return false;
  }
  try {
    return new URL(normalizedUrl).origin === new URL(normalizedSourceUrl).origin;
  } catch {
    return false;
  }
}

function isWorkspaceMainFrameNavigationAllowed(url: string, binding: WorkspaceBrowserBinding) {
  const rawUrl = `${url ?? ''}`.trim();
  if (!rawUrl || rawUrl === 'about:blank') {
    return true;
  }
  return isSameOriginWorkspaceNavigation(rawUrl, binding.sourceUrl);
}

function isSuppressedWorkspaceExternalNavigation(url: string, binding: WorkspaceBrowserBinding) {
  if (binding.platform !== 'whatsapp') {
    return false;
  }
  const normalizedUrl = normalizeWorkspaceWebLink(url);
  if (!normalizedUrl) {
    return false;
  }
  try {
    const parsed = new URL(normalizedUrl);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    const nextUrl = parsed.searchParams.get('next') || '';
    return (
      host === 'facebook.com' &&
      parsed.pathname === '/login.php' &&
      /^https:\/\/web\.whatsapp\.com(?:\/|$)/i.test(nextUrl)
    );
  } catch {
    return false;
  }
}

function scheduleWhatsAppWorkspaceReloadAfterCookieRecovery(binding: WorkspaceBrowserBinding) {
  setTimeout(() => {
    const desiredState = latestWorkspaceBrowserDesiredState;
    if (!desiredState || !desiredState.visible || desiredState.instanceId !== binding.instanceId) {
      return;
    }
    const handle = workspaceBrowserViewHandles.get(binding.instanceId);
    if (!handle || handle.view.webContents.isDestroyed()) {
      return;
    }
    handle.navigationPromise = null;
    handle.navigationTargetUrl = null;
    navigateWorkspaceBrowserView(handle, handle.binding);
  }, 260).unref?.();
}

async function recoverSuppressedWhatsAppLoginRedirect(binding: WorkspaceBrowserBinding, redirectUrl: string, reason: string) {
  const now = Date.now();
  const lastAttemptAt = workspaceWhatsAppLoginRedirectRecoveryAttempts.get(binding.instanceId) ?? 0;
  if (now - lastAttemptAt < WHATSAPP_LOGIN_REDIRECT_RECOVERY_COOLDOWN_MS) {
    console.warn('[workspace-browser] whatsapp login redirect recovery skipped', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      reason,
      skippedReason: 'cooldown',
      redirectUrl
    });
    return;
  }

  workspaceWhatsAppLoginRedirectRecoveryAttempts.set(binding.instanceId, now);
  const handle = workspaceBrowserViewHandles.get(binding.instanceId);
  const targetSession =
    handle && !handle.view.webContents.isDestroyed()
      ? handle.view.webContents.session
      : session.fromPartition(binding.partitionKey);

  try {
    await targetSession.cookies.remove('https://web.whatsapp.com', 'wa_web_access_token');
    console.warn('[workspace-browser] whatsapp stale access cookie cleared after login redirect', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      reason,
      redirectUrl
    });
  } catch (error) {
    console.warn('[workspace-browser] whatsapp stale access cookie cleanup failed', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      reason,
      redirectUrl,
      error: error instanceof Error ? error.message : String(error)
    });
  }

  scheduleWhatsAppWorkspaceReloadAfterCookieRecovery(binding);
}

function openWorkspaceExternalLinkPopup(
  url: string,
  binding: WorkspaceBrowserBinding,
  ownerWindow?: BrowserWindow | null,
  options?: {
    detached?: boolean;
    source?: string;
  }
) {
  const normalizedUrl = normalizeWorkspaceWebLink(url);
  if (!normalizedUrl) {
    console.warn('[workspace-browser] blocked non-web external navigation', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      url
    });
    return;
  }

  const parentWindow =
    options?.detached === true
      ? undefined
      : (
          ownerWindow && !ownerWindow.isDestroyed()
            ? ownerWindow
            : primaryWindow && !primaryWindow.isDestroyed()
              ? primaryWindow
              : undefined
        );
  const popupOptions: BrowserWindowConstructorOptions = {
    width: 1080,
    height: 760,
    minWidth: 720,
    minHeight: 520,
    show: false,
    modal: false,
    title: resolveDesktopAppTitle(),
    autoHideMenuBar: true,
    backgroundColor: workspaceRuntimeTheme === 'light' ? '#ffffff' : '#111111',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  };
  if (parentWindow) {
    popupOptions.parent = parentWindow;
  }
  const popup = new BrowserWindow(popupOptions);

  popup.once('ready-to-show', () => {
    if (!popup.isDestroyed()) {
      popup.show();
      popup.focus();
    }
  });
  popup.webContents.setWindowOpenHandler(({ url: nextUrl }) => {
    const nextWebUrl = normalizeWorkspaceWebLink(nextUrl);
    if (nextWebUrl) {
      void popup.webContents.loadURL(nextWebUrl);
    }
    return { action: 'deny' };
  });
  popup.webContents.on('page-title-updated', (event, title) => {
    event.preventDefault();
    popup.setTitle(title ? `${title} - ${resolveDesktopAppTitle()}` : resolveDesktopAppTitle());
  });
  popup.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame || errorCode === -3) {
      return;
    }
    console.warn('[workspace-browser] external popup load failed', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      errorCode,
      errorDescription,
      validatedURL
    });
  });

  void popup.loadURL(normalizedUrl).catch((error) => {
    console.warn('[workspace-browser] external popup loadURL failed', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      url: normalizedUrl,
      error: error instanceof Error ? error.message : String(error)
    });
    if (!popup.isDestroyed()) {
      popup.close();
    }
  });
}

function handleWorkspaceExternalNavigation(url: string, binding: WorkspaceBrowserBinding, reason: string) {
  const normalizedUrl = normalizeWorkspaceWebLink(url);
  if (!normalizedUrl) {
    console.warn('[workspace-browser] blocked workspace navigation', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      reason,
      url
    });
    return;
  }
  if (isSuppressedWorkspaceExternalNavigation(normalizedUrl, binding)) {
    console.warn('[workspace-browser] suppressed workspace external navigation', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      reason,
      url: normalizedUrl
    });
    void recoverSuppressedWhatsAppLoginRedirect(binding, normalizedUrl, reason);
    return;
  }
  console.info('[workspace-browser] opening external link in popup', {
    instanceId: binding.instanceId,
    platform: binding.platform,
    reason,
    url: normalizedUrl
  });
  openWorkspaceExternalLinkPopup(normalizedUrl, binding);
}

let primaryWindow: BrowserWindow | null = null;
let startupWindow: BrowserWindow | null = null;
let mainWindowCreateInFlight: Promise<BrowserWindow> | null = null;
let appStartupInFlight: Promise<void> | null = null;
let appActivateHandlerRegistered = false;
let startupSecurityWarningConfirmation: (() => void) | null = null;
let startupSecurityWarningAutoContinueTimer: NodeJS.Timeout | null = null;
const STARTUP_SECURITY_INITIAL_VISIBLE_MS = 160;
const STARTUP_SECURITY_RUNNING_VISIBLE_MS = 520;
const STARTUP_SECURITY_RESULT_VISIBLE_MS = 260;
const STARTUP_SECURITY_WARNING_AUTO_CONTINUE_MS = 10_000;
let currentStartupStatus: DesktopStartupStatusPayload = {
  phase: 'starting',
  target: 'unknown',
  securityChecks: createStartupSecurityPendingChecks(process.platform),
  securitySummary: null,
  updatedAt: new Date().toISOString()
};
let languagePickerWindowHandle: LanguagePickerWindowHandle | null = null;
let platformPortDialogWindowHandle: PlatformPortDialogWindowHandle | null = null;
let loginProxySettingsWindowHandle: LoginProxySettingsWindowHandle | null = null;
let announcementsPanelWindowHandle: AnnouncementsPanelWindowHandle | null = null;
let announcementDetailWindowHandle: AnnouncementDetailWindowHandle | null = null;
let registerAccountWindowHandle: RegisterAccountWindowHandle | null = null;
let networkLogWindowHandle: NetworkLogWindowHandle | null = null;
let appUpdateWindowHandle: AppUpdateWindowHandle | null = null;
let pluginDiagnosticsWindowHandle: PluginDiagnosticsWindowHandle | null = null;
let supportFeedbackWindowHandle: SupportFeedbackWindowHandle | null = null;
let duplicateFanDetectionWindowHandle: DuplicateFanDetectionWindowHandle | null = null;
let whatsAppDuplicateFanDetailWindowHandle: WhatsAppDuplicateFanDetailWindowHandle | null = null;
let quickPhraseEditWindowHandle: QuickPhraseEditWindowHandle | null = null;
let platformAutoRestorePromptWindowHandle: PlatformAutoRestorePromptWindowHandle | null = null;
let runtimeStartPromise: Promise<void> | null = null;
let isQuitting = false;
let isHandlingPrimaryWindowClose = false;
let installerShutdownListener: InstallerShutdownListener | null = null;
let shutdownCleanupPromise: Promise<void> | null = null;
let isShutdownCleanupComplete = false;
let forceExitTimer: NodeJS.Timeout | null = null;
let defaultSessionHookInstalled = false;
let avatarCacheProtocolRegistered = false;
let conversationArchiveInitialized = false;

const FORCE_EXIT_AFTER_MS = 8000;

function configureDevRemoteDebugging() {
  if (!IS_DESKTOP_DEV_MODE && !IS_DESKTOP_REMOTE_DEBUGGING_EXPLICITLY_ENABLED) {
    return;
  }

  if (!Number.isFinite(DESKTOP_REMOTE_DEBUGGING_PORT) || DESKTOP_REMOTE_DEBUGGING_PORT <= 0) {
    console.warn('[cdp] skipped invalid remote debugging port', {
      port: DESKTOP_REMOTE_DEBUGGING_PORT
    });
    return;
  }

  app.commandLine.appendSwitch('remote-debugging-address', '127.0.0.1');
  app.commandLine.appendSwitch(
    'remote-debugging-port',
    String(DESKTOP_REMOTE_DEBUGGING_PORT)
  );
  console.info('[cdp] remote debugging enabled', {
    address: '127.0.0.1',
    port: DESKTOP_REMOTE_DEBUGGING_PORT,
    mode: IS_DESKTOP_DEV_MODE ? 'development' : 'diagnostic',
    inspectListUrl: `http://127.0.0.1:${DESKTOP_REMOTE_DEBUGGING_PORT}/json/list`
  });
}

function configureManagedBrowserUserAgentFallback() {
  const userAgent = normalizeManagedBrowserUserAgent(null);
  try {
    app.userAgentFallback = userAgent;
    console.info('[managed-browser] user-agent fallback configured', {
      userAgent
    });
  } catch (error) {
    console.warn('[managed-browser] user-agent fallback configuration failed', {
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

function clearWorkspaceBrowserRetryTimers() {
  workspaceBrowserRetryTimers.forEach((timer) => clearTimeout(timer));
  workspaceBrowserRetryTimers = [];
}

function clearWorkspaceBrowserLoadWatch(instanceId: string) {
  const timer = workspaceBrowserLoadWatchTimers.get(instanceId);
  if (!timer) {
    return;
  }

  clearTimeout(timer);
  workspaceBrowserLoadWatchTimers.delete(instanceId);
}

function clearWorkspaceTelegramIdentityProbe(instanceId: string) {
  const timers = workspaceTelegramIdentityProbeTimers.get(instanceId);
  if (!timers) {
    return;
  }

  for (const timer of timers) {
    clearTimeout(timer);
  }
  workspaceTelegramIdentityProbeTimers.delete(instanceId);
}

function clearWorkspaceTelegramConversationProbe(instanceId: string) {
  const timers = workspaceTelegramConversationProbeTimers.get(instanceId);
  if (!timers) {
    return;
  }

  for (const timer of timers) {
    clearTimeout(timer);
  }
  workspaceTelegramConversationProbeTimers.delete(instanceId);
}

async function forceWorkspaceRuntimeProbe(args: {
  platform: string;
  instanceId: string;
}): Promise<DesktopWorkspaceRuntimeProbeResult> {
  const platform = typeof args.platform === 'string' ? args.platform.trim() : '';
  const instanceId = typeof args.instanceId === 'string' ? args.instanceId.trim() : '';
  if (!platform || !instanceId) {
    return {
      status: 'missing-handle',
      platform,
      instanceId
    };
  }

  const handle = workspaceBrowserViewHandles.get(instanceId);
  if (!handle || handle.binding.platform !== platform || handle.view.webContents.isDestroyed()) {
    return {
      status: 'missing-handle',
      platform,
      instanceId
    };
  }

  const actualUrl = handle.view.webContents.getURL();
  if (!actualUrl || actualUrl === 'about:blank') {
    return {
      status: 'unavailable',
      platform,
      instanceId,
      url: actualUrl || null
    };
  }

  if (platform !== 'whatsapp' && platform !== 'telegram') {
    return {
      status: 'unsupported-platform',
      platform,
      instanceId,
      url: actualUrl
    };
  }

  try {
    const result = await handle.view.webContents.executeJavaScript(
      platform === 'whatsapp'
        ? String.raw`(async () => {
            const runtime =
              typeof window.__kt4ForceWhatsAppRuntimeProbe === 'function'
                ? await window.__kt4ForceWhatsAppRuntimeProbe()
                : null;
            const outgoingSend =
              typeof window.__kt4ForceWhatsAppOutgoingSendProbe === 'function'
                ? await window.__kt4ForceWhatsAppOutgoingSendProbe()
                : null;
            return {
              runtime,
              outgoingSend
            };
          })()`
        : String.raw`(async () => {
            const runtime =
              typeof window.__kt4ForceTranslationPreviewProbe === 'function'
                ? await window.__kt4ForceTranslationPreviewProbe()
                : null;
            const outgoingSend =
              typeof window.__kt4ForceOutgoingSendProbe === 'function'
                ? await window.__kt4ForceOutgoingSendProbe()
                : null;
            return {
              runtime,
              outgoingSend
            };
          })()`,
      true
    );
    mergeObservedPlatformRuntimeValidationState(handle, {
      lastManualProbeAt: new Date().toISOString(),
      lastManualProbeStatus: 'ok',
      lastManualProbeRuntimeInstalled: Boolean(
        result && typeof result === 'object' && 'runtime' in (result as Record<string, unknown>) && (result as Record<string, unknown>).runtime
      ),
      lastManualProbeOutgoingSendInstalled: Boolean(
        result &&
          typeof result === 'object' &&
          'outgoingSend' in (result as Record<string, unknown>) &&
          (result as Record<string, unknown>).outgoingSend
      ),
      lastCheckedAt: new Date().toISOString(),
      lastUrl: actualUrl
    });

    return {
      status: 'ok',
      platform,
      instanceId,
      url: actualUrl,
      runtime:
        result && typeof result === 'object' && 'runtime' in (result as Record<string, unknown>)
          ? (result as Record<string, unknown>).runtime
          : undefined,
      outgoingSend:
        result && typeof result === 'object' && 'outgoingSend' in (result as Record<string, unknown>)
          ? (result as Record<string, unknown>).outgoingSend
          : undefined
    };
  } catch (error) {
    mergeObservedPlatformRuntimeValidationState(handle, {
      status: 'probe_failed',
      lastManualProbeAt: new Date().toISOString(),
      lastManualProbeStatus: 'failed',
      lastCheckedAt: new Date().toISOString(),
      lastError: error instanceof Error ? error.message : String(error),
      lastUrl: actualUrl
    });
    return {
      status: 'failed',
      platform,
      instanceId,
      url: actualUrl,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

async function openWorkspaceCustomerPortraitPanel(args: {
  platform?: string;
  instanceId?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const platform = typeof args.platform === 'string' ? args.platform.trim() : '';
  const instanceId = typeof args.instanceId === 'string' ? args.instanceId.trim() : '';
  if (!platform || !instanceId) {
    return { ok: false, error: 'missing_target' };
  }

  if (platform !== 'whatsapp' && platform !== 'telegram') {
    return { ok: false, error: 'unsupported_platform' };
  }

  const handle = workspaceBrowserViewHandles.get(instanceId);
  if (!handle || handle.binding.platform !== platform || handle.view.webContents.isDestroyed()) {
    return { ok: false, error: 'missing_handle' };
  }

  try {
    const opened = await handle.view.webContents.executeJavaScript(
      String.raw`(() => {
        if (typeof window.__kt4OpenCustomerPortraitPanel === 'function') {
          return window.__kt4OpenCustomerPortraitPanel();
        }
        return false;
      })()`,
      true
    );
    return opened === true ? { ok: true } : { ok: false, error: 'customer_portrait_panel_unavailable' };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

async function closeWorkspaceCustomerPortraitPanel(args: {
  platform?: string;
  instanceId?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const platform = typeof args.platform === 'string' ? args.platform.trim() : '';
  const instanceId = typeof args.instanceId === 'string' ? args.instanceId.trim() : '';
  if (!platform || !instanceId) {
    return { ok: false, error: 'missing_target' };
  }

  if (platform !== 'whatsapp' && platform !== 'telegram') {
    return { ok: false, error: 'unsupported_platform' };
  }

  const handle = workspaceBrowserViewHandles.get(instanceId);
  if (!handle || handle.binding.platform !== platform || handle.view.webContents.isDestroyed()) {
    return { ok: false, error: 'missing_handle' };
  }

  try {
    const closed = await handle.view.webContents.executeJavaScript(
      String.raw`(() => {
        if (typeof window.__kt4CloseCustomerPortraitPanel === 'function') {
          return window.__kt4CloseCustomerPortraitPanel();
        }
        return false;
      })()`,
      true
    );
    return closed === true ? { ok: true } : { ok: false, error: 'customer_portrait_panel_unavailable' };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

async function closeWorkspaceContactProfilePanel(args: {
  platform?: string;
  instanceId?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const platform = typeof args.platform === 'string' ? args.platform.trim() : '';
  const instanceId = typeof args.instanceId === 'string' ? args.instanceId.trim() : '';
  if (!platform || !instanceId) {
    return { ok: false, error: 'missing_target' };
  }

  if (platform !== 'whatsapp' && platform !== 'telegram') {
    return { ok: false, error: 'unsupported_platform' };
  }

  const handle = workspaceBrowserViewHandles.get(instanceId);
  if (!handle || handle.binding.platform !== platform || handle.view.webContents.isDestroyed()) {
    return { ok: false, error: 'missing_handle' };
  }

  try {
    const closed = await handle.view.webContents.executeJavaScript(
      String.raw`(() => {
        if (typeof window.__kt4CloseContactProfileInjectedPanel === 'function') {
          return window.__kt4CloseContactProfileInjectedPanel();
        }
        const root = document.getElementById('kt4-contact-profile-panel-root');
        const targets = [document.documentElement, document.body].filter(Boolean);
        targets.forEach((target) => {
          target.classList.remove('kt4-contact-profile-dock-active');
          target.style.removeProperty('--kt4-contact-profile-panel-toolbar-offset');
          target.style.removeProperty('--kt4-contact-profile-panel-width');
          target.style.removeProperty('--kt4-contact-profile-panel-dock-reserve');
        });
        if (root) {
          root.remove();
          return true;
        }
        return false;
      })()`,
      true
    );
    return closed === true ? { ok: true } : { ok: false, error: 'contact_profile_panel_unavailable' };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

async function forceWorkspaceRuntimeReinject(args: {
  platform: string;
  instanceId: string;
}): Promise<DesktopWorkspaceRuntimeReinjectResult> {
  const platform = typeof args.platform === 'string' ? args.platform.trim() : '';
  const instanceId = typeof args.instanceId === 'string' ? args.instanceId.trim() : '';
  if (!platform || !instanceId) {
    return {
      status: 'missing-handle',
      platform,
      instanceId
    };
  }

  const handle = workspaceBrowserViewHandles.get(instanceId);
  if (!handle || handle.binding.platform !== platform || handle.view.webContents.isDestroyed()) {
    return {
      status: 'missing-handle',
      platform,
      instanceId
    };
  }

  const actualUrl = handle.view.webContents.getURL();
  if (!actualUrl || actualUrl === 'about:blank') {
    return {
      status: 'unavailable',
      platform,
      instanceId,
      url: actualUrl || null
    };
  }

  if (platform !== 'whatsapp') {
    return {
      status: 'unsupported-platform',
      platform,
      instanceId,
      url: actualUrl
    };
  }

  if (!handle.runtimeController) {
    mergeObservedPlatformRuntimeValidationState(handle, {
      lastManualReinjectAt: new Date().toISOString(),
      lastManualReinjectStatus: 'unavailable',
      lastError: 'runtime_controller_unavailable',
      lastUrl: actualUrl
    });
    return {
      status: 'unavailable',
      platform,
      instanceId,
      url: actualUrl,
      error: 'runtime_controller_unavailable'
    };
  }

  try {
    resetWorkspaceBrowserRuntimeValidation(handle.binding.instanceId, {
      publishIdle: false
    });
    mergeObservedPlatformRuntimeValidationState(handle, {
      status: 'scheduled',
      retryCount: 0,
      lastScheduledAt: new Date().toISOString(),
      lastManualReinjectAt: new Date().toISOString(),
      lastManualReinjectStatus: 'ok',
      lastError: '',
      lastUrl: actualUrl
    });
    maybeInjectWorkspacePageRuntimeWithOptions(handle, true);
    return {
      status: 'ok',
      platform,
      instanceId,
      url: actualUrl
    };
  } catch (error) {
    mergeObservedPlatformRuntimeValidationState(handle, {
      status: 'injection_failed',
      lastManualReinjectAt: new Date().toISOString(),
      lastManualReinjectStatus: 'failed',
      lastError: error instanceof Error ? error.message : String(error),
      lastUrl: actualUrl
    });
    return {
      status: 'failed',
      platform,
      instanceId,
      url: actualUrl,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

async function probeTelegramWorkspaceIdentity(handle: WorkspaceBrowserViewHandle) {
  if (handle.binding.platform !== 'telegram' || handle.view.webContents.isDestroyed()) {
    return;
  }

  const actualUrl = handle.view.webContents.getURL();
  if (!actualUrl || actualUrl === 'about:blank') {
    return;
  }

  let result:
    | {
        authState?: string;
        uid?: string;
        username?: string;
        displayName?: string;
        phone?: string;
        avatarUrl?: string;
        sourceSignals?: string[];
      }
    | undefined;

  try {
    result = (await handle.view.webContents.executeJavaScript(
      String.raw`(async () => {
        const readNonEmptyString = (value) => typeof value === 'string' && value.trim() ? value.trim() : undefined;
        const normalizeWhitespace = (value) => typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
        const parseJson = (value) => {
          if (typeof value !== 'string' || !value.trim()) {
            return undefined;
          }
          try {
            return JSON.parse(value);
          } catch (_error) {
            return undefined;
          }
        };
        const buildDisplayName = (input) => {
          if (!input || typeof input !== 'object') {
            return undefined;
          }
          const firstName = readNonEmptyString(input.firstName) || readNonEmptyString(input.first_name) || readNonEmptyString(input.name);
          const lastName = readNonEmptyString(input.lastName) || readNonEmptyString(input.last_name) || readNonEmptyString(input.surname);
          const fullName = normalizeWhitespace([firstName, lastName].filter(Boolean).join(' '));
          if (fullName) {
            return fullName;
          }
          return readNonEmptyString(input.username) || readNonEmptyString(input.user_name) || readNonEmptyString(input.title);
        };
        const pickUsername = (input) => {
          if (!input || typeof input !== 'object') {
            return undefined;
          }
          return readNonEmptyString(input.username) || readNonEmptyString(input.user_name) || readNonEmptyString(input.userName);
        };
        const pickAvatarUrl = (input) => {
          if (!input || typeof input !== 'object') {
            return undefined;
          }
          const isPlaceholderAvatarUrl = (value) =>
            typeof value === 'string' &&
            /https:\/\/web\.telegram\.org\/a\/blank\.[^/?#]+\.(png|webp|jpg|jpeg)$/i.test(value.trim());
          const nextAvatarUrl =
            readNonEmptyString(input.avatarUri) ||
            readNonEmptyString(input.avatarURL) ||
            readNonEmptyString(input.avatarUrl) ||
            readNonEmptyString(input.photoUrl) ||
            readNonEmptyString(input.photo_url) ||
            readNonEmptyString(input.profilePhotoUrl) ||
            readNonEmptyString(input.profile_photo_url) ||
            readNonEmptyString(input.profilePictureUrl) ||
            readNonEmptyString(input.profile_picture_url);
          if (isPlaceholderAvatarUrl(nextAvatarUrl)) {
            return undefined;
          }
          if (nextAvatarUrl) {
            return nextAvatarUrl;
          }
          const nestedCandidates = [
            input.avatar,
            input.photo,
            input.profilePhoto,
            input.profile_photo,
            input.profilePicture,
            input.profile_picture
          ];
          for (const nested of nestedCandidates) {
            if (!nested || typeof nested !== 'object' || nested === input) {
              continue;
            }
            const nestedAvatarUrl = pickAvatarUrl(nested);
            if (nestedAvatarUrl) {
              return nestedAvatarUrl;
            }
          }
          return undefined;
        };
        const openDb = (name) =>
          new Promise((resolve, reject) => {
            if (!window.indexedDB) {
              reject(new Error('indexeddb_unavailable'));
              return;
            }
            const request = window.indexedDB.open(name);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error || new Error('indexeddb_open_failed'));
          });
        const readDbValue = async (dbName, storeName, key) => {
          const db = await openDb(dbName);
          return await new Promise((resolve, reject) => {
            try {
              const tx = db.transaction(storeName, 'readonly');
              const store = tx.objectStore(storeName);
              const request = store.get(key);
              request.onsuccess = () => resolve(request.result);
              request.onerror = () => reject(request.error || new Error('indexeddb_get_failed'));
              tx.oncomplete = () => db.close();
              tx.onerror = () => db.close();
            } catch (error) {
              db.close();
              reject(error);
            }
          });
        };

        const sourceSignals = [];
        const xtInstance = parseJson(window.localStorage.getItem('xt_instance'));
        let accountNumber =
          xtInstance && typeof xtInstance.accountNumber === 'number'
            ? xtInstance.accountNumber
            : xtInstance && typeof xtInstance.accountNumber === 'string'
              ? Number(xtInstance.accountNumber)
              : undefined;
        if (!Number.isFinite(accountNumber) || accountNumber <= 0) {
          const accountKeys = Object.keys(window.localStorage).filter((key) => /^account\d+$/.test(key));
          if (accountKeys.length) {
            accountNumber = accountKeys
              .map((key) => Number(key.replace('account', '')))
              .filter((value) => Number.isFinite(value) && value > 0)
              .sort((left, right) => left - right)[0];
          }
        }

        const account = accountNumber ? parseJson(window.localStorage.getItem('account' + accountNumber)) : undefined;
        const userAuth = parseJson(window.localStorage.getItem('user_auth'));
        const userId = readNonEmptyString(String((account && account.userId) || (userAuth && userAuth.id) || ''));
        let userRecord;
        if (accountNumber && userId) {
          try {
            userRecord = await readDbValue('tweb-account-' + accountNumber, 'users', userId);
          } catch (_error) {
          }
        }

        if (accountNumber) sourceSignals.push('storage:account-number');
        if (account) sourceSignals.push('storage:account');
        if (userAuth) sourceSignals.push('storage:user-auth');
        if (userRecord) sourceSignals.push('indexeddb:users');

        return {
          authState: account || userAuth || userRecord ? 'logged_in' : undefined,
          uid: userId,
          username: pickUsername(userRecord) || pickUsername(account),
          displayName: buildDisplayName(userRecord) || buildDisplayName(account),
          phone:
            readNonEmptyString(userRecord && (userRecord.phone || userRecord.phone_number)) ||
            readNonEmptyString(account && account.phone),
          avatarUrl: pickAvatarUrl(userRecord) || pickAvatarUrl(account),
          sourceSignals
        };
      })()`,
      true
    )) as typeof result;
  } catch (error) {
    console.warn('[workspace-browser] telegram identity probe failed', {
      instanceId: handle.binding.instanceId,
      error: error instanceof Error ? error.message : String(error)
    });
    return;
  }

  const sourceSignals = Array.isArray(result?.sourceSignals)
    ? result.sourceSignals.filter((value): value is string => typeof value === 'string')
    : undefined;

  if (result?.authState === 'logged_in') {
    mergeObservedPlatformState(handle.binding.platform, {
      accountId: handle.binding.instanceId,
      authState: 'logged_in',
      authObservation: {
        source: 'runtime',
        confidence: 0.96,
        sourceRuleIds: sourceSignals,
        observedAt: new Date().toISOString()
      }
    });
    await persistObservedPlatformAuthState(
      {
        platform: handle.binding.platform,
        accountId: handle.binding.instanceId,
        instanceId: handle.binding.instanceId
      },
      'logged_in'
    );
  }

  if (result?.uid || result?.displayName || result?.avatarUrl || result?.username || result?.phone) {
    const localizedAvatarUrl = await resolvePlatformIdentityAvatarUrl(handle.binding.platform, result.avatarUrl);
    mergeObservedPlatformState(handle.binding.platform, {
      accountId: handle.binding.instanceId,
      identity: {
        accountId: handle.binding.instanceId,
        uid: result.uid,
        displayName: result.displayName || result.username,
        avatarUrl: localizedAvatarUrl,
        fetchedAt: new Date().toISOString(),
        username: result.username,
        phone: result.phone
      },
      identityObservation: {
        source: 'runtime',
        confidence: 0.96,
        sourceRuleIds: sourceSignals,
        observedAt: new Date().toISOString()
      }
    });
    await persistObservedPlatformIdentity(
      {
        platform: handle.binding.platform,
        accountId: handle.binding.instanceId,
        instanceId: handle.binding.instanceId
      },
      {
        uid: result.uid,
        displayName: result.displayName || result.username,
        avatarUrl: localizedAvatarUrl,
        raw: {
          source: 'workspace-identity-probe',
          username: result.username,
          phone: result.phone,
          sourceRuleIds: sourceSignals
        }
      }
    );
  }
}

async function probeTelegramWorkspaceConversation(handle: WorkspaceBrowserViewHandle) {
  if (handle.binding.platform !== 'telegram' || handle.view.webContents.isDestroyed()) {
    return;
  }

  const actualUrl = handle.view.webContents.getURL();
  if (!actualUrl || actualUrl === 'about:blank') {
    return;
  }

  let result:
    | {
        title?: string;
        kind?: 'user' | 'group' | 'channel' | 'bot';
        avatarUrl?: string;
        avatarInitials?: string;
        avatarColor?: string;
        sourceSignals?: string[];
      }
    | undefined;

  try {
    result = (await handle.view.webContents.executeJavaScript(
      String.raw`(() => {
        const readText = (value) =>
          typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
        const readColor = (value) => {
          const normalized = readText(value);
          if (!normalized || normalized === 'transparent' || normalized === 'rgba(0, 0, 0, 0)') {
            return '';
          }
          return normalized;
        };

        ${READABLE_AVATAR_INITIALS_BROWSER_RUNTIME_SOURCE}

        const selectors = [
          '.topbar .chat-info .title',
          '.topbar .chat-info h3',
          '.topbar .chat-info [dir="auto"]',
          '.topbar h3',
          '.topbar [class*="title"]',
          '.middle-column-header .chat-info .title',
          '.middle-column-header .chat-info h3',
          '.middle-column-header .chat-info [dir="auto"]',
          '.middle-column-header h3',
          '.middle-column-header [class*="title"]',
          'header .chat-info .title',
          'header .chat-info h3',
          'header .chat-info [dir="auto"]',
          'header [class*="title"]',
          '[class*="topbar"] [class*="chat-info"] [class*="title"]',
          '[class*="topbar"] [class*="chat-info"] [dir="auto"]',
          '[class*="header"] [class*="chat-info"] [class*="title"]',
          '[class*="header"] [class*="chat-info"] [dir="auto"]',
          '[class*="chat-info"] [class*="title"]',
          '[class*="chat-info"] h3',
          '[class*="chat-info"] [dir="auto"]'
        ];

        const sourceSignals = [];
        let title = '';
        let titleNode = null;

        for (const selector of selectors) {
          const node = document.querySelector(selector);
          const nextTitle = readText(node && node.textContent);
          if (nextTitle) {
            title = nextTitle;
            titleNode = node;
            sourceSignals.push('selector:' + selector);
            break;
          }
        }

        if (!title) {
          const activeSelectors = [
            '[aria-selected="true"]',
            '[class*="chatlist"] [class*="active"]',
            '[class*="dialog"] [class*="active"]',
            '[class*="row"] [class*="active"]',
            '[class*="list-item"][class*="active"]',
            '[class*="selected"]'
          ];
          for (const selector of activeSelectors) {
            const activeItem = document.querySelector(selector);
            const nextTitle = readText(activeItem && activeItem.textContent);
            if (nextTitle) {
              title = nextTitle.split('\n')[0] || nextTitle;
              titleNode = activeItem;
              sourceSignals.push('selector:' + selector);
              break;
            }
          }
        }

        if (!title) {
          const normalizedDocumentTitle = readText(document.title)
            .replace(/^\(\d+\)\s*/, '')
            .replace(/\s*[-|·]\s*Telegram.*$/i, '')
            .replace(/\s+Telegram.*$/i, '')
            .trim();
          if (normalizedDocumentTitle && normalizedDocumentTitle.toLowerCase() !== 'telegram') {
            title = normalizedDocumentTitle;
            sourceSignals.push('document:title');
          }
        }

        if (!title) {
          return { sourceSignals };
        }

        const findAvatarData = (scope, scopeLabel) => {
          if (!scope || typeof scope.querySelector !== 'function') {
            return null;
          }

          const imageSelectors = [
            '.person .avatar img',
            '.chat-info .avatar img',
            '[class*="topbar"] [class*="avatar"] img',
            '[class*="header"] [class*="avatar"] img',
            '[class*="avatar"] img'
          ];
          let avatarUrl = '';
          for (const selector of imageSelectors) {
            const node = scope.querySelector(selector);
            const nextUrl = readText(node && (node.currentSrc || node.getAttribute('src')));
            if (nextUrl) {
              avatarUrl = nextUrl;
              sourceSignals.push('avatar:' + scopeLabel + ':' + selector);
              break;
            }
          }

          const avatarSelectors = [
            '.person .avatar',
            '.chat-info .avatar',
            '[class*="topbar"] [class*="avatar"]',
            '[class*="header"] [class*="avatar"]',
            '[class*="avatar"]'
          ];
          let avatarInitials = '';
          let avatarColor = '';
          for (const selector of avatarSelectors) {
            const node = scope.querySelector(selector);
            if (!node) {
              continue;
            }
            const computed = window.getComputedStyle(node);
            const nextInitials = buildKt4ReadableAvatarLetters(readText(node && node.textContent), 3);
            const nextColor =
              readColor(computed.backgroundColor) ||
              readColor(node.getAttribute('data-color')) ||
              readColor(node.style.backgroundColor);
            if (!avatarInitials && nextInitials) {
              avatarInitials = nextInitials;
            }
            if (!avatarColor && nextColor) {
              avatarColor = nextColor;
            }
            if (avatarInitials || avatarColor) {
              sourceSignals.push('avatar:' + scopeLabel + ':' + selector);
              break;
            }
          }

          if (!avatarUrl && !avatarInitials && !avatarColor) {
            return null;
          }
          return {
            avatarUrl,
            avatarInitials,
            avatarColor
          };
        };

        const avatarScopes = [];
        const headerRoot =
          titleNode && typeof titleNode.closest === 'function'
            ? titleNode.closest('.topbar, .middle-column-header, header, [class*="topbar"], [class*="header"]')
            : null;
        if (headerRoot) {
          avatarScopes.push(['header', headerRoot]);
        }
        const activeItem =
          document.querySelector('[aria-selected="true"]') ||
          document.querySelector('[class*="chatlist"] [class*="active"]') ||
          document.querySelector('[class*="dialog"] [class*="active"]') ||
          document.querySelector('[class*="row"] [class*="active"]') ||
          document.querySelector('[class*="selected"]');
        if (activeItem) {
          avatarScopes.push(['active', activeItem]);
        }
        avatarScopes.push(['document', document]);

        let avatarUrl = '';
        let avatarInitials = '';
        let avatarColor = '';
        for (const [scopeLabel, scope] of avatarScopes) {
          const avatarData = findAvatarData(scope, scopeLabel);
          if (!avatarData) {
            continue;
          }
          avatarUrl = avatarData.avatarUrl || avatarUrl;
          avatarInitials = avatarData.avatarInitials || avatarInitials;
          avatarColor = avatarData.avatarColor || avatarColor;
          if (avatarUrl || (avatarInitials && avatarColor)) {
            break;
          }
        }

        const subtitleNode =
          document.querySelector('.topbar .chat-info [class*="subtitle"]') ||
          document.querySelector('.middle-column-header .chat-info [class*="subtitle"]') ||
          document.querySelector('[class*="topbar"] [class*="chat-info"] [class*="subtitle"]');
        const subtitle = readText(subtitleNode && subtitleNode.textContent);

        let kind = 'user';
        if (/\bmembers?\b/i.test(subtitle)) {
          kind = 'group';
        } else if (/\bsubscribers?\b/i.test(subtitle)) {
          kind = 'channel';
        } else if (/\bbot\b/i.test(subtitle)) {
          kind = 'bot';
        }

        return {
          title,
          kind,
          avatarUrl,
          avatarInitials,
          avatarColor,
          sourceSignals
        };
      })()`,
      true
    )) as typeof result;
  } catch (error) {
    console.warn('[workspace-browser] telegram conversation probe failed', {
      instanceId: handle.binding.instanceId,
      error: error instanceof Error ? error.message : String(error)
    });
    return;
  }

  const title = typeof result?.title === 'string' ? result.title.trim() : '';
  if (!title) {
    return;
  }

  const sourceSignals = Array.isArray(result?.sourceSignals)
    ? result.sourceSignals.filter((value): value is string => typeof value === 'string')
    : undefined;
  const previousConversation = pluginObservedPlatformStates.get(
    buildObservedPlatformStateKey(handle.binding.platform, handle.binding.instanceId)
  )?.currentConversation;
  const previousConversationId = previousConversation?.conversationId?.trim() ?? '';
  const previousPeerId = previousConversation?.peerId?.trim() ?? '';
  const reliablePreviousConversationId = /^-?\d+(?::[-\w]+)?$/.test(previousConversationId)
    ? previousConversationId
    : '';
  const reliablePreviousPeerId = /^-?\d+$/.test(previousPeerId) ? previousPeerId : '';

  mergeObservedPlatformState(handle.binding.platform, {
    accountId: handle.binding.instanceId,
    authState: 'logged_in',
    currentConversation: {
      conversationId: reliablePreviousConversationId,
      peerId: reliablePreviousPeerId,
      title,
      avatarUrl: typeof result?.avatarUrl === 'string' ? result.avatarUrl.trim() || undefined : undefined,
      avatarInitials:
        typeof result?.avatarInitials === 'string' ? result.avatarInitials.trim() || undefined : undefined,
      avatarColor: typeof result?.avatarColor === 'string' ? result.avatarColor.trim() || undefined : undefined,
      kind:
        result?.kind === 'group' || result?.kind === 'channel' || result?.kind === 'bot'
          ? result.kind
          : 'user'
    },
    conversationObservation: {
      source: 'dom',
      confidence: 0.9,
      sourceSignals,
      observedAt: new Date().toISOString()
    }
  });
}

type ContactProfileRefreshReason =
  | 'translation-preview-language'
  | 'translation-preview-auto-create'
  | 'contact-profile-panel-save';

interface ContactProfileRefreshConversation {
  conversationId: string;
  peerId: string;
  title: string;
  kind: 'user' | 'group' | 'channel' | 'bot' | 'community' | 'broadcast';
  avatarUrl?: string;
  avatarInitials?: string;
  avatarColor?: string;
}

interface ContactProfileRefreshRequest {
  platform: RuntimePlatform;
  instanceId: string;
  contactId?: string | null;
  reason: ContactProfileRefreshReason;
  conversation?: ContactProfileRefreshConversation | null;
}

function normalizeContactProfileRefreshText(value: unknown) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

function normalizeContactProfileRefreshKind(value: unknown): ContactProfileRefreshConversation['kind'] {
  const normalized = normalizeContactProfileRefreshText(value);
  return normalized === 'group' ||
    normalized === 'channel' ||
    normalized === 'bot' ||
    normalized === 'community' ||
    normalized === 'broadcast'
    ? normalized
    : 'user';
}

function buildTranslationPreviewContactProfileRefreshConversation(
  request: ConversationTranslationPreviewContextRequestV1,
  context?: ConversationTranslationPreviewContextV1 | null
): ContactProfileRefreshConversation {
  const conversation = buildTranslationPreviewRuntimeContactProfileConversation(request, context);
  return {
    conversationId: conversation.conversationId,
    peerId: conversation.peerId || conversation.conversationId,
    title: conversation.title || conversation.conversationId,
    kind: normalizeContactProfileRefreshKind(conversation.kind),
    avatarUrl: conversation.avatarUrl,
    avatarInitials: conversation.avatarInitials,
    avatarColor: conversation.avatarColor
  };
}

function buildTranslationPreviewRuntimeContactProfileConversation(
  request: ConversationTranslationPreviewContextRequestV1,
  context?: ConversationTranslationPreviewContextV1 | null
): RuntimeContactProfilePanelLoadRequestV1['conversation'] {
  const peerId = normalizeContactProfileRefreshText(request.peerId) || normalizeContactProfileRefreshText(context?.peerId);
  const title = normalizeContactProfileRefreshText(request.title) || normalizeContactProfileRefreshText(context?.title) || peerId;
  const conversationId =
    normalizeContactProfileRefreshText(request.conversationId) ||
    normalizeContactProfileRefreshText(context?.conversationId) ||
    peerId ||
    title;
  return normalizeRuntimeContactProfilePanelConversation({
    conversationId,
    peerId: peerId || conversationId,
    title: title || conversationId,
    kind: normalizeContactProfileRefreshKind(request.kind),
    avatarUrl: normalizeContactProfileRefreshText(request.avatarUrl) || undefined,
    avatarInitials: normalizeContactProfileRefreshText(request.avatarInitials) || undefined,
    avatarColor: normalizeContactProfileRefreshText(request.avatarColor) || undefined,
    firstVisibleMessageDate: normalizeContactProfileRefreshText(request.firstVisibleMessageDate) || undefined
  });
}

function emitContactProfileRefreshRequest(request: ContactProfileRefreshRequest) {
  if (!primaryWindow || primaryWindow.isDestroyed()) {
    return;
  }
  sendDesktopChannel(primaryWindow.webContents, 'kt4-desktop:contact-profile-refresh-requested', request);
}

async function refreshWorkspaceConversationDecorations(
  platform?: string | null,
  instanceId?: string | null
) {
  const normalizedPlatform = typeof platform === 'string' && platform.trim() ? platform.trim().toLowerCase() : null;
  const normalizedInstanceId = typeof instanceId === 'string' && instanceId.trim() ? instanceId.trim() : null;
  const handles = Array.from(workspaceBrowserViewHandles.values()).filter((handle) => {
    if (handle.view.webContents.isDestroyed()) {
      return false;
    }
    if (normalizedPlatform && handle.binding.platform !== normalizedPlatform) {
      return false;
    }
    if (normalizedInstanceId && handle.binding.instanceId !== normalizedInstanceId) {
      return false;
    }
    const currentUrl = handle.view.webContents.getURL();
    return Boolean(currentUrl && currentUrl !== 'about:blank');
  });

  await Promise.all(
    handles.map(async (handle) => {
      try {
        await handle.view.webContents.executeJavaScript(
          String.raw`(() => {
            if (typeof window.__kt4ForceConversationListDecorationRefresh === 'function') {
              window.__kt4ForceConversationListDecorationRefresh();
            }
            if (typeof window.__kt4ResetTranslationPreviewContext === 'function') {
              window.__kt4ResetTranslationPreviewContext();
            }
            if (typeof window.__kt4RefreshContactProfileInjectedPanel === 'function') {
              void window.__kt4RefreshContactProfileInjectedPanel();
            }
          })()`,
          true
        );
      } catch (error) {
        console.warn('[workspace-browser] refresh telegram conversation decorations failed', {
          instanceId: handle.binding.instanceId,
          error: error instanceof Error ? error.message : String(error)
        });
      }
    })
  );
}


function normalizeContactProfileSummaryVisibilityKey(rawKey: string) {
  const normalizedKey = rawKey.trim();
  if (!normalizedKey) {
    return '';
  }
  if (normalizedKey.startsWith('profile:') || normalizedKey.startsWith('tag:')) {
    return normalizedKey;
  }
  return `profile:${normalizedKey}`;
}

function normalizeContactProfileSummaryVisibilityOverrides(value?: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }
  const normalized: Record<string, boolean> = {};
  for (const [key, visible] of Object.entries(value as Record<string, unknown>)) {
    const summaryKey = normalizeContactProfileSummaryVisibilityKey(`${key}`);
    if (!summaryKey) {
      continue;
    }
    normalized[summaryKey] = visible !== false;
  }
  return normalized;
}

function resolveContactProfileSummaryVisibilityOverrides() {
  return normalizeContactProfileSummaryVisibilityOverrides(
    localPersistenceRuntime.snapshot().workspacePreference?.contactProfileSummaryVisibilityOverrides
  );
}

async function syncContactProfileSummaryVisibilityPreferenceFromServer(source: string) {
  if (authRuntime.snapshot().status !== 'authenticated') {
    return;
  }
  try {
    const preference = await contactProfileRuntime.getSummaryVisibilityPreference();
    await localPersistenceRuntime.setWorkspacePreference({
      userId: authRuntime.snapshot().userId,
      contactProfileSummaryVisibilityOverrides: normalizeContactProfileSummaryVisibilityOverrides(
        preference.summaryVisibilityOverrides
      )
    });
  } catch (error) {
    console.warn('[contact-profile-preference] server summary visibility sync failed', {
      source,
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

async function patchRuntimeConversationLanguageDecoration(
  platform: RuntimePlatform,
  instanceId: string | null | undefined,
  payload: {
    conversationId?: string | null;
    matchedContactId?: string | null;
    languageText?: string | null;
  }
) {
  const normalizedInstanceId = typeof instanceId === 'string' && instanceId.trim() ? instanceId.trim() : null;
  const conversationId =
    typeof payload.conversationId === 'string' && payload.conversationId.trim() ? payload.conversationId.trim() : '';
  const matchedContactId =
    typeof payload.matchedContactId === 'string' && payload.matchedContactId.trim()
      ? payload.matchedContactId.trim()
      : '';
  const languageText =
    typeof payload.languageText === 'string' && payload.languageText.trim() ? payload.languageText.trim() : '';
  if (!languageText || (!conversationId && !matchedContactId)) {
    return;
  }

  const handles = Array.from(workspaceBrowserViewHandles.values()).filter((handle) => {
    if (handle.binding.platform !== platform || handle.view.webContents.isDestroyed()) {
      return false;
    }
    if (normalizedInstanceId && handle.binding.instanceId !== normalizedInstanceId) {
      return false;
    }
    const currentUrl = handle.view.webContents.getURL();
    return Boolean(currentUrl && currentUrl !== 'about:blank');
  });

  const serializedPayload = JSON.stringify({
    conversationId,
    matchedContactId,
    languageText
  });

  await Promise.all(
    handles.map(async (handle) => {
      try {
        await handle.view.webContents.executeJavaScript(
          `(() => {
            const payload = ${serializedPayload};
            if (typeof window.__kt4PatchConversationDecorationLanguage === 'function') {
              window.__kt4PatchConversationDecorationLanguage(payload);
            }
          })()`,
          true
        );
      } catch (error) {
        console.warn('[workspace-browser] patch conversation language decoration failed', {
          platform,
          instanceId: handle.binding.instanceId,
          error: error instanceof Error ? error.message : String(error)
        });
      }
    })
  );
}

function scheduleWorkspaceTelegramIdentityProbe(
  handle: WorkspaceBrowserViewHandle,
  delays = [180, 720, 1800, 3600]
) {
  if (handle.binding.platform !== 'telegram') {
    return;
  }

  clearWorkspaceTelegramIdentityProbe(handle.binding.instanceId);
  const timers = delays.map((delay) =>
    setTimeout(() => {
      const currentHandle = workspaceBrowserViewHandles.get(handle.binding.instanceId);
      if (!currentHandle || currentHandle.view !== handle.view || currentHandle.view.webContents.isDestroyed()) {
        return;
      }
      void probeTelegramWorkspaceIdentity(currentHandle);
    }, delay)
  );
  workspaceTelegramIdentityProbeTimers.set(handle.binding.instanceId, timers);
}

function scheduleWorkspaceTelegramConversationProbe(
  handle: WorkspaceBrowserViewHandle,
  delays = [220, 760, 1800, 3600]
) {
  if (handle.binding.platform !== 'telegram') {
    return;
  }

  clearWorkspaceTelegramConversationProbe(handle.binding.instanceId);
  const runProbe = () => {
    const currentHandle = workspaceBrowserViewHandles.get(handle.binding.instanceId);
    if (
      !currentHandle ||
      currentHandle.view !== handle.view ||
      currentHandle.view.webContents.isDestroyed() ||
      activeWorkspaceBrowserInstanceId !== handle.binding.instanceId ||
      !isWorkspaceBrowserViewActuallyAttached(currentHandle)
    ) {
      return;
    }
    void probeTelegramWorkspaceConversation(currentHandle);
  };

  const boundedDelays = [
    ...delays,
    10_000,
    30_000,
    60_000
  ];
  const timers: NodeJS.Timeout[] = boundedDelays.map((delay) =>
    setTimeout(() => {
      runProbe();
    }, delay)
  );
  workspaceTelegramConversationProbeTimers.set(handle.binding.instanceId, timers);
}

function clearWorkspaceBrowserRuntimeValidationTimers(instanceId: string) {
  const timers = workspaceBrowserRuntimeValidationTimers.get(instanceId);
  if (!timers?.length) {
    workspaceBrowserRuntimeValidationTimers.delete(instanceId);
    return;
  }

  timers.forEach((timer) => clearTimeout(timer));
  workspaceBrowserRuntimeValidationTimers.delete(instanceId);
}

function resetWorkspaceBrowserRuntimeValidation(
  instanceId: string,
  options: {
    publishIdle?: boolean;
  } = {}
) {
  clearWorkspaceBrowserRuntimeValidationTimers(instanceId);
  workspaceBrowserRuntimeValidationRetryCounts.delete(instanceId);
  if (options.publishIdle === false) {
    return;
  }

  const handle = workspaceBrowserViewHandles.get(instanceId);
  if (!handle) {
    return;
  }

  mergeObservedPlatformRuntimeValidationState(handle, {
    status: 'idle',
    retryCount: 0,
    lastCheckedAt: new Date().toISOString(),
    lastError: ''
  });
}

function buildWorkspacePageRuntimeValidationScript(platform: string) {
  if (platform === 'telegram') {
    return `
      (() => {
        return Boolean(
          window.__kt4TelegramTransportTapInstalled ||
          window.__kt4TelegramLiveDomProbeInstalled ||
          window.__kt4TelegramPageRuntimeInstalled ||
          window.__kt4TelegramArtifactRuntimeInstalled
        );
      })();
    `;
  }

  if (platform === 'whatsapp') {
    return `
      (() => {
        return Boolean(
          window.__kt4WhatsAppPageRuntimeInstalled ||
          window.__kt4WhatsAppArtifactRuntimeInstalled
        );
      })();
    `;
  }

  return null;
}

function scheduleWorkspacePageRuntimeValidation(
  handle: WorkspaceBrowserViewHandle,
  delays = [120, 480, 1200]
) {
  const validationScript = buildWorkspacePageRuntimeValidationScript(handle.binding.platform);
  if (!validationScript) {
    return;
  }

  clearWorkspaceBrowserRuntimeValidationTimers(handle.binding.instanceId);
  mergeObservedPlatformRuntimeValidationState(handle, {
    status: 'scheduled',
    retryCount: workspaceBrowserRuntimeValidationRetryCounts.get(handle.binding.instanceId) ?? 0,
    lastScheduledAt: new Date().toISOString(),
    lastError: ''
  });

  const timers = delays.map((delay) =>
    setTimeout(() => {
      const currentHandle = workspaceBrowserViewHandles.get(handle.binding.instanceId);
      if (!currentHandle || currentHandle.view.webContents.isDestroyed()) {
        resetWorkspaceBrowserRuntimeValidation(handle.binding.instanceId);
        return;
      }

      const actualUrl = currentHandle.view.webContents.getURL();
      if (
        !actualUrl ||
        actualUrl === 'about:blank' ||
        actualUrl.startsWith('data:text/html,')
      ) {
        return;
      }

      void currentHandle.view.webContents
        .executeJavaScript(validationScript, true)
        .then((installed) => {
          const checkedAt = new Date().toISOString();
          if (installed) {
            resetWorkspaceBrowserRuntimeValidation(currentHandle.binding.instanceId, {
              publishIdle: false
            });
            mergeObservedPlatformRuntimeValidationState(currentHandle, {
              status: 'installed',
              retryCount: 0,
              lastCheckedAt: checkedAt,
              lastInstalledAt: checkedAt,
              lastUrl: actualUrl,
              lastError: ''
            });
            return;
          }

          const retryCount =
            workspaceBrowserRuntimeValidationRetryCounts.get(currentHandle.binding.instanceId) ?? 0;
          if (retryCount >= 2) {
            mergeObservedPlatformRuntimeValidationState(currentHandle, {
              status: 'exhausted',
              retryCount,
              lastCheckedAt: checkedAt,
              lastError: 'validation_exhausted',
              lastUrl: actualUrl
            });
            console.warn('[workspace-runtime] validation exhausted', {
              instanceId: currentHandle.binding.instanceId,
              platform: currentHandle.binding.platform,
              url: actualUrl,
              retries: retryCount
            });
            return;
          }

          workspaceBrowserRuntimeValidationRetryCounts.set(
            currentHandle.binding.instanceId,
            retryCount + 1
          );
          clearWorkspaceBrowserRuntimeValidationTimers(currentHandle.binding.instanceId);
          resetWorkspaceRuntimeInjectedState(currentHandle);
          mergeObservedPlatformRuntimeValidationState(currentHandle, {
            status: 'retrying',
            retryCount: retryCount + 1,
            lastCheckedAt: checkedAt,
            lastRetryAt: checkedAt,
            lastUrl: actualUrl,
            lastError: ''
          });
          console.warn('[workspace-runtime] validation retry', {
            instanceId: currentHandle.binding.instanceId,
            platform: currentHandle.binding.platform,
            url: actualUrl,
            retry: retryCount + 1
          });
          maybeInjectWorkspacePageRuntimeWithOptions(currentHandle, true);
        })
        .catch((error) => {
          mergeObservedPlatformRuntimeValidationState(currentHandle, {
            status: 'probe_failed',
            retryCount: workspaceBrowserRuntimeValidationRetryCounts.get(currentHandle.binding.instanceId) ?? 0,
            lastCheckedAt: new Date().toISOString(),
            lastError: error instanceof Error ? error.message : String(error),
            lastUrl: actualUrl
          });
          console.warn('[workspace-runtime] validation probe failed', {
            instanceId: currentHandle.binding.instanceId,
            platform: currentHandle.binding.platform,
            url: actualUrl,
            error: error instanceof Error ? error.message : String(error)
          });
        });
    }, delay)
  );

  workspaceBrowserRuntimeValidationTimers.set(handle.binding.instanceId, timers);
}

function isWorkspaceBrowserViewActuallyAttached(handle: WorkspaceBrowserViewHandle) {
  if (!primaryWindow || primaryWindow.isDestroyed()) {
    return false;
  }

  return primaryWindow.getBrowserViews().includes(handle.view);
}

function areWorkspaceBrowserBoundsEqual(
  left: WorkspaceBrowserBounds | null | undefined,
  right: WorkspaceBrowserBounds | null | undefined
) {
  return Boolean(
    left &&
    right &&
    left.x === right.x &&
    left.y === right.y &&
    left.width === right.width &&
    left.height === right.height
  );
}

function listWorkspaceBrowserViewHandles() {
  return Array.from(new Set([
    ...workspaceBrowserViewHandles.values(),
    ...workspaceBrowserViewAllHandles
  ]));
}

function buildWorkspaceBrowserEnsureKey(binding: WorkspaceBrowserBinding) {
  return [
    binding.userId,
    binding.platform,
    binding.instanceId
  ].join(':');
}

function canReuseWorkspaceBrowserViewHandle(
  handle: WorkspaceBrowserViewHandle | null | undefined,
  binding: WorkspaceBrowserBinding
) {
  return Boolean(
    handle &&
    !handle.view.webContents.isDestroyed() &&
    handle.binding.partitionKey === binding.partitionKey &&
    handle.binding.userAgent === binding.userAgent &&
    handle.binding.proxyBindingSignature === binding.proxyBindingSignature &&
    Boolean(handle.binding.runtimeBinding) === Boolean(binding.runtimeBinding)
  );
}

function shouldRebuildWorkspaceBrowserForBindingChange(
  previousBinding: WorkspaceBrowserBinding | null | undefined,
  nextBinding: WorkspaceBrowserBinding | null | undefined
) {
  if (!previousBinding || !nextBinding) {
    return Boolean(previousBinding || nextBinding);
  }
  return (
    previousBinding.partitionKey !== nextBinding.partitionKey ||
    previousBinding.sourceUrl !== nextBinding.sourceUrl ||
    previousBinding.userAgent !== nextBinding.userAgent ||
    previousBinding.proxyBindingSignature !== nextBinding.proxyBindingSignature ||
    Boolean(previousBinding.runtimeBinding) !== Boolean(nextBinding.runtimeBinding) ||
    previousBinding.runtimeSelectionSignature !== nextBinding.runtimeSelectionSignature
  );
}

async function maybeRebuildWorkspaceBrowserForPlatformInstanceUpdate(args: {
  instanceId: string;
  previousBinding?: WorkspaceBrowserBinding | null;
  nextBinding?: WorkspaceBrowserBinding | null;
  source: string;
}) {
  if (!shouldRebuildWorkspaceBrowserForBindingChange(args.previousBinding, args.nextBinding)) {
    return false;
  }

  const activeHandle = Array.from(runtimeWindowHandles.values()).find(
    (handle) => handle.binding.instanceId === args.instanceId
  );
  if (activeHandle) {
    await closeRuntimeWindow(activeHandle.binding.platform);
  }
  const workspaceHandle = workspaceBrowserViewHandles.get(args.instanceId);
  if (workspaceHandle) {
    destroyWorkspaceBrowserView(workspaceHandle, 'platform_instance_update_requires_rebuild', {
      source: args.source,
      instanceId: args.instanceId
    });
  }
  return true;
}

function applyWorkspaceBrowserBindingToHandle(
  handle: WorkspaceBrowserViewHandle,
  binding: WorkspaceBrowserBinding
) {
  handle.binding = binding;
  syncWorkspaceRuntimeController(handle);
  applyManagedBrowserUserAgentToWebContents(handle.view.webContents, binding.userAgent);
  ensureWorkspaceManagedBrowserRequestHeaderHook(handle.view.webContents.session, binding);
  handle.lastActivatedAt = Date.now();
  void applyWorkspaceRuntimeThemeToHandle(handle);
}

function resolveWorkspaceBrowserAvailableMemoryMb() {
  return Math.round(os.freemem() / 1024 / 1024);
}

function buildDeviceRuntimeSummary(): DeviceRuntimeSummary {
  const handles = listWorkspaceBrowserViewHandles();
  const activeHandle = activeWorkspaceBrowserInstanceId
    ? workspaceBrowserViewHandles.get(activeWorkspaceBrowserInstanceId)
    : undefined;
  type RuntimePlatformCounter = {
    platform: string;
    instance_count: number;
    logged_in_count: number;
    active_account_id: string;
  };
  const platformStats = handles.reduce(
    (result, handle) => {
      const platform = handle.binding.platform || 'unknown';
      const current = result.get(platform) ?? {
        platform,
        instance_count: 0,
        logged_in_count: 0,
        active_account_id: ''
      };
      current.instance_count += 1;
      if (handle.runtimeController) {
        current.logged_in_count += 1;
      }
      if (activeHandle?.binding.instanceId === handle.binding.instanceId) {
        current.active_account_id = handle.binding.instanceId;
      }
      result.set(platform, current);
      return result;
    },
    new Map<string, RuntimePlatformCounter>()
  );
  const resolutionSnapshot = pluginResolutionRuntime.snapshot();
  return {
    open_instance_count: handles.length,
    keep_alive_instance_count: handles.length,
    keep_alive_limit: getWorkspaceBrowserKeepaliveLimit(),
    runtime_window_count: runtimeWindowHandles.size,
    logged_in_social_count: handles.filter((handle) => Boolean(handle.runtimeController)).length,
    active_platform: activeHandle?.binding.platform,
    active_account_id: activeHandle?.binding.instanceId,
    active_instance_id: activeHandle?.binding.instanceId,
    plugin_issue_count: pluginExecutionSnapshot.issueCount,
    plugin_loaded_count: pluginExecutionSnapshot.planCount,
    plugin_effective_count: resolutionSnapshot.effective.plugins.length,
    platform_instances: Array.from(platformStats.values()),
    collected_at: new Date().toISOString()
  };
}

function buildWorkspaceBrowserLifecycleSnapshot(
  handle: WorkspaceBrowserViewHandle,
  reason: WorkspaceBrowserLifecycleReason,
  details: WorkspaceBrowserLifecycleDetails = {}
) {
  const webContentsDestroyed = handle.view.webContents.isDestroyed();
  return {
    instanceId: handle.binding.instanceId,
    platform: handle.binding.platform,
    reason,
    generation: handle.generation,
    poolSize: workspaceBrowserViewHandles.size,
    keepaliveLimit: getWorkspaceBrowserKeepaliveLimit(),
    attached: handle.attached,
    actuallyAttached: isWorkspaceBrowserViewActuallyAttached(handle),
    actualUrl: webContentsDestroyed ? null : redactWorkspaceUrlForLog(handle.view.webContents.getURL()),
    lastActivatedAt: handle.lastActivatedAt,
    activeWorkspaceBrowserInstanceId,
    availableMemoryMb: resolveWorkspaceBrowserAvailableMemoryMb(),
    webContentsDestroyed,
    ...details
  };
}

function logWorkspaceBrowserLifecycle(
  level: 'info' | 'warn' | 'error',
  event: string,
  handle: WorkspaceBrowserViewHandle,
  reason: WorkspaceBrowserLifecycleReason,
  details: WorkspaceBrowserLifecycleDetails = {}
) {
  console[level](`[workspace-browser] lifecycle:${event}`, buildWorkspaceBrowserLifecycleSnapshot(handle, reason, details));
}

function createWorkspaceBrowserGeneration() {
  workspaceBrowserGenerationCounter += 1;
  return workspaceBrowserGenerationCounter;
}

function createWorkspaceBrowserRecoveryState(generation: number): WorkspaceBrowserRecoveryState {
  return {
    generation,
    inFlight: false,
    platformErrorStableCount: 0,
    brokenLoginStableCount: 0,
    takeoverStableCount: 0,
    timers: []
  };
}

function clearWorkspaceBrowserRecoveryTimers(
  instanceId: string,
  purpose?: WorkspaceBrowserRecoveryTimerPurpose
) {
  const state = workspaceBrowserRecoveryStates.get(instanceId);
  if (!state) {
    return;
  }

  const remaining: WorkspaceBrowserRecoveryTimerRecord[] = [];
  for (const record of state.timers) {
    if (!purpose || record.purpose === purpose) {
      clearTimeout(record.timer);
    } else {
      remaining.push(record);
    }
  }
  state.timers = remaining;
}

function clearWorkspaceBrowserRecoveryState(instanceId: string) {
  clearWorkspaceBrowserRecoveryTimers(instanceId);
  workspaceBrowserRecoveryStates.delete(instanceId);
}

function getWorkspaceBrowserRecoveryState(handle: WorkspaceBrowserViewHandle) {
  const existing = workspaceBrowserRecoveryStates.get(handle.binding.instanceId);
  if (existing && existing.generation === handle.generation) {
    return existing;
  }

  if (existing) {
    clearWorkspaceBrowserRecoveryTimers(handle.binding.instanceId);
  }
  const next = createWorkspaceBrowserRecoveryState(handle.generation);
  workspaceBrowserRecoveryStates.set(handle.binding.instanceId, next);
  return next;
}

function resetWorkspaceBrowserRecoveryStableCounts(state: WorkspaceBrowserRecoveryState) {
  state.platformErrorStableCount = 0;
  state.brokenLoginStableCount = 0;
  state.takeoverStableCount = 0;
}

function removeWorkspaceBrowserRecoveryTimer(
  state: WorkspaceBrowserRecoveryState,
  timer: NodeJS.Timeout
) {
  state.timers = state.timers.filter((record) => record.timer !== timer);
}

function logWorkspaceBrowserRecovery(
  level: 'info' | 'warn' | 'error',
  event: string,
  handle: WorkspaceBrowserViewHandle,
  details: WorkspaceBrowserLifecycleDetails = {}
) {
  const state = workspaceBrowserRecoveryStates.get(handle.binding.instanceId);
  console[level](`[workspace-browser] recovery:${event}`, {
    instanceId: handle.binding.instanceId,
    platform: handle.binding.platform,
    generation: handle.generation,
    timerCount: state?.timers.length ?? 0,
    inFlight: state?.inFlight ?? false,
    ...details
  });
}

function hasWorkspaceBrowserBlockingInput(snapshot?: WorkspaceBrowserRecoveryInputSnapshot | null) {
  if (!snapshot || !snapshot.draftStateReadable) {
    return false;
  }
  return snapshot.draftLength > 0 || snapshot.nativeDraftLength > 0 || snapshot.composing;
}

function buildWorkspaceBrowserRecoveryBlockedReason(snapshot: WorkspaceBrowserRecoveryInputSnapshot) {
  if (snapshot.composing) {
    return 'composition_in_progress';
  }
  if (snapshot.draftLength > 0) {
    return 'managed_composer_draft';
  }
  if (snapshot.nativeDraftLength > 0) {
    return 'native_composer_draft';
  }
  return 'none';
}

function scheduleWorkspaceBrowserRecoveryTimers(
  handle: WorkspaceBrowserViewHandle,
  purpose: WorkspaceBrowserRecoveryTimerPurpose,
  delays: number[],
  run: (currentHandle: WorkspaceBrowserViewHandle, scheduledDelayMs: number) => void
) {
  const state = getWorkspaceBrowserRecoveryState(handle);
  clearWorkspaceBrowserRecoveryTimers(handle.binding.instanceId, purpose);
  const generation = handle.generation;
  for (const delay of delays) {
    const timer = setTimeout(() => {
      const currentState = workspaceBrowserRecoveryStates.get(handle.binding.instanceId);
      if (currentState) {
        removeWorkspaceBrowserRecoveryTimer(currentState, timer);
      }

      const currentHandle = workspaceBrowserViewHandles.get(handle.binding.instanceId);
      if (
        !currentHandle ||
        currentHandle.generation !== generation ||
        currentHandle.view.webContents.isDestroyed()
      ) {
        return;
      }
      run(currentHandle, delay);
    }, delay);
    state.timers.push({ purpose, timer });
  }
}

function resolvePreferredDevToolsTarget() {
  const desiredState = latestWorkspaceBrowserDesiredState;
  if (desiredState?.visible && desiredState.instanceId) {
    const workspaceHandle = workspaceBrowserViewHandles.get(desiredState.instanceId);
    if (workspaceHandle && !workspaceHandle.view.webContents.isDestroyed()) {
      return workspaceHandle.view.webContents;
    }
  }

  const focusedContents = webContents.getFocusedWebContents();
  if (focusedContents && !focusedContents.isDestroyed()) {
    return focusedContents;
  }

  if (primaryWindow && !primaryWindow.isDestroyed()) {
    return primaryWindow.webContents;
  }

  return null;
}

function scheduleWorkspaceBrowserViewResyncForInstance(instanceId: string, delays = [0, 180, 620]) {
  const desiredState = latestWorkspaceBrowserDesiredState;
  if (!desiredState || !desiredState.visible || desiredState.instanceId !== instanceId) {
    return;
  }

  delays.forEach((delay) => {
    setTimeout(() => {
      const nextDesiredState = latestWorkspaceBrowserDesiredState;
      if (
        !nextDesiredState ||
        !nextDesiredState.visible ||
        nextDesiredState.instanceId !== instanceId
      ) {
        return;
      }

      void syncWorkspaceBrowserView({
        requestId: nextDesiredState.requestId,
        userId: nextDesiredState.userId,
        visible: nextDesiredState.visible,
        platform: nextDesiredState.platform,
        instanceId: nextDesiredState.instanceId ?? null,
        bounds: nextDesiredState.bounds ?? null
      });
    }, delay);
  });
}

function scheduleWorkspaceBrowserViewRetry(
  args: {
    requestId: number;
    userId: string;
    visible: boolean;
    platform?: string | null;
    instanceId?: string | null;
    bounds?: WorkspaceBrowserBounds | null;
  },
  delays = [180, 620, 1400]
) {
  clearWorkspaceBrowserRetryTimers();
  workspaceBrowserRetryTimers = delays.map((delay) =>
    setTimeout(() => {
      if (!latestWorkspaceBrowserDesiredState) {
        return;
      }
      if (
        latestWorkspaceBrowserDesiredState.requestId !== args.requestId ||
        !latestWorkspaceBrowserDesiredState.visible ||
        latestWorkspaceBrowserDesiredState.instanceId !== args.instanceId
      ) {
        return;
      }
      void syncWorkspaceBrowserView({
        requestId: args.requestId,
        userId: args.userId,
        visible: args.visible,
        platform: args.platform,
        instanceId: args.instanceId ?? null,
        bounds: args.bounds ?? null
      });
    }, delay)
  );
}

function scheduleWorkspaceBrowserHardResync(
  instanceId: string,
  delays = [160, 620, 1400],
  reason: WorkspaceBrowserLifecycleReason = 'hard_resync',
  details: WorkspaceBrowserLifecycleDetails = {}
) {
  const desiredState = latestWorkspaceBrowserDesiredState;
  if (!desiredState || !desiredState.visible || desiredState.instanceId !== instanceId) {
    return;
  }

  const handle = workspaceBrowserViewHandles.get(instanceId);
  if (!handle || handle.view.webContents.isDestroyed()) {
    return;
  }

  if (isWorkspacePhoneDirectNavigationActive(handle)) {
    logWorkspaceBrowserLifecycle('info', 'hard-resync-skipped', handle, reason, {
      skippedReason: 'whatsapp_phone_direct_navigation_active',
      ...details
    });
    return;
  }

  scheduleWorkspaceBrowserRecoveryTimers(handle, 'hard-resync', delays, (currentHandle, delay) => {
    if (isWorkspacePhoneDirectNavigationActive(currentHandle)) {
      logWorkspaceBrowserRecovery('info', 'hard-resync-skipped', currentHandle, {
        reason,
        action: 'observe',
        level: 'L0',
        skippedReason: 'whatsapp_phone_direct_navigation_active',
        scheduledDelayMs: delay,
        ...details
      });
      return;
    }
    const state = getWorkspaceBrowserRecoveryState(currentHandle);
    if (state.inFlight) {
      logWorkspaceBrowserRecovery('info', 'hard-resync-skipped', currentHandle, {
        reason,
        action: 'hard_rebuild',
        level: 'L3',
        skippedReason: 'recovery_in_flight',
        scheduledDelayMs: delay,
        ...details
      });
      return;
    }

    const actualUrl = currentHandle.view.webContents.getURL();
    const allowHardRebuild =
      reason === 'webcontents_crashed' ||
      reason === 'webcontents_unresponsive' ||
      currentHandle.view.webContents.isDestroyed() ||
      !actualUrl ||
      actualUrl === 'about:blank' ||
      actualUrl === 'data:text/html,chromewebdata/' ||
      actualUrl.startsWith('data:text/html,');

    if (!allowHardRebuild) {
      logWorkspaceBrowserRecovery('info', 'hard-resync-deferred', currentHandle, {
        reason,
        action: 'observe',
        level: 'L0',
        actualUrl,
        scheduledDelayMs: delay,
        ...details
      });
      return;
    }

    state.inFlight = true;
    state.lastAction = 'hard_rebuild';
    state.lastReason = String(reason);
    clearWorkspaceBrowserRecoveryTimers(currentHandle.binding.instanceId, 'hard-resync');
    logWorkspaceBrowserRecovery('warn', 'hard-resync-start', currentHandle, {
      reason,
      action: 'hard_rebuild',
      level: 'L3',
      actualUrl,
      scheduledDelayMs: delay,
      ...details
    });

    try {
      const nextDesiredState = latestWorkspaceBrowserDesiredState;
      if (
        !nextDesiredState ||
        !nextDesiredState.visible ||
        nextDesiredState.instanceId !== instanceId
      ) {
        return;
      }

      destroyWorkspaceBrowserView(currentHandle, reason, {
        ...details,
        requestId: nextDesiredState.requestId,
        scheduledDelayMs: delay,
        recoveryLevel: 'L3',
        recoveryAction: 'hard_rebuild'
      });

      void syncWorkspaceBrowserView({
        requestId: nextDesiredState.requestId,
        userId: nextDesiredState.userId,
        visible: nextDesiredState.visible,
        platform: nextDesiredState.platform,
        instanceId: nextDesiredState.instanceId ?? null,
        bounds: nextDesiredState.bounds ?? null
      });
    } finally {
      state.inFlight = false;
    }
  });
}

function scheduleWorkspaceBrowserLoadWatch(handle: WorkspaceBrowserViewHandle, delay = 10000) {
  clearWorkspaceBrowserLoadWatch(handle.binding.instanceId);
  const timer = setTimeout(() => {
    workspaceBrowserLoadWatchTimers.delete(handle.binding.instanceId);
    const desiredState = latestWorkspaceBrowserDesiredState;
    if (
      !desiredState ||
      !desiredState.visible ||
      desiredState.instanceId !== handle.binding.instanceId ||
      !primaryWindow ||
      primaryWindow.isDestroyed()
    ) {
      return;
    }

    const currentHandle = workspaceBrowserViewHandles.get(handle.binding.instanceId);
    if (!currentHandle || currentHandle.view.webContents.isDestroyed()) {
      return;
    }

    if (isWorkspacePhoneDirectNavigationActive(currentHandle)) {
      console.info('[workspace-browser] load watchdog skipped', {
        instanceId: currentHandle.binding.instanceId,
        platform: currentHandle.binding.platform,
        reason: 'whatsapp_phone_direct_navigation_active'
      });
      return;
    }

    const actualUrl = currentHandle.view.webContents.getURL();
    const actuallyAttached = isWorkspaceBrowserViewActuallyAttached(currentHandle);
    if (!actuallyAttached) {
      logWorkspaceBrowserLifecycle('warn', 'load-watchdog-resync', currentHandle, 'load_watchdog_detached_resync', {
        requestId: desiredState.requestId,
        desiredVisible: desiredState.visible,
        desiredInstanceId: desiredState.instanceId ?? null,
        actualUrl,
        actuallyAttached
      });
      scheduleWorkspaceBrowserViewResyncForInstance(currentHandle.binding.instanceId, [0, 180, 620]);
      return;
    }

    const shouldRecover =
      !actualUrl || actualUrl === 'about:blank' || actualUrl === 'data:text/html,chromewebdata/';
    if (!shouldRecover) {
      console.info('[workspace-browser] load watchdog skipped', {
        instanceId: currentHandle.binding.instanceId,
        platform: currentHandle.binding.platform,
        actualUrl,
        actuallyAttached
      });
      return;
    }

    console.warn('[workspace-browser] load watchdog triggered', {
      instanceId: currentHandle.binding.instanceId,
      platform: currentHandle.binding.platform,
      actualUrl,
      actuallyAttached
    });
    clearWorkspaceBrowserNavigationInFlight(currentHandle, 'load_watchdog_recovery');
    scheduleWorkspaceBrowserHardResync(currentHandle.binding.instanceId, [0], 'load_watchdog_recovery', {
      requestId: desiredState.requestId,
      desiredVisible: desiredState.visible,
      desiredInstanceId: desiredState.instanceId ?? null,
      actualUrl,
      actuallyAttached
    });
  }, delay);
  workspaceBrowserLoadWatchTimers.set(handle.binding.instanceId, timer);
}

function clearWorkspaceBrowserNavigationInFlight(handle: WorkspaceBrowserViewHandle, reason: string) {
  if (!handle.navigationPromise && !handle.navigationTargetUrl) {
    return;
  }
  console.info('[workspace-browser] navigation in-flight cleared', {
    instanceId: handle.binding.instanceId,
    platform: handle.binding.platform,
    reason,
    targetUrl: handle.navigationTargetUrl
  });
  handle.navigationPromise = null;
  handle.navigationTargetUrl = null;
}

async function flushRiskMirrorOutbox(reason = 'manual') {
  if (riskMirrorFlushInFlight) {
    return riskMirrorFlushInFlight;
  }

  riskMirrorFlushInFlight = (async () => {
    const items = await conversationArchiveRuntime.claimPendingRiskMirrorEvents({ limit: 25 });
    if (items.length === 0) {
      riskMirrorSnapshot = {
        status: 'success',
        lastBatchSize: 0,
        platformAcceptedCount: 0,
        platformRejectedCount: 0,
        privateAcceptedCount: 0,
        privateRejectedCount: 0
      };
      return;
    }

    let platformAcceptedCount = 0;
    let platformRejectedCount = 0;
    let privateAcceptedCount = 0;
    let privateRejectedCount = 0;
    let recoveredCount = 0;
    let recoverableCount = 0;
    let lastError: string | undefined;

    for (const item of items) {
      try {
        const confirmation = await dispatchRiskMirrorOutboxItem(item, `risk-mirror-${reason}-${item.syncId}`);
        await conversationArchiveRuntime.markRiskMirrorEventSynced({
          syncId: item.syncId,
          confirmationId: confirmation.confirmationId,
          confirmedAt: confirmation.confirmedAt
        });
        if (item.targetType === 'platform') {
          platformAcceptedCount += 1;
        } else {
          privateAcceptedCount += 1;
        }
        if (item.attemptCount > 1) {
          recoveredCount += 1;
        }
      } catch (error) {
        if (item.targetType === 'platform') {
          platformRejectedCount += 1;
        } else {
          privateRejectedCount += 1;
        }
        const retryable = error instanceof RiskMirrorSyncError ? error.retryable : true;
        if (retryable) {
          recoverableCount += 1;
        }
        lastError = error instanceof Error ? error.message : 'risk_mirror_failed';
        await conversationArchiveRuntime.markRiskMirrorEventFailed({
          syncId: item.syncId,
          error: lastError,
          retryable,
          nextAttemptAt: retryable ? nextRiskMirrorAttemptAt(item.attemptCount) : null
        });
      }
    }

    riskMirrorSnapshot = {
      status: platformRejectedCount + privateRejectedCount > 0 ? 'failed' : 'success',
      lastBatchSize: items.length,
      platformAcceptedCount,
      platformRejectedCount,
      privateAcceptedCount,
      privateRejectedCount,
      recoveredCount,
      recoverableCount,
      lastError
    };
  })();

  try {
    await riskMirrorFlushInFlight;
  } finally {
    riskMirrorFlushInFlight = null;
  }
}

function resolveRiskMirrorPrivateTargetKey(runtime: NonNullable<DesktopAuthSnapshotV1['privateRuntime']>, identity: {
  memberId: string;
  tenantId: string;
  customerId?: string;
}) {
  const customerId = runtime.customerId?.trim() || identity.customerId?.trim();
  const instanceId = runtime.instanceId?.trim();
  if (customerId && instanceId) {
    return `private:${customerId}:${instanceId}`;
  }
  return `private:${identity.tenantId}:${identity.memberId}`;
}

interface RiskMirrorConversationEnqueueResult {
  scannedCount: number;
  enqueuedCount: number;
  skippedCount: number;
  existingCount: number;
  failedCount: number;
  lastError?: string;
}

function createEmptyRiskMirrorConversationEnqueueResult(): RiskMirrorConversationEnqueueResult {
  return {
    scannedCount: 1,
    enqueuedCount: 0,
    skippedCount: 0,
    existingCount: 0,
    failedCount: 0
  };
}

function isExistingRiskMirrorOutboxItem(item: ConversationRiskMirrorOutboxItem | null) {
  if (!item) {
    return false;
  }
  if (item.status === 'synced' || item.status === 'syncing' || item.attemptCount > 0) {
    return true;
  }
  return Boolean(item.createdAt && item.updatedAt && item.createdAt !== item.updatedAt);
}

async function enqueueRiskMirrorConversationEvent(
  event: ConversationEventV1,
  options: { includePrivate?: boolean; flush?: boolean } = {}
): Promise<RiskMirrorConversationEnqueueResult> {
  const result = createEmptyRiskMirrorConversationEnqueueResult();
  if (!PRIVATE_CHAT_SYNC_EVENT_TYPES.has(event.eventType)) {
    result.skippedCount += 1;
    result.lastError = 'risk_mirror_event_not_supported';
    return result;
  }

  let identity: Awaited<ReturnType<typeof ensureRuntimeIdentityProjection>>;
  try {
    identity = await ensureRuntimeIdentityProjection(`risk-mirror-enqueue-${event.eventId}`);
  } catch (error) {
    riskMirrorSnapshot = {
      status: 'failed',
      lastBatchSize: 0,
      lastError: error instanceof Error ? error.message : 'risk_mirror_identity_missing'
    };
    result.skippedCount += 1;
    result.lastError = riskMirrorSnapshot.lastError;
    return result;
  }

  const targets: Array<{ targetType: 'platform' | 'private'; targetKey: string }> = [
    {
      targetType: 'platform',
      targetKey: 'platform:risk-mirror'
    }
  ];
  const privateRuntime = authRuntime.snapshot().privateRuntime;
  if (
    options.includePrivate !== false &&
    privateRuntime?.enabled &&
    privateRuntime.runtimeMode === 'private' &&
    privateRuntime.mirrorBaseUrl
  ) {
    targets.push({
      targetType: 'private',
      targetKey: resolveRiskMirrorPrivateTargetKey(privateRuntime, identity)
    });
  }

  const payloadJson = JSON.stringify(
    buildKt4PrivateEventMirrorPayload({
      event,
      deviceId: runtimeIdentityRuntime.deviceId(),
      memberId: identity.memberId,
      tenantId: identity.tenantId,
      ktUsername: identity.username
    })
  );
  const payloadHash = hashRiskMirrorPayload(payloadJson);

  for (const target of targets) {
    try {
      const queued = await conversationArchiveRuntime.enqueueRiskMirrorEvent({
        event,
        targetType: target.targetType,
        targetKey: target.targetKey,
        memberId: identity.memberId,
        tenantId: identity.tenantId,
        payloadJson,
        payloadHash
      });
      if (isExistingRiskMirrorOutboxItem(queued)) {
        result.existingCount += 1;
      } else if (queued) {
        result.enqueuedCount += 1;
      } else {
        result.skippedCount += 1;
      }
    } catch (error) {
      result.failedCount += 1;
      result.lastError = error instanceof Error ? error.message : 'risk_mirror_enqueue_failed';
    }
  }
  if (result.failedCount > 0) {
    riskMirrorSnapshot = {
      status: 'failed',
      lastBatchSize: targets.length,
      lastError: result.lastError ?? 'risk_mirror_enqueue_failed'
    };
  }
  if (options.flush !== false) {
    await flushRiskMirrorOutbox('live');
  }
  return result;
}

function normalizeRiskMirrorBackfillTimestamp(value: unknown, fieldName: string) {
  const raw = `${value ?? ''}`.trim();
  if (!raw) {
    throw new Error(`${fieldName}_required`);
  }
  const date = new Date(raw);
  if (!Number.isFinite(date.getTime())) {
    throw new Error(`${fieldName}_invalid`);
  }
  return date.toISOString();
}

function buildRiskMirrorBackfillRunId(input: {
  userId: string;
  startedAt: string;
  endedAt: string;
  includePrivate: boolean;
  triggerSource: string;
}) {
  const hash = createHash('sha256')
    .update(
      JSON.stringify({
        userId: input.userId,
        startedAt: input.startedAt,
        endedAt: input.endedAt,
        includePrivate: input.includePrivate,
        triggerSource: input.triggerSource
      })
    )
    .digest('hex')
    .slice(0, 16);
  return `risk-mirror-backfill:${input.userId}:${hash}`;
}

async function runRiskMirrorBackfill(args?: {
  userId?: string | null;
  startedAt?: string | null;
  endedAt?: string | null;
  includePrivate?: boolean | null;
  pageSize?: number | null;
  runId?: string | null;
  triggerSource?: string | null;
  flush?: boolean | null;
}) {
  const authSnapshot = authRuntime.snapshot();
  if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
    throw new Error('risk_mirror_backfill_auth_required');
  }

  const userId = `${args?.userId ?? authSnapshot.userId}`.trim();
  if (!userId || userId !== authSnapshot.userId) {
    throw new Error('risk_mirror_backfill_user_mismatch');
  }

  const startedAt = normalizeRiskMirrorBackfillTimestamp(args?.startedAt, 'started_at');
  const endedAt = normalizeRiskMirrorBackfillTimestamp(args?.endedAt, 'ended_at');
  if (new Date(startedAt).getTime() > new Date(endedAt).getTime()) {
    throw new Error('risk_mirror_backfill_range_invalid');
  }

  const includePrivate = Boolean(args?.includePrivate);
  const triggerSource = `${args?.triggerSource ?? 'manual'}`.trim() || 'manual';
  const pageSize = Math.max(1, Math.min(Number(args?.pageSize ?? 100) || 100, 500));
  const runId = `${args?.runId ?? ''}`.trim() || buildRiskMirrorBackfillRunId({
    userId,
    startedAt,
    endedAt,
    includePrivate,
    triggerSource
  });

  let run = await conversationArchiveRuntime.createRiskMirrorBackfillRun({
    runId,
    userId,
    startedAt,
    endedAt,
    includePrivate,
    triggerSource
  });

  if (run.status !== 'running') {
    return {
      run,
      pages: 0,
      flushed: false
    };
  }

  let pages = 0;
  while (run.status === 'running') {
    const page = await conversationArchiveRuntime.queryRiskMirrorBackfillEvents({
      runId,
      limit: pageSize
    });
    run = page.run;
    if (page.events.length === 0) {
      const completed = await conversationArchiveRuntime.updateRiskMirrorBackfillProgress({
        runId,
        status: 'completed',
        lastError: null
      });
      run = completed ?? run;
      break;
    }

    pages += 1;
    let scannedIncrement = 0;
    let enqueuedIncrement = 0;
    let skippedIncrement = 0;
    let existingIncrement = 0;
    let failedIncrement = 0;
    let lastError: string | null = null;
    const lastItem = page.events[page.events.length - 1];

    for (const item of page.events) {
      const enqueueResult = await enqueueRiskMirrorConversationEvent(item.event, {
        includePrivate,
        flush: false
      });
      scannedIncrement += enqueueResult.scannedCount;
      enqueuedIncrement += enqueueResult.enqueuedCount;
      skippedIncrement += enqueueResult.skippedCount;
      existingIncrement += enqueueResult.existingCount;
      failedIncrement += enqueueResult.failedCount;
      lastError = enqueueResult.lastError ?? lastError;
    }

    const updated = await conversationArchiveRuntime.updateRiskMirrorBackfillProgress({
      runId,
      scannedIncrement,
      enqueuedIncrement,
      skippedIncrement,
      existingIncrement,
      failedIncrement,
      lastOccurredAt: lastItem.event.occurredAt,
      lastEventId: lastItem.event.eventId,
      status: 'running',
      lastError
    });
    run = updated ?? run;
  }

  const shouldFlush = args?.flush !== false;
  if (shouldFlush) {
    await flushRiskMirrorOutbox('backfill').catch((error) => {
      riskMirrorSnapshot = {
        status: 'failed',
        lastBatchSize: 0,
        lastError: error instanceof Error ? error.message : 'risk_mirror_backfill_flush_failed'
      };
    });
  }

  return {
    run,
    pages,
    flushed: shouldFlush
  };
}

async function flushConversationPrivateSyncOutbox(reason = 'manual') {
  if (privateConversationSyncFlushInFlight) {
    return privateConversationSyncFlushInFlight;
  }

  privateConversationSyncFlushInFlight = (async () => {
    const privateModeSnapshot = await privateModeModule.snapshot();
    if (privateModeSnapshot.runtimeMode !== 'private') {
      return;
    }

    const items = await conversationArchiveRuntime.claimPendingPrivateSyncEvents({ limit: 25 });
    if (items.length === 0) {
      privateSyncSnapshot = {
        status: 'success',
        lastBatchSize: 0,
        acceptedCount: 0,
        rejectedCount: 0
      };
      return;
    }

    let acceptedCount = 0;
    let rejectedCount = 0;
    let recoveredCount = 0;
    let recoverableCount = 0;
    let lastError: string | undefined;

    for (const item of items) {
      try {
        const confirmation = await dispatchPrivateConversationSyncOutboxItem(
          item,
          `private-chat-sync-${reason}-${item.syncId}`
        );
        await conversationArchiveRuntime.markPrivateSyncEventSynced({
          syncId: item.syncId,
          confirmationId: confirmation.confirmationId,
          confirmedAt: confirmation.confirmedAt
        });
        acceptedCount += 1;
        if (item.attemptCount > 1) {
          recoveredCount += 1;
        }
      } catch (error) {
        rejectedCount += 1;
        const retryable = error instanceof PrivateConversationSyncError ? error.retryable : true;
        if (retryable) {
          recoverableCount += 1;
        }
        lastError = error instanceof Error ? error.message : 'private_chat_sync_failed';
        await conversationArchiveRuntime.markPrivateSyncEventFailed({
          syncId: item.syncId,
          error: lastError,
          retryable,
          nextAttemptAt: retryable ? nextPrivateConversationSyncAttemptAt(item.attemptCount) : null
        });
      }
    }

    privateSyncSnapshot = {
      status: rejectedCount > 0 ? 'failed' : 'success',
      lastBatchSize: items.length,
      acceptedCount,
      rejectedCount,
      recoveredCount,
      recoverableCount,
      lastError
    };
  })();

  try {
    await privateConversationSyncFlushInFlight;
  } finally {
    privateConversationSyncFlushInFlight = null;
  }
}

async function enqueuePrivateConversationSyncEvent(
  event: ConversationEventV1,
  options: { flush?: boolean } = {}
) {
  if (!PRIVATE_CHAT_SYNC_EVENT_TYPES.has(event.eventType)) {
    return;
  }

  await syncPrivateServiceContext();
  const privateModeSnapshot = await privateModeModule.snapshot();
  if (privateModeSnapshot.runtimeMode !== 'private') {
    return;
  }

  const identity = await ensureRuntimeIdentityProjection(`private-chat-sync-enqueue-${event.eventId}`);
  const payloadJson = JSON.stringify(
    buildKt4PrivateEventMirrorPayload({
      event,
      deviceId: runtimeIdentityRuntime.deviceId(),
      memberId: identity.memberId,
      tenantId: identity.tenantId,
      ktUsername: identity.username
    })
  );
  await conversationArchiveRuntime.enqueuePrivateSyncEvent({
    event,
    memberId: identity.memberId,
    tenantId: identity.tenantId,
    payloadJson,
    payloadHash: hashPrivateConversationSyncPayload(payloadJson)
  });
  if (options.flush !== false) {
    await flushConversationPrivateSyncOutbox('live');
  }
}

async function syncPrivateServiceContext(force = false) {
  const now = Date.now();
  const authSnapshot = authRuntime.snapshot();
  if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
    await resetPrivateServiceContext();
    return;
  }

  if (!authSnapshot.privateRuntime?.enabled) {
    await resetPrivateServiceContext();
    lastPrivateServiceContextSyncAt = now;
    return;
  }

  const hasFreshPrivateServiceContext =
    !force && lastPrivateServiceContextSyncAt > 0 && now - lastPrivateServiceContextSyncAt < PRIVATE_SESSION_CONTEXT_SYNC_TTL_MS;
  if (!hasFreshPrivateServiceContext) {
    await privateModeModule.applyServiceContext(mapAuthPrivateRuntimeToSessionContext(authSnapshot.privateRuntime));
  }

  if (hasFreshPrivateServiceContext) {
    const flushResult = await privateModeModule.flushPending();
    if (flushResult.attempted > 0) {
      privateSyncSnapshot = {
        status: flushResult.failed > 0 ? 'failed' : 'success',
        lastBatchSize: flushResult.attempted,
        acceptedCount: flushResult.sent,
        rejectedCount: flushResult.failed,
        recoveredCount: flushResult.recovered,
        recoverableCount: flushResult.recoverable,
        lastError: flushResult.lastError
      };
    }
    await flushConversationPrivateSyncOutbox('cached-context');
    return;
  }

  try {
    const identity = await ensureRuntimeIdentityProjection('private-session-context-identity');
    const sessionContext = await privateServiceClient.getSessionContext('private-session-context', identity);
    await privateModeModule.applyServiceContext(sessionContext);
    const flushResult = await privateModeModule.flushPending();
    if (flushResult.attempted > 0) {
      privateSyncSnapshot = {
        status: flushResult.failed > 0 ? 'failed' : 'success',
        lastBatchSize: flushResult.attempted,
        acceptedCount: flushResult.sent,
        rejectedCount: flushResult.failed,
        recoveredCount: flushResult.recovered,
        recoverableCount: flushResult.recoverable,
        lastError: flushResult.lastError
      };
    }
    await flushConversationPrivateSyncOutbox('context-sync');
    lastPrivateServiceContextSyncAt = now;
  } catch (error) {
    await privateModeModule.recordServiceContextError(
      error instanceof Error ? error.message : 'private_session_context_failed'
    );
  }
}

function mapAuthPrivateRuntimeToSessionContext(
  runtime: NonNullable<DesktopAuthSnapshotV1['privateRuntime']>
): PrivateSessionContextV1 {
  return {
    tenantId: runtime.tenantId ?? '',
    tenantSlug: runtime.customerId ?? runtime.tenantId ?? '',
    runtimeMode: runtime.enabled && runtime.runtimeMode === 'private' ? 'private' : 'official',
    privateEnabled: runtime.enabled,
    mirrorBaseUrl: runtime.mirrorBaseUrl,
    privacyApiPrefix: runtime.privacyApiPrefix,
    privateModePolicy: runtime.policy
  };
}

async function ensureRuntimeIdentityProjection(correlationId: string) {
  const current = runtimeIdentityRuntime.snapshot();
  if (current.status === 'ready' && current.identity) {
    return current.identity;
  }

  const synced = await runtimeIdentityRuntime.sync(correlationId);
  if (synced.status !== 'ready' || !synced.identity) {
    throw new Error(synced.lastError ?? 'kt4_runtime_identity_not_ready');
  }

  return synced.identity;
}

function firstEventPayloadText(...values: unknown[]) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
      return String(value);
    }
  }
  return '';
}

function readEventPayloadText(payload: Record<string, unknown>, keys: readonly string[]) {
  return firstEventPayloadText(...keys.map((key) => payload[key]));
}

function normalizePrivateRiskSendGateMode(mode?: string): SendGateDecisionV1['mode'] {
  if (mode === 'strict' || mode === 'warn' || mode === 'assist') {
    return mode;
  }
  return 'assist';
}

function buildPrivateRiskEvaluateRequest(event: ConversationEventV1): PrivateRiskEvaluateRequestV1 {
  const originalText = readEventPayloadText(event.payload, [
    'originalText',
    'sourceText',
    'messageText',
    'text',
    'message',
    'body'
  ]);
  const translatedText = readEventPayloadText(event.payload, [
    'translatedText',
    'translation',
    'translatedTextPreview',
    'sendText',
    'deliveredText'
  ]);
  const direction = firstEventPayloadText(event.payload.direction, event.payload.messageDirection, event.direction, 'outgoing');
  const accountIdentity =
    event.accountIdentity ??
    (event.payload.accountIdentity && typeof event.payload.accountIdentity === 'object'
      ? (event.payload.accountIdentity as PrivateRiskEvaluateRequestV1['accountIdentity'])
      : undefined);
  const customerIdentity =
    event.customerIdentity ??
    (event.payload.customerIdentity && typeof event.payload.customerIdentity === 'object'
      ? (event.payload.customerIdentity as PrivateRiskEvaluateRequestV1['customerIdentity'])
      : undefined);
  const conversationLabel = firstEventPayloadText(event.conversationLabel, event.payload.conversationLabel);
  const enrichedPayload = {
    ...event.payload,
    ...(accountIdentity ? { accountIdentity } : {}),
    ...(customerIdentity ? { customerIdentity } : {}),
    ...(conversationLabel ? { conversationLabel } : {})
  };

  return {
    evaluationId: `eval:${event.eventId}`,
    deviceId: runtimeIdentityRuntime.deviceId(),
    platform: event.platform,
    app: event.platform,
    account: event.accountId,
    accountId: event.accountId,
    accountIdentity,
    target: event.conversationId,
    conversationId: event.conversationId,
    conversationTitle: readEventPayloadText(enrichedPayload, ['conversationTitle', 'conversationLabel', 'chatTitle', 'customerName', 'title']),
    customerIdentity,
    conversationLabel,
    direction,
    eventType: event.eventType,
    messageId: firstEventPayloadText(event.messageId, event.payload.messageId, event.payload.message_id),
    clientMessageId: firstEventPayloadText(event.clientMessageId, event.payload.clientMessageId, event.payload.client_message_id),
    sourceText: originalText,
    originalText,
    messageText: originalText,
    translatedText,
    translatedTextPreview: translatedText,
    summary: readEventPayloadText(event.payload, ['summary']) || originalText || translatedText,
    occurredAt: event.occurredAt,
    payload: enrichedPayload
  };
}

async function evaluatePrivateRiskSendGate(event: ConversationEventV1): Promise<SendGateDecisionV1 | null> {
  if (event.eventType !== 'message.outgoing.draft' && event.eventType !== 'message.outgoing.preflight') {
    return null;
  }

  const privateModeSnapshot = await privateModeModule.snapshot();
  if (privateModeSnapshot.runtimeMode !== 'private') {
    return null;
  }

  try {
    const identity = await ensureRuntimeIdentityProjection(`private-risk-evaluate-${event.eventId}`);
    const result = await privateServiceClient.evaluateRisk(
      buildPrivateRiskEvaluateRequest(event),
      `private-risk-evaluate-${event.eventId}`,
      identity
    );
    const decision = result.decision;
    if (decision.allowed && decision.action === 'allow' && !decision.reasonCode) {
      return null;
    }
    return {
      allowed: decision.allowed,
      mode: normalizePrivateRiskSendGateMode(decision.mode),
      reasonCode: decision.reasonCode,
      message: decision.message
    };
  } catch (error) {
    const mode = privateModeSnapshot.sendGatePolicy.mode;
    const message = error instanceof Error ? error.message : 'private_risk_evaluate_failed';
    if (mode === 'strict' || privateModeSnapshot.sendGatePolicy.blockOnHighRisk) {
      return {
        allowed: false,
        mode: 'strict',
        reasonCode: 'risk_evaluate_unavailable',
        message: `封控服务不可用，按私有化策略禁止发送：${message}`
      };
    }
    return {
      allowed: true,
      mode: normalizePrivateRiskSendGateMode(mode),
      reasonCode: 'risk_evaluate_unavailable',
      message: `封控服务暂不可用，已按当前策略放行：${message}`
    };
  }
}

async function resetPrivateServiceContext() {
  lastPrivateServiceContextSyncAt = 0;
  privateSyncSnapshot = {
    status: 'idle',
    lastBatchSize: 0,
    recoveredCount: 0,
    recoverableCount: 0
  };
  await privateModeModule.applyServiceContext({
    tenantId: '',
    tenantSlug: '',
    runtimeMode: 'official',
    privateEnabled: false
  });
}

async function hydrateAuthenticatedDesktopState(
  snapshot: DesktopAuthSnapshotV1,
  phase: 'login' | 'restore'
) {
  resetConversationArchiveTranslationReuseState(
    conversationArchiveReusableTranslationCache,
    conversationArchiveGapFillInFlight
  );
  conversationArchiveHydrationInFlight.clear();
  lastConversationArchiveHydrationState = null;
  runtimeContext.identity.deviceId = runtimeIdentityRuntime.deviceId();
  persistedPlatformIdentityFingerprints.clear();
  await runStartupHydrationStep('恢复本地偏好', () => localPersistenceRuntime.restore({
    userId: snapshot.userId
  }), { timeoutMs: 5000 });
  setBusinessDnsRuntimePreference(localPersistenceRuntime.snapshot().workspacePreference?.businessDns);
  await runStartupHydrationStep(
    '同步客户摘要显示设置',
    () => syncContactProfileSummaryVisibilityPreferenceFromServer(`desktop-${phase}`),
    { timeoutMs: 1500 }
  );

  const userId = snapshot.userId;
  if (userId) {
    await runStartupHydrationStep('打开会话归档', () => conversationArchiveRuntime.open(userId), { timeoutMs: 5000 });
    await runStartupHydrationStep(
      '恢复附件队列',
      () => syncConversationAssetRuntimeFromArchiveQueue(),
      { timeoutMs: 1500 }
    );
    const recoveredRiskMirrorCount = await runStartupHydrationStep(
      '恢复封控镜像队列',
      () => conversationArchiveRuntime.recoverAbandonedRiskMirrorEvents().catch((error) => {
        riskMirrorSnapshot = {
          status: 'failed',
          lastBatchSize: 0,
          lastError: error instanceof Error ? error.message : 'risk_mirror_recover_failed'
        };
        console.warn('[kt4-desktop-client] conversation-risk-mirror-recover-failed', {
          phase,
          error: error instanceof Error ? error.message : String(error)
        });
        return 0;
      }),
      { timeoutMs: 1500 }
    ) ?? 0;
    if (recoveredRiskMirrorCount > 0) {
      riskMirrorSnapshot = {
        status: 'idle',
        lastBatchSize: 0,
        recoveredCount: recoveredRiskMirrorCount,
        recoverableCount: recoveredRiskMirrorCount
      };
    }
    await runStartupHydrationStep('同步封控镜像队列', () => flushRiskMirrorOutbox(`desktop-${phase}`).catch((error) => {
      riskMirrorSnapshot = {
        status: 'failed',
        lastBatchSize: 0,
        recoveredCount: recoveredRiskMirrorCount,
        recoverableCount: recoveredRiskMirrorCount,
        lastError: error instanceof Error ? error.message : 'risk_mirror_flush_failed'
      };
      console.warn('[kt4-desktop-client] conversation-risk-mirror-flush-failed', {
        phase,
        error: error instanceof Error ? error.message : String(error)
      });
    }), { timeoutMs: 1500 });
    scheduleCurrentUserAvatarCacheMaintenance(userId);
  }

  await runStartupHydrationStep(
    '同步运行身份',
    () => runtimeIdentityRuntime.sync(`desktop-${phase}-identity`),
    { timeoutMs: 2000 }
  );
  await runStartupHydrationStep(
    '同步权益信息',
    () => entitlementRuntime.sync(`desktop-entitlement-${phase}`),
    { timeoutMs: 2500 }
  );
  await runStartupHydrationStep(
    '同步消费模式',
    () => consumptionModeRuntime.sync(`desktop-consumption-mode-${phase}`),
    { timeoutMs: 2000 }
  );
  await runStartupHydrationStep(
    '同步私有化上下文',
    () => syncPrivateServiceContext(true),
    { timeoutMs: 2500 }
  );
  runtimeControlRuntime.start();
  await runStartupHydrationStep(
    '同步运行控制',
    () => runtimeControlRuntime.sync(`desktop-runtime-control-${phase}`),
    { timeoutMs: 2000 }
  );
}

async function clearSignedInDesktopState() {
  resetConversationArchiveTranslationReuseState(
    conversationArchiveReusableTranslationCache,
    conversationArchiveGapFillInFlight
  );
  conversationArchiveHydrationInFlight.clear();
  lastConversationArchiveHydrationState = null;
  persistedPlatformIdentityFingerprints.clear();
  runtimeControlRuntime.clear();
  runtimeIdentityRuntime.clear();
  await disposeWorkspaceBrowserViews('auth_disposed', { source: 'clear_signed_in_desktop_state' });
  await closeAllRuntimeWindows();
  await localPersistenceRuntime.clear();
  await resetPrivateServiceContext();
  riskMirrorSnapshot = {
    status: 'idle',
    lastBatchSize: 0,
    recoveredCount: 0,
    recoverableCount: 0
  };
  entitlementRuntime.clear();
  consumptionModeRuntime.clear();
  conversationAssetRuntime.clear();
  runtimeContext.identity.deviceId = runtimeIdentityRuntime.deviceId();
}

async function handleForcedLogout(reason: string, source = 'runtime-control', expectedSessionId?: string) {
  await forceLogoutForAuthSessionExpired(reason, source, undefined, expectedSessionId);
}

function normalizeRuntimeText(input: unknown) {
  return `${input ?? ''}`.trim();
}

function normalizeAIMessageDisplayRetranslateMode(_input?: string | null) {
  return 'translate_with_context' as const;
}

function isRetryableRuntimeGatewayAuthFailure(
  statusCode: number,
  envelope?: {
    code?: string;
    message?: string;
  } | null
) {
  if (statusCode !== 401) {
    return false;
  }
  const source = `${envelope?.code ?? ''} ${envelope?.message ?? ''}`.toLowerCase();
  return (
    source.includes('auth') ||
    source.includes('token') ||
    source.includes('unauthorized') ||
    source.includes('authorization')
  );
}

async function refreshRuntimeGatewayAccessToken(reason: string) {
  try {
    return normalizeRuntimeText(await authRuntime.refreshAccessToken());
  } catch (error) {
    console.warn('[runtime-bridge] runtime gateway access token refresh failed', {
      reason,
      error: error instanceof Error ? error.message : String(error)
    });
    return '';
  }
}

async function probeAIMessageDisplayRetranslateAvailability(
  force = false
): Promise<RuntimeAIMessageDisplayRetranslateAvailabilityResultV1> {
  const nowMs = Date.now();
  const cachedCheckedAt = aiMessageDisplayRetranslateAvailabilityCache
    ? Date.parse(aiMessageDisplayRetranslateAvailabilityCache.checkedAt)
    : Number.NaN;
  if (
    !force &&
    aiMessageDisplayRetranslateAvailabilityCache &&
    Number.isFinite(cachedCheckedAt) &&
    nowMs - cachedCheckedAt < aiMessageDisplayRetranslateAvailabilityTtlMs
  ) {
    return aiMessageDisplayRetranslateAvailabilityCache;
  }
  if (!force && aiMessageDisplayRetranslateAvailabilityPromise) {
    return aiMessageDisplayRetranslateAvailabilityPromise;
  }

  const baseUrl = `${gatewayBaseUrl ?? ''}`.trim().replace(/\/$/, '');
  if (!baseUrl) {
    return {
      available: false,
      reasonCode: 'gateway_not_configured',
      checkedAt: new Date().toISOString(),
      baseUrl: '',
      path: REMOTE_RUNTIME_CAPABILITIES_PATH
    };
  }

  const url = `${baseUrl}${REMOTE_RUNTIME_CAPABILITIES_PATH}`;
  const run = (async (): Promise<RuntimeAIMessageDisplayRetranslateAvailabilityResultV1> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort('timeout'), 12_000);
    const checkedAt = new Date().toISOString();
    try {
      const buildHeaders = (accessToken?: string) => {
        const headers = sanitizeHttpHeaders({
          Accept: 'application/json',
          'X-Trace-ID': `desktop-ai-context-availability-${nowMs}`,
          'X-Correlation-Id': `desktop-ai-context-availability-${nowMs}`
        });
        if (accessToken) {
          headers.Authorization = `Bearer ${accessToken}`;
        }
        return headers;
      };
      const sendProbe = async (accessToken?: string) => {
        const response = await net.fetch(url, {
          method: 'GET',
          headers: buildHeaders(accessToken),
          signal: controller.signal
        });
        const envelope = (await response.json().catch(() => null)) as {
          code?: string;
          message?: string;
          data?: {
            dispatchModes?: string[];
            clientExecutionModes?: string[];
            billing?: {
              admissionRequired?: boolean;
              resultFirst?: boolean;
              overageForgiven?: boolean;
              retryStatuses?: string[];
            };
          };
        } | null;
        return { response, envelope, statusCode: response.status };
      };

      let probeResult = await sendProbe(normalizeRuntimeText(authRuntime.getAccessToken()));
      if (
        !probeResult.response.ok &&
        isRetryableRuntimeGatewayAuthFailure(probeResult.statusCode, probeResult.envelope)
      ) {
        const refreshedAccessToken = await refreshRuntimeGatewayAccessToken('ai_message_display_availability');
        if (refreshedAccessToken) {
          probeResult = await sendProbe(refreshedAccessToken);
        }
      }
      const { response, envelope, statusCode } = probeResult;
      if (statusCode === 404) {
        const result: RuntimeAIMessageDisplayRetranslateAvailabilityResultV1 = {
          available: false,
          reasonCode: 'service_not_deployed',
          checkedAt,
          baseUrl,
          path: REMOTE_RUNTIME_CAPABILITIES_PATH,
          statusCode
        };
        aiMessageDisplayRetranslateAvailabilityCache = result;
        return result;
      }

      const data = envelope?.data;
      const dispatchModes = Array.isArray(data?.dispatchModes) ? data.dispatchModes : [];
      const hasRequiredModes = dispatchModes.includes('refine_translate') && dispatchModes.includes('reply_suggest');
      const dispatchFailed = !response.ok || !hasRequiredModes;
      const result: RuntimeAIMessageDisplayRetranslateAvailabilityResultV1 = {
        available: response.ok && !dispatchFailed,
        reasonCode: dispatchFailed ? 'unknown' : 'available',
        checkedAt,
        baseUrl,
        path: REMOTE_RUNTIME_CAPABILITIES_PATH,
        statusCode
      };
      aiMessageDisplayRetranslateAvailabilityCache = result;
      return result;
    } catch (error) {
      const message = normalizeRuntimeText(error instanceof Error ? error.message : String(error));
      const reasonCode = message.toLowerCase().includes('timeout') ? 'timeout' : 'network_error';
      const result: RuntimeAIMessageDisplayRetranslateAvailabilityResultV1 = {
        available: false,
        reasonCode,
        checkedAt: new Date().toISOString(),
        baseUrl,
        path: REMOTE_RUNTIME_CAPABILITIES_PATH
      };
      aiMessageDisplayRetranslateAvailabilityCache = result;
      return result;
    } finally {
      clearTimeout(timer);
      aiMessageDisplayRetranslateAvailabilityPromise = null;
    }
  })();

  aiMessageDisplayRetranslateAvailabilityPromise = run;
  return run;
}

function buildAIMessageDisplayRequestId(input: {
  platform: string;
  accountId: string;
  conversationId: string;
  messageId: string;
}) {
  return [
    'message-display-ai',
    input.platform,
    input.accountId,
    input.conversationId,
    input.messageId,
    Date.now().toString(36)
  ].join(':');
}

function buildAIMessageDisplaySyntheticIdentity(input: {
  platform: string;
  accountId: string;
  conversationId: string;
  clientMessageId?: string | null;
  sentAt?: string | null;
  sourceText?: string | null;
}) {
  const clientMessageId = normalizeRuntimeText(input.clientMessageId);
  if (clientMessageId) {
    return `client:${clientMessageId}`;
  }
  const sentAt = normalizeRuntimeText(input.sentAt) || 'unknown-time';
  const sourceText = normalizeRuntimeText(input.sourceText) || 'unknown-text';
  return [
    'synthetic',
    input.platform,
    input.accountId,
    input.conversationId,
    sentAt,
    sourceText.slice(0, 64)
  ].join(':');
}

function buildAIMessageDisplayFailureResult(
  request: RuntimeAIMessageDisplayRetranslateRequestV1,
  targetLang: string,
  mode: ReturnType<typeof normalizeAIMessageDisplayRetranslateMode>,
  reasonCode: string,
  sourceText?: string
): RuntimeAIMessageDisplayRetranslateResultV1 {
  return {
    platform: request.platform,
    viewId: request.viewId,
    accountId: request.accountId,
    conversationId: request.conversationId,
    targetLang,
    mode,
    resolvedAt: new Date().toISOString(),
    items: [
      {
        messageId: normalizeRuntimeText(request.item.messageId) || undefined,
        clientMessageId: normalizeRuntimeText(request.item.clientMessageId) || undefined,
        status: 'failed',
        sourceText: normalizeRuntimeText(sourceText) || normalizeRuntimeText(request.item.observedText) || undefined,
        targetLang,
        provider: 'ai-context',
        reasonCode
      }
    ],
    summary: {
      totalCount: 1,
      readyCount: 0,
      pendingCount: 0,
      skippedCount: 0,
      failedCount: 1,
      cachedCount: 0,
      queuedCount: 0
    }
  };
}

function resolveAIMessageDisplayFailureReasonCode(error: unknown) {
  const message = normalizeRuntimeText(error instanceof Error ? error.message : String(error ?? ''));
  if (!message) {
    return 'translation_ai_context_failed';
  }
  if (message.includes('runtime_controller_not_found')) {
    return 'runtime_controller_not_found';
  }
  if (message.includes('gateway_not_configured')) {
    return 'gateway_not_configured';
  }
  if (message.includes('translation_ai_context_timeout')) {
    return 'translation_ai_context_timeout';
  }
  if (message.includes('translation_ai_context_unavailable')) {
    return 'translation_ai_context_unavailable';
  }
  if (message.includes('translation_gateway_upstream_timeout')) {
    return 'translation_gateway_upstream_timeout';
  }
  if (message.includes('translation_gateway_upstream_unavailable')) {
    return 'translation_gateway_upstream_unavailable';
  }
  if (message.toLowerCase().includes('timeout')) {
    return 'translation_ai_context_timeout';
  }
  return 'translation_ai_context_failed';
}

function resolveAIMessageDisplayTargetSourceText(input: {
  archivedMessage: ConversationArchiveQueryConversationMessageRowV1 | null;
  requestItem: RuntimeAIMessageDisplayRetranslateRequestV1['item'];
}) {
  const direction = input.archivedMessage?.direction ?? input.requestItem.direction ?? 'incoming';
  const observedText = normalizeRuntimeText(input.requestItem.observedText);
  const archivedSourceText = normalizeRuntimeText(input.archivedMessage?.sourceText);
  const archivedDeliveredText = normalizeRuntimeText(input.archivedMessage?.deliveredText);

  if (direction === 'outgoing') {
    return archivedDeliveredText || observedText || archivedSourceText;
  }
  return archivedSourceText || observedText || archivedDeliveredText;
}

function resolveAIMessageDisplayContextText(message: ConversationArchiveQueryConversationMessageRowV1) {
  const sourceText = normalizeRuntimeText(message.sourceText);
  const deliveredText = normalizeRuntimeText(message.deliveredText);
  if (message.direction === 'outgoing') {
    return deliveredText || sourceText;
  }
  return sourceText || deliveredText;
}

function buildAIMessageDisplayContextMessages(input: {
  contextResult: ConversationArchiveQueryConversationContextResultV1;
  currentMessage: ConversationArchiveQueryConversationMessageRowV1 | null;
  request: RuntimeAIMessageDisplayRetranslateRequestV1;
}) {
  const requestedLimit = Number(input.request.contextMessageLimit);
  const contextMode = input.request.contextMode === 'expanded_context' || requestedLimit > 3
    ? 'expanded_context'
    : 'short_context';
  const defaultLimit = contextMode === 'expanded_context' ? 8 : 3;
  const limit = Math.max(2, Math.min(16, Number.isFinite(requestedLimit) && requestedLimit > 0 ? requestedLimit : defaultLimit));
  const targetMessageId = normalizeRuntimeText(input.currentMessage?.messageId || input.request.item.messageId);
  const targetClientMessageId = normalizeRuntimeText(
    input.currentMessage?.clientMessageId || input.request.item.clientMessageId
  );
  const targetSourceText = resolveAIMessageDisplayTargetSourceText({
    archivedMessage: input.currentMessage,
    requestItem: input.request.item
  });
  const targetDirection =
    input.currentMessage?.direction === 'outgoing' || input.request.item.direction === 'outgoing'
      ? 'outgoing'
      : 'incoming';
  const orderedMessages = [...input.contextResult.messages]
    .filter((message) => !!resolveAIMessageDisplayContextText(message))
    .sort((left, right) => {
      const leftAt = normalizeRuntimeText(left.sentAt || left.updatedAt);
      const rightAt = normalizeRuntimeText(right.sentAt || right.updatedAt);
      if (leftAt !== rightAt) {
        return leftAt.localeCompare(rightAt);
      }
      return normalizeRuntimeText(left.messageId).localeCompare(normalizeRuntimeText(right.messageId));
    });

  const targetIndex = orderedMessages.findIndex((message) => {
    const messageId = normalizeRuntimeText(message.messageId);
    const clientMessageId = normalizeRuntimeText(message.clientMessageId);
    if (targetMessageId && messageId === targetMessageId) {
      return true;
    }
    if (targetClientMessageId && clientMessageId === targetClientMessageId) {
      return true;
    }
    return false;
  });

  const contextBase =
    targetIndex >= 0
      ? orderedMessages.slice(Math.max(0, targetIndex - (limit - 1)), targetIndex)
      : orderedMessages.slice(Math.max(0, orderedMessages.length - (limit - 1)));

  const contextMessages = contextBase
    .map((message) => ({
      direction: message.direction === 'outgoing' ? 'outgoing' : 'incoming',
      text: resolveAIMessageDisplayContextText(message)
    }))
    .filter((message) => !!message.text)
    .map((message) => `${message.direction}: ${message.text}`);

  if (targetSourceText) {
    contextMessages.push(`${targetDirection}: ${targetSourceText}`);
  }

  return contextMessages.slice(-limit);
}

function buildAIMessageDisplayTargetOnlyContextMessages(input: {
  currentMessage: ConversationArchiveQueryConversationMessageRowV1 | null;
  request: RuntimeAIMessageDisplayRetranslateRequestV1;
  sourceText: string;
}) {
  const targetDirection =
    input.currentMessage?.direction === 'outgoing' || input.request.item.direction === 'outgoing'
      ? 'outgoing'
      : 'incoming';
  return [`${targetDirection}: ${input.sourceText}`];
}

async function buildAITranslationPreviewContextMessages(
  request: LocalTranslationPreviewRequestV1 & RuntimeBridgeTargetMetaV1
) {
  const existing = Array.isArray(request.contextMessages)
    ? request.contextMessages.map((message) => normalizeRuntimeText(message)).filter(Boolean)
    : [];
  if (existing.length) {
    return existing.slice(-8);
  }

  const sourceText = normalizeRuntimeText(request.sourceText);
  const conversationId = normalizeRuntimeText(request.conversationId);
  if (!sourceText) {
    return [];
  }
  if (!conversationId) {
    return [`outgoing: ${sourceText}`];
  }

  const targetLang =
    normalizePreviewLanguageCode(request.targetLang) ??
    normalizeRuntimeText(request.targetLang) ??
    'zh-CN';
  const contextResult = await conversationArchiveRuntime.queryConversationContext({
    platform: request.platform,
    accountId: request.accountId,
    conversationId,
    messageLimit: 8,
    targetLang,
    mode: 'translate_with_context'
  }).catch((error) => {
    console.warn('[runtime-bridge] ai translation preview context query failed', {
      platform: request.platform,
      accountId: request.accountId,
      conversationId,
      error: error instanceof Error ? error.message : String(error)
    });
    return null;
  });

  const contextMessages = contextResult
    ? [...contextResult.messages]
        .filter((message) => !!resolveAIMessageDisplayContextText(message))
        .sort((left, right) => {
          const leftAt = normalizeRuntimeText(left.sentAt || left.updatedAt);
          const rightAt = normalizeRuntimeText(right.sentAt || right.updatedAt);
          if (leftAt !== rightAt) {
            return leftAt.localeCompare(rightAt);
          }
          return normalizeRuntimeText(left.messageId).localeCompare(normalizeRuntimeText(right.messageId));
        })
        .slice(-7)
        .map((message) => {
          const direction = message.direction === 'outgoing' ? 'outgoing' : 'incoming';
          return `${direction}: ${resolveAIMessageDisplayContextText(message)}`;
        })
        .filter(Boolean)
    : [];
  contextMessages.push(`outgoing: ${sourceText}`);
  return contextMessages.slice(-8);
}

async function requestAIMessageDisplayRetranslate(
  request: RuntimeAIMessageDisplayRetranslateRequestV1
): Promise<RuntimeAIMessageDisplayRetranslateResultV1> {
  const targetLang =
    normalizePreviewLanguageCode(request.targetLang) ??
    normalizeRuntimeText(request.targetLang) ??
    'zh-CN';
  const mode = normalizeAIMessageDisplayRetranslateMode(request.mode);
  const controller = resolveRuntimeInjectionController(request);
  if (!controller) {
    return buildAIMessageDisplayFailureResult(request, targetLang, mode, 'runtime_controller_not_found');
  }

  const item = request.item;
  const hydrationKey = buildConversationArchiveHydrationStateKey({
    platform: request.platform,
    accountId: request.accountId,
    conversationId: request.conversationId,
    targetLang,
    mode
  });
  const hydrationInFlight = conversationArchiveHydrationInFlight.get(hydrationKey);
  if (hydrationInFlight) {
    await hydrationInFlight.catch(() => undefined);
  }

  const currentMessage = await conversationArchiveRuntime.findCurrentMessage({
    platform: request.platform,
    accountId: request.accountId,
    conversationId: request.conversationId,
    messageId: item.messageId ?? null,
    clientMessageId: item.clientMessageId ?? null
  }).catch((error) => {
    console.warn('[runtime-bridge] ai message display current-message lookup failed', {
      platform: request.platform,
      accountId: request.accountId,
      conversationId: request.conversationId,
      messageId: item.messageId,
      clientMessageId: item.clientMessageId,
      error: error instanceof Error ? error.message : String(error)
    });
    return null;
  });

  const sourceText = resolveAIMessageDisplayTargetSourceText({
    archivedMessage: currentMessage,
    requestItem: item
  });
  if (!sourceText) {
    return buildAIMessageDisplayFailureResult(request, targetLang, mode, 'missing_source_text');
  }

  const requestedLimit = Number(request.contextMessageLimit);
  const contextMode = request.contextMode === 'expanded_context' || requestedLimit > 3
    ? 'expanded_context'
    : 'short_context';
  const contextMessageLimit = contextMode === 'expanded_context'
    ? Math.max(4, Math.min(16, Number.isFinite(requestedLimit) && requestedLimit > 0 ? requestedLimit : 8))
    : Math.max(2, Math.min(3, Number.isFinite(requestedLimit) && requestedLimit > 0 ? requestedLimit : 3));

  const contextResult = await conversationArchiveRuntime.queryConversationContext({
    platform: request.platform,
    accountId: request.accountId,
    conversationId: request.conversationId,
    messageLimit: contextMessageLimit,
    targetLang,
    mode
  }).catch((error) => {
    console.warn('[runtime-bridge] ai message display context query failed', {
      platform: request.platform,
      accountId: request.accountId,
      conversationId: request.conversationId,
      error: error instanceof Error ? error.message : String(error)
    });
    return null;
  });

  const contextMessages = contextResult
    ? buildAIMessageDisplayContextMessages({
        contextResult,
        currentMessage,
        request
      })
    : buildAIMessageDisplayTargetOnlyContextMessages({
        currentMessage,
        request,
        sourceText
      });
  if (!contextMessages.length) {
    contextMessages.push(
      ...buildAIMessageDisplayTargetOnlyContextMessages({
        currentMessage,
        request,
        sourceText
      })
    );
  }
  const contextDigest = buildTranslationContextDigest(contextMode, contextMessages);

  const messageId =
    normalizeRuntimeText(currentMessage?.messageId || item.messageId || currentMessage?.clientMessageId || item.clientMessageId) ||
    buildAIMessageDisplaySyntheticIdentity({
      platform: request.platform,
      accountId: request.accountId,
      conversationId: request.conversationId,
      clientMessageId: currentMessage?.clientMessageId || item.clientMessageId,
      sentAt: currentMessage?.sentAt || currentMessage?.updatedAt || item.sentAt,
      sourceText
    });

  const requestId = buildAIMessageDisplayRequestId({
    platform: request.platform,
    accountId: request.accountId,
    conversationId: request.conversationId,
    messageId
  });

  try {
    const response = await requestTranslationWithPipeline(
      {
        requestId,
        conversationId: request.conversationId,
        messageId: normalizeRuntimeText(currentMessage?.messageId || item.messageId) || undefined,
        clientMessageId: normalizeRuntimeText(currentMessage?.clientMessageId || item.clientMessageId) || undefined,
        provider: 'ai-context',
        priority: 'high',
        purpose: 'history_manual_ai',
        mode,
        sourceLang: normalizeRuntimeText(currentMessage?.sourceLangDetected || item.sourceLang) || undefined,
        targetLang,
        text: sourceText,
        contextMessages,
        contextMode,
        contextDigest,
        translationPurpose: 'message_display'
      },
      {
        platform: request.platform as PilotHostBinding['platform'],
        accountId: request.accountId,
        viewId: request.viewId
      }
    );
    const translatedText = normalizeRuntimeText(response.translatedText);
    if (!translatedText) {
      return buildAIMessageDisplayFailureResult(request, targetLang, mode, 'empty_translation_result', sourceText);
    }
    if (isAIContextPlaceholderText(sourceText, translatedText)) {
      return buildAIMessageDisplayFailureResult(
        request,
        targetLang,
        mode,
        'translation_ai_context_placeholder_response',
        sourceText
      );
    }

    return {
      platform: request.platform,
      viewId: request.viewId,
      accountId: request.accountId,
      conversationId: request.conversationId,
      targetLang,
      mode,
      resolvedAt: new Date().toISOString(),
      items: [
        {
          messageId: normalizeRuntimeText(currentMessage?.messageId || item.messageId) || undefined,
          clientMessageId: normalizeRuntimeText(currentMessage?.clientMessageId || item.clientMessageId) || undefined,
          status: 'ready',
          sourceText,
          displayText: translatedText,
          targetLang,
          provider: response.usage.provider,
          translationId: `${requestId}:completed`,
          reasonCode: 'ai_message_display_retranslated'
        }
      ],
      summary: {
        totalCount: 1,
        readyCount: 1,
        pendingCount: 0,
        skippedCount: 0,
        failedCount: 0,
        cachedCount: 0,
        queuedCount: 0
      }
    };
  } catch (error) {
    console.warn('[runtime-bridge] ai message display retranslate failed', {
      platform: request.platform,
      accountId: request.accountId,
      conversationId: request.conversationId,
      messageId,
      error: error instanceof Error ? error.message : String(error)
    });
    return buildAIMessageDisplayFailureResult(
      request,
      targetLang,
      mode,
      resolveAIMessageDisplayFailureReasonCode(error),
      sourceText
    );
  }
}


function normalizeAIComposerAssistMode(input?: string | null): RuntimeAIComposerAssistModeV1 {
  return input === 'reply_suggest' ? 'reply_suggest' : 'refine_translate';
}

function normalizeAIComposerAssistLanguage(input?: string | null, fallback = '') {
  return normalizePreviewLanguageCode(input) ?? (normalizeRuntimeText(input) || fallback);
}

function buildAIComposerAssistAvailabilityResult(
  base: RuntimeAIMessageDisplayRetranslateAvailabilityResultV1
): RuntimeAIComposerAssistAvailabilityResultV1 {
  const reasonCode = mapAIComposerAssistAvailabilityReason(base.reasonCode);
  return {
    available: base.available,
    reasonCode,
    checkedAt: base.checkedAt,
    baseUrl: base.baseUrl,
    path: base.path,
    statusCode: base.statusCode,
    modes: {
      refine_translate: base.available,
      reply_suggest: base.available
    }
  };
}

function mapAIComposerAssistAvailabilityReason(
  reasonCode: RuntimeAIMessageDisplayRetranslateAvailabilityResultV1['reasonCode']
): RuntimeAIComposerAssistReasonCodeV1 {
  switch (reasonCode) {
    case 'available':
      return 'available';
    case 'gateway_not_configured':
      return 'gateway_not_configured';
    case 'runtime_controller_not_found':
      return 'runtime_controller_not_found';
    case 'service_not_deployed':
      return 'service_not_deployed';
    case 'placeholder_response':
      return 'placeholder_response';
    case 'timeout':
      return 'request_timeout';
    case 'network_error':
      return 'ai_unavailable';
    default:
      return 'unknown';
  }
}

async function probeAIComposerAssistAvailability(
  force = false
): Promise<RuntimeAIComposerAssistAvailabilityResultV1> {
  const nowMs = Date.now();
  const cachedCheckedAt = aiComposerAssistAvailabilityCache
    ? Date.parse(aiComposerAssistAvailabilityCache.checkedAt)
    : Number.NaN;
  if (
    !force &&
    aiComposerAssistAvailabilityCache &&
    Number.isFinite(cachedCheckedAt) &&
    nowMs - cachedCheckedAt < aiMessageDisplayRetranslateAvailabilityTtlMs
  ) {
    return aiComposerAssistAvailabilityCache;
  }
  if (!force && aiComposerAssistAvailabilityPromise) {
    return aiComposerAssistAvailabilityPromise;
  }

  const run = (async () => {
    const base = await probeAIMessageDisplayRetranslateAvailability(force);
    const result = buildAIComposerAssistAvailabilityResult(base);
    aiComposerAssistAvailabilityCache = result;
    return result;
  })().finally(() => {
    aiComposerAssistAvailabilityPromise = null;
  });

  aiComposerAssistAvailabilityPromise = run;
  return run;
}

function buildAIComposerAssistFailureResult(input: {
  request: RuntimeAIComposerAssistRequestV1;
  mode: RuntimeAIComposerAssistModeV1;
  reasonCode: RuntimeAIComposerAssistReasonCodeV1;
  targetLang?: string;
  workingLang?: string;
  sourceText?: string;
  contextMessageCount?: number;
  message?: string;
}): RuntimeAIComposerAssistResultV1 {
  return {
    platform: input.request.platform,
    viewId: input.request.viewId,
    accountId: input.request.accountId,
    conversationId: input.request.conversationId,
    mode: input.mode,
    status: 'failed',
    resolvedAt: new Date().toISOString(),
    targetLang: input.targetLang,
    workingLang: input.workingLang,
    sourceText: normalizeRuntimeText(input.sourceText ?? input.request.sourceText) || undefined,
    requestFingerprint: normalizeRuntimeText(input.request.requestFingerprint) || undefined,
    reasonCode: input.reasonCode,
    message: input.message,
    summary: {
      contextMessageCount: Math.max(0, Math.floor(input.contextMessageCount ?? 0))
    }
  };
}

function resolveAIComposerAssistFailureReasonCode(error: unknown): RuntimeAIComposerAssistReasonCodeV1 {
  const message = normalizeRuntimeText(error instanceof Error ? error.message : String(error ?? ''));
  const lower = message.toLowerCase();
  if (!message) {
    return 'request_failed';
  }
  if (message.includes('gateway_not_configured') || message.includes('missing_kt4_gateway_base_url')) {
    return 'gateway_not_configured';
  }
  if (message.includes('runtime_controller_not_found')) {
    return 'runtime_controller_not_found';
  }
  if (message.includes('translation_ai_context_placeholder_response')) {
    return 'placeholder_response';
  }
  if (message.includes('service_not_deployed')) {
    return 'service_not_deployed';
  }
  if (lower.includes('timeout')) {
    return 'request_timeout';
  }
  if (message.includes('translation provider does not support mode')) {
    return 'ai_unavailable';
  }
  if (message.includes('remote_runtime_unavailable')) {
    return 'ai_unavailable';
  }
  return 'request_failed';
}

function buildAIComposerAssistRequestId(input: {
  mode: RuntimeAIComposerAssistModeV1;
  platform: string;
  accountId: string;
  conversationId: string;
  targetLang: string;
  workingLang: string;
  sourceText?: string;
  requestFingerprint?: string;
}) {
  const stableFingerprint = normalizeRuntimeText(input.requestFingerprint) || JSON.stringify({
    mode: input.mode,
    platform: input.platform,
    accountId: input.accountId,
    conversationId: input.conversationId,
    targetLang: input.targetLang,
    workingLang: input.workingLang,
    sourceText: normalizeRuntimeText(input.sourceText)
  });
  const digest = createHash('sha256').update(stableFingerprint).digest('hex').slice(0, 20);
  return ['desktop-ai-composer-assist', input.mode, input.platform, input.accountId, input.conversationId, digest]
    .map((part) => normalizeRuntimeText(part).replace(/[^a-zA-Z0-9:_-]+/g, '_') || 'unknown')
    .join(':');
}

function resolveAIComposerAssistContextText(message: ConversationArchiveQueryConversationMessageRowV1) {
  return resolveAIMessageDisplayContextText(message);
}

async function buildAIComposerAssistContextMessages(input: {
  request: RuntimeAIComposerAssistRequestV1;
  mode: RuntimeAIComposerAssistModeV1;
  sourceText: string;
  targetLang: string;
  workingLang: string;
}) {
  const limit = Math.max(4, Math.min(16, Number(input.request.contextMessageLimit) || 8));
  const sourceText = normalizeRuntimeText(input.sourceText);
  const contextResult = await conversationArchiveRuntime.queryConversationContext({
    platform: input.request.platform,
    accountId: input.request.accountId,
    conversationId: input.request.conversationId,
    messageLimit: limit,
    targetLang: input.mode === 'reply_suggest' ? input.workingLang : input.targetLang,
    mode: input.mode
  }).catch((error) => {
    console.warn('[runtime-bridge] ai composer assist context query failed', {
      platform: input.request.platform,
      accountId: input.request.accountId,
      conversationId: input.request.conversationId,
      mode: input.mode,
      error: error instanceof Error ? error.message : String(error)
    });
    return null;
  });

  const contextMessages = contextResult
    ? [...contextResult.messages]
        .filter((message) => !!resolveAIComposerAssistContextText(message))
        .sort((left, right) => {
          const leftAt = normalizeRuntimeText(left.sentAt || left.updatedAt);
          const rightAt = normalizeRuntimeText(right.sentAt || right.updatedAt);
          if (leftAt !== rightAt) {
            return leftAt.localeCompare(rightAt);
          }
          return normalizeRuntimeText(left.messageId).localeCompare(normalizeRuntimeText(right.messageId));
        })
        .slice(-Math.max(1, limit - (sourceText ? 1 : 0)))
        .map((message) => {
          const direction = message.direction === 'outgoing' ? 'outgoing' : 'incoming';
          return direction + ': ' + resolveAIComposerAssistContextText(message);
        })
        .filter(Boolean)
    : [];

  if (input.mode === 'refine_translate' && sourceText) {
    contextMessages.push('outgoing: ' + sourceText);
  }

  return contextMessages.slice(-limit);
}

function resolveAIComposerAssistReplyPromptText(contextMessages: string[]) {
  const lastIncoming = [...contextMessages]
    .reverse()
    .find((message) => normalizeRuntimeText(message).toLowerCase().startsWith('incoming:'));
  if (lastIncoming) {
    return normalizeRuntimeText(lastIncoming.replace(/^incoming:\s*/i, ''));
  }
  const lastMessage = normalizeRuntimeText(contextMessages[contextMessages.length - 1]);
  if (lastMessage) {
    return lastMessage.replace(/^(incoming|outgoing):\s*/i, '').trim() || lastMessage;
  }
  return '';
}

async function requestAIComposerAssist(
  request: RuntimeAIComposerAssistRequestV1
): Promise<RuntimeAIComposerAssistResultV1> {
  const mode = normalizeAIComposerAssistMode(request.mode);
  const targetLang = normalizeAIComposerAssistLanguage(request.targetLang);
  const workingLang = normalizeAIComposerAssistLanguage(request.workingLang, 'zh-Hans-CN');
  const sourceText = normalizeRuntimeText(request.sourceText);
  const controller = resolveRuntimeInjectionController(request);
  if (!controller) {
    return buildAIComposerAssistFailureResult({
      request,
      mode,
      targetLang,
      workingLang,
      sourceText,
      reasonCode: 'runtime_controller_not_found'
    });
  }
  if (!targetLang) {
    return buildAIComposerAssistFailureResult({
      request,
      mode,
      workingLang,
      sourceText,
      reasonCode: 'target_language_missing'
    });
  }
  if (mode === 'refine_translate' && !sourceText) {
    return buildAIComposerAssistFailureResult({
      request,
      mode,
      targetLang,
      workingLang,
      reasonCode: 'source_text_missing'
    });
  }

  const contextMessages = await buildAIComposerAssistContextMessages({
    request,
    mode,
    sourceText,
    targetLang,
    workingLang
  });
  if (mode === 'reply_suggest' && contextMessages.length === 0) {
    return buildAIComposerAssistFailureResult({
      request,
      mode,
      targetLang,
      workingLang,
      reasonCode: 'context_insufficient'
    });
  }

  const requestId = buildAIComposerAssistRequestId({
    mode,
    platform: request.platform,
    accountId: request.accountId,
    conversationId: request.conversationId,
    targetLang,
    workingLang,
    sourceText,
    requestFingerprint: request.requestFingerprint
  });

  try {
    const response = await requestTranslationWithPipeline(
      {
        requestId,
        conversationId: request.conversationId,
        clientMessageId: requestId,
        provider: 'ai-context',
        mode,
        sourceLang: mode === 'reply_suggest' ? targetLang : workingLang,
        targetLang: mode === 'reply_suggest' ? workingLang : targetLang,
        text: mode === 'reply_suggest' ? resolveAIComposerAssistReplyPromptText(contextMessages) : sourceText,
        contextMessages,
        translationPurpose: 'message_display'
      },
      {
        platform: request.platform as PilotHostBinding['platform'],
        accountId: request.accountId,
        viewId: request.viewId
      }
    );

    if (mode === 'reply_suggest') {
      const draftText = (Array.isArray(response.replySuggestions) ? response.replySuggestions : [])
        .map((item) => normalizeRuntimeText(item))
        .find(Boolean) || '';
      if (!draftText) {
        return buildAIComposerAssistFailureResult({
          request,
          mode,
          targetLang,
          workingLang,
          sourceText,
          contextMessageCount: contextMessages.length,
          reasonCode: 'empty_result'
        });
      }
      return {
        platform: request.platform,
        viewId: request.viewId,
        accountId: request.accountId,
        conversationId: request.conversationId,
        mode,
        status: 'ready',
        resolvedAt: new Date().toISOString(),
        targetLang,
        workingLang,
        draftText,
        provider: response.usage.provider,
        translationId: requestId + ':completed',
        usage: response.usage,
        requestFingerprint: normalizeRuntimeText(request.requestFingerprint) || undefined,
        reasonCode: 'available',
        summary: {
          contextMessageCount: contextMessages.length,
          billableCharCount: response.usage.billableCharCount,
          chargedCharCount: response.usage.chargedCharCount
        }
      };
    }

    const translatedText = normalizeRuntimeText(response.translatedText);
    if (!translatedText) {
      return buildAIComposerAssistFailureResult({
        request,
        mode,
        targetLang,
        workingLang,
        sourceText,
        contextMessageCount: contextMessages.length,
        reasonCode: 'empty_result'
      });
    }
    if (isAIContextPlaceholderText(sourceText, translatedText)) {
      return buildAIComposerAssistFailureResult({
        request,
        mode,
        targetLang,
        workingLang,
        sourceText,
        contextMessageCount: contextMessages.length,
        reasonCode: 'placeholder_response'
      });
    }

    return {
      platform: request.platform,
      viewId: request.viewId,
      accountId: request.accountId,
      conversationId: request.conversationId,
      mode,
      status: 'ready',
      resolvedAt: new Date().toISOString(),
      targetLang,
      workingLang,
      sourceText,
      translatedText,
      provider: response.usage.provider,
      translationId: requestId + ':completed',
      usage: response.usage,
      requestFingerprint: normalizeRuntimeText(request.requestFingerprint) || undefined,
      reasonCode: 'available',
      summary: {
        contextMessageCount: contextMessages.length,
        billableCharCount: response.usage.billableCharCount,
        chargedCharCount: response.usage.chargedCharCount
      }
    };
  } catch (error) {
    console.warn('[runtime-bridge] ai composer assist failed', {
      platform: request.platform,
      accountId: request.accountId,
      conversationId: request.conversationId,
      mode,
      error: error instanceof Error ? error.message : String(error)
    });
    return buildAIComposerAssistFailureResult({
      request,
      mode,
      targetLang,
      workingLang,
      sourceText,
      contextMessageCount: contextMessages.length,
      reasonCode: resolveAIComposerAssistFailureReasonCode(error)
    });
  }
}

async function processConversationEvent(event: ConversationEventV1) {
  if ((event.eventType === 'message.edited' || event.eventType === 'message.deleted') && event.messageId) {
    clearConversationArchiveReusableTranslationCacheForMessage(conversationArchiveReusableTranslationCache, {
      platform: event.platform,
      accountId: event.accountId,
      conversationId: event.conversationId,
      messageId: event.messageId
    });
    clearConversationArchiveGapFillInFlightForMessage(conversationArchiveGapFillInFlight, {
      platform: event.platform,
      accountId: event.accountId,
      conversationId: event.conversationId,
      messageId: event.messageId
    });
  }
  await conversationPipeline.append(event);
  try {
    await conversationArchiveRuntime.append(event);
    if (Array.isArray(event.payload.attachments) && event.payload.attachments.length > 0) {
      await syncConversationAssetRuntimeFromArchiveQueue();
    }
    await enqueueRiskMirrorConversationEvent(event, { flush: false }).catch((error) => {
      riskMirrorSnapshot = {
        status: 'failed',
        lastBatchSize: 0,
        lastError: error instanceof Error ? error.message : 'risk_mirror_enqueue_failed'
      };
      console.warn('[kt4-desktop-client] conversation-risk-mirror-enqueue-failed', {
        eventType: event.eventType,
        conversationId: event.conversationId,
        error: error instanceof Error ? error.message : String(error)
      });
    });
    await enqueuePrivateConversationSyncEvent(event, { flush: false }).catch((error) => {
      privateSyncSnapshot = {
        status: 'failed',
        lastBatchSize: 0,
        lastError: error instanceof Error ? error.message : 'private_chat_sync_enqueue_failed'
      };
      console.warn('[kt4-desktop-client] conversation-private-sync-enqueue-failed', {
        eventType: event.eventType,
        conversationId: event.conversationId,
        error: error instanceof Error ? error.message : String(error)
      });
    });
    void flushRiskMirrorOutbox('live').catch((error) => {
      riskMirrorSnapshot = {
        status: 'failed',
        lastBatchSize: 0,
        lastError: error instanceof Error ? error.message : 'risk_mirror_flush_failed'
      };
      console.warn('[kt4-desktop-client] conversation-risk-mirror-background-flush-failed', {
        eventType: event.eventType,
        conversationId: event.conversationId,
        error: error instanceof Error ? error.message : String(error)
      });
    });
    void flushConversationPrivateSyncOutbox('live').catch((error) => {
      privateSyncSnapshot = {
        status: 'failed',
        lastBatchSize: 0,
        lastError: error instanceof Error ? error.message : 'private_chat_sync_flush_failed'
      };
      console.warn('[kt4-desktop-client] conversation-private-sync-background-flush-failed', {
        eventType: event.eventType,
        conversationId: event.conversationId,
        error: error instanceof Error ? error.message : String(error)
      });
    });
  } catch (error) {
    console.error('[kt4-desktop-client] conversation-archive-append-failed', {
      eventType: event.eventType,
      conversationId: event.conversationId,
      error: error instanceof Error ? error.message : String(error)
    });
  }
  try {
    await privateModeModule.ingest(event);
  } catch (error) {
    privateSyncSnapshot = {
      status: 'failed',
      lastBatchSize: 1,
      lastError: error instanceof Error ? error.message : 'private_mode_ingest_failed'
    };
  }
}

const CONVERSATION_EVENT_BACKGROUND_DEDUPE_TTL_MS = 10 * 60 * 1000;
const conversationEventBackgroundChains = new Map<string, Promise<void>>();
const conversationEventBackgroundDedupeKeys = new Map<string, number>();
let conversationEventBackgroundEnqueuedCount = 0;
let conversationEventBackgroundDuplicateCount = 0;
let conversationEventBackgroundFailedCount = 0;

function buildConversationEventBackgroundQueueKey(event: ConversationEventV1) {
  return [
    event.platform,
    event.accountId,
    event.conversationId
  ].join('|');
}

function buildConversationEventBackgroundDedupeKey(event: ConversationEventV1) {
  return [
    event.platform,
    event.accountId,
    event.conversationId,
    event.messageId ?? event.clientMessageId ?? event.eventId,
    event.eventType
  ].join('|');
}

function pruneConversationEventBackgroundDedupeKeys(nowMs = Date.now()) {
  for (const [key, createdAt] of conversationEventBackgroundDedupeKeys.entries()) {
    if (nowMs - createdAt >= CONVERSATION_EVENT_BACKGROUND_DEDUPE_TTL_MS) {
      conversationEventBackgroundDedupeKeys.delete(key);
    }
  }
}

function enqueueConversationEventForBackgroundProcessing(
  event: ConversationEventV1,
  source: string
) {
  const nowMs = Date.now();
  pruneConversationEventBackgroundDedupeKeys(nowMs);
  const dedupeKey = buildConversationEventBackgroundDedupeKey(event);
  if (conversationEventBackgroundDedupeKeys.has(dedupeKey)) {
    conversationEventBackgroundDuplicateCount += 1;
    return {
      accepted: false,
      reason: 'duplicate',
      enqueuedCount: conversationEventBackgroundEnqueuedCount,
      duplicateCount: conversationEventBackgroundDuplicateCount,
      failedCount: conversationEventBackgroundFailedCount
    };
  }

  conversationEventBackgroundDedupeKeys.set(dedupeKey, nowMs);
  conversationEventBackgroundEnqueuedCount += 1;

  const queueKey = buildConversationEventBackgroundQueueKey(event);
  const previous = conversationEventBackgroundChains.get(queueKey) ?? Promise.resolve();
  const task = previous
    .catch(() => undefined)
    .then(async () => {
      const startedAt = Date.now();
      await processConversationEvent(event);
      const durationMs = Date.now() - startedAt;
      if (durationMs >= 750) {
        console.warn('[kt4-desktop-client] conversation-event-background-slow', {
          source,
          eventType: event.eventType,
          platform: event.platform,
          accountId: event.accountId,
          conversationId: event.conversationId,
          messageId: event.messageId ?? null,
          durationMs
        });
      }
    })
    .catch((error) => {
      conversationEventBackgroundFailedCount += 1;
      console.error('[kt4-desktop-client] conversation-event-background-failed', {
        source,
        eventType: event.eventType,
        platform: event.platform,
        accountId: event.accountId,
        conversationId: event.conversationId,
        messageId: event.messageId ?? null,
        error: error instanceof Error ? error.message : String(error)
      });
    })
    .finally(() => {
      if (conversationEventBackgroundChains.get(queueKey) === task) {
        conversationEventBackgroundChains.delete(queueKey);
      }
    });

  conversationEventBackgroundChains.set(queueKey, task);
  return {
    accepted: true,
    reason: 'queued',
    enqueuedCount: conversationEventBackgroundEnqueuedCount,
    duplicateCount: conversationEventBackgroundDuplicateCount,
    failedCount: conversationEventBackgroundFailedCount
  };
}

async function requestTranslationWithPipeline(request: TranslationArchiveAwareRequest, binding: PilotHostBinding) {
  const sourceText = `${request.text ?? ''}`.trim();
  const hydrationKey = buildConversationArchiveHydrationStateKey({
    platform: binding.platform,
    accountId: binding.accountId,
    conversationId: request.conversationId,
    targetLang: request.targetLang,
    mode: request.mode
  });
  const hydrationInFlight = conversationArchiveHydrationInFlight.get(hydrationKey);
  if (hydrationInFlight) {
    await hydrationInFlight.catch(() => undefined);
  }
  if (!shouldBypassConversationArchiveReusableTranslation(request) && request.messageId && sourceText) {
    const reusableTranslationCacheKey = buildArchiveReusableTranslationCacheKey({
      platform: binding.platform,
      accountId: binding.accountId,
      conversationId: request.conversationId,
      messageId: request.messageId,
      sourceText,
      targetLang: request.targetLang,
      mode: request.mode,
      contextDigest: request.contextDigest,
      translationPurpose: request.translationPurpose
    });
    const cachedReusableTranslation = conversationArchiveReusableTranslationCache.get(reusableTranslationCacheKey);
    const reusableTranslation =
      cachedReusableTranslation ??
      (await conversationArchiveRuntime.findReusableTranslation({
        platform: binding.platform,
        accountId: binding.accountId,
        conversationId: request.conversationId,
        messageId: request.messageId,
        sourceText,
        targetLang: request.targetLang,
        mode: request.mode,
        contextDigest: request.contextDigest,
        translationPurpose: request.translationPurpose
      }).catch((error) => {
        console.warn('[kt4-desktop-client] conversation-archive-translation-reuse-query-failed', {
          platform: binding.platform,
          accountId: binding.accountId,
          conversationId: request.conversationId,
          messageId: request.messageId,
          error: error instanceof Error ? error.message : String(error)
        });
        return null;
      }));

    if (reusableTranslation) {
      if (isReusableAIContextPlaceholderTranslation(sourceText, reusableTranslation)) {
        conversationArchiveReusableTranslationCache.delete(reusableTranslationCacheKey);
      } else {
        conversationArchiveReusableTranslationCache.set(reusableTranslationCacheKey, reusableTranslation);
        return {
          requestId: request.requestId,
          translatedText: reusableTranslation.translatedText,
          detectedSourceLang: reusableTranslation.sourceLang ?? request.sourceLang,
          confidence: 1,
          contextUsed: Boolean(reusableTranslation.contextDigest),
          usage: {
            sourceCharCount: sourceText.length,
            resultCharCount: reusableTranslation.translatedText.length,
            billableCharCount: 0,
            provider: coerceTranslationProviderId(reusableTranslation.provider),
            mode: request.mode,
            latencyMs: 0,
            queueWaitMs: 0,
            providerLatencyMs: 0,
            billingMs: 0,
            totalMs: 0,
            success: true
          }
        };
      }
    }
  }

  await processConversationEvent({
    eventId: `${request.requestId}:requested`,
    conversationId: request.conversationId,
    platform: binding.platform,
    accountId: binding.accountId,
    eventType: 'translation.requested',
    messageId: request.messageId,
    clientMessageId: request.clientMessageId,
    seq: Date.now(),
    occurredAt: new Date().toISOString(),
    payload: {
      requestId: request.requestId,
      provider: request.provider,
      mode: request.mode,
      sourceLang: request.sourceLang,
      targetLang: request.targetLang,
      text: request.text,
      translationPurpose: request.translationPurpose ?? 'gap_fill',
      contextMode: request.contextMode ?? null,
      contextDigest: request.contextDigest ?? null,
      contextMessages: request.contextMessages ?? []
    }
  });

  const result = await translateWithCurrentConsumptionMode(request, 'translation');
  translationSnapshot = translationOrchestrator.snapshot();
  refreshEntitlementAfterChargedTranslation(result, 'desktop-entitlement-after-translation');

  if (
    !shouldBypassConversationArchiveReusableTranslation(request) &&
    request.messageId &&
    sourceText &&
    result.translatedText?.trim()
  ) {
    const reusableTranslationCacheKey = buildArchiveReusableTranslationCacheKey({
      platform: binding.platform,
      accountId: binding.accountId,
      conversationId: request.conversationId,
      messageId: request.messageId,
      sourceText,
      targetLang: request.targetLang,
      mode: request.mode,
      contextDigest: request.contextDigest,
      translationPurpose: request.translationPurpose
    });
    conversationArchiveReusableTranslationCache.set(reusableTranslationCacheKey, {
      translationId: `${request.requestId}:completed`,
      requestId: request.requestId,
      platform: binding.platform,
      accountId: binding.accountId,
      conversationId: request.conversationId,
      messageId: request.messageId,
      sourceText,
      sourceLang: result.detectedSourceLang ?? request.sourceLang ?? null,
      targetLang: request.targetLang,
      translatedText: result.translatedText.trim(),
      provider: result.usage.provider,
      mode: request.mode,
      translationPurpose: request.translationPurpose ?? 'gap_fill',
      contextDigest: request.contextDigest ?? request.contextMessages?.join('\n') ?? null,
      createdAt: new Date().toISOString(),
      reuseKey: buildConversationTranslationReuseKey({
        platform: binding.platform,
        accountId: binding.accountId,
        conversationId: request.conversationId,
        messageId: request.messageId,
        sourceText,
        targetLang: request.targetLang,
        mode: request.mode
      })
    });
  }

  await processConversationEvent({
    eventId: `${request.requestId}:completed`,
    conversationId: request.conversationId,
    platform: binding.platform,
    accountId: binding.accountId,
    eventType: 'translation.completed',
    messageId: request.messageId,
    clientMessageId: request.clientMessageId,
    seq: Date.now() + 1,
    occurredAt: new Date().toISOString(),
    payload: {
      requestId: request.requestId,
      text: request.text,
      sourceLang: request.sourceLang,
      targetLang: request.targetLang,
      detectedSourceLang: result.detectedSourceLang,
      translatedText: result.translatedText,
      provider: result.usage.provider,
      mode: result.usage.mode,
      translationPurpose: request.translationPurpose ?? 'gap_fill',
      billableCharCount: result.usage.billableCharCount,
      contextDigest: request.contextMessages?.join('\n') ?? null
    }
  });

  return result;
}

const persistedPlatformIdentityFingerprints = new Map<string, string>();
const PLATFORM_IDENTITY_AVATAR_UPLOAD_TIMEOUT_MS = 15_000;
const PLATFORM_IDENTITY_AVATAR_MAX_BYTES = 5 * 1024 * 1024;
const platformIdentityAvatarAssetCache = new Map<string, PlatformIdentityAvatarUploadResult>();
const platformIdentityAvatarUploadInflight = new Map<string, Promise<PlatformIdentityAvatarUploadResult | null>>();

interface PlatformIdentityAvatarUploadMaterial {
  content: Buffer;
  contentType: string;
  sizeBytes: number;
  sha256: string;
  fileName: string;
}

interface PlatformIdentityAvatarUploadResult {
  avatarAssetId: string;
  avatarSha256: string;
  avatarUploadedAt: string;
}

function isLocalAvatarMediaUrl(input?: string | null) {
  const normalized = input?.trim();
  return Boolean(
    normalized &&
      normalized.startsWith('kt4-media://avatar/')
  );
}

async function resolvePlatformIdentityAvatarUrl(platform: string, avatarUrl?: string | null, avatarAssetId?: string | null) {
  const normalizedAvatarUrl = avatarUrl?.trim() || '';
  const normalizedAvatarAssetId = avatarAssetId?.trim() || '';
  if (!normalizedAvatarUrl && !normalizedAvatarAssetId) {
    return undefined;
  }

  if (isLocalAvatarMediaUrl(normalizedAvatarUrl)) {
    return normalizedAvatarUrl;
  }

  if (
    !normalizedAvatarAssetId &&
    (platform === 'telegram' || platform === 'telegram-cn') &&
    isTelegramPlaceholderAvatarUrl(normalizedAvatarUrl)
  ) {
    return undefined;
  }

  return avatarCacheRuntime.resolveAvatarUrl({
    avatarAssetId: normalizedAvatarAssetId || undefined,
    avatarUrl: normalizedAvatarUrl
  });
}

function buildPlatformIdentityAssetServiceAuthContext(): AssetServiceAuthContext | null {
  const authSnapshot = authRuntime.snapshot();
  const accessToken = authRuntime.getAccessToken();
  if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId || !accessToken) {
    return null;
  }

  const identity = runtimeIdentityRuntime.snapshot().identity;
  const institutionId =
    identity?.tenantId ??
    authSnapshot.privateRuntime?.tenantId ??
    authSnapshot.userId;
  const teamId = identity?.customerId ?? authSnapshot.privateRuntime?.customerId;

  return {
    accessToken,
    deviceId: authSnapshot.deviceId,
    userId: authSnapshot.userId,
    username: authSnapshot.username,
    tenantId: institutionId,
    institutionId,
    teamId,
    scopeType: authSnapshot.privateRuntime?.enabled ? 'private_institution' : 'member'
  };
}

function inferPlatformIdentityAvatarExtension(contentType: string) {
  switch (contentType.toLowerCase()) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'image/gif':
      return 'gif';
    default:
      return 'bin';
  }
}

function normalizePlatformIdentityAvatarContentType(contentType: string | null | undefined, sourceUrl: string) {
  const normalized = `${contentType ?? ''}`.split(';')[0].trim().toLowerCase();
  if (normalized.startsWith('image/')) {
    return normalized;
  }
  const pathname = (() => {
    try {
      return new URL(sourceUrl).pathname.toLowerCase();
    } catch {
      return sourceUrl.toLowerCase();
    }
  })();
  if (/\.(jpg|jpeg)(?:$|[?#])/.test(pathname)) {
    return 'image/jpeg';
  }
  if (/\.png(?:$|[?#])/.test(pathname)) {
    return 'image/png';
  }
  if (/\.webp(?:$|[?#])/.test(pathname)) {
    return 'image/webp';
  }
  if (/\.gif(?:$|[?#])/.test(pathname)) {
    return 'image/gif';
  }
  return '';
}

function decodePlatformIdentityAvatarDataUrl(sourceUrl: string): PlatformIdentityAvatarUploadMaterial | null {
  const match = sourceUrl.match(/^data:(image\/[a-z0-9.+-]+)(;base64)?,(.*)$/i);
  if (!match) {
    return null;
  }

  const contentType = normalizePlatformIdentityAvatarContentType(match[1], sourceUrl);
  if (!contentType) {
    return null;
  }

  const encoded = match[3] ?? '';
  const content = match[2]
    ? Buffer.from(encoded, 'base64')
    : Buffer.from(decodeURIComponent(encoded), 'utf8');
  if (content.byteLength <= 0 || content.byteLength > PLATFORM_IDENTITY_AVATAR_MAX_BYTES) {
    return null;
  }

  const sha256 = createHash('sha256').update(content).digest('hex');
  return {
    content,
    contentType,
    sizeBytes: content.byteLength,
    sha256,
    fileName: `platform-account-avatar.${inferPlatformIdentityAvatarExtension(contentType)}`
  };
}

async function downloadPlatformIdentityAvatarForUpload(avatarUrl: string): Promise<PlatformIdentityAvatarUploadMaterial | null> {
  const normalizedAvatarUrl = avatarUrl.trim();
  if (!normalizedAvatarUrl || isLocalAvatarMediaUrl(normalizedAvatarUrl)) {
    return null;
  }

  if (/^data:image\//i.test(normalizedAvatarUrl)) {
    return decodePlatformIdentityAvatarDataUrl(normalizedAvatarUrl);
  }

  if (!/^https?:\/\//i.test(normalizedAvatarUrl)) {
    return null;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PLATFORM_IDENTITY_AVATAR_UPLOAD_TIMEOUT_MS);
  try {
    const response = await fetch(normalizedAvatarUrl, {
      signal: controller.signal,
      headers: {
        Accept: 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8'
      }
    });
    if (!response.ok) {
      throw new Error(`avatar_download_http_${response.status}`);
    }
    const contentType = normalizePlatformIdentityAvatarContentType(response.headers.get('content-type'), normalizedAvatarUrl);
    if (!contentType) {
      throw new Error('avatar_content_type_invalid');
    }
    const content = Buffer.from(await response.arrayBuffer());
    if (content.byteLength <= 0 || content.byteLength > PLATFORM_IDENTITY_AVATAR_MAX_BYTES) {
      throw new Error('avatar_size_invalid');
    }
    const sha256 = createHash('sha256').update(content).digest('hex');
    return {
      content,
      contentType,
      sizeBytes: content.byteLength,
      sha256,
      fileName: `platform-account-avatar.${inferPlatformIdentityAvatarExtension(contentType)}`
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function uploadPlatformIdentityAvatarAsset(
  binding: PilotHostBinding,
  avatarUrl?: string | null
): Promise<PlatformIdentityAvatarUploadResult | null> {
  const normalizedAvatarUrl = avatarUrl?.trim() || '';
  if (!normalizedAvatarUrl || isLocalAvatarMediaUrl(normalizedAvatarUrl)) {
    return null;
  }

  const auth = buildPlatformIdentityAssetServiceAuthContext();
  if (!auth) {
    return null;
  }

  let material: PlatformIdentityAvatarUploadMaterial | null = null;
  try {
    material = await downloadPlatformIdentityAvatarForUpload(normalizedAvatarUrl);
  } catch (error) {
    console.warn('[platform-identity-avatar] download failed', {
      platform: binding.platform,
      accountId: binding.accountId,
      error: error instanceof Error ? error.message : String(error)
    });
    return null;
  }
  if (!material) {
    return null;
  }
  const avatarMaterial = material;

  const accountId = binding.accountId?.trim() || binding.instanceId?.trim() || 'platform-account';
  const cacheKey = [
    auth.userId ?? 'anonymous',
    binding.platform,
    accountId,
    avatarMaterial.sha256
  ].join(':');
  const cached = platformIdentityAvatarAssetCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const inFlight = platformIdentityAvatarUploadInflight.get(cacheKey);
  if (inFlight) {
    return inFlight;
  }

  const uploadTask = (async (): Promise<PlatformIdentityAvatarUploadResult | null> => {
    try {
      const uploadSession = await assetClient.createUploadSession(
        {
          platform: binding.platform,
          instanceId: binding.instanceId?.trim() || accountId,
          accountId,
          conversationId: 'platform-account-avatar',
          kind: 'avatar',
          purpose: 'platform_account_avatar',
          preferredUploadMode: 'auto',
          businessRefType: 'platform_account_avatar',
          businessRefId: `${binding.platform}:${accountId}`,
          mimeType: avatarMaterial.contentType,
          fileName: avatarMaterial.fileName,
          sizeBytes: avatarMaterial.sizeBytes,
          sha256: avatarMaterial.sha256
        },
        auth,
        buildCorrelationId('platform-avatar-session')
      );
      const uploadMode = uploadSession.uploadMode === 'direct' ? 'direct' : 'proxy';
      await assetClient.uploadObject(
        uploadSession.uploadSessionId,
        {
          uploadMode,
          uploadUrl: uploadSession.uploadUrl,
          uploadHeaders: uploadSession.uploadHeaders,
          content: avatarMaterial.content as unknown as BodyInit,
          contentType: avatarMaterial.contentType,
          contentLength: avatarMaterial.sizeBytes,
          sha256: avatarMaterial.sha256
        },
        auth,
        buildCorrelationId('platform-avatar-upload')
      );
      const completion = await assetClient.completeUploadSession(
        uploadSession.uploadSessionId,
        {
          objectKey: uploadSession.objectKey ?? '',
          sizeBytes: avatarMaterial.sizeBytes,
          sha256: avatarMaterial.sha256
        },
        auth,
        buildCorrelationId('platform-avatar-complete')
      );
      const result: PlatformIdentityAvatarUploadResult = {
        avatarAssetId: completion.assetId,
        avatarSha256: avatarMaterial.sha256,
        avatarUploadedAt: new Date().toISOString()
      };
      platformIdentityAvatarAssetCache.set(cacheKey, result);
      return result;
    } catch (error) {
      console.warn('[platform-identity-avatar] asset upload failed', {
        platform: binding.platform,
        accountId,
        error: error instanceof Error ? error.message : String(error)
      });
      return null;
    } finally {
      platformIdentityAvatarUploadInflight.delete(cacheKey);
    }
  })();

  platformIdentityAvatarUploadInflight.set(cacheKey, uploadTask);
  return uploadTask;
}

async function reconcilePersistedPlatformAvatarCache(userId: string) {
  const snapshot = localPersistenceRuntime.snapshot();
  const instances = snapshot.instances.filter((instance) => instance.userId === userId && !instance.archivedAt);

  for (const instance of instances) {
    const currentAvatarUrl = instance.cachedAvatarUrl?.trim() || null;
    if (!currentAvatarUrl) {
      continue;
    }

    const nextAvatarUrl = (await resolvePlatformIdentityAvatarUrl(instance.platform, currentAvatarUrl)) ?? null;
    if (nextAvatarUrl === currentAvatarUrl) {
      continue;
    }

    await localPersistenceRuntime.updatePlatformInstance({
      userId,
      instanceId: instance.instanceId,
      displayName: instance.displayName,
      cachedAvatarUrl: nextAvatarUrl
    });
  }
}

function scheduleCurrentUserAvatarCacheMaintenance(userId?: string | null) {
  if (!userId) {
    return;
  }

  void avatarCacheRuntime.pruneCurrentScope().catch((error) => {
    console.warn('[avatar-cache] prune current scope failed', {
      userId,
      error: error instanceof Error ? error.message : String(error)
    });
  });

  void reconcilePersistedPlatformAvatarCache(userId).catch((error) => {
    console.warn('[avatar-cache] reconcile persisted platform avatars failed', {
      userId,
      error: error instanceof Error ? error.message : String(error)
    });
  });
}

function isPlausibleWhatsAppPersistedDisplayName(value: string) {
  const text = value.trim().replace(/\s+/g, ' ');
  if (!text || text.length > 80) {
    return false;
  }
  if (/[\u0000-\u001f\u007f]/.test(text)) {
    return false;
  }
  const lower = text.toLowerCase();
  if (
    lower === 'true' ||
    lower === 'false' ||
    lower === 'null' ||
    lower === 'undefined' ||
    isJsonObjectLikeText(text) ||
    /^(name|your name|profile|about|status|phone|whatsapp|theme|light|dark|system|default|auto)$/.test(lower) ||
    /^(姓名|名字|个人资料|关于|状态|电话)$/.test(text) ||
    /^https?:\/\//i.test(text) ||
    /^[a-z]{2,3}(-[a-z0-9]{2,8})+$/i.test(text) ||
    /^[a-z0-9+/=]{12,}$/i.test(text) ||
    /^[{}[\]",:.\d\s-]+$/.test(text) ||
    /^\+?\d[\d\s().-]{4,}$/.test(text)
  ) {
    return false;
  }
  return /[\p{L}\p{N}]/u.test(text);
}

function isJsonObjectLikeText(value: string) {
  const text = value.trim();
  if (!/^[{\[]/.test(text)) {
    return false;
  }
  try {
    const parsed = JSON.parse(text);
    return !!parsed && typeof parsed === 'object';
  } catch {
    return false;
  }
}

function normalizeObservedPlatformDisplayName(
  platform: string,
  ...values: Array<string | undefined | null>
) {
  for (const value of values) {
    const normalized = value?.trim().replace(/\s+/g, ' ');
    if (!normalized) {
      continue;
    }
    if (platform === 'whatsapp' && !isPlausibleWhatsAppPersistedDisplayName(normalized)) {
      continue;
    }
    return normalized;
  }
  return undefined;
}

function shouldClearCachedPlatformDisplayName(platform: string, value?: string | null) {
  const normalized = value?.trim();
  return Boolean(platform === 'whatsapp' && normalized && !isPlausibleWhatsAppPersistedDisplayName(normalized));
}

function readObservedIdentityRawString(raw: Record<string, unknown> | undefined, key: string) {
  const value = raw?.[key];
  return typeof value === 'string' ? value.trim() : '';
}

function isObservedIdentityAvatarTrusted(platform: string, raw: Record<string, unknown> | undefined) {
  if (raw?.pilot === true) {
    return true;
  }

  const source = readObservedIdentityRawString(raw, 'source');
  if (platform === 'telegram' || platform === 'telegram-cn') {
    return source === 'workspace-identity-probe' || source === 'transport-signal' || source === 'telegram-auth-state';
  }

  if (platform === 'whatsapp') {
    if (source !== 'whatsapp-auth-state' || raw?.avatarTrusted !== true) {
      return false;
    }
    const avatarSource = readObservedIdentityRawString(raw, 'avatarSource');
    return (
      avatarSource === 'whatsapp-store' ||
      avatarSource === 'account-navbar-photo' ||
      avatarSource === 'profile-pushname' ||
      avatarSource === 'profile-home' ||
      avatarSource === 'profile-panel'
    );
  }

  return false;
}

function sanitizeObservedIdentityForPlatform(
  platform: string,
  identity?: HostPluginObservedIdentitySnapshot
) {
  if (!identity) {
    return identity;
  }
  if (platform !== 'whatsapp') {
    return identity;
  }
  const next = { ...identity };
  if (next.displayName && !isPlausibleWhatsAppPersistedDisplayName(next.displayName)) {
    delete next.displayName;
  }
  return next;
}

async function persistObservedPlatformIdentity(
  binding: PilotHostBinding,
  input: {
    uid?: string;
    displayName?: string;
    avatarUrl?: string;
    raw?: Record<string, unknown>;
  }
) {
  const instanceId = binding.instanceId?.trim();
  if (!instanceId) {
    return;
  }

  const authSnapshot = authRuntime.snapshot();
  if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
    return;
  }

  const instance = localPersistenceRuntime.resolvePlatformInstance({
    userId: authSnapshot.userId,
    instanceId
  });
  if (!instance || instance.archivedAt) {
    return;
  }

  const raw = input.raw && typeof input.raw === 'object' ? input.raw : undefined;
  const observedDisplayName = normalizeObservedPlatformDisplayName(
    binding.platform,
    input.displayName,
    typeof raw?.username === 'string' ? raw.username : undefined
  );
  const nextDisplayName = observedDisplayName;
  const shouldClearCachedDisplayName = !nextDisplayName && shouldClearCachedPlatformDisplayName(
    binding.platform,
    instance.cachedDisplayName
  );
  const nextUid =
    input.uid?.trim() ||
    (typeof raw?.username === 'string' && raw.username.trim()
      ? raw.username.trim()
      : typeof raw?.phone === 'string' && raw.phone.trim()
        ? raw.phone.trim()
        : undefined);
  const isAvatarTrusted = isObservedIdentityAvatarTrusted(binding.platform, raw);
  const hasAvatarInput = isAvatarTrusted && typeof input.avatarUrl === 'string' && input.avatarUrl.trim().length > 0;
  const nextAvatarUrl = hasAvatarInput
    ? (await resolvePlatformIdentityAvatarUrl(binding.platform, input.avatarUrl)) ?? null
    : undefined;

  if (!nextDisplayName && !nextUid && nextAvatarUrl === undefined && !shouldClearCachedDisplayName) {
    return;
  }

  const nextCachedDisplayName = nextDisplayName ?? (shouldClearCachedDisplayName ? null : undefined);
  const nextFingerprint = [
    nextCachedDisplayName === undefined ? instance.cachedDisplayName ?? '' : nextCachedDisplayName ?? '',
    nextUid ?? instance.cachedUid ?? '',
    nextAvatarUrl ?? instance.cachedAvatarUrl ?? ''
  ].join('|');
  const fingerprintKey = `${authSnapshot.userId}:${instanceId}`;
  if (persistedPlatformIdentityFingerprints.get(fingerprintKey) === nextFingerprint) {
    return;
  }

  persistedPlatformIdentityFingerprints.set(fingerprintKey, nextFingerprint);

  await localPersistenceRuntime.updatePlatformInstance({
    userId: authSnapshot.userId,
    instanceId,
    displayName: instance.displayName,
    cachedDisplayName: nextCachedDisplayName,
    cachedUid: nextUid,
    cachedAvatarUrl: nextAvatarUrl
  });
}

function mapObservedAuthStateToInstanceStatus(
  authState?: PluginAuthStateV1
): DesktopPlatformInstanceV1['status'] | null {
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
}

async function persistObservedPlatformAuthState(
  binding: PilotHostBinding,
  authState?: PluginAuthStateV1
) {
  const instanceId = binding.instanceId?.trim();
  if (!instanceId) {
    return;
  }

  const nextStatus = mapObservedAuthStateToInstanceStatus(authState);
  if (!nextStatus) {
    return;
  }

  const authSnapshot = authRuntime.snapshot();
  if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
    return;
  }

  const instance = localPersistenceRuntime.resolvePlatformInstance({
    userId: authSnapshot.userId,
    instanceId
  });
  if (!instance || instance.archivedAt || instance.status === nextStatus) {
    return;
  }
  // Page teardown can emit a transient logged_out signal; keep the persisted session recoverable.
  if (instance.status === 'authenticated' && nextStatus === 'initialized') {
    return;
  }

  await localPersistenceRuntime.updatePlatformInstance({
    userId: authSnapshot.userId,
    instanceId,
    displayName: instance.displayName,
    status: nextStatus
  });
}

function createPilotHostApi(binding: PilotHostBinding): PluginHostApiV1 {
  const storage = new Map<string, unknown>();
  let lastConversationArchiveHydrationFingerprint: string | null = null;
  let outgoingPrepareSeq = Date.now();

  async function hydrateConversationArchiveHistory(currentConversation: TelegramConversationSnapshotV1 | undefined) {
    const conversationId = currentConversation?.conversationId?.trim();
    if (!conversationId) {
      lastConversationArchiveHydrationFingerprint = null;
      lastConversationArchiveHydrationState = null;
      return;
    }

    const targetLang = resolveConversationArchiveTargetLang();
    const mode = resolveConversationArchiveTranslationMode(binding.platform);
    const hydrationFingerprint = buildConversationArchiveHydrationStateKey({
      platform: binding.platform,
      accountId: binding.accountId,
      conversationId,
      targetLang,
      mode
    });
    if (lastConversationArchiveHydrationFingerprint === hydrationFingerprint) {
      return;
    }
    lastConversationArchiveHydrationFingerprint = hydrationFingerprint;

    let archiveResult: ConversationArchiveOpenConversationResultV1;
    try {
      archiveResult = await conversationArchiveRuntime.openConversation({
        platform: binding.platform,
        accountId: binding.accountId,
        conversationId,
        recentMessageLimit: 200,
        historicalTranslationLimit: 100,
        targetLang,
        mode
      });
    } catch (error) {
      console.warn('[kt4-desktop-client] conversation-archive-open-conversation-failed', {
        platform: binding.platform,
        accountId: binding.accountId,
        conversationId,
        error: error instanceof Error ? error.message : String(error)
      });
      lastConversationArchiveHydrationState = {
        platform: binding.platform,
        accountId: binding.accountId,
        conversationId,
        targetLang,
        mode,
        recentMessageCount: 0,
        itemCount: 0,
        archivedTranslationCount: 0,
        messageLatestTranslationCount: 0,
        gapFillRequestCount: 0,
        messageDisplayPrewarmCount: 0,
        messageDisplayPrewarmReadyCount: 0,
        messageDisplayPrewarmSkippedCount: 0,
        messageDisplayPrewarmError: null,
        hydratedAt: new Date().toISOString(),
        lastError: error instanceof Error ? error.message : String(error)
      };
      return;
    }

    for (const item of archiveResult.items) {
      const reusableTranslation = createArchiveReusableTranslationFromOpenConversationItem(item, targetLang, mode);
      if (!reusableTranslation) {
        continue;
      }
      if (isReusableAIContextPlaceholderTranslation(item.message.sourceText, reusableTranslation)) {
        continue;
      }
      const cacheKey = buildArchiveReusableTranslationCacheKey({
        platform: binding.platform,
        accountId: binding.accountId,
        conversationId,
        messageId: item.message.messageId,
        sourceText: item.message.sourceText,
        targetLang,
        mode
      });
      conversationArchiveReusableTranslationCache.set(cacheKey, reusableTranslation);
    }

    const requests = buildConversationArchiveGapFillTranslationRequests({
      result: archiveResult,
      conversationTitle: currentConversation?.title
    });
    lastConversationArchiveHydrationState = {
      platform: binding.platform,
      accountId: binding.accountId,
      conversationId,
      targetLang,
      mode,
      recentMessageCount: archiveResult.recentMessages.length,
      itemCount: archiveResult.items.length,
      archivedTranslationCount: archiveResult.items.filter((item) => Boolean(item.reusableTranslation)).length,
      messageLatestTranslationCount: archiveResult.items.filter(
        (item) => item.translationResolution === 'message_latest'
      ).length,
      gapFillRequestCount: requests.length,
      messageDisplayPrewarmCount: 0,
      messageDisplayPrewarmReadyCount: 0,
      messageDisplayPrewarmSkippedCount: 0,
      messageDisplayPrewarmError: null,
      hydratedAt: new Date().toISOString(),
      lastError: null
    };
    const messageDisplayPrewarmItems = archiveResult.items
      .filter((item) => item.message.direction === 'outgoing' && item.message.messageState !== 'deleted')
      .slice(0, 200)
      .map((item) => ({
        messageId: item.message.messageId,
        clientMessageId: item.message.clientMessageId ?? undefined,
        direction: 'outgoing' as const,
        observedText:
          `${item.message.deliveredText ?? ''}`.trim() ||
          `${item.message.translatedTextLatest ?? ''}`.trim() ||
          `${item.message.sourceText ?? ''}`.trim(),
        sourceText: `${item.message.sourceText ?? ''}`.trim() || undefined,
        translatedText: `${item.message.translatedTextLatest ?? ''}`.trim() || undefined,
        deliveredText: `${item.message.deliveredText ?? ''}`.trim() || undefined,
        sourceLang: `${item.message.sourceLangDetected ?? ''}`.trim() || undefined,
        detectedSourceLang: `${item.message.sourceLangDetected ?? ''}`.trim() || undefined,
        targetLang: `${item.message.translatedTargetLangLatest ?? ''}`.trim() || undefined,
        deliveredLang: `${item.message.deliveredLang ?? ''}`.trim() || undefined,
        translationStatus: `${item.message.translationStatusLatest ?? ''}`.trim() || undefined,
        deliveryStatus: `${item.message.deliveryStatusLatest ?? ''}`.trim() || undefined,
        sentAt: `${item.message.sentAt ?? ''}`.trim() || undefined
      }))
      .filter((item) => item.observedText || item.sourceText);
    if (messageDisplayPrewarmItems.length) {
      try {
        const prewarmResult = await messageDisplayTranslationResolver.resolve({
          platform: binding.platform,
          viewId: binding.viewId ?? '',
          accountId: binding.accountId,
          conversationId,
          targetLang,
          mode,
          occurredAt: new Date().toISOString(),
          items: messageDisplayPrewarmItems
        }, { awaitQueued: false });
        lastConversationArchiveHydrationState.messageDisplayPrewarmCount = messageDisplayPrewarmItems.length;
        lastConversationArchiveHydrationState.messageDisplayPrewarmReadyCount = prewarmResult.summary.readyCount;
        lastConversationArchiveHydrationState.messageDisplayPrewarmSkippedCount = prewarmResult.summary.skippedCount;
      } catch (error) {
        lastConversationArchiveHydrationState.messageDisplayPrewarmCount = messageDisplayPrewarmItems.length;
        lastConversationArchiveHydrationState.messageDisplayPrewarmError =
          error instanceof Error ? error.message : String(error);
        console.warn('[kt4-desktop-client] conversation-message-display-prewarm-failed', {
          platform: binding.platform,
          accountId: binding.accountId,
          conversationId,
          error: error instanceof Error ? error.message : String(error)
        });
      }
    }
    for (const request of requests) {
      if (conversationArchiveGapFillInFlight.has(request.requestId)) {
        continue;
      }
      conversationArchiveGapFillInFlight.add(request.requestId);
      void requestTranslationWithPipeline(request, binding)
        .catch((error) => {
          console.warn('[kt4-desktop-client] conversation-archive-gap-fill-failed', {
            platform: binding.platform,
            accountId: binding.accountId,
            conversationId,
            messageId: request.messageId,
            error: error instanceof Error ? error.message : String(error)
          });
        })
        .finally(() => {
          conversationArchiveGapFillInFlight.delete(request.requestId);
        });
    }
  }

  async function log(level: 'debug' | 'info' | 'warn' | 'error', message: string, extra?: Record<string, unknown>) {
    console[level](`[kt4-desktop-client][plugin] ${message}`, extra ?? {});
  }

  async function emitConversationEvent(event: ConversationEventV1) {
    const result = enqueueConversationEventForBackgroundProcessing(event, 'runtime-emit');
    console.info('[kt4-desktop-client] conversation-event-queued', {
      eventType: event.eventType,
      platform: event.platform,
      accountId: event.accountId,
      conversationId: event.conversationId,
      messageId: event.messageId ?? null,
      accepted: result.accepted,
      reason: result.reason,
      enqueuedCount: result.enqueuedCount,
      duplicateCount: result.duplicateCount,
      failedCount: result.failedCount
    });
  }

  async function requestTranslation(request: TranslationRequestV1) {
    return requestTranslationWithPipeline(request, binding);
  }

  async function requestSendGate(event: ConversationEventV1): Promise<SendGateDecisionV1> {
    await syncPrivateServiceContext();
    const privateDecision = await privateModeModule.decideSendGate(event);
    if (!privateDecision.allowed) {
      return privateDecision;
    }
    const riskDecision = await evaluatePrivateRiskSendGate(event);
    if (riskDecision && !riskDecision.allowed) {
      return riskDecision;
    }
    const pipelineDecision = await conversationPipeline.decideOutgoing(event);
    if (!pipelineDecision.allowed || pipelineDecision.reasonCode) {
      return pipelineDecision;
    }
    return riskDecision ?? privateDecision;
  }

  async function resolveOutgoingPrepareTargetLang(request: RuntimeOutgoingPrepareRequestV1) {
    const explicitTargetLang =
      normalizePreviewLanguageCode(request.targetLang) ?? `${request.targetLang ?? ''}`.trim();
    if (explicitTargetLang && explicitTargetLang !== 'auto') {
      return explicitTargetLang;
    }

    const context = await resolveConversationTranslationPreviewContextForRuntime(request).catch((error) => {
      console.warn('[kt4-desktop-client] outgoing-prepare-target-context-failed', {
        platform: request.platform,
        accountId: request.accountId,
        conversationId: request.conversationId,
        error: error instanceof Error ? error.message : String(error)
      });
      return null;
    });

    const contextTargetLang =
      normalizePreviewLanguageCode(context?.targetLang) ?? `${context?.targetLang ?? ''}`.trim();
    return contextTargetLang && contextTargetLang !== 'auto' ? contextTargetLang : undefined;
  }

  async function prepareOutgoing(
    request: RuntimeOutgoingPrepareRequestV1
  ): Promise<RuntimeOutgoingPrepareResultV1> {
    const selectedProvider =
      request.provider ?? coerceSelectedLocalTranslationProviderId(
        translationOrchestrator.snapshot().selectedPrimaryProvider
      );
    const targetLang = await resolveOutgoingPrepareTargetLang(request);

    return prepareOutgoingMessageWithTranslation({
      request: {
        ...request,
        targetLang,
        provider: selectedProvider
      },
      provider: selectedProvider,
      appendEvent: processConversationEvent,
      async translate(translationRequest) {
        try {
          const result = await translateWithCurrentConsumptionMode(translationRequest, 'outgoing-translation');
          refreshEntitlementAfterChargedTranslation(result, 'desktop-entitlement-after-outgoing-translation');
          return result;
        } finally {
          translationSnapshot = translationOrchestrator.snapshot();
        }
      },
      decideSendGate: requestSendGate,
      now: () => new Date().toISOString(),
      nextSeq: () => {
        outgoingPrepareSeq += 1;
        return outgoingPrepareSeq;
      }
    });
  }

  return {
    session: {
      async getActive() {
        return {
          deviceId: runtimeContext.identity.deviceId,
          platform: binding.platform,
          runtimeMode: runtimeContext.options.runtimeMode,
          viewId: binding.viewId ?? `${binding.platform}-pilot-view`,
          accountId: binding.accountId,
          sessionId: binding.sessionId ?? `${binding.platform}-pilot-session`,
          workspaceSessionId: binding.workspaceSessionId,
          partitionKey: binding.partitionKey,
          sourceUrl: binding.sourceUrl,
          authState: 'logged_in'
        };
      },
    async updateState(input) {
      const extra = input.extra && typeof input.extra === 'object' ? input.extra : undefined;
      const sessionSignalType =
        typeof extra?.sessionSignalType === 'string' ? extra.sessionSignalType : undefined;
      const inputSignalType =
        typeof extra?.inputSignalType === 'string' ? extra.inputSignalType : undefined;
      const effectiveAuthState =
        input.authState ??
        (sessionSignalType === 'session_snapshot' || inputSignalType === 'input_ready'
          ? 'logged_in'
          : undefined);

      let currentConversation: TelegramConversationSnapshotV1 | undefined;
	      if (sessionSignalType === 'session_snapshot') {
	          currentConversation = {
	            conversationId: input.conversationId ?? '',
	            peerId: typeof extra?.peerId === 'string' ? extra.peerId : '',
	            title: typeof extra?.title === 'string' ? extra.title : '',
	            avatarUrl: typeof extra?.avatarUrl === 'string' ? extra.avatarUrl : undefined,
	            avatarInitials: typeof extra?.avatarInitials === 'string' ? extra.avatarInitials : undefined,
	            avatarColor: typeof extra?.avatarColor === 'string' ? extra.avatarColor : undefined,
	            firstVisibleMessageDate:
	              typeof extra?.firstVisibleMessageDate === 'string' ? extra.firstVisibleMessageDate : undefined,
	            kind:
	              extra?.kind === 'user' ||
	              extra?.kind === 'group' ||
              extra?.kind === 'channel' ||
              extra?.kind === 'bot'
                ? extra.kind
                : 'user',
            unreadCount: typeof extra?.unreadCount === 'number' ? extra.unreadCount : undefined,
            pinned: typeof extra?.pinned === 'boolean' ? extra.pinned : undefined
          };
        }

        mergeObservedPlatformState(binding.platform, {
          accountId: input.accountId ?? binding.accountId,
          authState: effectiveAuthState,
          authObservation:
            effectiveAuthState || (extra && typeof extra.confidence === 'number')
              ? {
                  source:
                    typeof extra?.transportSignalType === 'string'
                      ? 'transport'
                      : sessionSignalType === 'session_snapshot' || inputSignalType === 'input_ready'
                        ? 'dom'
                        : 'runtime',
                  confidence:
                    typeof extra?.confidence === 'number' ? extra.confidence : undefined,
                  sourceRuleIds: Array.isArray(extra?.sourceRuleIds)
                    ? extra.sourceRuleIds.filter(
                        (value): value is string => typeof value === 'string'
                      )
                    : undefined,
                  observedAt: new Date().toISOString()
                }
              : undefined,
          conversationId: input.conversationId,
          activeConversationId: input.activeConversationId,
          unreadCount: input.unreadCount,
          isReady: input.isReady,
          currentConversation,
          conversationObservation:
            sessionSignalType === 'session_snapshot'
              ? {
                  source: 'dom',
                  confidence:
                    typeof extra?.confidence === 'number' ? extra.confidence : undefined,
                  sourceSignals: Array.isArray(extra?.sourceSignals)
                    ? extra.sourceSignals.filter(
                        (value): value is string => typeof value === 'string'
                      )
                    : undefined,
                  observedAt: new Date().toISOString()
                }
              : undefined,
          inputReady:
            inputSignalType === 'input_ready'
              ? {
                  selector: typeof extra?.selector === 'string' ? extra.selector : undefined,
                  inputKind:
                    extra?.inputKind === 'contenteditable' ||
                    extra?.inputKind === 'textarea' ||
                    extra?.inputKind === 'plaintext'
                      ? extra.inputKind
                      : undefined
                }
              : undefined,
          inputObservation:
            inputSignalType === 'input_ready'
              ? {
                  source: 'dom',
                  confidence:
                    typeof extra?.confidence === 'number' ? extra.confidence : undefined,
                  sourceSignals: Array.isArray(extra?.sourceSignals)
                    ? extra.sourceSignals.filter(
                        (value): value is string => typeof value === 'string'
                      )
                    : undefined,
                  observedAt: new Date().toISOString()
                }
              : undefined
        });
        if (sessionSignalType === 'session_snapshot') {
          const conversationId = currentConversation?.conversationId?.trim();
          if (conversationId) {
            const hydrationKey = buildConversationArchiveHydrationStateKey({
              platform: binding.platform,
              accountId: binding.accountId,
              conversationId,
              targetLang: resolveConversationArchiveTargetLang(),
              mode: resolveConversationArchiveTranslationMode(binding.platform)
            });
            const hydrationPromise = hydrateConversationArchiveHistory(currentConversation).finally(() => {
              if (conversationArchiveHydrationInFlight.get(hydrationKey) === hydrationPromise) {
                conversationArchiveHydrationInFlight.delete(hydrationKey);
              }
            });
            conversationArchiveHydrationInFlight.set(hydrationKey, hydrationPromise);
            void hydrationPromise;
          } else {
            void hydrateConversationArchiveHistory(currentConversation);
          }
        }
        await persistObservedPlatformAuthState(binding, effectiveAuthState);
        await log('debug', 'session state updated', { ...input });
      }
    },
    identity: {
      async upsert(input) {
        const raw = input.raw && typeof input.raw === 'object' ? input.raw : undefined;
        const isAvatarTrusted = isObservedIdentityAvatarTrusted(binding.platform, raw);
        const inputRecord = input as typeof input & {
          avatarAssetId?: string;
          avatarSha256?: string;
          avatarUploadedAt?: string;
        };
        const providedAvatarAssetId = typeof inputRecord.avatarAssetId === 'string' ? inputRecord.avatarAssetId.trim() : '';
        const uploadedAvatar = isAvatarTrusted && !providedAvatarAssetId
          ? await uploadPlatformIdentityAvatarAsset(binding, input.avatarUrl)
          : null;
        const avatarAssetId = uploadedAvatar?.avatarAssetId ?? providedAvatarAssetId;
        const localizedAvatarUrl = isAvatarTrusted
          ? await resolvePlatformIdentityAvatarUrl(binding.platform, input.avatarUrl, avatarAssetId)
          : undefined;
        const displayName = normalizeObservedPlatformDisplayName(binding.platform, input.displayName);
        const avatarSha256 = uploadedAvatar?.avatarSha256 ?? (typeof inputRecord.avatarSha256 === 'string' ? inputRecord.avatarSha256.trim() : '');
        const avatarUploadedAt =
          uploadedAvatar?.avatarUploadedAt ??
          (typeof inputRecord.avatarUploadedAt === 'string' ? inputRecord.avatarUploadedAt.trim() : '');
        const identityPatch: HostPluginObservedIdentitySnapshot & {
          avatarAssetId?: string;
          avatarSha256?: string;
          avatarUploadedAt?: string;
        } = {
          accountId: input.accountId,
          uid: input.uid,
          displayName,
          fetchedAt: input.fetchedAt,
          username: typeof raw?.username === 'string' ? raw.username : undefined,
          phone: typeof raw?.phone === 'string' ? raw.phone : undefined
        };
        if (localizedAvatarUrl) {
          identityPatch.avatarUrl = localizedAvatarUrl;
        }
        if (avatarAssetId) {
          identityPatch.avatarAssetId = avatarAssetId;
        }
        if (avatarSha256) {
          identityPatch.avatarSha256 = avatarSha256;
        }
        if (avatarUploadedAt) {
          identityPatch.avatarUploadedAt = avatarUploadedAt;
        }
        mergeObservedPlatformState(binding.platform, {
          accountId: input.accountId,
          identity: identityPatch,
          identityObservation: {
            source: raw?.source === 'transport-signal' ? 'transport' : 'runtime',
            confidence: typeof raw?.confidence === 'number' ? raw.confidence : undefined,
            sourceRuleIds: Array.isArray(raw?.sourceRuleIds)
              ? raw.sourceRuleIds.filter((value): value is string => typeof value === 'string')
              : undefined,
            observedAt: input.fetchedAt ?? new Date().toISOString()
          }
        });
        await persistObservedPlatformIdentity(binding, {
          uid: input.uid,
          displayName,
          avatarUrl: localizedAvatarUrl,
          raw: raw
            ? {
                ...raw,
                avatarAssetId: avatarAssetId || undefined,
                avatarSha256: avatarSha256 || undefined,
                avatarUploadedAt: avatarUploadedAt || undefined
              }
            : raw
        });
        if (binding.platform === 'whatsapp' || binding.platform === 'telegram') {
          const scopedAccountId = buildContactProfileScopedAccountId(binding.platform, binding.accountId);
          void contactProfileRuntime.upsertAccountSnapshot(
            scopedAccountId,
            buildRuntimeContactProfileAccountSnapshot({
              platform: binding.platform,
              viewId: binding.viewId ?? binding.accountId,
              accountId: binding.accountId
            })
          ).catch((error) => {
            console.warn('[platform-identity] contact profile account snapshot sync failed', {
              platform: binding.platform,
              accountId: binding.accountId,
              error: error instanceof Error ? error.message : String(error)
            });
          });
        }
        await log('debug', 'identity updated', {
          ...input,
          avatarAssetId: avatarAssetId || undefined,
          avatarSha256: avatarSha256 || undefined,
          avatarUploadedAt: avatarUploadedAt || undefined,
          raw: input.raw ? { present: true } : undefined
        });
      }
    },
    conversation: {
      async emit(event) {
        return emitConversationEvent(event);
      }
    },
    outgoing: {
      async prepare(input) {
        return prepareOutgoing(input);
      }
    },
    sendGate: {
      async evaluate(event) {
        return requestSendGate(event);
      }
    },
    translation: {
      async request(input) {
        return requestTranslation(input);
      }
    },
    contacts: {
      async query() {
        return {
          items: []
        };
      }
    },
    storage: {
      async get<T>(key: string) {
        return (storage.get(key) as T | undefined) ?? null;
      },
      async set<T>(key: string, value: T) {
        storage.set(key, value);
      },
      async remove(key: string) {
        storage.delete(key);
      }
    },
    debug: {
      async log(level, message, extra) {
        return log(level, message, extra);
      },
      async state(input) {
        mergeObservedPlatformState(binding.platform, {
          accountId: input.sessionId ?? binding.accountId,
          authState: input.authState,
          runtimeState: input as PluginRuntimeStateSnapshotV1
        });
        await log('debug', 'plugin runtime state', { ...input });
      }
    },
    async emitLifecycle(event) {
      console.info('[kt4-desktop-client] lifecycle', event.stage, event.context.pluginId);
    },
    emitConversationEvent,
    prepareOutgoing,
    requestTranslation,
    requestSendGate,
    log
  };
}

const telegramBinding: PilotHostBinding = {
  platform: 'telegram',
  accountId: 'telegram-pilot-account'
};

const whatsappBinding: PilotHostBinding = {
  platform: 'whatsapp',
  accountId: 'whatsapp-pilot-account'
};

const lineBinding: PilotHostBinding = {
  platform: 'line',
  accountId: 'line-pilot-account'
};

const telegramHostApi = createPilotHostApi(telegramBinding);
const whatsappHostApi = createPilotHostApi(whatsappBinding);
const lineHostApi = createPilotHostApi(lineBinding);

const pilotHostApisByPlatform: Record<LocalPilotPlatform, PluginHostApiV1> = {
  telegram: telegramHostApi,
  whatsapp: whatsappHostApi,
  line: lineHostApi
};

type PilotPlanResolution = 'resolved' | 'fallback-root' | 'fallback-dependency';

interface PilotPlanEntry {
  plugin: ResolvedPluginV1;
  source: 'registry' | 'debug-override' | 'local-fallback';
  resolution: PilotPlanResolution;
}

function isResolvedPluginRuntimeModeSupported(plugin: ResolvedPluginV1) {
  return plugin.manifest.runtimeModes.includes(runtimeContext.options.runtimeMode);
}

function mapResolvedArtifactFailureToIssueReason(
  reason?: string
): HostPluginExecutionIssueSnapshot['reason'] {
  if (!reason) {
    return 'artifact-prepare-failed';
  }

  switch (reason) {
    case 'artifact-missing-runtime':
      return 'artifact-missing-runtime';
    case 'artifact-invalid-entry':
      return 'artifact-invalid-entry';
    case 'artifact-evaluation-failed':
      return 'artifact-evaluation-failed';
    case 'artifact-bootstrap-failed':
      return 'artifact-bootstrap-failed';
    default:
      return 'artifact-prepare-failed';
  }
}

function mapArtifactFailureReasonToPlatformDetail(
  reason: HostPluginExecutionIssueSnapshot['reason']
): HostPluginExecutionPlatformSnapshot['detail'] | null {
  switch (reason) {
    case 'artifact-missing-runtime':
      return 'degraded-artifact-missing-runtime';
    case 'artifact-invalid-entry':
      return 'degraded-artifact-invalid-entry';
    case 'artifact-evaluation-failed':
      return 'degraded-artifact-evaluation-failed';
    case 'artifact-bootstrap-failed':
      return 'degraded-artifact-bootstrap-failed';
    case 'artifact-prepare-failed':
      return 'degraded-artifact-prepare-failed';
    default:
      return null;
  }
}

let pluginExecutionSnapshot: HostPluginExecutionSnapshot = {
  status: 'idle',
  planCount: 0,
  fallbackCount: 0,
  issueCount: 0,
  platforms: [],
  plans: [],
  issues: []
};

function buildObservedPlatformStateKey(targetPlatform: string, accountId?: string | null) {
  const normalizedAccountId = accountId?.trim();
  return normalizedAccountId ? `${targetPlatform}:${normalizedAccountId}` : `${targetPlatform}:__platform__`;
}

function mergeObservedPlatformState(
  targetPlatform: string,
  patch: Partial<HostPluginObservedPlatformSnapshot>
) {
  const stateKey = buildObservedPlatformStateKey(targetPlatform, patch.accountId);
  const current = pluginObservedPlatformStates.get(stateKey) ?? {
    targetPlatform,
    accountId: patch.accountId
  };
  const patchConversationTitle = patch.currentConversation?.title?.trim() || current.currentConversation?.title || '';
  const currentConversationId = current.currentConversation?.conversationId?.trim() || '';
  const currentPeerId = current.currentConversation?.peerId?.trim() || '';
  const shouldKeepCurrentConversationId = Boolean(
    currentConversationId && (!patchConversationTitle || currentConversationId !== patchConversationTitle)
  );
  const shouldKeepCurrentPeerId = Boolean(
    currentPeerId && (!patchConversationTitle || currentPeerId !== patchConversationTitle)
  );
  const mergedCurrentConversation = patch.currentConversation
    ? {
        ...(current.currentConversation ?? {}),
        ...patch.currentConversation,
        conversationId:
          patch.currentConversation.conversationId?.trim() ||
          (shouldKeepCurrentConversationId ? currentConversationId : ''),
        peerId:
          patch.currentConversation.peerId?.trim() ||
          (shouldKeepCurrentPeerId ? currentPeerId : '')
      }
    : current.currentConversation;
  const next: HostPluginObservedPlatformSnapshot = {
    ...current,
    targetPlatform,
    accountId: patch.accountId ?? current.accountId,
    authState: patch.authState ?? current.authState,
    conversationId: patch.conversationId ?? current.conversationId,
    activeConversationId: patch.activeConversationId ?? current.activeConversationId,
    unreadCount: patch.unreadCount ?? current.unreadCount,
    isReady: patch.isReady ?? current.isReady,
    identity: patch.identity
      ? sanitizeObservedIdentityForPlatform(targetPlatform, { ...(current.identity ?? {}), ...patch.identity })
      : sanitizeObservedIdentityForPlatform(targetPlatform, current.identity),
    authObservation: patch.authObservation
      ? { ...(current.authObservation ?? {}), ...patch.authObservation }
      : current.authObservation,
    identityObservation: patch.identityObservation
      ? { ...(current.identityObservation ?? {}), ...patch.identityObservation }
      : current.identityObservation,
    conversationObservation: patch.conversationObservation
      ? { ...(current.conversationObservation ?? {}), ...patch.conversationObservation }
      : current.conversationObservation,
    inputObservation: patch.inputObservation
      ? { ...(current.inputObservation ?? {}), ...patch.inputObservation }
      : current.inputObservation,
    currentConversation: mergedCurrentConversation,
    inputReady: patch.inputReady
      ? { ...(current.inputReady ?? {}), ...patch.inputReady }
      : current.inputReady,
    runtimeState: patch.runtimeState
      ? {
          ...(current.runtimeState ?? {}),
          ...patch.runtimeState,
          extra: patch.runtimeState.extra
            ? {
                ...((current.runtimeState?.extra as Record<string, unknown> | undefined) ?? {}),
                ...patch.runtimeState.extra
              }
            : current.runtimeState?.extra
        }
      : current.runtimeState,
    updatedAt: new Date().toISOString()
  };

  pluginObservedPlatformStates.set(stateKey, next);
}

interface WorkspaceRuntimeValidationStateSummary {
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

function normalizeWorkspaceRuntimeValidationState(
  input: unknown
): WorkspaceRuntimeValidationStateSummary | null {
  if (!input || typeof input !== 'object') {
    return null;
  }

  const source = input as Record<string, unknown>;
  const status = typeof source.status === 'string' ? source.status.trim() : '';
  const retryCount =
    typeof source.retryCount === 'number' && Number.isFinite(source.retryCount) ? source.retryCount : 0;

  if (!status && retryCount <= 0) {
    return null;
  }

  const readOptionalString = (key: string) => {
    const value = source[key];
    return typeof value === 'string' ? value : undefined;
  };

  const readOptionalBoolean = (key: string) => {
    const value = source[key];
    return typeof value === 'boolean' ? value : undefined;
  };

  return {
    status: status || 'idle',
    retryCount,
    lastCheckedAt: readOptionalString('lastCheckedAt'),
    lastScheduledAt: readOptionalString('lastScheduledAt'),
    lastInstalledAt: readOptionalString('lastInstalledAt'),
    lastRetryAt: readOptionalString('lastRetryAt'),
    lastError: readOptionalString('lastError'),
    lastUrl: readOptionalString('lastUrl'),
    lastManualProbeAt: readOptionalString('lastManualProbeAt'),
    lastManualProbeStatus: readOptionalString('lastManualProbeStatus'),
    lastManualProbeRuntimeInstalled: readOptionalBoolean('lastManualProbeRuntimeInstalled'),
    lastManualProbeOutgoingSendInstalled: readOptionalBoolean('lastManualProbeOutgoingSendInstalled'),
    lastManualReinjectAt: readOptionalString('lastManualReinjectAt'),
    lastManualReinjectStatus: readOptionalString('lastManualReinjectStatus')
  };
}

function resolveObservedRuntimeValidationPluginId(
  handle: WorkspaceBrowserViewHandle,
  current?: HostPluginObservedPlatformSnapshot
) {
  const currentPluginId = current?.runtimeState?.pluginId?.trim();
  if (currentPluginId) {
    return currentPluginId;
  }

  if (handle.binding.platform === 'telegram' || handle.binding.platform === 'whatsapp') {
    const runtimePluginId = runtimePagePluginSelections.get(handle.binding.platform)?.plugin.pluginId?.trim();
    if (runtimePluginId) {
      return runtimePluginId;
    }
  }

  return getLocalPilotPluginByPlatform(handle.binding.platform)?.pluginId ?? `${handle.binding.platform}-pilot`;
}

function mergeObservedPlatformRuntimeValidationState(
  handle: WorkspaceBrowserViewHandle,
  patch: Partial<WorkspaceRuntimeValidationStateSummary>
) {
  const stateKey = buildObservedPlatformStateKey(handle.binding.platform, handle.binding.instanceId);
  const current = pluginObservedPlatformStates.get(stateKey);
  const currentExtra = current?.runtimeState?.extra as Record<string, unknown> | undefined;
  const currentValidation = normalizeWorkspaceRuntimeValidationState(currentExtra?.runtimeValidation);
  const actualUrl = handle.view.webContents.isDestroyed()
    ? handle.currentUrl || handle.binding.sourceUrl || undefined
    : handle.view.webContents.getURL() || handle.currentUrl || handle.binding.sourceUrl || undefined;

  const nextRuntimeValidation: WorkspaceRuntimeValidationStateSummary = {
    status:
      typeof patch.status === 'string' && patch.status.trim()
        ? patch.status.trim()
        : currentValidation?.status ?? 'idle',
    retryCount:
      typeof patch.retryCount === 'number' && Number.isFinite(patch.retryCount)
        ? patch.retryCount
        : currentValidation?.retryCount ?? 0,
    lastCheckedAt:
      typeof patch.lastCheckedAt === 'string' ? patch.lastCheckedAt : currentValidation?.lastCheckedAt,
    lastScheduledAt:
      typeof patch.lastScheduledAt === 'string' ? patch.lastScheduledAt : currentValidation?.lastScheduledAt,
    lastInstalledAt:
      typeof patch.lastInstalledAt === 'string' ? patch.lastInstalledAt : currentValidation?.lastInstalledAt,
    lastRetryAt:
      typeof patch.lastRetryAt === 'string' ? patch.lastRetryAt : currentValidation?.lastRetryAt,
    lastError: typeof patch.lastError === 'string' ? patch.lastError : currentValidation?.lastError,
    lastUrl:
      typeof patch.lastUrl === 'string'
        ? patch.lastUrl
        : currentValidation?.lastUrl ?? actualUrl,
    lastManualProbeAt:
      typeof patch.lastManualProbeAt === 'string'
        ? patch.lastManualProbeAt
        : currentValidation?.lastManualProbeAt,
    lastManualProbeStatus:
      typeof patch.lastManualProbeStatus === 'string'
        ? patch.lastManualProbeStatus
        : currentValidation?.lastManualProbeStatus,
    lastManualProbeRuntimeInstalled:
      typeof patch.lastManualProbeRuntimeInstalled === 'boolean'
        ? patch.lastManualProbeRuntimeInstalled
        : currentValidation?.lastManualProbeRuntimeInstalled,
    lastManualProbeOutgoingSendInstalled:
      typeof patch.lastManualProbeOutgoingSendInstalled === 'boolean'
        ? patch.lastManualProbeOutgoingSendInstalled
        : currentValidation?.lastManualProbeOutgoingSendInstalled,
    lastManualReinjectAt:
      typeof patch.lastManualReinjectAt === 'string'
        ? patch.lastManualReinjectAt
        : currentValidation?.lastManualReinjectAt,
    lastManualReinjectStatus:
      typeof patch.lastManualReinjectStatus === 'string'
        ? patch.lastManualReinjectStatus
        : currentValidation?.lastManualReinjectStatus
  };

  mergeObservedPlatformState(handle.binding.platform, {
    accountId: handle.binding.instanceId,
    runtimeState: {
      ...(current?.runtimeState ?? {}),
      pluginId: resolveObservedRuntimeValidationPluginId(handle, current),
      platform: handle.binding.platform,
      sessionId: current?.runtimeState?.sessionId ?? handle.binding.runtimeBinding?.sessionId,
      viewId: current?.runtimeState?.viewId ?? handle.binding.runtimeBinding?.viewId,
      currentUrl: actualUrl || current?.runtimeState?.currentUrl,
      extra: {
        ...(currentExtra ?? {}),
        runtimeValidation: nextRuntimeValidation
      }
    }
  });
}

function createPilotExecutionContext(pluginId: string, platform: string): PluginExecutionContextV1 {
  return {
    pluginId,
    platform,
    runtimeMode: runtimeContext.options.runtimeMode,
    deviceId: runtimeContext.identity.deviceId,
    viewId: `${platform}-pilot-view`,
    sessionId: `${platform}-pilot-session`
  };
}

function createPilotLoadPlan(platform: 'telegram' | 'whatsapp' | 'line', hostApi: PluginHostApiV1): PluginLoadPlan {
  const definition = getLocalPilotPluginByPlatform(platform);
  if (!definition) {
    throw new Error(`pilot_plugin_definition_not_found:${platform}`);
  }

  const executionContext = createPilotExecutionContext(definition.pluginId, platform);

  return {
    plugin: definition.createResolvedPlugin(),
    targetViewId: executionContext.viewId,
    targetPlatform: platform,
    executionContext,
    hostApi,
    source: 'local-fallback',
    preparedArtifacts: getLocalPilotPreparedArtifacts(definition.pluginId),
    adapter: definition.createAdapter()
  };
}

function createPilotLoadPlanFromResolvedPlugin(
  plugin: ResolvedPluginV1,
  targetPlatform: LocalPilotPlatform,
  source: 'registry' | 'debug-override' | 'local-fallback',
  preparedArtifacts?: PluginPreparedArtifacts
): PluginLoadPlan | undefined {
  const definition = getLocalPilotPluginById(plugin.pluginId);
  if (!definition) {
    return undefined;
  }

  const executionContext = createPilotExecutionContext(plugin.pluginId, targetPlatform);

  return {
    plugin,
    targetViewId: executionContext.viewId,
    targetPlatform,
    executionContext,
    hostApi: pilotHostApisByPlatform[targetPlatform],
    source,
    preparedArtifacts,
    adapter: definition.createAdapter()
  };
}

function cloneTransportTapRule(rule: PluginTransportTapRuleV1): PluginTransportTapRuleV1 {
  return {
    ...rule,
    direction: [...rule.direction],
    match: {
      ...rule.match
    },
    capture: {
      ...rule.capture
    }
  };
}

function mergeTransportTapConfig(
  builtinConfig?: PluginTransportTapConfigV1,
  resolvedConfig?: PluginTransportTapConfigV1
): PluginTransportTapConfigV1 | undefined {
  if (!builtinConfig && !resolvedConfig) {
    return undefined;
  }

  const mergedRules = new Map<string, PluginTransportTapRuleV1>();
  for (const rule of builtinConfig?.whitelist ?? []) {
    mergedRules.set(rule.ruleId, cloneTransportTapRule(rule));
  }
  for (const rule of resolvedConfig?.whitelist ?? []) {
    mergedRules.set(rule.ruleId, cloneTransportTapRule(rule));
  }

  return {
    enabled: resolvedConfig?.enabled ?? builtinConfig?.enabled ?? false,
    whitelist: Array.from(mergedRules.values())
  };
}

function withEffectiveTransportTap(plugin: ResolvedPluginV1): ResolvedPluginV1 {
  const builtinDefinition = getLocalPilotPluginById(plugin.pluginId);
  const builtinTransportTap = builtinDefinition?.createResolvedPlugin().manifest.transportTap;
  const effectiveTransportTap = mergeTransportTapConfig(builtinTransportTap, plugin.manifest.transportTap);
  if (!effectiveTransportTap && !plugin.manifest.transportTap) {
    return plugin;
  }

  return {
    ...plugin,
    manifest: {
      ...plugin.manifest,
      transportTap: effectiveTransportTap
    }
  };
}

function collectLocalPilotPluginChain(
  targetPlatform: LocalPilotPlatform,
  plugin: ResolvedPluginV1,
  source: 'registry' | 'debug-override' | 'local-fallback',
  resolution: PilotPlanResolution,
  effectivePluginsById: Map<string, ResolvedPluginV1>,
  effectivePluginSourcesById: Map<string, 'registry' | 'debug-override'>,
  failedResolvedPluginsById: Map<string, string>,
  seen: Set<string>,
  issues: HostPluginExecutionSnapshot['issues']
): PilotPlanEntry[] {
  const dedupeKey = `${targetPlatform}:${plugin.pluginId}`;
  if (seen.has(dedupeKey)) {
    return [];
  }
  seen.add(dedupeKey);

  const dependencies = plugin.manifest.inject.dependsOn ?? [];
  const resolvedDependencies = dependencies.flatMap((dependencyId) => {
    const resolvedDependencyFromRegistry = effectivePluginsById.get(dependencyId);
    const resolvedDependencyFromLocal = getLocalPilotPluginById(dependencyId)?.createResolvedPlugin();
    const resolvedDependency = resolvedDependencyFromRegistry ?? resolvedDependencyFromLocal;
    if (!resolvedDependency) {
      const failedReason = failedResolvedPluginsById.get(dependencyId);
      issues.push({
        pluginId: dependencyId,
        targetPlatform,
        reason: failedReason ? mapResolvedArtifactFailureToIssueReason(failedReason) : 'missing-dependency',
        dependencyId,
        expectedSource: effectivePluginSourcesById.get(dependencyId) ?? (failedReason ? 'registry' : 'local-fallback'),
        expectedPluginId: dependencyId
      });
      return [];
    }
    if (!isResolvedPluginRuntimeModeSupported(resolvedDependency)) {
      issues.push({
        pluginId: resolvedDependency.pluginId,
        targetPlatform,
        reason: 'unsupported-runtime-mode',
        dependencyId,
        expectedSource: effectivePluginSourcesById.get(dependencyId) ?? 'local-fallback',
        expectedPluginId: resolvedDependency.pluginId
      });
      if (!resolvedDependencyFromLocal) {
        return [];
      }
    }
    const dependencySource = effectivePluginSourcesById.get(dependencyId) ?? 'local-fallback';
    return collectLocalPilotPluginChain(
      targetPlatform,
      isResolvedPluginRuntimeModeSupported(resolvedDependency) ? resolvedDependency : resolvedDependencyFromLocal!,
      isResolvedPluginRuntimeModeSupported(resolvedDependency) ? dependencySource : 'local-fallback',
      resolvedDependencyFromRegistry && isResolvedPluginRuntimeModeSupported(resolvedDependency) ? 'resolved' : 'fallback-dependency',
      effectivePluginsById,
      effectivePluginSourcesById,
      failedResolvedPluginsById,
      seen,
      issues
    );
  });

  return [...resolvedDependencies, { plugin, source, resolution }];
}

function buildPluginExecutionPlatformSnapshots(
  planEntries: Array<{
    targetPlatform: LocalPilotPlatform;
    plugin: ResolvedPluginV1;
    source: 'registry' | 'debug-override' | 'local-fallback';
    resolution: PilotPlanResolution;
  }>,
  issues: HostPluginExecutionSnapshot['issues'],
  effectivePluginSourcesById: Map<string, 'registry' | 'debug-override'>
): HostPluginExecutionSnapshot['platforms'] {
  return getLocalPilotPlatformAdapterDefinitions().map((definition) => {
    const platformIssues = issues.filter((issue) => issue.targetPlatform === definition.pluginPlatform);
    const rootEntry = planEntries.find((entry) => {
      if (entry.targetPlatform !== definition.pluginPlatform) {
        return false;
      }

      const pluginDefinition = getLocalPilotPluginById(entry.plugin.pluginId);
      return pluginDefinition?.kind === 'platform-adapter' && pluginDefinition.pluginPlatform === definition.pluginPlatform;
    });
    const issueReasons = Array.from(new Set(platformIssues.map((issue) => issue.reason)));
    const expectedSource =
      platformIssues.find((issue) => issue.expectedSource)?.expectedSource ??
      effectivePluginSourcesById.get(definition.pluginId) ??
      'local-fallback';
    const expectedPluginId =
      platformIssues.find((issue) => issue.expectedPluginId)?.expectedPluginId ??
      definition.pluginId;

    if (!rootEntry) {
      return {
        targetPlatform: definition.pluginPlatform,
        status: 'missing',
        detail: 'missing-root',
        pluginId: definition.pluginId,
        issueCount: platformIssues.length,
        issueReasons,
        expectedSource,
        expectedPluginId,
        loadedStatus: 'not-loaded',
        loadedHandleCount: 0,
        loadedPluginIds: [],
        loadedExecutionPaths: [],
        loadedArtifactFailureReasons: [],
        loadedArtifactErrors: []
      };
    }

    let detail: HostPluginExecutionSnapshot['platforms'][number]['detail'];
    if (platformIssues.length === 0) {
      detail =
        rootEntry.source === 'registry'
          ? 'resolved-registry'
          : rootEntry.source === 'debug-override'
            ? 'resolved-debug-override'
            : 'fallback-local-root';
    } else if (issueReasons.length === 1 && mapArtifactFailureReasonToPlatformDetail(issueReasons[0])) {
      detail = mapArtifactFailureReasonToPlatformDetail(issueReasons[0])!;
    } else if (issueReasons.length > 1) {
      detail = 'degraded-mixed';
    } else if (issueReasons[0] === 'missing-local-implementation') {
      detail = 'degraded-missing-local-implementation';
    } else if (issueReasons[0] === 'unsupported-runtime-mode') {
      detail = 'degraded-unsupported-runtime-mode';
    } else {
      detail = 'degraded-missing-dependency';
    }

    return {
      targetPlatform: definition.pluginPlatform,
      status: platformIssues.length > 0 ? 'degraded' : rootEntry.resolution === 'resolved' ? 'resolved' : 'fallback',
      detail,
      pluginId: rootEntry.plugin.pluginId,
      source: rootEntry.source,
      resolution: rootEntry.resolution,
      issueCount: platformIssues.length,
      issueReasons,
      expectedSource,
      expectedPluginId,
      loadedStatus: 'not-loaded',
      loadedHandleCount: 0,
      loadedPluginIds: [],
      loadedExecutionPaths: [],
      loadedArtifactFailureReasons: [],
      loadedArtifactErrors: []
    };
  });
}

function syncPluginExecutionLoadedState(loadedHandles: HostRuntimeSnapshot['plugins']) {
  const isLoadedArtifactIssueReason = (
    reason: HostPluginExecutionIssueSnapshot['reason']
  ): reason is
    | 'artifact-missing-runtime'
    | 'artifact-invalid-entry'
    | 'artifact-evaluation-failed'
    | 'artifact-bootstrap-failed' =>
    reason === 'artifact-missing-runtime' ||
    reason === 'artifact-invalid-entry' ||
    reason === 'artifact-evaluation-failed' ||
    reason === 'artifact-bootstrap-failed';

  const loadedByPlatform = new Map<string, HostRuntimeSnapshot['plugins']>();
  for (const handle of loadedHandles) {
    const existing = loadedByPlatform.get(handle.targetPlatform) ?? [];
    existing.push(handle);
    loadedByPlatform.set(handle.targetPlatform, existing);
  }

  const resolveArtifactFailureDetail = (
    failureReasons: HostRuntimeSnapshot['plugins'][number]['artifactExecutionFailureReason'][]
  ): HostPluginExecutionSnapshot['platforms'][number]['detail'] | null => {
    const normalized = Array.from(
      new Set(
        failureReasons.filter(
          (
            reason
          ): reason is NonNullable<HostRuntimeSnapshot['plugins'][number]['artifactExecutionFailureReason']> =>
            Boolean(reason)
        )
      )
    );

    if (normalized.length === 0) {
      return null;
    }

    if (normalized.length > 1) {
      return 'degraded-mixed';
    }

    return mapArtifactFailureReasonToPlatformDetail(normalized[0]) ?? 'degraded-mixed';
  };

  const baseIssues = pluginExecutionSnapshot.issues.filter((issue) => !isLoadedArtifactIssueReason(issue.reason));
  const runtimeIssues = Array.from(
    loadedHandles.reduce((result, handle) => {
      const reason = handle.artifactExecutionFailureReason
        ? mapResolvedArtifactFailureToIssueReason(handle.artifactExecutionFailureReason)
        : undefined;
      if (!reason || !isLoadedArtifactIssueReason(reason)) {
        return result;
      }

      const issueKey = `${handle.pluginId}:${handle.targetPlatform}:${reason}`;
      if (!result.has(issueKey)) {
        result.set(issueKey, {
          pluginId: handle.pluginId,
          targetPlatform: handle.targetPlatform,
          reason,
          expectedSource: handle.source,
          expectedPluginId: handle.pluginId
        } satisfies HostPluginExecutionSnapshot['issues'][number]);
      }

      return result;
    }, new Map<string, HostPluginExecutionSnapshot['issues'][number]>()).values()
  );
  const nextIssues = [...baseIssues, ...runtimeIssues];
  const issuesByPlatform = nextIssues.reduce((result, issue) => {
    const existing = result.get(issue.targetPlatform) ?? [];
    existing.push(issue);
    result.set(issue.targetPlatform, existing);
    return result;
  }, new Map<string, HostPluginExecutionSnapshot['issues']>());

  pluginExecutionSnapshot = {
    ...pluginExecutionSnapshot,
    issueCount: nextIssues.length,
    issues: nextIssues,
    platforms: pluginExecutionSnapshot.platforms.map((platformState) => {
      const platformIssues = issuesByPlatform.get(platformState.targetPlatform) ?? [];
      const loadedHandlesForPlatform = loadedByPlatform.get(platformState.targetPlatform) ?? [];
      const loadedPluginIds = Array.from(new Set(loadedHandlesForPlatform.map((handle) => handle.pluginId)));
      const loadedExecutionPaths = Array.from(new Set(loadedHandlesForPlatform.map((handle) => handle.executionPath)));
      const loadedArtifactFailureReasons = Array.from(
        new Set(
          loadedHandlesForPlatform
            .map((handle) => handle.artifactExecutionFailureReason)
            .filter(
              (
                reason
              ): reason is NonNullable<
                (typeof loadedHandlesForPlatform)[number]['artifactExecutionFailureReason']
              > => Boolean(reason)
            )
        )
      );
      const loadedArtifactErrors = Array.from(
        new Set(
          loadedHandlesForPlatform
            .map((handle) => handle.artifactExecutionError)
            .filter((error): error is string => Boolean(error))
        )
      );
      const plannedPluginIds = new Set(
        pluginExecutionSnapshot.plans
          .filter((plan) => plan.targetPlatform === platformState.targetPlatform)
          .map((plan) => plan.pluginId)
      );
      const loadedPlanCount = loadedPluginIds.filter((pluginId) => plannedPluginIds.has(pluginId)).length;
      const loadedStatus =
        loadedHandlesForPlatform.length === 0
          ? ('not-loaded' as const)
          : plannedPluginIds.size > 0 && loadedPlanCount >= plannedPluginIds.size
            ? ('loaded' as const)
            : ('partial' as const);
      const artifactFailureDetail = resolveArtifactFailureDetail(loadedArtifactFailureReasons);
      const nextStatus =
        artifactFailureDetail && platformState.status !== 'missing' ? ('degraded' as const) : platformState.status;
      const nextDetail = artifactFailureDetail ?? platformState.detail;
      const issueReasons = Array.from(new Set(platformIssues.map((issue) => issue.reason)));

      return {
        ...platformState,
        status: nextStatus,
        detail: nextDetail,
        issueCount: platformIssues.length,
        issueReasons,
        loadedStatus,
        loadedHandleCount: loadedHandlesForPlatform.length,
        loadedPluginIds,
        loadedExecutionPaths,
        loadedArtifactFailureReasons,
        loadedArtifactErrors
      };
    })
  };
}

function buildPilotRootEntries(
  effectivePlugins: ResolvedPluginV1[],
  effectivePluginSourcesById: Map<string, 'registry' | 'debug-override'>,
  failedResolvedPluginsByPlatform: Map<LocalPilotPlatform, { pluginId: string; reason: string }>,
  issues: HostPluginExecutionSnapshot['issues']
): Array<{
  targetPlatform: LocalPilotPlatform;
  plugin: ResolvedPluginV1;
  source: 'registry' | 'debug-override' | 'local-fallback';
  resolution: 'resolved' | 'fallback-root';
}> {
  return getLocalPilotPlatformAdapterDefinitions().map((definition) => {
    const platformCandidates = effectivePlugins.filter(
      (plugin) => plugin.manifest.kind === 'platform-adapter' && plugin.platform === definition.pluginPlatform
    );
    const locallySupportedCandidate = platformCandidates.find((plugin) => {
      const localDefinition = getLocalPilotPluginById(plugin.pluginId);
      return localDefinition?.kind === 'platform-adapter' && localDefinition.pluginPlatform === definition.pluginPlatform;
    });
    const unsupportedResolvedCandidate = platformCandidates[0];
    const failedResolvedCandidate = failedResolvedPluginsByPlatform.get(definition.pluginPlatform);

    if (locallySupportedCandidate) {
      if (!isResolvedPluginRuntimeModeSupported(locallySupportedCandidate)) {
        issues.push({
          pluginId: locallySupportedCandidate.pluginId,
          targetPlatform: definition.pluginPlatform,
          reason: 'unsupported-runtime-mode',
          expectedSource: effectivePluginSourcesById.get(locallySupportedCandidate.pluginId) ?? 'local-fallback',
          expectedPluginId: locallySupportedCandidate.pluginId
        });
        return {
          targetPlatform: definition.pluginPlatform,
          plugin: definition.createResolvedPlugin(),
          source: 'local-fallback' as const,
          resolution: 'fallback-root' as const
        };
      }
      const source = effectivePluginSourcesById.get(locallySupportedCandidate.pluginId) ?? 'local-fallback';
      return {
        targetPlatform: definition.pluginPlatform,
        plugin: locallySupportedCandidate,
        source,
        resolution: source === 'local-fallback' ? ('fallback-root' as const) : ('resolved' as const)
      };
    }

    if (failedResolvedCandidate) {
      issues.push({
        pluginId: failedResolvedCandidate.pluginId,
        targetPlatform: definition.pluginPlatform,
        reason: mapResolvedArtifactFailureToIssueReason(failedResolvedCandidate.reason),
        expectedSource: 'registry',
        expectedPluginId: failedResolvedCandidate.pluginId
      });
      return {
        targetPlatform: definition.pluginPlatform,
        plugin: definition.createResolvedPlugin(),
        source: 'local-fallback' as const,
        resolution: 'fallback-root' as const
      };
    }

    if (unsupportedResolvedCandidate) {
      issues.push({
        pluginId: unsupportedResolvedCandidate.pluginId,
        targetPlatform: definition.pluginPlatform,
        reason: 'missing-local-implementation',
        expectedSource: effectivePluginSourcesById.get(unsupportedResolvedCandidate.pluginId) ?? 'local-fallback',
        expectedPluginId: unsupportedResolvedCandidate.pluginId
      });
    }

    return {
      targetPlatform: definition.pluginPlatform,
      plugin: definition.createResolvedPlugin(),
      source: 'local-fallback' as const,
      resolution: 'fallback-root' as const
    };
  });
}

function buildEffectivePilotLoadPlans() {
  const resolutionSnapshot = pluginResolutionRuntime.snapshot();
  const effectivePlugins = pluginResolutionRuntime.getEffectivePlugins();
  const effectivePluginsById = new Map(effectivePlugins.map((plugin) => [plugin.pluginId, plugin]));
  const effectivePluginSourcesById = new Map(
    resolutionSnapshot.effective.plugins.map((plugin) => [plugin.pluginId, plugin.source] as const)
  );
  const failedResolvedPluginsById = new Map(
    (resolutionSnapshot.official.failedPlugins ?? []).map((plugin) => [plugin.pluginId, plugin.reason] as const)
  );
  const failedResolvedPluginsByPlatform = new Map(
    (resolutionSnapshot.official.failedPlugins ?? [])
      .filter((plugin) => plugin.platform === 'telegram' || plugin.platform === 'whatsapp' || plugin.platform === 'line')
      .map(
        (plugin) => [plugin.platform as LocalPilotPlatform, { pluginId: plugin.pluginId, reason: plugin.reason }] as const
      )
  );
  const issues: HostPluginExecutionSnapshot['issues'] = [];
  const rootEntries = buildPilotRootEntries(
    effectivePlugins,
    effectivePluginSourcesById,
    failedResolvedPluginsByPlatform,
    issues
  );
  const nextRuntimePageSelections = new Map<RuntimePlatform, RuntimePagePluginSelection>();
  const resolvedPluginChains = rootEntries.flatMap(({ targetPlatform, plugin, source, resolution }) => {
    const definition = getLocalPilotPluginByPlatform(targetPlatform);
    if (!definition) {
      issues.push({
        pluginId: plugin.pluginId,
        targetPlatform,
        reason: 'missing-local-implementation',
        expectedSource: source
      });
      return [];
    }
    return collectLocalPilotPluginChain(
      targetPlatform,
      plugin,
      source,
      resolution,
      effectivePluginsById,
      effectivePluginSourcesById,
      failedResolvedPluginsById,
      new Set(),
      issues
    ).map((entry) => ({
      targetPlatform,
      plugin: entry.plugin,
      source: entry.source,
      resolution: entry.resolution
    }));
  });
  const platformSnapshots = buildPluginExecutionPlatformSnapshots(
    resolvedPluginChains,
    issues,
    effectivePluginSourcesById
  );
  const plans = resolvedPluginChains
    .map(({ plugin, targetPlatform, source }) => {
      const effectivePlugin = withEffectiveTransportTap(plugin);
      const localPreparedArtifacts = getLocalPilotPreparedArtifacts(plugin.pluginId);
      const preparedArtifacts =
        source === 'registry'
          ? localPreparedArtifacts ?? pluginResolutionRuntime.getPreparedResolvedPluginArtifacts(plugin)
          : source === 'debug-override'
            ? pluginResolutionRuntime.getPreparedDebugOverrideArtifacts()
            : localPreparedArtifacts;
      if (
        (targetPlatform === 'telegram' || targetPlatform === 'whatsapp') &&
        effectivePlugin.manifest.kind === 'platform-adapter' &&
        effectivePlugin.manifest.executionTarget === 'page-runtime'
      ) {
        nextRuntimePageSelections.set(targetPlatform, {
          plugin: effectivePlugin,
          source,
          preparedArtifacts,
          context: createPilotExecutionContext(effectivePlugin.pluginId, targetPlatform)
        });
      }
      return createPilotLoadPlanFromResolvedPlugin(effectivePlugin, targetPlatform, source, preparedArtifacts);
    })
    .filter((plan): plan is PluginLoadPlan => Boolean(plan));

  runtimePagePluginSelections = nextRuntimePageSelections;

  pluginExecutionSnapshot = {
    status: issues.length > 0 ? 'degraded' : plans.length > 0 ? 'ready' : 'idle',
    builtAt: new Date().toISOString(),
    planCount: resolvedPluginChains.length,
    fallbackCount: resolvedPluginChains.filter((entry) => entry.resolution !== 'resolved').length,
    issueCount: issues.length,
    platforms: platformSnapshots,
    plans: resolvedPluginChains.map((entry) => ({
      pluginId: entry.plugin.pluginId,
      platform: entry.plugin.platform,
      targetPlatform: entry.targetPlatform,
      source: entry.source,
      activationPolicy: entry.plugin.activationPolicy,
      resolution: entry.resolution
    })),
    issues
  };

  if (plans.length > 0) {
    return plans;
  }

  const fallbackPlans = getLocalPilotPlatformAdapterDefinitions().map((definition) =>
    createPilotLoadPlan(definition.pluginPlatform, pilotHostApisByPlatform[definition.pluginPlatform])
  );
  const fallbackRuntimePageSelections = new Map<RuntimePlatform, RuntimePagePluginSelection>();
  fallbackPlans.forEach((plan) => {
    if (
      (plan.targetPlatform === 'telegram' || plan.targetPlatform === 'whatsapp') &&
      plan.plugin.manifest.kind === 'platform-adapter' &&
      plan.plugin.manifest.executionTarget === 'page-runtime'
    ) {
      fallbackRuntimePageSelections.set(plan.targetPlatform, {
        plugin: plan.plugin,
        source: plan.source,
        preparedArtifacts: plan.preparedArtifacts,
        context: plan.executionContext
      });
    }
  });
  runtimePagePluginSelections = fallbackRuntimePageSelections;
  pluginExecutionSnapshot = {
    status: 'ready',
    builtAt: new Date().toISOString(),
    planCount: fallbackPlans.length,
    fallbackCount: fallbackPlans.length,
    issueCount: issues.length,
    platforms: buildPluginExecutionPlatformSnapshots(
      fallbackPlans.map((plan) => ({
        targetPlatform: plan.targetPlatform as LocalPilotPlatform,
        plugin: plan.plugin,
        source: plan.source,
        resolution: 'fallback-root' as const
      })),
      issues,
      effectivePluginSourcesById
    ),
    plans: fallbackPlans.map((plan) => ({
      pluginId: plan.plugin.pluginId,
      platform: plan.plugin.platform,
      targetPlatform: plan.targetPlatform,
      source: plan.source,
      activationPolicy: plan.plugin.activationPolicy,
      resolution: 'fallback-root'
    })),
    issues
  };
  return fallbackPlans;
}

async function syncRuntimePluginPlans() {
  const runtimeWithPluginReplace = runtime as typeof runtime & {
    replacePlugins(plans: PluginLoadPlan[]): Promise<void>;
  };
  await runtimeWithPluginReplace.replacePlugins(buildEffectivePilotLoadPlans());
  await refreshActiveRuntimeWindows();
  await refreshWorkspacePageRuntimePlugins();
  const runtimeSnapshot = await runtime.snapshot();
  syncPluginExecutionLoadedState(runtimeSnapshot.plugins);
}

type PluginUpdatePendingTaskCleanupResult = {
  ok: boolean;
  platform: string;
  instanceId: string;
  force: boolean;
  clearedCount: number;
  remainingCount: number;
  error?: string;
};

async function cleanupPluginUpdatePendingTasks(args?: {
  force?: boolean;
}): Promise<PluginUpdatePendingTaskCleanupResult[]> {
  const force = args?.force === true;
  const handles = listWorkspaceBrowserViewHandles().filter((handle) => {
    if (handle.view.webContents.isDestroyed()) {
      return false;
    }
    return handle.binding.platform === 'telegram' || handle.binding.platform === 'whatsapp';
  });
  const results: PluginUpdatePendingTaskCleanupResult[] = [];

  for (const handle of handles) {
    const platform = handle.binding.platform;
    const cleanupFunctionName =
      platform === 'telegram'
        ? '__kt4CleanupTelegramPendingTasksForPluginUpdate'
        : '__kt4CleanupWhatsAppPendingTasksForPluginUpdate';
    try {
      const rawResult = (await handle.view.webContents.executeJavaScript(
        `(() => {
          const cleanup = window.${cleanupFunctionName};
          if (typeof cleanup !== 'function') {
            return { ok: false, error: 'cleanup_bridge_unavailable' };
          }
          return cleanup({ force: ${force ? 'true' : 'false'} });
        })();`,
        true
      )) as Partial<PluginUpdatePendingTaskCleanupResult> | undefined;
      results.push({
        ok: rawResult?.ok === true,
        platform,
        instanceId: handle.binding.instanceId,
        force,
        clearedCount: Number(rawResult?.clearedCount ?? 0),
        remainingCount: Number(rawResult?.remainingCount ?? 0),
        error: rawResult?.error
      });
    } catch (error) {
      results.push({
        ok: false,
        platform,
        instanceId: handle.binding.instanceId,
        force,
        clearedCount: 0,
        remainingCount: 0,
        error: error instanceof Error ? error.message : String(error)
      });
    }
  }

  return results;
}

function assertPluginUpdateCleanupReady(results: PluginUpdatePendingTaskCleanupResult[]) {
  const blocked = results.filter((item) => item.remainingCount > 0);
  if (!blocked.length) {
    return;
  }
  const error = new Error('plugin_update_pending_tasks_blocked');
  (error as Error & { details?: PluginUpdatePendingTaskCleanupResult[] }).details = blocked;
  throw error;
}

function getRuntimeInjections() {
  return Array.from(runtimeInjectionControllers.values()).map((controller) => controller.snapshot());
}

const debugAgent = createDebugAgentSkeleton({
  getExpectedPlatforms: () => ['telegram', 'whatsapp', 'line'],
  getRuntimeInjections
});

const runtime = createHostRuntimeSkeleton(runtimeContext, {
  modules: [
    {
      moduleId: 'translation',
      displayName: 'Translation Module',
      version: '0.1.0',
      capabilities: ['translate', 'metering', 'reply-suggest']
    },
    {
      moduleId: 'lead-gen',
      displayName: 'Lead Generation Module',
      version: '0.1.0',
      capabilities: ['lead.capture', 'lead.qualify', 'lead.route']
    },
    {
      moduleId: 'automation',
      displayName: 'Automation Module',
      version: '0.1.0',
      capabilities: ['automation.intent', 'automation.queue', 'automation.approval']
    },
    {
      moduleId: 'proxy',
      displayName: 'Proxy Module',
      version: '0.1.0',
      capabilities: ['proxy.pool', 'proxy.routing']
    },
    {
      moduleId: 'private-mode',
      displayName: 'Private Mode Module',
      version: '0.1.0',
      capabilities: ['private.sync.intent', 'private.send-gate', 'private.notification.intent']
    }
  ],
  plugins: [
    ...buildEffectivePilotLoadPlans()
  ],
  getTranslationSnapshot: () => translationSnapshot,
  proxy: {
    mode: proxyPolicy.mode,
    selectedNodeId: proxyPolicy.nodes[0]?.id ?? null,
    candidateNodeIds: proxyPolicy.nodes.map((node) => node.id)
  },
  getRuntimeInjections,
  services: [
    authClient.info(),
    entitlementClient.info(),
    {
      serviceName: 'kt4-org-service',
      baseUrl: orgBaseUrl
    },
    registryClient.info(),
    pluginControlClient.info(),
    assetClient.info(),
    contactProfileClient.info(),
    privateServiceClient.info(),
    runtimeControlClient.info()
  ],
  getAuthSnapshot: async () => authRuntime.snapshot(),
  getEntitlementSnapshot: async () => entitlementRuntime.snapshot(),
  getLocalPersistenceSnapshot: async () => localPersistenceRuntime.snapshot(),
  getPrivateSyncSnapshot: async () => privateSyncSnapshot,
  getPrivateModeSnapshot: async () => privateModeModule.snapshot(),
  getPluginResolutionSnapshot: async () => pluginResolutionRuntime.snapshot(),
  getPluginExecutionSnapshot: async () => pluginExecutionSnapshot,
  getPluginObservedSnapshot: async () => ({
    platforms: Array.from(pluginObservedPlatformStates.values()).sort((left, right) => {
      const platformOrder = left.targetPlatform.localeCompare(right.targetPlatform);
      if (platformOrder !== 0) {
        return platformOrder;
      }

      return (left.accountId ?? '').localeCompare(right.accountId ?? '');
    })
  })
}, {
  conversationPipeline,
  debugAgent
});

function resolveRendererEntry(): string {
  return path.resolve(__dirname, '../../desktop-renderer/dist/index.html');
}

function resolvePreloadEntry(): string {
  return path.resolve(__dirname, '../../desktop-preload/dist/index.js');
}

function resolveDesktopRuntimeIconPath(): string | null {
  const packagedResourcePaths = process.resourcesPath
    ? [
        path.join(process.resourcesPath, 'bjch-macos-default.icns'),
        path.join(process.resourcesPath, 'bjch.icns'),
        path.join(process.resourcesPath, 'icon.icns')
      ]
    : [];
  const candidates = [
    ...packagedResourcePaths,
    path.resolve(__dirname, '../../../resources/icons/bjch-logo-dark-rounded.png'),
    path.resolve(__dirname, '../../../resources/icons/bjch-logo-dark.png'),
    path.resolve(__dirname, '../../../resources/icons/bjch-macos-default.icns')
  ];

  return candidates.find((candidate) => existsSync(candidate)) ?? null;
}

function applyMacOSDockIcon() {
  if (process.platform !== 'darwin' || !app.dock || typeof app.dock.setIcon !== 'function') {
    return;
  }

  const iconPath = resolveDesktopRuntimeIconPath();
  if (!iconPath) {
    return;
  }

  const icon = nativeImage.createFromPath(iconPath);
  if (icon.isEmpty()) {
    return;
  }

  app.dock.setIcon(icon);
}

async function loadRendererWindow(targetWindow: BrowserWindow, query?: Record<string, string>) {
  if (process.env.KT4_RENDERER_DEV_URL) {
    const targetUrl = new URL(process.env.KT4_RENDERER_DEV_URL);
    if (query) {
      Object.entries(query).forEach(([key, value]) => {
        targetUrl.searchParams.set(key, value);
      });
    }
    await targetWindow.loadURL(targetUrl.toString());
    return;
  }

  if (query) {
    await targetWindow.loadFile(resolveRendererEntry(), { query });
    return;
  }

  await targetWindow.loadFile(resolveRendererEntry());
}

function resolveDesktopWindowTheme(value: string | null | undefined): DesktopWindowTheme {
  return value === 'light' ? 'light' : 'dark';
}

function resolveProxySettingsWindowPanel(value: string | null | undefined): ProxySettingsWindowPanel {
  if (value === 'proxy' || value === 'business-dns') {
    return value;
  }
  return 'login-proxy';
}

function buildThemedRendererQuery(query: Record<string, string>, theme?: DesktopWindowTheme): Record<string, string> {
  return theme
    ? {
        ...query,
        theme
      }
    : query;
}

function buildClientUiLanguagePickerQueryPayload() {
  const snapshot = clientLanguageRuntime.snapshot();
  return JSON.stringify({
    defaultLocale: snapshot.defaultLocale,
    source: snapshot.source,
    configVersion: snapshot.configVersion,
    languages: snapshot.options
  });
}

function resolveDesktopStartupLogoUrl(): string | null {
  const candidates = [
    path.resolve(__dirname, '../../../resources/icons/bjch-logo-dark-rounded.png'),
    path.resolve(__dirname, '../../../resources/icons/bjch-logo-dark.png')
  ];
  const resolved = candidates.find((candidate) => existsSync(candidate));
  return resolved ? pathToFileURL(resolved).toString() : null;
}

function buildStartupRendererQuery(status: DesktopStartupStatusPayload): Record<string, string> {
  const brandQuery = resolveDesktopBrandLogoRendererQuery();
  return {
    modal: 'startup-splash',
    title: resolveDesktopAppTitle(),
    version: APP_VERSION,
    locale: resolveDesktopBrandLocale(),
    phase: status.phase,
    target: status.target ?? 'unknown',
    ...(status.message ? { message: status.message } : {}),
    ...(status.error ? { error: status.error } : {}),
    ...(brandQuery.brandLogoText ? { logoText: brandQuery.brandLogoText } : {}),
    ...(resolveDesktopStartupLogoUrl() ? { logoUrl: resolveDesktopStartupLogoUrl() as string } : {})
  };
}

function updateStartupStatus(next: Omit<DesktopStartupStatusPayload, 'updatedAt'>) {
  const shouldCarrySecuritySnapshot =
    next.phase !== 'starting' &&
    next.securityChecks === undefined &&
    Array.isArray(currentStartupStatus.securityChecks) &&
    currentStartupStatus.securityChecks.length > 0;

  currentStartupStatus = {
    ...next,
    ...(shouldCarrySecuritySnapshot
      ? {
          securityChecks: currentStartupStatus.securityChecks,
          securitySummary: currentStartupStatus.securitySummary ?? null
        }
      : {}),
    updatedAt: new Date().toISOString()
  };
  if (startupWindow && !startupWindow.isDestroyed() && !startupWindow.webContents.isDestroyed()) {
    sendDesktopChannel(startupWindow.webContents, 'kt4-desktop:startup-status-changed', currentStartupStatus);
  }
}

async function createStartupWindow(): Promise<BrowserWindow | null> {
  if (startupWindow && !startupWindow.isDestroyed()) {
    focusStartupWindow();
    return startupWindow;
  }

  const iconPath = resolveDesktopRuntimeIconPath();
  const window = new BrowserWindow({
    width: 420,
    height: 520,
    minWidth: 420,
    minHeight: 520,
    maxWidth: 420,
    maxHeight: 520,
    show: false,
    frame: false,
    transparent: true,
    resizable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: true,
    roundedCorners: true,
    title: resolveDesktopAppTitle(),
    ...(iconPath ? { icon: iconPath } : {}),
    webPreferences: {
      preload: resolvePreloadEntry(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webviewTag: false
    }
  });
  startupWindow = window;

  window.on('closed', () => {
    if (startupWindow === window) {
      startupWindow = null;
    }
  });

  window.once('ready-to-show', () => {
    if (!window.isDestroyed()) {
      window.center();
      window.show();
      window.focus();
    }
  });

  try {
    await loadRendererWindow(window, buildStartupRendererQuery(currentStartupStatus));
  } catch (error) {
    console.warn('[startup-window] load failed', {
      error: error instanceof Error ? error.message : String(error)
    });
    if (!window.isDestroyed()) {
      window.destroy();
    }
    return null;
  }

  return window;
}

function focusStartupWindow() {
  if (!startupWindow || startupWindow.isDestroyed()) {
    return;
  }
  if (startupWindow.isMinimized()) {
    startupWindow.restore();
  }
  startupWindow.show();
  startupWindow.focus();
}

function closeStartupWindow() {
  if (!startupWindow || startupWindow.isDestroyed()) {
    startupWindow = null;
    return;
  }
  const window = startupWindow;
  startupWindow = null;
  window.destroy();
}

function startupSecuritySummaryFromReport(report: StartupSecurityReport): NonNullable<DesktopStartupStatusPayload['securitySummary']> {
  return {
    status: report.status,
    blockingCount: report.blockingReasons.length,
    warningCount: report.warningReasons.length
  };
}

function startupSecurityMessage(report: StartupSecurityReport) {
  const runningCheck = report.checks.find((check) => check.status === 'running');
  if (runningCheck) {
    return runningCheck.message || `正在执行${runningCheck.label}`;
  }

  if (report.status === 'blocked') {
    return '启动安全检查未通过';
  }
  if (report.status === 'warning') {
    return '启动安全检查发现需要关注的项目';
  }
  if (report.status === 'passed') {
    return '启动安全检查已通过';
  }
  return '正在执行启动安全检查';
}

function delay(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

interface StartupHydrationStepOptions {
  timeoutMs?: number;
  required?: boolean;
  target?: DesktopStartupStatusPayload['target'];
}

async function runStartupHydrationStep<T>(
  label: string,
  task: () => Promise<T>,
  options: StartupHydrationStepOptions = {}
): Promise<T | undefined> {
  const timeoutMs = options.timeoutMs ?? 2500;
  const startedAt = Date.now();
  updateStartupStatus({
    phase: 'loading-local-data',
    target: options.target ?? 'workspace',
    message: `正在加载本地工作区：${label}`
  });

  const taskPromise = Promise.resolve().then(task);
  const outcome = await Promise.race([
    taskPromise.then(
      (value) => ({ type: 'value' as const, value }),
      (error) => ({ type: 'error' as const, error })
    ),
    delay(timeoutMs).then(() => ({ type: 'timeout' as const }))
  ]);

  const durationMs = Date.now() - startedAt;
  if (outcome.type === 'value') {
    console.info('[startup-hydration] step completed', {
      label,
      durationMs
    });
    return outcome.value;
  }

  if (outcome.type === 'timeout') {
    const timeoutError = new Error(`${label} timed out after ${timeoutMs}ms`);
    console.warn('[startup-hydration] step timed out; continuing startup', {
      label,
      timeoutMs,
      durationMs
    });
    taskPromise.then(
      () => {
        console.info('[startup-hydration] timed-out step later completed', {
          label,
          durationMs: Date.now() - startedAt
        });
      },
      (error) => {
        console.warn('[startup-hydration] timed-out step later failed', {
          label,
          error: error instanceof Error ? error.message : String(error)
        });
      }
    );
    if (options.required) {
      throw timeoutError;
    }
    return undefined;
  }

  console.warn('[startup-hydration] step failed; continuing startup', {
    label,
    durationMs,
    error: outcome.error instanceof Error ? outcome.error.message : String(outcome.error)
  });
  if (options.required) {
    throw outcome.error;
  }
  return undefined;
}

function startupSecurityProgressVisibleMs(report: StartupSecurityReport) {
  if (report.checks.every((check) => check.status === 'pending')) {
    return STARTUP_SECURITY_INITIAL_VISIBLE_MS;
  }
  if (report.checks.some((check) => check.status === 'running')) {
    return STARTUP_SECURITY_RUNNING_VISIBLE_MS;
  }
  return STARTUP_SECURITY_RESULT_VISIBLE_MS;
}

function updateStartupSecurityProgress(
  report: StartupSecurityReport,
  options: { confirmationRequired?: boolean; autoContinueAt?: string | null } = {}
) {
  updateStartupStatus({
    phase: 'security-checking',
    target: 'unknown',
    message: startupSecurityMessage(report),
    securityChecks: report.checks,
    securitySummary: startupSecuritySummaryFromReport(report),
    securityConfirmationRequired: Boolean(options.confirmationRequired),
    securityAutoContinueAt: options.autoContinueAt ?? null
  });
}

function startupSecurityAllowsCountdownContinue(report: StartupSecurityReport) {
  return report.status === 'warning';
}

async function waitStartupSecurityWarningConfirmation(timeoutMs?: number) {
  await new Promise<void>((resolve) => {
    const finish = () => {
      if (startupSecurityWarningAutoContinueTimer) {
        clearTimeout(startupSecurityWarningAutoContinueTimer);
        startupSecurityWarningAutoContinueTimer = null;
      }
      resolve();
    };
    startupSecurityWarningConfirmation = finish;
    if (timeoutMs && timeoutMs > 0) {
      startupSecurityWarningAutoContinueTimer = setTimeout(finish, timeoutMs);
    }
  });
  startupSecurityWarningConfirmation = null;
  if (startupSecurityWarningAutoContinueTimer) {
    clearTimeout(startupSecurityWarningAutoContinueTimer);
    startupSecurityWarningAutoContinueTimer = null;
  }
}

function pauseStartupSecurityWarningAutoContinue() {
  if (!startupSecurityWarningConfirmation || !currentStartupStatus.securityConfirmationRequired) {
    return;
  }
  if (startupSecurityWarningAutoContinueTimer) {
    clearTimeout(startupSecurityWarningAutoContinueTimer);
    startupSecurityWarningAutoContinueTimer = null;
  }
  const { updatedAt: _updatedAt, ...nextStatus } = currentStartupStatus;
  void _updatedAt;
  updateStartupStatus({
    ...nextStatus,
    securityConfirmationRequired: true,
    securityAutoContinueAt: null
  });
}

async function runStartupSecurityGate() {
  let progressPlayback = Promise.resolve();
  const enqueueProgress = (nextReport: StartupSecurityReport) => {
    progressPlayback = progressPlayback.then(async () => {
      updateStartupSecurityProgress(nextReport);
      await delay(startupSecurityProgressVisibleMs(nextReport));
    });
  };

  const report = await startupSecurityRuntime.runStartupSecurityChecks({
    onProgress(nextReport) {
      enqueueProgress(nextReport);
    }
  });

  await progressPlayback;

  if (report.status === 'blocked') {
    updateStartupSecurityProgress(report);
    throw new Error(report.blockingReasons[0] || '启动安全检查未通过');
  }

  if (report.status === 'warning') {
    const autoContinueAt = new Date(Date.now() + STARTUP_SECURITY_WARNING_AUTO_CONTINUE_MS).toISOString();
    updateStartupSecurityProgress(report, {
      confirmationRequired: true,
      autoContinueAt
    });
    console.warn('[startup-security] completed with warnings', {
      warningReasons: report.warningReasons,
      logPath: report.logPath
    });
    if (startupSecurityAllowsCountdownContinue(report)) {
      await waitStartupSecurityWarningConfirmation(STARTUP_SECURITY_WARNING_AUTO_CONTINUE_MS);
    }
    return;
  }

  updateStartupSecurityProgress(report);
}

interface ThemedChildWindowOptions {
  parent?: BrowserWindow | null;
  modal?: boolean;
  width: number;
  height: number;
  minWidth?: number;
  minHeight?: number;
  x?: number;
  y?: number;
  resizable?: boolean;
  movable?: boolean;
  skipTaskbar?: boolean;
  alwaysOnTop?: boolean;
  focusable?: boolean;
  frame?: boolean;
  transparent?: boolean;
  roundedCorners?: boolean;
  hasShadow?: boolean;
  backgroundColor?: string;
  maximizable?: boolean;
  minimizable?: boolean;
  fullscreenable?: boolean;
  autoHideMenuBar?: boolean;
  webviewTag?: boolean;
  title?: string;
}

function createThemedChildWindow(options: ThemedChildWindowOptions): BrowserWindow {
  const transparent = options.transparent ?? true;

  return new BrowserWindow({
    parent: options.parent && !options.parent.isDestroyed() ? options.parent : undefined,
    modal: options.modal ?? false,
    show: false,
    frame: options.frame ?? false,
    transparent,
    roundedCorners: options.roundedCorners ?? true,
    hasShadow: options.hasShadow ?? true,
    resizable: options.resizable ?? false,
    movable: options.movable ?? true,
    skipTaskbar: options.skipTaskbar ?? true,
    alwaysOnTop: options.alwaysOnTop ?? false,
    focusable: options.focusable ?? true,
    width: options.width,
    height: options.height,
    minWidth: options.minWidth ?? options.width,
    minHeight: options.minHeight ?? options.height,
    x: options.x,
    y: options.y,
    backgroundColor: options.backgroundColor ?? (transparent ? '#00000000' : '#ffffff'),
    maximizable: options.maximizable ?? false,
    minimizable: options.minimizable ?? false,
    fullscreenable: options.fullscreenable ?? false,
    title: options.title ?? resolveDesktopAppTitle(),
    autoHideMenuBar: options.autoHideMenuBar,
    webPreferences: {
      preload: resolvePreloadEntry(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webviewTag: options.webviewTag ?? false
    }
  });
}

function centerChildWindowInParent(childWindow: BrowserWindow, parentWindow: BrowserWindow, padding = 12) {
  if (childWindow.isDestroyed() || parentWindow.isDestroyed()) {
    return;
  }

  const parentBounds = parentWindow.getBounds();
  const childBounds = childWindow.getBounds();
  const x = Math.round(parentBounds.x + (parentBounds.width - childBounds.width) / 2);
  const y = Math.round(parentBounds.y + (parentBounds.height - childBounds.height) / 2);
  childWindow.setBounds({
    ...childBounds,
    x: Math.max(parentBounds.x + padding, x),
    y: Math.max(parentBounds.y + padding, y)
  });
}

function createFixtureUrl(html: string): string {
  return `data:text/html;charset=UTF-8,${encodeURIComponent(html)}`;
}

const MANAGED_BROWSER_USER_AGENT_FALLBACK_CHROME_MAJOR = 140;

function resolveManagedBrowserChromeMajorVersion() {
  const parsed = Number.parseInt(`${process.versions.chrome ?? ''}`.split('.')[0] ?? '', 10);
  if (Number.isFinite(parsed) && parsed >= 100) {
    return parsed;
  }
  return MANAGED_BROWSER_USER_AGENT_FALLBACK_CHROME_MAJOR;
}

function buildManagedBrowserUserAgentTemplates(chromeMajor = resolveManagedBrowserChromeMajorVersion()) {
  const version = `${chromeMajor}.0.0.0`;
  return {
    windowsChrome: `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${version} Safari/537.36`,
    macChrome: `Mozilla/5.0 (Macintosh; Intel Mac OS X 14_4) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${version} Safari/537.36`,
    windowsEdge: `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${version} Safari/537.36 Edg/${version}`
  };
}

function normalizeManagedBrowserUserAgent(configuredUserAgent?: string | null) {
  const trimmed = `${configuredUserAgent ?? ''}`.trim();
  const templates = buildManagedBrowserUserAgentTemplates();
  const currentChromeMajor = resolveManagedBrowserChromeMajorVersion();
  const templateMatchers: Array<{ pattern: RegExp; nextValue: string }> = [
    {
      pattern:
        /^Mozilla\/5\.0 \(Windows NT 10\.0; Win64; x64\) AppleWebKit\/537\.36 \(KHTML, like Gecko\) Chrome\/(\d+)\.0\.0\.0 Safari\/537\.36$/i,
      nextValue: templates.windowsChrome
    },
    {
      pattern:
        /^Mozilla\/5\.0 \(Macintosh; Intel Mac OS X 14_4\) AppleWebKit\/537\.36 \(KHTML, like Gecko\) Chrome\/(\d+)\.0\.0\.0 Safari\/537\.36$/i,
      nextValue: templates.macChrome
    },
    {
      pattern:
        /^Mozilla\/5\.0 \(Windows NT 10\.0; Win64; x64\) AppleWebKit\/537\.36 \(KHTML, like Gecko\) Chrome\/(\d+)\.0\.0\.0 Safari\/537\.36 Edg\/(\d+)\.0\.0\.0$/i,
      nextValue: templates.windowsEdge
    }
  ];

  if (!trimmed) {
    return process.platform === 'darwin' ? templates.macChrome : templates.windowsChrome;
  }

  if (/\sElectron\/\d+/i.test(trimmed)) {
    return process.platform === 'darwin' ? templates.macChrome : templates.windowsChrome;
  }

  for (const matcher of templateMatchers) {
    const matched = trimmed.match(matcher.pattern);
    if (!matched) {
      continue;
    }
    const majorVersion = Number.parseInt(matched[1] ?? '', 10);
    if (Number.isFinite(majorVersion) && majorVersion !== currentChromeMajor) {
      return matcher.nextValue;
    }
    return trimmed;
  }

  return trimmed;
}

function applyManagedBrowserUserAgentToWebContents(targetWebContents: WebContents, configuredUserAgent?: string | null) {
  const userAgent = normalizeManagedBrowserUserAgent(configuredUserAgent);
  try {
    targetWebContents.session.setUserAgent(userAgent);
  } catch (error) {
    console.warn('[managed-browser] session user-agent configuration failed', {
      error: error instanceof Error ? error.message : String(error)
    });
  }
  targetWebContents.setUserAgent(userAgent);
  return userAgent;
}

function resolveManagedBrowserChromeMajorFromUserAgent(userAgent: string) {
  const matched = userAgent.match(/\bChrome\/(\d+)/i);
  const parsed = Number.parseInt(matched?.[1] ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : resolveManagedBrowserChromeMajorVersion();
}

function buildManagedBrowserClientHintHeaders(userAgent: string) {
  const chromeMajor = resolveManagedBrowserChromeMajorFromUserAgent(userAgent);
  const platformName =
    process.platform === 'darwin'
      ? 'macOS'
      : process.platform === 'win32'
        ? 'Windows'
        : 'Linux';
  return {
    'sec-ch-ua': `"Chromium";v="${chromeMajor}", "Google Chrome";v="${chromeMajor}", "Not=A?Brand";v="24"`,
    'sec-ch-ua-mobile': '?0',
    'sec-ch-ua-platform': `"${platformName}"`
  };
}

function mergeWorkspaceWhatsAppMainFrameRequestHeaders(
  inputHeaders: Record<string, string>,
  userAgent: string
) {
  const headers: Record<string, string> = {
    ...inputHeaders
  };
  const clientHints = buildManagedBrowserClientHintHeaders(userAgent);
  headers['User-Agent'] = userAgent;
  headers.Accept =
    typeof headers.Accept === 'string' && headers.Accept.trim()
      ? headers.Accept
      : 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7';
  headers['Accept-Language'] =
    typeof headers['Accept-Language'] === 'string' && headers['Accept-Language'].trim()
      ? headers['Accept-Language']
      : 'zh-CN,zh;q=0.9,en;q=0.8';
  headers['Upgrade-Insecure-Requests'] = '1';
  headers['Sec-Fetch-Site'] = 'none';
  headers['Sec-Fetch-Mode'] = 'navigate';
  headers['Sec-Fetch-User'] = '?1';
  headers['Sec-Fetch-Dest'] = 'document';
  headers['sec-ch-ua'] = clientHints['sec-ch-ua'];
  headers['sec-ch-ua-mobile'] = clientHints['sec-ch-ua-mobile'];
  headers['sec-ch-ua-platform'] = clientHints['sec-ch-ua-platform'];
  return headers;
}

function ensureWorkspaceManagedBrowserRequestHeaderHook(targetSession: Session, binding: WorkspaceBrowserBinding) {
  if (binding.platform !== 'whatsapp') {
    return;
  }
  const hookKey = binding.partitionKey || binding.instanceId;
  const normalizedUserAgent = normalizeManagedBrowserUserAgent(binding.userAgent);
  workspaceManagedBrowserRequestHeaderUserAgents.set(hookKey, normalizedUserAgent);
  if (workspaceManagedBrowserRequestHeaderHookKeys.has(hookKey)) {
    return;
  }
  workspaceManagedBrowserRequestHeaderHookKeys.add(hookKey);
  targetSession.webRequest.onBeforeSendHeaders(
    {
      urls: ['https://web.whatsapp.com/*']
    },
    (details, callback) => {
      if (details.resourceType !== 'mainFrame') {
        callback({ requestHeaders: details.requestHeaders });
        return;
      }
      const userAgent = workspaceManagedBrowserRequestHeaderUserAgents.get(hookKey) ?? normalizedUserAgent;
      callback({
        requestHeaders: mergeWorkspaceWhatsAppMainFrameRequestHeaders(details.requestHeaders, userAgent)
      });
    }
  );
}

function isRuntimePlatform(platform: string): platform is RuntimePlatform {
  return platform === 'telegram' || platform === 'whatsapp';
}

function buildRuntimeControllerKey(target: { platform: string; viewId: string; accountId: string }) {
  return `${target.platform}:${target.viewId}:${target.accountId}`;
}

function buildContactProfileScopedAccountId(platform: string, accountId: string) {
  const normalizedPlatform = platform.trim();
  const normalizedAccountId = accountId.trim();
  if (!normalizedAccountId) {
    return normalizedAccountId;
  }
  if (normalizedAccountId.includes(':') || !normalizedPlatform) {
    return normalizedAccountId;
  }
  return `${normalizedPlatform}:${normalizedAccountId}`;
}

function normalizeRuntimeContactProfilePanelText(value: unknown) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

function buildRuntimeContactProfileAccountSnapshot(target: RuntimeBridgeTargetMetaV1): ContactProfileAccountSnapshotV1 {
  const platform = normalizeRuntimeContactProfilePanelText(target.platform);
  const instanceId = normalizeRuntimeContactProfilePanelText(target.accountId);
  const persistenceInstance = localPersistenceRuntime
    .snapshot()
    .instances.find((instance) => instance.platform === platform && instance.instanceId === instanceId);
  const observed = pluginObservedPlatformStates.get(buildObservedPlatformStateKey(platform, instanceId));
  const identity = observed?.identity;
  const identityRecord = identity as (HostPluginObservedIdentitySnapshot & {
    avatarAssetId?: string;
    avatarSha256?: string;
    avatarUploadedAt?: string;
  }) | undefined;
  const externalAccountUid =
    normalizeRuntimeContactProfilePanelText(identity?.uid) ||
    normalizeRuntimeContactProfilePanelText(persistenceInstance?.cachedUid) ||
    undefined;
  const displayName =
    normalizeRuntimeContactProfilePanelText(identity?.displayName) ||
    normalizeRuntimeContactProfilePanelText(persistenceInstance?.cachedDisplayName) ||
    normalizeRuntimeContactProfilePanelText(persistenceInstance?.displayName) ||
    externalAccountUid ||
    platform ||
    'social-account';
  const avatarUrl =
    normalizeRuntimeContactProfilePanelText(identity?.avatarUrl) ||
    normalizeRuntimeContactProfilePanelText(persistenceInstance?.cachedAvatarUrl) ||
    undefined;
  const avatarAssetId =
    normalizeRuntimeContactProfilePanelText(identityRecord?.avatarAssetId) ||
    undefined;

  return {
    platform,
    instanceId,
    sessionId: instanceId || undefined,
    externalAccountUid,
    displayName,
    avatarUrl,
    avatarAssetId,
    authState:
      normalizeRuntimeContactProfilePanelText(observed?.authState) ||
      normalizeRuntimeContactProfilePanelText(persistenceInstance?.status) ||
      'logged_in',
    capturedAt: new Date().toISOString()
  };
}

async function ensureRuntimeContactProfileAccountSnapshot(
  target: RuntimeBridgeTargetMetaV1,
  accountId = buildContactProfileScopedAccountId(target.platform, target.accountId)
): Promise<void> {
  const normalizedAccountId = normalizeRuntimeContactProfilePanelText(accountId);
  if (!normalizedAccountId) {
    return;
  }
  await contactProfileRuntime.upsertAccountSnapshot(
    normalizedAccountId,
    buildRuntimeContactProfileAccountSnapshot(target)
  );
}

function normalizeRuntimeContactProfilePanelConversation(
  conversation: RuntimeContactProfilePanelLoadRequestV1['conversation']
): RuntimeContactProfilePanelLoadRequestV1['conversation'] {
  const conversationId = normalizeRuntimeContactProfilePanelText(conversation?.conversationId);
  const peerId =
    normalizeRuntimeContactProfilePanelText(conversation?.peerId) ||
    conversationId;
  return {
    conversationId,
    peerId,
    title: normalizeRuntimeContactProfilePanelText(conversation?.title) || peerId || conversationId,
    kind: normalizeRuntimeContactProfilePanelText(conversation?.kind) || 'user',
    avatarUrl: normalizeRuntimeContactProfilePanelText(conversation?.avatarUrl) || undefined,
    avatarInitials: normalizeRuntimeContactProfilePanelText(conversation?.avatarInitials) || undefined,
    avatarColor: normalizeRuntimeContactProfilePanelText(conversation?.avatarColor) || undefined,
    firstVisibleMessageDate: normalizeRuntimeContactProfilePanelText(conversation?.firstVisibleMessageDate) || undefined
  };
}

function normalizeRuntimeContactProfilePanelProfileData(profileData: Record<string, unknown> | null | undefined) {
  const normalized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(profileData ?? {})) {
    if (!key.trim()) {
      continue;
    }
    normalized[key] = typeof value === 'string' ? value.trim() : value;
  }
  return normalized;
}

function normalizeRuntimeContactProfilePanelColor(value: unknown) {
  const normalized = normalizeRuntimeContactProfilePanelText(value);
  if (/^#[0-9a-f]{6}$/i.test(normalized)) {
    return normalized;
  }
  if (/^#[0-9a-f]{3}$/i.test(normalized)) {
    const [, r, g, b] = normalized;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return '';
}

async function persistRuntimeContactProfilePanelFieldColors(
  changes: RuntimeContactProfilePanelSaveRequestV1['fieldColorChanges']
) {
  const normalizedChanges = (Array.isArray(changes) ? changes : [])
    .map((change) => ({
      fieldKey: normalizeRuntimeContactProfilePanelText(change?.fieldKey),
      color: normalizeRuntimeContactProfilePanelColor(change?.color)
    }))
    .filter((change) => change.fieldKey && change.color);

  if (normalizedChanges.length <= 0) {
    return;
  }

  const schemas = await contactProfileRuntime.getFieldSchemas().catch(() => null);
  if (!schemas) {
    return;
  }

  const colorByFieldKey = new Map(normalizedChanges.map((change) => [change.fieldKey, change.color]));
  let changed = false;
  const nextPayload: ContactProfileFieldSchemaSetV1 = {
    ...schemas,
    fields: schemas.fields.map((field) => {
      const color = colorByFieldKey.get(field.fieldKey);
      if (!color || normalizeRuntimeContactProfilePanelColor(field.color) === color) {
        return field;
      }
      changed = true;
      return {
        ...field,
        color
      };
    })
  };

  if (changed) {
    await contactProfileRuntime.upsertFieldSchemas(nextPayload);
  }
}

function normalizeRuntimeContactProfilePanelTargetUid(value: unknown) {
  const normalized = normalizeRuntimeContactProfilePanelText(value);
  if (!normalized) {
    return '';
  }
  if (/^[A-Za-z0-9@._+-]{1,128}$/.test(normalized)) {
    return normalized;
  }
  return 'runtime-' + createHash('sha256').update(normalized).digest('hex').slice(0, 32);
}

function buildRuntimeContactProfilePanelAllowedFieldKeys(
  schemas: ContactProfileFieldSchemaSetV1 | null | undefined
) {
  if (!schemas || !Array.isArray(schemas.fields)) {
    return null;
  }
  return new Set(
    schemas.fields
      .filter((field) => field && field.isEnabled !== false)
      .map((field) => normalizeRuntimeContactProfilePanelText(field.fieldKey))
      .filter(Boolean)
  );
}

function buildRuntimeContactProfilePanelFieldMap(
  schemas: ContactProfileFieldSchemaSetV1 | null | undefined
) {
  if (!schemas || !Array.isArray(schemas.fields)) {
    return null;
  }
  const fieldMap = new Map<string, ContactProfileFieldSchemaSetV1['fields'][number]>();
  for (const field of schemas.fields) {
    const fieldKey = normalizeRuntimeContactProfilePanelText(field?.fieldKey);
    if (fieldKey && field?.isEnabled !== false) {
      fieldMap.set(fieldKey, field);
    }
  }
  return fieldMap;
}

function normalizeRuntimeContactProfilePanelFieldType(field: ContactProfileFieldSchemaSetV1['fields'][number] | undefined) {
  const rawField = field as (ContactProfileFieldSchemaSetV1['fields'][number] & {
    fieldType?: unknown;
    inputType?: unknown;
    valueType?: unknown;
    itemType?: unknown;
  }) | undefined;
  return normalizeRuntimeContactProfilePanelText(
    rawField?.type ?? rawField?.fieldType ?? rawField?.inputType ?? rawField?.valueType ?? rawField?.itemType
  )
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}


function isRuntimeContactProfilePanelMultiSelectFieldType(type: string) {
  return type === 'multi_select' || type === 'multiple_select' || type === 'multi' || type === 'checkboxes' || type === 'checkbox_group';
}

function isRuntimeContactProfilePanelBooleanFieldType(type: string) {
  return type === 'boolean' || type === 'bool' || type === 'switch';
}

function isRuntimeContactProfilePanelDateFieldType(type: string) {
  return type === 'date';
}

function isRuntimeContactProfilePanelDateTimeFieldType(type: string) {
  return type === 'datetime' || type === 'date_time' || type === 'timestamp';
}

function normalizeRuntimeContactProfilePanelDateString(value: string) {
  const normalized = value.trim();
  if (!normalized) {
    return undefined;
  }
  const dateMatch = normalized.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (dateMatch) {
    return [dateMatch[1], dateMatch[2].padStart(2, '0'), dateMatch[3].padStart(2, '0')].join('-');
  }
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return undefined;
  }
  return parsed.toISOString().slice(0, 10);
}

const RUNTIME_CONTACT_PROFILE_FIRST_CONTACT_FIELD_ALIASES = [
  'beginTime',
  'firstContactDate',
  'firstContactAt',
  'firstContactTime',
  'firstContactedAt',
  'firstObservedAt'
];

function readRuntimeContactProfilePanelFirstContactDate(
  profileData: Record<string, unknown> | null | undefined,
  fieldSchemas?: ContactProfileFieldSchemaSetV1 | null
) {
  if (!profileData) {
    return '';
  }

  const candidateKeys: string[] = [];
  const pushCandidateKey = (fieldKey: string | undefined) => {
    const normalizedFieldKey = normalizeRuntimeContactProfilePanelText(fieldKey);
    if (normalizedFieldKey && !candidateKeys.includes(normalizedFieldKey)) {
      candidateKeys.push(normalizedFieldKey);
    }
  };
  const schemaFieldKey = resolveRuntimeContactProfilePanelFirstContactFieldKey(fieldSchemas);
  pushCandidateKey(schemaFieldKey);
  RUNTIME_CONTACT_PROFILE_FIRST_CONTACT_FIELD_ALIASES.forEach(pushCandidateKey);

  let earliestDate = '';
  for (const fieldKey of candidateKeys) {
    const dateOnly = normalizeRuntimeContactProfilePanelDateString(
      normalizeRuntimeContactProfilePanelText(profileData[fieldKey])
    );
    if (dateOnly) {
      earliestDate = !earliestDate || dateOnly < earliestDate ? dateOnly : earliestDate;
    }
  }
  return earliestDate;
}

function resolveRuntimeContactProfilePanelExistingFirstContactFieldKey(
  profileData: Record<string, unknown> | null | undefined,
  fieldSchemas?: ContactProfileFieldSchemaSetV1 | null
) {
  if (!profileData) {
    return '';
  }
  const candidateKeys: string[] = [];
  const pushCandidateKey = (fieldKey: string | undefined) => {
    const normalizedFieldKey = normalizeRuntimeContactProfilePanelText(fieldKey);
    if (normalizedFieldKey && !candidateKeys.includes(normalizedFieldKey)) {
      candidateKeys.push(normalizedFieldKey);
    }
  };
  pushCandidateKey(resolveRuntimeContactProfilePanelFirstContactFieldKey(fieldSchemas));
  RUNTIME_CONTACT_PROFILE_FIRST_CONTACT_FIELD_ALIASES.forEach(pushCandidateKey);
  return candidateKeys.find((fieldKey) => normalizeRuntimeContactProfilePanelDateString(
    normalizeRuntimeContactProfilePanelText(profileData[fieldKey])
  )) ?? '';
}

function resolveRuntimeContactProfilePanelFirstContactFieldKey(
  fieldSchemas?: ContactProfileFieldSchemaSetV1 | null
) {
  const enabledFields = (fieldSchemas?.fields ?? [])
    .filter((field) => field?.isEnabled !== false && normalizeRuntimeContactProfilePanelText(field?.fieldKey));
  if (enabledFields.length <= 0) {
    return 'beginTime';
  }

  const aliasSet = new Set(RUNTIME_CONTACT_PROFILE_FIRST_CONTACT_FIELD_ALIASES.map((fieldKey) => fieldKey.toLowerCase()));
  const aliasField = enabledFields.find((field) => aliasSet.has(normalizeRuntimeContactProfilePanelText(field.fieldKey).toLowerCase()));
  if (aliasField) {
    return normalizeRuntimeContactProfilePanelText(aliasField.fieldKey);
  }

  const matchedField = enabledFields.find((field) => {
    const fieldKey = normalizeRuntimeContactProfilePanelText(field.fieldKey);
    const label = normalizeRuntimeContactProfilePanelText(field.label);
    const haystack = `${fieldKey} ${label}`.toLowerCase();
    return (
      /first.*contact|contact.*first|first.*observed|begin.*time|started.*at|contact.*date/.test(haystack) ||
      haystack.includes('首次接触') ||
      haystack.includes('开始时间') ||
      haystack.includes('对接日期') ||
      haystack.includes('对接时间')
    );
  });

  return matchedField ? normalizeRuntimeContactProfilePanelText(matchedField.fieldKey) : '';
}

function applyRuntimeContactProfilePanelFirstContactDate(
  profileData: Record<string, unknown>,
  fieldSchemas: ContactProfileFieldSchemaSetV1 | null | undefined,
  firstContactDate: string | undefined
) {
  const normalizedDate = normalizeRuntimeContactProfilePanelDateString(firstContactDate ?? '');
  const fieldKey = resolveRuntimeContactProfilePanelFirstContactFieldKey(fieldSchemas);
  if (!normalizedDate) {
    return false;
  }

  const currentDate = readRuntimeContactProfilePanelFirstContactDate(profileData, fieldSchemas);
  if (currentDate) {
    return false;
  }

  const writableFieldKey = fieldKey || resolveRuntimeContactProfilePanelExistingFirstContactFieldKey(profileData, fieldSchemas);
  if (!writableFieldKey) {
    return false;
  }

  profileData[writableFieldKey] = normalizedDate;
  return true;
}

async function resolveRuntimeContactProfilePanelFirstConversationDate(
  platform: string,
  accountId: string,
  conversation: RuntimeContactProfilePanelLoadRequestV1['conversation'] & {
    firstVisibleMessageDate?: string;
  }
) {
  const normalizedPlatform = normalizeRuntimeContactProfilePanelText(platform);
  const normalizedAccountId = normalizeRuntimeContactProfilePanelText(accountId);
  const conversationId = normalizeRuntimeContactProfilePanelText(conversation?.conversationId);
  if (!normalizedPlatform || !normalizedAccountId || !conversationId) {
    return '';
  }

  const contextResult = await conversationArchiveRuntime.queryConversationContext({
    platform: normalizedPlatform,
    accountId: normalizedAccountId,
    conversationId,
    messageLimit: 1000,
    translatedMessageLimit: 0,
    attachmentLimit: 0,
    targetLang: 'zh-CN',
    mode: 'translate'
  });
  const messageDates = contextResult.messages
    .map((message) => normalizeRuntimeContactProfilePanelDateString(message.sentAt ?? message.updatedAt ?? ''))
    .filter((date): date is string => Boolean(date));
  const threadDate = normalizeRuntimeContactProfilePanelDateString(contextResult.thread?.firstObservedAt ?? '');
  const visibleDate = normalizeRuntimeContactProfilePanelDateString(conversation.firstVisibleMessageDate ?? '');
  const candidateDates = [
    visibleDate,
    threadDate,
    ...messageDates
  ].filter((date): date is string => Boolean(date));
  return candidateDates.reduce<string>((earliest, current) => (!earliest || current < earliest ? current : earliest), '');
}

function normalizeRuntimeContactProfilePanelDateTimeString(value: string) {
  const normalized = value.trim();
  if (!normalized) {
    return undefined;
  }
  const dateOnly = normalizeRuntimeContactProfilePanelDateString(normalized);
  if (dateOnly && /^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(normalized)) {
    return new Date(dateOnly + 'T00:00:00.000Z').toISOString();
  }
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return undefined;
  }
  return parsed.toISOString();
}

function normalizeRuntimeContactProfilePanelSchemaValue(
  field: ContactProfileFieldSchemaSetV1['fields'][number] | undefined,
  value: unknown
) {
  if (value === null || value === undefined) {
    return undefined;
  }

  const type = normalizeRuntimeContactProfilePanelFieldType(field);
  if (Array.isArray(value)) {
    const values = value.map((entry) => normalizeRuntimeContactProfilePanelText(entry)).filter(Boolean);
    return values.length > 0 ? values : undefined;
  }

  if (typeof value === 'string') {
    const normalizedText = value.trim();
    if (!normalizedText) {
      return undefined;
    }
    if (isRuntimeContactProfilePanelDateFieldType(type)) {
      return normalizeRuntimeContactProfilePanelDateString(normalizedText);
    }
    if (isRuntimeContactProfilePanelDateTimeFieldType(type)) {
      return normalizeRuntimeContactProfilePanelDateTimeString(normalizedText);
    }
    if (type === 'integer' || type === 'int') {
      return /^-?\d+$/.test(normalizedText) ? Number.parseInt(normalizedText, 10) : undefined;
    }
    if (type === 'decimal' || type === 'number' || type === 'float' || type === 'double') {
      const normalizedNumber = Number(normalizedText);
      return Number.isFinite(normalizedNumber) ? normalizedNumber : undefined;
    }
    if (isRuntimeContactProfilePanelBooleanFieldType(type)) {
      const normalizedBooleanText = normalizedText.toLowerCase();
      if (['true', '1', 'yes', 'y', 'on', '是'].includes(normalizedBooleanText)) {
        return true;
      }
      if (['false', '0', 'no', 'n', 'off', '否'].includes(normalizedBooleanText)) {
        return false;
      }
      return undefined;
    }
    if (isRuntimeContactProfilePanelMultiSelectFieldType(type)) {
      return [normalizedText];
    }
    return normalizedText;
  }

  if (type === 'integer' || type === 'int') {
    return typeof value === 'number' && Number.isInteger(value) ? value : undefined;
  }
  if (type === 'decimal' || type === 'number' || type === 'float' || type === 'double') {
    return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
  }
  if (isRuntimeContactProfilePanelBooleanFieldType(type)) {
    return typeof value === 'boolean' ? value : undefined;
  }

  return value;
}

function sanitizeRuntimeContactProfilePanelProfileData(
  profileData: Record<string, unknown>,
  fieldSchemas: ContactProfileFieldSchemaSetV1 | null | undefined
) {
  const fieldMap = buildRuntimeContactProfilePanelFieldMap(fieldSchemas);
  const nextProfileData: Record<string, unknown> = {};
  for (const [fieldKey, value] of Object.entries(profileData)) {
    const normalizedFieldKey = normalizeRuntimeContactProfilePanelText(fieldKey);
    if (!normalizedFieldKey || normalizedFieldKey === 'kind') {
      continue;
    }
    const field = fieldMap?.get(normalizedFieldKey);
    if (fieldMap && !field) {
      continue;
    }
    const normalizedValue = normalizeRuntimeContactProfilePanelSchemaValue(field, value);
    if (normalizedValue !== undefined) {
      nextProfileData[normalizedFieldKey] = normalizedValue;
    }
  }
  return nextProfileData;
}

function buildRuntimeContactProfilePanelCreateProfileData(
  conversation: RuntimeContactProfilePanelLoadRequestV1['conversation'],
  profileData: Record<string, unknown>,
  allowedFieldKeys: Set<string> | null
) {
  const nextProfileData: Record<string, unknown> = {};
  const canUseField = (fieldKey: string) => !allowedFieldKeys || allowedFieldKeys.has(fieldKey);
  for (const [fieldKey, value] of Object.entries(profileData)) {
    const normalizedFieldKey = normalizeRuntimeContactProfilePanelText(fieldKey);
    if (!normalizedFieldKey || normalizedFieldKey === 'kind' || !canUseField(normalizedFieldKey)) {
      continue;
    }
    const normalizedText = normalizeRuntimeContactProfilePanelText(value);
    if (typeof value === 'string' && !normalizedText) {
      continue;
    }
    if (value === null || value === undefined) {
      continue;
    }
    nextProfileData[normalizedFieldKey] = typeof value === 'string' ? normalizedText : value;
  }

  const title = normalizeRuntimeContactProfilePanelText(conversation.title);
  if (canUseField('name')) {
    nextProfileData.name = normalizeRuntimeContactProfilePanelText(nextProfileData.name) || title;
  }
  const peerId = normalizeRuntimeContactProfilePanelText(conversation.peerId);
  if (peerId && canUseField('peerId')) {
    nextProfileData.peerId = peerId;
  }
  const conversationId = normalizeRuntimeContactProfilePanelText(conversation.conversationId);
  if (conversationId && canUseField('conversationId')) {
    nextProfileData.conversationId = conversationId;
  }

  return nextProfileData;
}

function buildRuntimeContactProfilePanelCreatePayload(
  conversation: RuntimeContactProfilePanelLoadRequestV1['conversation'],
  profileData: Record<string, unknown>,
  fieldSchemas: ContactProfileFieldSchemaSetV1 | null | undefined,
  firstContactDate?: string
): CreateContactProfileRequestV1 | null {
  const rawTargetUid = normalizeRuntimeContactProfilePanelText(conversation.peerId) ||
    normalizeRuntimeContactProfilePanelText(conversation.conversationId);
  const targetUid = normalizeRuntimeContactProfilePanelTargetUid(rawTargetUid);
  if (!targetUid) {
    return null;
  }
  const title = normalizeRuntimeContactProfilePanelText(conversation.title) || rawTargetUid || targetUid;
  const allowedFieldKeys = buildRuntimeContactProfilePanelAllowedFieldKeys(fieldSchemas);
  const rawProfileData = buildRuntimeContactProfilePanelCreateProfileData(conversation, profileData, allowedFieldKeys);
  const nextProfileData = sanitizeRuntimeContactProfilePanelProfileData(rawProfileData, fieldSchemas);
  applyRuntimeContactProfilePanelFirstContactDate(nextProfileData, fieldSchemas, firstContactDate);
  const displayName = normalizeRuntimeContactProfilePanelText(nextProfileData.name) || title || targetUid;
  return {
    targetUid,
    displayName,
    avatarUrl: normalizeRuntimeContactProfilePanelText(conversation.avatarUrl) || undefined,
    profileData: nextProfileData
  };
}

function buildRuntimeContactProfilePanelUpdatePayload(
  detail: ContactProfileDetailV1,
  profileData: Record<string, unknown>,
  fieldSchemas: ContactProfileFieldSchemaSetV1 | null | undefined,
  firstContactDate?: string
): PatchContactProfileRequestV1 {
  const nextProfileData = sanitizeRuntimeContactProfilePanelProfileData(detail.profileData ?? {}, fieldSchemas);
  const sanitizedProfileData = sanitizeRuntimeContactProfilePanelProfileData(profileData, fieldSchemas);
  const allowedFieldKeys = buildRuntimeContactProfilePanelAllowedFieldKeys(fieldSchemas);
  for (const [fieldKey] of Object.entries(profileData)) {
    const normalizedFieldKey = normalizeRuntimeContactProfilePanelText(fieldKey);
    if (
      !normalizedFieldKey ||
      normalizedFieldKey === 'kind' ||
      (allowedFieldKeys && !allowedFieldKeys.has(normalizedFieldKey))
    ) {
      continue;
    }
    if (Object.prototype.hasOwnProperty.call(sanitizedProfileData, normalizedFieldKey)) {
      nextProfileData[normalizedFieldKey] = sanitizedProfileData[normalizedFieldKey];
    } else {
      // The contact-profile service PATCH endpoint is merge-based; null is the explicit delete marker.
      nextProfileData[normalizedFieldKey] = null;
    }
  }
  applyRuntimeContactProfilePanelFirstContactDate(nextProfileData, fieldSchemas, firstContactDate);
  return {
    profileData: nextProfileData
  };
}

async function loadRuntimeContactProfilePanel(
  request: RuntimeContactProfilePanelLoadRequestV1
): Promise<RuntimeContactProfilePanelLoadResultV1> {
  const accountId = buildContactProfileScopedAccountId(request.platform, request.accountId);
  const conversation = normalizeRuntimeContactProfilePanelConversation(request.conversation);
  const matchedContactId = normalizeRuntimeContactProfilePanelText(request.matchedContactId);

  const schemas = await contactProfileRuntime.getEffectiveSchemas().catch(() => null);
  const fieldSchemas = schemas?.fieldSchema ?? null;
  const tagSchema = schemas?.tagSchema ?? null;

  let detail: ContactProfileDetailV1 | null = null;
  let matchedContact: ContactProfileListItemV1 | null = null;

  if (matchedContactId) {
    detail = await contactProfileRuntime.getContactProfile(accountId, matchedContactId);
    matchedContact = detail.contact;
  } else {
    const resolved = await contactProfileRuntime.resolveObservedConversation({
      accountId,
      peerId: conversation.peerId,
      conversationId: conversation.conversationId,
      title: conversation.title
    });
    detail = resolved.detail ?? null;
    matchedContact = resolved.matched ?? null;
  }

  if (detail) {
    const firstContactDate = await resolveRuntimeContactProfilePanelFirstConversationDate(
      request.platform,
      request.accountId,
      conversation
    ).catch((error) => {
      console.warn('[runtime-contact-profile-panel] first contact date resolve failed', {
        platform: request.platform,
        instanceId: request.accountId,
        conversationId: conversation.conversationId,
        error: error instanceof Error ? error.message : String(error)
      });
      return '';
    });
    const nextProfileData = {
      ...(detail.profileData ?? {})
    };
    const didApplyFirstContactDate = applyRuntimeContactProfilePanelFirstContactDate(
      nextProfileData,
      fieldSchemas,
      firstContactDate
    );
    if (didApplyFirstContactDate) {
      await contactProfileRuntime.patchContactProfile(accountId, detail.contact.id, {
        profileData: nextProfileData
      }).then((updated) => {
        detail = updated.profile;
        matchedContact = updated.profile.contact;
        if (isRuntimePlatform(request.platform)) {
          void refreshWorkspaceConversationDecorations(request.platform, request.accountId).catch((error) => {
            console.warn('[runtime-contact-profile-panel] first contact decoration refresh failed', {
              platform: request.platform,
              instanceId: request.accountId,
              error: error instanceof Error ? error.message : String(error)
            });
          });
        }
      }).catch((error) => {
        console.warn('[runtime-contact-profile-panel] first contact patch skipped', {
          platform: request.platform,
          instanceId: request.accountId,
          contactId: detail?.contact.id,
          conversationId: conversation.conversationId,
          error: error instanceof Error ? error.message : String(error)
        });
      });
    }
  } else if (conversation.conversationId && conversation.title) {
    const firstContactDate = await resolveRuntimeContactProfilePanelFirstConversationDate(
      request.platform,
      request.accountId,
      conversation
    ).catch((error) => {
      console.warn('[runtime-contact-profile-panel] auto create first contact date resolve failed', {
        platform: request.platform,
        instanceId: request.accountId,
        conversationId: conversation.conversationId,
        error: error instanceof Error ? error.message : String(error)
      });
      return '';
    });
    const createPayload = buildRuntimeContactProfilePanelCreatePayload(
      conversation,
      {},
      fieldSchemas,
      firstContactDate
    );
    if (createPayload) {
      await ensureRuntimeContactProfileAccountSnapshot(request, accountId);
      await createRuntimeContactProfileWithValidationFallback(
        accountId,
        createPayload,
        firstContactDate,
        fieldSchemas
      ).then((created) => {
        detail = created.profile;
        matchedContact = created.profile.contact;
        if (isRuntimePlatform(request.platform)) {
          void refreshWorkspaceConversationDecorations(request.platform, request.accountId).catch((error) => {
            console.warn('[runtime-contact-profile-panel] auto create decoration refresh failed', {
              platform: request.platform,
              instanceId: request.accountId,
              error: error instanceof Error ? error.message : String(error)
            });
          });
        }
      }).catch((error) => {
        console.warn('[runtime-contact-profile-panel] auto create skipped', {
          platform: request.platform,
          instanceId: request.accountId,
          conversationId: conversation.conversationId,
          error: error instanceof Error ? error.message : String(error)
        });
      });
    }
  }

  const tagValues = detail?.tagValues
    ? { version: detail.tagSchemaVersion, values: detail.tagValues }
    : detail
      ? await contactProfileRuntime.getContactTags(accountId, detail.contact.id).catch(() => null)
      : null;

  return {
    accountId,
    conversation,
    matchedContact,
    detail,
    fieldSchemas,
    tagSchema,
    tagValues,
    summaryVisibilityOverrides: resolveContactProfileSummaryVisibilityOverrides()
  };
}

const RUNTIME_CONTACT_PROFILE_AUTO_CREATE_TTL_MS = 10 * 60 * 1000;
const runtimeContactProfileAutoCreateInFlight = new Set<string>();
const runtimeContactProfileAutoCreatedAt = new Map<string, number>();
const runtimeContactProfileAutoAttemptedAt = new Map<string, number>();

type RuntimeConversationListLookupWithContext = RuntimeConversationListDecorationsRequestV1['rows'][number] & {
  kind?: string;
  active?: boolean;
  avatarUrl?: string;
  avatarInitials?: string;
  avatarColor?: string;
  firstVisibleMessageDate?: string;
};

type RuntimeConversationListFeedback = {
  tone: 'success' | 'error' | 'info';
  message: string;
  conversationId?: string;
  contactId?: string;
  code?: string;
};

type RuntimeConversationProfileRecordEnsureResult = {
  changed: boolean;
  feedback: RuntimeConversationListFeedback[];
};

const runtimeConversationProfileRecordsEnsureInFlight = new Set<string>();

function buildRuntimeConversationProfileRecordsEnsureKey(request: RuntimeConversationListDecorationsRequestV1) {
  return [
    request.platform,
    request.accountId,
    request.rows
      .map((row) => [
        normalizeRuntimeContactProfilePanelText(row.conversationId),
        normalizeRuntimeContactProfilePanelText(row.peerId),
        normalizeRuntimeContactProfilePanelText(row.username),
        normalizeRuntimeContactProfilePanelText(row.phone),
        normalizeRuntimeContactProfilePanelText(row.titlePhone),
        normalizeRuntimeContactProfilePanelText(row.title),
        row.active === true ? '1' : '0'
      ].join(':'))
      .filter(Boolean)
      .join('|')
  ].join('::');
}

function pruneRuntimeContactProfileAutoCreateCache(now = Date.now()) {
  for (const [key, createdAt] of runtimeContactProfileAutoCreatedAt.entries()) {
    if (now - createdAt > RUNTIME_CONTACT_PROFILE_AUTO_CREATE_TTL_MS) {
      runtimeContactProfileAutoCreatedAt.delete(key);
    }
  }
  for (const [key, attemptedAt] of runtimeContactProfileAutoAttemptedAt.entries()) {
    if (now - attemptedAt > RUNTIME_CONTACT_PROFILE_AUTO_CREATE_TTL_MS) {
      runtimeContactProfileAutoAttemptedAt.delete(key);
    }
  }
}

function isRuntimeContactProfileValidationError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return /contact_profile_validation_failed|validation failed/i.test(message);
}

function omitRuntimeContactProfileFirstContactFields(
  profileData: Record<string, unknown>,
  fieldSchemas: ContactProfileFieldSchemaSetV1 | null | undefined
) {
  const nextProfileData = {
    ...profileData
  };
  const fieldKeys = new Set(RUNTIME_CONTACT_PROFILE_FIRST_CONTACT_FIELD_ALIASES);
  const schemaFieldKey = resolveRuntimeContactProfilePanelFirstContactFieldKey(fieldSchemas);
  if (schemaFieldKey) {
    fieldKeys.add(schemaFieldKey);
  }
  for (const fieldKey of fieldKeys) {
    delete nextProfileData[fieldKey];
  }
  return nextProfileData;
}

function buildRuntimeContactProfileAutoCreatePayload(
  row: RuntimeConversationListLookupWithContext,
  firstContactDate: string,
  fieldSchemas: ContactProfileFieldSchemaSetV1 | null | undefined
): CreateContactProfileRequestV1 | null {
  const conversationId = normalizeRuntimeContactProfilePanelText(row.conversationId);
  const peerId = normalizeRuntimeContactProfilePanelText(row.peerId) || conversationId;
  const title = normalizeRuntimeContactProfilePanelText(row.title) || peerId || conversationId;
  const targetUid = normalizeRuntimeContactProfilePanelTargetUid(peerId || conversationId);
  if (!targetUid || !title) {
    return null;
  }

  const allowedFieldKeys = buildRuntimeContactProfilePanelAllowedFieldKeys(fieldSchemas);
  const rawProfileData: Record<string, unknown> = {};
  const setTextField = (fieldKey: string, value: unknown) => {
    if (allowedFieldKeys && !allowedFieldKeys.has(fieldKey)) {
      return;
    }
    const normalizedValue = normalizeRuntimeContactProfilePanelText(value);
    if (normalizedValue) {
      rawProfileData[fieldKey] = normalizedValue;
    }
  };

  setTextField('displayName', title);
  setTextField('name', title);
  setTextField('peerId', peerId);
  setTextField('conversationId', conversationId);
  setTextField('username', row.username);
  setTextField('kind', normalizeRuntimeContactProfilePanelText(row.kind) || 'user');
  const phoneCandidate =
    normalizeRuntimeContactProfilePanelText(row.phone) ||
    normalizeRuntimeContactProfilePanelText(row.titlePhone) ||
    peerId.replace(/[^\d+]/g, '');
  if (phoneCandidate.length >= 5) {
    setTextField('phone', phoneCandidate);
  }

  const profileData = sanitizeRuntimeContactProfilePanelProfileData(rawProfileData, fieldSchemas);
  applyRuntimeContactProfilePanelFirstContactDate(profileData, fieldSchemas, firstContactDate);

  return {
    targetUid,
    displayName: title,
    avatarUrl: normalizeRuntimeContactProfilePanelText(row.avatarUrl) || undefined,
    profileData
  };
}

async function createRuntimeContactProfileWithValidationFallback(
  accountId: string,
  createPayload: CreateContactProfileRequestV1,
  firstContactDate: string,
  fieldSchemas: ContactProfileFieldSchemaSetV1 | null | undefined
) {
  try {
    return await contactProfileRuntime.createContactProfile(accountId, createPayload);
  } catch (error) {
    const fallbackProfileData = omitRuntimeContactProfileFirstContactFields(
      createPayload.profileData ?? {},
      fieldSchemas
    );
    const canRetryWithoutFirstContact =
      isRuntimeContactProfileValidationError(error) &&
      Object.keys(fallbackProfileData).length !== Object.keys(createPayload.profileData ?? {}).length;
    if (!canRetryWithoutFirstContact) {
      throw error;
    }

    const created = await contactProfileRuntime.createContactProfile(accountId, {
      ...createPayload,
      profileData: fallbackProfileData
    });
    if (firstContactDate) {
      const nextProfileData = {
        ...(created.profile.profileData ?? {})
      };
      if (applyRuntimeContactProfilePanelFirstContactDate(nextProfileData, fieldSchemas, firstContactDate)) {
        await contactProfileRuntime.patchContactProfile(accountId, created.profile.contact.id, {
          profileData: nextProfileData
        }).catch((patchError) => {
          console.warn('[runtime-bridge] auto contact profile first contact patch skipped', {
            accountId,
            contactId: created.profile.contact.id,
            error: patchError instanceof Error ? patchError.message : String(patchError)
          });
        });
      }
    }
    return created;
  }
}

async function ensureRuntimeConversationProfileRecords(
  request: RuntimeConversationListDecorationsRequestV1,
  decorations: RuntimeConversationListDecorationsResultV1['decorations']
): Promise<RuntimeConversationProfileRecordEnsureResult> {
  const accountId = buildContactProfileScopedAccountId(request.platform, request.accountId);
  const fieldSchemas = (await contactProfileRuntime.getEffectiveSchemas().catch(() => null))?.fieldSchema ?? null;
  const feedback: RuntimeConversationListFeedback[] = [];
  const rowsByConversationId = new Map(
    request.rows
      .map((row) => [normalizeRuntimeContactProfilePanelText(row.conversationId), row] as const)
      .filter(([conversationId]) => Boolean(conversationId))
  );
  const checkedKeys = new Set<string>();
  const matchedConversationIds = new Set<string>();
  let changed = false;

  for (const decoration of decorations) {
    const contactId = normalizeRuntimeContactProfilePanelText(decoration.matchedContactId);
    const conversationId = normalizeRuntimeContactProfilePanelText(decoration.conversationId);
    if (!contactId || !conversationId) {
      continue;
    }
    matchedConversationIds.add(conversationId);

    const checkKey = `${contactId}|${conversationId}`;
    if (checkedKeys.has(checkKey)) {
      continue;
    }
    checkedKeys.add(checkKey);

    const detail = await contactProfileRuntime.getContactProfile(accountId, contactId).catch((error) => {
      console.warn('[runtime-bridge] first contact detail load failed', {
        platform: request.platform,
        instanceId: request.accountId,
        contactId,
        conversationId,
        error: error instanceof Error ? error.message : String(error)
      });
      return null;
    });
    if (!detail) {
      continue;
    }

    const row = rowsByConversationId.get(conversationId);
    const firstContactDate = await resolveRuntimeContactProfilePanelFirstConversationDate(
      request.platform,
      request.accountId,
      {
        conversationId,
        peerId: normalizeRuntimeContactProfilePanelText(row?.peerId) || conversationId,
        title: normalizeRuntimeContactProfilePanelText(row?.title) || conversationId,
        kind: 'user',
        firstVisibleMessageDate: normalizeRuntimeContactProfilePanelText(
          (row as RuntimeConversationListLookupWithContext | undefined)?.firstVisibleMessageDate
        ) || undefined
      }
    ).catch((error) => {
      console.warn('[runtime-bridge] first contact conversation date resolve failed', {
        platform: request.platform,
        instanceId: request.accountId,
        contactId,
        conversationId,
        error: error instanceof Error ? error.message : String(error)
      });
      return '';
    });

    const nextProfileData = {
      ...(detail.profileData ?? {})
    };
    if (!applyRuntimeContactProfilePanelFirstContactDate(nextProfileData, fieldSchemas, firstContactDate)) {
      continue;
    }

    const updatedFirstContact = await contactProfileRuntime.patchContactProfile(accountId, contactId, {
      profileData: nextProfileData
    }).catch((error) => {
      console.warn('[runtime-bridge] first contact patch skipped', {
        platform: request.platform,
        instanceId: request.accountId,
        contactId,
        conversationId,
        error: error instanceof Error ? error.message : String(error)
      });
      return null;
    });
    if (!updatedFirstContact) {
      continue;
    }
    changed = true;
  }

  const now = Date.now();
  pruneRuntimeContactProfileAutoCreateCache(now);
  for (const baseRow of request.rows) {
    const row = baseRow as RuntimeConversationListLookupWithContext;
    if (row.active !== true) {
      continue;
    }

    const conversationId = normalizeRuntimeContactProfilePanelText(row.conversationId);
    const peerId = normalizeRuntimeContactProfilePanelText(row.peerId) || conversationId;
    const title = normalizeRuntimeContactProfilePanelText(row.title);
    if (!conversationId || !peerId || !title || matchedConversationIds.has(conversationId)) {
      continue;
    }

    const autoCreateKey = `${accountId}|${conversationId}|${peerId}`;
    if (runtimeContactProfileAutoCreateInFlight.has(autoCreateKey) || runtimeContactProfileAutoAttemptedAt.has(autoCreateKey)) {
      continue;
    }

    runtimeContactProfileAutoCreateInFlight.add(autoCreateKey);
    try {
      const firstContactDate = await resolveRuntimeContactProfilePanelFirstConversationDate(
        request.platform,
        request.accountId,
        {
          conversationId,
          peerId,
          title,
          kind: normalizeRuntimeContactProfilePanelText(row.kind) || 'user',
          avatarUrl: normalizeRuntimeContactProfilePanelText(row.avatarUrl) || undefined,
          avatarInitials: normalizeRuntimeContactProfilePanelText(row.avatarInitials) || undefined,
          avatarColor: normalizeRuntimeContactProfilePanelText(row.avatarColor) || undefined,
          firstVisibleMessageDate: normalizeRuntimeContactProfilePanelText(row.firstVisibleMessageDate) || undefined
        }
      ).catch((error) => {
        console.warn('[runtime-bridge] auto contact profile first contact date resolve failed', {
          platform: request.platform,
          instanceId: request.accountId,
          conversationId,
          error: error instanceof Error ? error.message : String(error)
        });
        return '';
      });
      const createPayload = buildRuntimeContactProfileAutoCreatePayload(row, firstContactDate, fieldSchemas);
      if (!createPayload) {
        continue;
      }
      await ensureRuntimeContactProfileAccountSnapshot(request, accountId);
      const created = await createRuntimeContactProfileWithValidationFallback(
        accountId,
        createPayload,
        firstContactDate,
        fieldSchemas
      );
      runtimeContactProfileAutoCreatedAt.set(autoCreateKey, Date.now());
      runtimeContactProfileAutoAttemptedAt.set(autoCreateKey, Date.now());
      feedback.push({
        tone: 'success',
        message: `已自动建档：${title}`,
        conversationId,
        contactId: created.profile.contact.id,
        code: 'contact_profile_auto_created'
      });
      changed = true;
    } catch (error) {
      console.warn('[runtime-bridge] auto contact profile create failed', {
        platform: request.platform,
        instanceId: request.accountId,
        conversationId,
        peerId,
        title,
        error: error instanceof Error ? error.message : String(error)
      });
      runtimeContactProfileAutoAttemptedAt.set(autoCreateKey, Date.now());
      feedback.push({
        tone: 'error',
        message: `自动建档失败：${title}`,
        conversationId,
        code: 'contact_profile_auto_create_failed'
      });
    } finally {
      runtimeContactProfileAutoCreateInFlight.delete(autoCreateKey);
    }
  }

  return {
    changed,
    feedback
  };
}

function scheduleRuntimeConversationProfileRecordsEnsure(
  request: RuntimeConversationListDecorationsRequestV1,
  decorations: RuntimeConversationListDecorationsResultV1['decorations']
) {
  if (!Array.isArray(request.rows) || request.rows.length === 0) {
    return;
  }
  const ensureKey = buildRuntimeConversationProfileRecordsEnsureKey(request);
  if (!ensureKey || runtimeConversationProfileRecordsEnsureInFlight.has(ensureKey)) {
    return;
  }

  runtimeConversationProfileRecordsEnsureInFlight.add(ensureKey);
  void Promise.resolve()
    .then(() => ensureRuntimeConversationProfileRecords(request, decorations))
    .then((ensureResult) => {
      if (!ensureResult.changed) {
        return;
      }
      void refreshWorkspaceConversationDecorations(request.platform, request.accountId).catch((error) => {
        console.warn('[runtime-bridge] background conversation decoration refresh failed', {
          platform: request.platform,
          instanceId: request.accountId,
          error: error instanceof Error ? error.message : String(error)
        });
      });
    })
    .catch((error) => {
      console.warn('[runtime-bridge] background conversation profile ensure failed', {
        platform: request.platform,
        instanceId: request.accountId,
        rowCount: request.rows.length,
        error: error instanceof Error ? error.message : String(error)
      });
    })
    .finally(() => {
      runtimeConversationProfileRecordsEnsureInFlight.delete(ensureKey);
    });
}


const RUNTIME_WHATSAPP_CONTACT_FACT_SYNC_BATCH_LIMIT = 100;
const RUNTIME_WHATSAPP_CONTACT_FACT_SYNC_MIN_INTERVAL_MS = 10 * 60_000;
const runtimeWhatsAppContactFactSyncMemo = new Map<string, { payloadHash: string; queuedAt: number }>();

type RuntimeWhatsAppContactFactSyncBuildResult = {
  eventId: string;
  accountSnapshot: DesktopValidContactRuntimePlatformAccountSnapshotRequestV1;
  contacts: DesktopValidContactRuntimeContactSyncRecordV1[];
};

function buildRuntimeWhatsAppContactFactPayloadHash(value: unknown) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

function normalizeRuntimeWhatsAppContactFactComparable(value: unknown) {
  return normalizeRuntimeContactProfilePanelText(value).toLowerCase();
}

function isRuntimeWhatsAppContactFactUserChatId(value: unknown) {
  const chatId = normalizeRuntimeWhatsAppDuplicateFanChatId(value).toLowerCase();
  return Boolean(
    chatId &&
      chatId.includes('@') &&
      !/@g\.us\b/.test(chatId) &&
      !/@newsletter\b/.test(chatId) &&
      !/@broadcast\b/.test(chatId)
  );
}

function normalizeRuntimeWhatsAppContactFactAccountUid(request: RuntimeConversationListDecorationsRequestV1) {
  const candidates = [
    request.currentAccountUid,
    request.currentAccountPhone,
    request.accountId,
    request.currentAccountDisplayName
  ];
  for (const candidate of candidates) {
    const normalized = normalizeRuntimeWhatsAppDuplicateFanChatId(candidate);
    if (normalized) {
      return normalized;
    }
  }
  return '';
}

function normalizeRuntimeContactFactTimestamp(value: unknown) {
  const text = normalizeRuntimeContactProfilePanelText(value);
  if (!text) {
    return undefined;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return `${text}T00:00:00.000Z`;
  }
  const parsed = Date.parse(text);
  if (!Number.isFinite(parsed)) {
    return undefined;
  }
  return new Date(parsed).toISOString();
}

function buildRuntimeWhatsAppContactFactAccountSnapshot(
  request: RuntimeConversationListDecorationsRequestV1,
  capturedAt: string
): DesktopValidContactRuntimePlatformAccountSnapshotRequestV1 | null {
  const accountUid = normalizeRuntimeWhatsAppContactFactAccountUid(request);
  const phone = normalizeRuntimeWhatsAppDuplicateFanPhone(request.currentAccountPhone || accountUid);
  if (!accountUid && !phone) {
    return null;
  }
  return {
    eventId: `runtime-whatsapp-account-snapshot:${request.accountId}:${capturedAt}`,
    platform: 'whatsapp',
    instanceId: normalizeRuntimeContactProfilePanelText(request.accountId) || undefined,
    accountUid: accountUid || undefined,
    phone: phone || undefined,
    displayName: normalizeRuntimeContactProfilePanelText(request.currentAccountDisplayName) || accountUid || phone || undefined,
    onlineStatus: 'online',
    capturedAt
  };
}

function buildRuntimeWhatsAppContactFactSyncRows(
  request: RuntimeConversationListDecorationsRequestV1,
  capturedAt: string
): DesktopValidContactRuntimeContactSyncRecordV1[] {
  const rows = Array.isArray(request.rows) ? request.rows : [];
  const contactsByUid = new Map<string, DesktopValidContactRuntimeContactSyncRecordV1>();
  for (const row of rows) {
    const contactUid = normalizeRuntimeWhatsAppDuplicateFanExternalUid(row);
    if (!contactUid || !isRuntimeWhatsAppContactFactUserChatId(contactUid)) {
      continue;
    }
    const phone = normalizeRuntimeWhatsAppDuplicateFanPhone(contactUid);
    const displayName = normalizeRuntimeContactProfilePanelText(row.title);
    const avatarUrl = normalizeRuntimeContactProfilePanelText(row.avatarUrl);
    const firstSeenAt = normalizeRuntimeContactFactTimestamp(row.firstVisibleMessageDate);
    const contactPayload = {
      contactUid,
      phone: phone || undefined,
      displayName: displayName || undefined,
      avatarUrl: avatarUrl || undefined,
      firstSeenAt,
      lastSeenAt: capturedAt
    };
    contactsByUid.set(contactUid, {
      eventType: 'snapshot_contact_seen',
      ...contactPayload,
      payloadHash: buildRuntimeWhatsAppContactFactPayloadHash(contactPayload),
      occurredAt: capturedAt,
      timeSource: 'client_observed'
    });
  }
  return Array.from(contactsByUid.values())
    .sort((left, right) => left.contactUid.localeCompare(right.contactUid))
    .slice(0, RUNTIME_WHATSAPP_CONTACT_FACT_SYNC_BATCH_LIMIT);
}

function resolveRuntimeContactFactObservedIdentity(request: RuntimeConversationListDecorationsRequestV1) {
  return pluginObservedPlatformStates.get(
    buildObservedPlatformStateKey(request.platform, request.accountId)
  )?.identity;
}

function normalizeRuntimeTelegramUsername(value: unknown) {
  const text = normalizeRuntimeContactProfilePanelText(value).replace(/^@+/, '').toLowerCase();
  if (!text || !/^(?=.{5,32}$)(?=.*[a-z])[a-z0-9_]+$/.test(text)) {
    return '';
  }
  return text;
}

function normalizeRuntimeTelegramContactUid(value: unknown) {
  const text = normalizeRuntimeContactProfilePanelText(value)
    .replace(/^telegram:/i, '')
    .replace(/^tg:/i, '')
    .trim();
  if (!/^\d{4,32}$/.test(text)) {
    return '';
  }
  return text;
}

function normalizeRuntimeTelegramConversationKind(row: RuntimeConversationListDecorationsRequestV1['rows'][number]) {
  const kind = normalizeRuntimeContactProfilePanelText(row.kind).toLowerCase();
  return kind || 'user';
}

function buildRuntimeTelegramContactFactAccountSnapshot(
  request: RuntimeConversationListDecorationsRequestV1,
  capturedAt: string
): DesktopValidContactRuntimePlatformAccountSnapshotRequestV1 | null {
  const observedIdentity = resolveRuntimeContactFactObservedIdentity(request);
  const observedUid = normalizeRuntimeContactProfilePanelText(observedIdentity?.uid);
  const observedUsername = normalizeRuntimeTelegramUsername(observedIdentity?.username);
  const observedPhone = normalizeRuntimeWhatsAppDuplicateFanPhone(observedIdentity?.phone);
  const observedDisplayName = normalizeRuntimeContactProfilePanelText(observedIdentity?.displayName);
  const accountUid =
    normalizeRuntimeTelegramContactUid(request.currentAccountUid) ||
    normalizeRuntimeTelegramContactUid(observedUid);
  const username =
    normalizeRuntimeTelegramUsername(request.currentAccountUsername) ||
    observedUsername ||
    undefined;
  const phone = normalizeRuntimeWhatsAppDuplicateFanPhone(request.currentAccountPhone) || observedPhone || undefined;
  if (!accountUid && !username && !phone) {
    return null;
  }
  return {
    eventId: `runtime-telegram-account-snapshot:${request.accountId}:${capturedAt}`,
    platform: 'telegram',
    instanceId: normalizeRuntimeContactProfilePanelText(request.accountId) || undefined,
    accountUid: accountUid || undefined,
    username,
    phone,
    displayName:
      normalizeRuntimeContactProfilePanelText(request.currentAccountDisplayName) ||
      observedDisplayName ||
      accountUid ||
      username ||
      phone ||
      undefined,
    onlineStatus: 'online',
    capturedAt
  };
}

function buildRuntimeTelegramContactFactSyncRows(
  request: RuntimeConversationListDecorationsRequestV1,
  capturedAt: string
): DesktopValidContactRuntimeContactSyncRecordV1[] {
  const rows = Array.isArray(request.rows) ? request.rows : [];
  const contactsByUid = new Map<string, DesktopValidContactRuntimeContactSyncRecordV1>();
  for (const row of rows) {
    if (normalizeRuntimeTelegramConversationKind(row) !== 'user') {
      continue;
    }
    const contactUid =
      normalizeRuntimeTelegramContactUid(row.peerId) ||
      normalizeRuntimeTelegramContactUid(row.conversationId);
    if (!contactUid) {
      continue;
    }
    const username =
      normalizeRuntimeTelegramUsername(row.username) ||
      normalizeRuntimeTelegramUsername(row.peerId) ||
      normalizeRuntimeTelegramUsername(row.conversationId) ||
      undefined;
    const phone =
      normalizeRuntimeWhatsAppDuplicateFanPhone(row.phone) ||
      normalizeRuntimeWhatsAppDuplicateFanPhone(row.titlePhone) ||
      normalizeRuntimeWhatsAppDuplicateFanTitlePhone(row.title) ||
      undefined;
    const displayName = normalizeRuntimeContactProfilePanelText(row.title);
    const avatarUrl = normalizeRuntimeContactProfilePanelText(row.avatarUrl);
    const firstSeenAt = normalizeRuntimeContactFactTimestamp(row.firstVisibleMessageDate);
    const contactPayload = {
      contactUid,
      username,
      kind: 'user',
      phone,
      displayName: displayName || undefined,
      avatarUrl: avatarUrl || undefined,
      firstSeenAt,
      lastSeenAt: capturedAt
    };
    contactsByUid.set(contactUid, {
      eventType: 'snapshot_contact_seen',
      ...contactPayload,
      payloadHash: buildRuntimeWhatsAppContactFactPayloadHash(contactPayload),
      occurredAt: capturedAt,
      timeSource: 'client_observed'
    });
  }
  return Array.from(contactsByUid.values())
    .sort((left, right) => left.contactUid.localeCompare(right.contactUid))
    .slice(0, RUNTIME_WHATSAPP_CONTACT_FACT_SYNC_BATCH_LIMIT);
}

function buildRuntimeTelegramContactFactSyncPayload(
  request: RuntimeConversationListDecorationsRequestV1
): RuntimeWhatsAppContactFactSyncBuildResult | null {
  if (request.platform !== 'telegram') {
    return null;
  }
  const capturedAt = new Date().toISOString();
  const accountSnapshot = buildRuntimeTelegramContactFactAccountSnapshot(request, capturedAt);
  if (!accountSnapshot) {
    return null;
  }
  const contacts = buildRuntimeTelegramContactFactSyncRows(request, capturedAt);
  if (!contacts.length) {
    return null;
  }
  const stablePayload = {
    platform: 'telegram',
    accountId: normalizeRuntimeContactProfilePanelText(request.accountId),
    accountUid: accountSnapshot.accountUid,
    accountUsername: accountSnapshot.username,
    accountPhone: accountSnapshot.phone,
    contacts: contacts.map((contact) => ({
      contactUid: contact.contactUid,
      payloadHash: contact.payloadHash
    }))
  };
  const hash = buildRuntimeWhatsAppContactFactPayloadHash(stablePayload);
  return {
    eventId: `runtime-telegram-contact-snapshot:${hash.slice(0, 32)}`,
    accountSnapshot,
    contacts
  };
}

function buildRuntimeContactFactSyncPayload(
  request: RuntimeConversationListDecorationsRequestV1
): RuntimeWhatsAppContactFactSyncBuildResult | null {
  return request.platform === 'telegram'
    ? buildRuntimeTelegramContactFactSyncPayload(request)
    : buildRuntimeWhatsAppContactFactSyncPayload(request);
}

function buildRuntimeWhatsAppContactFactSyncPayload(
  request: RuntimeConversationListDecorationsRequestV1
): RuntimeWhatsAppContactFactSyncBuildResult | null {
  if (request.platform !== 'whatsapp') {
    return null;
  }
  const capturedAt = new Date().toISOString();
  const accountSnapshot = buildRuntimeWhatsAppContactFactAccountSnapshot(request, capturedAt);
  if (!accountSnapshot) {
    return null;
  }
  const contacts = buildRuntimeWhatsAppContactFactSyncRows(request, capturedAt);
  if (!contacts.length) {
    return null;
  }
  const stablePayload = {
    platform: 'whatsapp',
    accountId: normalizeRuntimeContactProfilePanelText(request.accountId),
    accountUid: accountSnapshot.accountUid,
    accountPhone: accountSnapshot.phone,
    contacts: contacts.map((contact) => ({
      contactUid: contact.contactUid,
      payloadHash: contact.payloadHash
    }))
  };
  const hash = buildRuntimeWhatsAppContactFactPayloadHash(stablePayload);
  return {
    eventId: `runtime-whatsapp-contact-snapshot:${hash.slice(0, 32)}`,
    accountSnapshot,
    contacts
  };
}

function shouldQueueRuntimeWhatsAppContactFactSync(payload: RuntimeWhatsAppContactFactSyncBuildResult) {
  const now = Date.now();
  const memoKey = `${payload.accountSnapshot.platform}:${normalizeRuntimeWhatsAppContactFactComparable(payload.accountSnapshot.accountUid || payload.accountSnapshot.username || payload.accountSnapshot.phone)}:${payload.eventId}`;
  const memo = runtimeWhatsAppContactFactSyncMemo.get(memoKey);
  const payloadHash = buildRuntimeWhatsAppContactFactPayloadHash(payload.contacts.map((contact) => [contact.contactUid, contact.payloadHash]));
  if (memo && memo.payloadHash === payloadHash && now - memo.queuedAt < RUNTIME_WHATSAPP_CONTACT_FACT_SYNC_MIN_INTERVAL_MS) {
    return false;
  }
  runtimeWhatsAppContactFactSyncMemo.set(memoKey, { payloadHash, queuedAt: now });
  if (runtimeWhatsAppContactFactSyncMemo.size > 1000) {
    const expiredBefore = now - 60 * 60_000;
    for (const [key, value] of runtimeWhatsAppContactFactSyncMemo.entries()) {
      if (value.queuedAt < expiredBefore) {
        runtimeWhatsAppContactFactSyncMemo.delete(key);
      }
    }
  }
  return true;
}

async function enqueueRuntimeContactFactSync(request: RuntimeConversationListDecorationsRequestV1) {
  const payload = buildRuntimeContactFactSyncPayload(request);
  if (!payload || (request.force !== true && !shouldQueueRuntimeWhatsAppContactFactSync(payload))) {
    return null;
  }
  await validContactRuntimeContactSyncOutbox.enqueue({
    eventId: payload.eventId,
    eventType: 'snapshot_contact_seen',
    platform: payload.accountSnapshot.platform,
    accountSnapshot: payload.accountSnapshot,
    contacts: payload.contacts
  });
  return payload;
}

function scheduleRuntimeWhatsAppContactFactSync(request: RuntimeConversationListDecorationsRequestV1) {
  void enqueueRuntimeContactFactSync(request).catch((error) => {
    const message = error instanceof Error ? error.message : String(error);
    if (!/auth_required/i.test(message)) {
      console.warn('[runtime-bridge] contact fact sync enqueue failed', {
        platform: request.platform,
        accountId: request.accountId,
        rowCount: request.rows.length,
        error: message
      });
    }
  });
}

interface RuntimeContactSnapshotTarget {
  platform: RuntimePlatform;
  viewId: string;
  accountId: string;
  webContents: WebContents;
}

interface RuntimeContactSnapshotCollectResult {
  ok?: boolean;
  source?: string;
  error?: string;
  currentAccountDisplayName?: string;
  currentAccountUid?: string;
  currentAccountUsername?: string;
  currentAccountPhone?: string;
  rows?: RuntimeConversationListDecorationsRequestV1['rows'];
}

interface RuntimeContactSnapshotSyncedAccount {
  platform: RuntimePlatform;
  accountId: string;
  currentAccountDisplayName?: string;
  currentAccountUid?: string;
  currentAccountUsername?: string;
  currentAccountPhone?: string;
  contactCount: number;
  uploadedCount: number;
}

interface RuntimeContactSnapshotSyncResult {
  ok: boolean;
  status: string;
  contactCount: number;
  uploadedCount: number;
  accounts: RuntimeContactSnapshotSyncedAccount[];
  reports: DeviceRuntimeCommandStatusReport[];
  errorCode?: string;
  message?: string;
}

interface RuntimeContactSnapshotSyncExecution {
  contactCount: number;
  uploadedCount: number;
  accounts: RuntimeContactSnapshotSyncedAccount[];
  errors: string[];
}

interface RuntimeContactSnapshotTargetResult {
  contactCount: number;
  uploadedCount: number;
  error?: string;
  account?: RuntimeContactSnapshotSyncedAccount;
}

const RUNTIME_CONTACT_SNAPSHOT_COMMAND_CHUNK_SIZE = 100;

function matchesRuntimeContactSnapshotCommandAccount(accountId: string, platform: string, expected?: string) {
  const normalizedAccountId = normalizeRuntimeContactProfilePanelText(accountId);
  const normalizedExpected = normalizeRuntimeContactProfilePanelText(expected);
  if (!normalizedExpected) {
    return true;
  }
  if (normalizedAccountId === normalizedExpected) {
    return true;
  }
  const scoped = buildContactProfileScopedAccountId(platform, normalizedAccountId);
  if (scoped === normalizedExpected) {
    return true;
  }
  const prefix = `${platform}:`;
  return normalizedExpected.startsWith(prefix) && normalizedExpected.slice(prefix.length) === normalizedAccountId;
}

function resolveRuntimeContactSnapshotTargets(command: DeviceRuntimeCommandView): RuntimeContactSnapshotTarget[] {
  const commandPlatform = normalizeRuntimeContactProfilePanelText(command.platform).toLowerCase();
  const platforms: RuntimePlatform[] =
    commandPlatform === 'all'
      ? ['telegram', 'whatsapp']
      : isRuntimePlatform(commandPlatform)
        ? [commandPlatform]
        : [];
  const targets: RuntimeContactSnapshotTarget[] = [];
  const seen = new Set<string>();
  const addTarget = (target: RuntimeContactSnapshotTarget) => {
    if (!platforms.includes(target.platform)) {
      return;
    }
    if (!matchesRuntimeContactSnapshotCommandAccount(target.accountId, target.platform, command.account_id)) {
      return;
    }
    if (!target.webContents || target.webContents.isDestroyed()) {
      return;
    }
    const key = `${target.platform}:${target.accountId}:${target.webContents.id}`;
    if (seen.has(key)) {
      return;
    }
    seen.add(key);
    targets.push(target);
  };

  for (const handle of workspaceBrowserViewHandles.values()) {
    if (!isRuntimePlatform(handle.binding.platform)) {
      continue;
    }
    addTarget({
      platform: handle.binding.platform,
      viewId: handle.binding.runtimeBinding?.viewId ?? `${handle.binding.platform}-workspace-${handle.binding.instanceId}`,
      accountId: handle.binding.runtimeBinding?.accountId ?? handle.binding.instanceId,
      webContents: handle.view.webContents
    });
  }
  for (const handle of runtimeWindowHandles.values()) {
    addTarget({
      platform: handle.binding.platform,
      viewId: handle.binding.viewId,
      accountId: handle.binding.accountId,
      webContents: handle.window.webContents
    });
  }

  return targets;
}

function chunkRuntimeContactSnapshotRows(rows: RuntimeConversationListDecorationsRequestV1['rows']) {
  const chunks: RuntimeConversationListDecorationsRequestV1['rows'][] = [];
  for (let index = 0; index < rows.length; index += RUNTIME_CONTACT_SNAPSHOT_COMMAND_CHUNK_SIZE) {
    chunks.push(rows.slice(index, index + RUNTIME_CONTACT_SNAPSHOT_COMMAND_CHUNK_SIZE));
  }
  return chunks;
}

function buildRuntimeTelegramContactSnapshotCollectorScript() {
  return `(() => {
    const normalizeText = (value) => typeof value === 'string' ? value.replace(/\\s+/g, ' ').trim() : '';
    const normalizeId = (value) => {
      const text = String(value || '').replace(/^telegram:/i, '').replace(/^tg:/i, '').trim();
      return /^\\d{4,32}$/.test(text) ? text : '';
    };
    const readField = (target, keys) => {
      if (!target || typeof target !== 'object') return '';
      for (const key of keys) {
        const value = target[key] ?? target['__x_' + key];
        const text = normalizeText(value);
        if (text) return text;
      }
      return '';
    };
    const readTelegramUsername = (target) => {
      const direct = normalizeText(readField(target, ['username', 'user_name', 'userName'])).replace(/^@+/, '');
      if (direct) return direct;
      const usernames = target && typeof target === 'object'
        ? (Array.isArray(target.usernames) ? target.usernames : (Array.isArray(target.userNames) ? target.userNames : []))
        : [];
      const active = usernames.find((item) => item && typeof item === 'object' && item.isActive && normalizeText(item.username));
      if (active) return normalizeText(active.username).replace(/^@+/, '');
      const first = usernames.find((item) => item && typeof item === 'object' && normalizeText(item.username));
      return first ? normalizeText(first.username).replace(/^@+/, '') : '';
    };
    const getWebpackRequire = () => {
      if (window.__kt4TelegramWebpackRequire) return window.__kt4TelegramWebpackRequire;
      const chunks = ['webpackChunktelegram_t', 'webpackChunktelegram_web', 'webpackChunktelegram'];
      for (const name of chunks) {
        const chunk = window[name];
        if (!Array.isArray(chunk) || typeof chunk.push !== 'function') continue;
        let captured = null;
        try {
          chunk.push([[ 'kt4_contact_snapshot_' + Date.now() ], {}, (req) => { captured = req; }]);
        } catch (_) {
          captured = null;
        }
        if (captured) {
          window.__kt4TelegramWebpackRequire = captured;
          return captured;
        }
      }
      return null;
    };
    const require = getWebpackRequire();
    if (!require || !require.m) {
      return { ok: false, source: 'telegram-store', error: 'telegram_webpack_runtime_unavailable', rows: [] };
    }
    let actions = null;
    let global = null;
    for (const moduleId of Object.keys(require.m)) {
      const source = String(require.m[moduleId] || '');
      if (!/\\bko\\s*:\\s*\\(\\)\\s*=>/.test(source) || !/\\bmS\\s*:\\s*\\(\\)\\s*=>/.test(source)) continue;
      try {
        const exported = require(moduleId);
        if (exported && typeof exported.ko === 'function' && typeof exported.mS === 'function') {
          actions = exported.ko();
          global = exported.mS();
          break;
        }
      } catch (_) {}
    }
    if (actions) {
      try { actions.loadContactList && actions.loadContactList(); } catch (_) {}
    }
    if (!global || typeof global !== 'object') {
      return { ok: false, source: 'telegram-store', error: 'telegram_global_state_unavailable', rows: [] };
    }
    const usersById = global.users && global.users.byId && typeof global.users.byId === 'object' ? global.users.byId : {};
    const ids = new Set();
    const contactList = global.contactList && typeof global.contactList === 'object' ? global.contactList : {};
    [contactList.userIds, contactList.ids, contactList.list].forEach((candidate) => {
      if (Array.isArray(candidate)) candidate.forEach((id) => ids.add(String(id)));
    });
    Object.keys(usersById).forEach((id) => ids.add(id));
    const rows = [];
    ids.forEach((rawId) => {
      const id = normalizeId(rawId);
      if (!id) return;
      const user = usersById[rawId] || usersById[id] || {};
      if (user && (user.isSelf || user.isDeleted || user.deleted)) return;
      const firstName = readField(user, ['firstName', 'first_name']);
      const lastName = readField(user, ['lastName', 'last_name']);
      const username = readTelegramUsername(user);
      const phone = normalizeText(readField(user, ['phone', 'phoneNumber']));
      const title = normalizeText([firstName, lastName].filter(Boolean).join(' ')) || readField(user, ['fullName', 'title', 'displayName']) || username || id;
      rows.push({
        conversationId: 'telegram:' + id,
        peerId: id,
        username,
        phone,
        title,
        kind: 'user'
      });
    });
    const currentUserId = normalizeId(global.currentUserId || global.authUserId || (global.auth && global.auth.userId));
    const currentUser = currentUserId ? usersById[currentUserId] : null;
    return {
      ok: true,
      source: 'telegram-store',
      currentAccountUid: currentUserId || undefined,
      currentAccountUsername: currentUser ? readTelegramUsername(currentUser) || undefined : undefined,
      currentAccountDisplayName: currentUser ? (readField(currentUser, ['fullName', 'title', 'displayName']) || normalizeText([readField(currentUser, ['firstName', 'first_name']), readField(currentUser, ['lastName', 'last_name'])].filter(Boolean).join(' '))) : undefined,
      currentAccountPhone: currentUser ? readField(currentUser, ['phone', 'phoneNumber']) : undefined,
      rows
    };
  })();`;
}

function buildRuntimeWhatsAppContactSnapshotCollectorScript() {
  return `(() => {
    const normalizeText = (value) => typeof value === 'string' ? value.replace(/\\s+/g, ' ').trim() : '';
    const normalizeChatId = (value) => {
      const text = normalizeText(value && typeof value === 'object' ? (value._serialized || value.user || value.server || value.toString && value.toString()) : value);
      return text.replace(/^whatsapp:/i, '').trim();
    };
    const normalizePhone = (value) => {
      const text = normalizeText(value);
      const digits = text.replace(/\\D/g, '');
      return digits.length >= 5 ? digits : '';
    };
    const readField = (target, keys) => {
      if (!target || typeof target !== 'object') return '';
      for (const key of keys) {
        const value = target[key] ?? target['__x_' + key];
        const text = normalizeText(value);
        if (text) return text;
      }
      return '';
    };
    const requireModule = (name) => {
      try {
        return typeof window.require === 'function' ? window.require(name) : null;
      } catch (_) {
        return null;
      }
    };
    const store = window.Store && typeof window.Store === 'object' ? window.Store : {};
    const chatModule = requireModule('WAWebChatCollection') || requireModule('WAWebChatGetters') || {};
    const chatCollection = store.Chat || chatModule.Chat || chatModule.default || window.WAWebChatCollection;
    const collectItems = (collection) => {
      if (!collection) return [];
      if (Array.isArray(collection)) return collection;
      if (Array.isArray(collection.models)) return collection.models;
      if (Array.isArray(collection._models)) return collection._models;
      if (typeof collection.getModelsArray === 'function') {
        try {
          const models = collection.getModelsArray();
          if (Array.isArray(models)) return models;
        } catch (_) {}
      }
      if (collection._index && typeof collection._index === 'object') return Object.values(collection._index);
      if (collection.map && typeof collection.map === 'object') return Object.values(collection.map);
      return [];
    };
    const buildRow = (chat) => {
      if (!chat || typeof chat !== 'object') return null;
      const id = normalizeChatId(chat.id || chat.__x_id || chat.wid || chat.__x_wid);
      if (!id || /@g\\.us$/i.test(id) || /status@broadcast/i.test(id)) return null;
      const contact = chat.contact || chat.__x_contact || {};
      const title =
        readField(chat, ['formattedTitle', 'name', 'pushname', 'displayName', 'title']) ||
        readField(contact, ['formattedName', 'name', 'pushname', 'displayName']) ||
        normalizePhone(id) ||
        id;
      return {
        conversationId: 'whatsapp:' + id,
        peerId: id,
        phone: normalizePhone(id) || normalizePhone(readField(contact, ['phone', 'number'])),
        title,
        titlePhone: normalizePhone(title),
        kind: 'user'
      };
    };
    const rowsById = new Map();
    collectItems(chatCollection).forEach((chat) => {
      const row = buildRow(chat);
      if (row) rowsById.set(row.conversationId, row);
    });
    if (rowsById.size === 0) {
      document.querySelectorAll('[data-testid="cell-frame-container"], [role="listitem"]').forEach((node, index) => {
        const title = normalizeText(node.getAttribute('title') || node.textContent || '');
        const phone = normalizePhone(title);
        if (!phone && !title) return;
        const id = phone ? phone + '@c.us' : 'visible-' + index;
        rowsById.set('whatsapp:' + id, {
          conversationId: 'whatsapp:' + id,
          peerId: id,
          phone: phone || undefined,
          title: title || id,
          titlePhone: phone || undefined,
          kind: 'user'
        });
      });
    }
    const conn = store.Conn || {};
    const userModule = store.User || requireModule('WAWebUserPrefsMeUser') || {};
    const me = (() => {
      for (const getter of [store.getMe, userModule.getMe, userModule.getMaybeMeUser, userModule.getMaybeMePnUser]) {
        if (typeof getter !== 'function') continue;
        try {
          const value = getter.call(userModule);
          if (value) return value;
        } catch (_) {}
      }
      return null;
    })();
    const accountPhoneCandidates = [
      me && me.user,
      me && me.phone,
      me && me.phoneNumber,
      me && me._serialized,
      me && me.id,
      me && me.wid,
      conn.wid && conn.wid.user,
      conn.wid && conn.wid._serialized,
      conn.me && conn.me.user,
      conn.me && conn.me._serialized,
      conn.wid,
      conn.me
    ];
    let accountPhone = '';
    for (const candidate of accountPhoneCandidates) {
      accountPhone = normalizePhone(candidate);
      if (accountPhone.length >= 7 && accountPhone.length <= 15) {
        break;
      }
      accountPhone = '';
    }
    const accountUid = accountPhone || normalizeChatId((me && (me.id || me.wid || me._serialized || me.user)) || conn.wid || conn.me);
    return {
      ok: rowsById.size > 0,
      source: rowsById.size > 0 ? (chatCollection ? 'whatsapp-store' : 'whatsapp-visible-dom') : 'whatsapp-empty',
      currentAccountUid: accountUid || undefined,
      currentAccountPhone: accountPhone || undefined,
      currentAccountDisplayName: readField(conn, ['pushname', 'businessName']) || readField(me, ['pushname', 'formattedName', 'name']) || undefined,
      rows: Array.from(rowsById.values())
    };
  })();`;
}

async function collectRuntimeContactSnapshot(target: RuntimeContactSnapshotTarget): Promise<RuntimeContactSnapshotCollectResult> {
  const script =
    target.platform === 'telegram'
      ? buildRuntimeTelegramContactSnapshotCollectorScript()
      : buildRuntimeWhatsAppContactSnapshotCollectorScript();
  const result = await target.webContents.executeJavaScript(script, true);
  return result && typeof result === 'object'
    ? (result as RuntimeContactSnapshotCollectResult)
    : { ok: false, source: `${target.platform}-collector`, error: 'invalid_collector_result', rows: [] };
}

async function executeRuntimeContactSnapshotTarget(
  command: DeviceRuntimeCommandView,
  context: RuntimeControlCommandExecutionContext,
  target: RuntimeContactSnapshotTarget
): Promise<RuntimeContactSnapshotTargetResult> {
  await context.reportStatus({
    status: 'running',
    message: `collecting:${target.platform}:${target.accountId}`
  });

  const collected = await collectRuntimeContactSnapshot(target);
  const rows = Array.isArray(collected.rows) ? collected.rows : [];
  if (!collected.ok && rows.length === 0) {
    return {
      contactCount: 0,
      uploadedCount: 0,
      error: collected.error || 'contact_snapshot_collect_failed'
    };
  }

  let uploadedCount = 0;
  for (const chunk of chunkRuntimeContactSnapshotRows(rows)) {
    const payload = await enqueueRuntimeContactFactSync({
      platform: target.platform,
      viewId: target.viewId,
      accountId: target.accountId,
      occurredAt: new Date().toISOString(),
      rows: chunk,
      currentAccountDisplayName: collected.currentAccountDisplayName,
      currentAccountUid: collected.currentAccountUid,
      currentAccountUsername: collected.currentAccountUsername,
      currentAccountPhone: collected.currentAccountPhone,
      force: true,
      decorationMode: 'contact_only'
    });
    uploadedCount += payload?.contacts.length ?? 0;
  }

	return {
		contactCount: rows.length,
		uploadedCount,
		account: {
			platform: target.platform,
			accountId: target.accountId,
			currentAccountDisplayName: collected.currentAccountDisplayName,
			currentAccountUid: collected.currentAccountUid,
			currentAccountUsername: collected.currentAccountUsername,
			currentAccountPhone: collected.currentAccountPhone,
			contactCount: rows.length,
			uploadedCount
		}
	};
}

async function executeRuntimeContactSnapshotSyncCommand(
	command: DeviceRuntimeCommandView,
	context: RuntimeControlCommandExecutionContext
): Promise<RuntimeContactSnapshotSyncExecution> {
	const targets = resolveRuntimeContactSnapshotTargets(command);
	if (!targets.length) {
		await context.reportStatus({
			status: 'platform_not_ready',
			errorCode: 'runtime_contact_snapshot_target_not_found',
			message: `platform=${command.platform || ''}, account_id=${command.account_id || ''}`
		});
		return { contactCount: 0, uploadedCount: 0, accounts: [], errors: ['runtime_contact_snapshot_target_not_found'] };
	}

  await context.reportStatus({ status: 'running', message: `targets=${targets.length}` });
	let contactCount = 0;
	let uploadedCount = 0;
	const accounts: RuntimeContactSnapshotSyncedAccount[] = [];
	const errors: string[] = [];
	for (const target of targets) {
		try {
			const result = await executeRuntimeContactSnapshotTarget(command, context, target);
			contactCount += result.contactCount;
			uploadedCount += result.uploadedCount;
			if (result.account) {
				accounts.push(result.account);
			}
			if (result.error) {
				errors.push(`${target.platform}:${target.accountId}:${result.error}`);
			}
    } catch (error) {
      errors.push(`${target.platform}:${target.accountId}:${error instanceof Error ? error.message : String(error)}`);
    }
  }

  if (uploadedCount > 0) {
    await context.reportStatus({
      status: 'flushing',
      contactCount,
      uploadedCount,
      message: `flushing=${uploadedCount}`
    });
    await validContactRuntimeContactSyncOutbox.flushNow();
  }

	await context.reportStatus({
		status: errors.length > 0 && uploadedCount === 0 ? 'upload_failed' : 'uploaded',
		contactCount,
		uploadedCount,
		errorCode: errors.length > 0 ? 'runtime_contact_snapshot_partial_failure' : undefined,
		message: errors.length > 0 ? errors.slice(0, 3).join('; ') : `uploaded=${uploadedCount}`
	});
	return { contactCount, uploadedCount, accounts, errors };
}

function normalizeRuntimeCommandNumber(value: unknown, fallback: number, min: number, max: number) {
  const numberValue = Number(value);
  if (!Number.isFinite(numberValue)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, Math.trunc(numberValue)));
}

function buildRuntimeDiagnosticBase(command?: DeviceRuntimeCommandView, context?: RuntimeControlCommandExecutionContext) {
  const authSnapshot = authRuntime.snapshot();
  return {
    commandId: command?.id,
    deviceId: context?.deviceId || authSnapshot.deviceId || runtimeIdentityRuntime.deviceId(),
    userId: context?.userId || authSnapshot.userId,
    username: authSnapshot.username || undefined,
    sessionId: context?.sessionId || authSnapshot.session?.sessionId,
    clientVersion: APP_VERSION,
    os: process.platform,
    arch: process.arch
  };
}

function createRuntimeDiagnosticReportId(type: string) {
  return `${type}:${Date.now()}:${Math.random().toString(16).slice(2, 10)}`;
}

async function collectPlatformWebVersionSnapshot() {
  const results: Array<{
    platform: string;
    webVersion?: string;
    message?: string;
  }> = [];
  const seen = new Set<string>();
  const handles = [
    ...Array.from(workspaceBrowserViewHandles.values()).map((handle) => ({
      platform: handle.binding.platform,
      webContents: handle.view.webContents
    })),
    ...Array.from(runtimeWindowHandles.values()).map((handle) => ({
      platform: handle.binding.platform,
      webContents: handle.window.webContents
    }))
  ];
  for (const handle of handles) {
    if (handle.platform !== 'telegram' && handle.platform !== 'whatsapp') {
      continue;
    }
    if (seen.has(handle.platform) || !handle.webContents || handle.webContents.isDestroyed()) {
      continue;
    }
    seen.add(handle.platform);
    try {
      const script =
        handle.platform === 'whatsapp'
          ? `(() => {
              const normalize = (value) => typeof value === 'string' ? value.trim() : '';
              return normalize(window.Debug && window.Debug.VERSION) ||
                normalize(window.Debug && window.Debug.VERSION_STR) ||
                normalize(window.Store && window.Store.Conn && window.Store.Conn.platformVersion) ||
                normalize(document.querySelector('meta[name="version"]')?.getAttribute('content')) ||
                '';
            })();`
          : `(() => {
              const normalize = (value) => typeof value === 'string' ? value.trim() : '';
              return normalize(window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.version) ||
                normalize(window.__VERSION__) ||
                normalize(window.APP_VERSION) ||
                normalize(document.querySelector('meta[name="version"]')?.getAttribute('content')) ||
                '';
            })();`;
      const value = await handle.webContents.executeJavaScript(script, true);
      results.push({
        platform: handle.platform,
        webVersion: typeof value === 'string' && value.trim() ? value.trim() : undefined,
        message: typeof value === 'string' && value.trim() ? undefined : 'web_version_not_available'
      });
    } catch (error) {
      results.push({
        platform: handle.platform,
        message: error instanceof Error ? error.message : String(error)
      });
    }
  }
  return results;
}

async function collectPluginRuntimeDiagnosticItemsSnapshot() {
  const items: Array<{
    key: string;
    label: string;
    status: string;
    message?: string;
    platform?: string;
    detail?: string;
    updatedAt?: string;
  }> = [];
  const handles = [
    ...Array.from(workspaceBrowserViewHandles.values()).map((handle) => ({
      platform: handle.binding.platform,
      webContents: handle.view.webContents
    })),
    ...Array.from(runtimeWindowHandles.values()).map((handle) => ({
      platform: handle.binding.platform,
      webContents: handle.window.webContents
    }))
  ];

  let whatsappIndex = 0;
  for (const handle of handles) {
    if (handle.platform !== 'whatsapp') {
      continue;
    }
    if (!handle.webContents || handle.webContents.isDestroyed()) {
      continue;
    }
    whatsappIndex += 1;
    try {
      const value = await handle.webContents.executeJavaScript(
        `(() => {
          if (typeof window.__kt4GetWhatsAppThemeConsistencyDiagnostics !== 'function') {
            return null;
          }
          return window.__kt4GetWhatsAppThemeConsistencyDiagnostics();
        })();`,
        true
      );
      const snapshot = value && typeof value === 'object' ? value as Record<string, unknown> : null;
      if (!snapshot) {
        items.push({
          key: `whatsapp-theme-consistency-${whatsappIndex}`,
          label: '客户列表主题一致性',
          status: 'skipped',
          platform: 'whatsapp',
          message: '客户列表主题自检暂不可用，请确认 WhatsApp 插件已加载。',
          detail: 'theme_diagnostics_unavailable',
          updatedAt: new Date().toISOString()
        });
        continue;
      }
      const status = typeof snapshot?.status === 'string' ? snapshot.status : '';
      const fallbackActive = snapshot?.fallbackActive === true;
      const ready = snapshot?.ready === true;
      const stableCount = Number(snapshot?.stableCount ?? 0);
      const parentTone = typeof snapshot.parentTone === 'string' ? snapshot.parentTone.trim() : '';
      const childTone = typeof snapshot.childTone === 'string' ? snapshot.childTone.trim() : '';
      const message =
        status === 'waiting'
          ? '未检测到客户列表，登录后可执行完整自检。'
          : status === 'mixed' && fallbackActive
            ? '主题同步时间较长，已启用临时兜底样式。'
            : status === 'mixed'
              ? '登录界面样式同步中，已暂缓外挂显示。'
              : ready
                ? `主题一致，已稳定 ${stableCount} 次。`
                : '正在确认客户列表主题状态。';
      items.push({
        key: `whatsapp-theme-consistency-${whatsappIndex}`,
        label: '客户列表主题一致性',
        status:
          status === 'waiting'
            ? 'skipped'
            : status === 'mixed'
              ? 'warning'
              : ready
                ? 'ok'
                : 'warning',
        platform: 'whatsapp',
        message,
        detail: `父级：${parentTone || '-'}，子级：${childTone || '-'}，兜底：${fallbackActive ? '已启用' : '未启用'}`,
        updatedAt: new Date().toISOString()
      });
    } catch (error) {
      items.push({
        key: `whatsapp-theme-consistency-${whatsappIndex}`,
        label: '客户列表主题一致性',
        status: 'warning',
        platform: 'whatsapp',
        message: '读取客户列表主题状态失败。',
        detail: error instanceof Error ? error.message : String(error),
        updatedAt: new Date().toISOString()
      });
    }
  }
  return items;
}

async function buildPluginDiagnosticsReport(args: {
  command?: DeviceRuntimeCommandView;
  context?: RuntimeControlCommandExecutionContext;
  manual?: boolean;
}): Promise<DeviceRuntimeDiagnosticReportRequest> {
  const resolutionSnapshot = pluginResolutionRuntime.snapshot();
  const executionSnapshot = pluginExecutionSnapshot;
  const webVersions = await collectPlatformWebVersionSnapshot();
  const runtimeDiagnosticItems = await collectPluginRuntimeDiagnosticItemsSnapshot();
  const effectivePlugins = pluginResolutionRuntime.getEffectivePlugins();
  const effectiveByPlatform = new Map(
    effectivePlugins
      .filter((plugin) => plugin.platform === 'telegram' || plugin.platform === 'whatsapp')
      .map((plugin) => [plugin.platform, plugin])
  );
  const issueItems = (executionSnapshot.issues ?? []).map((issue, index) => ({
    key: `execution-issue-${index}`,
    label: `${issue.targetPlatform || issue.pluginId || '插件'} 注入`,
    status: 'warning',
    platform: issue.targetPlatform,
    pluginId: issue.pluginId,
    message: issue.reason,
    detail: JSON.stringify(issue)
  }));
  const artifactItems = [
    {
      key: 'official-resolve',
      label: '服务端插件解析',
      status: resolutionSnapshot.official.status === 'failed' ? 'failed' : resolutionSnapshot.official.status === 'ready' ? 'ok' : 'warning',
      message: `插件 ${resolutionSnapshot.official.pluginCount} 个，产物 ${resolutionSnapshot.official.artifactStatus}`
    },
    {
      key: 'runtime-execution',
      label: '插件运行计划',
      status: executionSnapshot.status === 'ready' ? 'ok' : executionSnapshot.status === 'degraded' ? 'warning' : 'failed',
      message: `计划 ${executionSnapshot.planCount} 个，问题 ${executionSnapshot.issueCount} 个`
    },
    {
      key: 'runtime-state-report',
      label: '运行态上报',
      status: resolutionSnapshot.official.runtimeStateLastError ? 'warning' : 'ok',
      message: resolutionSnapshot.official.runtimeStateLastError || resolutionSnapshot.official.runtimeStateReportedAt || '待下次心跳上报'
    }
  ];
  const platformVersions = ['telegram', 'whatsapp'].map((platform) => {
    const plugin = effectiveByPlatform.get(platform);
    const webVersion = webVersions.find((item) => item.platform === platform);
    return {
      platform,
      webVersion: webVersion?.webVersion,
      pluginId: plugin?.pluginId,
      pluginName: plugin?.manifest?.displayName ?? plugin?.pluginId,
      version: plugin?.version,
      status: plugin ? 'ok' : 'missing',
      message: webVersion?.message
    };
  });
  const status =
    artifactItems.some((item) => item.status === 'failed') ||
    issueItems.some((item) => item.status === 'failed') ||
    runtimeDiagnosticItems.some((item) => item.status === 'failed')
      ? 'failed'
      : issueItems.length > 0 ||
          artifactItems.some((item) => item.status === 'warning') ||
          runtimeDiagnosticItems.some((item) => item.status === 'warning')
        ? 'warning'
        : 'ok';
  return {
    ...buildRuntimeDiagnosticBase(args.command, args.context),
    reportId: createRuntimeDiagnosticReportId('plugin-diagnostics'),
    type: 'plugin_diagnostics',
    status,
    summary: `插件 ${resolutionSnapshot.effective.plugins.length} 个，运行计划 ${executionSnapshot.planCount} 个，问题 ${executionSnapshot.issueCount} 个`,
    collectionMethod: args.manual ? 'manual_local_view' : 'runtime_command',
    items: [...artifactItems, ...runtimeDiagnosticItems, ...issueItems],
    platformVersions
  };
}

function parseWindowsProcessMetricRows(stdout: string): Array<{
  processName: string;
  pid?: number;
  cpuPercent?: number;
  memoryBytes?: number;
  diskReadBytes?: number;
  diskWriteBytes?: number;
  sampleMethod?: string;
  confidence?: string;
}> {
  try {
    const parsed = JSON.parse(stdout.trim());
    const rows = Array.isArray(parsed) ? parsed : [parsed];
    return rows
      .filter((row) => row && typeof row === 'object')
      .map((row) => {
        const source = row as Record<string, unknown>;
        return {
          processName: String(source.ProcessName || source.process_name || '').trim(),
          pid: Number.isFinite(Number(source.Id)) ? Number(source.Id) : undefined,
          cpuPercent: Number.isFinite(Number(source.CPUPercent)) ? Number(source.CPUPercent) : undefined,
          memoryBytes: Number.isFinite(Number(source.WorkingSet64)) ? Number(source.WorkingSet64) : undefined,
          diskReadBytes: Number.isFinite(Number(source.DiskReadBytes)) ? Number(source.DiskReadBytes) : undefined,
          diskWriteBytes: Number.isFinite(Number(source.DiskWriteBytes)) ? Number(source.DiskWriteBytes) : undefined,
          sampleMethod: 'powershell-perfproc',
          confidence: 'medium'
        };
      })
      .filter((row) => row.processName);
  } catch {
    return [];
  }
}

async function collectWindowsProcessTopMetrics(topLimit: number) {
  const psScript = `
    $rows = Get-CimInstance Win32_PerfFormattedData_PerfProc_Process | Where-Object {
      $_.IDProcess -gt 0 -and $_.Name -ne '_Total' -and $_.Name -ne 'Idle'
    } | ForEach-Object {
      [PSCustomObject]@{
        ProcessName = $_.Name
        Id = $_.IDProcess
        CPUPercent = [double]$_.PercentProcessorTime
        WorkingSet64 = [double]$_.WorkingSet
        DiskReadBytes = [double]$_.IOReadBytesPersec
        DiskWriteBytes = [double]$_.IOWriteBytesPersec
      }
    } | Sort-Object -Property CPUPercent -Descending | Select-Object -First ${topLimit}
    $rows | ConvertTo-Json -Compress
  `;
  const { stdout } = await execFileAsync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', psScript], {
    timeout: 15_000,
    maxBuffer: 1024 * 1024
  });
  const topCPU = parseWindowsProcessMetricRows(stdout).slice(0, topLimit);
  const topMemory = [...topCPU].sort((left, right) => (right.memoryBytes ?? 0) - (left.memoryBytes ?? 0)).slice(0, topLimit);
  const topDiskIO = [...topCPU]
    .sort(
      (left, right) =>
        ((right.diskReadBytes ?? 0) + (right.diskWriteBytes ?? 0)) -
        ((left.diskReadBytes ?? 0) + (left.diskWriteBytes ?? 0))
    )
    .slice(0, topLimit);
  return { topCPU, topMemory, topDiskIO };
}

async function buildPerformanceMetricsReport(args: {
  command?: DeviceRuntimeCommandView;
  context?: RuntimeControlCommandExecutionContext;
}): Promise<DeviceRuntimeDiagnosticReportRequest> {
  const payload = args.command?.payload ?? {};
  const durationSeconds = normalizeRuntimeCommandNumber(payload.duration_seconds, 30, 1, 300);
  const sampleIntervalSeconds = normalizeRuntimeCommandNumber(payload.sample_interval_seconds, 5, 1, 60);
  const topLimit = normalizeRuntimeCommandNumber(payload.top_limit, 30, 1, 30);
  const base = buildRuntimeDiagnosticBase(args.command, args.context);
  if (process.platform !== 'win32') {
    return {
      ...base,
      reportId: createRuntimeDiagnosticReportId('performance-metrics'),
      type: 'performance_metrics',
      status: 'unsupported',
      summary: '当前系统暂不支持进程级性能采集',
      message: '性能 Top 进程采集本期仅支持 Windows',
      durationSeconds,
      sampleIntervalSeconds,
      collectionMethod: 'unsupported_platform',
      items: [
        {
          key: 'platform',
          label: '系统平台',
          status: 'warning',
          message: `${process.platform} 暂未启用性能 Top 采集`
        }
      ]
    };
  }

  try {
    const metrics = await collectWindowsProcessTopMetrics(topLimit);
    return {
      ...base,
      reportId: createRuntimeDiagnosticReportId('performance-metrics'),
      type: 'performance_metrics',
      status: 'ok',
      summary: `已采集 Windows 进程 Top ${topLimit}`,
      durationSeconds,
      sampleIntervalSeconds,
      collectionMethod: 'powershell-get-process',
      items: [
        {
          key: 'network-io',
          label: '网络 IO',
          status: 'warning',
          message: '当前轻量采集暂不返回进程级网络 IO，后续通过更低开销指标源补齐'
        }
      ],
      topCPU: metrics.topCPU,
      topMemory: metrics.topMemory,
      topDiskIO: metrics.topDiskIO,
      topNetworkIO: []
    };
  } catch (error) {
    return {
      ...base,
      reportId: createRuntimeDiagnosticReportId('performance-metrics'),
      type: 'performance_metrics',
      status: 'failed',
      summary: 'Windows 性能采集失败',
      errorCode: 'windows_performance_collect_failed',
      message: error instanceof Error ? error.message : String(error),
      durationSeconds,
      sampleIntervalSeconds,
      collectionMethod: 'powershell-get-process'
    };
  }
}

async function uploadRuntimeDiagnosticReport(
  report: DeviceRuntimeDiagnosticReportRequest,
  context: RuntimeControlCommandExecutionContext
) {
  await runtimeControlClient.reportDiagnostic(
    report,
    `${context.correlationId}-diagnostic-${report.type}-${report.reportId || Date.now()}`
  );
}

async function executeRuntimePluginDiagnosticsCommand(
  command: DeviceRuntimeCommandView,
  context: RuntimeControlCommandExecutionContext
) {
  await context.reportStatus({ status: 'running', message: 'collecting_plugin_diagnostics' });
  const report = await buildPluginDiagnosticsReport({ command, context });
  await uploadRuntimeDiagnosticReport(report, context);
  await context.reportStatus({
    status: 'uploaded',
    uploadedCount: report.items?.length ?? 0,
    message: report.summary
  });
}

async function executeRuntimePerformanceMetricsCommand(
  command: DeviceRuntimeCommandView,
  context: RuntimeControlCommandExecutionContext
) {
  await context.reportStatus({ status: 'running', message: 'collecting_performance_metrics' });
  const report = await buildPerformanceMetricsReport({ command, context });
  await uploadRuntimeDiagnosticReport(report, context);
  await context.reportStatus({
    status: report.status === 'unsupported' ? 'unsupported' : report.status === 'failed' ? 'failed' : 'uploaded',
    errorCode: report.errorCode,
    message: report.summary || report.message
  });
}

async function syncRuntimeContactSnapshotsForValidContact(args?: {
	platform?: RuntimePlatform | 'all' | string;
	accountId?: string;
}): Promise<RuntimeContactSnapshotSyncResult> {
	const reports: DeviceRuntimeCommandStatusReport[] = [];
	const authSnapshot = authRuntime.snapshot();
	const now = new Date().toISOString();
	const platform = normalizeRuntimeContactProfilePanelText(args?.platform).toLowerCase();
	const commandPlatform: RuntimePlatform | 'all' =
		platform === 'telegram' || platform === 'whatsapp' ? platform : 'all';
	const command: DeviceRuntimeCommandView = {
		id: `local-valid-contact-snapshot-sync:${Date.now()}`,
		type: 'contact_snapshot_sync.requested',
		platform: commandPlatform,
		account_id: normalizeRuntimeContactProfilePanelText(args?.accountId) || undefined,
		status: 'local',
		created_at: now,
		updated_at: now,
		expires_at: new Date(Date.now() + 5 * 60_000).toISOString()
	};
	const execution = await executeRuntimeContactSnapshotSyncCommand(command, {
		correlationId: buildCorrelationId('valid-contact-contact-snapshot-sync'),
		sessionId: authSnapshot.session?.sessionId || 'local',
		userId: authSnapshot.userId || '',
		deviceId: authSnapshot.deviceId || runtimeIdentityRuntime.deviceId(),
		reportStatus: async (report) => {
			reports.push(report);
		}
	});
	const last = reports[reports.length - 1];
	return {
		ok: last?.status === 'uploaded',
		status: last?.status || 'unknown',
		contactCount: execution.contactCount,
		uploadedCount: execution.uploadedCount,
		accounts: execution.accounts,
		reports,
		errorCode: last?.errorCode,
		message: last?.message
	};
}

async function handleDeviceRuntimeCommand(
  command: DeviceRuntimeCommandView,
  context: RuntimeControlCommandExecutionContext
) {
  switch (command.type) {
    case 'contact_snapshot_sync.requested':
      await executeRuntimeContactSnapshotSyncCommand(command, context);
      return;
    case 'plugin_diagnostics.collect':
      await executeRuntimePluginDiagnosticsCommand(command, context);
      return;
    case 'performance_metrics.collect':
      await executeRuntimePerformanceMetricsCommand(command, context);
      return;
    default:
      await context.reportStatus({
        status: 'unsupported',
        errorCode: 'unsupported_runtime_command',
        message: command.type
      });
  }
}

type RuntimeConversationListDuplicateFanDecoration = NonNullable<
  RuntimeConversationListDecorationsResultV1['decorations'][number]['duplicateFan']
>;

type RuntimeWhatsAppDuplicateFanCandidate = {
  conversationId: string;
  rawInput: string;
  normalizedValue: string;
  sourceIndex: number;
};

const RUNTIME_WHATSAPP_DUPLICATE_FAN_BATCH_LIMIT = 100;

type RuntimeWhatsAppDuplicateFanSelfContext = {
  normalizedIds: Set<string>;
  normalizedPhones: Set<string>;
};

function normalizeRuntimeWhatsAppDuplicateFanComparable(value: unknown) {
  return normalizeRuntimeContactProfilePanelText(value).toLowerCase();
}

function normalizeRuntimeWhatsAppDuplicateFanPhoneDigits(value: unknown) {
  const digits = normalizeRuntimeWhatsAppDuplicateFanComparable(value).replace(/\D/g, '');
  return digits.length >= 5 ? digits : '';
}

function normalizeRuntimeWhatsAppDuplicateFanChatId(value: unknown) {
  return normalizeRuntimeContactProfilePanelText(value).replace(/^whatsapp:/i, '');
}

function normalizeRuntimeWhatsAppDuplicateFanExternalUid(row: RuntimeConversationListDecorationsRequestV1['rows'][number]) {
  const rawChatId = normalizeRuntimeWhatsAppDuplicateFanChatId(row.peerId || row.conversationId);
  const lowered = rawChatId.toLowerCase();
  if (!lowered || !lowered.includes("@") || /@g\.us\b/.test(lowered) || /@newsletter\b/.test(lowered) || /@broadcast\b/.test(lowered)) {
    return '';
  }
  return rawChatId;
}

function normalizeRuntimeWhatsAppDuplicateFanPhone(value: unknown) {
  const rawText = normalizeRuntimeWhatsAppDuplicateFanChatId(value);
  const lowered = rawText.toLowerCase();
  if (!rawText || /@lid\b/.test(lowered)) {
    return '';
  }
  if (lowered.includes('@') && !/@(?:c\.us|s\.whatsapp\.net)\b/.test(lowered)) {
    return '';
  }
  const beforeDomain = rawText.split('@')[0] || rawText;
  const digits = beforeDomain.replace(/\D/g, '');
  return digits.length >= 5 ? digits : '';
}

function normalizeRuntimeWhatsAppDuplicateFanTitlePhone(value: unknown) {
  const text = normalizeRuntimeContactProfilePanelText(value);
  if (!text || /@/i.test(text)) {
    return '';
  }
  const disallowed = text.replace(/[0-9\s()+.\-]/g, '');
  if (disallowed) {
    return '';
  }
  const digits = text.replace(/\D/g, '');
  return digits.length >= 5 && digits.length <= 18 ? digits : '';
}


function normalizeRuntimeTelegramDuplicateFanExternalUid(row: RuntimeConversationListDecorationsRequestV1['rows'][number]) {
  return normalizeRuntimeTelegramContactUid(row.peerId) || normalizeRuntimeTelegramContactUid(row.conversationId);
}

function normalizeRuntimeTelegramDuplicateFanUsername(row: RuntimeConversationListDecorationsRequestV1['rows'][number]) {
  return (
    normalizeRuntimeTelegramUsername(row.username) ||
    normalizeRuntimeTelegramUsername(row.peerId) ||
    normalizeRuntimeTelegramUsername(row.conversationId)
  );
}

function isRuntimeTelegramDuplicateFanUserRow(row: RuntimeConversationListDecorationsRequestV1['rows'][number]) {
  return normalizeRuntimeTelegramConversationKind(row) === 'user';
}

function buildRuntimeWhatsAppDuplicateFanSelfContext(
  request: RuntimeConversationListDecorationsRequestV1
): RuntimeWhatsAppDuplicateFanSelfContext {
  const normalizedIds = new Set<string>();
  const normalizedPhones = new Set<string>();
  const addId = (value: unknown) => {
    const normalized = normalizeRuntimeWhatsAppDuplicateFanComparable(value);
    if (normalized) {
      normalizedIds.add(normalized);
    }
    const phone = normalizeRuntimeWhatsAppDuplicateFanPhoneDigits(value);
    if (phone) {
      normalizedPhones.add(phone);
    }
  };
  [
    request.accountId,
    request.currentAccountUid,
    request.currentAccountPhone,
    request.currentAccountDisplayName
  ].forEach(addId);
  return { normalizedIds, normalizedPhones };
}

function isRuntimeWhatsAppDuplicateFanSelfMatch(
  match: DesktopDuplicateFanBatchMatchV1,
  selfContext: RuntimeWhatsAppDuplicateFanSelfContext
) {
  const target = match.candidateTarget ?? { platform: 'whatsapp' as const };
  const idCandidates = [
    match.businessAccountId,
    match.businessAccountDisplayName,
    target.accountId,
    target.instanceId,
    target.externalUid,
    target.username,
    target.phone,
    target.displayName
  ];
  if (idCandidates.some((value) => {
    const normalized = normalizeRuntimeWhatsAppDuplicateFanComparable(value);
    return normalized && selfContext.normalizedIds.has(normalized);
  })) {
    return true;
  }
  return idCandidates.some((value) => {
    const phone = normalizeRuntimeWhatsAppDuplicateFanPhoneDigits(value);
    return phone && selfContext.normalizedPhones.has(phone);
  });
}

function sortRuntimeWhatsAppDuplicateFanMatches(matches: DesktopDuplicateFanBatchMatchV1[]) {
  return matches.slice().sort((left, right) => {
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
    return normalizeRuntimeWhatsAppDuplicateFanComparable(left.businessAccountDisplayName)
      .localeCompare(normalizeRuntimeWhatsAppDuplicateFanComparable(right.businessAccountDisplayName));
  });
}

function filterRuntimeWhatsAppDuplicateFanMatches(
  item: DesktopDuplicateFanBatchResultItemV1,
  selfContext: RuntimeWhatsAppDuplicateFanSelfContext
) {
  const seen = new Set<string>();
  const filtered = (Array.isArray(item.matches) ? item.matches : [])
    .filter((match) => !isRuntimeWhatsAppDuplicateFanSelfMatch(match, selfContext))
    .filter((match) => {
      const accountKey = normalizeRuntimeWhatsAppDuplicateFanComparable(
        match.businessAccountDisplayName || match.businessAccountId || match.candidateTarget?.accountId || match.candidateTarget?.instanceId
      );
      const phoneKey = normalizeRuntimeWhatsAppDuplicateFanPhoneDigits(
        match.normalizedValue || match.matchedValue || match.candidateTarget?.phone
      ) || normalizeRuntimeWhatsAppDuplicateFanComparable(match.normalizedValue || match.matchedValue);
      const key = accountKey + '|' + phoneKey;
      if (!key || seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  return sortRuntimeWhatsAppDuplicateFanMatches(filtered);
}

function buildRuntimeWhatsAppDuplicateFanDecoration(
  item: DesktopDuplicateFanBatchResultItemV1,
  matchedBy: RuntimeConversationListDuplicateFanDecoration['matchedBy']
): RuntimeConversationListDuplicateFanDecoration {
  const matches = Array.isArray(item.matches) ? item.matches : [];
  return {
    duplicated: true,
    matchedBy,
    matchCount: matches.length,
    normalizedValue: normalizeRuntimeContactProfilePanelText(item.normalizedValue),
    label: '重粉',
    tooltip: '查看重粉记录',
    matches
  };
}

function buildRuntimeWhatsAppDuplicateFanMatchMergeKey(match: DesktopDuplicateFanBatchMatchV1) {
  const target = match.candidateTarget ?? { platform: 'whatsapp' as const };
  const accountKey = normalizeRuntimeWhatsAppDuplicateFanComparable(
    match.businessAccountId ||
      match.businessAccountDisplayName ||
      target.accountId ||
      target.instanceId ||
      target.externalUid ||
      target.username ||
      target.phone ||
      target.displayName
  );
  const phoneKey =
    normalizeRuntimeWhatsAppDuplicateFanPhoneDigits(target.phone) ||
    normalizeRuntimeWhatsAppDuplicateFanComparable(target.phone) ||
    normalizeRuntimeWhatsAppDuplicateFanPhoneDigits(match.normalizedValue || match.matchedValue) ||
    normalizeRuntimeWhatsAppDuplicateFanComparable(match.normalizedValue || match.matchedValue);
  const primaryKey = accountKey || phoneKey ? accountKey + '|' + phoneKey : '';
  return primaryKey || normalizeRuntimeWhatsAppDuplicateFanComparable(match.matchId);
}

function mergeRuntimeWhatsAppDuplicateFanDecorations(
  phoneHit: RuntimeConversationListDuplicateFanDecoration | undefined,
  externalUidHit: RuntimeConversationListDuplicateFanDecoration | undefined,
  usernameHit?: RuntimeConversationListDuplicateFanDecoration | undefined
): RuntimeConversationListDuplicateFanDecoration | null {
  const hits = [phoneHit, externalUidHit, usernameHit].filter(Boolean) as RuntimeConversationListDuplicateFanDecoration[];
  if (!hits.length) {
    return null;
  }

  const seen = new Set<string>();
  const matches: DesktopDuplicateFanBatchMatchV1[] = [];
  for (const hit of hits) {
    for (const match of Array.isArray(hit.matches) ? hit.matches : []) {
      const key = buildRuntimeWhatsAppDuplicateFanMatchMergeKey(match);
      if (!key || seen.has(key)) {
        continue;
      }
      seen.add(key);
      matches.push(match);
    }
  }
  const sortedMatches = sortRuntimeWhatsAppDuplicateFanMatches(matches);
  if (!sortedMatches.length) {
    return null;
  }

  return {
    duplicated: true,
    matchedBy: phoneHit?.matchedBy || externalUidHit?.matchedBy || usernameHit?.matchedBy || 'phone',
    matchCount: sortedMatches.length,
    normalizedValue: normalizeRuntimeContactProfilePanelText(
      phoneHit?.normalizedValue || externalUidHit?.normalizedValue || usernameHit?.normalizedValue
    ),
    label: '重粉',
    tooltip: '查看重粉记录',
    matches: sortedMatches
  };
}

function isRuntimeDuplicateFanBatchHit(item: DesktopDuplicateFanBatchResultItemV1 | undefined) {
  return Boolean(
    item &&
      (
        item.status === 'hit' ||
        (Array.isArray(item.matches) && item.matches.length > 0)
      )
  );
}

async function checkRuntimeWhatsAppDuplicateFanCandidates(
  request: RuntimeConversationListDecorationsRequestV1,
  detectionMode: DesktopDuplicateFanBatchCheckRequestV1['detectionMode'],
  inputKind: DesktopDuplicateFanBatchInputItemV1['inputKind'],
  matchedBy: RuntimeConversationListDuplicateFanDecoration['matchedBy'],
  candidates: RuntimeWhatsAppDuplicateFanCandidate[]
) {
  const hits = new Map<string, RuntimeConversationListDuplicateFanDecoration>();
  const platform = request.platform === 'telegram' ? 'telegram' : 'whatsapp';
  const submittedCandidates = candidates.slice(0, RUNTIME_WHATSAPP_DUPLICATE_FAN_BATCH_LIMIT);
  if (!submittedCandidates.length) {
    return hits;
  }
  const selfContext = buildRuntimeWhatsAppDuplicateFanSelfContext(request);

  try {
    const response = await duplicateFanRuntime.checkBatch({
      batchId: 'runtime-' + platform + '-duplicate-fan-' + detectionMode + '-' + Date.now(),
      detectionMode,
      platform,
      sourceMode: 'manual',
      currentAccountId: request.accountId,
      currentInstanceId: request.accountId,
      items: submittedCandidates.map((candidate) => ({
        inputItemId: inputKind + ':' + candidate.sourceIndex,
        sourceIndex: candidate.sourceIndex,
        rawInput: candidate.rawInput,
        inputKind,
        platform,
        normalizedValue: candidate.normalizedValue
      }))
    });
    const candidatesByItemId = new Map(
      submittedCandidates.map((candidate) => [inputKind + ':' + candidate.sourceIndex, candidate] as const)
    );
    for (const item of Array.isArray(response.results) ? response.results : []) {
      if (!isRuntimeDuplicateFanBatchHit(item)) {
        continue;
      }
      const filteredMatches = filterRuntimeWhatsAppDuplicateFanMatches(item, selfContext);
      if (!filteredMatches.length) {
        continue;
      }
      const candidate = candidatesByItemId.get(item.inputItemId);
      if (!candidate || hits.has(candidate.conversationId)) {
        continue;
      }
      hits.set(candidate.conversationId, buildRuntimeWhatsAppDuplicateFanDecoration({ ...item, matches: filteredMatches }, matchedBy));
    }
  } catch (error) {
    console.warn('[runtime-bridge] duplicate fan decoration check skipped', {
      platform: request.platform,
      accountId: request.accountId,
      detectionMode,
      inputKind,
      rowCount: submittedCandidates.length,
      error: error instanceof Error ? error.message : String(error)
    });
  }

  return hits;
}

function buildRuntimeWhatsAppDuplicateFanOnlyBaselineResult(
  request: RuntimeConversationListDecorationsRequestV1
): RuntimeConversationListDecorationsResultV1 {
  return {
    decorations: (Array.isArray(request.rows) ? request.rows : [])
      .map((row) => normalizeRuntimeContactProfilePanelText(row.conversationId))
      .filter(Boolean)
      .map((conversationId) => ({
        conversationId,
        chips: [],
        duplicateFan: null
      } as unknown as RuntimeConversationListDecorationsResultV1['decorations'][number]))
  };
}

async function enrichRuntimeWhatsAppDuplicateFanDecorations(
  request: RuntimeConversationListDecorationsRequestV1,
  result: RuntimeConversationListDecorationsResultV1
): Promise<RuntimeConversationListDecorationsResultV1> {
  if ((request.platform !== 'whatsapp' && request.platform !== 'telegram') || !Array.isArray(request.rows) || request.rows.length === 0) {
    return result;
  }

  const externalUidCandidates: RuntimeWhatsAppDuplicateFanCandidate[] = [];
  const usernameCandidates: RuntimeWhatsAppDuplicateFanCandidate[] = [];
  const phoneCandidates: RuntimeWhatsAppDuplicateFanCandidate[] = [];
  const seenExternalUids = new Set<string>();
  const seenUsernames = new Set<string>();
  const seenConversationPhones = new Set<string>();
  const platform = request.platform === 'telegram' ? 'telegram' : 'whatsapp';

  for (const row of request.rows) {
    const conversationId = normalizeRuntimeContactProfilePanelText(row.conversationId);
    if (!conversationId) {
      continue;
    }
    if (platform === 'telegram' && !isRuntimeTelegramDuplicateFanUserRow(row)) {
      continue;
    }
    const externalUid = platform === 'telegram'
      ? normalizeRuntimeTelegramDuplicateFanExternalUid(row)
      : normalizeRuntimeWhatsAppDuplicateFanExternalUid(row);
    if (externalUid && !seenExternalUids.has(externalUid)) {
      seenExternalUids.add(externalUid);
      externalUidCandidates.push({
        conversationId,
        rawInput: externalUid,
        normalizedValue: externalUid,
        sourceIndex: externalUidCandidates.length
      });
    }
    if (platform === 'telegram') {
      const username = normalizeRuntimeTelegramDuplicateFanUsername(row);
      if (username) {
        const conversationUsernameKey = conversationId + '|' + username;
        if (!seenUsernames.has(conversationUsernameKey)) {
          seenUsernames.add(conversationUsernameKey);
          usernameCandidates.push({
            conversationId,
            rawInput: username,
            normalizedValue: username,
            sourceIndex: usernameCandidates.length
          });
        }
      }
    }
    const phoneSources = [
      normalizeRuntimeWhatsAppDuplicateFanPhone(row.phone),
      normalizeRuntimeWhatsAppDuplicateFanPhone(row.titlePhone),
      platform === 'whatsapp' ? normalizeRuntimeWhatsAppDuplicateFanPhone(row.peerId || row.conversationId) : '',
      normalizeRuntimeWhatsAppDuplicateFanTitlePhone(row.title)
    ].filter(Boolean);
    for (const phone of phoneSources) {
      const conversationPhoneKey = conversationId + '|' + phone;
      if (seenConversationPhones.has(conversationPhoneKey)) {
        continue;
      }
      seenConversationPhones.add(conversationPhoneKey);
      phoneCandidates.push({
        conversationId,
        rawInput: phone,
        normalizedValue: phone,
        sourceIndex: phoneCandidates.length
      });
    }
  }

  if (!externalUidCandidates.length && !usernameCandidates.length && !phoneCandidates.length) {
    return result;
  }

  const [externalUidHits, usernameHits, phoneHits] = await Promise.all([
    checkRuntimeWhatsAppDuplicateFanCandidates(
      request,
      'external_uid',
      'external_uid',
      platform === 'telegram' ? 'telegram_id' : 'whatsapp_id',
      externalUidCandidates
    ),
    checkRuntimeWhatsAppDuplicateFanCandidates(
      request,
      'username',
      'username',
      'username',
      usernameCandidates
    ),
    checkRuntimeWhatsAppDuplicateFanCandidates(
      request,
      'contact',
      'phone',
      'phone',
      phoneCandidates
    )
  ]);
  if (!externalUidHits.size && !usernameHits.size && !phoneHits.size) {
    return result;
  }

  const decorationsByConversationId = new Map<string, RuntimeConversationListDecorationsResultV1['decorations'][number]>();
  for (const decoration of Array.isArray(result.decorations) ? result.decorations : []) {
    const conversationId = normalizeRuntimeContactProfilePanelText(decoration.conversationId);
    if (conversationId) {
      decorationsByConversationId.set(conversationId, decoration);
    }
  }
  const duplicateFanConversationIds = new Set([...phoneHits.keys(), ...externalUidHits.keys(), ...usernameHits.keys()]);
  for (const conversationId of duplicateFanConversationIds) {
    const duplicateFan = mergeRuntimeWhatsAppDuplicateFanDecorations(
      phoneHits.get(conversationId),
      externalUidHits.get(conversationId),
      usernameHits.get(conversationId)
    );
    if (!duplicateFan) {
      continue;
    }
    const current = decorationsByConversationId.get(conversationId);
    decorationsByConversationId.set(conversationId, {
      ...(current ?? { conversationId, chips: [] }),
      chips: Array.isArray(current?.chips) ? current.chips : [],
      duplicateFan
    });
  }

  return {
    ...result,
    decorations: Array.from(decorationsByConversationId.values())
  };
}

async function saveRuntimeContactProfilePanel(
  request: RuntimeContactProfilePanelSaveRequestV1
): Promise<RuntimeContactProfilePanelSaveResultV1> {
  const accountId = buildContactProfileScopedAccountId(request.platform, request.accountId);
  const conversation = normalizeRuntimeContactProfilePanelConversation(request.conversation);
  const contactId = normalizeRuntimeContactProfilePanelText(request.contactId);
  const profileData = normalizeRuntimeContactProfilePanelProfileData(request.profileData);

  let savedDetail: ContactProfileDetailV1;
  const fieldSchemas = await contactProfileRuntime.getFieldSchemas().catch(() => null);
  if (contactId) {
    const currentDetail = await contactProfileRuntime.getContactProfile(accountId, contactId);
    const mergedProfileData = {
      ...(currentDetail.profileData ?? {}),
      ...profileData
    };
    const firstContactDate = readRuntimeContactProfilePanelFirstContactDate(mergedProfileData, fieldSchemas)
      ? ''
      : await resolveRuntimeContactProfilePanelFirstConversationDate(
          request.platform,
          request.accountId,
          conversation
        ).catch((error) => {
          console.warn('[runtime-contact-profile-panel] first contact date resolve failed', {
            platform: request.platform,
            instanceId: request.accountId,
            conversationId: conversation.conversationId,
            error: error instanceof Error ? error.message : String(error)
          });
          return '';
        });
    const updatePayload = buildRuntimeContactProfilePanelUpdatePayload(
      currentDetail,
      profileData,
      fieldSchemas,
      firstContactDate
    );
    const updated = await contactProfileRuntime.patchContactProfile(accountId, contactId, updatePayload);
    savedDetail = updated.profile;
  } else {
    const firstContactDate = readRuntimeContactProfilePanelFirstContactDate(profileData, fieldSchemas)
      ? ''
      : await resolveRuntimeContactProfilePanelFirstConversationDate(
          request.platform,
          request.accountId,
          conversation
        ).catch((error) => {
          console.warn('[runtime-contact-profile-panel] first contact date resolve failed', {
            platform: request.platform,
            instanceId: request.accountId,
            conversationId: conversation.conversationId,
            error: error instanceof Error ? error.message : String(error)
          });
          return '';
        });
    const createPayload = buildRuntimeContactProfilePanelCreatePayload(conversation, profileData, fieldSchemas, firstContactDate);
    if (!createPayload) {
      throw new Error('contact_profile_panel_missing_target_uid');
    }
    await ensureRuntimeContactProfileAccountSnapshot(request, accountId);
    const created = await createRuntimeContactProfileWithValidationFallback(
      accountId,
      createPayload,
      firstContactDate,
      fieldSchemas
    );
    savedDetail = created.profile;
  }

  const tagChanges = Array.isArray(request.tagChanges) ? request.tagChanges : [];
  if (tagChanges.length > 0) {
    const savedTags = await contactProfileRuntime.patchContactTags(accountId, savedDetail.contact.id, {
      changes: tagChanges
    });
    const latestTagValues = Array.isArray(savedTags.values) ? savedTags.values : [];
    savedDetail = {
      ...savedDetail,
      contact: {
        ...savedDetail.contact,
        tagSummary: latestTagValues
      },
      tagSchemaVersion: savedTags.version ?? savedDetail.tagSchemaVersion,
      tagValues: latestTagValues
    };
  }

  await persistRuntimeContactProfilePanelFieldColors(request.fieldColorChanges);
  contactProfileRuntime.rememberConversationListMatch(
    accountId,
    {
      conversationId: normalizeContactProfileRefreshText(conversation.conversationId) || savedDetail.contact.id,
      peerId: normalizeContactProfileRefreshText(conversation.peerId) || undefined,
      title: normalizeContactProfileRefreshText(conversation.title) || undefined
    },
    savedDetail.contact.id,
    savedDetail
  );

  if (isRuntimePlatform(request.platform)) {
    emitContactProfileRefreshRequest({
      platform: request.platform,
      instanceId: request.accountId,
      contactId: savedDetail.contact.id,
      reason: 'contact-profile-panel-save',
      conversation: {
        conversationId: normalizeContactProfileRefreshText(conversation.conversationId),
        peerId: normalizeContactProfileRefreshText(conversation.peerId),
        title: normalizeContactProfileRefreshText(conversation.title),
        kind: normalizeContactProfileRefreshKind(conversation.kind),
        avatarUrl: conversation.avatarUrl,
        avatarInitials: conversation.avatarInitials,
        avatarColor: conversation.avatarColor
      }
    });
  }

  await refreshWorkspaceConversationDecorations(request.platform, request.accountId);
  setTimeout(() => {
    void refreshWorkspaceConversationDecorations(request.platform, request.accountId).catch((error) => {
      console.warn('[runtime-contact-profile-panel] delayed decoration refresh failed', {
        platform: request.platform,
        instanceId: request.accountId,
        error: error instanceof Error ? error.message : String(error)
      });
    });
  }, 240);

  const loaded = await loadRuntimeContactProfilePanel({
    ...request,
    conversation,
    matchedContactId: savedDetail.contact.id
  });
  return {
    ...loaded,
    saved: true
  };
}

function createRuntimeWindowBinding(instance: DesktopPlatformInstanceV1): RuntimeWindowBinding {
  if (!isRuntimePlatform(instance.platform)) {
    throw new Error(`unsupported_runtime_platform:${instance.platform}`);
  }

  return {
    platform: instance.platform,
    accountId: instance.instanceId,
    instanceId: instance.instanceId,
    viewId: `${instance.platform}-runtime-${instance.instanceId}`,
    partitionKey: instance.partitionKey,
    sourceUrl: resolvePlatformSourceUrl(instance.platform, instance.sourceUrl),
    userAgent: normalizeManagedBrowserUserAgent(instance.userAgent)
  };
}

function createWorkspaceRuntimeBinding(instance: DesktopPlatformInstanceV1): RuntimeWindowBinding | null {
  if (!isRuntimePlatform(instance.platform)) {
    return null;
  }

  if (!runtimePagePluginSelections.has(instance.platform)) {
    return null;
  }

  return {
    platform: instance.platform,
    accountId: instance.instanceId,
    instanceId: instance.instanceId,
    viewId: `${instance.platform}-workspace-${instance.instanceId}`,
    partitionKey: instance.partitionKey,
    sourceUrl: resolvePlatformSourceUrl(instance.platform, instance.sourceUrl),
    userAgent: normalizeManagedBrowserUserAgent(instance.userAgent)
  };
}

function getRuntimePageSelectionSignature(platform: RuntimePlatform) {
  const selection = runtimePagePluginSelections.get(platform);
  if (!selection) {
    return null;
  }

  return [
    selection.plugin.pluginId,
    selection.plugin.version,
    selection.source,
    selection.preparedArtifacts?.preparedAt ?? ''
  ].join(':');
}

function shouldUseWorkspacePageRuntime(platform: RuntimePlatform) {
  return runtimePagePluginSelections.has(platform);
}

function createRuntimeInjectionController(binding: RuntimeWindowBinding): RuntimeInjectionController {
  const hostApi = createPilotHostApi({
    platform: binding.platform,
    accountId: binding.accountId,
    instanceId: binding.instanceId,
    viewId: binding.viewId,
    sessionId: binding.viewId,
    partitionKey: binding.partitionKey,
    sourceUrl: binding.sourceUrl
  });

  if (binding.platform === 'telegram') {
    return createTelegramRuntimeInjectionController({
      accountId: binding.accountId,
      viewId: binding.viewId,
      hostApi,
      pageRuntimeSelection: runtimePagePluginSelections.get('telegram')
    });
  }

  return createWhatsAppRuntimeInjectionController({
    accountId: binding.accountId,
    viewId: binding.viewId,
    hostApi,
    pageRuntimeSelection: runtimePagePluginSelections.get('whatsapp')
  });
}

async function closeRuntimeWindow(platform: RuntimePlatform) {
  const existingHandle = runtimeWindowHandles.get(platform);
  if (!existingHandle) {
    return;
  }

  runtimeInjectionControllers.delete(buildRuntimeControllerKey(existingHandle.binding));
  clearRuntimeTemporaryTranslationChannelPreferences({
    userId: authRuntime.snapshot().userId,
    platform: existingHandle.binding.platform,
    accountId: existingHandle.binding.accountId
  });
  runtimeWindowHandles.delete(platform);

  if (!existingHandle.window.isDestroyed()) {
    existingHandle.window.destroy();
  }
}

async function closeAllRuntimeWindows() {
  await Promise.all(Array.from(runtimeWindowHandles.keys()).map((platform) => closeRuntimeWindow(platform)));
}

async function refreshActiveRuntimeWindows() {
  const bindings = Array.from(runtimeWindowHandles.values())
    .map((handle) => handle.binding)
    .filter((binding) => !shouldUseWorkspacePageRuntime(binding.platform));
  for (const platform of Array.from(runtimeWindowHandles.keys())) {
    if (shouldUseWorkspacePageRuntime(platform)) {
      await closeRuntimeWindow(platform);
    }
  }
  for (const binding of bindings) {
    await closeRuntimeWindow(binding.platform);
    await ensureRuntimeWindow(binding);
  }
}

async function refreshWorkspacePageRuntimePlugins() {
  for (const handle of workspaceBrowserViewHandles.values()) {
    const platform = handle.binding.platform;
    if (!isRuntimePlatform(platform) || !shouldUseWorkspacePageRuntime(platform)) {
      continue;
    }
    if (!handle.binding.runtimeBinding || handle.view.webContents.isDestroyed()) {
      continue;
    }

    handle.binding = {
      ...handle.binding,
      runtimeSelectionSignature: getRuntimePageSelectionSignature(platform)
    };
    syncWorkspaceRuntimeController(handle);
    maybeInjectWorkspacePageRuntimeWithOptions(handle, true);
  }
}

async function ensureRuntimeWindow(binding: RuntimeWindowBinding): Promise<BrowserWindow> {
  const existingHandle = runtimeWindowHandles.get(binding.platform);
  if (
    existingHandle &&
    !existingHandle.window.isDestroyed() &&
    existingHandle.binding.instanceId === binding.instanceId &&
    existingHandle.binding.partitionKey === binding.partitionKey
  ) {
    return existingHandle.window;
  }

  if (existingHandle) {
    await closeRuntimeWindow(binding.platform);
  }

  const controller = createRuntimeInjectionController(binding);
  const runtimeWindow = new BrowserWindow({
    show: false,
    width: 480,
    height: 720,
    title: resolveDesktopAppTitle(),
    webPreferences: {
      preload: resolvePreloadEntry(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false,
      partition: binding.partitionKey,
      additionalArguments: controller.additionalArguments
    }
  });

  runtimeWindow.on('closed', () => {
    const current = runtimeWindowHandles.get(binding.platform);
    if (current?.binding.instanceId === binding.instanceId) {
      runtimeWindowHandles.delete(binding.platform);
    }
    runtimeInjectionControllers.delete(buildRuntimeControllerKey(binding));
    clearRuntimeTemporaryTranslationChannelPreferences({
      userId: authRuntime.snapshot().userId,
      platform: binding.platform,
      accountId: binding.accountId
    });
  });

  applyManagedBrowserUserAgentToWebContents(runtimeWindow.webContents, binding.userAgent);

  await runtimeWindow.loadURL(createFixtureUrl(controller.fixtureHtml));
  await runtimeWindow.webContents.executeJavaScript(controller.buildInjectionScript(), true);
  await applyWorkspaceRuntimeUiLocaleToWebContents(runtimeWindow.webContents).catch((error) => {
    console.warn('[runtime-window] initial runtime ui locale apply failed', {
      platform: binding.platform,
      error: error instanceof Error ? error.message : String(error)
    });
  });

  runtimeWindowHandles.set(binding.platform, {
    binding,
    window: runtimeWindow,
    controller
  });
  runtimeInjectionControllers.set(buildRuntimeControllerKey(binding), controller);

  return runtimeWindow;
}

function resolvePlatformSourceUrl(platform: string, sourceUrl?: string | null) {
  const trimmed = sourceUrl?.trim();
  if (trimmed) {
    if (platform === 'telegram' || platform === 'telegram-cn') {
      if (trimmed === 'https://web.telegram.org' || trimmed === 'https://web.telegram.org/') {
        return 'https://web.telegram.org/a';
      }
    }
    return trimmed;
  }

  return PLATFORM_SOURCE_URLS[platform] ?? 'about:blank';
}

function isTelegramPlaceholderAvatarUrl(input?: string | null) {
  const normalized = input?.trim();
  if (!normalized) {
    return false;
  }

  return /https:\/\/web\.telegram\.org\/a\/blank\.[^/?#]+\.(png|webp|jpg|jpeg)$/i.test(normalized);
}

async function clearPlatformRuntimeCaches(args: {
  partitionKey: string;
  platform: string;
  sourceUrl?: string | null;
  instanceId: string;
  aggressive?: boolean;
}) {
  const partitionSession = session.fromPartition(args.partitionKey);
  const resolvedSourceUrl = resolvePlatformSourceUrl(args.platform, args.sourceUrl);
  const origin = (() => {
    try {
      return new URL(resolvedSourceUrl).origin;
    } catch (_error) {
      return undefined;
    }
  })();

  const allowPersistentStorageReset = args.aggressive && args.platform !== 'whatsapp';
  const steps: Array<{ name: string; run: () => Promise<void> }> = [
    {
      name: 'closeAllConnections',
      run: () => partitionSession.closeAllConnections()
    },
    {
      name: 'clearHostResolverCache',
      run: () => partitionSession.clearHostResolverCache()
    },
    {
      name: 'clearCodeCaches',
      run: () => partitionSession.clearCodeCaches({ urls: [resolvedSourceUrl] })
    },
    {
      name: 'clearStorageData',
      run: () =>
        partitionSession.clearStorageData({
          origin,
          storages: allowPersistentStorageReset
            ? ['serviceworkers', 'cachestorage', 'shadercache', 'filesystem', 'indexdb', 'localstorage', 'websql']
            : ['serviceworkers', 'cachestorage', 'shadercache']
        })
    },
    {
      name: 'clearSharedDictionaryCache',
      run: () => partitionSession.clearSharedDictionaryCache()
    },
    {
      name: 'clearCache',
      run: () => partitionSession.clearCache()
    }
  ];

  for (const step of steps) {
    try {
      await step.run();
    } catch (error) {
      console.warn('[workspace-browser] deep refresh step failed', {
        instanceId: args.instanceId,
        platform: args.platform,
        step: step.name,
        error: error instanceof Error ? error.message : String(error)
      });
    }
  }
}

function createWorkspaceBrowserBinding(args: {
  userId: string;
  instance: DesktopPlatformInstanceV1;
}): WorkspaceBrowserBinding {
  const runtimeBinding = createWorkspaceRuntimeBinding(args.instance);
  const proxyConfig = resolveWorkspaceSocialProxyBindingConfig(args.userId, args.instance);
  return {
    userId: args.userId,
    platform: args.instance.platform,
    instanceId: args.instance.instanceId,
    partitionKey: args.instance.partitionKey,
    sourceUrl: resolvePlatformSourceUrl(args.instance.platform, args.instance.sourceUrl),
    proxyConfig,
    proxyBindingSignature: buildWorkspaceSocialProxyBindingSignature(proxyConfig),
    userAgent: normalizeManagedBrowserUserAgent(args.instance.userAgent),
    runtimeBinding,
    runtimeSelectionSignature:
      runtimeBinding && isRuntimePlatform(runtimeBinding.platform)
        ? getRuntimePageSelectionSignature(runtimeBinding.platform)
        : null
  };
}

function buildWorkspaceSocialProxyBindingSignature(proxyConfig?: WorkspaceSocialProxyBindingConfig | null) {
  if (!proxyConfig) {
    return 'direct';
  }
  return [
    proxyConfig.id,
    proxyConfig.protocol,
    proxyConfig.host,
    proxyConfig.port,
    proxyConfig.username ? 'auth' : 'anonymous'
  ].join('|');
}

function resolveSocialProxyIdForAssignment(
  userId: string,
  assignmentMode?: 'direct' | 'auto' | 'manual' | null,
  manualProxyId?: string | null,
  instanceId?: string | null
) {
  const snapshot = localPersistenceRuntime.snapshot();
  const enabledProxies = (snapshot.socialProxies ?? []).filter((proxy) => proxy.enabled);
  if (assignmentMode === 'manual') {
    return manualProxyId && enabledProxies.some((proxy) => proxy.id === manualProxyId) ? manualProxyId : null;
  }
  if (assignmentMode !== 'auto' || enabledProxies.length === 0) {
    return null;
  }

  const activeInstances = (snapshot.instances ?? [])
    .filter((item) => item.userId === userId && !item.archivedAt)
    .sort((left, right) => left.sortOrder - right.sortOrder);
  const existingInstance = instanceId ? activeInstances.find((item) => item.instanceId === instanceId) : null;
  if (existingInstance?.resolvedProxyId && enabledProxies.some((proxy) => proxy.id === existingInstance.resolvedProxyId)) {
    return existingInstance.resolvedProxyId;
  }
  const assignmentIndex = instanceId
    ? Math.max(0, activeInstances.findIndex((item) => item.instanceId === instanceId))
    : activeInstances.length;
  return enabledProxies[assignmentIndex % enabledProxies.length]?.id ?? null;
}

function resolveWorkspaceSocialProxyBindingConfig(
  userId: string,
  instance: DesktopPlatformInstanceV1
): WorkspaceSocialProxyBindingConfig | null {
  const snapshot = localPersistenceRuntime.snapshot();
  const enabledProxies = (snapshot.socialProxies ?? []).filter((proxy) => proxy.enabled);
  const assignmentMode = instance.proxyAssignmentMode ?? (instance.proxyMode === 'inherit-client' ? 'auto' : 'direct');
  if (assignmentMode === 'direct' || enabledProxies.length === 0) {
    return null;
  }

  let selectedProxyId: string | null = null;
  if (assignmentMode === 'manual') {
    selectedProxyId = instance.manualProxyId ?? null;
  } else {
    if (instance.resolvedProxyId) {
      selectedProxyId = instance.resolvedProxyId;
    }
    const activeInstances = (snapshot.instances ?? [])
      .filter((item) => item.userId === userId && !item.archivedAt)
      .sort((left, right) => left.sortOrder - right.sortOrder);
    const instanceIndex = Math.max(
      0,
      activeInstances.findIndex((item) => item.instanceId === instance.instanceId)
    );
    selectedProxyId = selectedProxyId ?? enabledProxies[instanceIndex % enabledProxies.length]?.id ?? null;
  }

  const proxy = selectedProxyId ? enabledProxies.find((item) => item.id === selectedProxyId) : null;
  if (!proxy) {
    return null;
  }
  const secret = localPersistenceRuntime.getSocialProxySecret({
    userId,
    id: proxy.id
  });
  return {
    id: proxy.id,
    name: proxy.name,
    protocol: proxy.protocol,
    host: proxy.host,
    port: proxy.port,
    username: proxy.username ?? null,
    password: secret?.password ?? null
  };
}

async function applyWorkspaceSessionProxy(binding: WorkspaceBrowserBinding) {
  const browserSession = session.fromPartition(binding.partitionKey);
  if (!binding.proxyConfig) {
    await browserSession.setProxy({ mode: 'system' });
    await browserSession.closeAllConnections().catch(() => undefined);
    await markWorkspaceProxyApplyResult(binding, null);
    return;
  }
  const protocol = binding.proxyConfig.protocol === 'socks5' ? 'socks5' : binding.proxyConfig.protocol;
  await browserSession.setProxy({
    mode: 'fixed_servers',
    proxyRules: `${protocol}://${binding.proxyConfig.host}:${binding.proxyConfig.port}`
  });
  await browserSession.closeAllConnections().catch(() => undefined);
  await markWorkspaceProxyApplyResult(binding, null);
}

async function markWorkspaceProxyApplyResult(binding: WorkspaceBrowserBinding, error: Error | null) {
  const instance = localPersistenceRuntime.resolvePlatformInstance({
    userId: binding.userId,
    instanceId: binding.instanceId
  });
  if (!instance) {
    return;
  }
  await localPersistenceRuntime.updatePlatformInstance({
    userId: binding.userId,
    instanceId: binding.instanceId,
    displayName: instance.displayName,
    status: instance.status,
    cachedAvatarUrl: instance.cachedAvatarUrl ?? null,
    cachedDisplayName: instance.cachedDisplayName ?? null,
    cachedUid: instance.cachedUid ?? null,
    remark: instance.remark ?? null,
    remarkColor: instance.remarkColor ?? null,
    accountLanguage: instance.accountLanguage ?? null,
    customerLanguage: instance.customerLanguage ?? null,
    sourceUrl: instance.sourceUrl ?? null,
    proxyMode: instance.proxyMode ?? null,
    proxyAssignmentMode: instance.proxyAssignmentMode ?? null,
    manualProxyId: instance.manualProxyId ?? null,
    resolvedProxyId: instance.resolvedProxyId ?? binding.proxyConfig?.id ?? null,
    proxyBindingPending: Boolean(error),
    proxyLastAppliedAt: error ? instance.proxyLastAppliedAt ?? null : new Date().toISOString(),
    proxyLastApplyError: error ? error.message : null,
    userAgent: instance.userAgent ?? null,
    timezone: instance.timezone ?? null,
    geoLocation: instance.geoLocation ?? null
  });
}

function buildWorkspaceAutofixScript(platform: string) {
  if (platform !== 'whatsapp') {
    return null;
  }

  return `
    (() => {
      const existingSession = window.__kt4WorkspaceAutofixSession;
      const now = Date.now();
      if (existingSession && now - existingSession.startedAt < 1200) {
        return;
      }
      existingSession?.cancel?.();

      const actionPatterns = [
        /使用此窗口/i,
        /在此窗口中使用/i,
        /use this window/i,
        /use here/i,
        /use whatsapp in this window/i,
        /继续使用/i
      ];
      const dialogPatterns = [
        /另一窗口/i,
        /已在另一窗口中打开/i,
        /open in another window/i,
        /already open in another window/i
      ];

      const isActionElement = (node) => {
        if (!(node instanceof HTMLElement)) {
          return false;
        }
        if (node.matches('button, [role="button"], a')) {
          return true;
        }
        return node.tabIndex >= 0 || node.onclick !== null;
      };

      const findClickableAncestor = (node) => {
        let current = node;
        while (current && current !== document.body) {
          if (isActionElement(current)) {
            return current;
          }
          current = current.parentElement;
        }
        return null;
      };

      const clickElement = (node) => {
        if (!(node instanceof HTMLElement)) {
          return false;
        }
        node.focus?.();
        ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach((type) => {
          node.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
        });
        node.click?.();
        return true;
      };

      const isVisible = (node) => {
        if (!(node instanceof HTMLElement)) {
          return false;
        }
        const rect = node.getBoundingClientRect();
        const style = window.getComputedStyle(node);
        return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
      };

      const collectActionCandidates = () => {
        return Array.from(document.querySelectorAll('button, [role="button"], a, [tabindex]'))
          .filter((node) => node instanceof HTMLElement && isVisible(node))
          .slice(0, 80);
      };

      const tryDirectActionClick = () => {
        const candidates = collectActionCandidates();
        for (const node of candidates) {
          const text = (node.textContent || '').trim();
          if (!text) {
            continue;
          }
          if (actionPatterns.some((pattern) => pattern.test(text))) {
            const target = findClickableAncestor(node) || node;
            clickElement(target);
            console.log('[kt4-workspace-autofix] direct action click', text);
            return true;
          }
        }
        return false;
      };

      const tryDialogPrimaryAction = () => {
        const bodyText = (document.body?.textContent || '').trim();
        if (!bodyText || !dialogPatterns.some((pattern) => pattern.test(bodyText))) {
          return false;
        }

        const actions = collectActionCandidates().filter((node) => {
          if (!(node instanceof HTMLElement) || !isActionElement(node)) {
            return false;
          }
          const label = (node.textContent || '').trim();
          return label && !/关闭|close|cancel/i.test(label);
        });

        const primaryAction = actions
          .sort((left, right) => {
            const leftRect = left.getBoundingClientRect();
            const rightRect = right.getBoundingClientRect();
            if (leftRect.top !== rightRect.top) {
              return rightRect.top - leftRect.top;
            }
            return rightRect.left - leftRect.left;
          })
          .at(0);
        if (primaryAction instanceof HTMLElement) {
          clickElement(primaryAction);
          console.log('[kt4-workspace-autofix] dialog primary click', (primaryAction.textContent || '').trim());
          return true;
        }
        return false;
      };

      const tryClick = () => {
        return tryDirectActionClick() || tryDialogPrimaryAction();
      };

      const timers = [];
      const session = {
        startedAt: now,
        cancel() {
          while (timers.length) {
            window.clearTimeout(timers.pop());
          }
        }
      };
      window.__kt4WorkspaceAutofixSession = session;

      const runProbe = () => {
        if (window.__kt4WorkspaceAutofixSession !== session) {
          return;
        }
        if (tryClick()) {
          session.cancel();
        }
      };

      [0, 350, 1200, 2800, 6000, 12000].forEach((delayMs) => {
        const timer = window.setTimeout(runProbe, delayMs);
        timers.push(timer);
      });
    })();
  `;
}

async function applyWorkspaceAutofix(view: BrowserView, binding: WorkspaceBrowserBinding) {
  const script = buildWorkspaceAutofixScript(binding.platform);
  if (!script) {
    return;
  }

  try {
    await view.webContents.executeJavaScript(script, true);
  } catch (error) {
    console.warn('[workspace-browser] autofix failed', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

function detachWorkspaceBrowserView(
  handle: WorkspaceBrowserViewHandle,
  reason: WorkspaceBrowserLifecycleReason,
  details: WorkspaceBrowserLifecycleDetails = {}
) {
  const actuallyAttached = isWorkspaceBrowserViewActuallyAttached(handle);
  let removeAttempted = false;
  let removeFailed = false;
  if (primaryWindow && !primaryWindow.isDestroyed() && (handle.attached || actuallyAttached)) {
    try {
      removeAttempted = true;
      primaryWindow.removeBrowserView(handle.view);
    } catch {
      removeFailed = true;
      // best effort
    }
  }
  handle.attached = false;
  logWorkspaceBrowserLifecycle('info', 'detach', handle, reason, {
    ...details,
    actuallyAttachedBeforeDetach: actuallyAttached,
    removeAttempted,
    removeFailed
  });
}

function detachAllWorkspaceBrowserViews(
  exceptInstanceId: string | null | undefined,
  reason: WorkspaceBrowserLifecycleReason,
  details: WorkspaceBrowserLifecycleDetails = {}
) {
  for (const handle of listWorkspaceBrowserViewHandles()) {
    if (exceptInstanceId && handle.binding.instanceId === exceptInstanceId) {
      continue;
    }
    detachWorkspaceBrowserView(handle, reason, {
      ...details,
      exceptInstanceId: exceptInstanceId ?? null
    });
  }
  if (!exceptInstanceId) {
    activeWorkspaceBrowserInstanceId = null;
  }
}

function destroyWorkspaceBrowserView(
  handle: WorkspaceBrowserViewHandle,
  reason: WorkspaceBrowserLifecycleReason,
  details: WorkspaceBrowserLifecycleDetails = {}
) {
  logWorkspaceBrowserLifecycle('warn', 'destroy-start', handle, reason, details);
  clearWorkspaceBrowserLoadWatch(handle.binding.instanceId);
  clearWorkspaceTelegramIdentityProbe(handle.binding.instanceId);
  clearWorkspaceTelegramConversationProbe(handle.binding.instanceId);
  resetWorkspaceBrowserRuntimeValidation(handle.binding.instanceId);
  clearWorkspaceBrowserRecoveryState(handle.binding.instanceId);
  detachWorkspaceBrowserView(handle, `destroy:${reason}`, details);
  if (workspaceBrowserViewHandles.get(handle.binding.instanceId) === handle) {
    workspaceBrowserViewHandles.delete(handle.binding.instanceId);
  }
  workspaceBrowserViewAllHandles.delete(handle);
  clearWorkspaceRuntimePreferredColorSchemeState(handle);
  if (handle.runtimeControllerKey) {
    runtimeInjectionControllers.delete(handle.runtimeControllerKey);
  }
  if (handle.binding.runtimeBinding) {
    clearRuntimeTemporaryTranslationChannelPreferences({
      userId: authRuntime.snapshot().userId,
      platform: handle.binding.runtimeBinding.platform,
      accountId: handle.binding.runtimeBinding.accountId
    });
  }
  if (activeWorkspaceBrowserInstanceId === handle.binding.instanceId) {
    activeWorkspaceBrowserInstanceId = null;
  }
  if (!handle.view.webContents.isDestroyed()) {
    const destroyableWebContents = handle.view.webContents as Electron.WebContents & {
      destroy?: () => void;
    };
    if (typeof destroyableWebContents.destroy === 'function') {
      destroyableWebContents.destroy();
    }
  }
  logWorkspaceBrowserLifecycle('warn', 'destroy-complete', handle, reason, {
    ...details,
    poolSizeAfterDelete: workspaceBrowserViewHandles.size
  });
}

async function disposeWorkspaceBrowserViews(
  reason: WorkspaceBrowserLifecycleReason,
  details: WorkspaceBrowserLifecycleDetails = {}
) {
  for (const handle of listWorkspaceBrowserViewHandles()) {
    destroyWorkspaceBrowserView(handle, reason, details);
  }
}

function cleanupDuplicateWorkspaceBrowserViewHandles(
  canonicalHandle: WorkspaceBrowserViewHandle,
  reason: WorkspaceBrowserLifecycleReason,
  details: WorkspaceBrowserLifecycleDetails = {}
) {
  for (const handle of listWorkspaceBrowserViewHandles()) {
    if (handle === canonicalHandle) {
      continue;
    }
    const sameInstance = handle.binding.instanceId === canonicalHandle.binding.instanceId;
    const samePartition =
      handle.binding.partitionKey &&
      handle.binding.partitionKey === canonicalHandle.binding.partitionKey;
    if (!sameInstance && !samePartition) {
      continue;
    }
    destroyWorkspaceBrowserView(handle, reason, {
      ...details,
      canonicalInstanceId: canonicalHandle.binding.instanceId,
      canonicalGeneration: canonicalHandle.generation,
      duplicateSameInstance: sameInstance,
      duplicateSamePartition: Boolean(samePartition)
    });
  }
}

function buildWorkspaceRecoverySnapshotScript(platform: string) {
  if (platform !== 'whatsapp') {
    return null;
  }

  return `
    (async () => {
      const title = (document.title || '').trim();
      const text = (document.body?.innerText || document.documentElement?.innerText || '').trim();
      const navigationEntry = performance.getEntriesByType('navigation')[0];
      const responseStatus =
        navigationEntry && typeof navigationEntry.responseStatus === 'number'
          ? navigationEntry.responseStatus
          : null;
      const isVisible = (node) => {
        if (!(node instanceof HTMLElement)) {
          return false;
        }
        const rect = node.getBoundingClientRect();
        const style = window.getComputedStyle(node);
        return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
      };
      const visibleElement = (selector) =>
        Array.from(document.querySelectorAll(selector)).find((node) => isVisible(node));
      const visibleElements = (selector) =>
        Array.from(document.querySelectorAll(selector)).filter((node) => isVisible(node));
      const hasQr = !!(
        document.querySelector('canvas[aria-label*="Scan"]') ||
        document.querySelector('[data-testid="qrcode"]') ||
        document.querySelector('[data-ref] canvas')
      );
      const hasPaneSide = !!(
        visibleElement('#pane-side') ||
        visibleElement('[data-testid="chat-list-search"]')
      );
      const hasMessageList = !!(
        visibleElement('[data-testid="conversation-panel-messages"]') ||
        visibleElement('[data-testid="msg-container"]') ||
        visibleElement('[aria-label*="Message"]') ||
        visibleElement('[aria-label*="消息"]') ||
        visibleElement('main [role="list"]')
      );
      const nativeComposerNodes = visibleElements(
        'footer [contenteditable="true"], [contenteditable="true"][role="textbox"], div[contenteditable="true"][data-tab], [data-testid="conversation-compose-box-input"]'
      );
      const managedComposerNodes = visibleElements(
        '.kt4-whatsapp-managed-composer-input, [data-kt4-managed-composer-input="true"], [data-kt4-whatsapp-managed-composer-input="true"]'
      );
      const hasComposer = nativeComposerNodes.length > 0 || managedComposerNodes.length > 0;
      const hasRuntimeInstalled = !!(
        window.__kt4WhatsAppPageRuntimeInstalled ||
        window.__kt4WhatsAppArtifactRuntimeInstalled
      );
      const outgoingDiagnostics =
        window.__kt4WhatsAppOutgoingSendDiagnostics &&
        typeof window.__kt4WhatsAppOutgoingSendDiagnostics === 'object'
          ? window.__kt4WhatsAppOutgoingSendDiagnostics
          : null;
      const hasConversationSnapshot = !!(
        outgoingDiagnostics?.lastConversationId ||
        outgoingDiagnostics?.conversationId ||
        window.__kt4WhatsAppOutgoingSendDebug?.lastConversationId
      );
      const loginPatterns = [
        /在手机上使用\\s*WhatsApp/i,
        /use\\s+whatsapp\\s+on\\s+your\\s+computer/i,
        /端到端加密/i,
        /end-to-end\\s+encrypted/i
      ];
      const syncLoadingPatterns = [
        /正在加载你的对话/i,
        /请不要关闭此窗口/i,
        /你的消息正在下载中/i,
        /loading\\s+your\\s+chats/i,
        /do not close this window/i,
        /your messages are downloading/i
      ];
      const looksLikeLoginSurface = loginPatterns.some((pattern) => pattern.test(text));
      const looksLikeSyncLoading = syncLoadingPatterns.some((pattern) => pattern.test(text));
      const takeoverPatterns = [
        /另一窗口/i,
        /已在另一窗口中打开/i,
        /open in another window/i,
        /already open in another window/i
      ];
      const dialogCandidates = visibleElements('[role="dialog"], [role="alertdialog"], [aria-modal="true"], [data-testid*="modal"], [data-animate-modal-popup="true"]')
        .filter((node) => node !== document.body && node !== document.documentElement)
        .filter((node) => {
          const rect = node.getBoundingClientRect();
          return rect.width >= 180 && rect.height >= 80;
        });
      const visibleDialogText = dialogCandidates
        .map((node) => (node.textContent || '').trim())
        .filter(Boolean)
        .join('\\n')
        .slice(0, 500);
      const hasVisibleDialog = dialogCandidates.length > 0;
      const hasTakeoverPrompt = hasVisibleDialog && takeoverPatterns.some((pattern) => pattern.test(visibleDialogText));
      let serviceWorkerState = 'unsupported';
      let serviceWorkerError = null;
      if ('serviceWorker' in navigator) {
        try {
          await navigator.serviceWorker.getRegistrations();
          serviceWorkerState = 'ok';
        } catch (error) {
          const errorName =
            error && typeof error === 'object' && 'name' in error ? String(error.name || '') : '';
          serviceWorkerState = errorName === 'InvalidStateError' ? 'invalid_state' : 'failed';
          serviceWorkerError =
            error && typeof error === 'object' && 'message' in error ? String(error.message || '') : String(error);
        }
      }
      const elapsedMs = Math.round(performance.now());
      const readyState = document.readyState;
      const hasNormalSignal = !!(
        hasPaneSide ||
        hasMessageList ||
        hasComposer ||
        hasConversationSnapshot
      );
      const hasRealBusinessSignal = hasNormalSignal;
      const hasVisibleErrorSurface = !!(
        /whatsapp error/i.test(title) ||
        /facebook\s*\|\s*error/i.test(title) ||
        /sorry,\s*something\s+went\s+wrong/i.test(text) ||
        (responseStatus !== null && responseStatus >= 400) ||
        /^whatsapp error$/i.test(text) ||
        visibleElement('[data-testid="whatsapp-error"]')
      );
      const hasError = hasVisibleErrorSurface && !hasRealBusinessSignal;
      const hasBrokenLogin =
        !hasError &&
        !hasRealBusinessSignal &&
        !hasPaneSide &&
        !hasMessageList &&
        !hasComposer &&
        !hasQr &&
        readyState === 'complete' &&
        elapsedMs >= 5000 &&
        !looksLikeSyncLoading &&
        looksLikeLoginSurface;
      const readNodeTextLength = (node) => {
        if (!(node instanceof HTMLElement)) {
          return 0;
        }
        return (node.innerText || node.textContent || '').trim().length;
      };
      const draftLength = managedComposerNodes.reduce((max, node) => Math.max(max, readNodeTextLength(node)), 0);
      const nativeDraftLength = nativeComposerNodes.reduce((max, node) => Math.max(max, readNodeTextLength(node)), 0);
      const activeElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const activeElementLabel = activeElement
        ? [
            activeElement.tagName.toLowerCase(),
            activeElement.getAttribute('role') || '',
            activeElement.getAttribute('data-testid') || '',
            activeElement.getAttribute('aria-label') || '',
            activeElement.className && typeof activeElement.className === 'string' ? activeElement.className.slice(0, 80) : ''
          ]
            .filter(Boolean)
            .join(':')
        : null;
      const composing = !!(
        window.__kt4WhatsAppManagedComposerComposing ||
        window.__kt4WhatsAppTranslationPreviewComposing ||
        activeElement?.dataset?.kt4Composing === 'true' ||
        activeElement?.getAttribute?.('data-kt4-composing') === 'true'
      );
      return {
        detectorSnapshot: {
          hasError,
          hasBrokenLogin,
          hasTakeoverPrompt,
          hasQr,
          hasPaneSide,
          hasMessageList,
          hasComposer,
          hasRuntimeInstalled,
          hasConversationSnapshot,
          hasVisibleDialog,
          hasNormalSignal,
          hasRealBusinessSignal,
          responseStatus,
          looksLikeSyncLoading,
          readyState,
          elapsedMs,
          serviceWorkerState,
          serviceWorkerError,
          title,
          url: location.href,
          textPreview: text.slice(0, 240),
          visibleDialogTextPreview: visibleDialogText.slice(0, 240)
        },
        inputSnapshot: {
          draftLength,
          nativeDraftLength,
          composing,
          activeElement: activeElementLabel,
          draftStateReadable: true
        }
      };
    })();
  `;
}

async function readWorkspaceRecoverySnapshot(handle: WorkspaceBrowserViewHandle) {
  const detectScript = buildWorkspaceRecoverySnapshotScript(handle.binding.platform);
  if (!detectScript) {
    return null;
  }

  try {
    return (await handle.view.webContents.executeJavaScript(detectScript, true)) as
      | WorkspaceBrowserRecoverySnapshot
      | null;
  } catch (error) {
    console.warn('[workspace-browser] recovery snapshot failed', {
      instanceId: handle.binding.instanceId,
      platform: handle.binding.platform,
      error: error instanceof Error ? error.message : String(error)
    });
    return {
      detectorSnapshot: {
        title: '',
        url: handle.view.webContents.isDestroyed() ? undefined : handle.view.webContents.getURL()
      },
      inputSnapshot: {
        draftLength: 0,
        nativeDraftLength: 0,
        composing: false,
        activeElement: null,
        draftStateReadable: false
      }
    };
  }
}

async function runWorkspaceRecoveryAutofix(handle: WorkspaceBrowserViewHandle, reason: string, snapshot: WorkspaceBrowserRecoverySnapshot) {
  const state = getWorkspaceBrowserRecoveryState(handle);
  state.lastAction = 'autofix';
  state.lastReason = reason;
  state.lastDetectorSnapshot = snapshot.detectorSnapshot;
  logWorkspaceBrowserRecovery('warn', 'autofix', handle, {
    reason,
    action: 'autofix',
    level: 'L1',
    detectorSnapshot: snapshot.detectorSnapshot,
    inputSnapshot: snapshot.inputSnapshot
  });
  await applyWorkspaceAutofix(handle.view, handle.binding);
  maybeInjectWorkspacePageRuntime(handle);
  void applyWorkspaceRuntimeThemeToHandle(handle);
}

async function runWorkspaceDelayedReload(handle: WorkspaceBrowserViewHandle, reason: string, snapshot: WorkspaceBrowserRecoverySnapshot) {
  const state = getWorkspaceBrowserRecoveryState(handle);
  if (isWorkspacePhoneDirectNavigationActive(handle)) {
    logWorkspaceBrowserRecovery('info', 'delayed-reload-skipped', handle, {
      reason,
      action: 'observe',
      level: 'L0',
      skippedReason: 'whatsapp_phone_direct_navigation_active',
      detectorSnapshot: snapshot.detectorSnapshot,
      inputSnapshot: snapshot.inputSnapshot
    });
    return;
  }
  if (state.inFlight) {
    logWorkspaceBrowserRecovery('info', 'delayed-reload-skipped', handle, {
      reason,
      action: 'delayed_reload',
      level: 'L2',
      skippedReason: 'recovery_in_flight',
      detectorSnapshot: snapshot.detectorSnapshot,
      inputSnapshot: snapshot.inputSnapshot
    });
    return;
  }

  if (hasWorkspaceBrowserBlockingInput(snapshot.inputSnapshot)) {
    state.lastBlockedByDraftAt = new Date().toISOString();
    logWorkspaceBrowserRecovery('warn', 'blocked-by-input', handle, {
      reason,
      action: 'observe',
      level: 'L0',
      blocked: true,
      blockedReason: buildWorkspaceBrowserRecoveryBlockedReason(snapshot.inputSnapshot),
      detectorSnapshot: snapshot.detectorSnapshot,
      inputSnapshot: snapshot.inputSnapshot
    });
    return;
  }

  if (state.lastAction === 'delayed_reload' && state.lastReason === reason) {
    logWorkspaceBrowserRecovery('info', 'delayed-reload-skipped', handle, {
      reason,
      action: 'observe',
      level: 'L0',
      skippedReason: 'already_attempted_for_generation',
      detectorSnapshot: snapshot.detectorSnapshot,
      inputSnapshot: snapshot.inputSnapshot
    });
    return;
  }

  state.inFlight = true;
  state.lastAction = 'delayed_reload';
  state.lastReason = reason;
  state.lastDetectorSnapshot = snapshot.detectorSnapshot;
  clearWorkspaceBrowserRecoveryTimers(handle.binding.instanceId, 'probe');
  logWorkspaceBrowserRecovery('warn', 'delayed-reload-start', handle, {
    reason,
    action: 'delayed_reload',
    level: 'L2',
    cacheClearAllowed: false,
    detectorSnapshot: snapshot.detectorSnapshot,
    inputSnapshot: snapshot.inputSnapshot
  });

  try {
    await handle.view.webContents.loadURL(handle.binding.sourceUrl);
    await applyWorkspaceAutofix(handle.view, handle.binding);
    maybeInjectWorkspacePageRuntime(handle);
    void applyWorkspaceRuntimeThemeToHandle(handle);
    resetWorkspaceBrowserRecoveryStableCounts(state);
  } catch (error) {
    logWorkspaceBrowserRecovery('warn', 'delayed-reload-failed', handle, {
      reason,
      action: 'delayed_reload',
      level: 'L2',
      error: error instanceof Error ? error.message : String(error),
      detectorSnapshot: snapshot.detectorSnapshot,
      inputSnapshot: snapshot.inputSnapshot
    });
  } finally {
    state.inFlight = false;
  }
}

async function maybeResetWorkspaceSessionForTakeover(handle: WorkspaceBrowserViewHandle) {
  if (handle.binding.platform !== 'whatsapp') {
    return;
  }
  if (isWorkspacePhoneDirectNavigationActive(handle)) {
    return;
  }

  try {
    const snapshot = await readWorkspaceRecoverySnapshot(handle);
    if (!snapshot?.detectorSnapshot.hasTakeoverPrompt) {
      return;
    }

    const state = getWorkspaceBrowserRecoveryState(handle);
    state.takeoverStableCount += 1;
    state.lastDetectorSnapshot = snapshot.detectorSnapshot;
    if (hasWorkspaceBrowserBlockingInput(snapshot.inputSnapshot)) {
      state.lastBlockedByDraftAt = new Date().toISOString();
      logWorkspaceBrowserRecovery('warn', 'takeover-blocked-by-input', handle, {
        reason: 'takeover_prompt',
        action: 'observe',
        level: 'L0',
        blocked: true,
        blockedReason: buildWorkspaceBrowserRecoveryBlockedReason(snapshot.inputSnapshot),
        detectorSnapshot: snapshot.detectorSnapshot,
        inputSnapshot: snapshot.inputSnapshot
      });
      return;
    }

    await runWorkspaceRecoveryAutofix(handle, 'takeover_prompt', snapshot);
  } catch (error) {
    console.warn('[workspace-browser] takeover recovery failed', {
      instanceId: handle.binding.instanceId,
      platform: handle.binding.platform,
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

async function maybeRecoverWorkspacePlatformError(
  handle: WorkspaceBrowserViewHandle,
  reason = 'platform_probe'
) {
  if (handle.binding.platform !== 'whatsapp') {
    return;
  }
  if (isWorkspacePhoneDirectNavigationActive(handle)) {
    return;
  }

  try {
    const snapshot = await readWorkspaceRecoverySnapshot(handle);
    if (!snapshot) {
      return;
    }

    const state = getWorkspaceBrowserRecoveryState(handle);
    state.lastDetectorSnapshot = snapshot.detectorSnapshot;
    if (snapshot.detectorSnapshot.hasQr || snapshot.detectorSnapshot.hasNormalSignal) {
      resetWorkspaceBrowserRecoveryStableCounts(state);
      logWorkspaceBrowserRecovery('info', 'observe-normal', handle, {
        reason,
        action: 'observe',
        level: 'L0',
        detectorSnapshot: snapshot.detectorSnapshot,
        inputSnapshot: snapshot.inputSnapshot
      });
      return;
    }

    if (snapshot.detectorSnapshot.hasError) {
      state.platformErrorStableCount += 1;
      state.brokenLoginStableCount = 0;
      if (state.platformErrorStableCount < 2) {
        logWorkspaceBrowserRecovery('warn', 'observe-platform-error', handle, {
          reason,
          action: 'observe',
          level: 'L0',
          stableCount: state.platformErrorStableCount,
          detectorSnapshot: snapshot.detectorSnapshot,
          inputSnapshot: snapshot.inputSnapshot
        });
        return;
      }
      await runWorkspaceDelayedReload(handle, 'platform_error', snapshot);
      return;
    }

    if (snapshot.detectorSnapshot.hasBrokenLogin) {
      state.brokenLoginStableCount += 1;
      state.platformErrorStableCount = 0;
      if (state.brokenLoginStableCount < 2) {
        logWorkspaceBrowserRecovery('warn', 'observe-broken-login', handle, {
          reason,
          action: 'observe',
          level: 'L0',
          stableCount: state.brokenLoginStableCount,
          detectorSnapshot: snapshot.detectorSnapshot,
          inputSnapshot: snapshot.inputSnapshot
        });
        return;
      }
      await runWorkspaceDelayedReload(handle, 'broken_login', snapshot);
      return;
    }

    resetWorkspaceBrowserRecoveryStableCounts(state);
  } catch (error) {
    console.warn('[workspace-browser] platform error recovery failed', {
      instanceId: handle.binding.instanceId,
      platform: handle.binding.platform,
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

function scheduleWorkspacePlatformErrorRecoveryProbe(
  handle: WorkspaceBrowserViewHandle,
  delays = [300, 1200, 2800, 5200, 8600]
) {
  if (handle.binding.platform !== 'whatsapp') {
    return;
  }
  if (isWorkspacePhoneDirectNavigationActive(handle)) {
    return;
  }

  scheduleWorkspaceBrowserRecoveryTimers(handle, 'probe', delays, (currentHandle) => {
    void maybeRecoverWorkspacePlatformError(currentHandle, 'scheduled_probe');
  });
}

function scheduleWorkspaceTakeoverRecoveryProbe(handle: WorkspaceBrowserViewHandle, delays = [1200]) {
  if (handle.binding.platform !== 'whatsapp') {
    return;
  }
  if (isWorkspacePhoneDirectNavigationActive(handle)) {
    return;
  }

  scheduleWorkspaceBrowserRecoveryTimers(handle, 'takeover', delays, (currentHandle) => {
    void maybeResetWorkspaceSessionForTakeover(currentHandle);
  });
}

function enforceWorkspaceBrowserPoolLimit(targetInstanceId: string) {
  while (workspaceBrowserViewHandles.size >= getWorkspaceBrowserKeepaliveLimit()) {
    const evictionCandidate = Array.from(workspaceBrowserViewHandles.values())
      .filter((handle) => handle.binding.instanceId !== targetInstanceId)
      .sort((left, right) => left.lastActivatedAt - right.lastActivatedAt)[0];
    if (!evictionCandidate) {
      break;
    }
    destroyWorkspaceBrowserView(evictionCandidate, 'pool_limit_eviction', { targetInstanceId });
  }
}

function syncWorkspaceRuntimeController(handle: WorkspaceBrowserViewHandle) {
  if (!handle.binding.runtimeBinding) {
    if (handle.runtimeControllerKey) {
      runtimeInjectionControllers.delete(handle.runtimeControllerKey);
    }
    handle.runtimeController = undefined;
    handle.runtimeControllerKey = undefined;
    handle.runtimeSelectionSignature = null;
    resetWorkspaceRuntimeInjectedState(handle);
    resetWorkspaceBrowserRuntimeValidation(handle.binding.instanceId);
    return;
  }

  const nextKey = buildRuntimeControllerKey(handle.binding.runtimeBinding);
  const nextSignature = handle.binding.runtimeSelectionSignature ?? null;
  if (
    handle.runtimeController &&
    handle.runtimeControllerKey === nextKey &&
    handle.runtimeSelectionSignature === nextSignature
  ) {
    return;
  }

  if (handle.runtimeControllerKey) {
    runtimeInjectionControllers.delete(handle.runtimeControllerKey);
  }

  handle.runtimeController = createRuntimeInjectionController(handle.binding.runtimeBinding);
  handle.runtimeControllerKey = nextKey;
  handle.runtimeSelectionSignature = nextSignature;
  resetWorkspaceRuntimeInjectedState(handle);
  resetWorkspaceBrowserRuntimeValidation(handle.binding.instanceId);
  runtimeInjectionControllers.set(nextKey, handle.runtimeController);
}

function shouldSkipWorkspacePageRuntimeInjection(handle: WorkspaceBrowserViewHandle) {
  if (handle.view.webContents.isDestroyed()) {
    return true;
  }
  const actualUrl = handle.view.webContents.getURL();
  if (!actualUrl || actualUrl === 'about:blank' || actualUrl.startsWith('data:text/html,')) {
    return true;
  }
  return false;
}

function buildWorkspacePageRuntimeInjectionTargetKey(
  handle: WorkspaceBrowserViewHandle,
  actualUrl: string
) {
  return [
    actualUrl,
    handle.runtimeControllerKey ?? '',
    handle.binding.runtimeSelectionSignature ?? ''
  ].join('\n');
}

function resetWorkspaceRuntimeInjectedState(handle: WorkspaceBrowserViewHandle) {
  handle.runtimeInjectedUrl = null;
  handle.runtimeInjectedTargetKey = null;
}

function maybeInjectWorkspacePageRuntime(handle: WorkspaceBrowserViewHandle) {
  return maybeInjectWorkspacePageRuntimeWithOptions(handle, false);
}

function maybeInjectWorkspacePageRuntimeWithOptions(
  handle: WorkspaceBrowserViewHandle,
  force: boolean
) {
  if (!handle.runtimeController || shouldSkipWorkspacePageRuntimeInjection(handle)) {
    return;
  }

  const actualUrl = handle.view.webContents.getURL();
  const targetKey = buildWorkspacePageRuntimeInjectionTargetKey(handle, actualUrl);
  if (
    !force &&
    handle.runtimeInjectedUrl === actualUrl &&
    handle.runtimeInjectedTargetKey === targetKey
  ) {
    return;
  }

  if (handle.runtimeInjectionPromise) {
    if (handle.runtimeInjectionTargetKey !== targetKey) {
      handle.runtimeInjectionPendingForce = handle.runtimeInjectionPendingForce || force;
    }
    return handle.runtimeInjectionPromise;
  }

  const controller = handle.runtimeController;
  const injectionPromise = handle.view.webContents
    .executeJavaScript(controller.buildInjectionScript(), true)
    .then(() => {
      const currentUrl = handle.view.webContents.isDestroyed() ? null : handle.view.webContents.getURL();
      if (handle.runtimeController !== controller || currentUrl !== actualUrl) {
        return;
      }
      handle.runtimeInjectedUrl = actualUrl;
      handle.runtimeInjectedTargetKey = targetKey;
      mergeObservedPlatformRuntimeValidationState(handle, {
        status: 'scheduled',
        retryCount: workspaceBrowserRuntimeValidationRetryCounts.get(handle.binding.instanceId) ?? 0,
        lastScheduledAt: new Date().toISOString(),
        lastUrl: actualUrl,
        lastError: ''
      });
      scheduleWorkspacePageRuntimeValidation(handle);
      void applyWorkspaceRuntimeUiLocaleToHandle(handle);
      console.info('[workspace-runtime] injected', {
        instanceId: handle.binding.instanceId,
        platform: handle.binding.platform,
        url: actualUrl,
        viewId: handle.binding.runtimeBinding?.viewId,
        pluginId: isRuntimePlatform(handle.binding.platform)
          ? runtimePagePluginSelections.get(handle.binding.platform)?.plugin.pluginId
          : undefined
      });
    })
    .catch((error) => {
      mergeObservedPlatformRuntimeValidationState(handle, {
        status: 'injection_failed',
        retryCount: workspaceBrowserRuntimeValidationRetryCounts.get(handle.binding.instanceId) ?? 0,
        lastCheckedAt: new Date().toISOString(),
        lastError: error instanceof Error ? error.message : String(error),
        lastUrl: actualUrl
      });
      console.error('[workspace-runtime] injection failed', {
        instanceId: handle.binding.instanceId,
        platform: handle.binding.platform,
        url: actualUrl,
        error: error instanceof Error ? error.message : String(error)
      });
    })
    .finally(() => {
      if (handle.runtimeInjectionPromise !== injectionPromise) {
        return;
      }
      const shouldRunPendingInjection =
        Boolean(handle.runtimeInjectionPendingForce) ||
        (!shouldSkipWorkspacePageRuntimeInjection(handle) &&
          buildWorkspacePageRuntimeInjectionTargetKey(handle, handle.view.webContents.getURL()) !== targetKey);
      const pendingForce = Boolean(handle.runtimeInjectionPendingForce);
      handle.runtimeInjectionPromise = null;
      handle.runtimeInjectionTargetKey = null;
      handle.runtimeInjectionPendingForce = false;
      if (shouldRunPendingInjection) {
        queueMicrotask(() => {
          maybeInjectWorkspacePageRuntimeWithOptions(handle, pendingForce);
        });
      }
    });
  handle.runtimeInjectionPromise = injectionPromise;
  handle.runtimeInjectionTargetKey = targetKey;
  handle.runtimeInjectionPendingForce = false;
  return injectionPromise;
}


async function openWorkspaceWhatsAppDirectChatByPhone(args: {
  instanceId?: string | null;
  phone?: string | null;
}): Promise<{ status: 'ok' }> {
  const instanceId = `${args.instanceId ?? ''}`.trim();
  const phoneInput = `${args.phone ?? ''}`.trim();
  if (!instanceId) {
    throw new Error('whatsapp_instance_required');
  }
  const normalized = normalizeWhatsAppPhoneInput({ phoneInput });
  if (!normalized.ok) {
    throw new Error('whatsapp_phone_invalid');
  }
  const phone = normalized.phone;

  const handle = workspaceBrowserViewHandles.get(instanceId);
  if (!handle || handle.view.webContents.isDestroyed()) {
    throw new Error('whatsapp_workspace_unavailable');
  }
  if (handle.binding.platform !== 'whatsapp') {
    throw new Error('whatsapp_direct_chat_unsupported_platform');
  }

  const targetUrl = buildWhatsAppDirectChatUrl(phone);
  if (handle.navigationPromise && handle.navigationTargetUrl === targetUrl) {
    await handle.navigationPromise;
    return { status: 'ok' };
  }

  handle.navigationTargetUrl = targetUrl;
  console.info('[workspace-browser] whatsapp direct chat in-page open', {
    instanceId: handle.binding.instanceId,
    platform: handle.binding.platform
  });

  const navigationPromise = openWorkspaceWhatsAppDirectChat(handle, phone, targetUrl)
    .finally(() => {
      if (handle.navigationPromise === navigationPromise) {
        handle.navigationPromise = null;
        handle.navigationTargetUrl = null;
      }
    });
  handle.navigationPromise = navigationPromise;
  await navigationPromise;
  return { status: 'ok' };
}

async function openWorkspaceWhatsAppDirectChat(handle: WorkspaceBrowserViewHandle, phone: string, targetUrl: string) {
  const result = await openWorkspaceWhatsAppDirectChatInPage(handle, phone, targetUrl);
  if (result.opened) {
    return;
  }

  console.warn('[workspace-browser] whatsapp direct chat in-page open failed without main-frame navigation', {
    instanceId: handle.binding.instanceId,
    platform: handle.binding.platform,
    reason: result.reason ?? 'unknown',
    beforeHref: redactWorkspaceUrlForLog(result.beforeHref),
    afterHref: redactWorkspaceUrlForLog(result.afterHref)
  });
  throw new Error(`whatsapp_direct_chat_in_page_unavailable:${result.reason ?? 'unknown'}`);
}

async function openWorkspaceWhatsAppDirectChatInPage(handle: WorkspaceBrowserViewHandle, phone: string, targetUrl: string) {
  await applyWorkspaceAutofix(handle.view, handle.binding);
  maybeInjectWorkspacePageRuntime(handle);

  const result = await handle.view.webContents.executeJavaScript(
    `
(async () => {
  const phone = ${JSON.stringify(phone)};
  const targetUrl = ${JSON.stringify(targetUrl)};
  const beforeHref = location.href;
	  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
	  const normalizePhone = (value) => String(value || '').replace(/\\D+/g, '');
	  const normalizedPhone = normalizePhone(phone);

	  async function tryRuntimeOpen() {
    if (typeof window.__kt4OpenWhatsAppDirectChatByPhone !== 'function') {
      return { ok: false, reason: 'runtime_open_unavailable' };
    }
    try {
      return await window.__kt4OpenWhatsAppDirectChatByPhone({ phone: normalizedPhone, targetUrl });
    } catch (error) {
      return {
        ok: false,
        reason: error && error.message ? error.message : String(error || 'runtime_open_failed')
      };
    }
  }

  function findExistingConversationNode() {
    const chatId = normalizedPhone + '@c.us';
    const candidates = Array.from(document.querySelectorAll('[data-kt4-wa-chat-id],[data-kt4-chat-id]'));
    for (const candidate of candidates) {
      const dataset = candidate.dataset || {};
      const value = String(dataset.kt4WaChatId || dataset.kt4ChatId || '').trim();
      if (value === chatId || normalizePhone(value) === normalizedPhone) {
        return candidate.closest('[role="listitem"],[role="button"],a,button') || candidate;
      }
    }
    return null;
  }

  const runtimeResult = await tryRuntimeOpen();
  if (runtimeResult && runtimeResult.ok) {
    return {
      ok: true,
      method: runtimeResult.method || 'runtime',
      beforeHref,
      afterHref: location.href
    };
  }

  const existingConversationNode = findExistingConversationNode();
  if (existingConversationNode && typeof existingConversationNode.click === 'function') {
    existingConversationNode.click();
    await sleep(120);
    const opened = document.body && document.body.innerText && document.body.innerText.indexOf(normalizedPhone) >= 0;
    return {
      ok: opened,
      method: 'conversation_row_click',
      reason: opened ? undefined : 'conversation_row_click_no_visible_open',
      beforeHref,
      afterHref: location.href
    };
  }

  return {
    ok: false,
    method: 'runtime_only',
    reason: runtimeResult && runtimeResult.reason ? runtimeResult.reason : 'runtime_open_failed',
    beforeHref,
    afterHref: location.href
  };
})()
    `,
    true
  ) as
    | {
        ok?: boolean;
        method?: string;
        reason?: string;
        beforeHref?: string;
      afterHref?: string;
      }
    | null;

  if (!result?.ok) {
    console.warn('[workspace-browser] whatsapp direct chat in-page open unavailable', {
      instanceId: handle.binding.instanceId,
      platform: handle.binding.platform,
      reason: result?.reason ?? 'unknown',
      beforeHref: redactWorkspaceUrlForLog(result?.beforeHref),
      afterHref: redactWorkspaceUrlForLog(result?.afterHref)
    });
    return {
      opened: false,
      reason: result?.reason ?? 'unknown',
      beforeHref: result?.beforeHref,
      afterHref: result?.afterHref
    };
  }

  console.info('[workspace-browser] whatsapp direct chat in-page opened', {
    instanceId: handle.binding.instanceId,
    platform: handle.binding.platform,
    method: result.method ?? 'unknown',
    beforeHref: redactWorkspaceUrlForLog(result.beforeHref),
    afterHref: redactWorkspaceUrlForLog(result.afterHref)
  });
  return {
    opened: true,
    method: result.method ?? 'unknown',
    beforeHref: result.beforeHref,
    afterHref: result.afterHref
  };
}

function navigateWorkspaceBrowserView(handle: WorkspaceBrowserViewHandle, binding: WorkspaceBrowserBinding) {
  const targetUrl = binding.sourceUrl;
  if (handle.navigationPromise && handle.navigationTargetUrl === targetUrl) {
    console.info('[workspace-browser] loadURL skipped', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      sourceUrl: targetUrl,
      reason: 'navigation_in_flight'
    });
    return;
  }

  handle.currentUrl = targetUrl;
  resetWorkspaceRuntimeInjectedState(handle);
  handle.navigationTargetUrl = targetUrl;
  resetWorkspaceBrowserRuntimeValidation(handle.binding.instanceId);
  scheduleWorkspaceBrowserLoadWatch(handle);
  const navigationPromise = handle.view.webContents
    .loadURL(targetUrl)
    .then(() => applyWorkspaceAutofix(handle.view, binding))
    .catch((error) => {
      console.error('[workspace-browser] loadURL failed', {
        instanceId: binding.instanceId,
        platform: binding.platform,
        sourceUrl: targetUrl,
        error: error instanceof Error ? error.message : String(error)
      });
    })
    .finally(() => {
      if (handle.navigationPromise === navigationPromise) {
        handle.navigationPromise = null;
        handle.navigationTargetUrl = null;
      }
    });
  handle.navigationPromise = navigationPromise;
}

async function createWorkspaceBrowserViewHandle(binding: WorkspaceBrowserBinding): Promise<WorkspaceBrowserViewHandle> {
  const existingHandle = workspaceBrowserViewHandles.get(binding.instanceId);
  if (canReuseWorkspaceBrowserViewHandle(existingHandle, binding)) {
    const reusableHandle = existingHandle as WorkspaceBrowserViewHandle;
    applyWorkspaceBrowserBindingToHandle(reusableHandle, binding);
    cleanupDuplicateWorkspaceBrowserViewHandles(
      reusableHandle,
      'duplicate_workspace_browser_handle_cleanup',
      { source: 'create_reuse_existing_handle' }
    );
    return reusableHandle;
  }

  if (existingHandle) {
    destroyWorkspaceBrowserView(existingHandle, 'platform_instance_update_requires_rebuild', {
      source: 'ensure_workspace_browser_view_binding_changed',
      nextPartitionKey: binding.partitionKey,
      nextUserAgent: binding.userAgent ?? null,
      nextProxyBindingSignature: binding.proxyBindingSignature ?? null,
      nextHasRuntimeBinding: Boolean(binding.runtimeBinding)
    });
  }

  enforceWorkspaceBrowserPoolLimit(binding.instanceId);
  await applyWorkspaceSessionProxy(binding).catch((error) => {
    void markWorkspaceProxyApplyResult(binding, error instanceof Error ? error : new Error(String(error)));
    console.warn('[workspace-browser] failed to apply session proxy', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      proxyBindingSignature: binding.proxyBindingSignature ?? null,
      error: error instanceof Error ? error.message : String(error)
    });
  });

  const initialRuntimeController = binding.runtimeBinding
    ? createRuntimeInjectionController(binding.runtimeBinding)
    : undefined;

  const view = new BrowserView({
    webPreferences: {
      preload: binding.runtimeBinding ? resolvePreloadEntry() : undefined,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false,
      partition: binding.partitionKey,
      additionalArguments: initialRuntimeController?.additionalArguments
    }
  });

  applyManagedBrowserUserAgentToWebContents(view.webContents, binding.userAgent);
  ensureWorkspaceManagedBrowserRequestHeaderHook(view.webContents.session, binding);
  applyZoomFactorToWebContents(view.webContents, getCurrentWorkspaceZoomFactor());
  registerWorkspaceZoomShortcutHandler(view.webContents);

  const handle: WorkspaceBrowserViewHandle = {
    binding,
    view,
    generation: createWorkspaceBrowserGeneration(),
    currentUrl: binding.sourceUrl,
    attached: false,
    lastActivatedAt: Date.now(),
    runtimeController: initialRuntimeController,
    runtimeControllerKey: binding.runtimeBinding
      ? buildRuntimeControllerKey(binding.runtimeBinding)
      : undefined,
    runtimeSelectionSignature: binding.runtimeSelectionSignature ?? null,
    runtimeInjectedUrl: null,
    runtimeInjectedTargetKey: null,
    runtimeInjectionPromise: null,
    runtimeInjectionTargetKey: null,
    runtimeInjectionPendingForce: false,
    navigationTargetUrl: null,
    navigationPromise: null,
    runtimeThemeApplyPromise: null,
    runtimeThemeApplyTarget: null,
    runtimeThemePendingTarget: null
  };
  if (handle.runtimeController && handle.runtimeControllerKey) {
    runtimeInjectionControllers.set(handle.runtimeControllerKey, handle.runtimeController);
  }

  view.setBackgroundColor('#ffffff');
  view.setAutoResize({
    width: true,
    height: true
  });
  view.webContents.setWindowOpenHandler(({ url }) => {
    if (!isWorkspaceMainFrameNavigationAllowed(url, binding)) {
      handleWorkspaceExternalNavigation(url, binding, 'window-open');
      return { action: 'deny' };
    }
    void view.webContents.loadURL(url).catch((error) => {
      console.warn('[workspace-browser] same-origin popup navigation failed', {
        instanceId: binding.instanceId,
        platform: binding.platform,
        url,
        error: error instanceof Error ? error.message : String(error)
      });
    });
    return { action: 'deny' };
  });
  view.webContents.on('login', (event, _details, authInfo, callback) => {
    if (!authInfo?.isProxy || !binding.proxyConfig?.username) {
      return;
    }
    event.preventDefault();
    callback(binding.proxyConfig.username ?? '', binding.proxyConfig.password ?? '');
  });
  view.webContents.on('will-navigate', (event, url) => {
    if (isWorkspaceMainFrameNavigationAllowed(url, binding)) {
      return;
    }
    event.preventDefault();
    handleWorkspaceExternalNavigation(url, binding, 'will-navigate');
  });
  view.webContents.on('will-redirect', (event, url, _isInPlace, isMainFrame) => {
    if (!isMainFrame || isWorkspaceMainFrameNavigationAllowed(url, binding)) {
      return;
    }
    event.preventDefault();
    handleWorkspaceExternalNavigation(url, binding, 'will-redirect');
  });
  view.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame) {
      return;
    }
    clearWorkspaceBrowserNavigationInFlight(handle, 'did_fail_load');
    clearWorkspaceBrowserLoadWatch(binding.instanceId);
    console.error('[workspace-browser] did-fail-load', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      errorCode,
      errorDescription,
      validatedURL: redactWorkspaceUrlForLog(validatedURL),
      userAgent: binding.userAgent
    });
    if (errorCode !== -3) {
      const actualUrl = view.webContents.isDestroyed() ? null : view.webContents.getURL();
      const shouldHardRecover =
        !actualUrl ||
        actualUrl === 'about:blank' ||
        actualUrl === 'data:text/html,chromewebdata/' ||
        actualUrl.startsWith('data:text/html,');
      if (shouldHardRecover) {
        scheduleWorkspaceBrowserHardResync(binding.instanceId, [160, 620, 1400], 'hard_load_failure', {
          errorCode,
          errorDescription,
          validatedURL: redactWorkspaceUrlForLog(validatedURL),
          actualUrl: redactWorkspaceUrlForLog(actualUrl),
          userAgent: binding.userAgent ?? null
        });
        return;
      }
      void maybeRecoverWorkspacePlatformError(handle, 'did_fail_load');
      scheduleWorkspacePlatformErrorRecoveryProbe(handle, [1200, 2800]);
    }
  });
  view.webContents.on('did-start-loading', () => {
    scheduleWorkspaceBrowserLoadWatch(handle);
  });
  view.webContents.on('did-finish-load', () => {
    clearWorkspaceBrowserNavigationInFlight(handle, 'did_finish_load');
    clearWorkspaceBrowserLoadWatch(binding.instanceId);
    if (binding.runtimeBinding) {
      clearRuntimeTemporaryTranslationChannelPreferences({
        userId: authRuntime.snapshot().userId,
        platform: binding.runtimeBinding.platform,
        accountId: binding.runtimeBinding.accountId
      });
    }
    view.webContents.focus();
    void applyWorkspaceRuntimeThemeToHandle(handle);
    console.info('[workspace-browser] did-finish-load', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      url: redactWorkspaceUrlForLog(view.webContents.getURL()),
      userAgent: binding.userAgent
    });
    scheduleWorkspaceBrowserViewResyncForInstance(binding.instanceId, [0, 160, 520]);
    maybeInjectWorkspacePageRuntime(handle);
    scheduleWorkspaceTelegramIdentityProbe(handle);
    scheduleWorkspaceTelegramConversationProbe(handle);
    void maybeRecoverWorkspacePlatformError(handle);
    scheduleWorkspacePlatformErrorRecoveryProbe(handle);
    scheduleWorkspaceTakeoverRecoveryProbe(handle);
  });
  view.webContents.on('dom-ready', () => {
    void applyWorkspaceAutofix(view, binding);
    void applyWorkspaceRuntimeThemeToHandle(handle);
    maybeInjectWorkspacePageRuntime(handle);
  });
  view.webContents.on('did-stop-loading', () => {
    clearWorkspaceBrowserNavigationInFlight(handle, 'did_stop_loading');
    clearWorkspaceBrowserLoadWatch(binding.instanceId);
    view.webContents.focus();
    void applyWorkspaceAutofix(view, binding);
    void applyWorkspaceRuntimeThemeToHandle(handle);
    scheduleWorkspaceBrowserViewResyncForInstance(binding.instanceId, [0, 180, 620]);
    maybeInjectWorkspacePageRuntime(handle);
    scheduleWorkspaceTelegramIdentityProbe(handle);
    scheduleWorkspaceTelegramConversationProbe(handle);
    void maybeRecoverWorkspacePlatformError(handle);
    scheduleWorkspacePlatformErrorRecoveryProbe(handle);
    scheduleWorkspaceTakeoverRecoveryProbe(handle);
  });
  view.webContents.on('render-process-gone', (_event, details) => {
    clearWorkspaceBrowserNavigationInFlight(handle, 'render_process_gone');
    clearWorkspaceBrowserLoadWatch(binding.instanceId);
    console.error('[workspace-browser] render-process-gone', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      reason: details.reason,
      exitCode: details.exitCode
    });
    scheduleWorkspaceBrowserHardResync(binding.instanceId, [160, 620, 1400], 'webcontents_crashed', {
      crashReason: details.reason,
      exitCode: details.exitCode
    });
  });
  view.webContents.on('unresponsive', () => {
    clearWorkspaceBrowserLoadWatch(binding.instanceId);
    const actualUrl = view.webContents.isDestroyed() ? null : view.webContents.getURL();
    console.warn('[workspace-browser] unresponsive', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      url: redactWorkspaceUrlForLog(actualUrl)
    });
    scheduleWorkspaceBrowserHardResync(binding.instanceId, [0, 620, 1400], 'webcontents_unresponsive', {
      actualUrl: redactWorkspaceUrlForLog(actualUrl),
      recoveryLevel: 'L3',
      recoveryAction: 'hard_rebuild'
    });
  });
  view.webContents.on('responsive', () => {
    console.info('[workspace-browser] responsive', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      url: redactWorkspaceUrlForLog(view.webContents.isDestroyed() ? null : view.webContents.getURL())
    });
  });
  view.webContents.on('console-message', (_event, level, message) => {
    if (!message.includes('[kt4-workspace-autofix]')) {
      return;
    }
    console.info('[workspace-browser] console', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      level,
      message
    });
  });

  workspaceBrowserViewHandles.set(binding.instanceId, handle);
  workspaceBrowserViewAllHandles.add(handle);
  logWorkspaceBrowserLifecycle('info', 'create', handle, 'create_workspace_browser_view', {
    sourceUrl: binding.sourceUrl,
    partitionKey: binding.partitionKey,
    proxyBindingSignature: binding.proxyBindingSignature ?? null,
    userAgent: binding.userAgent ?? null,
    hasRuntimeBinding: Boolean(binding.runtimeBinding)
  });
  void applyWorkspaceRuntimeThemeToHandle(handle);
  cleanupDuplicateWorkspaceBrowserViewHandles(handle, 'duplicate_workspace_browser_handle_cleanup', {
    source: 'after_create_workspace_browser_view'
  });

  return handle;
}

async function ensureWorkspaceBrowserView(binding: WorkspaceBrowserBinding): Promise<WorkspaceBrowserViewHandle> {
  const existingHandle = workspaceBrowserViewHandles.get(binding.instanceId);
  if (canReuseWorkspaceBrowserViewHandle(existingHandle, binding)) {
    applyWorkspaceBrowserBindingToHandle(existingHandle as WorkspaceBrowserViewHandle, binding);
    cleanupDuplicateWorkspaceBrowserViewHandles(
      existingHandle as WorkspaceBrowserViewHandle,
      'duplicate_workspace_browser_handle_cleanup',
      { source: 'ensure_reuse_existing_handle' }
    );
    return existingHandle as WorkspaceBrowserViewHandle;
  }

  const ensureKey = buildWorkspaceBrowserEnsureKey(binding);
  const inFlight = workspaceBrowserViewEnsureInFlight.get(ensureKey);
  if (inFlight) {
    console.info('[workspace-browser] ensure in-flight reuse', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      partitionKey: binding.partitionKey
    });
    const inFlightHandle = await inFlight;
    const latestHandle = workspaceBrowserViewHandles.get(binding.instanceId) ?? inFlightHandle;
    if (canReuseWorkspaceBrowserViewHandle(latestHandle, binding)) {
      applyWorkspaceBrowserBindingToHandle(latestHandle, binding);
      cleanupDuplicateWorkspaceBrowserViewHandles(latestHandle, 'duplicate_workspace_browser_handle_cleanup', {
        source: 'ensure_reuse_in_flight_handle'
      });
      return latestHandle;
    }
    return ensureWorkspaceBrowserView(binding);
  }

  const createPromise = createWorkspaceBrowserViewHandle(binding);
  workspaceBrowserViewEnsureInFlight.set(ensureKey, createPromise);
  try {
    return await createPromise;
  } finally {
    if (workspaceBrowserViewEnsureInFlight.get(ensureKey) === createPromise) {
      workspaceBrowserViewEnsureInFlight.delete(ensureKey);
    }
  }
}

async function syncWorkspaceBrowserView(args: {
  requestId: number;
  userId: string;
  visible: boolean;
  platform?: string | null;
  instanceId?: string | null;
  bounds?: WorkspaceBrowserBounds | null;
}) {
  if (!primaryWindow || primaryWindow.isDestroyed()) {
    return;
  }

  const { bounds } = args;
  if (!args.visible || !args.instanceId) {
    const invalidStateReason = !args.visible ? 'not_visible' : 'missing_instance';
    detachAllWorkspaceBrowserViews(null, 'visible_false_or_invalid_bounds', {
      requestId: args.requestId,
      visible: args.visible,
      instanceId: args.instanceId ?? null,
      bounds: bounds ?? null,
      invalidStateReason
    });
    return;
  }

  if (!bounds || bounds.width < 16 || bounds.height < 16) {
    console.warn('[workspace-browser] visible request skipped for invalid bounds', {
      requestId: args.requestId,
      platform: args.platform,
      instanceId: args.instanceId,
      bounds: bounds ?? null,
      poolSize: workspaceBrowserViewHandles.size,
      keepaliveLimit: getWorkspaceBrowserKeepaliveLimit(),
      activeWorkspaceBrowserInstanceId,
      availableMemoryMb: resolveWorkspaceBrowserAvailableMemoryMb()
    });
    return;
  }

  const instance = localPersistenceRuntime.resolvePlatformInstance({
    userId: args.userId,
    instanceId: args.instanceId
  });
  if (!instance || instance.archivedAt) {
    await disposeWorkspaceBrowserViews('platform_instance_missing_or_archived', {
      requestId: args.requestId,
      instanceId: args.instanceId,
      instanceFound: Boolean(instance),
      archivedAt: instance?.archivedAt ?? null
    });
    return;
  }

  const binding = createWorkspaceBrowserBinding({
    userId: args.userId,
    instance
  });
  const nextHandle = await ensureWorkspaceBrowserView(binding);

  if (args.requestId !== latestWorkspaceBrowserStateRequestId) {
    return;
  }

  detachAllWorkspaceBrowserViews(nextHandle.binding.instanceId, 'switch_active_workspace_browser', {
    requestId: args.requestId,
    targetInstanceId: nextHandle.binding.instanceId,
    bounds
  });

  const wasActive = activeWorkspaceBrowserInstanceId === nextHandle.binding.instanceId;
  const actuallyAttached = isWorkspaceBrowserViewActuallyAttached(nextHandle);
  if (!nextHandle.attached || !actuallyAttached) {
    try {
      if (!actuallyAttached) {
        primaryWindow.addBrowserView(nextHandle.view);
      }
      nextHandle.attached = true;
    } catch (error) {
      nextHandle.attached = isWorkspaceBrowserViewActuallyAttached(nextHandle);
      console.warn('[workspace-browser] addBrowserView failed', {
        instanceId: nextHandle.binding.instanceId,
        platform: nextHandle.binding.platform,
        error: error instanceof Error ? error.message : String(error)
      });
    }
  }
  if (!isWorkspaceBrowserViewActuallyAttached(nextHandle)) {
    scheduleWorkspaceBrowserViewResyncForInstance(nextHandle.binding.instanceId, [120, 520, 1200]);
    return;
  }

  const currentBounds = nextHandle.view.getBounds();
  const boundsChanged = !areWorkspaceBrowserBoundsEqual(currentBounds, bounds);
  const shouldRaiseView = !wasActive || !actuallyAttached;
  const shouldFocusView = !wasActive || !nextHandle.view.webContents.isFocused();
  if (shouldRaiseView) {
    primaryWindow.setTopBrowserView(nextHandle.view);
  }
  applyZoomFactorToWebContents(nextHandle.view.webContents, getCurrentWorkspaceZoomFactor());
  if (boundsChanged) {
    nextHandle.view.setBounds(bounds);
  }
  if (shouldFocusView) {
    nextHandle.view.webContents.focus();
  }
  nextHandle.lastActivatedAt = Date.now();
  const actualUrl = nextHandle.view.webContents.getURL();
  const shouldNavigate = nextHandle.currentUrl !== binding.sourceUrl || !actualUrl || actualUrl === 'about:blank';
  if (shouldNavigate) {
    navigateWorkspaceBrowserView(nextHandle, binding);
  } else {
    maybeInjectWorkspacePageRuntime(nextHandle);
    if (!wasActive || boundsChanged) {
      void applyWorkspaceRuntimeThemeToHandle(nextHandle);
    }
  }
  const shouldRunActivationProbes = shouldNavigate || !wasActive || !actuallyAttached;
  if (shouldRunActivationProbes || boundsChanged) {
    logWorkspaceBrowserLifecycle('info', 'attach', nextHandle, 'activate_workspace_browser', {
      requestId: args.requestId,
      bounds,
      actualUrl,
      boundsChanged,
      wasActive,
      actuallyAttachedBeforeAttach: actuallyAttached
    });
  }
  if (shouldRunActivationProbes) {
    scheduleWorkspacePageRuntimeValidation(nextHandle, [160, 620, 1400, 2600]);
    scheduleWorkspaceTelegramIdentityProbe(nextHandle);
    scheduleWorkspaceTelegramConversationProbe(nextHandle);
  }
  activeWorkspaceBrowserInstanceId = nextHandle.binding.instanceId;
}

async function warmWorkspaceBrowserView(args: {
  userId: string;
  platform: string;
  instanceId: string;
}): Promise<WorkspaceBrowserWarmResult> {
  const instance = localPersistenceRuntime.resolvePlatformInstance({
    userId: args.userId,
    instanceId: args.instanceId
  });
  if (!instance || instance.archivedAt || instance.status === 'archived') {
    return {
      status: 'skipped',
      platform: args.platform,
      instanceId: args.instanceId,
      message: 'platform_instance_missing_or_archived',
      warmedAt: new Date().toISOString()
    };
  }
  if (instance.platform !== args.platform) {
    return {
      status: 'skipped',
      platform: instance.platform,
      instanceId: instance.instanceId,
      message: 'platform_instance_mismatch',
      warmedAt: new Date().toISOString()
    };
  }
  if (instance.status !== 'authenticated') {
    return {
      status: 'skipped',
      platform: instance.platform,
      instanceId: instance.instanceId,
      message: 'platform_instance_not_authenticated',
      warmedAt: new Date().toISOString()
    };
  }
  if (!isRuntimePlatform(instance.platform)) {
    return {
      status: 'skipped',
      platform: instance.platform,
      instanceId: instance.instanceId,
      message: 'unsupported_runtime_platform',
      warmedAt: new Date().toISOString()
    };
  }

  const binding = createWorkspaceBrowserBinding({
    userId: args.userId,
    instance
  });
  const handle = await ensureWorkspaceBrowserView(binding);
  const actualUrl = handle.view.webContents.isDestroyed() ? null : handle.view.webContents.getURL();
  const shouldNavigate =
    !actualUrl ||
    actualUrl === 'about:blank' ||
    handle.currentUrl !== binding.sourceUrl ||
    !isWorkspaceMainFrameNavigationAllowed(actualUrl, binding);

  if (shouldNavigate) {
    navigateWorkspaceBrowserView(handle, binding);
    if (handle.navigationPromise) {
      await handle.navigationPromise;
    }
  } else {
    await applyWorkspaceAutofix(handle.view, binding).catch((error) => {
      console.warn('[workspace-browser] warm autofix failed', {
        instanceId: binding.instanceId,
        platform: binding.platform,
        error: error instanceof Error ? error.message : String(error)
      });
    });
    maybeInjectWorkspacePageRuntime(handle);
    void applyWorkspaceRuntimeThemeToHandle(handle);
  }

  scheduleWorkspacePageRuntimeValidation(handle, [220, 720, 1600]);
  scheduleWorkspaceTelegramIdentityProbe(handle);
  scheduleWorkspaceTelegramConversationProbe(handle);
  scheduleWorkspacePlatformErrorRecoveryProbe(handle, [1200, 2800]);
  scheduleWorkspaceTakeoverRecoveryProbe(handle);
  logWorkspaceBrowserLifecycle('info', 'warm', handle, 'warm_workspace_browser', {
    actualUrl: redactWorkspaceUrlForLog(actualUrl),
    sourceUrl: binding.sourceUrl,
    attached: handle.attached,
    poolSize: workspaceBrowserViewHandles.size,
    keepaliveLimit: getWorkspaceBrowserKeepaliveLimit()
  });

  return {
    status: 'ready',
    platform: instance.platform,
    instanceId: instance.instanceId,
    url: handle.view.webContents.isDestroyed() ? null : handle.view.webContents.getURL(),
    warmedAt: new Date().toISOString()
  };
}

function findRuntimeInjectionController(target: { platform: string; viewId: string; accountId: string }) {
  return runtimeInjectionControllers.get(buildRuntimeControllerKey(target));
}

function resolveRuntimeInjectionController(target: {
  platform: string;
  viewId: string;
  accountId: string;
}) {
  const existing = findRuntimeInjectionController(target);
  if (existing) {
    return existing;
  }

  if (!isRuntimePlatform(target.platform)) {
    return undefined;
  }

  const authSnapshot = authRuntime.snapshot();
  if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
    return undefined;
  }

  const instance = localPersistenceRuntime.resolvePlatformInstance({
    userId: authSnapshot.userId,
    instanceId: target.accountId
  });
  if (!instance || instance.archivedAt || instance.platform !== target.platform) {
    return undefined;
  }

  let binding: RuntimeWindowBinding | null = null;
  if (target.viewId === `${instance.platform}-workspace-${instance.instanceId}`) {
    binding = createWorkspaceRuntimeBinding(instance);
  } else if (target.viewId === `${instance.platform}-runtime-${instance.instanceId}`) {
    binding = createRuntimeWindowBinding(instance);
  }

  if (!binding) {
    return undefined;
  }

  const controller = createRuntimeInjectionController(binding);
  runtimeInjectionControllers.set(buildRuntimeControllerKey(binding), controller);
  console.warn('[runtime-bridge] controller rehydrated', {
    platform: target.platform,
    viewId: target.viewId,
    accountId: target.accountId
  });
  return controller;
}

function resolveRuntimeWorkspaceBrowserViewHandle(target: {
  platform: string;
  viewId: string;
  accountId: string;
}) {
  if (!isRuntimePlatform(target.platform)) {
    return undefined;
  }

  const authSnapshot = authRuntime.snapshot();
  if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
    return undefined;
  }

  const instance = localPersistenceRuntime.resolvePlatformInstance({
    userId: authSnapshot.userId,
    instanceId: target.accountId
  });
  if (!instance || instance.archivedAt || instance.platform !== target.platform) {
    return undefined;
  }

  const expectedViewId = `${instance.platform}-workspace-${instance.instanceId}`;
  if (target.viewId !== expectedViewId) {
    return undefined;
  }

  const handle = workspaceBrowserViewHandles.get(instance.instanceId);
  if (!handle || handle.binding.platform !== instance.platform) {
    return undefined;
  }

  return handle;
}

ipcMain.handle(
  'kt4-desktop:runtime-open-external-link-popup',
  async (_event, request: RuntimeExternalLinkOpenRequestV1): Promise<RuntimeExternalLinkOpenResultV1> => {
    const handle = resolveRuntimeWorkspaceBrowserViewHandle(request);
    if (!handle) {
      console.warn('[runtime-bridge] stale external link popup request ignored', {
        platform: request.platform,
        viewId: request.viewId,
        accountId: request.accountId,
        source: request.source
      });
      return {
        ok: false,
        error: 'runtime_workspace_not_found'
      };
    }

    const normalizedUrl = normalizeWorkspaceWebLink(request.url);
    if (!normalizedUrl) {
      console.warn('[runtime-bridge] blocked invalid external link popup request', {
        platform: request.platform,
        viewId: request.viewId,
        accountId: request.accountId,
        source: request.source,
        url: request.url
      });
      return {
        ok: false,
        error: 'invalid_url'
      };
    }

    openWorkspaceExternalLinkPopup(normalizedUrl, handle.binding, null, {
      detached: true,
      source: request.source ?? 'message-link'
    });
    return {
      ok: true,
      url: normalizedUrl
    };
  }
);

type RuntimeQuickPhraseMediaReplyType = 'image' | 'voice' | 'video';

interface RuntimeQuickPhraseMediaSendRequest extends RuntimeBridgeTargetMetaV1 {
  occurredAt: string;
  conversationKey?: string;
  conversationTitle?: string;
  replyType: RuntimeQuickPhraseMediaReplyType;
  assetId: string;
  fileName?: string;
  mimeType?: string;
}

interface RuntimeQuickPhraseMediaSendResult {
  ok: boolean;
  method:
    | 'host_media_file_input'
    | 'host_media_button'
    | 'host_quick_phrase_media_send'
    | 'whatsapp_internal_voice'
    | 'telegram_internal_voice';
  error?: string;
  diagnostics?: unknown;
}

interface DownloadedQuickPhraseMediaFile {
  filePath: string;
  fileName: string;
  mimeType: string;
  replyType: RuntimeQuickPhraseMediaReplyType;
  expectedConversationKey?: string;
  expectedConversationTitle?: string;
}

function normalizeQuickPhraseMediaReplyType(value: unknown): RuntimeQuickPhraseMediaReplyType {
  return value === 'voice' ? 'voice' : value === 'video' ? 'video' : 'image';
}

function resolveQuickPhraseMediaExtension(
  replyType: RuntimeQuickPhraseMediaReplyType,
  mimeType?: string | null
) {
  const normalizedMimeType = `${mimeType ?? ''}`.toLowerCase();
  if (normalizedMimeType.includes('jpeg')) {
    return '.jpg';
  }
  if (normalizedMimeType.includes('png')) {
    return '.png';
  }
  if (normalizedMimeType.includes('webp')) {
    return '.webp';
  }
  if (normalizedMimeType.includes('ogg')) {
    return '.ogg';
  }
  if (normalizedMimeType.includes('opus')) {
    return '.opus';
  }
  if (normalizedMimeType.includes('mpeg') || normalizedMimeType.includes('mp3')) {
    return '.mp3';
  }
  if (normalizedMimeType.includes('m4a') || normalizedMimeType.includes('audio/mp4')) {
    return '.m4a';
  }
  if (normalizedMimeType.includes('aac')) {
    return '.aac';
  }
  if (normalizedMimeType.includes('wav')) {
    return '.wav';
  }
  if (normalizedMimeType.includes('amr')) {
    return '.amr';
  }
  if (normalizedMimeType.includes('mp4')) {
    return '.mp4';
  }
  if (normalizedMimeType.includes('3gp')) {
    return '.3gp';
  }
  if (normalizedMimeType.includes('quicktime')) {
    return '.mov';
  }
  if (normalizedMimeType.includes('x-m4v') || normalizedMimeType.includes('m4v')) {
    return '.m4v';
  }
  return replyType === 'voice' ? '.ogg' : replyType === 'video' ? '.mp4' : '.png';
}

function isQuickPhraseVoiceBubbleMedia(media: DownloadedQuickPhraseMediaFile) {
  const normalizedMimeType = `${media.mimeType ?? ''}`.trim().toLowerCase();
  const extension = path.extname(`${media.fileName ?? ''}`).toLowerCase();
  return media.replyType === 'voice' && (
    extension === '.ogg' ||
    extension === '.opus' ||
    normalizedMimeType.includes('ogg') ||
    normalizedMimeType.includes('opus')
  );
}

function sanitizeQuickPhraseMediaFileName(
  rawFileName: unknown,
  replyType: RuntimeQuickPhraseMediaReplyType,
  mimeType?: string | null
) {
  const fallback =
    replyType === 'voice'
      ? 'quick-phrase-voice'
      : replyType === 'video'
        ? 'quick-phrase-video'
        : 'quick-phrase-image';
  const basename = path.basename(`${rawFileName ?? ''}`.trim() || fallback);
  const sanitized = basename
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120) || fallback;
  if (path.extname(sanitized)) {
    return sanitized;
  }
  return `${sanitized}${resolveQuickPhraseMediaExtension(replyType, mimeType)}`;
}

function scheduleQuickPhraseMediaTempCleanup(filePath: string) {
  const timer = setTimeout(() => {
    void unlink(filePath).catch(() => undefined);
  }, 120_000);
  if (typeof timer === 'object' && typeof timer.unref === 'function') {
    timer.unref();
  }
}

async function downloadQuickPhraseMediaToTempFile(
  request: RuntimeQuickPhraseMediaSendRequest
): Promise<DownloadedQuickPhraseMediaFile> {
  const replyType = normalizeQuickPhraseMediaReplyType(request.replyType);
  const assetId = `${request.assetId ?? ''}`.trim();
  if (!assetId) {
    throw new Error('quick_phrase_media_asset_id_required');
  }

  const preview = await quickPhraseRuntime.getMediaPreview({ assetId, ttlSeconds: 600 });
  const response = await fetch(preview.url);
  if (!response.ok) {
    throw new Error(`quick_phrase_media_download_failed:${response.status}`);
  }
  const responseMimeType = response.headers.get('content-type') || '';
  const mimeType =
    `${request.mimeType ?? ''}`.trim() ||
    responseMimeType ||
    (replyType === 'voice' ? 'audio/ogg' : replyType === 'video' ? 'video/mp4' : 'image/png');
  const content = Buffer.from(await response.arrayBuffer());
  if (content.length <= 0) {
    throw new Error('quick_phrase_media_download_empty');
  }

  const fileName = sanitizeQuickPhraseMediaFileName(request.fileName, replyType, mimeType);
  const tempDirectory = path.join(app.getPath('temp'), 'bjch-quick-phrase-media');
  await mkdir(tempDirectory, { recursive: true });
  const uniquePrefix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const filePath = path.join(tempDirectory, `${uniquePrefix}-${fileName}`);
  await writeFile(filePath, content);
  scheduleQuickPhraseMediaTempCleanup(filePath);

  return {
    filePath,
    fileName,
    mimeType,
    replyType
  };
}

async function setWhatsAppVisualMediaFileByChooser(
  contents: WebContents,
  filePath: string
): Promise<{ ok: true; backendNodeId: number; mode?: string } | { ok: false; error: string; diagnostics?: unknown }> {
  const debuggerApi = contents.debugger;
  let interceptEnabled = false;
  type VisualMediaTarget = {
    ok?: boolean;
    action?: 'click_attach' | 'click_visual_media';
    rect?: unknown;
    error?: string;
    diagnostics?: unknown;
    target?: unknown;
    inputsBeforeChooser?: unknown;
  };
  const locateVisualMediaTargetScript = `(() => {
    const isVisibleElement = (element, options = {}) => {
      if (!(element instanceof HTMLElement) || element.hidden) {
        return false;
      }
      const rect = element.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      const opacity = Number.parseFloat(style.opacity || '1');
      return rect.width > 0 &&
        rect.height > 0 &&
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        (options.allowTransparent === true || (Number.isFinite(opacity) && opacity > 0.1));
    };
    const source = (element) => [
      element.getAttribute('aria-label') || '',
      element.getAttribute('title') || '',
      element.getAttribute('data-testid') || '',
      element.getAttribute('data-icon') || '',
      element.getAttribute('id') || '',
      element.getAttribute('role') || '',
      element.getAttribute('class') || '',
      String(element.textContent || '').replace(/\\s+/g, ' ').trim()
    ].join(' ').toLowerCase();
    const rectValues = (element) => {
      const rect = element.getBoundingClientRect();
      return [Math.round(rect.x), Math.round(rect.y), Math.round(rect.width), Math.round(rect.height)];
    };
    const normalizeButton = (node) => {
      if (!(node instanceof HTMLElement)) {
        return null;
      }
      if (node.matches('button, [role="button"], [role="menuitem"], [tabindex]')) {
        return node;
      }
      const closest = node.closest('button, [role="button"], [role="menuitem"], [tabindex]');
      return closest instanceof HTMLElement ? closest : null;
    };
    const summarize = (element) => ({
      tag: element.tagName,
      role: element.getAttribute('role') || '',
      ariaLabel: element.getAttribute('aria-label') || '',
      dataIcon: element.getAttribute('data-icon') || '',
      text: String(element.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 160),
      source: source(element).slice(0, 260),
      rect: rectValues(element)
    });
    const listInputs = () => Array.from(document.querySelectorAll('input[type="file"]'))
      .map((input, index) => {
        const values = [];
        let node = input;
        for (let depth = 0; node instanceof HTMLElement && depth < 8; depth += 1) {
          values.push(source(node).slice(0, 160));
          node = node.parentElement;
        }
        return {
          index,
          accept: input instanceof HTMLInputElement ? input.accept : '',
          multiple: input instanceof HTMLInputElement ? input.multiple : false,
          parentSource: values
        };
      });
    const visualMediaScore = (button) => {
      const rect = button.getBoundingClientRect();
      const text = source(button);
      const role = button.getAttribute('role') || '';
      const hasVisualLabel = /(照片和视频|photo\\s*(and|&)\\s*video|photos\\s*(and|&)\\s*videos|photo.*video|image.*video|ic-filter-filled)/i.test(text);
      if (!hasVisualLabel) {
        return -100;
      }
      let score = 0;
      if (/(照片和视频|photo\\s*(and|&)\\s*video|photos\\s*(and|&)\\s*videos|photo.*video|image.*video)/i.test(text)) {
        score += 100;
      }
      if (/视频通话|video\\s*call|videocam|ic-videocam/i.test(text)) {
        score -= 300;
      }
      if (/文档|document|文件/i.test(text)) {
        score -= 300;
      }
      if (role === 'menuitem') {
        score += 80;
      }
      if (rect.width > 0 && rect.width <= 260 && rect.height > 0 && rect.height <= 90) {
        score += 60;
      } else {
        score -= 240;
      }
      if (/ic-filter-filled|照片和视频|photo.*video|photos.*videos/i.test(text)) {
        score += 30;
      }
      if (/app-wrapper|conversation-panel|chat-list|kt4-|duplicate-fan/i.test(text)) {
        score -= 300;
      }
      return score;
    };
    const findVisualMediaItem = () => Array.from(document.querySelectorAll('button, [role="menuitem"], [role="button"], [tabindex]'))
      .map(normalizeButton)
      .filter((button, index, list) => button && list.indexOf(button) === index)
      .filter((button) => button instanceof HTMLElement && isVisibleElement(button, { allowTransparent: true }))
      .map((button) => ({ button, score: visualMediaScore(button) }))
      .filter((entry) => entry.score > 0)
      .sort((left, right) => right.score - left.score)[0]?.button || null;
    const attachScore = (button) => {
      const rect = button.getBoundingClientRect();
      const text = source(button);
      const hasAttachLabel = /(^|\s)(附加|attach)(\s|$)/i.test(text);
      const hasAttachIcon = /plus-rounded|clip|paperclip/i.test(text);
      if (!hasAttachLabel && !hasAttachIcon) {
        return -100;
      }
      let score = 0;
      if (/附加|attach/i.test(text)) {
        score += 120;
      }
      if (/plus-rounded|clip|paperclip/i.test(text)) {
        score += 40;
      }
      if (rect.width <= 84 && rect.height <= 84) {
        score += 30;
      } else {
        score -= 160;
      }
      if (rect.y > window.innerHeight * 0.65) {
        score += 30;
      }
      if (/person-add|添加联系人|add contact|新列表|new list|new-chat|新聊天|chat-list|app-wrapper|conversation-panel-messages|kt4-|duplicate-fan/i.test(text)) {
        score -= 220;
      }
      return score;
    };
    const findAttachButton = () => Array.from(document.querySelectorAll('button, [role="button"], [tabindex]'))
      .map(normalizeButton)
      .filter((button, index, list) => button && list.indexOf(button) === index)
      .filter((button) => button instanceof HTMLElement && isVisibleElement(button))
      .map((button) => ({ button, score: attachScore(button) }))
      .filter((entry) => entry.score > 0)
      .sort((left, right) => right.score - left.score)[0]?.button || null;
    const visualItem = findVisualMediaItem();
    if (visualItem instanceof HTMLElement) {
      return {
        ok: true,
        action: 'click_visual_media',
        rect: rectValues(visualItem),
        target: summarize(visualItem),
        inputsBeforeChooser: listInputs()
      };
    }
    const attachButton = findAttachButton();
    if (attachButton instanceof HTMLElement) {
      return {
        ok: true,
        action: 'click_attach',
        rect: rectValues(attachButton),
        target: summarize(attachButton),
        inputsBeforeChooser: listInputs()
      };
    }
    return {
      ok: false,
      error: 'whatsapp_attach_button_not_found',
      diagnostics: { inputs: listInputs() }
    };
  })()`;
  const collectVisualMediaDiagnosticsScript = `(() => {
    const isVisibleElement = (element) => {
      if (!(element instanceof HTMLElement) || element.hidden) return false;
      const rect = element.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
    };
    const source = (element) => [
      element.getAttribute('aria-label') || '',
      element.getAttribute('title') || '',
      element.getAttribute('data-testid') || '',
      element.getAttribute('data-icon') || '',
      element.getAttribute('role') || '',
      element.getAttribute('class') || '',
      String(element.textContent || '').replace(/\\s+/g, ' ').trim()
    ].join(' ').toLowerCase();
    const rectValues = (element) => {
      const rect = element.getBoundingClientRect();
      return [Math.round(rect.x), Math.round(rect.y), Math.round(rect.width), Math.round(rect.height)];
    };
    return {
      menuCandidates: Array.from(document.querySelectorAll('button, [role="menuitem"], [role="button"], [tabindex]'))
        .filter((node) => node instanceof HTMLElement && isVisibleElement(node))
        .map((node) => ({ source: source(node).slice(0, 260), rect: rectValues(node) }))
        .filter((item) => /(文档|照片|图片|视频|photo|image|video|document|media)/i.test(item.source))
        .slice(0, 30)
    };
  })()`;
  const installHiddenVisualMediaMenuStyleScript = `(() => {
    const styleId = 'kt4-whatsapp-visual-media-menu-hidden';
    let style = document.getElementById(styleId);
    if (!(style instanceof HTMLStyleElement)) {
      style = document.createElement('style');
      style.id = styleId;
      document.documentElement.appendChild(style);
    }
    style.textContent = [
      '[role="menu"] {',
      '  opacity: 0 !important;',
      '  pointer-events: none !important;',
      '  transition: none !important;',
      '}'
    ].join('\\n');
    return true;
  })()`;
  const removeHiddenVisualMediaMenuStyleScript = `(() => {
    document.getElementById('kt4-whatsapp-visual-media-menu-hidden')?.remove();
    return true;
  })()`;
  const invokeVisualMediaMenuItemScript = `(() => {
    const isRenderableElement = (element) => {
      if (!(element instanceof HTMLElement) || element.hidden) {
        return false;
      }
      const rect = element.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      return rect.width > 0 &&
        rect.height > 0 &&
        style.display !== 'none' &&
        style.visibility !== 'hidden';
    };
    const source = (element) => [
      element.getAttribute('aria-label') || '',
      element.getAttribute('title') || '',
      element.getAttribute('data-testid') || '',
      element.getAttribute('data-icon') || '',
      element.getAttribute('id') || '',
      element.getAttribute('role') || '',
      element.getAttribute('class') || '',
      String(element.textContent || '').replace(/\\s+/g, ' ').trim()
    ].join(' ').toLowerCase();
    const rectValues = (element) => {
      const rect = element.getBoundingClientRect();
      return [Math.round(rect.x), Math.round(rect.y), Math.round(rect.width), Math.round(rect.height)];
    };
    const normalizeButton = (node) => {
      if (!(node instanceof HTMLElement)) {
        return null;
      }
      if (node.matches('button, [role="button"], [role="menuitem"], [tabindex]')) {
        return node;
      }
      const closest = node.closest('button, [role="button"], [role="menuitem"], [tabindex]');
      return closest instanceof HTMLElement ? closest : null;
    };
    const visualMediaScore = (button) => {
      const rect = button.getBoundingClientRect();
      const text = source(button);
      const role = button.getAttribute('role') || '';
      const hasVisualLabel = /(照片和视频|photo\\s*(and|&)\\s*video|photos\\s*(and|&)\\s*videos|photo.*video|image.*video|ic-filter-filled)/i.test(text);
      if (!hasVisualLabel) {
        return -100;
      }
      let score = 0;
      if (/(照片和视频|photo\\s*(and|&)\\s*video|photos\\s*(and|&)\\s*videos|photo.*video|image.*video)/i.test(text)) {
        score += 100;
      }
      if (/视频通话|video\\s*call|videocam|ic-videocam/i.test(text)) {
        score -= 300;
      }
      if (/文档|document|文件/i.test(text)) {
        score -= 300;
      }
      if (role === 'menuitem') {
        score += 80;
      }
      if (rect.width > 0 && rect.width <= 260 && rect.height > 0 && rect.height <= 90) {
        score += 60;
      } else {
        score -= 240;
      }
      if (/ic-filter-filled|照片和视频|photo.*video|photos.*videos/i.test(text)) {
        score += 30;
      }
      if (/app-wrapper|conversation-panel|chat-list|kt4-|duplicate-fan/i.test(text)) {
        score -= 300;
      }
      return score;
    };
    const visualItem = Array.from(document.querySelectorAll('button, [role="menuitem"], [role="button"], [tabindex]'))
      .map(normalizeButton)
      .filter((button, index, list) => button && list.indexOf(button) === index)
      .filter((button) => button instanceof HTMLElement && isRenderableElement(button))
      .map((button) => ({ button, score: visualMediaScore(button) }))
      .filter((entry) => entry.score > 0)
      .sort((left, right) => right.score - left.score)[0];
    if (!visualItem || !(visualItem.button instanceof HTMLElement)) {
      return { ok: false, error: 'whatsapp_visual_media_menu_item_not_found' };
    }
    const button = visualItem.button;
    const reactKeys = Object.getOwnPropertyNames(button).filter((key) => key.startsWith('__react'));
    const reactPropsKey = reactKeys.find((key) => key.startsWith('__reactProps'));
    const onClick = reactPropsKey ? button[reactPropsKey]?.onClick : null;
    if (typeof onClick === 'function') {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true, view: window });
      onClick.call(button, event);
      return {
        ok: true,
        method: 'react_onclick',
        rect: rectValues(button),
        target: source(button).slice(0, 260)
      };
    }
    button.click();
    return {
      ok: true,
      method: 'element_click',
      rect: rectValues(button),
      target: source(button).slice(0, 260)
    };
  })()`;
  const dispatchMouseClick = async (rect: unknown) => {
    const values = Array.isArray(rect) ? rect.map((value) => Number(value)) : [];
    if (values.length < 4 || values.some((value) => !Number.isFinite(value))) {
      throw new Error('whatsapp_visual_media_click_rect_invalid');
    }
    const x = Math.round(values[0] + values[2] / 2);
    const y = Math.round(values[1] + values[3] / 2);
    await debuggerApi.sendCommand('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none' });
    await debuggerApi.sendCommand('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await debuggerApi.sendCommand('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  };
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  const locateVisualMediaTarget = () => contents.executeJavaScript(
    locateVisualMediaTargetScript,
    true
  ) as Promise<VisualMediaTarget | null>;
  try {
    await debuggerApi.sendCommand('Page.enable').catch(() => undefined);
    await debuggerApi.sendCommand('Input.setIgnoreInputEvents', { ignore: false }).catch(() => undefined);
    await debuggerApi.sendCommand('DOM.enable').catch(() => undefined);
    await contents.executeJavaScript(installHiddenVisualMediaMenuStyleScript, true).catch(() => undefined);
    await debuggerApi.sendCommand('Page.setInterceptFileChooserDialog', { enabled: true });
    interceptEnabled = true;

    const chooserResult = await new Promise<
      { ok: true; backendNodeId: number; mode?: string } | { ok: false; error: string; diagnostics?: unknown }
    >((resolve) => {
      let settled = false;
      let openDiagnostics: unknown = null;
      const finish = (
        result: { ok: true; backendNodeId: number; mode?: string } | { ok: false; error: string; diagnostics?: unknown }
      ) => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timer);
        debuggerApi.removeListener('message', onMessage);
        resolve(result);
      };
      const onMessage = (_event: unknown, method: string, params: unknown) => {
        if (method !== 'Page.fileChooserOpened') {
          return;
        }
        const payload = params && typeof params === 'object' ? params as { backendNodeId?: unknown; mode?: unknown } : {};
        const backendNodeId = Number(payload.backendNodeId);
        if (Number.isFinite(backendNodeId) && backendNodeId > 0) {
          finish({
            ok: true,
            backendNodeId,
            mode: typeof payload.mode === 'string' ? payload.mode : undefined
          });
          return;
        }
        finish({
          ok: false,
          error: 'whatsapp_visual_media_file_chooser_node_missing',
          diagnostics: payload
        });
      };
      const timer = setTimeout(() => {
        finish({
          ok: false,
          error: 'whatsapp_visual_media_file_chooser_not_opened',
          diagnostics: openDiagnostics
        });
      }, 5000);
      debuggerApi.on('message', onMessage);
      void (async () => {
        let target = await locateVisualMediaTarget();
        openDiagnostics = target;
        if (!target || target.ok !== true) {
          finish({
            ok: false,
            error: typeof target?.error === 'string' ? target.error : 'whatsapp_visual_media_target_not_found',
            diagnostics: target
          });
          return;
        }
        if (target.action === 'click_attach') {
          await dispatchMouseClick(target.rect);
          await sleep(520);
          const visualTarget = await locateVisualMediaTarget();
          openDiagnostics = { clickedAttach: target, visualTarget };
          if (!visualTarget || visualTarget.ok !== true || visualTarget.action !== 'click_visual_media') {
            const diagnostics = await contents.executeJavaScript(collectVisualMediaDiagnosticsScript, true)
              .catch(() => null);
            finish({
              ok: false,
              error: 'whatsapp_visual_media_menu_item_not_found',
              diagnostics: { clickedAttach: target, visualTarget, diagnostics }
            });
            return;
          }
          target = visualTarget;
        }
        if (target.action !== 'click_visual_media') {
          finish({
            ok: false,
            error: 'whatsapp_visual_media_menu_item_not_found',
            diagnostics: target
          });
          return;
        }
        const invokeResult = await contents.executeJavaScript(invokeVisualMediaMenuItemScript, true)
          .catch((error) => ({
            ok: false,
            error: 'whatsapp_visual_media_invoke_exception',
            diagnostics: error instanceof Error ? error.message : String(error)
          }));
        openDiagnostics = { target, invokeResult };
        if (!invokeResult || invokeResult.ok !== true) {
          finish({
            ok: false,
            error: typeof invokeResult?.error === 'string'
              ? invokeResult.error
              : 'whatsapp_visual_media_menu_item_not_found',
            diagnostics: { target, invokeResult }
          });
        }
      })().catch((error) => {
        finish({
          ok: false,
          error: 'whatsapp_visual_media_click_exception',
          diagnostics: error instanceof Error ? error.message : String(error)
        });
      });
    });

    if (!chooserResult.ok) {
      return chooserResult;
    }
    await debuggerApi.sendCommand('DOM.setFileInputFiles', {
      backendNodeId: chooserResult.backendNodeId,
      files: [filePath]
    });
    return chooserResult;
  } catch (error) {
    return {
      ok: false,
      error: 'whatsapp_visual_media_file_input_failed',
      diagnostics: error instanceof Error ? error.message : String(error)
    };
  } finally {
    await contents.executeJavaScript(removeHiddenVisualMediaMenuStyleScript, true).catch(() => undefined);
    if (interceptEnabled) {
      await debuggerApi.sendCommand('Page.setInterceptFileChooserDialog', { enabled: false }).catch(() => undefined);
    }
  }
}

async function setTelegramVisualMediaFileByChooser(
  contents: WebContents,
  filePath: string
): Promise<{ ok: true; backendNodeId: number; mode?: string } | { ok: false; error: string; diagnostics?: unknown }> {
  const debuggerApi = contents.debugger;
  let interceptEnabled = false;
  const invokeTelegramPhotoVideoChooserScript = `(async () => {
    const sleep = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
    const isRenderableElement = (element, options = {}) => {
      if (!(element instanceof HTMLElement) || element.hidden) {
        return false;
      }
      const rect = element.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      const opacity = Number.parseFloat(style.opacity || '1');
      return rect.width > 0 &&
        rect.height > 0 &&
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        (options.allowTransparent === true || (Number.isFinite(opacity) && opacity > 0.1));
    };
    const rectValues = (element) => {
      const rect = element.getBoundingClientRect();
      return [Math.round(rect.x), Math.round(rect.y), Math.round(rect.width), Math.round(rect.height)];
    };
    const source = (element) => [
      element.getAttribute('aria-label') || '',
      element.getAttribute('title') || '',
      element.getAttribute('id') || '',
      element.getAttribute('class') || '',
      String(element.textContent || '').replace(/\\s+/g, ' ').trim()
    ].join(' ').toLowerCase();
    const menu = document.querySelector('.AttachMenu');
    if (!(menu instanceof HTMLElement)) {
      return { ok: false, error: 'telegram_attach_menu_not_found' };
    }
    const attachButton = menu.querySelector('#attach-menu-button, .AttachMenu--button');
    if (!(attachButton instanceof HTMLElement)) {
      return { ok: false, error: 'telegram_attach_button_not_found' };
    }
    const isMenuOpen = () => Boolean(menu.querySelector('.menu-container.open, .menu-container.shown'));
    if (!isMenuOpen()) {
      for (const eventName of ['mouseenter', 'mouseover', 'pointerenter', 'pointerover']) {
        attachButton.dispatchEvent(new MouseEvent(eventName, { bubbles: true, cancelable: true, view: window }));
      }
      attachButton.click();
      const startedAt = Date.now();
      while (!isMenuOpen() && Date.now() - startedAt < 1200) {
        await sleep(80);
      }
    }
    const menuItems = Array.from(menu.querySelectorAll('[role="menuitem"], .MenuItem'))
      .filter((node) => node instanceof HTMLElement && isRenderableElement(node, { allowTransparent: true }));
    const visualItem = menuItems.find((node) => {
      const text = source(node);
      return /photo\\s*or\\s*video|photo.*video|image.*video|照片|视频/.test(text) &&
        !/file|document|文档|文件/.test(text);
    });
    if (!(visualItem instanceof HTMLElement)) {
      return {
        ok: false,
        error: 'telegram_photo_video_menu_item_not_found',
        diagnostics: {
          menuOpen: isMenuOpen(),
          items: menuItems.map((node) => ({
            source: source(node).slice(0, 220),
            rect: rectValues(node)
          }))
        }
      };
    }
    const reactKeys = Object.getOwnPropertyNames(visualItem).filter((key) => key.startsWith('__react'));
    const reactPropsKey = reactKeys.find((key) => key.startsWith('__reactProps'));
    const onClick = reactPropsKey ? visualItem[reactPropsKey]?.onClick : null;
    if (typeof onClick === 'function') {
      onClick.call(visualItem, new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
      return {
        ok: true,
        method: 'react_onclick',
        target: source(visualItem).slice(0, 220),
        rect: rectValues(visualItem)
      };
    }
    visualItem.click();
    return {
      ok: true,
      method: 'element_click',
      target: source(visualItem).slice(0, 220),
      rect: rectValues(visualItem)
    };
  })()`;
  try {
    await debuggerApi.sendCommand('Page.enable').catch(() => undefined);
    await debuggerApi.sendCommand('DOM.enable').catch(() => undefined);
    await debuggerApi.sendCommand('Page.setInterceptFileChooserDialog', { enabled: true });
    interceptEnabled = true;

    const chooserResult = await new Promise<
      { ok: true; backendNodeId: number; mode?: string } | { ok: false; error: string; diagnostics?: unknown }
    >((resolve) => {
      let settled = false;
      let openDiagnostics: unknown = null;
      const finish = (
        result: { ok: true; backendNodeId: number; mode?: string } | { ok: false; error: string; diagnostics?: unknown }
      ) => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timer);
        debuggerApi.removeListener('message', onMessage);
        resolve(result);
      };
      const onMessage = (_event: unknown, method: string, params: unknown) => {
        if (method !== 'Page.fileChooserOpened') {
          return;
        }
        const payload = params && typeof params === 'object' ? params as { backendNodeId?: unknown; mode?: unknown } : {};
        const backendNodeId = Number(payload.backendNodeId);
        if (Number.isFinite(backendNodeId) && backendNodeId > 0) {
          finish({
            ok: true,
            backendNodeId,
            mode: typeof payload.mode === 'string' ? payload.mode : undefined
          });
          return;
        }
        finish({
          ok: false,
          error: 'telegram_visual_media_file_chooser_node_missing',
          diagnostics: payload
        });
      };
      const timer = setTimeout(() => {
        finish({
          ok: false,
          error: 'telegram_visual_media_file_chooser_not_opened',
          diagnostics: openDiagnostics
        });
      }, 5000);
      debuggerApi.on('message', onMessage);
      void contents.executeJavaScript(invokeTelegramPhotoVideoChooserScript, true)
        .then((result) => {
          openDiagnostics = result;
          if (!result || result.ok !== true) {
            finish({
              ok: false,
              error: typeof result?.error === 'string'
                ? result.error
                : 'telegram_photo_video_menu_item_not_found',
              diagnostics: result
            });
          }
        })
        .catch((error) => {
          finish({
            ok: false,
            error: 'telegram_visual_media_click_exception',
            diagnostics: error instanceof Error ? error.message : String(error)
          });
        });
    });

    if (!chooserResult.ok) {
      return chooserResult;
    }
    await debuggerApi.sendCommand('DOM.setFileInputFiles', {
      backendNodeId: chooserResult.backendNodeId,
      files: [filePath]
    });
    return chooserResult;
  } catch (error) {
    return {
      ok: false,
      error: 'telegram_visual_media_file_input_failed',
      diagnostics: error instanceof Error ? error.message : String(error)
    };
  } finally {
    if (interceptEnabled) {
      await debuggerApi.sendCommand('Page.setInterceptFileChooserDialog', { enabled: false }).catch(() => undefined);
    }
  }
}

async function sendRuntimeQuickPhraseMediaFile(
  handle: WorkspaceBrowserViewHandle,
  media: DownloadedQuickPhraseMediaFile
): Promise<RuntimeQuickPhraseMediaSendResult> {
  const contents = handle.view.webContents;
  const debuggerApi = contents.debugger;
  let attachedForMedia = false;
  const expectedConversationKey = `${media.expectedConversationKey ?? ''}`.trim();
  const expectedConversationTitle = `${media.expectedConversationTitle ?? ''}`.trim();

  const assertConversationUnchanged = async (stage: string) => {
    if (!expectedConversationKey && !expectedConversationTitle) {
      return true;
    }
    try {
      const currentKey = await contents.executeJavaScript(
        `(() => {
          const platform = ${JSON.stringify(handle.binding.platform)};
          const values = [];
          const push = (value) => {
            const text = String(value || '').trim();
            if (text) values.push(text);
          };
          const readText = (selector) => {
            try {
              const node = document.querySelector(selector);
              return node ? String(node.textContent || '').trim() : '';
            } catch (_error) {
              return '';
            }
          };
          if (platform === 'whatsapp') {
            push(location.pathname.replace(/^\\//, ''));
            push(readText('#main header [title]'));
            push(readText('#main header span[title]'));
            const main = document.querySelector('#main');
            push(main && main.getAttribute('data-id'));
          } else {
            push(location.hash.replace(/^#/, ''));
            push(location.pathname.replace(/^\\//, ''));
            push(readText('#MiddleColumn header [title]'));
            push(readText('#MiddleColumn header .peer-title'));
            push(readText('.middle-column-header [title]'));
          }
          return values.join(' | ');
        })()`,
        true
      );
      const normalizedCurrent = String(currentKey || '').toLowerCase();
      const expectedValues = [expectedConversationTitle, expectedConversationKey]
        .map((value) => value.trim().toLowerCase())
        .filter((value) => value.length >= 3);
      if (
        !normalizedCurrent ||
        expectedValues.length === 0 ||
        expectedValues.some((expectedValue) => normalizedCurrent.includes(expectedValue))
      ) {
        return true;
      }
      if (!expectedConversationTitle) {
        return true;
      }
      console.warn('[runtime-bridge] quick phrase media conversation check inconclusive', {
        platform: handle.binding.platform,
        instanceId: handle.binding.instanceId,
        stage,
        expectedConversationKey,
        expectedConversationTitle,
        currentKey
      });
      return true;
    } catch {
      return true;
    }
  };

  if (primaryWindow && !primaryWindow.isDestroyed() && isWorkspaceBrowserViewActuallyAttached(handle)) {
    primaryWindow.setTopBrowserView(handle.view);
  }
  contents.focus();

  try {
    if (handle.binding.platform === 'telegram' && isQuickPhraseVoiceBubbleMedia(media)) {
      if (!(await assertConversationUnchanged('before_telegram_voice_send'))) {
        return {
          ok: false,
          method: 'telegram_internal_voice',
          error: 'conversation_changed'
        };
      }
      const content = await readFile(media.filePath);
      const voiceResult = await contents.executeJavaScript(
        `(async () => {
          const sender = window.__kt4SendTelegramQuickPhraseVoice;
          if (typeof sender !== 'function') {
            return { ok: false, method: 'telegram_internal_voice', error: 'telegram_voice_bridge_unavailable' };
          }
          return await sender({
            conversationId: ${JSON.stringify(expectedConversationKey)},
            conversationKey: ${JSON.stringify(expectedConversationKey)},
            conversationTitle: ${JSON.stringify(expectedConversationTitle)},
            fileName: ${JSON.stringify(media.fileName)},
            mimeType: ${JSON.stringify(media.mimeType)},
            size: ${JSON.stringify(content.length)},
            dataBase64: ${JSON.stringify(content.toString('base64'))}
          });
        })()`,
        true
      ) as RuntimeQuickPhraseMediaSendResult | null;
      if (voiceResult && !voiceResult.ok) {
        console.warn('[runtime-bridge] quick phrase telegram voice send failed', {
          platform: handle.binding.platform,
          instanceId: handle.binding.instanceId,
          method: voiceResult.method,
          error: voiceResult.error,
          diagnostics: voiceResult.diagnostics
        });
      }
      if (voiceResult?.ok && !(await assertConversationUnchanged('after_telegram_voice_send'))) {
        return {
          ok: false,
          method: 'telegram_internal_voice',
          error: 'conversation_changed'
        };
      }
      return {
        ok: voiceResult?.ok === true,
        method: voiceResult?.method ?? 'telegram_internal_voice',
        ...(voiceResult?.error ? { error: voiceResult.error } : {})
      };
    }

    if (handle.binding.platform === 'whatsapp' && isQuickPhraseVoiceBubbleMedia(media)) {
      if (!(await assertConversationUnchanged('before_whatsapp_voice_send'))) {
        return {
          ok: false,
          method: 'whatsapp_internal_voice',
          error: 'conversation_changed'
        };
      }
      const content = await readFile(media.filePath);
      const voiceResult = await contents.executeJavaScript(
        `(async () => {
          const sender = window.__kt4SendWhatsAppQuickPhraseVoice;
          if (typeof sender !== 'function') {
            return { ok: false, method: 'whatsapp_internal_voice', error: 'whatsapp_voice_bridge_unavailable' };
          }
          return await sender({
            conversationId: ${JSON.stringify(expectedConversationKey)},
            conversationKey: ${JSON.stringify(expectedConversationKey)},
            conversationTitle: ${JSON.stringify(expectedConversationTitle)},
            fileName: ${JSON.stringify(media.fileName)},
            mimeType: ${JSON.stringify(media.mimeType)},
            size: ${JSON.stringify(content.length)},
            dataBase64: ${JSON.stringify(content.toString('base64'))}
          });
        })()`,
        true
      ) as RuntimeQuickPhraseMediaSendResult | null;
      if (voiceResult && !voiceResult.ok) {
        console.warn('[runtime-bridge] quick phrase whatsapp voice send failed', {
          platform: handle.binding.platform,
          instanceId: handle.binding.instanceId,
          method: voiceResult.method,
          error: voiceResult.error,
          diagnostics: voiceResult.diagnostics
        });
      }
      if (voiceResult?.ok && !(await assertConversationUnchanged('after_whatsapp_voice_send'))) {
        return {
          ok: false,
          method: 'whatsapp_internal_voice',
          error: 'conversation_changed'
        };
      }
      return {
        ok: voiceResult?.ok === true,
        method: voiceResult?.method ?? 'whatsapp_internal_voice',
        ...(voiceResult?.error ? { error: voiceResult.error } : {})
      };
    }

    if (!debuggerApi.isAttached()) {
      debuggerApi.attach('1.3');
      attachedForMedia = true;
    }

    const platform = handle.binding.platform;
    const useWhatsAppVisualMediaChooser =
      platform === 'whatsapp' && (media.replyType === 'image' || media.replyType === 'video');
    const useTelegramVisualMediaChooser =
      platform === 'telegram' && (media.replyType === 'image' || media.replyType === 'video');
    if (!(await assertConversationUnchanged('before_file_input'))) {
      return {
        ok: false,
        method: 'host_quick_phrase_media_send',
        error: 'conversation_changed'
      };
    }
    if (useWhatsAppVisualMediaChooser) {
      const chooserResult = await setWhatsAppVisualMediaFileByChooser(contents, media.filePath);
      if (!chooserResult.ok) {
        return {
          ok: false,
          method: 'host_media_file_input',
          error: chooserResult.error,
          diagnostics: chooserResult.diagnostics
        };
      }
    } else if (useTelegramVisualMediaChooser) {
      const chooserResult = await setTelegramVisualMediaFileByChooser(contents, media.filePath);
      if (!chooserResult.ok) {
        return {
          ok: false,
          method: 'host_media_file_input',
          error: chooserResult.error,
          diagnostics: chooserResult.diagnostics
        };
      }
    } else {
      const token = `kt4-media-${Date.now()}-${Math.random().toString(16).slice(2)}`;
      const prepareResult = await contents.executeJavaScript(
        `(async () => {
        const token = ${JSON.stringify(token)};
        const replyType = ${JSON.stringify(media.replyType)};
        const platform = ${JSON.stringify(platform)};
        const sleep = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
        const isVisibleElement = (element) => {
          if (!(element instanceof HTMLElement) || element.hidden) {
            return false;
          }
          const rect = element.getBoundingClientRect();
          const style = window.getComputedStyle(element);
          const opacity = Number.parseFloat(style.opacity || '1');
          return rect.width > 0 &&
            rect.height > 0 &&
            style.display !== 'none' &&
            style.visibility !== 'hidden' &&
            Number.isFinite(opacity) &&
            opacity > 0.1;
        };
        const normalizeButton = (node) => {
          if (!(node instanceof HTMLElement)) {
            return null;
          }
          if (node.matches('button, [role="button"], [tabindex]')) {
            return node;
          }
          const closest = node.closest('button, [role="button"], [tabindex]');
          return closest instanceof HTMLElement ? closest : null;
        };
        const elementSource = (element) => [
          element.getAttribute('aria-label') || '',
          element.getAttribute('title') || '',
          element.getAttribute('data-testid') || '',
          element.getAttribute('data-icon') || '',
          element.getAttribute('id') || '',
          element.getAttribute('class') || '',
          String(element.textContent || '').replace(/\\s+/g, ' ').trim()
        ].join(' ').toLowerCase();
        const inputSource = (input) => {
          const values = [];
          let node = input;
          for (let depth = 0; node instanceof HTMLElement && depth < 10; depth += 1) {
            values.push(elementSource(node));
            node = node.parentElement;
          }
          return values.join(' ');
        };
        const isWhatsAppVisualMedia = () => platform === 'whatsapp' && (replyType === 'image' || replyType === 'video');
        const hasWhatsAppVideoPreview = () => {
          if (platform !== 'whatsapp') {
            return false;
          }
          const visibleVideos = Array.from(document.querySelectorAll('video'))
            .filter((node) => isVisibleElement(node));
          if (visibleVideos.length > 0) {
            return true;
          }
          const hasCaptionInput = Array.from(document.querySelectorAll('[data-testid="media-caption-input-container"], [role="textbox"][aria-label*="输入消息"]'))
            .some((node) => isVisibleElement(node));
          const hasVideoThumbnail = Array.from(document.querySelectorAll('[aria-label*="视频缩略图"], [data-testid*="video" i], [data-icon*="video" i]'))
            .some((node) => isVisibleElement(node));
          const hasMediaSend = Array.from(document.querySelectorAll('button, [role="button"], [aria-label]'))
            .some((node) => isVisibleElement(node) && /发送\\s*\\d+\\s*项|send\\s+\\d+\\s+selected/i.test(elementSource(node)));
          return hasCaptionInput && (hasVideoThumbnail || hasMediaSend);
        };
        const clickAttachMenu = async () => {
          const selectors = platform === 'telegram'
            ? [
                'button[aria-label*="Attach" i]',
                '[role="button"][aria-label*="Attach" i]',
                'button[title*="Attach" i]',
                '.AttachMenu button',
                '.btn-icon:has(.icon-attach)',
                'button:has(.icon-attach)',
                '[class*="attach" i]'
              ]
            : [
                '[data-testid*="attach" i]',
                '[aria-label*="Attach" i]',
                '[title*="Attach" i]',
                'span[data-icon="plus"]',
                'span[data-icon*="plus" i]',
                '[data-icon*="plus" i]',
                'span[data-icon*="add" i]',
                'span[data-icon="clip"]',
                'span[data-icon*="clip" i]',
                'span[data-icon*="attach" i]',
                '[role="button"]:has(span[data-icon="plus"])',
                '[role="button"]:has(span[data-icon*="plus" i])',
                '[role="button"]:has([data-icon*="add" i])',
                '[role="button"]:has(span[data-icon*="clip" i])',
                '[role="button"]:has(span[data-icon*="attach" i])'
              ];
          for (const selector of selectors) {
            let nodes = [];
            try {
              nodes = Array.from(document.querySelectorAll(selector));
            } catch (_error) {
              nodes = [];
            }
            for (const node of nodes) {
              const button = normalizeButton(node);
              if (button && isVisibleElement(button)) {
                button.click();
                await sleep(260);
                return true;
              }
            }
          }
          return false;
        };
        const scoreInput = (input) => {
          if (!(input instanceof HTMLInputElement) || input.type !== 'file' || input.disabled) {
            return -100;
          }
          if (input.webkitdirectory) {
            return -100;
          }
          const accept = String(input.accept || '').toLowerCase();
          const source = [
            input.id || '',
            input.name || '',
            input.getAttribute('aria-label') || '',
            input.getAttribute('title') || '',
            input.getAttribute('data-testid') || '',
            input.getAttribute('class') || ''
          ].join(' ').toLowerCase() + ' ' + inputSource(input);
          const sourceText = source.trim();
          const mediaSource = /media|photo|image|video|caption|drawer|gallery|相册|照片|图片|视频|媒体/.test(source);
          const documentSource = /document|file|文件|文档/.test(source);
          const mediaAccept = /image|photo|png|jpe?g|webp|video|mp4/.test(accept);
          if (isWhatsAppVisualMedia() && documentSource && /\\*/.test(accept) && !mediaAccept) {
            return -100;
          }
          if (isWhatsAppVisualMedia() && /\\*/.test(accept) && !mediaSource && !sourceText) {
            return -100;
          }
          let score = 0;
          if (replyType === 'image') {
            if (/image|photo|png|jpe?g|webp/.test(accept + ' ' + source)) {
              score += 12;
            }
            if (!accept || /\\*|application|file|document/.test(accept)) {
              score += 3;
            }
            if (/audio|ogg|opus/.test(accept) && !/image|photo/.test(accept)) {
              score -= 8;
            }
            if (platform === 'whatsapp' && mediaSource) {
              score += 14;
            }
            if (platform === 'whatsapp' && documentSource && !mediaSource) {
              score -= 10;
            }
          } else if (replyType === 'video') {
            if (/video|mp4/.test(accept + ' ' + source)) {
              score += 12;
            }
            if (!accept || /\\*|application|file|document/.test(accept)) {
              score += 6;
            }
            if (/audio|ogg|opus/.test(accept) && !/video|mp4|application|\\*/.test(accept)) {
              score -= 8;
            }
          } else {
            if (/audio|voice|ogg|opus/.test(accept + ' ' + source)) {
              score += 12;
            }
            if (!accept || /\\*|application|file|document/.test(accept)) {
              score += 6;
            }
            if (/image|photo|video|camera/.test(accept + ' ' + source) && !/audio|voice|ogg|opus|application|\\*/.test(accept)) {
              score -= 10;
            }
          }
          if (/attach|attachment|file|media|document|photo|image|audio|voice|video/.test(source)) {
            score += 2;
          }
          if (input.multiple) {
            score += 1;
          }
          if (platform === 'whatsapp' && /document|file|attach/.test(source)) {
            score += replyType === 'voice' ? 4 : replyType === 'video' ? 2 : 1;
          }
          if (platform === 'whatsapp' && replyType === 'video' && mediaSource) {
            score += 14;
          }
          if (platform === 'whatsapp' && replyType === 'video' && documentSource && !mediaSource) {
            score -= 10;
          }
          if (platform === 'telegram' && /file|media|attach|document/.test(source)) {
            score += 2;
          }
          return score;
        };
        const collectCandidates = () => Array.from(document.querySelectorAll('input[type="file"]'))
          .map((input) => ({
            input,
            score: scoreInput(input),
            accept: input instanceof HTMLInputElement ? String(input.accept || '') : '',
            source: input instanceof HTMLInputElement ? inputSource(input) : ''
          }))
          .filter((entry) => entry.score >= 0)
          .sort((left, right) => right.score - left.score);
        if (platform === 'whatsapp' && replyType === 'video' && !hasWhatsAppVideoPreview()) {
          await clickAttachMenu();
          await sleep(520);
        }
        let candidates = collectCandidates();
        if (candidates.length === 0) {
          await clickAttachMenu();
          const startedAt = Date.now();
          while (Date.now() - startedAt < 2400) {
            candidates = collectCandidates();
            if (candidates.length > 0) {
              break;
            }
            await sleep(120);
          }
        }
        const selected = candidates[0];
        if (!selected || !(selected.input instanceof HTMLInputElement)) {
          return {
            ok: false,
            error: 'media_file_input_not_found',
            count: document.querySelectorAll('input[type="file"]').length,
            candidateCount: candidates.length
          };
        }
        selected.input.setAttribute('data-kt4-quick-phrase-media-token', token);
        return {
          ok: true,
          token,
          score: selected.score,
          accept: selected.accept,
          source: selected.source,
          count: candidates.length
        };
        })()`,
        true
      ) as { ok?: boolean; error?: string; token?: string; count?: number; score?: number; accept?: string; source?: string } | null;

      if (!prepareResult?.ok) {
        return {
          ok: false,
          method: 'host_media_file_input',
          error: prepareResult?.error ?? 'media_file_input_not_found'
        };
      }

      const documentResult = await debuggerApi.sendCommand('DOM.getDocument', {
        depth: -1,
        pierce: true
      }) as { root?: { nodeId?: number } };
      const rootNodeId = Number(documentResult?.root?.nodeId);
      if (!Number.isFinite(rootNodeId) || rootNodeId <= 0) {
        throw new Error('media_dom_root_unavailable');
      }
      const selector = `input[data-kt4-quick-phrase-media-token="${token}"]`;
      const queryResult = await debuggerApi.sendCommand('DOM.querySelector', {
        nodeId: rootNodeId,
        selector
      }) as { nodeId?: number };
      const inputNodeId = Number(queryResult?.nodeId);
      if (!Number.isFinite(inputNodeId) || inputNodeId <= 0) {
        throw new Error('media_file_input_node_unavailable');
      }

      await debuggerApi.sendCommand('DOM.setFileInputFiles', {
        nodeId: inputNodeId,
        files: [media.filePath]
      });

      const changeResult = await contents.executeJavaScript(
        `(() => {
        const token = ${JSON.stringify(token)};
        const input = document.querySelector('input[data-kt4-quick-phrase-media-token="' + token + '"]');
        if (!(input instanceof HTMLInputElement)) {
          return { ok: false, error: 'media_file_input_missing_after_set' };
        }
        try {
          input.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
          input.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
        } catch (_error) {
          input.dispatchEvent(new Event('change', { bubbles: true }));
        }
        return { ok: true, valueLength: String(input.value || '').length, files: input.files ? input.files.length : 0 };
        })()`,
        true
      ) as { ok?: boolean; error?: string } | null;
      if (!changeResult?.ok) {
        return {
          ok: false,
          method: 'host_media_file_input',
          error: changeResult?.error ?? 'media_file_input_change_failed'
        };
      }
    }

    if (platform === 'whatsapp' && media.replyType === 'video') {
      const previewResult = await contents.executeJavaScript(
        `(async () => {
          const sleep = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
          const isVisibleElement = (element) => {
            if (!(element instanceof HTMLElement) || element.hidden) {
              return false;
            }
            const rect = element.getBoundingClientRect();
            const style = window.getComputedStyle(element);
            const opacity = Number.parseFloat(style.opacity || '1');
            return rect.width > 0 &&
              rect.height > 0 &&
              style.display !== 'none' &&
              style.visibility !== 'hidden' &&
              Number.isFinite(opacity) &&
              opacity > 0.1;
          };
          const source = (element) => [
            element.getAttribute('aria-label') || '',
            element.getAttribute('title') || '',
            element.getAttribute('data-testid') || '',
            element.getAttribute('data-icon') || '',
            element.getAttribute('class') || '',
            String(element.textContent || '').replace(/\\s+/g, ' ').trim()
          ].join(' ').toLowerCase();
          const collect = () => {
            const videoCount = Array.from(document.querySelectorAll('video')).filter(isVisibleElement).length;
            const captionCount = Array.from(document.querySelectorAll('[data-testid="media-caption-input-container"], [role="textbox"][aria-label*="输入消息"]')).filter(isVisibleElement).length;
            const thumbnailCount = Array.from(document.querySelectorAll('[aria-label*="视频缩略图"], [data-testid*="video" i], [data-icon*="video" i]')).filter(isVisibleElement).length;
            const sendButtons = Array.from(document.querySelectorAll('button, [role="button"], [aria-label]'))
              .filter((node) => isVisibleElement(node) && /发送\\s*\\d+\\s*项|send\\s+\\d+\\s+selected/i.test(source(node)));
            return {
              videoCount,
              captionCount,
              thumbnailCount,
              mediaSendButtonCount: sendButtons.length,
              ok: videoCount > 0 || (captionCount > 0 && (thumbnailCount > 0 || sendButtons.length > 0))
            };
          };
          const startedAt = Date.now();
          let snapshot = collect();
          while (!snapshot.ok && Date.now() - startedAt < 8000) {
            await sleep(160);
            snapshot = collect();
          }
          return snapshot;
        })()`,
        true
      ) as { ok?: boolean; videoCount?: number; captionCount?: number; thumbnailCount?: number; mediaSendButtonCount?: number } | null;
      if (!previewResult?.ok) {
        return {
          ok: false,
          method: 'host_media_file_input',
          error: 'whatsapp_video_preview_not_ready',
          diagnostics: previewResult ?? null
        };
      }
    }

    if (platform === 'telegram' && (media.replyType === 'image' || media.replyType === 'video')) {
      const previewResult = await contents.executeJavaScript(
        `(async () => {
          const sleep = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
          const isVisibleElement = (element) => {
            if (!(element instanceof HTMLElement) || element.hidden) {
              return false;
            }
            const rect = element.getBoundingClientRect();
            const style = window.getComputedStyle(element);
            const opacity = Number.parseFloat(style.opacity || '1');
            return rect.width > 0 &&
              rect.height > 0 &&
              style.display !== 'none' &&
              style.visibility !== 'hidden' &&
              Number.isFinite(opacity) &&
              opacity > 0.1;
          };
          const source = (element) => [
            element.getAttribute('aria-label') || '',
            element.getAttribute('title') || '',
            element.getAttribute('id') || '',
            element.getAttribute('class') || '',
            String(element.textContent || '').replace(/\\s+/g, ' ').trim()
          ].join(' ').toLowerCase();
          const hasSendIcon = (element) => Array.from(element.querySelectorAll('.icon-send, [class*="icon-send"], [class*="send" i]'))
            .some((node) => isVisibleElement(node));
          const collect = () => {
            const roots = [
              ...Array.from(document.querySelectorAll('.modal-dialog, .Modal, .media-viewer, .MediaViewer, .preview, [role="dialog"], [aria-modal="true"]')),
              ...Array.from(document.querySelectorAll('.Composer, #MiddleColumn'))
            ].filter((node) => node instanceof HTMLElement && isVisibleElement(node));
            const mediaNodes = Array.from(document.querySelectorAll('video, img, canvas'))
              .filter((node) => node instanceof HTMLElement && isVisibleElement(node));
            const sendButtons = roots.flatMap((root) => Array.from(root.querySelectorAll('button, [role="button"], .Button')))
              .filter((node, index, list) => node instanceof HTMLElement && list.indexOf(node) === index)
              .filter((node) => {
                const text = source(node);
                if (/voice|record|microphone|mic|audio|attach|attachment|emoji|cancel|close|back/.test(text)) {
                  return false;
                }
                return hasSendIcon(node) || /\\bsend\\b|发送|btn-send|paper-?plane/.test(text);
              });
            return {
              mediaCount: mediaNodes.length,
              sendButtonCount: sendButtons.length,
              ok: mediaNodes.length > 0 && sendButtons.length > 0
            };
          };
          const startedAt = Date.now();
          let snapshot = collect();
          while (!snapshot.ok && Date.now() - startedAt < 8000) {
            await sleep(160);
            snapshot = collect();
          }
          return snapshot;
        })()`,
        true
      ) as { ok?: boolean; mediaCount?: number; sendButtonCount?: number } | null;
      if (!previewResult?.ok) {
        return {
          ok: false,
          method: 'host_media_file_input',
          error: 'telegram_visual_media_preview_not_ready',
          diagnostics: previewResult ?? null
        };
      }
    }

    if (!(await assertConversationUnchanged('after_file_input_change'))) {
      return {
        ok: false,
        method: 'host_quick_phrase_media_send',
        error: 'conversation_changed'
      };
    }

    const sendResult = await contents.executeJavaScript(
      `(async () => {
        const platform = ${JSON.stringify(platform)};
        const sleep = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
        const isVisibleElement = (element) => {
          if (!(element instanceof HTMLElement) || element.hidden) {
            return false;
          }
          const rect = element.getBoundingClientRect();
          const style = window.getComputedStyle(element);
          const opacity = Number.parseFloat(style.opacity || '1');
          return rect.width > 0 &&
            rect.height > 0 &&
            style.display !== 'none' &&
            style.visibility !== 'hidden' &&
            Number.isFinite(opacity) &&
            opacity > 0.1;
        };
        const normalizeButton = (node) => {
          if (!(node instanceof HTMLElement)) {
            return null;
          }
          if (
            node.matches('button, [role="button"]') ||
            /send|发送|paper-?plane|wds-ic-send-filled/i.test([
              node.getAttribute('aria-label') || '',
              node.getAttribute('title') || '',
              node.getAttribute('data-testid') || '',
              node.getAttribute('data-icon') || '',
              node.getAttribute('class') || ''
            ].join(' '))
          ) {
            return node;
          }
          const closest = node.closest(
            'button, [role="button"], [aria-label*="Send" i], [aria-label*="发送"], [title*="Send" i], [data-testid*="send" i], [data-icon*="send" i], [class*="send" i]'
          );
          return closest instanceof HTMLElement ? closest : null;
        };
        const buttonSource = (button) => [
          button.getAttribute('aria-label') || '',
          button.getAttribute('title') || '',
          button.getAttribute('data-testid') || '',
          button.getAttribute('data-icon') || '',
          button.getAttribute('id') || '',
          button.getAttribute('class') || '',
          String(button.textContent || '').replace(/\\s+/g, ' ').trim(),
          Array.from(button.querySelectorAll('[data-icon], [data-testid], [aria-label], [title], [class*="send" i], .icon-send'))
            .slice(0, 8)
            .map((child) => [
              child.getAttribute('aria-label') || '',
              child.getAttribute('title') || '',
              child.getAttribute('data-testid') || '',
              child.getAttribute('data-icon') || '',
              child.getAttribute('class') || ''
            ].join(' '))
            .join(' ')
        ].join(' ').toLowerCase();
        const hasVisibleSendIcon = (button) => {
          const iconSelector = platform === 'telegram'
            ? '.icon-send, [class*="icon-send"], [class*="send" i]'
            : 'span[data-icon*="send" i], [data-icon*="send" i], [class*="send" i]';
          return Array.from(button.querySelectorAll(iconSelector)).some(isVisibleElement);
        };
        const isSafeSendButton = (node) => {
          const button = normalizeButton(node);
          if (!(button instanceof HTMLElement) || !isVisibleElement(button)) {
            return null;
          }
          if (button instanceof HTMLButtonElement && button.disabled) {
            return null;
          }
          if (button.getAttribute('aria-disabled') === 'true') {
            return null;
          }
          const source = buttonSource(button);
          const isRecordingControl = /voice|record|microphone|mic|audio/.test(source);
          const explicitSend = /\\bsend\\b|发送|send-message|btn-send|paper-?plane|wds-ic-send-filled/.test(source);
          const sendIcon = hasVisibleSendIcon(button);
          if (isRecordingControl && !sendIcon) {
            return null;
          }
          if (!explicitSend && !sendIcon) {
            return null;
          }
          if (/search|attach|attachment|emoji|camera|schedule|cancel|close|back|edit|sticker|plus|menu/.test(source) && !sendIcon) {
            return null;
          }
          return button;
        };
        const selectors = platform === 'telegram'
          ? [
              'button[aria-label*="Send" i]',
              '[role="button"][aria-label*="Send" i]',
              '[aria-label*="Send" i]',
              'button[aria-label*="发送"]',
              '[role="button"][aria-label*="发送"]',
              '[aria-label*="发送"]',
              'button[title*="Send" i]',
              '[role="button"][title*="Send" i]',
              '[title*="Send" i]',
              '.btn-send',
              '[class*="btn-send"]',
              'button:has(.icon-send)',
              '.Button:has(.icon-send)',
              '.icon-send',
              'button[class*="send" i]',
              '[role="button"][class*="send" i]',
              '[class*="send" i]'
            ]
          : [
              'div[role="button"][aria-label*="Send" i]',
              'button[aria-label*="Send" i]',
              '[aria-label*="Send" i]',
              '[role="button"][aria-label*="发送"]',
              'button[aria-label*="发送"]',
              '[aria-label*="发送"]',
              'div[role="button"]:has(span[data-icon*="send" i])',
              'button:has(span[data-icon*="send" i])',
              '[data-icon="send"]',
              '[data-icon="wds-ic-send-filled"]',
              '[data-icon*="send" i]',
              '[data-testid*="send" i]',
              '[class*="send" i]'
            ];
        const findButton = () => {
          const scopedRoots = [
            ...Array.from(document.querySelectorAll('[role="dialog"], [aria-modal="true"], [data-testid*="media" i], [data-testid*="conversation" i]')),
            ...Array.from(document.querySelectorAll('[class*="modal" i], [class*="preview" i], [class*="attachment" i], [class*="media" i]'))
          ];
          scopedRoots.push(document);
          const visitedRoots = new Set();
          for (const root of scopedRoots) {
            if (visitedRoots.has(root)) {
              continue;
            }
            visitedRoots.add(root);
            if (root !== document && root instanceof HTMLElement && !isVisibleElement(root)) {
              continue;
            }
            for (const selector of selectors) {
              let nodes = [];
              try {
                nodes = Array.from(root.querySelectorAll(selector));
              } catch (_error) {
                nodes = [];
              }
              for (const node of nodes) {
                const button = isSafeSendButton(node);
                if (button) {
                  return button;
                }
              }
            }
          }
          return null;
        };
        const collectSendDiagnostics = () => {
          const summarize = (node) => {
            const element = node instanceof HTMLElement ? node : null;
            if (!element) {
              return null;
            }
            const rect = element.getBoundingClientRect();
            return {
              tag: element.tagName,
              role: element.getAttribute('role') || '',
              ariaLabel: element.getAttribute('aria-label') || '',
              title: element.getAttribute('title') || '',
              dataTestId: element.getAttribute('data-testid') || '',
              dataIcon: element.getAttribute('data-icon') || '',
              className: String(element.getAttribute('class') || '').slice(0, 160),
              text: String(element.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 80),
              rect: [Math.round(rect.x), Math.round(rect.y), Math.round(rect.width), Math.round(rect.height)]
            };
          };
          const candidates = [];
          for (const selector of selectors) {
            try {
              for (const node of Array.from(document.querySelectorAll(selector)).slice(0, 12)) {
                const summary = summarize(node);
                if (summary) {
                  candidates.push({ selector, ...summary });
                }
              }
            } catch (_error) {
              // Ignore unsupported selectors in the embedded web app.
            }
          }
          return candidates.slice(0, 20);
        };
        const startedAt = Date.now();
        let button = findButton();
        while (!(button instanceof HTMLElement) && Date.now() - startedAt < 8000) {
          await sleep(160);
          button = findButton();
        }
        if (!(button instanceof HTMLElement)) {
          return {
            ok: false,
            method: 'host_media_button',
            error: 'media_send_button_not_found',
            diagnostics: collectSendDiagnostics()
          };
        }
        button.click();
        await sleep(500);
        return { ok: true, method: 'host_media_button' };
      })()`,
      true
    ) as RuntimeQuickPhraseMediaSendResult | null;

    if (sendResult && !sendResult.ok) {
      console.warn('[runtime-bridge] quick phrase media send failed', {
        platform: handle.binding.platform,
        instanceId: handle.binding.instanceId,
        method: sendResult.method,
        error: sendResult.error,
        diagnostics: sendResult.diagnostics
      });
    }

    if (sendResult?.ok && !(await assertConversationUnchanged('after_send_button'))) {
      return {
        ok: false,
        method: 'host_quick_phrase_media_send',
        error: 'conversation_changed'
      };
    }

    return {
      ok: sendResult?.ok === true,
      method: sendResult?.method ?? 'host_quick_phrase_media_send',
      ...(sendResult?.error ? { error: sendResult.error } : {})
    };
  } catch (error) {
    return {
      ok: false,
      method: 'host_quick_phrase_media_send',
      error: error instanceof Error ? error.message : String(error)
    };
  } finally {
    if (attachedForMedia && !contents.isDestroyed()) {
      try {
        if (debuggerApi.isAttached()) {
          debuggerApi.detach();
        }
      } catch (error) {
        console.warn('[runtime-bridge] quick phrase media debugger detach failed', {
          platform: handle.binding.platform,
          instanceId: handle.binding.instanceId,
          error: error instanceof Error ? error.message : String(error)
        });
      }
    }
  }
}

async function triggerRuntimeQuickPhraseMediaSend(
  request: RuntimeQuickPhraseMediaSendRequest
): Promise<RuntimeQuickPhraseMediaSendResult> {
  const handle = resolveRuntimeWorkspaceBrowserViewHandle(request);
  if (!handle) {
    return {
      ok: false,
      method: 'host_quick_phrase_media_send',
      error: 'workspace_browser_handle_not_found'
    };
  }

  try {
    const media = await downloadQuickPhraseMediaToTempFile(request);
    return sendRuntimeQuickPhraseMediaFile(handle, {
      ...media,
      expectedConversationKey: request.conversationKey,
      expectedConversationTitle: request.conversationTitle
    });
  } catch (error) {
    return {
      ok: false,
      method: 'host_quick_phrase_media_send',
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

async function injectRuntimeComposerText(
  request: RuntimeComposerTextInjectionRequestV1
): Promise<RuntimeComposerTextInjectionResultV1> {
  const handle = resolveRuntimeWorkspaceBrowserViewHandle(request);
  const replaceExisting = request.replaceExisting !== false;
  const text = String(request.text ?? '');
  if (!handle) {
    return {
      ok: false,
      method: 'host_insert_text',
      replaceExisting,
      error: 'workspace_browser_handle_not_found'
    };
  }

  try {
    if (primaryWindow && !primaryWindow.isDestroyed() && isWorkspaceBrowserViewActuallyAttached(handle)) {
      primaryWindow.setTopBrowserView(handle.view);
    }
    handle.view.webContents.focus();

    const platform = handle.binding.platform;
    const selectionState = await handle.view.webContents.executeJavaScript(
      `(async () => {
        const text = ${JSON.stringify(text)};
        const replaceExisting = ${replaceExisting ? 'true' : 'false'};
        const platform = ${JSON.stringify(platform)};
        const readComposerInjectionIntent = () => {
          const rawIntent = window.__kt4ComposerInjectionIntent;
          const requestedSource =
            rawIntent &&
            typeof rawIntent === 'object' &&
            typeof rawIntent.source === 'string' &&
            rawIntent.source.trim()
              ? rawIntent.source.trim()
              : 'runtime_bridge';
          return {
            requestedTargetKind:
              rawIntent && typeof rawIntent === 'object' && rawIntent.targetKind === 'native'
                ? 'native'
                : 'managed',
            requestedSource
          };
        };
        const updateComposerInjectionDebug = (targetKind, source) => {
          const diagnostics =
            platform === 'whatsapp'
              ? window.__kt4WhatsAppOutgoingSendDiagnostics
              : platform === 'telegram'
                ? window.__kt4TelegramManagedComposerDiagnostics
                : null;
          if (!diagnostics || typeof diagnostics !== 'object') {
            return;
          }
          try {
            diagnostics.lastReason = 'runtime_bridge_native_inject';
            diagnostics.lastUpdatedAt = new Date().toISOString();
            diagnostics.composerTargetKind = targetKind;
            diagnostics.managedComposerPresent =
              typeof diagnostics.managedComposerPresent === 'boolean'
                ? diagnostics.managedComposerPresent
                : targetKind === 'managed';
            diagnostics.lastInjectedSource = source;
            diagnostics.lastInjectedReplaceExisting = replaceExisting;
            diagnostics.lastInjectedTextCharCount = text.length;
          } catch (_error) {
            return;
          }
        };
        const resolveManagedComposerApply = () => {
          if (platform === 'whatsapp' && typeof window.__kt4ApplyWhatsAppManagedComposerText === 'function') {
            return window.__kt4ApplyWhatsAppManagedComposerText;
          }
          if (platform === 'telegram' && typeof window.__kt4ApplyTelegramManagedComposerText === 'function') {
            return window.__kt4ApplyTelegramManagedComposerText;
          }
          return null;
        };
        const { requestedTargetKind, requestedSource } = readComposerInjectionIntent();
        if (requestedTargetKind !== 'native') {
          const applyManagedComposerText = resolveManagedComposerApply();
          if (typeof applyManagedComposerText === 'function') {
            try {
              const managedResult = await Promise.resolve(
                applyManagedComposerText({
                  text,
                  replaceExisting,
                  source: requestedSource
                })
              );
              if (managedResult && managedResult.ok) {
                return {
                  ok: true,
                  mode: 'managed',
                  kind: 'managed',
                  requestedTargetKind,
                  requestedSource
                };
              }
              if (managedResult && managedResult.recoverable === false) {
                return {
                  ok: false,
                  reason: managedResult.reason || 'managed_composer_apply_failed',
                  requestedTargetKind,
                  requestedSource
                };
              }
            } catch (error) {
              return {
                ok: false,
                reason: error instanceof Error ? error.message : String(error),
                requestedTargetKind,
                requestedSource
              };
            }
          }
        }
        const fallbackSelectors = [
          '#editable-message-text',
          '#editable-message-text[contenteditable="true"][role="textbox"]',
          '#editable-message-text[contenteditable="plaintext-only"][role="textbox"]',
          '#editable-message-text[aria-label="Message"]',
          '#message-input-text [contenteditable="true"][role="textbox"]',
          '#message-input-text [contenteditable="plaintext-only"][role="textbox"]',
          '.Composer [contenteditable="true"][role="textbox"]',
          '.Composer [contenteditable="plaintext-only"][role="textbox"]',
          '.input-message-input[contenteditable="true"]',
          '.input-message-input[contenteditable="plaintext-only"]',
          '.input-message-input [contenteditable="true"][role="textbox"]',
          '.input-message-input [contenteditable="plaintext-only"][role="textbox"]',
          '[aria-label="Message"][contenteditable="true"]',
          '[aria-label="Message"][contenteditable="plaintext-only"]',
          '[contenteditable="true"][role="textbox"]',
          '[contenteditable="plaintext-only"][role="textbox"]',
          '#main footer [contenteditable="true"][role="textbox"]',
          '#main footer textarea',
          '#main footer input[type="text"]',
          'footer [contenteditable="true"][role="textbox"]',
          'footer textarea',
          'footer input[type="text"]'
        ];
        const resolveEditable = () => {
          const candidates = [];
          if (document.activeElement) {
            candidates.push(document.activeElement);
          }
          for (const selector of fallbackSelectors) {
            const matches = Array.from(document.querySelectorAll(selector));
            for (const match of matches) {
              candidates.push(match);
            }
          }
          return candidates.find((candidate) => {
            if (!(candidate instanceof HTMLElement)) {
              return false;
            }
            const rect = candidate.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) {
              return false;
            }
            return (
              candidate.isContentEditable ||
              candidate instanceof HTMLTextAreaElement ||
              candidate instanceof HTMLInputElement
            );
          });
        };
        let editable = resolveEditable();
        if (!(editable instanceof HTMLElement) && platform === 'telegram') {
          const startedAt = Date.now();
          while (!(editable instanceof HTMLElement) && Date.now() - startedAt < 1600) {
            await new Promise((resolve) => window.setTimeout(resolve, 80));
            editable = resolveEditable();
          }
        }
        if (!(editable instanceof HTMLElement)) {
          return {
            ok: false,
            reason: 'composer_not_found',
            requestedTargetKind,
            requestedSource
          };
        }
        editable.focus();
        if (editable instanceof HTMLTextAreaElement || editable instanceof HTMLInputElement) {
          if (replaceExisting && typeof editable.select === 'function') {
            editable.select();
          } else if (typeof editable.setSelectionRange === 'function') {
            const end = editable.value.length;
            editable.setSelectionRange(end, end);
          }
          updateComposerInjectionDebug('native', requestedSource);
          return {
            ok: true,
            mode: 'native',
            kind: editable.tagName.toLowerCase(),
            requestedTargetKind,
            requestedSource
          };
        }
        if (!editable.isContentEditable) {
          return {
            ok: false,
            reason: 'composer_not_editable',
            requestedTargetKind,
            requestedSource
          };
        }
        const selection = window.getSelection();
        if (!selection) {
          return {
            ok: false,
            reason: 'selection_unavailable',
            requestedTargetKind,
            requestedSource
          };
        }
        const range = document.createRange();
        range.selectNodeContents(editable);
        if (!replaceExisting) {
          range.collapse(false);
        }
        selection.removeAllRanges();
        selection.addRange(range);
        updateComposerInjectionDebug('native', requestedSource);
        return {
          ok: true,
          mode: 'native',
          kind: 'contenteditable',
          requestedTargetKind,
          requestedSource
        };
      })()`,
      true
    ) as
      | {
          ok?: boolean;
          reason?: string;
          mode?: 'managed' | 'native';
          kind?: string;
          requestedTargetKind?: 'managed' | 'native';
          requestedSource?: string;
        }
      | null;

    if (!selectionState?.ok) {
      return {
        ok: false,
        method: 'host_insert_text',
        replaceExisting,
        error: selectionState?.reason ?? 'composer_selection_prepare_failed'
      };
    }

    if (selectionState.mode === 'managed') {
      return {
        ok: true,
        method: 'host_insert_text',
        replaceExisting
      };
    }

    await handle.view.webContents.insertText(text);
    if (selectionState.mode === 'native' && selectionState.requestedSource) {
      await handle.view.webContents
        .executeJavaScript(
          `(() => {
            const source = ${JSON.stringify(selectionState.requestedSource)};
            const replaceExisting = ${replaceExisting ? 'true' : 'false'};
            const textLength = ${text.length};
            const diagnostics =
              ${JSON.stringify(platform)} === 'whatsapp'
                ? window.__kt4WhatsAppOutgoingSendDiagnostics
                : ${JSON.stringify(platform)} === 'telegram'
                  ? window.__kt4TelegramManagedComposerDiagnostics
                  : null;
            if (!diagnostics || typeof diagnostics !== 'object') {
              return false;
            }
            try {
              diagnostics.lastReason = 'runtime_bridge_native_inject';
              diagnostics.lastUpdatedAt = new Date().toISOString();
              diagnostics.composerTargetKind = 'native';
              diagnostics.lastInjectedSource = source;
              diagnostics.lastInjectedReplaceExisting = replaceExisting;
              diagnostics.lastInjectedTextCharCount = textLength;
              return true;
            } catch (_error) {
              return false;
            }
          })()`,
          true
        )
        .catch(() => undefined);
    }
    return {
      ok: true,
      method: 'host_insert_text',
      replaceExisting
    };
  } catch (error) {
    return {
      ok: false,
      method: 'host_insert_text',
      replaceExisting,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

async function triggerRuntimeQuickPhraseSend(request: RuntimeComposerTextInjectionRequestV1): Promise<{
  ok: boolean;
  method: 'managed_enter' | 'managed_button' | 'native_button' | 'host_quick_phrase_send';
  error?: string;
}> {
  const handle = resolveRuntimeWorkspaceBrowserViewHandle(request);
  if (!handle) {
    return {
      ok: false,
      method: 'host_quick_phrase_send',
      error: 'workspace_browser_handle_not_found'
    };
  }

  try {
    if (primaryWindow && !primaryWindow.isDestroyed() && isWorkspaceBrowserViewActuallyAttached(handle)) {
      primaryWindow.setTopBrowserView(handle.view);
    }
    handle.view.webContents.focus();

    const platform = handle.binding.platform;
    const result = await handle.view.webContents.executeJavaScript(
      `(async () => {
        const platform = ${JSON.stringify(platform)};
        const managedInputSelector =
          platform === 'telegram'
            ? 'textarea[data-kt4-telegram-managed-composer-input="true"]'
            : platform === 'whatsapp'
              ? 'textarea[data-kt4-managed-composer-input="true"]'
              : '';
        const managedButtonSelector =
          platform === 'telegram'
            ? 'button[data-kt4-telegram-managed-composer-send="true"]'
            : platform === 'whatsapp'
              ? 'button[data-kt4-managed-composer-send="true"]'
              : '';
        const managedInput = managedInputSelector ? document.querySelector(managedInputSelector) : null;
        if (managedInput instanceof HTMLTextAreaElement && String(managedInput.value || '').trim()) {
          managedInput.focus();
          const waitForManagedInputCleared = () =>
            new Promise((resolve) => {
              const startedAt = Date.now();
              const poll = () => {
                if (!document.contains(managedInput)) {
                  resolve({ ok: true, method: 'managed_enter' });
                  return;
                }
                if (!String(managedInput.value || '').trim()) {
                  resolve({ ok: true, method: 'managed_enter' });
                  return;
                }
                if (Date.now() - startedAt >= 4500) {
                  resolve({
                    ok: false,
                    method: 'managed_enter',
                    error: 'managed_composer_not_cleared_after_send'
                  });
                  return;
                }
                window.setTimeout(poll, 120);
              };
              poll();
            });
          const event = new KeyboardEvent('keydown', {
            key: 'Enter',
            code: 'Enter',
            keyCode: 13,
            which: 13,
            bubbles: true,
            cancelable: true
          });
          managedInput.dispatchEvent(event);
          return await waitForManagedInputCleared();
        }
        const managedButton = managedButtonSelector ? document.querySelector(managedButtonSelector) : null;
        if (
          managedButton instanceof HTMLButtonElement &&
          !managedButton.hidden &&
          !managedButton.disabled
        ) {
          managedButton.click();
          return { ok: true, method: 'managed_button' };
        }
        const isVisibleElement = (element) => {
          if (!(element instanceof HTMLElement)) {
            return false;
          }
          if (element.hidden) {
            return false;
          }
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        };
        const hasNonEmptyNativeComposer = () => {
          const composerSelectors = platform === 'telegram'
            ? [
                '#editable-message-text[contenteditable="true"][role="textbox"]',
                '#editable-message-text[contenteditable="plaintext-only"][role="textbox"]',
                '#message-input-text [contenteditable="true"][role="textbox"]',
                '#message-input-text [contenteditable="plaintext-only"][role="textbox"]',
                '.Composer [contenteditable="true"][role="textbox"]',
                '.Composer [contenteditable="plaintext-only"][role="textbox"]',
                '.input-message-input [contenteditable="true"][role="textbox"]',
                '.input-message-input [contenteditable="plaintext-only"][role="textbox"]'
              ]
            : [
                '#main footer [contenteditable="true"][role="textbox"]',
                '#main footer [contenteditable="plaintext-only"][role="textbox"]',
                '#main footer [data-testid="conversation-compose-box-input"]',
                'footer [contenteditable="true"][role="textbox"]',
                'footer [contenteditable="plaintext-only"][role="textbox"]',
                'footer [data-testid="conversation-compose-box-input"]'
              ];
          return composerSelectors
            .map((selector) => document.querySelector(selector))
            .some((composer) => {
              if (!isVisibleElement(composer)) {
                return false;
              }
              if (composer instanceof HTMLTextAreaElement || composer instanceof HTMLInputElement) {
                return String(composer.value || '').trim().length > 0;
              }
              return String(composer.textContent || '').trim().length > 0;
            });
        };
        const waitForNativeComposerCleared = () =>
          new Promise((resolve) => {
            const startedAt = Date.now();
            const poll = () => {
              if (!hasNonEmptyNativeComposer()) {
                resolve({ ok: true, method: 'native_button' });
                return;
              }
              if (Date.now() - startedAt >= 4500) {
                resolve({
                  ok: false,
                  method: 'native_button',
                  error: 'native_composer_not_cleared_after_send'
                });
                return;
              }
              window.setTimeout(poll, 120);
            };
            poll();
          });
        const normalizeNativeButtonSource = (button) => [
          button && button.getAttribute ? button.getAttribute('aria-label') || '' : '',
          button && button.getAttribute ? button.getAttribute('title') || '' : '',
          button && button.getAttribute ? button.getAttribute('data-testid') || '' : '',
          button && button.getAttribute ? button.getAttribute('id') || '' : '',
          button instanceof HTMLElement ? String(button.getAttribute('class') || '') : '',
          button instanceof HTMLElement ? String(button.textContent || '').replace(/\\s+/g, ' ').trim() : ''
        ].join(' ').toLowerCase();
        const hasVisibleSendIcon = (button) => {
          if (!(button instanceof HTMLElement)) {
            return false;
          }
          const iconSelector = platform === 'telegram'
            ? '.icon-send, [class*="icon-send"]'
            : 'span[data-icon*="send" i], [class*="send" i]';
          return Array.from(button.querySelectorAll(iconSelector)).some((icon) => {
            if (!(icon instanceof HTMLElement)) {
              return false;
            }
            const rect = icon.getBoundingClientRect();
            const style = window.getComputedStyle(icon);
            const opacity = Number.parseFloat(style.opacity || '1');
            return rect.width > 0 &&
              rect.height > 0 &&
              style.display !== 'none' &&
              style.visibility !== 'hidden' &&
              Number.isFinite(opacity) &&
              opacity > 0.5;
          });
        };
        const isDisallowedNativeButtonSource = (source) =>
          /search|attach|attachment|emoji|voice|record|microphone|mic|audio|camera|schedule|cancel|close|back|edit|sticker|plus|menu/.test(source);
        const hasExplicitSendSource = (source) =>
          /\\bsend\\b|发送|send-message|btn-send|paper-?plane|wds-ic-send-filled/.test(source);
        const isSafeNativeSendButton = (button) => {
          if (!(button instanceof HTMLElement) || !isVisibleElement(button)) {
            return false;
          }
          if (button instanceof HTMLButtonElement && button.disabled) {
            return false;
          }
          const source = normalizeNativeButtonSource(button);
          if (isDisallowedNativeButtonSource(source)) {
            return false;
          }
          if (hasExplicitSendSource(source)) {
            return true;
          }
          return platform !== 'telegram' && hasVisibleSendIcon(button);
        };
        const waitForSafeNativeSendButton = () =>
          new Promise((resolve) => {
            const startedAt = Date.now();
            const poll = () => {
              if (!hasNonEmptyNativeComposer()) {
                resolve(null);
                return;
              }
              for (const selector of nativeButtonSelectors) {
                const button = document.querySelector(selector);
                if (isSafeNativeSendButton(button)) {
                  resolve(button);
                  return;
                }
              }
              if (Date.now() - startedAt >= 1600) {
                resolve(null);
                return;
              }
              window.setTimeout(poll, 80);
            };
            poll();
          });
        const nativeButtonSelectors = platform === 'telegram'
          ? [
              'button[aria-label="Send Message"]',
              'button[aria-label="Send"]',
              'button[aria-label="发送"]',
              '.btn-send',
              'button[title="Send"]',
              'button[title="发送"]',
              'button:has([data-icon*="send" i])',
              'button:has(.icon-send)',
              '.Button:has(.icon-send)'
            ]
          : [
              '#main footer button[aria-label="Send"]',
              '#main footer button[aria-label="发送"]',
              '#main footer button:has(span[data-icon="wds-ic-send-filled"])',
              '#main footer button:has(span[data-icon*="send" i])',
              '#main footer [role="button"][aria-label="Send"]',
              '#main footer [role="button"][aria-label="发送"]',
              'footer button[aria-label="Send"]',
              'footer button[aria-label="发送"]',
              'footer button:has(span[data-icon="wds-ic-send-filled"])',
              'footer button:has(span[data-icon*="send" i])'
            ];
        const nativeButton = await waitForSafeNativeSendButton();
        if (nativeButton instanceof HTMLElement) {
          nativeButton.click();
          return await waitForNativeComposerCleared();
        }
        return { ok: false, method: 'host_quick_phrase_send', error: 'composer_send_target_not_found' };
      })()`,
      true
    ) as { ok?: boolean; method?: 'managed_enter' | 'managed_button' | 'native_button' | 'host_quick_phrase_send'; error?: string } | null;

    return {
      ok: result?.ok === true,
      method: result?.method ?? 'host_quick_phrase_send',
      ...(result?.error ? { error: result.error } : {})
    };
  } catch (error) {
    return {
      ok: false,
      method: 'host_quick_phrase_send',
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

async function activatePlatformRuntimeInstance(args: {
  userId: string;
  platform: string;
  instanceId?: string | null;
}) {
  const snapshot = await localPersistenceRuntime.activatePlatformInstance(args);

  if (!args.instanceId) {
    if (isRuntimePlatform(args.platform)) {
      await closeRuntimeWindow(args.platform);
    }
    return snapshot;
  }

  const instance = localPersistenceRuntime.resolvePlatformInstance({
    userId: args.userId,
    instanceId: args.instanceId
  });
  if (!instance) {
    throw new Error(`platform_instance_not_found:${args.instanceId}`);
  }

  if (!isRuntimePlatform(instance.platform)) {
    return snapshot;
  }

  if (shouldUseWorkspacePageRuntime(instance.platform)) {
    await closeRuntimeWindow(instance.platform);
    return localPersistenceRuntime.snapshot();
  }

  await closeRuntimeWindow(instance.platform);
  await ensureRuntimeWindow(createRuntimeWindowBinding(instance));
  return localPersistenceRuntime.snapshot();
}

function buildPrimaryWindowState(window: BrowserWindow): DesktopWindowState {
  return {
    platform: process.platform,
    isMaximized: window.isMaximized(),
    isMaximizable: window.isMaximizable(),
    isFullScreen: window.isFullScreen(),
    isFocused: window.isFocused(),
    isAlwaysOnTop: window.isAlwaysOnTop()
  };
}

function emitPrimaryWindowState(window: BrowserWindow) {
  if (window.isDestroyed() || window.webContents.isDestroyed()) {
    return;
  }

  sendDesktopChannel(window.webContents, 'kt4-window:state-changed', buildPrimaryWindowState(window));
}

const LOGIN_WINDOW_SIZE = {
  width: 1360,
  height: 820,
  minWidth: 1360,
  minHeight: 720
} as const;

const WORKSPACE_WINDOW_SIZE = {
  width: 1360,
  height: 820,
  minWidth: 1360,
  minHeight: 720
} as const;

function resolvePrimaryWindowSizing(authenticated: boolean) {
  return authenticated ? WORKSPACE_WINDOW_SIZE : LOGIN_WINDOW_SIZE;
}

function resolveMainWindowOptions(): BrowserWindowConstructorOptions {
  const sizing = resolvePrimaryWindowSizing(authRuntime.snapshot().status === 'authenticated');
  const iconPath = resolveDesktopRuntimeIconPath();
  const baseOptions: BrowserWindowConstructorOptions = {
    width: sizing.width,
    height: sizing.height,
    minWidth: sizing.minWidth,
    minHeight: sizing.minHeight,
    resizable: Boolean(authRuntime.snapshot().status === 'authenticated'),
    maximizable: Boolean(authRuntime.snapshot().status === 'authenticated'),
    fullscreenable: Boolean(authRuntime.snapshot().status === 'authenticated'),
    title: resolveDesktopAppTitle(),
    autoHideMenuBar: true,
    backgroundColor: '#ffffff',
    ...(iconPath ? { icon: iconPath } : {}),
    webPreferences: {
      preload: resolvePreloadEntry(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webviewTag: true
    }
  };

  if (process.platform === 'darwin') {
    return {
      ...baseOptions,
      frame: false
    };
  }

  if (process.platform === 'win32') {
    return {
      ...baseOptions,
      frame: false
    };
  }

  return baseOptions;
}

function applyPrimaryWindowSizingForAuthState(window: BrowserWindow | null | undefined, authenticated: boolean) {
  if (!window || window.isDestroyed()) {
    return;
  }

  const sizing = resolvePrimaryWindowSizing(authenticated);
  const lockedToLoginSize = !authenticated;
  if (lockedToLoginSize && window.isFullScreen()) {
    window.setFullScreen(false);
  }
  if (lockedToLoginSize && window.isMaximized()) {
    window.unmaximize();
  }
  window.setResizable(!lockedToLoginSize);
  window.setMaximizable(!lockedToLoginSize);
  window.setFullScreenable(!lockedToLoginSize);
  if (!lockedToLoginSize && window.isMaximized()) {
    emitPrimaryWindowState(window);
    return;
  }

  window.setMinimumSize(sizing.minWidth, sizing.minHeight);
  const [currentWidth, currentHeight] = window.getSize();
  if (currentWidth === sizing.width && currentHeight === sizing.height) {
    return;
  }

  window.setSize(sizing.width, sizing.height, true);
  window.center();
  emitPrimaryWindowState(window);
}


function resolveMainWindowAlwaysOnTopPreference() {
  return localPersistenceRuntime.snapshot().workspacePreference?.mainWindowAlwaysOnTop === true;
}

function applyPrimaryWindowAlwaysOnTopForAuthState(window: BrowserWindow | null | undefined, authenticated: boolean) {
  if (!window || window.isDestroyed()) {
    return;
  }

  const shouldBeAlwaysOnTop = authenticated && resolveMainWindowAlwaysOnTopPreference();
  if (window.isAlwaysOnTop() !== shouldBeAlwaysOnTop) {
    window.setAlwaysOnTop(shouldBeAlwaysOnTop);
  }
  emitPrimaryWindowState(window);
}

async function setPrimaryWindowAlwaysOnTop(enabled: boolean, persist: boolean) {
  const authSnapshot = authRuntime.snapshot();
  const authenticated = authSnapshot.status === 'authenticated' && Boolean(authSnapshot.userId);
  const nextEnabled = authenticated && enabled === true;

  if (primaryWindow && !primaryWindow.isDestroyed() && primaryWindow.isAlwaysOnTop() !== nextEnabled) {
    primaryWindow.setAlwaysOnTop(nextEnabled);
  }

  if (persist && authenticated) {
    await localPersistenceRuntime.setWorkspacePreference({
      userId: authSnapshot.userId,
      mainWindowAlwaysOnTop: nextEnabled
    });
  }

  if (primaryWindow && !primaryWindow.isDestroyed()) {
    emitPrimaryWindowState(primaryWindow);
    return buildPrimaryWindowState(primaryWindow);
  }

  return {
    platform: process.platform,
    isMaximized: false,
    isMaximizable: false,
    isFullScreen: false,
    isFocused: false,
    isAlwaysOnTop: false
  };
}

async function createMainWindow(): Promise<BrowserWindow> {
  const mainWindow = new BrowserWindow(resolveMainWindowOptions());
  registerWorkspaceZoomShortcutHandler(mainWindow.webContents);

  console.info('[main-window] created', {
    id: mainWindow.id,
    visible: mainWindow.isVisible(),
    minimized: mainWindow.isMinimized(),
    destroyed: mainWindow.isDestroyed()
  });

  mainWindow.webContents.on('did-finish-load', () => {
    console.info('[main-window] did-finish-load', {
      id: mainWindow.id,
      url: mainWindow.webContents.getURL(),
      visible: mainWindow.isVisible()
    });
    emitPrimaryWindowState(mainWindow);
  });

  mainWindow.webContents.on(
    'did-fail-load',
    (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
      console.error('[main-window] did-fail-load', {
        id: mainWindow.id,
        errorCode,
        errorDescription,
        validatedURL,
        isMainFrame
      });
    }
  );

  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    console.error('[main-window] render-process-gone', {
      id: mainWindow.id,
      reason: details.reason,
      exitCode: details.exitCode
    });
  });

  mainWindow.webContents.on('unresponsive', () => {
    console.warn('[main-window] unresponsive', {
      id: mainWindow.id
    });
  });

  mainWindow.once('ready-to-show', () => {
    console.info('[main-window] ready-to-show', {
      id: mainWindow.id,
      visible: mainWindow.isVisible(),
      minimized: mainWindow.isMinimized()
    });
  });

  mainWindow.on('show', () => {
    console.info('[main-window] show', {
      id: mainWindow.id,
      visible: mainWindow.isVisible()
    });
  });

  mainWindow.on('hide', () => {
    console.warn('[main-window] hide', {
      id: mainWindow.id
    });
  });

  try {
    console.info('[main-window] load-renderer:start', {
      id: mainWindow.id,
      entry: resolveRendererEntry(),
      devUrl: process.env.KT4_RENDERER_DEV_URL ?? null
    });
    await loadRendererWindow(mainWindow);
    console.info('[main-window] load-renderer:resolved', {
      id: mainWindow.id,
      url: mainWindow.webContents.getURL()
    });
  } catch (error) {
    console.error('[main-window] load-renderer:failed', {
      id: mainWindow.id,
      error: error instanceof Error ? error.message : String(error)
    });
    throw error;
  }

  if (!mainWindow.isDestroyed()) {
    applyPrimaryWindowAlwaysOnTopForAuthState(mainWindow, authRuntime.snapshot().status === 'authenticated');
    if (mainWindow.isMinimized()) {
      mainWindow.restore();
    }
    mainWindow.show();
    mainWindow.focus();
    console.info('[main-window] show-focus-applied', {
      id: mainWindow.id,
      visible: mainWindow.isVisible(),
      focused: mainWindow.isFocused()
    });
  }

  primaryWindow = mainWindow;

  mainWindow.on('closed', () => {
    if (primaryWindow === mainWindow) {
      primaryWindow = null;
    }
    if (!isQuitting) {
      void disposeWorkspaceBrowserViews('primary_window_closed', { source: 'main_window_closed' });
      void googleLocalTranslationSurfaceManager.destroy().catch(() => undefined);
    }
  });

  mainWindow.on('maximize', () => {
    emitPrimaryWindowState(mainWindow);
  });
  mainWindow.on('unmaximize', () => {
    emitPrimaryWindowState(mainWindow);
  });
  mainWindow.on('enter-full-screen', () => {
    emitPrimaryWindowState(mainWindow);
  });
  mainWindow.on('leave-full-screen', () => {
    emitPrimaryWindowState(mainWindow);
  });
  mainWindow.on('focus', () => {
    emitPrimaryWindowState(mainWindow);
  });
  mainWindow.on('blur', () => {
    emitPrimaryWindowState(mainWindow);
  });

  mainWindow.on('close', (event) => {
    if (isQuitting) {
      return;
    }

    event.preventDefault();
    void handlePrimaryWindowClose(mainWindow);
  });

  return mainWindow;
}


async function createMainWindowOnce(): Promise<BrowserWindow> {
  if (primaryWindow && !primaryWindow.isDestroyed()) {
    return primaryWindow;
  }
  if (mainWindowCreateInFlight) {
    return mainWindowCreateInFlight;
  }

  mainWindowCreateInFlight = createMainWindow().finally(() => {
    mainWindowCreateInFlight = null;
  });
  return mainWindowCreateInFlight;
}

function focusApplicationEntryWindow() {
  if (primaryWindow && !primaryWindow.isDestroyed()) {
    focusPrimaryWindow();
    return;
  }
  focusStartupWindow();
}

function focusPrimaryWindow() {
  if (!primaryWindow || primaryWindow.isDestroyed()) {
    return;
  }

  if (primaryWindow.isMinimized()) {
    primaryWindow.restore();
  }
  primaryWindow.show();
  primaryWindow.focus();
}

function scheduleForcedExit(source: string) {
  if (forceExitTimer) {
    return;
  }

  forceExitTimer = setTimeout(() => {
    console.warn('[app] forcing exit after shutdown timeout', { source });
    app.exit(0);
  }, FORCE_EXIT_AFTER_MS);
  forceExitTimer.unref?.();
}

function registerInstallerShutdownListenerOnce() {
  if (installerShutdownListener || process.platform !== 'win32') {
    return;
  }

  try {
    installerShutdownListener = startInstallerShutdownListener({
      logger: console,
      onShutdown: (request) => {
        console.info('[installer-shutdown] shutdown requested', request);
        void exitApplication('installer_shutdown');
      }
    });
  } catch (error) {
    console.warn('[installer-shutdown] listener setup failed', {
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

async function runShutdownCleanup(source: string) {
  if (shutdownCleanupPromise) {
    return shutdownCleanupPromise;
  }

  shutdownCleanupPromise = (async () => {
    try {
      await installerShutdownListener?.close();
      installerShutdownListener = null;
    } catch {
      // best effort
    }

    try {
      await disposeWorkspaceBrowserViews('app_shutdown', { source });
    } catch {
      // best effort
    }

    try {
      await closeAllRuntimeWindows();
    } catch {
      // best effort
    }

    try {
      await googleLocalTranslationSurfaceManager.destroy();
    } catch {
      // best effort
    }

    try {
      runtimeControlRuntime.stop();
    } catch {
      // best effort
    }

    try {
      await runtime.stop();
    } catch {
      // best effort
    }
  })().finally(() => {
    isShutdownCleanupComplete = true;
  });

  return shutdownCleanupPromise;
}

function closeApplicationWindows() {
  const windows = BrowserWindow.getAllWindows().filter((window) => !window.isDestroyed());
  if (windows.length === 0) {
    app.quit();
    return;
  }

  for (const window of windows) {
    window.close();
  }
}

async function exitApplication(source = 'exit_application') {
  isQuitting = true;
  isHandlingPrimaryWindowClose = false;
  scheduleForcedExit(source);

  await runShutdownCleanup(source);
  closeApplicationWindows();
}

async function handlePrimaryWindowClose(mainWindow: BrowserWindow) {
  if (isQuitting || isHandlingPrimaryWindowClose) {
    return;
  }

  const authSnapshot = authRuntime.snapshot();

  if (authSnapshot.status !== 'authenticated') {
    await exitApplication();
    return;
  }

  isHandlingPrimaryWindowClose = true;
  try {
    const { response } = await dialog.showMessageBox(mainWindow, {
      type: 'question',
      buttons: ['取消', '退出'],
      defaultId: 1,
      cancelId: 0,
      noLink: true,
      title: resolveDesktopAppTitle(authSnapshot),
      message: `确认退出${resolveDesktopAppTitle(authSnapshot)}？`,
      detail: '当前已登录，退出后会关闭桌面客户端。'
    });

    if (response === 1) {
      await exitApplication();
    }
  } finally {
    if (!isQuitting) {
      isHandlingPrimaryWindowClose = false;
    }
  }
}

function settleLanguagePickerWindow(value: string | null) {
  const currentHandle = languagePickerWindowHandle;
  if (!currentHandle) {
    return;
  }

  if (!currentHandle.settled) {
    currentHandle.settled = true;
    currentHandle.resolve(value);
  }

  if (!currentHandle.window.isDestroyed()) {
    currentHandle.window.close();
  }

  if (languagePickerWindowHandle === currentHandle) {
    languagePickerWindowHandle = null;
  }
}

function settlePlatformPortDialogWindow(value: DesktopPlatformPortDialogResultV1 | null) {
  const currentHandle = platformPortDialogWindowHandle;
  if (!currentHandle) {
    return;
  }

  if (!currentHandle.settled) {
    currentHandle.settled = true;
    currentHandle.resolve(value);
  }

  if (!currentHandle.window.isDestroyed()) {
    currentHandle.window.close();
  }

  if (platformPortDialogWindowHandle === currentHandle) {
    platformPortDialogWindowHandle = null;
  }
}

function closeLoginProxySettingsWindow() {
  const currentHandle = loginProxySettingsWindowHandle;
  if (!currentHandle) {
    return;
  }

  if (!currentHandle.window.isDestroyed()) {
    currentHandle.window.close();
  }

  if (loginProxySettingsWindowHandle === currentHandle) {
    loginProxySettingsWindowHandle = null;
  }
}

function closeAnnouncementsPanelWindow() {
  const currentHandle = announcementsPanelWindowHandle;
  if (!currentHandle) {
    return;
  }

  if (!currentHandle.window.isDestroyed()) {
    currentHandle.window.close();
  }

  if (announcementsPanelWindowHandle === currentHandle) {
    announcementsPanelWindowHandle = null;
  }
}

function closeAnnouncementDetailWindow() {
  const currentHandle = announcementDetailWindowHandle;
  if (!currentHandle) {
    return;
  }

  if (!currentHandle.window.isDestroyed()) {
    currentHandle.window.close();
  }

  if (announcementDetailWindowHandle === currentHandle) {
    announcementDetailWindowHandle = null;
  }
}

function closeRegisterAccountWindow() {
  const currentHandle = registerAccountWindowHandle;
  if (!currentHandle) {
    return;
  }

  if (!currentHandle.window.isDestroyed()) {
    currentHandle.window.close();
  }

  if (registerAccountWindowHandle === currentHandle) {
    registerAccountWindowHandle = null;
  }
}

function closeNetworkLogWindow() {
  const currentHandle = networkLogWindowHandle;
  if (!currentHandle) {
    return;
  }

  if (!currentHandle.window.isDestroyed()) {
    currentHandle.window.close();
  }

  if (networkLogWindowHandle === currentHandle) {
    networkLogWindowHandle = null;
  }
}

function closeAppUpdateWindow() {
  const currentHandle = appUpdateWindowHandle;
  if (!currentHandle) {
    return;
  }

  if (!currentHandle.window.isDestroyed()) {
    currentHandle.window.close();
  }

  if (appUpdateWindowHandle === currentHandle) {
    appUpdateWindowHandle = null;
  }
}

function closeSupportFeedbackWindow() {
  const currentHandle = supportFeedbackWindowHandle;
  if (!currentHandle) {
    return;
  }

  if (!currentHandle.window.isDestroyed()) {
    currentHandle.window.close();
  }

  if (supportFeedbackWindowHandle === currentHandle) {
    supportFeedbackWindowHandle = null;
  }
}

function closeDuplicateFanDetectionWindow() {
  const currentHandle = duplicateFanDetectionWindowHandle;
  if (!currentHandle) {
    return;
  }

  if (!currentHandle.window.isDestroyed()) {
    currentHandle.window.close();
  }

  if (duplicateFanDetectionWindowHandle === currentHandle) {
    duplicateFanDetectionWindowHandle = null;
  }
}

function closeWhatsAppDuplicateFanDetailWindow() {
  const currentHandle = whatsAppDuplicateFanDetailWindowHandle;
  if (!currentHandle) {
    return;
  }

  if (!currentHandle.window.isDestroyed()) {
    currentHandle.window.close();
  }

  if (whatsAppDuplicateFanDetailWindowHandle === currentHandle) {
    whatsAppDuplicateFanDetailWindowHandle = null;
  }
}

function closeQuickPhraseEditWindow() {
  const currentHandle = quickPhraseEditWindowHandle;
  if (!currentHandle) {
    return;
  }

  if (!currentHandle.window.isDestroyed()) {
    currentHandle.window.close();
  }

  if (quickPhraseEditWindowHandle === currentHandle) {
    quickPhraseEditWindowHandle = null;
  }
}

function normalizePlatformAutoRestorePromptResult(
  result: PlatformAutoRestorePromptWindowResult | PlatformAutoRestorePromptAction
): PlatformAutoRestorePromptWindowResult {
  if (typeof result === 'string') {
    return { action: result };
  }
  const action: PlatformAutoRestorePromptAction =
    result.action === 'restore' || result.action === 'closed' ? result.action : 'later';
  const selectedInstanceIds = Array.isArray(result.selectedInstanceIds)
    ? Array.from(new Set(result.selectedInstanceIds.filter((item) => typeof item === 'string' && item.trim()).map((item) => item.trim())))
    : undefined;
  const normalizeCount = (value: unknown) =>
    typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : undefined;
  return {
    action,
    selectedInstanceIds,
    completedInPrompt: Boolean(result.completedInPrompt),
    successCount: normalizeCount(result.successCount),
    failedCount: normalizeCount(result.failedCount),
    skippedCount: normalizeCount(result.skippedCount),
    unconfirmedCount: normalizeCount(result.unconfirmedCount)
  };
}

function settlePlatformAutoRestorePromptWindow(result: PlatformAutoRestorePromptWindowResult | PlatformAutoRestorePromptAction) {
  const currentHandle = platformAutoRestorePromptWindowHandle;
  if (!currentHandle) {
    return;
  }
  const normalizedResult = normalizePlatformAutoRestorePromptResult(result);

  if (!currentHandle.settled) {
    currentHandle.settled = true;
    currentHandle.resolve(normalizedResult);
  }

  if (!currentHandle.window.isDestroyed()) {
    currentHandle.window.close();
  }

  if (platformAutoRestorePromptWindowHandle === currentHandle) {
    platformAutoRestorePromptWindowHandle = null;
  }
}

function closePlatformAutoRestorePromptWindow() {
  settlePlatformAutoRestorePromptWindow('later');
}

function syncSupportFeedbackWindowTheme(theme: DesktopWindowTheme) {
  const currentHandle = supportFeedbackWindowHandle;
  if (!currentHandle || currentHandle.window.isDestroyed()) {
    return;
  }

  currentHandle.theme = theme;
  currentHandle.window.setBackgroundColor(theme === 'light' ? '#fff9ec' : '#171717');
  currentHandle.window.webContents.send('kt4-desktop:support-feedback-theme-changed', { theme });
}

function syncAppUpdateWindowTheme(theme: DesktopWindowTheme) {
  const currentHandle = appUpdateWindowHandle;
  if (!currentHandle || currentHandle.window.isDestroyed()) {
    return;
  }

  currentHandle.theme = theme;
  currentHandle.window.setBackgroundColor(theme === 'light' ? '#fff9ec' : '#171717');
  currentHandle.window.webContents.send('kt4-desktop:app-update-theme-changed', { theme });
}

function syncDuplicateFanDetectionWindowTheme(theme: DesktopWindowTheme) {
  const currentHandle = duplicateFanDetectionWindowHandle;
  if (!currentHandle || currentHandle.window.isDestroyed()) {
    return;
  }

  currentHandle.theme = theme;
  currentHandle.window.setBackgroundColor(theme === 'light' ? '#fff9ec' : '#171717');
  currentHandle.window.webContents.send('kt4-desktop:duplicate-fan-detection-theme-changed', { theme });
}

function syncWhatsAppDuplicateFanDetailWindowTheme(theme: DesktopWindowTheme) {
  const currentHandle = whatsAppDuplicateFanDetailWindowHandle;
  if (!currentHandle || currentHandle.window.isDestroyed()) {
    return;
  }

  currentHandle.theme = theme;
  currentHandle.window.setBackgroundColor(theme === 'light' ? '#fff9ec' : '#171717');
  currentHandle.window.webContents.send('kt4-desktop:whatsapp-duplicate-fan-detail-theme-changed', { theme });
}

function syncQuickPhraseEditWindowTheme(theme: DesktopWindowTheme) {
  const currentHandle = quickPhraseEditWindowHandle;
  if (!currentHandle || currentHandle.window.isDestroyed()) {
    return;
  }

  currentHandle.theme = theme;
  currentHandle.payload = {
    ...currentHandle.payload,
    theme
  };
  currentHandle.window.setBackgroundColor(theme === 'light' ? '#fff9ec' : '#171717');
  currentHandle.window.webContents.send('kt4-desktop:quick-phrase-edit-window-theme-changed', { theme });
}

function syncPlatformAutoRestorePromptWindowTheme(theme: DesktopWindowTheme) {
  const currentHandle = platformAutoRestorePromptWindowHandle;
  if (!currentHandle || currentHandle.window.isDestroyed()) {
    return;
  }

  currentHandle.theme = theme;
  currentHandle.payload = {
    ...currentHandle.payload,
    theme
  };
  currentHandle.window.setBackgroundColor(theme === 'light' ? '#fff9ec' : '#171717');
  currentHandle.window.webContents.send('kt4-desktop:platform-auto-restore-prompt-theme-changed', { theme });
}

function broadcastQuickPhraseSaved(phrase: QuickPhraseV1) {
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) {
      sendDesktopChannel(window.webContents, 'kt4-desktop:quick-phrase-saved', { phrase });
    }
  }
}

function resizeAnnouncementsPanelWindow(height: number) {
  const currentHandle = announcementsPanelWindowHandle;
  if (!currentHandle || currentHandle.window.isDestroyed()) {
    return;
  }

  const nextHeight = Math.max(160, Math.min(620, Math.ceil(height)));
  const currentBounds = currentHandle.window.getBounds();
  if (currentBounds.height === nextHeight) {
    return;
  }

  currentHandle.window.setBounds({
    ...currentBounds,
    height: nextHeight
  });
}

function resizeAnnouncementDetailWindow(height: number) {
  const currentHandle = announcementDetailWindowHandle;
  if (!currentHandle || currentHandle.window.isDestroyed()) {
    return;
  }

  const nextHeight = Math.max(220, Math.min(620, Math.ceil(height)));
  const currentBounds = currentHandle.window.getBounds();
  if (currentBounds.height === nextHeight) {
    return;
  }

  currentHandle.window.setBounds({
    ...currentBounds,
    height: nextHeight
  });
}

async function openLanguagePickerWindow(
  args: {
    locale: DesktopBrandLocale;
    field: 'account' | 'customer' | 'defaultCustomer' | 'ui';
    selectedValue?: string | null;
    theme?: DesktopWindowTheme;
  },
  parentWindow?: BrowserWindow | null,
  options?: {
    presentation?: 'modal' | 'window';
  }
) {
  const resolvedParent = parentWindow && !parentWindow.isDestroyed() ? parentWindow : primaryWindow;
  if (!resolvedParent || resolvedParent.isDestroyed()) {
    throw new Error('main_window_unavailable');
  }

  if (languagePickerWindowHandle) {
    settleLanguagePickerWindow(null);
  }

  const isUiLanguagePicker = args.field === 'ui';
  const presentation = options?.presentation === 'window' ? 'window' : 'modal';
  const theme = args.theme ? resolveDesktopWindowTheme(args.theme) : undefined;

  return new Promise<string | null>((resolve) => {
    const modalWindow = createThemedChildWindow({
      parent: resolvedParent,
      modal: presentation === 'modal',
      frame: false,
      transparent: true,
      resizable: true,
      skipTaskbar: presentation === 'window',
      alwaysOnTop: presentation === 'window',
      width: isUiLanguagePicker ? 760 : 980,
      height: isUiLanguagePicker ? 460 : 640,
      minWidth: isUiLanguagePicker ? 680 : 820,
      minHeight: isUiLanguagePicker ? 380 : 520
    });

    const handle: LanguagePickerWindowHandle = {
      window: modalWindow,
      resolve,
      settled: false
    };
    languagePickerWindowHandle = handle;

    modalWindow.on('closed', () => {
      if (languagePickerWindowHandle === handle) {
        languagePickerWindowHandle = null;
      }
      if (!handle.settled) {
        handle.settled = true;
        resolve(null);
      }
    });

    modalWindow.once('ready-to-show', () => {
      if (presentation === 'window') {
        centerChildWindowInParent(modalWindow, resolvedParent, 0);
      }
      modalWindow.show();
      modalWindow.focus();
    });

    void loadRendererWindow(modalWindow, buildThemedRendererQuery({
      modal: 'language-picker',
      locale: args.locale,
      field: args.field,
      selected: args.selectedValue?.trim() ?? '',
      uiLanguages: isUiLanguagePicker ? buildClientUiLanguagePickerQueryPayload() : ''
    }, theme)).catch((error) => {
      if (!handle.settled) {
        handle.settled = true;
        resolve(null);
      }
      if (!modalWindow.isDestroyed()) {
        modalWindow.destroy();
      }
      if (languagePickerWindowHandle === handle) {
        languagePickerWindowHandle = null;
      }
      console.error('[language-picker] failed to load modal window', error);
    });
  });
}

async function openLoginProxySettingsWindow(
  args: { locale: DesktopBrandLocale; theme?: DesktopWindowTheme; panel?: ProxySettingsWindowPanel },
  parentWindow?: BrowserWindow | null
) {
  const resolvedParent = parentWindow && !parentWindow.isDestroyed() ? parentWindow : primaryWindow;
  if (!resolvedParent || resolvedParent.isDestroyed()) {
    throw new Error('main_window_unavailable');
  }
  const panel = resolveProxySettingsWindowPanel(args.panel);
  const isLoginProxyPanel = panel === 'login-proxy';

  if (loginProxySettingsWindowHandle) {
    if (
      loginProxySettingsWindowHandle.locale === args.locale &&
      loginProxySettingsWindowHandle.panel === panel &&
      !loginProxySettingsWindowHandle.window.isDestroyed()
    ) {
      loginProxySettingsWindowHandle.window.show();
      loginProxySettingsWindowHandle.window.focus();
      return;
    }
    closeLoginProxySettingsWindow();
  }

  const theme = args.theme ? resolveDesktopWindowTheme(args.theme) : undefined;
  const windowBackgroundColor = theme === 'light' ? '#fff9ec' : '#171717';
  const proxyWindow = createThemedChildWindow({
    parent: resolvedParent,
    modal: isLoginProxyPanel,
    frame: false,
    transparent: false,
    roundedCorners: true,
    hasShadow: true,
    resizable: false,
    movable: true,
    skipTaskbar: true,
    alwaysOnTop: false,
    width: 780,
    height: panel === 'business-dns' ? 560 : 700,
    minWidth: 720,
    minHeight: panel === 'business-dns' ? 520 : 640,
    backgroundColor: windowBackgroundColor,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    title: resolveDesktopAppTitle()
  });

  const handle: LoginProxySettingsWindowHandle = {
    window: proxyWindow,
    locale: args.locale,
    panel
  };
  loginProxySettingsWindowHandle = handle;

  proxyWindow.on('closed', () => {
    if (loginProxySettingsWindowHandle === handle) {
      loginProxySettingsWindowHandle = null;
    }
  });

  proxyWindow.once('ready-to-show', () => {
    if (!proxyWindow.isDestroyed() && !resolvedParent.isDestroyed()) {
      centerChildWindowInParent(proxyWindow, resolvedParent, 0);
      proxyWindow.show();
      proxyWindow.focus();
    }
  });

  void loadRendererWindow(proxyWindow, buildThemedRendererQuery({
    modal: 'login-proxy-settings',
    locale: args.locale,
    panel
  }, theme)).catch((error) => {
    if (!proxyWindow.isDestroyed()) {
      proxyWindow.destroy();
    }
    if (loginProxySettingsWindowHandle === handle) {
      loginProxySettingsWindowHandle = null;
    }
    console.error('[login-proxy-settings] failed to load proxy settings window', error);
  });
}

async function openSupportFeedbackWindow(
  args: { locale: DesktopBrandLocale; theme?: DesktopWindowTheme },
  parentWindow?: BrowserWindow | null
) {
  const resolvedParent = parentWindow && !parentWindow.isDestroyed() ? parentWindow : primaryWindow;
  if (!resolvedParent || resolvedParent.isDestroyed()) {
    throw new Error('main_window_unavailable');
  }

  const theme = resolveDesktopWindowTheme(args.theme ?? workspaceRuntimeTheme);

  if (supportFeedbackWindowHandle) {
    if (
      supportFeedbackWindowHandle.locale === args.locale &&
      !supportFeedbackWindowHandle.window.isDestroyed()
    ) {
      if (supportFeedbackWindowHandle.theme !== theme) {
        syncSupportFeedbackWindowTheme(theme);
      }
      supportFeedbackWindowHandle.window.show();
      supportFeedbackWindowHandle.window.focus();
      return;
    }
    closeSupportFeedbackWindow();
  }

  const windowBackgroundColor = theme === 'light' ? '#fff9ec' : '#171717';
  const supportWindow = createThemedChildWindow({
    parent: resolvedParent,
    modal: true,
    frame: false,
    transparent: false,
    roundedCorners: true,
    hasShadow: true,
    resizable: true,
    movable: true,
    skipTaskbar: true,
    alwaysOnTop: false,
    width: 760,
    height: 760,
    minWidth: 640,
    minHeight: 560,
    backgroundColor: windowBackgroundColor,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    title: isChineseDesktopUiLocale(args.locale) ? '反馈' : 'Support'
  });

  const handle: SupportFeedbackWindowHandle = {
    window: supportWindow,
    locale: args.locale,
    theme
  };
  supportFeedbackWindowHandle = handle;

  supportWindow.on('closed', () => {
    if (supportFeedbackWindowHandle === handle) {
      supportFeedbackWindowHandle = null;
    }
  });

  supportWindow.once('ready-to-show', () => {
    if (!supportWindow.isDestroyed() && !resolvedParent.isDestroyed()) {
      centerChildWindowInParent(supportWindow, resolvedParent, 0);
      supportWindow.show();
      supportWindow.focus();
    }
  });

  void loadRendererWindow(supportWindow, buildThemedRendererQuery({
    modal: 'support-feedback',
    locale: args.locale
  }, theme)).catch((error) => {
    if (!supportWindow.isDestroyed()) {
      supportWindow.destroy();
    }
    if (supportFeedbackWindowHandle === handle) {
      supportFeedbackWindowHandle = null;
    }
    console.error('[support-feedback] failed to load support feedback window', error);
  });
}

async function openAppUpdateWindow(
  args: { locale: DesktopBrandLocale; theme?: DesktopWindowTheme },
  parentWindow?: BrowserWindow | null
) {
  const resolvedParent = parentWindow && !parentWindow.isDestroyed() ? parentWindow : primaryWindow;
  if (!resolvedParent || resolvedParent.isDestroyed()) {
    throw new Error('main_window_unavailable');
  }

  const theme = resolveDesktopWindowTheme(args.theme ?? workspaceRuntimeTheme);

  if (appUpdateWindowHandle) {
    if (
      appUpdateWindowHandle.locale === args.locale &&
      !appUpdateWindowHandle.window.isDestroyed()
    ) {
      if (appUpdateWindowHandle.theme !== theme) {
        syncAppUpdateWindowTheme(theme);
      }
      appUpdateWindowHandle.window.show();
      appUpdateWindowHandle.window.focus();
      return;
    }
    closeAppUpdateWindow();
  }

  const windowBackgroundColor = theme === 'light' ? '#fff9ec' : '#171717';
  const updateWindow = createThemedChildWindow({
    parent: resolvedParent,
    modal: true,
    frame: false,
    transparent: false,
    roundedCorners: true,
    hasShadow: true,
    resizable: true,
    movable: true,
    skipTaskbar: true,
    alwaysOnTop: false,
    width: 720,
    height: 620,
    minWidth: 640,
    minHeight: 520,
    backgroundColor: windowBackgroundColor,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    title: isChineseDesktopUiLocale(args.locale) ? '版本更新' : 'App Update'
  });

  const handle: AppUpdateWindowHandle = {
    window: updateWindow,
    locale: args.locale,
    theme
  };
  appUpdateWindowHandle = handle;

  updateWindow.on('closed', () => {
    if (appUpdateWindowHandle === handle) {
      appUpdateWindowHandle = null;
    }
  });

  updateWindow.once('ready-to-show', () => {
    if (!updateWindow.isDestroyed() && !resolvedParent.isDestroyed()) {
      centerChildWindowInParent(updateWindow, resolvedParent, 0);
      updateWindow.show();
      updateWindow.focus();
    }
  });

  void loadRendererWindow(updateWindow, buildThemedRendererQuery({
    modal: 'app-update',
    locale: args.locale
  }, theme)).catch((error) => {
    if (!updateWindow.isDestroyed()) {
      updateWindow.destroy();
    }
    if (appUpdateWindowHandle === handle) {
      appUpdateWindowHandle = null;
    }
    console.error('[app-update] failed to load update window', error);
  });
}

async function openAppUpdateWindowAndCheck(
  args: { locale: DesktopBrandLocale; theme?: DesktopWindowTheme }
): Promise<DesktopAppUpdateStateV1> {
  await openAppUpdateWindow(args, primaryWindow);
  return getAppUpdateRuntime().checkForUpdates({ manual: true });
}

async function openPluginDiagnosticsWindow(
  args: { locale: DesktopBrandLocale; theme?: DesktopWindowTheme },
  parentWindow?: BrowserWindow | null
) {
  const resolvedParent = parentWindow && !parentWindow.isDestroyed() ? parentWindow : primaryWindow;
  if (!resolvedParent || resolvedParent.isDestroyed()) {
    throw new Error('main_window_unavailable');
  }

  const theme = resolveDesktopWindowTheme(args.theme ?? workspaceRuntimeTheme);

  if (pluginDiagnosticsWindowHandle) {
    if (
      pluginDiagnosticsWindowHandle.locale === args.locale &&
      !pluginDiagnosticsWindowHandle.window.isDestroyed()
    ) {
      if (pluginDiagnosticsWindowHandle.theme !== theme) {
        pluginDiagnosticsWindowHandle.theme = theme;
        pluginDiagnosticsWindowHandle.window.setBackgroundColor(theme === 'light' ? '#fff9ec' : '#171717');
      }
      pluginDiagnosticsWindowHandle.window.show();
      pluginDiagnosticsWindowHandle.window.focus();
      return;
    }
    if (!pluginDiagnosticsWindowHandle.window.isDestroyed()) {
      pluginDiagnosticsWindowHandle.window.close();
    }
    pluginDiagnosticsWindowHandle = null;
  }

  const windowBackgroundColor = theme === 'light' ? '#fff9ec' : '#171717';
  const diagnosticsWindow = createThemedChildWindow({
    parent: resolvedParent,
    modal: false,
    frame: false,
    transparent: false,
    roundedCorners: true,
    hasShadow: true,
    resizable: true,
    movable: true,
    skipTaskbar: true,
    alwaysOnTop: false,
    width: 760,
    height: 620,
    minWidth: 640,
    minHeight: 520,
    backgroundColor: windowBackgroundColor,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    title: isChineseDesktopUiLocale(args.locale) ? '插件自检' : 'Plugin self-check'
  });

  const handle: PluginDiagnosticsWindowHandle = {
    window: diagnosticsWindow,
    locale: args.locale,
    theme
  };
  pluginDiagnosticsWindowHandle = handle;

  diagnosticsWindow.on('closed', () => {
    if (pluginDiagnosticsWindowHandle === handle) {
      pluginDiagnosticsWindowHandle = null;
    }
  });

  diagnosticsWindow.once('ready-to-show', () => {
    if (!diagnosticsWindow.isDestroyed() && !resolvedParent.isDestroyed()) {
      centerChildWindowInParent(diagnosticsWindow, resolvedParent, 0);
      diagnosticsWindow.show();
      diagnosticsWindow.focus();
    }
  });

  void loadRendererWindow(diagnosticsWindow, buildThemedRendererQuery({
    modal: 'plugin-diagnostics',
    locale: args.locale
  }, theme)).catch((error) => {
    if (!diagnosticsWindow.isDestroyed()) {
      diagnosticsWindow.destroy();
    }
    if (pluginDiagnosticsWindowHandle === handle) {
      pluginDiagnosticsWindowHandle = null;
    }
    console.error('[plugin-diagnostics] failed to load diagnostics window', error);
  });
}

async function openDuplicateFanDetectionWindow(
  args: {
    locale: DesktopBrandLocale;
    theme?: DesktopWindowTheme;
    contextPayload?: {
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
    };
  },
  parentWindow?: BrowserWindow | null
) {
  const resolvedParent = parentWindow && !parentWindow.isDestroyed() ? parentWindow : primaryWindow;
  if (!resolvedParent || resolvedParent.isDestroyed()) {
    throw new Error('main_window_unavailable');
  }

  const theme = resolveDesktopWindowTheme(args.theme ?? workspaceRuntimeTheme);

  if (duplicateFanDetectionWindowHandle) {
    if (
      duplicateFanDetectionWindowHandle.locale === args.locale &&
      !duplicateFanDetectionWindowHandle.window.isDestroyed()
    ) {
      if (duplicateFanDetectionWindowHandle.theme !== theme) {
        syncDuplicateFanDetectionWindowTheme(theme);
      }
      duplicateFanDetectionWindowHandle.window.show();
      duplicateFanDetectionWindowHandle.window.focus();
      return;
    }
    closeDuplicateFanDetectionWindow();
  }

  const windowBackgroundColor = theme === 'light' ? '#fff9ec' : '#171717';
  const duplicateFanWindow = createThemedChildWindow({
    parent: resolvedParent,
    modal: true,
    frame: false,
    transparent: false,
    roundedCorners: true,
    hasShadow: true,
    resizable: true,
    movable: true,
    skipTaskbar: true,
    alwaysOnTop: false,
    width: 760,
    height: 680,
    minWidth: 680,
    minHeight: 560,
    backgroundColor: windowBackgroundColor,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    title: isChineseDesktopUiLocale(args.locale) ? '重粉检测' : 'Duplicate fan detection'
  });

  const handle: DuplicateFanDetectionWindowHandle = {
    window: duplicateFanWindow,
    locale: args.locale,
    theme
  };
  duplicateFanDetectionWindowHandle = handle;

  duplicateFanWindow.on('closed', () => {
    if (duplicateFanDetectionWindowHandle === handle) {
      duplicateFanDetectionWindowHandle = null;
    }
  });

  duplicateFanWindow.once('ready-to-show', () => {
    if (!duplicateFanWindow.isDestroyed() && !resolvedParent.isDestroyed()) {
      centerChildWindowInParent(duplicateFanWindow, resolvedParent, 0);
      duplicateFanWindow.show();
      duplicateFanWindow.focus();
    }
  });

  void loadRendererWindow(duplicateFanWindow, buildThemedRendererQuery({
    modal: 'duplicate-fan-detection',
    locale: args.locale,
    context: args.contextPayload ? JSON.stringify(args.contextPayload) : ''
  }, theme)).catch((error) => {
    if (!duplicateFanWindow.isDestroyed()) {
      duplicateFanWindow.destroy();
    }
    if (duplicateFanDetectionWindowHandle === handle) {
      duplicateFanDetectionWindowHandle = null;
    }
    console.error('[duplicate-fan-detection] failed to load duplicate fan detection window', error);
  });
}

function normalizeWhatsAppDuplicateFanDetailWindowText(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function maskWhatsAppDuplicateFanDetailWindowAccount(value: unknown) {
  const text = normalizeWhatsAppDuplicateFanDetailWindowText(value);
  if (!text || /[*＊•]/.test(text)) {
    return text;
  }
  const digitCount = (text.match(/\d/g) || []).length;
  if (digitCount < 7) {
    return text;
  }
  const maskStart = Math.max(0, Math.floor((digitCount - 4) / 2));
  let digitIndex = 0;
  return text.replace(/\d/g, (digit) => {
    const shouldMask = digitIndex >= maskStart && digitIndex < maskStart + 4;
    digitIndex += 1;
    return shouldMask ? '*' : digit;
  });
}

function maskWhatsAppDuplicateFanDetailWindowPhone(value: unknown) {
  const text = normalizeWhatsAppDuplicateFanDetailWindowText(value);
  if (!text || /[*＊•]/.test(text)) {
    return text;
  }
  const source = text.split('@')[0] || text;
  const digits = source.replace(/\D/g, '');
  if (digits.length < 7) {
    return text;
  }
  const keepFirst = /^\s*\+/.test(source) || digits.length > 11
    ? Math.min(5, Math.max(1, digits.length - 4))
    : Math.min(3, Math.max(1, digits.length - 4));
  const prefix = /^\s*\+/.test(source) ? '+' : '';
  return `${prefix}${digits.slice(0, keepFirst)}****${digits.slice(-4)}`;
}

function maskWhatsAppDuplicateFanDetailWindowCustomerName(value: unknown) {
  const text = normalizeWhatsAppDuplicateFanDetailWindowText(value);
  if (!text || text === '-' || /[*＊•]/.test(text)) {
    return text;
  }
  const maskedPhone = maskWhatsAppDuplicateFanDetailWindowPhone(text);
  if (maskedPhone !== text) {
    return maskedPhone;
  }
  const chars = Array.from(text);
  if (chars.length <= 1) {
    return text;
  }
  if (chars.length === 2) {
    return `${chars[0]}*`;
  }
  return `${chars[0]}${'*'.repeat(Math.max(1, chars.length - 2))}${chars[chars.length - 1]}`;
}

function normalizeWhatsAppDuplicateFanDetailWindowRecord(
  record: WhatsAppDuplicateFanDetailRecordV1,
  index: number
): WhatsAppDuplicateFanDetailRecordV1 {
  const rawBusinessAccount = normalizeWhatsAppDuplicateFanDetailWindowText(record.businessAccount) || '-';
  const businessAccount = maskWhatsAppDuplicateFanDetailWindowAccount(rawBusinessAccount) || '-';
  const rawPhone = normalizeWhatsAppDuplicateFanDetailWindowText(record.phone) || '-';
  const phone = maskWhatsAppDuplicateFanDetailWindowPhone(rawPhone) || '-';
  const rawCustomerName =
    normalizeWhatsAppDuplicateFanDetailWindowText(record.customerName) ||
    rawPhone ||
    '-';
  const customerName =
    maskWhatsAppDuplicateFanDetailWindowCustomerName(rawCustomerName) ||
    '-';
  const lastContactedAt =
    normalizeWhatsAppDuplicateFanDetailWindowText(record.lastContactedAt) ||
    normalizeWhatsAppDuplicateFanDetailWindowText(record.rawTime);
  const lastContactedAtText =
    normalizeWhatsAppDuplicateFanDetailWindowText(record.lastContactedAtText) ||
    normalizeWhatsAppDuplicateFanDetailWindowText(record.recent) ||
    '-';
  return {
    key: `duplicate-fan:${index}:${businessAccount}|${phone}`,
    businessAccount,
    customerName,
    phone,
    lastContactedAt,
    lastContactedAtText,
    rawTime: lastContactedAt,
    recent: lastContactedAtText
  };
}

function normalizeWhatsAppDuplicateFanDetailWindowPayload(
  args: WhatsAppDuplicateFanDetailWindowPayloadV1
): WhatsAppDuplicateFanDetailWindowPayloadV1 {
  const records = (Array.isArray(args.records) ? args.records : [])
    .map((record, index) => normalizeWhatsAppDuplicateFanDetailWindowRecord(record, index))
    .filter((record) => record.businessAccount || record.phone);
  return {
    locale: normalizeDesktopBrandLocale(args.locale) ?? resolveDesktopBrandLocale(),
    theme: args.theme === 'light' || args.theme === 'dark' ? args.theme : workspaceRuntimeTheme,
    phone:
      maskWhatsAppDuplicateFanDetailWindowPhone(args.phone) ||
      maskWhatsAppDuplicateFanDetailWindowPhone(records[0]?.phone) ||
      '-',
    source: args.source,
    loading: args.loading === true,
    errorMessage: normalizeWhatsAppDuplicateFanDetailWindowText(args.errorMessage),
    records
  };
}

async function openWhatsAppDuplicateFanDetailWindow(
  args: WhatsAppDuplicateFanDetailWindowPayloadV1,
  parentWindow?: BrowserWindow | null
) {
  const resolvedParent = parentWindow && !parentWindow.isDestroyed() ? parentWindow : primaryWindow;
  if (!resolvedParent || resolvedParent.isDestroyed()) {
    throw new Error('main_window_unavailable');
  }

  const payload = normalizeWhatsAppDuplicateFanDetailWindowPayload(args);
  const locale = normalizeDesktopBrandLocale(payload.locale) ?? resolveDesktopBrandLocale();
  const theme = resolveDesktopWindowTheme(payload.theme ?? workspaceRuntimeTheme);

  if (whatsAppDuplicateFanDetailWindowHandle) {
    if (!whatsAppDuplicateFanDetailWindowHandle.window.isDestroyed() && whatsAppDuplicateFanDetailWindowHandle.locale === locale) {
      whatsAppDuplicateFanDetailWindowHandle.payload = payload;
      if (whatsAppDuplicateFanDetailWindowHandle.theme !== theme) {
        syncWhatsAppDuplicateFanDetailWindowTheme(theme);
      }
      whatsAppDuplicateFanDetailWindowHandle.window.webContents.send(
        'kt4-desktop:whatsapp-duplicate-fan-detail-payload-changed',
        payload
      );
      whatsAppDuplicateFanDetailWindowHandle.window.show();
      whatsAppDuplicateFanDetailWindowHandle.window.focus();
      return;
    }
    closeWhatsAppDuplicateFanDetailWindow();
  }

  const windowBackgroundColor = theme === 'light' ? '#fff9ec' : '#171717';
  const detailWindow = createThemedChildWindow({
    parent: resolvedParent,
    modal: true,
    frame: false,
    transparent: false,
    roundedCorners: true,
    hasShadow: true,
    resizable: true,
    movable: true,
    skipTaskbar: true,
    alwaysOnTop: false,
    width: 680,
    height: 560,
    minWidth: 560,
    minHeight: 420,
    backgroundColor: windowBackgroundColor,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    title: isChineseDesktopUiLocale(locale) ? '重粉记录' : 'Duplicate fan records'
  });

  const handle: WhatsAppDuplicateFanDetailWindowHandle = {
    window: detailWindow,
    locale,
    theme,
    payload
  };
  whatsAppDuplicateFanDetailWindowHandle = handle;

  detailWindow.on('closed', () => {
    if (whatsAppDuplicateFanDetailWindowHandle === handle) {
      whatsAppDuplicateFanDetailWindowHandle = null;
    }
  });

  detailWindow.once('ready-to-show', () => {
    if (!detailWindow.isDestroyed() && !resolvedParent.isDestroyed()) {
      centerChildWindowInParent(detailWindow, resolvedParent, 0);
      detailWindow.show();
      detailWindow.focus();
    }
  });

  void loadRendererWindow(detailWindow, buildThemedRendererQuery({
    modal: 'whatsapp-duplicate-fan-detail',
    locale
  }, theme)).catch((error) => {
    if (!detailWindow.isDestroyed()) {
      detailWindow.destroy();
    }
    if (whatsAppDuplicateFanDetailWindowHandle === handle) {
      whatsAppDuplicateFanDetailWindowHandle = null;
    }
    console.error('[whatsapp-duplicate-fan-detail] failed to load detail window', error);
  });
}

async function openQuickPhraseEditWindow(
  args: {
    mode?: 'create' | 'edit' | null;
    phrase?: QuickPhraseV1 | null;
    locale?: DesktopBrandLocale | null;
    theme?: DesktopWindowTheme | string | null;
    platform?: string | null;
    defaultReplyType?: 'text' | 'image' | 'voice' | 'video' | null;
    defaultCategoryId?: string | null;
    defaultTags?: string[] | null;
    defaultPlatformScope?: string[] | null;
  },
  parentWindow?: BrowserWindow | null
) {
  const resolvedParent = parentWindow && !parentWindow.isDestroyed() ? parentWindow : primaryWindow;
  if (!resolvedParent || resolvedParent.isDestroyed()) {
    throw new Error('main_window_unavailable');
  }

  const mode = args?.mode === 'create' ? 'create' : 'edit';
  if (mode === 'edit' && !args?.phrase?.id) {
    throw new Error('quick_phrase_required');
  }

  const locale = normalizeDesktopBrandLocale(args.locale) ?? resolveDesktopBrandLocale();
  const theme = resolveDesktopWindowTheme(args.theme ?? workspaceRuntimeTheme);
  const payload: QuickPhraseEditWindowPayload = {
    mode,
    phrase: args.phrase ?? null,
    locale,
    theme,
    platform: typeof args.platform === 'string' ? args.platform.trim() || null : null,
    defaultReplyType:
      args.defaultReplyType === 'image' || args.defaultReplyType === 'voice' || args.defaultReplyType === 'video'
        ? args.defaultReplyType
        : 'text',
    defaultCategoryId: typeof args.defaultCategoryId === 'string' ? args.defaultCategoryId : '',
    defaultTags: Array.isArray(args.defaultTags)
      ? args.defaultTags.map((item) => String(item).trim()).filter(Boolean)
      : [],
    defaultPlatformScope: Array.isArray(args.defaultPlatformScope)
      ? args.defaultPlatformScope.map((item) => String(item).trim()).filter(Boolean)
      : [],
    nonce: Date.now()
  };
  const title = mode === 'create'
    ? (isChineseDesktopUiLocale(locale) ? '新增话术' : 'New quick phrase')
    : (isChineseDesktopUiLocale(locale) ? '编辑话术' : 'Edit quick phrase');

  if (quickPhraseEditWindowHandle && !quickPhraseEditWindowHandle.window.isDestroyed()) {
    quickPhraseEditWindowHandle.payload = payload;
    quickPhraseEditWindowHandle.locale = locale;
    quickPhraseEditWindowHandle.window.setTitle(title);
    if (quickPhraseEditWindowHandle.theme !== theme) {
      syncQuickPhraseEditWindowTheme(theme);
    }
    quickPhraseEditWindowHandle.window.webContents.send(
      'kt4-desktop:quick-phrase-edit-window-payload-changed',
      payload
    );
    quickPhraseEditWindowHandle.window.show();
    quickPhraseEditWindowHandle.window.focus();
    return;
  }

  closeQuickPhraseEditWindow();

  const windowBackgroundColor = theme === 'light' ? '#fff9ec' : '#171717';
  const editWindow = createThemedChildWindow({
    parent: resolvedParent,
    modal: false,
    frame: false,
    transparent: false,
    roundedCorners: true,
    hasShadow: true,
    resizable: true,
    movable: true,
    skipTaskbar: true,
    alwaysOnTop: false,
    width: 760,
    height: 720,
    minWidth: 620,
    minHeight: 560,
    backgroundColor: windowBackgroundColor,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    title
  });
  applyZoomFactorToWebContents(editWindow.webContents, getCurrentWorkspaceZoomFactor());

  const handle: QuickPhraseEditWindowHandle = {
    window: editWindow,
    locale,
    theme,
    payload
  };
  quickPhraseEditWindowHandle = handle;

  editWindow.on('closed', () => {
    if (quickPhraseEditWindowHandle === handle) {
      quickPhraseEditWindowHandle = null;
    }
  });

  editWindow.once('ready-to-show', () => {
    if (!editWindow.isDestroyed() && !resolvedParent.isDestroyed()) {
      centerChildWindowInParent(editWindow, resolvedParent, 0);
      editWindow.show();
      editWindow.focus();
    }
  });

  void loadRendererWindow(editWindow, buildThemedRendererQuery({
    modal: 'quick-phrase-edit',
    locale
  }, theme)).catch((error) => {
    if (!editWindow.isDestroyed()) {
      editWindow.destroy();
    }
    if (quickPhraseEditWindowHandle === handle) {
      quickPhraseEditWindowHandle = null;
    }
    console.error('[quick-phrase-edit] failed to load edit window', error);
  });
}

function normalizePlatformAutoRestorePromptAccounts(
  accounts: unknown
): PlatformAutoRestorePromptAccountPayload[] {
  if (!Array.isArray(accounts)) {
    return [];
  }
  const normalized: PlatformAutoRestorePromptAccountPayload[] = [];
  for (const item of accounts) {
    const raw = item as Partial<PlatformAutoRestorePromptAccountPayload>;
    const platform = typeof raw.platform === 'string' ? raw.platform.trim() : '';
    const instanceId = typeof raw.instanceId === 'string' ? raw.instanceId.trim() : '';
    if (!platform || !instanceId) {
      continue;
    }
    const platformLabel = typeof raw.platformLabel === 'string' && raw.platformLabel.trim()
      ? raw.platformLabel.trim()
      : platform;
    const title = typeof raw.title === 'string' && raw.title.trim()
      ? raw.title.trim()
      : instanceId;
    const subtitle = typeof raw.subtitle === 'string' && raw.subtitle.trim()
      ? raw.subtitle.trim()
      : null;
    const avatarUrl = typeof raw.avatarUrl === 'string' && raw.avatarUrl.trim()
      ? raw.avatarUrl.trim()
      : null;
    const avatarLetters = typeof raw.avatarLetters === 'string' && raw.avatarLetters.trim()
      ? raw.avatarLetters.trim()
      : null;
    const avatarColor = typeof raw.avatarColor === 'string' && raw.avatarColor.trim()
      ? raw.avatarColor.trim()
      : null;
    normalized.push({
      platform,
      platformLabel,
      instanceId,
      title,
      subtitle,
      avatarUrl,
      avatarLetters,
      avatarColor
    });
  }
  return normalized;
}

async function openPlatformAutoRestorePromptWindow(
  args: {
    locale?: DesktopBrandLocale | null;
    theme?: DesktopWindowTheme | string | null;
    accounts?: PlatformAutoRestorePromptAccountPayload[] | null;
  },
  parentWindow?: BrowserWindow | null
): Promise<PlatformAutoRestorePromptWindowResult> {
  const resolvedParent = parentWindow && !parentWindow.isDestroyed() ? parentWindow : primaryWindow;
  if (!resolvedParent || resolvedParent.isDestroyed()) {
    throw new Error('main_window_unavailable');
  }

  if (platformAutoRestorePromptWindowHandle) {
    settlePlatformAutoRestorePromptWindow('closed');
  }

  const locale = normalizeDesktopBrandLocale(args.locale) ?? resolveDesktopBrandLocale();
  const theme = resolveDesktopWindowTheme(args.theme ?? workspaceRuntimeTheme);
  const accounts = normalizePlatformAutoRestorePromptAccounts(args.accounts);
  const payload: PlatformAutoRestorePromptWindowPayload = {
    locale,
    theme,
    accounts,
    keepAliveRecommendationCount: getWorkspaceBrowserKeepaliveLimit(),
    performanceAssessmentAvailable: true,
    nonce: Date.now()
  };

  const title = isChineseDesktopUiLocale(locale) ? '恢复社交账号' : 'Restore social accounts';
  const windowBackgroundColor = theme === 'light' ? '#fff9ec' : '#171717';

  return new Promise<PlatformAutoRestorePromptWindowResult>((resolve) => {
    const promptWindow = createThemedChildWindow({
      parent: resolvedParent,
      modal: true,
      frame: false,
      transparent: false,
      roundedCorners: true,
      hasShadow: true,
      resizable: false,
      movable: true,
      skipTaskbar: true,
      alwaysOnTop: false,
      width: 700,
      height: 640,
      minWidth: 620,
      minHeight: 540,
      backgroundColor: windowBackgroundColor,
      maximizable: false,
      minimizable: false,
      fullscreenable: false,
      title
    });
    applyZoomFactorToWebContents(promptWindow.webContents, getCurrentWorkspaceZoomFactor());

    const handle: PlatformAutoRestorePromptWindowHandle = {
      window: promptWindow,
      locale,
      theme,
      payload,
      resolve,
      settled: false
    };
    platformAutoRestorePromptWindowHandle = handle;

    promptWindow.on('closed', () => {
      if (platformAutoRestorePromptWindowHandle === handle) {
        platformAutoRestorePromptWindowHandle = null;
      }
      if (!handle.settled) {
        handle.settled = true;
        resolve({ action: 'closed' });
      }
    });

    promptWindow.once('ready-to-show', () => {
      if (!promptWindow.isDestroyed() && !resolvedParent.isDestroyed()) {
        centerChildWindowInParent(promptWindow, resolvedParent, 0);
        promptWindow.show();
        promptWindow.focus();
      }
    });

    void loadRendererWindow(promptWindow, buildThemedRendererQuery({
      modal: 'platform-auto-restore-prompt',
      locale
    }, theme)).catch((error) => {
      if (!handle.settled) {
        handle.settled = true;
        resolve({ action: 'closed' });
      }
      if (!promptWindow.isDestroyed()) {
        promptWindow.destroy();
      }
      if (platformAutoRestorePromptWindowHandle === handle) {
        platformAutoRestorePromptWindowHandle = null;
      }
      console.error('[platform-auto-restore-prompt] failed to load prompt window', error);
    });
  });
}

async function openAnnouncementsPanelWindow(
  args: { locale: DesktopBrandLocale; theme?: DesktopWindowTheme },
  parentWindow?: BrowserWindow | null
) {
  const resolvedParent = parentWindow && !parentWindow.isDestroyed() ? parentWindow : primaryWindow;
  if (!resolvedParent || resolvedParent.isDestroyed()) {
    throw new Error('main_window_unavailable');
  }

  if (announcementsPanelWindowHandle) {
    if (announcementsPanelWindowHandle.locale === args.locale && !announcementsPanelWindowHandle.window.isDestroyed()) {
      announcementsPanelWindowHandle.window.show();
      announcementsPanelWindowHandle.window.focus();
      return;
    }
    closeAnnouncementsPanelWindow();
  }

  const theme = args.theme ? resolveDesktopWindowTheme(args.theme) : undefined;
  const windowBackgroundColor = theme === 'light' ? '#fff9ec' : '#171717';
  const panelWindow = createThemedChildWindow({
    parent: resolvedParent,
    modal: true,
    frame: false,
    transparent: false,
    roundedCorners: true,
    hasShadow: true,
    resizable: true,
    movable: true,
    skipTaskbar: true,
    alwaysOnTop: false,
    width: 920,
    height: 680,
    minWidth: 820,
    minHeight: 560,
    backgroundColor: windowBackgroundColor,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    title: resolveDesktopAppTitle()
  });

  const handle: AnnouncementsPanelWindowHandle = {
    window: panelWindow,
    locale: args.locale
  };
  announcementsPanelWindowHandle = handle;

  panelWindow.on('closed', () => {
    if (announcementsPanelWindowHandle === handle) {
      announcementsPanelWindowHandle = null;
    }
  });

  panelWindow.once('ready-to-show', () => {
    if (!panelWindow.isDestroyed() && !resolvedParent.isDestroyed()) {
      centerChildWindowInParent(panelWindow, resolvedParent, 0);
      panelWindow.show();
      panelWindow.focus();
    }
  });

  void loadRendererWindow(panelWindow, buildThemedRendererQuery({
    modal: 'announcements-list',
    locale: args.locale,
    ...resolveDesktopBrandLogoRendererQuery()
  }, theme)).catch((error) => {
    if (!panelWindow.isDestroyed()) {
      panelWindow.destroy();
    }
    if (announcementsPanelWindowHandle === handle) {
      announcementsPanelWindowHandle = null;
    }
    console.error('[announcements-panel] failed to load panel window', error);
  });
}

async function openAnnouncementDetailWindow(
  args: { announcementId: string; locale: DesktopBrandLocale; theme?: DesktopWindowTheme },
  parentWindow?: BrowserWindow | null
) {
  const resolvedParent = parentWindow && !parentWindow.isDestroyed() ? parentWindow : primaryWindow;
  if (!resolvedParent || resolvedParent.isDestroyed()) {
    throw new Error('main_window_unavailable');
  }

  if (announcementDetailWindowHandle) {
    const sameAnnouncement =
      announcementDetailWindowHandle.announcementId === args.announcementId &&
      announcementDetailWindowHandle.locale === args.locale;
    if (sameAnnouncement && !announcementDetailWindowHandle.window.isDestroyed()) {
      announcementDetailWindowHandle.window.show();
      announcementDetailWindowHandle.window.focus();
      return;
    }
    closeAnnouncementDetailWindow();
  }

  const detailWidth = 420;
  const detailHeight = 360;
  const parentBounds = resolvedParent.getBounds();
  const x = Math.max(parentBounds.x + 16, Math.round(parentBounds.x + (parentBounds.width - detailWidth) / 2));
  const y = Math.max(parentBounds.y + 48, Math.round(parentBounds.y + (parentBounds.height - detailHeight) / 2));
  const theme = args.theme ? resolveDesktopWindowTheme(args.theme) : undefined;

  const detailWindow = new BrowserWindow({
    parent: resolvedParent,
    modal: false,
    show: false,
    frame: false,
    transparent: true,
    roundedCorners: false,
    hasShadow: false,
    resizable: false,
    movable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    focusable: true,
    width: detailWidth,
    height: detailHeight,
    x,
    y,
    backgroundColor: '#00000000',
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    title: resolveDesktopAppTitle(),
    webPreferences: {
      preload: resolvePreloadEntry(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webviewTag: false
    }
  });

  const handle: AnnouncementDetailWindowHandle = {
    window: detailWindow,
    locale: args.locale,
    announcementId: args.announcementId
  };
  announcementDetailWindowHandle = handle;

  detailWindow.on('closed', () => {
    if (announcementDetailWindowHandle === handle) {
      announcementDetailWindowHandle = null;
    }
  });

  detailWindow.webContents.once('did-finish-load', () => {
    if (!detailWindow.isDestroyed()) {
      detailWindow.show();
      detailWindow.focus();
    }
  });

  void loadRendererWindow(detailWindow, buildThemedRendererQuery({
    modal: 'announcement-detail',
    locale: args.locale,
    announcementId: args.announcementId,
    ...resolveDesktopBrandLogoRendererQuery()
  }, theme)).catch((error) => {
    if (!detailWindow.isDestroyed()) {
      detailWindow.destroy();
    }
    if (announcementDetailWindowHandle === handle) {
      announcementDetailWindowHandle = null;
    }
    console.error('[announcement-detail] failed to load detail window', error);
  });
}

async function openFirstModalAnnouncementWindow(
  args: { locale: DesktopBrandLocale; theme?: DesktopWindowTheme },
  parentWindow?: BrowserWindow | null
) {
  const item = await announcementRuntime.consumeFirstModal({ locale: toAnnouncementLocale(args.locale) });
  if (!item) {
    return false;
  }
  await openAnnouncementDetailWindow(
    { announcementId: item.id, locale: args.locale, theme: args.theme },
    parentWindow
  );
  return true;
}

async function openRegisterAccountWindow(
  args: { locale: DesktopBrandLocale; theme?: DesktopWindowTheme },
  parentWindow?: BrowserWindow | null
) {
  const resolvedParent = parentWindow && !parentWindow.isDestroyed() ? parentWindow : primaryWindow;
  if (!resolvedParent || resolvedParent.isDestroyed()) {
    throw new Error('main_window_unavailable');
  }

  if (registerAccountWindowHandle && !registerAccountWindowHandle.window.isDestroyed()) {
    registerAccountWindowHandle.window.show();
    registerAccountWindowHandle.window.focus();
    return;
  }

  const parentBounds = resolvedParent.getBounds();
  const width = 620;
  const height = 690;
  const x = Math.round(parentBounds.x + (parentBounds.width - width) / 2);
  const y = Math.round(parentBounds.y + (parentBounds.height - height) / 2);
  const theme = args.theme ? resolveDesktopWindowTheme(args.theme) : undefined;

  const registerWindow = new BrowserWindow({
    parent: resolvedParent,
    modal: false,
    show: false,
    frame: false,
    transparent: true,
    roundedCorners: false,
    hasShadow: false,
    resizable: false,
    movable: true,
    skipTaskbar: true,
    alwaysOnTop: true,
    focusable: true,
    width,
    height,
    minWidth: width,
    minHeight: height,
    x: Math.max(parentBounds.x + 12, x),
    y: Math.max(parentBounds.y + 12, y),
    backgroundColor: '#00000000',
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    title: resolveDesktopAppTitle(),
    webPreferences: {
      preload: resolvePreloadEntry(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webviewTag: false
    }
  });

  const handle: RegisterAccountWindowHandle = {
    window: registerWindow,
    locale: args.locale
  };
  registerAccountWindowHandle = handle;

  registerWindow.on('closed', () => {
    if (registerAccountWindowHandle === handle) {
      registerAccountWindowHandle = null;
    }
  });

  registerWindow.once('ready-to-show', () => {
    registerWindow.show();
    registerWindow.focus();
  });

  void loadRendererWindow(registerWindow, buildThemedRendererQuery({
    modal: 'register-account',
    locale: args.locale
  }, theme)).catch((error) => {
    if (!registerWindow.isDestroyed()) {
      registerWindow.destroy();
    }
    if (registerAccountWindowHandle === handle) {
      registerAccountWindowHandle = null;
    }
    console.error('[register-account] failed to load register window', error);
  });
}

async function openNetworkLogWindow(
  args: { locale: DesktopBrandLocale },
  parentWindow?: BrowserWindow | null
) {
  if (networkLogWindowHandle && !networkLogWindowHandle.window.isDestroyed()) {
    networkLogWindowHandle.window.show();
    networkLogWindowHandle.window.focus();
    return;
  }

  closeNetworkLogWindow();

  const resolvedParent = parentWindow && !parentWindow.isDestroyed() ? parentWindow : primaryWindow;
  const parentBounds = resolvedParent && !resolvedParent.isDestroyed() ? resolvedParent.getBounds() : null;
  const width = 1180;
  const height = 760;
  const x = parentBounds ? Math.round(parentBounds.x + (parentBounds.width - width) / 2) : undefined;
  const y = parentBounds ? Math.round(parentBounds.y + (parentBounds.height - height) / 2) : undefined;

  const networkLogWindow = new BrowserWindow({
    show: false,
    frame: true,
    resizable: true,
    movable: true,
    skipTaskbar: false,
    alwaysOnTop: false,
    focusable: true,
    width,
    height,
    minWidth: 980,
    minHeight: 620,
    x,
    y,
    backgroundColor: '#f8f9fb',
    title: isChineseDesktopUiLocale(args.locale) ? '网络请求日志' : 'Network Request Logs',
    autoHideMenuBar: true,
    webPreferences: {
      preload: resolvePreloadEntry(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webviewTag: false
    }
  });

  const handle: NetworkLogWindowHandle = {
    window: networkLogWindow,
    locale: args.locale
  };
  networkLogWindowHandle = handle;

  networkLogWindow.on('closed', () => {
    if (networkLogWindowHandle === handle) {
      networkLogWindowHandle = null;
    }
  });

  networkLogWindow.once('ready-to-show', () => {
    networkLogWindow.show();
    networkLogWindow.focus();
  });

  void loadRendererWindow(networkLogWindow, {
    modal: 'network-log',
    locale: args.locale
  }).catch((error) => {
    if (!networkLogWindow.isDestroyed()) {
      networkLogWindow.destroy();
    }
    if (networkLogWindowHandle === handle) {
      networkLogWindowHandle = null;
    }
    console.error('[network-log-window] failed to load network log window', error);
  });
}

async function openPlatformPortDialogWindow(
  payload: DesktopPlatformPortDialogPayloadV1 & { theme?: DesktopWindowTheme },
  parentWindow?: BrowserWindow | null
) {
  const resolvedParent = parentWindow && !parentWindow.isDestroyed() ? parentWindow : primaryWindow;
  if (!resolvedParent || resolvedParent.isDestroyed()) {
    throw new Error('main_window_unavailable');
  }

  if (platformPortDialogWindowHandle) {
    settlePlatformPortDialogWindow(null);
  }

  return new Promise<DesktopPlatformPortDialogResultV1 | null>((resolve) => {
    const theme = payload.theme ? resolveDesktopWindowTheme(payload.theme) : undefined;
    const modalWindow = new BrowserWindow({
      parent: resolvedParent,
      modal: true,
      show: false,
      frame: false,
      transparent: true,
      resizable: true,
      width: 920,
      height: 760,
      minWidth: 860,
      minHeight: 620,
      backgroundColor: '#00000000',
      maximizable: false,
      minimizable: false,
      fullscreenable: false,
      title: resolveDesktopAppTitle(),
      webPreferences: {
        preload: resolvePreloadEntry(),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false,
        webviewTag: false
      }
    });

    const handle: PlatformPortDialogWindowHandle = {
      window: modalWindow,
      payload,
      resolve,
      settled: false
    };
    platformPortDialogWindowHandle = handle;

    modalWindow.on('closed', () => {
      if (platformPortDialogWindowHandle === handle) {
        platformPortDialogWindowHandle = null;
      }
      if (!handle.settled) {
        handle.settled = true;
        resolve(null);
      }
    });

    modalWindow.once('ready-to-show', () => {
      modalWindow.show();
      modalWindow.focus();
    });

    void loadRendererWindow(modalWindow, buildThemedRendererQuery({
      modal: 'platform-port-dialog'
    }, theme)).catch((error) => {
      if (!handle.settled) {
        handle.settled = true;
        resolve(null);
      }
      if (!modalWindow.isDestroyed()) {
        modalWindow.destroy();
      }
      if (platformPortDialogWindowHandle === handle) {
        platformPortDialogWindowHandle = null;
      }
      console.error('[platform-port-dialog] failed to load modal window', error);
    });
  });
}


ipcMain.handle('kt4-desktop:runtime-emit', async (_event, signal: RuntimeInjectionSignalV1) => {
  if (signal.type === 'duplicate_fan_detail_request' && (signal.platform === 'whatsapp' || signal.platform === 'telegram')) {
    await openWhatsAppDuplicateFanDetailWindow({
      ...signal.payload,
      locale: signal.payload.locale ?? 'zh-CN',
      theme: signal.payload.theme ?? workspaceRuntimeTheme,
      source: signal.payload.source ?? 'conversation-list-badge'
    });
    return;
  }

  if (signal.type === 'contact_profile_focus' && (signal.platform === 'telegram' || signal.platform === 'whatsapp')) {
    const conversation =
      signal.platform === 'telegram'
        ? {
            conversationId: signal.payload.conversationId,
            peerId: signal.payload.peerId,
            title: signal.payload.title,
            username: signal.payload.username,
            phone: signal.payload.phone,
            titlePhone: signal.payload.titlePhone,
            kind: signal.payload.kind,
            avatarUrl: signal.payload.avatarUrl,
            avatarInitials: signal.payload.avatarInitials,
            avatarColor: signal.payload.avatarColor,
            firstVisibleMessageDate: signal.payload.firstVisibleMessageDate,
            unreadCount: signal.payload.unreadCount,
            pinned: signal.payload.pinned
          }
        : {
            conversationId: signal.payload.conversationId,
            peerId: signal.payload.chatId,
            title: signal.payload.title,
            kind: signal.payload.kind,
            avatarUrl: signal.payload.avatarUrl,
            avatarInitials: signal.payload.avatarInitials,
            avatarColor: signal.payload.avatarColor,
            firstVisibleMessageDate: signal.payload.firstVisibleMessageDate,
            unreadCount: signal.payload.unreadCount,
            pinned: undefined
          };
    if (primaryWindow && !primaryWindow.isDestroyed()) {
      sendDesktopChannel(primaryWindow.webContents, 'kt4-desktop:contact-profile-focus-requested', {
        platform: signal.platform,
        instanceId: signal.accountId,
        matchedContactId:
          typeof signal.payload.matchedContactId === 'string' ? signal.payload.matchedContactId : null,
        source: signal.payload.source === 'conversation-list-edit-button'
          ? 'conversation-list-edit-button'
          : 'conversation-list-edit-button',
        conversation
      });
    }
    return;
  }

  const controller = resolveRuntimeInjectionController(signal);
  if (!controller) {
    console.warn('[runtime-bridge] stale signal ignored', {
      type: signal.type,
      platform: signal.platform,
      viewId: signal.viewId,
      accountId: signal.accountId
    });
    return;
  }

  await controller.handleSignal(signal);
});

type RuntimeLocalTranslationProviderId = 'google-local' | 'gogopad-local';

type RuntimeResolvedTranslationChannelPreference = {
  selectedProvider: RuntimeLocalTranslationProviderId;
  composerTranslationChannel: ComposerTranslationChannelV1;
  translationPreferenceScope: NonNullable<ConversationTranslationPreviewContextV1['translationPreferenceScope']>;
  translationPreferenceUpdatedAt: string | null;
  defaultTranslationChannel: DefaultTranslationChannelV1;
  forceDefaultTranslationChannel: boolean;
  hasConversationPreference: boolean;
  conversationPreferenceSuppressed: boolean;
};

type RuntimeTemporaryTranslationChannelPreference = {
  provider: RuntimeLocalTranslationProviderId;
  composerTranslationChannel: ComposerTranslationChannelV1;
  updatedAt: string;
};

const RUNTIME_TEMP_TRANSLATION_CHANNEL_KEY_SEPARATOR = '\u001f';
const runtimeTemporaryTranslationChannelPreferences = new Map<string, RuntimeTemporaryTranslationChannelPreference>();

function resolveAvailableLocalTranslationProvider(
  preferred?: string | null
): RuntimeLocalTranslationProviderId {
  const availableProviders = getAvailableLocalTranslationProviderIds();
  const preferredProvider = preferred === 'gogopad-local' ? 'gogopad-local' : preferred === 'google-local' ? 'google-local' : null;
  if (preferredProvider && availableProviders.includes(preferredProvider)) {
    return preferredProvider;
  }

  const selectedProvider = coerceSelectedLocalTranslationProviderId(
    translationOrchestrator.snapshot().selectedPrimaryProvider
  );
  if (availableProviders.includes(selectedProvider)) {
    return selectedProvider;
  }
  return availableProviders[0] ?? 'google-local';
}

function resolveWorkspaceDefaultTranslationChannel(): DefaultTranslationChannelV1 {
  const workspacePreference = localPersistenceRuntime.snapshot().workspacePreference;
  if (workspacePreference?.defaultTranslationChannel !== undefined && workspacePreference.defaultTranslationChannel !== null) {
    return normalizeDefaultTranslationChannel(workspacePreference.defaultTranslationChannel);
  }
  const legacyComposerChannel = workspacePreference?.composerTranslationChannel;
  if (legacyComposerChannel === 'gpt-input-refine-translate' || legacyComposerChannel === 'source-original') {
    return legacyComposerChannel;
  }
  return 'auto';
}

function isWorkspaceDefaultTranslationChannelForced(): boolean {
  return localPersistenceRuntime.snapshot().workspacePreference?.forceDefaultTranslationChannel === true;
}

function resolveDefaultTranslationChannelRuntimePreference(
  defaultTranslationChannel: DefaultTranslationChannelV1
): Pick<RuntimeResolvedTranslationChannelPreference, 'selectedProvider' | 'composerTranslationChannel'> {
  if (defaultTranslationChannel === 'google-local' || defaultTranslationChannel === 'gogopad-local') {
    return {
      selectedProvider: resolveAvailableLocalTranslationProvider(defaultTranslationChannel),
      composerTranslationChannel: 'local-provider'
    };
  }

  const selectedProvider = resolveAvailableLocalTranslationProvider(
    translationOrchestrator.snapshot().selectedPrimaryProvider
  );
  if (defaultTranslationChannel === 'gpt-input-refine-translate' || defaultTranslationChannel === 'source-original') {
    return {
      selectedProvider,
      composerTranslationChannel: defaultTranslationChannel
    };
  }

  return {
    selectedProvider,
    composerTranslationChannel: 'local-provider'
  };
}

function buildRuntimeTemporaryTranslationChannelPreferenceKey(
  request: ConversationTranslationPreviewContextRequestV1 & RuntimeBridgeTargetMetaV1
): string | null {
  const args = buildConversationTranslationPreferenceArgs(request);
  if (!args) {
    return null;
  }
  return [
    args.userId,
    args.platform,
    args.accountId,
    args.conversationId ?? '',
    args.peerId ?? '',
    args.title ?? ''
  ].join(RUNTIME_TEMP_TRANSLATION_CHANNEL_KEY_SEPARATOR);
}

function clearRuntimeTemporaryTranslationChannelPreferences(scope?: {
  userId?: string | null;
  platform?: string | null;
  accountId?: string | null;
}) {
  if (!scope?.userId && !scope?.platform && !scope?.accountId) {
    runtimeTemporaryTranslationChannelPreferences.clear();
    return;
  }

  const prefix = [
    `${scope.userId ?? ''}`.trim(),
    `${scope.platform ?? ''}`.trim(),
    `${scope.accountId ?? ''}`.trim()
  ].join(RUNTIME_TEMP_TRANSLATION_CHANNEL_KEY_SEPARATOR);
  for (const key of runtimeTemporaryTranslationChannelPreferences.keys()) {
    if (key.startsWith(prefix)) {
      runtimeTemporaryTranslationChannelPreferences.delete(key);
    }
  }
}

function resolveRuntimeTemporaryTranslationChannelPreference(
  request: ConversationTranslationPreviewContextRequestV1 & RuntimeBridgeTargetMetaV1
): RuntimeTemporaryTranslationChannelPreference | null {
  const key = buildRuntimeTemporaryTranslationChannelPreferenceKey(request);
  return key ? runtimeTemporaryTranslationChannelPreferences.get(key) ?? null : null;
}

function setRuntimeTemporaryTranslationChannelPreference(
  request: ConversationTranslationPreviewContextRequestV1 & RuntimeBridgeTargetMetaV1,
  preference: Omit<RuntimeTemporaryTranslationChannelPreference, 'updatedAt'>
): RuntimeTemporaryTranslationChannelPreference | null {
  const key = buildRuntimeTemporaryTranslationChannelPreferenceKey(request);
  if (!key) {
    return null;
  }
  const nextPreference = {
    ...preference,
    updatedAt: new Date().toISOString()
  };
  runtimeTemporaryTranslationChannelPreferences.set(key, nextPreference);
  return nextPreference;
}

function deleteRuntimeTemporaryTranslationChannelPreference(
  request: ConversationTranslationPreviewContextRequestV1 & RuntimeBridgeTargetMetaV1
): boolean {
  const key = buildRuntimeTemporaryTranslationChannelPreferenceKey(request);
  return key ? runtimeTemporaryTranslationChannelPreferences.delete(key) : false;
}

function resolveRuntimeTranslationChannelPreference(
  request: ConversationTranslationPreviewContextRequestV1 & RuntimeBridgeTargetMetaV1
): RuntimeResolvedTranslationChannelPreference {
  const defaultTranslationChannel = resolveWorkspaceDefaultTranslationChannel();
  const forceDefaultTranslationChannel = isWorkspaceDefaultTranslationChannelForced();
  const workspacePreference = resolveDefaultTranslationChannelRuntimePreference(defaultTranslationChannel);
  const conversationPreference = resolveConversationTranslationPreference(request);
  const temporaryPreference = forceDefaultTranslationChannel
    ? resolveRuntimeTemporaryTranslationChannelPreference(request)
    : null;

  if (temporaryPreference) {
    return {
      selectedProvider: resolveAvailableLocalTranslationProvider(temporaryPreference.provider),
      composerTranslationChannel: normalizeComposerTranslationChannel(temporaryPreference.composerTranslationChannel),
      translationPreferenceScope: 'temporary',
      translationPreferenceUpdatedAt: temporaryPreference.updatedAt,
      defaultTranslationChannel,
      forceDefaultTranslationChannel,
      hasConversationPreference: Boolean(conversationPreference),
      conversationPreferenceSuppressed: false
    };
  }

  if (forceDefaultTranslationChannel) {
    return {
      ...workspacePreference,
      translationPreferenceScope: 'forced-workspace',
      translationPreferenceUpdatedAt: null,
      defaultTranslationChannel,
      forceDefaultTranslationChannel,
      hasConversationPreference: Boolean(conversationPreference),
      conversationPreferenceSuppressed: Boolean(conversationPreference)
    };
  }

  if (conversationPreference) {
    return {
      selectedProvider: resolveAvailableLocalTranslationProvider(conversationPreference.provider),
      composerTranslationChannel: normalizeComposerTranslationChannel(conversationPreference.composerTranslationChannel),
      translationPreferenceScope: 'conversation',
      translationPreferenceUpdatedAt: conversationPreference.updatedAt ?? null,
      defaultTranslationChannel,
      forceDefaultTranslationChannel,
      hasConversationPreference: true,
      conversationPreferenceSuppressed: false
    };
  }

  return {
    ...workspacePreference,
    translationPreferenceScope: 'workspace',
    translationPreferenceUpdatedAt: null,
    defaultTranslationChannel,
    forceDefaultTranslationChannel,
    hasConversationPreference: false,
    conversationPreferenceSuppressed: false
  };
}

async function resolveConversationTranslationPreviewContextForRuntime(
  request: ConversationTranslationPreviewContextRequestV1 & RuntimeBridgeTargetMetaV1
): Promise<ConversationTranslationPreviewContextV1> {
  const translationPreference = resolveRuntimeTranslationChannelPreference(request);
  const scopedAccountId = buildContactProfileScopedAccountId(request.platform, request.accountId);
  const context = await resolveConversationTranslationPreviewContext({
    platform: request.platform,
    accountId: scopedAccountId,
    request,
    contactProfileRuntime,
    selectedProvider: translationPreference.selectedProvider,
    availableProviders: getAvailableLocalTranslationProviderIds(),
    composerTranslationChannel: translationPreference.composerTranslationChannel,
    translationPreferenceScope: translationPreference.translationPreferenceScope,
    translationPreferenceUpdatedAt: translationPreference.translationPreferenceUpdatedAt,
    defaultTranslationChannel: translationPreference.defaultTranslationChannel,
    forceDefaultTranslationChannel: translationPreference.forceDefaultTranslationChannel,
    hasConversationPreference: translationPreference.hasConversationPreference,
    conversationPreferenceSuppressed: translationPreference.conversationPreferenceSuppressed
  });
  const ensuredContext = await ensureRuntimeTranslationPreviewContactProfile(request, context);
  return applyConversationTranslationPreviewLanguageOverride(
    request,
    applyConversationTranslationPreviewEffectiveCustomerLanguage(request, ensuredContext)
  );
}

function buildConversationTranslationPreferenceArgs(
  request: ConversationTranslationPreviewContextRequestV1 & RuntimeBridgeTargetMetaV1
) {
  const userId = authRuntime.snapshot().userId;
  const platform = `${request.platform ?? ''}`.trim();
  const accountId = `${request.accountId ?? ''}`.trim();
  const conversationId = `${request.conversationId ?? ''}`.trim();
  const peerId = `${request.peerId ?? ''}`.trim();
  const title = `${request.title ?? ''}`.trim();
  if (!userId || !platform || !accountId || !(conversationId || peerId || title)) {
    return null;
  }
  return {
    userId,
    platform,
    accountId,
    conversationId: conversationId || null,
    peerId: peerId || null,
    title: title || null
  };
}

function resolveConversationTranslationPreference(
  request: ConversationTranslationPreviewContextRequestV1 & RuntimeBridgeTargetMetaV1
) {
  const args = buildConversationTranslationPreferenceArgs(request);
  if (!args) {
    return null;
  }
  return localPersistenceRuntime.getConversationTranslationPreference(args);
}

function resolveConversationPreviewPortDefaultCustomerLanguage(
  request: ConversationTranslationPreviewContextRequestV1 & RuntimeBridgeTargetMetaV1
): string | null {
  const userId = authRuntime.snapshot().userId;
  if (!userId) {
    return null;
  }
  return localPersistenceRuntime.resolvePlatformInstance({
    userId,
    instanceId: request.accountId
  })?.customerLanguage ?? null;
}

async function ensureRuntimeTranslationPreviewContactProfile(
  request: ConversationTranslationPreviewContextRequestV1 & RuntimeBridgeTargetMetaV1,
  context: ConversationTranslationPreviewContextV1
): Promise<ConversationTranslationPreviewContextV1> {
  if (context.matchedContactId) {
    return context;
  }

  const scopedAccountId = buildContactProfileScopedAccountId(request.platform, request.accountId);
  const conversation = buildTranslationPreviewRuntimeContactProfileConversation(request, context);
  const conversationId = normalizeRuntimeContactProfilePanelText(conversation.conversationId);
  const peerId = normalizeRuntimeContactProfilePanelText(conversation.peerId) || conversationId;
  const title = normalizeRuntimeContactProfilePanelText(conversation.title) || peerId || conversationId;
  if (!scopedAccountId || !conversationId || !peerId || !title) {
    return context;
  }

  const autoCreateKey = `${scopedAccountId}|${conversationId}|${peerId}`;
  pruneRuntimeContactProfileAutoCreateCache(Date.now());
  if (
    runtimeContactProfileAutoCreateInFlight.has(autoCreateKey) ||
    runtimeContactProfileAutoAttemptedAt.has(autoCreateKey)
  ) {
    return context;
  }

  runtimeContactProfileAutoCreateInFlight.add(autoCreateKey);
  try {
    const fieldSchemas = (await contactProfileRuntime.getEffectiveSchemas().catch((error) => {
      console.warn('[translation-preview-profile] effective schema load failed for auto create', {
        platform: request.platform,
        instanceId: request.accountId,
        scopedAccountId,
        conversationId,
        error: error instanceof Error ? error.message : String(error)
      });
      return null;
    }))?.fieldSchema ?? null;
    const firstContactDate = await resolveRuntimeContactProfilePanelFirstConversationDate(
      request.platform,
      request.accountId,
      {
        ...conversation,
        conversationId,
        peerId,
        title
      }
    ).catch((error) => {
      console.warn('[translation-preview-profile] first contact date resolve failed for auto create', {
        platform: request.platform,
        instanceId: request.accountId,
        scopedAccountId,
        conversationId,
        error: error instanceof Error ? error.message : String(error)
      });
      return '';
    });
    const createPayload = buildRuntimeContactProfilePanelCreatePayload(
      {
        ...conversation,
        conversationId,
        peerId,
        title
      },
      {},
      fieldSchemas,
      firstContactDate
    );
    if (!createPayload) {
      return context;
    }

    await ensureRuntimeContactProfileAccountSnapshot(request, scopedAccountId);
    const created = await createRuntimeContactProfileWithValidationFallback(
      scopedAccountId,
      createPayload,
      firstContactDate,
      fieldSchemas
    );
    runtimeContactProfileAutoCreatedAt.set(autoCreateKey, Date.now());
    runtimeContactProfileAutoAttemptedAt.set(autoCreateKey, Date.now());

    console.info('[translation-preview-profile] contact profile auto created from active conversation', {
      platform: request.platform,
      instanceId: request.accountId,
      scopedAccountId,
      conversationId,
      contactId: created.profile.contact.id
    });

    if (isRuntimePlatform(request.platform)) {
      emitContactProfileRefreshRequest({
        platform: request.platform,
        instanceId: request.accountId,
        contactId: created.profile.contact.id,
        reason: 'translation-preview-auto-create',
        conversation: buildTranslationPreviewContactProfileRefreshConversation(request, context)
      });
      void refreshWorkspaceConversationDecorations(request.platform, request.accountId).catch((error) => {
        console.warn('[translation-preview-profile] auto create decoration refresh failed', {
          platform: request.platform,
          instanceId: request.accountId,
          conversationId,
          error: error instanceof Error ? error.message : String(error)
        });
      });
    }

    return {
      ...context,
      matchedContactId: created.profile.contact.id,
      disabledReason: context.disabledReason === 'contact_not_matched'
        ? 'missing_customer_language'
        : context.disabledReason
    };
  } catch (error) {
    runtimeContactProfileAutoAttemptedAt.set(autoCreateKey, Date.now());
    const recovered = await contactProfileRuntime.resolveObservedConversation({
      accountId: scopedAccountId,
      conversationId,
      peerId,
      title
    }).catch(() => null);
    if (recovered?.matched) {
      const recoveredTargetLang = normalizePreviewLanguageCode(
        typeof recovered.detail?.profileData?.language === 'string'
          ? recovered.detail.profileData.language
          : null
      );
      return {
        ...context,
        matchedContactId: recovered.matched.id,
        targetLang: recoveredTargetLang,
        targetLangLabel: resolvePreviewLanguageLabel(recoveredTargetLang),
        targetLangSource: recoveredTargetLang ? 'profile' : context.targetLangSource,
        disabledReason: recoveredTargetLang ? null : 'missing_customer_language'
      };
    }
    console.warn('[translation-preview-profile] contact profile auto create skipped', {
      platform: request.platform,
      instanceId: request.accountId,
      scopedAccountId,
      conversationId,
      error: error instanceof Error ? error.message : String(error)
    });
    return context;
  } finally {
    runtimeContactProfileAutoCreateInFlight.delete(autoCreateKey);
  }
}

function applyConversationTranslationPreviewEffectiveCustomerLanguage(
  request: ConversationTranslationPreviewContextRequestV1 & RuntimeBridgeTargetMetaV1,
  context: ConversationTranslationPreviewContextV1
): ConversationTranslationPreviewContextV1 {
  const phoneCountryLanguage =
    context.targetLangSource === 'phone_country_auto'
      ? context.targetLang
      : null;
  const profileLanguage =
    context.targetLangSource === 'phone_country_auto'
      ? null
      : context.targetLang;
  const effective = resolveEffectiveCustomerLanguage({
    profileLanguage,
    phoneCountryLanguage,
    portDefaultLanguage: profileLanguage || phoneCountryLanguage
      ? null
      : resolveConversationPreviewPortDefaultCustomerLanguage(request),
    userDefaultLanguage: profileLanguage || phoneCountryLanguage
      ? null
      : localPersistenceRuntime.snapshot().workspacePreference?.defaultCustomerLanguage ?? null
  });

  if (!effective.targetLang) {
    return {
      ...context,
      targetLang: null,
      targetLangLabel: null,
      targetLangSource: 'missing',
      targetLangConfidence: null,
      phoneCountryCode: null
    };
  }

  return {
    ...context,
    targetLang: effective.targetLang,
    targetLangLabel: effective.targetLangLabel,
    targetLangSource: effective.source,
    targetLangConfidence: effective.source === 'phone_country_auto' ? context.targetLangConfidence ?? 'high' : null,
    phoneCountryCode: effective.source === 'phone_country_auto' ? context.phoneCountryCode ?? null : null,
    enabled: true,
    disabledReason: null
  };
}

type ConversationTranslationPreviewLanguageOverride = {
  targetLang: string;
  targetLangLabel: string | null;
  updatedAt: string;
};

const conversationTranslationPreviewLanguageOverrides = new Map<
  string,
  ConversationTranslationPreviewLanguageOverride
>();

function buildConversationTranslationPreviewLanguageOverrideKey(
  request: ConversationTranslationPreviewContextRequestV1 & RuntimeBridgeTargetMetaV1
): string | null {
  const platform = request.platform.trim();
  const accountId = request.accountId.trim();
  const conversationId = String(request.conversationId ?? '').trim();
  const peerId = String(request.peerId ?? '').trim();
  const title = String(request.title ?? '').trim();
  const conversationKey = conversationId || peerId || title;
  if (!platform || !accountId || !conversationKey) {
    return null;
  }
  return `${platform}:${accountId}:${conversationKey}`;
}

function rememberConversationTranslationPreviewLanguageOverride(
  request: ConversationTranslationPreviewContextRequestV1 & RuntimeBridgeTargetMetaV1,
  targetLang: string
): ConversationTranslationPreviewLanguageOverride | null {
  const normalizedTargetLang = normalizePreviewLanguageCode(targetLang) ?? targetLang.trim();
  const key = buildConversationTranslationPreviewLanguageOverrideKey(request);
  if (!key || !normalizedTargetLang) {
    return null;
  }
  const override: ConversationTranslationPreviewLanguageOverride = {
    targetLang: normalizedTargetLang,
    targetLangLabel: resolvePreviewLanguageLabel(normalizedTargetLang),
    updatedAt: new Date().toISOString()
  };
  conversationTranslationPreviewLanguageOverrides.set(key, override);
  return override;
}

function applyConversationTranslationPreviewLanguageOverride(
  request: ConversationTranslationPreviewContextRequestV1 & RuntimeBridgeTargetMetaV1,
  context: ConversationTranslationPreviewContextV1
): ConversationTranslationPreviewContextV1 {
  const key = buildConversationTranslationPreviewLanguageOverrideKey(request);
  const override = key ? conversationTranslationPreviewLanguageOverrides.get(key) : null;
  if (!override) {
    return context;
  }
  return {
    ...context,
    targetLang: override.targetLang,
    targetLangLabel: override.targetLangLabel,
    targetLangSource: 'manual_override',
    enabled: true,
    disabledReason: null
  };
}

function buildConversationTranslationPreviewLanguageOverrideFallback(input: {
  request: ConversationTranslationPreviewContextRequestV1 & RuntimeBridgeTargetMetaV1;
  currentContext: ConversationTranslationPreviewContextV1;
  override: ConversationTranslationPreviewLanguageOverride;
}): ConversationTranslationPreviewContextV1 {
  return applyConversationTranslationPreviewLanguageOverride(input.request, {
    ...input.currentContext,
    targetLang: input.override.targetLang,
    targetLangLabel: input.override.targetLangLabel,
    targetLangSource: 'manual_override',
    enabled: true,
    disabledReason: null
  });
}

async function updateConversationTranslationPreviewContactLanguage(input: {
  request: ConversationTranslationPreviewContextRequestV1 & RuntimeBridgeTargetMetaV1;
  currentContext: ConversationTranslationPreviewContextV1;
  nextTargetLang: string;
  source: 'picker';
}): Promise<{
  changed: boolean;
  context: ConversationTranslationPreviewContextV1;
  targetLang?: string | null;
  targetLangLabel?: string | null;
}> {
  const nextTargetLang = normalizePreviewLanguageCode(input.nextTargetLang) ?? input.nextTargetLang.trim();
  if (!nextTargetLang) {
    return {
      changed: false,
      context: {
        ...input.currentContext,
        enabled: Boolean(input.currentContext.targetLang),
        disabledReason: input.currentContext.targetLang
          ? null
          : input.currentContext.disabledReason ?? 'contact_not_matched'
      },
      targetLang: input.currentContext.targetLang ?? null,
      targetLangLabel: input.currentContext.targetLangLabel ?? null
    };
  }

  const currentTargetLang = normalizePreviewLanguageCode(input.currentContext.targetLang) ?? '';
  if (nextTargetLang === currentTargetLang && input.currentContext.targetLangSource === 'profile') {
    return {
      changed: false,
      context: {
        ...input.currentContext,
        targetLang: nextTargetLang,
        targetLangLabel: resolvePreviewLanguageLabel(nextTargetLang),
        targetLangSource: 'profile',
        enabled: Boolean(nextTargetLang),
        disabledReason: nextTargetLang ? null : 'missing_customer_language'
      },
      targetLang: nextTargetLang,
      targetLangLabel: resolvePreviewLanguageLabel(nextTargetLang)
    };
  }

  const languageOverride = rememberConversationTranslationPreviewLanguageOverride(input.request, nextTargetLang);
  const languageOverrideFallback = languageOverride
    ? buildConversationTranslationPreviewLanguageOverrideFallback({
        request: input.request,
        currentContext: input.currentContext,
        override: languageOverride
      })
    : null;
  const scopedAccountId = buildContactProfileScopedAccountId(input.request.platform, input.request.accountId);
  const matchedContactId = input.currentContext.matchedContactId ?? null;
  const fieldSchemas = (await contactProfileRuntime.getEffectiveSchemas().catch((error) => {
    console.warn('[translation-preview-language] effective schema load failed', {
      platform: input.request.platform,
      instanceId: input.request.accountId,
      scopedAccountId,
      source: input.source,
      error: error instanceof Error ? error.message : String(error)
    });
    return null;
  }))?.fieldSchema ?? null;
  const conversation = buildTranslationPreviewRuntimeContactProfileConversation(input.request, input.currentContext);
  const firstContactDate = await resolveRuntimeContactProfilePanelFirstConversationDate(
    input.request.platform,
    input.request.accountId,
    conversation
  ).catch((error) => {
    console.warn('[translation-preview-language] first contact date resolve failed', {
      platform: input.request.platform,
      instanceId: input.request.accountId,
      scopedAccountId,
      conversationId: conversation.conversationId,
      source: input.source,
      error: error instanceof Error ? error.message : String(error)
    });
    return '';
  });
  if (!matchedContactId) {
    const createPayload = buildRuntimeContactProfilePanelCreatePayload(
      conversation,
      {
        language: nextTargetLang
      },
      fieldSchemas,
      firstContactDate
    );
    if (!createPayload) {
      if (languageOverrideFallback) {
        return {
          changed: true,
          context: languageOverrideFallback,
          targetLang: languageOverrideFallback.targetLang ?? nextTargetLang,
          targetLangLabel: languageOverrideFallback.targetLangLabel ?? resolvePreviewLanguageLabel(nextTargetLang)
        };
      }
      return {
        changed: false,
        context: {
          ...input.currentContext,
          enabled: Boolean(input.currentContext.targetLang),
          disabledReason: input.currentContext.targetLang
            ? null
            : input.currentContext.disabledReason ?? 'contact_not_matched'
        },
        targetLang: input.currentContext.targetLang ?? null,
        targetLangLabel: input.currentContext.targetLangLabel ?? null
      };
    }

    const created = await createRuntimeContactProfileWithValidationFallback(
      scopedAccountId,
      createPayload,
      firstContactDate,
      fieldSchemas
    ).catch((error) => {
      if (!languageOverrideFallback) {
        throw error;
      }
      console.warn('[translation-preview-language] contact language create failed; using local override', {
        platform: input.request.platform,
        instanceId: input.request.accountId,
        scopedAccountId,
        source: input.source,
        targetLang: languageOverrideFallback.targetLang ?? nextTargetLang,
        error: error instanceof Error ? error.message : String(error)
      });
      return null;
    });
    if (!created) {
      if (!languageOverrideFallback) {
        throw new Error('contact language create failed');
      }
      return {
        changed: true,
        context: languageOverrideFallback,
        targetLang: languageOverrideFallback.targetLang ?? nextTargetLang,
        targetLangLabel: languageOverrideFallback.targetLangLabel ?? resolvePreviewLanguageLabel(nextTargetLang)
      };
    }
    const updatedTargetLang =
      normalizePreviewLanguageCode(
        typeof created.profile.profileData?.language === 'string'
          ? created.profile.profileData.language
          : nextTargetLang
      ) ?? nextTargetLang;
    const updatedTargetLangLabel = resolvePreviewLanguageLabel(updatedTargetLang);

    console.info('[translation-preview-language] contact language created from conversation', {
      platform: input.request.platform,
      instanceId: input.request.accountId,
      scopedAccountId,
      contactId: created.profile.contact.id,
      source: input.source,
      targetLang: updatedTargetLang
    });

    if (isRuntimePlatform(input.request.platform)) {
      emitContactProfileRefreshRequest({
        platform: input.request.platform,
        instanceId: input.request.accountId,
        contactId: created.profile.contact.id,
        reason: 'translation-preview-language',
        conversation: buildTranslationPreviewContactProfileRefreshConversation(input.request, input.currentContext)
      });
    }

    if (isRuntimePlatform(input.request.platform)) {
      await patchRuntimeConversationLanguageDecoration(input.request.platform, input.request.accountId, {
        conversationId: conversation.conversationId,
        matchedContactId: created.profile.contact.id,
        languageText: formatPreviewLanguageLabelForCompactDisplay(updatedTargetLangLabel || updatedTargetLang, updatedTargetLang)
      });
      await refreshWorkspaceConversationDecorations(input.request.platform, input.request.accountId);
      setTimeout(() => {
        void refreshWorkspaceConversationDecorations(input.request.platform, input.request.accountId).catch((error) => {
          console.warn('[translation-preview-language] delayed decoration refresh failed', {
            platform: input.request.platform,
            instanceId: input.request.accountId,
            error: error instanceof Error ? error.message : String(error)
          });
        });
      }, 240);
    }

    const refreshedContext = await resolveConversationTranslationPreviewContextForRuntime(input.request).catch(() => null);
    if (refreshedContext) {
      return {
        changed: true,
        context: {
          ...input.currentContext,
          ...refreshedContext,
          matchedContactId: refreshedContext.matchedContactId ?? created.profile.contact.id,
          targetLang: updatedTargetLang,
          targetLangLabel: updatedTargetLangLabel,
          targetLangSource: 'profile',
          enabled: Boolean(updatedTargetLang),
          disabledReason: updatedTargetLang ? null : 'missing_customer_language'
        },
        targetLang: updatedTargetLang,
        targetLangLabel: updatedTargetLangLabel
      };
    }

    return {
      changed: true,
      context: {
        ...input.currentContext,
        matchedContactId: created.profile.contact.id,
        targetLang: updatedTargetLang,
        targetLangLabel: updatedTargetLangLabel,
        targetLangSource: 'profile',
        enabled: Boolean(updatedTargetLang),
        disabledReason: updatedTargetLang ? null : 'missing_customer_language'
      },
      targetLang: updatedTargetLang,
      targetLangLabel: updatedTargetLangLabel
    };
  }

  const updated = await (async () => {
    const detail = await contactProfileRuntime.getContactProfile(scopedAccountId, matchedContactId);
    const nextProfileData: Record<string, unknown> = {
      ...(detail.profileData ?? {}),
      language: nextTargetLang
    };
    applyRuntimeContactProfilePanelFirstContactDate(nextProfileData, fieldSchemas, firstContactDate);

    return contactProfileRuntime.patchContactProfile(scopedAccountId, matchedContactId, {
      profileData: nextProfileData
    });
  })().catch((error) => {
    if (!languageOverrideFallback) {
      throw error;
    }
    console.warn('[translation-preview-language] contact language update failed; using local override', {
      platform: input.request.platform,
      instanceId: input.request.accountId,
      scopedAccountId,
      contactId: matchedContactId,
      source: input.source,
      targetLang: languageOverrideFallback.targetLang ?? nextTargetLang,
      error: error instanceof Error ? error.message : String(error)
    });
    return null;
  });
  if (!updated) {
    if (!languageOverrideFallback) {
      throw new Error('contact language update failed');
    }
    return {
      changed: true,
      context: languageOverrideFallback,
      targetLang: languageOverrideFallback.targetLang ?? nextTargetLang,
      targetLangLabel: languageOverrideFallback.targetLangLabel ?? resolvePreviewLanguageLabel(nextTargetLang)
    };
  }

  const updatedTargetLang =
    normalizePreviewLanguageCode(
      typeof updated.profile.profileData?.language === 'string'
        ? updated.profile.profileData.language
        : nextTargetLang
    ) ?? nextTargetLang;
  const updatedTargetLangLabel = resolvePreviewLanguageLabel(updatedTargetLang);

  console.info('[translation-preview-language] contact language updated', {
    platform: input.request.platform,
    instanceId: input.request.accountId,
    scopedAccountId,
    contactId: input.currentContext.matchedContactId,
    source: input.source,
    targetLang: updatedTargetLang
  });

  if (isRuntimePlatform(input.request.platform)) {
    emitContactProfileRefreshRequest({
      platform: input.request.platform,
      instanceId: input.request.accountId,
      contactId: updated.profile.contact.id,
      reason: 'translation-preview-language',
      conversation: buildTranslationPreviewContactProfileRefreshConversation(input.request, input.currentContext)
    });
  }

  if (isRuntimePlatform(input.request.platform)) {
    await patchRuntimeConversationLanguageDecoration(input.request.platform, input.request.accountId, {
      conversationId: conversation.conversationId,
      matchedContactId: updated.profile.contact.id,
      languageText: formatPreviewLanguageLabelForCompactDisplay(updatedTargetLangLabel || updatedTargetLang, updatedTargetLang)
    });
    await refreshWorkspaceConversationDecorations(input.request.platform, input.request.accountId);
    setTimeout(() => {
      void refreshWorkspaceConversationDecorations(input.request.platform, input.request.accountId).catch((error) => {
        console.warn('[translation-preview-language] delayed decoration refresh failed', {
          platform: input.request.platform,
          instanceId: input.request.accountId,
          error: error instanceof Error ? error.message : String(error)
        });
      });
    }, 240);
  }

  const refreshedContext = await resolveConversationTranslationPreviewContextForRuntime(input.request).catch(() => null);

  if (refreshedContext) {
    return {
      changed: true,
      context: {
        ...input.currentContext,
        ...refreshedContext,
        matchedContactId: refreshedContext.matchedContactId ?? updated.profile.contact.id,
        targetLang: updatedTargetLang,
        targetLangLabel: updatedTargetLangLabel,
        targetLangSource: 'profile',
        enabled: Boolean(updatedTargetLang),
        disabledReason: updatedTargetLang ? null : 'missing_customer_language'
      },
      targetLang: updatedTargetLang,
      targetLangLabel: updatedTargetLangLabel
    };
  }

  return {
    changed: true,
    context: {
      ...input.currentContext,
      matchedContactId: updated.profile.contact.id,
      targetLang: updatedTargetLang,
      targetLangLabel: updatedTargetLangLabel,
      targetLangSource: 'profile',
      enabled: Boolean(updatedTargetLang),
      disabledReason: updatedTargetLang ? null : 'missing_customer_language'
    },
    targetLang: updatedTargetLang,
    targetLangLabel: updatedTargetLangLabel
  };
}

async function selectConversationTranslationPreviewLanguage(input: {
  request: ConversationTranslationPreviewLanguageSelectionRequestV1 & RuntimeBridgeTargetMetaV1;
  ownerWindow?: BrowserWindow | null;
}): Promise<ConversationTranslationPreviewLanguageSelectionResultV1> {
  const currentContext = await resolveConversationTranslationPreviewContextForRuntime(input.request);

  const selectedValue = await openLanguagePickerWindow(
    {
      locale: input.request.locale === 'en-US' ? 'en-US' : 'zh-CN',
      field: 'customer',
      selectedValue: currentContext.targetLang ?? undefined
    },
    input.ownerWindow ?? primaryWindow,
    {
      presentation: 'window'
    }
  );

  if (selectedValue === null) {
    return {
      changed: false,
      context: currentContext
    };
  }

  const updated = await updateConversationTranslationPreviewContactLanguage({
    request: input.request,
    currentContext,
    nextTargetLang: selectedValue,
    source: 'picker'
  });

  return {
    changed: updated.changed,
    context: updated.context
  };
}

ipcMain.handle(
  'kt4-desktop:runtime-request-translation-preview-context',
  async (
    _event,
    request: ConversationTranslationPreviewContextRequestV1 & RuntimeBridgeTargetMetaV1
  ): Promise<ConversationTranslationPreviewContextV1> => {
    const controller = resolveRuntimeInjectionController(request);
    if (!controller || (request.platform !== 'telegram' && request.platform !== 'whatsapp')) {
      const translationPreference = resolveRuntimeTranslationChannelPreference(request);
      const selectedProvider = translationPreference.selectedProvider;
      const composerTranslationChannel = translationPreference.composerTranslationChannel;
      const availableLocalProviders = getAvailableLocalTranslationProviderIds().map((provider) => ({
        id: provider,
        label: provider === 'gogopad-local' ? 'GoGoPad' : 'Google',
        enabled: true
      }));
      return {
        platform: request.platform,
        accountId: request.accountId,
        conversationId: request.conversationId ?? null,
        peerId: request.peerId ?? null,
        title: request.title ?? null,
        matchedContactId: null,
        sourceLang: 'zh-Hans-CN',
        sourceLangLabel: resolvePreviewLanguageLabel('zh-Hans-CN'),
        targetLang: null,
        targetLangLabel: null,
        targetLangSource: 'missing',
        selectedProvider,
        selectedProviderLabel: selectedProvider === 'gogopad-local' ? 'GoGoPad' : 'Google',
        availableLocalProviders,
        composerTranslationChannel,
        translationPreferenceScope: translationPreference.translationPreferenceScope,
        translationPreferenceUpdatedAt: translationPreference.translationPreferenceUpdatedAt,
        defaultTranslationChannel: translationPreference.defaultTranslationChannel,
        forceDefaultTranslationChannel: translationPreference.forceDefaultTranslationChannel,
        hasConversationPreference: translationPreference.hasConversationPreference,
        conversationPreferenceSuppressed: translationPreference.conversationPreferenceSuppressed,
        availableTranslationChannels: buildConversationTranslationPreviewChannelOptions({
          selectedProvider,
          composerTranslationChannel
        }),
        enabled: false,
        disabledReason: 'runtime_controller_not_found'
      };
    }

    return resolveConversationTranslationPreviewContextForRuntime(request);
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-select-translation-preview-language',
  async (
    _event,
    request: ConversationTranslationPreviewLanguageSelectionRequestV1 & RuntimeBridgeTargetMetaV1
  ): Promise<ConversationTranslationPreviewLanguageSelectionResultV1> => {
    const controller = resolveRuntimeInjectionController(request);
    if (!controller || (request.platform !== 'telegram' && request.platform !== 'whatsapp')) {
      throw new Error('runtime controller not found');
    }

    return selectConversationTranslationPreviewLanguage({
      request,
      ownerWindow: primaryWindow
    });
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-select-translation-preview-provider',
  async (
    _event,
    request: ConversationTranslationPreviewProviderSelectionRequestV1 & RuntimeBridgeTargetMetaV1
  ): Promise<ConversationTranslationPreviewProviderSelectionResultV1> => {
    const controller = resolveRuntimeInjectionController(request);
    if (!controller || (request.platform !== 'telegram' && request.platform !== 'whatsapp')) {
      throw new Error('runtime controller not found');
    }

    const currentPreference = resolveRuntimeTranslationChannelPreference(request);
    const nextProvider = request.provider === 'gogopad-local' ? 'gogopad-local' : 'google-local';
    const nextChannel = normalizeComposerTranslationChannel(request.composerTranslationChannel);
    const availableProviders = getAvailableLocalTranslationProviderIds();
    const preferenceArgs = buildConversationTranslationPreferenceArgs(request);
    if (!preferenceArgs) {
      throw new Error('conversation translation preference target not found');
    }
    const useTemporaryPreference =
      isWorkspaceDefaultTranslationChannelForced() || request.temporary === true;

    if (request.resetConversationPreference === true) {
      const deleted = useTemporaryPreference
        ? deleteRuntimeTemporaryTranslationChannelPreference(request)
        : localPersistenceRuntime.deleteConversationTranslationPreference(preferenceArgs);
      return {
        changed: deleted,
        context: await resolveConversationTranslationPreviewContextForRuntime(request)
      };
    }

    if (!availableProviders.includes(nextProvider)) {
      throw new Error('translation provider unavailable');
    }

    const providerChanged = currentPreference.selectedProvider !== nextProvider;
    const channelChanged = currentPreference.composerTranslationChannel !== nextChannel;
    const scopeChanged = useTemporaryPreference
      ? currentPreference.translationPreferenceScope !== 'temporary'
      : currentPreference.translationPreferenceScope !== 'conversation';
    if (useTemporaryPreference) {
      setRuntimeTemporaryTranslationChannelPreference(request, {
        provider: nextProvider,
        composerTranslationChannel: nextChannel
      });
      return {
        changed: scopeChanged || providerChanged || channelChanged,
        context: await resolveConversationTranslationPreviewContextForRuntime(request)
      };
    }

    localPersistenceRuntime.setConversationTranslationPreference({
      ...preferenceArgs,
      provider: nextProvider,
      composerTranslationChannel: nextChannel
    });

    return {
      changed: scopeChanged || providerChanged || channelChanged,
      context: await resolveConversationTranslationPreviewContextForRuntime(request)
    };
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-request-translation-preview',
  async (
    _event,
    request: LocalTranslationPreviewRequestV1 & RuntimeBridgeTargetMetaV1
  ): Promise<LocalTranslationPreviewResultV1> => {
    const controller = resolveRuntimeInjectionController(request);
    if (!controller || (request.platform !== 'telegram' && request.platform !== 'whatsapp')) {
      throw new Error('runtime controller not found');
    }

    const runtimeSnapshot = translationOrchestrator.snapshot();
    const requestWithContext =
      request.provider === 'ai-context' && request.aiMode !== 'input_refine_translate'
        ? {
            ...request,
            contextMessages: await buildAITranslationPreviewContextMessages(request)
          }
        : request;

    const selectedProvider =
      request.provider === 'ai-context'
        ? 'ai-context'
        : request.provider === 'google-local' || request.provider === 'gogopad-local'
          ? request.provider
          : coerceSelectedLocalTranslationProviderId(runtimeSnapshot.selectedPrimaryProvider);
    const previewCacheKey = buildLocalTranslationPreviewResultCacheKey(requestWithContext, selectedProvider);

    return requestLocalTranslationPreview(requestWithContext, {
      executeTranslation: async (translationRequest) => {
        const cached = readLocalTranslationPreviewResultCache(previewCacheKey, translationRequest);
        if (cached) {
          return cached;
        }
        const meteredRequest = withCurrentTranslationConsumptionMode(translationRequest);
        const result =
          selectedProvider === 'ai-context'
            ? await translateWithCurrentConsumptionMode(translationRequest, 'translation-preview')
            : await executeFastLocalComposerTranslationPreview(meteredRequest, requestWithContext);
        writeLocalTranslationPreviewResultCache(previewCacheKey, result);
        refreshEntitlementAfterChargedTranslation(result, 'desktop-entitlement-after-translation-preview');
        return result;
      },
      selectedProvider
    });
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-request-conversation-list-decorations',
  async (
    _event,
    request: RuntimeConversationListDecorationsRequestV1
  ): Promise<RuntimeConversationListDecorationsResultV1> => {
    const controller = resolveRuntimeInjectionController(request);
    if (!controller || (request.platform !== 'telegram' && request.platform !== 'whatsapp')) {
      console.warn('[runtime-bridge] stale conversation decoration request ignored', {
        platform: request.platform,
        viewId: request.viewId,
        accountId: request.accountId,
        rowCount: request.rows.length
      });
      return {
        decorations: []
      };
    }

    try {
      const decorationMode = request.decorationMode ?? 'all';
      const accountId = buildContactProfileScopedAccountId(request.platform, request.accountId);
      const preferences = {
        summaryVisibilityOverrides: resolveContactProfileSummaryVisibilityOverrides()
      };
      const refreshOptions = request.force === true ? { bypassCache: true } : undefined;
      const result = decorationMode === 'duplicate_only'
        ? buildRuntimeWhatsAppDuplicateFanOnlyBaselineResult(request)
        : await contactProfileRuntime.resolveConversationListDecorations(
            accountId,
            request.rows,
            preferences,
            refreshOptions
          );
      const enrichedResult = decorationMode === 'contact_only'
        ? result
        : await enrichRuntimeWhatsAppDuplicateFanDecorations(request, result);
      if (decorationMode !== 'duplicate_only') {
        scheduleRuntimeWhatsAppContactFactSync(request);
        scheduleRuntimeConversationProfileRecordsEnsure(request, enrichedResult.decorations);
      }
      return enrichedResult;
    } catch (error) {
      console.warn('[runtime-bridge] conversation decoration request failed', {
        platform: request.platform,
        viewId: request.viewId,
        accountId: request.accountId,
        rowCount: request.rows.length,
        error: error instanceof Error ? error.message : String(error)
      });
      return {
        decorations: []
      };
    }
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-contact-profile-panel-load',
  async (
    _event,
    request: RuntimeContactProfilePanelLoadRequestV1
  ): Promise<RuntimeContactProfilePanelLoadResultV1> => {
    const controller = resolveRuntimeInjectionController(request);
    if (!controller || (request.platform !== 'telegram' && request.platform !== 'whatsapp')) {
      throw new Error('runtime controller not found');
    }
    return loadRuntimeContactProfilePanel(request);
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-contact-profile-panel-save',
  async (
    _event,
    request: RuntimeContactProfilePanelSaveRequestV1
  ): Promise<RuntimeContactProfilePanelSaveResultV1> => {
    const controller = resolveRuntimeInjectionController(request);
    if (!controller || (request.platform !== 'telegram' && request.platform !== 'whatsapp')) {
      throw new Error('runtime controller not found');
    }
    return saveRuntimeContactProfilePanel(request);
  }
);

type RuntimeCustomerPortraitGenerateRequest = RuntimeBridgeTargetMetaV1 & {
  occurredAt: string;
  userIntent?: string;
  chartPreference?: CustomerInsightChartPreference;
  locale?: string;
  messageWindow?: CustomerInsightMessageWindowItem[];
  messageRefs?: Array<Record<string, unknown>>;
  conversationId?: string;
  contactId?: string;
  targetUid?: string;
  forceRefresh?: boolean;
};

type RuntimeCustomerPortraitListRequest = RuntimeBridgeTargetMetaV1 & {
  occurredAt: string;
  conversationId?: string;
  contactId?: string;
  targetUid?: string;
  limit?: number;
  offset?: number;
};

type RuntimeCustomerPortraitRefreshRequest = RuntimeBridgeTargetMetaV1 & {
  occurredAt: string;
  portraitId: string;
};

type RuntimeCustomerPortraitPatchRequest = RuntimeBridgeTargetMetaV1 & {
  occurredAt: string;
  portraitId: string;
  title?: string;
  isPrimary?: boolean;
};

type RuntimeCustomerPortraitDeleteRequest = RuntimeBridgeTargetMetaV1 & {
  occurredAt: string;
  portraitId: string;
};

function isRuntimeCustomerInsightRequestAllowed(request: RuntimeBridgeTargetMetaV1) {
  if (request.platform !== 'telegram' && request.platform !== 'whatsapp') {
    return false;
  }
  return Boolean(resolveRuntimeInjectionController(request));
}

function normalizeRuntimeCustomerInsightPortraitId(value: unknown) {
  const portraitId = normalizeCustomerInsightText(value);
  if (!portraitId) {
    throw new Error('customer_portrait_id_required');
  }
  return portraitId;
}

ipcMain.handle(
  'kt4-desktop:runtime-customer-portrait-generate',
  async (_event, request: RuntimeCustomerPortraitGenerateRequest): Promise<RuntimeCustomerPortraitTabV1> => {
    if (!isRuntimeCustomerInsightRequestAllowed(request)) {
      throw new Error('runtime controller not found');
    }
    const target = buildCustomerInsightTargetPayload(request);
    const portrait = await sendCustomerInsightGatewayRequest<CustomerInsightPortraitV1>({
      method: 'POST',
      endpoint: '/api/v1/customer-insight/portraits/generate',
      payload: {
        ...target,
        userIntent:
          normalizeCustomerInsightText(request.userIntent) ?? '综合客户画像和下一步跟进建议',
        chartPreference: normalizeCustomerInsightChartPreference(request.chartPreference),
        locale: normalizeCustomerInsightText(request.locale) ?? 'zh-CN',
        messageWindow: Array.isArray(request.messageWindow) ? request.messageWindow : [],
        messageRefs: Array.isArray(request.messageRefs) ? request.messageRefs : [],
        forceRefresh: request.forceRefresh === true
      }
    });
    return buildRuntimeCustomerPortraitTab(portrait, {
      userIntent: request.userIntent,
      fallbackTargetId: `${target.conversationId}:generated`
    });
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-customer-portrait-list',
  async (
    _event,
    request: RuntimeCustomerPortraitListRequest
  ): Promise<{ items: RuntimeCustomerPortraitTabV1[]; total: number; limit: number; offset: number }> => {
    if (!isRuntimeCustomerInsightRequestAllowed(request)) {
      return { items: [], total: 0, limit: normalizeCustomerInsightLimit(request?.limit), offset: 0 };
    }
    const limit = normalizeCustomerInsightLimit(request.limit);
    const offset = normalizeCustomerInsightOffset(request.offset);
    const target = buildCustomerInsightTargetPayload(request);
    const result = await sendCustomerInsightGatewayRequest<CustomerInsightPortraitListResultV1>({
      endpoint: '/api/v1/customer-insight/portraits',
      query: {
        platform: target.platform,
        accountId: target.accountId,
        conversationId: target.conversationId,
        contactId: target.contactId,
        targetUid: target.targetUid,
        limit,
        offset
      }
    });
    return {
      items: (Array.isArray(result.items) ? result.items : []).map((portrait) =>
        buildRuntimeCustomerPortraitTab(portrait, {
          userIntent: portrait.userIntent,
          fallbackTargetId: `${target.conversationId}:listed`
        })
      ),
      total: Number.isFinite(result.total) ? result.total : 0,
      limit: Number.isFinite(result.limit) ? result.limit : limit,
      offset: Number.isFinite(result.offset) ? result.offset : offset
    };
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-customer-portrait-refresh',
  async (_event, request: RuntimeCustomerPortraitRefreshRequest): Promise<RuntimeCustomerPortraitTabV1> => {
    if (!isRuntimeCustomerInsightRequestAllowed(request)) {
      throw new Error('runtime controller not found');
    }
    const portraitId = normalizeRuntimeCustomerInsightPortraitId(request.portraitId);
    const portrait = await sendCustomerInsightGatewayRequest<CustomerInsightPortraitV1>({
      method: 'POST',
      endpoint: `/api/v1/customer-insight/portraits/${encodeURIComponent(portraitId)}/refresh`
    });
    return buildRuntimeCustomerPortraitTab(portrait, {
      fallbackTargetId: portraitId
    });
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-customer-portrait-patch',
  async (_event, request: RuntimeCustomerPortraitPatchRequest): Promise<RuntimeCustomerPortraitTabV1> => {
    if (!isRuntimeCustomerInsightRequestAllowed(request)) {
      throw new Error('runtime controller not found');
    }
    const portraitId = normalizeRuntimeCustomerInsightPortraitId(request.portraitId);
    const payload: Record<string, unknown> = {};
    const title = normalizeCustomerInsightText(request.title);
    if (title) {
      payload.title = title;
    }
    if (typeof request.isPrimary === 'boolean') {
      payload.isPrimary = request.isPrimary;
    }
    const portrait = await sendCustomerInsightGatewayRequest<CustomerInsightPortraitV1>({
      method: 'PATCH',
      endpoint: `/api/v1/customer-insight/portraits/${encodeURIComponent(portraitId)}`,
      payload
    });
    return buildRuntimeCustomerPortraitTab(portrait, {
      fallbackTargetId: portraitId
    });
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-customer-portrait-delete',
  async (_event, request: RuntimeCustomerPortraitDeleteRequest): Promise<{ id: string }> => {
    if (!isRuntimeCustomerInsightRequestAllowed(request)) {
      throw new Error('runtime controller not found');
    }
    const portraitId = normalizeRuntimeCustomerInsightPortraitId(request.portraitId);
    await sendCustomerInsightGatewayRequest<Record<string, unknown>>({
      method: 'DELETE',
      endpoint: `/api/v1/customer-insight/portraits/${encodeURIComponent(portraitId)}`
    });
    return { id: portraitId };
  }
);

type RuntimeQuickPhraseCapabilityRequest = RuntimeBridgeTargetMetaV1 & {
  occurredAt: string;
  forceRefresh?: boolean;
};

type RuntimeQuickPhraseCategoriesRequest = RuntimeBridgeTargetMetaV1 & {
  occurredAt: string;
};

type RuntimeQuickPhraseListRequest = RuntimeBridgeTargetMetaV1 & QuickPhraseListRequestV1 & {
  occurredAt: string;
  phrasePlatform?: string;
};

type RuntimeQuickPhraseMarkUsageRequest = RuntimeBridgeTargetMetaV1 & {
  occurredAt: string;
  phraseId: string;
};

function buildRuntimeQuickPhraseDisabledCapability(reason: string): QuickPhraseCapabilitySnapshotV1 {
  return {
    module: 'quick-phrase',
    status: 'disabled',
    enabled: false,
    readOnly: false,
    reason,
    retryable: true,
    updatedAt: new Date().toISOString()
  };
}

function isRuntimeQuickPhraseRequestAllowed(request: RuntimeBridgeTargetMetaV1) {
  if (request.platform !== 'telegram' && request.platform !== 'whatsapp') {
    return false;
  }
  return Boolean(resolveRuntimeInjectionController(request));
}

function normalizeRuntimeQuickPhraseLimit(limit: unknown) {
  const numeric = Number(limit ?? 80);
  if (!Number.isFinite(numeric)) {
    return 80;
  }
  return Math.min(100, Math.max(1, Math.floor(numeric)));
}

function normalizeRuntimeQuickPhraseOffset(offset: unknown) {
  const numeric = Number(offset ?? 0);
  if (!Number.isFinite(numeric)) {
    return 0;
  }
  return Math.max(0, Math.floor(numeric));
}

ipcMain.handle(
  'kt4-desktop:runtime-quick-phrase-get-capability',
  async (_event, request: RuntimeQuickPhraseCapabilityRequest): Promise<QuickPhraseCapabilitySnapshotV1> => {
    if (!isRuntimeQuickPhraseRequestAllowed(request)) {
      return buildRuntimeQuickPhraseDisabledCapability('runtime_controller_not_found');
    }
    return quickPhraseRuntime.getCapability({ forceRefresh: request.forceRefresh === true });
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-quick-phrase-list-categories',
  async (_event, request: RuntimeQuickPhraseCategoriesRequest): Promise<QuickPhraseCategoryListResponseV1> => {
    if (!isRuntimeQuickPhraseRequestAllowed(request)) {
      return { items: [] };
    }
    return quickPhraseRuntime.listCategories();
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-quick-phrase-list',
  async (_event, request: RuntimeQuickPhraseListRequest): Promise<QuickPhraseListResponseV1> => {
    const limit = normalizeRuntimeQuickPhraseLimit(request?.limit);
    const offset = normalizeRuntimeQuickPhraseOffset(request?.offset);
    if (!isRuntimeQuickPhraseRequestAllowed(request)) {
      return { items: [], total: 0, limit, offset };
    }
    const phrasePlatform = `${request.phrasePlatform ?? request.platform ?? ''}`.trim() || request.platform;
    return quickPhraseRuntime.listPhrases({
      q: request.q?.trim() || undefined,
      categoryId: request.categoryId?.trim() || undefined,
      status: request.status ?? 'enabled',
      platform: phrasePlatform,
      replyType: request.replyType,
      tag: request.tag?.trim() || undefined,
      ownerQuery: request.ownerQuery?.trim() || undefined,
      limit,
      offset
    });
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-quick-phrase-mark-usage',
  async (_event, request: RuntimeQuickPhraseMarkUsageRequest): Promise<QuickPhraseV1> => {
    if (!isRuntimeQuickPhraseRequestAllowed(request)) {
      throw new Error('runtime controller not found');
    }
    const phraseId = `${request.phraseId ?? ''}`.trim();
    if (!phraseId) {
      throw new Error('quick_phrase_id_required');
    }
    return quickPhraseRuntime.markUsage(phraseId);
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-copy-text',
  async (_event, request: {
    text?: unknown;
    platform?: unknown;
    viewId?: unknown;
    accountId?: unknown;
    source?: unknown;
    messageId?: unknown;
    conversationId?: unknown;
  }): Promise<{ ok: boolean; copiedCharCount: number; error?: string }> => {
    const text = String(request?.text ?? '')
      .replace(/[\u200b\u200c\u200d\ufeff]/g, '')
      .replace(/\u00a0/g, ' ')
      .replace(/\r\n?/g, '\n')
      .trim();
    if (!text) {
      return { ok: false, copiedCharCount: 0, error: 'empty_text' };
    }
    clipboard.writeText(text);
    return { ok: true, copiedCharCount: text.length };
  }
);

ipcMain.handle('kt4-desktop:runtime-request-send-gate', async (_event, request: RuntimeSendGateRequestV1) => {
  const controller = resolveRuntimeInjectionController(request);
  if (!controller) {
    console.warn('[runtime-bridge] stale send gate request ignored', {
      platform: request.platform,
      viewId: request.viewId,
      accountId: request.accountId
    });
    return {
      allowed: false,
      mode: 'strict',
      reasonCode: 'runtime_controller_not_found',
      message: 'runtime controller not found'
    } satisfies RuntimeSendGateResultV1;
  }

  return controller.handleSendGateRequest(request);
});

ipcMain.handle(
  'kt4-desktop:runtime-prepare-outgoing',
  async (_event, request: RuntimeOutgoingPrepareRequestV1): Promise<RuntimeOutgoingPrepareResultV1> => {
    const controller = resolveRuntimeInjectionController(request);
    if (!controller) {
      console.warn('[runtime-bridge] stale outgoing prepare request ignored', {
        platform: request.platform,
        viewId: request.viewId,
        accountId: request.accountId
      });
      return {
        allowed: false,
        mode: 'strict',
        clientMessageId: request.clientMessageId,
        sourceText: request.sourceText,
        requestedSourceLang: request.requestedSourceLang,
        targetLang: request.targetLang,
        provider: request.provider,
        reasonCode: 'runtime_controller_not_found',
        message: 'runtime controller not found'
      };
    }

    return controller.handleOutgoingPrepareRequest(request);
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-inject-composer-text',
  async (
    _event,
    request: RuntimeComposerTextInjectionRequestV1
  ): Promise<RuntimeComposerTextInjectionResultV1> => {
    const controller = resolveRuntimeInjectionController(request);
    if (!controller) {
      console.warn('[runtime-bridge] stale composer text injection request ignored', {
        platform: request.platform,
        viewId: request.viewId,
        accountId: request.accountId
      });
      return {
        ok: false,
        method: 'host_insert_text',
        replaceExisting: request.replaceExisting !== false,
        error: 'runtime_controller_not_found'
      };
    }

    return injectRuntimeComposerText(request);
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-send-quick-phrase',
  async (
    _event,
    request: RuntimeComposerTextInjectionRequestV1
  ): Promise<{
    ok: boolean;
    method: 'managed_enter' | 'managed_button' | 'native_button' | 'host_quick_phrase_send';
    error?: string;
  }> => {
    const controller = resolveRuntimeInjectionController(request);
    if (!controller) {
      console.warn('[runtime-bridge] stale quick phrase send request ignored', {
        platform: request.platform,
        viewId: request.viewId,
        accountId: request.accountId
      });
      return {
        ok: false,
        method: 'host_quick_phrase_send',
        error: 'runtime_controller_not_found'
      };
    }

    return triggerRuntimeQuickPhraseSend(request);
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-send-quick-phrase-media',
  async (
    _event,
    request: RuntimeQuickPhraseMediaSendRequest
  ): Promise<RuntimeQuickPhraseMediaSendResult> => {
    const controller = resolveRuntimeInjectionController(request);
    if (!controller) {
      console.warn('[runtime-bridge] stale quick phrase media send request ignored', {
        platform: request.platform,
        viewId: request.viewId,
        accountId: request.accountId
      });
      return {
        ok: false,
        method: 'host_quick_phrase_media_send',
        error: 'runtime_controller_not_found'
      };
    }

    return triggerRuntimeQuickPhraseMediaSend(request);
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-open-customer-portrait-panel',
  async (_event, request: { platform?: string; instanceId?: string }): Promise<{ ok: boolean; error?: string }> => {
    return openWorkspaceCustomerPortraitPanel(request ?? {});
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-close-customer-portrait-panel',
  async (_event, request: { platform?: string; instanceId?: string }): Promise<{ ok: boolean; error?: string }> => {
    return closeWorkspaceCustomerPortraitPanel(request ?? {});
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-close-contact-profile-panel',
  async (_event, request: { platform?: string; instanceId?: string }): Promise<{ ok: boolean; error?: string }> => {
    return closeWorkspaceContactProfilePanel(request ?? {});
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-resolve-message-display-translations',
  async (
    _event,
    request: RuntimeMessageDisplayTranslationResolveRequestV1
  ): Promise<RuntimeMessageDisplayTranslationResolveResultV1> => {
    const requestedTargetLang =
      normalizePreviewLanguageCode(request.targetLang) ?? `${request.targetLang ?? ''}`.trim();
    const targetLang = requestedTargetLang || resolveConversationArchiveTargetLang();
    const mode = request.mode ?? resolveConversationArchiveTranslationMode(request.platform);
    const items = Array.isArray(request.items) ? request.items : [];
    const controller = resolveRuntimeInjectionController(request);
    if (!controller) {
      console.warn('[runtime-bridge] stale message display translation request ignored', {
        platform: request.platform,
        viewId: request.viewId,
        accountId: request.accountId,
        itemCount: items.length
      });
      const skippedItems = items.map((item) => ({
        messageId: `${item.messageId ?? ''}`.trim() || undefined,
        clientMessageId: `${item.clientMessageId ?? ''}`.trim() || undefined,
        status: 'skipped' as const,
        targetLang,
        reasonCode: 'runtime_controller_not_found'
      }));
      return {
        platform: request.platform,
        viewId: request.viewId,
        accountId: request.accountId,
        conversationId: request.conversationId,
        targetLang,
        mode,
        resolvedAt: new Date().toISOString(),
        items: skippedItems,
        summary: {
          totalCount: skippedItems.length,
          readyCount: 0,
          pendingCount: 0,
          skippedCount: skippedItems.length,
          failedCount: 0,
          cachedCount: 0,
          queuedCount: 0
        }
      };
    }

    const hydrationKey = buildConversationArchiveHydrationStateKey({
      platform: request.platform,
      accountId: request.accountId,
      conversationId: request.conversationId,
      targetLang,
      mode
    });
    const hydrationInFlight = conversationArchiveHydrationInFlight.get(hydrationKey);
    if (hydrationInFlight) {
      await hydrationInFlight.catch(() => undefined);
    }

    return messageDisplayTranslationResolver.resolve({
      ...request,
      targetLang,
      mode,
      items
    }, { awaitQueued: true });
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-ai-composer-assist-availability',
  async (
    _event,
    request: RuntimeAIComposerAssistAvailabilityRequestV1
  ): Promise<RuntimeAIComposerAssistAvailabilityResultV1> => {
    const controller = resolveRuntimeInjectionController(request);
    if (!controller) {
      return {
        available: false,
        reasonCode: 'runtime_controller_not_found',
        checkedAt: new Date().toISOString(),
        baseUrl: String(gatewayBaseUrl ?? '').trim().replace(/\/$/, ''),
        path: REMOTE_RUNTIME_GATEWAY_PATH,
        modes: {
          refine_translate: false,
          reply_suggest: false
        }
      };
    }
    return probeAIComposerAssistAvailability(request.force === true);
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-ai-composer-assist',
  async (_event, request: RuntimeAIComposerAssistRequestV1): Promise<RuntimeAIComposerAssistResultV1> => {
    return requestAIComposerAssist(request);
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-ai-message-display-retranslate-availability',
  async (
    _event,
    request: RuntimeAIMessageDisplayRetranslateAvailabilityRequestV1
  ): Promise<RuntimeAIMessageDisplayRetranslateAvailabilityResultV1> => {
    const controller = resolveRuntimeInjectionController(request);
    if (!controller) {
      return {
        available: false,
        reasonCode: 'runtime_controller_not_found',
        checkedAt: new Date().toISOString(),
        baseUrl: `${gatewayBaseUrl ?? ''}`.trim().replace(/\/$/, ''),
        path: REMOTE_RUNTIME_GATEWAY_PATH
      };
    }
    return probeAIMessageDisplayRetranslateAvailability(request.force === true);
  }
);

ipcMain.handle(
  'kt4-desktop:runtime-ai-message-display-retranslate',
  async (
    _event,
    request: RuntimeAIMessageDisplayRetranslateRequestV1
  ): Promise<RuntimeAIMessageDisplayRetranslateResultV1> => {
    return requestAIMessageDisplayRetranslate(request);
  }
);

ipcMain.handle('kt4-desktop:runtime-log', async (_event, signal: RuntimeBridgeLogSignalV1) => {
  const controller = resolveRuntimeInjectionController(signal);
  if (!controller) {
    console.warn('[runtime-bridge] stale log ignored', {
      platform: signal.platform,
      viewId: signal.viewId,
      accountId: signal.accountId,
      level: signal.level,
      message: signal.message
    });
    return;
  }

  await controller.handleLog(signal);
});

ipcMain.handle(
  'kt4-desktop:plugin-resolve-official',
  async (
    _event,
    args?: {
      correlationId?: string;
      overrides?: Partial<RegistryResolveRequestV1>;
    }
  ): Promise<RegistryResolveResponseV1> => {
    const response = await pluginResolutionRuntime.resolveOfficial(args);
    await syncRuntimePluginPlans();
    return response;
  }
);

ipcMain.handle(
  'kt4-desktop:plugin-apply-official-updates',
  async (
    _event,
    args?: {
      correlationId?: string;
      overrides?: Partial<RegistryResolveRequestV1>;
      forceCleanupPendingTasks?: boolean;
    }
  ): Promise<HostPluginResolutionSnapshot> => {
    try {
      const cleanupResults = await cleanupPluginUpdatePendingTasks({
        force: args?.forceCleanupPendingTasks === true
      });
      assertPluginUpdateCleanupReady(cleanupResults);
      await pluginResolutionRuntime.applyOfficialUpdate(args);
      pluginResolutionRuntime.markOfficialUpdateReinjecting();
      await syncRuntimePluginPlans();
      pluginResolutionRuntime.markOfficialUpdateSucceeded('applied_and_reinjected');
      return pluginResolutionRuntime.snapshot();
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'plugin_update_apply_failed';
      const rolledBack = pluginResolutionRuntime.rollbackOfficialUpdate(reason);
      if (rolledBack) {
        try {
          await syncRuntimePluginPlans();
        } catch (rollbackError) {
          console.warn('[plugin-runtime] rollback plan sync failed', {
            error: rollbackError instanceof Error ? rollbackError.message : String(rollbackError)
          });
        }
      }
      throw error;
    }
  }
);

ipcMain.handle(
  'kt4-desktop:plugin-create-debug-session',
  async (
    _event,
    args: {
      pluginId: string;
      platform?: string;
      reason?: string;
      correlationId?: string;
      workspaceSessionId?: string;
    }
  ): Promise<DebugSessionV1> => {
    const session = await pluginResolutionRuntime.createAndAttachDebugOverride(args);
    await syncRuntimePluginPlans();
    return session;
  }
);

ipcMain.handle(
  'kt4-desktop:plugin-attach-debug-override',
  async (
    _event,
    args: {
      sessionId: string;
      correlationId?: string;
    }
  ): Promise<DebugSessionV1 | undefined> => {
    const session = await pluginResolutionRuntime.attachDebugOverride(args.sessionId, args.correlationId);
    await syncRuntimePluginPlans();
    return session;
  }
);

ipcMain.handle('kt4-desktop:plugin-clear-debug-override', async (): Promise<HostPluginResolutionSnapshot> => {
  pluginResolutionRuntime.clearDebugOverride();
  await syncRuntimePluginPlans();
  return pluginResolutionRuntime.snapshot();
});

ipcMain.handle('kt4-desktop:get-plugin-resolution-snapshot', async (): Promise<HostPluginResolutionSnapshot> => {
  return pluginResolutionRuntime.snapshot();
});

ipcMain.handle(
  'kt4-desktop:contact-profile-refresh-conversation-decorations',
  async (
    _event,
    args?: {
      platform?: string | null;
      instanceId?: string | null;
    }
  ): Promise<void> => {
    await refreshWorkspaceConversationDecorations(args?.platform ?? null, args?.instanceId ?? null);
  }
);

async function buildDesktopRuntimeSummary(args?: {
  forceEntitlementRefresh?: boolean;
  skipEntitlementRefresh?: boolean;
}): Promise<HostRuntimeSnapshot> {
  await syncPrivateServiceContext();
  if (!args?.skipEntitlementRefresh) {
    if (args?.forceEntitlementRefresh) {
      await refreshEntitlementRuntime('desktop-entitlement-statusbar-manual-refresh');
    } else {
      await entitlementRuntime.syncIfStale('desktop-entitlement-statusbar-summary', 30_000);
    }
  }
  const [selectedNode, snapshot, contactProfileServiceSnapshot] = await Promise.all([
    proxySelector.select({
      platform: 'telegram',
      sessionId: 'telegram-pilot-session'
    }),
    runtime.snapshot(),
    contactProfileRuntime.getServiceCompatibilitySnapshot()
  ]);
  return {
    ...snapshot,
    services: snapshot.services.map((service) =>
      service.serviceName === contactProfileServiceSnapshot.serviceName
        ? {
            ...service,
            status: contactProfileServiceSnapshot.status,
            capabilities: contactProfileServiceSnapshot.capabilities,
            requiredCapabilities: contactProfileServiceSnapshot.requiredCapabilities,
            missingCapabilities: contactProfileServiceSnapshot.missingCapabilities,
            lastCheckedAt: contactProfileServiceSnapshot.lastCheckedAt,
            lastError: contactProfileServiceSnapshot.lastError
          }
        : service
    ),
    translation: {
      ...snapshot.translation,
      ...translationSnapshot
    },
    proxy: snapshot.proxy
      ? {
          ...snapshot.proxy,
          selectedNodeId: selectedNode?.id ?? snapshot.proxy.selectedNodeId ?? null
        }
      : undefined
  };
}

ipcMain.handle(
  'kt4-desktop:get-runtime-summary',
  async (
    _event,
    args?: {
      forceEntitlementRefresh?: boolean;
    }
  ): Promise<HostRuntimeSnapshot> => {
    return buildDesktopRuntimeSummary(args);
  }
);

ipcMain.handle('kt4-desktop:network-log-list', async () => networkLogRuntime.snapshot());

ipcMain.handle('kt4-desktop:network-log-clear', async () => networkLogRuntime.clear());

ipcMain.handle('kt4-desktop:network-log-set-enabled', async (_event, args: { enabled: boolean }) =>
  networkLogRuntime.setEnabled(Boolean(args?.enabled))
);

ipcMain.handle('kt4-desktop:network-log-open-window', async (event, args: { locale?: DesktopBrandLocale } | undefined) => {
  await openNetworkLogWindow(
    {
      locale: args?.locale === 'en-US' ? 'en-US' : 'zh-CN'
    },
    BrowserWindow.fromWebContents(event.sender)
  );
});

ipcMain.handle(
  'kt4-desktop:force-workspace-runtime-probe',
  async (
    _event,
    args: {
      platform: string;
      instanceId: string;
    }
  ): Promise<DesktopWorkspaceRuntimeProbeResult> => {
    return forceWorkspaceRuntimeProbe(args);
  }
);

ipcMain.handle(
  'kt4-desktop:force-workspace-runtime-reinject',
  async (
    _event,
    args: {
      platform: string;
      instanceId: string;
    }
  ): Promise<DesktopWorkspaceRuntimeReinjectResult> => {
    return forceWorkspaceRuntimeReinject(args);
  }
);

ipcMain.handle(
  'kt4-desktop:verify-register-invitation',
  async (_event, args: Kt4InvitationVerifyRequestV1): Promise<Kt4InvitationVerifyResultV1> => {
    const inviteCode = typeof args?.inviteCode === 'string' ? args.inviteCode.trim() : '';
    if (!inviteCode) {
      throw new Error('invite_code_required');
    }
    return authClient.verifyInvitation({ inviteCode }, 'desktop-register-invitation-verify');
  }
);

ipcMain.handle(
  'kt4-desktop:register-account',
  async (_event, args: Kt4InvitationAcceptRequestV1): Promise<Kt4InvitationAcceptResultV1> => {
    const inviteCode = typeof args?.inviteCode === 'string' ? args.inviteCode.trim() : '';
    const username = typeof args?.username === 'string' ? args.username.trim() : '';
    const displayName = typeof args?.displayName === 'string' ? args.displayName.trim() : '';
    const password = typeof args?.password === 'string' ? args.password : '';
    if (!inviteCode || !username || !password) {
      throw new Error('invite_code_username_password_required');
    }
    return authClient.acceptInvitationRegistration(
      {
        inviteCode,
        username,
        displayName,
        password
      },
      'desktop-register-invitation-accept'
    );
  }
);

ipcMain.handle('kt4-desktop:get-auth-snapshot', async (): Promise<DesktopAuthSnapshotV1> => {
  const snapshot = authRuntime.snapshot();
  if (snapshot.status !== 'authenticated') {
    const refreshed = await authRuntime.refreshPublicBrandProfile({
      status: snapshot.status,
      lastError: snapshot.lastError
    });
    syncDesktopBrandPresentation(refreshed);
    return refreshed;
  }
  return snapshot;
});

ipcMain.handle(
  'kt4-desktop:switch-active-context',
  async (_event, args: { contextId: string }): Promise<DesktopAuthSnapshotV1> => {
    const snapshot = await authRuntime.switchActiveContext(args);
    if (snapshot.status === 'authenticated' && snapshot.userId) {
      runtimeIdentityRuntime.clear();
      await runtimeIdentityRuntime.sync('desktop-auth-context-switch');
      runtimeContext.identity = {
        ...runtimeContext.identity,
        deviceId: runtimeIdentityRuntime.deviceId()
      };
      entitlementRuntime.clear();
      broadcastEntitlementStatusBarChanged('desktop-context-switch-entitlement-reset', entitlementRuntime.snapshot());
    }
    return snapshot;
  }
);

ipcMain.handle('kt4-desktop:set-ui-locale', async (_event, args: { locale?: string } | string) => {
  const locale = normalizeDesktopBrandLocale(typeof args === 'string' ? args : args?.locale);
  if (locale && isDesktopBrandLocaleAvailable(locale)) {
    setDesktopBrandLocale(locale);
    void applyWorkspaceRuntimeUiLocaleToAll(locale);
  }
  return {
    locale: resolveDesktopBrandLocale(),
    appTitle: resolveDesktopAppTitle()
  };
});

ipcMain.handle('kt4-desktop:get-ui-language-messages', async (_event, args: { locale?: string } | string) => {
  const locale =
    normalizeDesktopBrandLocale(typeof args === 'string' ? args : args?.locale) ??
    resolveDesktopBrandLocale();
  return clientLanguageRuntime.messages(locale, buildCorrelationId('desktop-client-language-messages'));
});

ipcMain.handle('kt4-desktop:get-my-consumption-mode-policy', async (): Promise<DesktopConsumptionModePolicyV1 | null> => {
  const snapshot = consumptionModeRuntime.snapshot();
  if (snapshot.status === 'ready' && snapshot.policy) {
    return snapshot.policy;
  }
  const refreshed = await consumptionModeRuntime.sync(buildCorrelationId('desktop-consumption-mode-policy'));
  return refreshed.policy ?? null;
});

ipcMain.handle(
  'kt4-desktop:apply-auto-consumption-mode',
  async (
    _event,
    args?: {
      selectedMode?: Kt4ConsumptionModeCodeV1 | null;
    }
  ): Promise<DesktopConsumptionModePolicyV1 | null> => {
    void args;
    const correlationId = buildCorrelationId('desktop-consumption-mode-auto-refresh');
    const snapshot = await consumptionModeRuntime.sync(correlationId);
    const policy = snapshot.policy ?? null;
    broadcastConsumptionModePolicyChanged(correlationId, policy);
    return policy;
  }
);

ipcMain.handle(
  'kt4-desktop:switch-my-consumption-mode',
  async (
    _event,
    args: {
      selectedMode: Kt4ConsumptionModeCodeV1;
    }
  ): Promise<DesktopConsumptionModeSwitchResult> => {
    const correlationId = buildCorrelationId('desktop-consumption-mode-switch');
    const refreshed = await consumptionModeRuntime.switchMode(args.selectedMode, correlationId);
    if (refreshed.status !== 'ready' || !refreshed.policy) {
      throw new Error(refreshed.lastError ?? 'desktop_consumption_mode_switch_failed');
    }

    const policy = refreshed.policy;
    broadcastConsumptionModePolicyChanged(correlationId, policy);
    const entitlement = await refreshEntitlementRuntime('desktop-entitlement-after-mode-switch');
    const runtimeSummary = await buildDesktopRuntimeSummary({ skipEntitlementRefresh: true });
    const entitlementRefreshFailed = entitlement.status === 'failed';
    return {
      status: entitlementRefreshFailed ? 'policy-saved-entitlement-refresh-failed' : 'ok',
      policy,
      entitlement,
      runtimeSummary,
      ...(entitlementRefreshFailed && entitlement.lastError ? { error: entitlement.lastError } : {})
    };
  }
);

ipcMain.handle('kt4-desktop:list-my-teams', async (): Promise<DesktopTeamSummaryV1[]> => {
  return listMyTeams();
});

ipcMain.handle('kt4-desktop:get-my-team-overview', async (): Promise<DesktopTeamOverviewV1> => {
  return getMyTeamOverview();
});

ipcMain.handle('kt4-desktop:get-my-team-membership-overview', async (): Promise<DesktopTeamOverviewV1> => {
  return getMyTeamMembershipOverview();
});

ipcMain.handle(
  'kt4-desktop:create-my-team',
  async (_event, request: DesktopTeamCreateRequestV1): Promise<DesktopTeamDetailV1> => {
    return createMyTeam(request);
  }
);

ipcMain.handle(
  'kt4-desktop:get-my-team-detail',
  async (_event, args: { teamId: string }): Promise<DesktopTeamDetailV1> => {
    return getMyTeamDetail(args.teamId);
  }
);

ipcMain.handle(
  'kt4-desktop:list-my-team-members',
  async (_event, args: { teamId: string }): Promise<DesktopTeamMemberV1[]> => {
    return listMyTeamMembers(args.teamId);
  }
);

ipcMain.handle(
  'kt4-desktop:add-my-team-member',
  async (_event, request: DesktopTeamMemberAddRequestV1): Promise<DesktopTeamMemberV1> => {
    return addMyTeamMember(request);
  }
);

ipcMain.handle(
  'kt4-desktop:set-my-team-member-role',
  async (_event, args: { teamId: string; userId: string; role: DesktopTeamRoleV1 }): Promise<DesktopTeamMemberV1> => {
    return setMyTeamMemberRole(args.teamId, args.userId, args.role);
  }
);

ipcMain.handle(
  'kt4-desktop:remove-my-team-member',
  async (_event, args: { teamId: string; userId: string }): Promise<DesktopTeamMemberV1> => {
    return removeMyTeamMember(args.teamId, args.userId);
  }
);

ipcMain.handle('kt4-desktop:get-local-persistence-snapshot', async (): Promise<DesktopLocalPersistenceSnapshotV1> => {
  return localPersistenceRuntime.snapshot();
});

async function persistBusinessDnsPreference(
  businessDns: NonNullable<DesktopLocalPersistenceSnapshotV1['workspacePreference']>['businessDns']
) {
  const authSnapshot = authRuntime.snapshot();
  if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
    throw new Error('auth_required');
  }
  const snapshot = await localPersistenceRuntime.setWorkspacePreference({
    userId: authSnapshot.userId,
    businessDns
  });
  setBusinessDnsRuntimePreference(snapshot.workspacePreference?.businessDns);
  return snapshot;
}

ipcMain.handle('kt4-desktop:set-business-dns-mode', async (_event, mode: DesktopBusinessDnsModeV1) => {
  const current = localPersistenceRuntime.snapshot().workspacePreference?.businessDns;
  const selectedProviderId =
    mode === 'enabled'
      ? current?.selectedProviderId ?? current?.recommendedProviderId ?? 'cloudflare'
      : current?.selectedProviderId ?? null;
  return persistBusinessDnsPreference({
    mode: mode === 'off' || mode === 'enabled' ? mode : 'auto',
    selectedProviderId,
    recommendedProviderId: current?.recommendedProviderId ?? null,
    lastCheckedAt: current?.lastCheckedAt ?? null,
    lastError: current?.lastError ?? null,
    results: current?.results ?? []
  });
});

ipcMain.handle('kt4-desktop:set-business-dns-provider', async (_event, providerId: DesktopBusinessDnsProviderIdV1) => {
  const current = localPersistenceRuntime.snapshot().workspacePreference?.businessDns;
  if (current?.mode !== 'enabled') {
    throw new Error('business_dns_manual_selection_requires_enabled_mode');
  }
  const candidate = current.results.find((result) => result.providerId === providerId);
  if (!candidate?.selectable || providerId === 'system') {
    throw new Error('business_dns_provider_not_selectable');
  }
  return persistBusinessDnsPreference({
    ...current,
    selectedProviderId: providerId,
    results: current.results.map((result) => ({
      ...result,
      selected: result.providerId === providerId
    }))
  });
});

ipcMain.handle('kt4-desktop:refresh-business-dns-probe', async () => {
  setBusinessDnsRuntimePreference(localPersistenceRuntime.snapshot().workspacePreference?.businessDns);
  const preference = await probeBusinessDnsProviders({ force: true });
  return persistBusinessDnsPreference(preference);
});

ipcMain.handle(
  'kt4-desktop:quick-phrase-customer-send-state-list',
  async (
    _event,
    args: DesktopQuickPhraseCustomerSendStateListRequestV1
  ): Promise<DesktopQuickPhraseCustomerSendStateV1[]> => {
    const authSnapshot = authRuntime.snapshot();
    if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
      throw new Error('auth_required');
    }
    return localPersistenceRuntime.listQuickPhraseCustomerSendStates({
      userId: authSnapshot.userId,
      ...args
    });
  }
);

ipcMain.handle(
  'kt4-desktop:quick-phrase-customer-send-state-upsert',
  async (
    _event,
    args: DesktopQuickPhraseCustomerSendStateUpsertRequestV1
  ): Promise<DesktopQuickPhraseCustomerSendStateV1> => {
    const authSnapshot = authRuntime.snapshot();
    if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
      throw new Error('auth_required');
    }
    return localPersistenceRuntime.upsertQuickPhraseCustomerSendState({
      userId: authSnapshot.userId,
      ...args
    });
  }
);

ipcMain.handle('kt4-desktop:set-default-proxy-assignment-mode', async (_event, mode: 'direct' | 'auto') => {
  return localPersistenceRuntime.setWorkspacePreference({
    userId: authRuntime.snapshot().userId,
    defaultProxyAssignmentMode: mode === 'auto' ? 'auto' : 'direct'
  });
});

ipcMain.handle(
  'kt4-desktop:upsert-social-proxy-config',
  async (
    _event,
    args: {
      id?: string;
      name: string;
      protocol: 'http' | 'https' | 'socks5';
      host: string;
      port: number;
      username?: string | null;
      password?: string | null;
      preservePassword?: boolean;
      enabled?: boolean;
      remark?: string | null;
    }
  ) => {
    const authSnapshot = authRuntime.snapshot();
    if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
      throw new Error('auth_required');
    }
    return localPersistenceRuntime.upsertSocialProxyConfig({
      userId: authSnapshot.userId,
      ...args
    });
  }
);

ipcMain.handle('kt4-desktop:delete-social-proxy-config', async (_event, args: { id: string }) => {
  const authSnapshot = authRuntime.snapshot();
  if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
    throw new Error('auth_required');
  }
  return localPersistenceRuntime.deleteSocialProxyConfig({
    userId: authSnapshot.userId,
    id: args.id
  });
});

ipcMain.handle('kt4-desktop:set-social-proxy-enabled', async (_event, args: { id: string; enabled: boolean }) => {
  const authSnapshot = authRuntime.snapshot();
  if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
    throw new Error('auth_required');
  }
  return localPersistenceRuntime.setSocialProxyEnabled({
    userId: authSnapshot.userId,
    id: args.id,
    enabled: args.enabled
  });
});

ipcMain.handle('kt4-desktop:test-social-proxy-config', async (_event, args: { id: string }) => {
  const authSnapshot = authRuntime.snapshot();
  if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
    throw new Error('auth_required');
  }
  const snapshot = localPersistenceRuntime.snapshot();
  const proxy = snapshot.socialProxies?.find((item) => item.id === args.id);
  if (!proxy) {
    throw new Error('social_proxy_config_not_found');
  }

  const checkedAt = new Date().toISOString();
  const startedAt = Date.now();
  const tempPartition = `persist:kt4.proxy-check.${authSnapshot.userId}.${proxy.id}`;
  const proxySession = session.fromPartition(tempPartition);
  const protocol = proxy.protocol === 'socks5' ? 'socks5' : proxy.protocol;
  const proxyRules = `${protocol}://${proxy.host}:${proxy.port}`;
  const secret = localPersistenceRuntime.getSocialProxySecret({
    userId: authSnapshot.userId,
    id: proxy.id
  });
  const loginHandler = (
    event: Electron.Event,
    _webContents: WebContents,
    request: Electron.AuthenticationResponseDetails,
    _authInfo: Electron.AuthInfo,
    callback: (username?: string, password?: string) => void
  ) => {
    event.preventDefault();
    callback(proxy.username ?? '', secret?.password ?? '');
  };
  app.on('login', loginHandler);
  try {
    await proxySession.setProxy({ proxyRules });
    const response = await net.fetch('https://www.cloudflare.com/cdn-cgi/trace', {
      session: proxySession
    } as unknown as RequestInit);
    if (!response.ok) {
      throw new Error(`proxy_check_http_${response.status}`);
    }
    const traceText = await response.text();
    const traceEntries = new Map(
      traceText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const separatorIndex = line.indexOf('=');
          return separatorIndex > 0
            ? [line.slice(0, separatorIndex), line.slice(separatorIndex + 1)]
            : [line, ''];
        })
    );
    const egressIp = traceEntries.get('ip') ?? null;
    const countryCode = traceEntries.get('loc') ?? null;
    const countryLabel = resolveNetworkCountryLabel(countryCode);
    return localPersistenceRuntime.updateSocialProxyCheckResult({
      userId: authSnapshot.userId,
      id: proxy.id,
      status: 'ok',
      egressIp,
      geoText: countryLabel,
      latencyMs: Date.now() - startedAt,
      checkedAt
    });
  } catch (error) {
    return localPersistenceRuntime.updateSocialProxyCheckResult({
      userId: authSnapshot.userId,
      id: proxy.id,
      status: 'failed',
      egressIp: null,
      geoText: error instanceof Error ? error.message : 'proxy_check_failed',
      latencyMs: Date.now() - startedAt,
      checkedAt
    });
  } finally {
    app.off('login', loginHandler);
  }
});

ipcMain.handle('kt4-desktop:probe-network-egress', async (): Promise<DesktopNetworkEgressProbeV1> => {
  const authSnapshot = authRuntime.snapshot();
  if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
    throw new Error('auth_required');
  }
  return probeDirectNetworkEgress();
});

ipcMain.handle('kt4-desktop:get-conversation-archive-snapshot', async () => {
  const riskMirrorOutbox = await conversationArchiveRuntime.getRiskMirrorSnapshot().catch((error) => ({
    error: error instanceof Error ? error.message : 'risk_mirror_snapshot_failed'
  }));
  return {
    ...conversationArchiveRuntime.snapshot(),
    riskMirror: {
      outbox: riskMirrorOutbox,
      dispatch: riskMirrorSnapshot
    },
    translationReuse: {
      reusableTranslationCacheSize: conversationArchiveReusableTranslationCache.size,
      gapFillInFlightCount: conversationArchiveGapFillInFlight.size,
      lastHydration: lastConversationArchiveHydrationState
    }
  };
});

ipcMain.handle('kt4-desktop:conversation-risk-mirror-backfill', async (_event, args?: {
  userId?: string | null;
  startedAt?: string | null;
  endedAt?: string | null;
  includePrivate?: boolean | null;
  pageSize?: number | null;
  runId?: string | null;
  triggerSource?: string | null;
  flush?: boolean | null;
}) => {
  return runRiskMirrorBackfill(args);
});

ipcMain.handle('kt4-desktop:get-conversation-risk-mirror-backfill-run', async (_event, args?: { runId?: string | null }) => {
  const runId = `${args?.runId ?? ''}`.trim();
  if (!runId) {
    return null;
  }
  return conversationArchiveRuntime.getRiskMirrorBackfillRun(runId);
});

ipcMain.handle('kt4-desktop:get-conversation-asset-runtime-snapshot', async () => {
  await reconcileConversationAssetLocalProcessingFromRuntime();
  return conversationAssetRuntime.snapshot();
});

ipcMain.handle('kt4-desktop:get-conversation-asset-processing-snapshot', async () => {
  await reconcileConversationAssetLocalProcessingFromRuntime();
  const processingSnapshot = buildConversationAssetProcessingSnapshot(conversationAssetRuntime.snapshot(), {
    stagingRootPath: conversationArchiveRuntime.snapshot().assetStagingPath ?? null
  });
  const pendingUploadQueue = await conversationArchiveRuntime.queryAssetUploadQueue({
    limit: 50,
    statuses: ['pending_upload']
  });
  const enrichedPendingUploadItems = enrichConversationArchiveAttachmentViewWithProcessing(pendingUploadQueue.items, {
    runtimeSnapshot: conversationAssetRuntime.snapshot(),
    stagingRootPath: conversationArchiveRuntime.snapshot().assetStagingPath ?? null
  });
  const uploadPreparation = buildConversationAssetUploadPreparationResult(
    {
      limit: 50
    },
    enrichedPendingUploadItems
  );
  const objectUploadPreparation = buildConversationAssetObjectUploadPreparationResult(
    {
      limit: 50
    },
    enrichedPendingUploadItems,
    conversationAssetRuntime.snapshot()
  );
  const registrationPreparation = buildConversationAssetRegistrationPreparationResult(
    {
      limit: 50
    },
    enrichedPendingUploadItems
  );
  return {
    ...processingSnapshot,
    uploadPreparation,
    objectUploadPreparation,
    registrationPreparation,
    executionPlan: buildConversationAssetExecutionPlan({
      processingSnapshot,
      uploadPreparation,
      objectUploadPreparation,
      registrationPreparation
    }),
    lastReconcile: lastConversationAssetProcessingReconcile
  };
});

ipcMain.handle('kt4-desktop:run-conversation-asset-processing-reconcile', async () => {
  await reconcileConversationAssetLocalProcessingFromRuntime();
  const processingSnapshot = buildConversationAssetProcessingSnapshot(conversationAssetRuntime.snapshot(), {
    stagingRootPath: conversationArchiveRuntime.snapshot().assetStagingPath ?? null
  });
  const pendingUploadQueue = await conversationArchiveRuntime.queryAssetUploadQueue({
    limit: 50,
    statuses: ['pending_upload']
  });
  const enrichedPendingUploadItems = enrichConversationArchiveAttachmentViewWithProcessing(pendingUploadQueue.items, {
    runtimeSnapshot: conversationAssetRuntime.snapshot(),
    stagingRootPath: conversationArchiveRuntime.snapshot().assetStagingPath ?? null
  });
  const uploadPreparation = buildConversationAssetUploadPreparationResult(
    {
      limit: 50
    },
    enrichedPendingUploadItems
  );
  const objectUploadPreparation = buildConversationAssetObjectUploadPreparationResult(
    {
      limit: 50
    },
    enrichedPendingUploadItems,
    conversationAssetRuntime.snapshot()
  );
  const registrationPreparation = buildConversationAssetRegistrationPreparationResult(
    {
      limit: 50
    },
    enrichedPendingUploadItems
  );
  return {
    ...processingSnapshot,
    uploadPreparation,
    objectUploadPreparation,
    registrationPreparation,
    executionPlan: buildConversationAssetExecutionPlan({
      processingSnapshot,
      uploadPreparation,
      objectUploadPreparation,
      registrationPreparation
    }),
    lastReconcile: lastConversationAssetProcessingReconcile
  };
});

ipcMain.handle(
  'kt4-desktop:conversation-asset-runtime-transition',
  async (
    _event,
    args: {
      assetLocalId: string;
      transition: {
        type:
          | 'start-local-staging'
          | 'complete-local-staging'
          | 'issue-upload-authorization'
          | 'begin-object-storage-upload'
          | 'complete-object-storage-upload'
          | 'begin-asset-service-registration'
          | 'complete-asset-service-registration'
          | 'mark-retryable-failure'
          | 'mark-permanent-failure'
          | 'retry';
        at?: string;
        error?: string;
        localStagingPath?: string;
        uploadSessionId?: string;
        authorizationId?: string;
        authorizationExpiresAt?: string;
        objectKey?: string;
        assetServiceAssetId?: string;
      };
    }
  ) => {
    const transitioned = await transitionConversationAssetUploadRuntime(args);
    await reconcileConversationAssetLocalProcessingFromRuntime();
    return transitioned;
  }
);

ipcMain.handle(
  'kt4-desktop:conversation-archive-open-conversation',
  async (
    _event,
    args: ConversationArchiveOpenConversationQueryInputV1
  ): Promise<ConversationArchiveOpenConversationResultV1> => {
    await reconcileConversationAssetLocalProcessingFromRuntime();
    const result = await conversationArchiveRuntime.openConversation(args);
    const attachmentView = enrichConversationArchiveAttachmentViewWithProcessing(
      await conversationArchiveRuntime.queryConversationAttachments({
        platform: args.platform,
        accountId: args.accountId,
        conversationId: args.conversationId
      }),
      {
        runtimeSnapshot: conversationAssetRuntime.snapshot(),
        stagingRootPath: conversationArchiveRuntime.snapshot().assetStagingPath ?? null
      }
    );
    const attachmentControlSurface = buildConversationArchiveAttachmentControlSurface({
      attachmentView,
      runtimeSnapshot: conversationAssetRuntime.snapshot(),
      stagingRootPath: conversationArchiveRuntime.snapshot().assetStagingPath ?? null
    });
    const summary: ConversationArchiveOpenConversationResultV1['summary'] = {
      ...result.summary,
      attachmentProcessingSummary: attachmentControlSurface.summary
    };
    return {
      ...result,
      summary,
      attachmentProcessingControl: attachmentControlSurface.control
    };
  }
);

ipcMain.handle(
  'kt4-desktop:conversation-archive-query-asset-upload-queue',
  async (
    _event,
    args: ConversationArchiveQueryAssetUploadQueueInputV1
  ): Promise<ConversationArchiveQueryAssetUploadQueueResultV1> => {
    return conversationArchiveRuntime.queryAssetUploadQueue(args);
  }
);

ipcMain.handle(
  'kt4-desktop:conversation-archive-query-context',
  async (
    _event,
    args: ConversationArchiveQueryConversationContextInputV1
  ): Promise<ConversationArchiveQueryConversationContextResultV1> => {
    await reconcileConversationAssetLocalProcessingFromRuntime();
    const result = await conversationArchiveRuntime.queryConversationContext(args);
    const attachmentView = enrichConversationArchiveAttachmentViewWithProcessing(result.attachmentView, {
      runtimeSnapshot: conversationAssetRuntime.snapshot(),
      stagingRootPath: conversationArchiveRuntime.snapshot().assetStagingPath ?? null
    });
    const attachmentControlSurface = buildConversationArchiveAttachmentControlSurface({
      attachmentView,
      runtimeSnapshot: conversationAssetRuntime.snapshot(),
      stagingRootPath: conversationArchiveRuntime.snapshot().assetStagingPath ?? null
    });
    return {
      ...result,
      summary: {
        ...result.summary,
        attachmentProcessingSummary: attachmentControlSurface.summary
      },
      attachmentView,
      attachmentProcessingControl: attachmentControlSurface.control
    };
  }
);

registerContactProfileIpcHandlers(ipcMain, contactProfileRuntime);
registerQuickPhraseIpcHandlers(ipcMain, quickPhraseRuntime);
registerAnnouncementIpcHandlers(ipcMain, announcementRuntime);
registerSupportIpcHandlers(ipcMain, supportRuntime);

ipcMain.handle(
  'kt4-desktop:duplicate-fan-check',
  async (
    _event,
    args: DesktopDuplicateFanCheckRequestV1
  ): Promise<DesktopDuplicateFanCheckResponseV1> => duplicateFanRuntime.check(args)
);

ipcMain.handle(
  'kt4-desktop:duplicate-fan-batch-check',
  async (
    _event,
    args: DesktopDuplicateFanBatchCheckRequestV1
  ): Promise<DesktopDuplicateFanBatchCheckResponseV1> => duplicateFanRuntime.checkBatch(args)
);

ipcMain.handle(
  'kt4-desktop:duplicate-fan-apply-decision',
  async (
    _event,
    args: DesktopDuplicateFanApplyDecisionRequestV1
  ): Promise<DesktopDuplicateFanApplyDecisionResponseV1> => duplicateFanRuntime.applyDecision(args)
);



ipcMain.handle(
  'kt4-desktop:valid-contact-list-bindable-tickets',
  async (
    _event,
    args: DesktopValidContactBindableTicketListRequestV1
  ): Promise<DesktopValidContactBindableTicketListResponseV1> => duplicateFanRuntime.listBindableValidContactTickets(args)
);

ipcMain.handle(
  'kt4-desktop:valid-contact-get-ticket-stats-tree',
  async (
    _event,
    args: { ticketId: string }
  ): Promise<DesktopValidContactTicketStatsTreeResponseV1> => duplicateFanRuntime.getValidContactTicketStatsTree(args)
);

ipcMain.handle(
  'kt4-desktop:valid-contact-list-added-contacts',
  async (
    _event,
    args: DesktopValidContactAddedContactListRequestV1
  ): Promise<DesktopValidContactAddedContactListResponseV1> => duplicateFanRuntime.listValidContactAddedContacts(args)
);

ipcMain.handle(
  'kt4-desktop:valid-contact-sync-runtime-contacts',
  async (
    _event,
    args?: { platform?: RuntimePlatform | 'all' | string; accountId?: string }
  ): Promise<RuntimeContactSnapshotSyncResult> => syncRuntimeContactSnapshotsForValidContact(args)
);

ipcMain.handle(
  'kt4-desktop:valid-contact-list-platform-account-candidates',
  async (
    _event,
    args: DesktopValidContactPlatformAccountCandidateListRequestV1
  ): Promise<DesktopValidContactPlatformAccountCandidateListResponseV1> => duplicateFanRuntime.listValidContactPlatformAccountCandidates(args)
);

ipcMain.handle(
  'kt4-desktop:valid-contact-bind-selected-platform-account-to-ticket',
  async (
    _event,
    args: DesktopValidContactBindSelectedPlatformAccountRequestV1
  ): Promise<DesktopValidContactAccountBindingListResponseV1> => duplicateFanRuntime.bindSelectedPlatformAccountToTicket(args)
);

ipcMain.handle(
  'kt4-desktop:valid-contact-patch-ticket-account-binding',
  async (
    _event,
    args: DesktopValidContactPatchAccountBindingRequestV1
  ): Promise<DesktopValidContactAccountBindingV1> => duplicateFanRuntime.patchTicketAccountBinding(args)
);

ipcMain.handle(
  'kt4-desktop:valid-contact-patch-ticket-account-binding-snapshot',
  async (
    _event,
    args: DesktopValidContactPatchAccountBindingSnapshotRequestV1
  ): Promise<DesktopValidContactAccountBindingV1> => duplicateFanRuntime.patchTicketAccountBindingSnapshot(args)
);


ipcMain.handle(
  'kt4-desktop:valid-contact-delete-ticket-account-binding',
  async (
    _event,
    args: DesktopValidContactDeleteAccountBindingRequestV1
  ): Promise<DesktopValidContactDeleteAccountBindingResponseV1> => duplicateFanRuntime.deleteTicketAccountBinding(args)
);

ipcMain.handle(
  'kt4-desktop:duplicate-fan-workbench-snapshot',
  async (): Promise<DesktopDuplicateFanWorkbenchSnapshotV1> => duplicateFanWorkbenchRuntime.getSnapshot()
);

ipcMain.handle(
  'kt4-desktop:duplicate-fan-workbench-import-current',
  async (
    _event,
    args: DesktopDuplicateFanWorkbenchImportRequestV1
  ): Promise<DesktopDuplicateFanWorkbenchSnapshotV1> => duplicateFanWorkbenchRuntime.importCurrentItems(args)
);

ipcMain.handle(
  'kt4-desktop:duplicate-fan-workbench-clear-current',
  async (): Promise<DesktopDuplicateFanWorkbenchSnapshotV1> => duplicateFanWorkbenchRuntime.clearCurrentItems()
);

ipcMain.handle(
  'kt4-desktop:duplicate-fan-workbench-delete-current-item',
  async (
    _event,
    args: { id: string }
  ): Promise<DesktopDuplicateFanWorkbenchSnapshotV1> => duplicateFanWorkbenchRuntime.deleteCurrentItem(args)
);

ipcMain.handle(
  'kt4-desktop:duplicate-fan-workbench-run-current',
  async (
    _event,
    args?: DesktopDuplicateFanWorkbenchRunRequestV1
  ): Promise<DesktopDuplicateFanWorkbenchSnapshotV1> => duplicateFanWorkbenchRuntime.runCurrentBatch(args)
);

ipcMain.handle(
  'kt4-desktop:duplicate-fan-workbench-get-batch-detail',
  async (
    _event,
    args: { batchId: string }
  ): Promise<DesktopDuplicateFanWorkbenchBatchDetailV1 | null> => duplicateFanWorkbenchRuntime.getBatchDetail(args)
);

ipcMain.handle(
  'kt4-desktop:duplicate-fan-workbench-delete-batch',
  async (
    _event,
    args: { batchId: string }
  ): Promise<DesktopDuplicateFanWorkbenchSnapshotV1> => duplicateFanWorkbenchRuntime.deleteBatch(args)
);

ipcMain.handle(
  'kt4-desktop:duplicate-fan-workbench-restore-batch',
  async (
    _event,
    args: DesktopDuplicateFanWorkbenchRestoreBatchRequestV1
  ): Promise<DesktopDuplicateFanWorkbenchSnapshotV1> => duplicateFanWorkbenchRuntime.restoreBatch(args)
);
announcementRuntime.onSnapshotChanged((snapshot) => {
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) {
      sendDesktopChannel(window.webContents, 'kt4-desktop:announcement-snapshot-changed', snapshot);
    }
  }
});
quickPhraseRuntime.onCapabilityChanged((snapshot) => {
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) {
      sendDesktopChannel(window.webContents, 'kt4-desktop:quick-phrase-capability-changed', snapshot);
    }
  }
});

ipcMain.handle(
  'kt4-desktop:contact-profile-confirm-context-switch',
  async (
    _event,
    args: {
      locale: DesktopBrandLocale;
      targetTitle: string;
    }
  ): Promise<'cancel' | 'discard' | 'save'> => {
    const isZh = isChineseDesktopUiLocale(args?.locale);
    const targetTitle = String(args?.targetTitle ?? '').trim() || (isZh ? '新的客户会话' : 'the next customer conversation');
    const ownerWindow = primaryWindow ?? BrowserWindow.getFocusedWindow() ?? null;
    const dialogOptions: MessageBoxOptions = {
      type: 'question',
      buttons: [
        isZh ? '取消' : 'Cancel',
        isZh ? '放弃修改并切换' : 'Discard and switch',
        isZh ? '保存并切换' : 'Save and switch'
      ] as string[],
      defaultId: 2,
      cancelId: 0,
      noLink: true,
      title: resolveDesktopAppTitle(),
      message: isZh ? '有未保存的附加信息修改' : 'Unsaved customer profile changes',
      detail: isZh
        ? `当前附加信息表单还有未保存修改。切换到「${targetTitle}」前，先决定是否保存当前修改。`
        : `The current customer profile form has unsaved changes. Decide whether to save them before switching to "${targetTitle}".`
    };
    const { response } = ownerWindow
      ? await dialog.showMessageBox(ownerWindow, dialogOptions)
      : await dialog.showMessageBox(dialogOptions);

    if (response === 2) {
      return 'save';
    }
    if (response === 1) {
      return 'discard';
    }
    return 'cancel';
  }
);

ipcMain.handle('kt4-desktop:set-secondary-nav-mode', async (_event, mode: 'fixed' | 'floating') => {
  return localPersistenceRuntime.setWorkspacePreference({
    userId: authRuntime.snapshot().userId,
    secondaryNavMode: mode
  });
});

ipcMain.handle('kt4-desktop:set-secondary-nav-width', async (_event, width: number) => {
  return localPersistenceRuntime.setWorkspacePreference({
    userId: authRuntime.snapshot().userId,
    secondaryNavWidth: width
  });
});

ipcMain.handle('kt4-desktop:set-platform-aside-width', async (_event, width: number) => {
  return localPersistenceRuntime.setWorkspacePreference({
    userId: authRuntime.snapshot().userId,
    platformAsideWidth: width
  });
});

ipcMain.handle('kt4-desktop:set-workspace-zoom-factor', async (_event, zoomFactor: number) => {
  return setWorkspaceZoomFactorAndPersist(zoomFactor);
});

ipcMain.handle('kt4-desktop:set-default-customer-language', async (_event, language: string | null) => {
  return localPersistenceRuntime.setWorkspacePreference({
    userId: authRuntime.snapshot().userId,
    defaultCustomerLanguage: typeof language === 'string' ? language.trim() || null : null
  });
});

ipcMain.handle(
  'kt4-desktop:set-translation-channel-preference',
  async (
    _event,
    args: {
      defaultTranslationChannel?: DefaultTranslationChannelV1 | null;
      forceDefaultTranslationChannel?: boolean | null;
    } | null
  ) => {
    const patch: {
      userId?: string;
      defaultTranslationChannel?: DefaultTranslationChannelV1;
      forceDefaultTranslationChannel?: boolean;
    } = {
      userId: authRuntime.snapshot().userId ?? undefined
    };

    if (args && Object.prototype.hasOwnProperty.call(args, 'defaultTranslationChannel')) {
      patch.defaultTranslationChannel = normalizeDefaultTranslationChannel(args.defaultTranslationChannel);
    }
    if (args && Object.prototype.hasOwnProperty.call(args, 'forceDefaultTranslationChannel')) {
      patch.forceDefaultTranslationChannel = args.forceDefaultTranslationChannel === true;
    }

    const snapshot = await localPersistenceRuntime.setWorkspacePreference(patch);
    clearRuntimeTemporaryTranslationChannelPreferences();
    return snapshot;
  }
);

ipcMain.handle(
  'kt4-desktop:set-contact-profile-summary-visibility-overrides',
  async (_event, overrides: Record<string, boolean> | null) => {
    const normalizedOverrides = normalizeContactProfileSummaryVisibilityOverrides(overrides);
    await contactProfileRuntime.upsertSummaryVisibilityPreference({
      summaryVisibilityOverrides: normalizedOverrides
    });
    const snapshot = await localPersistenceRuntime.setWorkspacePreference({
      userId: authRuntime.snapshot().userId,
      contactProfileSummaryVisibilityOverrides: normalizedOverrides
    });
    await refreshWorkspaceConversationDecorations().catch((error) => {
      console.warn('[workspace-preference] contact profile summary refresh failed', {
        error: error instanceof Error ? error.message : String(error)
      });
    });
    return snapshot;
  }
);

ipcMain.handle(
  'kt4-desktop:set-workspace-section',
  async (_event, section: 'home' | 'platform' | 'user' | 'settings' | 'teams') => {
    return localPersistenceRuntime.setWorkspacePreference({
      userId: authRuntime.snapshot().userId,
      lastSection: section
    });
  }
);

ipcMain.handle(
  'kt4-desktop:open-language-picker',
  async (
    event,
    args: {
      locale: DesktopBrandLocale;
      field: 'account' | 'customer' | 'defaultCustomer' | 'ui';
      selectedValue?: string | null;
      theme?: DesktopWindowTheme;
    }
  ) => {
    return openLanguagePickerWindow(args, BrowserWindow.fromWebContents(event.sender));
  }
);

ipcMain.handle(
  'kt4-desktop:open-login-proxy-settings-window',
  async (
    event,
    args: {
      locale: DesktopBrandLocale;
      theme?: DesktopWindowTheme;
      panel?: ProxySettingsWindowPanel;
    }
  ) => {
    await openLoginProxySettingsWindow(args, BrowserWindow.fromWebContents(event.sender));
  }
);

ipcMain.handle(
  'kt4-desktop:open-support-feedback-window',
  async (
    event,
    args: {
      locale: DesktopBrandLocale;
      theme?: DesktopWindowTheme;
    }
  ) => {
    await openSupportFeedbackWindow(args, BrowserWindow.fromWebContents(event.sender));
  }
);

ipcMain.handle(
  'kt4-desktop:open-app-update-window',
  async (
    event,
    args: {
      locale: DesktopBrandLocale;
      theme?: DesktopWindowTheme;
    }
  ) => {
    await openAppUpdateWindow(args, BrowserWindow.fromWebContents(event.sender));
  }
);

ipcMain.handle(
  'kt4-desktop:open-app-update-window-and-check',
  async (
    _event,
    args: {
      locale: DesktopBrandLocale;
      theme?: DesktopWindowTheme;
    }
  ): Promise<DesktopAppUpdateStateV1> => {
    return openAppUpdateWindowAndCheck(args);
  }
);

ipcMain.handle(
  'kt4-desktop:open-plugin-diagnostics-window',
  async (
    event,
    args: {
      locale: DesktopBrandLocale;
      theme?: DesktopWindowTheme;
    }
  ) => {
    await openPluginDiagnosticsWindow(args, BrowserWindow.fromWebContents(event.sender));
  }
);

ipcMain.handle(
  'kt4-desktop:get-plugin-diagnostics-report',
  async (): Promise<DeviceRuntimeDiagnosticReportRequest> => {
    return buildPluginDiagnosticsReport({ manual: true });
  }
);

function normalizeAppUpdatePackageDownloadTarget(value: unknown): DesktopAppUpdatePackageV1 {
  if (!value || typeof value !== 'object') {
    throw new Error('package is required');
  }
  const source = value as Partial<DesktopAppUpdatePackageV1>;
  const platform = source.platform === 'darwin' || source.platform === 'win32' ? source.platform : null;
  const arch = source.arch === 'x64' || source.arch === 'arm64' ? source.arch : null;
  const downloadUrl = typeof source.downloadUrl === 'string' ? source.downloadUrl.trim() : '';
  const fileName = typeof source.fileName === 'string' ? source.fileName.trim() : '';
  const sha256 = typeof source.sha256 === 'string' ? source.sha256.trim() : '';
  const size = Number(source.size);
  if (!platform || !arch || !downloadUrl || !fileName || !sha256 || !Number.isFinite(size) || size <= 0) {
    throw new Error('package is invalid');
  }
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(downloadUrl);
  } catch {
    throw new Error('package downloadUrl is invalid');
  }
  if (parsedUrl.protocol !== 'https:') {
    throw new Error('package downloadUrl must use HTTPS');
  }
  return {
    platform,
    arch,
    fileName,
    downloadUrl,
    sha256,
    size
  };
}

ipcMain.handle('kt4-desktop:get-app-update-state', async (): Promise<DesktopAppUpdateStateV1> => {
  return getAppUpdateRuntime().getState();
});

ipcMain.handle(
  'kt4-desktop:check-for-app-update',
  async (_event, args?: { manual?: boolean }): Promise<DesktopAppUpdateStateV1> => {
    return getAppUpdateRuntime().checkForUpdates({ manual: Boolean(args?.manual) });
  }
);

ipcMain.handle(
  'kt4-desktop:set-beta-app-update-enabled',
  async (_event, args?: { enabled?: boolean }): Promise<DesktopAppUpdateStateV1> => {
    return getAppUpdateRuntime().setBetaUpdatesEnabled({ enabled: Boolean(args?.enabled) });
  }
);

ipcMain.handle('kt4-desktop:load-more-app-update-history', async (): Promise<DesktopAppUpdateStateV1> => {
  return getAppUpdateRuntime().loadMoreUpdateHistory();
});

ipcMain.handle('kt4-desktop:download-app-update', async (): Promise<DesktopAppUpdateStateV1> => {
  return getAppUpdateRuntime().downloadUpdate();
});

ipcMain.handle(
  'kt4-desktop:open-app-update-package-download',
  async (_event, args?: { package?: DesktopAppUpdatePackageV1 | null }): Promise<void> => {
    const packageInfo = normalizeAppUpdatePackageDownloadTarget(args?.package);
    await shell.openExternal(packageInfo.downloadUrl);
  }
);

ipcMain.handle('kt4-desktop:cancel-app-update-download', async (): Promise<DesktopAppUpdateStateV1> => {
  return getAppUpdateRuntime().cancelDownload();
});

ipcMain.handle('kt4-desktop:open-downloaded-app-update', async (event): Promise<DesktopAppUpdateStateV1> => {
  return confirmAndOpenDownloadedAppUpdate(BrowserWindow.fromWebContents(event.sender));
});

ipcMain.handle(
  'kt4-desktop:ignore-app-update-version',
  async (_event, args?: { version?: string | null }): Promise<DesktopAppUpdateStateV1> => {
    return getAppUpdateRuntime().ignoreVersion(args?.version ?? null);
  }
);

ipcMain.handle(
  'kt4-desktop:open-duplicate-fan-detection-window',
  async (
    event,
    args: {
      locale: DesktopBrandLocale;
      theme?: DesktopWindowTheme;
      contextPayload?: {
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
      };
    }
  ) => {
    await openDuplicateFanDetectionWindow(args, BrowserWindow.fromWebContents(event.sender));
  }
);

ipcMain.handle(
  'kt4-desktop:open-whatsapp-duplicate-fan-detail-window',
  async (
    event,
    args: WhatsAppDuplicateFanDetailWindowPayloadV1
  ) => {
    await openWhatsAppDuplicateFanDetailWindow(args, BrowserWindow.fromWebContents(event.sender));
  }
);

ipcMain.handle(
  'kt4-desktop:get-whatsapp-duplicate-fan-detail-window-payload',
  async (): Promise<WhatsAppDuplicateFanDetailWindowPayloadV1 | null> => {
    return whatsAppDuplicateFanDetailWindowHandle?.payload ?? null;
  }
);

ipcMain.handle(
  'kt4-desktop:open-quick-phrase-edit-window',
  async (
    event,
    args: {
      mode?: 'create' | 'edit' | null;
      phrase?: QuickPhraseV1 | null;
      locale?: DesktopBrandLocale | null;
      theme?: DesktopWindowTheme | string | null;
      platform?: string | null;
      defaultReplyType?: 'text' | 'image' | 'voice' | 'video' | null;
      defaultCategoryId?: string | null;
      defaultTags?: string[] | null;
      defaultPlatformScope?: string[] | null;
    }
  ) => {
    await openQuickPhraseEditWindow(args, BrowserWindow.fromWebContents(event.sender));
  }
);

ipcMain.handle(
  'kt4-desktop:get-quick-phrase-edit-window-payload',
  async (): Promise<QuickPhraseEditWindowPayload | null> => {
    return quickPhraseEditWindowHandle?.payload ?? null;
  }
);

ipcMain.handle('kt4-desktop:close-quick-phrase-edit-window', async (): Promise<void> => {
  closeQuickPhraseEditWindow();
});

ipcMain.handle(
  'kt4-desktop:notify-quick-phrase-edit-window-saved',
  async (_event, args?: { phrase?: QuickPhraseV1 | null }): Promise<void> => {
    if (args?.phrase?.id) {
      broadcastQuickPhraseSaved(args.phrase);
    }
  }
);

ipcMain.handle(
  'kt4-desktop:open-platform-auto-restore-prompt-window',
  async (
    event,
    args: {
      locale?: DesktopBrandLocale | null;
      theme?: DesktopWindowTheme | string | null;
      accounts?: PlatformAutoRestorePromptAccountPayload[] | null;
    }
  ): Promise<PlatformAutoRestorePromptWindowResult> => {
    return openPlatformAutoRestorePromptWindow(args, BrowserWindow.fromWebContents(event.sender));
  }
);

ipcMain.handle(
  'kt4-desktop:get-platform-auto-restore-prompt-window-payload',
  async (): Promise<PlatformAutoRestorePromptWindowPayload | null> => {
    return platformAutoRestorePromptWindowHandle?.payload ?? null;
  }
);

ipcMain.handle(
  'kt4-desktop:submit-platform-auto-restore-prompt-window',
  async (_event, args?: Partial<PlatformAutoRestorePromptWindowResult> | null): Promise<void> => {
    settlePlatformAutoRestorePromptWindow({
      action: args?.action === 'restore' ? 'restore' : 'later',
      selectedInstanceIds: args?.selectedInstanceIds,
      completedInPrompt: Boolean(args?.completedInPrompt),
      successCount: args?.successCount,
      failedCount: args?.failedCount,
      skippedCount: args?.skippedCount,
      unconfirmedCount: args?.unconfirmedCount
    });
  }
);

ipcMain.handle('kt4-desktop:close-platform-auto-restore-prompt-window', async (): Promise<void> => {
  closePlatformAutoRestorePromptWindow();
});

ipcMain.handle(
  'kt4-desktop:open-announcements-panel',
  async (
    event,
    args: {
      locale: DesktopBrandLocale;
      theme?: DesktopWindowTheme;
    }
  ) => {
    await openAnnouncementsPanelWindow(args, BrowserWindow.fromWebContents(event.sender));
  }
);

ipcMain.handle(
  'kt4-desktop:open-announcements-list',
  async (
    event,
    args: {
      locale: DesktopBrandLocale;
      theme?: DesktopWindowTheme;
    }
  ) => {
    await openAnnouncementsPanelWindow(args, BrowserWindow.fromWebContents(event.sender));
  }
);

ipcMain.handle(
  'kt4-desktop:open-announcement-detail',
  async (
    event,
    args: {
      announcementId: string;
      locale: DesktopBrandLocale;
      theme?: DesktopWindowTheme;
    }
  ) => {
    await openAnnouncementDetailWindow(args, BrowserWindow.fromWebContents(event.sender));
  }
);

ipcMain.handle(
  'kt4-desktop:open-announcement-first-modal',
  async (
    event,
    args: {
      locale: DesktopBrandLocale;
      theme?: DesktopWindowTheme;
    }
  ) => {
    return openFirstModalAnnouncementWindow(args, BrowserWindow.fromWebContents(event.sender));
  }
);

ipcMain.handle(
  'kt4-desktop:open-register-account-window',
  async (
    event,
    args: {
      locale: DesktopBrandLocale;
      theme?: DesktopWindowTheme;
    }
  ) => {
    await openRegisterAccountWindow(args, BrowserWindow.fromWebContents(event.sender));
  }
);

ipcMain.handle('kt4-desktop:resize-announcements-panel', async (_event, args: { height: number }) => {
  resizeAnnouncementsPanelWindow(args.height);
});

ipcMain.handle('kt4-desktop:resize-announcements-list', async (_event, args: { height: number }) => {
  resizeAnnouncementsPanelWindow(args.height);
});

ipcMain.handle('kt4-desktop:resize-announcement-detail', async (_event, args: { height: number }) => {
  resizeAnnouncementDetailWindow(args.height);
});

ipcMain.handle(
  'kt4-desktop:open-platform-port-dialog',
  async (event, args: DesktopPlatformPortDialogPayloadV1 & { theme?: DesktopWindowTheme }) => {
    return openPlatformPortDialogWindow(args, BrowserWindow.fromWebContents(event.sender));
  }
);

ipcMain.handle('kt4-desktop:get-platform-port-dialog-payload', async () => {
  if (!platformPortDialogWindowHandle) {
    throw new Error('platform_port_dialog_unavailable');
  }
  return platformPortDialogWindowHandle.payload;
});

ipcMain.handle(
  'kt4-desktop:submit-platform-port-dialog',
  async (_event, args: DesktopPlatformPortDialogSubmitArgsV1) => {
    const currentHandle = platformPortDialogWindowHandle;
    if (!currentHandle) {
      throw new Error('platform_port_dialog_unavailable');
    }

    const authSnapshot = authRuntime.snapshot();
    if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
      throw new Error('auth_required');
    }

    let localPersistence;
    let selectedPlatform: string | null = currentHandle.payload.dialog.platformId;
    let selectedInstanceId: string | null = null;

    if (currentHandle.payload.dialog.type === 'create') {
      await localPersistenceRuntime.createPlatformInstance({
        userId: authSnapshot.userId,
        platform: currentHandle.payload.dialog.platformId,
        displayName: args.draft.displayName,
        remark: args.draft.remark.trim() || null,
        remarkColor: args.draft.remarkColor,
        accountLanguage: args.draft.accountLanguage || null,
        customerLanguage: args.draft.customerLanguage || null,
        sourceUrl: args.draft.sourceUrl.trim() || null,
        proxyMode: args.draft.proxyMode,
        proxyAssignmentMode: args.draft.proxyAssignmentMode,
        manualProxyId: args.draft.proxyAssignmentMode === 'manual' ? args.draft.manualProxyId : null,
        resolvedProxyId: resolveSocialProxyIdForAssignment(
          authSnapshot.userId,
          args.draft.proxyAssignmentMode,
          args.draft.manualProxyId,
          null
        ),
        proxyBindingPending: false,
        proxyLastAppliedAt: null,
        proxyLastApplyError: null,
        userAgent: args.draft.userAgent.trim() || null,
        timezone: args.draft.timezone || null,
        geoLocation: args.draft.geoLocation.trim() || null,
        status: 'initialized'
      });
      localPersistence = await localPersistenceRuntime.snapshot();
      const createdInstance = [...localPersistence.instances]
        .filter((instance) => instance.platform === currentHandle.payload.dialog.platformId && !instance.archivedAt)
        .sort((left, right) => left.sortOrder - right.sortOrder)
        .at(-1);
      selectedInstanceId = createdInstance?.instanceId ?? null;
    } else if (currentHandle.payload.dialog.type === 'edit') {
      const instanceId = currentHandle.payload.dialog.instanceId!;
      const previousInstance = localPersistenceRuntime.resolvePlatformInstance({
        userId: authSnapshot.userId,
        instanceId
      });
      const previousBinding = previousInstance
        ? createWorkspaceBrowserBinding({ userId: authSnapshot.userId, instance: previousInstance })
        : null;
      const nextSourceUrl = args.draft.sourceUrl.trim() || null;
      const nextManualProxyId = args.draft.proxyAssignmentMode === 'manual' ? args.draft.manualProxyId : null;
      const nextResolvedProxyId = resolveSocialProxyIdForAssignment(
        authSnapshot.userId,
        args.draft.proxyAssignmentMode,
        args.draft.manualProxyId,
        instanceId
      );
      const normalizeNullableText = (value: string | null | undefined) => {
        const normalized = `${value ?? ''}`.trim();
        return normalized || null;
      };
      const proxyBindingChanged =
        !previousInstance ||
        normalizeNullableText(previousInstance.proxyMode) !== normalizeNullableText(args.draft.proxyMode) ||
        normalizeNullableText(previousInstance.proxyAssignmentMode) !== normalizeNullableText(args.draft.proxyAssignmentMode) ||
        normalizeNullableText(previousInstance.manualProxyId) !== normalizeNullableText(nextManualProxyId) ||
        normalizeNullableText(previousInstance.resolvedProxyId) !== normalizeNullableText(nextResolvedProxyId);
      const requiresWorkspaceRebuild =
        normalizeNullableText(previousInstance?.sourceUrl) !== nextSourceUrl ||
        normalizeNullableText(previousInstance?.proxyMode) !== normalizeNullableText(args.draft.proxyMode) ||
        normalizeNullableText(previousInstance?.proxyAssignmentMode) !== normalizeNullableText(args.draft.proxyAssignmentMode) ||
        normalizeNullableText(previousInstance?.manualProxyId) !== normalizeNullableText(nextManualProxyId) ||
        normalizeNullableText(previousInstance?.resolvedProxyId) !== normalizeNullableText(nextResolvedProxyId) ||
        normalizeNullableText(previousInstance?.userAgent) !== normalizeNullableText(args.draft.userAgent) ||
        normalizeNullableText(previousInstance?.timezone) !== normalizeNullableText(args.draft.timezone) ||
        normalizeNullableText(previousInstance?.geoLocation) !== normalizeNullableText(args.draft.geoLocation);
      localPersistence = await localPersistenceRuntime.updatePlatformInstance({
        userId: authSnapshot.userId,
        instanceId,
        displayName: previousInstance?.displayName ?? args.draft.displayName,
        remark: args.draft.remark.trim() || null,
        remarkColor: args.draft.remarkColor,
        accountLanguage: args.draft.accountLanguage || null,
        customerLanguage: args.draft.customerLanguage || null,
        sourceUrl: nextSourceUrl,
        proxyMode: args.draft.proxyMode,
        proxyAssignmentMode: args.draft.proxyAssignmentMode,
        manualProxyId: nextManualProxyId,
        resolvedProxyId: nextResolvedProxyId,
        proxyBindingPending: proxyBindingChanged ? true : previousInstance?.proxyBindingPending ?? false,
        proxyLastApplyError: proxyBindingChanged ? null : previousInstance?.proxyLastApplyError ?? null,
        userAgent: args.draft.userAgent.trim() || null,
        timezone: args.draft.timezone || null,
        geoLocation: args.draft.geoLocation.trim() || null
      });
      const nextInstance = localPersistence.instances.find(
        (instance) => instance.instanceId === instanceId
      );
      const nextBinding = nextInstance
        ? createWorkspaceBrowserBinding({ userId: authSnapshot.userId, instance: nextInstance })
        : null;
      if (requiresWorkspaceRebuild) {
        await maybeRebuildWorkspaceBrowserForPlatformInstanceUpdate({
          instanceId,
          previousBinding,
          nextBinding,
          source: 'platform_port_dialog_edit'
        });
      }
      selectedInstanceId = instanceId;
    } else {
      const activeHandle = Array.from(runtimeWindowHandles.values()).find(
        (handle) => handle.binding.instanceId === currentHandle.payload.dialog.instanceId
      );
      if (activeHandle) {
        await closeRuntimeWindow(activeHandle.binding.platform);
      }
      const workspaceHandle = workspaceBrowserViewHandles.get(currentHandle.payload.dialog.instanceId!);
      if (workspaceHandle) {
        destroyWorkspaceBrowserView(workspaceHandle, 'user_archive_instance', {
          source: 'platform_port_dialog_archive',
          instanceId: currentHandle.payload.dialog.instanceId ?? null
        });
      }
      localPersistence = await localPersistenceRuntime.archivePlatformInstance({
        userId: authSnapshot.userId,
        instanceId: currentHandle.payload.dialog.instanceId!
      });
      selectedInstanceId = null;
    }

    void refreshEntitlementRuntime('desktop-entitlement-after-platform-port-dialog');
    settlePlatformPortDialogWindow({
      localPersistence,
      selectedSection: 'platform',
      selectedPlatform,
      selectedInstanceId
    });
  }
);

ipcMain.handle('kt4-desktop:cancel-platform-port-dialog', async () => {
  settlePlatformPortDialogWindow(null);
});

ipcMain.handle('kt4-desktop:submit-language-picker', async (_event, args: { value: string }) => {
  settleLanguagePickerWindow(args.value);
});

ipcMain.handle('kt4-desktop:cancel-language-picker', async () => {
  settleLanguagePickerWindow(null);
});

ipcMain.handle('kt4-desktop:cancel-register-account-window', async () => {
  closeRegisterAccountWindow();
});

ipcMain.handle(
  'kt4-desktop:create-platform-instance',
  async (
    _event,
    args: {
      platform: string;
      displayName?: string;
      navVisible?: boolean;
      remark?: string | null;
      remarkColor?: string | null;
      accountLanguage?: string | null;
      customerLanguage?: string | null;
      sourceUrl?: string | null;
      proxyMode?: string | null;
      userAgent?: string | null;
      timezone?: string | null;
      geoLocation?: string | null;
      status?: 'placeholder' | 'initialized' | 'authenticated' | 'expired' | 'archived';
    }
  ) => {
    const authSnapshot = authRuntime.snapshot();
    if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
      throw new Error('auth_required');
    }

    await localPersistenceRuntime.createPlatformInstance({
      userId: authSnapshot.userId,
      platform: args.platform,
      displayName: args.displayName,
      navVisible: args.navVisible,
      remark: args.remark,
      remarkColor: args.remarkColor,
      accountLanguage: args.accountLanguage,
      customerLanguage: args.customerLanguage,
      sourceUrl: args.sourceUrl,
      proxyMode: args.proxyMode,
      userAgent: args.userAgent,
      timezone: args.timezone,
      geoLocation: args.geoLocation,
      status: args.status
    });

    void refreshEntitlementRuntime('desktop-entitlement-after-platform-port-create');
    return localPersistenceRuntime.snapshot();
  }
);

ipcMain.handle(
  'kt4-desktop:update-platform-instance',
  async (
    _event,
    args: {
      instanceId: string;
      displayName: string;
      cachedAvatarUrl?: string | null;
      cachedDisplayName?: string | null;
      cachedUid?: string | null;
      remark?: string | null;
      status?: 'placeholder' | 'initialized' | 'authenticated' | 'expired' | 'archived';
      remarkColor?: string | null;
      accountLanguage?: string | null;
      customerLanguage?: string | null;
      sourceUrl?: string | null;
      proxyMode?: string | null;
      userAgent?: string | null;
      timezone?: string | null;
      geoLocation?: string | null;
    }
  ) => {
    const authSnapshot = authRuntime.snapshot();
    if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
      throw new Error('auth_required');
    }

    const instance = localPersistenceRuntime.resolvePlatformInstance({
      userId: authSnapshot.userId,
      instanceId: args.instanceId
    });
    const nextCachedAvatarUrl =
      args.cachedAvatarUrl === undefined
        ? undefined
        : (await resolvePlatformIdentityAvatarUrl(instance?.platform ?? '', args.cachedAvatarUrl)) ?? null;

    const previousBinding = instance
      ? createWorkspaceBrowserBinding({ userId: authSnapshot.userId, instance })
      : null;

    const snapshot = await localPersistenceRuntime.updatePlatformInstance({
      userId: authSnapshot.userId,
      instanceId: args.instanceId,
      displayName: args.displayName,
      status: args.status,
      cachedAvatarUrl: nextCachedAvatarUrl,
      cachedDisplayName: args.cachedDisplayName,
      cachedUid: args.cachedUid,
      remark: args.remark,
      remarkColor: args.remarkColor,
      accountLanguage: args.accountLanguage,
      customerLanguage: args.customerLanguage,
      sourceUrl: args.sourceUrl,
      proxyMode: args.proxyMode,
      userAgent: args.userAgent,
      timezone: args.timezone,
      geoLocation: args.geoLocation
    });

    const nextInstance = snapshot.instances.find((item) => item.instanceId === args.instanceId);
    const nextBinding = nextInstance
      ? createWorkspaceBrowserBinding({ userId: authSnapshot.userId, instance: nextInstance })
      : null;
    await maybeRebuildWorkspaceBrowserForPlatformInstanceUpdate({
      instanceId: args.instanceId,
      previousBinding,
      nextBinding,
      source: 'update_platform_instance'
    });

    return snapshot;
  }
);

ipcMain.handle(
  'kt4-desktop:set-platform-instance-nav-visibility',
  async (_event, args: { instanceId: string; navVisible: boolean }) => {
    const authSnapshot = authRuntime.snapshot();
    if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
      throw new Error('auth_required');
    }

    return localPersistenceRuntime.setPlatformInstanceNavVisibility({
      userId: authSnapshot.userId,
      instanceId: args.instanceId,
      navVisible: args.navVisible
    });
  }
);

ipcMain.handle(
  'kt4-desktop:set-platform-instance-nav-order',
  async (_event, args: { platform: string; orderedInstanceIds: string[] }) => {
    const authSnapshot = authRuntime.snapshot();
    if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
      throw new Error('auth_required');
    }

    return localPersistenceRuntime.setPlatformInstanceNavOrder({
      userId: authSnapshot.userId,
      platform: args.platform,
      orderedInstanceIds: args.orderedInstanceIds
    });
  }
);

ipcMain.handle('kt4-desktop:release-platform-instance', async (_event, args: { instanceId: string }) => {
  const authSnapshot = authRuntime.snapshot();
  if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
    throw new Error('auth_required');
  }

  const activeHandle = Array.from(runtimeWindowHandles.values()).find(
    (handle) => handle.binding.instanceId === args.instanceId
  );
  if (activeHandle) {
    await closeRuntimeWindow(activeHandle.binding.platform);
  }
  const workspaceHandle = workspaceBrowserViewHandles.get(args.instanceId);
  if (workspaceHandle) {
    destroyWorkspaceBrowserView(workspaceHandle, 'user_release_instance', {
      source: 'release_platform_instance',
      instanceId: args.instanceId
    });
  }

  const snapshot = await localPersistenceRuntime.releasePlatformInstance({
    userId: authSnapshot.userId,
    instanceId: args.instanceId
  });
  void refreshEntitlementRuntime('desktop-entitlement-after-platform-port-release');
  return snapshot;
});

ipcMain.handle('kt4-desktop:archive-platform-instance', async (_event, args: { instanceId: string }) => {
  const authSnapshot = authRuntime.snapshot();
  if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
    throw new Error('auth_required');
  }

  const activeHandle = Array.from(runtimeWindowHandles.values()).find(
    (handle) => handle.binding.instanceId === args.instanceId
  );
  if (activeHandle) {
    await closeRuntimeWindow(activeHandle.binding.platform);
  }
  const workspaceHandle = workspaceBrowserViewHandles.get(args.instanceId);
  if (workspaceHandle) {
    destroyWorkspaceBrowserView(workspaceHandle, 'user_archive_instance', {
      source: 'archive_platform_instance',
      instanceId: args.instanceId
    });
  }

  const snapshot = await localPersistenceRuntime.archivePlatformInstance({
    userId: authSnapshot.userId,
    instanceId: args.instanceId
  });
  void refreshEntitlementRuntime('desktop-entitlement-after-platform-port-archive');
  return snapshot;
});

ipcMain.handle(
  'kt4-desktop:activate-platform-instance',
  async (_event, args: { platform: string; instanceId?: string | null }) => {
    const authSnapshot = authRuntime.snapshot();
    if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
      throw new Error('auth_required');
    }

    return activatePlatformRuntimeInstance({
      userId: authSnapshot.userId,
      platform: args.platform,
      instanceId: args.instanceId ?? null
    });
  }
);

ipcMain.handle(
  'kt4-desktop:refresh-platform-instance',
  async (_event, args: { platform: string; instanceId: string }) => {
    const authSnapshot = authRuntime.snapshot();
    if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
      throw new Error('auth_required');
    }

    const instance = localPersistenceRuntime.resolvePlatformInstance({
      userId: authSnapshot.userId,
      instanceId: args.instanceId
    });
    if (instance) {
      await clearPlatformRuntimeCaches({
        partitionKey: instance.partitionKey,
        platform: instance.platform,
        sourceUrl: instance.sourceUrl,
        instanceId: instance.instanceId
      });
    }

    const activeHandle = Array.from(runtimeWindowHandles.values()).find(
      (handle) => handle.binding.instanceId === args.instanceId
    );
    if (activeHandle) {
      await closeRuntimeWindow(activeHandle.binding.platform);
    }

    const workspaceHandle = workspaceBrowserViewHandles.get(args.instanceId);
    if (workspaceHandle) {
      destroyWorkspaceBrowserView(workspaceHandle, 'user_refresh_instance', {
        source: 'refresh_platform_instance',
        instanceId: args.instanceId
      });
    }

    return activatePlatformRuntimeInstance({
      userId: authSnapshot.userId,
      platform: args.platform,
      instanceId: args.instanceId
    });
  }
);

ipcMain.handle(
  'kt4-desktop:warm-platform-instance',
  async (_event, args: { platform: string; instanceId: string }): Promise<WorkspaceBrowserWarmResult> => {
    const authSnapshot = authRuntime.snapshot();
    if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
      throw new Error('auth_required');
    }

    return warmWorkspaceBrowserView({
      userId: authSnapshot.userId,
      platform: args.platform,
      instanceId: args.instanceId
    });
  }
);

ipcMain.handle(
  'kt4-desktop:set-workspace-runtime-theme',
  async (_event, args?: { theme?: DesktopWindowTheme | string | null }): Promise<void> => {
    workspaceRuntimeTheme = resolveDesktopWindowTheme(args?.theme ?? null);
    syncAppUpdateWindowTheme(workspaceRuntimeTheme);
    syncSupportFeedbackWindowTheme(workspaceRuntimeTheme);
    syncDuplicateFanDetectionWindowTheme(workspaceRuntimeTheme);
    syncWhatsAppDuplicateFanDetailWindowTheme(workspaceRuntimeTheme);
    syncQuickPhraseEditWindowTheme(workspaceRuntimeTheme);
    syncPlatformAutoRestorePromptWindowTheme(workspaceRuntimeTheme);
    await applyWorkspaceRuntimeThemeToWorkspaceViews(workspaceRuntimeTheme);
  }
);

ipcMain.handle(
  'kt4-desktop:open-whatsapp-direct-chat-by-phone',
  async (_event, args?: { instanceId?: string | null; phone?: string | null }) =>
    openWorkspaceWhatsAppDirectChatByPhone({
      instanceId: args?.instanceId ?? null,
      phone: args?.phone ?? null
    })
);

ipcMain.handle(
  'kt4-desktop:set-workspace-browser-state',
  async (
    _event,
    args: {
      requestId: number;
      visible: boolean;
      platform?: string | null;
      instanceId?: string | null;
      bounds?: WorkspaceBrowserBounds | null;
    }
  ) => {
    const authSnapshot = authRuntime.snapshot();
    if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
      latestWorkspaceBrowserDesiredState = null;
      clearWorkspaceBrowserRetryTimers();
      await disposeWorkspaceBrowserViews('auth_disposed', { source: 'set_workspace_browser_state_unauthenticated' });
      return;
    }

    if (args.requestId < latestWorkspaceBrowserStateRequestId) {
      return;
    }
    latestWorkspaceBrowserStateRequestId = args.requestId;
    latestWorkspaceBrowserDesiredState = {
      requestId: args.requestId,
      userId: authSnapshot.userId,
      visible: args.visible,
      platform: args.platform,
      instanceId: args.instanceId ?? null,
      bounds: args.bounds ?? null
    };

    if (!args.visible || !args.instanceId || !args.bounds) {
      clearWorkspaceBrowserRetryTimers();
    } else {
      scheduleWorkspaceBrowserViewRetry(latestWorkspaceBrowserDesiredState);
    }

    await syncWorkspaceBrowserView({
      requestId: args.requestId,
      userId: authSnapshot.userId,
      visible: args.visible,
      platform: args.platform,
      instanceId: args.instanceId ?? null,
      bounds: args.bounds ?? null
    });
  }
);


ipcMain.handle('kt4-desktop:get-startup-status', async (): Promise<DesktopStartupStatusPayload> => {
  return currentStartupStatus;
});

ipcMain.handle('kt4-desktop:retry-startup', async () => {
  if (primaryWindow && !primaryWindow.isDestroyed()) {
    closeStartupWindow();
    focusPrimaryWindow();
    return;
  }
  if (!appStartupInFlight) {
    void runDesktopStartupSequence('startup_retry');
  }
});

ipcMain.handle('kt4-desktop:continue-startup-security-warning', async () => {
  startupSecurityWarningConfirmation?.();
});

ipcMain.handle('kt4-desktop:pause-startup-security-auto-continue', async () => {
  pauseStartupSecurityWarningAutoContinue();
});

ipcMain.handle('kt4-desktop:exit-startup', async () => {
  await exitApplication('startup_exit');
});

ipcMain.handle('kt4-desktop:get-login-diagnostics', async () => {
  return measureLoginDiagnostics();
});

ipcMain.handle('kt4-desktop:get-runtime-performance-snapshot', async (): Promise<DesktopRuntimePerformanceSnapshotV1> => {
  return runtimePerformanceMonitor.collectSnapshot('ipc');
});

ipcMain.handle(
  'kt4-desktop:auth-login',
  async (
    _event,
    args: {
      username: string;
      password: string;
    }
  ): Promise<DesktopAuthSnapshotV1> => {
    const snapshot = await authRuntime.login(args);
    syncDesktopBrandPresentation(snapshot);
    if (snapshot.status === 'authenticated' && snapshot.userId) {
      resetAuthSessionExpiredSingleflight();
      entitlementRuntime.clear();
      broadcastEntitlementStatusBarChanged('desktop-entitlement-login-reset', entitlementRuntime.snapshot());
      await hydrateAuthenticatedDesktopState(snapshot, 'login');
    } else {
      resetConversationArchiveTranslationReuseState(
        conversationArchiveReusableTranslationCache,
        conversationArchiveGapFillInFlight
      );
      conversationArchiveHydrationInFlight.clear();
      lastConversationArchiveHydrationState = null;
      runtimeControlRuntime.clear();
      runtimeIdentityRuntime.clear();
      await resetPrivateServiceContext();
      entitlementRuntime.clear();
      conversationAssetRuntime.clear();
      runtimeContext.identity.deviceId = runtimeIdentityRuntime.deviceId();
    }
    applyPrimaryWindowSizingForAuthState(primaryWindow, snapshot.status === 'authenticated');
    applyPrimaryWindowAlwaysOnTopForAuthState(primaryWindow, snapshot.status === 'authenticated');
    return snapshot;
  }
);

ipcMain.handle(
  'kt4-desktop:auth-change-password',
  async (
    _event,
    args: {
      currentPassword: string;
      newPassword: string;
    }
  ): Promise<{ changed: boolean }> => {
    await authRuntime.changePassword(args);
    return { changed: true };
  }
);

ipcMain.handle('kt4-desktop:auth-logout', async (): Promise<DesktopAuthSnapshotV1> => {
  const snapshot = await authRuntime.logout();
  const publicBrandSnapshot = await authRuntime.refreshPublicBrandProfile({
    status: snapshot.status,
    lastError: snapshot.lastError
  });
  syncDesktopBrandPresentation(publicBrandSnapshot);
  await clearSignedInDesktopState();
  applyPrimaryWindowSizingForAuthState(primaryWindow, false);
  void setPrimaryWindowAlwaysOnTop(false, false);
  return publicBrandSnapshot;
});

ipcMain.handle(
  'kt4-desktop:auth-force-logout',
  async (_event, args?: { reason?: string }): Promise<DesktopAuthSnapshotV1> => {
    const reason = `${args?.reason ?? 'auth_session_expired'}`.trim() || 'auth_session_expired';
    const snapshot = await authRuntime.forceLogout(reason);
    const publicBrandSnapshot = await authRuntime.refreshPublicBrandProfile({
      status: snapshot.status,
      lastError: snapshot.lastError
    });
    syncDesktopBrandPresentation(publicBrandSnapshot);
    await clearSignedInDesktopState();
    applyPrimaryWindowSizingForAuthState(primaryWindow, false);
    void setPrimaryWindowAlwaysOnTop(false, false);
    return publicBrandSnapshot;
  }
);

ipcMain.handle('kt4-window:get-state', async (): Promise<DesktopWindowState> => {
  if (!primaryWindow || primaryWindow.isDestroyed()) {
    return {
      platform: process.platform,
      isMaximized: false,
      isMaximizable: false,
      isFullScreen: false,
      isFocused: false,
      isAlwaysOnTop: false
    };
  }

  return buildPrimaryWindowState(primaryWindow);
});

ipcMain.handle('kt4-window:minimize', async () => {
  primaryWindow?.minimize();
});

ipcMain.handle('kt4-window:maximize', async () => {
  if (primaryWindow && primaryWindow.isMaximizable() && !primaryWindow.isMaximized()) {
    primaryWindow.maximize();
  }
});

ipcMain.handle('kt4-window:unmaximize', async () => {
  if (primaryWindow && primaryWindow.isMaximized()) {
    primaryWindow.unmaximize();
  }
});

ipcMain.handle('kt4-window:toggle-maximize', async (): Promise<DesktopWindowState> => {
  if (primaryWindow && !primaryWindow.isDestroyed()) {
    if (!primaryWindow.isMaximizable()) {
      return buildPrimaryWindowState(primaryWindow);
    }
    if (primaryWindow.isMaximized()) {
      primaryWindow.unmaximize();
    } else {
      primaryWindow.maximize();
    }

    return buildPrimaryWindowState(primaryWindow);
  }

  return {
    platform: process.platform,
    isMaximized: false,
    isMaximizable: false,
    isFullScreen: false,
    isFocused: false,
    isAlwaysOnTop: false
  };
});

ipcMain.handle('kt4-window:set-always-on-top', async (_event, enabled: boolean): Promise<DesktopWindowState> => {
  return setPrimaryWindowAlwaysOnTop(enabled === true, true);
});

ipcMain.handle('kt4-window:toggle-devtools', async () => {
  const target = resolvePreferredDevToolsTarget();
  if (!target) {
    return;
  }

  if (target.isDevToolsOpened()) {
    target.closeDevTools();
    return;
  }

  target.openDevTools({
    mode: 'detach',
    activate: true
  });
});

ipcMain.handle('kt4-window:close', async () => {
  if (!primaryWindow || primaryWindow.isDestroyed()) {
    await exitApplication();
    return;
  }

  await handlePrimaryWindowClose(primaryWindow);
});


function registerAppActivateHandlerOnce() {
  if (appActivateHandlerRegistered) {
    return;
  }
  appActivateHandlerRegistered = true;
  app.on('activate', async () => {
    if (primaryWindow && !primaryWindow.isDestroyed()) {
      focusPrimaryWindow();
      return;
    }
    if (startupWindow && !startupWindow.isDestroyed()) {
      focusStartupWindow();
      return;
    }
    if (!mainWindowCreateInFlight && !appStartupInFlight) {
      await runDesktopStartupSequence('activate');
    }
  });
}

function hasInstallerShutdownArg(argv: readonly string[]) {
  return argv.some((arg) => arg === '--installer-shutdown');
}

async function runDesktopStartupSequence(source = 'startup') {
  if (appStartupInFlight) {
    focusApplicationEntryWindow();
    return appStartupInFlight;
  }

  appStartupInFlight = (async () => {
    try {
      updateStartupStatus({ phase: 'starting', target: 'unknown' });
      await clientLanguageRuntime.restore();
      void clientLanguageRuntime.refresh('desktop-client-languages-startup').then(() => {
        const locale = resolveDesktopBrandLocale();
        syncDesktopBrandPresentation();
        void applyWorkspaceRuntimeUiLocaleToAll(locale);
      });
      await createStartupWindow();
      await runStartupSecurityGate();
      applyMacOSDockIcon();
      configureGeolocationPermissions();
      if (!defaultSessionHookInstalled) {
        networkLogRuntime.installWebContentsSessionHook(session.defaultSession);
        defaultSessionHookInstalled = true;
      }
      if (!avatarCacheProtocolRegistered) {
        await avatarCacheRuntime.registerProtocol(session.defaultSession);
        avatarCacheProtocolRegistered = true;
      }
      if (!conversationArchiveInitialized) {
        await conversationArchiveRuntime.init();
        conversationArchiveInitialized = true;
      }

      updateStartupStatus({ phase: 'restoring-auth', target: 'unknown' });
      let restoredAuth = await authRuntime.restore();
      if (restoredAuth.status !== 'authenticated') {
        restoredAuth = await authRuntime.refreshPublicBrandProfile({
          status: restoredAuth.status,
          lastError: restoredAuth.lastError
        });
      }
      syncDesktopBrandPresentation(restoredAuth);
      runtimeContext.identity.deviceId = runtimeIdentityRuntime.deviceId();

      updateStartupStatus({
        phase: 'loading-local-data',
        target: restoredAuth.status === 'authenticated' ? 'workspace' : 'login'
      });
      if (restoredAuth.status === 'authenticated' && restoredAuth.userId) {
        await hydrateAuthenticatedDesktopState(restoredAuth, source === 'activate' ? 'restore' : 'restore');
      } else {
        resetConversationArchiveTranslationReuseState(
          conversationArchiveReusableTranslationCache,
          conversationArchiveGapFillInFlight
        );
        conversationArchiveHydrationInFlight.clear();
        lastConversationArchiveHydrationState = null;
        await localPersistenceRuntime.restore({
          userId: restoredAuth.userId
        });
        runtimeControlRuntime.clear();
        runtimeIdentityRuntime.clear();
        await resetPrivateServiceContext();
        entitlementRuntime.clear();
        conversationAssetRuntime.clear();
        runtimeContext.identity.deviceId = runtimeIdentityRuntime.deviceId();
      }

      const authenticated = authRuntime.snapshot().status === 'authenticated';
      updateStartupStatus({
        phase: authenticated ? 'opening-workspace' : 'opening-login',
        target: authenticated ? 'workspace' : 'login'
      });
      const mainWindow = await createMainWindowOnce();
      applyPrimaryWindowAlwaysOnTopForAuthState(mainWindow, authenticated);
      closeStartupWindow();

      if (!runtimeStartPromise) {
        runtimeStartPromise = runtime
          .start()
          .then(() => {
            console.info('[runtime] start:resolved');
          })
          .catch((error) => {
            console.error('[runtime] start:failed', error);
          });
      }

      registerAppActivateHandlerOnce();
    } catch (error) {
      console.error('[startup] failed', {
        source,
        error: error instanceof Error ? error.message : String(error)
      });
      updateStartupStatus({
        phase: 'failed',
        target: 'failed',
        error: error instanceof Error ? error.message : String(error),
        securityChecks: currentStartupStatus.securityChecks,
        securitySummary: currentStartupStatus.securitySummary
      });
      await createStartupWindow();
    } finally {
      appStartupInFlight = null;
    }
  })();

  return appStartupInFlight;
}

const hasSingleInstanceLock = app.requestSingleInstanceLock();

if (!hasSingleInstanceLock) {
  isQuitting = true;
  app.quit();
} else if (hasInstallerShutdownArg(process.argv)) {
  isQuitting = true;
  app.quit();
} else {
  app.on('second-instance', (_event, argv) => {
    if (hasInstallerShutdownArg(argv)) {
      void exitApplication('installer_shutdown_second_instance');
      return;
    }
    focusApplicationEntryWindow();
  });

  app.on('before-quit', (event) => {
    isQuitting = true;
    isHandlingPrimaryWindowClose = false;
    runtimePerformanceMonitor.stop();

    if (!isShutdownCleanupComplete) {
      event.preventDefault();
      void exitApplication('before_quit');
    }
  });

  process.once('SIGTERM', () => {
    void exitApplication('sigterm');
  });

  process.once('SIGINT', () => {
    void exitApplication('sigint');
  });

  configureDevRemoteDebugging();
  configureManagedBrowserUserAgentFallback();
  registerInstallerShutdownListenerOnce();
  registerAppActivateHandlerOnce();

  app.whenReady().then(() => {
    runtimePerformanceMonitor.startFromEnvironment();
    scheduleStartupAppUpdateCheck();
    void runDesktopStartupSequence('app_ready');
  });

  app.on('window-all-closed', async () => {
    if (isQuitting || process.platform !== 'darwin') {
      if (!isShutdownCleanupComplete) {
        await runShutdownCleanup('window_all_closed');
      }
      app.quit();
    }
  });
}
