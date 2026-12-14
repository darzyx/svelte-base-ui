import { describe, expect, it } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { createToastManager, Toast } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import Tier3Host from '../tooltip/__fixtures__/Tier3Host.svelte';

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
    await fireEvent.pointerMove(toastEl, { pointerId: 1, clientX: 90, clientY: 10 });
    expect(toastEl).toHaveAttribute('data-swiping', '');
    await fireEvent.pointerUp(toastEl, { pointerId: 1, clientX: 90, clientY: 10 });

    await waitFor(() => {
      expect(document.querySelector(`[data-testid="toast-${id}"]`)).toBeNull();
    });
  });
});
