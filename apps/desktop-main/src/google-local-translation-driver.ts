import { normalizeGoogleTranslateLanguageCode, type GoogleLocalTranslationSurfaceManager } from './google-local-translation-surface';
import type { GoogleLocalTranslationWebApiClient } from './google-local-translation-api';

export interface GoogleLocalTranslationDriverInput {
  requestId: string;
  text: string;
  sourceLanguage?: string | null;
  targetLanguage: string;
}

export interface GoogleLocalTranslationDriverResult {
  requestId: string;
  translatedText: string;
  detectedSourceLang?: string | null;
  targetLanguage: string;
  pageUrl: string;
  endpoint?: string;
  source: 'web-api' | 'browser-surface';
}

export interface GoogleLocalTranslationDriver {
  translate(input: GoogleLocalTranslationDriverInput): Promise<GoogleLocalTranslationDriverResult>;
}

export interface GoogleLocalTranslationDriverOptions {
  surfaceManager?: GoogleLocalTranslationSurfaceManager;
  webApiClient?: GoogleLocalTranslationWebApiClient;
  browserSurfaceFallbackEnabled?: boolean;
}

interface GoogleLocalTranslationPageResult {
  translatedText?: string;
  detectedSourceLang?: string | null;
  targetLanguage?: string | null;
  pageUrl?: string;
}

export function resolveGoogleTranslateUiLanguageCode(input?: string | null) {
  const normalized = normalizeGoogleTranslateLanguageCode(input);
  if (!normalized) {
    return null;
  }

  if (normalized === 'auto' || normalized === 'zh-CN' || normalized === 'zh-TW') {
    return normalized;
  }

  const [language] = normalized.split('-');
  return language || normalized;
}

export function buildGoogleLocalTranslationExecutorScript(input: {
  sourceLanguage?: string | null;
  targetLanguage: string;
  text: string;
}) {
  const payload = {
    sourceLanguage: resolveGoogleTranslateUiLanguageCode(input.sourceLanguage) ?? 'auto',
    targetLanguage: resolveGoogleTranslateUiLanguageCode(input.targetLanguage) ?? 'en',
    text: `${input.text ?? ''}`
  };

  return `
    (async () => {
      const payload = ${JSON.stringify(payload)};
      const deadline = Date.now() + 12000;
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const isVisible = (element) => {
        if (!element) {
          return false;
        }
        if (typeof element.getClientRects === 'function' && element.getClientRects().length > 0) {
          return true;
        }
        return Boolean(element.offsetWidth || element.offsetHeight);
      };
      const queryAll = (selector, root = document) => Array.from(root.querySelectorAll(selector));
      const waitFor = async (resolver, errorCode) => {
        while (Date.now() < deadline) {
          const resolved = resolver();
          if (resolved) {
            return resolved;
          }
          await sleep(120);
        }
        throw new Error(errorCode);
      };
      const click = (element) => {
        if (!element) {
          return;
        }
        element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        element.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
        element.click();
      };
      const setInputValue = (element, value, prototype) => {
        const descriptor = Object.getOwnPropertyDescriptor(prototype, 'value');
        if (descriptor && typeof descriptor.set === 'function') {
          descriptor.set.call(element, value);
        } else {
          element.value = value;
        }
      };
      const getLanguageTablists = () =>
        queryAll('[role="tablist"]').filter((element) => queryAll('[role="tab"][data-language-code]', element).length > 0).slice(0, 2);
      const getLanguageButton = (kind, code) => {
        const tablists = getLanguageTablists();
        const tablist = kind === 'source' ? tablists[0] : tablists[1];
        if (!tablist) {
          return null;
        }
        return queryAll('[role="tab"][data-language-code]', tablist).find(
          (element) => element.getAttribute('data-language-code') === code
        ) || null;
      };
      const getMoreLanguageButton = (kind) => {
        const label = kind === 'source' ? '更多源语言' : '更多目标语言';
        return queryAll(\`button[aria-label="\${label}"]\`).find(isVisible) || null;
      };
      const ensureLanguage = async (kind, code) => {
        if (!code) {
          return;
        }
        if (kind === 'source' && code === 'auto') {
          const autoButton = getLanguageButton('source', 'auto');
          if (autoButton && autoButton.getAttribute('aria-selected') !== 'true') {
            click(autoButton);
            await sleep(200);
          }
          return;
        }
        const directButton = getLanguageButton(kind, code);
        if (directButton) {
          if (directButton.getAttribute('aria-selected') !== 'true') {
            click(directButton);
            await sleep(260);
          }
          return;
        }
        const moreButton = getMoreLanguageButton(kind);
        if (!moreButton) {
          throw new Error(\`google_local_\${kind}_language_button_missing\`);
        }
        click(moreButton);
        await sleep(260);
        const searchInput = await waitFor(
          () => queryAll('input[aria-label="搜索语言"]').find(isVisible) || null,
          \`google_local_\${kind}_language_search_missing\`
        );
        searchInput.focus();
        setInputValue(searchInput, '', HTMLInputElement.prototype);
        searchInput.dispatchEvent(new Event('input', { bubbles: true }));
        setInputValue(searchInput, code, HTMLInputElement.prototype);
        searchInput.dispatchEvent(new Event('input', { bubbles: true }));
        await sleep(300);
        const option = await waitFor(
          () =>
            queryAll('[role="option"][data-language-code]').find(
              (element) => isVisible(element) && element.getAttribute('data-language-code') === code
            ) || null,
          \`google_local_\${kind}_language_option_missing\`
        );
        click(option);
        await sleep(320);
      };
      const getSourceTextarea = () => queryAll('textarea[aria-label="原文"]').find(isVisible) || null;
      const getTargetTextarea = () =>
        queryAll('textarea[lang]').find(
          (element) =>
            element.getAttribute('lang') === payload.targetLanguage &&
            typeof element.value === 'string' &&
            element.value.trim()
        ) ||
        queryAll('textarea[lang]').find(
          (element) => element.getAttribute('lang') === payload.targetLanguage
        ) ||
        queryAll('textarea[lang]').find(
          (element) => typeof element.value === 'string' && element.value.trim()
        ) ||
        queryAll('textarea[lang]').find(isVisible) ||
        null;
      const writeSourceText = async (value) => {
        const textarea = await waitFor(() => getSourceTextarea(), 'google_local_source_textarea_missing');
        textarea.focus();
        setInputValue(textarea, '', HTMLTextAreaElement.prototype);
        textarea.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'deleteContentBackward', data: '' }));
        setInputValue(textarea, value, HTMLTextAreaElement.prototype);
        textarea.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: value }));
        textarea.dispatchEvent(new Event('change', { bubbles: true }));
      };
      const readDetectedSourceLang = () => {
        const sourceButton = getLanguageTablists()
          .map((tablist) => queryAll('[role="tab"][data-language-code][aria-selected="true"]', tablist)[0] || null)[0];
        return sourceButton ? sourceButton.getAttribute('data-language-code') : payload.sourceLanguage;
      };

      await waitFor(() => getSourceTextarea(), 'google_local_input_surface_missing');
      await ensureLanguage('source', payload.sourceLanguage);
      await ensureLanguage('target', payload.targetLanguage);
      await writeSourceText(payload.text);

      const translatedText = await waitFor(() => {
        const textarea = getTargetTextarea();
        const value = textarea && typeof textarea.value === 'string' ? textarea.value.trim() : '';
        return value || null;
      }, 'google_local_translation_result_timeout');

      return {
        translatedText,
        detectedSourceLang: readDetectedSourceLang(),
        targetLanguage: payload.targetLanguage,
        pageUrl: typeof location !== 'undefined' ? location.href : ''
      };
    })();
  `;
}

