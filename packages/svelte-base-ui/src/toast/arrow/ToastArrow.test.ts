import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { Toast } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ToastPartWrapper from '../__fixtures__/ToastPartWrapper.svelte';
import ToastArrowHost from '../__fixtures__/ToastArrowHost.svelte';

describe('<Toast.Arrow />', () => {
  describeConformance(Toast.Arrow, () => ({
    refInstanceof: HTMLDivElement,
    wrapper: ToastPartWrapper,
    wrapperProps: { mode: 'positioner' },
  }));

  it('throws a descriptive error when rendered outside <Toast.Positioner>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(ToastArrowHost, { mode: 'outside-positioner' })).toThrow(
        'Base UI: ToastPositionerContext is missing. ToastPositioner parts must be placed within <Toast.Positioner>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});
