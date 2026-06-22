'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

function readDesktopMainSource() {
  return fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
}

function readFunctionSnippet(source, name) {
  const start = source.indexOf(`function ${name}`);
  assert.notEqual(start, -1, `${name} should exist`);
  const nextFunction = source.indexOf('\nfunction ', start + 1);
  return source.slice(start, nextFunction === -1 ? source.length : nextFunction);
}

test('conversation mirror uses safe external event ids instead of raw local event ids', () => {
  const source = readDesktopMainSource();
  assert.match(source, /EXTERNAL_CONVERSATION_EVENT_ID_PREFIX = 'desktop-conversation-event'/);
  assert.match(source, /function buildExternalConversationSyncEvent\(event: ConversationEventV1\): ConversationEventV1/);

  const riskEnqueueStart = source.indexOf('async function enqueueRiskMirrorConversationEvent');
  const privateEnqueueStart = source.indexOf('async function enqueuePrivateConversationSyncEvent');
  assert.notEqual(riskEnqueueStart, -1);
  assert.notEqual(privateEnqueueStart, -1);
  const riskEnqueueSnippet = source.slice(riskEnqueueStart, privateEnqueueStart);
  const privateEnqueueSnippet = source.slice(privateEnqueueStart, privateEnqueueStart + 1400);
  assert.match(riskEnqueueSnippet, /const externalEvent = buildExternalConversationSyncEvent\(event\)/);
  assert.match(riskEnqueueSnippet, /event: externalEvent/);
  assert.match(privateEnqueueSnippet, /const externalEvent = buildExternalConversationSyncEvent\(event\)/);
  assert.match(privateEnqueueSnippet, /event: externalEvent/);

  const privateDispatchSnippet = readFunctionSnippet(source, 'dispatchPrivateConversationSyncOutboxItem');
  const riskDispatchSnippet = readFunctionSnippet(source, 'dispatchRiskMirrorOutboxItem');
  const riskConfirmSnippet = readFunctionSnippet(source, 'queryRiskMirrorConfirmation');
  assert.match(privateDispatchSnippet, /const externalEventId = buildSafeExternalOutboxEventId\(item, payload\)/);
  assert.match(privateDispatchSnippet, /eventId: externalEventId/);
  assert.doesNotMatch(privateDispatchSnippet, /eventId: item\.eventId/);
  assert.match(riskDispatchSnippet, /const externalEventId = buildSafeExternalOutboxEventId\(item, payload\)/);
  assert.match(riskDispatchSnippet, /eventId: externalEventId/);
  assert.doesNotMatch(riskDispatchSnippet, /eventId: item\.eventId/);
  assert.match(riskConfirmSnippet, /externalEventId \?\? buildSafeExternalOutboxEventId\(item, \{\}\)/);
  assert.doesNotMatch(riskConfirmSnippet, /encodeURIComponent\(item\.eventId\)/);
});

test('conversation mirror dispatch correlation ids do not include raw outbox ids', () => {
  const source = readDesktopMainSource();
  assert.match(source, /function buildOutboxDispatchCorrelationId/);
  assert.doesNotMatch(source, /`risk-mirror-\$\{reason\}-\$\{item\.syncId\}`/);
  assert.doesNotMatch(source, /`private-chat-sync-\$\{reason\}-\$\{item\.syncId\}`/);
  assert.match(source, /buildOutboxDispatchCorrelationId\('risk-mirror', reason, item\)/);
  assert.match(source, /buildOutboxDispatchCorrelationId\('private-chat-sync', reason, item\)/);
});
