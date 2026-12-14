import { describe } from 'vitest';
import { Tooltip } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { describeViewportConformance } from '../../test/viewportConformanceTests.js';
import TooltipViewportHost from './__fixtures__/TooltipViewportHost.svelte';

describe('<Tooltip.Viewport />', () => {
  describeConformance(Tooltip.Viewport, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: TooltipViewportHost,
    wrapperProps: { mode: 'wrapper' },
    skipHydration: true,
  }));

  describeViewportConformance({ kind: 'tooltip', openOn: 'focus' });
});
