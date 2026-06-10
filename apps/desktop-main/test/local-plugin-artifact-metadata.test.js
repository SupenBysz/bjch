'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  buildLocalPilotArtifactMetadataFromPreparedArtifacts,
  collectLocalPilotArtifactMetadata
} = require('../dist/local-plugin-artifact-metadata.js');

test('local pilot artifact metadata summarizes byte sizes without changing artifacts', () => {
  const metadata = buildLocalPilotArtifactMetadataFromPreparedArtifacts('unit', 'platform-adapter', 'whatsapp', {
    preparedAt: '2026-06-10T00:00:00.000Z',
    runtime: 'abc',
    runtimeBytes: 3,
    styles: '.x{}',
    stylesBytes: 4
  });

  assert.deepEqual(metadata, {
    pluginId: 'unit',
    kind: 'platform-adapter',
    platform: 'whatsapp',
    hasPreparedArtifacts: true,
    runtimeBytes: 3,
    stylesBytes: 4,
    totalBytes: 7
  });
});

test('local pilot artifact metadata includes common telegram and whatsapp prepared artifacts', () => {
  const metadata = collectLocalPilotArtifactMetadata();
  const byId = new Map(metadata.map((entry) => [entry.pluginId, entry]));

  assert.equal(byId.get('common-runtime-core').hasPreparedArtifacts, true);
  assert.equal(byId.get('telegram-adapter').platform, 'telegram');
  assert.equal(byId.get('telegram-adapter').runtimeBytes > 0, true);
  assert.equal(byId.get('whatsapp-adapter').platform, 'whatsapp');
  assert.equal(byId.get('whatsapp-adapter').runtimeBytes > 0, true);
  assert.equal(byId.get('line-adapter').hasPreparedArtifacts, false);
});
