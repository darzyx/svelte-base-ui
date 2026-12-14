import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Tooltip } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import TooltipPopupHost from './__fixtures__/TooltipPopupHost.svelte';

describe('<Tooltip.Popup />', () => {
  describeConformance(Tooltip.Popup, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: TooltipPopupHost,
    wrapperProps: { mode: 'wrapper' },
    skipHydration: true,
  }));

  it('should render the children', () => {
    render(TooltipPopupHost, { mode: 'children' });

    expect(screen.getByText('Content')).not.toBe(null);
  });

  it('throws a descriptive error when rendered outside <Tooltip.Positioner>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(TooltipPopupHost, { mode: 'outside-positioner' })).toThrow(
        'Base UI: TooltipPositionerContext is missing. TooltipPositioner parts must be placed within <Tooltip.Positioner>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});
