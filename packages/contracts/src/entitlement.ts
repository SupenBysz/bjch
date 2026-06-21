export interface Kt4EntitlementPrimaryDisplayV1 {
  type: string;
  value: string;
  label: string;
}

export type Kt4ConsumptionModeCodeV1 = 'character' | 'port' | 'day';

export interface DesktopResourceSummaryV1 {
  memberId: string;
  resourceMode: string;
  primaryQuota: number;
  quotaUnit: string;
  status: string;
  source: string;
  degraded?: boolean;
  degradedReason?: string;
}

export interface DesktopResourceAvailabilityV1 {
  resourceType?: DesktopResourceStatusBarResourceTypeV1 | string;
  allowed?: boolean;
  quotaSourceMode?: DesktopResourceStatusBarSourceModeV1 | string;
  quotaSourceType?: string;
  quotaSourceId?: string;
  quotaPoolId?: string;
  quotaOwnershipMode?: DesktopQuotaOwnershipModeV1 | string;
  quotaOwnershipVersion?: number;
  displayScope?: DesktopResourceDisplayScopeV1 | string;
  effectiveMode?: string;
  availableAmount?: number;
  displayAmount?: number;
  displayUnit?: string;
  remainingDays?: number;
  validUntil?: string;
}

export interface DesktopResourceEligibilityV1 {
  memberId: string;
  canLogin: boolean;
  canChat: boolean;
  blocked: boolean;
  reason: string;
  suggestedAction: string;
  source: string;
  degraded?: boolean;
  degradedReason?: string;
  resources?: DesktopResourceAvailabilityV1[];
}

export type DesktopResourceStatusBarSourceModeV1 = 'inherited' | 'personal';
export type DesktopQuotaOwnershipModeV1 = 'shared' | 'allocated';
export type DesktopResourceDisplayScopeV1 = 'institution' | 'member' | 'institution_shared' | 'member_allocated';
export type DesktopResourceStatusBarResourceTypeV1 = 'character' | 'port' | 'day';
export type DesktopResourceStatusBarStatusV1 =
  | 'active'
  | 'low'
  | 'insufficient'
  | 'expired'
  | 'blocked'
  | 'degraded'
  | 'unavailable';

export interface DesktopResourceStatusBarSnapshotV1 {
  quotaSourceMode?: DesktopResourceStatusBarSourceModeV1;
  quotaOwnershipMode?: DesktopQuotaOwnershipModeV1;
  quotaOwnershipVersion?: number;
  displayScope?: DesktopResourceDisplayScopeV1;
  displayResourceType?: DesktopResourceStatusBarResourceTypeV1;
  displayAmount?: number;
  status: DesktopResourceStatusBarStatusV1;
  message?: string;
  updatedAt: string;
  stale?: boolean;
}

export interface DesktopResourceSnapshotV1 {
  summary: DesktopResourceSummaryV1;
  eligibility: DesktopResourceEligibilityV1;
}

export interface Kt4EntitlementSnapshotV1 {
  userId: string;
  consumeMode: number;
  quotaChar: string;
  quotaDay: number;
  portCount: number;
  isLocked: boolean;
  effectiveUntil: string | null;
  primaryDisplay: Kt4EntitlementPrimaryDisplayV1;
}

export interface DesktopConsumptionModePolicyV1 {
  institutionId: string;
  teamId?: string;
  memberId?: string;
  availableModes: Kt4ConsumptionModeCodeV1[];
  memberAvailableModes?: Kt4ConsumptionModeCodeV1[];
  defaultMode?: Kt4ConsumptionModeCodeV1;
  memberCanSwitch: boolean;
  selectedMode?: Kt4ConsumptionModeCodeV1;
  effectiveOrder?: Kt4ConsumptionModeCodeV1[];
  configuredOrder?: Kt4ConsumptionModeCodeV1[];
  usableModes?: Kt4ConsumptionModeCodeV1[];
  configurableModes?: Kt4ConsumptionModeCodeV1[];
  effectiveMode?: Kt4ConsumptionModeCodeV1;
  editable: boolean;
  lockedReason?: string;
  resolution?: {
    source?: string;
    reason?: string;
    usableModes?: Kt4ConsumptionModeCodeV1[];
  };
}

export interface Kt4TranslationCheckRequestV1 {
  charCount: number;
  provider: string;
}

export interface Kt4TranslationCheckResponseV1 {
  allowed: boolean;
  reason: string;
  remainingQuota: string;
}

export interface Kt4AccountSlotCheckRequestV1 {
  accountCountDelta: number;
}

export interface Kt4AccountSlotCheckResponseV1 {
  allowed: boolean;
  reason: string;
  portCount: number;
}
