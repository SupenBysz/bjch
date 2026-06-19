const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const repoRoot = path.resolve(__dirname, '../../..');
const sourcePath = path.join(repoRoot, 'packages/communication/src/business-dns.ts');
const clientSourcePath = path.join(repoRoot, 'packages/communication/src/client.ts');
const kt4ClientSourcePath = path.join(repoRoot, 'packages/communication/src/kt4-client.ts');
const authClientSourcePath = path.join(repoRoot, 'packages/communication/src/auth-client.ts');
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
