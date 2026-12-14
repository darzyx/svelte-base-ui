import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import { Separator } from './index.js';
import { describeConformance } from '../test/describeConformance.js';

describe('<Separator />', () => {
  describeConformance(Separator, () => ({
    refInstanceof: window.HTMLDivElement,
    renderTag: 'div',
  }));

  it('renders role="separator" with horizontal orientation by default', () => {
    const { getByRole } = render(Separator);
    const el = getByRole('separator');
    expect(el).toHaveAttribute('aria-orientation', 'horizontal');
    expect(el).toHaveAttribute('data-orientation', 'horizontal');
  });

  it('supports vertical orientation', () => {
    const { getByRole } = render(Separator, { orientation: 'vertical' });
    const el = getByRole('separator');
    expect(el).toHaveAttribute('aria-orientation', 'vertical');
    expect(el).toHaveAttribute('data-orientation', 'vertical');
  });
});
