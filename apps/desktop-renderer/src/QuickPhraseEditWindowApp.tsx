import { useEffect, useMemo, useRef, useState } from 'react';
import { ActionIcon, Box, ScrollArea, Stack, Text, Title } from '@mantine/core';
import { IconX } from '@tabler/icons-react';
import type {
  QuickPhraseCapabilitySnapshotV1,
  QuickPhraseCategoryV1,
  QuickPhraseMediaUploadResultV1,
  QuickPhraseReplyTypeV1,
  QuickPhraseV1,
  UpdateQuickPhraseRequestV1
} from '@kt4/contracts';
import { type Locale } from './components/shared/platform-port-dialog';
import {
  ThemedWindowShell,
  resolveWindowThemeFromLocation,
  type DesktopWindowTheme
} from './components/shared/window-appearance';
import {
  QuickPhraseEditorForm,
  buildEmptyDraft,
  buildDraftFromPhrase,
  formatCapabilityHint,
  normalizePhrasePayload,
  quickPhraseKindLabel,
  quickPhraseText,
  type QuickPhraseDraft
} from './QuickPhraseWorkspace';
import {
  isQuickPhraseWritable,
  normalizeQuickPhraseError,
  quickPhraseClient
} from './quickPhraseClient';

export interface QuickPhraseEditWindowPayload {
  mode?: 'create' | 'edit';
  phrase?: QuickPhraseV1 | null;
  locale: Locale;
  theme?: DesktopWindowTheme;
  platform?: string | null;
  defaultReplyType?: QuickPhraseReplyTypeV1;
  defaultCategoryId?: string;
  defaultTags?: string[];
  defaultPlatformScope?: string[];
  nonce?: number;
}

interface QuickPhraseEditWindowBridge {
  getQuickPhraseEditWindowPayload(): Promise<QuickPhraseEditWindowPayload | null>;
  closeQuickPhraseEditWindow(): Promise<void>;
  notifyQuickPhraseEditWindowSaved(args: { phrase: QuickPhraseV1 }): Promise<void>;
  onQuickPhraseEditWindowPayloadChanged(listener: (payload: QuickPhraseEditWindowPayload) => void): () => void;
  onQuickPhraseEditWindowThemeChanged(listener: (payload: { theme: DesktopWindowTheme }) => void): () => void;
}

function getQuickPhraseEditWindowBridge(): Partial<QuickPhraseEditWindowBridge> {
  return (window as Window & { kt4Desktop?: Partial<QuickPhraseEditWindowBridge> }).kt4Desktop ?? {};
}

function resolveLocaleFromLocation(): Locale {
  const value = new URLSearchParams(window.location.search).get('locale');
  return (value || 'zh-CN') as Locale;
}

function resolveWindowMode(payload: QuickPhraseEditWindowPayload | null): 'create' | 'edit' {
  return payload?.mode === 'create' ? 'create' : 'edit';
}

function normalizeMediaReplyType(value?: QuickPhraseReplyTypeV1 | null): Extract<QuickPhraseReplyTypeV1, 'image' | 'voice' | 'video'> {
  return value === 'voice' || value === 'video' ? value : 'image';
}

function buildWindowDraft(nextPayload: QuickPhraseEditWindowPayload): QuickPhraseDraft {
  if (resolveWindowMode(nextPayload) === 'edit' && nextPayload.phrase) {
    return buildDraftFromPhrase(nextPayload.phrase);
  }
  const draft = buildEmptyDraft(
    typeof nextPayload.defaultCategoryId === 'string' ? nextPayload.defaultCategoryId : '',
    'text'
  );
  if (Array.isArray(nextPayload.defaultTags) && nextPayload.defaultTags.length) {
    draft.tagsText = nextPayload.defaultTags.map((item) => String(item).trim()).filter(Boolean).join(', ');
  }
  if (Array.isArray(nextPayload.defaultPlatformScope) && nextPayload.defaultPlatformScope.length) {
    draft.platformScopeText = nextPayload.defaultPlatformScope
      .map((item) => String(item).trim())
      .filter(Boolean)
      .join(', ');
  } else if (typeof nextPayload.platform === 'string' && nextPayload.platform.trim()) {
    draft.platformScopeText = nextPayload.platform.trim();
  }
  return draft;
}

function fingerprintDraft(draft: QuickPhraseDraft) {
  return JSON.stringify(draft);
}

