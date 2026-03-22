import type { ConversationEventV1 } from '@kt3/contracts';
import type { LeadCandidateV1, LeadCaptureModeV1 } from './models';

export interface LeadGenSnapshot {
  captureMode: LeadCaptureModeV1;
  candidateCount: number;
  lastCandidate?: LeadCandidateV1;
}

export interface LeadGenModule {
  ingest(event: ConversationEventV1): Promise<void>;
  listCandidates(): Promise<LeadCandidateV1[]>;
  snapshot(): Promise<LeadGenSnapshot>;
}

export interface LeadGenModuleOptions {
  captureMode: LeadCaptureModeV1;
  onCandidateCaptured?: (candidate: LeadCandidateV1) => Promise<void> | void;
}

export function createLeadGenModuleSkeleton(options: LeadGenModuleOptions): LeadGenModule {
  const candidates: LeadCandidateV1[] = [];

  return {
    async ingest() {
      return;
    },
    async listCandidates() {
      return candidates;
    },
    async snapshot() {
      return {
        captureMode: options.captureMode,
        candidateCount: candidates.length,
        lastCandidate: candidates.at(-1)
      };
    }
  };
}
