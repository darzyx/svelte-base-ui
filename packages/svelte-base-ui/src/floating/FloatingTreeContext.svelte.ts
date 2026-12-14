import { getContext, setContext } from 'svelte';
import type { FloatingNodeType, FloatingTreeType } from './types.js';
import { FloatingTreeStore } from './FloatingTreeStore.js';

const FLOATING_NODE_KEY = Symbol('FloatingNodeContext');
const FLOATING_TREE_KEY = Symbol('FloatingTreeContext');

export function setFloatingNodeContext(node: FloatingNodeType): void {
  setContext(FLOATING_NODE_KEY, node);
}

export function setFloatingTreeContext(tree: FloatingTreeType): void {
  setContext(FLOATING_TREE_KEY, tree);
}

export function useFloatingParentNodeId(): string | null {
  return getContext<FloatingNodeType | undefined>(FLOATING_NODE_KEY)?.id ?? null;
}

export function useFloatingTree(externalTree?: FloatingTreeStore): FloatingTreeType | null {
  const contextTree = getContext<FloatingTreeType | undefined>(FLOATING_TREE_KEY) ?? null;
  return externalTree ?? contextTree;
}

/**
 * Registers a node into the nearest `FloatingTree` and returns its stable id.
 * Must be called during component initialization where `$props.id()` is valid.
 */
export function createFloatingNodeId(
  id: string,
  externalTree?: FloatingTreeStore,
): string {
  const tree = useFloatingTree(externalTree);
  const parentId = useFloatingParentNodeId();

  $effect.pre(() => {
    if (!tree) {
      return undefined;
    }

    const node: FloatingNodeType = { id, parentId };
    tree.addNode(node);
    return () => {
      tree.removeNode(node);
    };
  });

  return id;
}

export { FloatingTreeStore };
