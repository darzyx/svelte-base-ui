import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { Tooltip } from '../index.js';
import TooltipProviderUpstreamHost from './__fixtures__/TooltipProviderUpstreamHost.svelte';
import TooltipProviderV110Host from './__fixtures__/TooltipProviderV110Host.svelte';

const OPEN_DELAY = 600;

async function advanceClock(ms: number) {
  await vi.advanceTimersByTimeAsync(ms);
  await tick();
}

describe('<Tooltip.Provider />', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('prop: delay', () => {
    it('waits for the delay before showing the tooltip', async () => {
      render(TooltipProviderUpstreamHost, { mode: 'single', delay: 10_000 });

      const trigger = screen.getByRole('button');

      await fireEvent.mouseEnter(trigger);
      await fireEvent.mouseMove(trigger);
      await tick();

      expect(screen.queryByText('Content')).toBe(null);

      await advanceClock(1_000);

      expect(screen.queryByText('Content')).toBe(null);

      await advanceClock(9_000);

      expect(screen.queryByText('Content')).not.toBe(null);
    });

    it('respects delay=0', async () => {
      render(TooltipProviderUpstreamHost, { mode: 'single', delay: 0 });

      const trigger = screen.getByRole('button');

      await fireEvent.mouseEnter(trigger);
      await fireEvent.mouseMove(trigger);
      await tick();

      await advanceClock(0);

      expect(screen.queryByText('Content')).not.toBe(null);
    });

    it('respects trigger delay prop over provider delay prop', async () => {
      render(TooltipProviderUpstreamHost, { mode: 'single', delay: 10, triggerDelay: 100 });

      const trigger = screen.getByRole('button');

      await fireEvent.mouseEnter(trigger);
      await fireEvent.mouseMove(trigger);
      await tick();

      expect(screen.queryByText('Content')).toBe(null);

      await advanceClock(99);

      expect(screen.queryByText('Content')).toBe(null);

      await advanceClock(1);

      expect(screen.queryByText('Content')).not.toBe(null);
    });
  });

  describe('prop: closeDelay', () => {
    it('waits for the closeDelay before hiding the tooltip', async () => {
      render(TooltipProviderUpstreamHost, { mode: 'single', closeDelay: 400 });

      const trigger = screen.getByRole('button');

      await fireEvent.mouseEnter(trigger);
      await fireEvent.mouseMove(trigger);
      await tick();

      await advanceClock(OPEN_DELAY);

      expect(screen.queryByText('Content')).not.toBe(null);

      await fireEvent.mouseLeave(trigger);
      await tick();

      await advanceClock(300);

      expect(screen.queryByText('Content')).not.toBe(null);

      await advanceClock(300);

      expect(screen.queryByText('Content')).toBe(null);
    });

    it('uses the latest closeDelay after the prop updates', async () => {
      const { rerender } = render(TooltipProviderUpstreamHost, {
        mode: 'single',
        closeDelay: 400,
      });

      const trigger = screen.getByRole('button');

      await fireEvent.mouseEnter(trigger);
      await fireEvent.mouseMove(trigger);
      await tick();

      await advanceClock(OPEN_DELAY);

      expect(screen.queryByText('Content')).not.toBe(null);

      await rerender({ mode: 'single', closeDelay: 1000 });

      await fireEvent.mouseLeave(trigger);
      await tick();

      await advanceClock(999);

      expect(screen.queryByText('Content')).not.toBe(null);

      await advanceClock(1);

      expect(screen.queryByText('Content')).toBe(null);
    });
  });

  describe('prop: timeout', () => {
    it('opens an adjacent tooltip instantly while the group is active', async () => {
      render(TooltipProviderUpstreamHost, { mode: 'two', delay: 100, timeout: 400 });

      const first = screen.getByRole('button', { name: 'One' });
      const second = screen.getByRole('button', { name: 'Two' });

      await fireEvent.mouseEnter(first);
      await fireEvent.mouseMove(first);
      await tick();
      await advanceClock(100);

      expect(screen.queryByText('Content One')).not.toBe(null);

      await fireEvent.mouseLeave(first);
      await fireEvent.mouseEnter(second);
      await fireEvent.mouseMove(second);
      await tick();
      await advanceClock(0);

      expect(screen.queryByText('Content Two')).not.toBe(null);
      expect(screen.queryByText('Content One')).toBe(null);
    });

    it('respects a trigger delay over delay=0 outside the instant phase', async () => {
      render(TooltipProviderUpstreamHost, {
        mode: 'two',
        delay: 0,
        timeout: 400,
        triggerDelay: 100,
      });

      const first = screen.getByRole('button', { name: 'One' });
      const second = screen.getByRole('button', { name: 'Two' });

      await fireEvent.mouseEnter(first);
      await fireEvent.mouseMove(first);
      await tick();

      await advanceClock(99);
      expect(screen.queryByText('Content One')).toBe(null);

      await advanceClock(1);
      expect(screen.queryByText('Content One')).not.toBe(null);

      await fireEvent.mouseLeave(first);
      await fireEvent.mouseEnter(second);
      await fireEvent.mouseMove(second);
      await tick();
      await advanceClock(0);

      expect(screen.queryByText('Content Two')).not.toBe(null);
      expect(screen.queryByText('Content One')).toBe(null);

      await fireEvent.mouseLeave(second);
      await tick();
      await advanceClock(400);

      await fireEvent.mouseEnter(first);
      await fireEvent.mouseMove(first);
      await tick();

      await advanceClock(99);
      expect(screen.queryByText('Content One')).toBe(null);

      await advanceClock(1);
      expect(screen.queryByText('Content One')).not.toBe(null);
    });

    it('requires the full delay again once the timeout elapses', async () => {
      render(TooltipProviderUpstreamHost, { mode: 'two', delay: 100, timeout: 400 });

      const first = screen.getByRole('button', { name: 'One' });
      const second = screen.getByRole('button', { name: 'Two' });

      await fireEvent.mouseEnter(first);
      await fireEvent.mouseMove(first);
      await tick();
      await advanceClock(100);

      expect(screen.queryByText('Content One')).not.toBe(null);

      await fireEvent.mouseLeave(first);
      await tick();
      await advanceClock(400);

      await fireEvent.mouseEnter(second);
      await fireEvent.mouseMove(second);
      await tick();

      expect(screen.queryByText('Content Two')).toBe(null);

      await advanceClock(100);

      expect(screen.queryByText('Content Two')).not.toBe(null);
    });

    it('updates the running timeout when the timeout prop changes', async () => {
      const { rerender } = render(TooltipProviderV110Host, {
        scenario: 'dynamic-timeout',
        timeout: 400,
      });

      const first = screen.getByRole('button', { name: 'One' });
      const second = screen.getByRole('button', { name: 'Two' });

      await fireEvent.mouseEnter(first);
      await fireEvent.mouseMove(first);
      await tick();
      await advanceClock(100);
      expect(screen.queryByText('Content One')).not.toBe(null);

      await fireEvent.mouseLeave(first);
      await tick();
      await advanceClock(0);
      expect(screen.queryByText('Content One')).toBe(null);

      await advanceClock(200);
      await rerender({ scenario: 'dynamic-timeout', timeout: 1000 });
      await advanceClock(999);
      expect(screen.queryByText('Content Two')).toBe(null);

      await fireEvent.mouseEnter(second);
      await fireEvent.mouseMove(second);
      await tick();
      await advanceClock(0);
      expect(screen.queryByText('Content Two')).not.toBe(null);
    });

    it('keeps the group active when a closed tooltip unmounts', async () => {
      const { rerender } = render(TooltipProviderV110Host, {
        scenario: 'grouped-names',
        names: ['One', 'Two', 'Three'],
      });

      const one = screen.getByRole('button', { name: 'One' });
      await fireEvent.mouseEnter(one);
      await fireEvent.mouseMove(one);
      await tick();
      await advanceClock(100);
      expect(screen.queryByText('Content One')).not.toBe(null);

      await rerender({ scenario: 'grouped-names', names: ['One', 'Three'] });

      await fireEvent.mouseLeave(one);
      const three = screen.getByRole('button', { name: 'Three' });
      await fireEvent.mouseEnter(three);
      await fireEvent.mouseMove(three);
      await tick();
      await advanceClock(0);

      expect(screen.queryByText('Content Three')).not.toBe(null);
      expect(screen.queryByText('Content One')).toBe(null);
    });

    it('waits for the opening delay when the active trigger unmounts', async () => {
      const { rerender } = render(TooltipProviderV110Host, {
        scenario: 'unmount-active-trigger',
        showFirst: true,
      });

      const one = screen.getByRole('button', { name: 'One' });
      await fireEvent.mouseEnter(one);
      await fireEvent.mouseMove(one);
      await tick();
      await advanceClock(100);
      expect(one).toHaveAttribute('data-popup-open');

      await rerender({ scenario: 'unmount-active-trigger', showFirst: false });
      expect(screen.queryByRole('button', { name: 'One' })).toBe(null);

      const second = screen.getByRole('button', { name: 'Two' });
      await fireEvent.mouseEnter(second);
      await fireEvent.mouseMove(second);
      await tick();
      await advanceClock(99);
      expect(second).not.toHaveAttribute('data-popup-open');

      await advanceClock(1);
      expect(second).toHaveAttribute('data-popup-open');
    });

    it.each([
      { name: 'opens immediately', elapsed: 399, instant: true },
      { name: 'waits for the delay', elapsed: 400, instant: false },
    ])('$name $elapsed ms after the last closed tooltip unmounts', async ({ elapsed, instant }) => {
      const { rerender } = render(TooltipProviderV110Host, {
        scenario: 'grouped-names',
        names: ['One', 'Two'],
      });

      const one = screen.getByRole('button', { name: 'One' });
      await fireEvent.mouseEnter(one);
      await fireEvent.mouseMove(one);
      await tick();
      await advanceClock(100);
      expect(screen.getByText('Content One')).toBeInTheDocument();

      await fireEvent.mouseLeave(one);
      await tick();
      await advanceClock(0);
      expect(screen.queryByText('Content One')).toBe(null);

      await rerender({ scenario: 'grouped-names', names: ['Two'] });
      await advanceClock(elapsed);

      const two = screen.getByRole('button', { name: 'Two' });
      await fireEvent.mouseEnter(two);
      await fireEvent.mouseMove(two);
      await tick();
      await advanceClock(0);
      expect(screen.queryByText('Content Two') !== null).toBe(instant);

      await advanceClock(100);
      expect(screen.getByText('Content Two')).toBeInTheDocument();
    });

    it('marks a tooltip opened from an adjacent one as instant until the group resets', async () => {
      render(TooltipProviderV110Host, {
        scenario: 'grouped-names',
        names: ['One', 'Two'],
      });

      const one = screen.getByRole('button', { name: 'One' });
      const two = screen.getByRole('button', { name: 'Two' });

      await fireEvent.mouseEnter(one);
      await fireEvent.mouseMove(one);
      await tick();
      await advanceClock(100);
      expect(screen.getByTestId('popup-One')).not.toHaveAttribute('data-instant');

      await fireEvent.mouseLeave(one);
      await fireEvent.mouseEnter(two);
      await fireEvent.mouseMove(two);
      await tick();
      await advanceClock(0);
      expect(screen.getByTestId('popup-Two')).toHaveAttribute('data-instant', 'delay');

      await fireEvent.mouseLeave(two);
      await tick();
      await advanceClock(400);

      await fireEvent.mouseEnter(two);
      await fireEvent.mouseMove(two);
      await tick();
      await advanceClock(100);
      expect(screen.getByTestId('popup-Two')).not.toHaveAttribute('data-instant');
    });
  });

  describe('shared tooltip across groups (#6509)', () => {
    it.each([
      { name: 'moves from a standalone trigger', reopen: false },
      { name: 'reopens during the previous group timeout', reopen: true },
    ])('keeps the new group independent when a shared tooltip $name', async ({ reopen }) => {
      vi.useRealTimers();
      const user = userEvent.setup();
      const handle = Tooltip.createHandle();

      render(TooltipProviderV110Host, {
        scenario: 'shared-group',
        reopen,
        handle,
      });

      const first = screen.getByRole('button', { name: 'First' });
      const second = screen.getByRole('button', { name: 'Second' });
      const other = screen.getByRole('button', { name: 'Other' });

      first.focus();
      await tick();
      expect(first).toHaveAttribute('data-popup-open');

      if (reopen) {
        handle.close();
        await tick();
      }
      expect(handle.isOpen).toBe(!reopen);

      second.focus();
      await tick();
      expect(first).not.toHaveAttribute('data-popup-open');
      expect(second).toHaveAttribute('data-popup-open');

      await user.hover(other);
      await tick();
      expect(other).toHaveAttribute('data-popup-open');
      expect(second).toHaveAttribute('data-popup-open');
    });
  });
});
