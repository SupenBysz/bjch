import { lookup, Resolver } from 'node:dns/promises';
import https from 'node:https';
import type {
  DesktopBusinessDnsModeV1,
  DesktopBusinessDnsPreferenceV1,
  DesktopBusinessDnsProbeResultV1,
  DesktopBusinessDnsProbeStatusV1,
  DesktopBusinessDnsProviderIdV1
} from '@kt4/contracts';

interface BusinessDnsProvider {
  id: DesktopBusinessDnsProviderIdV1;
  name: string;
  servers: string[];
}

interface BusinessDnsResolvedAddress {
  addresses: string[];
  expiresAt: number;
}

export type BusinessDnsAddressFamily = 4 | 6;
export type BusinessDnsBaseFetch = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

export interface BusinessDnsFetchOptions {
  baseFetch?: BusinessDnsBaseFetch;
}

interface BusinessDnsAddressFamilyPreference {
  family: BusinessDnsAddressFamily;
  expiresAt: number;
  reason?: string;
}

interface BusinessDnsRuntimeState {
  preference: DesktopBusinessDnsPreferenceV1;
  probeHostnames: string[];
  cache: Map<string, BusinessDnsResolvedAddress>;
  failedAddresses: Map<string, number>;
  addressFamilyPreferences: Map<string, BusinessDnsAddressFamilyPreference>;
}

const BUSINESS_DNS_CACHE_TTL_MS = 10 * 60_000;
const BUSINESS_DNS_FAILED_ADDRESS_TTL_MS = 2 * 60_000;
const BUSINESS_DNS_ADDRESS_FAMILY_PREFERENCE_TTL_MS = 10 * 60_000;
const BUSINESS_DNS_PROBE_TIMEOUT_MS = 3000;
const BUSINESS_DNS_REQUEST_TIMEOUT_MS = 8_000;
const BUSINESS_DNS_REFRESH_THROTTLE_MS = 10_000;
const BUSINESS_DNS_SLOW_THRESHOLD_MS = 120;
const BUSINESS_DNS_DEFAULT_HOSTNAME = 'api.bjch.cc';
const BUSINESS_DNS_BUSINESS_HOST_SUFFIX = '.bjch.cc';

export const BUSINESS_DNS_PROVIDERS: BusinessDnsProvider[] = [
  { id: 'system', name: '系统 DNS', servers: [] },
  { id: 'cloudflare', name: 'Cloudflare', servers: ['1.1.1.1', '1.0.0.1'] },
  { id: 'google', name: 'Google', servers: ['8.8.8.8', '8.8.4.4'] },
  { id: 'ali', name: '阿里 DNS', servers: ['223.5.5.5', '223.6.6.6'] },
  { id: 'tencent', name: '腾讯 DNS', servers: ['119.29.29.29'] }
];

const DEFAULT_BUSINESS_DNS_PREFERENCE: DesktopBusinessDnsPreferenceV1 = {
  mode: 'auto',
  selectedProviderId: null,
  recommendedProviderId: null,
  lastCheckedAt: null,
  lastError: null,
  results: []
};

let state: BusinessDnsRuntimeState = {
  preference: DEFAULT_BUSINESS_DNS_PREFERENCE,
  probeHostnames: [BUSINESS_DNS_DEFAULT_HOSTNAME],
  cache: new Map(),
  failedAddresses: new Map(),
  addressFamilyPreferences: new Map()
};

function normalizeProviderId(value: unknown): DesktopBusinessDnsProviderIdV1 | null {
  return BUSINESS_DNS_PROVIDERS.some((provider) => provider.id === value) ? value as DesktopBusinessDnsProviderIdV1 : null;
}

function normalizeMode(value: unknown): DesktopBusinessDnsModeV1 {
  return value === 'off' || value === 'enabled' || value === 'auto' ? value : 'auto';
}

function providerById(id: DesktopBusinessDnsProviderIdV1 | null | undefined) {
  return BUSINESS_DNS_PROVIDERS.find((provider) => provider.id === id) ?? null;
}

function uniqueHostnames(values: string[]) {
  const hostnames = values
    .map((value) => {
      try {
        return new URL(value).hostname;
      } catch {
        return value;
      }
    })
    .map((value) => value.trim().toLowerCase())
    .filter((value) => value && (value === 'bjch.cc' || value.endsWith(BUSINESS_DNS_BUSINESS_HOST_SUFFIX)));
  return Array.from(new Set(hostnames.length ? hostnames : [BUSINESS_DNS_DEFAULT_HOSTNAME]));
}

