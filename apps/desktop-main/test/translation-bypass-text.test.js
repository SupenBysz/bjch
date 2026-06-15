'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  classifyTranslationNeed,
  normalizeTranslationContentText
} = require('../dist/translation-bypass-text.js');

test('classifyTranslationNeed keeps protected tokens as source original', () => {
  const cases = [
    ['😊', 'source_original', 'source_original_non_linguistic'],
    ['👨‍👩‍👧‍👦', 'source_original', 'source_original_non_linguistic'],
    ['123😊', 'source_original', 'source_original_non_linguistic'],
    ['sales@example.com', 'source_original', 'source_original_email'],
    ['example.com', 'source_original', 'source_original_domain'],
    ['https://example.com/a?x=1', 'source_original', 'source_original_url'],
    ['+1 (202) 555-0199', 'source_original', 'source_original_number'],
    ['0x1111111111111111111111111111111111111111', 'source_original', 'source_original_wallet'],
    ['@john.doe', 'source_original', 'source_original_mention'],
    ['ORDER-20260615-001', 'source_original', 'source_original_code'],
    ['image.png', 'source_original', 'source_original_file_name']
  ];

  for (const [sourceText, kind, reasonCode] of cases) {
    const result = classifyTranslationNeed(sourceText);
    assert.equal(result.kind, kind, sourceText);
    assert.equal(result.reasonCode, reasonCode, sourceText);
    assert.equal(result.sourceText, sourceText, sourceText);
  }
});

test('classifyTranslationNeed translates natural language with protected tokens', () => {
  for (const sourceText of [
    'hello 😊',
    '请看 example.com',
    '@john please check',
    'Price is $12.50',
    '订单号 ORDER-20260615-001 已发货'
  ]) {
    const result = classifyTranslationNeed(sourceText);
    assert.equal(result.kind, 'translate', sourceText);
    assert.equal(result.sourceText, sourceText, sourceText);
  }
});

test('normalizeTranslationContentText preserves non-empty surrounding newlines', () => {
  assert.equal(normalizeTranslationContentText('\r\nhello\r\n'), '\nhello\n');
  assert.equal(classifyTranslationNeed('   \n\t  ').kind, 'empty_filtered');
});
