import { describe } from 'vitest';
import { Popover } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { describeViewportConformance } from '../../test/viewportConformanceTests.js';
import PopoverPartWrapper from '../__fixtures__/PopoverPartWrapper.svelte';

describe('<Popover.Viewport />', () => {
  describeConformance(Popover.Viewport, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: PopoverPartWrapper,
    wrapperProps: { level: 'popup' },
    skipHydration: true,
  }));

  describeViewportConformance({ kind: 'popover', openOn: 'click' });
});
