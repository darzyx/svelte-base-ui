import { dispatchClickWithModifiers } from '../../utils/dispatchClickWithModifiers.js';
import { platform } from '../../utils/platform/index.js';
import type { ContextMenuRootContextValue } from '../../context-menu/ContextMenuContext.svelte.js';
import type { MenuStore } from '../store/MenuStore.svelte.js';

/**
 * Shared drag-release (`mouseup`) activation for regular menu items (`Item`, `CheckboxItem`,
 * `RadioItem`, `LinkItem`). Focuses the item before dispatching the synthetic click when not
 * using virtual focus, including on disabled items (whose `onclick` prevents activation).
 */
export function handleMenuItemMouseUp(
  event: MouseEvent,
  itemElement: HTMLElement | null,
  store: MenuStore<any>,
  contextMenuCtx: ContextMenuRootContextValue | null,
): void {
  const isContextMenu = contextMenuCtx !== null || store.isContextMenu;
  if (contextMenuCtx) {
    const initialCursorPoint = contextMenuCtx.initialCursorPoint;
    contextMenuCtx.setInitialCursorPoint(null);
    if (
      isContextMenu &&
      initialCursorPoint &&
      Math.abs(event.clientX - initialCursorPoint.x) <= 1 &&
      Math.abs(event.clientY - initialCursorPoint.y) <= 1
    ) {
      return;
    }

    if (isContextMenu && !platform.os.mac && event.button === 2) {
      return;
    }
  }

  if (itemElement && store.allowMouseUpTrigger && (!isContextMenu || event.button === 2)) {
    store.allowMouseUpTrigger = false;
    // Drag release has no mousedown on this item. Focus it before activation so
    // arrow navigation continues from it when the menu stays open.
    if (!store.virtualFocus) {
      itemElement.focus({ preventScroll: true });
    }
    dispatchClickWithModifiers(itemElement, event, {
      detail: 1,
      pointerType: 'mouse',
    });
  }
}