function isBusinessDnsEligibleUrl(url: URL) {
  return url.protocol === 'https:' && (url.hostname === 'bjch.cc' || url.hostname.endsWith(BUSINESS_DNS_BUSINESS_HOST_SUFFIX));
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, timeoutMessage: string): Promise<T> {
  let timeout: NodeJS.Timeout | undefined;
  return new Promise<T>((resolve, reject) => {
    timeout = setTimeout(() => reject(new Error(timeoutMessage)), timeoutMs);
    promise.then(
      (value) => resolve(value),
      (error) => reject(error)
    ).finally(() => {
      if (timeout) {
        clearTimeout(timeout);
      }
    });
  });
}

function uniqueAddresses(addresses: string[]) {
  return Array.from(new Set(addresses.map((address) => address.trim()).filter(Boolean)));
}

async function resolveWithProviderAddresses(
  provider: BusinessDnsProvider,
  hostname: string,
  family: BusinessDnsAddressFamily = 4
) {
  if (provider.id === 'system') {
    const result = await lookup(hostname, { family, all: true });
    const addresses = uniqueAddresses(result.map((item) => item.address));
    if (addresses.length === 0) {
      throw new Error('business_dns_empty_result');
    }
    return addresses;
  }

  const resolver = new Resolver();
  resolver.setServers(provider.servers);
  const addresses = uniqueAddresses(family === 6
    ? await resolver.resolve6(hostname)
    : await resolver.resolve4(hostname));
  if (addresses.length === 0) {
    throw new Error('business_dns_empty_result');
  }
  return addresses;
}

async function resolveWithProvider(provider: BusinessDnsProvider, hostname: string, family: BusinessDnsAddressFamily = 4) {
  const addresses = await resolveWithProviderAddresses(provider, hostname, family);
  return addresses[0];
}

async function measureProvider(provider: BusinessDnsProvider, hostnames: string[]): Promise<DesktopBusinessDnsProbeResultV1> {
  const startedAt = Date.now();
  const checkedAt = new Date().toISOString();
  try {
    for (const hostname of hostnames) {
      await withTimeout(
        resolveWithProvider(provider, hostname),
        BUSINESS_DNS_PROBE_TIMEOUT_MS,
        'business_dns_probe_timeout'
      );
    }
    const latencyMs = Date.now() - startedAt;
    const status: DesktopBusinessDnsProbeStatusV1 = latencyMs > BUSINESS_DNS_SLOW_THRESHOLD_MS ? 'slow' : 'ok';
    return {
      providerId: provider.id,
      providerName: provider.name,
      latencyMs,
      status,
      checkedAt,
      selected: false,
      selectable: true
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error ?? '');
    return {
      providerId: provider.id,
      providerName: provider.name,
      latencyMs: null,
      status: message.includes('timeout') ? 'timeout' : 'unavailable',
      checkedAt,
      selected: false,
      selectable: false
    };
  }
}

function selectRecommendedProvider(results: DesktopBusinessDnsProbeResultV1[]) {
  const available = results
    .filter((result) => result.selectable && typeof result.latencyMs === 'number')
    .sort((left, right) => (left.latencyMs ?? Number.MAX_SAFE_INTEGER) - (right.latencyMs ?? Number.MAX_SAFE_INTEGER));
  return available[0]?.providerId ?? null;
}

function decorateProbeResults(
  results: DesktopBusinessDnsProbeResultV1[],
  mode: DesktopBusinessDnsModeV1,
  selectedProviderId: DesktopBusinessDnsProviderIdV1 | null,
  recommendedProviderId: DesktopBusinessDnsProviderIdV1 | null
) {
  const effectiveSelected = mode === 'enabled' ? selectedProviderId : recommendedProviderId;
  return results.map((result) => ({
    ...result,
    status: result.providerId === recommendedProviderId && result.selectable ? 'recommended' as const : result.status,
    selected: result.providerId === effectiveSelected
  }));
}

