import React from 'react';
import ReactDOM from 'react-dom/client';
import { MantineProvider } from '@mantine/core';
import '@mantine/core/styles.css';
import { App } from './App';
import { AnnouncementPanelApp } from './AnnouncementPanelApp';
import { LanguagePickerApp } from './LanguagePickerApp';
import { NetworkLogWindowApp } from './NetworkLogWindowApp';
import { PlatformPortDialogApp } from './PlatformPortDialogApp';
import { RegisterAccountWindowApp } from './RegisterAccountWindowApp';
import './styles.css';

const params = new URLSearchParams(window.location.search);
const isAnnouncementsPanelModal = params.get('modal') === 'announcements-panel';
const isLanguagePickerModal = params.get('modal') === 'language-picker';
const isNetworkLogWindow = params.get('modal') === 'network-log';
const isPlatformPortDialogModal = params.get('modal') === 'platform-port-dialog';
const isRegisterAccountWindow = params.get('modal') === 'register-account';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <MantineProvider defaultColorScheme="light">
      {isAnnouncementsPanelModal ? (
        <AnnouncementPanelApp />
      ) : isLanguagePickerModal ? (
        <LanguagePickerApp />
      ) : isNetworkLogWindow ? (
        <NetworkLogWindowApp />
      ) : isPlatformPortDialogModal ? (
        <PlatformPortDialogApp />
      ) : isRegisterAccountWindow ? (
        <RegisterAccountWindowApp />
      ) : (
        <App />
      )}
    </MantineProvider>
  </React.StrictMode>
);
