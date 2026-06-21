const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const repoRoot = path.resolve(__dirname, '../../..');
const consumptionModeClientSourcePath = path.join(repoRoot, 'packages/communication/src/consumption-mode-client.ts');
const desktopRendererSourcePath = path.join(repoRoot, 'apps/desktop-renderer/src/App.tsx');
const desktopMainSourcePath = path.join(repoRoot, 'apps/desktop-main/src/index.ts');

function readSource(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

test('consumption mode policy never falls back to character by default', () => {
  const source = readSource(consumptionModeClientSourcePath);
  const mapperSection = source.slice(
    source.indexOf('function mapResolvedPolicy'),
    source.indexOf('function buildBillingHeaders')
  );

  assert.match(
    source,
    /function\s+resolveEffectiveConsumptionMode[\s\S]*effectiveMode[\s\S]*effectiveOrder\.length[\s\S]*usableModes\.length\s*===\s*1/,
    'policy mapping should resolve mode from effectiveMode, effectiveOrder, then a single usable mode'
  );
  assert.doesNotMatch(
    mapperSection,
    /\?\?\s*['"]character['"]/,
    'policy mapping must not silently default to character'
  );
  assert.match(
    mapperSection,
    /configurableModes/,
    'policy mapping should preserve configurable modes for manual switching'
  );
});

test('desktop renderer displays only server policy effective mode', () => {
  const source = readSource(desktopRendererSourcePath);
  const statusSection = source.slice(
    source.indexOf('const entitlementState = summary?.entitlement'),
    source.indexOf('const pluginResolution = pluginResolutionSnapshot')
  );

  assert.doesNotMatch(
    source,
    /function\s+resolveConsumptionModeCodeFromSnapshot/,
    'renderer should not keep a helper that maps legacy entitlement consumeMode to a guessed mode'
  );
  assert.doesNotMatch(
    statusSection,
    /consumeMode|displayResourceType/,
    'status bar mode should not fall back to legacy entitlement fields'
  );
  assert.match(
    statusSection,
    /consumptionPolicyUnavailable/,
    'status bar should show policy unavailable instead of guessing a mode'
  );
});

test('manual quota refresh and context switch refresh consumption mode policy', () => {
  const source = readSource(desktopMainSourcePath);

  assert.match(
    source,
    /refreshConsumptionModeRuntime\('desktop-consumption-mode-manual-refresh'\)/,
    'manual quota refresh should also refresh consumption mode policy'
  );
  assert.match(
    source,
    /refreshConsumptionModeRuntime\('desktop-context-switch-consumption-mode'\)/,
    'organization context switch should refresh consumption mode policy'
  );
  assert.match(
    source,
    /refreshConsumptionModeRuntime\(`desktop-consumption-mode-\$\{phase\}`\)/,
    'login and auth restore hydration should refresh consumption mode policy'
  );
});
