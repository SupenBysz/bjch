import path from 'node:path';

export const CONVERSATION_ARCHIVE_STORAGE_VERSION = 1;
export const CONVERSATION_ARCHIVE_RELATIVE_PATH_TEMPLATE = path.join('state', 'conversation-archive.<userId>.sqlite');
export const CONVERSATION_ASSET_STAGING_RELATIVE_PATH_TEMPLATE = path.join('state', 'conversation-asset-staging', '<userId>');

export const CONVERSATION_ARCHIVE_TABLES = [
  'conversation_thread',
  'conversation_message_event',
  'conversation_message',
  'conversation_translation',
  'conversation_asset',
  'conversation_message_asset',
  'conversation_analysis_snapshot'
] as const;

export function buildConversationArchiveRelativePath(userId: string) {
  return path.join('state', `conversation-archive.${userId}.sqlite`);
}

export function buildConversationAssetStagingRelativePath(userId: string) {
  return path.join('state', 'conversation-asset-staging', userId);
}
