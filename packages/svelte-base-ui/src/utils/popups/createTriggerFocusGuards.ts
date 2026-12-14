import { flushSync } from 'svelte';
import { getTabbableNearElement, isOutsideEvent } from '../../floating/utils/tabbable.js';
import {
  createChangeEventDetails,
  type BaseUIChangeEventDetails,
} from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';

export interface TriggerFocusGuardStore {
  readonly positionerElement: HTMLElement | null;
  setOpen(open: boolean, eventDetails: BaseUIChangeEventDetails<typeof REASONS.focusOut>): void;
  readonly context: {
    beforeTriggerFocusGuardEl: HTMLSpanElement | null;
    beforeContentFocusGuardEl: HTMLSpanElement | null;
    triggerFocusTargetEl: HTMLElement | null;
  };
}

/**
 * Provides focus guard handlers for non-modal popup triggers (Popover, Menu).
 * Places invisible focus guards before and after the active trigger so pressing Tab
 * enters the portaled popup content and tabbing out closes the popup cleanly.
 */
export function createTriggerFocusGuards(
  getStore: () => TriggerFocusGuardStore,
  getTriggerElement: () => HTMLElement | null,
) {
  function closeAndFocus(
    event: FocusEvent,
    direction: 1 | -1,
    positionerElement: HTMLElement | null,
  ): void {
    const guard = event.currentTarget as HTMLElement;
    const store = getStore();

    flushSync(() => {
      store.setOpen(false, createChangeEventDetails(REASONS.focusOut, event, guard));
    });

    getTabbableNearElement(
      guard.isConnected ? guard : getTriggerElement(),
      direction,
      positionerElement,
    )?.focus();
  }

  function handlePreFocusGuardFocus(event: FocusEvent): void {
    closeAndFocus(event, -1, getStore().positionerElement);
  }

  function handleFocusTargetFocus(event: FocusEvent): void {
    const store = getStore();
    const positionerElement = store.positionerElement;
    if (positionerElement && isOutsideEvent(event, positionerElement)) {
      store.context.beforeContentFocusGuardEl?.focus();
    } else {
      closeAndFocus(event, 1, positionerElement);
    }
  }

  return {
    handlePreFocusGuardFocus,
    handleFocusTargetFocus,
  };
}
