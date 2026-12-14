import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import SelectTriggerHost from '../__fixtures__/SelectTriggerHost.svelte';

describe('<Select.Trigger /> browser', () => {
  it('closes an aligned popup when focus lands on the trigger so it is not obscured', async () => {
    const onOpenChange = vi.fn();
    const screen = await render(SelectTriggerHost, {
      mode: 'focus-aligned',
      onOpenChange,
    });

    const trigger = screen.getByTestId('trigger').element() as HTMLElement;

    await vi.waitFor(() => {
      expect(screen.getByTestId('positioner').element().getAttribute('data-side')).toBe('none');
    });

    trigger.dispatchEvent(new FocusEvent('focus'));

    await vi.waitFor(() => {
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
    });

    expect(onOpenChange).toHaveBeenCalledWith(false, expect.objectContaining({ reason: 'none' }));
  });

  describe('style hooks', () => {
    it('sets data-popup-side to the current popup side', async () => {
      const screen = await render(SelectTriggerHost, { mode: 'popup-side-right' });

      const trigger = screen.getByTestId('trigger');
      expect(trigger.element().hasAttribute('data-popup-side')).toBe(false);

      await userEvent.click(trigger);

      await vi.waitFor(() => {
        expect(document.querySelector('[role="listbox"]')).not.toBeNull();
        expect(trigger.element().getAttribute('data-popup-side')).toBe('right');
      });

      await userEvent.click(document.body);

      await vi.waitFor(() => {
        expect(trigger.element().getAttribute('aria-expanded')).toBe('false');
        expect(trigger.element().hasAttribute('data-popup-side')).toBe(false);
      });
    });

    it('sets data-popup-side to the resolved side when alignItemWithTrigger is active', async () => {
      const screen = await render(SelectTriggerHost, { mode: 'popup-side-aligned' });

      const trigger = screen.getByTestId('trigger');
      await userEvent.click(trigger);

      await vi.waitFor(() => {
        expect(screen.getByTestId('positioner').element().getAttribute('data-side')).toBe('none');
      });
      await vi.waitFor(() => {
        expect(trigger.element().getAttribute('data-popup-side')).toBe('bottom');
      });
    });
  });
});
