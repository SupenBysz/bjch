import type { ComposerTranslationChannelV1 } from './translation';

export type DesktopPlatformInstanceStatusV1 =
  | 'placeholder'
  | 'initialized'
  | 'authenticated'
  | 'expired'
  | 'archived';

export interface DesktopPlatformInstanceV1 {
  instanceId: string;
  userId: string;
  platform: string;
  displayName: string;
  navVisible: boolean;
  remarkColor?: string | null;
  accountLanguage?: string | null;
  customerLanguage?: string | null;
  sourceUrl?: string | null;
  proxyMode?: string | null;
  userAgent?: string | null;
  timezone?: string | null;
  geoLocation?: string | null;
  partitionKey: string;
  status: DesktopPlatformInstanceStatusV1;
  cachedAvatarUrl?: string | null;
  cachedDisplayName?: string | null;
  cachedUid?: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  lastOpenedAt?: string;
  lastAuthAt?: string | null;
  lastOfflineAt?: string | null;
  archivedAt?: string | null;
}

export interface DesktopWorkspacePreferenceSnapshotV1 {
  secondaryNavMode: 'fixed' | 'floating';
  secondaryNavWidth: number;
  platformAsideWidth: number;
  zoomFactor: number;
  defaultCustomerLanguage?: string | null;
  contactProfileSummaryVisibilityOverrides?: Record<string, boolean>;
  composerTranslationChannel?: ComposerTranslationChannelV1 | null;
  mainWindowAlwaysOnTop?: boolean;
  lastSection?: DesktopWorkspaceSectionV1 | null;
  lastPlatform?: string | null;
  lastInstanceId?: string | null;
}

export type DesktopWorkspaceSectionV1 = 'home' | 'platform' | 'user' | 'settings' | 'teams';

export interface DesktopLocalPersistenceSnapshotV1 {
  status: 'idle' | 'ready' | 'failed';
  registryBackend: 'sqlite';
  storageVersion: number;
  registryRelativePath: string;
  partitionPattern: string;
  restoreOrder: Array<'auth' | 'registry' | 'workspace-preference'>;
  currentUserId?: string;
  instanceCount: number;
  activeInstanceCount: number;
  workspacePreference?: DesktopWorkspacePreferenceSnapshotV1;
  instances: DesktopPlatformInstanceV1[];
  lastRestoreAt?: string;
  lastError?: string;
}
