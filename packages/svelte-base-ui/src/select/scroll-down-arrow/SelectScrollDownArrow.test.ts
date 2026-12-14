import { afterEach, describe } from 'vitest';
import { cleanup } from '@testing-library/svelte';
import { Select } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import SelectConformanceWrapper from '../__fixtures__/SelectConformanceWrapper.svelte';

afterEach(() => {
  cleanup();
});

describe('<Select.ScrollDownArrow />', () => {
  describeConformance(Select.ScrollDownArrow, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: SelectConformanceWrapper,
    wrapperProps: { mode: 'positioner', alignItemWithTrigger: true },
    componentProps: { keepMounted: true },
  }));
});
