import { createAnimationsFinished } from './createAnimationsFinished.svelte.js';

export interface CreateOpenChangeCompleteParameters {
  enabled?: () => boolean;
  open: () => boolean;
  getElement: () => HTMLElement | null | undefined;
  batch?: boolean;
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
    onComplete,
  } = parameters;

  const runOnceAnimationsFinish = createAnimationsFinished(getElement, open, batch);

  $effect(() => {
    if (!enabled()) {
      return undefined;
    }
    // Track open changes explicitly
    void open();

    const abortController = new AbortController();
    runOnceAnimationsFinish(onComplete, abortController.signal);

    return () => {
      abortController.abort();
    };
  });
}
