import { app, safeStorage } from 'electron';
import { Buffer } from 'node:buffer';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  DesktopLoginPreferenceV1,
  DesktopRememberedLoginInfoV1
} from '@kt4/contracts';

interface PersistedLoginPreferenceState {
  schemaVersion: 1;
  preferenceId: string;
  rememberLoginInfo: boolean;
  autoLogin: boolean;
  lastUsername?: string;
  encryptedPassword?: string;
  migratedFromLegacyAutoLogin?: boolean;
  updatedAt?: string;
  lastError?: string;
}

type SecureStorageAvailability = boolean | null;

export interface LoginPreferenceRuntime {
  snapshot(): DesktopLoginPreferenceV1;
  ensureLegacyAutoLoginMigration(args: { hasRestorableSession: boolean }): Promise<DesktopLoginPreferenceV1>;
  setPreference(args: { rememberLoginInfo?: boolean; autoLogin?: boolean }): Promise<DesktopLoginPreferenceV1>;
  rememberCredentials(args: { username: string; password: string }): Promise<DesktopLoginPreferenceV1>;
  getRememberedLoginInfo(): DesktopRememberedLoginInfoV1 | null;
  clearRememberedLoginInfo(): Promise<DesktopLoginPreferenceV1>;
  updateRememberedPassword(args: { username?: string | null; password: string }): Promise<DesktopLoginPreferenceV1>;
}

function createDefaultState(): PersistedLoginPreferenceState {
  return {
    schemaVersion: 1,
    preferenceId: randomUUID(),
    rememberLoginInfo: false,
    autoLogin: false,
    updatedAt: new Date().toISOString()
  };
}

function checkSecureStorageAvailable() {
  try {
    return safeStorage.isEncryptionAvailable();
  } catch {
    return false;
  }
}

function encryptPassword(
  password: string,
  updateSecureStorageAvailability: (available: boolean) => void
): string | undefined {
  if (!password) {
    return undefined;
  }
  const available = checkSecureStorageAvailable();
  updateSecureStorageAvailability(available);
  if (!available) {
    return undefined;
  }
  try {
    return safeStorage.encryptString(password).toString('base64');
  } catch {
    return undefined;
  }
}

function decryptPassword(
  encryptedPassword: string | undefined,
  updateSecureStorageAvailability: (available: boolean) => void
): { password?: string; secureStorageAvailable: boolean; error?: string } {
  if (!encryptedPassword) {
    return { secureStorageAvailable: false };
  }
  const available = checkSecureStorageAvailable();
  updateSecureStorageAvailability(available);
  if (!available) {
    return { secureStorageAvailable: false, error: 'secure_storage_unavailable' };
  }
  try {
    return {
      password: safeStorage.decryptString(Buffer.from(encryptedPassword, 'base64')),
      secureStorageAvailable: true
    };
  } catch (error) {
    return {
      secureStorageAvailable: true,
      error: error instanceof Error ? error.message : 'secure_storage_decrypt_failed'
    };
  }
}

function normalizeState(value: unknown): PersistedLoginPreferenceState {
  const fallback = createDefaultState();
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return fallback;
  }
  const record = value as Partial<PersistedLoginPreferenceState>;
  return {
    schemaVersion: 1,
    preferenceId: `${record.preferenceId ?? ''}`.trim() || fallback.preferenceId,
    rememberLoginInfo: record.rememberLoginInfo === true,
    autoLogin: record.autoLogin === true,
    lastUsername: typeof record.lastUsername === 'string' && record.lastUsername.trim()
      ? record.lastUsername.trim()
      : undefined,
    encryptedPassword: typeof record.encryptedPassword === 'string' && record.encryptedPassword.trim()
      ? record.encryptedPassword.trim()
      : undefined,
    migratedFromLegacyAutoLogin: record.migratedFromLegacyAutoLogin === true,
    updatedAt: typeof record.updatedAt === 'string' ? record.updatedAt : fallback.updatedAt,
    lastError: typeof record.lastError === 'string' ? record.lastError : undefined
  };
}

function loadInitialState(persistFile: string): PersistedLoginPreferenceState {
  try {
    if (!existsSync(persistFile)) {
      const fallback = createDefaultState();
      mkdirSync(path.dirname(persistFile), { recursive: true });
      writeFileSync(persistFile, JSON.stringify(fallback, null, 2), 'utf8');
      return fallback;
    }
    return normalizeState(JSON.parse(readFileSync(persistFile, 'utf8')));
  } catch {
    return createDefaultState();
  }
}

