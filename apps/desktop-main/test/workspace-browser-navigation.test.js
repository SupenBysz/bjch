const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

test('workspace browser opens external chat links in popup instead of current social container', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');

  assert.match(source, /function openWorkspaceExternalLinkPopup\(/);
  assert.match(source, /function handleWorkspaceExternalNavigation\(/);
  assert.match(source, /view\.webContents\.setWindowOpenHandler\(\(\{ url \}\) => \{/);
  assert.match(source, /handleWorkspaceExternalNavigation\(url, binding, 'window-open'\)/);
  assert.match(source, /view\.webContents\.on\('will-navigate', \(event, url\) => \{/);
  assert.match(source, /event\.preventDefault\(\);\n    handleWorkspaceExternalNavigation\(url, binding, 'will-navigate'\);/);
  assert.match(source, /view\.webContents\.on\('will-redirect', \(event, url, _isInPlace, isMainFrame\) => \{/);
  assert.match(source, /handleWorkspaceExternalNavigation\(url, binding, 'will-redirect'\);/);
  assert.doesNotMatch(source, /setWindowOpenHandler\(\(\{ url \}\) => \{\n    void view\.webContents\.loadURL\(url\);\n    return \{ action: 'deny' \};\n  \}\);/);
});
