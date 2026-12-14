import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { AnimationFrame } from '../utils/animationFrame.svelte.js';
import TransitionStatusHost from './__fixtures__/TransitionStatusHost.svelte';

describe('useTransitionStatus', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('does not request a frame for an element that mounts already open', () => {
    const requestSpy = vi.spyOn(AnimationFrame, 'request');

    render(TransitionStatusHost, { props: { open: true } });

    expect(screen.getByTestId('status')).toHaveAttribute('data-status', 'none');
    expect(requestSpy).not.toHaveBeenCalled();
  });

  it('clears the starting status on the next frame after opening', async () => {
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(AnimationFrame, 'request').mockImplementation((callback) => {
      frames.push(callback);
      return frames.length;
    });

    const { rerender } = render(TransitionStatusHost, { props: { open: false } });
    await rerender({ open: true });

    expect(screen.getByTestId('status')).toHaveAttribute('data-status', 'starting');
    expect(frames.length).toBeGreaterThanOrEqual(1);

    // Flush scheduled frames (our implementation uses double-rAF so Firefox paints starting styles)
    while (frames.length > 0) {
      const cb = frames.shift()!;
      flushSync(() => {
        cb(0);
      });
    }

    expect(screen.getByTestId('status')).toHaveAttribute('data-status', 'none');
  });

  it('clears a stale ending status when reopened before the exit settles', async () => {
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(AnimationFrame, 'request').mockImplementation((callback) => {
      frames.push(callback);
      return frames.length;
    });

    const { rerender } = render(TransitionStatusHost, { props: { open: true } });
    await rerender({ open: false });
    expect(screen.getByTestId('status')).toHaveAttribute('data-status', 'ending');

    await rerender({ open: true });
    expect(frames.length).toBeGreaterThanOrEqual(1);

    while (frames.length > 0) {
      const cb = frames.shift()!;
      flushSync(() => {
        cb(0);
      });
    }

    expect(screen.getByTestId('status')).toHaveAttribute('data-status', 'none');
  });
});
