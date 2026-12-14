import { expect, vi, describe, it } from 'vitest';
import { render } from '@testing-library/svelte';
import { useComboboxGroupContext } from '../ComboboxContext.svelte.js';
import ContextConsumerHost from '../__fixtures__/ContextConsumerHost.svelte';

describe('ComboboxGroupContext', () => {
  it('throws a descriptive error when used outside <Combobox.Group>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(ContextConsumerHost, { useContext: useComboboxGroupContext })).toThrow(
        'Base UI: ComboboxGroupContext is missing. ComboboxGroup parts must be placed within <Combobox.Group>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});
