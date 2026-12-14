import { describe, expect, it, vi } from 'vitest';
import { flushSync, tick } from 'svelte';
import { render, screen } from '@testing-library/svelte';
import { Toggle, type ToggleChangeEventDetails } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import ToggleUpstreamHost from './__fixtures__/ToggleUpstreamHost.svelte';

describe('<Toggle /> (upstream)', () => {
  describeConformance(Toggle, () => ({
    refInstanceof: window.HTMLButtonElement,
    renderTag: 'button',
    isButtonLike: true,
  }));

  describe('pressed state', () => {
    it('controlled', () => {
      render(ToggleUpstreamHost, { scenario: 'controlled' });
      const checkbox = screen.getByRole('checkbox');
      const button = screen.getByRole('button');

      expect(button).toHaveAttribute('aria-pressed', 'false');
      checkbox.click();
      flushSync();

      expect(button).toHaveAttribute('aria-pressed', 'true');

      checkbox.click();
      flushSync();

      expect(button).toHaveAttribute('aria-pressed', 'false');
    });

    it('uncontrolled', () => {
      render(Toggle, { defaultPressed: false });

      const button = screen.getByRole('button');

      expect(button).toHaveAttribute('aria-pressed', 'false');
      button.click();
      flushSync();

      expect(button).toHaveAttribute('aria-pressed', 'true');

      button.click();
      flushSync();

      expect(button).toHaveAttribute('aria-pressed', 'false');
    });
  });

  describe('prop: onPressedChange', () => {
    it('is called when the pressed state changes', () => {
      const handlePressed = vi.fn();

      render(Toggle, { defaultPressed: false, onPressedChange: handlePressed });

      const button = screen.getByRole('button');

      button.click();
      flushSync();

      expect(handlePressed.mock.calls.length).toBe(1);
      expect(handlePressed.mock.calls[0][0]).toBe(true);
    });

    it('does not change the pressed state when the event is canceled', () => {
      render(Toggle, {
        defaultPressed: false,
        onPressedChange: (_pressed: boolean, eventDetails: ToggleChangeEventDetails) => {
          eventDetails.cancel();
        },
      });

      const button = screen.getByRole('button');

      button.click();
      flushSync();

      expect(button).toHaveAttribute('aria-pressed', 'false');
    });

    it('canceling in a grouped Toggle prevents the group value from changing', () => {
      const onValueChange = vi.fn();

      render(ToggleUpstreamHost, {
        scenario: 'grouped-cancel',
        onValueChange,
      });

      const [button1] = screen.getAllByRole('button');

      button1.click();
      flushSync();

      expect(button1).toHaveAttribute('aria-pressed', 'false');
      expect(onValueChange.mock.calls.length).toBe(0);
    });
  });

  describe('prop: disabled', () => {
    it('disables the component', () => {
      const handlePressed = vi.fn();
      render(Toggle, { disabled: true, onPressedChange: handlePressed });

      const button = screen.getByRole('button');

      expect(button).toHaveAttribute('disabled');
      expect(button).toHaveAttribute('data-disabled');
      expect(button).toHaveAttribute('aria-pressed', 'false');

      button.click();
      flushSync();

      expect(handlePressed.mock.calls.length).toBe(0);
      expect(button).toHaveAttribute('aria-pressed', 'false');
    });
  });

  describe('prop: render', () => {
    it('should pass composite props', async () => {
      const renderSpy = vi.fn();

      render(ToggleUpstreamHost, {
        scenario: 'render-composite-props',
        onRenderProps: renderSpy,
      });
      await tick();

      expect(renderSpy.mock.lastCall?.[0]).toHaveProperty('tabindex', 0);
    });
  });
});
