'use strict';

const assert = require('node:assert/strict');
const vm = require('node:vm');
const test = require('node:test');

const {
  READABLE_AVATAR_INITIALS_BROWSER_RUNTIME_SOURCE,
  buildReadableAvatarLetters
} = require('@kt4/contracts');

const emojiPrefixCases = [
  ['😊小乔', '小乔'],
  ['🔥 tiantian', 'TI'],
  ['🇲🇲小乔', '小乔'],
  ['👨‍💼张三', '张三'],
  ['💎123', '12'],
  ['💎', ''],
  ['🧡A客户', 'A客'],
  ['John Doe', 'JD']
];

function runBrowserRuntime(input, maxLength = 2) {
  const context = {
    Array,
    Intl,
    Number,
    String,
    input,
    maxLength,
    result: undefined
  };
  vm.runInNewContext(
    `${READABLE_AVATAR_INITIALS_BROWSER_RUNTIME_SOURCE}
result = buildKt4ReadableAvatarLetters(input, maxLength);`,
    context
  );
  return context.result;
}

test('readable avatar letters skip emoji prefixes and keep readable name characters', () => {
  for (const [input, expected] of emojiPrefixCases) {
    assert.equal(buildReadableAvatarLetters(input), expected, input);
  }
});

test('browser runtime avatar letters match shared contract behavior', () => {
  for (const [input, expected] of emojiPrefixCases) {
    assert.equal(runBrowserRuntime(input), expected, input);
  }
});

test('avatar letters support platform runtime max length variants', () => {
  assert.equal(buildReadableAvatarLetters('😊小乔用户', { maxLength: 3 }), '小乔用');
  assert.equal(runBrowserRuntime('😊小乔用户', 3), '小乔用');
  assert.equal(buildReadableAvatarLetters('🔥 John Doe Smith', { maxLength: 3 }), 'JDS');
  assert.equal(runBrowserRuntime('🔥 John Doe Smith', 3), 'JDS');
});
