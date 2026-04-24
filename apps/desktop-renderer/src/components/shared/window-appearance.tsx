import { forwardRef, type ReactNode } from 'react';

export type DesktopWindowTheme = 'light' | 'dark';

const COLOR_MODE_STORAGE_KEY = 'kt4-desktop-color-mode';

export function resolveWindowTheme(value: string | null | undefined): DesktopWindowTheme {
  return value === 'light' ? 'light' : 'dark';
}

export function resolveWindowThemeFromLocation(search = window.location.search): DesktopWindowTheme {
  const params = new URLSearchParams(search);
  const queryTheme = params.get('theme');
  if (queryTheme === 'light' || queryTheme === 'dark') {
    return queryTheme;
  }

  try {
    return resolveWindowTheme(window.localStorage.getItem(COLOR_MODE_STORAGE_KEY));
  } catch {
    return 'dark';
  }
}

interface ThemedWindowShellProps {
  children: ReactNode;
  className: string;
  kind: string;
  theme?: DesktopWindowTheme;
}

export const ThemedWindowShell = forwardRef<HTMLDivElement, ThemedWindowShellProps>(function ThemedWindowShell({
  children,
  className,
  kind,
  theme
}, ref) {
  const resolvedTheme = theme ?? resolveWindowThemeFromLocation();

  return (
    <div ref={ref} className={className} data-window-kind={kind} data-window-theme={resolvedTheme}>
      {children}
    </div>
  );
});
