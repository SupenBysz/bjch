import React from 'react';
import ReactDOM from 'react-dom/client';
import { MantineProvider } from '@mantine/core';
import '@mantine/core/styles.css';
import { App } from './App';
import { AnnouncementPanelApp } from './AnnouncementPanelApp';
import { AnnouncementListApp } from './AnnouncementListApp';
import { AnnouncementDetailApp } from './AnnouncementDetailApp';
import { LanguagePickerApp } from './LanguagePickerApp';
import { NetworkLogWindowApp } from './NetworkLogWindowApp';
import { PlatformPortDialogApp } from './PlatformPortDialogApp';
import { ProxySettingsWindowApp } from './ProxySettingsWindowApp';
import { RegisterAccountWindowApp } from './RegisterAccountWindowApp';
import { DuplicateFanDetectionWindowApp } from './DuplicateFanDetectionWindowApp';
import { WhatsAppDuplicateFanDetailWindowApp } from './WhatsAppDuplicateFanDetailWindowApp';
import { SupportFeedbackWindowApp } from './SupportFeedbackWindowApp';
import { StartupSplashWindowApp } from './StartupSplashWindowApp';
import { AppUpdateWindowApp } from './AppUpdateWindowApp';
import './styles.css';

const params = new URLSearchParams(window.location.search);
const modalKind = params.get('modal');
const isAnnouncementsPanelModal = modalKind === 'announcements-panel';
const isAnnouncementsListModal = modalKind === 'announcements-list';
const isAnnouncementDetailModal = modalKind === 'announcement-detail';
const isLanguagePickerModal = params.get('modal') === 'language-picker';
const isNetworkLogWindow = params.get('modal') === 'network-log';
const isPlatformPortDialogModal = params.get('modal') === 'platform-port-dialog';
const isProxySettingsWindow = params.get('modal') === 'login-proxy-settings';
const isRegisterAccountWindow = params.get('modal') === 'register-account';
const isDuplicateFanDetectionWindow = params.get('modal') === 'duplicate-fan-detection';
const isWhatsAppDuplicateFanDetailWindow = params.get('modal') === 'whatsapp-duplicate-fan-detail';
const isSupportFeedbackWindow = params.get('modal') === 'support-feedback';
const isStartupSplashWindow = params.get('modal') === 'startup-splash';
const isAppUpdateWindow = params.get('modal') === 'app-update';
const queryTheme = params.get('theme');
const forcedColorScheme = queryTheme === 'dark' || queryTheme === 'light' ? queryTheme : undefined;

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <MantineProvider defaultColorScheme="light" forceColorScheme={forcedColorScheme}>
      {isAnnouncementDetailModal ? (
        <AnnouncementDetailApp />
      ) : isAnnouncementsListModal ? (
        <AnnouncementListApp />
      ) : isAnnouncementsPanelModal ? (
        <AnnouncementPanelApp />
      ) : isLanguagePickerModal ? (
        <LanguagePickerApp />
      ) : isNetworkLogWindow ? (
        <NetworkLogWindowApp />
      ) : isPlatformPortDialogModal ? (
        <PlatformPortDialogApp />
      ) : isProxySettingsWindow ? (
        <ProxySettingsWindowApp />
      ) : isRegisterAccountWindow ? (
        <RegisterAccountWindowApp />
      ) : isDuplicateFanDetectionWindow ? (
        <DuplicateFanDetectionWindowApp />
      ) : isWhatsAppDuplicateFanDetailWindow ? (
        <WhatsAppDuplicateFanDetailWindowApp />
      ) : isSupportFeedbackWindow ? (
        <SupportFeedbackWindowApp />
      ) : isStartupSplashWindow ? (
        <StartupSplashWindowApp />
      ) : isAppUpdateWindow ? (
        <AppUpdateWindowApp />
      ) : (
        <App />
      )}
    </MantineProvider>
  </React.StrictMode>
);
