const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const repoRoot = path.resolve(__dirname, '../../..');
const sourcePath = path.join(repoRoot, 'packages/communication/src/business-dns.ts');
const clientSourcePath = path.join(repoRoot, 'packages/communication/src/client.ts');
const kt4ClientSourcePath = path.join(repoRoot, 'packages/communication/src/kt4-client.ts');
const authClientSourcePath = path.join(repoRoot, 'packages/communication/src/auth-client.ts');
const registryClientSourcePath = path.join(repoRoot, 'packages/communication/src/registry-client.ts');
const entitlementClientSourcePath = path.join(repoRoot, 'packages/communication/src/entitlement-client.ts');
const consumptionModeClientSourcePath = path.join(repoRoot, 'packages/communication/src/consumption-mode-client.ts');
const deviceRuntimeClientSourcePath = path.join(repoRoot, 'packages/communication/src/device-runtime-client.ts');
const pluginControlClientSourcePath = path.join(repoRoot, 'packages/communication/src/plugin-control-client.ts');
const assetClientSourcePath = path.join(repoRoot, 'packages/communication/src/asset-client.ts');
const authRuntimeSourcePath = path.join(repoRoot, 'apps/desktop-main/src/auth-runtime.ts');
const desktopMainSourcePath = path.join(repoRoot, 'apps/desktop-main/src/index.ts');
const desktopPreloadSourcePath = path.join(repoRoot, 'apps/desktop-preload/src/index.ts');
const proxySettingsWindowSourcePath = path.join(repoRoot, 'apps/desktop-renderer/src/ProxySettingsWindowApp.tsx');

function readSource(filePath = sourcePath) {
  return fs.readFileSync(filePath, 'utf8');
}

function sourceSection(source, startMarker, endMarker) {
  const startIndex = source.indexOf(startMarker);
  assert.notEqual(startIndex, -1, `missing start marker: ${startMarker}`);
  const endIndex = source.indexOf(endMarker, startIndex + startMarker.length);
  assert.notEqual(endIndex, -1, `missing end marker: ${endMarker}`);
  return source.slice(startIndex, endIndex);
}

