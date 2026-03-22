import { contextBridge, ipcRenderer } from 'electron';
import type { HostRuntimeSnapshot } from '@kt3/host-core';

export interface DesktopBridgeApi {
  version: string;
  ping(): string;
  getRuntimeSummary(): Promise<HostRuntimeSnapshot>;
}

const bridgeApi: DesktopBridgeApi = {
  version: '0.1.0',
  ping() {
    return 'kt3-desktop-preload-ok';
  },
  async getRuntimeSummary() {
    return ipcRenderer.invoke('kt3-desktop:get-runtime-summary');
  }
};

contextBridge.exposeInMainWorld('kt3Desktop', bridgeApi);
