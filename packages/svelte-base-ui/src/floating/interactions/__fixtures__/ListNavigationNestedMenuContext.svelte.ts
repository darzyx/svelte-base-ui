import { getContext, setContext } from 'svelte';

export interface NestedMenuContextValue {
  readonly activeIndex: number | null;
  readonly isOpen: boolean;
  readonly itemProps: Record<string, any>;
  readonly parent: NestedMenuContextValue | null;
  setActiveIndex(index: number | null): void;
  setHasFocusInside(value: boolean): void;
  setIsOpen(value: boolean): void;
  registerItem(node: HTMLElement, label: string | null): () => void;
  getItemIndex(node: HTMLElement | null): number;
}

const NESTED_MENU_KEY = Symbol('ListNavigationNestedMenuContext');

export function setNestedMenuContext(ctx: NestedMenuContextValue): void {
  setContext(NESTED_MENU_KEY, ctx);
}

export function getNestedMenuContext(): NestedMenuContextValue | null {
  return getContext<NestedMenuContextValue | undefined>(NESTED_MENU_KEY) ?? null;
}

export function sortByDocumentPosition(a: HTMLElement, b: HTMLElement): number {
  const position = a.compareDocumentPosition(b);
  if (
    position & Node.DOCUMENT_POSITION_FOLLOWING ||
    position & Node.DOCUMENT_POSITION_CONTAINED_BY
  ) {
    return -1;
  }
  if (
    position & Node.DOCUMENT_POSITION_PRECEDING ||
    position & Node.DOCUMENT_POSITION_CONTAINS
  ) {
    return 1;
  }
  return 0;
}
