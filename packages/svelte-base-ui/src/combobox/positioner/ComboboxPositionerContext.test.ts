import { expect, vi, describe, it } from 'vitest';
import { render } from '@testing-library/svelte';
import { useComboboxPositionerContext } from '../ComboboxContext.svelte.js';
import ContextConsumerHost from '../__fixtures__/ContextConsumerHost.svelte';

describe('ComboboxPositionerContext', () => {
  it('throws a descriptive error when a required consumer is outside the positioner', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() =>
        render(ContextConsumerHost, { useContext: useComboboxPositionerContext }),
      ).toThrow(
        'Base UI: <Combobox.Popup> and <Combobox.Arrow> must be used within the <Combobox.Positioner> component',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});
