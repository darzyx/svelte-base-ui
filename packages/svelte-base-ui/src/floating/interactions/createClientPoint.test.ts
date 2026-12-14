import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { PopupTriggerMap } from '../../utils/popups/popupTriggerMap.js';
import { FloatingRootStore } from '../FloatingRootStore.svelte.js';
import CreateClientPointHost from '../__fixtures__/CreateClientPointHost.svelte';
import ClientPointStoreHost from '../__fixtures__/ClientPointStoreHost.svelte';

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

function expectLocation({ x, y }: { x: number; y: number }) {
  expect(Number(screen.getByTestId('x')?.textContent)).toBe(x);
  expect(Number(screen.getByTestId('y')?.textContent)).toBe(y);
  expect(Number(screen.getByTestId('width')?.textContent)).toBe(0);
  expect(Number(screen.getByTestId('height')?.textContent)).toBe(0);
}

function expectRect({ x, y, width, height }: DOMRectInit) {
  expect(Number(screen.getByTestId('x')?.textContent)).toBe(x);
  expect(Number(screen.getByTestId('y')?.textContent)).toBe(y);
  expect(Number(screen.getByTestId('width')?.textContent)).toBe(width);
  expect(Number(screen.getByTestId('height')?.textContent)).toBe(height);
}

function createRootStore(referenceElement: HTMLElement) {
  const store = new FloatingRootStore({
    open: () => false,
    triggerElements: new PopupTriggerMap(),
    onOpenChange: vi.fn(),
  });
  store.setReferenceElement(referenceElement);
  store.setFloatingElement(document.createElement('div'));
  return store;
}

