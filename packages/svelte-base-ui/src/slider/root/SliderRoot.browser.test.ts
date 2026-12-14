import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from 'vitest-browser-svelte';
import { flushSync, mount, unmount as unmountSvelte } from 'svelte';
import { platform } from '../../utils/platform/index.js';
import { REASONS } from '../../internals/reasons.js';
import type { SliderRootChangeEventDetails } from '../index.js';
import {
  dispatchPointerEvent,
  dispatchTouchEvent,
  getHorizontalSliderRect,
  makeRect,
} from '../utils/test-utils.js';
import SliderRootHost from './__fixtures__/SliderRootHost.svelte';

const isWebKit = platform.engine.webkit;
const isBlink = platform.engine.blink;
const hasTouch = typeof Touch !== 'undefined';

afterEach(() => {
  cleanup();
});

describe('<Slider.Root /> (browser)', () => {
  const pointerCaptureMethods = [
    'setPointerCapture',
    'hasPointerCapture',
    'releasePointerCapture',
  ] as const;
  const pointerCaptureDescriptors = pointerCaptureMethods.map((method) =>
    Object.getOwnPropertyDescriptor(Element.prototype, method),
  );

  beforeAll(() => {
    pointerCaptureMethods.forEach((method) => {
      Object.defineProperty(Element.prototype, method, {
        configurable: true,
        value: vi.fn(() => false),
      });
    });
  });

  afterAll(() => {
    pointerCaptureMethods.forEach((method, index) => {
      const descriptor = pointerCaptureDescriptors[index];
      if (descriptor) {
        Object.defineProperty(Element.prototype, method, descriptor);
      } else {
        Reflect.deleteProperty(Element.prototype, method);
      }
    });
  });

  it.skipIf(isWebKit || !hasTouch)(
    'should not break when initial value is out of range',
    async () => {
      const onValueChange = vi.fn();
      const screen = await render(SliderRootHost, {
        scenario: 'range',
        value: [19, 41],
        min: 20,
        max: 40,
        onValueChange,
      });

      const sliderControl = screen.getByTestId('control').element() as HTMLElement;
      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

      dispatchTouchEvent(sliderControl, 'touchstart', [{ identifier: 1, clientX: 100, clientY: 0 }]);
      dispatchTouchEvent(document.body, 'touchmove', [{ identifier: 1, clientX: 20, clientY: 0 }]);

      expect(document.querySelectorAll('input[type="range"]')).toHaveLength(2);
      expect(onValueChange).toHaveBeenLastCalledWith([24, 40], expect.anything());
    },
  );

  describe.skipIf(isWebKit || !hasTouch)('rtl', () => {
    it('should handle RTL', async () => {
      const handleValueChange = vi.fn((newValue: number | readonly number[]) => newValue);

      const screen = await render(SliderRootHost, {
        scenario: 'rtl-single',
        onValueChange: handleValueChange,
      });

      const sliderControl = screen.getByTestId('control').element() as HTMLElement;
      const sliderThumb = screen.getByTestId('thumb').element() as HTMLElement;
      expect(sliderThumb.style.insetInlineStart).toBe('30%');

      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

      dispatchTouchEvent(sliderControl, 'touchstart', [{ identifier: 1, clientX: 20, clientY: 0 }]);
      dispatchTouchEvent(document.body, 'touchmove', [{ identifier: 1, clientX: 22, clientY: 0 }]);

      expect(handleValueChange.mock.calls.length).toBe(2);
      expect(handleValueChange.mock.results[0]?.value).toBe(80);
      expect(handleValueChange.mock.results.at(-1)?.value).toBe(78);
    });
  });

  describe('prop: disabled', () => {
    it.skipIf(isWebKit || !hasTouch)(
      'should not respond to drag events after becoming disabled',
      async () => {
        const result = await render(SliderRootHost, { scenario: 'single', defaultValue: 0 });
        const sliderControl = result.getByTestId('control').element() as HTMLElement;
        vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

        dispatchTouchEvent(sliderControl, 'touchstart', [
          { identifier: 1, clientX: 21, clientY: 0 },
        ]);

        const thumb = document.querySelector<HTMLInputElement>('input[type="range"]')!;
        expect(thumb.getAttribute('aria-valuenow')).toBe('21');
        expect(document.activeElement).toBe(thumb);

        await result.rerender({ scenario: 'single', defaultValue: 0, disabled: true });
        expect(document.activeElement).not.toBe(thumb);

        dispatchTouchEvent(sliderControl, 'touchmove', [
          { identifier: 1, clientX: 30, clientY: 0 },
        ]);

        expect(thumb.getAttribute('aria-valuenow')).toBe('21');
      },
    );

    it.skipIf(isWebKit || !hasTouch)('should not respond to drag events if disabled', async () => {
      const screen = await render(SliderRootHost, {
        scenario: 'single',
        defaultValue: 21,
        disabled: true,
      });

      const thumb = document.querySelector<HTMLInputElement>('input[type="range"]')!;
      const sliderControl = screen.getByTestId('control').element() as HTMLElement;
      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

      dispatchTouchEvent(sliderControl, 'touchstart', [{ identifier: 1, clientX: 21, clientY: 0 }]);
      dispatchTouchEvent(document.body, 'touchmove', [{ identifier: 1, clientX: 30, clientY: 0 }]);
      dispatchTouchEvent(document.body, 'touchend', [{ identifier: 1, clientX: 30, clientY: 0 }]);

      expect(thumb.getAttribute('aria-valuenow')).toBe('21');
    });

    it.skipIf(isWebKit || !hasTouch)(
      'does not drag a disabled thumb with touch events',
      async () => {
        const handleValueChange = vi.fn();
        const screen = await render(SliderRootHost, {
          scenario: 'disabled-second-thumb',
          onValueChange: handleValueChange,
        });

        const control = screen.getByTestId('control').element() as HTMLElement;
        vi.spyOn(control, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

        const [enabledInput, disabledInput] = Array.from(
          document.querySelectorAll<HTMLInputElement>('input[type="range"]'),
        );
        expect(disabledInput?.disabled).toBe(true);

        dispatchTouchEvent(screen.getByTestId('thumb-1').element(), 'touchstart', [
          { identifier: 1, clientX: 80, clientY: 0 },
        ]);
        dispatchTouchEvent(document.body, 'touchmove', [{ identifier: 1, clientX: 40, clientY: 0 }]);
        dispatchTouchEvent(document.body, 'touchend', [{ identifier: 1, clientX: 40, clientY: 0 }]);

        expect(handleValueChange).not.toHaveBeenCalled();
        expect(enabledInput?.getAttribute('aria-valuenow')).toBe('20');
        expect(disabledInput?.getAttribute('aria-valuenow')).toBe('80');
      },
    );

    it('does not select a disabled thumb when pressing the track', async () => {
      const screen = await render(SliderRootHost, {
        scenario: 'disabled-second-thumb',
        thumbCollisionBehavior: 'none',
        style: { width: '1000px' },
      });

      const control = screen.getByTestId('control').element() as HTMLElement;
      vi.spyOn(control, 'getBoundingClientRect').mockImplementation(() =>
        getHorizontalSliderRect(1000),
      );

      const [, disabledInput] = Array.from(
        document.querySelectorAll<HTMLInputElement>('input[type="range"]'),
      );
      expect(disabledInput?.disabled).toBe(true);

      dispatchPointerEvent(control, 'pointerdown', { buttons: 1, clientX: 950 });
      dispatchPointerEvent(control, 'pointerup', { buttons: 1, clientX: 950 });

      expect(disabledInput?.getAttribute('aria-valuenow')).toBe('80');
    });
  });

  describe('prop: orientation', () => {
    it.skipIf(!/WebKit/.test(window.navigator.userAgent))(
      'does not set the orientation via appearance for WebKit browsers',
      async () => {
        await render(SliderRootHost, { scenario: 'single', orientation: 'vertical' });

        const slider = document.querySelector<HTMLInputElement>('input[type="range"]')!;
        expect(slider.tagName).toBe('INPUT');
        expect(slider.type).toBe('range');
        expect(getComputedStyle(slider).webkitAppearance).not.toBe('slider-vertical');
      },
    );

    it.skipIf(isWebKit || !hasTouch)('should report the right position', async () => {
      const handleValueChange = vi.fn();

      const screen = await render(SliderRootHost, {
        scenario: 'single',
        orientation: 'vertical',
        defaultValue: 20,
        onValueChange: handleValueChange,
      });

      const sliderControl = screen.getByTestId('control').element() as HTMLElement;
      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(() =>
        makeRect(0, 0, 10, 100),
      );

      dispatchTouchEvent(sliderControl, 'touchstart', [{ identifier: 1, clientX: 0, clientY: 20 }]);
      dispatchTouchEvent(document.body, 'touchmove', [{ identifier: 1, clientX: 0, clientY: 22 }]);

      expect(handleValueChange.mock.calls.length).toBe(2);
      expect(handleValueChange.mock.calls[0]?.[0]).toBe(80);
      expect(handleValueChange.mock.calls[1]?.[0]).toBe(78);
    });
  });

  describe('prop: step', () => {
    it.skipIf(isWebKit || !hasTouch)('should round value to step precision', async () => {
      const screen = await render(SliderRootHost, {
        scenario: 'single',
        defaultValue: 0.2,
        min: 0,
        max: 1,
        step: 0.1,
      });

      const slider = document.querySelector<HTMLInputElement>('input[type="range"]')!;
      slider.focus();

      const sliderControl = screen.getByTestId('control').element() as HTMLElement;
      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

      expect(slider.getAttribute('aria-valuenow')).toBe('0.2');

      dispatchTouchEvent(sliderControl, 'touchstart', [{ identifier: 1, clientX: 20, clientY: 0 }]);
      dispatchTouchEvent(document.body, 'touchmove', [{ identifier: 1, clientX: 80, clientY: 0 }]);
      expect(slider.getAttribute('aria-valuenow')).toBe('0.8');

      dispatchTouchEvent(document.body, 'touchmove', [{ identifier: 1, clientX: 40, clientY: 0 }]);
      expect(slider.getAttribute('aria-valuenow')).toBe('0.4');
    });

    it.skipIf(isWebKit || !hasTouch)(
      'should not fail to round value to step precision when step is very small',
      async () => {
        const screen = await render(SliderRootHost, {
          scenario: 'single',
          defaultValue: 0.00000002,
          min: 0,
          max: 0.0000001,
          step: 0.00000001,
        });

        const slider = document.querySelector<HTMLInputElement>('input[type="range"]')!;
        slider.focus();

        const sliderControl = screen.getByTestId('control').element() as HTMLElement;
        vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

        expect(slider.getAttribute('aria-valuenow')).toBe('2e-8');

        dispatchTouchEvent(sliderControl, 'touchstart', [
          { identifier: 1, clientX: 20, clientY: 0 },
        ]);
        dispatchTouchEvent(document.body, 'touchmove', [{ identifier: 1, clientX: 80, clientY: 0 }]);
        expect(slider.getAttribute('aria-valuenow')).toBe('8e-8');
      },
    );

    it.skipIf(isWebKit || !hasTouch)(
      'should not fail to round value to step precision when step is very small and negative',
      async () => {
        const screen = await render(SliderRootHost, {
          scenario: 'single',
          defaultValue: -0.00000002,
          min: -0.0000001,
          max: 0,
          step: 0.00000001,
        });

        const slider = document.querySelector<HTMLInputElement>('input[type="range"]')!;
        slider.focus();

        const sliderControl = screen.getByTestId('control').element() as HTMLElement;
        vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

        expect(slider.getAttribute('aria-valuenow')).toBe('-2e-8');

        dispatchTouchEvent(sliderControl, 'touchstart', [
          { identifier: 1, clientX: 80, clientY: 0 },
        ]);
        dispatchTouchEvent(document.body, 'touchmove', [{ identifier: 1, clientX: 20, clientY: 0 }]);
        expect(slider.getAttribute('aria-valuenow')).toBe('-8e-8');
      },
    );
  });

  describe('prop: max', () => {
    it.skipIf(isWebKit || !hasTouch)('should reach right edge value', async () => {
      const screen = await render(SliderRootHost, {
        scenario: 'single',
        defaultValue: 90,
        min: 6,
        max: 108,
        step: 10,
      });

      const sliderControl = screen.getByTestId('control').element() as HTMLElement;
      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

      const slider = document.querySelector<HTMLInputElement>('input[type="range"]')!;
      slider.focus();

      expect(slider.getAttribute('aria-valuenow')).toBe('90');

      dispatchTouchEvent(sliderControl, 'touchstart', [{ identifier: 1, clientX: 20, clientY: 0 }]);
      dispatchTouchEvent(document.body, 'touchmove', [{ identifier: 1, clientX: 100, clientY: 0 }]);
      expect(slider.getAttribute('aria-valuenow')).toBe('106');

      dispatchTouchEvent(document.body, 'touchmove', [{ identifier: 1, clientX: 200, clientY: 0 }]);
      expect(slider.getAttribute('aria-valuenow')).toBe('106');

      dispatchTouchEvent(document.body, 'touchmove', [{ identifier: 1, clientX: 50, clientY: 0 }]);
      expect(slider.getAttribute('aria-valuenow')).toBe('56');

      dispatchTouchEvent(document.body, 'touchmove', [
        { identifier: 1, clientX: -100, clientY: 0 },
      ]);
      expect(slider.getAttribute('aria-valuenow')).toBe('6');
    });
  });

  describe('prop: onValueCommitted', () => {
    it.skipIf(!hasTouch).each(['touch', 'pen'])(
      'commits a %s track tap',
      async (pointerType: string) => {
        const handleValueCommitted = vi.fn();

        const screen = await render(SliderRootHost, {
          scenario: 'controlled-tap',
          onValueCommitted: handleValueCommitted,
        });

        const sliderControl = screen.getByTestId('control').element() as HTMLElement;
        vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

        dispatchPointerEvent(sliderControl, 'pointerdown', {
          pointerType,
          pointerId: 1,
          buttons: 1,
          clientX: 50,
        });
        dispatchTouchEvent(sliderControl, 'touchstart', [
          { identifier: 1, clientX: 50, clientY: 0 },
        ]);
        dispatchPointerEvent(sliderControl, 'pointerup', {
          pointerType,
          pointerId: 1,
          clientX: 50,
        });
        dispatchTouchEvent(document.body, 'touchend', [{ identifier: 1, clientX: 50, clientY: 0 }]);

        expect(handleValueCommitted.mock.calls.length).toBe(1);
        expect(handleValueCommitted.mock.calls[0]?.[0]).toBe(50);
      },
    );

    it.skipIf(!isBlink)('commits a real touch track tap', async () => {
      const { cdp } = await import('vitest/browser');
      const handleValueCommitted = vi.fn();

      const screen = await render(SliderRootHost, {
        scenario: 'single',
        defaultValue: 0,
        style: { width: '200px', height: '20px' },
        onValueCommitted: handleValueCommitted,
      });

      const controlEl = screen.getByTestId('control').element() as HTMLElement;
      controlEl.style.width = '200px';
      controlEl.style.height = '20px';

      const rect = controlEl.getBoundingClientRect();
      const frameRect = window.frameElement?.getBoundingClientRect() ?? new DOMRect();
      const scale = frameRect.width / window.innerWidth || 1;
      const touchPoints = [
        {
          x: frameRect.left + (rect.left + rect.width / 2) * scale,
          y: frameRect.top + (rect.top + rect.height / 2) * scale,
        },
      ];

      const session = cdp() as unknown as {
        send: (method: string, params?: Record<string, unknown>) => Promise<unknown>;
      };
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints });
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

      await expect.poll(() => handleValueCommitted.mock.calls.length).toBe(1);
      expect(handleValueCommitted.mock.calls[0]?.[0]).toBe(50);
    });

    it.skipIf(!hasTouch)(
      'keeps tracking a touch drag with touch listeners after the browser cancels the pointer',
      async () => {
        const handleValueCommitted = vi.fn();

        const screen = await render(SliderRootHost, {
          scenario: 'single',
          defaultValue: 0,
          onValueCommitted: handleValueCommitted,
        });

        const sliderControl = screen.getByTestId('control').element() as HTMLElement;
        vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

        dispatchPointerEvent(sliderControl, 'pointerdown', {
          pointerType: 'touch',
          pointerId: 1,
          buttons: 1,
          clientX: 50,
        });
        dispatchTouchEvent(sliderControl, 'touchstart', [
          { identifier: 1, clientX: 50, clientY: 0 },
        ]);
        dispatchPointerEvent(sliderControl, 'pointercancel', {
          pointerType: 'touch',
          pointerId: 1,
        });
        dispatchTouchEvent(document.body, 'touchmove', [{ identifier: 1, clientX: 70, clientY: 0 }]);
        dispatchTouchEvent(document.body, 'touchend', [{ identifier: 1, clientX: 70, clientY: 0 }]);

        expect(handleValueCommitted.mock.calls.length).toBe(1);
        expect(handleValueCommitted.mock.calls[0]?.[0]).toBe(70);
      },
    );

    it.skipIf(!hasTouch).each(['mouse', 'pen', 'touch'])(
      'handles a touch press normally after a cancelled %s gesture',
      async (pointerType: string) => {
        const handleValueChange = vi.fn();
        const handleValueCommitted = vi.fn();
        let preventPointerDown = false;

        const screen = await render(SliderRootHost, {
          scenario: 'preventable-control',
          preventPointerDown: () => preventPointerDown,
          onValueChange: handleValueChange,
          onValueCommitted: handleValueCommitted,
        });

        const sliderControl = screen.getByTestId('control').element() as HTMLElement;
        vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

        dispatchPointerEvent(sliderControl, 'pointerdown', {
          pointerType,
          pointerId: 1,
          buttons: 1,
          clientX: 50,
        });
        if (pointerType === 'touch') {
          dispatchTouchEvent(sliderControl, 'touchstart', [
            { identifier: 1, clientX: 50, clientY: 0 },
          ]);
        }
        expect(handleValueChange.mock.calls.at(-1)?.[0]).toBe(50);
        dispatchPointerEvent(sliderControl, 'pointercancel', { pointerType, pointerId: 1 });
        if (pointerType === 'touch') {
          dispatchTouchEvent(document.body, 'touchcancel', [
            { identifier: 1, clientX: 50, clientY: 0 },
          ]);
        }

        handleValueCommitted.mockClear();

        preventPointerDown = true;
        dispatchPointerEvent(sliderControl, 'pointerdown', {
          pointerType: 'touch',
          pointerId: 2,
          buttons: 1,
          clientX: 30,
        });
        dispatchTouchEvent(sliderControl, 'touchstart', [
          { identifier: 2, clientX: 30, clientY: 0 },
        ]);
        expect(handleValueChange.mock.calls.at(-1)?.[0]).toBe(30);

        dispatchPointerEvent(sliderControl, 'pointerup', {
          pointerType: 'touch',
          pointerId: 2,
          clientX: 30,
        });
        dispatchTouchEvent(document.body, 'touchend', [{ identifier: 2, clientX: 30, clientY: 0 }]);
        expect(handleValueCommitted.mock.calls.length).toBe(1);
        expect(handleValueCommitted.mock.calls[0]?.[0]).toBe(30);
      },
    );

    it.skipIf(!hasTouch).each(['touch', 'pen'])(
      'does not change the value on a %s tap on the thumb',
      async (pointerType: string) => {
        const handleValueChange = vi.fn();

        const screen = await render(SliderRootHost, {
          scenario: 'single',
          defaultValue: 100,
          step: 3,
          onValueChange: handleValueChange,
        });

        const sliderControl = screen.getByTestId('control').element() as HTMLElement;
        const thumb = screen.getByTestId('thumb').element() as HTMLElement;

        vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);
        vi.spyOn(thumb, 'getBoundingClientRect').mockImplementation(() => makeRect(95, 0, 10, 10));

        dispatchPointerEvent(thumb, 'pointerdown', {
          pointerType,
          pointerId: 1,
          buttons: 1,
          clientX: 100,
        });
        dispatchTouchEvent(thumb, 'touchstart', [{ identifier: 1, clientX: 100, clientY: 0 }]);
        dispatchPointerEvent(thumb, 'pointerup', {
          pointerType,
          pointerId: 1,
          clientX: 100,
        });
        dispatchTouchEvent(document.body, 'touchend', [
          { identifier: 1, clientX: 100, clientY: 0 },
        ]);

        expect(handleValueChange.mock.calls.length).toBe(0);
      },
    );

    it('array value', async () => {
      const handleValueCommitted = vi.fn(
        (newValue: number | readonly number[], eventDetails: { reason: string }) => ({
          newValue,
          reason: eventDetails.reason,
        }),
      );

      const screen = await render(SliderRootHost, {
        scenario: 'range',
        onValueCommitted: handleValueCommitted,
        defaultValue: [10, 20],
      });

      const sliderControl = screen.getByTestId('control').element() as HTMLElement;
      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

      const [thumb1, thumb2] = Array.from(
        document.querySelectorAll<HTMLInputElement>('input[type="range"]'),
      );

      dispatchPointerEvent(thumb2!, 'pointerdown', { buttons: 1, clientX: 20 });
      dispatchPointerEvent(thumb2!, 'pointermove', { buttons: 1, clientX: 30 });
      expect(handleValueCommitted.mock.calls.length).toBe(0);

      dispatchPointerEvent(thumb2!, 'pointerup', { buttons: 1, clientX: 30 });
      expect(handleValueCommitted.mock.calls.length).toBe(1);
      expect(handleValueCommitted.mock.results.at(-1)?.value.reason).toBe(REASONS.drag);

      thumb1!.focus();
      thumb1!.value = '23';
      thumb1!.dispatchEvent(new Event('change', { bubbles: true }));
      flushSync();
      expect(handleValueCommitted.mock.calls.length).toBe(2);
      expect(handleValueCommitted.mock.results.at(-1)?.value.reason).toBe(REASONS.inputChange);
    });

    it('does not commit when thumb press leaves the value unchanged', async () => {
      const handleValueChange = vi.fn();
      const handleValueCommitted = vi.fn();

      const screen = await render(SliderRootHost, {
        scenario: 'single',
        defaultValue: 50,
        onValueChange: handleValueChange,
        onValueCommitted: handleValueCommitted,
      });

      const control = screen.getByTestId('control').element() as HTMLElement;
      const thumb = screen.getByTestId('thumb').element() as HTMLElement;

      vi.spyOn(control, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);
      vi.spyOn(thumb, 'getBoundingClientRect').mockImplementation(() => makeRect(50, 0, 0, 0));

      dispatchPointerEvent(thumb, 'pointerdown', { buttons: 1, clientX: 50 });
      dispatchPointerEvent(document.body, 'pointerup', { buttons: 1, clientX: 50 });

      expect(handleValueChange).not.toHaveBeenCalled();
      expect(handleValueCommitted).not.toHaveBeenCalled();
      expect(
        document.querySelector<HTMLInputElement>('input[type="range"]')?.getAttribute('aria-valuenow'),
      ).toBe('50');
    });

    it('does not commit a canceled track press', async () => {
      let cancel = false;
      const handleValueChange = vi.fn(
        (_value: number | readonly number[], details: SliderRootChangeEventDetails) => {
          if (cancel) {
            details.cancel();
          }
        },
      );
      const handleValueCommitted = vi.fn();

      const screen = await render(SliderRootHost, {
        scenario: 'single',
        defaultValue: 0,
        onValueChange: handleValueChange,
        onValueCommitted: handleValueCommitted,
      });

      const slider = document.querySelector<HTMLInputElement>('input[type="range"]')!;
      const sliderControl = screen.getByTestId('control').element() as HTMLElement;
      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

      dispatchPointerEvent(sliderControl, 'pointerdown', { buttons: 1, clientX: 10 });
      dispatchPointerEvent(sliderControl, 'pointerup', { buttons: 1, clientX: 10 });

      expect(handleValueCommitted).toHaveBeenCalledTimes(1);
      expect(handleValueCommitted.mock.calls[0]?.[0]).toBe(10);
      expect(slider.getAttribute('aria-valuenow')).toBe('10');

      cancel = true;
      handleValueChange.mockClear();
      handleValueCommitted.mockClear();

      dispatchPointerEvent(sliderControl, 'pointerdown', { buttons: 1, clientX: 20 });
      dispatchPointerEvent(sliderControl, 'pointerup', { buttons: 1, clientX: 20 });

      expect(handleValueChange).toHaveBeenCalledTimes(1);
      expect(handleValueChange.mock.calls[0]?.[0]).toBe(20);
      expect(handleValueCommitted).not.toHaveBeenCalled();
      expect(slider.getAttribute('aria-valuenow')).toBe('10');
    });

    it('does not commit a canceled drag', async () => {
      let cancel = false;
      const handleValueChange = vi.fn(
        (_value: number | readonly number[], details: SliderRootChangeEventDetails) => {
          if (cancel) {
            details.cancel();
          }
        },
      );
      const handleValueCommitted = vi.fn();

      const screen = await render(SliderRootHost, {
        scenario: 'single',
        defaultValue: 0,
        onValueChange: handleValueChange,
        onValueCommitted: handleValueCommitted,
      });

      const slider = document.querySelector<HTMLInputElement>('input[type="range"]')!;
      const thumb = screen.getByTestId('thumb').element() as HTMLElement;
      const sliderControl = screen.getByTestId('control').element() as HTMLElement;
      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

      dispatchPointerEvent(sliderControl, 'pointerdown', { buttons: 1, clientX: 10 });
      dispatchPointerEvent(sliderControl, 'pointerup', { buttons: 1, clientX: 10 });

      expect(handleValueCommitted).toHaveBeenCalledTimes(1);
      expect(handleValueCommitted.mock.calls[0]?.[0]).toBe(10);
      expect(slider.getAttribute('aria-valuenow')).toBe('10');

      vi.spyOn(thumb, 'getBoundingClientRect').mockImplementation(() => makeRect(10, 0, 0, 0));

      cancel = true;
      handleValueChange.mockClear();
      handleValueCommitted.mockClear();

      dispatchPointerEvent(thumb, 'pointerdown', { buttons: 1, clientX: 10 });
      dispatchPointerEvent(document.body, 'pointermove', { buttons: 1, clientX: 20 });
      dispatchPointerEvent(document.body, 'pointerup', { buttons: 1, clientX: 20 });

      expect(handleValueChange).toHaveBeenCalledTimes(1);
      expect(handleValueChange.mock.calls[0]?.[0]).toBe(20);
      expect(handleValueCommitted).not.toHaveBeenCalled();
      expect(slider.getAttribute('aria-valuenow')).toBe('10');
    });

    it('commits the last applied value when a later move is canceled', async () => {
      let cancel = false;
      const handleValueChange = vi.fn(
        (_value: number | readonly number[], details: SliderRootChangeEventDetails) => {
          if (cancel) {
            details.cancel();
          }
        },
      );
      const handleValueCommitted = vi.fn();

      const screen = await render(SliderRootHost, {
        scenario: 'single',
        defaultValue: 20,
        onValueChange: handleValueChange,
        onValueCommitted: handleValueCommitted,
      });

      const slider = document.querySelector<HTMLInputElement>('input[type="range"]')!;
      const thumb = screen.getByTestId('thumb').element() as HTMLElement;
      const sliderControl = screen.getByTestId('control').element() as HTMLElement;
      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);
      vi.spyOn(thumb, 'getBoundingClientRect').mockImplementation(() => makeRect(20, 0, 0, 0));

      dispatchPointerEvent(thumb, 'pointerdown', { buttons: 1, clientX: 20 });
      dispatchPointerEvent(document.body, 'pointermove', { buttons: 1, clientX: 40 });

      cancel = true;
      dispatchPointerEvent(document.body, 'pointermove', { buttons: 1, clientX: 60 });
      dispatchPointerEvent(document.body, 'pointerup', { buttons: 1, clientX: 60 });

      expect(handleValueChange).toHaveBeenCalledTimes(2);
      expect(handleValueCommitted).toHaveBeenCalledTimes(1);
      expect(handleValueCommitted.mock.calls[0]?.[0]).toBe(40);
      expect(slider.getAttribute('aria-valuenow')).toBe('40');
    });

    it('commits the last applied range value when a later move is canceled', async () => {
      let cancel = false;
      const handleValueChange = vi.fn(
        (_value: number | readonly number[], details: SliderRootChangeEventDetails) => {
          if (cancel) {
            details.cancel();
          }
        },
      );
      const handleValueCommitted = vi.fn();

      const screen = await render(SliderRootHost, {
        scenario: 'range',
        defaultValue: [20, 80],
        onValueChange: handleValueChange,
        onValueCommitted: handleValueCommitted,
      });

      const thumb = document.querySelectorAll<HTMLElement>('[data-testid="thumb"]')[0]!;
      const sliderControl = screen.getByTestId('control').element() as HTMLElement;
      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);
      vi.spyOn(thumb, 'getBoundingClientRect').mockImplementation(() => makeRect(20, 0, 0, 0));

      dispatchPointerEvent(thumb, 'pointerdown', { buttons: 1, clientX: 20 });
      dispatchPointerEvent(document.body, 'pointermove', { buttons: 1, clientX: 40 });

      cancel = true;
      dispatchPointerEvent(document.body, 'pointermove', { buttons: 1, clientX: 60 });
      dispatchPointerEvent(document.body, 'pointerup', { buttons: 1, clientX: 60 });

      const [slider1, slider2] = Array.from(
        document.querySelectorAll<HTMLInputElement>('input[type="range"]'),
      );

      expect(handleValueChange).toHaveBeenCalledTimes(2);
      expect(handleValueCommitted).toHaveBeenCalledTimes(1);
      expect(handleValueCommitted.mock.calls[0]?.[0]).toEqual([40, 80]);
      expect(slider1?.getAttribute('aria-valuenow')).toBe('40');
      expect(slider2?.getAttribute('aria-valuenow')).toBe('80');
    });
  });

  describe('events', () => {
    it('should call handlers', async () => {
      const handleValueChange = vi.fn();
      const handleValueCommitted = vi.fn();

      const screen = await render(SliderRootHost, {
        scenario: 'single',
        onValueChange: handleValueChange,
        onValueCommitted: handleValueCommitted,
        value: 0,
      });

      const sliderControl = screen.getByTestId('control').element() as HTMLElement;
      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);
      const slider = document.querySelector<HTMLInputElement>('input[type="range"]')!;

      dispatchPointerEvent(sliderControl, 'pointerdown', { buttons: 1, clientX: 10 });
      dispatchPointerEvent(sliderControl, 'pointerup', { buttons: 1, clientX: 10 });

      expect(handleValueChange.mock.calls.length).toBe(1);
      expect(handleValueChange.mock.calls[0]?.[0]).toBe(10);
      expect(handleValueChange.mock.calls[0]?.[1].activeThumbIndex).toBe(0);
      expect(handleValueCommitted.mock.calls.length).toBe(1);
      expect(handleValueCommitted.mock.calls[0]?.[0]).toBe(10);
      expect(handleValueCommitted.mock.calls[0]?.[1].reason).toBe(REASONS.trackPress);

      slider.focus();
      slider.value = '23';
      slider.dispatchEvent(new Event('change', { bubbles: true }));
      flushSync();

      expect(handleValueChange.mock.calls.length).toBe(2);
      expect(handleValueCommitted.mock.calls.length).toBe(2);
      expect(handleValueCommitted.mock.calls[1]?.[1].reason).toBe(REASONS.inputChange);
    });

    it.skipIf(isWebKit || !hasTouch)('should support touch events', async () => {
      const handleValueChange = vi.fn();

      const screen = await render(SliderRootHost, {
        scenario: 'range',
        defaultValue: [20, 30],
        style: { width: '100px' },
        onValueChange: handleValueChange,
      });

      const sliderControl = screen.getByTestId('control').element() as HTMLElement;
      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

      dispatchTouchEvent(sliderControl, 'touchstart', [{ identifier: 1, clientX: 20, clientY: 0 }]);
      dispatchTouchEvent(document.body, 'touchmove', [{ identifier: 1, clientX: 21, clientY: 0 }]);
      dispatchTouchEvent(document.body, 'touchend', [{ identifier: 1, clientX: 21, clientY: 0 }]);

      dispatchTouchEvent(sliderControl, 'touchstart', [{ identifier: 1, clientX: 21, clientY: 0 }]);
      dispatchTouchEvent(document.body, 'touchmove', [{ identifier: 1, clientX: 22, clientY: 0 }]);
      dispatchTouchEvent(document.body, 'touchend', [{ identifier: 1, clientX: 22, clientY: 0 }]);

      dispatchTouchEvent(sliderControl, 'touchstart', [{ identifier: 1, clientX: 22, clientY: 0 }]);
      dispatchTouchEvent(document.body, 'touchmove', [
        { identifier: 1, clientX: 22.1, clientY: 0 },
      ]);
      dispatchTouchEvent(document.body, 'touchend', [{ identifier: 1, clientX: 22.1, clientY: 0 }]);

      expect(handleValueChange.mock.calls.length).toBe(2);
      expect(handleValueChange.mock.calls[0]?.[0]).toEqual([21, 30]);
      expect(handleValueChange.mock.calls[1]?.[0]).toEqual([22, 30]);
    });

    it.skipIf(isWebKit || !hasTouch)(
      'should only listen to changes from the same touchpoint',
      async () => {
        const handleValueChange = vi.fn();
        const handleValueCommitted = vi.fn();

        const screen = await render(SliderRootHost, {
          scenario: 'single',
          onValueChange: handleValueChange,
          onValueCommitted: handleValueCommitted,
          value: 0,
        });

        const sliderControl = screen.getByTestId('control').element() as HTMLElement;
        vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

        dispatchTouchEvent(sliderControl, 'touchstart', [{ identifier: 1, clientX: 0, clientY: 0 }]);
        expect(handleValueChange.mock.calls.length).toBe(0);
        expect(handleValueCommitted.mock.calls.length).toBe(0);

        dispatchTouchEvent(document.body, 'touchstart', [
          { identifier: 2, clientX: 40, clientY: 0 },
        ]);
        expect(handleValueChange.mock.calls.length).toBe(0);
        expect(handleValueCommitted.mock.calls.length).toBe(0);

        dispatchTouchEvent(document.body, 'touchmove', [{ identifier: 1, clientX: 1, clientY: 0 }]);
        expect(handleValueChange.mock.calls.length).toBe(1);
        expect(handleValueCommitted.mock.calls.length).toBe(0);

        dispatchTouchEvent(document.body, 'touchmove', [
          { identifier: 2, clientX: 41, clientY: 0 },
        ]);
        expect(handleValueChange.mock.calls.length).toBe(1);
        expect(handleValueCommitted.mock.calls.length).toBe(0);

        dispatchTouchEvent(document.body, 'touchend', [{ identifier: 1, clientX: 2, clientY: 0 }]);
        expect(handleValueChange.mock.calls.length).toBe(1);
        expect(handleValueCommitted.mock.calls.length).toBe(1);
        expect(handleValueCommitted.mock.calls[0]?.[1].reason).toBe('drag');
      },
    );

    it.skipIf(isWebKit || !hasTouch)(
      'does not call onValueCommitted on outside taps after a touch interaction',
      async () => {
        const handleValueCommitted = vi.fn();

        const screen = await render(SliderRootHost, {
          scenario: 'single',
          defaultValue: 0,
          onValueCommitted: handleValueCommitted,
        });

        const sliderControl = screen.getByTestId('control').element() as HTMLElement;
        vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

        dispatchTouchEvent(sliderControl, 'touchstart', [{ identifier: 1, clientX: 5, clientY: 0 }]);
        dispatchTouchEvent(document.body, 'touchmove', [{ identifier: 1, clientX: 10, clientY: 0 }]);
        dispatchTouchEvent(document.body, 'touchend', [{ identifier: 1, clientX: 20, clientY: 0 }]);

        expect(handleValueCommitted.mock.calls.length).toBe(1);

        dispatchTouchEvent(document.body, 'touchstart', [
          { identifier: 2, clientX: 80, clientY: 50 },
        ]);
        dispatchTouchEvent(document.body, 'touchend', [
          { identifier: 2, clientX: 80, clientY: 50 },
        ]);

        expect(handleValueCommitted.mock.calls.length).toBe(1);
      },
    );

    it.skipIf(isWebKit || !hasTouch)(
      'removes the document touchend listener after a touch interaction',
      async () => {
        const screen = await render(SliderRootHost, { scenario: 'single', defaultValue: 0 });

        const sliderControl = screen.getByTestId('control').element() as HTMLElement;
        vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

        const addedListeners: EventListenerOrEventListenerObject[] = [];
        const removedListeners: EventListenerOrEventListenerObject[] = [];
        const originalAdd = document.addEventListener.bind(document);
        const originalRemove = document.removeEventListener.bind(document);
        const addEventListenerSpy = vi
          .spyOn(document, 'addEventListener')
          .mockImplementation((type, listener, options) => {
            if (type === 'touchend' && listener != null) {
              addedListeners.push(listener);
            }
            return originalAdd(type, listener, options);
          });
        const removeEventListenerSpy = vi
          .spyOn(document, 'removeEventListener')
          .mockImplementation((type, listener, options) => {
            if (type === 'touchend' && listener != null) {
              removedListeners.push(listener);
            }
            return originalRemove(type, listener, options);
          });

        try {
          dispatchTouchEvent(sliderControl, 'touchstart', [
            { identifier: 1, clientX: 5, clientY: 0 },
          ]);
          dispatchTouchEvent(document.body, 'touchmove', [
            { identifier: 1, clientX: 10, clientY: 0 },
          ]);
          dispatchTouchEvent(document.body, 'touchend', [
            { identifier: 1, clientX: 20, clientY: 0 },
          ]);

          expect(addedListeners.length).toBeGreaterThan(0);
          expect(addedListeners.every((listener) => removedListeners.includes(listener))).toBe(true);
        } finally {
          addEventListenerSpy.mockRestore();
          removeEventListenerSpy.mockRestore();
        }
      },
    );

    it('should hedge against a dropped mouseup event', async () => {
      const handleValueChange = vi.fn();

      const screen = await render(SliderRootHost, {
        scenario: 'single',
        onValueChange: handleValueChange,
        value: 0,
      });

      const sliderControl = screen.getByTestId('control').element() as HTMLElement;
      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

      dispatchPointerEvent(sliderControl, 'pointerdown', { buttons: 1, clientX: 1 });
      expect(handleValueChange.mock.calls.length).toBe(1);
      expect(handleValueChange.mock.calls[0]?.[0]).toBe(1);

      dispatchPointerEvent(document.body, 'pointermove', { buttons: 1, clientX: 10 });
      expect(handleValueChange.mock.calls.length).toBe(2);
      expect(handleValueChange.mock.calls[1]?.[0]).toBe(10);

      dispatchPointerEvent(document.body, 'pointermove', { buttons: 0, clientX: 11 });
      expect(handleValueChange.mock.calls.length).toBe(2);
    });

    it.skipIf(isWebKit || !hasTouch)('should focus the slider when touching', async () => {
      const screen = await render(SliderRootHost, { scenario: 'single', defaultValue: 30 });
      const slider = document.querySelector<HTMLInputElement>('input[type="range"]')!;
      const sliderControl = screen.getByTestId('control').element() as HTMLElement;
      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

      dispatchTouchEvent(sliderControl, 'touchstart', [{ identifier: 1, clientX: 0, clientY: 0 }]);

      expect(document.activeElement).toBe(slider);
    });

    it.skipIf(isWebKit || !hasTouch)(
      'should not override the event.target on touch events',
      async () => {
        const handleValueChange = vi.fn();
        const handleNativeEvent = vi.fn();
        const handleEvent = vi.fn();

        document.addEventListener('touchstart', handleNativeEvent);
        try {
          const screen = await render(SliderRootHost, {
            scenario: 'touch-target-wrapper',
            onValueChange: handleValueChange,
            onWrapperTouchStart: handleEvent,
          });
          const sliderControl = screen.getByTestId('control').element() as HTMLElement;
          vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(
            getHorizontalSliderRect,
          );

          dispatchTouchEvent(sliderControl, 'touchstart', [
            { identifier: 1, clientX: 0, clientY: 0 },
          ]);

          expect(handleValueChange.mock.calls.length).toBe(0);
          expect(handleNativeEvent.mock.calls.length).toBe(1);
          expect(handleNativeEvent.mock.calls[0]?.[0]).toHaveProperty('target', sliderControl);
          expect(handleEvent.mock.calls.length).toBe(1);
          expect(handleEvent.mock.calls[0]?.[0]).toHaveProperty('target', sliderControl);
        } finally {
          document.removeEventListener('touchstart', handleNativeEvent);
        }
      },
    );
  });

  describe.skipIf(isWebKit || !hasTouch)('dragging state', () => {
    it('should not apply data-dragging for click modality', async () => {
      const screen = await render(SliderRootHost, { scenario: 'single', defaultValue: 90 });

      const sliderControl = screen.getByTestId('control').element() as HTMLElement;
      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

      dispatchTouchEvent(sliderControl, 'touchstart', [{ identifier: 1, clientX: 20, clientY: 0 }]);
      dispatchTouchEvent(document.body, 'touchmove', [{ identifier: 1, clientX: 21, clientY: 0 }]);
      expect(sliderControl.hasAttribute('data-dragging')).toBe(false);
      dispatchTouchEvent(document.body, 'touchend', [{ identifier: 1, clientX: 0, clientY: 0 }]);
    });

    it('should apply data-dragging for dragging modality', async () => {
      const screen = await render(SliderRootHost, { scenario: 'single', defaultValue: 90 });

      const sliderControl = screen.getByTestId('control').element() as HTMLElement;
      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

      dispatchTouchEvent(sliderControl, 'touchstart', [{ identifier: 1, clientX: 20, clientY: 0 }]);
      dispatchTouchEvent(document.body, 'touchmove', [{ identifier: 1, clientX: 200, clientY: 0 }]);
      dispatchTouchEvent(document.body, 'touchmove', [{ identifier: 1, clientX: 200, clientY: 0 }]);

      expect(sliderControl.hasAttribute('data-dragging')).toBe(false);

      dispatchTouchEvent(document.body, 'touchmove', [{ identifier: 1, clientX: 200, clientY: 0 }]);

      expect(sliderControl.getAttribute('data-dragging')).toBe('');
      dispatchTouchEvent(document.body, 'touchend', [{ identifier: 1, clientX: 0, clientY: 0 }]);
      expect(sliderControl.hasAttribute('data-dragging')).toBe(false);
    });
  });

  describe('prop: onValueChange', () => {
    it('is called when clicking on the control', async () => {
      const handleValueChange = vi.fn();
      const screen = await render(SliderRootHost, {
        scenario: 'single',
        defaultValue: 50,
        onValueChange: handleValueChange,
      });

      const sliderControl = screen.getByTestId('control').element() as HTMLElement;
      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

      dispatchPointerEvent(sliderControl, 'pointerdown', { buttons: 1, clientX: 41 });

      expect(handleValueChange.mock.calls.length).toBe(1);
    });

    it.skipIf(isWebKit)(
      'shows :focus-visible after keyboard interaction following a pointer press',
      async () => {
        const screen = await render(SliderRootHost, { scenario: 'single', defaultValue: 40 });

        const sliderControl = screen.getByTestId('control').element() as HTMLElement;
        vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

        const slider = document.querySelector<HTMLInputElement>('input[type="range"]')!;

        dispatchPointerEvent(sliderControl, 'pointerdown', {
          pointerId: 1,
          pointerType: 'mouse',
          button: 0,
          buttons: 1,
          clientX: 40,
          clientY: 0,
        });

        await expect.poll(() => document.activeElement).toBe(slider);
        expect(slider.matches(':focus-visible')).toBe(false);

        slider.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        flushSync();

        await expect.poll(() => slider.matches(':focus-visible')).toBe(true);
      },
    );

    it('drags the intended thumb when 3 thumbs are present', async () => {
      const handleValueChange = vi.fn();

      const screen = await render(SliderRootHost, {
        scenario: 'multi',
        defaultValue: [10, 40, 60],
        min: 0,
        max: 100,
        onValueChange: handleValueChange,
      });

      const sliderControl = screen.getByTestId('control').element() as HTMLElement;
      const thirdThumb = document.querySelectorAll<HTMLElement>('[data-testid="thumb"]')[2]!;

      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);
      vi.spyOn(thirdThumb, 'getBoundingClientRect').mockImplementation(() =>
        makeRect(60, 0, 0, 0),
      );

      dispatchPointerEvent(thirdThumb, 'pointerdown', { pointerId: 1, buttons: 1, clientX: 60 });
      dispatchPointerEvent(document, 'pointermove', { pointerId: 1, buttons: 1, clientX: 80 });

      expect(handleValueChange.mock.calls.length).toBeGreaterThan(0);

      const [newValue] = handleValueChange.mock.lastCall ?? [];
      expect(handleValueChange.mock.lastCall?.[1].activeThumbIndex).toBe(2);
      expect(newValue[0]).toBe(10);
      expect(newValue[1]).toBe(40);
      expect(newValue[2]).not.toBe(60);
    });

    it.each(['thumb drag', 'track press'])(
      'keeps focus and the active index on the logical thumb after a swap from a %s',
      async (interaction: string) => {
        const handleValueChange = vi.fn();
        const handleValueCommitted = vi.fn();

        const screen = await render(SliderRootHost, {
          scenario: 'range',
          defaultValue: [20, 40],
          thumbCollisionBehavior: 'swap',
          onValueChange: handleValueChange,
          onValueCommitted: handleValueCommitted,
        });

        const control = screen.getByTestId('control').element() as HTMLElement;
        const thumbs = Array.from(document.querySelectorAll<HTMLElement>('[data-testid="thumb"]'));
        const inputs = Array.from(
          document.querySelectorAll<HTMLInputElement>('input[type="range"]'),
        );
        vi.spyOn(control, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);
        vi.spyOn(thumbs[0]!, 'getBoundingClientRect').mockImplementation(() =>
          makeRect(20, 0, 0, 0),
        );
        vi.spyOn(thumbs[1]!, 'getBoundingClientRect').mockImplementation(() =>
          makeRect(40, 0, 0, 0),
        );

        dispatchPointerEvent(interaction === 'thumb drag' ? thumbs[0]! : control, 'pointerdown', {
          pointerId: 1,
          buttons: 1,
          clientX: 20,
        });
        dispatchPointerEvent(document.body, 'pointermove', {
          pointerId: 1,
          buttons: 1,
          clientX: 70,
        });

        expect(document.activeElement).toBe(inputs[1]);
        expect(handleValueChange.mock.lastCall?.[0]).toEqual([40, 70]);
        expect(handleValueChange.mock.lastCall?.[1].activeThumbIndex).toBe(1);

        dispatchPointerEvent(document.body, 'pointerup', {
          pointerId: 1,
          buttons: 0,
          clientX: 70,
        });

        expect(handleValueCommitted).toHaveBeenCalledWith(
          [40, 70],
          expect.objectContaining({ reason: REASONS.drag }),
        );
      },
    );

    it('keeps the original pressed thumb after a canceled swap and commits the next accepted move', async () => {
      const handleValueChange = vi.fn(
        (value: number | readonly number[], details: SliderRootChangeEventDetails) => {
          if (Array.isArray(value) && value[1] === 70) {
            details.cancel();
          }
        },
      );
      const handleValueCommitted = vi.fn();

      const screen = await render(SliderRootHost, {
        scenario: 'range',
        defaultValue: [20, 40],
        thumbCollisionBehavior: 'swap',
        onValueChange: handleValueChange,
        onValueCommitted: handleValueCommitted,
      });

      const control = screen.getByTestId('control').element() as HTMLElement;
      const firstThumb = document.querySelectorAll<HTMLElement>('[data-testid="thumb"]')[0]!;
      const firstInput = document.querySelectorAll<HTMLInputElement>('input[type="range"]')[0]!;
      vi.spyOn(control, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);
      vi.spyOn(firstThumb, 'getBoundingClientRect').mockImplementation(() => makeRect(20, 0, 0, 0));

      firstInput.focus();
      dispatchPointerEvent(firstThumb, 'pointerdown', { pointerId: 1, buttons: 1, clientX: 20 });
      dispatchPointerEvent(document.body, 'pointermove', { pointerId: 1, buttons: 1, clientX: 70 });

      expect(document.activeElement).toBe(firstInput);
      expect(handleValueChange.mock.lastCall?.[1].activeThumbIndex).toBe(1);

      dispatchPointerEvent(document.body, 'pointermove', { pointerId: 1, buttons: 1, clientX: 30 });
      dispatchPointerEvent(document.body, 'pointerup', { pointerId: 1, buttons: 0, clientX: 30 });

      expect(handleValueChange.mock.lastCall?.[0]).toEqual([30, 40]);
      expect(handleValueChange.mock.lastCall?.[1].activeThumbIndex).toBe(0);
      expect(handleValueCommitted).toHaveBeenCalledWith(
        [30, 40],
        expect.objectContaining({ reason: REASONS.drag }),
      );
    });

    it('should fire only when the value changes', async () => {
      const handleValueChange = vi.fn();
      const screen = await render(SliderRootHost, {
        scenario: 'single',
        defaultValue: 20,
        onValueChange: handleValueChange,
      });

      const sliderControl = screen.getByTestId('control').element() as HTMLElement;
      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

      dispatchPointerEvent(sliderControl, 'pointerdown', { buttons: 1, clientX: 21 });
      dispatchPointerEvent(document.body, 'pointermove', { buttons: 1, clientX: 22 });
      dispatchPointerEvent(document.body, 'pointermove', { buttons: 1, clientX: 22 });

      expect(handleValueChange.mock.calls.length).toBe(2);
      expect(handleValueChange.mock.calls[0]?.[0]).toEqual(21);
      expect(handleValueChange.mock.calls[1]?.[0]).toEqual(22);
    });

    it.each([
      { name: 'readonly range', value: Object.freeze([2, 1]) },
      { name: 'range', value: [2, 1] },
    ] as Array<{ name: string; value: readonly number[] }>)(
      'is called even if the $name did not change',
      async ({ value }) => {
        const handleValueChange = vi.fn();

        const screen = await render(SliderRootHost, {
          scenario: 'range',
          min: 0,
          max: 5,
          onValueChange: handleValueChange,
          value,
          style: { width: '100px' },
        });

        const sliderControl = screen.getByTestId('control').element() as HTMLElement;
        vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

        dispatchPointerEvent(sliderControl, 'pointerdown', { buttons: 1, clientX: 41 });

        expect(handleValueChange.mock.calls.length).toBe(1);
        expect(handleValueChange.mock.calls[0]?.[0]).not.toBe(value);
        expect(handleValueChange.mock.calls[0]?.[0]).toEqual(
          value.slice().sort((a, b) => a - b),
        );
      },
    );

    it('should handle keyboard changes inside a shadow root', () => {
      const host = document.createElement('div');
      document.body.appendChild(host);
      const shadowRoot = host.attachShadow({ mode: 'open' });
      const container = document.createElement('div');
      shadowRoot.appendChild(container);

      const handleValueChange = vi.fn();
      const instance = mount(SliderRootHost, {
        target: container,
        props: {
          scenario: 'single',
          onValueChange: handleValueChange,
          name: 'shadow',
          value: 3,
        },
      });

      try {
        const slider = shadowRoot.querySelector<HTMLInputElement>('input[type="range"]');
        expect(slider).toBeTruthy();

        if (!slider) {
          return;
        }

        slider.focus();
        slider.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        flushSync();

        expect(handleValueChange).toHaveBeenCalledTimes(1);
      } finally {
        void unmountSvelte(instance);
        host.remove();
      }
    });

    it('onValueCommitted is called with the same value as the latest onValueChange when pointerUp occurs at a different location than onValueChange', async () => {
      const handleValueChange = vi.fn();
      const handleValueCommitted = vi.fn();

      const screen = await render(SliderRootHost, {
        scenario: 'single',
        onValueChange: handleValueChange,
        onValueCommitted: handleValueCommitted,
        defaultValue: 0,
      });

      const sliderControl = screen.getByTestId('control').element() as HTMLElement;
      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

      dispatchPointerEvent(sliderControl, 'pointerdown', { buttons: 1, clientX: 10 });
      dispatchPointerEvent(sliderControl, 'pointermove', { buttons: 1, clientX: 15 });
      dispatchPointerEvent(sliderControl, 'pointerup', { buttons: 1, clientX: 20 });

      expect(handleValueChange.mock.calls.length).toBe(2);
      expect(handleValueChange.mock.calls[0]?.[0]).toBe(10);
      expect(handleValueChange.mock.calls[1]?.[0]).toBe(15);
      expect(handleValueCommitted.mock.calls.length).toBe(1);
      expect(handleValueCommitted.mock.calls[0]?.[0]).toBe(15);
      expect(handleValueCommitted.mock.calls[0]?.[1].reason).toBe('drag');
    });
  });

  describe('Form > form submission', () => {
    it('should include the slider value', async () => {
      let submitted: FormDataEntryValue | null = null;
      const screen = await render(SliderRootHost, {
        scenario: 'form-submit-single',
        onSubmit: (event: SubmitEvent) => {
          event.preventDefault();
          const formData = new FormData(event.currentTarget as HTMLFormElement);
          submitted = formData.get('slider');
        },
      });

      await screen.getByRole('button', { name: 'Submit' }).click();
      expect(submitted).toBe('25');
    });

    it('should include range slider value', async () => {
      let submitted: FormDataEntryValue[] = [];
      const screen = await render(SliderRootHost, {
        scenario: 'form-submit-range',
        onSubmit: (event: SubmitEvent) => {
          event.preventDefault();
          const formData = new FormData(event.currentTarget as HTMLFormElement);
          submitted = formData.getAll('slider');
        },
      });

      await screen.getByRole('button', { name: 'Submit' }).click();
      expect(submitted).toEqual(['25', '50']);
    });

    it('submits clamped range slider values to onFormSubmit', async () => {
      const handleSubmit = vi.fn();

      const screen = await render(SliderRootHost, {
        scenario: 'form-submit-clamped-range',
        onFormSubmit: handleSubmit,
      });

      await screen.getByRole('button', { name: 'Submit' }).click();

      expect(handleSubmit).toHaveBeenCalledWith(
        { slider: [20, 40] },
        expect.objectContaining({ reason: 'none' }),
      );
    });

    it('submits a clamped single-thumb slider value to onFormSubmit', async () => {
      const handleSubmit = vi.fn();

      const screen = await render(SliderRootHost, {
        scenario: 'form-submit-clamped-single',
        onFormSubmit: handleSubmit,
      });

      await screen.getByRole('button', { name: 'Submit' }).click();

      expect(handleSubmit).toHaveBeenCalledWith(
        { slider: 20 },
        expect.objectContaining({ reason: 'none' }),
      );
    });

    it('submits to an external form when `form` is provided', async () => {
      let submitValue: FormDataEntryValue | null = null;

      const screen = await render(SliderRootHost, {
        scenario: 'form-submit-external',
        onSubmit: (event: SubmitEvent) => {
          event.preventDefault();
          const formData = new FormData(event.currentTarget as HTMLFormElement);
          submitValue = formData.get('slider');
        },
      });

      await screen.getByRole('button', { name: 'Submit' }).click();
      expect(submitValue).toBe('25');
    });
  });
});
