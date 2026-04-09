import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ConversationAssetRecord } from './conversation-asset-runtime';

export interface ConversationAssetLocalCaptureResult {
  captured: boolean;
  sourceKind: 'none' | 'file' | 'data_url';
  targetPath: string;
}

function decodeConversationAssetDataUrl(input: string): Buffer | null {
  const match = input.match(/^data:([^;,]+)?(?:;charset=[^;,]+)?(;base64)?,(.*)$/is);
  if (!match) {
    return null;
  }

  const payload = match[3] ?? '';
  if (match[2]) {
    try {
      return Buffer.from(payload, 'base64');
    } catch {
      return null;
    }
  }

  try {
    return Buffer.from(decodeURIComponent(payload), 'utf8');
  } catch {
    return null;
  }
}

function resolveConversationAssetLocalSourcePath(record: ConversationAssetRecord): string | null {
  const sourceUrl = `${record.sourceUrl ?? ''}`.trim();
  if (!sourceUrl) {
    return null;
  }

  if (sourceUrl.startsWith('file://')) {
    try {
      return fileURLToPath(sourceUrl);
    } catch {
      return null;
    }
  }

  if (path.isAbsolute(sourceUrl)) {
    return sourceUrl;
  }

  return null;
}

export function resolveConversationAssetLocalCaptureSourceKind(
  record: ConversationAssetRecord
): ConversationAssetLocalCaptureResult['sourceKind'] {
  const sourceUrl = `${record.sourceUrl ?? ''}`.trim();
  if (!sourceUrl) {
    return 'none';
  }

  if (sourceUrl.startsWith('data:')) {
    return decodeConversationAssetDataUrl(sourceUrl) ? 'data_url' : 'none';
  }

  return resolveConversationAssetLocalSourcePath(record) ? 'file' : 'none';
}

export async function captureConversationAssetLocally(
  record: ConversationAssetRecord,
  targetPath: string
): Promise<ConversationAssetLocalCaptureResult> {
  const normalizedTargetPath = `${targetPath ?? ''}`.trim();
  if (!normalizedTargetPath) {
    return {
      captured: false,
      sourceKind: 'none',
      targetPath: normalizedTargetPath
    };
  }

  const sourceUrl = `${record.sourceUrl ?? ''}`.trim();
  const localSourcePath = resolveConversationAssetLocalSourcePath(record);
  const dataUrlBuffer = sourceUrl.startsWith('data:')
    ? decodeConversationAssetDataUrl(sourceUrl)
    : null;

  if (!localSourcePath && !dataUrlBuffer) {
    return {
      captured: false,
      sourceKind: 'none',
      targetPath: normalizedTargetPath
    };
  }

  await mkdir(path.dirname(normalizedTargetPath), { recursive: true });

  if (dataUrlBuffer) {
    await writeFile(normalizedTargetPath, dataUrlBuffer);
    return {
      captured: true,
      sourceKind: 'data_url',
      targetPath: normalizedTargetPath
    };
  }

  if (!localSourcePath) {
    return {
      captured: false,
      sourceKind: 'none',
      targetPath: normalizedTargetPath
    };
  }

  if (path.resolve(localSourcePath) !== path.resolve(normalizedTargetPath)) {
    await copyFile(localSourcePath, normalizedTargetPath);
  }

  return {
    captured: true,
    sourceKind: 'file',
    targetPath: normalizedTargetPath
  };
}