export function createLoginPreferenceRuntime(): LoginPreferenceRuntime {
  const persistFile = path.join(app.getPath('userData'), 'state', 'login-preference.json');
  let state = loadInitialState(persistFile);
  let secureStorageAvailableCache: SecureStorageAvailability = null;

  async function persist() {
    await mkdir(path.dirname(persistFile), { recursive: true });
    await writeFile(persistFile, JSON.stringify(state, null, 2), 'utf8');
  }

  function updateSecureStorageAvailability(available: boolean) {
    secureStorageAvailableCache = available;
  }

  function buildSnapshot(lastError?: string): DesktopLoginPreferenceV1 {
    return {
      rememberLoginInfo: state.rememberLoginInfo,
      autoLogin: state.autoLogin,
      lastUsername: state.lastUsername,
      credentialAvailable: Boolean(state.encryptedPassword && state.lastUsername),
      secureStorageAvailable: secureStorageAvailableCache ?? false,
      migratedFromLegacyAutoLogin: state.migratedFromLegacyAutoLogin,
      updatedAt: state.updatedAt,
      lastError: lastError ?? state.lastError
    };
  }

  function touch(patch: Partial<PersistedLoginPreferenceState>) {
    state = {
      ...state,
      ...patch,
      updatedAt: new Date().toISOString()
    };
  }

  return {
    snapshot() {
      return buildSnapshot();
    },
    async ensureLegacyAutoLoginMigration(args) {
      if (!state.migratedFromLegacyAutoLogin && args.hasRestorableSession) {
        touch({
          autoLogin: true,
          migratedFromLegacyAutoLogin: true,
          lastError: undefined
        });
        await persist();
      } else if (!state.migratedFromLegacyAutoLogin) {
        touch({
          migratedFromLegacyAutoLogin: true,
          lastError: undefined
        });
        await persist();
      }
      return buildSnapshot();
    },
    async setPreference(args) {
      const rememberLoginInfo =
        typeof args.rememberLoginInfo === 'boolean' ? args.rememberLoginInfo : state.rememberLoginInfo;
      const autoLogin = typeof args.autoLogin === 'boolean' ? args.autoLogin : state.autoLogin;
      touch({
        rememberLoginInfo,
        autoLogin,
        encryptedPassword: rememberLoginInfo ? state.encryptedPassword : undefined,
        lastError: undefined
      });
      await persist();
      return buildSnapshot();
    },
    async rememberCredentials(args) {
      const username = args.username.trim();
      const password = args.password;
      if (!username) {
        touch({
          rememberLoginInfo: false,
          encryptedPassword: undefined,
          lastUsername: undefined,
          lastError: 'username_required'
        });
        await persist();
        return buildSnapshot();
      }
      const encryptedPassword = encryptPassword(password, updateSecureStorageAvailability);
      touch({
        rememberLoginInfo: true,
        lastUsername: username,
        encryptedPassword,
        lastError: encryptedPassword ? undefined : 'secure_storage_unavailable'
      });
      await persist();
      return buildSnapshot();
    },
    getRememberedLoginInfo() {
      if (!state.rememberLoginInfo || !state.lastUsername) {
        return null;
      }
      const decrypted = decryptPassword(state.encryptedPassword, updateSecureStorageAvailability);
      return {
        username: state.lastUsername,
        password: decrypted.password,
        credentialAvailable: Boolean(decrypted.password),
        secureStorageAvailable: decrypted.secureStorageAvailable,
        lastError: decrypted.error ?? state.lastError
      };
    },
    async clearRememberedLoginInfo() {
      touch({
        rememberLoginInfo: false,
        autoLogin: false,
        lastUsername: undefined,
        encryptedPassword: undefined,
        lastError: undefined
      });
      await persist();
      return buildSnapshot();
    },
    async updateRememberedPassword(args) {
      if (!state.rememberLoginInfo || !state.lastUsername) {
        return buildSnapshot();
      }
      const username = `${args.username ?? state.lastUsername}`.trim();
      if (username && username !== state.lastUsername) {
        return buildSnapshot();
      }
      const encryptedPassword = encryptPassword(args.password, updateSecureStorageAvailability);
      touch({
        encryptedPassword,
        lastError: encryptedPassword ? undefined : 'secure_storage_unavailable'
      });
      await persist();
      return buildSnapshot();
    }
  };
}
