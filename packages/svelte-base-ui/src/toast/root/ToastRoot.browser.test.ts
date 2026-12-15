import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { tick } from 'svelte';
import ToastRootHost from '../__fixtures__/ToastRootHost.svelte';

function dispatchPointer(
  target: EventTarget,
  type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
  init: {
    clientX?: number;
    clientY?: number;
    movementX?: number;
    movementY?: number;
    button?: number;
    pointerId?: number;
    pointerType?: string;
    isPrimary?: boolean;
  } = {},
) {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: init.clientX ?? 0,
    clientY: init.clientY ?? 0,
    button: init.button ?? 0,
    pointerId: init.pointerId ?? 1,
    pointerType: init.pointerType ?? 'mouse',
    isPrimary: init.isPrimary ?? true,
  });
  if (init.movementX !== undefined && event.movementX !== init.movementX) {
    Object.defineProperty(event, 'movementX', { value: init.movementX });
  }
  if (init.movementY !== undefined && event.movementY !== init.movementY) {
    Object.defineProperty(event, 'movementY', { value: init.movementY });
  }
  target.dispatchEvent(event);
}

function stubPointerCapture(element: HTMLElement) {
  Object.defineProperty(element, 'setPointerCapture', {
    configurable: true,
    value: () => {},
  });
  Object.defineProperty(element, 'releasePointerCapture', {
    configurable: true,
    value: () => {},
  });
}

async function simulateSwipe(
  element: HTMLElement,
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  releaseTarget: HTMLElement | Document = element,
  releaseType: 'pointerup' | 'pointercancel' = 'pointerup',
) {
  stubPointerCapture(element);
  dispatchPointer(element, 'pointerdown', {
    clientX: startX,
    clientY: startY,
    button: 0,
    pointerId: 1,
  });

  let deltaX = 0;
  if (endX > startX) deltaX = 1;
  else if (endX < startX) deltaX = -1;

  let deltaY = 0;
  if (endY > startY) deltaY = 1;
  else if (endY < startY) deltaY = -1;

  dispatchPointer(element, 'pointermove', {
    clientX: startX + deltaX,
    clientY: startY + deltaY,
    pointerId: 1,
  });

  dispatchPointer(element, 'pointermove', {
    clientX: endX,
    clientY: endY,
    pointerId: 1,
  });

  dispatchPointer(releaseTarget, releaseType, {
    clientX: endX,
    clientY: endY,
    pointerId: 1,
  });
  await tick();
}

