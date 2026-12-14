import type { Side } from '../../internals/createAnchorPositioning.svelte.js';
import type { ComboboxStore } from '../store/ComboboxStore.svelte.js';

/**
 * The popup side is only meaningful while the positioner is mounted, as the store retains the
 * last resolved side after the popup unmounts.
 */
export function getPopupSide(store: ComboboxStore): Side | null {
  return store.mounted && store.positionerElement ? store.popupSide : null;
}

/**
 * The arrow keys that move the chip highlight backwards and forwards, in that order.
 */
export function getChipNavigationKeys(direction: 'ltr' | 'rtl') {
  return direction === 'rtl'
    ? (['ArrowRight', 'ArrowLeft'] as const)
    : (['ArrowLeft', 'ArrowRight'] as const);
}

/**
 * Where the highlight lands once the chip at `index` is removed, or `undefined` for no highlight.
 */
export function getIndexAfterChipRemoval(index: number, chipCount: number): number | undefined {
  const nextIndex = index >= chipCount - 1 ? chipCount - 2 : index;
  return nextIndex >= 0 ? nextIndex : undefined;
}

/**
 * Commits the highlighted item by clicking it, tagging the originating event so the item's
 * handler can attribute the selection to it.
 */
export function clickHighlightedItem(
  store: {
    getListElementAt(index: number): HTMLElement | null | undefined;
    selectionEvent: Event | null;
  },
  activeIndex: number,
  nativeEvent: KeyboardEvent,
): void {
  const listItem = store.getListElementAt(activeIndex);

  if (listItem) {
    store.selectionEvent = nativeEvent;
    listItem.click();
    store.selectionEvent = null;
  }
}
