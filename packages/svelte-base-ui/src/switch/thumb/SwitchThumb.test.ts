import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { Switch } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';

describe('<Switch.Thumb />', () => {
  describeConformance(Switch.Thumb, () => ({
    refInstanceof: window.HTMLSpanElement,
    wrapper: Switch.Root,
    renderTag: 'span',
  }));

  it('throws a descriptive error when rendered outside <Switch.Root>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(Switch.Thumb)).toThrow(
        'Base UI: SwitchRootContext is missing. Switch parts must be placed within <Switch.Root>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});
