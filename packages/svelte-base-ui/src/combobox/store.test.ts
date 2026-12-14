import { expect, vi, describe, beforeEach, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { renderAndHydrate } from '../test/hydrate.js';
import type { ComboboxStore } from './store/ComboboxStore.svelte.js';
import StoreSyncHost from './__fixtures__/StoreSyncHost.svelte';

describe('combobox store synchronization', () => {
  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  function namedControls(name: string) {
    return Array.from(document.querySelectorAll(`[name="${name}"]`));
  }

  it('publishes an inline transition in a single store transaction', async () => {
    const snapshots: Array<{ inline: boolean; inputOwnsFormValue: boolean }> = [];
    let recording = false;

    const { rerender } = render(StoreSyncHost, {
      mode: 'inline-ownership',
      inline: false,
      onSnapshot: (snapshot: { inline: boolean; inputOwnsFormValue: boolean }) => {
        if (recording) {
          snapshots.push(snapshot);
        }
      },
    });

    recording = true;
    await rerender({
      mode: 'inline-ownership',
      inline: true,
      onSnapshot: (snapshot: { inline: boolean; inputOwnsFormValue: boolean }) => {
        if (recording) {
          snapshots.push(snapshot);
        }
      },
    });
    recording = false;

    expect(snapshots.some((s) => s.inline && !s.inputOwnsFormValue)).toBe(false);
    expect(snapshots.some((s) => !s.inline && s.inputOwnsFormValue)).toBe(false);

    const changed = snapshots.filter(
      (snapshot, index) =>
        index === 0 ||
        snapshot.inline !== snapshots[index - 1]!.inline ||
        snapshot.inputOwnsFormValue !== snapshots[index - 1]!.inputOwnsFormValue,
    );

    expect(changed).toHaveLength(1);
    expect(changed[0]).toEqual({ inline: true, inputOwnsFormValue: true });
  });

  it('settles inputOwnsFormValue through the reactive store path when inline is set', async () => {
    const observed: string[] = [];

    const { rerender } = render(StoreSyncHost, {
      mode: 'inline-ownership',
      inline: false,
      onSnapshot: (snapshot: { inline: boolean; inputOwnsFormValue: boolean }) => {
        observed.push(`${snapshot.inline}:${snapshot.inputOwnsFormValue}`);
      },
    });

    observed.length = 0;
    await rerender({
      mode: 'inline-ownership',
      inline: true,
      onSnapshot: (snapshot: { inline: boolean; inputOwnsFormValue: boolean }) => {
        observed.push(`${snapshot.inline}:${snapshot.inputOwnsFormValue}`);
      },
    });

    expect(observed[observed.length - 1]).toBe('true:true');
  });

  it('exposes real commands to a descendant attachment on the first commit', () => {
    const handleOpenChange = vi.fn();
    let dispatched = false;

    render(StoreSyncHost, {
      mode: 'earliest-command',
      onOpenChange: handleOpenChange,
      onDispatched: () => {
        dispatched = true;
      },
    });

    expect(dispatched).toBe(true);
    expect(handleOpenChange).toHaveBeenCalled();
    expect(handleOpenChange.mock.calls[0]![0]).toBe(true);
  });

  it('gives form value ownership to the hidden input when the input is inside the popup', async () => {
    let store: ComboboxStore | null = null;

    const { rerender } = render(StoreSyncHost, {
      mode: 'inline-ownership',
      inline: false,
      withPopupInput: true,
      onStore: (s: ComboboxStore | null) => {
        store = s;
      },
    });

    expect(store!.inputInsidePopup).toBe(true);
    expect(store!.inputOwnsFormValue).toBe(false);
    expect(screen.getByTestId('popup-input')).not.toHaveAttribute('name');
    expect(namedControls('search')).toHaveLength(1);
    expect(namedControls('search')[0]).toHaveAttribute('aria-hidden', 'true');

    await rerender({
      mode: 'inline-ownership',
      inline: false,
      withPopupInput: false,
      onStore: (s: ComboboxStore | null) => {
        store = s;
      },
    });
    expect(namedControls('search')).toHaveLength(1);

    await rerender({
      mode: 'inline-ownership',
      inline: false,
      withPopupInput: true,
      onStore: (s: ComboboxStore | null) => {
        store = s;
      },
    });
    expect(store!.inputOwnsFormValue).toBe(false);
    expect(screen.getByTestId('popup-input')).not.toHaveAttribute('name');
    expect(namedControls('search')).toHaveLength(1);
    expect(namedControls('search')[0]).toHaveAttribute('aria-hidden', 'true');
  });

  it('keeps form value ownership across hydration', async () => {
    const { container, ssrHtml, cleanup } = await renderAndHydrate({
      component: StoreSyncHost,
      props: { mode: 'hydrate-ownership' },
    });

    try {
      const ssrContainer = document.createElement('div');
      ssrContainer.innerHTML = ssrHtml;
      const ssrInput = ssrContainer.querySelector('[data-testid="input"]');
      expect(ssrInput).toHaveAttribute('role', 'combobox');
      const ssrControls = Array.from(ssrContainer.querySelectorAll('[name="search"]'));
      expect(ssrControls).toHaveLength(1);
      expect(ssrControls[0]).toBe(ssrInput);

      const input = container.querySelector('[data-testid="input"]');
      expect(input).toHaveAttribute('role', 'combobox');
      const controls = Array.from(container.querySelectorAll('[name="search"]'));
      expect(controls).toHaveLength(1);
      expect(controls[0]).toBe(input);
    } finally {
      cleanup();
    }
  });
});
