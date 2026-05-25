import React from 'react';
import ReactDOM from 'react-dom/client';
import { MantineProvider } from '@mantine/core';
import '@mantine/core/styles.css';
import { DesktopAppRouter, resolveForcedColorScheme } from './app/modalRouter';
import './styles/index.css';

const params = new URLSearchParams(window.location.search);
const forcedColorScheme = resolveForcedColorScheme(params);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <MantineProvider defaultColorScheme="light" forceColorScheme={forcedColorScheme}>
      <DesktopAppRouter />
    </MantineProvider>
  </React.StrictMode>
);
