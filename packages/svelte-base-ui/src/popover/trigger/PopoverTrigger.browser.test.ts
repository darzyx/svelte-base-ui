import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import PopoverTriggerHost from './__fixtures__/PopoverTriggerHost.svelte';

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
});
