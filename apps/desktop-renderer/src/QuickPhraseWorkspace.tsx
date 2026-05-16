import { isChineseDesktopUiLocale } from './i18n/locales';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Divider,
  Group,
  Paper,
  ScrollArea,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Textarea,
  TextInput,
  Title,
  UnstyledButton
} from '@mantine/core';
import {
  IconChevronDown,
  IconChevronRight,
  IconChevronUp,
  IconEdit,
  IconFileExport,
  IconFileImport,
  IconFolderPlus,
  IconPlus,
  IconTrash
} from '@tabler/icons-react';
import type {
  CreateQuickPhraseRequestV1,
  QuickPhraseCapabilitySnapshotV1,
  QuickPhraseCategoryV1,
  QuickPhraseImportPreviewV1,
  QuickPhraseImportRowInputV1,
  QuickPhraseListResponseV1,
  QuickPhraseStatusV1,
  QuickPhraseV1,
  UpdateQuickPhraseRequestV1
} from '@kt4/contracts';
import type { Locale } from './components/shared/platform-port-dialog';
import type { DesktopWindowTheme } from './components/shared/window-appearance';
import {
  ThemedModal,
  themedComboboxProps,
  themedFieldClassNames,
  themedSelectClassNames
} from './components/shared/themed-mantine';
import {
  isQuickPhraseReadable,
  isQuickPhraseWritable,
  normalizeQuickPhraseError,
  quickPhraseClient,
  shouldUseQuickPhraseCachedView
} from './quickPhraseClient';

interface QuickPhraseWorkspaceProps {
  locale: Locale;
  platform?: string | null;
  capability?: QuickPhraseCapabilitySnapshotV1 | null;
  theme: DesktopWindowTheme;
}

type QuickPhraseEditorMode = 'idle' | 'create' | 'edit';
type QuickPhraseCategoryEditorMode = 'idle' | 'create' | 'rename';
type TreeCategoryKey = string;

interface QuickPhraseDraft {
  title: string;
  content: string;
  categoryId: string;
  tagsText: string;
  platformScopeText: string;
  variablesText: string;
  status: QuickPhraseStatusV1;
}

interface TreeSection {
  key: TreeCategoryKey;
  category: QuickPhraseCategoryV1 | null;
  label: string;
  phrases: QuickPhraseV1[];
  sortOrder: number;
}

const QUICK_PHRASE_PAGE_LIMIT = 200;
const UNCATEGORIZED_KEY = '__uncategorized__';
const quickPhraseModalClassNames = {
  overlay: 'quick-phrase-modal-overlay',
  content: 'quick-phrase-modal-content',
  header: 'quick-phrase-modal-header',
  title: 'quick-phrase-modal-title',
  close: 'quick-phrase-modal-close',
  body: 'quick-phrase-modal-shell'
};

function buildEmptyDraft(categoryId = ''): QuickPhraseDraft {
  return {
    title: '',
    content: '',
    categoryId,
    tagsText: '',
    platformScopeText: 'all',
    variablesText: '',
    status: 'enabled'
  };
}

function splitLooseList(value: string) {
  return value
    .split(/[,\n;，；|]/g)
    .map((item) => item.trim())
    .filter(Boolean)
    .filter((item, index, array) => array.indexOf(item) === index);
}

function joinLooseList(value: string[] | undefined, fallback = '') {
  return Array.isArray(value) && value.length ? value.join(', ') : fallback;
}

function buildDraftFromPhrase(phrase: QuickPhraseV1): QuickPhraseDraft {
  return {
    title: phrase.title,
    content: phrase.content,
    categoryId: phrase.categoryId ?? '',
    tagsText: joinLooseList(phrase.tags),
    platformScopeText: joinLooseList(phrase.platformScope, 'all'),
    variablesText: joinLooseList(phrase.variables),
    status: phrase.status
  };
}

function normalizePhrasePayload(draft: QuickPhraseDraft): CreateQuickPhraseRequestV1 {
  return {
    categoryId: draft.categoryId || null,
    title: draft.title.trim(),
    content: draft.content.trim(),
    tags: splitLooseList(draft.tagsText),
    platformScope: splitLooseList(draft.platformScopeText),
    variables: splitLooseList(draft.variablesText),
    status: draft.status
  };
}

function formatCapabilityLabel(
  capability: QuickPhraseCapabilitySnapshotV1 | null,
  locale: Locale
) {
  const status = capability?.status ?? 'disabled';
  const zh: Record<string, string> = {
    enabled: '可用',
    read_only: '只读',
    degraded: '缓存视图',
    disabled: '已停用',
    uninstalled: '未安装'
  };
  const en: Record<string, string> = {
    enabled: 'Enabled',
    read_only: 'Read only',
    degraded: 'Cached',
    disabled: 'Disabled',
    uninstalled: 'Uninstalled'
  };
  return isChineseDesktopUiLocale(locale) ? zh[status] ?? status : en[status] ?? status;
}

