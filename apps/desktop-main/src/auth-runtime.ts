import { app } from 'electron';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  DesktopAuthSnapshotV1,
  DesktopLoginContextSummaryV1,
  Kt4BrandProfileV1,
  Kt4ClientEffectiveConfigV1,
  Kt4PrivateRuntimeContextV1,
  Kt4LoginResultV1,
  Kt4SessionRecordV1,
} from '@kt4/contracts';
import { createAuthClient, type BusinessDnsBaseFetch, type Kt4ContractMode } from '@kt4/communication';

interface PersistedAuthState {
  deviceId: string;
  username?: string;
  accessToken?: string;
  deviceToken?: string;
  deviceTokenExpiresAt?: string;
  refreshToken?: string;
  session?: Kt4SessionRecordV1;
  privateRuntime?: Kt4PrivateRuntimeContextV1;
  brand?: Kt4BrandProfileV1;
  clientConfig?: Kt4ClientEffectiveConfigV1;
  activeContext?: DesktopLoginContextSummaryV1;
  availableContexts?: DesktopLoginContextSummaryV1[];
  lastLoginAt?: string;
  lastRefreshAt?: string;
}

interface LoginArgs {
  username: string;
  password: string;
}

interface ChangePasswordArgs {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

interface SwitchActiveContextArgs {
  contextId: string;
}

interface AuthRuntimeOptions {
  authBaseUrl: string;
  clientMode: 'official' | 'private';
  clientTag: string;
  clientBranch: string;
  contractMode?: Kt4ContractMode;
  clientType?: string;
  clientVersion?: string;
  publicBrandScopeType?: string;
  publicBrandInstitutionId?: string;
  fetchImpl?: BusinessDnsBaseFetch;
}

export interface AuthRuntime {
  snapshot(): DesktopAuthSnapshotV1;
  setSessionActivationEnabled(enabled: boolean): void;
  hasRestorableSession(): boolean;
  restore(): Promise<DesktopAuthSnapshotV1>;
  refreshPublicBrandProfile(overrides?: Partial<Pick<DesktopAuthSnapshotV1, 'status' | 'lastError'>>): Promise<DesktopAuthSnapshotV1>;
  login(args: LoginArgs): Promise<DesktopAuthSnapshotV1>;
  switchActiveContext(args: SwitchActiveContextArgs): Promise<DesktopAuthSnapshotV1>;
  changePassword(args: ChangePasswordArgs): Promise<void>;
  logout(): Promise<DesktopAuthSnapshotV1>;
  forceLogout(reason?: string): Promise<DesktopAuthSnapshotV1>;
  getAccessToken(): string | undefined;
  refreshAccessToken(): Promise<string | undefined>;
  getDeviceToken(): string | undefined;
  ensureDeviceToken(): Promise<string | undefined>;
  refreshDeviceToken(): Promise<string | undefined>;
}

function buildSnapshot(
  state: PersistedAuthState,
  options: AuthRuntimeOptions,
  overrides: Partial<DesktopAuthSnapshotV1> = {},
  sessionActivationEnabled = true
): DesktopAuthSnapshotV1 {
  const activatedStatus = state.accessToken && state.session ? 'authenticated' : 'anonymous';
  const status = overrides.status ?? (sessionActivationEnabled ? activatedStatus : 'anonymous');
  const exposeAuthenticatedFields = sessionActivationEnabled && status === 'authenticated';
  return {
    status,
    deviceId: state.deviceId,
    username: overrides.username ?? state.username ?? state.session?.username,
    userId: exposeAuthenticatedFields ? (overrides.userId ?? state.session?.userId) : overrides.userId,
    authBaseUrl: options.authBaseUrl,
    hasAccessToken: exposeAuthenticatedFields && Boolean(state.accessToken),
    hasDeviceToken: exposeAuthenticatedFields && Boolean(state.deviceToken),
    hasRefreshToken: sessionActivationEnabled && Boolean(state.refreshToken),
    session: exposeAuthenticatedFields ? (overrides.session ?? state.session) : overrides.session,
    privateRuntime: exposeAuthenticatedFields ? (overrides.privateRuntime ?? state.privateRuntime) : overrides.privateRuntime,
    brand: overrides.brand ?? state.brand,
    clientConfig: overrides.clientConfig ?? state.clientConfig,
    activeContext: exposeAuthenticatedFields ? (overrides.activeContext ?? state.activeContext) : overrides.activeContext,
    availableContexts: exposeAuthenticatedFields ? (overrides.availableContexts ?? state.availableContexts) : overrides.availableContexts,
    lastError: overrides.lastError,
    lastLoginAt: state.lastLoginAt,
    lastRefreshAt: state.lastRefreshAt
  };
}

function isExplicitSessionReplacedRestoreFailure(error: unknown) {
  const message = `${error instanceof Error ? error.message : error ?? ''}`.trim().toLowerCase();
  if (!message) {
    return false;
  }

  return [
    'auth_session_replaced',
    'session_replaced',
    'session replaced',
    'replaced_by_new_login',
    'replaced_by_session',
    'kicked_by_new_login',
    'new_login',
    '账号已在其他位置登录',
    '其他终端登录',
    '其他设备登录',
    '被挤下线'
  ].some((pattern) => message.includes(pattern));
}

export function createAuthRuntime(options: AuthRuntimeOptions): AuthRuntime {
  const authClient = createAuthClient({
    authBaseUrl: options.authBaseUrl,
    clientMode: options.clientMode,
    clientTag: options.clientTag,
    clientBranch: options.clientBranch,
    contractMode: options.contractMode,
    clientType: options.clientType,
    clientVersion: options.clientVersion,
    fetchImpl: options.fetchImpl
  });

  const persistFile = path.join(app.getPath('userData'), 'state', 'auth-session.json');
  let state: PersistedAuthState = loadInitialState(persistFile);
  let inflightRestore: Promise<DesktopAuthSnapshotV1> | null = null;
  let inflightAccessTokenRefresh: Promise<string | undefined> | null = null;
  let inflightDeviceTokenRefresh: Promise<string | undefined> | null = null;
  let authStateVersion = 0;
  let sessionActivationEnabled = false;

  async function persist() {
    await mkdir(path.dirname(persistFile), { recursive: true });
    await writeFile(persistFile, JSON.stringify(state, null, 2), 'utf8');
  }

  function invalidateAuthStateAsyncWork() {
    authStateVersion += 1;
    inflightAccessTokenRefresh = null;
    inflightDeviceTokenRefresh = null;
  }

  function isAuthStateVersionCurrent(version: number) {
    return version === authStateVersion;
  }

  async function clearState(reason?: string) {
    invalidateAuthStateAsyncWork();
    sessionActivationEnabled = false;
    state = {
      deviceId: state.deviceId
    };
    await persist();
    return buildSnapshot(state, options, reason ? { status: 'anonymous', lastError: reason } : { status: 'anonymous' });
  }

  async function fetchPublicBrandProfile() {
    return authClient.getPublicBrandProfile('desktop-auth-public-brand-profile', {
      scopeType: options.publicBrandScopeType,
      institutionId: options.publicBrandInstitutionId
    });
  }

  async function refreshClientEffectiveConfig(correlationId: string, version = authStateVersion) {
    if (!state.accessToken) {
      return false;
    }
    try {
      const clientConfig = await authClient.getClientEffectiveConfig(state.accessToken, correlationId);
      if (!isAuthStateVersionCurrent(version)) {
        return false;
      }
      state = {
        ...state,
        clientConfig,
        brand: clientConfig.brand ?? state.brand
      };
      return true;
    } catch (error) {
      console.warn('[auth] client effective config lookup failed', error);
      return false;
    }
  }

  async function refreshLoginContexts(correlationId: string, contextId?: string, version = authStateVersion) {
    if (!state.accessToken || !state.session?.userId) {
      return false;
    }
    const endpoint = new URL(
      `/api/v1/org/members/${encodeURIComponent(state.session.userId)}/context`,
      options.authBaseUrl
    );
    endpoint.searchParams.set('clientType', 'desktop-client');
    const requestedContextId = contextId?.trim() || state.activeContext?.id || '';
    if (requestedContextId) {
      endpoint.searchParams.set('activeContextId', requestedContextId);
    }

    const response = await fetch(endpoint.toString(), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${state.accessToken}`,
        'X-Correlation-Id': correlationId,
        'X-KTC-Device-Id': state.deviceId
      }
    });
    const payload = (await response.json().catch(() => null)) as
      | {
          code?: string;
          message?: string;
          data?: {
            activeContext?: DesktopLoginContextSummaryV1;
            availableContexts?: DesktopLoginContextSummaryV1[];
          };
        }
      | null;
    const code = `${payload?.code ?? ''}`.trim().toUpperCase();
    if (!response.ok || (code && code !== 'OK' && code !== 'SUCCESS' && code !== '0')) {
      throw new Error(payload?.message || `desktop_org_context_failed:${response.status}`);
    }
    if (!isAuthStateVersionCurrent(version)) {
      return false;
    }
    const availableContexts = Array.isArray(payload?.data?.availableContexts)
      ? payload.data.availableContexts.filter((item) => item && typeof item.id === 'string' && item.id.trim())
      : [];
    state = {
      ...state,
      activeContext: payload?.data?.activeContext,
      availableContexts
    };
    return true;
  }

  function applyLoginResult(
    result: Kt4LoginResultV1,
    username?: string,
    options: { preserveCachedConfig?: boolean } = {}
  ) {
    invalidateAuthStateAsyncWork();
    sessionActivationEnabled = true;
    const deviceId = state.deviceId;
    const previousBrand = state.brand;
    const previousClientConfig = state.clientConfig;
    const previousLastLoginAt = state.lastLoginAt;
    const preserveCachedConfig = options.preserveCachedConfig ?? true;
    state = {
      deviceId,
      username: username ?? result.session.username,
      accessToken: result.accessToken,
      deviceToken: undefined,
      deviceTokenExpiresAt: undefined,
      refreshToken: result.refreshToken,
      session: result.session,
      privateRuntime: result.privateRuntime,
      brand: result.brand ?? (preserveCachedConfig ? previousBrand : undefined),
      clientConfig: preserveCachedConfig ? previousClientConfig : undefined,
      lastLoginAt: previousLastLoginAt,
      lastRefreshAt: new Date().toISOString()
    };
  }

  async function refreshDeviceToken() {
    if (!state.accessToken || !state.deviceId) {
      state = {
        ...state,
        deviceToken: undefined,
        deviceTokenExpiresAt: undefined
      };
      await persist();
      return undefined;
    }
    const version = authStateVersion;
    const result = await authClient.exchangeDeviceToken(
      state.accessToken,
      state.deviceId,
      'desktop-auth-device-token'
    );
    if (!isAuthStateVersionCurrent(version)) {
      return state.deviceToken;
    }
    state = {
      ...state,
      deviceToken: result.deviceToken,
      deviceTokenExpiresAt: result.expiresAt
    };
    await persist();
    return state.deviceToken;
  }

  function shouldRefreshDeviceToken() {
    if (!state.deviceToken || !state.deviceTokenExpiresAt) {
      return true;
    }

    const expiresAt = Date.parse(state.deviceTokenExpiresAt);
    if (Number.isNaN(expiresAt)) {
      return true;
    }

    return expiresAt <= Date.now() + 60_000;
  }

  async function ensureDeviceTokenValue() {
    if (!state.accessToken || !state.deviceId) {
      return undefined;
    }
    if (!shouldRefreshDeviceToken()) {
      return state.deviceToken;
    }
    if (inflightDeviceTokenRefresh) {
      return inflightDeviceTokenRefresh;
    }

    inflightDeviceTokenRefresh = (async () => {
      return refreshDeviceToken();
    })().finally(() => {
      inflightDeviceTokenRefresh = null;
    });

    return inflightDeviceTokenRefresh;
  }

  function applyIntrospectionResult(result: {
    sessionId: string;
    userId: string;
    username: string;
    status: string;
    expiresAt?: string;
  }) {
    state = {
      ...state,
      username: result.username,
      session: {
        sessionId: result.sessionId,
        userId: result.userId,
        username: result.username,
        clientMode: options.clientMode,
        clientTag: options.clientTag,
        clientBranch: options.clientBranch,
        deviceId: state.deviceId,
        expiresAt: result.expiresAt ?? '',
        status: result.status
      },
      lastRefreshAt: new Date().toISOString()
    };
  }

  async function restoreWithAccessToken() {
    if (!state.accessToken || !state.deviceId) {
      return false;
    }
    const version = authStateVersion;
    const result = await authClient.introspect(state.accessToken, state.deviceId, 'desktop-auth-introspect');
    if (!isAuthStateVersionCurrent(version)) {
      return false;
    }
    applyIntrospectionResult(result);
    try {
      try {
        await refreshLoginContexts('desktop-auth-context-restore', undefined, version);
      } catch (error) {
        console.warn('[auth] desktop org context restore failed; keeping current context', error);
      }
      const clientConfigLoaded = await refreshClientEffectiveConfig('desktop-auth-client-effective-config-restore', version);
      if (clientConfigLoaded) {
        return true;
      }
      const brand = await authClient.getBrandProfile(state.accessToken, 'desktop-auth-brand-profile');
      if (!isAuthStateVersionCurrent(version)) {
        return false;
      }
      state = {
        ...state,
        brand
      };
    } catch (error) {
      try {
        const brand = await fetchPublicBrandProfile();
        if (!isAuthStateVersionCurrent(version)) {
          return false;
        }
        state = {
          ...state,
          brand
        };
      } catch (publicError) {
        if (state.brand) {
          console.warn('[auth] brand profile lookup failed; keeping current brand', error, publicError);
          return true;
        }
        console.warn('[auth] brand profile lookup failed; no public brand fallback available', error, publicError);
      }
      // keep restore available even when brand lookup is temporarily unavailable
    }
    return true;
  }

  async function restoreWithRefreshToken() {
    if (!state.refreshToken || !state.deviceId) {
      return false;
    }
    const version = authStateVersion;
    const result = await authClient.refresh(state.refreshToken, state.deviceId, 'desktop-auth-refresh');
    if (!isAuthStateVersionCurrent(version)) {
      return false;
    }
    applyLoginResult(result, undefined, { preserveCachedConfig: true });
    try {
      await refreshLoginContexts('desktop-auth-context-refresh', undefined, authStateVersion);
    } catch (error) {
      console.warn('[auth] desktop org context refresh failed; keeping current context', error);
    }
    await refreshClientEffectiveConfig('desktop-auth-client-effective-config-refresh', authStateVersion);
    return true;
  }

  async function refreshAccessTokenValue() {
    const restored = await restoreWithRefreshToken();
    if (!restored) {
      return undefined;
    }
    try {
      await refreshDeviceToken();
    } catch (error) {
      console.warn('[auth] device token refresh after access token refresh failed', error);
    }
    await persist();
    return state.accessToken;
  }

  return {
    snapshot() {
      return buildSnapshot(state, options, {}, sessionActivationEnabled);
    },
    setSessionActivationEnabled(enabled) {
      sessionActivationEnabled = enabled;
      if (!enabled) {
        inflightAccessTokenRefresh = null;
        inflightDeviceTokenRefresh = null;
      }
    },
    hasRestorableSession() {
      return Boolean(state.refreshToken || (state.accessToken && state.session));
    },
    async refreshPublicBrandProfile(overrides) {
      try {
        const version = authStateVersion;
        const brand = await fetchPublicBrandProfile();
        if (!isAuthStateVersionCurrent(version)) {
          return buildSnapshot(state, options, overrides, sessionActivationEnabled);
        }
        state = {
          ...state,
          brand
        };
        await persist();
      } catch (error) {
        console.warn('[auth] public brand profile lookup failed', error);
        // Anonymous brand loading must never block the login page.
      }
      return buildSnapshot(state, options, overrides, sessionActivationEnabled);
    },
    async restore() {
      sessionActivationEnabled = true;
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
              lastError = error instanceof Error ? error.message : 'kt4_introspect_failed';
            }
          }

          if (!restored && state.refreshToken) {
            try {
              restored = await restoreWithRefreshToken();
            } catch (error) {
              lastError = error instanceof Error ? error.message : 'kt4_refresh_failed';
            }
          }

          if (!restored) {
            if (lastError && isExplicitSessionReplacedRestoreFailure(lastError)) {
              invalidateAuthStateAsyncWork();
              state = {
                deviceId: state.deviceId
              };
              await persist();
              return buildSnapshot(state, options, { status: 'failed', lastError }, sessionActivationEnabled);
            }
            if (state.accessToken && state.session) {
              return buildSnapshot(state, options, lastError ? { status: 'authenticated', lastError } : { status: 'authenticated' }, sessionActivationEnabled);
            }
            return buildSnapshot(state, options, lastError ? { status: 'failed', lastError } : { status: 'anonymous' }, sessionActivationEnabled);
          }

          try {
            await refreshDeviceToken();
          } catch (error) {
            await persist();
            return buildSnapshot(state, options, {
              status: 'authenticated',
              lastError: error instanceof Error ? error.message : 'kt4_device_token_exchange_failed'
            }, sessionActivationEnabled);
          }

          await persist();
          return buildSnapshot(state, options, { status: 'authenticated' }, sessionActivationEnabled);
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

        applyLoginResult(result, args.username, { preserveCachedConfig: false });
        let loginContextError = '';
        try {
          await refreshLoginContexts('desktop-auth-context-login', undefined, authStateVersion);
        } catch (error) {
          loginContextError = error instanceof Error ? error.message : 'desktop_org_context_failed';
        }
        await refreshClientEffectiveConfig('desktop-auth-client-effective-config-login', authStateVersion);
        state.lastLoginAt = new Date().toISOString();
        try {
          await refreshDeviceToken();
        } catch (error) {
          await persist();
          return buildSnapshot(state, options, {
            status: 'authenticated',
            lastError: error instanceof Error ? error.message : 'kt4_device_token_exchange_failed'
          }, sessionActivationEnabled);
        }

        await persist();
        return buildSnapshot(state, options, loginContextError ? { status: 'authenticated', lastError: loginContextError } : { status: 'authenticated' }, sessionActivationEnabled);
      } catch (error) {
        return buildSnapshot(state, options, {
          status: 'failed',
          lastError: error instanceof Error ? error.message : 'login_failed'
        }, sessionActivationEnabled);
      }
    },
    async switchActiveContext(args) {
      const contextId = args.contextId.trim();
      if (!contextId) {
        return buildSnapshot(state, options, {
          status: 'failed',
          lastError: 'desktop_org_context_required'
        }, sessionActivationEnabled);
      }
      try {
        await refreshLoginContexts('desktop-auth-context-switch', contextId, authStateVersion);
        await persist();
        return buildSnapshot(state, options, { status: 'authenticated' }, sessionActivationEnabled);
      } catch (error) {
        return buildSnapshot(state, options, {
          status: state.accessToken && state.session ? 'authenticated' : 'failed',
          lastError: error instanceof Error ? error.message : 'desktop_org_context_switch_failed'
        }, sessionActivationEnabled);
      }
    },
    async changePassword(args) {
      const currentPassword = args.currentPassword.trim();
      const newPassword = args.newPassword.trim();
      const confirmPassword = args.confirmPassword.trim();
      if (!state.accessToken) {
        throw new Error('authentication required');
      }
      if (!currentPassword || !newPassword || !confirmPassword) {
        throw new Error('current_password_new_password_and_confirm_password_required');
      }
      if (newPassword !== confirmPassword) {
        throw new Error('new_password_confirmation_mismatch');
      }
      if (currentPassword === newPassword) {
        throw new Error('new_password_must_be_different');
      }

      await authClient.changePassword(
        state.accessToken,
        {
          currentPassword,
          newPassword,
          confirmPassword
        },
        'desktop-auth-change-password'
      );
    },
    async logout() {
      if (state.accessToken) {
        try {
          await authClient.revoke(state.accessToken, 'desktop-auth-revoke');
        } catch {
          // best effort
        }
      }

      return clearState();
    },
    async forceLogout(reason = 'kt4_runtime_session_not_active') {
      return clearState(reason);
    },
    getAccessToken() {
      return sessionActivationEnabled ? state.accessToken : undefined;
    },
    async refreshAccessToken() {
      if (!sessionActivationEnabled) {
        return undefined;
      }
      if (inflightAccessTokenRefresh) {
        return inflightAccessTokenRefresh;
      }
      inflightAccessTokenRefresh = refreshAccessTokenValue().finally(() => {
        inflightAccessTokenRefresh = null;
      });
      return inflightAccessTokenRefresh;
    },
    getDeviceToken() {
      return sessionActivationEnabled ? state.deviceToken : undefined;
    },
    async ensureDeviceToken() {
      if (!sessionActivationEnabled) {
        return undefined;
      }
      return ensureDeviceTokenValue();
    },
    async refreshDeviceToken() {
      if (!sessionActivationEnabled) {
        return undefined;
      }
      if (inflightDeviceTokenRefresh) {
        return inflightDeviceTokenRefresh;
      }
      inflightDeviceTokenRefresh = refreshDeviceToken().finally(() => {
        inflightDeviceTokenRefresh = null;
      });
      return inflightDeviceTokenRefresh;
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