function shouldConfirmClose(locale: Locale) {
  const normalized = String(locale || '').toLowerCase();
  return window.confirm(
    normalized.startsWith('zh')
      ? '话术内容尚未保存，确认关闭？'
      : 'Discard unsaved quick phrase changes?'
  );
}

export function QuickPhraseEditWindowApp() {
  const bridge = getQuickPhraseEditWindowBridge();
  const [theme, setTheme] = useState<DesktopWindowTheme>(() => resolveWindowThemeFromLocation());
  const [locale, setLocale] = useState<Locale>(() => resolveLocaleFromLocation());
  const [payload, setPayload] = useState<QuickPhraseEditWindowPayload | null>(null);
  const [capability, setCapability] = useState<QuickPhraseCapabilitySnapshotV1 | null>(null);
  const [categories, setCategories] = useState<QuickPhraseCategoryV1[]>([]);
  const [draft, setDraft] = useState<QuickPhraseDraft>(() => buildEmptyDraft());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const initialDraftFingerprintRef = useRef(fingerprintDraft(draft));
  const textContentBeforeMediaRef = useRef('');
  const mode = resolveWindowMode(payload);
  const writable = isQuickPhraseWritable(capability);
  const categoryOptions = useMemo(
    () => [
      { value: '', label: quickPhraseText(locale, 'uncategorized') },
      ...categories.map((category) => ({ value: category.id, label: category.name }))
    ],
    [categories, locale]
  );

  function applyPayload(nextPayload: QuickPhraseEditWindowPayload | null) {
    if (!nextPayload) {
      setPayload(null);
      setError(quickPhraseText(locale, 'emptyTitle'));
      return;
    }
    const nextMode = resolveWindowMode(nextPayload);
    if (nextMode === 'edit' && !nextPayload.phrase?.id) {
      setPayload(null);
      setError(quickPhraseText(locale, 'emptyTitle'));
      return;
    }
    const nextDraft = buildWindowDraft(nextPayload);
    textContentBeforeMediaRef.current = nextDraft.replyType === 'text' ? nextDraft.content : '';
    setPayload(nextPayload);
    setLocale(nextPayload.locale || 'zh-CN');
    if (nextPayload.theme === 'light' || nextPayload.theme === 'dark') {
      setTheme(nextPayload.theme);
    }
    setDraft(nextDraft);
    initialDraftFingerprintRef.current = fingerprintDraft(nextDraft);
    setError(null);
  }

  useEffect(() => {
    let active = true;
    async function loadInitialState() {
      setLoading(true);
      try {
        const [initialPayload, capabilitySnapshot, categoryResult] = await Promise.all([
          bridge.getQuickPhraseEditWindowPayload?.() ?? Promise.resolve(null),
          quickPhraseClient.getCapability(),
          quickPhraseClient.listCategories().catch(() => ({ items: [] as QuickPhraseCategoryV1[] }))
        ]);
        if (!active) {
          return;
        }
        setCapability(capabilitySnapshot);
        setCategories(Array.isArray(categoryResult.items) ? categoryResult.items : []);
        applyPayload(initialPayload);
      } catch (loadError) {
        if (active) {
          setError(normalizeQuickPhraseError(loadError));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadInitialState();
    const offCapability = quickPhraseClient.onCapabilityChanged((snapshot) => {
      setCapability(snapshot);
    });
    const offPayload = bridge.onQuickPhraseEditWindowPayloadChanged?.((nextPayload) => {
      applyPayload(nextPayload);
    });
    const offTheme = bridge.onQuickPhraseEditWindowThemeChanged?.((event) => {
      setTheme(event.theme === 'light' ? 'light' : 'dark');
    });

    return () => {
      active = false;
      offCapability();
      offPayload?.();
      offTheme?.();
    };
  }, []);

  async function handleSelectMedia() {
    if (!writable) {
      setError(formatCapabilityHint(capability, locale));
      return;
    }
    const previousTextContent = draft.replyType === 'text' ? draft.content : textContentBeforeMediaRef.current;
    setSaving(true);
    setError(null);
    try {
      const media = await quickPhraseClient.selectMedia() as QuickPhraseMediaUploadResultV1 | null;
      if (!media) {
        return;
      }
      const replyType = normalizeMediaReplyType(media.replyType);
      textContentBeforeMediaRef.current = previousTextContent;
      setDraft((current) => ({
        ...current,
        replyType,
        content: '',
        mediaAssetId: media.mediaAssetId,
        mediaObjectKey: media.mediaObjectKey,
        mediaMimeType: media.mediaMimeType,
        mediaFileName: media.mediaFileName,
        mediaFileSize: media.mediaFileSize,
        durationSeconds: media.durationSeconds ?? 0
      }));
    } catch (selectError) {
      setError(normalizeQuickPhraseError(selectError));
    } finally {
      setSaving(false);
    }
  }

  function handleRemoveMedia() {
    setError(null);
    setDraft((current) => ({
      ...current,
      replyType: 'text',
      content: current.content || textContentBeforeMediaRef.current,
      mediaAssetId: '',
      mediaObjectKey: '',
      mediaMimeType: '',
      mediaFileName: '',
      mediaFileSize: 0,
      durationSeconds: 0
    }));
  }

  async function handleSave() {
    const currentMode = resolveWindowMode(payload);
    const phraseId = payload?.phrase?.id;
    if (currentMode === 'edit' && !phraseId) {
      setError(quickPhraseText(locale, 'emptyTitle'));
      return;
    }
    if (!writable) {
      setError(formatCapabilityHint(capability, locale));
      return;
    }
    const savePayload = normalizePhrasePayload(draft, { includeEmptyCategoryId: currentMode === 'edit' });
    if (!savePayload.title || (savePayload.replyType === 'text' && !savePayload.content)) {
      setError(quickPhraseText(locale, 'error.required'));
      return;
    }
    if (savePayload.replyType !== 'text' && !savePayload.mediaAssetId && !savePayload.mediaObjectKey) {
      setError(quickPhraseText(locale, 'error.required'));
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const savedPhrase = currentMode === 'edit'
        ? await quickPhraseClient.updatePhrase(phraseId as string, savePayload as UpdateQuickPhraseRequestV1)
        : await quickPhraseClient.createPhrase(savePayload);
      await bridge.notifyQuickPhraseEditWindowSaved?.({ phrase: savedPhrase });
      await bridge.closeQuickPhraseEditWindow?.();
    } catch (saveError) {
      setError(normalizeQuickPhraseError(saveError));
    } finally {
      setSaving(false);
    }
  }

  function handleClose() {
    const dirty = fingerprintDraft(draft) !== initialDraftFingerprintRef.current;
    if (dirty && !shouldConfirmClose(locale)) {
      return;
    }
    void bridge.closeQuickPhraseEditWindow?.();
  }

  const title = quickPhraseText(locale, mode === 'create' ? 'newPhrase' : 'editPhrase');

  return (
    <ThemedWindowShell className="quick-phrase-edit-window-shell" kind="quick-phrase-edit" theme={theme}>
      <Box className="quick-phrase-edit-window__header window-drag-region">
        <Box miw={0}>
          <Title order={4}>{title}</Title>
          <Text size="xs" c="dimmed" truncate>
            {loading ? quickPhraseText(locale, 'loading') : quickPhraseKindLabel(locale, draft.replyType)}
          </Text>
        </Box>
        <ActionIcon
          className="window-no-drag"
          size={28}
          radius={8}
          variant="subtle"
          aria-label={quickPhraseText(locale, 'close')}
          onClick={handleClose}
        >
          <IconX size={16} stroke={1.9} />
        </ActionIcon>
      </Box>

      <ScrollArea className="quick-phrase-edit-window__body kt4-themed-scrollbar window-no-drag">
        <Stack gap="sm">
          {error ? (
            <Box className="quick-phrase-feedback" data-tone="error">
              <Text size="sm">{error}</Text>
            </Box>
          ) : null}
          {loading || !payload ? (
            <Text size="sm" c="dimmed">
              {loading ? quickPhraseText(locale, 'loading') : quickPhraseText(locale, 'emptyTitle')}
            </Text>
          ) : (
            <QuickPhraseEditorForm
              locale={locale}
              writable={writable}
              saving={saving}
              draft={draft}
              setDraft={setDraft}
              categoryOptions={categoryOptions}
              onSelectMedia={() => void handleSelectMedia()}
              onRemoveMedia={handleRemoveMedia}
              onCancel={handleClose}
              onSave={() => void handleSave()}
            />
          )}
        </Stack>
      </ScrollArea>
    </ThemedWindowShell>
  );
}
