import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/svelte';
import { Select } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import SelectConformanceWrapper from '../__fixtures__/SelectConformanceWrapper.svelte';
import SelectSmallPartsHost from '../__fixtures__/SelectSmallPartsHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<Select.ItemText />', () => {
  describeConformance(Select.ItemText, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: SelectConformanceWrapper,
    wrapperProps: { mode: 'item' },
  }));

  it('throws a descriptive error when rendered outside <Select.Item>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(SelectSmallPartsHost, { mode: 'item-text-outside' })).toThrow(
        'Base UI: SelectItemContext is missing. SelectItem parts must be placed within <Select.Item>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});
