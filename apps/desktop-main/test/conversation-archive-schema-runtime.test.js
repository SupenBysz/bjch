'use strict';

const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const {
  createConversationArchiveRuntime
} = require('../dist/conversation-archive-runtime.js');
const {
  conversationArchiveMigrations
} = require('../dist/conversation-archive-migrations.js');
const {
  buildConversationArchiveDatabasePath,
  buildConversationArchiveRelativePath,
  buildConversationAssetStagingPath,
  resolveConversationArchiveStorageRootPath
} = require('../dist/conversation-archive-schema.js');

async function createTempUserDataPath() {
  return await fsp.mkdtemp(path.join(os.tmpdir(), 'kt3-archive-runtime-'));
}

function readSqliteNames(databasePath) {
  const db = new DatabaseSync(databasePath);
  try {
    const tables = db.prepare(`
      SELECT name
      FROM sqlite_master
      WHERE type = 'table'
      ORDER BY name
    `).all();
    const indexes = db.prepare(`
      SELECT name
      FROM sqlite_master
      WHERE type = 'index'
      ORDER BY name
    `).all();
    return {
      tables: tables.map((row) => row.name),
      indexes: indexes.map((row) => row.name),
      conversationMessageColumns: db.prepare(`
        PRAGMA table_info(conversation_message)
      `).all().map((row) => row.name),
      conversationTranslationColumns: db.prepare(`
        PRAGMA table_info(conversation_translation)
      `).all().map((row) => row.name),
      schemaVersion: db.prepare(`
        SELECT schema_version
        FROM storage_meta
        WHERE id = 1
      `).get()?.schema_version ?? 0
    };
  } finally {
    db.close();
  }
}

