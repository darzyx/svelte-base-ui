import { describe } from 'vitest';
import { Popover } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import PopoverPartWrapper from '../__fixtures__/PopoverPartWrapper.svelte';

describe('<Popover.Portal />', () => {
  describeConformance(Popover.Portal, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: PopoverPartWrapper,
    wrapperProps: { level: 'root' },
    skipHydration: true,
  }));
});