describe('useClientPoint', () => {
  afterEach(() => {
    cleanup();
  });

  test('updates position from trigger props', async () => {
    render(CreateClientPointHost, { props: { useTriggerProps: true } });
    await flushMicrotasks();

    await fireEvent(
      screen.getByTestId('reference'),
      new MouseEvent('mousemove', { bubbles: true, clientX: 400, clientY: 200 }),
    );
    await flushMicrotasks();

    expectLocation({ x: 400, y: 200 });
  });

  test('uses trigger element when dom reference is missing', async () => {
    render(CreateClientPointHost, { props: { axis: 'x' } });

    const reference = screen.getByTestId('reference');
    reference.getBoundingClientRect = () => ({
      x: 10,
      y: 50,
      width: 0,
      height: 0,
      top: 50,
      left: 10,
      right: 10,
      bottom: 50,
      toJSON: () => {},
    });

    await flushMicrotasks();

    await fireEvent.mouseMove(reference, { clientX: 200, clientY: 300 });
    await flushMicrotasks();

    expectLocation({ x: 200, y: 50 });
  });

  test('renders at mouse event coords', async () => {
    render(CreateClientPointHost);
    await flushMicrotasks();

    await fireEvent(
      screen.getByTestId('reference'),
      new MouseEvent('mousemove', { bubbles: true, clientX: 500, clientY: 500 }),
    );
    await flushMicrotasks();
    expectLocation({ x: 500, y: 500 });

    await fireEvent(
      screen.getByTestId('reference'),
      new MouseEvent('mousemove', { bubbles: true, clientX: 1000, clientY: 1000 }),
    );
    await flushMicrotasks();
    expectLocation({ x: 1000, y: 1000 });

    // Window listener isn't registered unless the floating element is open.
    await fireEvent(
      window,
      new MouseEvent('mousemove', { bubbles: true, clientX: 700, clientY: 700 }),
    );
    await flushMicrotasks();
    expectLocation({ x: 1000, y: 1000 });

    await fireEvent.click(screen.getByRole('button'));
    await flushMicrotasks();

    await fireEvent(
      screen.getByTestId('reference'),
      new MouseEvent('mousemove', { bubbles: true, clientX: 700, clientY: 700 }),
    );
    await flushMicrotasks();
    expectLocation({ x: 700, y: 700 });

    await fireEvent(
      document.body,
      new MouseEvent('mousemove', { bubbles: true, clientX: 0, clientY: 0 }),
    );
    await flushMicrotasks();
    expectLocation({ x: 0, y: 0 });
  });

  test('cleans up window listener when closing or disabling', async () => {
    const { rerender } = render(CreateClientPointHost);

    await fireEvent.click(screen.getByRole('button'));
    await fireEvent(
      screen.getByTestId('reference'),
      new MouseEvent('mousemove', { bubbles: true, clientX: 500, clientY: 500 }),
    );
    await flushMicrotasks();

    await fireEvent.click(screen.getByRole('button'));
    await fireEvent(
      document.body,
      new MouseEvent('mousemove', { bubbles: true, clientX: 0, clientY: 0 }),
    );
    await flushMicrotasks();
    expectLocation({ x: 500, y: 500 });

    await fireEvent.click(screen.getByRole('button'));
    await fireEvent(
      document.body,
      new MouseEvent('mousemove', { bubbles: true, clientX: 500, clientY: 500 }),
    );
    await flushMicrotasks();
    expectLocation({ x: 500, y: 500 });

    await rerender({ enabled: false });
    await fireEvent(
      document.body,
      new MouseEvent('mousemove', { bubbles: true, clientX: 0, clientY: 0 }),
    );
    await flushMicrotasks();
    expectRect({ x: 0, y: 0, width: 0, height: 0 });
  });

  test('clears virtual references on unmount without retaining a stale DOM reference', async () => {
    const reference = document.createElement('button');
    const store = createRootStore(reference);
    const virtualReference = {
      getBoundingClientRect: () => reference.getBoundingClientRect(),
    };

    store.setPositionReference(virtualReference);

    const { rerender, unmount } = render(ClientPointStoreHost, { props: { store } });

    await rerender({ store, enabled: false });
    await flushMicrotasks();

    expect(store.positionReference).toBe(reference);

    store.setPositionReference(virtualReference);
    unmount();

    expect(store.positionReference).toBe(null);
  });

  test('axis x', async () => {
    render(CreateClientPointHost, { props: { axis: 'x' } });

    await fireEvent.click(screen.getByRole('button'));
    await fireEvent(
      screen.getByTestId('reference'),
      new MouseEvent('mousemove', { bubbles: true, clientX: 500, clientY: 500 }),
    );
    await flushMicrotasks();

    expectLocation({ x: 500, y: 0 });
  });

  test('axis y', async () => {
    render(CreateClientPointHost, { props: { axis: 'y' } });

    await fireEvent.click(screen.getByRole('button'));
    await fireEvent(
      screen.getByTestId('reference'),
      new MouseEvent('mousemove', { bubbles: true, clientX: 500, clientY: 500 }),
    );
    await flushMicrotasks();

    expectLocation({ x: 0, y: 500 });
  });

  test.for([
    {
      axis: 'x',
      atCursor: { x: 500, y: 20, width: 0, height: 40 },
      afterReferenceMoves: { x: 550, y: 70, width: 0, height: 40 },
    },
    {
      axis: 'y',
      atCursor: { x: 10, y: 500, width: 30, height: 0 },
      afterReferenceMoves: { x: 60, y: 550, width: 30, height: 0 },
    },
  ] as const)(
    'keeps the reference size on the untracked axis when tracking $axis',
    async ({ axis, atCursor, afterReferenceMoves }) => {
      render(CreateClientPointHost, { props: { axis } });

      const reference = screen.getByTestId('reference');
      let referenceRect = { x: 10, y: 20, width: 30, height: 40 };

      reference.getBoundingClientRect = () => {
        const { x, y, width, height } = referenceRect;
        return {
          x,
          y,
          width,
          height,
          top: y,
          right: x + width,
          bottom: y + height,
          left: x,
          toJSON: () => {},
        };
      };

      await fireEvent(
        reference,
        new MouseEvent('mousemove', { bubbles: true, clientX: 500, clientY: 500 }),
      );
      await flushMicrotasks();
      expectRect(atCursor);

      referenceRect = { x: 60, y: 70, width: 30, height: 40 };

      await fireEvent.click(screen.getByRole('button'));
      await flushMicrotasks();
      expectRect(afterReferenceMoves);
    },
  );

  test('removes window listener when cursor lands on floating element', async () => {
    render(CreateClientPointHost);

    await fireEvent.click(screen.getByRole('button'));
    await fireEvent(
      screen.getByTestId('reference'),
      new MouseEvent('mousemove', { bubbles: true, clientX: 500, clientY: 500 }),
    );
    await fireEvent(
      screen.getByTestId('floating'),
      new MouseEvent('mousemove', { bubbles: true, clientX: 500, clientY: 500 }),
    );
    await flushMicrotasks();

    await fireEvent(
      document.body,
      new MouseEvent('mousemove', { bubbles: true, clientX: 0, clientY: 0 }),
    );
    await flushMicrotasks();

    expectLocation({ x: 500, y: 500 });
  });

  test('reattaches window listener after cursor returns from floating element to reference', async () => {
    render(CreateClientPointHost);

    await fireEvent.click(screen.getByRole('button'));
    await fireEvent(
      screen.getByTestId('reference'),
      new MouseEvent('mousemove', { bubbles: true, clientX: 500, clientY: 500 }),
    );
    await fireEvent(
      screen.getByTestId('floating'),
      new MouseEvent('mousemove', { bubbles: true, clientX: 500, clientY: 500 }),
    );
    await flushMicrotasks();

    await fireEvent(
      document.body,
      new MouseEvent('mousemove', { bubbles: true, clientX: 0, clientY: 0 }),
    );
    expectLocation({ x: 500, y: 500 });

    await fireEvent(
      screen.getByTestId('reference'),
      new MouseEvent('mousemove', { bubbles: true, clientX: 600, clientY: 700 }),
    );
    await flushMicrotasks();

    await fireEvent(
      screen.getByTestId('reference'),
      new MouseEvent('mousemove', { bubbles: true, clientX: 600, clientY: 700 }),
    );
    expectLocation({ x: 600, y: 700 });

    await fireEvent(
      document.body,
      new MouseEvent('mousemove', { bubbles: true, clientX: 100, clientY: 200 }),
    );
    await flushMicrotasks();
    expectLocation({ x: 100, y: 200 });
  });

  test('restores the DOM reference when opened by a non-mouse event', async () => {
    render(CreateClientPointHost, { props: { openWithFocusEvent: true } });

    const reference = screen.getByTestId('reference');
    reference.getBoundingClientRect = () => ({
      x: 10,
      y: 20,
      width: 30,
      height: 40,
      top: 20,
      right: 40,
      bottom: 60,
      left: 10,
      toJSON: () => {},
    });

    await fireEvent(
      reference,
      new MouseEvent('mousemove', { bubbles: true, clientX: 500, clientY: 500 }),
    );
    await flushMicrotasks();
    expectLocation({ x: 500, y: 500 });

    await fireEvent.click(screen.getByRole('button'));
    await flushMicrotasks();
    expectRect({ x: 10, y: 20, width: 30, height: 40 });

    await fireEvent(
      document.body,
      new MouseEvent('mousemove', { bubbles: true, clientX: 100, clientY: 200 }),
    );
    await fireEvent(
      reference,
      new MouseEvent('mousemove', { bubbles: true, clientX: 300, clientY: 400 }),
    );
    await flushMicrotasks();
    expectRect({ x: 10, y: 20, width: 30, height: 40 });
  });
});
