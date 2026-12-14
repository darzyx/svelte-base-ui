import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/svelte';
import SelectSmallPartsHost from '../__fixtures__/SelectSmallPartsHost.svelte';
import type { SelectStore } from './SelectStore.svelte.js';

afterEach(() => {
  cleanup();
});

describe('select store synchronization', () => {
  it('publishes synchronized values across simultaneous prop updates', async () => {
    let capturedStore: SelectStore | null = null;
    const { rerender } = render(SelectSmallPartsHost, {
      mode: 'store-sync',
      rootId: 'first',
      modal: true,
      disabled: false,
      onStore: (s: SelectStore) => {
        capturedStore = s;
      },
    });

    expect(capturedStore).not.toBeNull();
    const store = capturedStore!;
    expect({ id: store.triggerId, modal: store.modal, disabled: store.disabled }).toEqual({
      id: 'first',
      modal: true,
      disabled: false,
    });

    await rerender({
      mode: 'store-sync',
      rootId: 'second',
      modal: false,
      disabled: true,
    });

    expect({ id: store.triggerId, modal: store.modal, disabled: store.disabled }).toEqual({
      id: 'second',
      modal: false,
      disabled: true,
    });
  });

  it('provides setOpen to a descendant attachment on the first commit', () => {
    const handleOpenChange = vi.fn();
    render(SelectSmallPartsHost, {
      mode: 'store-command-probe',
      commandProbe: true,
      onOpenChange: handleOpenChange,
    });

    expect(handleOpenChange).toHaveBeenCalled();
    expect(handleOpenChange.mock.calls[0]![0]).toBe(true);
  });
});
