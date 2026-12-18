import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import SelectV110Host from './__fixtures__/SelectV110Host.svelte';

beforeEach(() => {
  (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
});

afterEach(() => {
  (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  cleanup();
});

function addStyle(css: string) {
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
  onTestFinished(() => style.remove());
}

describe('Select v1.10.0 browser regressions', () => {
  it('moves focus back to the trigger when Shift+Tabbing out of a closing popup (#6491)', async () => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
    addStyle(
      '@keyframes fade-out { to { opacity: 0; } } .popup-exit[data-ending-style] { animation: fade-out 200ms forwards; }',
    );
    const user = userEvent.setup();
    render(SelectV110Host, { scenario: 'shift-tab-closing' });

    const trigger = screen.getByTestId('trigger');
    trigger.focus();
    await user.keyboard('{Enter}');
    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'a' })).toHaveFocus();
    });

    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.getByTestId('popup')).toHaveAttribute('data-ending-style');
    });

    await user.tab({ shift: true });

    expect(trigger).toHaveFocus();
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).toBe(null);
    });
    expect(trigger).toHaveFocus();
  });

  it('opens on the value that onOpenChange sets when reopened during the exit animation (#6549)', async () => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
    addStyle(
      '@keyframes select-exit { to { opacity: 0; } } [role="listbox"][data-ending-style] { animation: select-exit 10s linear; }',
    );
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(SelectV110Host, { scenario: 'open-on-value-set-reopen-exit', onValueChange });

    const trigger = screen.getByTestId('trigger');
    trigger.focus();
    await user.keyboard('{ArrowDown}');
    const carol = await screen.findByRole('option', { name: 'carol' });
    await waitFor(() => {
      expect(carol).toHaveFocus();
    });

    await user.keyboard('{Escape}');
    const listbox = screen.getByRole('listbox');
    await waitFor(() => {
      expect(listbox).toHaveAttribute('data-ending-style');
    });

    trigger.focus();
    await user.keyboard('{ArrowDown}');

    const bob = screen.getByRole('option', { name: 'bob' });
    await waitFor(() => {
      expect(bob).toHaveFocus();
    });
    expect(bob).toHaveAttribute('data-highlighted');
    expect(screen.getByTestId('value').textContent).toBe('bob');

    await user.keyboard('{Enter}');
    expect(onValueChange.mock.calls[0]![0]).toBe('bob');
  });

  it('keeps the aligned layout when a re-render recreates the item values (#6462)', async () => {
    const user = userEvent.setup();
    render(SelectV110Host, { scenario: 'recreated-values-aligned-layout' });

    await user.click(screen.getByTestId('trigger'));
    const positioner = screen.getByTestId('positioner');
    await waitFor(() => {
      expect(positioner).toHaveAttribute('data-side', 'none');
    });
    await waitFor(() => {
      expect(positioner.style.height).not.toBe('');
    });
    const option = screen.getByRole('option', { name: 'opt-30' });
    await waitFor(() => {
      expect(option).toHaveFocus();
    });
    // Wait for the initial programmatic scroll event to settle on Firefox before snapshotting.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const height = positioner.style.height;

    await user.keyboard('{Enter}');
    await waitFor(() => {
      expect(option).toHaveAttribute('aria-selected', 'false');
    });

    expect(positioner.style.height).toBe(height);
  });

  describe('data-instant with controlled open prop (#6117)', () => {
    const exitCss =
      '@keyframes select-controlled-exit { to { opacity: 0; } } .select-controlled-exit[data-ending-style] { animation: select-controlled-exit 10s linear; }';

    async function setupControlled() {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      addStyle(exitCss);
      let setOpenFn: ((next: boolean) => void) | undefined;
      const user = userEvent.setup();
      render(SelectV110Host, {
        scenario: 'data-instant-controlled-exit',
        onRegisterSetOpen: (fn: (next: boolean) => void) => (setOpenFn = fn),
      });
      screen.getByTestId('trigger').focus();
      await user.keyboard('{Enter}');
      await waitFor(() => {
        expect(screen.getByTestId('popup')).toHaveAttribute('data-open');
      });
      return { user, setOpen: (next: boolean) => setOpenFn!(next) };
    }

    it('stays "dismiss" when the parent accepts an Escape close', async () => {
      const { user } = await setupControlled();
      await user.keyboard('{Escape}');
      await waitFor(() => {
        expect(screen.getByTestId('popup')).toHaveAttribute('data-ending-style');
      });
      expect(screen.getByTestId('popup')).toHaveAttribute('data-instant', 'dismiss');
    });

    it('is removed when the prop closes a popup that a keyboard press opened', async () => {
      const { setOpen } = await setupControlled();
      expect(screen.getByTestId('popup')).toHaveAttribute('data-instant', 'click');

      setOpen(false);
      await waitFor(() => {
        expect(screen.getByTestId('popup')).toHaveAttribute('data-ending-style');
      });
      expect(screen.getByTestId('popup')).not.toHaveAttribute('data-instant');
    });

    it('is removed when the prop reopens the popup during a dismissal', async () => {
      const { user, setOpen } = await setupControlled();
      await user.keyboard('{Escape}');
      await waitFor(() => {
        expect(screen.getByTestId('popup')).toHaveAttribute('data-ending-style');
      });

      setOpen(true);
      await waitFor(() => {
        expect(screen.getByTestId('popup')).toHaveAttribute('data-open');
      });
      expect(screen.getByTestId('popup')).not.toHaveAttribute('data-instant');
    });
  });

  it('marks ItemIndicator exit transition while deselected (#6470)', async () => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
    addStyle(
      '@keyframes indicator-exit { to { opacity: 0; } } [data-testid="indicator"][data-ending-style] { animation: indicator-exit 100ms; }',
    );
    const { rerender } = render(SelectV110Host, {
      scenario: 'indicator-exit-transition',
      indicatorValue: 'a',
    });
    const indicator = screen.getByTestId('indicator');
    expect(indicator).not.toHaveAttribute('data-ending-style');
    expect(indicator).toHaveAttribute('data-selected');

    await rerender({ scenario: 'indicator-exit-transition', indicatorValue: 'b' });

    await waitFor(() => {
      expect(indicator).toHaveAttribute('data-ending-style');
    });
    await waitFor(() => {
      expect(indicator).not.toHaveAttribute('data-ending-style');
    });
  });
});
