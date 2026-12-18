import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import PopoverTriggerHost from './__fixtures__/PopoverTriggerHost.svelte';
import PopoverTriggerHoverTabHost from './__fixtures__/PopoverTriggerHoverTabHost.svelte';

describe('<Popover.Trigger /> (browser)', () => {
  it('should toggle closed with Enter or Space when rendering a <div>', async () => {
    const screen = await render(PopoverTriggerHost, { scenario: 'div-trigger-keys' });

    const trigger = screen.getByTestId('div-trigger').element() as HTMLElement;

    trigger.focus();
    await userEvent.keyboard('{Enter}');
    await vi.waitFor(() => {
      expect(document.body.textContent).toContain('Content');
      expect(document.querySelector('[role="dialog"]')?.contains(document.activeElement)).toBe(
        true,
      );
    });

    await userEvent.tab({ shift: true });
    await vi.waitFor(() => {
      expect(document.activeElement).toBe(trigger);
    });

    await userEvent.keyboard('{Enter}');
    await vi.waitFor(() => {
      expect(document.querySelector('[role="dialog"]')).toBeNull();
    });

    await userEvent.keyboard('{Enter}');
    await vi.waitFor(() => {
      const dialog = document.querySelector('[role="dialog"]');
      expect(dialog).not.toBeNull();
      expect(dialog?.contains(document.activeElement)).toBe(true);
    });

    await userEvent.tab({ shift: true });
    await vi.waitFor(() => {
      expect(document.activeElement).toBe(trigger);
    });

    await userEvent.keyboard(' ');
    await vi.waitFor(() => {
      expect(document.querySelector('[role="dialog"]')).toBeNull();
    });

    await userEvent.keyboard(' ');
    await vi.waitFor(() => {
      const dialog = document.querySelector('[role="dialog"]');
      expect(dialog).not.toBeNull();
      expect(dialog?.contains(document.activeElement)).toBe(true);
    });

    await userEvent.tab({ shift: true });
    await vi.waitFor(() => {
      expect(document.activeElement).toBe(trigger);
    });

    await userEvent.keyboard(' ');
    await vi.waitFor(() => {
      expect(document.querySelector('[role="dialog"]')).toBeNull();
    });
  });

  describe('opened by hover', () => {
    async function renderOpenedByHover(tabIndex?: number) {
      const screen = await render(PopoverTriggerHoverTabHost, { tabIndex });
      const trigger = screen.getByRole('button', { name: 'Toggle' });
      await userEvent.hover(trigger);
      await vi.waitFor(() => {
        expect(trigger.element()).toHaveAttribute('aria-expanded', 'true');
      });
      return { screen, trigger: trigger.element() as HTMLElement };
    }

    it.each([
      { direction: 'forward', destination: 'after' },
      { direction: 'backward', destination: 'before' },
    ])('tabs $direction from the trigger in native order', async ({ direction, destination }) => {
      const { screen, trigger } = await renderOpenedByHover();
      trigger.focus();
      expect(trigger).toHaveFocus();

      await userEvent.tab({ shift: direction === 'backward' });

      expect(screen.getByTestId(destination).element()).toHaveFocus();
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
    });

    it.each([
      { tabIndex: 0, result: 'onto the trigger' },
      { tabIndex: -1, result: 'past an untabbable trigger' },
    ])('tabs $result', async ({ tabIndex }) => {
      const { screen, trigger } = await renderOpenedByHover(tabIndex);
      (screen.getByTestId('before').element() as HTMLElement).focus();

      await userEvent.tab();

      expect(
        tabIndex === 0 ? trigger : screen.getByTestId('after').element(),
      ).toHaveFocus();
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
    });
  });
});
