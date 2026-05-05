import path from 'node:path';

export const CONVERSATION_ARCHIVE_STORAGE_VERSION = 1;
export const CONVERSATION_ARCHIVE_RELATIVE_PATH_TEMPLATE = path.join('state', 'conversation-archive.<userId>.sqlite');
export const CONVERSATION_ASSET_STAGING_RELATIVE_PATH_TEMPLATE = path.join('state', 'conversation-asset-staging', '<userId>');
export const CONVERSATION_ARCHIVE_STATE_ROOT_RELATIVE_PATH = 'state';

export const CONVERSATION_ARCHIVE_TABLES = [
  'conversation_thread',
  'conversation_message_event',
  'conversation_message',
  'conversation_translation',
  'conversation_asset',
  'conversation_message_asset',
  'conversation_analysis_snapshot',
  'conversation_private_sync_outbox',
  'conversation_private_sync_cursor',
  'conversation_risk_mirror_outbox',
  'conversation_risk_mirror_backfill_run'
] as const;

function resolveArchiveUserId(userId: string) {
  const normalized = `${userId}`.trim();
  if (!normalized) {
    throw new Error('conversation_archive_user_required');
  }

  return normalized;
}

export function buildConversationArchiveRelativePath(userId: string) {
  const normalizedUserId = resolveArchiveUserId(userId);
  return path.join(CONVERSATION_ARCHIVE_STATE_ROOT_RELATIVE_PATH, `conversation-archive.${normalizedUserId}.sqlite`);
}

export function buildConversationAssetStagingRelativePath(userId: string) {
  const normalizedUserId = resolveArchiveUserId(userId);
  return path.join(CONVERSATION_ARCHIVE_STATE_ROOT_RELATIVE_PATH, 'conversation-asset-staging', normalizedUserId);
}

export function resolveConversationArchiveStorageRootPath(userDataPath: string) {
  const normalizedUserDataPath = `${userDataPath}`.trim();
  if (!normalizedUserDataPath) {
    throw new Error('conversation_archive_user_data_path_required');
  }

  return path.join(normalizedUserDataPath, CONVERSATION_ARCHIVE_STATE_ROOT_RELATIVE_PATH);
}

export function buildConversationArchiveDatabasePath(userDataPath: string, userId: string) {
  return path.join(resolveConversationArchiveStorageRootPath(userDataPath), `conversation-archive.${resolveArchiveUserId(userId)}.sqlite`);
}

export function buildConversationAssetStagingPath(userDataPath: string, userId: string) {
  return path.join(resolveConversationArchiveStorageRootPath(userDataPath), 'conversation-asset-staging', resolveArchiveUserId(userId));
}
