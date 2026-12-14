import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import CreateHoverHost from '../__fixtures__/CreateHoverHost.svelte';

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

describe('createHoverFloatingInteraction', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('closes after the close delay when the pointer leaves the floating element', async () => {
    render(CreateHoverHost, {
      props: { mode: 'floating-interaction', closeDelay: 100 },
    });

    const button = screen.getByRole('button');
    await fireEvent.mouseEnter(button);
    await flushMicrotasks();

    const tooltip = screen.getByRole('tooltip');
    await fireEvent(button, new MouseEvent('mouseleave', { relatedTarget: tooltip }));
    await fireEvent.mouseEnter(tooltip);
    await fireEvent.mouseLeave(tooltip);

    flushSync(() => {
      vi.advanceTimersByTime(99);
    });
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    flushSync(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('keeps the popup open when the floating element is entered before closeDelay elapses', async () => {
    render(CreateHoverHost, {
      props: { mode: 'floating-interaction', closeDelay: 500 },
    });

    const button = screen.getByRole('button');
    await fireEvent.mouseEnter(button);
    await flushMicrotasks();

    const tooltip = screen.getByRole('tooltip');
    await fireEvent(button, new MouseEvent('mouseleave', { relatedTarget: tooltip }));

    flushSync(() => {
      vi.advanceTimersByTime(499);
    });

    await fireEvent.mouseEnter(tooltip);

    flushSync(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    await fireEvent.mouseLeave(tooltip);

    flushSync(() => {
      vi.advanceTimersByTime(499);
    });
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    flushSync(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});