function normalizePreference(preference?: Partial<DesktopBusinessDnsPreferenceV1> | null): DesktopBusinessDnsPreferenceV1 {
  const mode = normalizeMode(preference?.mode);
  const selectedProviderId = normalizeProviderId(preference?.selectedProviderId) ?? null;
  const recommendedProviderId = normalizeProviderId(preference?.recommendedProviderId) ?? null;
  const results = Array.isArray(preference?.results)
    ? preference.results
        .map((result): DesktopBusinessDnsProbeResultV1 | null => {
          const provider = providerById(result.providerId);
          if (!provider) {
            return null;
          }
          return {
            providerId: provider.id,
            providerName: provider.name,
            latencyMs: typeof result.latencyMs === 'number' ? Math.max(0, Math.round(result.latencyMs)) : null,
            status:
              result.status === 'recommended' ||
              result.status === 'slow' ||
              result.status === 'timeout' ||
              result.status === 'unavailable' ||
              result.status === 'ok'
                ? result.status
                : 'unavailable',
            checkedAt: result.checkedAt || new Date().toISOString(),
            selected: result.selected === true,
            selectable: result.selectable !== false
          } satisfies DesktopBusinessDnsProbeResultV1;
        })
        .filter((result): result is DesktopBusinessDnsProbeResultV1 => Boolean(result))
    : [];
  return {
    mode,
    selectedProviderId,
    recommendedProviderId,
    lastCheckedAt: preference?.lastCheckedAt ?? null,
    lastError: preference?.lastError ?? null,
    results: decorateProbeResults(results, mode, selectedProviderId, recommendedProviderId)
  };
}

export function setBusinessDnsRuntimePreference(preference?: Partial<DesktopBusinessDnsPreferenceV1> | null) {
  state = {
    ...state,
    preference: normalizePreference(preference)
  };
}

export function setBusinessDnsProbeHostnames(hostnames: string[]) {
  state = {
    ...state,
    probeHostnames: uniqueHostnames(hostnames)
  };
}

export function getBusinessDnsRuntimePreference() {
  return state.preference;
}

export function setBusinessDnsAddressFamilyPreference(
  hostname: string,
  family: BusinessDnsAddressFamily,
  options?: { ttlMs?: number; reason?: string }
) {
  const normalizedHostname = hostname.trim().toLowerCase();
  try {
    if (!normalizedHostname || !isBusinessDnsEligibleUrl(new URL(`https://${normalizedHostname}`))) {
      return;
    }
  } catch {
    return;
  }
  state.addressFamilyPreferences.set(normalizedHostname, {
    family,
    expiresAt: Date.now() + Math.max(1_000, options?.ttlMs ?? BUSINESS_DNS_ADDRESS_FAMILY_PREFERENCE_TTL_MS),
    reason: options?.reason
  });
}

export function clearBusinessDnsAddressFamilyPreferences(hostname?: string) {
  if (hostname) {
    state.addressFamilyPreferences.delete(hostname.trim().toLowerCase());
    return;
  }
  state.addressFamilyPreferences.clear();
}

export async function probeBusinessDnsProviders(options?: { force?: boolean; hostnames?: string[] }) {
  const hostnames = uniqueHostnames(options?.hostnames ?? state.probeHostnames);
  const lastCheckedAt = state.preference.lastCheckedAt ? Date.parse(state.preference.lastCheckedAt) : 0;
  if (!options?.force && lastCheckedAt > 0 && Date.now() - lastCheckedAt < BUSINESS_DNS_REFRESH_THROTTLE_MS) {
    return state.preference;
  }

  const rawResults = await Promise.all(BUSINESS_DNS_PROVIDERS.map((provider) => measureProvider(provider, hostnames)));
  const recommendedProviderId = selectRecommendedProvider(rawResults);
  const previousSelected = normalizeProviderId(state.preference.selectedProviderId);
  const selectedStillAvailable = rawResults.some((result) => result.providerId === previousSelected && result.selectable);
  const selectedProviderId =
    state.preference.mode === 'enabled'
      ? (selectedStillAvailable ? previousSelected : recommendedProviderId)
      : previousSelected;
  const lastCheckedAtIso = new Date().toISOString();
  const nextPreference = normalizePreference({
    ...state.preference,
    selectedProviderId,
    recommendedProviderId,
    lastCheckedAt: lastCheckedAtIso,
    lastError: recommendedProviderId ? null : 'business_dns_no_available_provider',
    results: decorateProbeResults(rawResults, state.preference.mode, selectedProviderId, recommendedProviderId)
  });
  state = {
    ...state,
    probeHostnames: hostnames,
    preference: nextPreference
  };
  return nextPreference;
}

