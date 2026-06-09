const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

test('announcement center left list uses compact divider rows instead of cards', () => {
  const rendererRoot = path.join(__dirname, '../../desktop-renderer/src');
  const appSource = fs.readFileSync(path.join(rendererRoot, 'AnnouncementListApp.tsx'), 'utf8');
  const stylesSource = fs.readFileSync(path.join(rendererRoot, 'styles.css'), 'utf8');

  const listItemStart = stylesSource.indexOf('.announcement-center-item {');
  const listItemEnd = stylesSource.indexOf('.announcement-center-item::before', listItemStart);
  assert.notEqual(listItemStart, -1);
  assert.notEqual(listItemEnd, -1);
  const listItemBlock = stylesSource.slice(listItemStart, listItemEnd);

  assert.ok(appSource.includes('announcement-center-item__main'));
  assert.ok(appSource.includes('announcement-center-item__unread-dot'));
  assert.ok(appSource.includes('announcement-center-item__date'));
  assert.ok(appSource.indexOf('announcement-center-item__main') < appSource.indexOf('announcement-center-item__meta'));

  assert.match(listItemBlock, /border:\s*0;/);
  assert.match(listItemBlock, /border-bottom:\s*1px solid var\(--kt4-window-divider\);/);
  assert.match(listItemBlock, /border-radius:\s*0;/);
  assert.match(listItemBlock, /background:\s*transparent;/);
  assert.doesNotMatch(listItemBlock, /var\(--kt4-window-surface-soft\)/);
  assert.doesNotMatch(listItemBlock, /transform/);
  assert.ok(stylesSource.includes(".announcement-center-item[data-active='true']::before"));
});
