import { beforeAll, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { flushSync } from 'svelte';
import { resetAnimationFrameScheduler } from '../../utils/animationFrame.svelte.js';
import type { DrawerRootChangeEventDetails } from '../index.js';
import VirtualKeyboardDrawerHost from './__fixtures__/VirtualKeyboardDrawerHost.svelte';
import {
  createNativeTouchEnd,
  createTouch,
  dispatchTouchMove,
  dispatchTouchStart,
  flushAnimationFrames,
  flushMicrotasks,
  getTestId,
  mockResizableInnerHeight,
  mockSmallViewportHeight,
  mockVisualViewport,
  mockWindowInnerHeight,
} from './__fixtures__/virtualKeyboardTestUtils.js';

describe('<Drawer.VirtualKeyboardProvider /> — alignment, labels, touch edge cases & iOS Chrome', () => {
  beforeAll(async () => {
    await page.viewport(1280, 800);
  });

  it('defers the alignment scroll until the destination stops moving', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);
    vi.useFakeTimers();
    resetAnimationFrameScheduler();

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'content-bottom-input',
          open: true,
          modal: false,
          scrollStyle: 'height: 420px; overflow-y: auto;',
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
      const scrollToSpy = vi.fn((options?: ScrollToOptions | number) => {
        if (typeof options === 'object' && options !== null && options.top !== undefined) {
          scroll.scrollTop = options.top;
        }
      });
      scroll.scrollTo = scrollToSpy as unknown as typeof scroll.scrollTo;

      visualViewport.resize(500);
      input.focus();

      vi.advanceTimersToNextFrame();
      scrollBottom = 480;
      // Run all fake timers synchronously so a real browser focus-reveal scroll cannot
      // interleave between fake frames and the delayed realign passes.
      vi.runAllTimers();

      expect(scroll.scrollTop).toBe(280);
      expect(scrollToSpy).toHaveBeenCalledTimes(1);
      expect(scrollToSpy).not.toHaveBeenCalledWith(expect.objectContaining({ top: 330 }));
    } finally {
      vi.useRealTimers();
      resetAnimationFrameScheduler();
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('eventually aligns when geometry never settles', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(500);
    vi.useFakeTimers();
    resetAnimationFrameScheduler();

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'div-single-input',
          open: true,
          modal: false,
          initialFocus: false,
          scrollStyle: 'height: 420px; overflow-y: auto;',
        },
      });
      flushSync();
      await flushMicrotasks();

      const scroll = getTestId('scroll');
      const input = getTestId('input');
      let geometryTick = 0;
      Object.defineProperties(scroll, {
        clientHeight: { configurable: true, value: 420 },
        scrollHeight: { configurable: true, value: 1200 },
      });
      scroll.getBoundingClientRect = () => {
        geometryTick += 1;
        const top = geometryTick % 2 === 0 ? 100 : 200;
        return {
          top,
          bottom: top + 300,
          height: 300,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: top,
          toJSON: () => {},
        } as DOMRect;
      };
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
      const scrollToSpy = vi.fn();
      scroll.scrollTo = scrollToSpy as unknown as typeof scroll.scrollTo;

      input.focus();
      for (let index = 0; index < 65; index += 1) {
        vi.advanceTimersToNextFrame();
      }

      expect(scrollToSpy).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
      resetAnimationFrameScheduler();
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('realigns a tapped field in the scrollable body when the keyboard is already open for a field outside it', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'content-textarea-and-footer',
          open: true,
          modal: false,
          scrollStyle: 'height: 420px; overflow-y: auto;',
        },
      });
      flushSync();
      await flushMicrotasks();

      const scroll = getTestId('scroll');
      const textarea = getTestId('textarea');
      const footerInput = getTestId('footer-input');

      Object.defineProperties(scroll, {
        clientHeight: { configurable: true, value: 420 },
        scrollHeight: { configurable: true, value: 1200 },
      });
      let scrollBottom = 380;
      scroll.getBoundingClientRect = () =>
        ({
          top: 100,
          bottom: scrollBottom,
          height: scrollBottom - 100,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: 100,
          toJSON: () => {},
        }) as DOMRect;
      textarea.getBoundingClientRect = () => {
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
      footerInput.focus();
      visualViewport.resize(keyboardViewportHeight);

      const originalElementFromPoint = document.elementFromPoint;
      document.elementFromPoint = () => textarea;

      try {
        dispatchTouchStart(textarea, [{ clientX: 24, clientY: 300 }]);
        textarea.dispatchEvent(createNativeTouchEnd(textarea, { clientX: 24, clientY: 300 }));
        await flushMicrotasks();

        expect(document.activeElement).toBe(textarea);

        await expect.poll(() => scroll.scrollTop).toBe(430);

        scrollBottom = 480;

        await expect
          .poll(() => {
            const scrollRect = scroll.getBoundingClientRect();
            const textareaRect = textarea.getBoundingClientRect();
            const textareaCenter = (textareaRect.top + textareaRect.bottom) / 2;
            const visibleCenter =
              (scrollRect.top + Math.min(scrollRect.bottom, keyboardViewportHeight)) / 2;
            return Math.abs(textareaCenter - visibleCenter);
          })
          .toBeLessThanOrEqual(0.5);
      } finally {
        document.elementFromPoint = originalElementFromPoint;
      }
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('does not blur and re-focus for focus changes while the keyboard is closed', async () => {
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

      const blurSpy = vi.spyOn(second, 'blur');
      const focusSpy = vi.spyOn(second, 'focus');

      try {
        second.focus();

        expect(blurSpy).not.toHaveBeenCalled();
        expect(focusSpy).toHaveBeenCalledTimes(1);
        expect(document.activeElement).toBe(second);
      } finally {
        blurSpy.mockRestore();
        focusSpy.mockRestore();
      }
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('restores the page scroll position when a modal drawer page scrolls while the keyboard is open', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);
    const originalScrollYDescriptor = Object.getOwnPropertyDescriptor(window, 'scrollY');

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'simple-input',
          open: true,
          modal: true,
        },
      });
      flushSync();
      await flushMicrotasks();

      const input = getTestId('input');

      input.focus();
      visualViewport.resize(500);

      const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

      try {
        Object.defineProperty(window, 'scrollY', { configurable: true, value: 120 });
        window.dispatchEvent(new Event('scroll'));

        expect(scrollToSpy).toHaveBeenCalledWith({ left: 0, top: 0, behavior: 'instant' });
      } finally {
        scrollToSpy.mockRestore();
        if (originalScrollYDescriptor) {
          Object.defineProperty(window, 'scrollY', originalScrollYDescriptor);
        }
      }
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('does not restore the page scroll position for a non-modal drawer', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);
    const originalScrollYDescriptor = Object.getOwnPropertyDescriptor(window, 'scrollY');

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
      visualViewport.resize(500);

      const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

      try {
        Object.defineProperty(window, 'scrollY', { configurable: true, value: 120 });
        window.dispatchEvent(new Event('scroll'));

        expect(scrollToSpy).not.toHaveBeenCalled();
      } finally {
        scrollToSpy.mockRestore();
        if (originalScrollYDescriptor) {
          Object.defineProperty(window, 'scrollY', originalScrollYDescriptor);
        }
      }
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('does not treat a small visual viewport reduction as the software keyboard', async () => {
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

      const viewport = getTestId('viewport');
      const scroll = getTestId('scroll');
      const input = getTestId('input');

      Object.defineProperties(scroll, {
        clientHeight: { configurable: true, value: 420 },
        scrollHeight: { configurable: true, value: 1200 },
      });

      input.focus();
      visualViewport.resize(750);

      await expect
        .poll(() => viewport.style.getPropertyValue('--drawer-keyboard-inset'))
        .toBe('0px');
      expect(scroll.style.paddingBottom).toBe('20px');
      expect(scroll.style.overflowAnchor).toBe('');
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('computes the keyboard inset from a non-zero visual viewport offset', async () => {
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
      const input = getTestId('input');

      input.focus();
      visualViewport.scroll(40, 500);

      await expect
        .poll(() => viewport.style.getPropertyValue('--drawer-keyboard-inset'))
        .toBe('260px');
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it.each(['explicit', 'implicit'] as const)(
    'preserves preventScroll after activating an %s label with no input focused',
    async (association) => {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'label-with-span',
          open: true,
          modal: false,
          initialFocus: false,
          labelAssociation: association,
        },
      });
      flushSync();
      await flushMicrotasks();

      const label = getTestId('label');
      const input = getTestId('input');
      const labelText = getTestId('label-text');
      expect(document.activeElement).not.toBe(input);

      const focusSpy = vi.spyOn(input, 'focus');
      const onFocus = vi.fn();
      const onBlur = vi.fn();
      input.addEventListener('focus', onFocus);
      input.addEventListener('blur', onBlur);
      const inputClickEvents: MouseEvent[] = [];
      let focusCallsDuringActivation = 0;
      input.addEventListener('click', (clickEvent) => {
        inputClickEvents.push(clickEvent);
        focusCallsDuringActivation = focusSpy.mock.calls.length;
      });
      const labelClickEvents: MouseEvent[] = [];
      label.addEventListener('click', (clickEvent) => {
        if (clickEvent.target === labelText) {
          labelClickEvents.push(clickEvent);
        }
      });
      const originalElementFromPoint = document.elementFromPoint;
      document.elementFromPoint = () => labelText;

      try {
        dispatchTouchStart(labelText, [{ clientX: 24, clientY: 48 }]);

        const touchEnd = createNativeTouchEnd(labelText, { clientX: 24, clientY: 48 });
        labelText.dispatchEvent(touchEnd);
        await flushMicrotasks();

        expect(touchEnd.defaultPrevented).toBe(true);
        expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
        expect(labelClickEvents).toHaveLength(1);
        expect(labelClickEvents[0].clientX).toBe(24);
        expect(labelClickEvents[0].clientY).toBe(48);
        expect(labelClickEvents[0].detail).toBe(1);
        expect(labelClickEvents[0].defaultPrevented).toBe(false);
        expect(inputClickEvents).toHaveLength(1);
        expect(focusCallsDuringActivation).toBe(1);
        expect(focusSpy).toHaveBeenCalledTimes(2);
        expect(focusSpy).toHaveBeenLastCalledWith({ preventScroll: true });
        expect(onFocus).toHaveBeenCalledTimes(1);
        expect(onBlur).not.toHaveBeenCalled();
        expect(document.activeElement).toBe(input);
      } finally {
        document.elementFromPoint = originalElementFromPoint;
        focusSpy.mockRestore();
      }
    },
  );

  it('preserves a focus change from a label click handler', async () => {
    render(VirtualKeyboardDrawerHost, {
      props: {
        variant: 'label-with-other',
        open: true,
        modal: false,
        initialFocus: false,
      },
    });
    flushSync();
    await flushMicrotasks();

    const label = getTestId('label');
    const input = getTestId('input');
    const other = getTestId('other');
    label.addEventListener('click', (event) => {
      event.preventDefault();
      other.focus();
    });
    const focusSpy = vi.spyOn(input, 'focus');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => label;

    try {
      dispatchTouchStart(label, [{ clientX: 24, clientY: 48 }]);
      const touchEnd = createNativeTouchEnd(label, { clientX: 24, clientY: 48 });
      label.dispatchEvent(touchEnd);
      await flushMicrotasks();

      expect(document.activeElement).toBe(other);
      expect(focusSpy).toHaveBeenCalledTimes(1);
    } finally {
      document.elementFromPoint = originalElementFromPoint;
      focusSpy.mockRestore();
    }
  });

  it('focuses a contentEditable element on touchend', async () => {
    render(VirtualKeyboardDrawerHost, {
      props: {
        variant: 'contenteditable',
        open: true,
        modal: false,
      },
    });
    flushSync();
    await flushMicrotasks();

    const editor = getTestId('editor');
    const focusSpy = vi.spyOn(editor, 'focus');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => editor;

    try {
      dispatchTouchStart(editor, [{ clientX: 0, clientY: 0 }]);

      const touchEnd = createNativeTouchEnd(editor, { clientX: 0, clientY: 0 });
      editor.dispatchEvent(touchEnd);
      await flushMicrotasks();

      expect(touchEnd.defaultPrevented).toBe(true);
      expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
    } finally {
      document.elementFromPoint = originalElementFromPoint;
      focusSpy.mockRestore();
    }
  });

  it('focuses the editing host when tapping a nested element inside a contentEditable', async () => {
    render(VirtualKeyboardDrawerHost, {
      props: {
        variant: 'contenteditable-nested',
        open: true,
        modal: false,
      },
    });
    flushSync();
    await flushMicrotasks();

    const editor = getTestId('editor');
    const inner = getTestId('inner');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => inner;

    try {
      dispatchTouchStart(inner, [{ clientX: 0, clientY: 0 }]);

      const touchEnd = createNativeTouchEnd(inner, { clientX: 0, clientY: 0 });
      inner.dispatchEvent(touchEnd);
      await flushMicrotasks();

      expect(touchEnd.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(editor);
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('probes nearby points to resolve a keyboard input retargeted on touchend', async () => {
    render(VirtualKeyboardDrawerHost, {
      props: {
        variant: 'wrapper-input',
        open: true,
        modal: false,
      },
    });
    flushSync();
    await flushMicrotasks();

    const wrapper = getTestId('wrapper');
    const input = getTestId('input');
    const focusSpy = vi.spyOn(input, 'focus');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = ((_x: number, y: number) =>
      y === 16 ? input : wrapper) as typeof document.elementFromPoint;

    try {
      dispatchTouchStart(wrapper, [{ clientX: 0, clientY: 0 }]);

      const touchEnd = createNativeTouchEnd(wrapper, { clientX: 0, clientY: 0 });
      wrapper.dispatchEvent(touchEnd);
      await flushMicrotasks();

      expect(touchEnd.defaultPrevented).toBe(true);
      expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
    } finally {
      document.elementFromPoint = originalElementFromPoint;
      focusSpy.mockRestore();
    }
  });

  it('does not focus a keyboard input when the touch moves past the tap threshold', async () => {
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
      dispatchTouchMove(input, [{ clientX: 0, clientY: 80 }]);

      const touchEnd = createNativeTouchEnd(input, { clientX: 0, clientY: 80 });
      input.dispatchEvent(touchEnd);
      await flushMicrotasks();

      expect(touchEnd.defaultPrevented).toBe(false);
      expect(focusSpy).not.toHaveBeenCalled();

      dispatchTouchStart(input, [{ clientX: 0, clientY: 0 }]);
      dispatchTouchMove(input, [{ clientX: 0, clientY: 5 }]);

      const shortMoveTouchEnd = createNativeTouchEnd(input, { clientX: 0, clientY: 5 });
      input.dispatchEvent(shortMoveTouchEnd);
      await flushMicrotasks();

      expect(shortMoveTouchEnd.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(input);
    } finally {
      document.elementFromPoint = originalElementFromPoint;
      focusSpy.mockRestore();
    }
  });

  it('restores the previous scroll slack when focus moves to a different scroll container', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'two-scrollers',
          open: true,
          modal: false,
        },
      });
      flushSync();
      await flushMicrotasks();

      const scroll1 = getTestId('scroll1');
      const scroll2 = getTestId('scroll2');
      const input1 = getTestId('input1');
      const input2 = getTestId('input2');

      const rectFor = (top: number) => () =>
        ({
          top,
          bottom: top + 40,
          height: 40,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: top,
          toJSON: () => {},
        }) as DOMRect;

      for (const scroll of [scroll1, scroll2]) {
        Object.defineProperties(scroll, {
          clientHeight: { configurable: true, value: 200 },
          scrollHeight: { configurable: true, value: 800 },
        });
      }
      scroll1.getBoundingClientRect = rectFor(520);
      scroll2.getBoundingClientRect = rectFor(560);
      input1.getBoundingClientRect = rectFor(540);
      input2.getBoundingClientRect = rectFor(580);

      input1.focus();
      visualViewport.resize(500);

      await expect.poll(() => Number.parseFloat(scroll1.style.paddingBottom)).toBeGreaterThan(10);

      input2.focus();

      await expect.poll(() => Number.parseFloat(scroll2.style.paddingBottom)).toBeGreaterThan(10);
      expect(scroll1.style.paddingBottom).toBe('10px');
      expect(scroll1.style.overflowAnchor).toBe('');
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('does not steal a tap that lands on an interactive element near a keyboard input', async () => {
    render(VirtualKeyboardDrawerHost, {
      props: {
        variant: 'input-and-clear-button',
        open: true,
        modal: false,
      },
    });
    flushSync();
    await flushMicrotasks();

    const input = getTestId('input');
    const clear = getTestId('clear');
    const focusSpy = vi.spyOn(input, 'focus');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = ((x: number, y: number) =>
      x === 0 && y === 0 ? clear : input) as typeof document.elementFromPoint;

    try {
      dispatchTouchStart(clear, [{ clientX: 0, clientY: 0 }]);

      const touchEnd = createNativeTouchEnd(clear, { clientX: 0, clientY: 0 });
      clear.dispatchEvent(touchEnd);
      await flushMicrotasks();

      expect(touchEnd.defaultPrevented).toBe(false);
      expect(focusSpy).not.toHaveBeenCalled();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
      focusSpy.mockRestore();
    }
  });

  it('preserves native taps on keyboard inputs while pinch-zoomed', async () => {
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
      const focusSpy = vi.spyOn(input, 'focus');
      const originalElementFromPoint = document.elementFromPoint;
      document.elementFromPoint = () => input;

      visualViewport.setScale(1.5);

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

  it('restores slack from a removed scroll container before adjusting a new one', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(500);

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'two-scrollers-compact',
          open: true,
          modal: false,
          initialFocus: false,
        },
      });
      flushSync();
      await flushMicrotasks();

      const scroll1 = getTestId('scroll1');
      const scroll2 = getTestId('scroll2');
      const input1 = getTestId('input1');
      const input2 = getTestId('input2');
      const rect = (top: number, bottom: number) =>
        ({
          top,
          bottom,
          height: bottom - top,
          left: 0,
          right: 320,
          width: 320,
          x: 0,
          y: top,
          toJSON: () => {},
        }) as DOMRect;

      for (const scroll of [scroll1, scroll2]) {
        Object.defineProperties(scroll, {
          clientHeight: { configurable: true, value: 200 },
          scrollHeight: { configurable: true, value: 800 },
        });
        scroll.getBoundingClientRect = () => rect(300, 700);
      }
      input1.getBoundingClientRect = () => rect(620, 660);
      input2.getBoundingClientRect = () => rect(620, 660);

      input1.focus();
      visualViewport.resize(500);
      await expect.poll(() => Number.parseFloat(scroll1.style.paddingBottom)).toBeGreaterThan(10);

      Object.defineProperty(scroll1, 'isConnected', { configurable: true, value: false });
      input2.focus();

      await expect.poll(() => Number.parseFloat(scroll2.style.paddingBottom)).toBeGreaterThan(0);
      expect(scroll1.style.paddingBottom).toBe('10px');
      expect(scroll1.style.overflowAnchor).toBe('');
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('clears inset and slack when the focused field is removed', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(500);

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'div-single-input',
          open: true,
          modal: false,
          initialFocus: false,
          scrollStyle: 'overflow-y: auto; padding-bottom: 10px;',
        },
      });
      flushSync();
      await flushMicrotasks();

      const viewport = getTestId('viewport');
      const scroll = getTestId('scroll');
      const input = getTestId('input');
      Object.defineProperties(scroll, {
        clientHeight: { configurable: true, value: 200 },
        scrollHeight: { configurable: true, value: 800 },
      });
      scroll.getBoundingClientRect = () =>
        ({ top: 300, bottom: 700, left: 0, right: 320, width: 320, height: 400 }) as DOMRect;
      input.getBoundingClientRect = () =>
        ({ top: 620, bottom: 660, left: 0, right: 320, width: 320, height: 40 }) as DOMRect;

      input.focus();
      visualViewport.resize(500);
      await expect.poll(() => Number.parseFloat(scroll.style.paddingBottom)).toBeGreaterThan(10);

      const nativeContains = viewport.contains.bind(viewport);
      viewport.contains = (candidate) => (candidate === input ? false : nativeContains(candidate));
      visualViewport.resize(490);
      await flushAnimationFrames(2);

      expect(viewport.style.getPropertyValue('--drawer-keyboard-inset')).toBe('0px');
      expect(scroll.style.paddingBottom).toBe('10px');
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('captures an initially focused input without attempting an unnecessary page restore', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(500);
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'simple-input',
          open: true,
          modal: true,
          initialFocus: false,
          inputAutoFocus: true,
        },
      });
      flushSync();
      await flushMicrotasks();

      expect(document.activeElement).toBe(getTestId('input'));
      await expect
        .poll(() => getTestId('viewport').style.getPropertyValue('--drawer-keyboard-inset'))
        .toBe('300px');
      expect(scrollToSpy).not.toHaveBeenCalled();
    } finally {
      scrollToSpy.mockRestore();
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('ignores a directly captured touch target while a closed drawer remains mounted', async () => {
    const originalElementFromPoint = document.elementFromPoint;

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'direct-touch-target',
          defaultOpen: true,
          modal: false,
          initialFocus: false,
          onOpenChange(nextOpen: boolean, eventDetails: DrawerRootChangeEventDetails) {
            if (!nextOpen) {
              eventDetails.preventUnmountOnClose();
            }
          },
        },
      });
      flushSync();
      await flushMicrotasks();

      const input = getTestId('input');
      document.elementFromPoint = () => input;

      const closeButton = document.querySelector('button')!;
      closeButton.click();
      flushSync();
      await flushMicrotasks();

      await expect.poll(() => getTestId('popup').getAttribute('data-closed')).toBe('');

      dispatchTouchStart(input, [{ clientX: 0, clientY: 0 }]);
      dispatchTouchMove(input, []);
      input.dispatchEvent(createNativeTouchEnd(input, { clientX: 0, clientY: 0 }));

      expect(document.activeElement).not.toBe(input);
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('does not focus a lift-point target outside the drawer', async () => {
    render(VirtualKeyboardDrawerHost, {
      props: {
        variant: 'outside-and-inside-inputs',
        open: true,
        modal: false,
        initialFocus: false,
      },
    });
    flushSync();
    await flushMicrotasks();

    const inside = getTestId('inside');
    const outside = getTestId('outside');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => outside;

    try {
      dispatchTouchStart(inside, [{ clientX: 0, clientY: 0 }]);
      inside.dispatchEvent(createNativeTouchEnd(inside, { clientX: 0, clientY: 0 }));

      expect(document.activeElement).not.toBe(inside);
      expect(document.activeElement).not.toBe(outside);
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('falls back to the touch target when point lookup misses', async () => {
    render(VirtualKeyboardDrawerHost, {
      props: {
        variant: 'simple-input',
        open: true,
        modal: false,
        initialFocus: false,
      },
    });
    flushSync();
    await flushMicrotasks();

    const input = getTestId('input');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => null;

    try {
      dispatchTouchStart(input, [{ clientX: 0, clientY: 0 }]);
      const touchEnd = createNativeTouchEnd(input, { clientX: 0, clientY: 0 });
      input.dispatchEvent(touchEnd);

      expect(touchEnd.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(input);
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('uses the remaining touch and MouseEvent fallback for keyboard taps', async () => {
    render(VirtualKeyboardDrawerHost, {
      props: {
        variant: 'simple-input',
        open: true,
        modal: false,
        initialFocus: false,
      },
    });
    flushSync();
    await flushMicrotasks();

    const input = getTestId('input');
    const originalElementFromPoint = document.elementFromPoint;
    const pointerEventDescriptor = Object.getOwnPropertyDescriptor(window, 'PointerEvent');
    document.elementFromPoint = () => null;
    Object.defineProperty(window, 'PointerEvent', { configurable: true, value: undefined });

    try {
      dispatchTouchStart(input, [{ clientX: 10, clientY: 20 }]);
      const touchEnd = new Event('touchend', { bubbles: true, cancelable: true, composed: true });
      Object.defineProperties(touchEnd, {
        changedTouches: { configurable: true, value: [] },
        touches: {
          configurable: true,
          value: [createTouch(input, { clientX: 10, clientY: 20 })],
        },
      });
      input.dispatchEvent(touchEnd);

      expect(touchEnd.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(input);
    } finally {
      document.elementFromPoint = originalElementFromPoint;
      if (pointerEventDescriptor) {
        Object.defineProperty(window, 'PointerEvent', pointerEventDescriptor);
      }
    }
  });

  it('ignores a keyboard tap whose native target is not an element', async () => {
    render(VirtualKeyboardDrawerHost, {
      props: {
        variant: 'simple-input',
        open: true,
        modal: false,
        initialFocus: false,
      },
    });
    flushSync();
    await flushMicrotasks();

    const input = getTestId('input');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => null;

    try {
      dispatchTouchStart(input, [{ clientX: 10, clientY: 20 }]);
      const touchEnd = createNativeTouchEnd(input, { clientX: 10, clientY: 20 });
      touchEnd.composedPath = () => [window];
      input.dispatchEvent(touchEnd);

      expect(touchEnd.defaultPrevented).toBe(false);
      expect(document.activeElement).not.toBe(input);
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('ignores touchend without a lift coordinate', async () => {
    render(VirtualKeyboardDrawerHost, {
      props: {
        variant: 'simple-input',
        open: true,
        modal: false,
        initialFocus: false,
      },
    });
    flushSync();
    await flushMicrotasks();

    const input = getTestId('input');
    dispatchTouchStart(input, [{ clientX: 10, clientY: 20 }]);
    const touchEnd = new Event('touchend', { bubbles: true, cancelable: true, composed: true });
    Object.defineProperties(touchEnd, {
      changedTouches: { configurable: true, value: [] },
      touches: { configurable: true, value: [] },
    });
    input.dispatchEvent(touchEnd);
    await flushMicrotasks();

    expect(document.activeElement).not.toBe(input);
  });

  it('does not align inputs when visualViewport is unavailable', async () => {
    const originalDescriptor = Object.getOwnPropertyDescriptor(window, 'visualViewport');
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: undefined });

    try {
      render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'simple-input',
          open: true,
          modal: false,
          initialFocus: false,
        },
      });
      flushSync();
      await flushMicrotasks();

      getTestId('input').focus();
      await flushAnimationFrames(2);

      expect(getTestId('viewport').style.getPropertyValue('--drawer-keyboard-inset')).toBe('0px');
    } finally {
      if (originalDescriptor) {
        Object.defineProperty(window, 'visualViewport', originalDescriptor);
      }
    }
  });

  describe('layout viewport resized for the keyboard (Chrome on iOS)', () => {
    async function renderKeyboardDrawer() {
      const result = render(VirtualKeyboardDrawerHost, {
        props: {
          variant: 'content-bottom-input',
          open: true,
          modal: false,
          scrollStyle: 'height: 420px; overflow-y: auto; padding-bottom: 20px;',
        },
      });
      flushSync();
      await flushMicrotasks();
      return result;
    }

    function mockScrollGeometry(scroll: HTMLElement, input: HTMLElement) {
      Object.defineProperties(scroll, {
        clientHeight: { configurable: true, value: 380 },
        scrollHeight: { configurable: true, value: 1200 },
      });
      scroll.getBoundingClientRect = () => new DOMRect(0, 100, 320, 380);
      input.getBoundingClientRect = () => new DOMRect(0, 650 - scroll.scrollTop, 320, 40);
    }

    it('applies no keyboard inset or slack when the small viewport follows the keyboard', async () => {
      const innerHeight = mockResizableInnerHeight(800);
      const visualViewport = mockVisualViewport(800);
      const smallViewport = mockSmallViewportHeight(800);
      vi.useFakeTimers();
      resetAnimationFrameScheduler();

      try {
        await renderKeyboardDrawer();

        const viewport = getTestId('viewport');
        const scroll = getTestId('scroll');
        const input = getTestId('input');

        scroll.getBoundingClientRect = () => new DOMRect(0, window.innerHeight - 500, 320, 420);

        input.focus();
        smallViewport.set(500);
        visualViewport.resize(500);
        vi.advanceTimersToNextFrame();

        expect(viewport.style.getPropertyValue('--drawer-keyboard-inset')).toBe('0px');
        expect(scroll.style.paddingBottom).toBe('20px');

        innerHeight.resize(650);
        vi.advanceTimersToNextFrame();

        expect(viewport.style.getPropertyValue('--drawer-keyboard-inset')).toBe('0px');
        expect(scroll.style.paddingBottom).toBe('20px');
      } finally {
        vi.useRealTimers();
        resetAnimationFrameScheduler();
        smallViewport.restore();
        visualViewport.restore();
        innerHeight.restore();
      }
    });

    it('aligns the focused field once the layout viewport has shrunk to the visual viewport', async () => {
      const innerHeight = mockResizableInnerHeight(800);
      const visualViewport = mockVisualViewport(800);
      vi.useFakeTimers();
      resetAnimationFrameScheduler();

      try {
        await renderKeyboardDrawer();

        const viewport = getTestId('viewport');
        const scroll = getTestId('scroll');
        const input = getTestId('input');

        mockScrollGeometry(scroll, input);
        scroll.scrollTo = ((options?: ScrollToOptions | number) => {
          if (typeof options === 'object' && options !== null && options.top !== undefined) {
            scroll.scrollTop = options.top;
          }
        }) as typeof scroll.scrollTo;

        input.focus();
        scroll.scrollTop = 0;
        visualViewport.resize(500);
        vi.advanceTimersToNextFrame();

        innerHeight.resize(500);
        await vi.advanceTimersByTimeAsync(200);

        const inputRect = input.getBoundingClientRect();
        expect((inputRect.top + inputRect.bottom) / 2).toBeCloseTo((100 + 480) / 2, 0);
        expect(viewport.style.getPropertyValue('--drawer-keyboard-inset')).toBe('0px');
        expect(scroll.style.paddingBottom).toBe('20px');
      } finally {
        vi.useRealTimers();
        resetAnimationFrameScheduler();
        visualViewport.restore();
        innerHeight.restore();
      }
    });

    it('scrolls the focused field once the layout viewport reaches the visual viewport', async () => {
      const innerHeight = mockResizableInnerHeight(800);
      const visualViewport = mockVisualViewport(800);
      const smallViewport = mockSmallViewportHeight(800);
      vi.useFakeTimers();
      resetAnimationFrameScheduler();

      try {
        await renderKeyboardDrawer();

        const scroll = getTestId('scroll');
        const input = getTestId('input');

        mockScrollGeometry(scroll, input);
        const scrollToSpy = vi.spyOn(scroll, 'scrollTo').mockImplementation(() => {});

        input.focus();
        smallViewport.set(500);
        visualViewport.resize(500);
        vi.advanceTimersToNextFrame();

        innerHeight.resize(700);
        vi.advanceTimersToNextFrame();

        innerHeight.resize(600);
        vi.advanceTimersToNextFrame();
        vi.advanceTimersToNextFrame();
        vi.advanceTimersToNextFrame();
        expect(scrollToSpy).not.toHaveBeenCalled();

        innerHeight.resize(500);
        vi.advanceTimersToNextFrame();
        vi.advanceTimersToNextFrame();
        expect(scrollToSpy).toHaveBeenCalledTimes(1);
      } finally {
        vi.useRealTimers();
        resetAnimationFrameScheduler();
        smallViewport.restore();
        visualViewport.restore();
        innerHeight.restore();
      }
    });

    it('waits for the layout viewport to grow to a shorter keyboard before scrolling', async () => {
      const innerHeight = mockResizableInnerHeight(800);
      const visualViewport = mockVisualViewport(800);
      const smallViewport = mockSmallViewportHeight(800);
      vi.useFakeTimers();
      resetAnimationFrameScheduler();

      try {
        await renderKeyboardDrawer();

        const scroll = getTestId('scroll');
        const input = getTestId('input');

        mockScrollGeometry(scroll, input);
        const scrollToSpy = vi.spyOn(scroll, 'scrollTo').mockImplementation(() => {});

        input.focus();
        smallViewport.set(500);
        visualViewport.resize(500);
        vi.advanceTimersToNextFrame();

        innerHeight.resize(500);
        await vi.advanceTimersByTimeAsync(2000);
        expect(scrollToSpy).toHaveBeenCalledTimes(1);
        scrollToSpy.mockClear();

        smallViewport.set(540);
        visualViewport.resize(540);
        vi.advanceTimersToNextFrame();
        vi.advanceTimersToNextFrame();
        vi.advanceTimersToNextFrame();
        expect(scrollToSpy).not.toHaveBeenCalled();

        innerHeight.resize(540);
        vi.advanceTimersToNextFrame();
        vi.advanceTimersToNextFrame();
        expect(scrollToSpy).toHaveBeenCalledTimes(1);
      } finally {
        vi.useRealTimers();
        resetAnimationFrameScheduler();
        smallViewport.restore();
        visualViewport.restore();
        innerHeight.restore();
      }
    });

    it('does not treat a plain resize of both viewports as the software keyboard', async () => {
      const innerHeight = mockResizableInnerHeight(800);
      const visualViewport = mockVisualViewport(800);
      vi.useFakeTimers();
      resetAnimationFrameScheduler();

      try {
        await renderKeyboardDrawer();

        const viewport = getTestId('viewport');
        const scroll = getTestId('scroll');
        const input = getTestId('input');

        mockScrollGeometry(scroll, input);
        const scrollToSpy = vi.spyOn(scroll, 'scrollTo').mockImplementation(() => {});

        input.focus();
        await vi.advanceTimersByTimeAsync(100);

        visualViewport.resize(500);
        innerHeight.resize(500);
        await vi.advanceTimersByTimeAsync(200);

        expect(scrollToSpy).not.toHaveBeenCalled();
        expect(['', '0px']).toContain(viewport.style.getPropertyValue('--drawer-keyboard-inset'));
        expect(scroll.style.paddingBottom).toBe('20px');
      } finally {
        vi.useRealTimers();
        resetAnimationFrameScheduler();
        visualViewport.restore();
        innerHeight.restore();
      }
    });

    it('clears the keyboard inset and slack once the layout viewport catches up with the visual viewport', async () => {
      const innerHeight = mockResizableInnerHeight(800);
      const visualViewport = mockVisualViewport(800);
      vi.useFakeTimers();
      resetAnimationFrameScheduler();

      try {
        await renderKeyboardDrawer();

        const viewport = getTestId('viewport');
        const scroll = getTestId('scroll');
        const input = getTestId('input');

        let scrollBottom = 720;
        scroll.getBoundingClientRect = () => new DOMRect(0, scrollBottom - 420, 320, 420);

        input.focus();
        visualViewport.resize(500);
        await vi.advanceTimersByTimeAsync(2000);

        expect(viewport.style.getPropertyValue('--drawer-keyboard-inset')).toBe('300px');
        expect(scroll.style.paddingBottom).toBe('240px');

        scrollBottom = 480;
        innerHeight.resize(500);
        vi.advanceTimersToNextFrame();

        expect(viewport.style.getPropertyValue('--drawer-keyboard-inset')).toBe('0px');
        expect(scroll.style.paddingBottom).toBe('20px');
      } finally {
        vi.useRealTimers();
        resetAnimationFrameScheduler();
        visualViewport.restore();
        innerHeight.restore();
      }
    });

    it('preserves native taps while the keyboard is open and refocuses once it closes', async () => {
      const innerHeight = mockResizableInnerHeight(800);
      const visualViewport = mockVisualViewport(800);
      vi.useFakeTimers();
      resetAnimationFrameScheduler();

      try {
        await renderKeyboardDrawer();

        const input = getTestId('input');

        const tap = () => {
          dispatchTouchStart(input, [{ clientX: 0, clientY: 0 }]);
          const touchEnd = createNativeTouchEnd(input, { clientX: 0, clientY: 0 });
          input.dispatchEvent(touchEnd);
          return touchEnd;
        };

        input.focus();
        visualViewport.resize(500);
        vi.advanceTimersToNextFrame();

        innerHeight.resize(500);
        await vi.advanceTimersByTimeAsync(200);

        const focusSpy = vi.spyOn(input, 'focus');
        const originalElementFromPoint = document.elementFromPoint;
        document.elementFromPoint = () => input;

        try {
          expect(tap().defaultPrevented).toBe(false);
          expect(focusSpy).not.toHaveBeenCalled();

          visualViewport.resize(800);
          innerHeight.resize(800);
          await vi.advanceTimersByTimeAsync(200);

          expect(tap().defaultPrevented).toBe(true);
          expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
        } finally {
          document.elementFromPoint = originalElementFromPoint;
          focusSpy.mockRestore();
        }
      } finally {
        vi.useRealTimers();
        resetAnimationFrameScheduler();
        visualViewport.restore();
        innerHeight.restore();
      }
    });
  });
});
