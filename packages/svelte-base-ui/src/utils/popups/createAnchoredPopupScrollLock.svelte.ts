import { createScrollLock } from '../scrollLock.svelte.js';
import type { InteractionType } from '../../floating/types.js';

export interface AnchoredPopupScrollLockOptions {
  open: () => boolean;
  modal: () => boolean | 'trap-focus';
  openMethod: () => InteractionType | null;
  referenceElement?: () => Element | null;
}

/**
 * Locks page scroll for anchored popups (Popover, Menu, Select) when `modal === true`
 * and not opened by touch (matching upstream Base UI).
 */
export function createAnchoredPopupScrollLock(options: AnchoredPopupScrollLockOptions): void {
  createScrollLock(
    () => options.open() && options.modal() === true && options.openMethod() !== 'touch',
    options.referenceElement,
  );
}
