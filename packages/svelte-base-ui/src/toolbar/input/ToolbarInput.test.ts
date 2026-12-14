import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Toolbar } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { ARROW_DOWN, ARROW_UP } from '../../internals/composite/composite.js';
import ToolbarInputUpstreamHost from './__fixtures__/ToolbarInputUpstreamHost.svelte';

describe('<Toolbar.Input />', () => {
  describeConformance(Toolbar.Input, () => ({
    wrapper: Toolbar.Root,
    refInstanceof: window.HTMLInputElement,
    renderTag: 'input',
  }));

  describe('pointer interactions', () => {
    it('does not steal focus while disabled and becomes pointer-focusable when enabled', async () => {
      const user = userEvent.setup();
      const { rerender } = render(ToolbarInputUpstreamHost, {
        scenario: 'pointer-disabled',
        disabled: true,
      });

      const button = screen.getByTestId('button');
      const input = screen.getByTestId('input');

      await user.keyboard('[Tab]');
      expect(button).toHaveFocus();

      await user.click(input);
      expect(button).toHaveFocus();

      await rerender({ scenario: 'pointer-disabled', disabled: false });
      await user.click(input);
      expect(input).toHaveFocus();
    });

    it('prevents click default actions while disabled', async () => {
      const uncaughtErrors: unknown[] = [];
      const onWindowError = (event: ErrorEvent) => {
        uncaughtErrors.push(event.error);
        event.preventDefault();
      };
      window.addEventListener('error', onWindowError);

      try {
        const user = userEvent.setup();
        const { rerender } = render(ToolbarInputUpstreamHost, {
          scenario: 'checkbox-disabled',
          disabled: true,
        });

        const input = screen.getByRole('checkbox');

        await user.click(input);
        expect(input).not.toBeChecked();

        await rerender({ scenario: 'checkbox-disabled', disabled: false });
        await user.click(input);
        expect(input).toBeChecked();
        expect(uncaughtErrors).toHaveLength(0);
      } finally {
        window.removeEventListener('error', onWindowError);
      }
    });
  });

  describe('rendering NumberField', () => {
    it('renders NumberField.Input', () => {
      render(ToolbarInputUpstreamHost, { scenario: 'number-field-render' });

      expect(screen.getByRole('textbox')).toHaveAttribute('aria-roledescription', 'Number field');
    });

    it('handles interactions', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();

      render(ToolbarInputUpstreamHost, {
        scenario: 'number-field-interact',
        onValueChange,
      });

      const input = screen.getByRole('textbox');

      await user.keyboard('[Tab]');
      expect(input).toHaveAttribute('tabindex', '0');
      expect(input).toHaveFocus();

      await user.keyboard(`[${ARROW_UP}]`);
      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.calls[0][0]).toBe(6);

      await user.keyboard(`[${ARROW_DOWN}]`);
      expect(onValueChange.mock.calls.length).toBe(2);
      expect(onValueChange.mock.calls[1][0]).toBe(5);
    });

    it('disabled state', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();

      render(ToolbarInputUpstreamHost, {
        scenario: 'number-field-disabled',
        onValueChange,
      });

      const input = screen.getByRole('textbox');

      expect(input).not.toHaveAttribute('disabled');
      expect(input).toHaveAttribute('data-disabled');
      expect(input).toHaveAttribute('aria-disabled', 'true');

      await user.keyboard('[Tab]');
      expect(input).toHaveAttribute('tabindex', '0');
      expect(input).toHaveFocus();

      await user.keyboard(`[${ARROW_UP}]`);
      await user.keyboard(`[${ARROW_DOWN}]`);
      expect(onValueChange.mock.calls.length).toBe(0);
    });
  });
});
