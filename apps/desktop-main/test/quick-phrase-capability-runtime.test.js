'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const repoRoot = path.resolve(__dirname, '../../..');

function readSource(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');
}

test('quick phrase capability can be force refreshed after a disabled snapshot', () => {
  const source = readSource('apps/desktop-main/src/quick-phrase-runtime.ts');
  const disabledMappingStart = source.indexOf("normalizedCode.includes('quick_phrase_capability_disabled')");
  assert.notEqual(disabledMappingStart, -1);
  const disabledMappingSnippet = source.slice(disabledMappingStart, disabledMappingStart + 240);
  assert.match(
    disabledMappingSnippet,
    /buildCapabilitySnapshot\('disabled', 'quick_phrase_capability_disabled', true\)/
  );

  const getCapabilityStart = source.indexOf('async getCapability(request)');
  assert.notEqual(getCapabilityStart, -1);
  const getCapabilitySnippet = source.slice(getCapabilityStart, getCapabilityStart + 900);
  assert.match(getCapabilitySnippet, /!forceRefresh\s*&&\s*\(\s*capability\.status === 'uninstalled'/);
});
