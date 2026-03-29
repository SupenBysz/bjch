import React from 'react';
import ReactDOM from 'react-dom/client';
import { MantineProvider } from '@mantine/core';
import '@mantine/core/styles.css';
import { App } from './App';
import { LanguagePickerApp } from './LanguagePickerApp';
import { PlatformPortDialogApp } from './PlatformPortDialogApp';
import './styles.css';

const params = new URLSearchParams(window.location.search);
const isLanguagePickerModal = params.get('modal') === 'language-picker';
const isPlatformPortDialogModal = params.get('modal') === 'platform-port-dialog';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <MantineProvider defaultColorScheme="light">
      {isLanguagePickerModal ? <LanguagePickerApp /> : isPlatformPortDialogModal ? <PlatformPortDialogApp /> : <App />}
    </MantineProvider>
  </React.StrictMode>
);