function resolveEffectiveProviderId() {
  const preference = state.preference;
  if (preference.mode === 'off') {
    return null;
  }
  if (preference.mode === 'enabled') {
    return normalizeProviderId(preference.selectedProviderId) ?? normalizeProviderId(preference.recommendedProviderId) ?? 'cloudflare';
  }
  return normalizeProviderId(preference.recommendedProviderId);
}

function resolvePreferredAddressFamily(hostname: string): BusinessDnsAddressFamily | null {
  const normalizedHostname = hostname.trim().toLowerCase();
  const preference = state.addressFamilyPreferences.get(normalizedHostname);
  if (!preference) {
    return null;
  }
  if (preference.expiresAt <= Date.now()) {
    state.addressFamilyPreferences.delete(normalizedHostname);
    return null;
  }
  return preference.family;
}

function failedAddressKey(provider: BusinessDnsProvider, hostname: string, family: BusinessDnsAddressFamily, address: string) {
  return `${provider.id}:${family}:${hostname}:${address}`;
}

function isAddressTemporarilyFailed(
  provider: BusinessDnsProvider,
  hostname: string,
  family: BusinessDnsAddressFamily,
  address: string
) {
  const key = failedAddressKey(provider, hostname, family, address);
  const expiresAt = state.failedAddresses.get(key);
  if (!expiresAt) {
    return false;
  }
  if (expiresAt <= Date.now()) {
    state.failedAddresses.delete(key);
    return false;
  }
  return true;
}

function rememberFailedAddress(
  provider: BusinessDnsProvider,
  hostname: string,
  family: BusinessDnsAddressFamily,
  address: string
) {
  state.failedAddresses.set(
    failedAddressKey(provider, hostname, family, address),
    Date.now() + BUSINESS_DNS_FAILED_ADDRESS_TTL_MS
  );
}

function forgetFailedAddress(
  provider: BusinessDnsProvider,
  hostname: string,
  family: BusinessDnsAddressFamily,
  address: string
) {
  state.failedAddresses.delete(failedAddressKey(provider, hostname, family, address));
}

async function resolveCachedAddresses(provider: BusinessDnsProvider, hostname: string, family: BusinessDnsAddressFamily = 4) {
  const key = `${provider.id}:${family}:${hostname}`;
  const cached = state.cache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    const available = cached.addresses.filter((address) => !isAddressTemporarilyFailed(provider, hostname, family, address));
    return available.length > 0 ? available : cached.addresses;
  }
  const addresses = await withTimeout(
    resolveWithProviderAddresses(provider, hostname, family),
    BUSINESS_DNS_PROBE_TIMEOUT_MS,
    'business_dns_resolve_timeout'
  );
  state.cache.set(key, {
    addresses,
    expiresAt: Date.now() + BUSINESS_DNS_CACHE_TTL_MS
  });
  const available = addresses.filter((address) => !isAddressTemporarilyFailed(provider, hostname, family, address));
  return available.length > 0 ? available : addresses;
}

function headersToObject(headers?: HeadersInit) {
  if (!headers) {
    return {};
  }
  if (headers instanceof Headers) {
    return Object.fromEntries(headers.entries());
  }
  if (Array.isArray(headers)) {
    return Object.fromEntries(headers);
  }
  return { ...headers };
}

function isReusableBody(body: BodyInit | null | undefined) {
  return (
    body === undefined ||
    body === null ||
    typeof body === 'string' ||
    body instanceof URLSearchParams ||
    body instanceof ArrayBuffer ||
    ArrayBuffer.isView(body)
  );
}

function bodyToRequestPayload(body: BodyInit | null | undefined): string | Buffer | undefined {
  if (body === undefined || body === null) {
    return undefined;
  }
  if (typeof body === 'string') {
    return body;
  }
  if (body instanceof URLSearchParams) {
    return body.toString();
  }
  if (body instanceof ArrayBuffer) {
    return Buffer.from(body);
  }
  if (ArrayBuffer.isView(body)) {
    return Buffer.from(body.buffer, body.byteOffset, body.byteLength);
  }
  return undefined;
}

