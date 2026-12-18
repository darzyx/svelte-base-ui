import { createAnimationsFinished } from './createAnimationsFinished.svelte.js';

export interface CreateOpenChangeCompleteParameters {
  enabled?: () => boolean;
  open: () => boolean;
  getElement: () => Element | null | undefined;
  batch?: boolean;
  restartKey?: () => unknown;
  onComplete: () => void;
}

/**
 * Invokes `onComplete` after any CSS open/close transition or animation completes.
 */
export function createOpenChangeComplete(parameters: CreateOpenChangeCompleteParameters): void {
  const {
    enabled = () => true,
    open,
    getElement,
    batch = false,
    restartKey,
    onComplete,
  } = parameters;

  const runOnceAnimationsFinish = createAnimationsFinished(getElement, open, batch);

  $effect(() => {
    if (!enabled()) {
      return undefined;
    }
    // Track open and restartKey changes explicitly
    void open();
    void restartKey?.();

    const abortController = new AbortController();
    runOnceAnimationsFinish(onComplete, abortController.signal);

    return () => {
      abortController.abort();
    };
  });
}
