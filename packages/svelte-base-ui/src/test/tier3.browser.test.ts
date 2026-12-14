import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import Tier3Host from '../tooltip/__fixtures__/Tier3Host.svelte';

describe('Tier 3 real-browser behavior (Dialog, AlertDialog, Drawer, Tooltip)', () => {
  it('opens Dialog, traps focus inside popup, and restores focus to trigger on Escape', async () => {
    const screen = await render(Tier3Host, { mode: 'dialog' });

    const trigger = screen.getByTestId('dialog-trigger');
    await userEvent.click(trigger);

    await vi.waitFor(() => {
      const popup = document.querySelector('[data-testid="dialog-popup"]') as HTMLElement | null;
      expect(popup).not.toBeNull();
      expect(popup!.getAttribute('aria-modal')).toBe('true');
      const closeBtn = document.querySelector('[data-testid="dialog-close"]');
      expect(document.activeElement).toBe(closeBtn);
    });

    await userEvent.keyboard('{Escape}');
    await vi.waitFor(() => {
      expect(document.querySelector('[data-testid="dialog-popup"]')).toBeNull();
      expect(document.activeElement).toBe(trigger.element());
    });
  });

  it('keeps AlertDialog open on outside click and closes on Close button click', async () => {
    const screen = await render(Tier3Host, { mode: 'alert-dialog' });

    await userEvent.click(screen.getByTestId('ad-trigger'));
    await vi.waitFor(() => {
      expect(document.querySelector('[data-testid="ad-popup"]')).not.toBeNull();
    });

    await userEvent.click(document.body);
    expect(document.querySelector('[data-testid="ad-popup"]')).not.toBeNull();

    await userEvent.click(screen.getByTestId('ad-close'));
    await vi.waitFor(() => {
      expect(document.querySelector('[data-testid="ad-popup"]')).toBeNull();
    });
  });

  it('opens Tooltip on hover and closes on Escape', async () => {
    const screen = await render(Tier3Host, { mode: 'tooltip', delay: 0 });

    await userEvent.hover(screen.getByTestId('tooltip-trigger'));
    await vi.waitFor(() => {
      const popup = document.querySelector('[data-testid="tooltip-popup"]') as HTMLElement | null;
      expect(popup).not.toBeNull();
      expect(popup!.getAttribute('role')).toBe('tooltip');
    });

    await userEvent.keyboard('{Escape}');
    await vi.waitFor(() => {
      expect(document.querySelector('[data-testid="tooltip-popup"]')).toBeNull();
    });
  });
});
