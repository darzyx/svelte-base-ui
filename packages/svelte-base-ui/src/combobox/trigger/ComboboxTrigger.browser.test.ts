import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import TriggerHost from './__fixtures__/TriggerHost.svelte';

describe('<Combobox.Trigger /> (browser)', () => {
  describe('drag selection', () => {
    it('does not double-commit when a non-primary touch lands on another item', async () => {
      const handleValueChange = vi.fn();

      await render(TriggerHost, {
        withInputInside: true,
        onValueChange: handleValueChange,
      });

      const trigger = document.querySelector('[data-testid="trigger"]') as HTMLElement;
      trigger.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0 }),
      );
      trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));

      await vi.waitFor(() => expect(document.querySelector('[role="listbox"]')).not.toBe(null));
      const options = Array.from(document.querySelectorAll('[role="option"]')) as HTMLElement[];
      const alpha = options.find((el) => el.textContent?.trim() === 'Alpha')!;
      const beta = options.find((el) => el.textContent?.trim() === 'Beta')!;

      alpha.dispatchEvent(
        new MouseEvent('mousemove', { bubbles: true, movementX: 1, movementY: 1 }),
      );
      await vi.waitFor(() => expect(alpha.hasAttribute('data-highlighted')).toBe(true));

      alpha.dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
          pointerType: 'touch',
          isPrimary: true,
          button: 0,
        }),
      );
      beta.dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
          pointerType: 'touch',
          isPrimary: false,
          button: 0,
        }),
      );
      alpha.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }));
      alpha.dispatchEvent(new MouseEvent('click', { bubbles: true, button: 0 }));

      await vi.waitFor(() => expect(handleValueChange).toHaveBeenCalledTimes(1));
      expect(handleValueChange.mock.calls[0]![0]).toBe('alpha');
    });

    it('commits a later drag-select onto an item whose earlier pointerdown never released', async () => {
      const handleValueChange = vi.fn();

      await render(TriggerHost, {
        withInputOutside: true,
        onValueChange: handleValueChange,
      });

      const trigger = document.querySelector('[data-testid="trigger"]') as HTMLElement;

      trigger.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0 }),
      );
      trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
      await vi.waitFor(() => expect(document.querySelector('[role="listbox"]')).not.toBe(null));

      const alpha = Array.from(document.querySelectorAll('[role="option"]')).find(
        (el) => el.textContent?.trim() === 'Alpha',
      ) as HTMLElement;
      alpha.dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
          pointerType: 'touch',
          isPrimary: true,
          button: 0,
        }),
      );

      await userEvent.keyboard('{Escape}');
      await vi.waitFor(() => expect(document.querySelector('[role="listbox"]')).toBe(null));

      trigger.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0 }),
      );
      trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
      await vi.waitFor(() => expect(document.querySelector('[role="listbox"]')).not.toBe(null));

      const alphaReopened = Array.from(document.querySelectorAll('[role="option"]')).find(
        (el) => el.textContent?.trim() === 'Alpha',
      ) as HTMLElement;
      alphaReopened.dispatchEvent(
        new MouseEvent('mousemove', { bubbles: true, movementX: 1, movementY: 1 }),
      );
      await vi.waitFor(() => expect(alphaReopened.hasAttribute('data-highlighted')).toBe(true));
      alphaReopened.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }));

      await vi.waitFor(() => expect(handleValueChange).toHaveBeenCalledTimes(1));
      expect(handleValueChange.mock.calls[0]![0]).toBe('alpha');
    });
  });

  describe('data state attributes', () => {
    it('sets data-popup-side to the current popup side', async () => {
      await render(TriggerHost, {
        items: ['apple'],
        side: 'right',
      });

      const trigger = document.querySelector('[data-testid="trigger"]') as HTMLElement;
      expect(trigger.hasAttribute('data-popup-side')).toBe(false);

      await userEvent.click(trigger);

      await vi.waitFor(() => expect(document.querySelector('[role="listbox"]')).not.toBe(null));
      expect(trigger.getAttribute('data-popup-side')).toBe('right');

      await userEvent.click(document.body);

      await vi.waitFor(() => expect(document.querySelector('[role="listbox"]')).toBe(null));
      expect(trigger.hasAttribute('data-popup-side')).toBe(false);
    });
  });
});
