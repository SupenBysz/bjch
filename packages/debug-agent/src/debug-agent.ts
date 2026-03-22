import type { DebugCommandV1 } from '@kt3/contracts';

export interface RuntimeSnapshot {
  state: 'idle' | 'attached';
  pluginId?: string;
  sessionId?: string;
}

export interface DebugAgent {
  execute(command: DebugCommandV1): Promise<void>;
  snapshot(): Promise<RuntimeSnapshot>;
}

export function createDebugAgentSkeleton(): DebugAgent {
  return {
    async execute() {
      return;
    },
    async snapshot() {
      return {
        state: 'idle'
      };
    }
  };
}
