import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { Popover } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { describePopupFocusProps } from '../../test/popupFocusPropsTests.js';
import PopoverPartWrapper from '../__fixtures__/PopoverPartWrapper.svelte';
import PopoverPopupHost from './__fixtures__/PopoverPopupHost.svelte';
import PopoverPopupIdHost from './__fixtures__/PopoverPopupIdHost.svelte';

describe('<Popover.Popup />', () => {
  describeConformance(Popover.Popup, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: PopoverPartWrapper,
    wrapperProps: { level: 'positioner' },
    skipHydration: true,
  }));

  it('throws a descriptive error when rendered outside <Popover.Root>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(PopoverPopupHost, { scenario: 'outside-root' })).toThrow(
        'Base UI: PopoverRootContext is missing. Popover parts must be placed within <Popover.Root>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('throws a descriptive error when rendered outside <Popover.Positioner>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(PopoverPopupHost, { scenario: 'outside-positioner' })).toThrow(
        'Base UI: PopoverPositionerContext is missing. PopoverPositioner parts must be placed within <Popover.Positioner>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('should render the children', () => {
    render(PopoverPopupHost, { scenario: 'children' });

    expect(screen.getByText('Content')).not.toBe(null);
  });

  describePopupFocusProps({ kind: 'popover' });

  describe('openOnHover: delay + click', () => {
    it('returns focus to the trigger if opened by click before the hover delay completes', async () => {
      vi.useFakeTimers();
      try {
        render(PopoverPopupHost, { scenario: 'hover-delay-click' });

        const trigger = screen.getByText('Open');

        fireEvent.mouseEnter(trigger);
        fireEvent.mouseMove(trigger);

        await vi.advanceTimersByTimeAsync(100);

        fireEvent.click(trigger);
        await tick();

        expect(screen.getByText('Close')).not.toBe(null);

        await vi.advanceTimersByTimeAsync(1000);
        await tick();

        fireEvent.click(screen.getByText('Close'));
        await tick();

        expect(trigger).toHaveFocus();
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('inside a toolbar', () => {
    it('does not relay composite keys from the popup to the toolbar', async () => {
      const user = userEvent.setup();
      render(PopoverPopupHost, { scenario: 'toolbar-button' });

      await user.keyboard('[Tab]');
      expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
      await user.keyboard('[ArrowRight]');
      const trigger = screen.getByRole('button', { name: 'Open' });
      await waitFor(() => {
        expect(trigger).toHaveFocus();
      });

      await user.keyboard('[Enter]');
      const insideButton = screen.getByRole('button', { name: 'Inside' });
      await waitFor(() => {
        expect(insideButton).toHaveFocus();
      });

      await user.keyboard('[ArrowRight]');
      await tick();

      expect(insideButton).toHaveFocus();
      expect(screen.getByRole('button', { name: 'Last' })).not.toHaveFocus();
    });

    it('keeps composite keys working inside the popup content', async () => {
      const user = userEvent.setup();
      render(PopoverPopupHost, { scenario: 'toolbar-input' });

      await user.click(screen.getByRole('button', { name: 'Open' }));

      const input = screen.getByRole('textbox') as HTMLInputElement;
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      input.setSelectionRange(0, 0);
      await user.keyboard('[ArrowRight]');

      expect(input.selectionStart).toBe(1);
      expect(screen.getByRole('button', { name: 'Last' })).not.toHaveFocus();
    });
  });

  describe('prop: id', () => {
    it('sets a custom id and links aria-controls', async () => {
      render(PopoverPopupIdHost, { id: 'custom-popup' });

      const popup = screen.getByRole('dialog');
      const trigger = screen.getByRole('button', { name: 'Trigger' });
      expect(popup).toHaveAttribute('id', 'custom-popup');
      expect(trigger).toHaveAttribute('aria-controls', 'custom-popup');
    });

    it('keeps the generated id when undefined', async () => {
      render(PopoverPopupIdHost, { explicitUndefined: true });

      const popup = screen.getByRole('dialog');
      const trigger = screen.getByRole('button', { name: 'Trigger' });
      expect(popup.id).not.toBe('');
      expect(trigger).toHaveAttribute('aria-controls', popup.id);
    });
  });
});
