import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import TooltipProviderUpstreamHost from './__fixtures__/TooltipProviderUpstreamHost.svelte';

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
  });
});
