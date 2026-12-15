import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from 'vitest-browser-svelte';
import tlUserEvent from '@testing-library/user-event';
import { flushSync } from 'svelte';
import { platform } from '../../utils/platform/index.js';
import {
  dispatchPointerEvent,
  dispatchTouchEvent,
  getHorizontalSliderRect,
} from '../__fixtures__/test-utils.js';
import SliderThumbHost from './__fixtures__/SliderThumbHost.svelte';

const isWebKit = platform.engine.webkit;

afterEach(() => {
  cleanup();
});

describe('<Slider.Thumb /> (browser)', () => {
  describe('events > focus and blur', () => {
    it('single thumb', async () => {
      const focusAndBlurSpy = vi.fn((event: FocusEvent) => event.target);
      await render(SliderThumbHost, {
        scenario: 'focus-single',
        onfocus: focusAndBlurSpy,
        onblur: focusAndBlurSpy,
      });

      expect(document.activeElement).toBe(document.body);
      const input = document.querySelector<HTMLInputElement>('input[type="range"]')!;
      expect(input.tagName).toBe('INPUT');
      expect(input.getAttribute('type')).toBe('range');

      const user = tlUserEvent.setup();
      await user.tab();
      expect(document.activeElement).toBe(input);
      expect(focusAndBlurSpy.mock.calls.length).toBe(1);
      expect(focusAndBlurSpy.mock.results[0]?.value).toBe(input);

      await user.tab();
      expect(document.activeElement).toBe(document.body);
      expect(focusAndBlurSpy.mock.calls.length).toBe(2);
      expect(focusAndBlurSpy.mock.results.at(-1)?.value).toBe(input);
    });

    it('multiple thumbs', async () => {
      const user = tlUserEvent.setup();
      const focusSpy = vi.fn((event: FocusEvent) => event.target);
      const blurSpy = vi.fn((event: FocusEvent) => event.target);
      await render(SliderThumbHost, {
        scenario: 'focus-multiple',
        onfocus: focusSpy,
        onblur: blurSpy,
      });

      expect(document.activeElement).toBe(document.body);
      const [slider1, slider2] = Array.from(
        document.querySelectorAll<HTMLInputElement>('input[type="range"]'),
      );
      expect(slider1?.tagName).toBe('INPUT');
      expect(slider1?.getAttribute('type')).toBe('range');
      expect(slider2?.tagName).toBe('INPUT');
      expect(slider2?.getAttribute('type')).toBe('range');

      await user.tab();
      expect(document.activeElement).toBe(slider1);
      expect(focusSpy.mock.calls.length).toBe(1);
      expect(focusSpy.mock.results.at(-1)?.value).toBe(slider1);

      await user.tab();
      expect(blurSpy.mock.calls.length).toBe(1);
      expect(blurSpy.mock.results.at(-1)?.value).toBe(slider1);
      expect(document.activeElement).toBe(slider2);
      expect(focusSpy.mock.calls.length).toBe(2);
      expect(focusSpy.mock.results.at(-1)?.value).toBe(slider2);

      await user.tab();
      expect(blurSpy.mock.calls.length).toBe(2);
      expect(blurSpy.mock.results.at(-1)?.value).toBe(slider2);
      expect(document.activeElement).toBe(document.body);
    });

    it('does not emit extra blur and focus events when restoring focus-visible', async () => {
      const focusSpy = vi.fn((event: FocusEvent) => event.target);
      const blurSpy = vi.fn((event: FocusEvent) => event.target);

      const screen = await render(SliderThumbHost, {
        scenario: 'focus-single',
        onfocus: focusSpy,
        onblur: blurSpy,
      });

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
      expect(focusSpy).toHaveBeenCalledTimes(1);
      expect(focusSpy.mock.results[0]?.value).toBe(slider);
      expect(blurSpy).not.toHaveBeenCalled();

      slider.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      flushSync();

      expect(focusSpy).toHaveBeenCalledTimes(1);
      expect(blurSpy).not.toHaveBeenCalled();
    });

    it('forwards focus and blur to the input so `currentTarget` is the input', async () => {
      const focusSpy = vi.fn();
      const blurSpy = vi.fn();
      await render(SliderThumbHost, {
        scenario: 'focus-single',
        onfocus: (event: FocusEvent) => focusSpy(event.currentTarget),
        onblur: (event: FocusEvent) => blurSpy(event.currentTarget),
      });

      const user = tlUserEvent.setup();
      await user.tab();
      expect(focusSpy).toHaveBeenCalledTimes(1);
      expect(focusSpy.mock.calls[0]?.[0]).toHaveProperty('tagName', 'INPUT');

      await user.tab();
      expect(blurSpy).toHaveBeenCalledTimes(1);
      expect(blurSpy.mock.calls[0]?.[0]).toHaveProperty('tagName', 'INPUT');
    });

    it('does not commit field validation when moving focus between range thumbs', async () => {
      const user = tlUserEvent.setup();
      const validateSpy = vi.fn(() => null);
      await render(SliderThumbHost, {
        scenario: 'focus-field-range',
        validate: validateSpy,
      });

      const [thumb0, thumb1] = Array.from(
        document.querySelectorAll<HTMLInputElement>('input[type="range"]'),
      );

      await user.tab();
      expect(document.activeElement).toBe(thumb0);

      validateSpy.mockClear();

      await user.tab();
      expect(document.activeElement).toBe(thumb1);
      expect(validateSpy).not.toHaveBeenCalled();

      await user.tab();
      expect(document.activeElement).not.toBe(thumb1);
      await expect.poll(() => validateSpy.mock.calls.length).toBe(1);
    });

    it('commits field validation when focus moves from a thumb to an arbitrary Control child', async () => {
      const user = tlUserEvent.setup();
      const validateSpy = vi.fn(() => null);
      const screen = await render(SliderThumbHost, {
        scenario: 'focus-field-control-child',
        validate: validateSpy,
      });

      const [thumb0, thumb1] = Array.from(
        document.querySelectorAll<HTMLInputElement>('input[type="range"]'),
      );

      await user.tab();
      expect(document.activeElement).toBe(thumb0);
      validateSpy.mockClear();

      await user.tab();
      expect(document.activeElement).toBe(thumb1);
      expect(validateSpy).not.toHaveBeenCalled();

      await user.tab();
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Help' }).element());
      await expect.poll(() => validateSpy.mock.calls.length).toBe(1);
      const fieldEl = screen.getByTestId('field').element();
      expect(fieldEl.hasAttribute('data-touched')).toBe(true);
      expect(fieldEl.hasAttribute('data-focused')).toBe(false);

      await user.tab();
      expect(document.activeElement).toBe(
        screen.getByRole('button', { name: 'Outside' }).element(),
      );
      expect(validateSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('prop: thumbAlignment', () => {
    it('recomputes inset positions when the slider becomes visible', async () => {
      const screen = await render(SliderThumbHost, { scenario: 'visibility-single' });

      const thumb = screen.getByTestId('thumb').element() as HTMLElement;
      const indicator = screen.getByTestId('indicator').element() as HTMLElement;
      const getInsetStyles = () => ({
        thumbVisibility: thumb.style.visibility,
        thumbPosition: thumb.style.getPropertyValue('--position'),
        indicatorVisibility: indicator.style.visibility,
        indicatorStartPosition: indicator.style.getPropertyValue('--start-position'),
      });

      await expect.poll(getInsetStyles).toEqual({
        thumbVisibility: 'hidden',
        thumbPosition: '0%',
        indicatorVisibility: 'hidden',
        indicatorStartPosition: '0%',
      });

      await screen.getByRole('button', { name: 'show' }).click();

      await expect.poll(getInsetStyles).toEqual({
        thumbVisibility: '',
        thumbPosition: '32%',
        indicatorVisibility: '',
        indicatorStartPosition: '32%',
      });
    });

    it('recomputes range inset positions when the slider becomes visible', async () => {
      const screen = await render(SliderThumbHost, { scenario: 'visibility-range' });

      const startThumb = screen.getByTestId('start-thumb').element() as HTMLElement;
      const endThumb = screen.getByTestId('end-thumb').element() as HTMLElement;
      const indicator = screen.getByTestId('indicator').element() as HTMLElement;
      const getInsetStyles = () => ({
        startThumbVisibility: startThumb.style.visibility,
        startThumbPosition: startThumb.style.getPropertyValue('--position'),
        endThumbVisibility: endThumb.style.visibility,
        endThumbPosition: endThumb.style.getPropertyValue('--position'),
        indicatorVisibility: indicator.style.visibility,
        indicatorStartPosition: indicator.style.getPropertyValue('--start-position'),
        indicatorRelativeSize: indicator.style.getPropertyValue('--relative-size'),
      });

      await expect.poll(getInsetStyles).toEqual({
        startThumbVisibility: 'hidden',
        startThumbPosition: '0%',
        endThumbVisibility: 'hidden',
        endThumbPosition: '0%',
        indicatorVisibility: 'hidden',
        indicatorStartPosition: '0%',
        indicatorRelativeSize: '0%',
      });

      await screen.getByRole('button', { name: 'show' }).click();

      await expect.poll(getInsetStyles).toEqual({
        startThumbVisibility: '',
        startThumbPosition: '32%',
        endThumbVisibility: '',
        endThumbPosition: '68%',
        indicatorVisibility: '',
        indicatorStartPosition: '32%',
        indicatorRelativeSize: '36%',
      });
    });
  });

  describe.skipIf(isWebKit)('positioning styles', () => {
    describe('positions the thumb when dragged', () => {
      it('single thumb', async () => {
        const screen = await render(SliderThumbHost, { scenario: 'drag-single' });

        const sliderControl = screen.getByTestId('control').element() as HTMLElement;
        const thumbStyles = getComputedStyle(screen.getByTestId('thumb').element());

        vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(() =>
          getHorizontalSliderRect(1000),
        );

        dispatchTouchEvent(sliderControl, 'touchstart', [
          { identifier: 1, clientX: 20, clientY: 0 },
        ]);
        dispatchTouchEvent(document.body, 'touchmove', [
          { identifier: 1, clientX: 199, clientY: 0 },
        ]);
        dispatchTouchEvent(document.body, 'touchmove', [
          { identifier: 1, clientX: 199, clientY: 0 },
        ]);
        dispatchTouchEvent(document.body, 'touchmove', [
          { identifier: 1, clientX: 199, clientY: 0 },
        ]);

        expect(thumbStyles.getPropertyValue('left')).toBe('200px');
        dispatchTouchEvent(document.body, 'touchend', [{ identifier: 1, clientX: 0, clientY: 0 }]);
        expect(thumbStyles.getPropertyValue('left')).toBe('200px');
      });

      it('multiple thumbs', async () => {
        const screen = await render(SliderThumbHost, { scenario: 'drag-multiple' });

        const sliderControl = screen.getByTestId('control').element() as HTMLElement;
        const computedStyles = {
          thumb1: getComputedStyle(screen.getByTestId('thumb-0').element()),
          thumb2: getComputedStyle(screen.getByTestId('thumb-1').element()),
        };

        vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(() =>
          getHorizontalSliderRect(1000),
        );

        dispatchTouchEvent(sliderControl, 'touchstart', [
          { identifier: 1, clientX: 400, clientY: 0 },
        ]);
        dispatchTouchEvent(document.body, 'touchmove', [
          { identifier: 1, clientX: 699, clientY: 0 },
        ]);
        dispatchTouchEvent(document.body, 'touchmove', [
          { identifier: 1, clientX: 699, clientY: 0 },
        ]);
        dispatchTouchEvent(document.body, 'touchmove', [
          { identifier: 1, clientX: 699, clientY: 0 },
        ]);

        expect(computedStyles.thumb2.getPropertyValue('left')).toBe('700px');
        dispatchTouchEvent(document.body, 'touchend', [{ identifier: 1, clientX: 0, clientY: 0 }]);
        expect(computedStyles.thumb1.getPropertyValue('left')).toBe('200px');
        expect(computedStyles.thumb2.getPropertyValue('left')).toBe('700px');
      });

      describe('prop: thumbCollisionBehavior', () => {
        function getSliderValues() {
          return Array.from(document.querySelectorAll('input[type="range"]')).map((input) =>
            Number(input.getAttribute('aria-valuenow')),
          );
        }

        it('prevents thumbs from passing each other when set to "none"', async () => {
          const screen = await render(SliderThumbHost, {
            scenario: 'collision',
            thumbCollisionBehavior: 'none',
          });

          const sliderControl = screen.getByTestId('control').element() as HTMLElement;
          vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(() =>
            getHorizontalSliderRect(1000),
          );

          dispatchTouchEvent(sliderControl, 'touchstart', [
            { identifier: 1, clientX: 200, clientY: 0 },
          ]);
          dispatchTouchEvent(document.body, 'touchmove', [
            { identifier: 1, clientX: 600, clientY: 0 },
          ]);
          dispatchTouchEvent(document.body, 'touchend', [
            { identifier: 1, clientX: 600, clientY: 0 },
          ]);

          expect(getSliderValues()).toEqual([40, 40]);
        });

        it('pushes adjacent thumbs forward when set to "push"', async () => {
          const screen = await render(SliderThumbHost, {
            scenario: 'collision',
            thumbCollisionBehavior: 'push',
          });

          const sliderControl = screen.getByTestId('control').element() as HTMLElement;
          vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(() =>
            getHorizontalSliderRect(1000),
          );

          dispatchTouchEvent(sliderControl, 'touchstart', [
            { identifier: 1, clientX: 200, clientY: 0 },
          ]);
          dispatchTouchEvent(document.body, 'touchmove', [
            { identifier: 1, clientX: 650, clientY: 0 },
          ]);
          dispatchTouchEvent(document.body, 'touchend', [
            { identifier: 1, clientX: 650, clientY: 0 },
          ]);

          expect(getSliderValues()).toEqual([65, 65]);
        });

        it('allows thumbs to swap when set to "swap"', async () => {
          const screen = await render(SliderThumbHost, {
            scenario: 'collision',
            thumbCollisionBehavior: 'swap',
          });

          const sliderControl = screen.getByTestId('control').element() as HTMLElement;
          vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(() =>
            getHorizontalSliderRect(1000),
          );

          dispatchTouchEvent(sliderControl, 'touchstart', [
            { identifier: 1, clientX: 200, clientY: 0 },
          ]);
          dispatchTouchEvent(document.body, 'touchmove', [
            { identifier: 1, clientX: 700, clientY: 0 },
          ]);
          dispatchTouchEvent(document.body, 'touchend', [
            { identifier: 1, clientX: 700, clientY: 0 },
          ]);

          expect(getSliderValues()).toEqual([40, 70]);
        });

        it('maintains minimum steps between values when swapping', async () => {
          const screen = await render(SliderThumbHost, { scenario: 'collision-swap-min-steps' });

          const sliderControl = screen.getByTestId('control').element() as HTMLElement;
          vi.spyOn(sliderControl, 'getBoundingClientRect').mockImplementation(() =>
            getHorizontalSliderRect(1000),
          );

          dispatchTouchEvent(sliderControl, 'touchstart', [
            { identifier: 1, clientX: 200, clientY: 0 },
          ]);
          dispatchTouchEvent(sliderControl, 'touchmove', [
            { identifier: 1, clientX: 500, clientY: 0 },
          ]);
          dispatchTouchEvent(sliderControl, 'touchmove', [
            { identifier: 1, clientX: 550, clientY: 0 },
          ]);
          dispatchTouchEvent(sliderControl, 'touchmove', [
            { identifier: 1, clientX: 800, clientY: 0 },
          ]);
          dispatchTouchEvent(sliderControl, 'touchend', [
            { identifier: 1, clientX: 800, clientY: 0 },
          ]);

          expect(getSliderValues()).toEqual([30, 50, 80]);
        });
      });
    });

    describe('positions the thumb when the controlled value changes externally', () => {
      it('single thumb', async () => {
        const screen = await render(SliderThumbHost, { scenario: 'external-single' });

        const thumbStyles = getComputedStyle(screen.getByTestId('thumb').element());
        expect(thumbStyles.getPropertyValue('left')).toBe('20px');

        await screen.getByRole('button', { name: 'set' }).click();
        await expect.poll(() => thumbStyles.getPropertyValue('left')).toBe('55px');
      });

      it('multiple thumbs', async () => {
        const screen = await render(SliderThumbHost, { scenario: 'external-multiple' });

        const computedStyles = {
          thumb1: getComputedStyle(screen.getByTestId('thumb-0').element()),
          thumb2: getComputedStyle(screen.getByTestId('thumb-1').element()),
        };

        expect(computedStyles.thumb1.getPropertyValue('left')).toBe('20px');
        expect(computedStyles.thumb2.getPropertyValue('left')).toBe('50px');

        await screen.getByRole('button', { name: 'set' }).click();
        await expect.poll(() => computedStyles.thumb1.getPropertyValue('left')).toBe('33px');
        await expect.poll(() => computedStyles.thumb2.getPropertyValue('left')).toBe('72px');
      });
    });

    it('thumb should not go out of bounds when the controlled value goes out of bounds', async () => {
      const screen = await render(SliderThumbHost, { scenario: 'external-out-of-bounds' });

      const thumbStyles = getComputedStyle(screen.getByTestId('thumb').element());
      expect(thumbStyles.getPropertyValue('left')).toBe('50px');

      await screen.getByRole('button', { name: 'max' }).click();
      await expect.poll(() => thumbStyles.getPropertyValue('left')).toBe('100px');

      await screen.getByRole('button', { name: 'min' }).click();
      await expect.poll(() => thumbStyles.getPropertyValue('left')).toBe('0px');
    });
  });
});