function isAbortLikeError(error: Error) {
  const message = `${error.name ?? ''}:${error.message ?? ''}`.toLowerCase();
  return message.includes('abort') || message.includes('aborted');
}

function createBusinessRequestAbortedError(init: RequestInit, cause?: unknown) {
  if (cause instanceof Error && isAbortLikeError(cause)) {
    return cause;
  }
  const reason = init.signal?.reason;
  if (reason instanceof Error) {
    return reason;
  }
  if (typeof reason === 'string' && reason.trim()) {
    return new Error(reason.trim());
  }
  return new Error('business_request_aborted');
}

function throwIfBusinessRequestAborted(init: RequestInit, cause?: unknown) {
  if (init.signal?.aborted) {
    throw createBusinessRequestAbortedError(init, cause);
  }
}

function responseHeadersToRecord(headers: Record<string, string | string[] | undefined>) {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(headers)) {
    if (typeof value === 'string') {
      result[key] = value;
    } else if (Array.isArray(value)) {
      result[key] = value.join(', ');
    }
  }
  return result;
}

function businessDnsHttpsFetchAddress(
  url: URL,
  init: RequestInit,
  address: string
): Promise<Response> {
  const body = bodyToRequestPayload(init.body);
  const headers = headersToObject(init.headers);
  const method = init.method ?? 'GET';

  return new Promise<Response>((resolve, reject) => {
    const request = https.request(
      {
        protocol: 'https:',
        hostname: address,
        port: url.port ? Number(url.port) : 443,
        path: `${url.pathname}${url.search}`,
        method,
        headers: {
          ...headers,
          Host: url.host
        },
        servername: url.hostname,
        rejectUnauthorized: true
      },
      (response) => {
        const chunks: Buffer[] = [];
        response.on('data', (chunk) => {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        });
        response.on('end', () => {
          resolve(new Response(Buffer.concat(chunks), {
            status: response.statusCode ?? 599,
            statusText: response.statusMessage,
            headers: responseHeadersToRecord(response.headers)
          }));
        });
      }
    );

    const abort = () => {
      request.destroy(new Error('business_dns_request_aborted'));
    };
    request.setTimeout(BUSINESS_DNS_REQUEST_TIMEOUT_MS, () => {
      request.destroy(new Error('business_dns_request_timeout'));
    });
    init.signal?.addEventListener('abort', abort, { once: true });
    request.on('error', (error) => {
      init.signal?.removeEventListener('abort', abort);
      reject(error);
    });
    request.on('close', () => {
      init.signal?.removeEventListener('abort', abort);
    });
    if (body !== undefined) {
      request.write(body);
    }
    request.end();
  });
}

async function businessDnsHttpsFetch(
  url: URL,
  init: RequestInit,
  provider: BusinessDnsProvider,
  family: BusinessDnsAddressFamily = 4
): Promise<Response> {
  const addresses = await resolveCachedAddresses(provider, url.hostname, family);
  let lastError: unknown;

  for (const address of addresses) {
    throwIfBusinessRequestAborted(init);

    try {
      const response = await businessDnsHttpsFetchAddress(url, init, address);
      forgetFailedAddress(provider, url.hostname, family, address);
      return response;
    } catch (error) {
      throwIfBusinessRequestAborted(init, error);
      lastError = error;
      rememberFailedAddress(provider, url.hostname, family, address);
    }
  }

  const details = addresses.join(',');
  const message = lastError instanceof Error ? lastError.message : 'business_dns_request_failed';
  throw new Error(`business_dns_all_addresses_failed:${provider.id}:ipv${family}:${details}:${message}`);
}

function uniqueProviders(providers: Array<BusinessDnsProvider | null | undefined>) {
  const seen = new Set<string>();
  return providers.filter((provider): provider is BusinessDnsProvider => {
    if (!provider || seen.has(provider.id)) {
      return false;
    }
    seen.add(provider.id);
    return true;
  });
}

async function tryBusinessDnsHttpsFallbacks(
  url: URL,
  init: RequestInit,
  providers: Array<BusinessDnsProvider | null | undefined>
) {
  let lastError: unknown;
  for (const provider of uniqueProviders(providers)) {
    try {
      return await businessDnsHttpsFetch(url, init, provider, 4);
    } catch (error) {
      throwIfBusinessRequestAborted(init, error);
      lastError = error;
    }
  }
  if (lastError) {
    throw lastError;
  }
  throw new Error('business_dns_no_fallback_provider');
}