function formatCapabilityHint(
  capability: QuickPhraseCapabilitySnapshotV1 | null,
  locale: Locale
) {
  switch (capability?.status) {
    case 'enabled':
      return isChineseDesktopUiLocale(locale) ? '可以管理个人快捷话术库。' : 'Personal quick phrases are manageable.';
    case 'read_only':
      return isChineseDesktopUiLocale(locale)
        ? '当前为只读状态，可以查询和导出，不能新增、编辑、删除、排序或导入。'
        : 'Read-only mode. Query and export are available; writes, reorder, and import are blocked.';
    case 'degraded':
      return isChineseDesktopUiLocale(locale)
        ? '服务暂不可用，当前只展示会话缓存，并禁止写操作。'
        : 'Service is unavailable. Showing session cache only and blocking writes.';
    case 'uninstalled':
      return isChineseDesktopUiLocale(locale) ? '快捷话术能力未安装。' : 'Quick phrase capability is not installed.';
    case 'disabled':
    default:
      return isChineseDesktopUiLocale(locale) ? '快捷话术能力已停用。' : 'Quick phrase capability is disabled.';
  }
}

function resolveCategoryLabel(categories: QuickPhraseCategoryV1[], categoryId?: string, locale: Locale = 'zh-CN') {
  if (!categoryId) {
    return isChineseDesktopUiLocale(locale) ? '未分类' : 'Uncategorized';
  }
  return categories.find((category) => category.id === categoryId)?.name ?? (isChineseDesktopUiLocale(locale) ? '未分类' : 'Uncategorized');
}

function resolveTreeKey(categoryId?: string | null) {
  return categoryId?.trim() || UNCATEGORIZED_KEY;
}

