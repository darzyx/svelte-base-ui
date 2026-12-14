import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { REASONS } from '../../internals/reasons.js';
import CreateClickHost from '../__fixtures__/CreateClickHost.svelte';

function createMouseEvent(type: string, options: MouseEventInit = {}) {
  return new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    button: 0,
    ...options,
  });
}

function createPointerEvent(type: string, pointerType: PointerEvent['pointerType']) {
  const event = createMouseEvent(type) as PointerEvent;
  Object.defineProperty(event, 'pointerType', { value: pointerType });
  return event;
}

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

async function click(element: Element) {
  await fireEvent(element, createMouseEvent('click'));
}

async function pressMouse(element: Element) {
  await fireEvent(element, createPointerEvent('pointerdown', 'mouse'));
  await fireEvent(element, createMouseEvent('mousedown'));
  await fireEvent(element, createMouseEvent('click'));
}

async function hover(element: Element) {
  await fireEvent(element, createMouseEvent('mouseover', { relatedTarget: document.body }));
  await fireEvent(element, createMouseEvent('mouseenter', { relatedTarget: document.body }));
}

describe('useClick', () => {
  beforeEach(() => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(
      (callback: FrameRequestCallback): number => {
        callback(0);
        return 0;
      },
    );
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  test('opens and closes on repeated clicks', async () => {
    render(CreateClickHost);
    const button = screen.getByRole('button');

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    await click(button);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    await click(button);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  test('keeps open on repeated clicks when toggle is false', async () => {
    render(CreateClickHost, { props: { toggle: false } });
    const button = screen.getByRole('button');

    await click(button);
    await click(button);

    expect(screen.getByRole('tooltip')).toBeInTheDocument();
  });

  test('opens from the mousedown event path', async () => {
    render(CreateClickHost, { props: { event: 'mousedown' } });
    const button = screen.getByRole('button');

    await pressMouse(button);
    await flushMicrotasks();
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
  });

  test('closes from the mousedown event path', async () => {
    render(CreateClickHost, { props: { event: 'mousedown', initialOpen: true } });
    const button = screen.getByRole('button');

    await pressMouse(button);
    await flushMicrotasks();
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  test('ignores the click event after mousedown when event is mousedown-only', async () => {
    render(CreateClickHost, { props: { event: 'mousedown-only' } });
    const button = screen.getByRole('button');

    await pressMouse(button);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    await click(button);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
  });

  test('ignores mouse input when ignoreMouse is true', async () => {
    render(CreateClickHost, { props: { ignoreMouse: true } });
    const button = screen.getByRole('button');

    await fireEvent(button, createPointerEvent('pointerdown', 'mouse'));
    await fireEvent.click(button);

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  test('delays touch opening when touchOpenDelay is set', async () => {
    vi.useFakeTimers();

    render(CreateClickHost, { props: { touchOpenDelay: 100 } });
    const button = screen.getByRole('button');

    await fireEvent(button, createPointerEvent('pointerdown', 'touch'));
    await fireEvent.click(button);

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    vi.advanceTimersByTime(100);
    await flushMicrotasks();

    expect(screen.getByRole('tooltip')).toBeInTheDocument();
  });

  test('delays touch opening from the deferred mousedown event path', async () => {
    vi.useFakeTimers();

    const frameCallbacks: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frameCallbacks.push(callback);
      return frameCallbacks.length;
    });

    render(CreateClickHost, { props: { event: 'mousedown', touchOpenDelay: 100 } });
    const button = screen.getByRole('button');

    await fireEvent(button, createPointerEvent('pointerdown', 'touch'));
    await fireEvent(button, createMouseEvent('mousedown'));
    await fireEvent(button, createMouseEvent('click'));

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    frameCallbacks.forEach((callback) => callback(0));
    await flushMicrotasks();

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    vi.advanceTimersByTime(100);
    await flushMicrotasks();

    expect(screen.getByRole('tooltip')).toBeInTheDocument();
  });

  test('does not delay touch closing', async () => {
    vi.useFakeTimers();

    render(CreateClickHost, { props: { initialOpen: true, touchOpenDelay: 100 } });
    const button = screen.getByRole('button');

    await fireEvent(button, createPointerEvent('pointerdown', 'touch'));
    await fireEvent.click(button);

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  test('uses the configured reason', async () => {
    const onOpenChange = vi.fn();

    render(CreateClickHost, {
      props: { onOpenChange, reason: REASONS.inputPress, typeable: true },
    });

    await click(screen.getByRole('textbox'));

    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: REASONS.inputPress }),
    );
  });

  test('stickIfOpen true keeps a hover-opened popup open on first click', async () => {
    render(CreateClickHost, { props: { withHover: true, stickIfOpen: true } });
    const button = screen.getByRole('button');

    await hover(button);
    await click(button);

    expect(screen.getByRole('tooltip')).toBeInTheDocument();
  });

  test('stickIfOpen false closes a hover-opened popup on first click', async () => {
    render(CreateClickHost, { props: { withHover: true, stickIfOpen: false } });
    const button = screen.getByRole('button');

    await hover(button);
    await click(button);

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});
