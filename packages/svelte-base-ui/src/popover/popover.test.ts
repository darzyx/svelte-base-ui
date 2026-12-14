import { describe, expect, it, vi } from 'vitest';
import { render, fireEvent, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { Popover } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import { describePopupConformance } from '../test/popupConformanceTests.js';
import { describePopupFocusProps } from '../test/popupFocusPropsTests.js';
import { describeDetachedTriggersConformance } from '../test/detachedTriggersConformanceTests.js';
import { describeViewportConformance } from '../test/viewportConformanceTests.js';
import { renderAndHydrate } from '../test/hydrate.js';
import PopoverTestHost from './__fixtures__/PopoverTestHost.svelte';
import NestedPopoverHost from './__fixtures__/NestedPopoverHost.svelte';
import DetachedPopoverHost from './__fixtures__/DetachedPopoverHost.svelte';
import Gate2PopoverHost from './__fixtures__/Gate2PopoverHost.svelte';

describe('<Popover />', () => {
  describeConformance(Popover.Trigger, () => ({
    refInstanceof: HTMLButtonElement,
    wrapper: Popover.Root,
    isButtonLike: true,
  }));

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

  it('closes on intentional outside click for modal=false, and on sloppy pointerdown for trap-focus', async () => {
    const { getByTestId, queryByTestId, unmount } = render(PopoverTestHost, { defaultOpen: true });
    await tick();
    expect(getByTestId('popup')).toBeInTheDocument();

    // Non-modal uses intentional mouse press (pointerDown + pointerUp + click)
    await fireEvent.pointerDown(document.body, { button: 0, pointerType: 'mouse' });
    await tick();
    expect(getByTestId('popup')).toBeInTheDocument();

    await fireEvent.pointerUp(document.body, { button: 0, pointerType: 'mouse' });
    await fireEvent.click(document.body, { detail: 1 });
    await tick();
    expect(queryByTestId('popup')).toBeNull();
    unmount();

    // trap-focus uses sloppy mouse press (closes immediately on pointerDown)
    const trap = render(Gate2PopoverHost, { defaultOpen: true, modal: 'trap-focus' });
    await tick();
    expect(trap.getByTestId('popup')).toBeInTheDocument();
    await fireEvent.pointerDown(trap.getByTestId('before'), { button: 0, pointerType: 'mouse' });
    await tick();
    expect(trap.queryByTestId('popup')).toBeNull();
  });

  it('supports detached triggers with Popover.createHandle(), payload switching, Backdrop, and Viewport transitions', async () => {
    const handle = Popover.createHandle<string>();
    const { getByTestId, queryByTestId } = render(DetachedPopoverHost, { handle });

    expect(handle.isOpen).toBe(false);
    expect(queryByTestId('popup')).toBeNull();

    // Click detached trigger 1
    await fireEvent.click(getByTestId('detached-t1'));
    await tick();
    expect(handle.isOpen).toBe(true);
    expect(handle.activeTriggerId).toBe('t1');
    expect(getByTestId('viewport').querySelector('[data-current]')).toHaveTextContent(
      'First Payload',
    );
    expect(getByTestId('backdrop')).toBeInTheDocument();
    expect(getByTestId('viewport')).toBeInTheDocument();

    // Imperatively switch to trigger 2 via handle.open('t2')
    handle.open('t2');
    await tick();
    expect(handle.activeTriggerId).toBe('t2');
    // Viewport captures previous snapshot in [data-previous] and renders new content in [data-current]
    expect(getByTestId('viewport').querySelector('[data-current]')).toHaveTextContent(
      'Second Payload',
    );
    expect(getByTestId('viewport').querySelector('[data-previous]')).toHaveTextContent(
      'First Payload',
    );

    // After transition completes, [data-previous] clears
    await waitFor(() => {
      expect(getByTestId('viewport').querySelector('[data-previous]')).toBeNull();
    });

    // Imperatively close via handle.close()
    handle.close();
    await tick();
    expect(handle.isOpen).toBe(false);
    expect(queryByTestId('popup')).toBeNull();
  });

  it('supports detached trigger openOnHover even when rendered before Popover.Root', async () => {
    const handle = Popover.createHandle<string>();
    const { getByTestId } = render(DetachedPopoverHost, {
      handle,
      openOnHover: true,
      delay: 0,
      closeDelay: 0,
    });

    const t1 = getByTestId('detached-t1');
    await fireEvent.pointerEnter(t1, { pointerType: 'mouse' });
    await fireEvent.mouseEnter(t1);
    await tick();

    expect(handle.isOpen).toBe(true);
    expect(getByTestId('popup')).toBeInTheDocument();

    // Patient click immediately after hover open keeps popup open (does not immediately close it)
    await fireEvent.click(t1);
    await tick();
    expect(handle.isOpen).toBe(true);
    expect(getByTestId('popup')).toBeInTheDocument();
  });

  it('does not steal focus on hover-close', async () => {
    const { getByTestId, queryByTestId } = render(Gate2PopoverHost, {
      openOnHover: true,
      delay: 0,
      closeDelay: 0,
    });

    const unrelated = getByTestId('unrelated-input');
    const trigger = getByTestId('trigger');
    unrelated.focus();
    expect(unrelated).toHaveFocus();

    await fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
    await fireEvent.mouseEnter(trigger);
    await tick();
    expect(getByTestId('popup')).toBeInTheDocument();

    await fireEvent.mouseLeave(trigger, { relatedTarget: document.body });
    await tick();
    await waitFor(() => {
      expect(queryByTestId('popup')).toBeNull();
    });

    expect(unrelated).toHaveFocus();
  });

  it('only enables modal focus trap when a Popover.Close part is rendered', async () => {
    const { getByTestId } = render(Gate2PopoverHost, {
      defaultOpen: true,
      modal: true,
      showClose: false,
    });
    await tick();
    expect(getByTestId('popup')).toBeInTheDocument();
    // Without Popover.Close, modal focus trap (aria-hidden on outside elements) is not active
    expect(getByTestId('before').closest('[aria-hidden="true"]')).toBeNull();
  });

  it('does not fire onOpenChangeComplete(false) on initial mount with keepMounted', async () => {
    const onOpenChangeComplete = vi.fn();
    const { getByTestId } = render(Gate2PopoverHost, {
      keepMounted: true,
      onOpenChangeComplete,
    });
    await tick();
    await waitFor(() => {
      expect(getByTestId('popup')).toBeInTheDocument();
    });
    expect(onOpenChangeComplete).not.toHaveBeenCalled();

    // Open -> fires onOpenChangeComplete(true)
    await fireEvent.click(getByTestId('trigger'));
    await waitFor(() => {
      expect(onOpenChangeComplete).toHaveBeenCalledWith(true);
    });

    // Close -> fires onOpenChangeComplete(false)
    await fireEvent.click(getByTestId('close'));
    await waitFor(() => {
      expect(onOpenChangeComplete).toHaveBeenCalledWith(false);
    });
  });

  it('supports preventUnmountOnClose() paired with imperative unmount()', async () => {
    let instance: { close: () => void; unmount: () => void } | null = null;
    const { getByTestId, queryByTestId } = render(Gate2PopoverHost, {
      defaultOpen: true,
      onRootInstance: (inst: { close: () => void; unmount: () => void } | null) => {
        instance = inst;
      },
      onOpenChange(nextOpen: boolean, details: { preventUnmountOnClose: () => void }) {
        if (!nextOpen) {
          details.preventUnmountOnClose();
        }
      },
    });
    await tick();
    expect(getByTestId('popup')).toBeInTheDocument();

    await fireEvent.click(getByTestId('close'));
    await tick();
    // Still mounted because preventUnmountOnClose() was called, and backdrop is inert while closing
    expect(getByTestId('popup')).toBeInTheDocument();
    expect(getByTestId('backdrop')).toHaveAttribute('inert');

    instance!.unmount();
    await tick();
    expect(queryByTestId('popup')).toBeNull();
  });

  it('preserves imperative inline styles across reactive style updates', async () => {
    const { getByTestId, rerender } = render(PopoverTestHost, {
      defaultOpen: true,
      positionerZIndex: 10,
    });
    await tick();
    const positioner = getByTestId('positioner');
    positioner.style.setProperty('--imperative-var', '123px');
    positioner.style.pointerEvents = 'auto';

    await rerender({ defaultOpen: true, positionerZIndex: 55 });
    await tick();

    expect(positioner.style.zIndex).toBe('55');
    expect(positioner.style.getPropertyValue('--imperative-var')).toBe('123px');
    expect(positioner.style.pointerEvents).toBe('auto');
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

  describePopupConformance({
    kind: 'popover',
    triggerMouseAction: 'click',
    expectedPopupRole: 'dialog',
  });

  describePopupFocusProps({ kind: 'popover' });
  describeDetachedTriggersConformance({ kind: 'popover', openInteraction: 'click' });
  describeViewportConformance({ kind: 'popover', openOn: 'click' });
});
