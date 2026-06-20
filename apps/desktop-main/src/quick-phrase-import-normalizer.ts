import type {
  QuickPhraseImportPreviewRowV1,
  QuickPhraseImportPreviewV1,
  QuickPhraseImportRowInputV1
} from '@kt4/contracts';

type LegacyRecord = Record<string, unknown>;

export interface LegacyQuickPhraseImportNormalization {
  rows: QuickPhraseImportRowInputV1[];
  sourceLines: number[];
  ignoredRows: QuickPhraseImportPreviewRowV1[];
  textRows: number;
  imageRows: number;
  detectedFormat: 'legacy_kt_json';
}

function isRecord(value: unknown): value is LegacyRecord {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function normalizeLineBreaks(value: string) {
  return value.replace(/\r\n?/g, '\n');
}

function trimmedString(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function rawString(value: unknown) {
  return typeof value === 'string' ? normalizeLineBreaks(value) : '';
}

function finiteNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function stringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const result = value
    .map((item) => trimmedString(item))
    .filter(Boolean);
  return result.length ? Array.from(new Set(result)) : undefined;
}

function parseJsonRecord(value: string) {
  const trimmed = value.trim();
  if (!trimmed || (trimmed[0] !== '{' && trimmed[0] !== '[')) {
    return null;
  }
  try {
    const parsed = JSON.parse(trimmed);
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function hasLegacyInnerPayloadShape(record: LegacyRecord) {
  return [
    'text',
    'content',
    'remark',
    'files',
    'type',
    'assistantId',
    'vector_id',
    'conversationCount',
    'autoLevel',
    'showPreview',
    'autorun'
  ].some((key) => Object.prototype.hasOwnProperty.call(record, key));
}

function looksLikeLegacyReply(value: unknown) {
  if (!isRecord(value)) {
    return false;
  }
  return Object.prototype.hasOwnProperty.call(value, 'content') &&
    ['remark', 'sort', 'type', 'groupId', 'gmtCreate', 'gmtUpdate', 'id'].some((key) =>
      Object.prototype.hasOwnProperty.call(value, key)
    );
}

function looksLikeLegacyGroup(value: unknown) {
  if (!isRecord(value) || !Array.isArray(value.replyList)) {
    return false;
  }
  if (value.replyList.length === 0) {
    return true;
  }
  return value.replyList.some(looksLikeLegacyReply);
}

function summarizeTitle(content: string) {
  const compact = content.replace(/\s+/g, ' ').trim();
  if (!compact) {
    return '快捷话术';
  }
  return compact.length > 32 ? `${compact.slice(0, 32)}...` : compact;
}

function firstContent(...values: unknown[]) {
  for (const value of values) {
    const content = rawString(value);
    if (content.trim()) {
      return content;
    }
  }
  return '';
}

function firstTitle(...values: unknown[]) {
  for (const value of values) {
    const title = trimmedString(value);
    if (title) {
      return title;
    }
  }
  return '';
}

function mediaFiles(value: unknown) {
  return Array.isArray(value) ? value : [];
}

function buildIgnoredMediaRow(
  line: number,
  title: string,
  group: LegacyRecord,
  reply: LegacyRecord,
  inner: LegacyRecord | null
): QuickPhraseImportPreviewRowV1 {
  return {
    line,
    status: 'ignored',
    reason: '旧版媒体附件缺少可恢复资源',
    phrase: {
      title,
      content: '',
      categoryName: trimmedString(group.name) || undefined,
      categorySortOrder: finiteNumber(group.sort),
      remark: firstTitle(inner?.remark, reply.remark) || undefined,
      titleSource: firstTitle(inner?.remark, reply.remark) ? 'remark' : 'fallback',
      legacyGroupId: trimmedString(group.id) || trimmedString(reply.groupId) || undefined,
      legacyReplyId: trimmedString(reply.id) || trimmedString(inner?.id) || undefined,
      sortOrder: finiteNumber(inner?.sort) ?? finiteNumber(reply.sort)
    }
  };
}

export function normalizeLegacyQuickPhraseImportFile(
  content: string
): LegacyQuickPhraseImportNormalization | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    return null;
  }

  if (!Array.isArray(parsed) || parsed.length === 0 || !parsed.every(looksLikeLegacyGroup)) {
    return null;
  }
  const hasLegacyReply = parsed.some((groupValue) => (
    isRecord(groupValue) &&
    Array.isArray(groupValue.replyList) &&
    groupValue.replyList.some(looksLikeLegacyReply)
  ));
  if (!hasLegacyReply) {
    return null;
  }

  const rows: QuickPhraseImportRowInputV1[] = [];
  const sourceLines: number[] = [];
  const ignoredRows: QuickPhraseImportPreviewRowV1[] = [];
  let textRows = 0;
  let imageRows = 0;
  let sourceLine = 0;

  parsed.forEach((groupValue) => {
    if (!isRecord(groupValue) || !Array.isArray(groupValue.replyList)) {
      return;
    }
    groupValue.replyList.forEach((replyValue) => {
      sourceLine += 1;
      if (!isRecord(replyValue)) {
        return;
      }

      const rawContent = rawString(replyValue.content);
      const parsedInner = parseJsonRecord(rawContent);
      const inner = parsedInner && hasLegacyInnerPayloadShape(parsedInner) ? parsedInner : null;
      const replyType = finiteNumber(inner?.type) ?? finiteNumber(replyValue.type);
      const files = mediaFiles(inner?.files).length ? mediaFiles(inner?.files) : mediaFiles(replyValue.files);
      const contentValue = firstContent(inner?.text, inner?.content, rawContent);
      const title = firstTitle(inner?.remark, replyValue.remark) || summarizeTitle(contentValue);
      const titleSource = firstTitle(inner?.remark, replyValue.remark) ? 'remark' : 'fallback';

      if (replyType === 2 || files.length > 0) {
        imageRows += 1;
        ignoredRows.push(buildIgnoredMediaRow(sourceLine, title, groupValue, replyValue, inner));
        return;
      }

      if (!contentValue.trim()) {
        ignoredRows.push({
          line: sourceLine,
          status: 'ignored',
          reason: '空文本话术已跳过',
          phrase: {
            title,
            content: '',
            categoryName: trimmedString(groupValue.name) || undefined,
            legacyGroupId: trimmedString(groupValue.id) || trimmedString(replyValue.groupId) || undefined,
            legacyReplyId: trimmedString(replyValue.id) || trimmedString(inner?.id) || undefined
          }
        });
        return;
      }

      textRows += 1;
      sourceLines.push(sourceLine);
      rows.push({
        title,
        content: contentValue,
        categoryName: trimmedString(groupValue.name) || undefined,
        categorySortOrder: finiteNumber(groupValue.sort),
        remark: firstTitle(inner?.remark, replyValue.remark) || undefined,
        titleSource,
        legacyGroupId: trimmedString(groupValue.id) || trimmedString(replyValue.groupId) || undefined,
        legacyReplyId: trimmedString(replyValue.id) || trimmedString(inner?.id) || undefined,
        tags: stringArray(inner?.tags),
        sortOrder: finiteNumber(inner?.sort) ?? finiteNumber(replyValue.sort)
      });
    });
  });

  return {
    rows,
    sourceLines,
    ignoredRows,
    textRows,
    imageRows,
    detectedFormat: 'legacy_kt_json'
  };
}

export function mergeLegacyQuickPhraseImportPreview(
  preview: QuickPhraseImportPreviewV1,
  normalized: LegacyQuickPhraseImportNormalization
): QuickPhraseImportPreviewV1 {
  const ignoredRows = normalized.ignoredRows;
  const previewRows = preview.rows.map((row, index) => ({
    ...row,
    line: normalized.sourceLines[index] ?? row.line
  }));
  return {
    ...preview,
    detectedFormat: normalized.detectedFormat,
    summary: {
      ...preview.summary,
      totalRows: normalized.textRows + ignoredRows.length,
      textRows: normalized.textRows,
      imageRows: normalized.imageRows || preview.summary.imageRows,
      ignoredRows: (preview.summary.ignoredRows ?? 0) + ignoredRows.length,
      skippedRows: (preview.summary.skippedRows ?? 0) + ignoredRows.length
    },
    rows: [...previewRows, ...ignoredRows].sort((left, right) => left.line - right.line)
  };
}

export function createIgnoredOnlyLegacyQuickPhraseImportPreview(
  normalized: LegacyQuickPhraseImportNormalization
): QuickPhraseImportPreviewV1 {
  const now = new Date().toISOString();
  return {
    id: `legacy-quick-phrase-import-${Date.now()}`,
    status: 'previewed',
    detectedFormat: normalized.detectedFormat,
    summary: {
      totalRows: normalized.ignoredRows.length,
      validRows: 0,
      duplicateRows: 0,
      errorRows: 0,
      ignoredRows: normalized.ignoredRows.length,
      skippedRows: normalized.ignoredRows.length,
      textRows: normalized.textRows,
      imageRows: normalized.imageRows
    },
    rows: normalized.ignoredRows,
    createdAt: now
  };
}