test('conversation archive schema helpers build storage and user paths', async () => {
  const userDataPath = await createTempUserDataPath();
  try {
    const userId = '2033502878064312321';

    assert.equal(resolveConversationArchiveStorageRootPath(userDataPath), path.join(userDataPath, 'state'));
    assert.equal(
      buildConversationArchiveRelativePath(userId),
      path.join('state', `conversation-archive.${userId}.sqlite`)
    );
    assert.equal(
      buildConversationArchiveDatabasePath(userDataPath, userId),
      path.join(userDataPath, 'state', `conversation-archive.${userId}.sqlite`)
    );
    assert.equal(
      buildConversationAssetStagingPath(userDataPath, userId),
      path.join(userDataPath, 'state', 'conversation-asset-staging', userId)
    );
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('conversation archive v2 migration adds delivered text and status fields', () => {
  const migration = conversationArchiveMigrations.find((entry) => entry.version === 2);

  assert.ok(migration);
  assert.equal(migration.description, 'conversation message delivered text and status fields');

  const migrationSql = migration.statements.join('\n');
  for (const columnName of [
    'delivered_text',
    'delivered_lang',
    'translation_status_latest',
    'delivery_status_latest'
  ]) {
    assert.match(migrationSql, new RegExp(`ADD COLUMN ${columnName} TEXT`));
  }
});

test('conversation archive v3 migration adds translation purpose separation', () => {
  const migration = conversationArchiveMigrations.find((entry) => entry.version === 3);

  assert.ok(migration);
  assert.equal(migration.description, 'conversation translation purpose separation');

  const migrationSql = migration.statements.join('\n');
  assert.match(migrationSql, /ADD COLUMN purpose TEXT NOT NULL DEFAULT 'gap_fill'/);
  assert.match(migrationSql, /CREATE INDEX IF NOT EXISTS idx_conversation_translation_purpose_lookup/);
  assert.match(migrationSql, /purpose, message_id, source_text_hash, target_lang, mode/);
});

test('conversation archive v1 migration freezes the seven tables and expected indexes', () => {
  const migration = conversationArchiveMigrations.find((entry) => entry.version === 1);

  assert.ok(migration);
  assert.equal(migration.description, 'conversation archive foundation tables');

  const migrationSql = migration.statements.join('\n');
  for (const tableName of [
    'storage_meta',
    'conversation_thread',
    'conversation_message_event',
    'conversation_message',
    'conversation_translation',
    'conversation_asset',
    'conversation_message_asset',
    'conversation_analysis_snapshot'
  ]) {
    assert.match(migrationSql, new RegExp(`CREATE TABLE IF NOT EXISTS ${tableName}`));
  }

  for (const indexName of [
    'idx_conversation_thread_lookup',
    'idx_conversation_thread_recent',
    'idx_conversation_message_event_conversation',
    'idx_conversation_message_event_message',
    'idx_conversation_message_conversation',
    'idx_conversation_message_client_message',
    'idx_conversation_translation_lookup',
    'idx_conversation_translation_recent',
    'idx_conversation_asset_conversation',
    'idx_conversation_asset_upload_status',
    'idx_conversation_message_asset_asset',
    'idx_conversation_analysis_scope'
  ]) {
    assert.match(migrationSql, new RegExp(`CREATE INDEX IF NOT EXISTS ${indexName}`));
  }
});

test('conversation archive runtime init open ensureReady and snapshot prepare the per-user sqlite archive', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const runtime = createConversationArchiveRuntime({ userDataPath });
  const databasePath = buildConversationArchiveDatabasePath(userDataPath, userId);

  try {
    const initial = runtime.snapshot();
    assert.equal(initial.status, 'idle');
    assert.equal(initial.userId, null);
    assert.equal(initial.databasePath, null);
    assert.equal(initial.storageRootPath, path.join(userDataPath, 'state'));
    assert.deepEqual(initial.counts, {
      threadCount: 0,
      messageEventCount: 0,
      currentMessageCount: 0,
      translationCount: 0,
      assetCount: 0,
      messageAssetCount: 0,
      analysisSnapshotCount: 0
    });
    assert.equal(initial.lastAppend, null);
    assert.equal(initial.lastOpenConversation, null);

    const afterInit = await runtime.init();
    assert.equal(afterInit.status, 'idle');
    assert.equal(fs.existsSync(path.join(userDataPath, 'state')), true);
    assert.equal(fs.existsSync(databasePath), false);

    const afterOpen = await runtime.open(userId);
    assert.equal(afterOpen.status, 'ready');
    assert.equal(afterOpen.userId, userId);
    assert.equal(afterOpen.databasePath, databasePath);
    assert.equal(afterOpen.relativePath, path.join('state', `conversation-archive.${userId}.sqlite`));
    assert.equal(afterOpen.assetStagingPath, path.join(userDataPath, 'state', 'conversation-asset-staging', userId));
    assert.equal(afterOpen.schemaVersion, 3);
    assert.deepEqual(afterOpen.counts, {
      threadCount: 0,
      messageEventCount: 0,
      currentMessageCount: 0,
      translationCount: 0,
      assetCount: 0,
      messageAssetCount: 0,
      analysisSnapshotCount: 0
    });
    assert.equal(fs.existsSync(databasePath), true);

    const afterEnsureReady = await runtime.ensureReady();
    assert.deepEqual(afterEnsureReady, runtime.snapshot());

    const sqliteState = readSqliteNames(databasePath);
    assert.deepEqual(
      sqliteState.tables.sort(),
      [
        'conversation_analysis_snapshot',
        'conversation_asset',
        'conversation_message',
        'conversation_message_asset',
        'conversation_message_event',
        'conversation_thread',
        'conversation_translation',
        'storage_meta'
      ]
    );
    assert.equal(sqliteState.schemaVersion, 3);
    assert.ok(sqliteState.indexes.includes('idx_conversation_translation_lookup'));
    assert.ok(sqliteState.indexes.includes('idx_conversation_translation_purpose_lookup'));
    assert.ok(sqliteState.indexes.includes('idx_conversation_message_conversation'));
    for (const columnName of [
      'delivered_text',
      'delivered_lang',
      'translation_status_latest',
      'delivery_status_latest'
    ]) {
      assert.ok(sqliteState.conversationMessageColumns.includes(columnName));
    }
    assert.ok(sqliteState.conversationTranslationColumns.includes('purpose'));
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});
