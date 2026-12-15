import type { FloatingTreeStore } from '../../floating/FloatingTreeStore.js';
import { contains, getNodeChildren } from '../../floating/index.js';

interface Targets {
  currentTarget: HTMLElement | null;
  relatedTarget: HTMLElement | null;
}

interface Params {
  popupElement: HTMLElement | null;
  rootRef: { current: HTMLElement | null };
  tree: FloatingTreeStore | null;
  nodeId: string | undefined;
}

export function isOutsideMenuEvent(
  { currentTarget, relatedTarget }: Targets,
  params: Params,
): boolean {
  const { popupElement, rootRef, tree, nodeId } = params;

  const nodeChildrenContains = tree
    ? getNodeChildren(tree.nodes, nodeId).some((node) =>
        contains(node.context?.elements.floating, relatedTarget),
      )
    : false;

  if (!popupElement) {
    return !contains(rootRef.current, relatedTarget) && !nodeChildrenContains;
  }

  return (
    !contains(popupElement, currentTarget) &&
    !contains(popupElement, relatedTarget) &&
    !contains(rootRef.current, relatedTarget) &&
    !nodeChildrenContains
  );
}
