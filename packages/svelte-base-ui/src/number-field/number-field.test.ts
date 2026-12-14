import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { NumberField } from './index.js';
import { parseNumber } from './parse.js';
import { describeConformance } from '../test/describeConformance.js';
import NumberFieldRegressionHost from './__fixtures__/NumberFieldRegressionHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<NumberField />', () => {
  describeConformance(NumberField.Root, () => ({
    refInstanceof: HTMLDivElement,
  }));

  it('parses localized, Arabic-Indic, fullwidth, currency, percent, and permille numbers', () => {
    expect(parseNumber('1,234.56', 'en-US')).toBe(1234.56);
    expect(parseNumber('1.234,56', 'de-DE')).toBe(1234.56);
    expect(parseNumber('١٢٣٤', 'ar-EG')).toBe(1234);
    expect(parseNumber('１２３', 'ja-JP')).toBe(123);
    expect(parseNumber('50%', 'en-US', { style: 'percent' })).toBe(0.5);
    expect(parseNumber('25‰', 'en-US')).toBe(0.025);
    expect(parseNumber('$42.50', 'en-US', { style: 'currency', currency: 'USD' })).toBe(42.5);
    expect(parseNumber('', 'en-US')).toBeNull();
  });

  it('preserves typed text when clamped numeric value equals current value (typing "15" with min=10)', async () => {
    render(NumberFieldRegressionHost, { defaultValue: 10, min: 10 });
    const input = screen.getByTestId('nf-input') as HTMLInputElement;

    // Typing "1" clamps numeric value to 10, but must NOT revert the input text to "10"
    await fireEvent.input(input, { target: { value: '1' } });
    expect(input.value).toBe('1');

    // User finishes typing "15"
    await fireEvent.input(input, { target: { value: '15' } });
    expect(input.value).toBe('15');

    await fireEvent.blur(input);
    expect(input.value).toBe('15');
  });

  it('does not silently round unedited high-precision value or fire onValueCommitted on blur', async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    const { container } = render(NumberFieldRegressionHost, {
      defaultValue: 1.23456,
      onValueChange,
      onValueCommitted,
    });

    const input = screen.getByTestId('nf-input') as HTMLInputElement;
    const hidden = container.querySelector('input[type="number"]') as HTMLInputElement;

    await fireEvent.focus(input);
    await fireEvent.blur(input);

    expect(onValueChange).not.toHaveBeenCalled();
    expect(onValueCommitted).not.toHaveBeenCalled();
    expect(hidden.value).toBe('1.23456');
  });

  it('scopes allowOutOfRange to typed input only while arrows still clamp to [min, max]', async () => {
    const { container } = render(NumberFieldRegressionHost, {
      defaultValue: 50,
      min: 0,
      max: 100,
      allowOutOfRange: true,
    });

    const input = screen.getByTestId('nf-input') as HTMLInputElement;
    const hidden = container.querySelector('input[type="number"]') as HTMLInputElement;

    // Typing 200 is allowed out of range
    await fireEvent.input(input, { target: { value: '200' } });
    expect(hidden.value).toBe('200');

    // Pressing ArrowUp clamps back into [min, max]
    await fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(hidden.value).toBe('100');
  });

  it('forwards hidden input focus to visible input, omits invalid textbox aria-value*, and seeds 0 on empty ArrowDown', async () => {
    const { container } = render(NumberFieldRegressionHost, { defaultValue: null });

    const root = screen.getByTestId('nf-root');
    const input = screen.getByTestId('nf-input') as HTMLInputElement;
    const inc = screen.getByTestId('nf-inc');
    const hidden = container.querySelector('input[type="number"]') as HTMLInputElement;

    expect(root.getAttribute('role')).toBeNull();
    expect(input.getAttribute('aria-valuenow')).toBeNull();
    expect(input.getAttribute('aria-valuemin')).toBeNull();
    expect(input.getAttribute('aria-valuemax')).toBeNull();
    expect(inc.getAttribute('aria-controls')).toBe(input.id);

    // Focus forwarding from hidden input to visible textbox
    await fireEvent.focus(hidden);
    expect(document.activeElement).toBe(input);

    // ArrowDown on empty seeds 0
    await fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(hidden.value).toBe('0');
  });

  it('does not focus input on touch pointerdown of stepper buttons and ignores ctrlKey wheel events', async () => {
    const { container } = render(NumberFieldRegressionHost, {
      defaultValue: 5,
      allowWheelScrub: true,
    });

    const input = screen.getByTestId('nf-input') as HTMLInputElement;
    const inc = screen.getByTestId('nf-inc');
    const hidden = container.querySelector('input[type="number"]') as HTMLInputElement;

    // Touch press on increment should NOT focus the text input (avoids popping soft keyboard)
    await fireEvent.pointerDown(inc, { button: 0, pointerType: 'touch' });
    expect(document.activeElement).not.toBe(input);

    // Wheel with ctrlKey (pinch zoom) or deltaY=0 is ignored
    input.focus();
    await fireEvent.wheel(input, { deltaY: -100, ctrlKey: true });
    expect(hidden.value).toBe('5');
    await fireEvent.wheel(input, { deltaY: 0 });
    expect(hidden.value).toBe('5');
    await fireEvent.wheel(input, { deltaY: -100 });
    expect(hidden.value).toBe('6');
  });

  it('does not clamp out-of-range value on Enter when allowOutOfRange=true', async () => {
    const { container } = render(NumberFieldRegressionHost, {
      defaultValue: 50,
      min: 0,
      max: 100,
      allowOutOfRange: true,
    });

    const input = screen.getByTestId('nf-input') as HTMLInputElement;
    const hidden = container.querySelector('input[type="number"]') as HTMLInputElement;

    await fireEvent.input(input, { target: { value: '200' } });
    expect(hidden.value).toBe('200');

    // Pressing Enter must NOT clamp back to max=100
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(hidden.value).toBe('200');
    expect(input.value).toBe('200');
  });

  it('does not mutate or commit on blur when readOnly=true', async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(NumberFieldRegressionHost, {
      defaultValue: 42,
      readOnly: true,
      withField: true,
      onValueChange,
      onValueCommitted,
    });

    const input = screen.getByTestId('nf-input') as HTMLInputElement;
    await fireEvent.focus(input);
    await fireEvent.blur(input);

    expect(onValueChange).not.toHaveBeenCalled();
    expect(onValueCommitted).not.toHaveBeenCalled();
    expect(input.value).toBe('42');
    expect(screen.getByTestId('field-root').hasAttribute('data-touched')).toBe(true);
    expect(screen.getByTestId('nf-root').hasAttribute('data-touched')).toBe(true);
  });

  it('does not swallow PageUp/PageDown keys (matching upstream)', async () => {
    render(NumberFieldRegressionHost, { defaultValue: 10 });
    const input = screen.getByTestId('nf-input') as HTMLInputElement;

    const ev = new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true, cancelable: true });
    input.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(false);
    expect(input.value).toBe('10');
  });
});
