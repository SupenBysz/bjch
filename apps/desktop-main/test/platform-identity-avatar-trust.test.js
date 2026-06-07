'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const repoRoot = path.resolve(__dirname, '../../..');

function readRepoFile(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');
}

test('whatsapp account avatar only persists from trusted account identity sources', () => {
  const artifactSource = readRepoFile('apps/desktop-main/src/local-plugin-artifacts.ts');
  const runtimeSource = readRepoFile('apps/desktop-main/src/whatsapp-runtime-injection.ts');
  const mainSource = readRepoFile('apps/desktop-main/src/index.ts');

  assert.match(
    artifactSource,
    /const manualProfileIdentity = isWhatsAppAccountProfileManualCaptureActive\(\) \? profileIdentity : null;/
  );
  assert.match(
    artifactSource,
    /const trustedProfileIdentity = accountProfileProbeInFlight \? profileIdentity : manualProfileIdentity;/
  );
  assert.match(artifactSource, /const WHATSAPP_ACCOUNT_PROFILE_PROBE_MANUAL_ONLY = true;/);
  assert.match(artifactSource, /function maybeMarkWhatsAppAccountProfileManualCapture/);
  assert.match(
    artifactSource,
    /const avatarIdentity =\s*\n\s*\(storeIdentity && storeIdentity\.avatarUrl \? storeIdentity : null\) \|\|\s*\n\s*\(trustedProfileIdentity && trustedProfileIdentity\.avatarUrl \? trustedProfileIdentity : null\) \|\|\s*\n\s*\(visibleAvatarIdentity && visibleAvatarIdentity\.avatarUrl \? visibleAvatarIdentity : null\);/
  );
  assert.match(artifactSource, /\[data-testid="navbar-item-me-tab-photo"\]/);
  assert.match(artifactSource, /\[data-testid="navbar-item-profile-photo"\]/);
  assert.match(artifactSource, /account-navbar-photo/);
  assert.match(artifactSource, /account\.avatarSource = avatarSource;/);
  assert.match(artifactSource, /account\.avatarTrusted = true;/);
  assert.doesNotMatch(
    artifactSource,
    /const avatarUrl =\s*\n\s*\(profileIdentity && profileIdentity\.avatarUrl\) \|\|\s*\n\s*\(storeIdentity && storeIdentity\.avatarUrl\) \|\|\s*\n\s*\(visibleAvatarIdentity && visibleAvatarIdentity\.avatarUrl\)/
  );

  assert.match(runtimeSource, /avatarSource: readStringRecordField\(record, 'avatarSource'\)/);
  assert.match(runtimeSource, /avatarTrusted: record\?\.avatarTrusted === true/);
  assert.match(runtimeSource, /if \(avatarSource\) {\s*\n\s*raw\.avatarSource = avatarSource;/);
  assert.match(runtimeSource, /if \(avatarTrusted\) {\s*\n\s*raw\.avatarTrusted = true;/);

  assert.match(mainSource, /function isObservedIdentityAvatarTrusted\(platform: string, raw: Record<string, unknown> \| undefined\)/);
  assert.match(mainSource, /source !== 'whatsapp-auth-state' \|\| raw\?\.avatarTrusted !== true/);
  assert.match(mainSource, /avatarSource === 'whatsapp-store'/);
  assert.match(mainSource, /avatarSource === 'account-navbar-photo'/);
  assert.doesNotMatch(mainSource, /avatarSource === 'account-trigger'/);
  assert.match(mainSource, /function uploadPlatformIdentityAvatarAsset/);
  assert.match(mainSource, /businessRefType: 'platform_account_avatar'/);
  assert.match(mainSource, /identityPatch\.avatarAssetId = avatarAssetId;/);
  assert.match(mainSource, /avatarAssetId,/);
  assert.match(mainSource, /const isAvatarTrusted = isObservedIdentityAvatarTrusted\(binding\.platform, raw\);/);
  assert.match(mainSource, /const hasAvatarInput = isAvatarTrusted && typeof input\.avatarUrl === 'string'/);
});

test('renderer only uses observed avatar state for the matching platform instance', () => {
  const rendererSource = readRepoFile('apps/desktop-renderer/src/App.tsx');

  assert.match(rendererSource, /const resolvePlatformInstanceAvatarUrl = \(\s*\n\s*instance: DesktopPlatformInstanceV1,/);
  assert.match(rendererSource, /observedState\.targetPlatform !== instance\.platform/);
  assert.match(rendererSource, /observedState\.accountId !== instance\.instanceId/);
  assert.match(rendererSource, /return observedState\.identity\?\.avatarUrl \?\? instance\.cachedAvatarUrl \?\? undefined;/);
  assert.match(
    rendererSource,
    /selectedSection === 'platform' && selectedInstance\s*\n\s*\? resolveObservedPlatformInstanceState\(selectedInstance\.platform, selectedInstance\.instanceId\)/
  );
  assert.doesNotMatch(
    rendererSource,
    /platformState\.targetPlatform === selectedPlatform &&\s*\n\s*\(!selectedInstance \|\| !platformState\.accountId \|\| platformState\.accountId === selectedInstance\.instanceId\)/
  );
});
