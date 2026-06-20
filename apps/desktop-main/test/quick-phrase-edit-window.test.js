'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const repoRoot = path.resolve(__dirname, '../../..');

function readSource(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');
}

test('quick phrase sidebar edit opens a non-modal themed child window instead of switching workbench', () => {
  const mainSource = readSource('apps/desktop-main/src/index.ts');
  const rendererSource = readSource('apps/desktop-renderer/src/App.tsx');
  const preloadSource = readSource('apps/desktop-preload/src/index.ts');
  const modalRouterSource = readSource('apps/desktop-renderer/src/app/modalRouter.tsx');
  const editWindowSource = readSource('apps/desktop-renderer/src/QuickPhraseEditWindowApp.tsx');
  const workspaceSource = readSource('apps/desktop-renderer/src/QuickPhraseWorkspace.tsx');

  const openWindowStart = mainSource.indexOf('async function openQuickPhraseEditWindow');
  assert.notEqual(openWindowStart, -1);
  const openWindowSnippet = mainSource.slice(openWindowStart, mainSource.indexOf('async function openAnnouncementsPanelWindow', openWindowStart));
  assert.match(openWindowSnippet, /createThemedChildWindow\(\{/);
  assert.match(openWindowSnippet, /modal:\s*false/);
  assert.match(openWindowSnippet, /quick-phrase-edit-window-payload-changed/);
  assert.match(openWindowSnippet, /applyZoomFactorToWebContents\(editWindow\.webContents, getCurrentWorkspaceZoomFactor\(\)\)/);

  const editHandlerStart = rendererSource.indexOf('const handleEditSocialQuickPhrase = useCallback');
  assert.notEqual(editHandlerStart, -1);
  const editHandlerSnippet = rendererSource.slice(editHandlerStart, rendererSource.indexOf('const handleQuickPhraseWorkspaceSaved', editHandlerStart));
  assert.match(editHandlerSnippet, /openQuickPhraseEditWindow/);
  assert.doesNotMatch(editHandlerSnippet, /openWorkbenchTool\('quick-phrase'\)/);
  assert.doesNotMatch(editHandlerSnippet, /setSocialQuickPhraseDockOpen\(false\)/);

  assert.match(preloadSource, /openQuickPhraseEditWindow/);
  assert.match(preloadSource, /onQuickPhraseSaved/);
  assert.match(preloadSource, /onQuickPhraseEditWindowPayloadChanged/);
  assert.match(modalRouterSource, /'quick-phrase-edit'/);
  assert.match(editWindowSource, /ThemedWindowShell/);
  assert.match(editWindowSource, /QuickPhraseEditorForm/);
  assert.doesNotMatch(editWindowSource, /ThemedModal/);
  assert.match(workspaceSource, /export function QuickPhraseEditorForm/);
});

test('quick phrase editor detects media type from uploaded file instead of manual type selection', () => {
  const editWindowSource = readSource('apps/desktop-renderer/src/QuickPhraseEditWindowApp.tsx');
  const workspaceSource = readSource('apps/desktop-renderer/src/QuickPhraseWorkspace.tsx');
  const quickPhraseClientSource = readSource('apps/desktop-renderer/src/quickPhraseClient.ts');
  const editorStart = workspaceSource.indexOf('export function QuickPhraseEditorForm');
  assert.notEqual(editorStart, -1);
  const editorSnippet = workspaceSource.slice(editorStart, workspaceSource.indexOf('export function QuickPhraseWorkspace', editorStart));

  assert.match(editWindowSource, /quickPhraseClient\.selectMedia\(\)/);
  assert.doesNotMatch(editWindowSource, /quickPhraseClient\.selectMedia\(replyType\)/);
  assert.match(editWindowSource, /normalizeMediaReplyType\(media\.replyType\)/);
  assert.match(editWindowSource, /quickPhraseKindLabel\(locale, draft\.replyType\)/);
  assert.doesNotMatch(editWindowSource, /payload\?\.phrase\?\.title \|\|/);
  assert.match(editWindowSource, /onRemoveMedia=\{handleRemoveMedia\}/);
  assert.match(workspaceSource, /export function quickPhraseKindLabel/);
  assert.match(workspaceSource, /`phraseKind\.\$\{normalized\}`/);
  assert.match(editorSnippet, /quickPhraseText\(locale, 'selectMediaFile'\)/);
  assert.match(editorSnippet, /quickPhraseText\(locale, 'replaceMediaFile'\)/);
  assert.match(editorSnippet, /quickPhraseText\(locale, 'removeMediaFile'\)/);
  assert.match(editorSnippet, /quickPhraseText\(locale, 'status\.enabled'\)/);
  assert.match(editorSnippet, /checked=\{draft\.status !== 'disabled'\}/);
  assert.match(editorSnippet, /status: event\.currentTarget\.checked \? 'enabled' : 'disabled'/);
  assert.match(workspaceSource, /const replyType: QuickPhraseReplyTypeV1 = hasMedia \? mediaReplyType : 'text'/);
  assert.doesNotMatch(workspaceSource, /beginCreatePhrase\('', 'image'\)/);
  assert.doesNotMatch(workspaceSource, /beginCreatePhrase\('', 'voice'\)/);
  assert.doesNotMatch(workspaceSource, /beginCreatePhrase\('', 'video'\)/);
  assert.doesNotMatch(editorSnippet, /quick-phrase-type-display/);
  assert.doesNotMatch(editorSnippet, /label=\{quickPhraseText\(locale, 'table\.status'\)\}/);
  assert.doesNotMatch(editorSnippet, /data=\[\s*\{\s*value: 'enabled',\s*label: quickPhraseText\(locale, 'status\.enabled'\)/);
  assert.doesNotMatch(editorSnippet, /data=\[\s*\{\s*value: 'text',\s*label: quickPhraseText\(locale, 'type\.text'\)/);
  assert.match(quickPhraseClientSource, /selectMedia\(replyType\?: Extract<QuickPhraseReplyTypeV1, 'image' \| 'voice' \| 'video'>\)/);
});