export async function businessDnsFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
  options?: BusinessDnsFetchOptions
): Promise<Response> {
  const url = new URL(input instanceof Request ? input.url : input.toString());
  const requestInit = init ?? {};
  const baseFetch = options?.baseFetch ?? fetch;
  if (
    state.preference.mode === 'off' ||
    !isBusinessDnsEligibleUrl(url) ||
    !isReusableBody(requestInit.body)
  ) {
    return baseFetch(input, init);
  }

  if (options?.baseFetch) {
    try {
      return await baseFetch(input, init);
    } catch (error) {
      throwIfBusinessRequestAborted(requestInit, error);
      // Desktop injects Electron session fetch here. It mirrors Chromium/browser networking
      // and must be tried before direct-IP Node HTTPS fallbacks.
    }
  }

  const providerId = resolveEffectiveProviderId();
  const provider = providerById(providerId);
  const preferredAddressFamily = resolvePreferredAddressFamily(url.hostname);
  if (preferredAddressFamily) {
    const preferredProvider = provider ?? providerById('system');
    if (preferredProvider) {
      try {
        return await businessDnsHttpsFetch(url, requestInit, preferredProvider, preferredAddressFamily);
      } catch (error) {
        throwIfBusinessRequestAborted(requestInit, error);
        // Continue with the normal DNS strategy below if the cached address-family preference is stale.
      }
    }
  }
  if (!provider || provider.id === 'system') {
    try {
      return await baseFetch(input, init);
    } catch (error) {
      throwIfBusinessRequestAborted(requestInit, error);
      const fallbackProviders: Array<BusinessDnsProvider | null | undefined> = [providerById('system')];
      if (state.preference.mode === 'auto') {
        const refreshed = await probeBusinessDnsProviders({ force: true });
        throwIfBusinessRequestAborted(requestInit, error);
        const recommended = providerById(refreshed.recommendedProviderId);
        fallbackProviders.push(recommended);
      }
      fallbackProviders.push(providerById('cloudflare'), providerById('ali'), providerById('tencent'), providerById('google'));
      try {
        return await tryBusinessDnsHttpsFallbacks(url, requestInit, fallbackProviders);
      } catch (fallbackError) {
        throwIfBusinessRequestAborted(requestInit, fallbackError);
        const originalMessage = error instanceof Error ? error.message : 'fetch_failed';
        const fallbackMessage = fallbackError instanceof Error ? fallbackError.message : 'business_dns_fallback_failed';
        throw new Error(`business_dns_fallback_failed:${originalMessage}:${fallbackMessage}`);
      }
    }
  }

  try {
    return await businessDnsHttpsFetch(url, requestInit, provider);
  } catch (error) {
    throwIfBusinessRequestAborted(requestInit, error);
    if (state.preference.mode === 'auto') {
      const refreshed = await probeBusinessDnsProviders({ force: true });
      throwIfBusinessRequestAborted(requestInit, error);
      const recommended = providerById(refreshed.recommendedProviderId);
      if (recommended && recommended.id !== provider.id && recommended.id !== 'system') {
        try {
          return await businessDnsHttpsFetch(url, requestInit, recommended);
        } catch (recommendedError) {
          throwIfBusinessRequestAborted(requestInit, recommendedError);
          // fall through to system fetch below
        }
      }
    }
    if (state.preference.mode === 'enabled') {
      const recommended = providerById(state.preference.recommendedProviderId);
      if (recommended && recommended.id !== provider.id && recommended.id !== 'system') {
        try {
          return await businessDnsHttpsFetch(url, requestInit, recommended);
        } catch (recommendedError) {
          throwIfBusinessRequestAborted(requestInit, recommendedError);
          // fall through to system fetch below
        }
      }
    }
    try {
      return await tryBusinessDnsHttpsFallbacks(url, requestInit, [
        providerById('system'),
        providerById('cloudflare'),
        providerById('ali'),
        providerById('tencent'),
        providerById('google')
      ]);
    } catch (fallbackError) {
      throwIfBusinessRequestAborted(requestInit, fallbackError);
      throwIfBusinessRequestAborted(requestInit, error);
      return baseFetch(input, init);
    }
  }
}
