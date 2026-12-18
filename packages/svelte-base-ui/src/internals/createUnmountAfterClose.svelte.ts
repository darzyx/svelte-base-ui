import { untrack } from 'svelte';
import { createTransitionStatus, type TransitionStatus } from './createTransitionStatus.svelte.js';
import { createOpenChangeComplete } from './createOpenChangeComplete.svelte.js';

export interface CreateUnmountAfterCloseParameters {
  open: () => boolean;
  getElement: () => Element | null | undefined;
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
  let unmountRequest = $state(0);
  let unmountRequestCounter = 0;
  let pendingUnmount: number | null = null;
  let unmountedInCommit = false;

  function unmount(): void {
    unmountedInCommit = true;
    mountedSync = false;
    transition.setMounted(false);
    onUnmount();
  }

  $effect.pre(() => {
    const isMounted = transition.mounted;
    const isOpen = open();
    const currentRequest = unmountRequest;
    if (!unmountedInCommit) {
      mountedSync = isMounted;
    }
    unmountedInCommit = false;
    if (pendingUnmount !== null && pendingUnmount <= currentRequest) {
      pendingUnmount = null;
      if (!isOpen && mountedSync) {
        unmount();
      }
    }
  });

  function forceUnmount(): void {
    if (!mountedSync) {
      return;
    }
    if (untrack(open)) {
      unmountRequestCounter += 1;
      pendingUnmount = unmountRequestCounter;
      unmountRequest = unmountRequestCounter;
      return;
    }
    unmount();
  }

  const waitsForClose = $derived(transition.mounted && !open() && !preventUnmountingOnClose);

  // Restart the wait if the popup element attaches after close waiting started.
  const attachedElement = $derived(waitsForClose ? getElement() : null);

  createOpenChangeComplete({
    enabled: () => waitsForClose,
    open,
    getElement,
    restartKey: () => attachedElement,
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
