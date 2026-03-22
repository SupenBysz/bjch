import type { ProxyAssignmentPolicy, ProxyNode, ProxySelectionContext } from './policy';

export interface ProxySelector {
  select(context: ProxySelectionContext): Promise<ProxyNode | null>;
}

export function createProxySelectorSkeleton(policy: ProxyAssignmentPolicy): ProxySelector {
  return {
    async select(context) {
      if (policy.mode === 'manual' && context.manualNodeId) {
        return policy.nodes.find((node) => node.id === context.manualNodeId) ?? null;
      }
      return policy.nodes.find((node) => node.healthy) ?? null;
    }
  };
}
