import { afterEach, expect, vi, describe, it } from 'vitest';
import { cleanup, render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { platform } from '../../utils/platform/index.js';
import NumberFieldTestHost from '../__fixtures__/NumberFieldTestHost.svelte';

const isWebKit = platform.engine.webkit;

let currentPos = { clientX: 0, clientY: 0 };

function createPointerDownEvent(elm: HTMLElement) {
  const box = elm.getBoundingClientRect();
  const centerX = box.left + box.width / 2;
  const centerY = box.top + box.height / 2;
  currentPos = { clientX: centerX, clientY: centerY };
  return new PointerEvent('pointerdown', {
    bubbles: true,
    ...currentPos,
  });
}

function createPointerMoveEvent({ movementX = 0, movementY = 0 }) {
  currentPos = {
    clientX: currentPos.clientX + movementX,
    clientY: currentPos.clientY + movementY,
  };
  return new PointerEvent('pointermove', {
    bubbles: true,
    ...currentPos,
    movementX,
    movementY,
  });
}

function pasteTextBrowser(target: HTMLElement, value: string): void {
  const pasteEvent = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(pasteEvent, 'clipboardData', {
    value: {
      getData: (type: string) => (type === 'text/plain' ? value : ''),
    },
  });
  target.dispatchEvent(pasteEvent);
}

describe.skipIf(isWebKit)('<NumberField.ScrubArea /> (browser)', () => {
  afterEach(async () => {
    cleanup();
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock?.();
      } catch {
        // Ignore errors.
      }
      await expect.poll(() => document.pointerLockElement).toBe(null);
    }
  });

  it('should increment or decrement the value when scrubbing with the pointer', async () => {
    const screen = await render(NumberFieldTestHost, {
      rootProps: { defaultValue: 0 },
      withScrubArea: true,
      withScrubAreaCursor: true,
      scrubAreaProps: { 'data-testid': 'scrub-area' },
    });

    const scrubArea = screen.getByTestId('scrub-area').element() as HTMLElement;
    const input = screen.getByRole('textbox').element() as HTMLInputElement;

    scrubArea.dispatchEvent(createPointerDownEvent(scrubArea));
    scrubArea.dispatchEvent(createPointerMoveEvent({ movementX: -10 }));
    await Promise.resolve();

    expect(input.value).toBe('-10');

    scrubArea.dispatchEvent(createPointerMoveEvent({ movementX: 5 }));
    await Promise.resolve();

    expect(input.value).toBe('-5');

    scrubArea.dispatchEvent(createPointerMoveEvent({ movementX: -2 }));
    await Promise.resolve();

    expect(input.value).toBe('-7');
  });

  it.each([
    { name: 'through zero', start: 0.3, step: 0.1, movementX: -3, expected: 0 },
    {
      name: 'at high precision',
      start: 0.8,
      step: 1e-16,
      movementX: 5,
      expected: 0.8000000000000005,
    },
  ])(
    'applies the full pointer movement when scrubbing $name',
    async ({ start, step, movementX, expected }) => {
      const onValueChange = vi.fn();

      const screen = await render(NumberFieldTestHost, {
        rootProps: { defaultValue: start, step, onValueChange },
        withScrubArea: true,
        withScrubAreaCursor: true,
        scrubAreaProps: { 'data-testid': 'scrub-area' },
      });

      const scrubArea = screen.getByTestId('scrub-area').element() as HTMLElement;

      scrubArea.dispatchEvent(createPointerDownEvent(scrubArea));
      scrubArea.dispatchEvent(createPointerMoveEvent({ movementX }));
      await Promise.resolve();

      expect(onValueChange.mock.lastCall?.[0]).toBe(expected);
    },
  );

  it('tracks visual viewport scale and removes scrub listeners after pointer lock exits', async () => {
    const visualViewport = window.visualViewport;
    if (!visualViewport) {
      throw new Error('Expected visualViewport in a browser test.');
    }

    let scale = 2;
    const scaleGetter = vi.spyOn(visualViewport, 'scale', 'get').mockImplementation(() => scale);
    const addEventListener = vi.spyOn(window, 'addEventListener');
    const removeEventListener = vi.spyOn(window, 'removeEventListener');
    const pointerLock = vi
      .spyOn(document.body, 'requestPointerLock')
      .mockImplementation(() => Promise.resolve());

    try {
      const screen = await render(NumberFieldTestHost, {
        rootProps: { defaultValue: 0, 'data-testid': 'root' },
        withScrubArea: true,
        withScrubAreaCursor: true,
        scrubAreaProps: { 'data-testid': 'scrub-area' },
        scrubAreaCursorProps: { 'data-testid': 'cursor' },
      });

      const scrubArea = screen.getByTestId('scrub-area').element() as HTMLElement;
      const root = screen.getByTestId('root').element() as HTMLElement;

      scrubArea.dispatchEvent(createPointerDownEvent(scrubArea));

      const cursor = document.querySelector('[data-testid="cursor"]') as HTMLElement;
      expect(cursor).not.toBe(null);
      expect(cursor.style.transform).toContain('scale(0.5)');

      scale = 4;
      window.dispatchEvent(createPointerMoveEvent({ movementX: 4 }));
      expect(cursor.style.transform).toContain('scale(0.25)');

      const pointerUpListener = addEventListener.mock.calls.find(
        ([type]: [string, ...unknown[]]) => type === 'pointerup',
      );
      const pointerMoveListener = addEventListener.mock.calls.find(
        ([type]: [string, ...unknown[]]) => type === 'pointermove',
      );
      expect(pointerUpListener).toBeDefined();
      expect(pointerMoveListener).toBeDefined();

      window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));

      await expect.poll(() => root.hasAttribute('data-scrubbing')).toBe(false);
      expect(document.querySelector('[data-testid="cursor"]')).toBe(null);
      expect(removeEventListener).toHaveBeenCalledWith('pointerup', pointerUpListener?.[1], true);
      expect(removeEventListener).toHaveBeenCalledWith(
        'pointermove',
        pointerMoveListener?.[1],
        true,
      );
    } finally {
      scaleGetter.mockRestore();
      addEventListener.mockRestore();
      removeEventListener.mockRestore();
      pointerLock.mockRestore();
    }
  });

  it('clears the root scrubbing state when the scrub area unmounts mid-scrub', async () => {
    const screen = await render(NumberFieldTestHost, {
      rootProps: { defaultValue: 0, 'data-testid': 'root' },
      withScrubArea: true,
      scrubAreaMounted: true,
      withScrubAreaCursor: true,
      scrubAreaProps: { 'data-testid': 'scrub-area' },
    });

    const scrubArea = screen.getByTestId('scrub-area').element() as HTMLElement;
    const root = screen.getByTestId('root').element() as HTMLElement;

    scrubArea.dispatchEvent(createPointerDownEvent(scrubArea));
    scrubArea.dispatchEvent(createPointerMoveEvent({ movementX: -10 }));
    await Promise.resolve();

    expect(root.hasAttribute('data-scrubbing')).toBe(true);

    await screen.rerender({
      rootProps: { defaultValue: 0, 'data-testid': 'root' },
      withScrubArea: true,
      scrubAreaMounted: false,
      withScrubAreaCursor: true,
      scrubAreaProps: { 'data-testid': 'scrub-area' },
    });

    expect(root.hasAttribute('data-scrubbing')).toBe(false);
  });

  it('syncs the visible input value when scrubbing after pasting', async () => {
    const onValueChange = vi.fn();

    const screen = await render(NumberFieldTestHost, {
      rootProps: { defaultValue: 10, onValueChange },
      withScrubArea: true,
      withScrubAreaCursor: true,
      scrubAreaProps: { 'data-testid': 'scrub-area' },
    });

    const scrubArea = screen.getByTestId('scrub-area').element() as HTMLElement;
    const input = screen.getByRole('textbox').element() as HTMLInputElement;

    input.focus();
    input.select();
    pasteTextBrowser(input, '20');
    await Promise.resolve();

    expect(input.value).toBe('20');
    expect(onValueChange.mock.lastCall?.[0]).toBe(20);

    scrubArea.dispatchEvent(createPointerDownEvent(scrubArea));
    scrubArea.dispatchEvent(createPointerMoveEvent({ movementX: 2 }));
    await Promise.resolve();

    expect(onValueChange.mock.lastCall?.[0]).toBe(22);
    expect(input.value).toBe('22');
  });

  it('calls onValueChange while scrubbing and onValueCommitted on pointerup', async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();

    const screen = await render(NumberFieldTestHost, {
      rootProps: { defaultValue: 0, onValueChange, onValueCommitted },
      withScrubArea: true,
      withScrubAreaCursor: true,
      scrubAreaProps: { 'data-testid': 'scrub-area' },
    });

    const scrubArea = screen.getByTestId('scrub-area').element() as HTMLElement;

    scrubArea.dispatchEvent(createPointerDownEvent(scrubArea));
    scrubArea.dispatchEvent(createPointerMoveEvent({ movementX: 3 }));
    await Promise.resolve();

    expect(onValueChange.mock.calls.length).toBeGreaterThan(0);

    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));

    await expect.poll(() => onValueCommitted.mock.calls.length).toBe(1);

    const lastChange = onValueChange.mock.lastCall?.[0];
    const committed = onValueCommitted.mock.calls[0]?.[0];
    expect(committed).toBe(lastChange);
  });

  it.skipIf(platform.engine.gecko)(
    'ignores pointer movement once the scrub has ended',
    async () => {
      const screen = await render(NumberFieldTestHost, {
        rootProps: { defaultValue: 0 },
        withScrubArea: true,
        withScrubAreaCursor: true,
        scrubAreaProps: { 'data-testid': 'scrub-area' },
      });

      const scrubArea = screen.getByTestId('scrub-area').element() as HTMLElement;
      const input = screen.getByRole('textbox').element() as HTMLInputElement;

      scrubArea.dispatchEvent(createPointerDownEvent(scrubArea));
      scrubArea.dispatchEvent(createPointerMoveEvent({ movementX: 10 }));
      await Promise.resolve();

      expect(input.value).toBe('10');

      window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
      window.dispatchEvent(createPointerMoveEvent({ movementX: 10 }));
      await Promise.resolve();

      expect(input.value).toBe('10');
    },
  );

  describe('prop: pixelSensitivity', () => {
    it('does not change the value for a zero-distance move when sensitivity is 0', async () => {
      const onValueChange = vi.fn();

      const screen = await render(NumberFieldTestHost, {
        rootProps: { defaultValue: 3.5, step: 1, snapOnStep: true, onValueChange },
        withScrubArea: true,
        withScrubAreaCursor: true,
        scrubAreaProps: { 'data-testid': 'scrub-area', pixelSensitivity: 0 },
      });

      const scrubArea = screen.getByTestId('scrub-area').element() as HTMLElement;
      const input = screen.getByRole('textbox').element() as HTMLInputElement;

      scrubArea.dispatchEvent(createPointerDownEvent(scrubArea));
      scrubArea.dispatchEvent(createPointerMoveEvent({ movementX: 0 }));
      await Promise.resolve();

      expect(input.value).toBe(new Intl.NumberFormat().format(3.5));
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('should only increment if the pointer movement was greater than or equal to the value', async () => {
      const screen = await render(NumberFieldTestHost, {
        rootProps: { defaultValue: 0 },
        withScrubArea: true,
        withScrubAreaCursor: true,
        scrubAreaProps: { 'data-testid': 'scrub-area', pixelSensitivity: 5 },
      });

      const scrubArea = screen.getByTestId('scrub-area').element() as HTMLElement;
      const input = screen.getByRole('textbox').element() as HTMLInputElement;

      scrubArea.dispatchEvent(createPointerDownEvent(scrubArea));
      scrubArea.dispatchEvent(createPointerMoveEvent({ movementX: -2 }));
      await Promise.resolve();
      expect(input.value).toBe('0');

      scrubArea.dispatchEvent(createPointerMoveEvent({ movementX: 2 }));
      await Promise.resolve();
      expect(input.value).toBe('0');

      scrubArea.dispatchEvent(createPointerMoveEvent({ movementX: 1 }));
      scrubArea.dispatchEvent(createPointerMoveEvent({ movementX: 1 }));
      scrubArea.dispatchEvent(createPointerMoveEvent({ movementX: 1 }));
      scrubArea.dispatchEvent(createPointerMoveEvent({ movementX: 1 }));
      await Promise.resolve();
      expect(input.value).toBe('0');

      scrubArea.dispatchEvent(createPointerMoveEvent({ movementX: 1 }));
      await Promise.resolve();
      expect(input.value).toBe('1');

      scrubArea.dispatchEvent(createPointerMoveEvent({ movementX: 5 }));
      await Promise.resolve();
      expect(input.value).toBe('6');

      scrubArea.dispatchEvent(createPointerMoveEvent({ movementX: -4 }));
      await Promise.resolve();
      expect(input.value).toBe('6');

      scrubArea.dispatchEvent(createPointerMoveEvent({ movementX: -1 }));
      await Promise.resolve();
      expect(input.value).toBe('5');

      scrubArea.dispatchEvent(createPointerMoveEvent({ movementX: 5 }));
      await Promise.resolve();
      expect(input.value).toBe('10');
    });
  });

  describe('prop: teleportDistance', () => {
    it('wraps the virtual cursor around the allowed bounds', async () => {
      const pointerLock = vi
        .spyOn(document.body, 'requestPointerLock')
        .mockImplementation(() => Promise.resolve());

      try {
        const screen = await render(NumberFieldTestHost, {
          rootProps: { defaultValue: 0 },
          withScrubArea: true,
          withScrubAreaCursor: true,
          scrubAreaProps: {
            'data-testid': 'scrub-area',
            teleportDistance: 100,
            style: {
              position: 'fixed',
              left: '100px',
              top: '100px',
              width: '20px',
              height: '20px',
            },
          },
          scrubAreaCursorProps: { 'data-testid': 'cursor' },
        });

        const scrubArea = screen.getByTestId('scrub-area').element() as HTMLElement;

        scrubArea.dispatchEvent(createPointerDownEvent(scrubArea));

        const cursor = document.querySelector('[data-testid="cursor"]') as HTMLElement;
        expect(cursor).not.toBe(null);
        expect(cursor.offsetWidth).toBe(0);

        scrubArea.dispatchEvent(createPointerMoveEvent({ movementX: 5000 }));
        expect(cursor.style.transform).toContain('translate3d(50px,');

        scrubArea.dispatchEvent(createPointerMoveEvent({ movementX: -5000 }));
        expect(cursor.style.transform).toContain('translate3d(170px,');
      } finally {
        pointerLock.mockRestore();
      }
    });
  });

  describe('prop: direction', () => {
    it('scrubs on vertical movement when direction is vertical', async () => {
      const screen = await render(NumberFieldTestHost, {
        rootProps: { defaultValue: 0 },
        withScrubArea: true,
        withScrubAreaCursor: true,
        scrubAreaProps: { 'data-testid': 'scrub-area', direction: 'vertical' },
      });

      const scrubArea = screen.getByTestId('scrub-area').element() as HTMLElement;
      const input = screen.getByRole('textbox').element() as HTMLInputElement;

      scrubArea.dispatchEvent(createPointerDownEvent(scrubArea));
      scrubArea.dispatchEvent(createPointerMoveEvent({ movementX: 10 }));
      await Promise.resolve();
      expect(input.value).toBe('0');

      scrubArea.dispatchEvent(createPointerMoveEvent({ movementY: -10 }));
      await Promise.resolve();
      expect(input.value).toBe('10');

      scrubArea.dispatchEvent(createPointerMoveEvent({ movementY: 4 }));
      await Promise.resolve();
      expect(input.value).toBe('6');
    });

    it('should only scrub if the pointer moved in the given direction', async () => {
      const screen = await render(NumberFieldTestHost, {
        rootProps: { defaultValue: 0 },
        withScrubArea: true,
        withScrubAreaCursor: true,
        scrubAreaProps: { 'data-testid': 'scrub-area', direction: 'horizontal' },
      });

      const scrubArea = screen.getByTestId('scrub-area').element() as HTMLElement;
      const input = screen.getByRole('textbox').element() as HTMLInputElement;

      scrubArea.dispatchEvent(createPointerDownEvent(scrubArea));
      scrubArea.dispatchEvent(createPointerMoveEvent({ movementX: 10 }));
      await Promise.resolve();
      expect(input.value).toBe('10');

      scrubArea.dispatchEvent(createPointerMoveEvent({ movementY: 10 }));
      await Promise.resolve();
      expect(input.value).toBe('10');
    });
  });

  it('should fire onClick once when clicked without scrubbing', async () => {
    const handleClick = vi.fn();

    const screen = await render(NumberFieldTestHost, {
      rootProps: { defaultValue: 0 },
      withScrubArea: true,
      withScrubAreaCursor: true,
      scrubAreaProps: {
        'data-testid': 'scrub-area',
        onclick: handleClick,
        style: { display: 'inline-block', width: '100px', height: '40px' },
      },
    });

    await userEvent.click(screen.getByTestId('scrub-area'));
    await expect.poll(() => handleClick.mock.calls.length).toBe(1);
    await expect
      .poll(() => screen.getByTestId('scrub-area').element())
      .not.toHaveAttribute('data-scrubbing');
  });

  it('should fire onClick on child elements', async () => {
    const handleScrubAreaClick = vi.fn();
    const handleLabelClick = vi.fn();

    const screen = await render(NumberFieldTestHost, {
      rootProps: { defaultValue: 0 },
      withInput: false,
      withScrubArea: true,
      withScrubAreaCursor: true,
      scrubAreaLabel: 'Amount',
      onScrubAreaLabelClick: handleLabelClick,
      scrubAreaProps: {
        onclick: handleScrubAreaClick,
      },
    });

    await userEvent.click(screen.getByText('Amount'));

    await expect.poll(() => handleLabelClick.mock.calls.length).toBe(1);
    await expect.poll(() => handleScrubAreaClick.mock.calls.length).toBe(1);
  });
});
