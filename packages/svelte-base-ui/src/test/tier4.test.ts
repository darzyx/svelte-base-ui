import { describe, expect, it, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import { tick } from 'svelte';
import { parseNumber } from '../number-field/parse.js';
import { resolveThumbCollision } from '../slider/utils.js';
import { renderAndHydrate } from './hydrate.js';
import Tier4Host from './__fixtures__/Tier4Host.svelte';

describe('Tier 4 Complex Inputs & ScrollArea (Slider, NumberField, OTPField, ScrollArea)', () => {
  describe('<Slider />', () => {
    it('steps with Arrow/Shift+Arrow/Home/End keys and commits value changes', async () => {
      const onChange = vi.fn();
      const onCommit = vi.fn();
      const { getByTestId } = render(Tier4Host, {
        mode: 'slider-single',
        onSliderChange: onChange,
        onSliderCommit: onCommit,
      });

      const thumb = getByTestId('slider-thumb');
      const input = thumb.querySelector('input[type="range"]') as HTMLInputElement;
      expect(input).toHaveAttribute('aria-valuenow', '40');
      expect(getByTestId('slider-value')).toHaveTextContent('40');

      await fireEvent.keyDown(input, { key: 'ArrowRight' });
      await tick();
      expect(input).toHaveAttribute('aria-valuenow', '45');
      expect(getByTestId('slider-value')).toHaveTextContent('45');
      expect(onCommit).toHaveBeenCalledTimes(1);

      await fireEvent.keyDown(input, { key: 'ArrowRight', shiftKey: true });
      await tick();
      expect(input).toHaveAttribute('aria-valuenow', '65');

      await fireEvent.keyDown(input, { key: 'End' });
      await tick();
      expect(input).toHaveAttribute('aria-valuenow', '100');

      await fireEvent.keyDown(input, { key: 'Home' });
      await tick();
      expect(input).toHaveAttribute('aria-valuenow', '0');
    });

    it('supports range sliders and thumbCollisionBehavior (push, swap, none)', async () => {
      const { getByTestId } = render(Tier4Host, {
        mode: 'slider-range',
        minStepsBetweenValues: 2,
      });

      expect(getByTestId('range-value')).toHaveTextContent('20 – 80');
      const input0 = getByTestId('range-thumb-0').querySelector('input') as HTMLInputElement;
      await fireEvent.keyDown(input0, { key: 'ArrowRight' });
      await tick();
      expect(getByTestId('range-value')).toHaveTextContent('25 – 80');

      // Direct verification of push, swap, and none collision resolution
      expect(
        resolveThumbCollision('push', [20, 40], [20, 40], [20, 40], 0, 50, 0, 100, 5, 2).value,
      ).toEqual([50, 60]);
      expect(
        resolveThumbCollision('none', [20, 40], [20, 40], [20, 40], 0, 50, 0, 100, 5, 2).value,
      ).toEqual([30, 40]);
      const swapped = resolveThumbCollision(
        'swap',
        [20, 40],
        [20, 40],
        [20, 40],
        0,
        55,
        0,
        100,
        5,
        0,
      );
      expect(swapped.didSwap).toBe(true);
      expect(swapped.thumbIndex).toBe(1);
      expect(swapped.value).toEqual([40, 55]);
    });
  });

  describe('<NumberField />', () => {
    it('steps via Increment/Decrement buttons, keyboard, and parses international numerals', async () => {
      const onNumberChange = vi.fn();
      const { getByTestId } = render(Tier4Host, {
        mode: 'number-field',
        onNumberChange,
      });

      const input = getByTestId('nf-input') as HTMLInputElement;
      expect(input.value).toBe('10');

      await fireEvent.click(getByTestId('nf-inc'));
      await tick();
      expect(input.value).toBe('11');

      await fireEvent.click(getByTestId('nf-dec'));
      await tick();
      expect(input.value).toBe('10');

      await fireEvent.keyDown(input, { key: 'ArrowUp', shiftKey: true });
      await tick();
      expect(input.value).toBe('20');

      await fireEvent.keyDown(input, { key: 'ArrowDown', altKey: true });
      await tick();
      expect(input.value).toBe('19.5');

      // International numeral parsing (Arabic-Indic, Persian, Han, percent, currency)
      expect(parseNumber('١٢٣٫٥')).toBe(123.5);
      expect(parseNumber('۴۲')).toBe(42);
      expect(parseNumber('一二三')).toBe(123);
      expect(parseNumber('50%', 'en-US', { style: 'percent' })).toBe(0.5);
      expect(parseNumber('$1,234.50', 'en-US', { style: 'currency', currency: 'USD' })).toBe(
        1234.5,
      );
    });

    it('clamps to min/max and keeps numeric value unchanged on canceled writes', async () => {
      const { getByTestId, container } = render(Tier4Host, {
        mode: 'number-field',
        numberMin: 0,
        numberMax: 20,
        onNumberChange: (_val: number | null, details: { reason: string; cancel: () => void }) => {
          if (details.reason === 'input-change') {
            details.cancel();
          }
        },
      });

      const input = getByTestId('nf-input') as HTMLInputElement;
      const hiddenInput = container.querySelector('input[name="qty"]') as HTMLInputElement;

      await fireEvent.input(input, { target: { value: '15' } });
      await tick();
      // Canceled input-change keeps the underlying numeric/form value at 10
      expect(hiddenInput.value).toBe('10');

      // Blurring an out-of-range value clamps to max (20)
      await fireEvent.input(input, { target: { value: '25' } });
      await fireEvent.blur(input);
      await tick();
      expect(input.value).toBe('20');
      expect(hiddenInput.value).toBe('20');
    });
  });

  describe('<OTPField />', () => {
    it('supports typing, paste distribution, invalid character reporting, Backspace navigation, and completion', async () => {
      const onOtpChange = vi.fn();
      const onOtpComplete = vi.fn();
      const onOtpInvalid = vi.fn();
      const { getByTestId } = render(Tier4Host, {
        mode: 'otp-field',
        onOtpChange,
        onOtpComplete,
        onOtpInvalid,
      });

      const slot0 = getByTestId('otp-0') as HTMLInputElement;
      const slot1 = getByTestId('otp-1') as HTMLInputElement;
      const slot2 = getByTestId('otp-2') as HTMLInputElement;
      const slot3 = getByTestId('otp-3') as HTMLInputElement;

      // Reject non-numeric input
      await fireEvent.input(slot0, { target: { value: 'a' } });
      await tick();
      expect(onOtpInvalid).toHaveBeenCalledTimes(1);
      expect(slot0.value).toBe('');

      // Paste full 4-digit OTP
      await fireEvent.paste(slot0, {
        clipboardData: { getData: () => '1234' },
      });
      await tick();

      expect(slot0.value).toBe('1');
      expect(slot1.value).toBe('2');
      expect(slot2.value).toBe('3');
      expect(slot3.value).toBe('4');
      expect(getByTestId('otp-root')).toHaveAttribute('data-complete');
      expect(onOtpComplete).toHaveBeenCalledWith(
        '1234',
        expect.objectContaining({ reason: 'input-paste' }),
      );

      // Backspace removes character at slot 3
      await fireEvent.keyDown(slot3, { key: 'Backspace' });
      await tick();
      expect(slot3.value).toBe('');
      expect(getByTestId('otp-root')).not.toHaveAttribute('data-complete');
    });

    it('renders password inputs when mask=true', () => {
      const { getByTestId } = render(Tier4Host, {
        mode: 'otp-field',
        otpMask: true,
      });
      expect(getByTestId('otp-0')).toHaveAttribute('type', 'password');
    });
  });

  describe('<ScrollArea />', () => {
    it('renders Viewport, Content, Scrollbars, Thumbs, and tracks hovering state', async () => {
      const { getByTestId } = render(Tier4Host, { mode: 'scroll-area' });
      const root = getByTestId('sa-root');
      const barY = getByTestId('sa-bar-y');

      expect(getByTestId('sa-viewport')).toBeInTheDocument();
      expect(getByTestId('sa-content')).toBeInTheDocument();
      expect(barY).toHaveAttribute('data-orientation', 'vertical');

      await fireEvent.pointerEnter(root);
      await tick();
      expect(barY).toHaveAttribute('data-hovering');

      await fireEvent.pointerLeave(root);
      await tick();
      expect(barY).not.toHaveAttribute('data-hovering');
    });
  });

  it('hydrates all Tier 4 components cleanly from SSR without warnings', async () => {
    const result = await renderAndHydrate({
      component: Tier4Host,
      props: { mode: 'all' },
    });
    try {
      expect(result.container.querySelector('[data-testid="slider-root"]')).not.toBeNull();
      expect(result.container.querySelector('[data-testid="nf-root"]')).not.toBeNull();
      expect(result.container.querySelector('[data-testid="otp-root"]')).not.toBeNull();
      expect(result.container.querySelector('[data-testid="sa-root"]')).not.toBeNull();
    } finally {
      result.cleanup();
    }
  });
});
