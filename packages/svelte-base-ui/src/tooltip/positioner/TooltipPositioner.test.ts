import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { Tooltip } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import TooltipPositionerHost from './__fixtures__/TooltipPositionerHost.svelte';

describe('<Tooltip.Positioner />', () => {
  describeConformance(Tooltip.Positioner, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: TooltipPositionerHost,
    wrapperProps: { mode: 'wrapper' },
    skipHydration: true,
  }));

  it('throws a descriptive error when rendered outside <Tooltip.Root>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(TooltipPositionerHost, { mode: 'outside-root' })).toThrow(
        'Base UI: TooltipRootContext is missing. Tooltip parts must be placed within <Tooltip.Root>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('throws a descriptive error when rendered outside <Tooltip.Portal>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(TooltipPositionerHost, { mode: 'outside-portal' })).toThrow(
        'Base UI: <Tooltip.Portal> is missing.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});
