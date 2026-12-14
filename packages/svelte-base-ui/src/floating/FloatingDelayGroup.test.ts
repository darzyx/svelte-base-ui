import { afterEach, beforeEach, describe, expect, it, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import FloatingDelayGroupHost from './__fixtures__/FloatingDelayGroupHost.svelte';

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

describe('FloatingDelayGroup', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  test('groups delays correctly', async () => {
    render(FloatingDelayGroupHost, { props: { delay: { open: 1000, close: 200 } } });

    await fireEvent.mouseEnter(screen.getByTestId('reference-one'));
    vi.advanceTimersByTime(1);
    await flushMicrotasks();

    expect(screen.queryByTestId('floating-one')).not.toBeInTheDocument();

    vi.advanceTimersByTime(999);
    await flushMicrotasks();

    expect(screen.getByTestId('floating-one')).toBeInTheDocument();

    await fireEvent.mouseEnter(screen.getByTestId('reference-two'));
    vi.advanceTimersByTime(1);
    await flushMicrotasks();

    expect(screen.queryByTestId('floating-one')).not.toBeInTheDocument();
    expect(screen.getByTestId('floating-two')).toBeInTheDocument();

    await fireEvent.mouseEnter(screen.getByTestId('reference-three'));
    vi.advanceTimersByTime(1);
    await flushMicrotasks();

    expect(screen.queryByTestId('floating-two')).not.toBeInTheDocument();
    expect(screen.getByTestId('floating-three')).toBeInTheDocument();

    await fireEvent.mouseLeave(screen.getByTestId('reference-three'));
    vi.advanceTimersByTime(1);
    await flushMicrotasks();

    expect(screen.getByTestId('floating-three')).toBeInTheDocument();

    vi.advanceTimersByTime(199);
    await flushMicrotasks();

    expect(screen.queryByTestId('floating-three')).not.toBeInTheDocument();
  });

  test('timeoutMs', async () => {
    render(FloatingDelayGroupHost, {
      props: { delay: { open: 1000, close: 100 }, timeoutMs: 500 },
    });

    await fireEvent.mouseEnter(screen.getByTestId('reference-one'));
    vi.advanceTimersByTime(1000);
    await flushMicrotasks();

    await fireEvent.mouseLeave(screen.getByTestId('reference-one'));
    expect(screen.getByTestId('floating-one')).toBeInTheDocument();

    vi.advanceTimersByTime(499);
    await flushMicrotasks();
    expect(screen.queryByTestId('floating-one')).not.toBeInTheDocument();

    await fireEvent.mouseEnter(screen.getByTestId('reference-two'));
    vi.advanceTimersByTime(1);
    await flushMicrotasks();
    expect(screen.getByTestId('floating-two')).toBeInTheDocument();

    await fireEvent.mouseEnter(screen.getByTestId('reference-three'));
    vi.advanceTimersByTime(1);
    await flushMicrotasks();
    expect(screen.queryByTestId('floating-two')).not.toBeInTheDocument();
    expect(screen.getByTestId('floating-three')).toBeInTheDocument();

    await fireEvent.mouseLeave(screen.getByTestId('reference-three'));
    vi.advanceTimersByTime(1);
    await flushMicrotasks();
    expect(screen.getByTestId('floating-three')).toBeInTheDocument();

    vi.advanceTimersByTime(99);
    await flushMicrotasks();
    expect(screen.queryByTestId('floating-three')).not.toBeInTheDocument();
  });

  it('resets the instant phase after timeoutMs elapses', async () => {
    render(FloatingDelayGroupHost, {
      props: { delay: { open: 1000, close: 0 }, timeoutMs: 50 },
    });

    await fireEvent.mouseEnter(screen.getByTestId('reference-one'));
    vi.advanceTimersByTime(1000);
    await flushMicrotasks();

    await fireEvent.mouseEnter(screen.getByTestId('reference-two'));
    vi.advanceTimersByTime(1);
    await flushMicrotasks();

    const secondReference = screen.getByTestId('reference-two');
    expect(secondReference).toHaveAttribute('data-instant-phase');

    await fireEvent.mouseLeave(secondReference);
    vi.advanceTimersByTime(50);
    await flushMicrotasks();

    expect(secondReference).not.toHaveAttribute('data-instant-phase');
  });

  it('keeps the active context when an inactive consumer unmounts', async () => {
    render(FloatingDelayGroupHost, {
      props: { delay: { open: 1000, close: 100 }, timeoutMs: 500, mode: 'remove-inactive' },
    });

    await fireEvent.mouseEnter(screen.getByTestId('reference-one'));
    vi.advanceTimersByTime(1000);
    await flushMicrotasks();

    expect(screen.getByTestId('floating-one')).toBeInTheDocument();

    await fireEvent.click(screen.getByRole('button', { name: 'Remove inactive' }));
    expect(screen.queryByTestId('reference-two')).not.toBeInTheDocument();

    await fireEvent.mouseEnter(screen.getByTestId('reference-three'));
    vi.advanceTimersByTime(1);
    await flushMicrotasks();

    expect(screen.queryByTestId('floating-one')).not.toBeInTheDocument();
    expect(screen.getByTestId('floating-three')).toBeInTheDocument();
  });

  it('keeps the timeout active when the last closed consumer unmounts', async () => {
    render(FloatingDelayGroupHost, {
      props: { delay: { open: 1000, close: 100 }, timeoutMs: 500, mode: 'remove-closed' },
    });

    await fireEvent.mouseEnter(screen.getByTestId('reference-one'));
    vi.advanceTimersByTime(1000);
    await flushMicrotasks();

    await fireEvent.mouseLeave(screen.getByTestId('reference-one'));
    vi.advanceTimersByTime(100);
    await flushMicrotasks();

    expect(screen.queryByTestId('floating-one')).not.toBeInTheDocument();

    await fireEvent.click(screen.getByRole('button', { name: 'Remove closed' }));
    expect(screen.queryByTestId('reference-one')).not.toBeInTheDocument();

    await fireEvent.mouseEnter(screen.getByTestId('reference-two'));
    vi.advanceTimersByTime(1);
    await flushMicrotasks();

    expect(screen.getByTestId('floating-two')).toBeInTheDocument();
  });
});
