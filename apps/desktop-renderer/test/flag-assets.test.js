const assert = require('node:assert/strict');
const { readFile, readdir } = require('node:fs/promises');
const path = require('node:path');
const test = require('node:test');

const repoRoot = path.resolve(__dirname, '../../..');
const flagsRoot = path.join(repoRoot, 'apps/desktop-renderer/src/assets/flags');

test('renderer bundles local Twemoji flag assets for country code rendering', async () => {
  const manifest = JSON.parse(await readFile(path.join(flagsRoot, 'manifest.json'), 'utf8'));
  const files = (await readdir(path.join(flagsRoot, 'twemoji'))).filter((file) => file.endsWith('.svg'));
  const codes = new Set(manifest.entries.map((entry) => entry.code));

  assert.ok(manifest.count >= 260);
  assert.equal(files.length, manifest.count);
  for (const code of ['CN', 'US', 'GB', 'JP', 'BR', 'IN', 'EU', 'UN', 'GB-ENG', 'GB-SCT', 'GB-WLS']) {
    assert.ok(codes.has(code), `missing ${code} in flag manifest`);
    assert.ok(files.includes(`${code.toLowerCase()}.svg`), `missing ${code} svg asset`);
  }
});

test('language picker renders flag images instead of relying on system emoji glyphs', async () => {
  const source = await readFile(path.join(repoRoot, 'apps/desktop-renderer/src/LanguagePickerApp.tsx'), 'utf8');

  assert.match(source, /resolveFlagAssetUrl/);
  assert.match(source, /language-picker-item__flag-image/);
});
