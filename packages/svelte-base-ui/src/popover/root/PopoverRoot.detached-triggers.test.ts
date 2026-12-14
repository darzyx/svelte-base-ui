import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { Popover } from '../index.js';
import { PATIENT_CLICK_THRESHOLD } from '../../internals/constants.js';
import { describeDetachedTriggersConformance } from '../../test/detachedTriggersConformanceTests.js';
import PopoverDetachedTriggersHost from './__fixtures__/PopoverDetachedTriggersHost.svelte';

describe('<Popover.Root /> (detached triggers)', () => {
  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    delete (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
  });

  it('opens by trigger from a descendant layout effect on initial mount', async () => {
    const handle = Popover.createHandle();
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    render(PopoverDetachedTriggersHost, { scenario: 'open-on-mount', handle });
    await tick();

    const detachedWarned = consoleWarn.mock.calls.some(
      ([message]) =>
        typeof message === 'string' && message.includes('no root using this handle is mounted'),
    );
    consoleWarn.mockRestore();

    expect(detachedWarned).toBe(false);
    expect(handle.isOpen).toBe(true);
    expect(screen.getByRole('button', { name: 'Trigger' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('hands off hover between detached triggers when rendered before Root', async () => {
    const user = userEvent.setup();
    const handle = Popover.createHandle<number>();
    const fallbackStore = handle.store;

    render(PopoverDetachedTriggersHost, { scenario: 'hover-handoff', handle });
    await tick();

    expect(fallbackStore.context.triggerElements.size).toBe(0);
    expect(handle.store.context.triggerElements.size).toBe(2);

    await user.hover(screen.getByRole('button', { name: 'Trigger 1' }));
    await waitFor(() => {
      expect(screen.getByTestId('popup')).toHaveTextContent('1');
    });

    await user.hover(screen.getByRole('button', { name: 'Trigger 2' }));
    await waitFor(() => {
      expect(screen.getByTestId('popup')).toHaveTextContent('2');
    });
  });

  it('keeps registration on the attached store when a trigger swaps its host node', async () => {
    const user = userEvent.setup();
    const handle = Popover.createHandle<number>();
    const fallbackStore = handle.store;

    render(PopoverDetachedTriggersHost, { scenario: 'swap-host-node', handle });
    await tick();

    const initialTrigger = screen.getByRole('button', { name: 'Trigger' });
    expect(fallbackStore.context.triggerElements.size).toBe(0);
    expect(handle.store.context.triggerElements.getById('trigger')).toBe(initialTrigger);

    await user.click(screen.getByRole('button', { name: 'Swap node' }));
    await tick();

    const swappedTrigger = screen.getByRole('button', { name: 'Trigger' });
    expect(swappedTrigger).not.toBe(initialTrigger);
    expect(initialTrigger.isConnected).toBe(false);
    expect(fallbackStore.context.triggerElements.size).toBe(0);
    expect(handle.store.context.triggerElements.getById('trigger')).toBe(swappedTrigger);

    handle.open('trigger');
    await tick();

    await waitFor(() => {
      expect(screen.getByTestId('popup')).toBeVisible();
    });
    expect(handle.store.activeTriggerElement).toBe(swappedTrigger);
  });

  it('does not detach the consumer attachment when the handle attaches to a root', async () => {
    const handle = Popover.createHandle();
    const attachCalls: Element[] = [];
    const detachCalls: Element[] = [];

    render(PopoverDetachedTriggersHost, {
      scenario: 'consumer-attach-stable',
      handle,
      onAttach: (el: Element) => attachCalls.push(el),
      onDetach: (el: Element) => detachCalls.push(el),
    });
    await tick();

    const trigger = screen.getByRole('button', { name: 'Trigger' });
    expect(handle.store.context.triggerElements.getById('trigger')).toBe(trigger);
    expect(attachCalls).toEqual([trigger]);
    expect(detachCalls).toEqual([]);
  });

  describeDetachedTriggersConformance({ kind: 'popover', openInteraction: 'click' });

  describe('does not re-render inactive triggers', () => {
    async function renderPopover({
      rootProps,
      triggerProps,
      showClose = false,
    }: {
      rootProps?: Record<string, any>;
      triggerProps?: Record<string, any>;
      showClose?: boolean;
    } = {}) {
      const user = userEvent.setup();
      const handle = Popover.createHandle();
      const inactiveTrigger = { renders: 0 };

      render(PopoverDetachedTriggersHost, {
        scenario: 'inactive-triggers',
        handle,
        rootProps,
        triggerProps,
        showClose,
        onInactiveRender: () => {
          inactiveTrigger.renders += 1;
        },
      });
      await tick();

      inactiveTrigger.renders = 0;
      return {
        user,
        handle,
        inactiveTrigger,
        trigger: screen.getByRole('button', { name: 'Trigger 1' }),
        trigger2: screen.getByRole('button', { name: 'Trigger 2' }),
      };
    }

    async function expectOpenedBy(trigger: HTMLElement) {
      expect(await screen.findByTestId('popup')).not.toBe(null);
      await waitFor(() => {
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
      });
    }

    async function expectClosed(trigger: HTMLElement) {
      await waitFor(() => {
        expect(screen.queryByTestId('popup')).toBe(null);
      });
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
    }

    it('when a click opens and closes the popup', async () => {
      const { user, inactiveTrigger, trigger } = await renderPopover();

      async function openAndClose() {
        await user.click(trigger);
        await expectOpenedBy(trigger);
        await user.click(trigger);
        await expectClosed(trigger);
      }

      await openAndClose();
      await openAndClose();

      expect(inactiveTrigger.renders).toBe(0);
    });

    it('when a touch press opens and closes the popup', async () => {
      const { user, inactiveTrigger, trigger } = await renderPopover();

      async function openAndClose() {
        await user.pointer({ keys: '[TouchA]', target: trigger });
        await expectOpenedBy(trigger);
        await user.pointer({ keys: '[TouchA]', target: trigger });
        await expectClosed(trigger);
      }

      await openAndClose();
      await openAndClose();

      expect(inactiveTrigger.renders).toBe(0);
    });

    it('when a modal popup closes from Popover.Close', async () => {
      const { user, inactiveTrigger, trigger } = await renderPopover({
        rootProps: { modal: true },
        showClose: true,
      });

      async function openAndClose() {
        await user.click(trigger);
        await expectOpenedBy(trigger);
        await user.click(screen.getByRole('button', { name: 'Close' }));
        await expectClosed(trigger);
      }

      await openAndClose();
      await openAndClose();

      expect(inactiveTrigger.renders).toBe(0);
    });

    it('when the popup moves to another trigger', async () => {
      const { user, inactiveTrigger, trigger, trigger2 } = await renderPopover();

      await user.click(trigger);
      await expectOpenedBy(trigger);
      await user.click(trigger2);
      await expectOpenedBy(trigger2);
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(trigger).not.toHaveAttribute('data-pressed');
      expect(trigger2).toHaveAttribute('data-pressed');
      expect(trigger.previousElementSibling).toBe(null);
      expect(trigger2.previousElementSibling).toHaveAttribute('data-base-ui-focus-guard');
      expect(trigger2.nextElementSibling).toHaveAttribute('data-base-ui-focus-guard');
      await user.click(trigger2);
      await expectClosed(trigger2);

      expect(inactiveTrigger.renders).toBe(0);
    });

    describe('with openOnHover', () => {
      it('when a hover opens the popup', async () => {
        vi.useFakeTimers();
        try {
          const { handle, inactiveTrigger, trigger } = await renderPopover({
            triggerProps: { openOnHover: true, delay: 0, closeDelay: 0 },
          });

          async function openAndClose() {
            fireEvent.mouseEnter(trigger);
            fireEvent.mouseMove(trigger);
            await tick();
            expect(screen.queryByTestId('popup')).not.toBe(null);
            expect(trigger).toHaveAttribute('aria-expanded', 'true');

            await vi.advanceTimersByTimeAsync(PATIENT_CLICK_THRESHOLD);
            fireEvent.mouseLeave(trigger);
            handle.close();
            await tick();
            expect(screen.queryByTestId('popup')).toBe(null);
            expect(trigger).toHaveAttribute('aria-expanded', 'false');
          }

          await openAndClose();
          await openAndClose();

          expect(inactiveTrigger.renders).toBe(0);
        } finally {
          vi.useRealTimers();
        }
      });

      it('when a press takes over a hover-opened popup', async () => {
        vi.useFakeTimers();
        try {
          const { handle, inactiveTrigger, trigger } = await renderPopover({
            triggerProps: { openOnHover: true, delay: 0, closeDelay: 0 },
          });

          fireEvent.mouseEnter(trigger);
          fireEvent.mouseMove(trigger);
          await tick();
          expect(screen.queryByTestId('popup')).not.toBe(null);

          fireEvent.click(trigger);
          await tick();
          expect(trigger).toHaveAttribute('data-pressed');

          fireEvent.mouseLeave(trigger);
          handle.close();
          await tick();
          expect(screen.queryByTestId('popup')).toBe(null);

          expect(inactiveTrigger.renders).toBe(0);
        } finally {
          vi.useRealTimers();
        }
      });
    });
  });

  describe('after a prop-only reopen', () => {
    it('keeps the popup open when the last hovered trigger is pressed', async () => {
      vi.useFakeTimers();
      try {
        let controls: { setOpen: (v: boolean) => void } | null = null;
        render(PopoverDetachedTriggersHost, {
          scenario: 'prop-only-reopen',
          onControls: (c: { setOpen: (v: boolean) => void }) => {
            controls = c;
          },
        });
        await tick();

        const trigger = screen.getByRole('button', { name: 'Trigger 1' });

        fireEvent.mouseEnter(trigger);
        fireEvent.mouseMove(trigger);
        await tick();
        expect(screen.queryByTestId('popup')).not.toBe(null);

        await vi.advanceTimersByTimeAsync(PATIENT_CLICK_THRESHOLD);

        controls!.setOpen(false);
        await tick();
        expect(screen.queryByTestId('popup')).toBe(null);

        controls!.setOpen(true);
        await tick();
        expect(screen.queryByTestId('popup')).not.toBe(null);

        fireEvent.click(trigger);
        await tick();
        expect(screen.queryByTestId('popup')).not.toBe(null);
      } finally {
        vi.useRealTimers();
      }
    });
  });

  it('dismisses a keyboard-reopened popup on a virtual outside click after a touch session', async () => {
    const user = userEvent.setup();
    render(PopoverDetachedTriggersHost, { scenario: 'virtual-click-after-touch' });

    const trigger = screen.getByRole('button', { name: 'Trigger' });
    await user.click(trigger);
    const popup = await screen.findByTestId('popup');

    fireEvent.pointerDown(popup, { pointerType: 'touch', button: 0 });
    fireEvent.pointerUp(popup, { pointerType: 'touch', button: 0 });
    fireEvent.click(popup);
    await user.keyboard('[Escape]');
    await waitFor(() => {
      expect(screen.queryByTestId('popup')).toBe(null);
    });

    trigger.focus();
    await user.keyboard('[Enter]');
    await screen.findByTestId('popup');

    fireEvent.click(screen.getByRole('button', { name: 'Outside' }), { detail: 0 });
    await waitFor(() => {
      expect(screen.queryByTestId('popup')).toBe(null);
    });
  });
});
