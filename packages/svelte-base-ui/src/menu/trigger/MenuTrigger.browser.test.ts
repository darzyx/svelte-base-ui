import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from 'vitest/browser';
import MenuTriggerHost from '../__fixtures__/MenuTriggerHost.svelte';

describe('<Menu.Trigger /> (browser)', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
    cleanup();
  });

  describe('tabbing backward from the open trigger', () => {
    it.each([true, false])('focuses the preceding element when modal=%s', async (modal) => {
      globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

      render(MenuTriggerHost, { props: { scenario: 'tab-backward', modal } });

      const trigger = screen.getByRole('button', { name: 'Toggle' });
      await userEvent.click(trigger);
      await waitFor(() => {
        expect(screen.getByRole('menu')).toHaveFocus();
      });

      trigger.focus();
      expect(trigger).toHaveAttribute('aria-expanded', 'true');

      await userEvent.tab({ shift: true });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus();
      });
      await waitFor(() => {
        expect(screen.queryByRole('menu')).toBeNull();
      });
    });
  });

  it('keeps a hover-opened menu open when mouseup lands outside the trigger DOM but within its bounds', async () => {
    render(MenuTriggerHost, { props: { scenario: 'hover-bounds' } });

    const trigger = screen.getByRole('button', { name: 'Open' });
    await userEvent.hover(trigger);
    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeNull();
    });

    const rect = trigger.getBoundingClientRect();
    fireEvent.mouseUp(document.body, {
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2,
    });

    expect(screen.queryByRole('menu')).not.toBeNull();
  });
});
