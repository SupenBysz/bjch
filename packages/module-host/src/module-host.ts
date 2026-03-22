export interface ModuleDescriptor {
  moduleId: string;
  displayName: string;
  version: string;
  capabilities: string[];
}

export interface ModuleRuntimeHandle {
  moduleId: string;
  version: string;
}

export interface ModuleHost {
  register(descriptor: ModuleDescriptor): Promise<ModuleRuntimeHandle>;
  unload(moduleId: string): Promise<void>;
  list(): Promise<ModuleRuntimeHandle[]>;
}

export function createModuleHostSkeleton(): ModuleHost {
  const handles = new Map<string, ModuleRuntimeHandle>();

  return {
    async register(descriptor) {
      const handle: ModuleRuntimeHandle = {
        moduleId: descriptor.moduleId,
        version: descriptor.version
      };
      handles.set(descriptor.moduleId, handle);
      return handle;
    },
    async unload(moduleId) {
      handles.delete(moduleId);
    },
    async list() {
      return Array.from(handles.values());
    }
  };
}
