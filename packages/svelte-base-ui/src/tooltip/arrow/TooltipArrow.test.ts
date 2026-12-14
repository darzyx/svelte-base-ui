import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Tooltip } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import TooltipArrowHost from './__fixtures__/TooltipArrowHost.svelte';

describe('<Tooltip.Arrow />', () => {
  describeConformance(Tooltip.Arrow, () => ({
    refInstanceof: HTMLDivElement,
    wrapper: TooltipArrowHost,
    wrapperProps: { mode: 'wrapper' },
    skipHydration: true,
  }));

  it('is hidden from assistive technology and mirrors the resolved side', () => {
    render(TooltipArrowHost, { mode: 'arrow' });

    const arrow = screen.getByTestId('arrow');

    expect(arrow).toHaveAttribute('aria-hidden', 'true');
    expect(arrow).toHaveAttribute('data-side', 'bottom');
    expect(arrow).toHaveAttribute('data-open');
  });
});