test('business DNS fetch retries across resolved business-domain addresses', () => {
  const source = readSource();

  assert.match(
    source,
    /lookup\(hostname,\s*\{\s*family,\s*all:\s*true\s*\}\)/,
    'system DNS fallback must collect every resolved address, not only the first one'
  );
  assert.match(
    source,
    /interface\s+BusinessDnsResolvedAddress\s*\{[\s\S]*addresses:\s*string\[\]/,
    'business DNS cache should store an address list'
  );
  assert.match(
    source,
    /for\s*\(\s*const\s+address\s+of\s+addresses\s*\)/,
    'business DNS HTTPS fetch should try each resolved address'
  );
  assert.match(
    source,
    /BUSINESS_DNS_FAILED_ADDRESS_TTL_MS\s*=\s*2\s*\*\s*60_000/,
    'failed business addresses should be avoided briefly instead of retried immediately'
  );
  assert.match(
    source,
    /business_dns_all_addresses_failed:\$\{provider\.id\}:ipv\$\{family\}/,
    'network logs should expose all-address failure diagnostics for login troubleshooting'
  );
  assert.match(
    source,
    /tryBusinessDnsHttpsFallbacks\([\s\S]*providerById\('system'\)[\s\S]*providerById\('cloudflare'\)[\s\S]*providerById\('ali'\)[\s\S]*providerById\('tencent'\)[\s\S]*providerById\('google'\)/,
    'fetch failures should fall back through system and public business DNS providers'
  );
});

test('desktop auth login uses Electron network stack before business DNS fallbacks', () => {
  const businessDnsSource = readSource();
  const clientSource = readSource(clientSourcePath);
  const kt4ClientSource = readSource(kt4ClientSourcePath);
  const authClientSource = readSource(authClientSourcePath);
  const authRuntimeSource = readSource(authRuntimeSourcePath);
  const desktopMainSource = readSource(desktopMainSourcePath);

  assert.match(
    businessDnsSource,
    /businessDnsFetch\([\s\S]*options\?:\s*BusinessDnsFetchOptions/,
    'businessDnsFetch should accept a base fetch so desktop can use Electron session fetch first'
  );
  assert.match(
    businessDnsSource,
    /const\s+baseFetch\s*=\s*options\?\.baseFetch\s*\?\?\s*fetch/,
    'business DNS should keep global fetch only as the default base fetch'
  );
  assert.match(
    businessDnsSource,
    /if\s*\(\s*options\?\.baseFetch\s*\)\s*\{[\s\S]*return await baseFetch\(input,\s*init\);[\s\S]*Desktop injects Electron session fetch[\s\S]*\}/,
    'desktop-injected Electron session fetch must run before direct-IP Node HTTPS fallbacks'
  );
  assert.match(
    clientSource,
    /fetchImpl\?:\s*BusinessDnsBaseFetch/,
    'legacy communication gateway should allow a desktop fetch implementation'
  );
  assert.match(
    kt4ClientSource,
    /fetchImpl\?:\s*BusinessDnsBaseFetch/,
    'KT4 gateway should allow a desktop fetch implementation'
  );
  assert.match(
    authClientSource,
    /fetchImpl:\s*options\.fetchImpl/,
    'auth client must forward the injected fetch implementation into both gateways'
  );
  assert.match(
    authRuntimeSource,
    /fetchImpl:\s*options\.fetchImpl/,
    'auth runtime must pass the injected fetch implementation to its internal auth client'
  );
  assert.match(
    desktopMainSource,
    /const\s+desktopBusinessFetch[\s\S]*session\.defaultSession\.fetch/,
    'desktop main should define an Electron session based business API fetch'
  );
  assert.match(
    desktopMainSource,
    /createAuthRuntime\(\{[\s\S]*fetchImpl:\s*desktopBusinessFetch/,
    'desktop login runtime must use the Electron-backed business fetch'
  );
});

test('desktop post-login business clients share the Electron business network stack', () => {
  const desktopMainSource = readSource(desktopMainSourcePath);
  const registryClientSource = readSource(registryClientSourcePath);
  const entitlementClientSource = readSource(entitlementClientSourcePath);
  const consumptionModeClientSource = readSource(consumptionModeClientSourcePath);
  const deviceRuntimeClientSource = readSource(deviceRuntimeClientSourcePath);
  const pluginControlClientSource = readSource(pluginControlClientSourcePath);
  const assetClientSource = readSource(assetClientSourcePath);

  assert.match(
    desktopMainSource,
    /function\s+desktopBusinessRequest\([\s\S]*markNetworkLogSkipHostFetch\([\s\S]*baseFetch:\s*desktopBusinessFetch/,
    'ad hoc business requests should share the Electron-backed business fetch helper and skip misleading host-fetch hook logs'
  );
  assert.match(
    desktopMainSource,
    /measureBusinessDnsFetchLatency[\s\S]*desktopBusinessRequest\(targetUrl/,
    'business latency probe should use the shared desktop business request path'
  );
  assert.match(
    desktopMainSource,
    /measureNetworkHttpProbe[\s\S]*desktopBusinessRequest\(target\.url/,
    'network HTTP probe should use the shared desktop business request path instead of raw Node fetch'
  );

  for (const clientName of [
    'createRegistryClient',
    'createEntitlementClient',
    'createConsumptionModeClient',
    'createTranslationUsageClient',
    'createPluginControlClient',
    'createAssetClient',
    'createContactProfileClient',
    'createQuickPhraseClient',
    'createAnnouncementClient',
    'createSupportClient',
    'createDuplicateFanClient',
    'createDeviceRuntimeClient'
  ]) {
    assert.match(
      desktopMainSource,
      new RegExp(`${clientName}\\(\\{[\\s\\S]*fetchImpl:\\s*desktopBusinessFetch`),
      `${clientName} must use the Electron-backed business fetch`
    );
  }

  assert.match(
    desktopMainSource,
    /createPrivateServiceClient\(\{[\s\S]*fetchImpl:\s*desktopBusinessFetch/,
    'runtime private service clients should use the Electron-backed business fetch'
  );
  assert.match(
    registryClientSource,
    /businessDnsFetch\([\s\S]*\{\s*baseFetch:\s*options\.fetchImpl\s*\}/,
    'plugin artifact fetches should honor the injected desktop fetch'
  );
  assert.match(
    entitlementClientSource,
    /fetchImpl\?:\s*BusinessDnsBaseFetch/,
    'entitlement client options should expose injected desktop fetch'
  );
  assert.match(
    entitlementClientSource,
    /fetchImpl:\s*options\.fetchImpl/,
    'entitlement gateways should forward injected desktop fetch'
  );
  assert.match(
    consumptionModeClientSource,
    /fetchImpl\?:\s*BusinessDnsBaseFetch/,
    'consumption mode client options should expose injected desktop fetch'
  );
  assert.match(
    consumptionModeClientSource,
    /fetchImpl:\s*options\.fetchImpl/,
    'consumption mode gateway should forward injected desktop fetch'
  );
  assert.match(
    deviceRuntimeClientSource,
    /fetchImpl\?:\s*BusinessDnsBaseFetch/,
    'device runtime client options should expose injected desktop fetch'
  );
  assert.match(
    deviceRuntimeClientSource,
    /businessDnsFetch\([\s\S]*\{\s*baseFetch:\s*args\.fetchImpl\s*\}/,
    'device runtime requests should honor the injected desktop fetch'
  );
  assert.match(
    pluginControlClientSource,
    /businessDnsFetch\([\s\S]*markNetworkLogSkipHostFetch\([\s\S]*\{\s*baseFetch:\s*options\.fetchImpl\s*\}/,
    'plugin debug override assets should honor the injected desktop fetch'
  );
  assert.match(
    assetClientSource,
    /createKt4Gateway\(\{[\s\S]*fetchImpl:\s*options\.fetchImpl/,
    'asset service gateway should honor the injected desktop fetch'
  );
  assert.match(
    assetClientSource,
    /uploadObjectViaProxy\([\s\S]*fetchImpl\?:\s*BusinessDnsBaseFetch[\s\S]*businessDnsFetch\([\s\S]*\{\s*baseFetch:\s*fetchImpl\s*\}/,
    'proxied asset uploads should honor the injected desktop fetch'
  );
  assert.match(
    assetClientSource,
    /uploadObjectViaDirect\([\s\S]*fetchImpl\?:\s*BusinessDnsBaseFetch[\s\S]*businessDnsFetch\([\s\S]*\{\s*baseFetch:\s*fetchImpl\s*\}/,
    'direct asset uploads should honor the injected desktop fetch'
  );
  for (const rawFetchPattern of [
    /await fetch\(`\$\{authSnapshot\.authBaseUrl/,
    /await fetch\(`\$\{orgBaseUrl/,
    /await fetch\(`\$\{gatewayBaseUrl/,
    /await fetch\(url,\s*\{/,
    /await fetch\(`\$\{baseUrl(?:\.replace\([^)]*\))?\}\/api\/v1\/privacy\/events\/mirror`/
  ]) {
    assert.doesNotMatch(
      desktopMainSource,
      rawFetchPattern,
      'main-process business service requests must not use raw Node fetch'
    );
  }
});

test('asset uploads use fetch-safe headers for Electron session fetch', () => {
  const clientSource = readSource(clientSourcePath);
  const assetClientSource = readSource(assetClientSourcePath);
  const proxyUploadSection = sourceSection(
    assetClientSource,
    'async function uploadObjectViaProxy',
    'async function uploadObjectViaDirect'
  );
  const directUploadSection = sourceSection(
    assetClientSource,
    'async function uploadObjectViaDirect',
    'export function createAssetClient'
  );

  assert.match(
    clientSource,
    /FETCH_FORBIDDEN_HEADER_NAMES[\s\S]*'content-length'[\s\S]*'host'[\s\S]*'transfer-encoding'/,
    'communication clients should expose a shared forbidden-header filter for browser/Electron fetch'
  );
  assert.match(
    clientSource,
    /function\s+filterFetchForbiddenHeaders[\s\S]*isFetchForbiddenHeaderName/,
    'forbidden fetch headers should be removed before Electron session fetch'
  );
  assert.match(
    assetClientSource,
    /filterFetchForbiddenHeaders,\s*\n\s*sanitizeHttpHeaders/,
    'asset uploads should import the fetch-safe header filter'
  );
  assert.match(
    proxyUploadSection,
    /const\s+headers\s*=\s*buildFetchSafeHeaders\(/,
    'proxied asset upload headers should be filtered before fetch'
  );
  assert.doesNotMatch(
    proxyUploadSection,
    /['"]Content-Length['"]\s*:/,
    'proxied asset uploads must not set Content-Length manually'
  );
  assert.match(
    proxyUploadSection,
    /['"]X-KT4-Content-Length['"]:\s*String\(payload\.contentLength\)/,
    'proxied asset uploads can keep the size as an application header'
  );
  assert.match(
    proxyUploadSection,
    /const\s+body\s*=\s*normalizeUploadBody\(payload\.content\)/,
    'proxied asset uploads should normalize Node Buffer bodies before Electron fetch'
  );
  assert.match(
    directUploadSection,
    /const\s+uploadHeaders\s*=\s*buildFetchSafeHeaders\(payload\.uploadHeaders\s*\?\?\s*\{\}\)/,
    'direct upload headers from the server should be filtered before fetch'
  );
  assert.match(
    directUploadSection,
    /hasHttpHeader\(uploadHeaders,\s*'content-type'\)/,
    'direct upload should preserve server-provided signed Content-Type headers'
  );
  assert.match(
    directUploadSection,
    /const\s+body\s*=\s*normalizeUploadBody\(payload\.content\)/,
    'direct asset uploads should normalize Node Buffer bodies before Electron fetch'
  );
});

test('business DNS does not enter fallback after request abort', () => {
  const businessDnsSource = readSource();
  const baseFetchFirstSection = sourceSection(
    businessDnsSource,
    'if (options?.baseFetch)',
    'const providerId = resolveEffectiveProviderId();'
  );
  const fallbackSection = sourceSection(
    businessDnsSource,
    'async function tryBusinessDnsHttpsFallbacks',
    'export async function businessDnsFetch'
  );
  const gatewaySystemSection = sourceSection(
    businessDnsSource,
    "if (!provider || provider.id === 'system')",
    'try {\n    return await businessDnsHttpsFetch(url, requestInit, provider);'
  );

  assert.match(
    businessDnsSource,
    /function\s+throwIfBusinessRequestAborted\(init:\s*RequestInit,\s*cause\?:\s*unknown\)/,
    'business DNS should have one explicit abort gate'
  );
  assert.match(
    businessDnsSource,
    /function\s+isAbortLikeError\(error:\s*Error\)/,
    'business DNS should preserve real AbortError messages while avoiding stale non-abort causes'
  );
  assert.match(
    baseFetchFirstSection,
    /catch\s*\(error\)\s*\{[\s\S]*throwIfBusinessRequestAborted\(requestInit,\s*error\)/,
    'desktop Electron fetch aborts must stop before DNS fallback'
  );
  assert.match(
    fallbackSection,
    /catch\s*\(error\)\s*\{[\s\S]*throwIfBusinessRequestAborted\(init,\s*error\)/,
    'DNS fallback provider loop must stop when the request is aborted'
  );
  assert.match(
    gatewaySystemSection,
    /catch\s*\(error\)\s*\{[\s\S]*throwIfBusinessRequestAborted\(requestInit,\s*error\)[\s\S]*tryBusinessDnsHttpsFallbacks/,
    'system/base fetch failures should not run fallback after AbortController timeout'
  );
});

test('startup client language request has a practical timeout window', () => {
  const authClientSource = readSource(authClientSourcePath);
  const clientLanguagesSection = sourceSection(
    authClientSource,
    'async getClientLanguages(correlationId)',
    'async getClientLanguageMessagesManifest(locale, correlationId)'
  );

  assert.match(
    clientLanguagesSection,
    /timeoutMs:\s*10_000/,
    'startup language configuration should not fail on normal 3s network jitter'
  );
  assert.doesNotMatch(
    clientLanguagesSection,
    /timeoutMs:\s*3000/,
    'startup language configuration should not keep the previous aggressive 3s timeout'
  );
});

test('login proxy settings are pre-auth and drive login diagnostics', () => {
  const desktopMainSource = readSource(desktopMainSourcePath);
  const desktopPreloadSource = readSource(desktopPreloadSourcePath);
  const proxySettingsWindowSource = readSource(proxySettingsWindowSourcePath);
  const loginProxyIpcSection = sourceSection(
    desktopMainSource,
    "ipcMain.handle('kt4-desktop:get-login-proxy-config'",
    "ipcMain.handle('kt4-desktop:get-runtime-performance-snapshot'"
  );

  assert.doesNotMatch(
    loginProxyIpcSection,
    /auth_required/,
    'login proxy config must be available before the user logs in'
  );
  assert.match(
    desktopMainSource,
    /async function applyLoginProxyConfigToDefaultSession/,
    'desktop main should apply login proxy settings to the default Electron session'
  );
  assert.match(
    desktopMainSource,
    /async function measureLoginProxyBusinessEndpointLatency/,
    'business latency should have a proxy-backed probe path'
  );
  assert.match(
    desktopMainSource,
    /const loginProxyConfig = await applyLoginProxyConfigToDefaultSession\('login_diagnostics'\)/,
    'login diagnostics must read and apply the login proxy before measuring business latency'
  );
  assert.match(
    desktopMainSource,
    /await applyLoginProxyConfigToDefaultSession\('auth_login'\)/,
    'auth login must use the same login proxy path as diagnostics'
  );
  assert.match(
    desktopPreloadSource,
    /getLoginProxyConfig\(\)[\s\S]*invokeDesktopChannel\('get-login-proxy-config'\)/,
    'preload should expose login proxy reads'
  );
  assert.match(
    desktopPreloadSource,
    /setLoginProxyConfig\(args\)[\s\S]*invokeDesktopChannel\('set-login-proxy-config', args\)/,
    'preload should expose login proxy writes'
  );
  assert.match(
    proxySettingsWindowSource,
    /showSocialProxies=\{panel === "proxy"\}/,
    'login proxy window must not render social proxy management'
  );
  assert.match(
    proxySettingsWindowSource,
    /bridge\.setLoginProxyConfig/,
    'login proxy saves should go through the main-process bridge'
  );
});
