import { noop } from '../../internals/noop.js';
import type { FocusableElement } from './tabbable.js';

export interface EnqueueFocusOptions {
  preventScroll?: boolean | undefined;
  sync?: boolean | undefined;
  shouldFocus?: (() => boolean) | undefined;
}

let rafId = 0;

export function enqueueFocus(
  el: FocusableElement | null | undefined,
  options: EnqueueFocusOptions = {},
): () => void {
  const { preventScroll = false, sync = false, shouldFocus } = options;

  if (typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(rafId);
  }

  function exec(): void {
    if (shouldFocus && !shouldFocus()) {
      return;
    }
    el?.focus({ preventScroll });
  }

  if (sync || typeof requestAnimationFrame !== 'function') {
    exec();
    return noop;
  }

  const currentRafId = requestAnimationFrame(exec);
  rafId = currentRafId;
  return () => {
    if (rafId === currentRafId) {
      cancelAnimationFrame(currentRafId);
      rafId = 0;
    }
  };
}
