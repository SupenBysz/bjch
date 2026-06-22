'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

function readMainSource() {
  return fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
}

test('long text translation routes local preview and outgoing prepare through remote runtime', () => {
  const source = readMainSource();

  assert.match(source, /const LONG_TEXT_TRANSLATION_REMOTE_RUNTIME_THRESHOLD = 1_800/);
  assert.match(source, /function shouldRouteLongTextTranslationThroughRemoteRuntime\(input: unknown\)/);
  assert.match(source, /provider: 'remote-runtime' as const/);
  assert.match(source, /translation-preview-long-text/);
  assert.match(source, /shouldRouteLongTextTranslationThroughRemoteRuntime\(request\.sourceText\)/);
});
