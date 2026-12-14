import { isShadowRoot } from '@floating-ui/utils/dom';

const portalOriginMap = new WeakMap<Node, Node | null>();
const dismissMarkInsideMap = new WeakMap<Node, Set<() => void>>();

/**
 * Records the logical parent node where a portal was rendered before it was
 * moved to its target container, so ancestor floating dismiss handlers can
 * still treat interactions inside portaled children as inside their tree.
 */
export function registerPortalOrigin(portalNode: Node, originParent: Node | null): () => void {
  portalOriginMap.set(portalNode, originParent);
  return () => {
    portalOriginMap.delete(portalNode);
  };
}

/**
 * Registers a `markInsideTree` callback on an element that receives floating
 * dismiss props.
 */
export function registerDismissInsideElement(node: Node, markInside: () => void): () => void {
  let set = dismissMarkInsideMap.get(node);
  if (!set) {
    set = new Set();
    dismissMarkInsideMap.set(node, set);
  }
  set.add(markInside);

  return () => {
    const existing = dismissMarkInsideMap.get(node);
    if (!existing) {
      return;
    }
    existing.delete(markInside);
    if (existing.size === 0) {
      dismissMarkInsideMap.delete(node);
    }
  };
}

/**
 * Walks up the logical DOM + portal tree starting from a portal's original
 * mount parent and notifies any enclosing dismiss handlers that an interaction
 * occurred inside their component subtree.
 */
export function markAncestorsInsideTree(portalNode: Node): void {
  let current: Node | null = portalOriginMap.get(portalNode) ?? null;

  while (current) {
    const callbacks = dismissMarkInsideMap.get(current);
    if (callbacks) {
      for (const cb of callbacks) {
        cb();
      }
    }

    if (portalOriginMap.has(current)) {
      current = portalOriginMap.get(current) ?? null;
    } else if (current.parentNode) {
      current = current.parentNode;
    } else if (isShadowRoot(current)) {
      current = current.host;
    } else {
      current = null;
    }
  }
}
