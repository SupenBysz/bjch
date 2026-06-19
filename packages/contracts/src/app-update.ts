export type DesktopAppUpdatePlatformV1 = 'darwin' | 'win32';

export type DesktopAppUpdateArchV1 = 'x64' | 'arm64';

export type DesktopAppUpdateStatusV1 =
  | 'idle'
  | 'checking'
  | 'available'
  | 'not_available'
  | 'downloading'
  | 'verifying'
  | 'ready_to_install'
  | 'failed';

export type DesktopAppUpdateErrorCodeV1 =
  | 'update_service_not_configured'
  | 'network_failed'
  | 'invalid_manifest'
  | 'unsupported_manifest'
  | 'no_matching_package'
  | 'insecure_download_url'
  | 'download_failed'
  | 'download_cancelled'
  | 'checksum_failed'
  | 'installer_missing'
  | 'open_installer_failed';

export interface DesktopAppUpdatePackageV1 {
  platform: DesktopAppUpdatePlatformV1;
  arch: DesktopAppUpdateArchV1;
  fileName: string;
  downloadUrl: string;
  smartDownloadUrl?: string;
  downloadSources?: DesktopAppUpdateDownloadSourceV1[];
  sha256: string;
  size: number;
  incrementalPackages?: DesktopAppUpdateIncrementalPackageV1[];
}

export interface DesktopAppUpdateDownloadSourceV1 {
  role: 'accelerated' | 'fallback';
  type: 'github' | 'cdn' | 'oss' | 'asset' | 'default' | 'other';
  region?: string | null;
  label: string;
  url: string;
}

export type DesktopAppUpdateIncrementalPackageFormatV1 = 'kt4-file-delta-v1';

export interface DesktopAppUpdateIncrementalPackageV1 {
  fromVersion: string;
  toVersion: string;
  format: DesktopAppUpdateIncrementalPackageFormatV1;
  fileName: string;
  downloadUrl: string;
  smartDownloadUrl?: string;
  downloadSources?: DesktopAppUpdateDownloadSourceV1[];
  sha256: string;
  size: number;
  basePayloadSha256?: string | null;
  targetPayloadSha256?: string | null;
  minClientVersion?: string | null;
}

export interface DesktopAppUpdateManifestV1 {
  schemaVersion: 1;
  channel: string;
  latestVersion: string;
  publishedAt: string;
  releaseNotes: string[];
  releaseNotesMarkdown?: string | null;
  releaseNotesFormat?: 'plain-list' | 'markdown';
  minSupportedVersion?: string | null;
  historyUrl?: string | null;
  packages: DesktopAppUpdatePackageV1[];
}

export interface DesktopAppUpdateHistoryEntryV1 {
  version: string;
  publishedAt: string;
  releaseNotes: string[];
  releaseNotesMarkdown?: string | null;
  releaseNotesFormat?: 'plain-list' | 'markdown';
  minSupportedVersion?: string | null;
  packages?: DesktopAppUpdatePackageV1[];
}

export interface DesktopAppUpdateHistoryManifestV1 {
  schemaVersion: 1;
  channel: string;
  generatedAt: string;
  versions: DesktopAppUpdateHistoryEntryV1[];
  total?: number;
  limit?: number;
  offset?: number;
  hasMore?: boolean;
}

export interface DesktopAppUpdateProgressV1 {
  receivedBytes: number;
  totalBytes: number | null;
  percent: number | null;
}

export interface DesktopAppUpdateStateV1 {
  status: DesktopAppUpdateStatusV1;
  currentVersion: string;
  platform: string;
  arch: string;
  channel: string;
  betaUpdatesEnabled?: boolean;
  manifestUrlConfigured: boolean;
  checkedAt?: string | null;
  updatedAt: string;
  latestVersion?: string | null;
  publishedAt?: string | null;
  releaseNotes?: string[];
  releaseNotesMarkdown?: string | null;
  releaseNotesFormat?: 'plain-list' | 'markdown';
  updateHistory?: DesktopAppUpdateHistoryEntryV1[];
  updateHistoryLoadedAt?: string | null;
  updateHistoryErrorMessage?: string | null;
  updateHistoryTotal?: number;
  updateHistoryLimit?: number;
  updateHistoryOffset?: number;
  updateHistoryHasMore?: boolean;
  minSupportedVersion?: string | null;
  package?: DesktopAppUpdatePackageV1 | null;
  incrementalPackage?: DesktopAppUpdateIncrementalPackageV1 | null;
  updateMode?: 'full' | 'incremental';
  progress?: DesktopAppUpdateProgressV1 | null;
  ignoredVersion?: string | null;
  errorCode?: DesktopAppUpdateErrorCodeV1 | null;
  errorMessage?: string | null;
}

export interface DesktopAppUpdateCheckRequestV1 {
  manual?: boolean;
}

export interface DesktopAppUpdateBetaPreferenceRequestV1 {
  enabled?: boolean;
}

export interface DesktopAppUpdateIgnoreRequestV1 {
  version?: string | null;
}
