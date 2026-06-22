'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const repoRoot = path.resolve(__dirname, '../../..');

function readSource(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');
}

function sourceSection(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, `${startMarker} should exist`);
  const end = source.indexOf(endMarker, start + startMarker.length);
  assert.notEqual(end, -1, `${endMarker} should exist after ${startMarker}`);
  return source.slice(start, end);
}

test('platform auto restore prompt uses selectable platform tree and in-window restore states', () => {
  const promptSource = readSource('apps/desktop-renderer/src/PlatformAutoRestorePromptWindowApp.tsx');

  assert.match(promptSource, /type PlatformAutoRestoreAccountStatus =/);
  assert.match(promptSource, /keepAliveRecommendationCount\?: number \| null/);
  assert.match(promptSource, /performanceAssessmentAvailable\?: boolean/);
  assert.match(promptSource, /avatarUrl\?: string \| null/);
  assert.match(promptSource, /avatarLetters\?: string \| null/);
  assert.match(promptSource, /avatarColor\?: string \| null/);
  assert.match(promptSource, /PLATFORM_AUTO_RESTORE_ICON_ASSETS/);
  assert.match(promptSource, /whatsapp: whatsappIcon/);
  assert.match(promptSource, /telegram: telegramIcon/);
  assert.match(promptSource, /function PlatformAutoRestoreLogo/);
  assert.match(promptSource, /function PlatformAutoRestoreAccountAvatar/);
  assert.match(promptSource, /buildReadableAvatarLetters\(account\.title/);
  assert.match(promptSource, /normalizeAvatarUrl\(account\.avatarUrl\)/);
  assert.match(promptSource, /kt4-media:\\\/\\\/avatar\\\//);
  assert.match(promptSource, /\^blob:/);
  assert.match(promptSource, /onError=\{\(\) => setFailedAvatarUrl\(avatarUrl\)\}/);
  assert.match(promptSource, /completedInPrompt\?: boolean/);
  assert.match(promptSource, /unconfirmedCount\?: number/);
  assert.match(promptSource, /selectedInstanceIds\?: string\[\]/);
  assert.match(promptSource, /getPlatformAutoRestoreSnapshot\(\): Promise<PlatformAutoRestoreSnapshot \| null>/);
  assert.match(promptSource, /getPlatformAutoRestoreReadiness\(\): Promise<PlatformAutoRestoreReadinessSnapshot>/);
  assert.match(promptSource, /startPlatformAutoRestore\(args: \{/);
  assert.match(promptSource, /onPlatformAutoRestoreSnapshotChanged/);
  assert.match(promptSource, /onPlatformAutoRestoreReadinessChanged/);
  assert.match(promptSource, /readinessAccountMap\.get\(account\.instanceId\)/);
  assert.doesNotMatch(promptSource, /warmPlatformInstance\(args: \{ platform: string; instanceId: string \}\)/);
  assert.doesNotMatch(promptSource, /const RESTORE_CONCURRENCY = 2/);
  assert.match(promptSource, /const groups = useMemo<PlatformAutoRestoreGroup\[\]>/);
  assert.match(promptSource, /setSelectedInstanceIds\(new Set\(nextAccounts\.map\(\(account\) => account\.instanceId\)\)\)/);
  assert.match(promptSource, /indeterminate=\{indeterminate\}/);
  assert.match(promptSource, /togglePlatformSelection\(group, event\.currentTarget\.checked\)/);
  assert.match(promptSource, /toggleAccount\(account\.instanceId, event\.currentTarget\.checked\)/);
  assert.match(promptSource, /\| 'waiting'/);
  assert.match(promptSource, /\| 'ready'/);
  assert.match(promptSource, /\| 'failed'/);
  assert.match(promptSource, /\| 'skipped'/);
  assert.match(promptSource, /整体恢复进度/);
  assert.match(promptSource, /立即进入/);
  assert.match(promptSource, /根据系统性能评估，为保障流畅体验/);
  assert.match(promptSource, /建议本次选择不要超过 \$\{suggestedCount\} 个账号，当前已选择 \$\{selectedCount\} 个/);
});

test('platform auto restore prompt window is larger and returns selected completion metadata', () => {
  const mainSource = readSource('apps/desktop-main/src/index.ts');
  const preloadSource = readSource('apps/desktop-preload/src/index.ts');
  const rendererSource = readSource('apps/desktop-renderer/src/App.tsx');

  const openWindowSection = sourceSection(
    mainSource,
    'async function openPlatformAutoRestorePromptWindow',
    'async function openAnnouncementsPanelWindow'
  );
  assert.match(openWindowSection, /width:\s*700/);
  assert.match(openWindowSection, /height:\s*640/);
  assert.match(openWindowSection, /minWidth:\s*620/);
  assert.match(openWindowSection, /minHeight:\s*540/);
  assert.match(openWindowSection, /keepAliveRecommendationCount: getWorkspaceBrowserKeepaliveLimit\(\)/);
  assert.match(openWindowSection, /performanceAssessmentAvailable: true/);

  assert.match(mainSource, /interface PlatformAutoRestorePromptWindowResult/);
  assert.match(mainSource, /avatarUrl\?: string \| null/);
  assert.match(mainSource, /avatarLetters\?: string \| null/);
  assert.match(mainSource, /avatarColor\?: string \| null/);
  assert.match(mainSource, /selectedInstanceIds\?: string\[\]/);
  assert.match(mainSource, /completedInPrompt\?: boolean/);
  assert.match(mainSource, /unconfirmedCount\?: number/);
  assert.match(mainSource, /function normalizePlatformAutoRestorePromptResult/);
  assert.match(mainSource, /unconfirmedCount: normalizeCount\(result\.unconfirmedCount\)/);
  assert.match(mainSource, /submit-platform-auto-restore-prompt-window/);
  assert.match(mainSource, /interface PlatformAutoRestoreSnapshot/);
  assert.match(mainSource, /function broadcastPlatformAutoRestoreSnapshot/);
  assert.match(mainSource, /interface PlatformAutoRestoreReadinessSnapshot/);
  assert.match(mainSource, /function broadcastPlatformAutoRestoreReadinessSnapshot/);
  assert.match(mainSource, /function upsertPlatformAutoRestoreReadiness/);
  assert.match(mainSource, /platform-auto-restore-readiness-changed/);
  assert.match(mainSource, /async function startPlatformAutoRestoreCoordinator/);
  assert.match(mainSource, /accountsToRestore = selectedAccounts\.filter/);
  assert.match(mainSource, /start-platform-auto-restore/);
  assert.match(mainSource, /get-platform-auto-restore-snapshot/);
  assert.match(mainSource, /get-platform-auto-restore-readiness/);
  assert.match(mainSource, /status: 'ready'/);
  assert.match(mainSource, /source: 'visual_ready'/);

  assert.match(preloadSource, /keepAliveRecommendationCount\?: number \| null/);
  assert.match(preloadSource, /performanceAssessmentAvailable\?: boolean/);
  assert.match(preloadSource, /avatarUrl\?: string \| null/);
  assert.match(preloadSource, /avatarLetters\?: string \| null/);
  assert.match(preloadSource, /avatarColor\?: string \| null/);
  assert.match(preloadSource, /selectedInstanceIds\?: string\[\]/);
  assert.match(preloadSource, /completedInPrompt\?: boolean/);
  assert.match(preloadSource, /unconfirmedCount\?: number/);
  assert.match(preloadSource, /interface PlatformAutoRestoreSnapshot/);
  assert.match(preloadSource, /interface PlatformAutoRestoreReadinessSnapshot/);
  assert.match(preloadSource, /startPlatformAutoRestore\(args: PlatformAutoRestoreStartRequest\)/);
  assert.match(preloadSource, /onPlatformAutoRestoreSnapshotChanged/);
  assert.match(preloadSource, /getPlatformAutoRestoreReadiness/);
  assert.match(preloadSource, /onPlatformAutoRestoreReadinessChanged/);

  assert.match(rendererSource, /PlatformAutoRestorePromptWindowResult/);
  assert.match(rendererSource, /result\.completedInPrompt/);
  assert.match(rendererSource, /已恢复 \$\{successCount\} 个社交账号/);
  assert.match(rendererSource, /setWorkspaceBrowserStateRefreshNonce/);
  assert.match(rendererSource, /PLATFORM_OBSERVED_LOGGED_OUT_GRACE_MS = 30_000/);
  assert.match(rendererSource, /function normalizeIdentityAvatarUrl/);
  assert.match(rendererSource, /const normalizeCrossWindowAvatarUrl/);
  assert.match(rendererSource, /const resolvePlatformAutoRestorePromptAvatarUrl/);
  assert.match(rendererSource, /isLocalAvatarMediaUrl\(cachedAvatarUrl\)/);
  assert.match(rendererSource, /\^blob:/);
  assert.match(rendererSource, /avatarUrl: resolvePlatformAutoRestorePromptAvatarUrl\(instance, observedState\) \?\? null/);
  assert.match(rendererSource, /avatarLetters: identityDisplay\.avatarLetters/);
  assert.match(rendererSource, /avatarColor: resolveUserAvatarBackground\(identityDisplay\.avatarUid\)/);
  assert.match(rendererSource, /result\.selectedInstanceIds/);
  assert.match(rendererSource, /new Set\(result\.selectedInstanceIds/);
  assert.match(rendererSource, /promptInstances\.filter\(\(instance\) => selectedInstanceIds\.has\(instance\.instanceId\)\)/);
  assert.match(rendererSource, /onPlatformAutoRestoreSnapshotChanged/);
  assert.match(rendererSource, /onPlatformAutoRestoreReadinessChanged/);
  assert.match(rendererSource, /applyPlatformAutoRestoreSnapshot/);
  assert.match(rendererSource, /applyPlatformAutoRestoreReadinessSnapshot/);
  assert.match(rendererSource, /bridge\.startPlatformAutoRestore/);
  assert.match(rendererSource, /type PlatformAutoRestoreVisualReadyState/);
  assert.match(rendererSource, /PLATFORM_AUTO_RESTORE_VISUAL_READY_MS = 30_000/);
  assert.match(rendererSource, /autoRestoreVisualReadyByInstanceId/);
  assert.match(rendererSource, /setPlatformAutoRestoreVisualReady\(account\.instanceId, snapshot\.runId, readyAt\)/);
  assert.match(rendererSource, /clearPlatformAutoRestoreVisualReady\(account\.instanceId\)/);
  assert.match(rendererSource, /shouldKeepAuthenticatedForAutoRestoreVisualReady/);
  assert.match(rendererSource, /observedStatus === 'expired'/);
  assert.match(rendererSource, /observedAtMs <= visualReady\.readyAt/);
  assert.match(rendererSource, /data-auto-restore-visual-ready/);
  assert.doesNotMatch(
    rendererSource,
    /mapObservedAuthStateToInstanceStatus\(observedState\?\.authState\) \?\? instance\.status/
  );

  const workspaceBrowserStateEffect = sourceSection(
    rendererSource,
    'const floatingNavOffsetWidth =',
    'const selectedPlugin = summary?.plugins.find'
  );
  assert.doesNotMatch(workspaceBrowserStateEffect, /!selectedInstance \|\| autoRestorePromptOpen/);
  assert.doesNotMatch(workspaceBrowserStateEffect, /autoRestorePromptOpen,\n\s*workspaceBrowserStateRefreshNonce/);
  assert.match(workspaceBrowserStateEffect, /visible: true/);
});

test('platform auto restore prompt uses compact divider list instead of account cards', () => {
  const stylesSource = readSource('apps/desktop-renderer/src/styles.css');

  assert.match(stylesSource, /\.platform-auto-restore-prompt-window__tree/);
  assert.match(stylesSource, /\.platform-auto-restore-prompt-window__platform-group/);
  assert.match(stylesSource, /\.platform-auto-restore-prompt-window__platform/);
  assert.match(stylesSource, /\.platform-auto-restore-prompt-window__platform-logo/);
  assert.match(stylesSource, /\.platform-auto-restore-prompt-window__accounts/);
  assert.match(stylesSource, /\.platform-auto-restore-prompt-window__avatar img/);
  assert.match(stylesSource, /\.platform-auto-restore-prompt-window__avatar span/);
  assert.match(stylesSource, /\.platform-auto-restore-prompt-window__keepalive-hint/);
  assert.match(stylesSource, /\.platform-auto-restore-prompt-window__progress/);
  assert.match(stylesSource, /\.platform-auto-restore-prompt-window__error/);
  assert.match(stylesSource, /\.platform-auto-restore-prompt-window__action--primary/);
  assert.match(stylesSource, /\.platform-auto-restore-prompt-window__action--secondary/);
  assert.match(stylesSource, /\.platform-auto-restore-prompt-window-shell \.mantine-Checkbox-input:checked/);
  assert.match(stylesSource, /\.platform-auto-restore-prompt-window-shell \.mantine-Checkbox-input\[data-indeterminate='true'\]/);
  assert.match(stylesSource, /\.platform-auto-restore-prompt-window-shell \.mantine-Checkbox-input:disabled:checked/);
  assert.match(stylesSource, /data-auto-restore-visual-ready='true'/);
  assert.match(
    stylesSource,
    /workspace-primary-platform-child\[data-auto-restore-visual-ready='true'\][\s\S]*opacity:\s*1/
  );
  assert.match(
    stylesSource,
    /workspace-primary-platform-child__icon\[data-auto-restore-visual-ready='true'\][\s\S]*filter:\s*none/
  );

  const accountBlock = sourceSection(
    stylesSource,
    '.platform-auto-restore-prompt-window__account {',
    '.platform-auto-restore-prompt-window__account:last-child'
  );
  assert.match(accountBlock, /border-bottom:\s*1px solid/);
  assert.match(accountBlock, /background:\s*transparent;/);
  assert.doesNotMatch(accountBlock, /border-radius/);
  assert.doesNotMatch(accountBlock, /box-shadow/);
  assert.match(stylesSource, /workspace-platform-auto-restore-avatar\[data-auto-restore-status='failed'\][\s\S]*rgba\(248,\s*113,\s*113,\s*0\.62\)/);
});
