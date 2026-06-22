import type {
  Kt4BrandProfileV1,
  Kt4BrandScopeTypeV1,
  Kt4ClientThemeV1,
  Kt4DeviceTokenExchangeResultV1,
  Kt4ClientEffectiveConfigV1,
  Kt4ClientLanguageConfigV1,
  Kt4ClientLanguageMessagesBundleV1,
  Kt4ClientLanguageMessagesManifestV1,
  Kt4ExchangeResultV1,
  Kt4IntrospectionResultV1,
  Kt4LocalizedTextV1,
  Kt4InvitationAcceptRequestV1,
  Kt4InvitationAcceptResultV1,
  Kt4InvitationVerifyRequestV1,
  Kt4InvitationVerifyResultV1,
  Kt4LoginRequestV1,
  Kt4LoginResultV1,
  Kt4PrivateRuntimeContextV1
} from '@kt4/contracts';
import { createCommunicationGatewaySkeleton, createGetRequest, createPostRequest, createRequestContext, type ServiceClient } from './client';
import { createKt4Gateway, type Kt4ContractMode } from './kt4-client';
import type { BusinessDnsBaseFetch } from './business-dns';

export interface AuthClientOptions {
  authBaseUrl: string;
  clientMode: 'official' | 'private';
  clientTag: string;
  clientBranch: string;
  contractMode?: Kt4ContractMode;
  clientType?: string;
  clientVersion?: string;
  defaultHeaders?: Record<string, string>;
  fetchImpl?: BusinessDnsBaseFetch;
}

export interface PublicBrandProfileRequest {
  scopeType?: Kt4BrandScopeTypeV1;
  institutionId?: string;
}

export interface AuthClient extends ServiceClient {
  login(request: Kt4LoginRequestV1, correlationId: string): Promise<Kt4LoginResultV1>;
  verifyInvitation(request: Kt4InvitationVerifyRequestV1, correlationId: string): Promise<Kt4InvitationVerifyResultV1>;
  acceptInvitationRegistration(request: Kt4InvitationAcceptRequestV1, correlationId: string): Promise<Kt4InvitationAcceptResultV1>;
  introspect(accessToken: string, deviceId: string, correlationId: string): Promise<Kt4IntrospectionResultV1>;
  refresh(refreshToken: string, deviceId: string, correlationId: string): Promise<Kt4ExchangeResultV1>;
  getPublicBrandProfile(correlationId: string, request?: PublicBrandProfileRequest): Promise<Kt4BrandProfileV1>;
  getBrandProfile(accessToken: string, correlationId: string): Promise<Kt4BrandProfileV1>;
  getClientEffectiveConfig(accessToken: string, correlationId: string): Promise<Kt4ClientEffectiveConfigV1>;
  getClientLanguages(correlationId: string): Promise<Kt4ClientLanguageConfigV1>;
  getClientLanguageMessagesManifest(locale: string, correlationId: string): Promise<Kt4ClientLanguageMessagesManifestV1>;
  getClientLanguageMessages(locale: string, correlationId: string): Promise<Kt4ClientLanguageMessagesBundleV1>;
  exchangeDeviceToken(accessToken: string, deviceId: string, correlationId: string): Promise<Kt4DeviceTokenExchangeResultV1>;
  changePassword(
    accessToken: string,
    request: {
      currentPassword: string;
      newPassword: string;
      confirmPassword: string;
    },
    correlationId: string
  ): Promise<void>;
  revoke(accessToken: string, correlationId: string): Promise<void>;
}

interface Kt4UserView {
  id: string;
  username: string;
}

interface Kt4SessionView {
  id: string;
  user_id: string;
  username: string;
  device_id: string;
  status: string;
  access_expires_at?: string;
}

interface Kt4TokenPair {
  access_token: string;
  refresh_token: string;
  access_expires_at?: string;
}

interface Kt4AuthResult {
  user: Kt4UserView;
  session: Kt4SessionView;
  tokens: Kt4TokenPair;
  privateRuntime?: Kt4PrivateRuntimeContextV1;
  brand?: Kt4BrandProfileV1;
}

interface Kt4IntrospectResult {
  active: boolean;
  user?: Kt4UserView;
  session?: Kt4SessionView;
  token_type?: string;
}

