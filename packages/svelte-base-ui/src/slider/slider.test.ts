import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { Slider } from './index.js';
import { resolveThumbCollision } from './utils.js';
import { describeConformance } from '../test/describeConformance.js';
import SliderRegressionHost from './__fixtures__/SliderRegressionHost.svelte';
import SliderDeepHost from './__fixtures__/SliderDeepHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<Slider />', () => {
  describeConformance(Slider.Root, () => ({
    refInstanceof: HTMLDivElement,
  }));

  it('resolveThumbCollision handles push, swap, none, and preserves single-element arrays', () => {
    expect(
      resolveThumbCollision('push', [20, 40], [20, 40], [20, 40], 0, 50, 0, 100, 1, 0),
    ).toEqual({ value: [50, 50], thumbIndex: 0, didSwap: false });

    expect(
      resolveThumbCollision('swap', [20, 40], [20, 40], [20, 40], 0, 60, 0, 100, 1, 0),
    ).toEqual({ value: [40, 60], thumbIndex: 1, didSwap: true });

    expect(
      resolveThumbCollision('none', [20, 40], [20, 40], [20, 40], 0, 60, 0, 100, 1, 5),
    ).toEqual({ value: [35, 40], thumbIndex: 0, didSwap: false });

    // Single-element array stays an array when isArrayValue is true (#20)
    expect(resolveThumbCollision('push', [50], [50], [50], 0, 30, 0, 100, 1, 0, true)).toEqual({
      value: [30],
      thumbIndex: 0,
      didSwap: false,
    });
  });

  it('keeps single-element array value as an array on pointerdown track press', async () => {
    const onValueChange = vi.fn();
    render(SliderRegressionHost, { mode: 'single-array', onValueChange });

    const control = screen.getByTestId('slider-control');
    vi.spyOn(control, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      right: 100,
      top: 0,
      bottom: 20,
      width: 100,
      height: 20,
      x: 0,
      y: 0,
      toJSON: () => {},
    });

    await fireEvent.pointerDown(control, { button: 0, pointerId: 1, clientX: 30, clientY: 10 });
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]![0]).toEqual([30]);
  });

  it('renders edge alignment markers and CSS custom properties for thumbAlignment="edge"', () => {
    render(SliderRegressionHost, { mode: 'edge-alignment' });

    const control = screen.getByTestId('slider-control');
    const indicator = screen.getByTestId('slider-indicator');
    const thumb = screen.getByTestId('slider-thumb');

    expect(control.hasAttribute('data-base-ui-slider-control')).toBe(true);
    expect(indicator.hasAttribute('data-base-ui-slider-indicator')).toBe(true);
    expect(thumb.style.getPropertyValue('--position')).toBeTruthy();
    expect(indicator.style.getPropertyValue('--start-position')).toBeTruthy();
  });

  it('wires Field focus/blur, user focus handlers, default range aria-valuetext, and Home/End bounds', async () => {
    const onThumbFocus = vi.fn();
    const onThumbBlur = vi.fn();
    render(SliderRegressionHost, { mode: 'range-field', onThumbFocus, onThumbBlur });

    const fieldRoot = screen.getByTestId('field-root');
    const thumb0 = screen.getByTestId('thumb-0');
    const thumb1 = screen.getByTestId('thumb-1');
    const input0 = thumb0.querySelector('input[type="range"]') as HTMLInputElement;
    const input1 = thumb1.querySelector('input[type="range"]') as HTMLInputElement;

    expect(input0.getAttribute('aria-valuetext')).toBe('20 start range');
    expect(input1.getAttribute('aria-valuetext')).toBe('80 end range');

    await fireEvent.focus(input0);
    expect(onThumbFocus).toHaveBeenCalledTimes(1);
    expect(fieldRoot.hasAttribute('data-focused')).toBe(true);

    // End on thumb 0 stops at thumb1 - step * minStepsBetweenValues (80 - 5*2 = 70)
    await fireEvent.keyDown(input0, { key: 'End' });
    expect(input0.getAttribute('aria-valuenow')).toBe('70');

    // Moving focus to sibling thumb does NOT blur field
    await fireEvent.blur(input0, { relatedTarget: input1 });
    await fireEvent.focus(input1);
    expect(onThumbBlur).toHaveBeenCalledTimes(1);
    expect(fieldRoot.hasAttribute('data-focused')).toBe(true);

    // Blurring outside slider clears data-focused and sets data-touched
    await fireEvent.blur(input1, { relatedTarget: document.body });
    expect(fieldRoot.hasAttribute('data-focused')).toBe(false);
    expect(fieldRoot.hasAttribute('data-touched')).toBe(true);
  });

  it('ignores ancestor data-index (e.g. Tabs.Panel) on track click and uses CSS translate on thumb', async () => {
    const onValueChange = vi.fn();
    render(SliderRegressionHost, { mode: 'inside-tabs', onValueChange });

    const panel = screen.getByTestId('tabs-panel-second');
    expect(panel.getAttribute('data-index')).toBe('1');

    const control = screen.getByTestId('slider-control');
    const track = screen.getByTestId('slider-track');
    const thumb = screen.getByTestId('slider-thumb');
    expect(thumb.style.translate).toBe('-50% -50%');

    vi.spyOn(control, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      right: 100,
      top: 0,
      bottom: 20,
      width: 100,
      height: 20,
      x: 0,
      y: 0,
      toJSON: () => {},
    });

    await fireEvent.pointerDown(track, { button: 0, pointerId: 1, clientX: 25, clientY: 10 });
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]![0]).toBe(25);
  });

  describe('deep behavioral parity', () => {
    it('supports Arrow, Shift+Arrow, PageUp/PageDown, Home, and End keyboard navigation', async () => {
      const onValueChange = vi.fn();
      const onValueCommitted = vi.fn();
      render(SliderDeepHost, {
        defaultValue: 50,
        min: 0,
        max: 100,
        step: 5,
        largeStep: 20,
        onValueChange,
        onValueCommitted,
      });

      const thumb = screen.getByTestId('thumb-0');
      const input = thumb.querySelector('input[type="range"]') as HTMLInputElement;

      await fireEvent.keyDown(input, { key: 'ArrowRight' });
      expect(input.value).toBe('55');

      await fireEvent.keyDown(input, { key: 'ArrowLeft' });
      expect(input.value).toBe('50');

      await fireEvent.keyDown(input, { key: 'PageUp' });
      expect(input.value).toBe('70');

      await fireEvent.keyDown(input, { key: 'PageDown' });
      expect(input.value).toBe('50');

      await fireEvent.keyDown(input, { key: 'End' });
      expect(input.value).toBe('100');

      await fireEvent.keyDown(input, { key: 'Home' });
      expect(input.value).toBe('0');
      expect(onValueCommitted).toHaveBeenLastCalledWith(0, expect.anything());
    });

    it('inverts ArrowLeft and ArrowRight in RTL direction', async () => {
      render(SliderDeepHost, { defaultValue: 50, step: 5, direction: 'rtl' });
      const input = screen
        .getByTestId('thumb-0')
        .querySelector('input[type="range"]') as HTMLInputElement;

      await fireEvent.keyDown(input, { key: 'ArrowLeft' });
      expect(input.value).toBe('55');

      await fireEvent.keyDown(input, { key: 'ArrowRight' });
      expect(input.value).toBe('50');
    });

    it('supports vertical orientation with aria-orientation and ArrowUp/ArrowDown', async () => {
      render(SliderDeepHost, { defaultValue: 40, step: 10, orientation: 'vertical' });
      const root = screen.getByTestId('slider-root');
      const input = screen
        .getByTestId('thumb-0')
        .querySelector('input[type="range"]') as HTMLInputElement;

      expect(root).toHaveAttribute('data-orientation', 'vertical');
      expect(input).toHaveAttribute('aria-orientation', 'vertical');

      await fireEvent.keyDown(input, { key: 'ArrowUp' });
      expect(input.value).toBe('50');

      await fireEvent.keyDown(input, { key: 'ArrowDown' });
      expect(input.value).toBe('40');
    });

    it('enforces minStepsBetweenValues on multi-thumb range sliders', async () => {
      render(SliderDeepHost, {
        defaultValue: [40, 50],
        min: 0,
        max: 100,
        step: 5,
        minStepsBetweenValues: 2,
      });

      const input0 = screen
        .getByTestId('thumb-0')
        .querySelector('input[type="range"]') as HTMLInputElement;
      const input1 = screen
        .getByTestId('thumb-1')
        .querySelector('input[type="range"]') as HTMLInputElement;

      // Minimum gap is 2 * 5 = 10, so thumb 0 cannot pass 40 while thumb 1 is at 50
      await fireEvent.keyDown(input0, { key: 'ArrowRight' });
      expect(input0.value).toBe('40');
      expect(input1.value).toBe('50');

      // Moving thumb 1 up allows thumb 0 to follow
      await fireEvent.keyDown(input1, { key: 'ArrowRight' });
      expect(input1.value).toBe('55');
      await fireEvent.keyDown(input0, { key: 'ArrowRight' });
      expect(input0.value).toBe('45');
    });

    it('keeps thumb value unchanged when onValueChange cancels and blocks edits when disabled', async () => {
      const { rerender } = render(SliderDeepHost, {
        defaultValue: 30,
        onValueChange: (_v: number | number[], details: { cancel: () => void }) => details.cancel(),
      });
      const input = screen
        .getByTestId('thumb-0')
        .querySelector('input[type="range"]') as HTMLInputElement;

      await fireEvent.keyDown(input, { key: 'ArrowRight' });
      expect(input.value).toBe('30');

      await rerender({ defaultValue: 30, disabled: true });
      expect(screen.getByTestId('slider-root')).toHaveAttribute('data-disabled');
      expect(input.disabled).toBe(true);
    });

    it('renders current value in Slider.Value and submits single and multi-thumb FormData values', async () => {
      const { unmount } = render(SliderDeepHost, {
        defaultValue: 25,
        name: 'volume',
        inForm: true,
      });
      const valueEl = screen.getByTestId('slider-value');
      const input = screen
        .getByTestId('thumb-0')
        .querySelector('input[type="range"]') as HTMLInputElement;

      expect(valueEl).toHaveTextContent('25');
      await fireEvent.keyDown(input, { key: 'ArrowRight' });
      expect(valueEl).toHaveTextContent('26');

      const form = screen.getByTestId('slider-form') as HTMLFormElement;
      expect(new FormData(form).get('volume')).toBe('26');
      unmount();

      render(SliderDeepHost, {
        defaultValue: [20, 80],
        name: 'range',
        inForm: true,
      });
      const rangeForm = screen.getByTestId('slider-form') as HTMLFormElement;
      expect(new FormData(rangeForm).getAll('range')).toEqual(['20', '80']);
    });
  });
});
