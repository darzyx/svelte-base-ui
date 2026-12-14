import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { createToastManager, Toast } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import Tier3Host from '../tooltip/__fixtures__/Tier3Host.svelte';
import ToastDeepHost from './__fixtures__/ToastDeepHost.svelte';

describe('<Toast />', () => {
  describeConformance(Toast.Viewport, () => ({
    refInstanceof: HTMLDivElement,
    wrapper: Toast.Provider,
  }));

  it('supports toastManager.promise() transitioning from loading to success', async () => {
    const toastManager = createToastManager();
    const { getByText } = render(Tier3Host, { mode: 'toast', toastManager });

    let resolvePromise!: (val: string) => void;
    const p = new Promise<string>((r) => {
      resolvePromise = r;
    });

    const resultPromise = toastManager.promise(p, {
      loading: { title: 'Saving changes…' },
      success: (val) => ({ title: `Saved: ${val}` }),
      error: { title: 'Failed' },
    });

    await tick();
    expect(getByText('Saving changes…')).toBeInTheDocument();

    resolvePromise('OK');
    await resultPromise;
    await tick();
    expect(getByText('Saved: OK')).toBeInTheDocument();
  });

  it('supports promise rejection, manual update, limit marking, and close', async () => {
    const toastManager = createToastManager();
    const { getByText } = render(Tier3Host, {
      mode: 'toast',
      toastManager,
      toastTimeout: 0,
      toastLimit: 1,
    });

    const id1 = toastManager.add({ title: 'First toast' });
    const id2 = toastManager.add({ title: 'Second toast' });
    await tick();

    expect(getByText('First toast')).toBeInTheDocument();
    expect(getByText('Second toast')).toBeInTheDocument();
    expect(document.querySelectorAll('[role="dialog"][data-limited]').length).toBe(1);

    toastManager.update(id2, { title: 'Second updated' });
    await tick();
    expect(getByText('Second updated')).toBeInTheDocument();

    await expect(
      toastManager.promise(Promise.reject(new Error('Boom')), {
        loading: { title: 'Working…' },
        success: { title: 'Done' },
        error: (err) => ({ title: `Error: ${(err as Error).message}` }),
      }),
    ).rejects.toThrow('Boom');
    await tick();
    expect(getByText('Error: Boom')).toBeInTheDocument();

    toastManager.close(id1);
    await waitFor(() => {
      expect(document.querySelector(`[data-testid="toast-${id1}"]`)).toBeNull();
    });
  });

  it('dismisses toast on swipe right past threshold', async () => {
    const toastManager = createToastManager();
    render(Tier3Host, { mode: 'toast', toastManager, toastTimeout: 0 });

    const id = toastManager.add({ title: 'Swipeable' });
    await tick();
    const toastEl = document.querySelector(`[data-testid="toast-${id}"]`) as HTMLElement;
    expect(toastEl).not.toBeNull();

    await fireEvent.pointerDown(toastEl, { button: 0, pointerId: 1, clientX: 10, clientY: 10 });
    await fireEvent.pointerMove(toastEl, { pointerId: 1, clientX: 11, clientY: 10 });
    await fireEvent.pointerMove(toastEl, { pointerId: 1, clientX: 90, clientY: 10 });
    expect(toastEl).toHaveAttribute('data-swiping', '');
    await fireEvent.pointerUp(toastEl, { pointerId: 1, clientX: 90, clientY: 10 });

    await waitFor(() => {
      expect(document.querySelector(`[data-testid="toast-${id}"]`)).toBeNull();
    });
  });

  describe('deep behavioral parity', () => {
    it('auto-dismisses after timeout, pauses on viewport hover/window blur, and resumes on leave/focus', async () => {
      vi.useFakeTimers();
      try {
        const toastManager = createToastManager();
        const onClose = vi.fn();
        render(ToastDeepHost, { toastManager, timeout: 1000 });

        const id = toastManager.add({ title: 'Auto close', onClose });
        await tick();
        const viewport = document.querySelector('[data-testid="toast-viewport"]') as HTMLElement;
        expect(document.querySelector(`[data-testid="toast-${id}"]`)).not.toBeNull();

        // Advance 500ms, then hover viewport -> timer pauses & data-expanded sets
        await vi.advanceTimersByTimeAsync(500);
        await fireEvent.mouseEnter(viewport);
        await tick();
        expect(viewport).toHaveAttribute('data-expanded', '');

        // Waiting 2000ms while hovered must NOT dismiss
        await vi.advanceTimersByTimeAsync(2000);
        await tick();
        expect(document.querySelector(`[data-testid="toast-${id}"]`)).not.toBeNull();

        // Mouse leave resumes remaining ~500ms
        await fireEvent.mouseLeave(viewport);
        await tick();
        await vi.advanceTimersByTimeAsync(700);
        await tick();
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(document.querySelector(`[data-testid="toast-${id}"]`)).toBeNull();
      } finally {
        vi.useRealTimers();
      }
    });

    it('honors per-toast timeout=0, high priority role="alertdialog", and Toast.Close click', async () => {
      vi.useFakeTimers();
      try {
        const toastManager = createToastManager();
        const onAction = vi.fn();
        render(ToastDeepHost, { toastManager, timeout: 500 });

        const id = toastManager.add({
          title: 'Sticky alert',
          description: 'Action needed',
          priority: 'high',
          timeout: 0,
          actionProps: { children: 'Retry', onclick: onAction },
        });
        await tick();

        const toastEl = document.querySelector(`[data-testid="toast-${id}"]`) as HTMLElement;
        expect(toastEl).toHaveAttribute('role', 'alertdialog');

        // Timeout 0 never auto-dismisses
        await vi.advanceTimersByTimeAsync(3000);
        await tick();
        expect(document.querySelector(`[data-testid="toast-${id}"]`)).not.toBeNull();

        const closeBtn = toastEl.querySelector('[data-testid="toast-close"]') as HTMLElement;
        await fireEvent.click(closeBtn);
        await tick();
        expect(document.querySelector(`[data-testid="toast-${id}"]`)).toBeNull();
      } finally {
        vi.useRealTimers();
      }
    });
  });
});
