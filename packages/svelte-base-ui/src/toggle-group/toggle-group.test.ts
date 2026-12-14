import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { ToggleGroup } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import ToggleGroupTestHost from './__fixtures__/ToggleGroupTestHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<ToggleGroup />', () => {
  describeConformance(ToggleGroup, () => ({
    refInstanceof: HTMLDivElement,
  }));

  it('switches single pressed item and supports multiple mode', async () => {
    const onValueChange = vi.fn();
    render(ToggleGroupTestHost, { multiple: false, onValueChange });

    const left = screen.getByTestId('t-left');
    const center = screen.getByTestId('t-center');

    expect(left.getAttribute('aria-pressed')).toBe('true');
    expect(center.getAttribute('aria-pressed')).toBe('false');

    await fireEvent.click(center);
    expect(left.getAttribute('aria-pressed')).toBe('false');
    expect(center.getAttribute('aria-pressed')).toBe('true');
    expect(onValueChange).toHaveBeenCalledWith(['center'], expect.anything());
  });

  it('retains multiple pressed items when multiple=true', async () => {
    render(ToggleGroupTestHost, { multiple: true, defaultValue: ['left'] });

    const left = screen.getByTestId('t-left');
    const right = screen.getByTestId('t-right');

    await fireEvent.click(right);
    expect(left.getAttribute('aria-pressed')).toBe('true');
    expect(right.getAttribute('aria-pressed')).toBe('true');
  });
});
