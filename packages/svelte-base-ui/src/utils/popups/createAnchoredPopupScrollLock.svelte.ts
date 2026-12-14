import { ownerDocument } from '../owner.js';
import { createScrollLock } from '../scrollLock.svelte.js';

// Touch-opened popups normally avoid scroll locking so users can still swipe outside to dismiss.
// Re-enable scroll lock only when the popup is effectively full-width (20px total gutter tolerance).
const VIEWPORT_WIDTH_TOLERANCE_PX = 20;

export interface AnchoredPopupScrollLockOptions {
  enabled: () => boolean;
  touchOpen: () => boolean;
  positionerElement: () => HTMLElement | null;
  referenceElement?: () => Element | null;
}

/**
 * Manages scroll lock for anchored popups (Popover, Menu, Select).
 * For non-touch opens, scroll lock applies whenever `enabled()` is true (modal === true && non-hover).
 * For touch opens, scroll lock applies only when the positioner width is effectively viewport-sized.
 */
export function createAnchoredPopupScrollLock(options: AnchoredPopupScrollLockOptions): void {
  let touchOpenShouldLockScroll = $state(false);

  $effect.pre(() => {
    const enabled = options.enabled();
    const touchOpen = options.touchOpen();
    const positionerElement = options.positionerElement();

    if (!enabled || !touchOpen || positionerElement == null) {
      touchOpenShouldLockScroll = false;
      return;
    }

    const viewportWidth = ownerDocument(positionerElement).documentElement.clientWidth;
    const popupWidth = positionerElement.offsetWidth;

    touchOpenShouldLockScroll =
      viewportWidth > 0 &&
      popupWidth > 0 &&
      popupWidth >= viewportWidth - VIEWPORT_WIDTH_TOLERANCE_PX;
  });

  createScrollLock(
    () => options.enabled() && (!options.touchOpen() || touchOpenShouldLockScroll),
    options.referenceElement,
  );
}
