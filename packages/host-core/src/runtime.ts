export interface HostIdentity {
  appName: string;
  appVersion: string;
  deviceId: string;
}

export interface HostBootstrapOptions {
  mode: 'development' | 'production' | 'test';
  runtimeMode: 'official' | 'private';
}

export interface HostRuntimeContext {
  identity: HostIdentity;
  options: HostBootstrapOptions;
}

export interface HostRuntime {
  context: HostRuntimeContext;
  start(): Promise<void>;
  stop(): Promise<void>;
}

export function createHostRuntimeSkeleton(context: HostRuntimeContext): HostRuntime {
  return {
    context,
    async start() {
      return;
    },
    async stop() {
      return;
    }
  };
}
