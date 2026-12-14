import { expect, vi, describe, it } from 'vitest';
import { render } from '@testing-library/svelte';
import { useComboboxItemContext } from '../ComboboxContext.svelte.js';
import ContextConsumerHost from '../__fixtures__/ContextConsumerHost.svelte';

describe('ComboboxItemContext', () => {
  it('throws a descriptive error when used outside <Combobox.Item>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(ContextConsumerHost, { useContext: useComboboxItemContext })).toThrow(
        'Base UI: ComboboxItemContext is missing. ComboboxItem parts must be placed within <Combobox.Item>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});
