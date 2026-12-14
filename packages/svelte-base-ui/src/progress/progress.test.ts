import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import { Progress } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import ProgressTestHost from './__fixtures__/ProgressTestHost.svelte';

describe('<Progress />', () => {
  describeConformance(Progress.Root, () => ({
    refInstanceof: window.HTMLDivElement,
    componentProps: { value: 40 },
    renderTag: 'div',
  }));

  it('sets progressbar ARIA attributes, indicator width, label link, and formatted value', () => {
    const { getByRole, getByTestId } = render(ProgressTestHost, { value: 50 });
    const root = getByRole('progressbar');
    const label = getByTestId('label');
    const indicator = getByTestId('indicator');
    const val = getByTestId('value');

    expect(root).toHaveAttribute('aria-valuenow', '50');
    expect(root).toHaveAttribute('aria-valuemin', '0');
    expect(root).toHaveAttribute('aria-valuemax', '100');
    expect(root).toHaveAttribute('aria-labelledby', label.id);
    expect(root).toHaveAttribute('data-progressing', '');
    expect(indicator.style.width).toBe('50%');
    expect(val).toHaveTextContent('50%');
  });

  it('handles indeterminate (null) and complete states and custom value snippet', async () => {
    const { getByRole, getByTestId, rerender } = render(ProgressTestHost, {
      value: null,
      customValue: true,
    });
    const root = getByRole('progressbar');
    expect(root).toHaveAttribute('data-indeterminate', '');
    expect(root).not.toHaveAttribute('aria-valuenow');
    expect(getByTestId('value')).toHaveTextContent('indeterminate ()');

    await rerender({ value: 100, customValue: true });
    expect(root).toHaveAttribute('data-complete', '');
    expect(getByTestId('value')).toHaveTextContent('100% (100)');
  });
});
