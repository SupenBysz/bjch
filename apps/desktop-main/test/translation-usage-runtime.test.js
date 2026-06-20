'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const { createTranslationUsageRuntime } = require('../dist/translation-usage-runtime.js');

function formatDateInTimezone(date, timezone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);
  const year = parts.find((part) => part.type === 'year')?.value ?? '1970';
  const month = parts.find((part) => part.type === 'month')?.value ?? '01';
  const day = parts.find((part) => part.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

function createUsageData(date, timezone, chargedCharCount = 12) {
  return {
    range: {
      days: 7,
      timezone,
      startDate: date,
      endDate: date
    },
    points: [{
      date,
      chargedCharCount,
      billableCharCount: chargedCharCount,
      translationCount: 1,
      successCount: 1,
      failedCount: 0,
      failureRate: 0,
      latency: {
        minLatencyMs: 20,
        maxLatencyMs: 20,
        averageLatencyMs: 20,
        latencySampleCount: 1
      }
    }],
    summary: {
      totalChargedCharCount: chargedCharCount,
      todayChargedCharCount: chargedCharCount,
      averageDailyChargedCharCount: Math.round(chargedCharCount / 7),
      totalBillableCharCount: chargedCharCount,
      totalTranslationCount: 1,
      totalSuccessCount: 1,
      totalFailedCount: 0,
      failureRate: 0,
      latency: {
        minLatencyMs: 20,
        maxLatencyMs: 20,
        averageLatencyMs: 20,
        latencySampleCount: 1
      }
    },
    generatedAt: '2026-06-20T00:00:00.000Z'
  };
}

function createAuthRuntime(initialSnapshot, initialToken) {
  let snapshot = initialSnapshot;
  let accessToken = initialToken;
  return {
    snapshot() {
      return snapshot;
    },
    getAccessToken() {
      return accessToken;
    },
    set(nextSnapshot, nextToken) {
      snapshot = nextSnapshot;
      accessToken = nextToken;
    }
  };
}

test('translation usage runtime returns zero fallback while unauthenticated', async () => {
  const calls = [];
  const runtime = createTranslationUsageRuntime({
    authRuntime: createAuthRuntime({ status: 'anonymous' }, null),
    client: {
      info() {
        return { serviceName: 'test', baseUrl: 'https://api.example.invalid' };
      },
      async getDailyUsage() {
        calls.push(true);
        return createUsageData(formatDateInTimezone(new Date(), 'Asia/Shanghai'), 'Asia/Shanghai');
      }
    }
  });

  const result = await runtime.getDailyUsage({ days: 7, timezone: 'Asia/Shanghai' });
  assert.equal(result.status, 'fallback');
  assert.equal(result.data.points.length, 7);
  assert.equal(result.data.summary.totalChargedCharCount, 0);
  assert.equal(calls.length, 0);
});

test('translation usage runtime caches successful daily usage by user and timezone', async () => {
  const timezone = 'Asia/Shanghai';
  const date = formatDateInTimezone(new Date(), timezone);
  const calls = [];
  const runtime = createTranslationUsageRuntime({
    ttlMs: 60_000,
    authRuntime: createAuthRuntime({
      status: 'authenticated',
      userId: 'user-1',
      username: 'demo',
      deviceId: 'device-1'
    }, 'token-1'),
    client: {
      info() {
        return { serviceName: 'test', baseUrl: 'https://api.example.invalid' };
      },
      async getDailyUsage(args, auth, correlationId) {
        calls.push({ args, auth, correlationId });
        return createUsageData(date, timezone, 21);
      }
    }
  });

  const first = await runtime.getDailyUsage({ days: 7, timezone });
  const second = await runtime.getDailyUsage({ days: 7, timezone });

  assert.equal(first.status, 'fresh');
  assert.equal(second.status, 'cached');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].auth.accessToken, 'token-1');
  assert.equal(first.data.points.length, 7);
  assert.equal(first.data.summary.totalChargedCharCount, 21);
});

test('translation usage runtime keeps stale cache on transient failure and falls back without cache', async () => {
  const timezone = 'Asia/Shanghai';
  const date = formatDateInTimezone(new Date(), timezone);
  let shouldFail = false;
  const runtime = createTranslationUsageRuntime({
    ttlMs: 60_000,
    authRuntime: createAuthRuntime({
      status: 'authenticated',
      userId: 'user-1',
      username: 'demo',
      deviceId: 'device-1'
    }, 'token-1'),
    client: {
      info() {
        return { serviceName: 'test', baseUrl: 'https://api.example.invalid' };
      },
      async getDailyUsage() {
        if (shouldFail) {
          throw new Error('temporary outage');
        }
        return createUsageData(date, timezone, 34);
      }
    }
  });

  const fresh = await runtime.getDailyUsage({ days: 7, timezone });
  shouldFail = true;
  const stale = await runtime.getDailyUsage({ days: 7, timezone, force: true });
  runtime.clear();
  const fallback = await runtime.getDailyUsage({ days: 7, timezone, force: true });

  assert.equal(fresh.status, 'fresh');
  assert.equal(stale.status, 'stale');
  assert.equal(stale.data.summary.totalChargedCharCount, 34);
  assert.equal(fallback.status, 'fallback');
  assert.equal(fallback.data.summary.totalChargedCharCount, 0);
});
