import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Separator } from './index.js';
import { describeConformance } from '../test/describeConformance.js';

describe('<Separator /> (upstream)', () => {
  describeConformance(Separator, () => ({
    refInstanceof: window.HTMLDivElement,
    renderTag: 'div',
  }));

  it('renders a div with the `separator` role', () => {
    render(Separator);
    expect(screen.getByRole('separator')).toBeVisible();
  });

  describe('prop: orientation', () => {
    it.each([{ orientation: 'horizontal' }, { orientation: 'vertical' }] as const)(
      'sets aria-orientation="$orientation"',
      ({ orientation }) => {
        render(Separator, { orientation });
        expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', orientation);
      },
    );
  });
});
