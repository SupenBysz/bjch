import { ActionIcon, Menu } from '@mantine/core';
import { IconPinned, IconPinnedOff } from '@tabler/icons-react';
import type { QuickPhrasePinScopeV1, QuickPhraseV1 } from '@kt4/contracts';
import type { Locale } from './components/shared/platform-port-dialog';
import type { DesktopWindowTheme } from './components/shared/window-appearance';
import { resolveDesktopUiBinaryValue } from './i18n/locales';

interface QuickPhrasePinMenuProps {
  phrase: QuickPhraseV1;
  canPin: boolean;
  pending?: boolean;
  disabled?: boolean;
  theme: DesktopWindowTheme;
  locale: Locale;
  hasCategoryScope: boolean;
  buttonClassName: string;
  dropdownClassName: string;
  buttonSize?: number | string;
  buttonRadius?: number | string;
  iconSize?: number;
  iconStroke?: number;
  onChange: (phrase: QuickPhraseV1, pinScope?: QuickPhrasePinScopeV1) => void | Promise<void>;
}

export function resolveQuickPhrasePinScope(phrase: QuickPhraseV1): QuickPhrasePinScopeV1 {
  return phrase.pinScope === 'category' ? 'category' : 'global';
}

export function QuickPhrasePinMenu({
  phrase,
  canPin,
  pending = false,
  disabled = false,
  theme,
  locale,
  hasCategoryScope,
  buttonClassName,
  dropdownClassName,
  buttonSize = 'sm',
  buttonRadius = 5,
  iconSize = 14,
  iconStroke = 1.9,
  onChange
}: QuickPhrasePinMenuProps) {
  if (!canPin) {
    return null;
  }

  const pinned = phrase.pinned === true;
  const currentScope = pinned ? resolveQuickPhrasePinScope(phrase) : null;
  const globalSelected = currentScope === 'global';
  const categorySelected = currentScope === 'category';
  const busy = pending || disabled;
  const categoryDisabledReason = resolveDesktopUiBinaryValue(
    locale,
    '需要先设置分类后才能分组置顶',
    'Set a category before pinning in category'
  );

  return (
    <Menu withinPortal position="bottom-end" shadow="md">
      <Menu.Target>
        <ActionIcon
          size={buttonSize}
          radius={buttonRadius}
          variant="subtle"
          className={buttonClassName}
          data-pinned={pinned ? 'true' : 'false'}
          data-pending={pending ? 'true' : 'false'}
          disabled={busy}
          aria-label={
            pinned
              ? resolveDesktopUiBinaryValue(locale, '调整置顶快捷话术', 'Adjust quick phrase pin')
              : resolveDesktopUiBinaryValue(locale, '置顶快捷话术', 'Pin quick phrase')
          }
          title={
            pinned
              ? resolveDesktopUiBinaryValue(locale, '已置顶，点击调整置顶方式', 'Pinned. Click to adjust pin mode')
              : resolveDesktopUiBinaryValue(locale, '置顶快捷话术', 'Pin quick phrase')
          }
          onClick={(event) => event.stopPropagation()}
        >
          <IconPinned size={iconSize} stroke={iconStroke} />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown className={dropdownClassName} data-window-theme={theme}>
        <Menu.Item
          leftSection={globalSelected ? <IconPinned size={14} /> : undefined}
          data-selected={globalSelected ? 'true' : 'false'}
          disabled={busy || globalSelected}
          onClick={(event) => {
            event.stopPropagation();
            void onChange(phrase, 'global');
          }}
        >
          {resolveDesktopUiBinaryValue(locale, '全局置顶', 'Pin globally')}
        </Menu.Item>
        <Menu.Item
          leftSection={categorySelected ? <IconPinned size={14} /> : undefined}
          data-selected={categorySelected ? 'true' : 'false'}
          disabled={busy || categorySelected || !hasCategoryScope}
          title={!hasCategoryScope ? categoryDisabledReason : undefined}
          onClick={(event) => {
            event.stopPropagation();
            void onChange(phrase, 'category');
          }}
        >
          {resolveDesktopUiBinaryValue(locale, '分组置顶', 'Pin in category')}
        </Menu.Item>
        {pinned ? (
          <>
            <Menu.Divider />
            <Menu.Item
              color="gray"
              leftSection={<IconPinnedOff size={14} />}
              disabled={busy}
              onClick={(event) => {
                event.stopPropagation();
                void onChange(phrase);
              }}
            >
              {resolveDesktopUiBinaryValue(locale, '取消置顶', 'Unpin')}
            </Menu.Item>
          </>
        ) : null}
      </Menu.Dropdown>
    </Menu>
  );
}
