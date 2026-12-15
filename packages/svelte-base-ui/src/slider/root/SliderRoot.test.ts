import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Slider, type SliderRootChangeEventDetails } from '../index.js';
import { REASONS } from '../../internals/reasons.js';
import { describeConformance } from '../../test/describeConformance.js';
import type { TextDirection } from '../../direction-provider/index.js';
import type { Orientation } from '../../types/index.js';
import { getHorizontalSliderRect } from '../__fixtures__/test-utils.js';
import SliderRootHost from './__fixtures__/SliderRootHost.svelte';

const USD_NUMBER_FORMAT: Intl.NumberFormatOptions = {
  style: 'currency',
  currency: 'USD',
};

const ARROW_RIGHT = 'ArrowRight';
const ARROW_LEFT = 'ArrowLeft';
const ARROW_UP = 'ArrowUp';
const ARROW_DOWN = 'ArrowDown';
const HOME = 'Home';
const END = 'End';

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

describe('<Slider.Root />', () => {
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

  describeConformance(Slider.Root, () => ({
    componentProps: { defaultValue: 50 },
    refInstanceof: window.HTMLDivElement,
  }));

  it('warns when max is not greater than min', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      render(SliderRootHost, { scenario: 'single', defaultValue: 10, min: 10, max: 10 });
      expect(warnSpy).toHaveBeenCalledWith('Base UI: Slider `max` must be greater than `min`.');
    } finally {
      warnSpy.mockRestore();
    }
  });

  describe('ARIA attributes', () => {
    it('has the correct aria attributes', () => {
      render(SliderRootHost, { scenario: 'aria-labelledby' });

      const root = screen.getByTestId('root');
      const slider = screen.getByRole('slider');

      expect(slider.tagName).toBe('INPUT');
      expect(root).toHaveAttribute('aria-labelledby', 'labelId');
      expect(slider).toHaveAttribute('aria-valuenow', '30');
      expect(slider).toHaveAttribute('aria-orientation', 'horizontal');
      expect(slider).toHaveAttribute('aria-labelledby', 'labelId');
      expect(slider).toHaveAttribute('step', '1');
    });

    it('should update aria-valuenow', () => {
      render(SliderRootHost, { scenario: 'single', defaultValue: 50 });
      const slider = screen.getByRole('slider');

      slider.focus();

      fireEvent.change(slider, { target: { value: '51' } });
      expect(slider).toHaveAttribute('aria-valuenow', '51');

      fireEvent.keyDown(slider, { key: ARROW_RIGHT });
      expect(slider).toHaveAttribute('aria-valuenow', '52');
    });

    it('should set default aria-valuetext on range slider thumbs', () => {
      render(SliderRootHost, { scenario: 'range', defaultValue: [44, 50] });

      const [thumb1, thumb2] = screen.getAllByTestId('thumb');

      expect(thumb1?.querySelector('input')).toHaveAttribute('aria-valuetext', '44 start range');
      expect(thumb2?.querySelector('input')).toHaveAttribute('aria-valuetext', '50 end range');
    });
  });

  describe('prop: disabled', () => {
    it('should render data-disabled on all subcomponents', () => {
      render(SliderRootHost, { scenario: 'disabled-subcomponents' });

      const root = screen.getByTestId('root');
      const value = screen.getByTestId('value');
      const control = screen.getByTestId('control');
      const track = screen.getByTestId('track');
      const indicator = screen.getByTestId('indicator');
      const thumb = screen.getByTestId('thumb');

      [root, value, control, track, indicator, thumb].forEach((subcomponent) => {
        expect(subcomponent).toHaveAttribute('data-disabled', '');
      });
    });

    it('explicitly blurs the focused thumb when disabled', async () => {
      const { rerender } = render(SliderRootHost, { scenario: 'single', defaultValue: 30 });
      const input = screen.getByRole('slider');

      input.focus();
      expect(input).toHaveFocus();
      const blurSpy = vi.spyOn(input, 'blur');

      await rerender({ scenario: 'single', defaultValue: 30, disabled: true });

      expect(blurSpy).toHaveBeenCalled();
    });

    it('does not drag a thumb disabled via the `disabled` prop', () => {
      const handleValueChange = vi.fn();
      render(SliderRootHost, {
        scenario: 'disabled-second-thumb',
        onValueChange: handleValueChange,
      });

      const control = screen.getByTestId('control');
      vi.spyOn(control, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

      const disabledInput = screen.getByTestId('thumb-1').querySelector('input')!;
      expect(disabledInput).toBeDisabled();

      fireEvent.pointerDown(screen.getByTestId('thumb-1'), { buttons: 1, clientX: 80 });
      fireEvent.pointerMove(document.body, { buttons: 1, clientX: 40 });
      fireEvent.pointerUp(document.body, { buttons: 1, clientX: 40 });

      expect(handleValueChange).not.toHaveBeenCalled();
      expect(disabledInput).toHaveAttribute('aria-valuenow', '80');
    });

    it('does not change a single disabled thumb when pressing the track', () => {
      const handleValueChange = vi.fn();
      render(SliderRootHost, {
        scenario: 'disabled-single-thumb',
        onValueChange: handleValueChange,
      });

      const control = screen.getByTestId('control');
      vi.spyOn(control, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

      const input = screen.getByRole('slider');
      expect(input).toBeDisabled();

      fireEvent.pointerDown(control, { buttons: 1, clientX: 80 });
      fireEvent.pointerUp(control, { buttons: 1, clientX: 80 });

      expect(handleValueChange).not.toHaveBeenCalled();
      expect(input).toHaveAttribute('aria-valuenow', '20');
    });
  });

  describe('prop: orientation', () => {
    it('sets the `aria-orientation` attribute', () => {
      render(SliderRootHost, { scenario: 'single', orientation: 'vertical' });

      const sliderRoot = screen.getByRole('slider');
      expect(sliderRoot).toHaveAttribute('aria-orientation', 'vertical');
    });

    it('sets the data-orientation attribute', () => {
      render(SliderRootHost, { scenario: 'single' });

      const sliderRoot = screen.getByRole('group');
      expect(sliderRoot).toHaveAttribute('data-orientation', 'horizontal');
      const sliderControl = screen.getByTestId('control');
      expect(sliderControl).toHaveAttribute('data-orientation', 'horizontal');
      const sliderOutput = screen.getByTestId('value');
      expect(sliderOutput).toHaveAttribute('data-orientation', 'horizontal');
    });
  });

  describe('prop: step', () => {
    it('supports non-integer values', () => {
      render(SliderRootHost, { scenario: 'non-integer-three' });
      const [slider1, slider2, slider3] = screen.getAllByRole('slider');

      expect(slider1).toHaveAttribute('aria-valuenow', '51.1');
      expect(slider2).toHaveAttribute('aria-valuenow', '5e-8');
      expect(slider3).toHaveAttribute('aria-valuenow', '1e-7');
    });
  });

  describe('prop: max', () => {
    it('sets the max attribute on the input', () => {
      render(SliderRootHost, { scenario: 'single', defaultValue: 150, step: 100, max: 750 });
      expect(screen.getByRole('slider')).toHaveAttribute('max', '750');
    });

    it('should not go more than the max', async () => {
      const user = userEvent.setup();
      render(SliderRootHost, { scenario: 'single', defaultValue: 100, step: 100, max: 200 });

      const slider = screen.getByRole('slider');

      await user.keyboard('[Tab]');

      await user.keyboard(`[${ARROW_RIGHT}]`);
      expect(slider).toHaveAttribute('aria-valuenow', '200');
      await user.keyboard(`[${ARROW_RIGHT}]`);
      expect(slider).toHaveAttribute('aria-valuenow', '200');
    });
  });

  describe('prop: min', () => {
    it('sets the min attribute on the input', () => {
      render(SliderRootHost, {
        scenario: 'single',
        defaultValue: 150,
        step: 100,
        min: 150,
        max: 200,
      });
      expect(screen.getByRole('slider')).toHaveAttribute('min', '150');
    });

    it('should use min as the step origin', () => {
      render(SliderRootHost, {
        scenario: 'single',
        defaultValue: 150,
        step: 100,
        max: 750,
        min: 150,
      });

      const slider = screen.getByRole('slider');
      slider.focus();

      expect(slider).toHaveAttribute('aria-valuenow', '150');
    });

    it('should not go less than the min', async () => {
      const user = userEvent.setup();
      render(SliderRootHost, { scenario: 'single', defaultValue: 1, step: 1, min: 0 });
      const slider = screen.getByRole('slider');

      await user.keyboard('[Tab]');

      await user.keyboard(`[${ARROW_LEFT}]`);
      expect(slider).toHaveAttribute('aria-valuenow', '0');
      await user.keyboard(`[${ARROW_LEFT}]`);
      expect(slider).toHaveAttribute('aria-valuenow', '0');
    });

    it('clamps range values that fall outside the min and max bounds', () => {
      render(SliderRootHost, { scenario: 'range', defaultValue: [19, 41], min: 20, max: 40 });

      const thumbs = screen.getAllByRole('slider');
      expect(thumbs.map((thumb: HTMLElement) => thumb.getAttribute('aria-valuenow'))).toEqual([
        '20',
        '40',
      ]);
    });
  });

  describe('prop: minStepsBetweenValues', () => {
    it('should enforce a minimum difference between range slider values', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();

      render(SliderRootHost, {
        scenario: 'range',
        onValueChange: handleValueChange,
        defaultValue: [44, 50],
        step: 2,
        minStepsBetweenValues: 2,
      });

      await user.keyboard('[Tab]');

      await user.keyboard(`[${ARROW_UP}]`);
      expect(handleValueChange.mock.calls.length).toBe(1);
      expect(handleValueChange.mock.calls[0]?.[0]).toEqual([46, 50]);
      await user.keyboard(`[${ARROW_UP}]`);
      expect(handleValueChange.mock.calls.length).toBe(1);

      await user.keyboard('[Tab]');

      await user.keyboard(`[${ARROW_UP}]`);
      expect(handleValueChange.mock.calls.length).toBe(2);
      expect(handleValueChange.mock.calls[1]?.[0]).toEqual([46, 52]);
      await user.keyboard(`[${ARROW_DOWN}]`);
      await user.keyboard(`[${ARROW_DOWN}]`);
      expect(handleValueChange.mock.calls.length).toBe(3);
      expect(handleValueChange.mock.calls[2]?.[0]).toEqual([46, 50]);
    });
  });

  describe('prop: onValueCommitted', () => {
    it('single value', () => {
      const handleValueCommitted = vi.fn(
        (newValue: number | readonly number[], eventDetails: { reason: string }) => ({
          newValue,
          reason: eventDetails.reason,
        }),
      );

      render(SliderRootHost, {
        scenario: 'single',
        onValueCommitted: handleValueCommitted,
        defaultValue: 0,
      });

      const sliderControl = screen.getByTestId('control');
      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);
      const slider = screen.getByRole('slider');

      fireEvent.pointerDown(sliderControl, { buttons: 1, clientX: 10 });
      fireEvent.pointerUp(sliderControl, { buttons: 1, clientX: 10 });

      expect(handleValueCommitted.mock.calls.length).toBe(1);
      expect(handleValueCommitted.mock.results.at(-1)?.value.newValue).toBe(10);
      expect(handleValueCommitted.mock.results.at(-1)?.value.reason).toBe(REASONS.trackPress);

      slider.focus();

      fireEvent.change(slider, { target: { value: '23' } });
      expect(handleValueCommitted.mock.calls.length).toBe(2);
      expect(handleValueCommitted.mock.results.at(-1)?.value.reason).toBe(REASONS.inputChange);
    });

    it('does not commit a canceled change', () => {
      const handleValueChange = vi.fn(
        (_value: number | readonly number[], details: SliderRootChangeEventDetails) =>
          details.cancel(),
      );
      const handleValueCommitted = vi.fn();

      render(SliderRootHost, {
        scenario: 'single',
        defaultValue: 50,
        onValueChange: handleValueChange,
        onValueCommitted: handleValueCommitted,
      });

      const slider = screen.getByRole('slider');
      slider.focus();

      fireEvent.keyDown(slider, { key: ARROW_RIGHT });

      expect(handleValueChange).toHaveBeenCalledTimes(1);
      expect(handleValueCommitted).not.toHaveBeenCalled();
      expect(slider).toHaveAttribute('aria-valuenow', '50');
    });

    it('does not commit when keyboard interaction leaves the value unchanged', () => {
      const handleValueChange = vi.fn();
      const handleValueCommitted = vi.fn();

      render(SliderRootHost, {
        scenario: 'single',
        defaultValue: 100,
        onValueChange: handleValueChange,
        onValueCommitted: handleValueCommitted,
      });

      const slider = screen.getByRole('slider');
      slider.focus();

      fireEvent.keyDown(slider, { key: ARROW_RIGHT });

      expect(handleValueChange).not.toHaveBeenCalled();
      expect(handleValueCommitted).not.toHaveBeenCalled();
      expect(slider).toHaveAttribute('aria-valuenow', '100');
    });

    it('does not commit when keyboard interaction leaves a range value unchanged', () => {
      const handleValueChange = vi.fn();
      const handleValueCommitted = vi.fn();

      render(SliderRootHost, {
        scenario: 'range',
        defaultValue: [50, 50],
        onValueChange: handleValueChange,
        onValueCommitted: handleValueCommitted,
      });

      const [slider1, slider2] = screen.getAllByRole('slider');
      slider1!.focus();

      fireEvent.keyDown(slider1!, { key: ARROW_RIGHT });

      expect(handleValueChange).not.toHaveBeenCalled();
      expect(handleValueCommitted).not.toHaveBeenCalled();
      expect(slider1).toHaveAttribute('aria-valuenow', '50');
      expect(slider2).toHaveAttribute('aria-valuenow', '50');
    });
  });

  describe('events', () => {
    it('should focus the slider when dragging', async () => {
      render(SliderRootHost, { scenario: 'single', defaultValue: 30, step: 10 });
      const slider = screen.getByRole('slider');
      const sliderThumb = screen.getByTestId('thumb');
      const sliderControl = screen.getByTestId('control');

      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

      fireEvent.pointerDown(sliderThumb, { buttons: 1, clientX: 1 });

      await waitFor(() => {
        expect(slider).toHaveFocus();
      });
    });

    it('should not override the event.target on mouse events', () => {
      const handleValueChange = vi.fn();
      const handleNativeEvent = vi.fn();
      const handleEvent = vi.fn();

      document.addEventListener('mousedown', handleNativeEvent);
      try {
        render(SliderRootHost, {
          scenario: 'mouse-target-wrapper',
          onValueChange: handleValueChange,
          onWrapperMouseDown: handleEvent,
        });
        const sliderControl = screen.getByTestId('control');
        vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(
          getHorizontalSliderRect,
        );

        fireEvent.mouseDown(sliderControl);

        expect(handleValueChange.mock.calls.length).toBe(0);
        expect(handleNativeEvent.mock.calls.length).toBe(1);
        expect(handleNativeEvent.mock.calls[0]?.[0]).toHaveProperty('target', sliderControl);
        expect(handleEvent.mock.calls.length).toBe(1);
        expect(handleEvent.mock.calls[0]?.[0]).toHaveProperty('target', sliderControl);
      } finally {
        document.removeEventListener('mousedown', handleNativeEvent);
      }
    });
  });

  describe('prop: onValueChange', () => {
    it('is not called when clicking on the thumb', () => {
      const handleValueChange = vi.fn();
      render(SliderRootHost, {
        scenario: 'single',
        defaultValue: 50,
        onValueChange: handleValueChange,
      });

      const sliderControl = screen.getByTestId('control');
      const sliderThumb = screen.getByTestId('thumb');

      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

      fireEvent.pointerDown(sliderThumb, { buttons: 1, clientX: 51 });

      expect(handleValueChange.mock.calls.length).toBe(0);
    });

    it('should not react to right clicks', () => {
      const handleValueChange = vi.fn();
      render(SliderRootHost, {
        scenario: 'single',
        defaultValue: 50,
        onValueChange: handleValueChange,
      });

      const sliderControl = screen.getByTestId('control');
      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

      fireEvent.pointerDown(sliderControl, { button: 2, clientX: 41 });

      expect(handleValueChange.mock.calls.length).toBe(0);
    });

    it('provides the change reason for input events', () => {
      const handleValueChange = vi.fn();
      render(SliderRootHost, {
        scenario: 'single',
        defaultValue: 30,
        onValueChange: handleValueChange,
      });

      const slider = screen.getByRole('slider');
      fireEvent.change(slider, { target: { value: '35' } });

      expect(handleValueChange).toHaveBeenCalledTimes(1);
      const [, details] = handleValueChange.mock.calls[0] as [number, SliderRootChangeEventDetails];
      expect(details.reason).toBe(REASONS.inputChange);
      expect(details.activeThumbIndex).toBe(0);
    });

    it('provides the change reason for keyboard interactions', () => {
      const handleValueChange = vi.fn();
      render(SliderRootHost, {
        scenario: 'single',
        defaultValue: 40,
        onValueChange: handleValueChange,
      });

      const slider = screen.getByRole('slider');
      slider.focus();
      fireEvent.keyDown(slider, { key: ARROW_RIGHT });

      expect(handleValueChange).toHaveBeenCalledTimes(1);
      const [, details] = handleValueChange.mock.calls[0] as [number, SliderRootChangeEventDetails];
      expect(details.reason).toBe('keyboard');
    });

    it('provides the change reason for track presses', async () => {
      const handleValueChange = vi.fn();
      render(SliderRootHost, {
        scenario: 'single',
        defaultValue: 0,
        onValueChange: handleValueChange,
      });

      const sliderControl = screen.getByTestId('control');
      vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

      fireEvent.pointerDown(sliderControl, {
        pointerId: 1,
        pointerType: 'mouse',
        button: 0,
        buttons: 1,
        clientX: 80,
        clientY: 0,
      });

      await waitFor(() => {
        expect(handleValueChange.mock.calls.length).toBe(1);
      });
      const [, details] = handleValueChange.mock.calls[0] as [
        number | number[],
        SliderRootChangeEventDetails,
      ];
      expect(details.reason).toBe(REASONS.trackPress);
    });

    it('should pass "name" and "value" as part of the event.target for onValueChange', () => {
      const handleValueChange = vi
        .fn()
        .mockImplementation(
          (_newValue: number, data: SliderRootChangeEventDetails) => data.event.target,
        );

      render(SliderRootHost, {
        scenario: 'single',
        onValueChange: handleValueChange,
        name: 'change-testing',
        value: 3,
      });

      const slider = screen.getByRole('slider');
      slider.focus();
      fireEvent.change(slider, { target: { value: '4' } });

      expect(handleValueChange.mock.calls.length).toBe(1);
      const target = handleValueChange.mock.results[0]?.value;
      expect(target).toEqual({
        name: 'change-testing',
        value: 4,
      });
    });

    it('should not rely on the global event when cloning change events', () => {
      const hadGlobalEvent = Object.prototype.hasOwnProperty.call(globalThis, 'event');
      const previousDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'event');
      const globalEventConstructor = class {
        constructor() {
          throw new Error('Should not construct global event');
        }
      };
      const fakeGlobalEvent = {
        type: 'click',
        constructor: globalEventConstructor,
      };

      Object.defineProperty(globalThis, 'event', {
        configurable: true,
        get() {
          return fakeGlobalEvent;
        },
        set() {
          // Ignore assignments from the event system to ensure we never use it.
        },
      });

      try {
        const handleValueChange = vi.fn();

        render(SliderRootHost, {
          scenario: 'single',
          onValueChange: handleValueChange,
          name: 'change-testing',
          value: 3,
        });

        const slider = screen.getByRole('slider');
        slider.focus();

        expect(() => {
          fireEvent.change(slider, { target: { value: '4' } });
        }).not.toThrow();

        expect(handleValueChange).toHaveBeenCalledTimes(1);
      } finally {
        if (hadGlobalEvent && previousDescriptor) {
          Object.defineProperty(globalThis, 'event', previousDescriptor);
        } else {
          delete (globalThis as Record<string, unknown>).event;
        }
      }
    });
  });

  describe('keyboard interactions', () => {
    const keyboardCases: Array<{
      direction: TextDirection;
      orientation: Orientation;
      decrementKeys: string[];
      incrementKeys: string[];
    }> = [
      {
        direction: 'ltr',
        orientation: 'horizontal',
        decrementKeys: [ARROW_LEFT, ARROW_DOWN],
        incrementKeys: [ARROW_RIGHT, ARROW_UP],
      },
      {
        direction: 'ltr',
        orientation: 'vertical',
        decrementKeys: [ARROW_LEFT, ARROW_DOWN],
        incrementKeys: [ARROW_RIGHT, ARROW_UP],
      },
      {
        direction: 'rtl',
        orientation: 'horizontal',
        decrementKeys: [ARROW_RIGHT, ARROW_DOWN],
        incrementKeys: [ARROW_LEFT, ARROW_UP],
      },
      {
        direction: 'rtl',
        orientation: 'vertical',
        decrementKeys: [ARROW_RIGHT, ARROW_DOWN],
        incrementKeys: [ARROW_LEFT, ARROW_UP],
      },
    ];

    describe.each(keyboardCases)(
      '$direction, orientation: $orientation',
      ({ direction, orientation, decrementKeys, incrementKeys }) => {
        describe.each(decrementKeys.map((key) => ({ key })))('key: $key', ({ key }) => {
          it('decrements the value', async () => {
            const user = userEvent.setup();
            const handleValueChange = vi.fn();
            render(SliderRootHost, {
              scenario: 'keyboard-dir',
              direction,
              orientation,
              defaultValue: 20,
              onValueChange: handleValueChange,
            });

            const input = screen.getByRole('slider');

            await user.keyboard('[Tab]');
            expect(input).toHaveFocus();

            await user.keyboard(`[${key}]`);
            expect(handleValueChange.mock.calls.length).toBe(1);
            expect(handleValueChange.mock.calls[0]?.[0]).toEqual(19);
            expect(input).toHaveAttribute('aria-valuenow', '19');
          });

          it('decrements the value by largeStep when Shift is pressed', async () => {
            const user = userEvent.setup();
            const handleValueChange = vi.fn();
            render(SliderRootHost, {
              scenario: 'keyboard-dir',
              direction,
              orientation,
              defaultValue: 20,
              largeStep: 10,
              onValueChange: handleValueChange,
            });

            const input = screen.getByRole('slider');

            await user.keyboard('[Tab]');
            expect(input).toHaveFocus();

            await user.keyboard(`{Shift>}{${key}}`);
            expect(handleValueChange.mock.calls.length).toBe(1);
            expect(handleValueChange.mock.calls[0]?.[0]).toEqual(10);
            expect(input).toHaveAttribute('aria-valuenow', '10');
          });

          it('stops at min when decrementing while Shift is pressed', async () => {
            const user = userEvent.setup();
            const handleValueChange = vi.fn();
            render(SliderRootHost, {
              scenario: 'keyboard-dir',
              direction,
              orientation,
              defaultValue: 20,
              largeStep: 10,
              min: 15,
              onValueChange: handleValueChange,
            });

            const input = screen.getByRole('slider');

            await user.keyboard('[Tab]');
            expect(input).toHaveFocus();

            await user.keyboard(`{Shift>}{${key}}`);
            expect(handleValueChange.mock.calls.length).toBe(1);
            expect(handleValueChange.mock.calls[0]?.[0]).toEqual(15);
            expect(input).toHaveAttribute('aria-valuenow', '15');
          });
        });

        describe.each(incrementKeys.map((key) => ({ key })))('key: $key', ({ key }) => {
          it('increments the value', async () => {
            const user = userEvent.setup();
            const handleValueChange = vi.fn();
            render(SliderRootHost, {
              scenario: 'keyboard-dir',
              direction,
              orientation,
              defaultValue: 20,
              onValueChange: handleValueChange,
            });

            const input = screen.getByRole('slider');

            await user.keyboard('[Tab]');
            expect(input).toHaveFocus();

            await user.keyboard(`[${key}]`);
            expect(handleValueChange.mock.calls.length).toBe(1);
            expect(handleValueChange.mock.calls[0]?.[0]).toEqual(21);
            expect(input).toHaveAttribute('aria-valuenow', '21');
          });

          it('rounds fractional values to the configured step', async () => {
            const user = userEvent.setup();
            const handleValueChange = vi.fn();
            render(SliderRootHost, {
              scenario: 'keyboard-dir',
              direction,
              orientation,
              defaultValue: 0.2,
              min: 0,
              max: 1,
              step: 0.1,
              onValueChange: handleValueChange,
            });

            const input = screen.getByRole('slider');

            await user.keyboard('[Tab]');
            expect(input).toHaveFocus();

            await user.keyboard(`[${key}]`);
            expect(handleValueChange.mock.calls.length).toBe(1);
            expect(handleValueChange.mock.calls[0]?.[0]).toEqual(0.3);
            expect(input).toHaveAttribute('aria-valuenow', '0.3');
          });

          it('increments the value by largeStep when Shift is pressed', async () => {
            const user = userEvent.setup();
            const handleValueChange = vi.fn();
            render(SliderRootHost, {
              scenario: 'keyboard-dir',
              direction,
              orientation,
              defaultValue: 20,
              largeStep: 10,
              onValueChange: handleValueChange,
            });

            const input = screen.getByRole('slider');

            await user.keyboard('[Tab]');
            expect(input).toHaveFocus();

            await user.keyboard(`{Shift>}{${key}}`);
            expect(handleValueChange.mock.calls.length).toBe(1);
            expect(handleValueChange.mock.calls[0]?.[0]).toEqual(30);
            expect(input).toHaveAttribute('aria-valuenow', '30');
          });

          it('stops at max when incrementing while Shift is pressed', async () => {
            const user = userEvent.setup();
            const handleValueChange = vi.fn();
            render(SliderRootHost, {
              scenario: 'keyboard-dir',
              direction,
              orientation,
              defaultValue: 20,
              largeStep: 10,
              max: 21,
              onValueChange: handleValueChange,
            });

            const input = screen.getByRole('slider');

            await user.keyboard('[Tab]');
            expect(input).toHaveFocus();

            await user.keyboard(`{Shift>}{${key}}`);
            expect(handleValueChange.mock.calls.length).toBe(1);
            expect(handleValueChange.mock.calls[0]?.[0]).toEqual(21);
            expect(input).toHaveAttribute('aria-valuenow', '21');
          });
        });

        describe('key: End', () => {
          it('sets value to max in a single value slider', async () => {
            const user = userEvent.setup();
            const handleValueChange = vi.fn();
            render(SliderRootHost, {
              scenario: 'keyboard-dir',
              direction,
              orientation,
              defaultValue: 20,
              max: 77,
              onValueChange: handleValueChange,
            });

            const input = screen.getByRole('slider');

            await user.keyboard('[Tab]');
            expect(input).toHaveFocus();

            await user.keyboard(`[${END}]`);
            expect(handleValueChange.mock.calls.length).toBe(1);
            expect(handleValueChange.mock.calls[0]?.[0]).toEqual(77);
            expect(input).toHaveAttribute('aria-valuenow', '77');
          });

          it('sets value to the maximum possible value in a range slider', async () => {
            const user = userEvent.setup();
            const handleValueChange = vi.fn();
            render(SliderRootHost, {
              scenario: 'keyboard-dir-range',
              direction,
              defaultValue: [20, 50],
              max: 77,
              onValueChange: handleValueChange,
            });

            const [input1, input2] = screen.getAllByRole('slider');

            await user.keyboard('[Tab]');
            expect(input1).toHaveFocus();

            await user.keyboard(`[${END}]`);
            expect(handleValueChange.mock.calls.length).toBe(1);
            expect(handleValueChange.mock.calls[0]?.[0]).toEqual([50, 50]);
            await user.keyboard(`[${END}]`);
            expect(handleValueChange.mock.calls.length).toBe(1);

            await user.keyboard('[Tab]');
            expect(input2).toHaveFocus();

            await user.keyboard(`[${END}]`);
            expect(handleValueChange.mock.calls.length).toBe(2);
            expect(handleValueChange.mock.calls[1]?.[0]).toEqual([50, 77]);
          });
        });

        describe('key: Home', () => {
          it('sets value to min in a single value slider', async () => {
            const user = userEvent.setup();
            const handleValueChange = vi.fn();
            render(SliderRootHost, {
              scenario: 'keyboard-dir',
              direction,
              orientation,
              defaultValue: 20,
              min: 17,
              onValueChange: handleValueChange,
            });

            const input = screen.getByRole('slider');

            await user.keyboard('[Tab]');
            expect(input).toHaveFocus();

            await user.keyboard(`[${HOME}]`);
            expect(handleValueChange.mock.calls.length).toBe(1);
            expect(handleValueChange.mock.calls[0]?.[0]).toEqual(17);
            expect(input).toHaveAttribute('aria-valuenow', '17');
          });

          it('sets value to the minimum possible value in a range slider', async () => {
            const user = userEvent.setup();
            const handleValueChange = vi.fn();
            render(SliderRootHost, {
              scenario: 'keyboard-dir-range',
              direction,
              defaultValue: [20, 50],
              min: 7,
              onValueChange: handleValueChange,
            });

            const [input1, input2] = screen.getAllByRole('slider');

            await user.keyboard('[Tab]');
            await user.keyboard('[Tab]');
            expect(input2).toHaveFocus();

            await user.keyboard(`[${HOME}]`);
            expect(handleValueChange.mock.calls.length).toBe(1);
            expect(handleValueChange.mock.calls[0]?.[0]).toEqual([20, 20]);
            await user.keyboard(`[${HOME}]`);
            expect(handleValueChange.mock.calls.length).toBe(1);

            await user.keyboard('{Shift>}{Tab}');
            expect(input1).toHaveFocus();

            await user.keyboard(`[${HOME}]`);
            expect(handleValueChange.mock.calls.length).toBe(2);
            expect(handleValueChange.mock.calls[1]?.[0]).toEqual([7, 20]);
          });
        });

        describe('key: PageUp', () => {
          it('increments the value by largeStep', async () => {
            const user = userEvent.setup();
            const handleValueChange = vi.fn();
            render(SliderRootHost, {
              scenario: 'keyboard-dir',
              direction,
              orientation,
              defaultValue: 20,
              largeStep: 5,
              onValueChange: handleValueChange,
            });

            const input = screen.getByRole('slider');

            await user.keyboard('[Tab]');
            expect(input).toHaveFocus();

            await user.keyboard('[PageUp]');
            expect(handleValueChange.mock.calls.length).toBe(1);
            expect(handleValueChange.mock.calls[0]?.[0]).toEqual(25);
            expect(input).toHaveAttribute('aria-valuenow', '25');
          });

          it('preserves largeStep increments when step uses a different grid', async () => {
            const user = userEvent.setup();
            const handleValueChange = vi.fn();
            render(SliderRootHost, {
              scenario: 'keyboard-dir',
              direction,
              orientation,
              defaultValue: 20,
              step: 2,
              largeStep: 5,
              onValueChange: handleValueChange,
            });

            const input = screen.getByRole('slider');

            await user.keyboard('[Tab]');
            expect(input).toHaveFocus();

            await user.keyboard('[PageUp]');
            expect(handleValueChange.mock.calls.length).toBe(1);
            expect(handleValueChange.mock.calls[0]?.[0]).toEqual(25);
            expect(input).toHaveAttribute('aria-valuenow', '25');
          });

          it('does not exceed max', async () => {
            const user = userEvent.setup();
            const handleValueChange = vi.fn();
            render(SliderRootHost, {
              scenario: 'keyboard-dir',
              direction,
              orientation,
              defaultValue: 20,
              largeStep: 5,
              max: 21,
              onValueChange: handleValueChange,
            });

            const input = screen.getByRole('slider');

            await user.keyboard('[Tab]');
            expect(input).toHaveFocus();

            await user.keyboard('[PageUp]');
            expect(handleValueChange.mock.calls.length).toBe(1);
            expect(handleValueChange.mock.calls[0]?.[0]).toEqual(21);
            expect(input).toHaveAttribute('aria-valuenow', '21');
          });
        });

        describe('key: PageDown', () => {
          it('decrements the value by largeStep', async () => {
            const user = userEvent.setup();
            const handleValueChange = vi.fn();
            render(SliderRootHost, {
              scenario: 'keyboard-dir',
              direction,
              orientation,
              defaultValue: 20,
              largeStep: 5,
              onValueChange: handleValueChange,
            });

            const input = screen.getByRole('slider');

            await user.keyboard('[Tab]');
            expect(input).toHaveFocus();

            await user.keyboard('[PageDown]');
            expect(handleValueChange.mock.calls.length).toBe(1);
            expect(handleValueChange.mock.calls[0]?.[0]).toEqual(15);
            expect(input).toHaveAttribute('aria-valuenow', '15');
          });

          it('does not go below min', async () => {
            const user = userEvent.setup();
            const handleValueChange = vi.fn();
            render(SliderRootHost, {
              scenario: 'keyboard-dir',
              direction,
              orientation,
              defaultValue: 20,
              largeStep: 5,
              min: 17,
              onValueChange: handleValueChange,
            });

            const input = screen.getByRole('slider');

            await user.keyboard('[Tab]');
            expect(input).toHaveFocus();

            await user.keyboard('[PageDown]');
            expect(handleValueChange.mock.calls.length).toBe(1);
            expect(handleValueChange.mock.calls[0]?.[0]).toEqual(17);
            expect(input).toHaveAttribute('aria-valuenow', '17');
          });
        });
      },
    );

    it('keypresses should correct invalid values', async () => {
      const user = userEvent.setup();
      render(SliderRootHost, { scenario: 'keypress-invalid-value' });

      const input = screen.getByRole('slider');

      expect(input).toHaveAttribute('aria-valuenow', '5.4698');
      await user.keyboard('[Tab]');
      expect(input).toHaveFocus();
      await user.keyboard(`[${ARROW_RIGHT}]`);
      expect(input).toHaveAttribute('aria-valuenow', '6');
    });
  });

  describe('prop: format', () => {
    it('formats the value', () => {
      function formatValue(v: number) {
        return new Intl.NumberFormat(undefined, USD_NUMBER_FORMAT).format(v);
      }

      render(SliderRootHost, { scenario: 'single', defaultValue: 50, format: USD_NUMBER_FORMAT });

      const value = screen.getByTestId('value');
      const slider = screen.getByRole('slider');
      expect(value.textContent).toBe(formatValue(50));
      expect(slider).toHaveAttribute('aria-valuetext', formatValue(50));
    });

    it('recomputes the thumb aria text when the format option changes', async () => {
      function formatValue(v: number) {
        return new Intl.NumberFormat(undefined, USD_NUMBER_FORMAT).format(v);
      }

      const { rerender } = render(SliderRootHost, { scenario: 'single', defaultValue: 50 });

      const slider = screen.getByRole('slider');
      expect(slider).not.toHaveAttribute('aria-valuetext');

      await rerender({ scenario: 'single', defaultValue: 50, format: USD_NUMBER_FORMAT });

      expect(slider).toHaveAttribute('aria-valuetext', formatValue(50));
    });

    it('formats range values', () => {
      function formatValue(v: number) {
        return new Intl.NumberFormat(undefined, USD_NUMBER_FORMAT).format(v);
      }

      render(SliderRootHost, {
        scenario: 'range',
        defaultValue: [50, 75],
        format: USD_NUMBER_FORMAT,
      });

      const value = screen.getByTestId('value');
      expect(value.textContent).toBe(`${formatValue(50)} – ${formatValue(75)}`);
      const [slider1, slider2] = screen.getAllByRole('slider');
      expect(slider1).toHaveAttribute('aria-valuetext', `${formatValue(50)} start range`);
      expect(slider2).toHaveAttribute('aria-valuetext', `${formatValue(75)} end range`);
    });
  });

  describe('prop: locale', () => {
    it('sets the locale when formatting a single value', () => {
      const format: Intl.NumberFormatOptions = {
        style: 'decimal',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      };
      const expectedValue = new Intl.NumberFormat('de-DE', format).format(70.51);

      render(SliderRootHost, {
        scenario: 'single',
        value: 70.51,
        format,
        step: 0.01,
        locale: 'de-DE',
      });

      expect(screen.getByTestId('value')).toHaveTextContent(expectedValue);
    });

    it('sets the locale when formatting a range value', () => {
      const format: Intl.NumberFormatOptions = {
        style: 'decimal',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      };
      const expectedValue = `${new Intl.NumberFormat('de-DE', format).format(24.8)} – ${new Intl.NumberFormat('de-DE', format).format(70.51)}`;

      render(SliderRootHost, {
        scenario: 'range',
        value: [24.8, 70.51],
        format,
        step: 0.01,
        locale: 'de-DE',
      });

      expect(screen.getByTestId('value')).toHaveTextContent(expectedValue);
    });
  });

  describe('Form', () => {
    it('clears external errors on change', async () => {
      const user = userEvent.setup();
      render(SliderRootHost, { scenario: 'form-clear-errors' });

      const slider = screen.getByRole('slider');

      expect(slider).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByTestId('error')).toHaveTextContent('test');

      await user.keyboard('[Tab]');
      expect(slider).toHaveFocus();

      await user.keyboard('{Shift>}{ArrowRight}');

      expect(slider).not.toHaveAttribute('aria-invalid');
      expect(screen.queryByTestId('error')).toBe(null);
    });
  });

  describe('Field', () => {
    it('should receive disabled prop from Field.Root', () => {
      render(SliderRootHost, { scenario: 'field-disabled' });

      const root = screen.getByTestId('root');
      expect(root).toHaveAttribute('data-disabled', '');
    });

    it('should receive name prop from Field.Root', () => {
      render(SliderRootHost, { scenario: 'field-name' });

      expect(screen.getByRole('slider')).toHaveAttribute('name', 'field-slider');
    });

    it('[data-touched]', () => {
      render(SliderRootHost, { scenario: 'field-basic' });

      const root = screen.getByTestId('root');
      const input = screen.getByRole('slider');

      fireEvent.focus(input);
      fireEvent.blur(input);

      expect(root).toHaveAttribute('data-touched', '');
    });

    it('[data-dirty]', () => {
      render(SliderRootHost, { scenario: 'field-basic' });

      const root = screen.getByTestId('root');
      const input = screen.getByRole('slider');

      expect(root).not.toHaveAttribute('data-dirty');

      fireEvent.change(input, { target: { value: 'value' } });

      expect(root).toHaveAttribute('data-dirty', '');
    });

    it('[data-dirty] with a range value', () => {
      render(SliderRootHost, { scenario: 'field-range' });

      const root = screen.getByTestId('root');
      const [, input2] = screen.getAllByRole('slider');

      expect(root).not.toHaveAttribute('data-dirty');

      fireEvent.change(input2!, { target: { value: '50' } });

      expect(root).toHaveAttribute('data-dirty', '');

      fireEvent.change(input2!, { target: { value: '40' } });

      expect(root).not.toHaveAttribute('data-dirty');
    });

    it('[data-focused]', () => {
      render(SliderRootHost, { scenario: 'field-basic' });

      const root = screen.getByTestId('root');
      const input = screen.getByRole('slider');

      expect(root).not.toHaveAttribute('data-focused');

      fireEvent.focus(input);

      expect(root).toHaveAttribute('data-focused', '');

      fireEvent.blur(input);

      expect(root).not.toHaveAttribute('data-focused');
    });

    describe('[data-focused] without a blur event', () => {
      it('is removed when the focused thumb becomes disabled', async () => {
        const { rerender } = render(SliderRootHost, { scenario: 'field-thumbs-focus' });

        screen.getByRole('slider').focus();
        flushSync();
        expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');

        await rerender({ scenario: 'field-thumbs-focus', firstDisabled: true });

        expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
      });

      it('is removed when the focused thumb unmounts', async () => {
        const { rerender } = render(SliderRootHost, { scenario: 'field-thumbs-focus' });

        screen.getByRole('slider').focus();
        flushSync();
        expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');

        await rerender({ scenario: 'field-thumbs-focus', firstMounted: false });

        expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
      });

      it('is kept when focus moved to a sibling before the first thumb is disabled', async () => {
        const { rerender } = render(SliderRootHost, {
          scenario: 'field-thumbs-focus',
          rangeValue: true,
        });

        const [first, second] = screen.getAllByRole('slider');
        first!.focus();
        flushSync();
        second!.focus();
        flushSync();

        expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');

        await rerender({
          scenario: 'field-thumbs-focus',
          rangeValue: true,
          firstDisabled: true,
        });

        expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
      });

      it('is kept when a sibling thumb is disabled or unmounted', async () => {
        const { rerender } = render(SliderRootHost, {
          scenario: 'field-thumbs-focus',
          rangeValue: true,
        });

        screen.getAllByRole('slider')[1]!.focus();
        flushSync();
        expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');

        await rerender({
          scenario: 'field-thumbs-focus',
          rangeValue: true,
          firstDisabled: true,
        });
        expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');

        await rerender({
          scenario: 'field-thumbs-focus',
          rangeValue: true,
          firstDisabled: true,
          firstMounted: false,
        });
        expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
      });
    });

    describe('prop: validate', () => {
      it('validationMode=onSubmit', () => {
        render(SliderRootHost, { scenario: 'field-validate-on-submit' });

        const root = screen.getByTestId('root');
        const thumb = screen.getByTestId('thumb');
        const input = screen.getByRole('slider');
        expect(input).not.toHaveAttribute('aria-invalid');
        expect(screen.queryByTestId('error')).toBe(null);

        fireEvent.change(input, { target: { value: '98' } });
        expect(input).not.toHaveAttribute('aria-invalid');
        expect(screen.queryByTestId('error')).toBe(null);

        fireEvent.click(screen.getByText('submit'));
        expect(input).toHaveAttribute('aria-invalid', 'true');
        expect(screen.queryByTestId('error')).not.toBe(null);
        expect(root).toHaveAttribute('data-invalid');
        expect(thumb).toHaveAttribute('data-invalid');

        fireEvent.change(input, { target: { value: '10' } });
        expect(input).not.toHaveAttribute('aria-invalid');
        expect(screen.queryByTestId('error')).toBe(null);
        expect(root).not.toHaveAttribute('data-invalid');
        expect(input).not.toHaveAttribute('data-invalid');
        expect(root).toHaveAttribute('data-valid');
        expect(thumb).toHaveAttribute('data-valid');

        fireEvent.change(input, { target: { value: '94' } });
        expect(input).toHaveAttribute('aria-invalid', 'true');
        expect(screen.queryByTestId('error')).not.toBe(null);

        fireEvent.change(input, { target: { value: '12' } });
        expect(input).not.toHaveAttribute('aria-invalid');
        expect(screen.queryByTestId('error')).toBe(null);
      });

      it('moves focus to the range input on invalid submit', () => {
        render(SliderRootHost, { scenario: 'field-validate-invalid-submit' });

        const input = screen.getByRole('slider');
        expect(input).not.toHaveFocus();

        fireEvent.click(screen.getByText('submit'));

        expect(input).toHaveFocus();
      });

      it('validationMode=onBlur', async () => {
        render(SliderRootHost, { scenario: 'field-validate-on-blur' });

        const input = screen.getByRole('slider');
        expect(input).not.toHaveAttribute('aria-invalid');

        fireEvent.change(input, { target: { value: '2' } });
        expect(input).not.toHaveAttribute('aria-invalid');
        fireEvent.blur(input);
        await flushMicrotasks();
        expect(input).toHaveAttribute('aria-invalid', 'true');
      });

      it('validationMode=onBlur preserves single-element array values', async () => {
        const validate = vi.fn<(value: unknown) => null>(() => null);

        render(SliderRootHost, {
          scenario: 'field-validate-on-blur-single-array',
          validate,
        });

        fireEvent.blur(screen.getByRole('slider'));
        await flushMicrotasks();

        expect(validate.mock.calls[0]?.[0]).toEqual([25]);
      });

      it('validationMode=onChange', async () => {
        render(SliderRootHost, {
          scenario: 'field-validate-on-change',
          validate: (val: unknown) => (Number(val) === 1 ? 'error' : null),
        });

        const input = screen.getByRole('slider');
        expect(input).not.toHaveAttribute('aria-invalid');

        fireEvent.change(input, { target: { value: '1' } });
        await flushMicrotasks();
        expect(input).toHaveAttribute('aria-invalid', 'true');
      });

      it('validates once when changed by the user', async () => {
        const user = userEvent.setup();
        const validate = vi.fn();

        render(SliderRootHost, { scenario: 'field-validate-on-change', validate });

        await user.keyboard('[Tab]');
        expect(screen.getByRole('slider')).toHaveFocus();

        await user.keyboard(`[${ARROW_RIGHT}]`);
        await flushMicrotasks();

        expect(validate).toHaveBeenCalledTimes(1);
        expect(validate.mock.lastCall?.[0]).toBe(1);
      });

      it('validates once with an array value for range sliders when changed by the user', async () => {
        const user = userEvent.setup();
        const validate = vi.fn();

        render(SliderRootHost, { scenario: 'field-validate-on-change-range', validate });

        await user.keyboard('[Tab]');
        expect(screen.getAllByRole('slider')[0]).toHaveFocus();

        await user.keyboard(`[${ARROW_RIGHT}]`);
        await flushMicrotasks();

        expect(validate).toHaveBeenCalledTimes(1);
        expect(validate.mock.lastCall?.[0]).toEqual([1, 5]);
      });

      it('revalidates when the controlled value changes externally', async () => {
        const validateSpy = vi.fn((val: unknown) => (Number(val) === 5 ? 'error' : null));

        render(SliderRootHost, { scenario: 'field-validate-external', validate: validateSpy });

        const slider = screen.getByRole('slider');
        const toggle = screen.getByText('Set externally');

        expect(slider).not.toHaveAttribute('aria-invalid');
        const initialCallCount = validateSpy.mock.calls.length;

        fireEvent.click(toggle);
        await flushMicrotasks();

        expect(validateSpy.mock.calls.length).toBe(initialCallCount + 1);
        expect(validateSpy.mock.lastCall?.[0]).toBe(5);
        expect(slider).toHaveAttribute('aria-invalid', 'true');
      });

      it('receives an array value for range sliders', () => {
        const validateSpy = vi.fn();
        const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
        render(SliderRootHost, {
          scenario: 'field-validate-range-submit',
          validate: validateSpy,
          onSubmit,
        });

        fireEvent.click(screen.getByText('submit'));
        expect(validateSpy.mock.calls.length).toBe(1);
        expect(validateSpy.mock.calls[0]?.[0]).toEqual([5, 12]);
        expect(onSubmit).toHaveBeenCalledTimes(1);
      });

      it('does not call validate on change when validationMode is omitted', () => {
        const validateSpy = vi.fn();
        render(SliderRootHost, { scenario: 'field-validate-omitted', validate: validateSpy });

        expect(validateSpy.mock.calls.length).toBe(0);

        const sliderControl = screen.getByTestId('control');
        fireEvent.pointerDown(sliderControl, { buttons: 1, clientX: 10 });
        fireEvent.pointerUp(sliderControl, { buttons: 1, clientX: 30 });

        expect(validateSpy.mock.calls.length).toBe(0);
      });
    });

    it('Field.Label', () => {
      render(SliderRootHost, { scenario: 'field-label' });

      expect(screen.getByRole('slider')).toHaveAttribute(
        'aria-labelledby',
        screen.getByTestId('label').id,
      );
    });

    it('Slider.Label', () => {
      render(SliderRootHost, { scenario: 'slider-label' });

      expect(screen.getByRole('slider')).toHaveAttribute(
        'aria-labelledby',
        screen.getByTestId('label').id,
      );
    });

    it('Slider.Label focuses slider on click', async () => {
      const user = userEvent.setup();
      render(SliderRootHost, { scenario: 'slider-label' });

      await user.click(screen.getByTestId('label'));

      expect(screen.getByRole('slider')).toHaveFocus();
    });

    it('Slider.Label does not focus a thumb on click for range sliders', async () => {
      const user = userEvent.setup();
      render(SliderRootHost, { scenario: 'slider-label-range' });

      await user.click(screen.getByTestId('label'));

      const [minimumSlider, maximumSlider] = screen.getAllByRole('slider');
      expect(minimumSlider).not.toHaveFocus();
      expect(maximumSlider).not.toHaveFocus();
    });

    it('does not set aria-labelledby when getAriaLabel is provided', () => {
      render(SliderRootHost, { scenario: 'slider-label-get-aria-label' });

      const [minimumSlider, maximumSlider] = screen.getAllByRole('slider');
      expect(minimumSlider).toHaveAttribute('aria-label', 'Minimum price');
      expect(maximumSlider).toHaveAttribute('aria-label', 'Maximum price');
      expect(minimumSlider).not.toHaveAttribute('aria-labelledby');
      expect(maximumSlider).not.toHaveAttribute('aria-labelledby');
    });

    it('does not set fallback aria-labelledby when no label is rendered', () => {
      render(SliderRootHost, { scenario: 'slider-no-label' });

      expect(screen.getByRole('slider')).not.toHaveAttribute('aria-labelledby');
    });

    it('updates Slider.Label linkage when root id changes', async () => {
      const { rerender } = render(SliderRootHost, {
        scenario: 'slider-label-dynamic-id',
        id: 'first',
      });

      await rerender({ scenario: 'slider-label-dynamic-id', id: 'second' });

      const slider = screen.getByRole('slider');
      await waitFor(() => {
        expect(slider).toHaveAttribute('aria-labelledby', 'second-label');
      });

      const root = screen.getByTestId('root');
      expect(root).toHaveAttribute('id', 'second');
      expect(screen.getByTestId('label')).toHaveAttribute('id', 'second-label');
      expect(root).toHaveAttribute('aria-labelledby', 'second-label');
    });

    it('Field.Description', () => {
      render(SliderRootHost, { scenario: 'field-description' });

      expect(screen.getByTestId('slider')).toHaveAttribute(
        'aria-describedby',
        `external-description ${screen.getByTestId('description').id}`,
      );
    });
  });
});
