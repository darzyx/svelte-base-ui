import { untrack } from 'svelte';
import { addEventListener } from '../../utils/addEventListener.js';
import { AnimationFrame } from '../../utils/animationFrame.svelte.js';
import { getCssDimensions } from '../../utils/getCssDimensions.js';
import { ownerWindow } from '../../utils/owner.js';
import { createAnimationsFinished } from '../../internals/createAnimationsFinished.svelte.js';
import { TransitionStatusDataAttributes } from '../../internals/stateAttributesMapping.js';
import type { TransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
import {
  POPUP_HEIGHT,
  POPUP_WIDTH,
  POSITIONER_HEIGHT,
  POSITIONER_WIDTH,
  setPopupSize,
  setPositionerSize,
  setSharedFixedSize,
} from '../utils/setSharedFixedSize.js';

interface Size {
  width: number;
  height: number;
}

const EMPTY_SIZE: Size = { width: 0, height: 0 };

export interface CreateNavigationMenuPopupSizeParameters {
  open: () => boolean;
  value: () => unknown;
  mounted: () => boolean;
  transitionStatus: () => TransitionStatus;
  contentRef: { readonly current: HTMLElement | null };
}

export interface CreateNavigationMenuPopupSizeReturn {
  setPopupElement: (el: HTMLElement | null) => void;
  setPositionerElement: (el: HTMLElement | null) => void;
}

/**
 * Owns the popup and positioner size variables for the whole navigation menu.
 * The popup is shared by every item, so a single owner runs one size transition at a time:
 * starting a new transition (value switch, content mutation, window resize or close) cancels
 * the pending work of the previous one.
 */
export function createNavigationMenuPopupSize(
  parameters: CreateNavigationMenuPopupSizeParameters,
): CreateNavigationMenuPopupSizeReturn {
  const { open, value, mounted, transitionStatus, contentRef } = parameters;

  let popupElement = $state.raw<HTMLElement | null>(null);
  let positionerElement = $state.raw<HTMLElement | null>(null);

  const sizeFrame = AnimationFrame.create();
  const mutationFrame = AnimationFrame.create();
  const resizeFrame = AnimationFrame.create();
  const runOnceAnimationsFinish = createAnimationsFinished(() => popupElement);

  // Last rendered popup size, kept by the ResizeObserver. Content has already
  // changed by the time a transition starts, so this is the size to animate from.
  let renderedSize: Size = EMPTY_SIZE;
  let autoSizeResetAbort: AbortController | null = null;

  function cancelPendingWork(): void {
    sizeFrame.cancel();
    mutationFrame.cancel();
    autoSizeResetAbort?.abort();
    autoSizeResetAbort = null;
  }

  function scheduleAutoSizeReset(popup: HTMLElement): void {
    const abortController = new AbortController();
    autoSizeResetAbort = abortController;

    runOnceAnimationsFinish(() => {
      autoSizeResetAbort = null;
      applyAutoSize(popup);
    }, abortController.signal);
  }

  function transitionToContentSize(popup: HTMLElement, positioner: HTMLElement, from: Size): void {
    cancelPendingWork();

    const measured = measureWithoutFixedSizes(popup, positioner);
    const target = {
      width: measured.width || renderedSize.width,
      height: measured.height || renderedSize.height,
    };
    const start = from.width === 0 || from.height === 0 ? target : from;

    setPopupSize(popup, start.width, start.height);
    setPositionerSize(positioner, target.width, target.height);

    sizeFrame.request(() => {
      setPopupSize(popup, target.width, target.height);
      scheduleAutoSizeReset(popup);
    });
  }

  function transitionInterruptedMutation(
    popup: HTMLElement,
    positioner: HTMLElement,
    from: Size,
  ): void {
    cancelPendingWork();

    if (from.width === 0 || from.height === 0) {
      return;
    }

    setSharedFixedSize(popup, positioner, from.width, from.height);

    mutationFrame.request(() => {
      mutationFrame.request(() => {
        const measured = measureWithoutFixedSizes(popup, positioner);
        const target = {
          width: measured.width || from.width,
          height: measured.height || from.height,
        };

        setSharedFixedSize(popup, positioner, from.width, from.height);

        sizeFrame.request(() => {
          setSharedFixedSize(popup, positioner, target.width, target.height);
          scheduleAutoSizeReset(popup);
        });
      });
    });
  }

  function syncToContentSize(popup: HTMLElement, positioner: HTMLElement): void {
    cancelPendingWork();

    const measured = measureWithoutFixedSizes(popup, positioner);

    if (measured.width === 0 || measured.height === 0) {
      return;
    }

    renderedSize = measured;
    applyAutoSize(popup);
    setPositionerSize(positioner, measured.width, measured.height);
  }

  $effect.pre(() => {
    const isMounted = mounted();
    const popup = popupElement;
    const positioner = positionerElement;
    if (isMounted) {
      return;
    }

    renderedSize = EMPTY_SIZE;

    // A kept-mounted popup still holds the size frozen for its exit transition,
    // which the next open would otherwise animate from.
    if (popup && positioner) {
      clearFixedSizes(popup, positioner);
    }
  });

  $effect.pre(() => {
    const popup = popupElement;
    if (!popup || typeof ResizeObserver !== 'function') {
      return undefined;
    }

    const resizeObserver = new ResizeObserver(() => {
      renderedSize = {
        width: popup.offsetWidth,
        height: popup.offsetHeight,
      };
    });

    resizeObserver.observe(popup);

    return () => {
      resizeObserver.disconnect();
    };
  });

  // The value whose content the popup was last sized for. A value switch has already
  // replaced the content when the effect runs, so the popup can no longer be
  // measured for the size to animate from.
  let sizedValue: unknown = null;
  let activeMutationObserver: MutationObserver | null = null;

  $effect(() => {
    const isOpen = open();
    const currentValue = value();
    const popup = popupElement;
    const positioner = positionerElement;
    const activeContent = contentRef.current;
    void transitionStatus();

    if (!isOpen || !popup || !positioner || !activeContent) {
      if (!isOpen) {
        sizedValue = null;
      }
      return;
    }

    const sameValue = sizedValue != null && sizedValue === currentValue;
    if (sameValue && hasNonZeroFixedPopupSize(popup)) {
      return;
    }

    const contentReplaced = sizedValue != null && sizedValue !== currentValue;
    sizedValue = currentValue;

    // Discard DOM mutations produced by the value switch itself so the MutationObserver
    // doesn't treat the panel swap as an interrupted in-panel content mutation.
    if (contentReplaced) {
      activeMutationObserver?.takeRecords();
    }

    const currentSize = getCurrentSize(popup, contentReplaced ? renderedSize : null);
    transitionToContentSize(popup, positioner, currentSize);
  });

  // Freeze the last positioner size on close so the exit transition has a stable
  // size to animate from, including controlled closes that skip the interaction path.
  $effect.pre(() => {
    const isOpen = open();
    const popup = popupElement;
    const positioner = positionerElement;
    if (isOpen || !positioner || !popup) {
      return;
    }

    cancelPendingWork();

    const { style } = positioner;
    const positionerWidth = style.getPropertyValue(POSITIONER_WIDTH);
    const positionerHeight = style.getPropertyValue(POSITIONER_HEIGHT);
    const width = parseFloat(positionerWidth);
    const height = parseFloat(positionerHeight);

    if (width > 0 && height > 0) {
      setSharedFixedSize(popup, positioner, width, height);
    }
  });

  $effect(() => {
    const isOpen = open();
    const popup = popupElement;
    const positioner = positionerElement;
    if (!isOpen || !popup || !positioner) {
      return undefined;
    }

    const win = ownerWindow(positioner);
    const unsubscribe = addEventListener(win, 'resize', () => {
      resizeFrame.request(() => syncToContentSize(popup, positioner));
    });

    return () => {
      resizeFrame.cancel();
      unsubscribe();
    };
  });

  $effect.pre(() => {
    const isOpen = open();
    void value();
    const observedElement = contentRef.current;
    const popup = popupElement;
    const positioner = positionerElement;
    const currentTransitionStatus = transitionStatus();

    if (
      !isOpen ||
      !observedElement ||
      !popup ||
      !positioner ||
      typeof MutationObserver !== 'function'
    ) {
      return undefined;
    }

    const mutationObserver = new MutationObserver(() => {
      if (isStartingTransition(popup, currentTransitionStatus)) {
        syncToContentSize(popup, positioner);
        return;
      }

      if (hasFixedPopupSize(popup)) {
        transitionInterruptedMutation(popup, positioner, {
          width: popup.offsetWidth || renderedSize.width,
          height: popup.offsetHeight || renderedSize.height,
        });
      } else {
        transitionToContentSize(popup, positioner, renderedSize);
      }
    });

    activeMutationObserver = mutationObserver;
    mutationObserver.observe(observedElement, {
      childList: true,
      subtree: true,
      characterData: true,
      // `keepMounted` submenu switches update dimensions by toggling hidden
      // content rather than inserting or removing content nodes.
      attributes: true,
      attributeFilter: ['hidden'],
    });

    return () => {
      if (activeMutationObserver === mutationObserver) {
        activeMutationObserver = null;
      }
      mutationObserver.disconnect();
    };
  });

  $effect(() => () => {
    cancelPendingWork();
    resizeFrame.cancel();
  });

  return {
    setPopupElement(el: HTMLElement | null) {
      untrack(() => {
        popupElement = el;
      });
    },
    setPositionerElement(el: HTMLElement | null) {
      untrack(() => {
        positionerElement = el;
      });
    },
  };
}

function isStartingTransition(
  popup: Readonly<HTMLElement>,
  transitionStatus: TransitionStatus,
): boolean {
  return (
    transitionStatus === 'starting' ||
    popup.hasAttribute(TransitionStatusDataAttributes.startingStyle)
  );
}

function hasFixedPopupSize(popup: HTMLElement): boolean {
  const width = popup.style.getPropertyValue(POPUP_WIDTH);
  const height = popup.style.getPropertyValue(POPUP_HEIGHT);
  return width !== '' && width !== 'auto' && height !== '' && height !== 'auto';
}

function hasNonZeroFixedPopupSize(popup: HTMLElement): boolean {
  if (!hasFixedPopupSize(popup)) {
    return false;
  }
  const width = parseFloat(popup.style.getPropertyValue(POPUP_WIDTH));
  const height = parseFloat(popup.style.getPropertyValue(POPUP_HEIGHT));
  return width > 0 && height > 0;
}

function getCurrentSize(popup: HTMLElement, sizeBeforeContentChange: Size | null): Size {
  const canMeasure =
    hasFixedPopupSize(popup) ||
    sizeBeforeContentChange == null ||
    sizeBeforeContentChange.width === 0 ||
    sizeBeforeContentChange.height === 0;

  return canMeasure ? getCssDimensions(popup) : sizeBeforeContentChange;
}

function applyAutoSize(popup: HTMLElement): void {
  popup.style.setProperty(POPUP_WIDTH, 'auto');
  popup.style.setProperty(POPUP_HEIGHT, 'auto');
}

function clearFixedSizes(popup: HTMLElement, positioner: HTMLElement): void {
  popup.style.removeProperty(POPUP_WIDTH);
  popup.style.removeProperty(POPUP_HEIGHT);
  positioner.style.removeProperty(POSITIONER_WIDTH);
  positioner.style.removeProperty(POSITIONER_HEIGHT);
}

function measureWithoutFixedSizes(popup: HTMLElement, positioner: HTMLElement): Size {
  clearFixedSizes(popup, positioner);
  return getCssDimensions(popup);
}
