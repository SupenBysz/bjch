'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const { createNetworkLogRuntime } = require('../dist/network-log-runtime.js');

test('network log runtime preserves raw headers and url query secrets', () => {
  const runtime = createNetworkLogRuntime({ capacity: 2 });
  runtime.append({
    channel: 'host',
    source: 'host.fetch',
    method: 'GET',
    url: 'https://backend.example.invalid/api/v1/auth/session?token=secret&keyword=ok',
    startedAt: '2026-04-20T00:00:00.000Z',
    requestHeaders: {
      Authorization: 'Bearer secret',
      Accept: 'application/json'
    },
    redacted: false
  });

  const [entry] = runtime.snapshot().entries;
  assert.equal(entry.redacted, false);
  assert.match(entry.url, /token=secret/);
  assert.equal(entry.requestHeaders.Authorization, 'Bearer secret');
  assert.equal(entry.requestHeaders.Accept, 'application/json');
});

test('network log runtime caps entries and supports pause', () => {
  const runtime = createNetworkLogRuntime({ capacity: 2 });
  runtime.append({
    channel: 'host',
    source: 'host.fetch',
    method: 'GET',
    url: 'https://backend.example.invalid/one',
    startedAt: '2026-04-20T00:00:00.000Z',
    redacted: true
  });
  runtime.append({
    channel: 'host',
    source: 'host.fetch',
    method: 'GET',
    url: 'https://backend.example.invalid/two',
    startedAt: '2026-04-20T00:00:01.000Z',
    redacted: true
  });
  runtime.append({
    channel: 'host',
    source: 'host.fetch',
    method: 'GET',
    url: 'https://backend.example.invalid/three',
    startedAt: '2026-04-20T00:00:02.000Z',
    redacted: true
  });

  assert.deepEqual(
    runtime.snapshot().entries.map((entry) => entry.url),
    ['https://backend.example.invalid/two', 'https://backend.example.invalid/three']
  );
  assert.equal(runtime.snapshot().droppedCount, 1);

  runtime.setEnabled(false);
  runtime.append({
    channel: 'host',
    source: 'host.fetch',
    method: 'GET',
    url: 'https://backend.example.invalid/four',
    startedAt: '2026-04-20T00:00:03.000Z',
    redacted: true
  });
  assert.equal(runtime.snapshot().entries.length, 2);
});

test('host fetch hook records response preview without consuming business response', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ success: true, accessToken: 'secret-token' }), {
      status: 200,
      headers: {
        'content-type': 'application/json',
        'x-correlation-id': 'corr-1'
      }
    });

  try {
    const runtime = createNetworkLogRuntime({ capacity: 10 });
    runtime.installHostFetchHook();

    const response = await fetch('https://backend.example.invalid/api/v1/auth/login?token=secret', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer secret',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ username: 'member-demo', password: 'secret-password' })
    });

    assert.deepEqual(await response.json(), {
      success: true,
      accessToken: 'secret-token'
    });

    const [entry] = runtime.snapshot().entries;
    assert.equal(entry.source, 'host.fetch');
    assert.equal(entry.status, 200);
    assert.equal(entry.correlationId, 'corr-1');
    assert.equal(entry.redacted, false);
    assert.equal(entry.requestHeaders.authorization, 'Bearer secret');
    assert.match(entry.url, /token=secret/);
    assert.match(entry.requestBodyPreview, /"password":"secret-password"/);
    assert.match(entry.responseBodyPreview, /"accessToken":"secret-token"/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('webcontents pending requests are bounded by ttl and capacity cleanup', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/network-log-runtime.ts'), 'utf8');

  assert.match(source, /PENDING_WEB_REQUEST_TTL_MS = 2 \* 60_000/);
  assert.match(source, /PENDING_WEB_REQUEST_PRUNE_INTERVAL_MS = 60_000/);
  assert.match(source, /PENDING_WEB_REQUEST_MAX_ENTRIES = 2000/);
  assert.match(source, /function prunePendingWebRequests/);
  assert.match(source, /nowMs - pending\.startedAtMs > PENDING_WEB_REQUEST_TTL_MS/);
  assert.match(source, /pendingWebRequestPruneTimer\.unref\?\.\(\)/);
  assert.match(source, /prunePendingWebRequests\(\);\s*return \{/);
});

test('network log detail copy uses host clipboard bridge', () => {
  const rendererSource = fs.readFileSync(path.join(__dirname, '../../desktop-renderer/src/NetworkLogWindowApp.tsx'), 'utf8');
  const preloadSource = fs.readFileSync(path.join(__dirname, '../../desktop-preload/src/index.ts'), 'utf8');
  const mainSource = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');

  assert.match(rendererSource, /copyTextToClipboard\?\(args: \{ text: string/);
  assert.match(rendererSource, /source: 'network_log_detail'/);
  assert.match(rendererSource, /function copyTextWithBrowserApi\(text: string\)/);
  assert.match(rendererSource, /let browserCopyError: unknown = null/);
  assert.match(rendererSource, /browserCopyError = error/);
  assert.match(rendererSource, /let hostCopyError: unknown = null/);
  assert.match(rendererSource, /await copyTextWithBrowserApi\(text\)/);
  assert.match(rendererSource, /await copyText\(text, bridge\)/);
  assert.match(preloadSource, /copyTextToClipboard\(args: DesktopClipboardCopyTextRequest\)/);
  assert.match(preloadSource, /invokeDesktopChannel\('desktop-copy-text'/);
  assert.match(mainSource, /'kt4-desktop:desktop-copy-text'/);
  assert.match(mainSource, /clipboard\.writeText\(text\)/);
});
