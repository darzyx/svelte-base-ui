import { describe, expect, it, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import { tick } from 'svelte';
import PopoverTestHost from './__fixtures__/PopoverTestHost.svelte';
import NestedPopoverHost from './__fixtures__/NestedPopoverHost.svelte';

describe('<Popover /> spike (unit)', () => {
  it('opens into a portal in document.body, links ARIA title/description, and closes via Close button', async () => {
    const onPopupButtonClick = vi.fn();
    const { getByTestId, queryByTestId } = render(PopoverTestHost, { onPopupButtonClick });

    const trigger = getByTestId('trigger');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(queryByTestId('popup')).toBeNull();

    await fireEvent.click(trigger);
    await tick();

    const popup = getByTestId('popup');
    const title = getByTestId('title');
    const desc = getByTestId('description');

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).toHaveAttribute('aria-controls', popup.id);
    expect(popup).toHaveAttribute('aria-labelledby', title.id);
    expect(popup).toHaveAttribute('aria-describedby', desc.id);
    expect(popup.closest('[data-base-ui-portal]')?.parentElement).toBe(document.body);

    // Delegated click inside portaled DOM works cleanly
    await fireEvent.click(getByTestId('inside-action'));
    expect(onPopupButtonClick).toHaveBeenCalledTimes(1);

    await fireEvent.click(getByTestId('close'));
    await tick();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('honors preventBaseUIHandler() on trigger onclick', async () => {
    const { getByTestId, queryByTestId } = render(PopoverTestHost, {
      preventTriggerBaseUI: true,
    });
    await fireEvent.click(getByTestId('trigger'));
    await tick();
    expect(queryByTestId('popup')).toBeNull();
  });

  it('supports $bindable open, eventDetails.cancel(), and imperative bind:this close()', async () => {
    let observedOpen: boolean | undefined;
    let instance: { close: () => void; unmount: () => void } | null = null;
    let cancelNext = true;

    const { getByTestId, queryByTestId } = render(PopoverTestHost, {
      useBind: true,
      onBoundOpen: (v: boolean | undefined) => {
        observedOpen = v;
      },
      onRootInstance: (inst: { close: () => void; unmount: () => void } | null) => {
        instance = inst;
      },
      onOpenChange: (_open: boolean, details: { cancel: () => void }) => {
        if (cancelNext) {
          details.cancel();
        }
      },
    });

    await fireEvent.click(getByTestId('trigger'));
    await tick();
    expect(queryByTestId('popup')).toBeNull();
    expect(observedOpen).toBe(undefined);

    cancelNext = false;
    await fireEvent.click(getByTestId('trigger'));
    await tick();
    expect(getByTestId('popup')).toBeInTheDocument();
    expect(observedOpen).toBe(true);

    // Imperative close() via bind:this
    instance!.close();
    await tick();
    expect(observedOpen).toBe(false);
  });

  it('closes only the innermost nested Popover on Escape, then outer on second Escape', async () => {
    const { queryByTestId } = render(NestedPopoverHost);
    await tick();

    expect(queryByTestId('outer-popup')).toBeInTheDocument();
    expect(queryByTestId('inner-popup')).toBeInTheDocument();

    await fireEvent.keyDown(document, { key: 'Escape' });
    await tick();

    expect(queryByTestId('inner-popup')).toBeNull();
    expect(queryByTestId('outer-popup')).toBeInTheDocument();

    await fireEvent.keyDown(document, { key: 'Escape' });
    await tick();

    expect(queryByTestId('outer-popup')).toBeNull();
  });

  it('closes on outside pointerdown', async () => {
    const { getByTestId, queryByTestId } = render(PopoverTestHost, { defaultOpen: true });
    await tick();
    expect(getByTestId('popup')).toBeInTheDocument();

    await fireEvent.pointerDown(document.body);
    await tick();
    expect(queryByTestId('popup')).toBeNull();
  });
});
