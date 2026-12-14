import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import { Meter } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import MeterTestHost from './__fixtures__/MeterTestHost.svelte';

describe('<Meter />', () => {
  describeConformance(Meter.Root, () => ({
    refInstanceof: window.HTMLDivElement,
    componentProps: { value: 30 },
    renderTag: 'div',
  }));

  it('sets meter ARIA attributes, indicator width, label link, and formatted value', () => {
    const { getByRole, getByTestId } = render(MeterTestHost, { value: 60 });
    const root = getByRole('meter');
    const label = getByTestId('label');
    const indicator = getByTestId('indicator');
    const val = getByTestId('value');

    expect(root).toHaveAttribute('aria-valuenow', '60');
    expect(root).toHaveAttribute('aria-valuemin', '0');
    expect(root).toHaveAttribute('aria-valuemax', '100');
    expect(root).toHaveAttribute('aria-labelledby', label.id);
    expect(indicator.style.width).toBe('60%');
    expect(val).toHaveTextContent('60%');
  });
});
