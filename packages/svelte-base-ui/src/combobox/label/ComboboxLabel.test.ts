import { expect, vi, describe, it } from 'vitest';
import { render } from '@testing-library/svelte';
import { Combobox } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ComboboxConformanceWrapper from '../__fixtures__/ComboboxConformanceWrapper.svelte';
import LabelExternalInputHost from './__fixtures__/LabelExternalInputHost.svelte';

describe('<Combobox.Label />', () => {
  describeConformance(Combobox.Label, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: ComboboxConformanceWrapper,
    wrapperProps: { mode: 'root-label' },
  }));

  it('warns when labeling an external input', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      render(LabelExternalInputHost);

      expect(errorSpy).toHaveBeenCalledWith(
        expect.stringContaining('<Combobox.Label> labels <Combobox.Trigger> only.'),
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('does not run the development warning in production', () => {
    const nodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      render(LabelExternalInputHost);
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
      process.env.NODE_ENV = nodeEnv;
    }
  });
});
