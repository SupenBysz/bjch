import { Modal, type ModalProps } from '@mantine/core';
import type { DesktopWindowTheme } from './window-appearance';

function joinClassNames(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(' ') || undefined;
}

function mergeClassNames<T extends Record<string, string>>(
  base: T,
  override?: Partial<Record<keyof T, string>>
): T {
  return Object.fromEntries(
    Object.entries(base).map(([key, value]) => [
      key,
      joinClassNames(value, override?.[key as keyof T])
    ])
  ) as T;
}

export const themedFieldClassNames = {
  label: 'kt4-themed-field__label',
  input: 'kt4-themed-field__input',
  wrapper: 'kt4-themed-field__wrapper',
  section: 'kt4-themed-field__section',
  error: 'kt4-themed-field__error',
  description: 'kt4-themed-field__description'
} as const;

export const themedSelectClassNames = {
  ...themedFieldClassNames,
  dropdown: 'kt4-themed-select__dropdown',
  option: 'kt4-themed-select__option',
  options: 'kt4-themed-select__options',
  empty: 'kt4-themed-select__empty'
} as const;

export const themedModalClassNames = {
  root: 'kt4-themed-modal',
  overlay: 'kt4-themed-modal__overlay',
  inner: 'kt4-themed-modal__inner',
  content: 'kt4-themed-modal__content',
  header: 'kt4-themed-modal__header',
  title: 'kt4-themed-modal__title',
  close: 'kt4-themed-modal__close',
  body: 'kt4-themed-modal__body'
} as const;

export const themedComboboxProps = {
  withinPortal: false
} as const;

export interface ThemedModalProps extends Omit<ModalProps, 'classNames'> {
  theme: DesktopWindowTheme;
  classNames?: Partial<Record<keyof typeof themedModalClassNames, string>>;
}

export function ThemedModal({
  theme,
  classNames,
  children,
  ...props
}: ThemedModalProps) {
  return (
    <Modal
      {...props}
      data-window-theme={theme}
      classNames={mergeClassNames(themedModalClassNames, classNames)}
    >
      {children}
    </Modal>
  );
}
