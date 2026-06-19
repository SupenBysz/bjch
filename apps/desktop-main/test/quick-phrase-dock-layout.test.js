'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const test = require('node:test');

const repoRoot = path.resolve(__dirname, '../../..');
const appPath = path.join(repoRoot, 'apps/desktop-renderer/src/App.tsx');
const cssPath = path.join(repoRoot, 'apps/desktop-renderer/src/styles.css');

test('social quick phrase category filter is an expandable grid, not a dropdown', async () => {
  const appSource = await fs.readFile(appPath, 'utf8');
  const cssSource = await fs.readFile(cssPath, 'utf8');

  assert.match(appSource, /socialQuickPhraseCategoryPanelExpanded/);
  assert.match(appSource, /platform-quick-phrase-dock__category-toggle/);
  assert.match(appSource, /platform-quick-phrase-dock__category-grid/);
  assert.match(appSource, /aria-expanded=\{socialQuickPhraseCategoryPanelExpanded \? 'true' : 'false'\}/);
  assert.doesNotMatch(appSource, /<Select[\s\S]{0,900}socialQuickPhraseCategoryOptions/);
  assert.doesNotMatch(appSource, /className="platform-quick-phrase-dock__category-select"/);
  assert.match(cssSource, /grid-template-columns:\s*repeat\(auto-fit,\s*minmax\(118px,\s*1fr\)\)/);
  assert.match(cssSource, /text-overflow:\s*ellipsis/);
});

test('social quick phrase dock width is resizable and locally persisted', async () => {
  const appSource = await fs.readFile(appPath, 'utf8');
  const cssSource = await fs.readFile(cssPath, 'utf8');

  assert.match(appSource, /SOCIAL_QUICK_PHRASE_DOCK_WIDTH_STORAGE_PREFIX/);
  assert.match(appSource, /handleSocialQuickPhraseDockResizePointerDown/);
  assert.match(appSource, /window\.addEventListener\('pointermove'/);
  assert.match(appSource, /window\.requestAnimationFrame/);
  assert.match(appSource, /writeSocialQuickPhraseDockWidth\(currentWorkspaceUserId, width\)/);
  assert.match(appSource, /'--platform-side-dock-width': `\$\{socialQuickPhraseDockWidth\}px`/);
  assert.match(cssSource, /--platform-side-dock-width-current/);
  assert.match(cssSource, /platform-quick-phrase-dock__resize-handle/);
  assert.match(cssSource, /data-dock-resizing='true'/);
});
