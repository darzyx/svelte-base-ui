import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import AutocompleteRootHost from '../__fixtures__/AutocompleteRootHost.svelte';

function createFormDataSpy(fieldName: string) {
  return vi.fn((event: SubmitEvent) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    return new FormData(form).get(fieldName);
  });
}

afterEach(() => {
  cleanup();
});

describe('<Autocomplete.Root /> (browser)', () => {
  describe('scroll reset on input value change', () => {
    const manyItems = Array.from({ length: 50 }, (_, index) => `item-${index}`);

    it('resets the list scroll position to the top when typing', async () => {
      const filteringItems = Array.from({ length: 50 }, (_, index) =>
        index < 25 ? `alpha-${index}` : `beta-${index - 25}`,
      );

      const screen = await render(AutocompleteRootHost, {
        scenario: 'scroll-list',
        items: filteringItems,
        openOnInputClick: true,
      });

      const input = screen.getByTestId('input');
      await userEvent.click(input);

      await expect.poll(() => document.querySelector('[role="listbox"]')).not.toBeNull();
      const list = document.querySelector('[role="listbox"]') as HTMLElement;
      list.scrollTop = 40;
      expect(list.scrollTop).toBeGreaterThan(0);

      await userEvent.type(input, 'b');

      await expect.poll(() => list.scrollTop).toBe(0);
    });

    it('mode="both": inline navigation does not reset the scroll to the top', async () => {
      const screen = await render(AutocompleteRootHost, {
        scenario: 'scroll-list',
        mode: 'both',
        items: manyItems,
      });

      const input = screen.getByTestId('input');
      await userEvent.click(input);
      await userEvent.type(input, 'item');

      await expect.poll(() => document.querySelector('[role="listbox"]')).not.toBeNull();

      for (let i = 0; i < 20; i += 1) {
        await userEvent.keyboard('{ArrowDown}');
      }

      const list = document.querySelector('[role="listbox"]') as HTMLElement;
      await expect.poll(() => list.scrollTop).toBeGreaterThan(0);
    });
  });

  describe('prop: submitOnItemClick (external form)', () => {
    it('when true, clicking with pointer submits an associated external form when `form` is provided', async () => {
      const handleSubmit = createFormDataSpy('q');

      const screen = await render(AutocompleteRootHost, {
        scenario: 'submit-external-form',
        onSubmit: handleSubmit,
      });

      const input = screen.getByRole('combobox');
      await userEvent.type(input, 'al');
      await userEvent.click(screen.getByRole('option', { name: 'alpha' }));

      expect(handleSubmit).toHaveBeenCalledTimes(1);
      expect(handleSubmit.mock.results.at(-1)?.value).toBe('alpha');
    });
  });

  describe('Form (external form)', () => {
    it('submits to an external form when `form` is provided', async () => {
      const handleSubmit = createFormDataSpy('query');

      const screen = await render(AutocompleteRootHost, {
        scenario: 'form-external',
        onSubmit: handleSubmit,
      });

      await userEvent.type(screen.getByTestId('input'), 'base ui');
      await userEvent.click(screen.getByText('Submit'));

      expect(handleSubmit).toHaveBeenCalledTimes(1);
      expect(handleSubmit.mock.results.at(-1)?.value).toBe('base ui');
    });
  });
});
