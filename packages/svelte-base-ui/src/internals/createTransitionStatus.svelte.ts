import { untrack } from 'svelte';
import { AnimationFrame } from '../utils/animationFrame.svelte.js';
import type { TransitionStatus } from './stateAttributesMapping.js';

export type { TransitionStatus };

export interface TransitionStatusState {
  readonly mounted: boolean;
  readonly transitionStatus: TransitionStatus;
  setMounted: (mounted: boolean) => void;
}

/**
 * Provides reactive `mounted` and `transitionStatus` (`'starting' | 'ending' | 'idle' | undefined`)
 * state for CSS transition lifecycle hooks (`data-starting-style` / `data-ending-style`).
 */
export function createTransitionStatus(
  getOpen: () => boolean,
  getEnableIdleState: () => boolean = () => false,
  getDeferEndingState: () => boolean = () => false,
  animateInitialOpen: boolean = false,
): TransitionStatusState {
  const initialOpen = untrack(getOpen);
  const initialIdle = untrack(getEnableIdleState);

  let transitionStatus = $state<TransitionStatus>(
    initialOpen && initialIdle ? 'idle' : undefined,
  );
  let mounted = $state<boolean>(initialOpen && !animateInitialOpen);

  $effect.pre(() => {
    const open = getOpen();
    const deferEndingState = getDeferEndingState();

    if (open && !mounted) {
      mounted = true;
      transitionStatus = 'starting';
    }

    if (!open && mounted && transitionStatus !== 'ending' && !deferEndingState) {
      transitionStatus = 'ending';
    }

    if (!open && !mounted && transitionStatus === 'ending') {
      transitionStatus = undefined;
    }
  });

  // Deferred ending state
  $effect.pre(() => {
    const open = getOpen();
    const deferEndingState = getDeferEndingState();

    if (!open && mounted && transitionStatus !== 'ending' && deferEndingState) {
      const frame = AnimationFrame.request(() => {
        transitionStatus = 'ending';
      });
      return () => {
        AnimationFrame.cancel(frame);
      };
    }
    return undefined;
  });

  // Clear 'starting' on next frame (avoid flushSync due to Firefox, per upstream #3424)
  $effect.pre(() => {
    const open = getOpen();
    const enableIdleState = getEnableIdleState();

    if (!open || enableIdleState || transitionStatus === undefined) {
      return undefined;
    }

    const frame = AnimationFrame.request(() => {
      transitionStatus = undefined;
    });

    return () => {
      AnimationFrame.cancel(frame);
    };
  });

  // Idle-state mode: transition 'starting' -> 'idle' on next frame
  $effect.pre(() => {
    const open = getOpen();
    const enableIdleState = getEnableIdleState();

    if (!open || !enableIdleState) {
      return undefined;
    }

    if (open && mounted && transitionStatus !== 'idle') {
      transitionStatus = 'starting';
    }

    const frame = AnimationFrame.request(() => {
      transitionStatus = 'idle';
    });

    return () => {
      AnimationFrame.cancel(frame);
    };
  });

  return {
    get mounted() {
      return mounted;
    },
    get transitionStatus() {
      return transitionStatus;
    },
    setMounted(value: boolean) {
      mounted = value;
      if (!value && !getOpen() && transitionStatus === 'ending') {
        transitionStatus = undefined;
      }
    },
  };
}
