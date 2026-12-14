import { untrack } from 'svelte';
import {
  createTransitionStatus,
  type TransitionStatus,
} from './createTransitionStatus.svelte.js';
import { createOpenChangeComplete } from './createOpenChangeComplete.svelte.js';

export interface CreateUnmountAfterCloseParameters {
  open: () => boolean;
  getElement: () => HTMLElement | null | undefined;
  preventUnmountOnClose: () => boolean;
  setPreventUnmountOnClose: (value: boolean) => void;
  onUnmount: () => void;
  animateInitialOpen?: boolean;
}

export interface CreateUnmountAfterCloseReturn {
  readonly mounted: boolean;
  readonly transitionStatus: TransitionStatus;
  readonly preventUnmountingOnClose: boolean;
  forceUnmount: () => void;
}

/**
 * Keeps a popup mounted through its closing animation and unmounts it once the
 * animation finishes, unless the close cycle opted out via `preventUnmountOnClose()`.
 * Calls `onUnmount()` once per real unmount (never on initial mount when closed).
 */
export function createUnmountAfterClose(
  parameters: CreateUnmountAfterCloseParameters,
): CreateUnmountAfterCloseReturn {
  const {
    open,
    getElement,
    preventUnmountOnClose,
    setPreventUnmountOnClose,
    onUnmount,
    animateInitialOpen = false,
  } = parameters;

  const transition = createTransitionStatus(
    open,
    () => false,
    () => false,
    animateInitialOpen,
  );

  const preventUnmountingOnClose = $derived(open() ? false : preventUnmountOnClose());

  $effect.pre(() => {
    if (open()) {
      setPreventUnmountOnClose(false);
    }
  });

  let mountedSync = untrack(() => transition.mounted);
  let pendingUnmount = false;

  function unmount(): void {
    mountedSync = false;
    transition.setMounted(false);
    onUnmount();
  }

  $effect.pre(() => {
    const isMounted = transition.mounted;
    const isOpen = open();
    mountedSync = isMounted;
    if (pendingUnmount) {
      pendingUnmount = false;
      if (!isOpen && isMounted) {
        unmount();
      }
    }
  });

  function forceUnmount(): void {
    if (!mountedSync) {
      return;
    }
    if (untrack(open)) {
      pendingUnmount = true;
      return;
    }
    unmount();
  }

  createOpenChangeComplete({
    enabled: () => transition.mounted && !open() && !preventUnmountingOnClose,
    open,
    getElement,
    onComplete() {
      if (!untrack(open)) {
        forceUnmount();
      }
    },
  });

  return {
    get mounted() {
      return transition.mounted;
    },
    get transitionStatus() {
      return transition.transitionStatus;
    },
    get preventUnmountingOnClose() {
      return preventUnmountingOnClose;
    },
    forceUnmount,
  };
}
