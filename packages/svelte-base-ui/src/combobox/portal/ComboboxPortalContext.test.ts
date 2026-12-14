import { expect, vi, describe, it } from 'vitest';
import { render } from '@testing-library/svelte';
import { useComboboxPortalContext } from '../ComboboxContext.svelte.js';
import ContextConsumerHost from '../__fixtures__/ContextConsumerHost.svelte';

describe('ComboboxPortalContext', () => {
  it('throws a descriptive error when used outside <Combobox.Portal>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(ContextConsumerHost, { useContext: useComboboxPortalContext })).toThrow(
        'Base UI: <Combobox.Portal> is missing.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});
