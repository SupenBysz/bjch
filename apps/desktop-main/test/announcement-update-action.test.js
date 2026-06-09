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

function appUpdateBranch(source, endMarker) {
  return sourceSection(
    source,
    "if (item.action.type === 'internal_route' && item.action.route === 'app-update')",
    endMarker
  );
}

test('announcement app-update action is handled in main process against primary window', () => {
  const mainSource = readSource('apps/desktop-main/src/index.ts');
  const preloadSource = readSource('apps/desktop-preload/src/index.ts');

  const combinedAction = sourceSection(
    mainSource,
    'async function openAppUpdateWindowAndCheck',
    'async function openDuplicateFanDetectionWindow'
  );
  assert.match(combinedAction, /openAppUpdateWindow\(args, primaryWindow\)/);
  assert.match(combinedAction, /getAppUpdateRuntime\(\)\.checkForUpdates\(\{ manual: true \}\)/);
  assert.match(mainSource, /kt4-desktop:open-app-update-window-and-check/);
  assert.match(preloadSource, /openAppUpdateWindowAndCheck/);
  assert.match(preloadSource, /open-app-update-window-and-check/);
});

test('announcement windows use unified app-update action before closing themselves', () => {
  const listSource = readSource('apps/desktop-renderer/src/AnnouncementListApp.tsx');
  const detailSource = readSource('apps/desktop-renderer/src/AnnouncementDetailApp.tsx');
  const appSource = readSource('apps/desktop-renderer/src/App.tsx');

  const listHandler = appUpdateBranch(listSource, 'function handleDismiss');
  assert.match(listHandler, /openAppUpdateWindowAndCheck/);
  assert.ok(listHandler.indexOf('openAppUpdateWindowAndCheck') < listHandler.indexOf('window.close()'));

  const detailHandler = appUpdateBranch(detailSource, 'const summaryText');
  assert.match(detailHandler, /openAppUpdateWindowAndCheck/);
  assert.ok(detailHandler.indexOf('openAppUpdateWindowAndCheck') < detailHandler.indexOf('window.close()'));

  const appEntry = sourceSection(appSource, 'const openAppUpdateEntry = async', 'const handleManualAppUpdateCheck');
  assert.match(appEntry, /openAppUpdateWindowAndCheck/);
  assert.match(appEntry, /setAppUpdateState\(nextState\)/);
});

test('announcement body renders matching action label as inline action', () => {
  const contentSource = readSource('apps/desktop-renderer/src/components/shared/AnnouncementContent.tsx');
  const detailSource = readSource('apps/desktop-renderer/src/AnnouncementDetailApp.tsx');
  const stylesSource = readSource('apps/desktop-renderer/src/styles.css');

  assert.match(contentSource, /export function AnnouncementTextWithAction/);
  assert.match(contentSource, /text\.indexOf\(actionLabel\)/);
  assert.match(contentSource, /announcement-content__inline-action/);
  assert.match(contentSource, /onClick=\{\(\) => onAction\(item\)\}/);
  assert.match(contentSource, /<AnnouncementTextWithAction[\s\S]*text=\{displayBody\}/);
  assert.match(detailSource, /AnnouncementTextWithAction/);
  assert.match(detailSource, /announcement-detail-window__inline-action/);
  assert.match(stylesSource, /\.announcement-content__inline-action/);
  assert.match(stylesSource, /\.announcement-detail-window__inline-action/);
});
