import { flushSync } from 'svelte';
import { createAnimationFrame } from '../utils/animationFrame.svelte.js';
import { NOOP } from '../utils/empty.js';
import { isFiniteAnimation } from '../utils/getFiniteAnimations.js';
import * as TransitionStatusDataAttributes from './TransitionStatusDataAttributes.js';
import { createFlushBeforePaint } from './createFlushBeforePaint.js';

declare global {
  // Test escape hatch matching upstream Base UI
  var BASE_UI_ANIMATIONS_DISABLED: boolean | undefined;
}

/**
 * Returns a function that queues items and flushes them together in a microtask.
 */
function createMicrotaskQueue<T>(flush: (items: T[]) => void): (item: T) => void {
  let pending: T[] = [];
  return (item: T) => {
    if (!pending.length) {
      queueMicrotask(() => {
        const items = pending;
        pending = [];
        flush(items);
      });
    }
    pending.push(item);
  };
}

/**
 * Passes each element's animations to its callback in a microtask.
 * In Blink, `element.getAnimations()` returns early for an element without animations, but
 * otherwise sorts every animation in the tree. Once an element with animations is found, the
 * remaining elements of its tree are served by a single `getAnimations()` call on the tree's root.
 * A root scan for a single remaining element cannot save a sort, so it is skipped.
 */
const getAnimationsBatched = createMicrotaskQueue<
  [element: Element, callback: (animations: Animation[]) => void]
>((lookups) => {
  const animationsByElement = new Map<Element, Animation[] | undefined>();
  for (const [element] of lookups) {
    animationsByElement.set(element, undefined);
  }
  let remaining = animationsByElement.size;
  let animatedRoot: (Node & Partial<DocumentOrShadowRoot>) | undefined;
  let animationsByTarget: Map<Element | null, Animation[]> | undefined;

  for (const [element, callback] of lookups) {
    let animations = animationsByElement.get(element);
    if (!animations) {
      remaining -= 1;
      const root: Node & Partial<DocumentOrShadowRoot> = element.getRootNode();
      if (root === animatedRoot && !animationsByTarget) {
        animationsByTarget = new Map();
        for (const animation of root.getAnimations!()) {
          const effect = animation.effect as KeyframeEffect | null;
          // `element.getAnimations()` excludes animations of the element's pseudo-elements.
          if (effect && !effect.pseudoElement) {
            animationsByTarget.set(effect.target, [
              ...(animationsByTarget.get(effect.target) ?? []),
              animation,
            ]);
          }
        }
      }
      animations =
        root === animatedRoot ? (animationsByTarget!.get(element) ?? []) : element.getAnimations();
      if (remaining > 1 && animations.length && element.isConnected && root.getAnimations) {
        animatedRoot ??= root;
      }
      animationsByElement.set(element, animations);
    }
    callback(animations);
  }
});

const flushBeforePaint = createFlushBeforePaint();

/**
 * Returns a runner that executes `fnToExecute` once all finite CSS/WAAPI animations
 * on the resolved element have finished.
 */
export function createAnimationsFinished(
  getElement: () => Element | null | undefined,
  getWaitForStartingStyleRemoved: () => boolean = () => false,
  batch: boolean = false,
): (fnToExecute: () => void, signal?: AbortSignal | null) => void {
  const frame = createAnimationFrame();

  return (fnToExecute: () => void, signal?: AbortSignal | null) => {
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
      getAnimationsBatched([resolvedElement!, waitForAnimations]);
    }

    function waitForAnimations(animations: Animation[]): void {
      // Discard fulfilled Animation values so unfinished animations cannot retain their targets.
      Promise.all(
        animations.filter(isFiniteAnimation).map((animation) => animation.finished.then(NOOP)),
      ).then(
        () => {
          if (!signal?.aborted) {
            done();
          }
        },
        () => {
          // Sometimes animations can be aborted because a property they depend on changes while
          // the animation plays. Wait for the element's current animations, which include any
          // replacement.
          if (!signal?.aborted) {
            exec();
          }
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
