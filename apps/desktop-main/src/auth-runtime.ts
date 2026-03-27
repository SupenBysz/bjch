import { app } from 'electron';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  DesktopAuthSnapshotV1,
  Kt3LoginResultV1,
  Kt3SessionRecordV1,
} from '@kt3/contracts';
import { createAuthClient } from '@kt3/communication';

interface PersistedAuthState {
  deviceId: string;
  username?: string;
  accessToken?: string;
  refreshToken?: string;
  session?: Kt3SessionRecordV1;
  lastLoginAt?: string;
  lastRefreshAt?: string;
}

interface LoginArgs {
  username: string;
  password: string;
}

interface AuthRuntimeOptions {
  authBaseUrl: string;
  clientMode: 'official' | 'private';
  clientTag: string;
  clientBranch: string;
}

export interface AuthRuntime {
  snapshot(): DesktopAuthSnapshotV1;
  restore(): Promise<DesktopAuthSnapshotV1>;
  login(args: LoginArgs): Promise<DesktopAuthSnapshotV1>;
  logout(): Promise<DesktopAuthSnapshotV1>;
  getAccessToken(): string | undefined;
}

function buildSnapshot(
  state: PersistedAuthState,
  options: AuthRuntimeOptions,
  overrides: Partial<DesktopAuthSnapshotV1> = {}
): DesktopAuthSnapshotV1 {
  return {
    status: overrides.status ?? (state.accessToken && state.session ? 'authenticated' : 'anonymous'),
    deviceId: state.deviceId,
    username: overrides.username ?? state.username ?? state.session?.username,
    userId: overrides.userId ?? state.session?.userId,
    authBaseUrl: options.authBaseUrl,
    hasAccessToken: Boolean(state.accessToken),
    hasRefreshToken: Boolean(state.refreshToken),
    session: overrides.session ?? state.session,
    lastError: overrides.lastError,
    lastLoginAt: state.lastLoginAt,
    lastRefreshAt: state.lastRefreshAt
  };
}

export function createAuthRuntime(options: AuthRuntimeOptions): AuthRuntime {
  const authClient = createAuthClient({
    authBaseUrl: options.authBaseUrl,
    clientMode: options.clientMode,
    clientTag: options.clientTag,
    clientBranch: options.clientBranch
  });

  const persistFile = path.join(app.getPath('userData'), 'state', 'auth-session.json');
  let state: PersistedAuthState = loadInitialState(persistFile);
  let inflightRestore: Promise<DesktopAuthSnapshotV1> | null = null;

  async function persist() {
    await mkdir(path.dirname(persistFile), { recursive: true });
    await writeFile(persistFile, JSON.stringify(state, null, 2), 'utf8');
  }

  function applyLoginResult(result: Kt3LoginResultV1, username?: string) {
    state = {
      ...state,
      username: username ?? result.session.username,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      session: result.session,
      lastRefreshAt: new Date().toISOString()
    };
  }

  async function restoreWithAccessToken() {
    if (!state.accessToken || !state.deviceId) {
      return false;
    }
    await authClient.introspect(state.accessToken, state.deviceId, 'desktop-auth-introspect');
    return true;
  }

  async function restoreWithRefreshToken() {
    if (!state.refreshToken || !state.deviceId) {
      return false;
    }
    const result = await authClient.refresh(state.refreshToken, state.deviceId, 'desktop-auth-refresh');
    applyLoginResult(result);
    return true;
  }

  return {
    snapshot() {
      return buildSnapshot(state, options);
    },
    async restore() {
      if (inflightRestore) {
        return inflightRestore;
      }

      inflightRestore = (async () => {
        try {
          let restored = false;
          let lastError = '';

          if (state.accessToken) {
            try {
              restored = await restoreWithAccessToken();
            } catch (error) {
              lastError = error instanceof Error ? error.message : 'kt3_introspect_failed';
            }
          }

          if (!restored && state.refreshToken) {
            try {
              restored = await restoreWithRefreshToken();
            } catch (error) {
              lastError = error instanceof Error ? error.message : 'kt3_refresh_failed';
            }
          }

          if (!restored) {
            state = {
              deviceId: state.deviceId
            };
            await persist();
            return buildSnapshot(state, options, lastError ? { status: 'failed', lastError } : { status: 'anonymous' });
          }

          await persist();
          return buildSnapshot(state, options, { status: 'authenticated' });
        } finally {
          inflightRestore = null;
        }
      })();

      return inflightRestore;
    },
    async login(args) {
      try {
        const result = await authClient.login(
          {
            username: args.username,
            password: args.password,
            deviceId: state.deviceId,
            clientMode: options.clientMode,
            clientTag: options.clientTag,
            clientBranch: options.clientBranch
          },
          'desktop-auth-login'
        );

        applyLoginResult(result, args.username);
        state.lastLoginAt = new Date().toISOString();
        await persist();
        return buildSnapshot(state, options, { status: 'authenticated' });
      } catch (error) {
        return buildSnapshot(state, options, {
          status: 'failed',
          lastError: error instanceof Error ? error.message : 'login_failed'
        });
      }
    },
    async logout() {
      if (state.accessToken) {
        try {
          await authClient.revoke(state.accessToken, 'desktop-auth-revoke');
        } catch {
          // best effort
        }
      }

      state = {
        deviceId: state.deviceId
      };
      await persist();
      return buildSnapshot(state, options, { status: 'anonymous' });
    },
    getAccessToken() {
      return state.accessToken;
    }
  };
}

function loadInitialState(persistFile: string): PersistedAuthState {
  const fallback: PersistedAuthState = {
    deviceId: randomUUID()
  };

  try {
    if (!existsSync(persistFile)) {
      mkdirSync(path.dirname(persistFile), { recursive: true });
      writeFileSync(persistFile, JSON.stringify(fallback, null, 2), 'utf8');
      return fallback;
    }

    const parsed = JSON.parse(readFileSync(persistFile, 'utf8')) as PersistedAuthState;
    return {
      ...parsed,
      deviceId: `${parsed.deviceId || ''}`.trim() || fallback.deviceId
    };
  } catch {
    return fallback;
  }
}
