import { Component, lazy, Suspense, type ComponentType, type ReactNode } from 'react';

type ColorScheme = 'light' | 'dark';

const MainApp = lazy(() => import('../App').then((module) => ({ default: module.App })));

const MODAL_COMPONENTS: Record<string, ComponentType> = {
  'announcements-panel': lazy(() =>
    import('../AnnouncementPanelApp').then((module) => ({ default: module.AnnouncementPanelApp }))
  ),
  'announcements-list': lazy(() =>
    import('../AnnouncementListApp').then((module) => ({ default: module.AnnouncementListApp }))
  ),
  'announcement-detail': lazy(() =>
    import('../AnnouncementDetailApp').then((module) => ({ default: module.AnnouncementDetailApp }))
  ),
  'language-picker': lazy(() =>
    import('../LanguagePickerApp').then((module) => ({ default: module.LanguagePickerApp }))
  ),
  'network-log': lazy(() =>
    import('../NetworkLogWindowApp').then((module) => ({ default: module.NetworkLogWindowApp }))
  ),
  'platform-port-dialog': lazy(() =>
    import('../PlatformPortDialogApp').then((module) => ({ default: module.PlatformPortDialogApp }))
  ),
  'login-proxy-settings': lazy(() =>
    import('../ProxySettingsWindowApp').then((module) => ({ default: module.ProxySettingsWindowApp }))
  ),
  'register-account': lazy(() =>
    import('../RegisterAccountWindowApp').then((module) => ({ default: module.RegisterAccountWindowApp }))
  ),
  'change-password': lazy(() =>
    import('../ChangePasswordWindowApp').then((module) => ({ default: module.ChangePasswordWindowApp }))
  ),
  'account-menu': lazy(() =>
    import('../AccountMenuWindowApp').then((module) => ({ default: module.AccountMenuWindowApp }))
  ),
  'privacy-guard': lazy(() =>
    import('../PrivacyGuardWindowApp').then((module) => ({ default: module.PrivacyGuardWindowApp }))
  ),
  'duplicate-fan-detection': lazy(() =>
    import('../DuplicateFanDetectionWindowApp').then((module) => ({
      default: module.DuplicateFanDetectionWindowApp
    }))
  ),
  'whatsapp-duplicate-fan-detail': lazy(() =>
    import('../WhatsAppDuplicateFanDetailWindowApp').then((module) => ({
      default: module.WhatsAppDuplicateFanDetailWindowApp
    }))
  ),
  'support-feedback': lazy(() =>
    import('../SupportFeedbackWindowApp').then((module) => ({ default: module.SupportFeedbackWindowApp }))
  ),
  'startup-splash': lazy(() =>
    import('../StartupSplashWindowApp').then((module) => ({ default: module.StartupSplashWindowApp }))
  ),
  'app-update': lazy(() =>
    import('../AppUpdateWindowApp').then((module) => ({ default: module.AppUpdateWindowApp }))
  ),
  'plugin-diagnostics': lazy(() =>
    import('../PluginDiagnosticsWindowApp').then((module) => ({ default: module.PluginDiagnosticsWindowApp }))
  ),
  'quick-phrase-edit': lazy(() =>
    import('../QuickPhraseEditWindowApp').then((module) => ({ default: module.QuickPhraseEditWindowApp }))
  ),
  'platform-auto-restore-prompt': lazy(() =>
    import('../PlatformAutoRestorePromptWindowApp').then((module) => ({
      default: module.PlatformAutoRestorePromptWindowApp
    }))
  ),
  'desktop-confirm': lazy(() =>
    import('../DesktopConfirmWindowApp').then((module) => ({ default: module.DesktopConfirmWindowApp }))
  )
};

function ModalFallback() {
  return <div className="desktop-modal-loading" aria-label="Loading" />;
}

class ModalLoadErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('[desktop-modal-router] failed to load modal chunk', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="desktop-modal-loading desktop-modal-loading--error" role="alert">
          窗口加载失败，请关闭后重试。
        </div>
      );
    }
    return this.props.children;
  }
}

function resolveModalComponent(params: URLSearchParams): ComponentType | null {
  const modalKind = params.get('modal');
  if (!modalKind) {
    return null;
  }
  return MODAL_COMPONENTS[modalKind] ?? null;
}

export function resolveForcedColorScheme(params: URLSearchParams): ColorScheme | undefined {
  const queryTheme = params.get('theme');
  return queryTheme === 'dark' || queryTheme === 'light' ? queryTheme : undefined;
}

export function DesktopAppRouter() {
  const params = new URLSearchParams(window.location.search);
  const RoutedComponent = resolveModalComponent(params) ?? MainApp;

  return (
    <ModalLoadErrorBoundary>
      <Suspense fallback={<ModalFallback />}>
        <RoutedComponent />
      </Suspense>
    </ModalLoadErrorBoundary>
  );
}
