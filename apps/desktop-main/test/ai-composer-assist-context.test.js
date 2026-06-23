'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const indexSource = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
const archiveRuntimeSource = fs.readFileSync(path.join(__dirname, '../src/conversation-archive-runtime.ts'), 'utf8');

test('AI reply suggestions use full text conversation context instead of last-message prompt text', () => {
  assert.match(indexSource, /const AI_COMPOSER_REPLY_CONTEXT_MODE = 'expanded_context'/);
  assert.match(indexSource, /const AI_COMPOSER_REPLY_CONTEXT_MESSAGE_LIMIT = 20000/);
  assert.match(indexSource, /const AI_COMPOSER_REPLY_CONTEXT_CHAR_BUDGET = 1_000_000/);
  assert.match(indexSource, /attachmentLimit: input\.mode === 'reply_suggest' \? 0 : undefined/);
  assert.match(indexSource, /targetLang: input\.mode === 'reply_suggest' \? undefined : input\.targetLang/);
  assert.match(indexSource, /!hasAIComposerAssistIncomingContext\(contextMessages\)/);
  assert.match(indexSource, /buildAIComposerAssistReplyPromptText\(\{ workingLang, targetLang, contextMessages \}\)/);
  assert.doesNotMatch(indexSource, /function resolveAIComposerAssistReplyPromptText/);
});

test('AI reply suggestion request identity includes context digest', () => {
  assert.match(indexSource, /contextDigest: normalizeRuntimeText\(input\.contextDigest\)/);
  assert.match(indexSource, /buildTranslationContextDigest\(contextMode \?\? mode, contextMessages\)/);
  assert.match(indexSource, /contextMode,\s*\n\s*contextDigest,\s*\n\s*translationPurpose: 'message_display'/);
});

test('conversation context query can skip attachment view when text-only context is requested', () => {
  assert.match(
    archiveRuntimeSource,
    /if \(input\.attachmentLimit !== undefined && Math\.trunc\(input\.attachmentLimit \|\| 0\) <= 0\) \{\s*return \[\];\s*\}/
  );
});