interface Kt4DeviceTokenResult {
  token_type: string;
  token: string;
  audience: string;
  scope: string[];
  device_id: string;
  expires_at: string;
  expires_in: number;
}

type BrandProfileRecord = Record<string, unknown>;
const BRAND_LOCALIZED_FIELD_LOCALES = ['zh-CN', 'en-US'];

function isBrandProfileRecord(value: unknown): value is BrandProfileRecord {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function normalizeBrandText(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function collectLocalizedBrandLocales(values: unknown[]) {
  const locales = new Set<string>(BRAND_LOCALIZED_FIELD_LOCALES);
  for (const value of values) {
    if (!isBrandProfileRecord(value)) {
      continue;
    }
    for (const locale of Object.keys(value)) {
      locales.add(locale);
    }
  }
  return Array.from(locales);
}

function readExactLocalizedBrandText(value: unknown, locale: string) {
  if (!isBrandProfileRecord(value)) {
    return '';
  }
  return normalizeBrandText(value[locale]);
}

function readFallbackLocalizedBrandText(value: unknown, locale: string) {
  const directText = normalizeBrandText(value);
  if (directText) {
    return directText;
  }
  if (!isBrandProfileRecord(value)) {
    return '';
  }
  return (
    normalizeBrandText(value[locale]) ||
    normalizeBrandText(value['zh-CN']) ||
    normalizeBrandText(value['en-US'])
  );
}

function firstLocalizedBrandText(...values: unknown[]) {
  const normalized: Kt4LocalizedTextV1 = {};
  for (const locale of collectLocalizedBrandLocales(values)) {
    const exactText = values.map((value) => readExactLocalizedBrandText(value, locale)).find(Boolean);
    const text = exactText || values.map((value) => readFallbackLocalizedBrandText(value, locale)).find(Boolean);
    if (text) {
      normalized[locale] = text;
    }
  }
  return Object.keys(normalized).length > 0 ? normalized : undefined;
}

function firstBrandText(...values: unknown[]) {
  for (const value of values) {
    const text = normalizeBrandText(value);
    if (text) {
      return text;
    }
  }
  return undefined;
}

function normalizeKt4BrandProfile(value: unknown): Kt4BrandProfileV1 | undefined {
  if (!isBrandProfileRecord(value)) {
    return undefined;
  }

  const adminBrand = isBrandProfileRecord(value['adminBrand']) ? value['adminBrand'] : undefined;
  const clientBrand = isBrandProfileRecord(value['clientBrand']) ? value['clientBrand'] : undefined;
  const normalized: Kt4BrandProfileV1 = {
    ...(value as Kt4BrandProfileV1)
  };

  const scopeType = firstBrandText(value['scopeType']);
  if (scopeType) {
    normalized.scopeType = scopeType;
  }

  const adminTitle = firstLocalizedBrandText(value['adminTitle'], adminBrand?.['title']);
  if (adminTitle) {
    normalized.adminTitle = adminTitle;
  }
  const adminSubtitle = firstLocalizedBrandText(value['adminSubtitle'], adminBrand?.['subtitle']);
  if (adminSubtitle) {
    normalized.adminSubtitle = adminSubtitle;
  }

  const clientTitle = firstLocalizedBrandText(value['clientTitle'], clientBrand?.['title']);
  if (clientTitle) {
    normalized.clientTitle = clientTitle;
  }
  const clientSubtitle = firstLocalizedBrandText(value['clientSubtitle'], clientBrand?.['subtitle']);
  if (clientSubtitle) {
    normalized.clientSubtitle = clientSubtitle;
  }
  const loginDescription = firstLocalizedBrandText(value['loginDescription'], clientBrand?.['loginDescription']);
  if (loginDescription) {
    normalized.loginDescription = loginDescription;
  }
  const applicationTitle = firstLocalizedBrandText(value['applicationTitle'], clientBrand?.['applicationTitle'], clientBrand?.['title']);
  if (applicationTitle) {
    normalized.applicationTitle = applicationTitle;
  }
  const textLogo = firstLocalizedBrandText(value['textLogo'], clientBrand?.['textLogo'], adminBrand?.['textLogo']);
  if (textLogo) {
    normalized.textLogo = textLogo;
  }

  const horizontalLogoAssetId = firstBrandText(
    value['horizontalLogoAssetId'],
    clientBrand?.['horizontalLogoAssetId'],
    adminBrand?.['horizontalLogoAssetId']
  );
  if (horizontalLogoAssetId) {
    normalized.horizontalLogoAssetId = horizontalLogoAssetId;
  }
  const horizontalLogoUrl = firstBrandText(value['horizontalLogoUrl'], clientBrand?.['horizontalLogoUrl'], adminBrand?.['horizontalLogoUrl']);
  if (horizontalLogoUrl) {
    normalized.horizontalLogoUrl = horizontalLogoUrl;
  }
  const squareLogoAssetId = firstBrandText(value['squareLogoAssetId'], clientBrand?.['squareLogoAssetId'], adminBrand?.['squareLogoAssetId']);
  if (squareLogoAssetId) {
    normalized.squareLogoAssetId = squareLogoAssetId;
  }
  const squareLogoUrl = firstBrandText(value['squareLogoUrl'], clientBrand?.['squareLogoUrl'], adminBrand?.['squareLogoUrl']);
  if (squareLogoUrl) {
    normalized.squareLogoUrl = squareLogoUrl;
  }

  if (isBrandProfileRecord(value['clientTheme'])) {
    normalized.clientTheme = value['clientTheme'] as Kt4ClientThemeV1;
  } else if (isBrandProfileRecord(clientBrand?.['theme'])) {
    normalized.clientTheme = clientBrand['theme'] as Kt4ClientThemeV1;
  }

  if (typeof value['enabled'] === 'boolean') {
    normalized.enabled = value['enabled'];
  } else {
    const status = normalizeBrandText(value['status']).toLowerCase();
    if (status) {
      normalized.enabled = !['inactive', 'disabled', 'off'].includes(status);
    }
  }

  const source = firstBrandText(value['source']);
  if (source) {
    normalized.source = source;
  }
  const updatedAt = firstBrandText(value['updatedAt'], value['updated_at']);
  if (updatedAt) {
    normalized.updatedAt = updatedAt;
  }
  const version = firstBrandText(value['version']);
  if (version) {
    normalized.version = version;
  }

  return normalized;
}

function normalizeKt4ClientEffectiveConfig(value: unknown): Kt4ClientEffectiveConfigV1 | undefined {
  if (!isBrandProfileRecord(value)) {
    return undefined;
  }

  const normalized = value as Kt4ClientEffectiveConfigV1;
  return {
    ...normalized,
    brand: normalizeKt4BrandProfile(normalized.brand) ?? normalized.brand
  };
}

function normalizeKt4ClientLanguageConfig(value: unknown): Kt4ClientLanguageConfigV1 | undefined {
  if (!isBrandProfileRecord(value)) {
    return undefined;
  }
  const normalized = value as unknown as Kt4ClientLanguageConfigV1;
  return {
    ...normalized,
    languages: Array.isArray(normalized.languages) ? normalized.languages : []
  };
}

function normalizeKt4ClientLanguageMessagesManifest(value: unknown): Kt4ClientLanguageMessagesManifestV1 | undefined {
  if (!isBrandProfileRecord(value)) {
    return undefined;
  }
  const normalized = value as unknown as Kt4ClientLanguageMessagesManifestV1;
  return {
    ...normalized,
    locale: firstBrandText(normalized.locale) ?? '',
    version: firstBrandText(normalized.version),
    hash: firstBrandText(normalized.hash),
    messageCount: typeof normalized.messageCount === 'number' ? normalized.messageCount : 0,
    publishedAt: firstBrandText(normalized.publishedAt)
  };
}

function normalizeKt4ClientLanguageMessagesBundle(value: unknown): Kt4ClientLanguageMessagesBundleV1 | undefined {
  if (!isBrandProfileRecord(value)) {
    return undefined;
  }
  const normalized = value as unknown as Kt4ClientLanguageMessagesBundleV1;
  const messages = isBrandProfileRecord(normalized.messages)
    ? Object.fromEntries(
        Object.entries(normalized.messages)
          .filter(([key, message]) => typeof key === 'string' && typeof message === 'string')
          .map(([key, message]) => [key, String(message).trim()])
      )
    : {};
  const manifest = normalizeKt4ClientLanguageMessagesManifest(normalized) ?? { locale: '' };
  return {
    ...manifest,
    fallbackLocale: firstBrandText(normalized.fallbackLocale),
    messages
  };
}

function mapKt4SessionRecord(
  user: Kt4UserView | undefined,
  session: Kt4SessionView,
  expiresAt: string | undefined,
  options: AuthClientOptions
) {
  return {
    sessionId: session.id,
    userId: user?.id ?? session.user_id,
    username: user?.username ?? session.username,
    clientMode: options.clientMode,
    clientTag: options.clientTag,
    clientBranch: options.clientBranch,
    deviceId: session.device_id,
    expiresAt: expiresAt ?? '',
    status: session.status
  };
}

export function createAuthClient(options: AuthClientOptions): AuthClient {
  const authGateway = createCommunicationGatewaySkeleton({
    baseUrl: options.authBaseUrl,
    serviceName: 'kt4-auth-service',
    defaultHeaders: options.defaultHeaders,
    fetchImpl: options.fetchImpl
  });
  const kt4Gateway = createKt4Gateway({
    baseUrl: options.authBaseUrl,
    serviceName: 'kt4-auth-service',
    defaultHeaders: options.defaultHeaders,
    fetchImpl: options.fetchImpl
  });
  const contractMode = options.contractMode ?? 'kt4';

  return {
    info() {
      return {
        serviceName: 'kt4-auth-service',
        baseUrl: options.authBaseUrl
      };
    },
    async login(request, correlationId) {
      if (contractMode === 'kt4') {
        const response = await kt4Gateway.send<
          {
            username: string;
            password: string;
            client_type: string;
            device_id: string;
            client_version: string;
          },
          Kt4AuthResult
        >({
          method: 'POST',
          endpoint: '/api/v1/auth/login',
          correlationId,
          payload: {
            username: request.username,
            password: request.password,
            client_type: options.clientType ?? 'desktop',
            device_id: request.deviceId,
            client_version: options.clientVersion ?? `${options.clientTag}:${options.clientBranch}`
          }
        });

        if (!response.success || !response.data) {
          throw new Error(response.error ?? response.code ?? 'kt4_login_failed');
        }

        return {
          accessToken: response.data.tokens.access_token,
          refreshToken: response.data.tokens.refresh_token,
          session: mapKt4SessionRecord(
            response.data.user,
            response.data.session,
            response.data.tokens.access_expires_at ?? response.data.session.access_expires_at,
            options
          ),
          privateRuntime: response.data.privateRuntime,
          brand: normalizeKt4BrandProfile(response.data.brand)
        };
      }

      const response = await authGateway.send<Kt4LoginRequestV1, Kt4LoginResultV1>(
        createPostRequest('/api/auth/v1/login', correlationId, {
          ...request,
          clientMode: request.clientMode || options.clientMode,
          clientTag: request.clientTag || options.clientTag,
          clientBranch: request.clientBranch || options.clientBranch
        })
      );

      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'kt4_login_failed');
      }
      return response.data;
    },
    async verifyInvitation(request, correlationId) {
      if (contractMode !== 'kt4') {
        throw new Error('auth_invitation_verify_unsupported_contract');
      }
      const response = await kt4Gateway.send<Kt4InvitationVerifyRequestV1, Kt4InvitationVerifyResultV1>({
        method: 'POST',
        endpoint: '/api/v1/org/invitations/verify',
        correlationId,
        payload: {
          inviteCode: request.inviteCode
        }
      });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? response.code ?? 'kt4_invitation_verify_failed');
      }
      return response.data;
    },
    async acceptInvitationRegistration(request, correlationId) {
      if (contractMode !== 'kt4') {
        throw new Error('auth_invitation_accept_unsupported_contract');
      }
      const response = await kt4Gateway.send<Kt4InvitationAcceptRequestV1, Kt4InvitationAcceptResultV1>({
        method: 'POST',
        endpoint: '/api/v1/org/invitations/accept',
        correlationId,
        payload: {
          inviteCode: request.inviteCode,
          username: request.username,
          displayName: request.displayName,
          password: request.password
        }
      });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? response.code ?? 'kt4_invitation_accept_failed');
      }
      return response.data;
    },
    async introspect(accessToken, deviceId, correlationId) {
      if (contractMode === 'kt4') {
        const response = await kt4Gateway.send<{ access_token: string }, Kt4IntrospectResult>({
          method: 'POST',
          endpoint: '/api/v1/auth/introspect',
          correlationId,
          payload: {
            access_token: accessToken
          },
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'X-KTC-Device-Id': deviceId
          }
        });

        if (!response.success || !response.data) {
          throw new Error(response.error ?? response.code ?? 'kt4_introspect_failed');
        }
        if (!response.data.active || !response.data.session) {
          throw new Error(response.code ?? 'kt4_introspect_inactive');
        }

        return {
          sessionId: response.data.session.id,
          userId: response.data.user?.id ?? response.data.session.user_id,
          username: response.data.user?.username ?? response.data.session.username,
          status: response.data.session.status,
          tokenType: 'Bearer',
          expiresAt: response.data.session.access_expires_at
        };
      }

      const response = await authGateway.send<never, Kt4IntrospectionResultV1>({
        ...createGetRequest('/api/auth/v1/introspect', correlationId),
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'X-KTC-Device-Id': deviceId
        }
      });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'kt4_introspect_failed');
      }

      return response.data;
    },
    async refresh(refreshToken, deviceId, correlationId) {
      if (contractMode === 'kt4') {
        const response = await kt4Gateway.send<{ refresh_token: string }, Kt4AuthResult>({
          method: 'POST',
          endpoint: '/api/v1/auth/refresh',
          correlationId,
          payload: {
            refresh_token: refreshToken
          },
          headers: {
            'X-KTC-Device-Id': deviceId
          }
        });

        if (!response.success || !response.data) {
          throw new Error(response.error ?? response.code ?? 'kt4_refresh_failed');
        }

        return {
          accessToken: response.data.tokens.access_token,
          refreshToken: response.data.tokens.refresh_token,
          session: mapKt4SessionRecord(
            response.data.user,
            response.data.session,
            response.data.tokens.access_expires_at ?? response.data.session.access_expires_at,
            options
          ),
          privateRuntime: response.data.privateRuntime,
          brand: normalizeKt4BrandProfile(response.data.brand)
        };
      }

      const response = await authGateway.send<never, Kt4ExchangeResultV1>({
        method: 'POST',
        endpoint: '/api/auth/v1/refresh',
        context: createRequestContext(correlationId),
        headers: {
          Authorization: `Bearer ${refreshToken}`,
          'X-KTC-Device-Id': deviceId
        }
      });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'kt4_refresh_failed');
      }

      return {
        ...response.data,
        brand: normalizeKt4BrandProfile(response.data.brand) ?? response.data.brand
      };
    },
    async getPublicBrandProfile(correlationId, request) {
      const response = await kt4Gateway.send<never, Kt4BrandProfileV1>({
        method: 'GET',
        endpoint: '/api/v1/auth/brand-profile/public',
        correlationId,
        query: {
          scopeType: request?.scopeType,
          institutionId: request?.institutionId
        },
        timeoutMs: 3000
      });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? response.code ?? 'kt4_public_brand_profile_failed');
      }

      const brand = normalizeKt4BrandProfile(response.data);
      if (!brand) {
        throw new Error('kt4_public_brand_profile_invalid');
      }

      return brand;
    },
    async getBrandProfile(accessToken, correlationId) {
      const response = await kt4Gateway.send<never, Kt4BrandProfileV1>({
        method: 'GET',
        endpoint: '/api/v1/auth/brand-profile',
        correlationId,
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? response.code ?? 'kt4_brand_profile_failed');
      }

      const brand = normalizeKt4BrandProfile(response.data);
      if (!brand) {
        throw new Error('kt4_brand_profile_invalid');
      }

      return brand;
    },
    async getClientEffectiveConfig(accessToken, correlationId) {
      const response = await kt4Gateway.send<never, Kt4ClientEffectiveConfigV1>({
        method: 'GET',
        endpoint: '/api/v1/client/effective-config',
        correlationId,
        headers: {
          Authorization: `Bearer ${accessToken}`
        },
        timeoutMs: 5000
      });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? response.code ?? 'kt4_client_effective_config_failed');
      }

      const config = normalizeKt4ClientEffectiveConfig(response.data);
      if (!config) {
        throw new Error('kt4_client_effective_config_invalid');
      }
      return config;
    },
    async getClientLanguages(correlationId) {
      const response = await kt4Gateway.send<never, Kt4ClientLanguageConfigV1>({
        method: 'GET',
        endpoint: '/api/v1/client/languages',
        correlationId,
        timeoutMs: 10_000
      });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? response.code ?? 'kt4_client_languages_failed');
      }

      const config = normalizeKt4ClientLanguageConfig(response.data);
      if (!config) {
        throw new Error('kt4_client_languages_invalid');
      }
      return config;
    },
    async getClientLanguageMessagesManifest(locale, correlationId) {
      const response = await kt4Gateway.send<never, Kt4ClientLanguageMessagesManifestV1>({
        method: 'GET',
        endpoint: `/api/v1/client/languages/${encodeURIComponent(locale)}/messages/manifest`,
        correlationId,
        timeoutMs: 3000
      });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? response.code ?? 'kt4_client_language_messages_manifest_failed');
      }

      const manifest = normalizeKt4ClientLanguageMessagesManifest(response.data);
      if (!manifest) {
        throw new Error('kt4_client_language_messages_manifest_invalid');
      }
      return manifest;
    },
    async getClientLanguageMessages(locale, correlationId) {
      const response = await kt4Gateway.send<never, Kt4ClientLanguageMessagesBundleV1>({
        method: 'GET',
        endpoint: `/api/v1/client/languages/${encodeURIComponent(locale)}/messages`,
        correlationId,
        timeoutMs: 5000
      });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? response.code ?? 'kt4_client_language_messages_failed');
      }

      const bundle = normalizeKt4ClientLanguageMessagesBundle(response.data);
      if (!bundle) {
        throw new Error('kt4_client_language_messages_invalid');
      }
      return bundle;
    },
    async exchangeDeviceToken(accessToken, deviceId, correlationId) {
      const response = await kt4Gateway.send<
        { device_id: string; client_type: string },
        Kt4DeviceTokenResult
      >({
        method: 'POST',
        endpoint: '/api/v1/auth/device-token',
        correlationId,
        payload: {
          device_id: deviceId,
          client_type: options.clientType ?? 'desktop'
        },
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'X-KTC-Device-Id': deviceId
        }
      });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? response.code ?? 'kt4_device_token_exchange_failed');
      }

      return {
        tokenType: response.data.token_type,
        deviceToken: response.data.token,
        audience: response.data.audience,
        scope: response.data.scope ?? [],
        deviceId: response.data.device_id,
        expiresAt: response.data.expires_at,
        expiresIn: response.data.expires_in
      };
    },
    async changePassword(accessToken, request, correlationId) {
      if (contractMode !== 'kt4') {
        throw new Error('auth_change_password_unsupported_contract');
      }

      const response = await kt4Gateway.send<
        { current_password: string; new_password: string; confirm_password: string },
        unknown
      >({
        method: 'POST',
        endpoint: '/api/v1/auth/change-password',
        correlationId,
        payload: {
          current_password: request.currentPassword,
          new_password: request.newPassword,
          confirm_password: request.confirmPassword
        },
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      });

      if (!response.success) {
        throw new Error(response.error ?? response.code ?? 'kt4_change_password_failed');
      }
    },
    async revoke(accessToken, correlationId) {
      if (contractMode === 'kt4') {
        const response = await kt4Gateway.send<{ reason: string }, { logged_out: boolean }>({
          method: 'POST',
          endpoint: '/api/v1/auth/logout',
          correlationId,
          payload: {
            reason: 'desktop_logout'
          },
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        });

        if (!response.success) {
          throw new Error(response.error ?? response.code ?? 'kt4_logout_failed');
        }

        return;
      }

      const response = await authGateway.send<never, { status: string }>({
        method: 'POST',
        endpoint: '/api/auth/v1/revoke',
        context: createRequestContext(correlationId),
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      });

      if (!response.success) {
        throw new Error(response.error ?? 'kt4_revoke_failed');
      }
    }
  };
}