describe('<Toast.Root /> browser', () => {
  it('recalculates height when content mutates', async () => {
    const screen = await render(ToastRootHost, { mode: 'mutate-height' });

    const toastRoot = screen.getByTestId('toast-root');
    await expect
      .poll(() => toastRoot.element().style.getPropertyValue('--toast-height'))
      .not.toBe('');

    const initialHeight = parseInt(
      toastRoot.element().style.getPropertyValue('--toast-height'),
      10,
    );

    await userEvent.click(screen.getByRole('button', { name: 'update' }));

    await expect
      .poll(() => parseInt(toastRoot.element().style.getPropertyValue('--toast-height'), 10))
      .toBeGreaterThan(initialHeight);
  });

  it('clears the starting state and restores the height when re-adding an ending toast', async () => {
    const animationsDisabled = globalThis.BASE_UI_ANIMATIONS_DISABLED;
    globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

    try {
      const screen = await render(ToastRootHost, { mode: 'readd-ending' });

      await userEvent.click(screen.getByRole('button', { name: 'add' }));
      const toastRootEl = screen.getByTestId('toast-root').element() as HTMLElement;
      await expect
        .element(screen.getByTestId('toast-root'))
        .not.toHaveAttribute('data-starting-style');
      await expect.poll(() => toastRootEl.style.getPropertyValue('--toast-height')).not.toBe('');
      const initialHeight = toastRootEl.style.getPropertyValue('--toast-height');

      await userEvent.click(screen.getByRole('button', { name: 'close' }));
      await expect.element(screen.getByTestId('toast-root')).toHaveAttribute('data-ending-style');
      expect(toastRootEl.style.getPropertyValue('--toast-height')).toBe('');

      await userEvent.click(screen.getByRole('button', { name: 'add' }));
      expect(screen.getByTestId('toast-root').element()).toBe(toastRootEl);

      await expect
        .element(screen.getByTestId('toast-root'))
        .not.toHaveAttribute('data-starting-style');
      await expect
        .poll(() => toastRootEl.style.getPropertyValue('--toast-height'))
        .toBe(initialHeight);
    } finally {
      globalThis.BASE_UI_ANIMATIONS_DISABLED = animationsDisabled;
    }
  });

  it('registers an active toast after its root remounts', async () => {
    const screen = await render(ToastRootHost, { mode: 'remount' });

    await userEvent.click(screen.getByRole('button', { name: 'add' }));
    const initialRoot = screen.getByTestId('toast-root').element() as HTMLElement;
    await expect
      .element(screen.getByTestId('toast-root'))
      .not.toHaveAttribute('data-starting-style');
    await expect.poll(() => initialRoot.style.getPropertyValue('--toast-height')).not.toBe('');
    const initialHeight = parseInt(initialRoot.style.getPropertyValue('--toast-height'), 10);

    await userEvent.click(screen.getByRole('button', { name: 'hide' }));
    await expect.element(screen.getByTestId('toast-root')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'show' }));
    const remountedRoot = screen.getByTestId('toast-root').element() as HTMLElement;
    expect(remountedRoot).not.toBe(initialRoot);

    await expect
      .poll(() => parseInt(remountedRoot.style.getPropertyValue('--toast-height'), 10))
      .toBeGreaterThan(initialHeight);

    await userEvent.keyboard('{F6}');
    await userEvent.keyboard('{Tab}');

    await expect.poll(() => document.activeElement).toBe(remountedRoot);
  });

  it('keeps stacking intact when re-adding an ending toast among other toasts', async () => {
    const animationsDisabled = globalThis.BASE_UI_ANIMATIONS_DISABLED;
    globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

    try {
      const screen = await render(ToastRootHost, { mode: 'readd-stacking' });

      await userEvent.click(screen.getByRole('button', { name: 'add-1' }));
      await userEvent.click(screen.getByRole('button', { name: 'add-2' }));
      await userEvent.click(screen.getByRole('button', { name: 'close-1' }));

      const toast1 = screen.getByTestId('toast-t1').element() as HTMLElement;
      await expect.element(screen.getByTestId('toast-t1')).toHaveAttribute('data-ending-style');

      await userEvent.click(screen.getByRole('button', { name: 'add-1' }));

      await expect
        .element(screen.getByTestId('toast-t1'))
        .not.toHaveAttribute('data-starting-style');
      await expect.poll(() => toast1.style.getPropertyValue('--toast-height')).not.toBe('');

      expect(toast1.style.getPropertyValue('--toast-index')).toBe('0');
      await expect.element(screen.getByTestId('content-t1')).not.toHaveAttribute('data-behind');

      const toast2 = screen.getByTestId('toast-t2').element() as HTMLElement;
      await expect.element(screen.getByTestId('toast-t2')).not.toHaveAttribute('data-ending-style');
      expect(toast2.style.getPropertyValue('--toast-index')).toBe('1');
      await expect.element(screen.getByTestId('content-t2')).toHaveAttribute('data-behind');
    } finally {
      globalThis.BASE_UI_ANIMATIONS_DISABLED = animationsDisabled;
    }
  });

  it('clears swipe state when re-adding a swipe-dismissed toast', async () => {
    const animationsDisabled = globalThis.BASE_UI_ANIMATIONS_DISABLED;
    globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

    try {
      const screen = await render(ToastRootHost, { mode: 'readd-swipe' });

      await userEvent.click(screen.getByRole('button', { name: 'add' }));
      const toastRoot = screen.getByTestId('toast-root').element() as HTMLElement;

      await simulateSwipe(toastRoot, 100, 100, 160, 100);

      await expect.element(screen.getByTestId('toast-root')).toHaveAttribute('data-ending-style');
      await expect
        .element(screen.getByTestId('toast-root'))
        .toHaveAttribute('data-swipe-direction', 'right');

      await userEvent.click(screen.getByRole('button', { name: 'add' }));
      expect(screen.getByTestId('toast-root').element()).toBe(toastRoot);

      await expect
        .element(screen.getByTestId('toast-root'))
        .not.toHaveAttribute('data-starting-style');
      await expect
        .element(screen.getByTestId('toast-root'))
        .not.toHaveAttribute('data-swipe-direction');
      expect(toastRoot.style.getPropertyValue('--toast-swipe-movement-x')).toBe('0px');
      expect(toastRoot.style.getPropertyValue('--toast-swipe-movement-y')).toBe('0px');
    } finally {
      globalThis.BASE_UI_ANIMATIONS_DISABLED = animationsDisabled;
    }
  });

  it('clears swipe state when a retained root is reused for another toast', async () => {
    const animationsDisabled = globalThis.BASE_UI_ANIMATIONS_DISABLED;
    globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

    try {
      const screen = await render(ToastRootHost, { mode: 'index-key-swipe' });

      const addButton = screen.getByRole('button', { name: 'add' });
      await userEvent.click(addButton);
      await userEvent.click(addButton);
      await userEvent.click(addButton);

      const swipedRoot = screen.getByTestId('root-1').element() as HTMLElement;

      await simulateSwipe(swipedRoot, 100, 100, 160, 100);
      await expect
        .element(screen.getByTestId('root-1'))
        .toHaveAttribute('data-swipe-direction', 'right');

      await userEvent.click(addButton);
      expect(screen.getByTestId('root-1').element()).toBe(swipedRoot);

      await expect
        .element(screen.getByTestId('root-1'))
        .not.toHaveAttribute('data-swipe-direction');
      await expect.element(screen.getByTestId('root-1')).not.toHaveAttribute('data-ending-style');
      expect(swipedRoot.style.getPropertyValue('--toast-swipe-movement-x')).toBe('0px');
      expect(swipedRoot.style.getPropertyValue('--toast-swipe-movement-y')).toBe('0px');
    } finally {
      globalThis.BASE_UI_ANIMATIONS_DISABLED = animationsDisabled;
    }
  });

  it('moves focus to the next toast when closing in an index-keyed list', async () => {
    const animationsDisabled = globalThis.BASE_UI_ANIMATIONS_DISABLED;
    globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

    try {
      const screen = await render(ToastRootHost, { mode: 'index-key-focus' });

      const addButton = screen.getByRole('button', { name: 'add' });
      await userEvent.click(addButton);
      await userEvent.click(addButton);
      await userEvent.click(addButton);

      await userEvent.keyboard('{F6}');
      await userEvent.keyboard('{Tab}');
      await expect.poll(() => document.activeElement).toBe(screen.getByTestId('root-0').element());

      await userEvent.keyboard('{Escape}');

      await expect.poll(() => document.activeElement).toBe(screen.getByTestId('root-1').element());
    } finally {
      globalThis.BASE_UI_ANIMATIONS_DISABLED = animationsDisabled;
    }
  });

  it('closes when pressing escape', async () => {
    const screen = await render(ToastRootHost);

    const button = screen.getByRole('button', { name: 'add' });
    (button.element() as HTMLElement).focus();
    await userEvent.click(button);

    await userEvent.keyboard('{F6}');
    await userEvent.keyboard('{Tab}');
    await userEvent.keyboard('{Escape}');

    await expect.element(screen.getByTestId('root')).not.toBeInTheDocument();
  });

  describe('swipe behavior', () => {
    it.each([
      ['left', -60, 0],
      ['right', 60, 0],
      ['up', 0, -60],
      ['down', 0, 60],
    ] as const)('dismisses with a real %s pointer swipe', async (direction, deltaX, deltaY) => {
      const screen = await render(ToastRootHost, { mode: 'swipe', swipeDirection: direction });

      await userEvent.click(screen.getByRole('button', { name: 'add toast' }));
      const toastElement = screen.getByTestId('toast-root').element() as HTMLElement;
      stubPointerCapture(toastElement);
      const rect = toastElement.getBoundingClientRect();
      const start = {
        clientX: rect.left + rect.width / 2,
        clientY: rect.top + rect.height / 2,
      };

      dispatchPointer(toastElement, 'pointerdown', {
        clientX: start.clientX,
        clientY: start.clientY,
        button: 0,
        pointerId: 1,
        pointerType: 'touch',
      });
      dispatchPointer(toastElement, 'pointermove', {
        clientX: start.clientX + Math.sign(deltaX),
        clientY: start.clientY + Math.sign(deltaY),
        pointerId: 1,
        pointerType: 'touch',
      });
      dispatchPointer(toastElement, 'pointermove', {
        clientX: start.clientX + deltaX,
        clientY: start.clientY + deltaY,
        pointerId: 1,
        pointerType: 'touch',
      });
      dispatchPointer(toastElement, 'pointerup', {
        clientX: start.clientX + deltaX,
        clientY: start.clientY + deltaY,
        pointerId: 1,
        pointerType: 'touch',
      });

      await expect.element(screen.getByTestId('toast-root')).not.toBeInTheDocument();
    });

    it('closes toast when swiping in the specified direction beyond threshold', async () => {
      const screen = await render(ToastRootHost, { mode: 'swipe', swipeDirection: 'up' });

      await userEvent.click(screen.getByRole('button', { name: 'add toast' }));
      const toastElement = screen.getByTestId('toast-root').element() as HTMLElement;

      await simulateSwipe(toastElement, 100, 100, 100, 55);

      await expect.element(screen.getByTestId('toast-root')).not.toBeInTheDocument();
    });

    it('locks to a single axis on the first move of a two-axis swipe', async () => {
      const screen = await render(ToastRootHost, {
        mode: 'swipe',
        swipeDirection: ['down', 'right'],
      });

      await userEvent.click(screen.getByRole('button', { name: 'add toast' }));
      const toastElement = screen.getByTestId('toast-root').element() as HTMLElement;
      stubPointerCapture(toastElement);

      dispatchPointer(toastElement, 'pointerdown', { clientX: 100, clientY: 100, button: 0 });
      dispatchPointer(toastElement, 'pointermove', { clientX: 101, clientY: 101 });
      dispatchPointer(toastElement, 'pointermove', { clientX: 120, clientY: 150 });
      await tick();

      expect(toastElement.style.getPropertyValue('--toast-swipe-movement-x')).toBe('0px');
      expect(toastElement.style.getPropertyValue('--toast-swipe-movement-y')).not.toBe('0px');

      dispatchPointer(toastElement, 'pointerup', { clientX: 120, clientY: 150 });
    });

    it('does not close toast when swiping in the specified direction below threshold', async () => {
      const screen = await render(ToastRootHost, { mode: 'swipe', swipeDirection: 'up' });

      await userEvent.click(screen.getByRole('button', { name: 'add toast' }));
      const toastElement = screen.getByTestId('toast-root').element() as HTMLElement;

      await simulateSwipe(toastElement, 100, 100, 100, 90);

      await expect.element(screen.getByTestId('toast-root')).toBeInTheDocument();
    });

    it('does not close toast when swiping in a non-specified direction', async () => {
      const screen = await render(ToastRootHost, { mode: 'swipe', swipeDirection: 'up' });

      await userEvent.click(screen.getByRole('button', { name: 'add toast' }));
      const toastElement = screen.getByTestId('toast-root').element() as HTMLElement;

      await simulateSwipe(toastElement, 100, 100, 100, 150);

      await expect.element(screen.getByTestId('toast-root')).toBeInTheDocument();
    });

    describe('supports multiple swipe directions', () => {
      it('up + right', async () => {
        const screen = await render(ToastRootHost, {
          mode: 'swipe',
          swipeDirection: ['up', 'right'],
        });
        const addToast = screen.getByRole('button', { name: 'add toast' });

        await userEvent.click(addToast);
        await simulateSwipe(
          screen.getByTestId('toast-root').element() as HTMLElement,
          100,
          100,
          150,
          100,
        );
        await expect.element(screen.getByTestId('toast-root')).not.toBeInTheDocument();

        await userEvent.click(addToast);
        await simulateSwipe(
          screen.getByTestId('toast-root').element() as HTMLElement,
          100,
          100,
          100,
          50,
        );
        await expect.element(screen.getByTestId('toast-root')).not.toBeInTheDocument();
      });

      it('right + left', async () => {
        const screen = await render(ToastRootHost, {
          mode: 'swipe',
          swipeDirection: ['right', 'left'],
        });
        const addToast = screen.getByRole('button', { name: 'add toast' });

        await userEvent.click(addToast);
        await simulateSwipe(
          screen.getByTestId('toast-root').element() as HTMLElement,
          100,
          100,
          150,
          100,
        );
        await expect.element(screen.getByTestId('toast-root')).not.toBeInTheDocument();

        await userEvent.click(addToast);
        await simulateSwipe(
          screen.getByTestId('toast-root').element() as HTMLElement,
          100,
          100,
          50,
          100,
        );
        await expect.element(screen.getByTestId('toast-root')).not.toBeInTheDocument();
      });

      it('up + down', async () => {
        const screen = await render(ToastRootHost, {
          mode: 'swipe',
          swipeDirection: ['up', 'down'],
        });
        const addToast = screen.getByRole('button', { name: 'add toast' });

        await userEvent.click(addToast);
        await simulateSwipe(
          screen.getByTestId('toast-root').element() as HTMLElement,
          100,
          100,
          100,
          50,
        );
        await expect.element(screen.getByTestId('toast-root')).not.toBeInTheDocument();

        await userEvent.click(addToast);
        await simulateSwipe(
          screen.getByTestId('toast-root').element() as HTMLElement,
          100,
          100,
          100,
          150,
        );
        await expect.element(screen.getByTestId('toast-root')).not.toBeInTheDocument();
      });
    });

    it('cancels a vertical swipe when the pointer changes its mind', async () => {
      const screen = await render(ToastRootHost, { mode: 'swipe', swipeDirection: 'up' });

      await userEvent.click(screen.getByRole('button', { name: 'add toast' }));
      const toastElement = screen.getByTestId('toast-root').element() as HTMLElement;
      stubPointerCapture(toastElement);

      dispatchPointer(toastElement, 'pointerdown', { clientX: 100, clientY: 100, button: 0 });
      dispatchPointer(toastElement, 'pointermove', { clientX: 100, clientY: 99, movementY: -1 });
      dispatchPointer(toastElement, 'pointermove', { clientX: 100, clientY: 10, movementY: -89 });
      await tick();
      await expect
        .element(screen.getByTestId('toast-root'))
        .toHaveAttribute('data-swipe-direction', 'up');

      dispatchPointer(toastElement, 'pointermove', { clientX: 100, clientY: 50, movementY: 40 });
      dispatchPointer(toastElement, 'pointerup', { clientX: 100, clientY: 50 });
      await tick();

      await expect.element(screen.getByTestId('toast-root')).toBeInTheDocument();
      await expect
        .element(screen.getByTestId('toast-root'))
        .not.toHaveAttribute('data-swipe-direction');
      expect(toastElement.style.getPropertyValue('--toast-swipe-movement-y')).toBe('0px');
    });

    it('cancels a horizontal swipe when the pointer changes its mind', async () => {
      const screen = await render(ToastRootHost, { mode: 'swipe', swipeDirection: 'right' });

      await userEvent.click(screen.getByRole('button', { name: 'add toast' }));
      const toastElement = screen.getByTestId('toast-root').element() as HTMLElement;
      stubPointerCapture(toastElement);

      dispatchPointer(toastElement, 'pointerdown', { clientX: 100, clientY: 100, button: 0 });
      dispatchPointer(toastElement, 'pointermove', { clientX: 101, clientY: 100, movementX: 1 });
      dispatchPointer(toastElement, 'pointermove', { clientX: 190, clientY: 100, movementX: 89 });
      await tick();
      await expect
        .element(screen.getByTestId('toast-root'))
        .toHaveAttribute('data-swipe-direction', 'right');

      dispatchPointer(toastElement, 'pointermove', { clientX: 150, clientY: 100, movementX: -40 });
      dispatchPointer(toastElement, 'pointerup', { clientX: 150, clientY: 100 });
      await tick();

      await expect.element(screen.getByTestId('toast-root')).toBeInTheDocument();
      await expect
        .element(screen.getByTestId('toast-root'))
        .not.toHaveAttribute('data-swipe-direction');
      expect(toastElement.style.getPropertyValue('--toast-swipe-movement-x')).toBe('0px');
    });

    it('locks the gesture to the horizontal axis when it starts sideways', async () => {
      const screen = await render(ToastRootHost, {
        mode: 'swipe',
        swipeDirection: ['down', 'right'],
      });

      await userEvent.click(screen.getByRole('button', { name: 'add toast' }));
      const toastElement = screen.getByTestId('toast-root').element() as HTMLElement;
      stubPointerCapture(toastElement);

      dispatchPointer(toastElement, 'pointerdown', { clientX: 100, clientY: 100, button: 0 });
      dispatchPointer(toastElement, 'pointermove', { clientX: 100, clientY: 100 });
      dispatchPointer(toastElement, 'pointermove', { clientX: 95, clientY: 98 });
      dispatchPointer(toastElement, 'pointermove', { clientX: 90, clientY: 98 });
      await tick();
      await expect
        .element(screen.getByTestId('toast-root'))
        .not.toHaveAttribute('data-swipe-direction');

      dispatchPointer(toastElement, 'pointermove', { clientX: 100, clientY: 98 });
      await tick();
      await expect
        .element(screen.getByTestId('toast-root'))
        .not.toHaveAttribute('data-swipe-direction');

      dispatchPointer(toastElement, 'pointermove', { clientX: 110, clientY: 220 });
      await tick();
      await expect
        .element(screen.getByTestId('toast-root'))
        .toHaveAttribute('data-swipe-direction', 'right');

      dispatchPointer(toastElement, 'pointermove', { clientX: 160, clientY: 220 });
      dispatchPointer(toastElement, 'pointerup', { clientX: 160, clientY: 220 });

      await expect.element(screen.getByTestId('toast-root')).not.toBeInTheDocument();
    });

    it('locks the gesture to the vertical axis when it starts upright', async () => {
      const screen = await render(ToastRootHost, {
        mode: 'swipe',
        swipeDirection: ['down', 'right'],
      });

      await userEvent.click(screen.getByRole('button', { name: 'add toast' }));
      const toastElement = screen.getByTestId('toast-root').element() as HTMLElement;
      stubPointerCapture(toastElement);

      dispatchPointer(toastElement, 'pointerdown', { clientX: 100, clientY: 100, button: 0 });
      dispatchPointer(toastElement, 'pointermove', { clientX: 100, clientY: 100 });
      dispatchPointer(toastElement, 'pointermove', { clientX: 98, clientY: 95 });
      dispatchPointer(toastElement, 'pointermove', { clientX: 98, clientY: 90 });
      await tick();
      await expect
        .element(screen.getByTestId('toast-root'))
        .not.toHaveAttribute('data-swipe-direction');

      dispatchPointer(toastElement, 'pointermove', { clientX: 98, clientY: 100 });
      await tick();
      await expect
        .element(screen.getByTestId('toast-root'))
        .not.toHaveAttribute('data-swipe-direction');

      dispatchPointer(toastElement, 'pointermove', { clientX: 220, clientY: 110 });
      await tick();
      await expect
        .element(screen.getByTestId('toast-root'))
        .toHaveAttribute('data-swipe-direction', 'down');

      dispatchPointer(toastElement, 'pointermove', { clientX: 220, clientY: 160 });
      dispatchPointer(toastElement, 'pointerup', { clientX: 220, clientY: 160 });

      await expect.element(screen.getByTestId('toast-root')).not.toBeInTheDocument();
    });

    it('does not start a swipe from a non-primary pointer button', async () => {
      const screen = await render(ToastRootHost, { mode: 'swipe', swipeDirection: 'right' });

      await userEvent.click(screen.getByRole('button', { name: 'add toast' }));
      const toastElement = screen.getByTestId('toast-root').element() as HTMLElement;

      dispatchPointer(toastElement, 'pointerdown', { clientX: 100, clientY: 100, button: 2 });
      await tick();
      await expect.element(screen.getByTestId('toast-root')).not.toHaveAttribute('data-swiping');

      dispatchPointer(toastElement, 'pointermove', { clientX: 200, clientY: 100 });
      dispatchPointer(toastElement, 'pointerup', { clientX: 200, clientY: 100 });
      await tick();

      await expect.element(screen.getByTestId('toast-root')).toBeInTheDocument();
    });

    it('applies [data-swiping] attribute when swiping', async () => {
      const screen = await render(ToastRootHost, { mode: 'swipe', swipeDirection: 'up' });

      await userEvent.click(screen.getByRole('button', { name: 'add toast' }));
      const toastElement = screen.getByTestId('toast-root').element() as HTMLElement;
      stubPointerCapture(toastElement);

      dispatchPointer(toastElement, 'pointerdown', { clientX: 100, clientY: 100, button: 0 });
      await tick();

      expect(toastElement.getAttribute('data-swiping')).toBe('');
    });

    it('dismisses toast when swiped down with downward swipe direction', async () => {
      const screen = await render(ToastRootHost, { mode: 'swipe', swipeDirection: 'down' });

      await userEvent.click(screen.getByRole('button', { name: 'add toast' }));
      await simulateSwipe(
        screen.getByTestId('toast-root').element() as HTMLElement,
        100,
        100,
        100,
        150,
      );

      await expect.element(screen.getByTestId('toast-root')).not.toBeInTheDocument();
    });

    it('dismisses toast when swiped left with leftward swipe direction', async () => {
      const screen = await render(ToastRootHost, { mode: 'swipe', swipeDirection: 'left' });

      await userEvent.click(screen.getByRole('button', { name: 'add toast' }));
      await simulateSwipe(
        screen.getByTestId('toast-root').element() as HTMLElement,
        100,
        100,
        50,
        100,
      );

      await expect.element(screen.getByTestId('toast-root')).not.toBeInTheDocument();
    });

    it('dismisses toast when swiped right with rightward swipe direction', async () => {
      const screen = await render(ToastRootHost, { mode: 'swipe', swipeDirection: 'right' });

      await userEvent.click(screen.getByRole('button', { name: 'add toast' }));
      await simulateSwipe(
        screen.getByTestId('toast-root').element() as HTMLElement,
        100,
        100,
        150,
        100,
      );

      await expect.element(screen.getByTestId('toast-root')).not.toBeInTheDocument();
    });

    it('allows swiping in multiple directions when specified', async () => {
      const screen = await render(ToastRootHost, {
        mode: 'swipe',
        swipeDirection: ['up', 'right'],
      });

      await userEvent.click(screen.getByRole('button', { name: 'add toast' }));
      await simulateSwipe(
        screen.getByTestId('toast-root').element() as HTMLElement,
        100,
        100,
        100,
        50,
      );
      await expect.element(screen.getByTestId('toast-root')).not.toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'add toast' }));
      await simulateSwipe(
        screen.getByTestId('toast-root').element() as HTMLElement,
        100,
        100,
        150,
        100,
      );
      await expect.element(screen.getByTestId('toast-root')).not.toBeInTheDocument();
    });

    it('does not dismiss when swiped in non-specified direction', async () => {
      const screen = await render(ToastRootHost, { mode: 'swipe', swipeDirection: 'up' });

      await userEvent.click(screen.getByRole('button', { name: 'add toast' }));
      const toastElement = screen.getByTestId('toast-root').element() as HTMLElement;

      await simulateSwipe(toastElement, 100, 100, 150, 100);
      await expect.element(screen.getByTestId('toast-root')).toBeInTheDocument();

      await simulateSwipe(toastElement, 100, 100, 100, 150);
      await expect.element(screen.getByTestId('toast-root')).toBeInTheDocument();
    });

    it('does not dismiss when swipe distance is below threshold', async () => {
      const screen = await render(ToastRootHost, { mode: 'swipe', swipeDirection: 'up' });

      await userEvent.click(screen.getByRole('button', { name: 'add toast' }));
      await simulateSwipe(
        screen.getByTestId('toast-root').element() as HTMLElement,
        100,
        100,
        100,
        95,
      );

      await expect.element(screen.getByTestId('toast-root')).toBeInTheDocument();
    });

    it('prevents native touchmove only during an active touch swipe', async () => {
      const screen = await render(ToastRootHost, { mode: 'touchmove-static' });
      const toastElement = screen.getByTestId('toast-root').element() as HTMLElement;
      stubPointerCapture(toastElement);

      const beforeSwipeEvent = new Event('touchmove', { bubbles: true, cancelable: true });
      toastElement.dispatchEvent(beforeSwipeEvent);
      expect(beforeSwipeEvent.defaultPrevented).toBe(false);

      dispatchPointer(toastElement, 'pointerdown', {
        clientX: 100,
        clientY: 100,
        button: 0,
        pointerId: 1,
        pointerType: 'touch',
      });

      const duringSwipeEvent = new Event('touchmove', { bubbles: true, cancelable: true });
      toastElement.dispatchEvent(duringSwipeEvent);
      expect(duringSwipeEvent.defaultPrevented).toBe(true);

      dispatchPointer(toastElement, 'pointercancel', { pointerId: 1, pointerType: 'touch' });

      const afterSwipeEvent = new Event('touchmove', { bubbles: true, cancelable: true });
      toastElement.dispatchEvent(afterSwipeEvent);
      expect(afterSwipeEvent.defaultPrevented).toBe(false);
    });

    it('does not start swiping from elements with the data-base-ui-swipe-ignore attribute', async () => {
      const screen = await render(ToastRootHost, { mode: 'swipe-ignore' });
      const ignoreTarget = screen.getByTestId('ignore-target').element() as HTMLElement;

      dispatchPointer(ignoreTarget, 'pointerdown', { clientX: 100, clientY: 100, button: 0 });
      await tick();

      await expect.element(screen.getByTestId('toast-root')).not.toHaveAttribute('data-swiping');
    });

    it('does not start swiping from elements with the legacy data-swipe-ignore attribute', async () => {
      const screen = await render(ToastRootHost, { mode: 'legacy-swipe-ignore' });
      const ignoreTarget = screen.getByTestId('ignore-target').element() as HTMLElement;

      dispatchPointer(ignoreTarget, 'pointerdown', { clientX: 100, clientY: 100, button: 0 });
      await tick();

      await expect.element(screen.getByTestId('toast-root')).not.toHaveAttribute('data-swiping');
    });

    it('ignores swipe gestures when toast is anchored', async () => {
      const anchor = document.createElement('div');
      document.body.appendChild(anchor);

      try {
        const screen = await render(ToastRootHost, {
          mode: 'swipe',
          swipeDirection: 'up',
          toastOptions: { positionerProps: { anchor } },
        });

        await userEvent.click(screen.getByRole('button', { name: 'add toast' }));
        const toastElement = screen.getByTestId('toast-root').element() as HTMLElement;

        await simulateSwipe(toastElement, 100, 100, 100, 55);

        await expect.element(screen.getByTestId('toast-root')).toBeInTheDocument();
      } finally {
        document.body.removeChild(anchor);
      }
    });
  });
});
