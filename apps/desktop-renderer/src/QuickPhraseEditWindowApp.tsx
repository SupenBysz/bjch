import { useEffect, useMemo, useState } from 'react';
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
  buildDraftFromPhrase,
  formatCapabilityHint,
  normalizePhrasePayload,
  quickPhraseText,
  type QuickPhraseDraft
} from './QuickPhraseWorkspace';
import {
  isQuickPhraseWritable,
  normalizeQuickPhraseError,
  quickPhraseClient
} from './quickPhraseClient';

export interface QuickPhraseEditWindowPayload {
  phrase: QuickPhraseV1;
  locale: Locale;
  theme?: DesktopWindowTheme;
  platform?: string | null;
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

function buildEmptyWindowDraft(): QuickPhraseDraft {
  return {
    replyType: 'text',
    title: '',
    content: '',
    remark: '',
    mediaAssetId: '',
    mediaObjectKey: '',
    mediaMimeType: '',
    mediaFileName: '',
    mediaFileSize: 0,
    durationSeconds: 0,
    categoryId: '',
    tagsText: '',
    platformScopeText: 'all',
    variablesText: '',
    status: 'enabled'
  };
}

export function QuickPhraseEditWindowApp() {
  const bridge = getQuickPhraseEditWindowBridge();
  const [theme, setTheme] = useState<DesktopWindowTheme>(() => resolveWindowThemeFromLocation());
  const [locale, setLocale] = useState<Locale>(() => resolveLocaleFromLocation());
  const [payload, setPayload] = useState<QuickPhraseEditWindowPayload | null>(null);
  const [capability, setCapability] = useState<QuickPhraseCapabilitySnapshotV1 | null>(null);
  const [categories, setCategories] = useState<QuickPhraseCategoryV1[]>([]);
  const [draft, setDraft] = useState<QuickPhraseDraft>(() => buildEmptyWindowDraft());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const writable = isQuickPhraseWritable(capability);
  const categoryOptions = useMemo(
    () => [
      { value: '', label: quickPhraseText(locale, 'uncategorized') },
      ...categories.map((category) => ({ value: category.id, label: category.name }))
    ],
    [categories, locale]
  );

  function applyPayload(nextPayload: QuickPhraseEditWindowPayload | null) {
    if (!nextPayload?.phrase?.id) {
      setPayload(null);
      setError(quickPhraseText(locale, 'emptyTitle'));
      return;
    }
    setPayload(nextPayload);
    setLocale(nextPayload.locale || 'zh-CN');
    if (nextPayload.theme === 'light' || nextPayload.theme === 'dark') {
      setTheme(nextPayload.theme);
    }
    setDraft(buildDraftFromPhrase(nextPayload.phrase));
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

  async function handleSelectMedia(replyType: Extract<QuickPhraseReplyTypeV1, 'image' | 'voice'>) {
    if (!writable) {
      setError(formatCapabilityHint(capability, locale));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const media = await quickPhraseClient.selectMedia(replyType) as QuickPhraseMediaUploadResultV1 | null;
      if (!media) {
        return;
      }
      setDraft((current) => ({
        ...current,
        replyType,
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

  async function handleSave() {
    const phraseId = payload?.phrase?.id;
    if (!phraseId) {
      setError(quickPhraseText(locale, 'emptyTitle'));
      return;
    }
    if (!writable) {
      setError(formatCapabilityHint(capability, locale));
      return;
    }
    const updatePayload = normalizePhrasePayload(draft, { includeEmptyCategoryId: true });
    if (!updatePayload.title || (draft.replyType === 'text' && !updatePayload.content)) {
      setError(quickPhraseText(locale, 'error.required'));
      return;
    }
    if (draft.replyType !== 'text' && !updatePayload.mediaAssetId && !updatePayload.mediaObjectKey) {
      setError(quickPhraseText(locale, 'error.required'));
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const savedPhrase = await quickPhraseClient.updatePhrase(phraseId, updatePayload as UpdateQuickPhraseRequestV1);
      await bridge.notifyQuickPhraseEditWindowSaved?.({ phrase: savedPhrase });
      await bridge.closeQuickPhraseEditWindow?.();
    } catch (saveError) {
      setError(normalizeQuickPhraseError(saveError));
    } finally {
      setSaving(false);
    }
  }

  const title = quickPhraseText(locale, 'editPhrase');

  return (
    <ThemedWindowShell className="quick-phrase-edit-window-shell" kind="quick-phrase-edit" theme={theme}>
      <Box className="quick-phrase-edit-window__header window-drag-region">
        <Box miw={0}>
          <Title order={4}>{title}</Title>
          <Text size="xs" c="dimmed" truncate>
            {payload?.phrase?.title || (loading ? quickPhraseText(locale, 'loading') : '-')}
          </Text>
        </Box>
        <ActionIcon
          className="window-no-drag"
          size={28}
          radius={8}
          variant="subtle"
          aria-label={quickPhraseText(locale, 'close')}
          onClick={() => void bridge.closeQuickPhraseEditWindow?.()}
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
              onSelectMedia={(replyType) => void handleSelectMedia(replyType)}
              onCancel={() => void bridge.closeQuickPhraseEditWindow?.()}
              onSave={() => void handleSave()}
            />
          )}
        </Stack>
      </ScrollArea>
    </ThemedWindowShell>
  );
}
