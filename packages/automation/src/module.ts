import type { ConversationEventV1 } from '@kt3/contracts';
import type { AutomationExecutionModeV1, AutomationTaskV1 } from './models';

export interface AutomationSnapshot {
  executionMode: AutomationExecutionModeV1;
  taskCount: number;
  lastTask?: AutomationTaskV1;
}

export interface AutomationModule {
  ingest(event: ConversationEventV1): Promise<void>;
  listTasks(): Promise<AutomationTaskV1[]>;
  snapshot(): Promise<AutomationSnapshot>;
}

export interface AutomationModuleOptions {
  executionMode: AutomationExecutionModeV1;
  onTaskQueued?: (task: AutomationTaskV1) => Promise<void> | void;
}

export function createAutomationModuleSkeleton(options: AutomationModuleOptions): AutomationModule {
  const tasks: AutomationTaskV1[] = [];

  return {
    async ingest() {
      return;
    },
    async listTasks() {
      return tasks;
    },
    async snapshot() {
      return {
        executionMode: options.executionMode,
        taskCount: tasks.length,
        lastTask: tasks.at(-1)
      };
    }
  };
}
