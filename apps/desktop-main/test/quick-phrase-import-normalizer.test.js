'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  mergeLegacyQuickPhraseImportPreview,
  normalizeLegacyQuickPhraseImportFile
} = require('../dist/quick-phrase-import-normalizer.js');

test('normalizes legacy grouped quick phrase JSON with nested content payloads', () => {
  const legacy = JSON.stringify([
    {
      id: 'group-1',
      name: '客服',
      sort: 10,
      replyList: [
        {
          id: 'reply-1',
          groupId: 'group-1',
          remark: 'outer title',
          sort: 20,
          type: 1,
          content: JSON.stringify({
            text: 'Hello\n😀',
            remark: 'inner title',
            sort: 30,
            type: 1,
            tags: ['welcome', 'welcome']
          })
        },
        {
          id: 'reply-2',
          groupId: 'group-1',
          remark: 'picture',
          sort: 40,
          type: 2,
          content: JSON.stringify({
            text: '',
            remark: 'picture title',
            type: 2,
            files: [{ url: 'https://example.invalid/a.png' }]
          })
        }
      ]
    }
  ]);

  const normalized = normalizeLegacyQuickPhraseImportFile(legacy);

  assert.ok(normalized);
  assert.equal(normalized.detectedFormat, 'legacy_kt_json');
  assert.equal(normalized.textRows, 1);
  assert.equal(normalized.imageRows, 1);
  assert.equal(normalized.rows.length, 1);
  assert.deepEqual(normalized.sourceLines, [1]);
  assert.equal(normalized.rows[0].title, 'inner title');
  assert.equal(normalized.rows[0].content, 'Hello\n😀');
  assert.equal(normalized.rows[0].categoryName, '客服');
  assert.equal(normalized.rows[0].categorySortOrder, 10);
  assert.equal(normalized.rows[0].sortOrder, 30);
  assert.deepEqual(normalized.rows[0].tags, ['welcome']);
  assert.equal(normalized.rows[0].legacyGroupId, 'group-1');
  assert.equal(normalized.rows[0].legacyReplyId, 'reply-1');
  assert.equal(normalized.ignoredRows.length, 1);
  assert.equal(normalized.ignoredRows[0].status, 'ignored');
  assert.equal(normalized.ignoredRows[0].reason, '旧版媒体附件缺少可恢复资源');
});

test('does not normalize non-legacy JSON arrays with JSON-looking text content', () => {
  const normalRows = JSON.stringify([
    {
      title: 'JSON sample',
      content: '{"foo":"bar"}'
    }
  ]);

  assert.equal(normalizeLegacyQuickPhraseImportFile(normalRows), null);
});

test('legacy grouped import keeps invalid nested JSON as plain text content', () => {
  const legacy = JSON.stringify([
    {
      id: 'group-1',
      name: '客服',
      replyList: [
        {
          id: 'reply-1',
          groupId: 'group-1',
          remark: 'raw json',
          type: 1,
          content: '{"foo":'
        }
      ]
    }
  ]);

  const normalized = normalizeLegacyQuickPhraseImportFile(legacy);

  assert.ok(normalized);
  assert.equal(normalized.rows.length, 1);
  assert.equal(normalized.rows[0].title, 'raw json');
  assert.equal(normalized.rows[0].content, '{"foo":');
});

test('legacy preview merge preserves server result and appends ignored media rows', () => {
  const normalized = normalizeLegacyQuickPhraseImportFile(JSON.stringify([
    {
      id: 'group-1',
      name: '客服',
      replyList: [
        {
          id: 'reply-1',
          groupId: 'group-1',
          remark: 'image',
          type: 2,
          content: JSON.stringify({ files: [{}], remark: 'image', type: 2 })
        },
        {
          id: 'reply-2',
          groupId: 'group-1',
          remark: 'text',
          type: 1,
          content: JSON.stringify({ text: 'Hello', remark: 'text', type: 1 })
        }
      ]
    }
  ]));
  assert.ok(normalized);

  const merged = mergeLegacyQuickPhraseImportPreview({
    id: 'import-1',
    status: 'previewed',
    detectedFormat: 'kt4_json_rows',
    summary: {
      totalRows: 1,
      validRows: 1,
      duplicateRows: 0,
      errorRows: 0
    },
    rows: [{
      line: 1,
      status: 'valid',
      phrase: normalized.rows[0]
    }],
    createdAt: '2026-06-20T00:00:00.000Z'
  }, normalized);

  assert.equal(merged.detectedFormat, 'legacy_kt_json');
  assert.equal(merged.summary.totalRows, 2);
  assert.equal(merged.summary.validRows, 1);
  assert.equal(merged.summary.textRows, 1);
  assert.equal(merged.summary.imageRows, 1);
  assert.equal(merged.summary.ignoredRows, 1);
  assert.equal(merged.rows.length, 2);
  assert.equal(merged.rows[0].line, 1);
  assert.equal(merged.rows[0].status, 'ignored');
  assert.equal(merged.rows[1].line, 2);
  assert.equal(merged.rows[1].status, 'valid');
});
