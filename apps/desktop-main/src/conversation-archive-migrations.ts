export interface ConversationArchiveMigration {
  version: number;
  description: string;
  statements: string[];
}

export const conversationArchiveMigrations: ConversationArchiveMigration[] = [
  {
    version: 1,
    description: 'conversation archive foundation tables',
    statements: [
      `
      CREATE TABLE IF NOT EXISTS storage_meta (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        schema_version INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )
      `,
      `
      CREATE TABLE IF NOT EXISTS conversation_thread (
        user_id TEXT NOT NULL,
        platform TEXT NOT NULL,
        instance_id TEXT NOT NULL,
        account_id TEXT NOT NULL,
        conversation_id TEXT NOT NULL,
        peer_id TEXT,
        conversation_title TEXT,
        contact_profile_contact_id TEXT,
        customer_language_profile TEXT,
        first_observed_at TEXT NOT NULL,
        last_observed_at TEXT NOT NULL,
        last_message_id TEXT,
        PRIMARY KEY (user_id, platform, instance_id, account_id, conversation_id)
      )
      `,
      `
      CREATE TABLE IF NOT EXISTS conversation_message_event (
        event_id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        platform TEXT NOT NULL,
        instance_id TEXT NOT NULL,
        account_id TEXT NOT NULL,
        conversation_id TEXT NOT NULL,
        message_id TEXT,
        client_message_id TEXT,
        event_type TEXT NOT NULL,
        direction TEXT,
        seq INTEGER NOT NULL,
        occurred_at TEXT NOT NULL,
        observed_at TEXT NOT NULL,
        payload_json TEXT NOT NULL
      )
      `,
      `
      CREATE TABLE IF NOT EXISTS conversation_message (
        user_id TEXT NOT NULL,
        platform TEXT NOT NULL,
        instance_id TEXT NOT NULL,
        account_id TEXT NOT NULL,
        conversation_id TEXT NOT NULL,
        message_id TEXT NOT NULL,
        client_message_id TEXT,
        direction TEXT NOT NULL,
        sender_id TEXT,
        sender_role TEXT,
        source_text TEXT,
        source_html TEXT,
        source_lang_detected TEXT,
        message_state TEXT NOT NULL,
        sent_at TEXT,
        updated_at TEXT NOT NULL,
        translated_text_latest TEXT,
        translated_target_lang_latest TEXT,
        PRIMARY KEY (user_id, platform, instance_id, account_id, conversation_id, message_id)
      )
      `,
      `
      CREATE TABLE IF NOT EXISTS conversation_translation (
        translation_id TEXT PRIMARY KEY,
        request_id TEXT,
        user_id TEXT NOT NULL,
        platform TEXT NOT NULL,
        instance_id TEXT NOT NULL,
        account_id TEXT NOT NULL,
        conversation_id TEXT NOT NULL,
        message_id TEXT NOT NULL,
        source_text TEXT NOT NULL,
        source_text_hash TEXT NOT NULL,
        source_lang TEXT,
        target_lang TEXT NOT NULL,
        translated_text TEXT NOT NULL,
        provider TEXT,
        mode TEXT NOT NULL,
        context_digest TEXT,
        created_at TEXT NOT NULL
      )
      `,
      `
      CREATE TABLE IF NOT EXISTS conversation_asset (
        asset_local_id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        platform TEXT NOT NULL,
        instance_id TEXT NOT NULL,
        account_id TEXT NOT NULL,
        conversation_id TEXT NOT NULL,
        message_id TEXT,
        kind TEXT NOT NULL,
        mime_type TEXT,
        file_name TEXT,
        size_bytes INTEGER,
        sha256 TEXT,
        source_url TEXT,
        local_staging_path TEXT,
        asset_service_asset_id TEXT,
        object_key TEXT,
        download_url_snapshot TEXT,
        upload_status TEXT NOT NULL,
        created_at TEXT NOT NULL,
        uploaded_at TEXT
      )
      `,
      `
      CREATE TABLE IF NOT EXISTS conversation_message_asset (
        conversation_id TEXT NOT NULL,
        message_id TEXT NOT NULL,
        asset_local_id TEXT NOT NULL,
        sort_order INTEGER NOT NULL,
        PRIMARY KEY (conversation_id, message_id, asset_local_id)
      )
      `,
      `
      CREATE TABLE IF NOT EXISTS conversation_analysis_snapshot (
        analysis_id TEXT PRIMARY KEY,
        scope_type TEXT NOT NULL,
        scope_id TEXT NOT NULL,
        analysis_type TEXT NOT NULL,
        model_id TEXT,
        version TEXT NOT NULL,
        result_json TEXT NOT NULL,
        computed_at TEXT NOT NULL
      )
      `,
      `
      CREATE INDEX IF NOT EXISTS idx_conversation_thread_lookup
      ON conversation_thread (user_id, platform, instance_id, account_id, conversation_id)
      `,
      `
      CREATE INDEX IF NOT EXISTS idx_conversation_thread_recent
      ON conversation_thread (user_id, platform, instance_id, account_id, last_observed_at DESC)
      `,
      `
      CREATE INDEX IF NOT EXISTS idx_conversation_message_event_conversation
      ON conversation_message_event (user_id, platform, instance_id, account_id, conversation_id, occurred_at DESC, seq DESC)
      `,
      `
      CREATE INDEX IF NOT EXISTS idx_conversation_message_event_message
      ON conversation_message_event (user_id, platform, instance_id, account_id, message_id, occurred_at DESC)
      `,
      `
      CREATE INDEX IF NOT EXISTS idx_conversation_message_conversation
      ON conversation_message (user_id, platform, instance_id, account_id, conversation_id, sent_at DESC, message_id DESC)
      `,
      `
      CREATE INDEX IF NOT EXISTS idx_conversation_message_client_message
      ON conversation_message (user_id, platform, instance_id, account_id, client_message_id)
      `,
      `
      CREATE INDEX IF NOT EXISTS idx_conversation_translation_lookup
      ON conversation_translation (user_id, platform, instance_id, account_id, conversation_id, message_id, source_text_hash, target_lang, mode)
      `,
      `
      CREATE INDEX IF NOT EXISTS idx_conversation_translation_recent
      ON conversation_translation (user_id, platform, instance_id, account_id, conversation_id, created_at DESC)
      `,
      `
      CREATE INDEX IF NOT EXISTS idx_conversation_asset_conversation
      ON conversation_asset (user_id, platform, instance_id, account_id, conversation_id, created_at DESC)
      `,
      `
      CREATE INDEX IF NOT EXISTS idx_conversation_asset_upload_status
      ON conversation_asset (user_id, upload_status, created_at DESC)
      `,
      `
      CREATE INDEX IF NOT EXISTS idx_conversation_message_asset_asset
      ON conversation_message_asset (asset_local_id, sort_order)
      `,
      `
      CREATE INDEX IF NOT EXISTS idx_conversation_analysis_scope
      ON conversation_analysis_snapshot (scope_type, scope_id, analysis_type, version, computed_at DESC)
      `
    ]
  },
  {
    version: 2,
    description: 'conversation message delivered text and status fields',
    statements: [
      `
      ALTER TABLE conversation_message
      ADD COLUMN delivered_text TEXT
      `,
      `
      ALTER TABLE conversation_message
      ADD COLUMN delivered_lang TEXT
      `,
      `
      ALTER TABLE conversation_message
      ADD COLUMN translation_status_latest TEXT
      `,
      `
      ALTER TABLE conversation_message
      ADD COLUMN delivery_status_latest TEXT
      `
    ]
  },
  {
    version: 3,
    description: 'conversation translation purpose separation',
    statements: [
      `
      ALTER TABLE conversation_translation
      ADD COLUMN purpose TEXT NOT NULL DEFAULT 'gap_fill'
      `,
      `
      CREATE INDEX IF NOT EXISTS idx_conversation_translation_purpose_lookup
      ON conversation_translation (user_id, platform, instance_id, account_id, conversation_id, purpose, message_id, source_text_hash, target_lang, mode)
      `
    ]
  },
  {
    version: 4,
    description: 'conversation asset crash resume persistence fields',
    statements: [
      `
      ALTER TABLE conversation_asset
      ADD COLUMN resume_status TEXT
      `,
      `
      ALTER TABLE conversation_asset
      ADD COLUMN previous_status TEXT
      `,
      `
      ALTER TABLE conversation_asset
      ADD COLUMN upload_session_id TEXT
      `,
      `
      ALTER TABLE conversation_asset
      ADD COLUMN upload_authorization_id TEXT
      `,
      `
      ALTER TABLE conversation_asset
      ADD COLUMN upload_authorization_expires_at TEXT
      `,
      `
      ALTER TABLE conversation_asset
      ADD COLUMN upload_authorization_consumed_at TEXT
      `
    ]
  },
  {
    version: 5,
    description: 'conversation private sync durable outbox and cursor',
    statements: [
      `
      CREATE TABLE IF NOT EXISTS conversation_private_sync_outbox (
        sync_id TEXT PRIMARY KEY,
        event_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        member_id TEXT NOT NULL,
        tenant_id TEXT NOT NULL,
        platform TEXT NOT NULL,
        account_id TEXT NOT NULL,
        conversation_id TEXT NOT NULL,
        event_type TEXT NOT NULL,
        occurred_at TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        payload_hash TEXT NOT NULL,
        status TEXT NOT NULL,
        attempt_count INTEGER NOT NULL DEFAULT 0,
        confirmation_id TEXT,
        confirmed_at TEXT,
        last_error TEXT,
        next_attempt_at TEXT,
        last_attempt_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(event_id, member_id, tenant_id)
      )
      `,
      `
      CREATE TABLE IF NOT EXISTS conversation_private_sync_cursor (
        scope_key TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        member_id TEXT NOT NULL,
        tenant_id TEXT NOT NULL,
        last_event_id TEXT,
        last_occurred_at TEXT,
        last_synced_at TEXT,
        updated_at TEXT NOT NULL
      )
      `,
      `
      CREATE INDEX IF NOT EXISTS idx_conversation_private_sync_outbox_status
      ON conversation_private_sync_outbox (user_id, status, next_attempt_at, updated_at)
      `,
      `
      CREATE INDEX IF NOT EXISTS idx_conversation_private_sync_outbox_event
      ON conversation_private_sync_outbox (event_id, member_id, tenant_id)
      `,
      `
      CREATE INDEX IF NOT EXISTS idx_conversation_private_sync_cursor_scope
      ON conversation_private_sync_cursor (member_id, tenant_id, updated_at DESC)
      `
    ]
  },
  {
    version: 6,
    description: 'conversation risk mirror dual target outbox',
    statements: [
      `
      CREATE TABLE IF NOT EXISTS conversation_risk_mirror_outbox (
        sync_id TEXT PRIMARY KEY,
        target_type TEXT NOT NULL,
        target_key TEXT NOT NULL,
        event_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        member_id TEXT NOT NULL,
        tenant_id TEXT NOT NULL,
        platform TEXT NOT NULL,
        account_id TEXT NOT NULL,
        conversation_id TEXT NOT NULL,
        event_type TEXT NOT NULL,
        occurred_at TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        payload_hash TEXT NOT NULL,
        status TEXT NOT NULL,
        attempt_count INTEGER NOT NULL DEFAULT 0,
        confirmation_id TEXT,
        confirmed_at TEXT,
        last_error TEXT,
        next_attempt_at TEXT,
        last_attempt_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(target_type, target_key, event_id, member_id, tenant_id)
      )
      `,
      `
      CREATE INDEX IF NOT EXISTS idx_conversation_risk_mirror_outbox_status
      ON conversation_risk_mirror_outbox (user_id, target_type, status, next_attempt_at, updated_at)
      `,
      `
      CREATE INDEX IF NOT EXISTS idx_conversation_risk_mirror_outbox_event
      ON conversation_risk_mirror_outbox (target_type, target_key, event_id, member_id, tenant_id)
      `
    ]
  },
  {
    version: 7,
    description: 'conversation risk mirror backfill runs',
    statements: [
      `
      CREATE TABLE IF NOT EXISTS conversation_risk_mirror_backfill_run (
        run_id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        started_at TEXT NOT NULL,
        ended_at TEXT NOT NULL,
        include_private INTEGER NOT NULL DEFAULT 0,
        trigger_source TEXT NOT NULL,
        status TEXT NOT NULL,
        scanned_count INTEGER NOT NULL DEFAULT 0,
        enqueued_count INTEGER NOT NULL DEFAULT 0,
        skipped_count INTEGER NOT NULL DEFAULT 0,
        existing_count INTEGER NOT NULL DEFAULT 0,
        failed_count INTEGER NOT NULL DEFAULT 0,
        last_occurred_at TEXT,
        last_event_id TEXT,
        last_error TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        completed_at TEXT
      )
      `,
      `
      CREATE INDEX IF NOT EXISTS idx_conversation_risk_mirror_backfill_run_user
      ON conversation_risk_mirror_backfill_run (user_id, status, created_at DESC)
      `
    ]
  },
  {
    version: 8,
    description: 'conversation translation content reuse lookup index',
    statements: [
      `
      CREATE INDEX IF NOT EXISTS idx_conversation_translation_content_reuse
      ON conversation_translation (user_id, platform, instance_id, account_id, conversation_id, purpose, source_text_hash, target_lang, mode, created_at DESC)
      `
    ]
  }
];
