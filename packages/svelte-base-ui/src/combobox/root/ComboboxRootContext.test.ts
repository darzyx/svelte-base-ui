import { expect, vi, describe, it } from 'vitest';
import { render } from '@testing-library/svelte';
import { useComboboxRootContext, useFilteredItems } from '../ComboboxContext.svelte.js';
import ContextConsumerHost from '../__fixtures__/ContextConsumerHost.svelte';

describe('ComboboxRootContext', () => {
  const cases = [
    {
      name: 'useComboboxRootContext',
      useContext: useComboboxRootContext,
      message:
        'Base UI: ComboboxRootContext is missing. Combobox parts must be placed within <Combobox.Root>.',
    },
    {
      name: 'useFilteredItems',
      useContext: useFilteredItems,
      message:
        'Base UI: ComboboxRootContext is missing. Combobox parts must be placed within <Combobox.Root>.',
    },
  ];

  it.each(cases)('$name throws when its provider is missing', ({ useContext, message }) => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(ContextConsumerHost, { useContext })).toThrow(message);
    } finally {
      errorSpy.mockRestore();
    }
  });
});
