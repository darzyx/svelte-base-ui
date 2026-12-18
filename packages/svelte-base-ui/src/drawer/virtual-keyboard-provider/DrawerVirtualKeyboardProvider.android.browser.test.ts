import { beforeAll, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { flushSync } from 'svelte';
import { resetAnimationFrameScheduler } from '../../utils/animationFrame.svelte.js';
import VirtualKeyboardAndroidHost from './__fixtures__/VirtualKeyboardAndroidHost.svelte';
import {
  createNativeTouchEnd,
  dispatchTouchStart,
  flushAnimationFrames,
  flushMicrotasks,
  getTestId,
  mockResizableInnerHeight,
  mockVisualViewport,
  mockWindowInnerHeight,
} from './__fixtures__/virtualKeyboardTestUtils.js';

const platformMock = vi.hoisted(() => ({ android: false }));

vi.mock('../../utils/platform/index.js', async () => {
  const actual = await vi.importActual<typeof import('../../utils/platform/index.js')>(
    '../../utils/platform/index.js',
  );
  return {
    ...actual,
    platform: {
      ...actual.platform,
      os: {
        ...actual.platform.os,
        get android() {
          return platformMock.android;
        },
      },
    },
  };
});

describe('<Drawer.VirtualKeyboardProvider /> — iOS 27 & Android keyboard behavior', () => {
  beforeAll(async () => {
    await page.viewport(1280, 800);
  });

  // Visible band above a 500px keyboard: [300, 500].
  async function renderAlignmentDrawer(inputTop: number, textareaHeight?: number) {
    const inputHeight = textareaHeight ?? 40;
    render(VirtualKeyboardAndroidHost, {
      props: {
        variant: 'alignment',
        textarea: textareaHeight !== undefined,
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
      const top = inputTop - scroll.scrollTop;
      return {
        top,
        bottom: top + inputHeight,
        height: inputHeight,
        left: 0,
        right: 320,
        width: 320,
        x: 0,
        y: top,
        toJSON: () => {},
      } as DOMRect;
    };

    return { scroll, input };
  }

  it('refocuses an already-focused input twice when the keyboard is closed (iOS 27 reopen)', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);

    try {
      render(VirtualKeyboardAndroidHost, { props: { variant: 'single-input' } });
      flushSync();
      await flushMicrotasks();

      const input = getTestId('input');
      input.focus();
      flushSync();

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
        expect(focusSpy).toHaveBeenCalledTimes(2);
        expect(focusSpy).toHaveBeenLastCalledWith({ preventScroll: true });
        expect(document.activeElement).toBe(input);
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

  it('refocuses a tapped input after focus moves from another input while the keyboard is closed', async () => {
    const restoreInnerHeight = mockWindowInnerHeight(800);
    const visualViewport = mockVisualViewport(800);

    try {
      render(VirtualKeyboardAndroidHost, { props: { variant: 'two-inputs' } });
      flushSync();
      await flushMicrotasks();

      const first = getTestId('first');
      const second = getTestId('second');

      first.focus();
      flushSync();

      const focusSpy = vi.spyOn(second, 'focus');
      const onFocus = vi.fn();
      second.addEventListener('focus', onFocus);
      const focusedDuringCall: boolean[] = [];
      focusSpy.mockImplementation(function focus(this: HTMLElement, options?: FocusOptions) {
        focusedDuringCall.push(document.activeElement === second);
        HTMLElement.prototype.focus.call(this, options);
      });
      const originalElementFromPoint = document.elementFromPoint;
      document.elementFromPoint = () => second;

      try {
        dispatchTouchStart(second, [{ clientX: 0, clientY: 0 }]);
        const touchEnd = createNativeTouchEnd(second, { clientX: 0, clientY: 0 });
        second.dispatchEvent(touchEnd);
        await flushMicrotasks();

        expect(touchEnd.defaultPrevented).toBe(true);
        expect(focusedDuringCall).toEqual([false, true]);
        expect(focusSpy).toHaveBeenLastCalledWith({ preventScroll: true });
        expect(onFocus).toHaveBeenCalledTimes(1);
        expect(document.activeElement).toBe(second);
      } finally {
        document.elementFromPoint = originalElementFromPoint;
        focusSpy.mockRestore();
      }
    } finally {
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  it('preserves native taps on an already-focused keyboard input on Android when no keyboard is detected', async () => {
    platformMock.android = true;
    const restoreInnerHeight = mockWindowInnerHeight(500);
    const visualViewport = mockVisualViewport(500);

    try {
      render(VirtualKeyboardAndroidHost, { props: { variant: 'single-input' } });
      flushSync();
      await flushMicrotasks();

      const input = getTestId('input');
      input.focus();
      flushSync();

      const focusSpy = vi.spyOn(input, 'focus');
      const blurSpy = vi.spyOn(input, 'blur');
      const originalElementFromPoint = document.elementFromPoint;
      document.elementFromPoint = () => input;

      try {
        dispatchTouchStart(input, [{ clientX: 0, clientY: 0 }]);
        const touchEnd = createNativeTouchEnd(input, { clientX: 0, clientY: 0 });
        input.dispatchEvent(touchEnd);
        await flushMicrotasks();

        expect(touchEnd.defaultPrevented).toBe(false);
        expect(blurSpy).not.toHaveBeenCalled();
        expect(focusSpy).not.toHaveBeenCalled();
      } finally {
        document.elementFromPoint = originalElementFromPoint;
        blurSpy.mockRestore();
        focusSpy.mockRestore();
      }
    } finally {
      platformMock.android = false;
      visualViewport.restore();
      restoreInnerHeight();
    }
  });

  describe('alignment on Android', () => {
    it.each([
      { name: 'leaves a visible field in place on Android', android: true, expected: [] },
      { name: 'centers a visible field elsewhere', android: false, expected: [50] },
      {
        name: 'reveals a covered field by the minimum distance on Android',
        android: true,
        inputTop: 650,
        expected: [206],
      },
      { name: 'centers a covered field elsewhere', android: false, inputTop: 650, expected: [270] },
      {
        name: 'leaves a tall textarea that fits the visible band in place on Android',
        android: true,
        inputTop: 320,
        textareaHeight: 175,
        expected: [],
      },
      {
        name: 'reveals a covered tall textarea without hiding its bottom on Android',
        android: true,
        inputTop: 350,
        textareaHeight: 190,
        expected: [45],
      },
      {
        name: 'aligns the top of a textarea taller than the visible band on Android',
        android: true,
        inputTop: 350,
        textareaHeight: 300,
        expected: [50],
      },
    ])('$name', async ({ android, inputTop = 430, textareaHeight, expected }) => {
      platformMock.android = android;
      const restoreInnerHeight = mockWindowInnerHeight(800);
      const visualViewport = mockVisualViewport(800);

      try {
        const { scroll, input } = await renderAlignmentDrawer(inputTop, textareaHeight);
        const scrollToSpy = vi.fn((options?: ScrollToOptions | number) => {
          if (typeof options === 'object' && options !== null && options.top !== undefined) {
            scroll.scrollTop = options.top;
          }
        });
        scroll.scrollTo = scrollToSpy as unknown as typeof scroll.scrollTo;
        expect(scroll.scrollTop).toBe(0);

        input.focus({ preventScroll: true });
        visualViewport.resize(500);
        await flushAnimationFrames(10);

        expect(scrollToSpy.mock.calls.map(([options]) => (options as ScrollToOptions).top)).toEqual(
          expected,
        );
      } finally {
        platformMock.android = false;
        visualViewport.restore();
        restoreInnerHeight();
      }
    });

    it('re-issues a canceled alignment scroll within a few frames', async () => {
      platformMock.android = true;
      const restoreInnerHeight = mockWindowInnerHeight(800);
      const visualViewport = mockVisualViewport(800);
      vi.useFakeTimers();
      resetAnimationFrameScheduler();

      try {
        const { scroll, input } = await renderAlignmentDrawer(650);
        const scrollToSpy = vi.fn();
        scroll.scrollTo = scrollToSpy as unknown as typeof scroll.scrollTo;
        expect(scroll.scrollTop).toBe(0);

        input.focus({ preventScroll: true });
        visualViewport.resize(500);
        vi.advanceTimersToNextFrame();
        vi.advanceTimersToNextFrame();
        expect(scrollToSpy).toHaveBeenCalledTimes(1);

        for (let i = 0; i < 4; i += 1) {
          vi.advanceTimersToNextFrame();
        }
        expect(scrollToSpy).toHaveBeenCalledTimes(2);
        expect(scrollToSpy).toHaveBeenLastCalledWith(expect.objectContaining({ top: 206 }));
      } finally {
        vi.useRealTimers();
        resetAnimationFrameScheduler();
        platformMock.android = false;
        visualViewport.restore();
        restoreInnerHeight();
      }
    });

    it.each([
      {
        name: 'reveals a covered field when the keyboard shrinks the layout viewport on Android',
        android: true,
        expected: [206],
      },
      {
        name: 'does not treat a shrinking layout viewport as the keyboard elsewhere',
        android: false,
        expected: [],
      },
    ])('$name', async ({ android, expected }) => {
      platformMock.android = android;
      const innerHeight = mockResizableInnerHeight(800);
      const visualViewport = mockVisualViewport(800);

      try {
        const { scroll, input } = await renderAlignmentDrawer(650);
        const scrollToSpy = vi.fn((options?: ScrollToOptions | number) => {
          if (typeof options === 'object' && options !== null && options.top !== undefined) {
            scroll.scrollTop = options.top;
          }
        });
        scroll.scrollTo = scrollToSpy as unknown as typeof scroll.scrollTo;
        expect(scroll.scrollTop).toBe(0);

        input.focus({ preventScroll: true });
        innerHeight.resize(500);
        visualViewport.resize(500);
        await flushAnimationFrames(10);

        expect(scrollToSpy.mock.calls.map(([options]) => (options as ScrollToOptions).top)).toEqual(
          expected,
        );
      } finally {
        platformMock.android = false;
        visualViewport.restore();
        innerHeight.restore();
      }
    });

    it.each([
      { name: 'adds no scroll slack for a sub-pixel overlap', bottom: 500.4, expected: '' },
      { name: 'adds scroll slack for an overlap above a pixel', bottom: 502, expected: '18px' },
    ])('$name', async ({ bottom, expected }) => {
      platformMock.android = true;
      const innerHeight = mockResizableInnerHeight(800);
      const visualViewport = mockVisualViewport(800);

      try {
        const { scroll, input } = await renderAlignmentDrawer(430);
        scroll.getBoundingClientRect = () =>
          ({
            top: bottom - 420,
            bottom,
            height: 420,
            left: 0,
            right: 320,
            width: 320,
            x: 0,
            y: bottom - 420,
            toJSON: () => {},
          }) as DOMRect;
        expect(scroll.style.paddingBottom).toBe('');

        input.focus({ preventScroll: true });
        innerHeight.resize(500);
        visualViewport.resize(500);
        await flushAnimationFrames(10);

        expect(scroll.style.paddingBottom).toBe(expected);
      } finally {
        platformMock.android = false;
        visualViewport.restore();
        innerHeight.restore();
      }
    });

    it('does not treat a rotation as the keyboard on Android', async () => {
      platformMock.android = true;
      const innerHeight = mockResizableInnerHeight(800);
      const visualViewport = mockVisualViewport(800);
      const innerWidthDescriptor = Object.getOwnPropertyDescriptor(window, 'innerWidth');

      try {
        const { scroll, input } = await renderAlignmentDrawer(650);
        const scrollToSpy = vi.fn();
        scroll.scrollTo = scrollToSpy as unknown as typeof scroll.scrollTo;

        input.focus({ preventScroll: true });
        Object.defineProperty(window, 'innerWidth', {
          configurable: true,
          value: window.innerWidth + 400,
        });
        innerHeight.resize(500);
        visualViewport.resize(500);
        await flushAnimationFrames(10);

        expect(scrollToSpy).not.toHaveBeenCalled();
      } finally {
        platformMock.android = false;
        if (innerWidthDescriptor) {
          Object.defineProperty(window, 'innerWidth', innerWidthDescriptor);
        }
        visualViewport.restore();
        innerHeight.restore();
      }
    });
  });
});
