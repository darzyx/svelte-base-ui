import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { tick } from 'svelte';
import ToastProviderHost from '../__fixtures__/ToastProviderHost.svelte';

describe('<Toast.Provider />', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('syncs a changed timeout before descendant layout effects', async () => {
    vi.useFakeTimers();
    const onClose = vi.fn();

    const { rerender } = render(ToastProviderHost, {
      scenario: 'timeout',
      timeout: 5000,
      active: false,
      onClose,
    });

    await rerender({
      scenario: 'timeout',
      timeout: 1000,
      active: true,
      onClose,
    });
    await tick();

    await vi.advanceTimersByTimeAsync(999);
    expect(onClose).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(2);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('syncs a changed limit before descendant layout effects', async () => {
    const observeToasts = vi.fn();

    const { rerender } = render(ToastProviderHost, {
      scenario: 'limit',
      limit: 3,
      active: false,
      observeToasts,
    });

    await rerender({
      scenario: 'limit',
      limit: 1,
      active: true,
      observeToasts,
    });
    await tick();

    expect(observeToasts).toHaveBeenCalledWith([
      { id: 'second', limited: false },
      { id: 'first', limited: true },
    ]);
  });
});
