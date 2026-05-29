'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  inferTargetLanguageFromPhone
} = require('../dist/phone-country-language.js');

test('phone country language infers Myanmar target language from international phone', () => {
  assert.deepEqual(inferTargetLanguageFromPhone({
    platform: 'whatsapp',
    peerId: '959123456789'
  }), {
    targetLang: 'my',
    countryCallingCode: '+95',
    phoneCountryCode: 'MM',
    confidence: 'high',
    sourceField: 'request.peerId'
  });
});

test('phone country language prefers profile phone and skips ambiguous calling codes', () => {
  assert.deepEqual(inferTargetLanguageFromPhone({
    platform: 'telegram',
    profileData: {
      phone: '+66 81 234 5678'
    },
    peerId: '+959123456789'
  }), {
    targetLang: 'th',
    countryCallingCode: '+66',
    phoneCountryCode: 'TH',
    confidence: 'high',
    sourceField: 'profile.phone'
  });
});

test('phone country language does not infer Telegram language from bare ids or names', () => {
  assert.equal(inferTargetLanguageFromPhone({
    platform: 'telegram',
    peerId: '959123456789',
    title: 'Alice +95 9 123456789'
  }), null);
});

test('phone country language resolves NANP area codes for +1 numbers', () => {
  assert.deepEqual(inferTargetLanguageFromPhone({
    platform: 'whatsapp',
    peerId: '+1 (562) 688-9515'
  }), {
    targetLang: 'en-us',
    countryCallingCode: '+1 562',
    phoneCountryCode: 'US',
    confidence: 'high',
    sourceField: 'request.peerId'
  });

  assert.deepEqual(inferTargetLanguageFromPhone({
    platform: 'whatsapp',
    peerId: '+1 787 555 0100'
  }), {
    targetLang: 'es',
    countryCallingCode: '+1 787',
    phoneCountryCode: 'PR',
    confidence: 'high',
    sourceField: 'request.peerId'
  });
});
