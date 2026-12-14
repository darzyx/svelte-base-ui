import { getWindow, isElement, isHTMLElement } from '@floating-ui/utils/dom';
import { addEventListener } from '../../utils/addEventListener.js';
import { mergeCleanups } from '../../utils/mergeCleanups.js';
import { ownerDocument } from '../../utils/owner.js';
import { platform } from '../../utils/platform/index.js';
import { Timeout } from '../../utils/timeout.svelte.js';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import type {
  ElementProps,
  FloatingRootContextInput,
  FloatingUIOpenChangeDetails,
} from '../types.js';
import { createAttribute } from '../utils/createAttribute.js';
import {
  activeElement,
  contains,
  getTarget,
  isTargetInsideEnabledTrigger,
  isTypeableElement,
  matchesFocusVisible,
} from '../utils/element.js';

const isMacSafari = platform.os.mac && platform.engine.webkit;

export interface CreateFocusOptions {
  enabled?: () => boolean;
  delay?: () => number | undefined;
}

/**
 * Opens the floating element while the reference element has focus (`:focus-visible`).
 */
export function createFocus(
  storeInput: FloatingRootContextInput,
  options: CreateFocusOptions = {},
): () => ElementProps {
  const getStore = typeof storeInput === 'function' ? storeInput : () => storeInput;

  let blockFocus = false;
  let blockedReference: Element | null = null;
  let keyboardModality = true;

  const timeout = Timeout.create();

  $effect(() => {
    const store = getStore();
    const enabled = options.enabled?.() ?? true;
    const domReference = store.domReferenceElement;
    if (!enabled) {
      return undefined;
    }

    const win = getWindow(domReference);

    function onBlur(): void {
      const currentStore = getStore();
      const currentDomReference = currentStore.domReferenceElement;
      if (
        !currentStore.open &&
        isHTMLElement(currentDomReference) &&
        currentDomReference === activeElement(ownerDocument(currentDomReference))
      ) {
        blockFocus = true;
        blockedReference = currentDomReference;
      }
    }

    function onKeyDown(): void {
      keyboardModality = true;
    }

    function onPointerDown(): void {
      keyboardModality = false;
    }

    return mergeCleanups(
      addEventListener(win, 'blur', onBlur),
      isMacSafari && addEventListener(win, 'keydown', onKeyDown, true),
      isMacSafari && addEventListener(win, 'pointerdown', onPointerDown, true),
    );
  });

  $effect(() => {
    const store = getStore();
    const { events } = store.context;
    const enabled = options.enabled?.() ?? true;
    if (!enabled) {
      return undefined;
    }

    function onOpenChangeLocal(details: FloatingUIOpenChangeDetails): void {
      if (details.reason === REASONS.triggerPress || details.reason === REASONS.escapeKey) {
        const referenceElement = getStore().domReferenceElement;
        if (isElement(referenceElement)) {
          blockedReference = referenceElement;
          blockFocus = true;
        }
      }
    }

    events.on('openchange', onOpenChangeLocal);
    return () => {
      events.off('openchange', onOpenChangeLocal);
    };
  });

  $effect(() => () => timeout.clear());

  function resetBlockedFocus(): void {
    blockFocus = false;
    blockedReference = null;
  }

  const reference: Record<string, any> = {
    onmouseleave() {
      resetBlockedFocus();
    },
    onfocus(event: FocusEvent) {
      const store = getStore();
      const focusTarget = event.currentTarget as Element;

      if (blockFocus) {
        if (blockedReference === focusTarget) {
          return;
        }
        resetBlockedFocus();
      }

      const target = getTarget(event);

      if (isElement(target)) {
        if (isMacSafari && !event.relatedTarget) {
          if (!keyboardModality && !isTypeableElement(target)) {
            return;
          }
        } else if (!matchesFocusVisible(target)) {
          return;
        }
      }

      const movedFromOtherEnabledTrigger = isTargetInsideEnabledTrigger(
        event.relatedTarget,
        store.context.triggerElements,
      );

      const currentTarget = event.currentTarget as HTMLElement;
      const delay = options.delay?.();

      if ((store.open && movedFromOtherEnabledTrigger) || !delay) {
        store.setOpen(
          true,
          createChangeEventDetails(REASONS.triggerFocus, event, currentTarget),
        );
        return;
      }

      timeout.start(delay, () => {
        if (blockFocus) {
          return;
        }
        getStore().setOpen(
          true,
          createChangeEventDetails(REASONS.triggerFocus, event, currentTarget),
        );
      });
    },
    onblur(event: FocusEvent) {
      resetBlockedFocus();

      const relatedTarget = event.relatedTarget;

      const movedToFocusGuard =
        isElement(relatedTarget) &&
        relatedTarget.hasAttribute(createAttribute('focus-guard')) &&
        relatedTarget.getAttribute('data-type') === 'outside';

      timeout.start(0, () => {
        const store = getStore();
        const domReference = store.domReferenceElement;
        const activeEl = activeElement(ownerDocument(domReference));

        if (!relatedTarget && activeEl === domReference) {
          return;
        }

        if (
          contains(store.context.dataRef.current.floatingContext?.elements.floating, activeEl) ||
          contains(domReference, activeEl) ||
          movedToFocusGuard
        ) {
          return;
        }

        const nextFocusedElement = relatedTarget ?? activeEl;
        if (isTargetInsideEnabledTrigger(nextFocusedElement, store.context.triggerElements)) {
          return;
        }

        store.setOpen(false, createChangeEventDetails(REASONS.triggerFocus, event));
      });
    },
  };

  return () => ((options.enabled?.() ?? true) ? { reference, trigger: reference } : {});
}
