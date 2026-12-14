import { flushSync } from 'svelte';
import { createAnimationFrame } from '../utils/animationFrame.svelte.js';
import { NOOP } from '../utils/empty.js';
import { getFiniteAnimations } from '../utils/getFiniteAnimations.js';
import * as TransitionStatusDataAttributes from './TransitionStatusDataAttributes.js';

declare global {
  // Test escape hatch matching upstream Base UI
  var BASE_UI_ANIMATIONS_DISABLED: boolean | undefined;
}

let pendingCallbacks: Array<() => void> | null = null;

function flushBeforePaint(fn: () => void): void {
  if (!pendingCallbacks) {
    const callbacks: Array<() => void> = [];
    pendingCallbacks = callbacks;
    queueMicrotask(() => {
      pendingCallbacks = null;
      flushSync(() => {
        for (const callback of callbacks) {
          callback();
        }
      });
    });
  }
  pendingCallbacks.push(fn);
}

/**
 * Returns a runner that executes `fnToExecute` once all finite CSS/WAAPI animations
 * on the resolved element have finished.
 */
export function createAnimationsFinished(
  getElement: () => HTMLElement | null | undefined,
  getWaitForStartingStyleRemoved: () => boolean = () => false,
  batch: boolean = false,
): (fnToExecute: () => void, signal?: AbortSignal | null) => void {
  const frame = createAnimationFrame();

  return (fnToExecute: () => void, signal: AbortSignal | null = null) => {
    frame.cancel();

    const resolvedElement = getElement();
    if (resolvedElement == null) {
      return;
    }

    const done = () => {
      if (!batch) {
        flushSync(fnToExecute);
        return;
      }

      flushBeforePaint(() => {
        if (!signal?.aborted) {
          fnToExecute();
        }
      });
    };

    if (
      typeof resolvedElement.getAnimations !== 'function' ||
      globalThis.BASE_UI_ANIMATIONS_DISABLED
    ) {
      fnToExecute();
      return;
    }

    function exec(): void {
      Promise.all(
        getFiniteAnimations(resolvedElement!).map((animation) => animation.finished.then(NOOP)),
      ).then(
        () => {
          if (!signal?.aborted) {
            done();
          }
        },
        () => {
          if (signal?.aborted) {
            return;
          }

          const currentAnimations = getFiniteAnimations(resolvedElement!);

          if (
            currentAnimations.some(
              (animation) => animation.pending || animation.playState !== 'finished',
            )
          ) {
            exec();
            return;
          }

          done();
        },
      );
    }

    if (getWaitForStartingStyleRemoved()) {
      const startingStyleAttribute = TransitionStatusDataAttributes.startingStyle;

      if (!resolvedElement.hasAttribute(startingStyleAttribute)) {
        frame.request(exec);
        return;
      }

      const attributeObserver = new MutationObserver(() => {
        if (!resolvedElement.hasAttribute(startingStyleAttribute)) {
          attributeObserver.disconnect();
          exec();
        }
      });

      attributeObserver.observe(resolvedElement, {
        attributes: true,
        attributeFilter: [startingStyleAttribute],
      });

      signal?.addEventListener('abort', () => attributeObserver.disconnect(), { once: true });
      return;
    }

    frame.request(exec);
  };
}
