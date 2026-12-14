import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { Popover } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import PopoverPartWrapper from '../__fixtures__/PopoverPartWrapper.svelte';
import PopoverPositionerHost from './__fixtures__/PopoverPositionerHost.svelte';

describe('<Popover.Positioner />', () => {
  describeConformance(Popover.Positioner, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: PopoverPartWrapper,
    wrapperProps: { level: 'portal' },
    skipHydration: true,
  }));

  it('throws a descriptive error when rendered outside <Popover.Portal>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(PopoverPositionerHost, { scenario: 'outside-portal' })).toThrow(
        'Base UI: <Popover.Portal> is missing.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});
