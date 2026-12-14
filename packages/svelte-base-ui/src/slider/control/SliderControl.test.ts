import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { Slider } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { getHorizontalSliderRect, makeRect } from '../__fixtures__/test-utils.js';
import SliderControlHost from './__fixtures__/SliderControlHost.svelte';

describe('<Slider.Control />', () => {
  describeConformance(Slider.Control, () => ({
    wrapper: Slider.Root,
    refInstanceof: window.HTMLDivElement,
  }));

  it('does not apply a tabIndex by default', () => {
    render(SliderControlHost, { scenario: 'default' });

    expect(screen.getByTestId('control')).not.toHaveAttribute('tabindex');
  });

  it('throws a descriptive error when rendered outside <Slider.Root>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(Slider.Control)).toThrow(
        'Base UI: SliderRootContext is missing. Slider parts must be placed within <Slider.Root>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('moves the first of several thumbs stacked at the maximum', () => {
    const onValueChange = vi.fn();

    render(SliderControlHost, { scenario: 'stacked-max', onValueChange });

    const control = screen.getByTestId('control');
    const lastThumb = screen.getByTestId('thumb-2');
    vi.spyOn(control, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);
    vi.spyOn(lastThumb, 'getBoundingClientRect').mockReturnValue(makeRect(90, 0, 20, 10));

    fireEvent.pointerDown(lastThumb, { buttons: 1, clientX: 100 });
    fireEvent.pointerMove(document.body, { buttons: 1, clientX: 50 });

    expect(onValueChange).toHaveBeenLastCalledWith(
      [50, 100, 100],
      expect.objectContaining({ activeThumbIndex: 0, reason: 'drag' }),
    );
  });

  it('clears the grabbed offset when swapping to a thumb that is not rendered', () => {
    const onValueChange = vi.fn();

    render(SliderControlHost, { scenario: 'swap-unrendered-thumb', onValueChange });

    const control = screen.getByTestId('control');
    const thumb = screen.getByTestId('thumb');
    vi.spyOn(control, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);
    vi.spyOn(thumb, 'getBoundingClientRect').mockReturnValue(makeRect(10, 0, 20, 10));

    fireEvent.pointerDown(thumb, { buttons: 1, clientX: 30 });
    fireEvent.pointerMove(document.body, { buttons: 1, clientX: 70 });
    fireEvent.pointerMove(document.body, { buttons: 1, clientX: 80 });

    expect(onValueChange).toHaveBeenLastCalledWith(
      [40, 80],
      expect.objectContaining({ activeThumbIndex: 1, reason: 'drag' }),
    );
  });

  it('ignores a drag when collision behavior cannot satisfy the minimum distance', () => {
    const onValueChange = vi.fn();

    render(SliderControlHost, { scenario: 'min-distance-none', onValueChange });

    const control = screen.getByTestId('control');
    const thumb = screen.getByTestId('thumb');
    vi.spyOn(control, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);
    vi.spyOn(thumb, 'getBoundingClientRect').mockReturnValue(makeRect(10, 0, 20, 10));

    fireEvent.pointerDown(thumb, { button: 0, buttons: 1, clientX: 20 });
    fireEvent.pointerMove(document.body, { buttons: 1, clientX: 80 });

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it.each([
    {
      name: 'horizontal',
      orientation: 'horizontal' as const,
      controlRect: makeRect(0, 0, 100, 10),
      thumbRect: makeRect(40, 0, 20, 10),
      pointer: { clientX: 10, clientY: 5 },
    },
    {
      name: 'vertical',
      orientation: 'vertical' as const,
      controlRect: makeRect(0, 0, 10, 100),
      thumbRect: makeRect(0, 40, 10, 20),
      pointer: { clientX: 5, clientY: 90 },
    },
  ])(
    'accounts for the thumb size when pressing an inset $name control',
    ({ orientation, controlRect, thumbRect, pointer }) => {
      const onValueChange = vi.fn();

      render(SliderControlHost, { scenario: 'inset', orientation, onValueChange });

      const control = screen.getByTestId('control');
      vi.spyOn(control, 'getBoundingClientRect').mockReturnValue(controlRect);
      vi.spyOn(screen.getByTestId('thumb'), 'getBoundingClientRect').mockReturnValue(thumbRect);

      fireEvent.pointerDown(control, { button: 0, buttons: 1, ...pointer });

      expect(onValueChange).toHaveBeenCalledWith(
        0,
        expect.objectContaining({ activeThumbIndex: 0, reason: 'track-press' }),
      );
    },
  );

  it('preserves single-element array values on track press', () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();

    render(SliderControlHost, {
      scenario: 'single-array',
      onValueChange,
      onValueCommitted,
    });

    const control = screen.getByTestId('control');
    vi.spyOn(control, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);
    Object.defineProperties(control, {
      setPointerCapture: { configurable: true, value: vi.fn() },
      hasPointerCapture: { configurable: true, value: () => false },
    });

    fireEvent.pointerDown(control, { button: 0, buttons: 1, clientX: 50 });
    fireEvent.pointerUp(document.body, { buttons: 0, clientX: 50 });

    expect(onValueChange.mock.calls[0]?.[0]).toEqual([50]);
    expect(onValueCommitted.mock.calls[0]?.[0]).toEqual([50]);
  });

  it('releases pointer capture when the interaction ends', () => {
    render(SliderControlHost, { scenario: 'release-capture' });

    const control = screen.getByTestId('control');
    vi.spyOn(control, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);
    const releasePointerCapture = vi.fn();
    Object.defineProperties(control, {
      setPointerCapture: { configurable: true, value: vi.fn() },
      hasPointerCapture: { configurable: true, value: () => true },
      releasePointerCapture: { configurable: true, value: releasePointerCapture },
    });

    fireEvent.pointerDown(control, {
      pointerId: 7,
      pointerType: 'mouse',
      button: 0,
      buttons: 1,
      clientX: 40,
    });
    fireEvent.pointerUp(document.body, {
      pointerId: 7,
      pointerType: 'mouse',
      buttons: 0,
      clientX: 40,
    });

    expect(releasePointerCapture).toHaveBeenCalledWith(7);
  });

  it('degrades safely when a custom render function drops the control ref', () => {
    const onValueChange = vi.fn();
    const { unmount } = render(SliderControlHost, { scenario: 'dropped-ref', onValueChange });

    fireEvent.pointerDown(screen.getByTestId('control'), {
      button: 0,
      buttons: 1,
      clientX: 80,
    });
    expect(onValueChange).not.toHaveBeenCalled();

    unmount();
  });

  describe('cancelled gestures', () => {
    it.each(['mouse', 'pen'])(
      'commits and ends a %s drag on pointercancel',
      (pointerType: string) => {
        const onValueChange = vi.fn();
        const onValueCommitted = vi.fn();

        render(SliderControlHost, {
          scenario: 'cancelled',
          onValueChange,
          onValueCommitted,
        });

        const control = screen.getByTestId('control');
        const elsewhere = screen.getByTestId('elsewhere');
        vi.spyOn(control, 'getBoundingClientRect').mockImplementation(getHorizontalSliderRect);
        Object.defineProperties(control, {
          setPointerCapture: { configurable: true, value: vi.fn() },
          hasPointerCapture: { configurable: true, value: () => false },
          releasePointerCapture: { configurable: true, value: vi.fn() },
        });

        const pointer = { pointerId: 7, pointerType };

        fireEvent.pointerDown(control, { ...pointer, button: 0, buttons: 1, clientX: 40 });
        fireEvent.pointerMove(document.body, { ...pointer, buttons: 1, clientX: 70 });
        expect(control).toHaveAttribute('data-dragging', '');

        fireEvent.pointerCancel(document.body, pointer);

        expect(onValueCommitted.mock.calls.length).toBe(1);
        expect(onValueCommitted.mock.calls[0]?.[0]).toBe(70);
        expect(control).not.toHaveAttribute('data-dragging');

        onValueChange.mockClear();
        fireEvent.pointerDown(elsewhere, { ...pointer, button: 0, buttons: 1, clientX: 90 });
        fireEvent.pointerMove(elsewhere, { ...pointer, buttons: 1, clientX: 90 });
        fireEvent.pointerUp(elsewhere, { ...pointer, buttons: 0, clientX: 90 });

        expect(onValueChange).not.toHaveBeenCalled();
        expect(onValueCommitted.mock.calls.length).toBe(1);
      },
    );
  });
});
