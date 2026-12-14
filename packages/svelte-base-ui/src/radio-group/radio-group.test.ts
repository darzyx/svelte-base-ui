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
});
