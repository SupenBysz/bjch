import React from 'react';
import ReactDOM from 'react-dom/client';
import { MantineProvider } from '@mantine/core';
import '@mantine/core/styles.css';
import { App } from './App';
import { AnnouncementPanelApp } from './AnnouncementPanelApp';
import { LanguagePickerApp } from './LanguagePickerApp';
import { PlatformPortDialogApp } from './PlatformPortDialogApp';
import './styles.css';

const params = new URLSearchParams(window.location.search);
const isAnnouncementsPanelModal = params.get('modal') === 'announcements-panel';
const isLanguagePickerModal = params.get('modal') === 'language-picker';
const isPlatformPortDialogModal = params.get('modal') === 'platform-port-dialog';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <MantineProvider defaultColorScheme="light">
      {isAnnouncementsPanelModal ? (
        <AnnouncementPanelApp />
      ) : isLanguagePickerModal ? (
        <LanguagePickerApp />
      ) : isPlatformPortDialogModal ? (
        <PlatformPortDialogApp />
      ) : (
        <App />
      )}
    </MantineProvider>
  </React.StrictMode>
);
