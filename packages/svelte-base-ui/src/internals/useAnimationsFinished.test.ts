import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}
import AnimationsFinishedHost from './__fixtures__/AnimationsFinishedHost.svelte';
import AnimationsFinishedBatchHost from './__fixtures__/AnimationsFinishedBatchHost.svelte';
import AnimationsFinishedPairHost from './__fixtures__/AnimationsFinishedPairHost.svelte';
import AnimationsFinishedPopupHost from './__fixtures__/AnimationsFinishedPopupHost.svelte';

function createAnimation(iterations = 1, duration = 1) {
  let resolveFinished!: () => void;
  let rejectFinished!: () => void;

  const finished = new Promise<void>((resolve, reject) => {
    resolveFinished = resolve;
    rejectFinished = reject;
  });

  return {
    animation: {
      finished,
      effect: { getTiming: () => ({ duration, iterations }) },
      pending: false,
      playState: 'running',
    } as unknown as Animation,
    finish: resolveFinished,
    cancel: rejectFinished,
  };
}

describe('useAnimationsFinished', () => {
  afterEach(() => {
    cleanup();
  });

  it.each(['finish', 'cancel'] as const)(
    'ignores infinite animations when a finite animation completes via %s',
    async (completion) => {
      const animationsDisabled = globalThis.BASE_UI_ANIMATIONS_DISABLED;
      globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

      const finite = createAnimation();
      const infinite = createAnimation(Infinity);
      const onFinished = vi.fn();
      let animations = [finite.animation, infinite.animation];
      const getAnimations = vi.fn(() => animations);

      try {
        render(AnimationsFinishedHost, { props: { getAnimations, onFinished } });
        await waitFor(() => expect(getAnimations).toHaveBeenCalled());
        expect(onFinished).not.toHaveBeenCalled();

        animations = [infinite.animation];
        finite[completion]();
        await flushMicrotasks();

        expect(onFinished).toHaveBeenCalledTimes(1);
      } finally {
        globalThis.BASE_UI_ANIMATIONS_DISABLED = animationsDisabled;
      }
    },
  );

  it.each([
    ['iteration count', Infinity, 1],
    ['duration', 1, Infinity],
  ] as const)(
    'finishes when the element only has an animation with an infinite %s',
    async (_timing, iterations, duration) => {
      const animationsDisabled = globalThis.BASE_UI_ANIMATIONS_DISABLED;
      globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
      const infinite = createAnimation(iterations, duration);
      const onFinished = vi.fn();

      try {
        render(AnimationsFinishedHost, {
          props: { getAnimations: () => [infinite.animation], onFinished },
        });
        await waitFor(() => expect(onFinished).toHaveBeenCalledTimes(1));
      } finally {
        globalThis.BASE_UI_ANIMATIONS_DISABLED = animationsDisabled;
      }
    },
  );

  it('waits for a replacement animation after an animation is canceled', async () => {
    const animationsDisabled = globalThis.BASE_UI_ANIMATIONS_DISABLED;
    globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

    const initialAnimation = createAnimation();
    const replacementAnimation = createAnimation();
    const infiniteAnimation = createAnimation(Infinity);
    const onFinished = vi.fn();
    let animations: Animation[] = [initialAnimation.animation, infiniteAnimation.animation];
    let getAnimationsCallCount = 0;

    try {
      render(AnimationsFinishedHost, {
        props: {
          getAnimations: () => {
            getAnimationsCallCount += 1;
            return animations;
          },
          onFinished,
        },
      });

      await waitFor(() => {
        expect(getAnimationsCallCount).toBeGreaterThan(0);
      });

      animations = [replacementAnimation.animation, infiniteAnimation.animation];

      initialAnimation.cancel();
      await flushMicrotasks();

      expect(onFinished).not.toHaveBeenCalled();

      animations = [];

      replacementAnimation.finish();
      await flushMicrotasks();

      expect(onFinished).toHaveBeenCalledTimes(1);
    } finally {
      globalThis.BASE_UI_ANIMATIONS_DISABLED = animationsDisabled;
    }
  });

  it('finishes when a canceled animation has no replacement', async () => {
    const animationsDisabled = globalThis.BASE_UI_ANIMATIONS_DISABLED;
    globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

    const initialAnimation = createAnimation();
    const onFinished = vi.fn();
    let animations: Animation[] = [initialAnimation.animation];
    let getAnimationsCallCount = 0;

    try {
      render(AnimationsFinishedHost, {
        props: {
          getAnimations: () => {
            getAnimationsCallCount += 1;
            return animations;
          },
          onFinished,
        },
      });

      await waitFor(() => {
        expect(getAnimationsCallCount).toBeGreaterThan(0);
      });

      animations = [];

      initialAnimation.cancel();
      await flushMicrotasks();

      expect(onFinished).toHaveBeenCalledTimes(1);
    } finally {
      globalThis.BASE_UI_ANIMATIONS_DISABLED = animationsDisabled;
    }
  });

  it('batches opted-in callbacks that finish in the same microtask into a single commit', async () => {
    const animationsDisabled = globalThis.BASE_UI_ANIMATIONS_DISABLED;
    globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

    const first = createAnimation();
    const second = createAnimation();
    const getAnimationsCallCounts = [0, 0];
    let commitCount = 0;

    try {
      render(AnimationsFinishedBatchHost, {
        props: {
          firstAnimation: first.animation,
          secondAnimation: second.animation,
          onGetAnimationsCall: (index: number) => {
            getAnimationsCallCounts[index] += 1;
          },
          onCommit: () => {
            commitCount += 1;
          },
        },
      });

      await waitFor(() => {
        expect(getAnimationsCallCounts[0]).toBeGreaterThan(0);
      });
      await waitFor(() => {
        expect(getAnimationsCallCounts[1]).toBeGreaterThan(0);
      });

      const commitCountBefore = commitCount;

      first.finish();
      second.finish();
      await flushMicrotasks();

      expect(screen.queryByTestId('item-0')).toBeNull();
      expect(screen.queryByTestId('item-1')).toBeNull();
      expect(commitCount).toBe(commitCountBefore + 1);
    } finally {
      globalThis.BASE_UI_ANIMATIONS_DISABLED = animationsDisabled;
    }
  });

  it('skips a callback whose signal aborts while the batch is flushing', async () => {
    const animationsDisabled = globalThis.BASE_UI_ANIMATIONS_DISABLED;
    globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

    const first = createAnimation();
    const second = createAnimation();
    const secondController = new AbortController();
    const onFirstFinished = vi.fn(() => secondController.abort());
    const onSecondFinished = vi.fn();
    const firstGetAnimations = vi.fn(() => [first.animation]);
    const secondGetAnimations = vi.fn(() => [second.animation]);

    try {
      render(AnimationsFinishedPairHost, {
        props: {
          batch: true,
          firstGetAnimations,
          secondGetAnimations,
          onFirstFinished,
          onSecondFinished,
          secondSignal: secondController.signal,
        },
      });

      await waitFor(() => {
        expect(firstGetAnimations).toHaveBeenCalled();
      });
      await waitFor(() => {
        expect(secondGetAnimations).toHaveBeenCalled();
      });

      first.finish();
      second.finish();
      await flushMicrotasks();

      expect(onFirstFinished).toHaveBeenCalledTimes(1);
      expect(onSecondFinished).not.toHaveBeenCalled();
    } finally {
      globalThis.BASE_UI_ANIMATIONS_DISABLED = animationsDisabled;
    }
  });

  it('commits each callback separately by default so later callbacks observe earlier updates', async () => {
    const animationsDisabled = globalThis.BASE_UI_ANIMATIONS_DISABLED;
    globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

    const first = createAnimation();
    const second = createAnimation();
    const firstGetAnimations = vi.fn(() => [first.animation]);
    const secondGetAnimations = vi.fn(() => [second.animation]);
    const onSecondUnmount = vi.fn();

    try {
      render(AnimationsFinishedPopupHost, {
        props: {
          firstGetAnimations,
          secondGetAnimations,
          onSecondUnmount,
        },
      });

      await waitFor(() => {
        expect(firstGetAnimations).toHaveBeenCalled();
      });
      await waitFor(() => {
        expect(secondGetAnimations).toHaveBeenCalled();
      });

      first.finish();
      second.finish();
      await flushMicrotasks();

      expect(onSecondUnmount).not.toHaveBeenCalled();
    } finally {
      globalThis.BASE_UI_ANIMATIONS_DISABLED = animationsDisabled;
    }
  });
});
