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


test('quick phrase media supports the unified compatible format set', () => {
  const runtimeSource = readSource('apps/desktop-main/src/quick-phrase-runtime.ts');
  const ipcSource = readSource('apps/desktop-main/src/quick-phrase-ipc.ts');
  const indexSource = readSource('apps/desktop-main/src/index.ts');

  assert.match(runtimeSource, /QUICK_PHRASE_VOICE_EXTENSIONS = new Set\(\['\.ogg', '\.opus', '\.mp3', '\.m4a', '\.aac', '\.wav', '\.amr'\]\)/);
  assert.match(runtimeSource, /QUICK_PHRASE_VIDEO_EXTENSIONS = new Set\(\['\.mp4', '\.3gp', '\.mov', '\.m4v'\]\)/);
  assert.match(runtimeSource, /QUICK_PHRASE_IMAGE_EXTENSIONS = new Set\(\['\.jpg', '\.jpeg', '\.png', '\.webp'\]\)/);
  assert.match(runtimeSource, /'\.opus': 'audio\/ogg'/);
  assert.match(runtimeSource, /'\.mp3': 'audio\/mpeg'/);
  assert.match(runtimeSource, /'\.m4a': 'audio\/mp4'/);
  assert.match(runtimeSource, /'\.aac': 'audio\/aac'/);
  assert.match(runtimeSource, /'\.wav': 'audio\/wav'/);
  assert.match(runtimeSource, /'\.amr': 'audio\/amr'/);
  assert.match(runtimeSource, /'\.3gp': 'video\/3gp'/);
  assert.match(runtimeSource, /'\.mov': 'video\/quicktime'/);
  assert.match(runtimeSource, /'\.m4v': 'video\/x-m4v'/);
  assert.match(runtimeSource, /function validateVoiceSignature/);
  assert.match(runtimeSource, /function validateVideoSignature/);
  assert.match(runtimeSource, /function readVoiceDurationSeconds/);
  assert.match(runtimeSource, /function inferQuickPhraseMediaReplyType/);
  assert.match(runtimeSource, /inferQuickPhraseMediaReplyType\(filePath\)/);
  assert.doesNotMatch(runtimeSource, /quick_phrase_voice_duration_unavailable/);
  assert.match(ipcSource, /const unifiedFilters = \[/);
  assert.match(ipcSource, /name: 'Media files'/);
  assert.match(ipcSource, /extensions: \['ogg', 'opus', 'mp3', 'm4a', 'aac', 'wav', 'amr'\]/);
  assert.match(ipcSource, /extensions: \['mp4', '3gp', 'mov', 'm4v'\]/);
  assert.match(ipcSource, /runtime\.uploadMedia\(\{ replyType, filePath: result\.filePaths\[0\] \}\)/);
  assert.match(indexSource, /function isQuickPhraseVoiceBubbleMedia/);
  assert.match(indexSource, /extension === '\.opus'/);
  assert.match(indexSource, /telegram' && isQuickPhraseVoiceBubbleMedia\(media\)/);
  assert.match(indexSource, /whatsapp' && isQuickPhraseVoiceBubbleMedia\(media\)/);
});
