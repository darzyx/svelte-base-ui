import { afterEach, beforeEach, expect, describe, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import { NumberField } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { CHANGE_VALUE_TICK_DELAY, START_AUTO_CHANGE_DELAY } from '../utils/constants.js';
import NumberFieldTestHost from '../__fixtures__/NumberFieldTestHost.svelte';

// Mirrors the touch settle delay in `createPressAndHold`.
const TOUCH_TIMEOUT = 50;

describe('<NumberField.Increment />', () => {
  describeConformance(NumberField.Increment, () => ({
    refInstanceof: HTMLButtonElement,
    wrapper: NumberField.Root,
    renderTag: 'button',
    isButtonLike: true,
  }));

  describe('press and hold', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('stops the hold on release when an ancestor stops pointerup propagation', async () => {
      render(NumberFieldTestHost, {
        rootProps: { defaultValue: 0 },
        withIncrement: true,
        stopAncestorPointerUp: true,
      });

      const button = screen.getByRole('button');
      const input = screen.getByRole('textbox');

      await fireEvent.pointerDown(button, { pointerType: 'mouse' });

      expect(input).toHaveValue('1');

      await fireEvent.pointerUp(button, { pointerType: 'mouse' });
      await fireEvent.mouseUp(button);

      await vi.advanceTimersByTimeAsync(START_AUTO_CHANGE_DELAY);
      await vi.advanceTimersByTimeAsync(CHANGE_VALUE_TICK_DELAY);
      await vi.advanceTimersByTimeAsync(CHANGE_VALUE_TICK_DELAY);

      expect(input).toHaveValue('1');
    });

    it('starts the hold once a touch press settles and ignores the compatibility click', async () => {
      render(NumberFieldTestHost, {
        rootProps: { defaultValue: 0 },
        withIncrement: true,
      });

      const input = screen.getByRole('textbox');
      const increment = screen.getByRole('button', { name: 'Increase' });

      await fireEvent.touchStart(increment);
      await fireEvent.pointerDown(increment, { pointerType: 'touch' });

      expect(input).toHaveValue('0');

      await vi.advanceTimersByTimeAsync(TOUCH_TIMEOUT);

      expect(input).toHaveValue('1');

      await vi.advanceTimersByTimeAsync(START_AUTO_CHANGE_DELAY);
      await vi.advanceTimersByTimeAsync(CHANGE_VALUE_TICK_DELAY);
      await vi.advanceTimersByTimeAsync(CHANGE_VALUE_TICK_DELAY);

      expect(input).toHaveValue('3');

      await fireEvent.pointerUp(increment, { pointerType: 'touch' });
      await fireEvent.touchEnd(increment);
      await fireEvent.click(increment, { detail: 1 });

      await vi.advanceTimersByTimeAsync(CHANGE_VALUE_TICK_DELAY);

      expect(input).toHaveValue('3');
    });

    it('does not start the hold when the touch moves like a scroll', async () => {
      render(NumberFieldTestHost, {
        rootProps: { defaultValue: 0 },
        withIncrement: true,
      });

      const input = screen.getByRole('textbox');
      const increment = screen.getByRole('button', { name: 'Increase' });

      await fireEvent.touchStart(increment);
      await fireEvent.pointerDown(increment, { pointerType: 'touch', clientX: 0, clientY: 0 });
      await fireEvent.pointerMove(increment, { pointerType: 'touch', clientX: 0, clientY: 20 });

      await vi.advanceTimersByTimeAsync(TOUCH_TIMEOUT);
      await vi.advanceTimersByTimeAsync(START_AUTO_CHANGE_DELAY);
      await vi.advanceTimersByTimeAsync(CHANGE_VALUE_TICK_DELAY);

      expect(input).toHaveValue('0');
    });

    it('treats a touch press with several small moves as a tap', async () => {
      render(NumberFieldTestHost, {
        rootProps: { defaultValue: 0 },
        withIncrement: true,
      });

      const input = screen.getByRole('textbox');
      const increment = screen.getByRole('button', { name: 'Increase' });

      await fireEvent.touchStart(increment);
      await fireEvent.pointerDown(increment, { pointerType: 'touch', clientX: 0, clientY: 0 });
      await fireEvent.pointerMove(increment, { pointerType: 'touch', clientX: 1, clientY: 0 });
      await fireEvent.pointerMove(increment, { pointerType: 'touch', clientX: 2, clientY: 0 });
      await fireEvent.pointerMove(increment, { pointerType: 'touch', clientX: 3, clientY: 0 });

      await vi.advanceTimersByTimeAsync(TOUCH_TIMEOUT);
      await vi.advanceTimersByTimeAsync(START_AUTO_CHANGE_DELAY);

      expect(input).toHaveValue('0');

      await fireEvent.pointerUp(increment, { pointerType: 'touch' });
      await fireEvent.touchEnd(increment);
      await fireEvent.click(increment, { detail: 1 });

      expect(input).toHaveValue('1');
    });
  });

  it('places the caret at the end of the input when a mouse press focuses it', async () => {
    render(NumberFieldTestHost, {
      rootProps: { defaultValue: 100 },
      withIncrement: true,
    });

    const button = screen.getByRole('button');
    const input = screen.getByRole<HTMLInputElement>('textbox');

    await fireEvent.pointerDown(button, { pointerType: 'mouse', button: 0 });

    expect(document.activeElement).toBe(input);
    expect(input.selectionStart).toBe(input.value.length);
    expect(input.selectionEnd).toBe(input.value.length);
  });

  describe('prop: snapOnStep', () => {
    it('should increment by exact step without rounding when snapOnStep is false', async () => {
      render(NumberFieldTestHost, {
        rootProps: { defaultValue: 2.7, step: 2, snapOnStep: false },
        withIncrement: true,
      });

      const button = screen.getByRole('button');
      await fireEvent.click(button);

      expect(screen.getByRole('textbox')).toHaveValue((4.7).toLocaleString());
    });

    it('should snap on increment when snapOnStep is true', async () => {
      render(NumberFieldTestHost, {
        rootProps: { defaultValue: 1.3, snapOnStep: true },
        withIncrement: true,
      });

      const button = screen.getByRole('button');
      await fireEvent.click(button);

      expect(screen.getByRole('textbox')).toHaveValue('2');

      await fireEvent.input(screen.getByRole('textbox'), { target: { value: '1.9' } });
      await fireEvent.click(button);

      expect(screen.getByRole('textbox')).toHaveValue('2');

      await fireEvent.input(screen.getByRole('textbox'), { target: { value: '-0.2' } });
      await fireEvent.click(button);

      expect(screen.getByRole('textbox')).toHaveValue('0');
    });

    it('should increment with respect to the min value', async () => {
      render(NumberFieldTestHost, {
        rootProps: { defaultValue: 1, min: 1, step: 2, snapOnStep: true },
        withIncrement: true,
      });

      const button = screen.getByRole('button');
      const input = screen.getByRole('textbox');

      await fireEvent.click(button);
      expect(input).toHaveValue('3');

      await fireEvent.click(button);
      expect(input).toHaveValue('5');

      await fireEvent.input(input, { target: { value: '1.112' } });
      await fireEvent.click(button);
      expect(input).toHaveValue('3');

      await fireEvent.input(input, { target: { value: '0.999' } });
      await fireEvent.click(button);
      expect(input).toHaveValue('1');
    });
  });
});
