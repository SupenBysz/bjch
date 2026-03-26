import { contextBridge, ipcRenderer } from 'electron';
import type { HostRuntimeSnapshot } from '@kt3/host-core';
import type {
  DesktopAuthSnapshotV1,
  DesktopLoginDiagnosticsV1,
  RuntimeBridgeLogSignalV1,
  RuntimeBridgeTargetMetaV1,
  RuntimeInjectionSignalTypeV1,
  RuntimeSendGateResultV1
} from '@kt3/contracts';

export interface DesktopBridgeApi {
  version: string;
  ping(): string;
  getAuthSnapshot(): Promise<DesktopAuthSnapshotV1>;
  getLoginDiagnostics(): Promise<DesktopLoginDiagnosticsV1>;
  login(args: { username: string; password: string }): Promise<DesktopAuthSnapshotV1>;
  logout(): Promise<DesktopAuthSnapshotV1>;
  getRuntimeSummary(): Promise<HostRuntimeSnapshot>;
}

export interface RuntimeBridgeApi {
  target: RuntimeBridgeTargetMetaV1 | null;
  emit(type: RuntimeInjectionSignalTypeV1, payload: Record<string, unknown>): Promise<void>;
  requestSendGate(args: {
    conversationId: string;
    text: string;
    clientMessageId?: string;
    replyToMessageId?: string;
  }): Promise<RuntimeSendGateResultV1>;
  log(level: RuntimeBridgeLogSignalV1['level'], message: string, extra?: Record<string, unknown>): Promise<void>;
}

function resolveRuntimeTargetMeta(): RuntimeBridgeTargetMetaV1 | null {
  const argv = process.argv;
  const platformArg = argv.find((entry) => entry.startsWith('--kt3-runtime-platform='));
  const viewArg = argv.find((entry) => entry.startsWith('--kt3-runtime-view='));
  const accountArg = argv.find((entry) => entry.startsWith('--kt3-runtime-account='));

  const platform = platformArg?.split('=')[1];
  const viewId = viewArg?.split('=')[1];
  const accountId = accountArg?.split('=')[1];

  if (!platform || !viewId || !accountId) {
    return null;
  }

  return {
    platform,
    viewId,
    accountId
  };
}

const runtimeTarget = resolveRuntimeTargetMeta();

const bridgeApi: DesktopBridgeApi = {
  version: '3.6.0',
  ping() {
    return 'kt3-desktop-preload-ok';
  },
  async getAuthSnapshot() {
    return ipcRenderer.invoke('kt3-desktop:get-auth-snapshot');
  },
  async getLoginDiagnostics() {
    return ipcRenderer.invoke('kt3-desktop:get-login-diagnostics');
  },
  async login(args) {
    return ipcRenderer.invoke('kt3-desktop:auth-login', args);
  },
  async logout() {
    return ipcRenderer.invoke('kt3-desktop:auth-logout');
  },
  async getRuntimeSummary() {
    return ipcRenderer.invoke('kt3-desktop:get-runtime-summary');
  }
};

const runtimeBridgeApi: RuntimeBridgeApi = {
  target: runtimeTarget,
  async emit(type, payload) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    await ipcRenderer.invoke('kt3-desktop:runtime-emit', {
      ...runtimeTarget,
      occurredAt: new Date().toISOString(),
      type,
      payload
    });
  },
  async requestSendGate(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return ipcRenderer.invoke('kt3-desktop:runtime-request-send-gate', {
      ...runtimeTarget,
      occurredAt: new Date().toISOString(),
      ...args
    });
  },
  async log(level, message, extra) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    await ipcRenderer.invoke('kt3-desktop:runtime-log', {
      ...runtimeTarget,
      occurredAt: new Date().toISOString(),
      level,
      message,
      extra
    });
  }
};

contextBridge.exposeInMainWorld('kt3Desktop', bridgeApi);
contextBridge.exposeInMainWorld('kt3RuntimeBridge', runtimeBridgeApi);
