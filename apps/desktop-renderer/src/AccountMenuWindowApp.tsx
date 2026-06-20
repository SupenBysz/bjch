import { useEffect, useMemo, useState } from 'react';
import { IconKey, IconLogout } from '@tabler/icons-react';
import { normalizeDesktopUiLocale, resolveDesktopUiLocalizedText, type DesktopUiLocale } from './i18n/locales';
import {
  ThemedWindowShell,
  resolveWindowThemeFromLocation,
  type DesktopWindowTheme
} from './components/shared/window-appearance';

export interface AccountMenuWindowPayload {
  locale: DesktopUiLocale;
  theme?: DesktopWindowTheme;
  labels: {
    changePassword: string;
    logout: string;
  };
  username?: string | null;
  nonce?: number;
}

type AccountMenuWindowAction = 'change-password' | 'logout';

interface AccountMenuWindowBridge {
  getAccountMenuWindowPayload(): Promise<AccountMenuWindowPayload | null>;
  submitAccountMenuWindowAction(args: { action: AccountMenuWindowAction }): Promise<void>;
  closeAccountMenuWindow(): Promise<void>;
  onAccountMenuWindowPayloadChanged(listener: (payload: AccountMenuWindowPayload) => void): () => void;
  onAccountMenuWindowThemeChanged(listener: (payload: { theme: DesktopWindowTheme }) => void): () => void;
}

function getAccountMenuWindowBridge(): Partial<AccountMenuWindowBridge> {
  return (window as Window & { kt4Desktop?: Partial<AccountMenuWindowBridge> }).kt4Desktop ?? {};
}

function resolveLocale(value: string | null | undefined): DesktopUiLocale {
  return normalizeDesktopUiLocale(value) ?? 'zh-CN';
}

function resolveLocaleFromLocation(): DesktopUiLocale {
  return resolveLocale(new URLSearchParams(window.location.search).get('locale'));
}

function buildFallbackPayload(locale: DesktopUiLocale, theme: DesktopWindowTheme): AccountMenuWindowPayload {
  return {
    locale,
    theme,
    labels: {
      changePassword: resolveDesktopUiLocalizedText(locale, {
        'zh-CN': '修改密码',
        'en-US': 'Change password',
        'zh-TW': '修改密碼',
        'ja-JP': 'パスワードを変更',
        'ko-KR': '비밀번호 변경',
        'th-TH': 'เปลี่ยนรหัสผ่าน',
        'vi-VN': 'Đổi mật khẩu',
        'id-ID': 'Ubah kata sandi',
        my: 'စကားဝှက် ပြောင်းရန်',
        'es-ES': 'Cambiar contraseña',
        'pt-BR': 'Alterar senha'
      }),
      logout: resolveDesktopUiLocalizedText(locale, {
        'zh-CN': '退出登陆',
        'en-US': 'Log out',
        'zh-TW': '登出',
        'ja-JP': 'ログアウト',
        'ko-KR': '로그아웃',
        'th-TH': 'ออกจากระบบ',
        'vi-VN': 'Đăng xuất',
        'id-ID': 'Keluar',
        my: 'ထွက်ရန်',
        'es-ES': 'Cerrar sesión',
        'pt-BR': 'Sair'
      })
    }
  };
}

export function AccountMenuWindowApp() {
  const bridge = useMemo(() => getAccountMenuWindowBridge(), []);
  const [theme, setTheme] = useState<DesktopWindowTheme>(() => resolveWindowThemeFromLocation());
  const [payload, setPayload] = useState<AccountMenuWindowPayload>(() =>
    buildFallbackPayload(resolveLocaleFromLocation(), resolveWindowThemeFromLocation())
  );

  useEffect(() => {
    document.documentElement.classList.add('kt4-account-menu-window-page');
    document.body.classList.add('kt4-account-menu-window-page');
    return () => {
      document.documentElement.classList.remove('kt4-account-menu-window-page');
      document.body.classList.remove('kt4-account-menu-window-page');
    };
  }, []);

  useEffect(() => {
    document.title = payload.username ? `${payload.username}` : payload.labels.logout;
  }, [payload]);

  useEffect(() => {
    let active = true;
    async function loadPayload() {
      const initialPayload = await bridge.getAccountMenuWindowPayload?.();
      if (!active || !initialPayload) {
        return;
      }
      setPayload(initialPayload);
      if (initialPayload.theme === 'light' || initialPayload.theme === 'dark') {
        setTheme(initialPayload.theme);
      }
    }

    void loadPayload();
    const offPayload = bridge.onAccountMenuWindowPayloadChanged?.((nextPayload) => {
      setPayload(nextPayload);
      if (nextPayload.theme === 'light' || nextPayload.theme === 'dark') {
        setTheme(nextPayload.theme);
      }
    });
    const offTheme = bridge.onAccountMenuWindowThemeChanged?.((event) => {
      setTheme(event.theme === 'light' ? 'light' : 'dark');
    });
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        void bridge.closeAccountMenuWindow?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      active = false;
      offPayload?.();
      offTheme?.();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [bridge]);

  function submit(action: AccountMenuWindowAction) {
    void bridge.submitAccountMenuWindowAction?.({ action });
  }

  return (
    <ThemedWindowShell className="account-menu-window-shell" kind="account-menu" theme={theme}>
      <nav className="account-menu-window window-no-drag" aria-label={payload.username ?? 'Account menu'}>
        <button type="button" className="account-menu-window__item" onClick={() => submit('change-password')}>
          <IconKey size={16} stroke={1.75} />
          <span>{payload.labels.changePassword}</span>
        </button>
        <span className="account-menu-window__divider" aria-hidden="true" />
        <button
          type="button"
          className="account-menu-window__item account-menu-window__item--danger"
          onClick={() => submit('logout')}
        >
          <IconLogout size={16} stroke={1.75} />
          <span>{payload.labels.logout}</span>
        </button>
      </nav>
    </ThemedWindowShell>
  );
}