function buildCsvCell(value: unknown) {
  const text = Array.isArray(value) ? value.join('|') : `${value ?? ''}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function buildExportCsv(items: QuickPhraseV1[]) {
  const headers = ['categoryName', 'title', 'content', 'tags', 'platformScope', 'variables', 'status'];
  const rows = items.map((item) => [
    item.categoryName ?? '',
    item.title,
    item.content,
    item.tags,
    item.platformScope,
    item.variables,
    item.status
  ]);
  return [headers, ...rows].map((row) => row.map(buildCsvCell).join(',')).join('\n');
}

function downloadTextFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function parseCsvLine(line: string) {
  const cells: string[] = [];
  let current = '';
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const next = line[index + 1];
    if (char === '"' && quoted && next === '"') {
      current += '"';
      index += 1;
      continue;
    }
    if (char === '"') {
      quoted = !quoted;
      continue;
    }
    if (char === ',' && !quoted) {
      cells.push(current.trim());
      current = '';
      continue;
    }
    current += char;
  }
  cells.push(current.trim());
  return cells;
}

function parseImportRows(text: string): QuickPhraseImportRowInputV1[] {
  const trimmed = text.trim();
  if (!trimmed) {
    return [];
  }

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed) as QuickPhraseImportRowInputV1[] | { rows?: QuickPhraseImportRowInputV1[] };
    return Array.isArray(parsed) ? parsed : Array.isArray(parsed.rows) ? parsed.rows : [];
  }

  const lines = trimmed.split(/\r?\n/g).filter(Boolean);
  const headers = parseCsvLine(lines[0]).map((header) => header.trim());
  return lines.slice(1).map((line) => {
    const cells = parseCsvLine(line);
    const record = Object.fromEntries(headers.map((header, index) => [header, cells[index] ?? '']));
    return {
      categoryName: record.categoryName || record.category || undefined,
      title: record.title ?? '',
      content: record.content ?? '',
      tags: splitLooseList(record.tags ?? ''),
      platformScope: splitLooseList(record.platformScope ?? record.platforms ?? ''),
      variables: splitLooseList(record.variables ?? ''),
      status: record.status === 'disabled' ? 'disabled' : 'enabled'
    };
  });
}

function buildTreeSections(
  categories: QuickPhraseCategoryV1[],
  phrases: QuickPhraseV1[],
  locale: Locale,
  options: { searching: boolean }
): TreeSection[] {
  const phraseMap = new Map<TreeCategoryKey, QuickPhraseV1[]>();
  for (const phrase of phrases) {
    const key = resolveTreeKey(phrase.categoryId);
    phraseMap.set(key, [...(phraseMap.get(key) ?? []), phrase]);
  }

  const sections: TreeSection[] = categories
    .map((category) => ({
      key: category.id,
      category,
      label: category.name,
      phrases: phraseMap.get(category.id) ?? [],
      sortOrder: category.sortOrder
    }))
    .filter((section) => !options.searching || section.phrases.length > 0);

  const uncategorized = phraseMap.get(UNCATEGORIZED_KEY) ?? [];
  if (uncategorized.length || !options.searching) {
    sections.push({
      key: UNCATEGORIZED_KEY,
      category: null,
      label: isChineseDesktopUiLocale(locale) ? '未分类' : 'Uncategorized',
      phrases: uncategorized,
      sortOrder: Number.MAX_SAFE_INTEGER
    });
  }

  for (const [key, items] of phraseMap.entries()) {
    if (key === UNCATEGORIZED_KEY || categories.some((category) => category.id === key)) {
      continue;
    }
    sections.push({
      key,
      category: null,
      label: items[0]?.categoryName || (isChineseDesktopUiLocale(locale) ? '未知分类' : 'Unknown Category'),
      phrases: items,
      sortOrder: Number.MAX_SAFE_INTEGER - 1
    });
  }

  return sections.sort((left, right) => left.sortOrder - right.sortOrder || left.label.localeCompare(right.label));
}

export function QuickPhraseWorkspace({
  locale,
  platform,
  capability: outerCapability,
  theme
}: QuickPhraseWorkspaceProps) {
  const [capability, setCapability] = useState<QuickPhraseCapabilitySnapshotV1 | null>(outerCapability ?? null);
  const [categories, setCategories] = useState<QuickPhraseCategoryV1[]>([]);
  const [phraseList, setPhraseList] = useState<QuickPhraseListResponseV1 | null>(null);
  const [statusFilter, setStatusFilter] = useState<'enabled' | 'disabled' | 'all'>('enabled');
  const [platformFilter, setPlatformFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategoryIds, setExpandedCategoryIds] = useState<Set<TreeCategoryKey>>(() => new Set());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categoryEditorMode, setCategoryEditorMode] = useState<QuickPhraseCategoryEditorMode>('idle');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [categoryNameDraft, setCategoryNameDraft] = useState('');
  const [editorMode, setEditorMode] = useState<QuickPhraseEditorMode>('idle');
  const [selectedPhraseId, setSelectedPhraseId] = useState<string | null>(null);
  const [draft, setDraft] = useState<QuickPhraseDraft>(() => buildEmptyDraft());
  const [importPreview, setImportPreview] = useState<QuickPhraseImportPreviewV1 | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const requestSeqRef = useRef(0);
  const initialTreeAutoExpandedRef = useRef(false);
  const readable = isQuickPhraseReadable(capability);
  const writable = isQuickPhraseWritable(capability);
  const cachedView = shouldUseQuickPhraseCachedView(capability);
  const phrases = phraseList?.items ?? [];
  const treeSections = useMemo(
    () => buildTreeSections(categories, phrases, locale, { searching: Boolean(searchQuery) }),
    [categories, locale, phrases, searchQuery]
  );
  const treeCategoryIds = treeSections.map((section) => section.key);
  const canReorder = writable && !searchQuery && statusFilter === 'all' && !platformFilter && phrases.length > 1;
  const categoryOptions = [
    { value: '', label: isChineseDesktopUiLocale(locale) ? '未分类' : 'Uncategorized' },
    ...categories.map((category) => ({ value: category.id, label: category.name }))
  ];

  useEffect(() => {
    if (outerCapability) {
      setCapability(outerCapability);
    }
  }, [outerCapability]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery(searchInput.trim());
    }, 320);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    quickPhraseClient
      .getCapability()
      .then((snapshot) => {
        if (active) {
          setCapability(snapshot);
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(normalizeQuickPhraseError(loadError));
        }
      });

    const off = quickPhraseClient.onCapabilityChanged((snapshot) => {
      setCapability(snapshot);
      if (snapshot.status === 'disabled' || snapshot.status === 'uninstalled') {
        setLoading(false);
      }
      if (snapshot.readOnly) {
        setEditorMode((current) => (current === 'create' ? 'idle' : current));
        setCategoryEditorMode('idle');
      }
    });

    return () => {
      active = false;
      off();
    };
  }, []);

  useEffect(() => {
    const shouldAutoExpandInitialTree =
      !initialTreeAutoExpandedRef.current && treeSections.some((section) => section.phrases.length > 0);
    if (!searchQuery && !shouldAutoExpandInitialTree) {
      return;
    }

    setExpandedCategoryIds((current) => {
      const next = new Set(current);
      for (const section of treeSections) {
        if (searchQuery || section.phrases.length > 0) {
          next.add(section.key);
        }
      }
      return next;
    });

    if (shouldAutoExpandInitialTree) {
      initialTreeAutoExpandedRef.current = true;
    }
  }, [searchQuery, treeCategoryIds.join('|'), treeSections]);

  async function loadData(reason = 'manual') {
    if (!readable) {
      return;
    }
    const requestId = requestSeqRef.current + 1;
    requestSeqRef.current = requestId;
    setLoading(true);
    setError(null);
    try {
      const [categoryResult, phraseResult] = await Promise.all([
        quickPhraseClient.listCategories(),
        quickPhraseClient.listPhrases({
          q: searchQuery || undefined,
          status: statusFilter === 'all' ? undefined : statusFilter,
          platform: platformFilter || undefined,
          limit: QUICK_PHRASE_PAGE_LIMIT,
          offset: 0
        })
      ]);
      if (requestSeqRef.current !== requestId) {
        return;
      }
      setCategories(categoryResult.items ?? []);
      setPhraseList(phraseResult);
    } catch (loadError) {
      if (requestSeqRef.current === requestId) {
        setError(normalizeQuickPhraseError(loadError));
      }
    } finally {
      if (requestSeqRef.current === requestId) {
        setLoading(false);
      }
    }
    void reason;
  }

  useEffect(() => {
    if (!readable) {
      return;
    }
    void loadData('filters');
  }, [readable, searchQuery, statusFilter, platformFilter]);

  function openCategoryCreateModal() {
    if (!writable) {
      setError(formatCapabilityHint(capability, locale));
      return;
    }
    setEditingCategoryId(null);
    setCategoryNameDraft('');
    setCategoryEditorMode('create');
  }

  function openCategoryRenameModal(category: QuickPhraseCategoryV1) {
    if (!writable) {
      return;
    }
    setEditingCategoryId(category.id);
    setCategoryNameDraft(category.name);
    setCategoryEditorMode('rename');
  }

  async function handleSaveCategory() {
    const name = categoryNameDraft.trim();
    if (!writable || !name) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (categoryEditorMode === 'rename' && editingCategoryId) {
        await quickPhraseClient.updateCategory(editingCategoryId, { name });
      } else {
        await quickPhraseClient.createCategory({ name });
      }
      setCategoryEditorMode('idle');
      setEditingCategoryId(null);
      setCategoryNameDraft('');
      await loadData('category-save');
    } catch (categoryError) {
      setError(normalizeQuickPhraseError(categoryError));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteCategory(category: QuickPhraseCategoryV1) {
    if (!writable) {
      return;
    }
    const confirmed = window.confirm(
      isChineseDesktopUiLocale(locale)
        ? `确认删除分类「${category.name}」？分类下的话术会转为未分类。`
        : `Delete category "${category.name}"? Its phrases will become uncategorized.`
    );
    if (!confirmed) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await quickPhraseClient.deleteCategory(category.id);
      await loadData('category-delete');
    } catch (categoryError) {
      setError(normalizeQuickPhraseError(categoryError));
    } finally {
      setSaving(false);
    }
  }

  function beginCreatePhrase(categoryId = '') {
    if (!writable) {
      setError(formatCapabilityHint(capability, locale));
      return;
    }
    setSelectedPhraseId(null);
    setDraft(buildEmptyDraft(categoryId === UNCATEGORIZED_KEY ? '' : categoryId));
    setEditorMode('create');
  }

  function beginEditPhrase(phrase: QuickPhraseV1) {
    setSelectedPhraseId(phrase.id);
    setDraft(buildDraftFromPhrase(phrase));
    setEditorMode('edit');
  }

  async function handleSavePhrase() {
    if (!writable) {
      setError(formatCapabilityHint(capability, locale));
      return;
    }
    const payload = normalizePhrasePayload(draft);
    if (!payload.title || !payload.content) {
      setError(isChineseDesktopUiLocale(locale) ? '标题和内容不能为空' : 'Title and content are required');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (editorMode === 'edit' && selectedPhraseId) {
        await quickPhraseClient.updatePhrase(selectedPhraseId, payload as UpdateQuickPhraseRequestV1);
      } else {
        await quickPhraseClient.createPhrase(payload);
      }
      setEditorMode('idle');
      setSelectedPhraseId(null);
      setDraft(buildEmptyDraft());
      await loadData('save');
    } catch (saveError) {
      setError(normalizeQuickPhraseError(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeletePhrase(phrase: QuickPhraseV1) {
    if (!writable) {
      setError(formatCapabilityHint(capability, locale));
      return;
    }
    const confirmed = window.confirm(
      isChineseDesktopUiLocale(locale) ? `确认删除「${phrase.title}」？` : `Delete "${phrase.title}"?`
    );
    if (!confirmed) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await quickPhraseClient.deletePhrase(phrase.id);
      if (selectedPhraseId === phrase.id) {
        setSelectedPhraseId(null);
        setEditorMode('idle');
      }
      await loadData('delete');
    } catch (deleteError) {
      setError(normalizeQuickPhraseError(deleteError));
    } finally {
      setSaving(false);
    }
  }

  async function handleMovePhrase(section: TreeSection, phrase: QuickPhraseV1, delta: -1 | 1) {
    if (!canReorder || !phraseList) {
      return;
    }
    const groupItems = section.phrases;
    const index = groupItems.findIndex((item) => item.id === phrase.id);
    const targetIndex = index + delta;
    if (index < 0 || targetIndex < 0 || targetIndex >= groupItems.length) {
      return;
    }
    const reorderedGroupItems = [...groupItems];
    const [moved] = reorderedGroupItems.splice(index, 1);
    reorderedGroupItems.splice(targetIndex, 0, moved);
    const reorderedGroupIds = reorderedGroupItems.map((item) => item.id);
    const reorderedGroupIdSet = new Set(reorderedGroupIds);
    const replacementItems = [...reorderedGroupItems];
    const nextItems = phraseList.items.map((item) => (
      reorderedGroupIdSet.has(item.id) ? replacementItems.shift() ?? item : item
    ));
    setPhraseList({ ...phraseList, items: nextItems });
    setSaving(true);
    setError(null);
    try {
      await quickPhraseClient.reorderPhrases({ phraseIds: reorderedGroupIds });
      await loadData('reorder');
    } catch (moveError) {
      setError(normalizeQuickPhraseError(moveError));
      await loadData('reorder-rollback');
    } finally {
      setSaving(false);
    }
  }

  async function handleImportFile(file: File | null | undefined) {
    if (!file || !writable) {
      return;
    }
    setSaving(true);
    setError(null);
    setImportPreview(null);
    try {
      const text = await file.text();
      const rows = parseImportRows(text);
      if (!rows.length) {
        throw new Error(isChineseDesktopUiLocale(locale) ? '没有解析到可导入行' : 'No import rows parsed');
      }
      const preview = await quickPhraseClient.previewImport({ rows });
      setImportPreview(preview);
    } catch (importError) {
      setError(normalizeQuickPhraseError(importError));
    } finally {
      setSaving(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  async function handleCommitImport() {
    if (!writable || !importPreview?.id) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const result = await quickPhraseClient.commitImport(importPreview.id);
      setImportPreview(result);
      await loadData('import-commit');
    } catch (commitError) {
      setError(normalizeQuickPhraseError(commitError));
    } finally {
      setSaving(false);
    }
  }

  async function handleExport(format: 'json' | 'csv') {
    if (!readable || cachedView) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const result = await quickPhraseClient.exportPhrases();
      const timestamp = result.generatedAt.replace(/[:.]/g, '-');
      if (format === 'json') {
        downloadTextFile(
          `quick-phrases-${timestamp}.json`,
          JSON.stringify(result, null, 2),
          'application/json;charset=utf-8'
        );
      } else {
        downloadTextFile(
          `quick-phrases-${timestamp}.csv`,
          buildExportCsv(result.items),
          'text/csv;charset=utf-8'
        );
      }
    } catch (exportError) {
      setError(normalizeQuickPhraseError(exportError));
    } finally {
      setSaving(false);
    }
  }

  function toggleCategory(key: TreeCategoryKey) {
    setExpandedCategoryIds((current) => {
      const next = new Set(current);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  function expandAll() {
    setExpandedCategoryIds(new Set(treeCategoryIds));
  }

  function collapseAll() {
    setExpandedCategoryIds(new Set());
  }

  return (
    <Box className="quick-phrase-workspace" data-window-theme={theme}>
      <Paper withBorder p="md" className="quick-phrase-hero">
        <Group justify="space-between" align="flex-start" wrap="nowrap">
          <Box>
            <Title order={3}>{isChineseDesktopUiLocale(locale) ? '快捷话术管理' : 'Quick Phrases'}</Title>
            <Text c="dimmed" mt={6}>
              {isChineseDesktopUiLocale(locale)
                ? '以树列表管理个人话术库、分类、导入导出和平台适用范围。'
                : 'Manage personal phrases, categories, imports, exports, and platform scope in a tree list.'}
            </Text>
          </Box>
          <Stack gap={6} align="flex-end">
            <Badge color={capability?.status === 'enabled' ? 'green' : capability?.status === 'degraded' ? 'yellow' : 'gray'}>
              {formatCapabilityLabel(capability, locale)}
            </Badge>
          </Stack>
        </Group>
      </Paper>

      {error ? (
        <Box className="quick-phrase-feedback" data-tone="error">
          <Text size="sm">{error}</Text>
        </Box>
      ) : null}

      <Paper withBorder p={0} className="quick-phrase-tree-panel">
        <Stack gap={0} h="100%">
          <Group justify="space-between" align="center" gap="sm" className="quick-phrase-tree-toolbar">
            <SimpleGrid cols={{ base: 1, md: 3 }} spacing="sm" className="quick-phrase-tree-filters">
              <TextInput
                classNames={themedFieldClassNames}
                value={searchInput}
                onChange={(event) => setSearchInput(event.currentTarget.value)}
                placeholder={isChineseDesktopUiLocale(locale) ? '搜索标题、内容或标签' : 'Search title, content, or tags'}
              />
              <Select
                classNames={themedSelectClassNames}
                comboboxProps={themedComboboxProps}
                value={statusFilter}
                onChange={(value) => setStatusFilter((value as 'enabled' | 'disabled' | 'all') ?? 'enabled')}
                data={[
                  { value: 'enabled', label: isChineseDesktopUiLocale(locale) ? '启用' : 'Enabled' },
                  { value: 'disabled', label: isChineseDesktopUiLocale(locale) ? '停用' : 'Disabled' },
                  { value: 'all', label: isChineseDesktopUiLocale(locale) ? '全部状态' : 'All statuses' }
                ]}
              />
              <TextInput
                classNames={themedFieldClassNames}
                value={platformFilter}
                onChange={(event) => setPlatformFilter(event.currentTarget.value)}
                placeholder={
                  platform
                    ? isChineseDesktopUiLocale(locale)
                      ? `平台范围，例如 ${platform}`
                      : `Platform, e.g. ${platform}`
                    : isChineseDesktopUiLocale(locale)
                      ? '平台范围，例如 telegram'
                      : 'Platform, e.g. telegram'
                }
              />
            </SimpleGrid>
            <Group gap="xs" wrap="wrap" justify="flex-end">
              <Button size="xs" variant="subtle" onClick={expandAll}>{isChineseDesktopUiLocale(locale) ? '展开全部' : 'Expand'}</Button>
              <Button size="xs" variant="subtle" onClick={collapseAll}>{isChineseDesktopUiLocale(locale) ? '收起全部' : 'Collapse'}</Button>
              <Button size="xs" variant="light" disabled={!readable || cachedView || saving} leftSection={<IconFileExport size={14} />} onClick={() => void handleExport('json')}>
                JSON
              </Button>
              <Button size="xs" variant="light" disabled={!readable || cachedView || saving} onClick={() => void handleExport('csv')}>
                CSV
              </Button>
              {writable ? (
                <>
                  <Button size="xs" variant="light" leftSection={<IconFolderPlus size={14} />} disabled={saving} onClick={openCategoryCreateModal}>
                    {isChineseDesktopUiLocale(locale) ? '新增分类' : 'New Category'}
                  </Button>
                  <input
                    ref={fileInputRef}
                    hidden
                    type="file"
                    accept=".csv,.json,application/json,text/csv"
                    onChange={(event) => void handleImportFile(event.currentTarget.files?.[0])}
                  />
                  <Button size="xs" variant="light" leftSection={<IconFileImport size={14} />} disabled={saving} onClick={() => fileInputRef.current?.click()}>
                    {isChineseDesktopUiLocale(locale) ? '导入' : 'Import'}
                  </Button>
                  <Button size="xs" leftSection={<IconPlus size={14} />} disabled={saving} onClick={() => beginCreatePhrase()}>
                    {isChineseDesktopUiLocale(locale) ? '新增话术' : 'New Phrase'}
                  </Button>
                </>
              ) : null}
            </Group>
          </Group>

          <Box className="quick-phrase-tree-head" role="row">
            <Text>{isChineseDesktopUiLocale(locale) ? '名称 / 内容' : 'Name / Content'}</Text>
            <Text>{isChineseDesktopUiLocale(locale) ? '平台' : 'Platform'}</Text>
            <Text>{isChineseDesktopUiLocale(locale) ? '标签' : 'Tags'}</Text>
            <Text>{isChineseDesktopUiLocale(locale) ? '状态' : 'Status'}</Text>
            <Text ta="right">{isChineseDesktopUiLocale(locale) ? '操作' : 'Actions'}</Text>
          </Box>

          <ScrollArea className="quick-phrase-tree-scroll" type="auto">
            <Stack gap={0}>
              {!readable ? (
                <Paper withBorder p="lg" className="quick-phrase-empty">
                  <Text fw={700}>{formatCapabilityLabel(capability, locale)}</Text>
                  <Text size="sm" c="dimmed" mt={4}>{formatCapabilityHint(capability, locale)}</Text>
                </Paper>
              ) : loading && !phraseList ? (
                <Text size="sm" c="dimmed">{isChineseDesktopUiLocale(locale) ? '正在加载快捷话术…' : 'Loading quick phrases...'}</Text>
              ) : treeSections.length ? (
                treeSections.map((section) => {
                  const expanded = expandedCategoryIds.has(section.key);
                  return (
                    <Box key={section.key} className="quick-phrase-tree-section">
                      <Box className="quick-phrase-tree-category-row">
                        <UnstyledButton
                          type="button"
                          className="quick-phrase-tree-category-main"
                          onClick={() => toggleCategory(section.key)}
                        >
                          {expanded ? <IconChevronDown size={16} /> : <IconChevronRight size={16} />}
                          <Text fw={760} truncate>{section.label}</Text>
                          <Badge variant="light" color="teal">
                            {isChineseDesktopUiLocale(locale) ? `${section.phrases.length} 条` : `${section.phrases.length} items`}
                          </Badge>
                        </UnstyledButton>
                        <Group gap={4} justify="flex-end" wrap="nowrap">
                          {writable ? (
                            <Button size="compact-xs" variant="subtle" onClick={() => beginCreatePhrase(section.key)}>
                              {isChineseDesktopUiLocale(locale) ? '新增话术' : 'Add Phrase'}
                            </Button>
                          ) : null}
                          {writable && section.category ? (
                            <>
                              <ActionIcon size="sm" variant="subtle" onClick={() => openCategoryRenameModal(section.category!)}>
                                <IconEdit size={14} />
                              </ActionIcon>
                              <ActionIcon size="sm" variant="subtle" color="red" onClick={() => void handleDeleteCategory(section.category!)}>
                                <IconTrash size={14} />
                              </ActionIcon>
                            </>
                          ) : null}
                        </Group>
                      </Box>
                      {expanded ? (
                        <Stack gap={4} className="quick-phrase-tree-children">
                          {section.phrases.length ? (
                            section.phrases.map((phrase, index) => (
                              <Box key={phrase.id} className="quick-phrase-tree-phrase-row">
                                <Box
                                  className="quick-phrase-tree-phrase-copy"
                                  role="button"
                                  tabIndex={0}
                                  onClick={() => beginEditPhrase(phrase)}
                                  onKeyDown={(event) => {
                                    if (event.key === 'Enter' || event.key === ' ') {
                                      event.preventDefault();
                                      beginEditPhrase(phrase);
                                    }
                                  }}
                                >
                                  <Group gap="xs" wrap="nowrap">
                                    <Text className="quick-phrase-tree-phrase-title" truncate>{phrase.title}</Text>
                                    <Badge size="xs" variant="outline">
                                      {phrase.categoryName ?? resolveCategoryLabel(categories, phrase.categoryId, locale)}
                                    </Badge>
                                  </Group>
                                  <Text className="quick-phrase-tree-phrase-content" lineClamp={2}>{phrase.content}</Text>
                                </Box>
                                <Group gap={5} wrap="wrap" className="quick-phrase-tree-cell">
                                  {(phrase.platformScope.length ? phrase.platformScope : ['all']).slice(0, 3).map((item) => (
                                    <Badge key={item} size="xs" variant="light" color="blue">{item}</Badge>
                                  ))}
                                </Group>
                                <Group gap={5} wrap="wrap" className="quick-phrase-tree-cell">
                                  {phrase.tags.length ? phrase.tags.slice(0, 3).map((tag) => (
                                    <Badge key={tag} size="xs" variant="light" color="gray">{tag}</Badge>
                                  )) : <Text size="xs" c="dimmed">-</Text>}
                                </Group>
                                <Box className="quick-phrase-tree-cell">
                                  <Badge size="xs" variant="light" color={phrase.status === 'enabled' ? 'green' : 'gray'}>
                                    {phrase.status === 'enabled'
                                      ? isChineseDesktopUiLocale(locale) ? '启用' : 'Enabled'
                                      : isChineseDesktopUiLocale(locale) ? '停用' : 'Disabled'}
                                  </Badge>
                                </Box>
                                <Group gap={2} justify="flex-end" wrap="nowrap" className="quick-phrase-tree-actions">
                                  <ActionIcon
                                    size="sm"
                                    variant="subtle"
                                    disabled={!canReorder || index === 0 || saving}
                                    onClick={() => void handleMovePhrase(section, phrase, -1)}
                                  >
                                    <IconChevronUp size={14} />
                                  </ActionIcon>
                                  <ActionIcon
                                    size="sm"
                                    variant="subtle"
                                    disabled={!canReorder || index === section.phrases.length - 1 || saving}
                                    onClick={() => void handleMovePhrase(section, phrase, 1)}
                                  >
                                    <IconChevronDown size={14} />
                                  </ActionIcon>
                                  <Button
                                    size="compact-xs"
                                    variant="subtle"
                                    leftSection={<IconEdit size={13} />}
                                    onClick={() => beginEditPhrase(phrase)}
                                  >
                                    {isChineseDesktopUiLocale(locale) ? '编辑' : 'Edit'}
                                  </Button>
                                  {writable ? (
                                    <ActionIcon size="sm" color="red" variant="subtle" disabled={saving} onClick={() => void handleDeletePhrase(phrase)}>
                                      <IconTrash size={14} />
                                    </ActionIcon>
                                  ) : null}
                                </Group>
                              </Box>
                            ))
                          ) : (
                            <Box className="quick-phrase-tree-empty-child">
                              <Text size="sm" c="dimmed">
                                {isChineseDesktopUiLocale(locale) ? '当前筛选下没有话术。' : 'No phrases match the current filters.'}
                              </Text>
                            </Box>
                          )}
                        </Stack>
                      ) : null}
                    </Box>
                  );
                })
              ) : (
                <Paper withBorder p="lg" className="quick-phrase-empty">
                  <Text fw={700}>{isChineseDesktopUiLocale(locale) ? '暂无话术' : 'No phrases yet'}</Text>
                  <Text size="sm" c="dimmed" mt={4}>
                    {isChineseDesktopUiLocale(locale) ? '可以新增话术或导入 CSV/JSON。' : 'Create a phrase or import CSV/JSON.'}
                  </Text>
                </Paper>
              )}
            </Stack>
          </ScrollArea>
        </Stack>
      </Paper>

      <ThemedModal
        theme={theme}
        opened={categoryEditorMode !== 'idle'}
        centered
        title={categoryEditorMode === 'rename' ? isChineseDesktopUiLocale(locale) ? '重命名分类' : 'Rename Category' : isChineseDesktopUiLocale(locale) ? '新增分类' : 'New Category'}
        onClose={() => setCategoryEditorMode('idle')}
        classNames={quickPhraseModalClassNames}
      >
        <Stack gap="md" className="quick-phrase-modal-body">
          <TextInput
            classNames={themedFieldClassNames}
            label={isChineseDesktopUiLocale(locale) ? '分类名称' : 'Category name'}
            value={categoryNameDraft}
            onChange={(event) => setCategoryNameDraft(event.currentTarget.value)}
            disabled={!writable || saving}
          />
          <Group justify="flex-end">
            <Button variant="subtle" onClick={() => setCategoryEditorMode('idle')}>
              {isChineseDesktopUiLocale(locale) ? '取消' : 'Cancel'}
            </Button>
            <Button disabled={!writable || saving || !categoryNameDraft.trim()} onClick={() => void handleSaveCategory()}>
              {saving ? isChineseDesktopUiLocale(locale) ? '保存中…' : 'Saving...' : isChineseDesktopUiLocale(locale) ? '保存' : 'Save'}
            </Button>
          </Group>
        </Stack>
      </ThemedModal>

      <ThemedModal
        theme={theme}
        opened={editorMode !== 'idle'}
        size="lg"
        centered
        title={
          editorMode === 'edit'
            ? isChineseDesktopUiLocale(locale) ? '编辑话术' : 'Edit Phrase'
            : isChineseDesktopUiLocale(locale) ? '新增话术' : 'New Phrase'
        }
        onClose={() => setEditorMode('idle')}
        classNames={quickPhraseModalClassNames}
      >
        <Stack gap="sm" className="quick-phrase-modal-body">
          <TextInput
            classNames={themedFieldClassNames}
            label={isChineseDesktopUiLocale(locale) ? '标题' : 'Title'}
            value={draft.title}
            disabled={!writable}
            onChange={(event) => setDraft((current) => ({ ...current, title: event.currentTarget.value }))}
          />
          <Textarea
            classNames={themedFieldClassNames}
            label={isChineseDesktopUiLocale(locale) ? '内容' : 'Content'}
            minRows={3}
            maxRows={10}
            autosize
            value={draft.content}
            disabled={!writable}
            onChange={(event) => setDraft((current) => ({ ...current, content: event.currentTarget.value }))}
          />
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
            <Select
              classNames={themedSelectClassNames}
              comboboxProps={themedComboboxProps}
              label={isChineseDesktopUiLocale(locale) ? '分类' : 'Category'}
              value={draft.categoryId}
              data={categoryOptions}
              disabled={!writable}
              onChange={(value) => setDraft((current) => ({ ...current, categoryId: value ?? '' }))}
            />
            <Select
              classNames={themedSelectClassNames}
              comboboxProps={themedComboboxProps}
              label={isChineseDesktopUiLocale(locale) ? '状态' : 'Status'}
              value={draft.status}
              data={[
                { value: 'enabled', label: isChineseDesktopUiLocale(locale) ? '启用' : 'Enabled' },
                { value: 'disabled', label: isChineseDesktopUiLocale(locale) ? '停用' : 'Disabled' }
              ]}
              disabled={!writable}
              onChange={(value) => setDraft((current) => ({ ...current, status: value === 'disabled' ? 'disabled' : 'enabled' }))}
            />
          </SimpleGrid>
          <TextInput
            classNames={themedFieldClassNames}
            label={isChineseDesktopUiLocale(locale) ? '平台范围' : 'Platform scope'}
            description={isChineseDesktopUiLocale(locale) ? '逗号分隔，空值会归一为 all' : 'Comma separated, empty value falls back to all'}
            value={draft.platformScopeText}
            disabled={!writable}
            onChange={(event) => setDraft((current) => ({ ...current, platformScopeText: event.currentTarget.value }))}
          />
          <TextInput
            classNames={themedFieldClassNames}
            label={isChineseDesktopUiLocale(locale) ? '标签' : 'Tags'}
            value={draft.tagsText}
            disabled={!writable}
            onChange={(event) => setDraft((current) => ({ ...current, tagsText: event.currentTarget.value }))}
          />
          <TextInput
            classNames={themedFieldClassNames}
            label={isChineseDesktopUiLocale(locale) ? '变量' : 'Variables'}
            value={draft.variablesText}
            disabled={!writable}
            onChange={(event) => setDraft((current) => ({ ...current, variablesText: event.currentTarget.value }))}
          />
          <Group justify="flex-end" mt="sm">
            <Button variant="subtle" onClick={() => setEditorMode('idle')}>
              {isChineseDesktopUiLocale(locale) ? '取消' : 'Cancel'}
            </Button>
            <Button disabled={!writable || saving} onClick={() => void handleSavePhrase()}>
              {saving ? isChineseDesktopUiLocale(locale) ? '保存中…' : 'Saving...' : isChineseDesktopUiLocale(locale) ? '保存' : 'Save'}
            </Button>
          </Group>
        </Stack>
      </ThemedModal>

      <ThemedModal
        theme={theme}
        opened={Boolean(importPreview)}
        size="xl"
        centered
        title={isChineseDesktopUiLocale(locale) ? '导入预览' : 'Import Preview'}
        onClose={() => setImportPreview(null)}
        classNames={quickPhraseModalClassNames}
      >
        {importPreview ? (
          <Stack gap="md" className="quick-phrase-modal-body">
            <Group gap="xs">
              <Badge variant="light">{isChineseDesktopUiLocale(locale) ? `总 ${importPreview.summary.totalRows}` : `${importPreview.summary.totalRows} total`}</Badge>
              <Badge color="green" variant="light">{isChineseDesktopUiLocale(locale) ? `可导入 ${importPreview.summary.validRows}` : `${importPreview.summary.validRows} valid`}</Badge>
              <Badge color="yellow" variant="light">{isChineseDesktopUiLocale(locale) ? `重复 ${importPreview.summary.duplicateRows}` : `${importPreview.summary.duplicateRows} duplicate`}</Badge>
              <Badge color="red" variant="light">{isChineseDesktopUiLocale(locale) ? `错误 ${importPreview.summary.errorRows}` : `${importPreview.summary.errorRows} error`}</Badge>
            </Group>
            <Divider />
            <ScrollArea h={360} type="auto" className="quick-phrase-import-scroll">
              <Table striped highlightOnHover className="quick-phrase-import-table">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>{isChineseDesktopUiLocale(locale) ? '行号' : 'Line'}</Table.Th>
                    <Table.Th>{isChineseDesktopUiLocale(locale) ? '标题' : 'Title'}</Table.Th>
                    <Table.Th>{isChineseDesktopUiLocale(locale) ? '状态' : 'Status'}</Table.Th>
                    <Table.Th>{isChineseDesktopUiLocale(locale) ? '原因' : 'Reason'}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {importPreview.rows.slice(0, 160).map((row) => (
                    <Table.Tr key={`${row.line}-${row.status}`}>
                      <Table.Td>{row.line}</Table.Td>
                      <Table.Td>{(row.phrase as QuickPhraseImportRowInputV1 | undefined)?.title ?? '-'}</Table.Td>
                      <Table.Td>
                        <Badge
                          size="xs"
                          color={row.status === 'valid' || row.status === 'committed' ? 'green' : row.status === 'duplicate' ? 'yellow' : 'red'}
                          variant="light"
                        >
                          {row.status}
                        </Badge>
                      </Table.Td>
                      <Table.Td>{row.reason || '-'}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </ScrollArea>
            <Group justify="flex-end">
              <Button variant="subtle" onClick={() => setImportPreview(null)}>
                {isChineseDesktopUiLocale(locale) ? '关闭' : 'Close'}
              </Button>
              {writable && importPreview.status !== 'committed' ? (
                <Button disabled={saving || importPreview.summary.validRows === 0} onClick={() => void handleCommitImport()}>
                  {isChineseDesktopUiLocale(locale) ? '提交导入' : 'Commit Import'}
                </Button>
              ) : null}
            </Group>
          </Stack>
        ) : null}
      </ThemedModal>
    </Box>
  );
}
