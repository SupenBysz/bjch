import path from 'node:path';
import type { ConversationAssetRecord } from './conversation-asset-runtime';

export interface ConversationAssetStagingPlan {
  relativeDirectoryPath: string;
  absoluteDirectoryPath: string;
  fileName: string;
  absoluteFilePath: string;
  extension: string;
}

const MIME_EXTENSION_MAP: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'audio/ogg': 'ogg',
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'audio/wav': 'wav',
  'audio/webm': 'webm',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'application/pdf': 'pdf',
  'application/zip': 'zip',
  'text/plain': 'txt',
  'application/json': 'json'
};

function sanitizeSegment(value: string | null | undefined, fallback: string) {
  const normalized = `${value ?? ''}`
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[_\-.]+|[_\-.]+$/g, '');

  if (!normalized) {
    return fallback;
  }

  return normalized.slice(0, 80);
}

function sanitizeBaseName(value: string | null | undefined) {
  const normalized = `${value ?? ''}`
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[_\-.]+|[_\-.]+$/g, '');

  if (!normalized) {
    return 'asset';
  }

  return normalized.slice(0, 48);
}

function normalizeExtension(value: string | null | undefined) {
  const normalized = `${value ?? ''}`
    .trim()
    .replace(/^\.+/, '')
    .toLowerCase();

  if (!normalized || !/^[a-z0-9]{1,12}$/.test(normalized)) {
    return null;
  }

  return normalized;
}

function readExtensionFromPathLike(value: string | null | undefined) {
  const normalized = `${value ?? ''}`.trim();
  if (!normalized) {
    return null;
  }

  try {
    if (/^https?:\/\//i.test(normalized)) {
      const url = new URL(normalized);
      return normalizeExtension(path.extname(url.pathname));
    }
  } catch {
    return null;
  }

  return normalizeExtension(path.extname(normalized));
}

export function resolveConversationAssetStagingExtension(record: ConversationAssetRecord) {
  return (
    readExtensionFromPathLike(record.fileName) ??
    readExtensionFromPathLike(record.sourceUrl) ??
    MIME_EXTENSION_MAP[`${record.mimeType ?? ''}`.trim().toLowerCase()] ??
    'bin'
  );
}

export function buildConversationAssetStagingPlan(
  stagingRootPath: string,
  record: ConversationAssetRecord
): ConversationAssetStagingPlan {
  const normalizedRoot = `${stagingRootPath ?? ''}`.trim();
  if (!normalizedRoot) {
    throw new Error('conversation_asset_staging_root_required');
  }

  const relativeDirectoryPath = path.join(
    sanitizeSegment(record.platform, 'unknown-platform'),
    sanitizeSegment(record.instanceId, 'unknown-instance'),
    sanitizeSegment(record.accountId, 'unknown-account'),
    sanitizeSegment(record.conversationId, 'unknown-conversation')
  );

  const extension = resolveConversationAssetStagingExtension(record);
  const assetStem = sanitizeSegment(record.assetLocalId, 'asset');
  const preferredBaseName = sanitizeBaseName(path.basename(`${record.fileName ?? ''}`.trim(), path.extname(`${record.fileName ?? ''}`.trim())));
  const fileName =
    preferredBaseName.toLowerCase() === assetStem.toLowerCase()
      ? `${assetStem}.${extension}`
      : `${assetStem}-${preferredBaseName}.${extension}`;
  const absoluteDirectoryPath = path.join(normalizedRoot, relativeDirectoryPath);

  return {
    relativeDirectoryPath,
    absoluteDirectoryPath,
    fileName,
    absoluteFilePath: path.join(absoluteDirectoryPath, fileName),
    extension
  };
}