export function createGoogleLocalTranslationDriver(
  options: GoogleLocalTranslationDriverOptions
): GoogleLocalTranslationDriver {
  async function translateViaBrowserSurface(input: GoogleLocalTranslationDriverInput) {
    if (!options.surfaceManager) {
      throw new Error('google_local_browser_surface_unavailable');
    }

    const pair = {
      sourceLanguage: input.sourceLanguage ?? 'auto',
      targetLanguage: input.targetLanguage
    };

    const result = await options.surfaceManager.execute<GoogleLocalTranslationPageResult>({
      requestId: input.requestId,
      pair,
      executor: async (context) =>
        context.webContents.executeJavaScript<GoogleLocalTranslationPageResult>(
          buildGoogleLocalTranslationExecutorScript({
            sourceLanguage: pair.sourceLanguage,
            targetLanguage: pair.targetLanguage,
            text: input.text
          }),
          true
        )
    });

    const translatedText = `${result.translatedText ?? ''}`.trim();
    if (!translatedText) {
      throw new Error('google_local_translation_empty_result');
    }

    return {
      requestId: input.requestId,
      translatedText,
      detectedSourceLang: result.detectedSourceLang ?? resolveGoogleTranslateUiLanguageCode(pair.sourceLanguage),
      targetLanguage: result.targetLanguage ?? resolveGoogleTranslateUiLanguageCode(pair.targetLanguage) ?? pair.targetLanguage,
      pageUrl: result.pageUrl ?? '',
      source: 'browser-surface' as const
    };
  }

  return {
    async translate(input) {
      if (options.webApiClient) {
        try {
          const result = await options.webApiClient.translate(input);
          const translatedText = `${result.translatedText ?? ''}`.trim();
          if (!translatedText) {
            throw new Error('google_local_translation_empty_result');
          }
          return {
            requestId: input.requestId,
            translatedText,
            detectedSourceLang: result.detectedSourceLang ?? resolveGoogleTranslateUiLanguageCode(input.sourceLanguage),
            targetLanguage: result.targetLanguage,
            pageUrl: '',
            endpoint: result.endpoint,
            source: 'web-api' as const
          };
        } catch (error) {
          if (!options.browserSurfaceFallbackEnabled) {
            throw error;
          }
          try {
            return await translateViaBrowserSurface(input);
          } catch (fallbackError) {
            const primaryMessage = error instanceof Error ? error.message : String(error);
            const fallbackMessage = fallbackError instanceof Error ? fallbackError.message : String(fallbackError);
            throw new Error(`google_local_web_api_failed:${primaryMessage};browser_surface_failed:${fallbackMessage}`);
          }
        }
      }

      return translateViaBrowserSurface(input);
    }
  };
}
