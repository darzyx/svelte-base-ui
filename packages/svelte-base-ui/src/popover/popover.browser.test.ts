import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import PopoverTestHost from './__fixtures__/PopoverTestHost.svelte';
import Gate2PopoverHost from './__fixtures__/Gate2PopoverHost.svelte';

describe('<Popover /> (browser)', () => {
  it('computes Floating UI position + CSS variables and preserves them alongside reactive user style', async () => {
    const screen = await render(PopoverTestHost, { positionerZIndex: 42 });

    await screen.getByTestId('trigger').click();

    await vi.waitFor(() => {
      const positioner = screen.getByTestId('positioner').element() as HTMLElement;
      expect(positioner.style.getPropertyValue('--anchor-width')).toBe('120px');
      expect(positioner.style.getPropertyValue('--anchor-height')).toBe('40px');
      expect(positioner.style.getPropertyValue('--available-width')).toMatch(/px$/);
      expect(positioner.style.getPropertyValue('--available-height')).toMatch(/px$/);
      expect(positioner.style.getPropertyValue('--transform-origin')).not.toBe('');
      expect(positioner.style.transform).toContain('translate(');
      expect(positioner.style.zIndex).toBe('42');
    });

    // Update reactive user style prop and verify Floating UI positioning is NOT clobbered!
    await screen.rerender({ positionerZIndex: 99 });

    await vi.waitFor(() => {
      const positioner = screen.getByTestId('positioner').element() as HTMLElement;
      expect(positioner.style.zIndex).toBe('99');
      expect(positioner.style.getPropertyValue('--anchor-width')).toBe('120px');
      expect(positioner.style.transform).toContain('translate(');
    });
  });

  it('keeps positioner transform and opacity intact during exit animations', async () => {
    const screen = await render(Gate2PopoverHost, { animateExit: true });

    await screen.getByTestId('trigger').click();

    let openTransform = '';
    await vi.waitFor(() => {
      const positioner = screen.getByTestId('positioner').element() as HTMLElement;
      expect(positioner.style.transform).toContain('translate(');
      openTransform = positioner.style.transform;
    });

    // Trigger close -> exit transition begins; positioner must NOT reset to opacity: 0 / top: 0 / left: 0
    await screen.getByTestId('close').click();

    const closingPositioner = document.querySelector(
      '[data-testid="positioner"]',
    ) as HTMLElement | null;
    if (closingPositioner) {
      expect(closingPositioner.style.transform).toBe(openTransform);
      expect(closingPositioner.style.opacity).not.toBe('0');
    }

    // Eventually unmounts once CSS transition finishes
    await vi.waitFor(() => {
      expect(document.querySelector('[data-testid="popup"]')).toBeNull();
    });
  });

  it('routes Tab from non-modal trigger into portaled popup and back out cleanly', async () => {
    const screen = await render(Gate2PopoverHost, { modal: false });

    const trigger = screen.getByTestId('trigger').element() as HTMLElement;
    await screen.getByTestId('trigger').click();

    await vi.waitFor(() => {
      expect(screen.getByTestId('inside-action').element()).toHaveFocus();
    });

    // Shift+Tab from first item inside popup returns to trigger
    await userEvent.tab({ shift: true });
    await vi.waitFor(() => {
      expect(trigger).toHaveFocus();
    });

    // Tab from trigger enters portaled popup content (via trigger focus guard)
    await userEvent.tab();
    await vi.waitFor(() => {
      expect(screen.getByTestId('inside-action').element()).toHaveFocus();
    });

    // Tab through Close and out of popup closes it and moves focus to "After"
    await userEvent.tab();
    await vi.waitFor(() => {
      expect(screen.getByTestId('close').element()).toHaveFocus();
    });

    await userEvent.tab();
    await vi.waitFor(() => {
      expect(screen.getByTestId('after').element()).toHaveFocus();
      expect(document.querySelector('[data-testid="popup"]')).toBeNull();
    });
  });
});
