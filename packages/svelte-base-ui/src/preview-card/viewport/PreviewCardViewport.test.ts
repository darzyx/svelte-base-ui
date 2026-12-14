import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { PreviewCard } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { describeViewportConformance } from '../../test/viewportConformanceTests.js';
import PreviewCardViewportHost from './__fixtures__/PreviewCardViewportHost.svelte';

describe('<PreviewCard.Viewport />', () => {
  describeConformance(PreviewCard.Viewport, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: PreviewCardViewportHost,
    wrapperProps: { mode: 'wrapper' },
    skipHydration: true,
  }));

  describeViewportConformance({ kind: 'preview-card', openOn: 'focus' });

  it('throws a descriptive error when rendered outside <PreviewCard.Positioner>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(PreviewCardViewportHost, { mode: 'outside-positioner' })).toThrow(
        'Base UI: PreviewCardPositionerContext is missing. PreviewCardPositioner parts must be placed within <PreviewCard.Positioner>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});
