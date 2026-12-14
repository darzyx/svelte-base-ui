import { describe } from 'vitest';
import { Combobox } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ComboboxConformanceWrapper from '../__fixtures__/ComboboxConformanceWrapper.svelte';

describe('<Combobox.Portal />', () => {
  describeConformance(Combobox.Portal, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: ComboboxConformanceWrapper,
    wrapperProps: { mode: 'root-open' },
    skipHydration: true, // Portal renders nothing on SSR by design
  }));
});
