import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { ToggleGroup } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import ToggleGroupUpstreamHost from './__fixtures__/ToggleGroupUpstreamHost.svelte';

describe('<ToggleGroup /> (upstream)', () => {
  describeConformance(ToggleGroup, () => ({
    refInstanceof: window.HTMLDivElement,
  }));

  it('renders a `group`', () => {
    render(ToggleGroup, { 'aria-label': 'My Toggle Group' });

    expect(screen.queryByRole('group', { name: 'My Toggle Group' })).not.toBe(null);
  });

  describe('uncontrolled', () => {
    it('prop: defaultValue', async () => {
      const user = userEvent.setup();
      render(ToggleGroupUpstreamHost, {
        scenario: 'basic-two',
        defaultValue: ['two'],
      });

      const [button1, button2] = screen.getAllByRole('button');

      expect(button2).toHaveAttribute('aria-pressed', 'true');
      expect(button2).toHaveAttribute('data-pressed');
      expect(button1).toHaveAttribute('aria-pressed', 'false');

      await user.pointer({ keys: '[MouseLeft]', target: button1 });

      expect(button1).toHaveAttribute('aria-pressed', 'true');
      expect(button1).toHaveAttribute('data-pressed');
      expect(button2).toHaveAttribute('aria-pressed', 'false');
    });

    it('when Toggles omit value', async () => {
      const user = userEvent.setup();
      render(ToggleGroupUpstreamHost, { scenario: 'omit-value' });

      const [button1, button2] = screen.getAllByRole('button');

      expect(button2).toHaveAttribute('aria-pressed', 'false');
      expect(button1).toHaveAttribute('aria-pressed', 'false');

      await user.click(button1);
      expect(button1).toHaveAttribute('aria-pressed', 'true');
      expect(button2).toHaveAttribute('aria-pressed', 'false');

      await user.click(button2);
      expect(button1).toHaveAttribute('aria-pressed', 'false');
      expect(button2).toHaveAttribute('aria-pressed', 'true');
    });

    it('should warn if Toggle value is not set and ToggleGroup value is defined', () => {
      const spy = vi
        .spyOn(console, 'error')
        .mockName('console.error')
        .mockImplementation(() => {});

      try {
        render(ToggleGroupUpstreamHost, { scenario: 'omit-value-warn' });

        expect(console.error).toHaveBeenCalledExactlyOnceWith(
          'Base UI: A `<Toggle>` component rendered in a `<ToggleGroup>` has no explicit `value` prop. This will cause issues between the Toggle Group and Toggle values. Provide the `<Toggle>` with a `value` prop matching the `<ToggleGroup>` values prop type.',
        );
      } finally {
        spy.mockRestore();
      }
    });
  });

  describe('controlled', () => {
    it('pressed state', async () => {
      const { rerender } = render(ToggleGroupUpstreamHost, {
        scenario: 'basic-two',
        value: ['two'],
      });

      const [button1, button2] = screen.getAllByRole('button');

      expect(button1).toHaveAttribute('aria-pressed', 'false');
      expect(button2).toHaveAttribute('aria-pressed', 'true');
      expect(button2).toHaveAttribute('data-pressed');

      await rerender({ scenario: 'basic-two', value: ['one'] });

      expect(button1).toHaveAttribute('aria-pressed', 'true');
      expect(button1).toHaveAttribute('data-pressed');
      expect(button2).toHaveAttribute('aria-pressed', 'false');

      await rerender({ scenario: 'basic-two', value: ['two'] });

      expect(button2).toHaveAttribute('aria-pressed', 'true');
      expect(button2).toHaveAttribute('data-pressed');
      expect(button1).toHaveAttribute('aria-pressed', 'false');
    });

    it('prop: value', async () => {
      const { rerender } = render(ToggleGroupUpstreamHost, {
        scenario: 'basic-two',
        value: ['two'],
      });

      const [button1, button2] = screen.getAllByRole('button');

      expect(button2).toHaveAttribute('aria-pressed', 'true');
      expect(button2).toHaveAttribute('data-pressed');
      expect(button1).toHaveAttribute('aria-pressed', 'false');

      await rerender({ scenario: 'basic-two', value: ['one'] });

      expect(button1).toHaveAttribute('aria-pressed', 'true');
      expect(button1).toHaveAttribute('data-pressed');
      expect(button2).toHaveAttribute('aria-pressed', 'false');
    });
  });

  describe('prop: disabled', () => {
    it('can disable the whole group', () => {
      render(ToggleGroupUpstreamHost, {
        scenario: 'basic-two',
        disabled: true,
      });

      const [button1, button2] = screen.getAllByRole('button');

      expect(button1).toHaveAttribute('aria-disabled', 'true');
      expect(button1).toHaveAttribute('data-disabled');
      expect(button2).toHaveAttribute('aria-disabled', 'true');
      expect(button2).toHaveAttribute('data-disabled');
    });

    it('can disable individual items', () => {
      render(ToggleGroupUpstreamHost, { scenario: 'disabled-second' });

      const [button1, button2] = screen.getAllByRole('button');

      expect(button1).toHaveAttribute('aria-disabled', 'false');
      expect(button1).not.toHaveAttribute('data-disabled');
      expect(button2).toHaveAttribute('aria-disabled', 'true');
      expect(button2).toHaveAttribute('data-disabled');
    });
  });

  describe('prop: orientation', () => {
    it('vertical', () => {
      render(ToggleGroupUpstreamHost, {
        scenario: 'basic-two',
        orientation: 'vertical',
      });

      const group = screen.queryByRole('group');
      expect(group).toHaveAttribute('data-orientation', 'vertical');
    });

    it('does not render aria-orientation on role="group"', () => {
      render(ToggleGroupUpstreamHost, {
        scenario: 'basic-two',
        orientation: 'horizontal',
      });

      const group = screen.queryByRole('group');
      expect(group).not.toHaveAttribute('aria-orientation');
    });
  });

  describe('prop: multiple', () => {
    it('sets data-multiple only when true', async () => {
      const { rerender } = render(ToggleGroupUpstreamHost, {
        scenario: 'single-item',
      });

      const group = screen.getByRole('group');
      expect(group).not.toHaveAttribute('data-multiple');

      await rerender({ scenario: 'single-item', multiple: true });
      expect(group).toHaveAttribute('data-multiple');

      await rerender({ scenario: 'single-item', multiple: false });
      expect(group).not.toHaveAttribute('data-multiple');
    });

    it('multiple items can be pressed when true', async () => {
      const user = userEvent.setup();
      render(ToggleGroupUpstreamHost, {
        scenario: 'basic-two',
        multiple: true,
        defaultValue: ['one'],
      });

      const [button1, button2] = screen.getAllByRole('button');

      expect(button1).toHaveAttribute('aria-pressed', 'true');
      expect(button2).toHaveAttribute('aria-pressed', 'false');

      await user.pointer({ keys: '[MouseLeft]', target: button2 });

      expect(button1).toHaveAttribute('aria-pressed', 'true');
      expect(button2).toHaveAttribute('aria-pressed', 'true');
    });

    it('only one item can be pressed when false', async () => {
      const user = userEvent.setup();
      render(ToggleGroupUpstreamHost, {
        scenario: 'basic-two',
        defaultValue: ['one'],
      });

      const [button1, button2] = screen.getAllByRole('button');

      expect(button1).toHaveAttribute('aria-pressed', 'true');
      expect(button2).toHaveAttribute('aria-pressed', 'false');

      await user.pointer({ keys: '[MouseLeft]', target: button2 });

      expect(button1).toHaveAttribute('aria-pressed', 'false');
      expect(button2).toHaveAttribute('aria-pressed', 'true');
    });

    it('when Toggles omit value', async () => {
      const user = userEvent.setup();
      render(ToggleGroupUpstreamHost, { scenario: 'omit-value-multiple' });

      const [button1, button2] = screen.getAllByRole('button');

      expect(button2).toHaveAttribute('aria-pressed', 'false');
      expect(button1).toHaveAttribute('aria-pressed', 'false');

      await user.click(button1);
      expect(button1).toHaveAttribute('aria-pressed', 'true');
      expect(button2).toHaveAttribute('aria-pressed', 'false');

      await user.click(button2);
      expect(button1).toHaveAttribute('aria-pressed', 'true');
      expect(button2).toHaveAttribute('aria-pressed', 'true');

      await user.click(button1);
      expect(button1).toHaveAttribute('aria-pressed', 'false');
      expect(button2).toHaveAttribute('aria-pressed', 'true');
    });
  });

  describe('prop: onValueChange', () => {
    it('fires when an Item is clicked', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();

      render(ToggleGroupUpstreamHost, {
        scenario: 'basic-two',
        onValueChange,
      });

      const [button1, button2] = screen.getAllByRole('button');

      expect(onValueChange.mock.calls.length).toBe(0);

      await user.pointer({ keys: '[MouseLeft]', target: button1 });

      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.calls[0][0]).toEqual(['one']);

      await user.pointer({ keys: '[MouseLeft]', target: button2 });

      expect(onValueChange.mock.calls.length).toBe(2);
      expect(onValueChange.mock.calls[1][0]).toEqual(['two']);
    });

    it('does not change the value when the event is canceled', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn((_value, eventDetails) => {
        eventDetails.cancel();
      });

      render(ToggleGroupUpstreamHost, {
        scenario: 'basic-two',
        onValueChange,
      });

      const [button1] = screen.getAllByRole('button');

      await user.pointer({ keys: '[MouseLeft]', target: button1 });

      expect(onValueChange.mock.calls.length).toBe(1);
      expect(button1).toHaveAttribute('aria-pressed', 'false');
    });
  });
});
