'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const repoRoot = path.resolve(__dirname, '../../..');
const rootPackage = require(path.join(repoRoot, 'package.json'));

function readSource(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');
}

test('desktop main and preload versions are generated from root package version', () => {
  const expectedExport = `export const GENERATED_APP_VERSION = ${JSON.stringify(rootPackage.version)};`;

  assert.match(readSource('apps/desktop-main/src/generated-app-version.ts'), new RegExp(escapeRegExp(expectedExport)));
  assert.match(readSource('apps/desktop-preload/src/generated-app-version.ts'), new RegExp(escapeRegExp(expectedExport)));
  assert.doesNotMatch(readSource('apps/desktop-main/src/index.ts'), /const APP_VERSION = ['\"]\d+\.\d+\.\d+['\"]/);
  assert.doesNotMatch(readSource('apps/desktop-preload/src/index.ts'), /version: ['\"]\d+\.\d+\.\d+['\"]/);
});

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
