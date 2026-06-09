import type { DesktopUiLocale } from './desktop-ui-locale';
import type {
  DesktopLocalPersistenceSnapshotV1,
  DesktopSocialProxyAssignmentModeV1,
  DesktopSocialProxyConfigV1
} from './local-persistence';

export type DesktopPlatformPortDialogModeV1 = 'create' | 'edit' | 'archive';

export interface DesktopPlatformPortDialogDraftV1 {
  displayName: string;
  remark: string;
  remarkColor: string;
  accountLanguage: string;
  customerLanguage: string;
  sourceUrl: string;
  proxyMode: string;
  proxyAssignmentMode: DesktopSocialProxyAssignmentModeV1;
  manualProxyId: string;
  userAgent: string;
  timezone: string;
  geoLocation: string;
}

export interface DesktopPlatformPortDialogStateV1 {
  type: DesktopPlatformPortDialogModeV1;
  platformId: string;
  instanceId?: string;
}

export interface DesktopPlatformPortDialogPayloadV1 {
  locale: DesktopUiLocale;
  dialog: DesktopPlatformPortDialogStateV1;
  platformLabel: string;
  draft: DesktopPlatformPortDialogDraftV1;
  socialProxies?: DesktopSocialProxyConfigV1[];
}

export interface DesktopPlatformPortDialogResultV1 {
  localPersistence: DesktopLocalPersistenceSnapshotV1;
  selectedSection?: 'platform';
  selectedPlatform?: string | null;
  selectedInstanceId?: string | null;
}

export interface DesktopPlatformPortDialogSubmitArgsV1 {
  draft: DesktopPlatformPortDialogDraftV1;
}
