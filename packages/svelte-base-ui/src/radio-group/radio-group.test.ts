import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { RadioGroup } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import RadioGroupTestHost from './__fixtures__/RadioGroupTestHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<RadioGroup />', () => {
  describeConformance(RadioGroup, () => ({
    refInstanceof: HTMLDivElement,
  }));

  it('selects radio items on click, updates aria-checked, and supports cancelable onValueChange', async () => {
    const onValueChange = vi.fn();
    render(RadioGroupTestHost, { onValueChange });

    const rA = screen.getByTestId('r-a');
    const rB = screen.getByTestId('r-b');

    expect(rA.getAttribute('aria-checked')).toBe('true');
    expect(rB.getAttribute('aria-checked')).toBe('false');

    await fireEvent.click(rB);
    expect(rA.getAttribute('aria-checked')).toBe('false');
    expect(rB.getAttribute('aria-checked')).toBe('true');
    expect(onValueChange).toHaveBeenCalledWith('b', expect.anything());
  });

  it('prevents selection when readOnly or canceled', async () => {
    const onValueChange = vi.fn((_val: unknown, details: { cancel: () => void }) => {
      details.cancel();
    });
    render(RadioGroupTestHost, { onValueChange });

    await fireEvent.click(screen.getByTestId('r-c'));
    expect(screen.getByTestId('r-a').getAttribute('aria-checked')).toBe('true');
    expect(screen.getByTestId('r-c').getAttribute('aria-checked')).toBe('false');
  });

  it('supports arrow-key roving selection, skips disabled radios, wraps, and respects RTL', async () => {
    const { unmount } = render(RadioGroupTestHost, { defaultValue: 'a', disableB: true });
    const rA = screen.getByTestId('r-a');
    const rB = screen.getByTestId('r-b');
    const rC = screen.getByTestId('r-c');

    expect(rB).toHaveAttribute('data-disabled', '');
    rA.focus();
    await fireEvent.keyDown(rA, { key: 'ArrowDown' });
    expect(rC).toHaveFocus();
    expect(rC.getAttribute('aria-checked')).toBe('true');

    // Wraps from last back to first
    await fireEvent.keyDown(rC, { key: 'ArrowDown' });
    expect(rA).toHaveFocus();
    expect(rA.getAttribute('aria-checked')).toBe('true');
    unmount();

    // RTL: ArrowLeft advances to next radio
    render(RadioGroupTestHost, { defaultValue: 'a', direction: 'rtl' });
    const rtlA = screen.getByTestId('r-a');
    const rtlB = screen.getByTestId('r-b');
    rtlA.focus();
    await fireEvent.keyDown(rtlA, { key: 'ArrowLeft' });
    expect(rtlB).toHaveFocus();
    expect(rtlB.getAttribute('aria-checked')).toBe('true');
  });

  it('blocks clicks when readOnly/disabled and submits selected value via FormData', async () => {
    const { rerender } = render(RadioGroupTestHost, { defaultValue: 'b', inForm: true });
    const form = screen.getByTestId('rg-form') as HTMLFormElement;
    expect(new FormData(form).get('choice')).toBe('b');

    await rerender({ defaultValue: 'b', readOnly: true, inForm: true });
    await fireEvent.click(screen.getByTestId('r-c'));
    expect(screen.getByTestId('r-b').getAttribute('aria-checked')).toBe('true');

    await rerender({ defaultValue: 'b', disabled: true, inForm: true });
    expect(screen.getByTestId('rg')).toHaveAttribute('data-disabled', '');
    await fireEvent.click(screen.getByTestId('r-a'));
    expect(screen.getByTestId('r-b').getAttribute('aria-checked')).toBe('true');
  });
});
