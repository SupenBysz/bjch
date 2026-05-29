const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const repoRoot = path.resolve(__dirname, '../../..');

function readRepoFile(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');
}

test('duplicate fan detail records mask customer names and phones before display payloads', () => {
  const mainSource = readRepoFile('apps/desktop-main/src/index.ts');
  const artifactSource = readRepoFile('apps/desktop-main/src/local-plugin-artifacts.ts');
  const rendererSource = readRepoFile('apps/desktop-renderer/src/App.tsx');
  const detailWindowSource = readRepoFile('apps/desktop-renderer/src/WhatsAppDuplicateFanDetailWindowApp.tsx');
  const combined = [mainSource, artifactSource, rendererSource, detailWindowSource].join('\n');

  assert.match(mainSource, /function maskWhatsAppDuplicateFanDetailWindowPhone\(value: unknown\)/);
  assert.match(mainSource, /function maskWhatsAppDuplicateFanDetailWindowCustomerName\(value: unknown\)/);
  assert.match(mainSource, /customerName =\s*\n\s*maskWhatsAppDuplicateFanDetailWindowCustomerName\(rawCustomerName\)/);
  assert.match(mainSource, /phone = maskWhatsAppDuplicateFanDetailWindowPhone\(rawPhone\)/);
  assert.match(mainSource, /key: `duplicate-fan:\$\{index\}:\$\{businessAccount\}\|\$\{phone\}`/);

  assert.match(artifactSource, /function maskWhatsAppDuplicateFanDetailPhone\(value\)/);
  assert.match(artifactSource, /function maskWhatsAppDuplicateFanCustomerName\(value\)/);
  assert.match(artifactSource, /const phone = maskWhatsAppDuplicateFanDetailPhone\(rawPhone\)/);
  assert.match(artifactSource, /maskWhatsAppDuplicateFanCustomerName\(rawCustomerName\)/);
  assert.match(artifactSource, /key: 'duplicate-fan:' \+ Number\(index \|\| 0\) \+ ':' \+ businessAccount \+ '\|' \+ phone/);

  assert.match(rendererSource, /function maskWhatsAppDuplicateFanDetailPhoneDisplay\(value: unknown\)/);
  assert.match(rendererSource, /function maskWhatsAppDuplicateFanCustomerNameDisplay\(value: unknown\)/);
  assert.match(rendererSource, /const phone = maskWhatsAppDuplicateFanDetailPhoneDisplay\(rawPhone\)/);
  assert.match(rendererSource, /const customerName = maskWhatsAppDuplicateFanCustomerNameDisplay\(rawCustomerName\)/);

  assert.match(detailWindowSource, /function maskPhoneDisplay\(value: unknown\)/);
  assert.match(detailWindowSource, /function maskCustomerNameDisplay\(value: unknown\)/);
  assert.match(detailWindowSource, /const phone = maskPhoneDisplay\(rawPhone\)/);
  assert.match(detailWindowSource, /const customerName = maskCustomerNameDisplay\(normalizeText\(record\.customerName\) \|\| rawPhone \|\| '-'\)/);

  assert.doesNotMatch(combined, /rawBusinessAccount \+ '\|' \+ phone/);
  assert.doesNotMatch(combined, /normalize(?:WhatsAppDuplicateFanDetail(?:Window)?Text|Text)\(record\.key\) \|\|/);
  assert.doesNotMatch(combined, /customerName = normalize(?:WhatsAppDuplicateFanDetail(?:Window)?Text|Text)\(record\.customerName\)/);
});
