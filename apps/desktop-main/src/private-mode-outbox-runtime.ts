import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { PrivateModePersistedStateV1 } from '@kt4/private-mode';

const PRIVATE_MODE_OUTBOX_RELATIVE_PATH = path.join('state', 'private-mode-outbox.json');

export interface PrivateModeOutboxRuntimeOptions {
  userDataPath: string;
}

export interface PrivateModeOutboxRuntimeSnapshot {
  filePath: string;
  lastLoadedAt?: string;
  lastPersistedAt?: string;
  lastLoadError?: string;
  lastPersistError?: string;
}

export interface PrivateModeOutboxRuntime {
  loadInitialState(): PrivateModePersistedStateV1 | undefined;
  persist(state: PrivateModePersistedStateV1): Promise<void>;
  snapshot(): PrivateModeOutboxRuntimeSnapshot;
}

function cloneState(state: PrivateModePersistedStateV1): PrivateModePersistedStateV1 {
  return JSON.parse(JSON.stringify(state)) as PrivateModePersistedStateV1;
}

function isPersistedStateV1(input: unknown): input is PrivateModePersistedStateV1 {
  if (!input || typeof input !== 'object') {
    return false;
  }

  const candidate = input as Partial<PrivateModePersistedStateV1>;
  return (
    candidate.version === 1 &&
    Array.isArray(candidate.mirrorIntents) &&
    Array.isArray(candidate.riskIntents) &&
    Array.isArray(candidate.notificationIntents) &&
    typeof candidate.runtimeMode === 'string' &&
    typeof candidate.policySource === 'string' &&
    Boolean(candidate.sendGatePolicy && typeof candidate.sendGatePolicy === 'object')
  );
}

export function createPrivateModeOutboxRuntime(options: PrivateModeOutboxRuntimeOptions): PrivateModeOutboxRuntime {
  const filePath = path.join(options.userDataPath, PRIVATE_MODE_OUTBOX_RELATIVE_PATH);
  let initialState: PrivateModePersistedStateV1 | undefined;
  let lastLoadedAt: string | undefined;
  let lastPersistedAt: string | undefined;
  let lastLoadError: string | undefined;
  let lastPersistError: string | undefined;

  try {
    if (existsSync(filePath)) {
      const raw = readFileSync(filePath, 'utf8');
      if (raw.trim()) {
        const parsed = JSON.parse(raw);
        if (isPersistedStateV1(parsed)) {
          initialState = cloneState(parsed);
          lastLoadedAt = new Date().toISOString();
        } else {
          lastLoadError = 'private_mode_outbox_invalid_shape';
        }
      }
    }
  } catch (error) {
    lastLoadError = error instanceof Error ? error.message : 'private_mode_outbox_load_failed';
  }

  return {
    loadInitialState() {
      return initialState ? cloneState(initialState) : undefined;
    },
    async persist(state) {
      const nextState = cloneState(state);
      try {
        mkdirSync(path.dirname(filePath), { recursive: true });
        await mkdir(path.dirname(filePath), { recursive: true });
        await writeFile(filePath, JSON.stringify(nextState, null, 2), 'utf8');
        initialState = nextState;
        lastPersistedAt = new Date().toISOString();
        lastPersistError = undefined;
      } catch (error) {
        lastPersistError = error instanceof Error ? error.message : 'private_mode_outbox_persist_failed';
      }
    },
    snapshot() {
      return {
        filePath,
        lastLoadedAt,
        lastPersistedAt,
        lastLoadError,
        lastPersistError
      };
    }
  };
}
