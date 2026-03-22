import { contextBridge } from 'electron';

export interface DesktopBridgeApi {
  version: string;
  ping(): string;
}

const bridgeApi: DesktopBridgeApi = {
  version: '0.1.0',
  ping() {
    return 'kt3-desktop-preload-ok';
  }
};

contextBridge.exposeInMainWorld('kt3Desktop', bridgeApi);
