import { useEffect, useState } from 'react';
import type { DesktopUiLocale } from './locales';
import { installRemoteTranslationDictionary } from './t';

export type RemoteLanguageMessageBridge = {
  getUiLanguageMessages?: (args: { locale: DesktopUiLocale }) => Promise<{
    locale: DesktopUiLocale;
    messages?: Record<string, string>;
  }>;
};

export function useRemoteDesktopLanguageMessages(
  bridge: RemoteLanguageMessageBridge | undefined,
  locale: DesktopUiLocale
) {
  const [, forceRender] = useState(0);

  useEffect(() => {
    if (!bridge?.getUiLanguageMessages) {
      return undefined;
    }
    let active = true;
    bridge.getUiLanguageMessages({ locale })
      .then((bundle) => {
        if (!active) {
          return;
        }
        installRemoteTranslationDictionary(bundle.locale || locale, bundle.messages);
        forceRender((value) => value + 1);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [bridge, locale]);
}
