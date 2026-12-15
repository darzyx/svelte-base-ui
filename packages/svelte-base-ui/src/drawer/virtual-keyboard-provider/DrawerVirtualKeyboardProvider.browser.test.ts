import { beforeAll, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { flushSync } from 'svelte';
import { resetAnimationFrameScheduler } from '../../utils/animationFrame.svelte.js';
import { firePointer } from '../__fixtures__/pointerTestUtils.js';
import VirtualKeyboardDrawerHost from './__fixtures__/VirtualKeyboardDrawerHost.svelte';
import {
  createNativeTouchCancel,
  createNativeTouchEnd,
  dispatchTouchStart,
  flushAnimationFrames,
  flushMicrotasks,
  getTestId,
  mockVisualViewport,
  mockWindowInnerHeight,
} from './__fixtures__/virtualKeyboardTestUtils.js';

describe('<Drawer.VirtualKeyboardProvider />', () => {
  beforeAll(async () => {
    await page.viewport(1280, 800);
  });

  it('compensates for keyboard overlap without adding extra spacing and centers the focused input', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'content-bottom-input',
          open: true,
          modal: false,
          scrollStyle:
            'height: 420px; overflow-y: auto; overflow-anchor: auto; padding-bottom: 20px;',
        },
      });
      flushSync();
      await flushMicrotasks();

      const scroll = getTestId('scroll');
      const input = getTestId('input');

      Object.defineProperties(scroll, {
        clientHeight: { configurable: true, value: 420 },
        scrollHeight: { configurable: true, value: 1200 },
      });
      scroll.getBoundingClientRect = () =>
        ({
          top: 300,
          bottom: 720,
          height: 420,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: 300,
          toJSON: () => {},
        }) as DOMRect;
      input.getBoundingClientRect = () => {
        const top = 650 - scroll.scrollTop;
        return {
          top,
          bottom: top + 40,
          height: 40,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: top,
          toJSON: () => {},
        } as DOMRect;
      };

      scroll.scrollTo = ((options?: ScrollToOptions | number) => {
        if (typeof options === 'object' && options !== null && options.top !== undefined) {
          scroll.scrollTop = options.top;
        }
      }) as typeof scroll.scrollTo;

      const keyboardViewportHeight = 500;
      input.focus();
      scroll.scrollTop = 0;
      visualViewport.resize(keyboardViewportHeight);

      await expect.poll(() => scroll.style.paddingBottom).toBe('240px');
      await expect.poll(() => scroll.style.scrollPaddingBottom).not.toBe('');
      await expect.poll(() => scroll.style.overflowAnchor).toBe('none');
      await expect
        .poll(() => {
          const scrollRect = scroll.getBoundingClientRect();
          const inputRect = input.getBoundingClientRect();
          const inputCenter = (inputRect.top + inputRect.bottom) / 2;
          const visibleCenter = (scrollRect.top + keyboardViewportHeight) / 2;
          return Math.abs(inputCenter - visibleCenter);
        })
        .toBeLessThanOrEqual(0.5);

      input.blur();

      await expect.poll(() => scroll.style.paddingBottom).toBe('20px');
      await expect.poll(() => scroll.style.scrollPaddingBottom).toBe('');
      await expect.poll(() => scroll.style.overflowAnchor).toBe('auto');
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('tops the scroll container padding up to the visibility margin below the overlap', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'content-bottom-input',
          open: true,
          modal: false,
          scrollStyle: 'height: 420px; overflow-y: auto; padding-bottom: 0px;',
        },
      });
      flushSync();
      await flushMicrotasks();

      const scroll = getTestId('scroll');
      const input = getTestId('input');

      Object.defineProperties(scroll, {
        clientHeight: { configurable: true, value: 420 },
        scrollHeight: { configurable: true, value: 1200 },
      });
      scroll.getBoundingClientRect = () =>
        ({
          top: 300,
          bottom: 720,
          height: 420,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: 300,
          toJSON: () => {},
        }) as DOMRect;

      input.focus();
      visualViewport.resize(500);

      await expect.poll(() => scroll.style.paddingBottom).toBe('236px');

      input.blur();

      await expect.poll(() => scroll.style.paddingBottom).toBe('0px');
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('adds scroll slack to a light-DOM scroller for an input inside a shadow root', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'content-shadow-host',
          open: true,
          modal: false,
          scrollStyle:
            'height: 420px; overflow-y: auto; overflow-anchor: auto; padding-bottom: 20px;',
        },
      });
      flushSync();
      await flushMicrotasks();

      const scroll = getTestId('scroll');
      const host = getTestId('host');
      const shadowRoot = host.attachShadow({ mode: 'open' });
      const input = document.createElement('input');
      input.type = 'text';
      shadowRoot.append(input);

      Object.defineProperties(scroll, {
        clientHeight: { configurable: true, value: 420 },
        scrollHeight: { configurable: true, value: 1200 },
      });
      scroll.getBoundingClientRect = () =>
        ({
          top: 300,
          bottom: 720,
          height: 420,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: 300,
          toJSON: () => {},
        }) as DOMRect;
      input.getBoundingClientRect = () => {
        const top = 650 - scroll.scrollTop;
        return {
          top,
          bottom: top + 40,
          height: 40,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: top,
          toJSON: () => {},
        } as DOMRect;
      };
      scroll.scrollTo = ((options?: ScrollToOptions | number) => {
        if (typeof options === 'object' && options !== null && options.top !== undefined) {
          scroll.scrollTop = options.top;
        }
      }) as typeof scroll.scrollTo;

      const keyboardViewportHeight = 500;
      input.focus();
      scroll.scrollTop = 0;
      visualViewport.resize(keyboardViewportHeight);

      await expect.poll(() => Number.parseFloat(scroll.style.paddingBottom)).toBeGreaterThan(20);
      await expect.poll(() => scroll.style.overflowAnchor).toBe('none');
      await expect
        .poll(() => {
          const scrollRect = scroll.getBoundingClientRect();
          const inputRect = input.getBoundingClientRect();
          const inputCenter = (inputRect.top + inputRect.bottom) / 2;
          const visibleCenter = (scrollRect.top + keyboardViewportHeight) / 2;
          return Math.abs(inputCenter - visibleCenter);
        })
        .toBeLessThanOrEqual(0.5);
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('adds keyboard scroll slack to a potential scroll ancestor for textareas', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'div-textarea',
          open: true,
          modal: false,
          scrollStyle: 'height: 420px; overflow-y: auto; padding-bottom: 20px;',
        },
      });
      flushSync();
      await flushMicrotasks();

      const scroll = getTestId('scroll');
      const textarea = getTestId('textarea');

      Object.defineProperties(scroll, {
        clientHeight: { configurable: true, value: 420 },
        scrollHeight: { configurable: true, value: 420 },
      });
      Object.defineProperties(textarea, {
        clientHeight: { configurable: true, value: 88 },
        scrollHeight: { configurable: true, value: 88 },
      });
      scroll.getBoundingClientRect = () =>
        ({
          top: 300,
          bottom: 720,
          height: 420,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: 300,
          toJSON: () => {},
        }) as DOMRect;
      textarea.getBoundingClientRect = () =>
        ({
          top: 650,
          bottom: 690,
          height: 40,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: 650,
          toJSON: () => {},
        }) as DOMRect;

      textarea.focus();
      visualViewport.resize(500);

      await expect.poll(() => Number.parseFloat(scroll.style.paddingBottom)).toBeGreaterThan(20);
      await expect.poll(() => textarea.style.paddingBottom).toBe('');
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('adds keyboard scroll slack to the scroll container, not an overflowing textarea', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'div-overflow-textarea',
          open: true,
          modal: false,
          scrollStyle: 'height: 420px; overflow-y: auto; padding-bottom: 20px;',
        },
      });
      flushSync();
      await flushMicrotasks();

      const scroll = getTestId('scroll');
      const textarea = getTestId('textarea');

      Object.defineProperties(scroll, {
        clientHeight: { configurable: true, value: 420 },
        scrollHeight: { configurable: true, value: 800 },
      });
      Object.defineProperties(textarea, {
        clientHeight: { configurable: true, value: 88 },
        scrollHeight: { configurable: true, value: 600 },
      });
      scroll.getBoundingClientRect = () =>
        ({
          top: 300,
          bottom: 720,
          height: 420,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: 300,
          toJSON: () => {},
        }) as DOMRect;
      textarea.getBoundingClientRect = () =>
        ({
          top: 650,
          bottom: 690,
          height: 40,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: 650,
          toJSON: () => {},
        }) as DOMRect;

      textarea.focus();
      visualViewport.resize(500);

      await expect.poll(() => Number.parseFloat(scroll.style.paddingBottom)).toBeGreaterThan(20);
      expect(textarea.style.paddingBottom).toBe('');
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('sets the keyboard inset CSS variable for a focused input without a scroll target', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'simple-input',
          open: true,
          modal: false,
        },
      });
      flushSync();
      await flushMicrotasks();

      const viewport = getTestId('viewport');
      const popup = getTestId('popup');
      const input = getTestId('input');

      input.focus();
      visualViewport.resize(500);

      await expect
        .poll(() => viewport.style.getPropertyValue('--drawer-keyboard-inset'))
        .toBe('300px');
      await expect
        .poll(() => getComputedStyle(popup).getPropertyValue('--drawer-keyboard-inset'))
        .toBe('300px');

      input.blur();

      await expect
        .poll(() => viewport.style.getPropertyValue('--drawer-keyboard-inset'))
        .toBe('0px');
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('captures focusin targets through a shadow root', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'simple-shadow-host',
          open: true,
          modal: false,
        },
      });
      flushSync();
      await flushMicrotasks();

      const viewport = getTestId('viewport');
      const host = getTestId('host');
      const shadowRoot = host.attachShadow({ mode: 'open' });
      const input = document.createElement('input');
      input.type = 'text';
      shadowRoot.append(input);

      input.focus();
      visualViewport.resize(500);

      await expect
        .poll(() => viewport.style.getPropertyValue('--drawer-keyboard-inset'))
        .toBe('300px');
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('keeps the keyboard inset when focus moves directly to another keyboard input', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'two-inputs-ab',
          open: true,
          modal: false,
        },
      });
      flushSync();
      await flushMicrotasks();

      const viewport = getTestId('viewport');
      const inputA = getTestId('input-a');
      const inputB = getTestId('input-b');

      inputA.focus();
      visualViewport.resize(500);

      await expect
        .poll(() => viewport.style.getPropertyValue('--drawer-keyboard-inset'))
        .toBe('300px');

      inputA.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: inputB }));

      await flushAnimationFrames(2);
      expect(viewport.style.getPropertyValue('--drawer-keyboard-inset')).toBe('300px');
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('does not add keyboard scroll slack by default', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'content-bottom-input',
          open: true,
          modal: false,
          withProvider: false,
          scrollStyle: 'height: 420px; overflow-y: auto; padding-bottom: 20px;',
        },
      });
      flushSync();
      await flushMicrotasks();

      const scroll = getTestId('scroll');
      const input = getTestId('input');

      input.focus({ preventScroll: true });
      scroll.scrollTop = 0;
      visualViewport.resize(500);

      await flushAnimationFrames(2);
      expect(scroll.style.paddingBottom).toBe('20px');
      expect(scroll.style.scrollPaddingBottom).toBe('');
      expect(scroll.scrollTop).toBe(0);
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('restores keyboard scroll slack when the drawer closes', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);

    try {
      const { rerender } = await render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'content-bottom-input',
          open: true,
          modal: false,
          scrollStyle:
            'height: 420px; overflow-y: auto; overflow-anchor: auto; padding-bottom: 20px;',
        },
      });
      flushSync();
      await flushMicrotasks();

      const scroll = getTestId('scroll');
      const input = getTestId('input');

      Object.defineProperties(scroll, {
        clientHeight: { configurable: true, value: 420 },
        scrollHeight: { configurable: true, value: 1200 },
      });
      scroll.getBoundingClientRect = () =>
        ({
          top: 300,
          bottom: 720,
          height: 420,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: 300,
          toJSON: () => {},
        }) as DOMRect;
      input.getBoundingClientRect = () =>
        ({
          top: 650,
          bottom: 690,
          height: 40,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: 650,
          toJSON: () => {},
        }) as DOMRect;

      input.focus();
      visualViewport.resize(500);

      await expect.poll(() => Number.parseFloat(scroll.style.paddingBottom)).toBeGreaterThan(20);
      await expect.poll(() => scroll.style.overflowAnchor).toBe('none');

      await rerender({
        variant: 'content-bottom-input',
        open: false,
        modal: false,
        scrollStyle:
          'height: 420px; overflow-y: auto; overflow-anchor: auto; padding-bottom: 20px;',
      });
      flushSync();
      await flushMicrotasks();

      await expect.poll(() => scroll.style.paddingBottom).toBe('20px');
      await expect.poll(() => scroll.style.scrollPaddingBottom).toBe('');
      await expect.poll(() => scroll.style.overflowAnchor).toBe('auto');
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it.each([false, true])(
    'releases keyboard inset and scroll slack after focus leaves the field (pointerdown: %s)',
    async (pointerDown) => {
      const restoreInnerHeight = mockWindowInnerHeight(800);
      const visualViewport = mockVisualViewport(800);

      try {
        render(VirtualKeyboardDrawerHost, {
          props: {
            variant: 'content-top-input-and-button',
            open: true,
            modal: false,
            scrollStyle: 'height: 420px; overflow-y: auto; padding-bottom: 20px;',
          },
        });
        flushSync();
        await flushMicrotasks();
        await flushMicrotasks();

        const viewport = getTestId('viewport');
        const scroll = getTestId('scroll');
        const input = getTestId('input');
        const item = getTestId('item');

        scroll.getBoundingClientRect = () => new DOMRect(0, 300, 320, 420);

        input.focus();
        visualViewport.resize(500);

        await expect.poll(() => Number.parseFloat(scroll.style.paddingBottom)).toBeGreaterThan(20);

        scroll.scrollTop = scroll.scrollHeight;
        const scrollTop = scroll.scrollTop;
        const paddingBottom = scroll.style.paddingBottom;
        const inset = viewport.style.getPropertyValue('--drawer-keyboard-inset');

        if (pointerDown) {
          window.addEventListener('pointerdown', () => item.focus(), { capture: true, once: true });
          firePointer.down(item, { timeStamp: 1 });
        } else {
          item.focus();
        }

        expect(scroll.style.paddingBottom).toBe(paddingBottom);
        expect(scroll.scrollTop).toBe(scrollTop);
        expect(viewport.style.getPropertyValue('--drawer-keyboard-inset')).toBe(inset);

        await flushAnimationFrames(2);

        expect(scroll.style.paddingBottom).toBe('20px');
        expect(viewport.style.getPropertyValue('--drawer-keyboard-inset')).toBe('0px');
      } finally {
        visualViewport.restore();
        restoreInnerHeight();
      }
    },
  );

  it('activates an item on the first tap while the keyboard is open', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);
    const onClick = vi.fn();

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'first-tap-popup',
          open: true,
          modal: false,
          onItemClick: onClick,
        },
      });
      flushSync();
      await flushMicrotasks();

      const viewport = getTestId('viewport');
      getTestId('input').focus();
      visualViewport.resize(500);

      await expect
        .poll(() => viewport.style.getPropertyValue('--drawer-keyboard-inset'))
        .toBe('300px');

      const item = getTestId('item');
      const itemRect = item.getBoundingClientRect();
      const x = itemRect.left + itemRect.width / 2;
      const y = itemRect.top + itemRect.height / 2;

      item.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
      item.focus();
      const target = document.elementFromPoint(x, y)!;
      target.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
      target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

      expect(onClick).toHaveBeenCalledTimes(1);
      await expect
        .poll(() => viewport.style.getPropertyValue('--drawer-keyboard-inset'))
        .toBe('0px');
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('does not add keyboard scroll slack while pinch-zoomed', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'content-bottom-input',
          open: true,
          modal: false,
          scrollStyle: 'height: 420px; overflow-y: auto; padding-bottom: 20px;',
        },
      });
      flushSync();
      await flushMicrotasks();

      const scroll = getTestId('scroll');
      const input = getTestId('input');

      input.focus({ preventScroll: true });
      scroll.scrollTop = 0;
      visualViewport.setScale(1.5);
      visualViewport.resize(500);

      await flushAnimationFrames(2);
      expect(scroll.style.paddingBottom).toBe('20px');
      expect(scroll.style.scrollPaddingBottom).toBe('');
      expect(scroll.scrollTop).toBe(0);
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('focuses an unfocused keyboard input on touchend without page scroll', async () => {
    render(VirtualKeyboardDrawerHost, {
      props: {
        variant: 'simple-input',
        open: true,
        modal: false,
        withBackdrop: true,
        inputStyle: 'opacity: 0.5; transform: scale(1); transition: opacity 1s;',
      },
    });
    flushSync();
    await flushMicrotasks();

    const backdrop = getTestId('backdrop');
    const input = getTestId('input');
    const focusSpy = vi.spyOn(input, 'focus');
    const clickEvents: MouseEvent[] = [];
    input.addEventListener('click', (clickEvent) => {
      clickEvents.push(clickEvent);
    });
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => input;

    try {
      dispatchTouchStart(input, [{ clientX: 12, clientY: 34 }]);

      await expect.poll(() => backdrop.hasAttribute('data-swiping')).toBe(true);

      const touchEnd = createNativeTouchEnd(input, { clientX: 12, clientY: 34 });
      input.dispatchEvent(touchEnd);
      await flushMicrotasks();

      expect(touchEnd.defaultPrevented).toBe(true);
      expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
      expect(clickEvents).toHaveLength(1);
      expect(clickEvents[0].clientX).toBe(12);
      expect(clickEvents[0].clientY).toBe(34);
      expect(clickEvents[0].detail).toBe(1);
      expect(input.style.opacity).toBe('0.5');
      expect(input.style.transform).toBe('scale(1)');
      expect(input.style.transition).toBe('opacity 1s');

      await expect.poll(() => backdrop.hasAttribute('data-swiping')).toBe(false);
    } finally {
      document.elementFromPoint = originalElementFromPoint;
      focusSpy.mockRestore();
    }
  });

  it('preserves native taps on picker inputs', async () => {
    render(VirtualKeyboardDrawerHost, {
      props: {
        variant: 'simple-input',
        open: true,
        modal: false,
        inputType: 'date',
      },
    });
    flushSync();
    await flushMicrotasks();

    const input = getTestId('input');
    const focusSpy = vi.spyOn(input, 'focus');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => input;

    try {
      dispatchTouchStart(input, [{ clientX: 0, clientY: 0 }]);

      const touchEnd = createNativeTouchEnd(input, { clientX: 0, clientY: 0 });
      input.dispatchEvent(touchEnd);
      await flushMicrotasks();

      expect(touchEnd.defaultPrevented).toBe(false);
      expect(focusSpy).not.toHaveBeenCalled();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
      focusSpy.mockRestore();
    }
  });

  it('preserves native taps that lift over a neighboring interactive element', async () => {
    render(VirtualKeyboardDrawerHost, {
      props: {
        variant: 'input-and-button',
        open: true,
        modal: false,
      },
    });
    flushSync();
    await flushMicrotasks();

    const input = getTestId('input');
    const button = getTestId('button');
    const focusSpy = vi.spyOn(input, 'focus');
    const inputClickEvents: MouseEvent[] = [];
    input.addEventListener('click', (clickEvent) => {
      inputClickEvents.push(clickEvent);
    });
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => button;

    try {
      dispatchTouchStart(input, [{ clientX: 0, clientY: 0 }]);

      const touchEnd = createNativeTouchEnd(input, { clientX: 5, clientY: 5 });
      input.dispatchEvent(touchEnd);
      await flushMicrotasks();

      expect(touchEnd.defaultPrevented).toBe(false);
      expect(focusSpy).not.toHaveBeenCalled();
      expect(inputClickEvents).toHaveLength(0);
    } finally {
      document.elementFromPoint = originalElementFromPoint;
      focusSpy.mockRestore();
    }
  });

  it('resolves the lift point through the shadow root when the drawer renders in one', async () => {
    const host = document.body.appendChild(document.createElement('div'));
    const shadowRoot = host.attachShadow({ mode: 'open' });
    const originalDocumentElementFromPoint = document.elementFromPoint;
    const originalShadowElementFromPoint = shadowRoot.elementFromPoint;
    let focusSpy: ReturnType<typeof vi.spyOn> | undefined;

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'input-and-button',
          open: true,
          modal: false,
          portalContainer: shadowRoot,
        },
      });
      flushSync();
      await flushMicrotasks();

      const input = shadowRoot.querySelector<HTMLInputElement>('[data-testid="input"]');
      const button = shadowRoot.querySelector<HTMLButtonElement>('[data-testid="button"]');
      expect(input).not.toBeNull();
      expect(button).not.toBeNull();
      if (!input || !button) {
        return;
      }

      focusSpy = vi.spyOn(input, 'focus');
      document.elementFromPoint = () => host;
      shadowRoot.elementFromPoint = () => button;

      dispatchTouchStart(input, [{ clientX: 0, clientY: 0 }]);

      const touchEnd = createNativeTouchEnd(input, { clientX: 5, clientY: 5 });
      input.dispatchEvent(touchEnd);
      await flushMicrotasks();

      expect(touchEnd.defaultPrevented).toBe(false);
      expect(focusSpy).not.toHaveBeenCalled();
    } finally {
      document.elementFromPoint = originalDocumentElementFromPoint;
      shadowRoot.elementFromPoint = originalShadowElementFromPoint;
      host.remove();
      focusSpy?.mockRestore();
    }
  });

  it('preserves native taps on disabled inputs', async () => {
    render(VirtualKeyboardDrawerHost, {
      props: {
        variant: 'simple-input',
        open: true,
        modal: false,
        inputDisabled: true,
      },
    });
    flushSync();
    await flushMicrotasks();

    const input = getTestId('input');
    const focusSpy = vi.spyOn(input, 'focus');
    const clickEvents: MouseEvent[] = [];
    input.addEventListener('click', (clickEvent) => {
      clickEvents.push(clickEvent);
    });
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => input;

    try {
      dispatchTouchStart(input, [{ clientX: 0, clientY: 0 }]);

      const touchEnd = createNativeTouchEnd(input, { clientX: 0, clientY: 0 });
      input.dispatchEvent(touchEnd);
      await flushMicrotasks();

      expect(touchEnd.defaultPrevented).toBe(false);
      expect(focusSpy).not.toHaveBeenCalled();
      expect(clickEvents).toHaveLength(0);
    } finally {
      document.elementFromPoint = originalElementFromPoint;
      focusSpy.mockRestore();
    }
  });

  it('preserves native taps on disabled textareas', async () => {
    render(VirtualKeyboardDrawerHost, {
      props: {
        variant: 'simple-textarea',
        open: true,
        modal: false,
        inputDisabled: true,
      },
    });
    flushSync();
    await flushMicrotasks();

    const input = getTestId('input');
    const focusSpy = vi.spyOn(input, 'focus');
    const clickEvents: MouseEvent[] = [];
    input.addEventListener('click', (clickEvent) => {
      clickEvents.push(clickEvent);
    });
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => input;

    try {
      dispatchTouchStart(input, [{ clientX: 0, clientY: 0 }]);

      const touchEnd = createNativeTouchEnd(input, { clientX: 0, clientY: 0 });
      input.dispatchEvent(touchEnd);
      await flushMicrotasks();

      expect(touchEnd.defaultPrevented).toBe(false);
      expect(focusSpy).not.toHaveBeenCalled();
      expect(clickEvents).toHaveLength(0);
    } finally {
      document.elementFromPoint = originalElementFromPoint;
      focusSpy.mockRestore();
    }
  });

  it('preserves native taps on a disabled labelled control', async () => {
    render(VirtualKeyboardDrawerHost, {
      props: {
        variant: 'label-control',
        open: true,
        modal: false,
        inputDisabled: true,
      },
    });
    flushSync();
    await flushMicrotasks();

    const label = getTestId('label');
    const input = getTestId('input');
    const focusSpy = vi.spyOn(input, 'focus');
    const labelClickEvents: MouseEvent[] = [];
    label.addEventListener('click', (clickEvent) => {
      labelClickEvents.push(clickEvent);
    });
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => label;

    try {
      dispatchTouchStart(label, [{ clientX: 24, clientY: 48 }]);

      const touchEnd = createNativeTouchEnd(label, { clientX: 24, clientY: 48 });
      label.dispatchEvent(touchEnd);
      await flushMicrotasks();

      expect(touchEnd.defaultPrevented).toBe(false);
      expect(focusSpy).not.toHaveBeenCalled();
      expect(labelClickEvents).toHaveLength(0);
    } finally {
      document.elementFromPoint = originalElementFromPoint;
      focusSpy.mockRestore();
    }
  });

  it('focuses a keyboard input with data-base-ui-swipe-ignore without starting drawer swipe', async () => {
    render(VirtualKeyboardDrawerHost, {
      props: {
        variant: 'simple-input',
        open: true,
        modal: false,
        withBackdrop: true,
        inputSwipeIgnore: true,
      },
    });
    flushSync();
    await flushMicrotasks();

    const backdrop = getTestId('backdrop');
    const input = getTestId('input');
    const focusSpy = vi.spyOn(input, 'focus');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => input;

    try {
      dispatchTouchStart(input, [{ clientX: 0, clientY: 0 }]);
      await flushMicrotasks();

      expect(backdrop.hasAttribute('data-swiping')).toBe(false);

      const touchEnd = createNativeTouchEnd(input, { clientX: 0, clientY: 0 });
      input.dispatchEvent(touchEnd);
      await flushMicrotasks();

      expect(touchEnd.defaultPrevented).toBe(true);
      expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
      expect(backdrop.hasAttribute('data-swiping')).toBe(false);
    } finally {
      document.elementFromPoint = originalElementFromPoint;
      focusSpy.mockRestore();
    }
  });

  it('does not focus a keyboard input on touchend without touchstart', async () => {
    render(VirtualKeyboardDrawerHost, {
      props: {
        variant: 'simple-input',
        open: true,
        modal: false,
      },
    });
    flushSync();
    await flushMicrotasks();

    const input = getTestId('input');
    const focusSpy = vi.spyOn(input, 'focus');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => input;

    try {
      const touchEnd = createNativeTouchEnd(input, { clientX: 0, clientY: 0 });
      input.dispatchEvent(touchEnd);
      await flushMicrotasks();

      expect(touchEnd.defaultPrevented).toBe(false);
      expect(focusSpy).not.toHaveBeenCalled();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
      focusSpy.mockRestore();
    }
  });

  it('does not focus a keyboard input after touchcancel', async () => {
    render(VirtualKeyboardDrawerHost, {
      props: {
        variant: 'simple-input',
        open: true,
        modal: false,
      },
    });
    flushSync();
    await flushMicrotasks();

    const input = getTestId('input');
    const focusSpy = vi.spyOn(input, 'focus');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => input;

    try {
      dispatchTouchStart(input, [{ clientX: 0, clientY: 0 }]);

      const touchCancel = createNativeTouchCancel(input, { clientX: 0, clientY: 0 });
      input.dispatchEvent(touchCancel);
      await flushMicrotasks();

      const touchEnd = createNativeTouchEnd(input, { clientX: 0, clientY: 0 });
      input.dispatchEvent(touchEnd);
      await flushMicrotasks();

      expect(touchEnd.defaultPrevented).toBe(false);
      expect(focusSpy).not.toHaveBeenCalled();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
      focusSpy.mockRestore();
    }
  });

  it('does not focus a keyboard input while a nested drawer is open', async () => {
    render(VirtualKeyboardDrawerHost, {
      props: {
        variant: 'nested-drawer',
        open: true,
        modal: false,
      },
    });
    flushSync();
    await flushMicrotasks();

    const input = getTestId('input');
    const parentPopup = getTestId('parent-popup');
    const focusSpy = vi.spyOn(input, 'focus');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => input;

    try {
      await expect.poll(() => parentPopup.getAttribute('data-nested-drawer-open')).toBe('');

      dispatchTouchStart(input, [{ clientX: 0, clientY: 0 }]);

      const touchEnd = createNativeTouchEnd(input, { clientX: 0, clientY: 0 });
      input.dispatchEvent(touchEnd);
      await flushMicrotasks();

      expect(touchEnd.defaultPrevented).toBe(false);
      expect(focusSpy).not.toHaveBeenCalled();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
      focusSpy.mockRestore();
    }
  });

  it('preserves native taps on an already-focused keyboard input', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(500);

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'simple-input',
          open: true,
          modal: false,
        },
      });
      flushSync();
      await flushMicrotasks();

      const input = getTestId('input');
      input.focus();

      const focusSpy = vi.spyOn(input, 'focus');
      const originalElementFromPoint = document.elementFromPoint;
      document.elementFromPoint = () => input;

      try {
        dispatchTouchStart(input, [{ clientX: 0, clientY: 0 }]);

        const touchEnd = createNativeTouchEnd(input, { clientX: 0, clientY: 0 });
        input.dispatchEvent(touchEnd);
        await flushMicrotasks();

        expect(touchEnd.defaultPrevented).toBe(false);
        expect(focusSpy).not.toHaveBeenCalled();
      } finally {
        document.elementFromPoint = originalElementFromPoint;
        focusSpy.mockRestore();
      }
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('refocuses an already-focused keyboard input when the keyboard viewport is closed', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'simple-input',
          open: true,
          modal: false,
        },
      });
      flushSync();
      await flushMicrotasks();

      const input = getTestId('input');
      input.focus();

      const focusSpy = vi.spyOn(input, 'focus');
      const blurSpy = vi.spyOn(input, 'blur');
      const originalElementFromPoint = document.elementFromPoint;
      document.elementFromPoint = () => input;

      try {
        dispatchTouchStart(input, [{ clientX: 0, clientY: 0 }]);

        const touchEnd = createNativeTouchEnd(input, { clientX: 0, clientY: 0 });
        input.dispatchEvent(touchEnd);
        await flushMicrotasks();

        expect(touchEnd.defaultPrevented).toBe(true);
        expect(blurSpy).toHaveBeenCalledTimes(1);
        expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
      } finally {
        document.elementFromPoint = originalElementFromPoint;
        blurSpy.mockRestore();
        focusSpy.mockRestore();
      }
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('overrides the incoming field geometry when focus moves without a tap while the keyboard is open', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'two-inputs-first-second',
          open: true,
          modal: false,
        },
      });
      flushSync();
      await flushMicrotasks();

      const first = getTestId('first');
      const second = getTestId('second');

      first.focus();
      visualViewport.resize(500);

      let transformDuringFocusChange: string | null = null;
      const onFocusOut = () => {
        transformDuringFocusChange = second.style.transform;
      };
      document.addEventListener('focusout', onFocusOut);
      const blurSpy = vi.spyOn(second, 'blur');
      const focusSpy = vi.spyOn(second, 'focus');
      const onFocus = vi.fn();
      second.addEventListener('focus', onFocus);
      let optionsDuringFocusIn: FocusOptions | undefined;
      second.addEventListener('focusin', () => {
        optionsDuringFocusIn = focusSpy.mock.lastCall?.[0];
      });

      try {
        second.focus({ preventScroll: true });

        expect(transformDuringFocusChange).toContain('translateY');
        expect(second.style.transform).toBe('');
        expect(second.style.opacity).toBe('');
        expect(blurSpy).not.toHaveBeenCalled();
        expect(optionsDuringFocusIn).toEqual({ preventScroll: true });
        expect(focusSpy).toHaveBeenCalledTimes(2);
        expect(onFocus).toHaveBeenCalledTimes(1);
        expect(document.activeElement).toBe(second);
      } finally {
        document.removeEventListener('focusout', onFocusOut);
        blurSpy.mockRestore();
        focusSpy.mockRestore();
      }
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('centers a field focused without a tap inside the scrollable body', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'content-two-inputs',
          open: true,
          modal: false,
          scrollStyle: 'height: 420px; overflow-y: auto; padding-bottom: 20px;',
        },
      });
      flushSync();
      await flushMicrotasks();

      const scroll = getTestId('scroll');
      const first = getTestId('first');
      const second = getTestId('second');

      Object.defineProperties(scroll, {
        clientHeight: { configurable: true, value: 420 },
        scrollHeight: { configurable: true, value: 1200 },
      });
      scroll.getBoundingClientRect = () =>
        ({
          top: 300,
          bottom: 720,
          height: 420,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: 300,
          toJSON: () => {},
        }) as DOMRect;
      first.getBoundingClientRect = () => {
        const top = 380 - scroll.scrollTop;
        return {
          top,
          bottom: top + 40,
          height: 40,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: top,
          toJSON: () => {},
        } as DOMRect;
      };
      second.getBoundingClientRect = () => {
        const top = 650 - scroll.scrollTop;
        return {
          top,
          bottom: top + 40,
          height: 40,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: top,
          toJSON: () => {},
        } as DOMRect;
      };
      scroll.scrollTo = ((options?: ScrollToOptions | number) => {
        if (typeof options === 'object' && options !== null && options.top !== undefined) {
          scroll.scrollTop = options.top;
        }
      }) as typeof scroll.scrollTo;

      const keyboardViewportHeight = 500;
      first.focus();
      scroll.scrollTop = 0;
      visualViewport.resize(keyboardViewportHeight);

      second.focus({ preventScroll: true });

      await expect
        .poll(() => {
          const scrollRect = scroll.getBoundingClientRect();
          const secondRect = second.getBoundingClientRect();
          const secondCenter = (secondRect.top + secondRect.bottom) / 2;
          const visibleCenter = (scrollRect.top + keyboardViewportHeight) / 2;
          return Math.abs(secondCenter - visibleCenter);
        })
        .toBeLessThanOrEqual(0.5);
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('does not restart a progressing or settled reduced-motion alignment scroll', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);
    const matchMediaSpy = vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) =>
        ({
          matches: query === '(prefers-reduced-motion: reduce)',
        }) as MediaQueryList,
    );
    vi.useFakeTimers();
    resetAnimationFrameScheduler();

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'content-two-inputs',
          open: true,
          modal: false,
          scrollStyle: 'height: 420px; overflow-y: auto; padding-bottom: 20px;',
        },
      });
      flushSync();
      await flushMicrotasks();

      const scroll = getTestId('scroll');
      const first = getTestId('first');
      const second = getTestId('second');

      Object.defineProperties(scroll, {
        clientHeight: { configurable: true, value: 420 },
        scrollHeight: { configurable: true, value: 1200 },
      });
      scroll.getBoundingClientRect = () =>
        ({
          top: 300,
          bottom: 720,
          height: 420,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: 300,
          toJSON: () => {},
        }) as DOMRect;
      first.getBoundingClientRect = () => {
        const top = 380 - scroll.scrollTop;
        return {
          top,
          bottom: top + 40,
          height: 40,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: top,
          toJSON: () => {},
        } as DOMRect;
      };
      second.getBoundingClientRect = () => {
        const top = 650 - scroll.scrollTop;
        return {
          top,
          bottom: top + 40,
          height: 40,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: top,
          toJSON: () => {},
        } as DOMRect;
      };
      const scrollToSpy = vi.fn();
      scroll.scrollTo = scrollToSpy as unknown as typeof scroll.scrollTo;

      first.focus();
      visualViewport.resize(500);

      scrollToSpy.mockClear();

      second.focus({ preventScroll: true });
      vi.advanceTimersToNextFrame();
      vi.advanceTimersToNextFrame();

      expect(scrollToSpy).toHaveBeenCalledWith({ top: 270, behavior: 'auto' });

      scroll.scrollTop = 100;
      await vi.advanceTimersByTimeAsync(150);
      expect(scrollToSpy).toHaveBeenCalledTimes(1);

      scroll.scrollTop = 270;
      await vi.runAllTimersAsync();

      expect(scroll.scrollTop).toBe(270);
      expect(scrollToSpy).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
      resetAnimationFrameScheduler();
      matchMediaSpy.mockRestore();
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('re-issues the alignment scroll when a delayed realign pass finds it stalled', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'content-two-inputs',
          open: true,
          modal: false,
          scrollStyle: 'height: 420px; overflow-y: auto; padding-bottom: 20px;',
        },
      });
      flushSync();
      await flushMicrotasks();

      const scroll = getTestId('scroll');
      const first = getTestId('first');
      const second = getTestId('second');

      Object.defineProperties(scroll, {
        clientHeight: { configurable: true, value: 420 },
        scrollHeight: { configurable: true, value: 1200 },
      });
      scroll.getBoundingClientRect = () =>
        ({
          top: 300,
          bottom: 720,
          height: 420,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: 300,
          toJSON: () => {},
        }) as DOMRect;
      first.getBoundingClientRect = () => {
        const top = 380 - scroll.scrollTop;
        return {
          top,
          bottom: top + 40,
          height: 40,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: top,
          toJSON: () => {},
        } as DOMRect;
      };
      second.getBoundingClientRect = () => {
        const top = 650 - scroll.scrollTop;
        return {
          top,
          bottom: top + 40,
          height: 40,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: top,
          toJSON: () => {},
        } as DOMRect;
      };
      const scrollToSpy = vi.fn();
      scroll.scrollTo = scrollToSpy as unknown as typeof scroll.scrollTo;

      first.focus();
      visualViewport.resize(500);

      scrollToSpy.mockClear();

      second.focus({ preventScroll: true });

      await expect.poll(() => scrollToSpy.mock.calls.length).toBeGreaterThanOrEqual(2);
      expect(scrollToSpy).toHaveBeenLastCalledWith(expect.objectContaining({ top: 270 }));
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('stops pending realignment once the user starts scrolling while geometry is changing', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);
    vi.useFakeTimers();
    resetAnimationFrameScheduler();

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'content-two-inputs',
          open: true,
          modal: false,
          scrollStyle: 'height: 420px; overflow-y: auto; padding-bottom: 20px;',
        },
      });
      flushSync();
      await flushMicrotasks();

      const scroll = getTestId('scroll');
      const first = getTestId('first');
      const second = getTestId('second');

      Object.defineProperties(scroll, {
        clientHeight: { configurable: true, value: 420 },
        scrollHeight: { configurable: true, value: 1200 },
      });
      let scrollBottom = 380;
      scroll.getBoundingClientRect = () =>
        ({
          top: 300,
          bottom: scrollBottom,
          height: scrollBottom - 300,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: 300,
          toJSON: () => {},
        }) as DOMRect;
      first.getBoundingClientRect = () => {
        const top = 380 - scroll.scrollTop;
        return {
          top,
          bottom: top + 40,
          height: 40,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: top,
          toJSON: () => {},
        } as DOMRect;
      };
      second.getBoundingClientRect = () => {
        const top = 650 - scroll.scrollTop;
        return {
          top,
          bottom: top + 40,
          height: 40,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: top,
          toJSON: () => {},
        } as DOMRect;
      };
      const scrollToSpy = vi.fn();
      scroll.scrollTo = scrollToSpy as unknown as typeof scroll.scrollTo;

      first.focus();
      visualViewport.resize(500);

      scrollToSpy.mockClear();

      second.focus({ preventScroll: true });
      vi.advanceTimersToNextFrame();
      scroll.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));

      for (const bottom of [400, 440, 480, 480]) {
        scrollBottom = bottom;
        vi.advanceTimersToNextFrame();
      }

      await vi.runAllTimersAsync();

      expect(scrollToSpy).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
      resetAnimationFrameScheduler();
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('clears keyboard state when a tapped input redirects focus away', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(500);
    vi.useFakeTimers();
    resetAnimationFrameScheduler();

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'input-and-other-button',
          open: true,
          modal: false,
        },
      });
      flushSync();
      await flushMicrotasks();
      vi.advanceTimersToNextFrame();

      const viewport = getTestId('viewport');
      const input = getTestId('input');
      const other = getTestId('other');

      input.addEventListener('focusin', () => {
        other.focus();
      });

      const originalElementFromPoint = document.elementFromPoint;
      document.elementFromPoint = () => input;

      try {
        dispatchTouchStart(input, [{ clientX: 12, clientY: 34 }]);

        const touchEnd = createNativeTouchEnd(input, { clientX: 12, clientY: 34 });
        input.dispatchEvent(touchEnd);
        await flushMicrotasks();
        await vi.runAllTimersAsync();

        expect(document.activeElement).toBe(other);
        expect(viewport.style.getPropertyValue('--drawer-keyboard-inset')).toBe('0px');
      } finally {
        document.elementFromPoint = originalElementFromPoint;
      }
    } finally {
      vi.useRealTimers();
      resetAnimationFrameScheduler();
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('clears keyboard state when a tapped input blurs itself', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(500);

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'content-bottom-input',
          open: true,
          modal: false,
          scrollStyle:
            'height: 420px; overflow-y: auto; overflow-anchor: auto; padding-bottom: 20px;',
        },
      });
      flushSync();
      await flushMicrotasks();

      const viewport = getTestId('viewport');
      const scroll = getTestId('scroll');
      const input = getTestId('input');

      Object.defineProperties(scroll, {
        clientHeight: { configurable: true, value: 420 },
        scrollHeight: { configurable: true, value: 1200 },
      });
      scroll.getBoundingClientRect = () =>
        ({
          top: 300,
          bottom: 720,
          height: 420,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: 300,
          toJSON: () => {},
        }) as DOMRect;
      input.getBoundingClientRect = () =>
        ({
          top: 650,
          bottom: 690,
          height: 40,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: 650,
          toJSON: () => {},
        }) as DOMRect;

      input.addEventListener('focusin', () => {
        input.blur();
      });

      const originalElementFromPoint = document.elementFromPoint;
      document.elementFromPoint = () => input;

      try {
        dispatchTouchStart(input, [{ clientX: 12, clientY: 34 }]);

        const touchEnd = createNativeTouchEnd(input, { clientX: 12, clientY: 34 });
        input.dispatchEvent(touchEnd);
        await flushAnimationFrames(3);

        expect(document.activeElement).not.toBe(input);
        expect(viewport.style.getPropertyValue('--drawer-keyboard-inset')).toBe('0px');
        expect(scroll.style.paddingBottom).toBe('20px');
        expect(scroll.style.scrollPaddingBottom).toBe('');
      } finally {
        document.elementFromPoint = originalElementFromPoint;
      }
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });
});
