import { describe, expect, it, vi } from 'vitest';
import { render, fireEvent, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { Popover } from './index.js';
import { renderAndHydrate } from '../test/hydrate.js';
import PopoverTestHost from './__fixtures__/PopoverTestHost.svelte';
import NestedPopoverHost from './__fixtures__/NestedPopoverHost.svelte';
import DetachedPopoverHost from './__fixtures__/DetachedPopoverHost.svelte';

describe('<Popover />', () => {
  it('opens into a portal in document.body, links ARIA title/description, moves focus, and closes via Close button', async () => {
    const onPopupButtonClick = vi.fn();
    const { getByTestId, queryByTestId } = render(PopoverTestHost, { onPopupButtonClick });

    const trigger = getByTestId('trigger');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(queryByTestId('popup')).toBeNull();

    trigger.focus();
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

    // Initial focus moves to first tabbable element inside popup
    await waitFor(() => {
      expect(getByTestId('inside-action')).toHaveFocus();
    });

    // Delegated click inside portaled DOM works cleanly
    await fireEvent.click(getByTestId('inside-action'));
    expect(onPopupButtonClick).toHaveBeenCalledTimes(1);

    await fireEvent.click(getByTestId('close'));
    await tick();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    // Return focus restores focus to trigger
    await waitFor(() => {
      expect(trigger).toHaveFocus();
    });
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

  it('supports detached triggers with Popover.createHandle(), payload switching, Backdrop, and Viewport', async () => {
    const handle = Popover.createHandle<string>();
    const { getByTestId, queryByTestId } = render(DetachedPopoverHost, { handle });

    expect(handle.isOpen).toBe(false);
    expect(queryByTestId('popup')).toBeNull();

    // Click detached trigger 1
    await fireEvent.click(getByTestId('detached-t1'));
    await tick();
    expect(handle.isOpen).toBe(true);
    expect(handle.activeTriggerId).toBe('t1');
    expect(getByTestId('payload')).toHaveTextContent('First Payload');
    expect(getByTestId('backdrop')).toBeInTheDocument();
    expect(getByTestId('viewport')).toBeInTheDocument();

    // Imperatively switch to trigger 2 via handle.open('t2')
    handle.open('t2');
    await tick();
    expect(handle.activeTriggerId).toBe('t2');
    expect(getByTestId('payload')).toHaveTextContent('Second Payload');

    // Imperatively close via handle.close()
    handle.close();
    await tick();
    expect(handle.isOpen).toBe(false);
    expect(queryByTestId('popup')).toBeNull();
  });

  it('applies modal aria-hidden to outside elements and renders Backdrop cleanly when modal=true', async () => {
    const handle = Popover.createHandle<string>();
    const { getByTestId } = render(DetachedPopoverHost, { handle, modal: true });

    await fireEvent.click(getByTestId('detached-t1'));
    await waitFor(() => {
      expect(getByTestId('popup')).toBeInTheDocument();
      // Outside sibling trigger is hidden from assistive tech while modal popup is open
      expect(getByTestId('detached-t2').closest('[aria-hidden="true"]')).not.toBeNull();
      expect(getByTestId('backdrop')).toHaveAttribute('aria-hidden', 'true');
      expect(getByTestId('popup').closest('[aria-hidden="true"]')).toBeNull();
    });
  });

  it('hydrates cleanly from SSR without warnings', async () => {
    const result = await renderAndHydrate({
      component: PopoverTestHost,
      props: {},
    });
    try {
      expect(result.container.querySelector('[data-testid="trigger"]')).not.toBeNull();
    } finally {
      result.cleanup();
    }
  });
});
