import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from 'vitest-browser-svelte';
import {
  dispatchPointerEvent,
  dispatchTouchEvent,
  getHorizontalSliderRect,
} from '../utils/test-utils.js';
import SliderControlHost from './__fixtures__/SliderControlHost.svelte';

const hasTouch = typeof Touch !== 'undefined';

afterEach(() => {
  cleanup();
});

describe('<Slider.Control /> (browser)', () => {
  it.skipIf(!hasTouch)('handles touch interactions that originate on a text node', async () => {
    const onValueChange = vi.fn();

    const screen = await render(SliderControlHost, {
      scenario: 'text-node',
      onValueChange,
    });

    const control = screen.getByTestId('control').element() as HTMLElement;
    vi.spyOn(control, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);
    const textNode = screen.getByTestId('track-text').element().firstChild!;

    dispatchTouchEvent(textNode, 'touchstart', [{ identifier: 1, clientX: 60, clientY: 0 }]);

    expect(onValueChange).toHaveBeenCalledWith(
      60,
      expect.objectContaining({ activeThumbIndex: 0, reason: 'track-press' }),
    );
  });

  it.skipIf(!hasTouch)('ignores touch interactions when no thumbs are composed', async () => {
    const onValueChange = vi.fn();

    const screen = await render(SliderControlHost, {
      scenario: 'no-thumbs-inset',
      onValueChange,
    });

    const control = screen.getByTestId('control').element() as HTMLElement;
    dispatchTouchEvent(control, 'touchstart', [{ identifier: 1, clientX: 60, clientY: 0 }]);
    dispatchTouchEvent(document.body, 'touchmove', [{ identifier: 1, clientX: 80, clientY: 0 }]);

    expect(onValueChange).not.toHaveBeenCalled();
  });

  describe('cancelled gestures', () => {
    async function renderCancelTestSlider() {
      const onValueChange = vi.fn();
      const onValueCommitted = vi.fn();

      const result = await render(SliderControlHost, {
        scenario: 'cancelled',
        disabled: false,
        onValueChange,
        onValueCommitted,
      });

      const control = result.getByTestId('control').element() as HTMLElement;
      const elsewhere = result.getByTestId('elsewhere').element() as HTMLElement;
      vi.spyOn(control, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);
      Object.defineProperties(control, {
        setPointerCapture: { configurable: true, value: vi.fn() },
        hasPointerCapture: { configurable: true, value: () => false },
        releasePointerCapture: { configurable: true, value: vi.fn() },
      });

      return {
        control,
        elsewhere,
        onValueChange,
        onValueCommitted,
        rerender: (props: { disabled: boolean }) =>
          result.rerender({
            scenario: 'cancelled',
            disabled: props.disabled,
            onValueChange,
            onValueCommitted,
          }),
      };
    }

    it.skipIf(!hasTouch).each(['touchend', 'touchcancel'] as const)(
      'ignores %s from another finger during a touch drag',
      async (eventName: 'touchend' | 'touchcancel') => {
        const { control, elsewhere, onValueChange, onValueCommitted } =
          await renderCancelTestSlider();
        const pointer = { pointerId: 1, pointerType: 'touch' };

        dispatchPointerEvent(control, 'pointerdown', {
          ...pointer,
          button: 0,
          buttons: 1,
          clientX: 40,
        });
        dispatchTouchEvent(control, 'touchstart', [{ identifier: 1, clientX: 40, clientY: 0 }]);
        dispatchTouchEvent(document.body, 'touchmove', [
          { identifier: 1, clientX: 70, clientY: 0 },
        ]);
        dispatchTouchEvent(elsewhere, 'touchstart', [{ identifier: 2, clientX: 90, clientY: 0 }]);
        dispatchTouchEvent(elsewhere, eventName, [{ identifier: 2, clientX: 90, clientY: 0 }]);

        expect(onValueCommitted).not.toHaveBeenCalled();
        expect(control.getAttribute('data-dragging')).toBe('');

        dispatchTouchEvent(document.body, 'touchmove', [
          { identifier: 1, clientX: 80, clientY: 0 },
        ]);
        expect(onValueChange.mock.calls.at(-1)?.[0]).toBe(80);

        dispatchTouchEvent(document.body, 'touchcancel', [
          { identifier: 1, clientX: 80, clientY: 0 },
        ]);
        expect(onValueCommitted).toHaveBeenCalledTimes(1);
        expect(onValueCommitted).toHaveBeenCalledWith(
          80,
          expect.objectContaining({ reason: 'drag' }),
        );
        expect(control.hasAttribute('data-dragging')).toBe(false);
      },
    );

    it.skipIf(!hasTouch).each(['mouse', 'pen'])(
      'ends a cancelled %s drag after disabling and re-enabling during a touch drag',
      async (pointerType: string) => {
        const { control, elsewhere, onValueChange, onValueCommitted, rerender } =
          await renderCancelTestSlider();

        dispatchPointerEvent(control, 'pointerdown', {
          pointerId: 1,
          pointerType: 'touch',
          button: 0,
          buttons: 1,
          clientX: 40,
        });
        dispatchTouchEvent(control, 'touchstart', [{ identifier: 1, clientX: 40, clientY: 0 }]);
        await rerender({ disabled: true });
        dispatchTouchEvent(document.body, 'touchcancel', [
          { identifier: 1, clientX: 40, clientY: 0 },
        ]);
        await rerender({ disabled: false });

        const pointer = { pointerId: 7, pointerType };
        dispatchPointerEvent(control, 'pointerdown', {
          ...pointer,
          button: 0,
          buttons: 1,
          clientX: 50,
        });
        dispatchPointerEvent(document.body, 'pointermove', {
          ...pointer,
          buttons: 1,
          clientX: 70,
        });
        dispatchPointerEvent(document.body, 'pointercancel', pointer);

        expect(onValueCommitted).toHaveBeenCalledTimes(1);
        expect(onValueCommitted).toHaveBeenCalledWith(
          70,
          expect.objectContaining({ reason: 'drag' }),
        );
        expect(control.hasAttribute('data-dragging')).toBe(false);

        onValueChange.mockClear();
        dispatchPointerEvent(elsewhere, 'pointermove', { ...pointer, buttons: 1, clientX: 90 });
        dispatchPointerEvent(elsewhere, 'pointerup', { ...pointer, buttons: 0, clientX: 90 });
        expect(onValueChange).not.toHaveBeenCalled();
        expect(onValueCommitted).toHaveBeenCalledTimes(1);
      },
    );

    it.skipIf(!hasTouch)(
      'keeps a touch drag going after pointercancel and commits and ends it on touchcancel',
      async () => {
        const { control, elsewhere, onValueChange, onValueCommitted } =
          await renderCancelTestSlider();
        const pointer = { pointerId: 1, pointerType: 'touch' };

        dispatchPointerEvent(control, 'pointerdown', {
          ...pointer,
          button: 0,
          buttons: 1,
          clientX: 40,
        });
        dispatchTouchEvent(control, 'touchstart', [{ identifier: 1, clientX: 40, clientY: 0 }]);
        dispatchPointerEvent(document.body, 'pointercancel', pointer);
        dispatchTouchEvent(document.body, 'touchmove', [
          { identifier: 1, clientX: 70, clientY: 0 },
        ]);

        expect(onValueChange.mock.calls.at(-1)?.[0]).toBe(70);

        dispatchTouchEvent(document.body, 'touchcancel', [
          { identifier: 1, clientX: 70, clientY: 0 },
        ]);

        expect(onValueCommitted.mock.calls.length).toBe(1);
        expect(onValueCommitted.mock.calls[0]?.[0]).toBe(70);
        expect(control.hasAttribute('data-dragging')).toBe(false);

        onValueChange.mockClear();
        dispatchPointerEvent(elsewhere, 'pointerdown', {
          pointerId: 2,
          pointerType: 'touch',
          buttons: 1,
        });
        dispatchTouchEvent(elsewhere, 'touchstart', [{ identifier: 2, clientX: 90, clientY: 0 }]);
        dispatchTouchEvent(document.body, 'touchmove', [
          { identifier: 2, clientX: 90, clientY: 0 },
        ]);
        dispatchPointerEvent(elsewhere, 'pointerup', {
          pointerId: 2,
          pointerType: 'touch',
          buttons: 0,
        });
        dispatchTouchEvent(document.body, 'touchend', [{ identifier: 2, clientX: 90, clientY: 0 }]);

        expect(onValueChange).not.toHaveBeenCalled();
        expect(onValueCommitted.mock.calls.length).toBe(1);
      },
    );
  });

  it('does not resurrect a removed thumb value when the range shrinks mid-drag', async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();

    const screen = await render(SliderControlHost, {
      scenario: 'shrink-mid-drag',
      onValueChange,
      onValueCommitted,
    });

    const control = screen.getByTestId('control').element() as HTMLElement;
    vi.spyOn(control, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

    dispatchPointerEvent(screen.getByTestId('thumb-2').element(), 'pointerdown', {
      buttons: 1,
      clientX: 30,
    });
    dispatchPointerEvent(document.body, 'pointermove', { buttons: 1, clientX: 50 });

    expect(onValueChange).toHaveBeenCalledWith(
      [10, 20, 100],
      expect.objectContaining({ reason: 'drag' }),
    );

    const shrinkBtn = screen.getByRole('button', { name: 'shrink' }).element() as HTMLButtonElement;
    shrinkBtn.click();
    await expect
      .poll(() => document.querySelectorAll('input[type="range"]').length)
      .toBe(2);

    onValueChange.mockClear();
    onValueCommitted.mockClear();

    dispatchPointerEvent(document.body, 'pointermove', { buttons: 1, clientX: 50 });
    dispatchPointerEvent(document.body, 'pointerup', { buttons: 0, clientX: 50 });

    expect(onValueChange).not.toHaveBeenCalled();
    expect(onValueCommitted).not.toHaveBeenCalled();
  });

  it('does not commit a stale value when the range shrinks mid-drag and the pressed thumb stays valid', async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();

    const screen = await render(SliderControlHost, {
      scenario: 'shrink-mid-drag',
      onValueChange,
      onValueCommitted,
    });

    const control = screen.getByTestId('control').element() as HTMLElement;
    vi.spyOn(control, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

    dispatchPointerEvent(screen.getByTestId('thumb-1').element(), 'pointerdown', {
      buttons: 1,
      clientX: 20,
    });
    dispatchPointerEvent(document.body, 'pointermove', { buttons: 1, clientX: 40 });

    expect(onValueChange).toHaveBeenCalled();
    expect(onValueChange.mock.calls.at(-1)?.[0]).toHaveLength(3);

    const shrinkBtn = screen.getByRole('button', { name: 'shrink' }).element() as HTMLButtonElement;
    shrinkBtn.click();
    await expect
      .poll(() => document.querySelectorAll('input[type="range"]').length)
      .toBe(2);

    onValueChange.mockClear();
    onValueCommitted.mockClear();

    dispatchPointerEvent(document.body, 'pointerup', { buttons: 0, clientX: 40 });

    expect(onValueCommitted).not.toHaveBeenCalled();
  });

  it('clears cached interaction state when the controlled range grows mid-drag', async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();

    const screen = await render(SliderControlHost, {
      scenario: 'grow-mid-drag',
      onValueChange,
      onValueCommitted,
    });

    const control = screen.getByTestId('control').element() as HTMLElement;
    vi.spyOn(control, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);

    dispatchPointerEvent(screen.getByTestId('thumb-1').element(), 'pointerdown', {
      buttons: 1,
      clientX: 20,
    });
    dispatchPointerEvent(document.body, 'pointermove', { buttons: 1, clientX: 40 });

    const growBtn = screen.getByRole('button', { name: 'grow' }).element() as HTMLButtonElement;
    growBtn.click();
    await expect
      .poll(() => document.querySelectorAll('input[type="range"]').length)
      .toBe(3);

    onValueChange.mockClear();
    onValueCommitted.mockClear();
    dispatchPointerEvent(document.body, 'pointerup', { buttons: 0, clientX: 40 });

    expect(onValueCommitted).not.toHaveBeenCalled();

    dispatchPointerEvent(screen.getByTestId('thumb-2').element(), 'pointerdown', {
      buttons: 1,
      clientX: 30,
    });
    dispatchPointerEvent(document.body, 'pointermove', { buttons: 1, clientX: 80 });
    dispatchPointerEvent(document.body, 'pointerup', { buttons: 0, clientX: 80 });

    const nextValue = onValueChange.mock.lastCall?.[0];
    expect(nextValue).toEqual([10, 20, 100]);
    expect(onValueCommitted).toHaveBeenCalledWith(
      nextValue,
      expect.objectContaining({ reason: 'drag' }),
    );
  });
});
