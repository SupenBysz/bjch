'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const test = require('node:test');

const repoRoot = path.resolve(__dirname, '../../..');
const appPath = path.join(repoRoot, 'apps/desktop-renderer/src/App.tsx');
const cssPath = path.join(repoRoot, 'apps/desktop-renderer/src/styles.css');

test('social quick phrase filters are configured from settings and rendered as compact chips', async () => {
  const appSource = await fs.readFile(appPath, 'utf8');
  const cssSource = await fs.readFile(cssPath, 'utf8');

  assert.match(appSource, /SOCIAL_QUICK_PHRASE_DOCK_PREFERENCES_STORAGE_PREFIX/);
  assert.match(appSource, /socialQuickPhraseVisibleFilterChips/);
  assert.match(appSource, /platform-quick-phrase-dock__settings-menu/);
  assert.match(appSource, /platform-quick-phrase-dock__filter-chip-grid/);
  assert.match(appSource, /platform-quick-phrase-dock__filter-chip/);
  assert.match(appSource, /showTagFilters/);
  assert.match(appSource, /showCategoryFilters/);
  assert.match(appSource, /hiddenTags/);
  assert.match(appSource, /hiddenCategories/);
  assert.match(appSource, /socialQuickPhraseSettingsView/);
  assert.match(appSource, /setSocialQuickPhraseSettingsView\('tags'\)/);
  assert.match(appSource, /setSocialQuickPhraseSettingsView\('categories'\)/);
  assert.match(appSource, /data-kind=\{chip\.kind\}/);
  assert.doesNotMatch(appSource, /<Menu\.Sub|Menu\.Sub\.Dropdown/);
  assert.doesNotMatch(appSource, /socialQuickPhraseCategoryPanelExpanded/);
  assert.doesNotMatch(appSource, /setSocialQuickPhraseReplaceExisting/);
  assert.doesNotMatch(appSource, /全部显示|全部隐藏|Show all|Hide all/);
  assert.doesNotMatch(appSource, /<Select[\s\S]{0,900}socialQuickPhraseCategoryOptions/);
  assert.doesNotMatch(appSource, /<Select[\s\S]{0,900}socialQuickPhraseTagOptions/);
  assert.doesNotMatch(appSource, /标签：\$\{chip\.label\}|分类：\$\{chip\.label\}/);
  assert.doesNotMatch(appSource, /className="platform-quick-phrase-dock__category-select"/);
  assert.doesNotMatch(appSource, /platform-quick-phrase-dock__category-toggle/);
  assert.doesNotMatch(appSource, /platform-quick-phrase-dock__tag-select/);
  assert.match(cssSource, /grid-template-columns:\s*repeat\(auto-fit,\s*minmax\(96px,\s*1fr\)\)/);
  assert.match(cssSource, /platform-quick-phrase-dock__filter-chip\[data-kind='tag'\]/);
  assert.match(cssSource, /platform-quick-phrase-dock__filter-chip\[data-kind='category'\]/);
  assert.match(cssSource, /text-overflow:\s*ellipsis/);
  assert.match(cssSource, /--kt4-window-surface/);
  assert.match(cssSource, /--kt4-window-text/);
  assert.match(cssSource, /max-height:\s*min\(420px,\s*calc\(100vh - 96px\)\)/);
  assert.doesNotMatch(cssSource, /platform-quick-phrase-dock__settings-menu[\s\S]{0,500}--inner-panel-bg/);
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
