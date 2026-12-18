import { isElement, isShadowRoot } from '@floating-ui/utils/dom';
import { ownerDocument } from './owner.js';

/**
 * Finds the focused element through open shadow roots. Pass an element to start in its
 * own root, which can be a closed shadow root that the document can't enter.
 */
export function activeElement(node: Document | Element): Element | null {
  let root: Document | ShadowRoot;
  if (isElement(node)) {
    const rootNode = node.getRootNode();
    root = isShadowRoot(rootNode) ? rootNode : ownerDocument(node);
  } else {
    root = node;
  }

  let element = root.activeElement;

  while (element?.shadowRoot?.activeElement != null) {
    element = element.shadowRoot.activeElement;
  }

  return element;
}

export function contains(parent?: Element | null, child?: Element | null): boolean {
  if (!parent || !child) {
    return false;
  }

  const rootNode = child.getRootNode?.();

  if (parent.contains(child)) {
    return true;
  }

  if (rootNode && isShadowRoot(rootNode)) {
    let next: Node | null = child;
    while (next) {
      if (parent === next) {
        return true;
      }
      next = (next as Element).parentNode || (next as unknown as ShadowRoot).host || null;
    }
  }

  return false;
}

export function closest<K extends keyof HTMLElementTagNameMap>(
  node: Node | null | undefined,
  selector: K,
): HTMLElementTagNameMap[K] | null;
export function closest<K extends keyof SVGElementTagNameMap>(
  node: Node | null | undefined,
  selector: K,
): SVGElementTagNameMap[K] | null;
export function closest<E extends Element = Element>(
  node: Node | null | undefined,
  selector: string,
): E | null;
export function closest(node: Node | null | undefined, selector: string): Element | null {
  let current: Node | null | undefined = node;

  while (current) {
    if (isElement(current) && current.matches(selector)) {
      return current;
    }

    current =
      (current as Element).assignedSlot ??
      current.parentNode ??
      (isShadowRoot(current) ? current.host : null);
  }

  return null;
}

export function getTarget(event: Event): EventTarget | null {
  if ('composedPath' in event) {
    return event.composedPath()[0] ?? event.target;
  }

  return (event as Event).target;
}
