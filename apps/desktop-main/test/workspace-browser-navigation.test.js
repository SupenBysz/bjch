const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

test('workspace browser opens external chat links in popup instead of current social container', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');

  assert.match(source, /function openWorkspaceExternalLinkPopup\(/);
  assert.match(source, /function handleWorkspaceExternalNavigation\(/);
  assert.match(source, /function isSuppressedWorkspaceExternalNavigation\(/);
  assert.match(source, /function recoverSuppressedWhatsAppLoginRedirect\(/);
  assert.match(source, /wa_web_access_token/);
  assert.match(source, /whatsapp stale access cookie cleared after login redirect/);
  assert.match(source, /WHATSAPP_LOGIN_REDIRECT_RECOVERY_COOLDOWN_MS/);
  assert.match(source, /function configureManagedBrowserUserAgentFallback\(/);
  assert.match(source, /app\.userAgentFallback = userAgent/);
  assert.match(source, /function applyManagedBrowserUserAgentToWebContents\(/);
  assert.match(source, /targetWebContents\.session\.setUserAgent\(userAgent\)/);
  assert.match(source, /function ensureWorkspaceManagedBrowserRequestHeaderHook\(/);
  assert.match(source, /urls: \['https:\/\/web\.whatsapp\.com\/\*'\]/);
  assert.match(source, /details\.resourceType !== 'mainFrame'/);
  assert.match(source, /mergeWorkspaceWhatsAppMainFrameRequestHeaders/);
  assert.match(source, /headers\['Sec-Fetch-Mode'\] = 'navigate'/);
  assert.match(source, /headers\['sec-ch-ua'\] = clientHints\['sec-ch-ua'\]/);
  assert.match(source, /binding\.platform !== 'whatsapp'/);
  assert.match(source, /host === 'facebook\.com'/);
  assert.match(source, /parsed\.pathname === '\/login\.php'/);
  assert.match(source, /\^https:\\\/\\\/web\\\.whatsapp\\\.com/);
  assert.match(source, /suppressed workspace external navigation/);
  assert.match(source, /view\.webContents\.setWindowOpenHandler\(\(\{ url \}\) => \{/);
  assert.match(source, /handleWorkspaceExternalNavigation\(url, binding, 'window-open'\)/);
  assert.match(source, /view\.webContents\.on\('will-navigate', \(event, url\) => \{/);
  assert.match(source, /event\.preventDefault\(\);\n    handleWorkspaceExternalNavigation\(url, binding, 'will-navigate'\);/);
  assert.match(source, /view\.webContents\.on\('will-redirect', \(event, url, _isInPlace, isMainFrame\) => \{/);
  assert.match(source, /handleWorkspaceExternalNavigation\(url, binding, 'will-redirect'\);/);
  assert.doesNotMatch(source, /setWindowOpenHandler\(\(\{ url \}\) => \{\n    void view\.webContents\.loadURL\(url\);\n    return \{ action: 'deny' \};\n  \}\);/);
});

test('workspace browser applies social preferred color scheme without global native theme', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');

  assert.match(source, /interface WorkspaceRuntimePreferredColorSchemeState/);
  assert.match(source, /workspaceRuntimePreferredColorSchemeStates = new Map/);
  assert.match(source, /async function applyWorkspaceRuntimePreferredColorSchemeToHandle/);
  assert.match(source, /await applyWorkspaceRuntimePreferredColorSchemeToHandle\(handle, targetTheme\);/);
  assert.match(source, /platform !== 'whatsapp' && platform !== 'telegram'/);
  assert.match(source, /skippedReason: 'unsupported_social_platform'/);
  assert.match(source, /debuggerApi\.attach\('1\.3'\)/);
  assert.match(source, /debuggerApi\.sendCommand\('Emulation\.setEmulatedMedia'/);
  assert.match(source, /name: 'prefers-color-scheme'/);
  assert.match(source, /value: theme/);
  assert.match(source, /function buildWhatsAppRuntimeInternalThemeSyncScript\(theme: DesktopWindowTheme, reason: string\)/);
  assert.match(source, /localStorage\.setItem\('theme', expectedStoredTheme\)/);
  assert.match(source, /document\.body\.classList\.toggle\('dark', isDark\)/);
  assert.match(source, /window\.dispatchEvent\(new StorageEvent\('storage'/);
  assert.match(source, /await applyWhatsAppRuntimeInternalThemeSyncToHandle\(handle, targetTheme, 'theme_apply'\)/);
  assert.match(source, /clearWorkspaceRuntimePreferredColorSchemeState\(handle\);/);
  assert.match(source, /debuggerApi\.detach\(\);/);
  assert.doesNotMatch(source, /nativeTheme\.themeSource/);
});

test('workspace browser preserves existing KT4 runtime theme bridge', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');

  assert.match(source, /function buildWorkspaceRuntimeThemeScript\(theme: DesktopWindowTheme\)/);
  assert.match(source, /window\.__kt4DesktopTheme = theme;/);
  assert.match(source, /window\.__kt4WorkspaceTheme = theme;/);
  assert.match(source, /data-kt4-desktop-theme/);
  assert.match(source, /kt4-desktop-theme-change/);
  assert.match(source, /kt4-desktop:set-workspace-runtime-theme/);
});

test('workspace social BrowserView sessions disable native web notifications without clearing login data', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const permissionSectionStart = source.indexOf('function configureWorkspaceSocialNotificationPermissions');
  assert.notEqual(permissionSectionStart, -1);
  const permissionSectionEnd = source.indexOf('interface PilotHostBinding', permissionSectionStart);
  assert.notEqual(permissionSectionEnd, -1);
  const permissionSection = source.slice(permissionSectionStart, permissionSectionEnd);
  const createSectionStart = source.indexOf('async function createWorkspaceBrowserViewHandle');
  assert.notEqual(createSectionStart, -1);
  const createSectionEnd = source.indexOf('async function ensureWorkspaceBrowserView', createSectionStart);
  assert.notEqual(createSectionEnd, -1);
  const createSection = source.slice(createSectionStart, createSectionEnd);
  const reuseSectionStart = source.indexOf('function applyWorkspaceBrowserBindingToHandle');
  assert.notEqual(reuseSectionStart, -1);
  const reuseSectionEnd = source.indexOf('function buildDeviceRuntimeSummary', reuseSectionStart);
  assert.notEqual(reuseSectionEnd, -1);
  const reuseSection = source.slice(reuseSectionStart, reuseSectionEnd);

  assert.match(source, /workspaceSocialNotificationPermissionSessions = new WeakSet<Session>\(\)/);
  assert.match(permissionSection, /partitionSession\.setPermissionCheckHandler/);
  assert.match(permissionSection, /partitionSession\.setPermissionRequestHandler/);
  assert.match(permissionSection, /permission === 'notifications'/);
  assert.match(permissionSection, /return false;/);
  assert.match(permissionSection, /callback\(false\);/);
  assert.match(permissionSection, /return true;/);
  assert.match(permissionSection, /callback\(true\);/);
  assert.doesNotMatch(permissionSection, /clearStorageData|clearCache|clearHostResolverCache|clearCodeCaches/);
  assert.match(createSection, /configureWorkspaceSocialNotificationPermissions\(session\.fromPartition\(binding\.partitionKey\), binding\);/);
  assert.match(reuseSection, /configureWorkspaceSocialNotificationPermissions\(handle\.view\.webContents\.session, binding\);/);
});
