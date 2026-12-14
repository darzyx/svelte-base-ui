import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { PreviewCard } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import PreviewCardPositionerHost from './__fixtures__/PreviewCardPositionerHost.svelte';

describe('<PreviewCard.Positioner />', () => {
  describeConformance(PreviewCard.Positioner, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: PreviewCardPositionerHost,
    wrapperProps: { mode: 'wrapper' },
    skipHydration: true,
  }));

  it('throws a descriptive error when rendered outside <PreviewCard.Portal>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(PreviewCardPositionerHost, { mode: 'outside-portal' })).toThrow(
        'Base UI: <PreviewCard.Portal> is missing.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});
