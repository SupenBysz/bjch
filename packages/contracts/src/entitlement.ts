export interface Kt3EntitlementPrimaryDisplayV1 {
  type: string;
  value: string;
  label: string;
}

export interface Kt3EntitlementSnapshotV1 {
  userId: string;
  consumeMode: number;
  quotaChar: string;
  quotaDay: number;
  portCount: number;
  isLocked: boolean;
  effectiveUntil: string | null;
  primaryDisplay: Kt3EntitlementPrimaryDisplayV1;
}

export interface Kt3TranslationCheckRequestV1 {
  charCount: number;
  provider: string;
}

export interface Kt3TranslationCheckResponseV1 {
  allowed: boolean;
  reason: string;
  remainingQuota: string;
}

export interface Kt3AccountSlotCheckRequestV1 {
  accountCountDelta: number;
}

export interface Kt3AccountSlotCheckResponseV1 {
  allowed: boolean;
  reason: string;
  portCount: number;
}
