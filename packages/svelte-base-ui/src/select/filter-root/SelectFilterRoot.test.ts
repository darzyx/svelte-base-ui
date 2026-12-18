import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { REASONS } from '../../internals/reasons.js';
import { Select, type SelectRootChangeEventDetails } from '../index.js';
import SelectFilterHost from '../__fixtures__/SelectFilterHost.svelte';

beforeEach(() => {
  (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

function openWithPointer(trigger: HTMLElement, init: PointerEventInit) {
  fireEvent.pointerDown(trigger, init);
  fireEvent.mouseDown(trigger, { detail: 1 });
  fireEvent.pointerUp(trigger, init);
  fireEvent.mouseUp(trigger, { detail: 1 });
  fireEvent.click(trigger, { detail: 1 });
}

describe('<Select.FilterProvider><Select.Root/></Select.FilterProvider>', () => {
  it('resolves a function class on the list alongside scroll arrows', async () => {
    render(SelectFilterHost, { scenario: 'function-class-scroll-arrow' });

    const list = screen.getByRole('listbox');
    await waitFor(() => {
      expect(list.classList.length).toBe(2);
    });
    expect(list).toHaveClass('list-class');
  });

  it('does not restore a toggled highlight once a controlled query that ignored the clear empties', async () => {
    const user = userEvent.setup();
    const { rerender } = render(SelectFilterHost, {
      root: { defaultOpen: true, multiple: true },
      provider: { value: 'a', onValueChange: () => {} },
    });

    const input = screen.getByRole('searchbox', { name: 'Filter countries' });
    await waitFor(() => {
      expect(input).toHaveFocus();
    });
    await user.keyboard('[ArrowDown][Enter]');
    expect(screen.getByRole('option', { name: 'Australia' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await user.keyboard('[ArrowDown]');
    expect(input).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'France' }).id,
    );

    await rerender({
      root: { defaultOpen: true, multiple: true },
      provider: { value: '', onValueChange: () => {} },
    });
    await Promise.resolve();

    expect(input).not.toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'Australia' }).id,
    );
  });

  it('supports $bindable value on Select.FilterProvider', async () => {
    const user = userEvent.setup();
    render(SelectFilterHost, { scenario: 'bindable-query' });

    const input = screen.getByRole('searchbox', { name: 'Filter countries' });
    await waitFor(() => {
      expect(input).toHaveFocus();
    });

    await user.keyboard('jap');
    expect(screen.getByTestId('bound-query')).toHaveTextContent('jap');
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Japan']);

    await user.click(screen.getByRole('button', { name: 'Set query' }));
    expect(input).toHaveValue('ger');
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Germany']);

    await user.click(screen.getByLabelText('Clear filter'));
    expect(screen.getByTestId('bound-query')).toHaveTextContent('');
    expect(screen.getAllByRole('option')).toHaveLength(4);
  });

  describe('semantics', () => {
    it('renders a combobox trigger that opens a dialog with a searchbox and a listbox', () => {
      render(SelectFilterHost, { root: { defaultOpen: true } });

      const trigger = screen.getByTestId('trigger');
      const popup = screen.getByTestId('popup');
      const input = screen.getByRole('searchbox', { name: 'Filter countries' });
      const list = screen.getByRole('listbox', { name: 'Country' });

      expect(trigger.tagName).toBe('BUTTON');
      expect(trigger).toHaveAttribute('role', 'combobox');
      expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(trigger).toHaveAttribute('aria-controls', popup.id);
      expect(popup).toHaveAttribute('role', 'dialog');
      expect(popup).toHaveAttribute('aria-labelledby', screen.getByText('Country').id);
      expect(popup).not.toHaveAttribute('aria-activedescendant');
      expect(input).toHaveAttribute('aria-controls', list.id);
      expect(screen.getAllByRole('combobox')).toEqual([trigger]);
      expect(screen.getAllByRole('option')).toHaveLength(4);
      screen.getAllByRole('option').forEach((option) => {
        expect(option).toHaveAttribute('tabindex', '-1');
        expect(option.id).not.toBe('');
      });
    });

    it('names the trigger with its label only', () => {
      render(SelectFilterHost, { root: { defaultValue: 'jp' } });
      expect(screen.getByRole('combobox', { name: 'Country' })).toBe(screen.getByTestId('trigger'));
    });

    it('keeps an explicit trigger label', () => {
      render(SelectFilterHost, { scenario: 'explicit-trigger-label' });
      expect(screen.getByTestId('trigger')).toHaveAccessibleName('Destination');
    });

    it('marks the trigger, not the listbox, as required', () => {
      render(SelectFilterHost, { root: { defaultOpen: true, required: true } });
      expect(screen.getByTestId('trigger')).toHaveAttribute('aria-required', 'true');
      expect(screen.getByRole('listbox')).not.toHaveAttribute('aria-required');
    });

    it('marks the list multiselectable in multiple mode', () => {
      render(SelectFilterHost, { root: { defaultOpen: true, multiple: true } });
      expect(screen.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
      expect(screen.getByTestId('popup')).not.toHaveAttribute('aria-multiselectable');
    });

    it('leaves a plain select untouched', () => {
      render(SelectFilterHost, { scenario: 'plain-select' });
      expect(screen.getByTestId('trigger')).toHaveAttribute('role', 'combobox');
      expect(screen.getByRole('listbox')).not.toBe(null);
      expect(screen.queryByRole('dialog')).toBe(null);
    });

    it('leaves a plain select nested inside the popup unfiltered', () => {
      render(SelectFilterHost, { scenario: 'nested-plain-select' });
      expect(screen.getByRole('option', { name: 'France' })).not.toBe(null);

      const input = screen.getByRole('searchbox', { name: 'Filter countries' });
      fireEvent.input(input, { target: { value: 'zz' } });
      expect(screen.queryByRole('option', { name: 'France' })).toBe(null);
      expect(screen.getByRole('option', { name: 'Name' })).not.toBe(null);
      expect(screen.getByTestId('nested-popup')).not.toHaveAttribute('role', 'dialog');
      expect(screen.getByTestId('nested-trigger')).toHaveAttribute('role', 'combobox');
    });

    it.each([
      { name: 'popup prop', props: { popupAriaLabel: 'Explicit' }, role: 'dialog' as const },
      {
        name: 'popup render',
        props: { scenario: 'popup-render-label' as const },
        role: 'dialog' as const,
      },
      { name: 'list prop', props: { listAriaLabel: 'Explicit' }, role: 'listbox' as const },
      {
        name: 'list render',
        props: { scenario: 'list-render-label' as const },
        role: 'listbox' as const,
      },
    ])('uses an explicit label from the $name', async ({ props, role }) => {
      const user = userEvent.setup();
      render(SelectFilterHost, props);
      await user.click(screen.getByTestId('trigger'));

      const element = await screen.findByRole(role, { name: 'Explicit' });
      expect(element).not.toHaveAttribute('aria-labelledby');
    });

    it('names the input "search" and leaves it out of a surrounding form', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, { scenario: 'form-no-submit' });
      await user.click(screen.getByTestId('trigger'));

      const input = (await screen.findByRole('searchbox', {
        name: 'Filter countries',
      })) as HTMLInputElement;
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      const form = input.closest('form');
      expect(form).not.toBe(null);
      await user.keyboard('zz');
      expect(input).toHaveValue('zz');

      expect(input).toHaveAttribute('name', 'search');
      expect(input.form).toBe(null);
      expect([...new FormData(form!).values()]).not.toContain('zz');
    });

    it('does not submit a surrounding form with Enter while nothing is highlighted', async () => {
      const onSubmit = vi.fn();
      const user = userEvent.setup();
      render(SelectFilterHost, { scenario: 'form-no-submit', onSubmit });
      await user.click(screen.getByTestId('trigger'));

      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('zz');
      expect(input).not.toHaveAttribute('aria-activedescendant');

      await user.keyboard('{Enter}');
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });

  describe('filtering', () => {
    it('filters the options and shows the empty state', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, { root: { defaultOpen: true } });
      const input = screen.getByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.keyboard('an');
      expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
        'France',
        'Germany',
        'Japan',
      ]);
      expect(screen.queryByText('No matches')).toBe(null);

      await user.keyboard('x');
      expect(screen.queryAllByRole('option')).toHaveLength(0);
      expect(await screen.findByText('No matches')).not.toBe(null);

      await user.click(screen.getByLabelText('Clear filter'));
      expect(input).toHaveValue('');
      expect(screen.getAllByRole('option')).toHaveLength(4);
      expect(input).toHaveFocus();
    });

    it('matches items on their label', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, { scenario: 'item-label' });

      const input = screen.getByRole('searchbox', { name: 'Filter' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('deut');
      expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
        'Germany',
      ]);
    });

    it('hides a group whose options are all filtered out', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, { scenario: 'groups' });

      const input = screen.getByRole('searchbox', { name: 'Filter' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('jap');
      expect(screen.getByTestId('europe')).toHaveAttribute('hidden');
      expect(screen.getByTestId('asia')).not.toHaveAttribute('hidden');
    });

    it('uses a custom filter function and Select.useFilter', async () => {
      const user = userEvent.setup();
      const filter = Select.useFilter();
      render(SelectFilterHost, {
        root: { defaultOpen: true },
        provider: { filter: (text: string, query: string) => filter.startsWith(text, query) },
      });
      const input = screen.getByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('an');
      expect(screen.queryAllByRole('option')).toHaveLength(0);
      await user.keyboard('[Backspace][Backspace]ja');
      expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Japan']);
    });
  });

  describe('value retention', () => {
    it('keeps the selected label while the selected option is filtered out', async () => {
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectFilterHost, {
        root: { defaultOpen: true, defaultValue: 'fr', onValueChange },
      });
      const input = screen.getByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.keyboard('jap');
      expect(screen.queryByRole('option', { name: 'France' })).toBe(null);
      expect(screen.getByTestId('value')).toHaveTextContent('France');
      expect(onValueChange).not.toHaveBeenCalled();

      await user.keyboard('[Backspace][Backspace][Backspace]');
      expect(screen.getByRole('option', { name: 'France' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(screen.getByTestId('value')).toHaveTextContent('France');
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('keeps every selected value while selected options are filtered out in multiple mode', async () => {
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectFilterHost, {
        root: {
          defaultOpen: true,
          multiple: true,
          defaultValue: ['au', 'fr'],
          onValueChange,
        },
      });
      const input = screen.getByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.keyboard('jap');
      expect(screen.getAllByRole('option')).toHaveLength(1);
      expect(onValueChange).not.toHaveBeenCalled();

      await user.click(screen.getByRole('option', { name: 'Japan' }));
      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onValueChange.mock.calls[0]![0]).toEqual(['au', 'fr', 'jp']);
      expect(screen.getByRole('dialog')).not.toBe(null);
      expect(input).toHaveFocus();
    });
  });

  describe('closing', () => {
    it('closes only the select when Escape is pressed in the input inside a dialog', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, { scenario: 'inside-dialog' });

      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('ja');

      await user.keyboard('[Escape]');

      await waitFor(() => {
        expect(screen.queryByRole('searchbox', { name: 'Filter countries' })).toBe(null);
      });
      expect(screen.getByTestId('dialog')).toBeInTheDocument();
      expect(screen.getByTestId('trigger')).toHaveFocus();
    });
  });

  describe('multiple selection', () => {
    async function selectJapanWhileFiltering(provider?: any) {
      const user = userEvent.setup();
      render(SelectFilterHost, {
        root: { defaultOpen: true, multiple: true },
        provider,
      });
      const input = screen.getByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('jap');
      expect(screen.getAllByRole('option')).toHaveLength(1);
      await user.click(screen.getByRole('option', { name: 'Japan' }));
      return input;
    }

    it('clears the query after an item press and reports it as an item press', async () => {
      const onValueChange = vi.fn();
      const input = await selectJapanWhileFiltering({ onValueChange });

      expect(input).toHaveValue('');
      expect(screen.getAllByRole('option')).toHaveLength(4);
      const lastCall = onValueChange.mock.calls[onValueChange.mock.calls.length - 1]!;
      expect(lastCall[0]).toBe('');
      expect(lastCall[1].reason).toBe('input-clear');
      expect(lastCall[1].isItemPress).toBe(true);
    });

    it('keeps the query when the item press clear is canceled', async () => {
      const input = await selectJapanWhileFiltering({
        onValueChange(_value: string, eventDetails: any) {
          if (eventDetails.isItemPress) {
            eventDetails.cancel();
          }
        },
      });

      expect(input).toHaveValue('jap');
      expect(screen.getAllByRole('option')).toHaveLength(1);
      expect(screen.getByRole('option', { name: 'Japan' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });

    it('highlights an option deselected from the middle of the value once the query clears', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, {
        root: { defaultOpen: true, multiple: true, defaultValue: ['au', 'fr', 'jp'] },
      });
      const input = screen.getByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.keyboard('fra[ArrowDown][Enter]');

      expect(input).toHaveValue('');
      const france = screen.getByRole('option', { name: 'France' });
      expect(france).toHaveAttribute('aria-selected', 'false');
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', france.id);
      });
    });

    it('keeps a whitespace-only query when an option is pressed', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, {
        root: { defaultOpen: true, multiple: true },
        provider: { defaultValue: ' ' },
      });
      const input = screen.getByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      expect(input).toHaveValue(' ');

      await user.click(screen.getByRole('option', { name: 'France' }));

      expect(screen.getByRole('option', { name: 'France' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(input).toHaveValue(' ');
    });

    it.each([
      { name: 'uncontrolled', root: { defaultOpen: true } },
      { name: 'controlled', root: { open: true } },
    ])(
      'keeps the toggled item highlighted after the query clears when `open` is $name',
      async ({ root }) => {
        const user = userEvent.setup();
        render(SelectFilterHost, { root: { ...root, multiple: true } });
        const input = screen.getByRole('searchbox', { name: 'Filter countries' });
        await waitFor(() => {
          expect(input).toHaveFocus();
        });

        await user.keyboard('ger');
        await user.keyboard('[ArrowDown]');
        expect(input).toHaveAttribute(
          'aria-activedescendant',
          screen.getByRole('option', { name: 'Germany' }).id,
        );

        await user.keyboard('[Enter]');
        expect(input).toHaveValue('');
        expect(screen.getAllByRole('option')).toHaveLength(4);
        await waitFor(() => {
          expect(input).toHaveAttribute(
            'aria-activedescendant',
            screen.getByRole('option', { name: 'Germany' }).id,
          );
        });
      },
    );

    it('keeps a toggled null item highlighted after the query clears', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, { scenario: 'null-item' });
      const input = screen.getByRole('searchbox', { name: 'Filter items' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.keyboard('Nothing');
      await user.keyboard('[ArrowDown][Enter]');
      expect(input).toHaveValue('');
      await waitFor(() => {
        expect(input).toHaveAttribute(
          'aria-activedescendant',
          screen.getByRole('option', { name: 'Nothing' }).id,
        );
      });
    });

    it('does not restore the toggled item when the query clears again', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, { root: { defaultOpen: true, multiple: true } });
      const input = screen.getByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.keyboard('ger');
      await user.keyboard('[ArrowDown][Enter]');
      await waitFor(() => {
        expect(input).toHaveAttribute(
          'aria-activedescendant',
          screen.getByRole('option', { name: 'Germany' }).id,
        );
      });

      await user.keyboard('x');
      expect(input).not.toHaveAttribute('aria-activedescendant');
      await user.keyboard('[Backspace]');
      await Promise.resolve();
      expect(input).toHaveValue('');
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });

    it('keeps a deselected item highlighted after the query clears', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, {
        root: { defaultOpen: true, multiple: true, defaultValue: ['de'] },
      });
      const input = screen.getByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.keyboard('ger');
      await user.keyboard('[ArrowDown][Enter]');
      expect(input).toHaveValue('');
      expect(screen.getByRole('option', { name: 'Germany' })).toHaveAttribute(
        'aria-selected',
        'false',
      );
      await waitFor(() => {
        expect(input).toHaveAttribute(
          'aria-activedescendant',
          screen.getByRole('option', { name: 'Germany' }).id,
        );
      });
    });
  });

  describe('keyboard', () => {
    it.each([
      { key: 'ArrowDown', position: 'first', name: 'Australia' },
      { key: 'ArrowUp', position: 'last', name: 'Japan' },
    ])('highlights the $position option when $key opens the popup', async ({ key, name }) => {
      const user = userEvent.setup();
      render(SelectFilterHost);
      screen.getByTestId('trigger').focus();
      await user.keyboard(`[${key}]`);

      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name }).id,
      );
    });

    it('highlights the first visible option when opened with the keyboard', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost);
      screen.getByTestId('trigger').focus();
      await user.keyboard('[Enter]');

      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: 'Australia' }).id,
      );
      expect(screen.getByRole('option', { name: 'Australia' })).toHaveAttribute('data-highlighted');
    });

    it.each([
      { name: 'initially open', initialOpen: true },
      { name: 'opened by the parent', initialOpen: false },
    ])(
      'selects the highlighted option with Enter when `open` is controlled and $name',
      async ({ initialOpen }) => {
        const user = userEvent.setup();
        render(SelectFilterHost, { scenario: 'controlled-open-enter', initialOpen });
        if (!initialOpen) {
          await user.click(screen.getByRole('button', { name: 'Open externally' }));
        }

        const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
        const australia = screen.getByRole('option', { name: 'Australia' });
        await waitFor(() => {
          expect(input).toHaveFocus();
        });
        await waitFor(() => {
          expect(input).toHaveAttribute('aria-activedescendant', australia.id);
        });
        expect(australia).toHaveAttribute('aria-selected', 'false');
        expect(screen.getByTestId('value').textContent).toBe('');

        await user.keyboard('[Enter]');

        expect(screen.getByTestId('value').textContent).toBe('Australia');
      },
    );

    it.each([
      { name: 'uncontrolled', root: { defaultOpen: true } },
      { name: 'controlled', root: { open: true } },
    ])(
      'relays ArrowDown on the open trigger to the input when `open` is $name',
      async ({ root }) => {
        const user = userEvent.setup();
        render(SelectFilterHost, { root: { ...root, modal: false } });
        const input = screen.getByRole('searchbox', { name: 'Filter countries' });
        const trigger = screen.getByTestId('trigger');
        trigger.focus();
        expect(trigger).toHaveFocus();
        expect(input).not.toHaveAttribute('aria-activedescendant');

        await user.keyboard('[ArrowDown]');

        expect(input).toHaveFocus();
        expect(input).toHaveAttribute(
          'aria-activedescendant',
          screen.getByRole('option', { name: 'Australia' }).id,
        );
      },
    );

    it('moves typing on the open trigger into the input', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, { root: { modal: false } });
      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      const trigger = screen.getByTestId('trigger');
      trigger.focus();
      expect(trigger).toHaveFocus();

      await user.keyboard('j');

      expect(input).toHaveFocus();
      expect(input).toHaveValue('j');
      expect(screen.getAllByRole('option').map((item) => item.textContent)).toEqual(['Japan']);
    });

    it('highlights the selected option when opened with the keyboard', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, { root: { defaultValue: 'de' } });
      screen.getByTestId('trigger').focus();
      await user.keyboard('[ArrowDown]');

      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await waitFor(() => {
        expect(input).toHaveAttribute(
          'aria-activedescendant',
          screen.getByRole('option', { name: 'Germany' }).id,
        );
      });

      await user.keyboard('[ArrowDown]');
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: 'Japan' }).id,
      );
    });

    it('highlights the selected option when opened with a pointer', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, { root: { defaultValue: 'de' } });
      await user.click(screen.getByTestId('trigger'));

      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Germany' })).toHaveAttribute('data-highlighted');
      });
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: 'Germany' }).id,
      );
    });

    it('keeps the input highlighted on a pointer open after keyboard interaction (#6401)', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, { root: { defaultValue: 'de' } });
      const trigger = screen.getByTestId('trigger');

      await user.click(trigger);
      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await waitFor(() => {
        expect(input).toHaveAttribute(
          'aria-activedescendant',
          screen.getByRole('option', { name: 'Germany' }).id,
        );
      });
      expect(input).toHaveAttribute('data-highlighted');

      await user.keyboard('[ArrowDown]');
      expect(input).not.toHaveAttribute('data-highlighted');

      await user.keyboard('[Escape]');
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).toBe(null);
      });

      await user.click(trigger);
      const reopenedInput = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(reopenedInput).toHaveFocus();
      });
      await waitFor(() => {
        expect(reopenedInput).toHaveAttribute(
          'aria-activedescendant',
          screen.getByRole('option', { name: 'Germany' }).id,
        );
      });
      expect(reopenedInput).toHaveAttribute('data-highlighted');
    });

    it('navigates from the first visible option after typing when a value is selected', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, { root: { defaultValue: 'de' } });
      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.keyboard('j');
      expect(screen.getAllByRole('option')).toHaveLength(1);
      await user.keyboard('[ArrowDown]');
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: 'Japan' }).id,
      );

      await user.keyboard('[Backspace]a');
      expect(screen.getAllByRole('option')).toHaveLength(4);
      await user.keyboard('[ArrowDown]');
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: 'Australia' }).id,
      );
      await user.keyboard('[ArrowUp][ArrowUp]');
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: 'Japan' }).id,
      );
    });

    it('returns to the input from the first option on ArrowUp', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost);
      screen.getByTestId('trigger').focus();
      await user.keyboard('[Enter]');

      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('[ArrowDown]');
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: 'France' }).id,
      );
      expect(input).not.toHaveAttribute('data-highlighted');
      await user.keyboard('[ArrowUp][ArrowUp]');
      expect(input).not.toHaveAttribute('aria-activedescendant');
      expect(input).toHaveFocus();
      expect(input).toHaveAttribute('data-highlighted');
    });

    it('selects the highlighted option with Enter, closes, and returns focus to the trigger', async () => {
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectFilterHost, { root: { onValueChange } });
      const trigger = screen.getByTestId('trigger');
      trigger.focus();
      await user.keyboard('[Enter]');

      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('ger');
      await user.keyboard('[ArrowDown][Enter]');

      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onValueChange.mock.calls[0]![0]).toBe('de');
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).toBe(null);
      });
      await waitFor(() => {
        expect(trigger).toHaveFocus();
      });
      expect(screen.getByTestId('value')).toHaveTextContent('Germany');
    });

    it('closes on Escape and returns focus to the trigger', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost);
      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);
      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.keyboard('[Escape]');
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).toBe(null);
      });
      await waitFor(() => {
        expect(trigger).toHaveFocus();
      });
    });

    describe('Space in the input', () => {
      it('activates the highlighted item while the input is empty', async () => {
        const onAlphaClick = vi.fn();
        const user = userEvent.setup();
        render(SelectFilterHost, { onAlphaClick });
        await user.click(screen.getByTestId('trigger'));
        const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
        await waitFor(() => {
          expect(input).toHaveFocus();
        });
        await user.keyboard('[ArrowDown]');
        expect(input).toHaveAttribute(
          'aria-activedescendant',
          screen.getByRole('option', { name: 'Australia' }).id,
        );

        await user.keyboard(' ');

        expect(onAlphaClick).toHaveBeenCalledTimes(1);
        expect(input).toHaveValue('');
        await waitFor(() => {
          expect(screen.queryByRole('dialog')).toBe(null);
        });
      });

      it('does nothing while the input is empty and no item is highlighted', async () => {
        const onAlphaClick = vi.fn();
        const user = userEvent.setup();
        render(SelectFilterHost, { onAlphaClick });
        await user.click(screen.getByTestId('trigger'));
        const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
        await waitFor(() => {
          expect(input).toHaveFocus();
        });
        expect(input).not.toHaveAttribute('aria-activedescendant');

        await user.keyboard(' ');

        expect(input).toHaveValue('');
        expect(onAlphaClick).not.toHaveBeenCalled();
        expect(screen.getByRole('dialog')).toBeVisible();
      });

      it('types into a non-empty input with a highlighted item', async () => {
        const onAlphaClick = vi.fn();
        const user = userEvent.setup();
        render(SelectFilterHost, { onAlphaClick });
        await user.click(screen.getByTestId('trigger'));
        const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
        await waitFor(() => {
          expect(input).toHaveFocus();
        });
        await user.keyboard('au[ArrowDown]');
        expect(input).toHaveAttribute(
          'aria-activedescendant',
          screen.getByRole('option', { name: 'Australia' }).id,
        );

        await user.keyboard(' ');

        expect(input).toHaveValue('au ');
        expect(onAlphaClick).not.toHaveBeenCalled();
      });
    });
  });

  describe('prop: autoHighlight', () => {
    it('highlights the first match after typing and keeps the input out of the loop', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, {
        root: { defaultOpen: true },
        provider: { autoHighlight: true },
      });
      const input = screen.getByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      expect(input).not.toHaveAttribute('aria-activedescendant');

      await user.keyboard('an');
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: 'France' }).id,
      );

      await user.keyboard('[ArrowUp]');
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: 'Japan' }).id,
      );
    });

    it('reports the highlighted value and index with the reason for each change', async () => {
      const onItemHighlighted = vi.fn();
      const user = userEvent.setup();
      render(SelectFilterHost, { root: { onItemHighlighted } });
      const reports = () =>
        onItemHighlighted.mock.calls.map(([value, details]) => [
          value,
          details.reason,
          details.index,
        ]);

      screen.getByTestId('trigger').focus();
      await user.keyboard('[ArrowDown]');
      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant');
      });
      await user.keyboard('[ArrowDown]');
      const japan = screen.getByRole('option', { name: 'Japan' });
      await user.hover(japan);
      await waitFor(() => {
        expect(japan).toHaveAttribute('data-highlighted');
      });
      await user.unhover(japan);
      await waitFor(() => {
        expect(japan).not.toHaveAttribute('data-highlighted');
      });
      await user.keyboard('jap[ArrowDown]');
      await user.keyboard('[Escape]');
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).toBe(null);
      });

      expect(reports()).toEqual([
        ['au', REASONS.none, 0],
        ['fr', REASONS.keyboard, 1],
        ['jp', REASONS.pointer, 3],
        [undefined, REASONS.pointer, -1],
        ['jp', REASONS.keyboard, 0],
        [undefined, REASONS.none, -1],
      ]);
    });

    it('reports only the selected option on a keyboard reopen after typing', async () => {
      const onItemHighlighted = vi.fn();
      const user = userEvent.setup();
      render(SelectFilterHost, { root: { defaultValue: 'jp', onItemHighlighted } });
      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);
      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('a');
      await user.keyboard('[Escape]');
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).toBe(null);
      });
      trigger.focus();
      onItemHighlighted.mockClear();

      await user.keyboard('[ArrowDown]');

      const reopenedInput = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(reopenedInput).toHaveAttribute(
          'aria-activedescendant',
          screen.getByRole('option', { name: 'Japan' }).id,
        );
      });
      expect(onItemHighlighted.mock.calls.map(([value]) => value)).toEqual(['jp']);
    });

    it('reports the first match once the filtered options settle', async () => {
      const onItemHighlighted = vi.fn();
      const user = userEvent.setup();
      render(SelectFilterHost, {
        root: { defaultOpen: true, onItemHighlighted },
        provider: { autoHighlight: true },
      });
      const input = screen.getByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.keyboard('g');
      expect(onItemHighlighted.mock.calls.map(([value]) => value)).toEqual(['de']);
    });

    it('reports the option that filtering moves into the highlighted index', async () => {
      const onItemHighlighted = vi.fn();
      const user = userEvent.setup();
      render(SelectFilterHost, {
        root: { defaultOpen: true, onItemHighlighted },
        provider: { autoHighlight: true },
      });
      const input = screen.getByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.keyboard('a');
      expect(onItemHighlighted.mock.calls.map(([value]) => value)).toEqual(['au']);

      await user.keyboard('n');
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: 'France' }).id,
      );
      expect(onItemHighlighted.mock.calls.map(([value]) => value)).toEqual(['au', 'fr']);
      expect(onItemHighlighted.mock.calls[1]![1].index).toBe(0);
    });

    it("always highlights the first visible option with 'always'", async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, {
        root: { defaultOpen: true },
        provider: { autoHighlight: 'always' },
      });
      const input = screen.getByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveAttribute(
          'aria-activedescendant',
          screen.getByRole('option', { name: 'Australia' }).id,
        );
      });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.keyboard('ger');
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: 'Germany' }).id,
      );

      await user.keyboard('[Backspace][Backspace][Backspace]');
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: 'Australia' }).id,
      );
    });

    it('keeps the automatic highlight when typing moves it out from under the pointer', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, { provider: { autoHighlight: true } });
      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('a');
      const japan = screen.getByRole('option', { name: 'Japan' });
      await user.hover(japan);
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', japan.id);
      });

      await user.keyboard('p');
      await waitFor(() => {
        expect(screen.queryByRole('option', { name: 'Australia' })).toBe(null);
      });
      fireEvent.pointerLeave(japan, { pointerType: 'mouse' });

      expect(input).toHaveAttribute('aria-activedescendant', japan.id);
    });
  });

  describe('prop: readOnly and disabled', () => {
    it('does not commit a highlighted option with Enter while read-only', async () => {
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectFilterHost, { root: { readOnly: true, onValueChange } });
      screen.getByTestId('trigger').focus();
      await user.keyboard('[Enter]');
      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: 'Australia' }).id,
      );

      await user.keyboard('[Enter]');
      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.getByRole('dialog')).not.toBe(null);
      expect(screen.getByRole('listbox')).toHaveAttribute('aria-readonly', 'true');
    });

    it('disables the filter controls when the root is disabled', () => {
      render(SelectFilterHost, {
        root: { defaultOpen: true, disabled: true },
        provider: { defaultValue: 'a' },
      });
      expect(screen.getByRole('searchbox', { name: 'Filter countries' })).toBeDisabled();
      expect(screen.getByLabelText('Clear filter')).toBeDisabled();
    });
  });

  describe('focus', () => {
    it.each([
      { pointerType: 'mouse', focuses: true },
      { pointerType: 'touch', focuses: false },
      { pointerType: 'pen', focuses: false },
    ])(
      'focuses the input only for a mouse open: $pointerType',
      async ({ pointerType, focuses }) => {
        const onInputFocus = vi.fn();
        render(SelectFilterHost, { onInputFocus });
        const trigger = screen.getByTestId('trigger');
        trigger.focus();

        openWithPointer(trigger, { pointerType });

        const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
        await waitFor(() => {
          expect(input.matches(':focus')).toBe(focuses);
        });
        expect(onInputFocus.mock.calls.length > 0).toBe(focuses);
        expect(input).not.toHaveAttribute('aria-activedescendant');
      },
    );

    it.each([
      { name: 'modal', modal: true },
      { name: 'non-modal', modal: false },
    ])('closes and moves focus past the popup on Tab from a $name select', async ({ modal }) => {
      const user = userEvent.setup();
      render(SelectFilterHost, { scenario: 'tab-after', root: { modal } });
      screen.getByTestId('trigger').focus();
      await user.keyboard('[Enter]');

      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.tab();
      await waitFor(() => {
        expect(screen.getByTestId('after')).toHaveFocus();
      });
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).toBe(null);
      });
    });

    it('closes and returns focus to the trigger on Shift+Tab from the input', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, { root: { defaultOpen: true } });

      const input = screen.getByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.tab({ shift: true });
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).toBe(null);
      });
      await waitFor(() => {
        expect(screen.getByTestId('trigger')).toHaveFocus();
      });
    });

    it('keeps focus on the input when the Shift+Tab close is canceled', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, {
        root: {
          defaultOpen: true,
          onOpenChange(_open: boolean, eventDetails: SelectRootChangeEventDetails) {
            if (eventDetails.reason === 'focus-out') {
              eventDetails.cancel();
            }
          },
        },
      });
      const input = screen.getByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.tab({ shift: true });
      expect(screen.getByRole('dialog')).not.toBe(null);
      expect(input).toHaveFocus();
    });

    it('keeps focus on the input when an option is pressed in multiple mode', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, { root: { defaultOpen: true, multiple: true } });
      const input = screen.getByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.click(screen.getByRole('option', { name: 'France' }));
      expect(screen.getByRole('option', { name: 'France' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(input).toHaveFocus();
    });

    it('keeps focus on the input after drag-to-select', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      render(SelectFilterHost, { root: { multiple: true, highlightItemOnHover: false } });
      fireEvent.mouseDown(screen.getByTestId('trigger'));
      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      const option = screen.getByRole('option', { name: 'Germany' });
      fireEvent.pointerEnter(option, { pointerType: 'mouse' });
      fireEvent.pointerMove(option, { pointerType: 'mouse', buttons: 1, movementY: 8 });
      await vi.advanceTimersByTimeAsync(450);
      fireEvent.mouseUp(option);

      expect(option).toHaveAttribute('aria-selected', 'true');
      expect(input).toHaveFocus();
    });

    it('returns focus to the input when a pointer press focuses the list', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost);
      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      const list = screen.getByRole('listbox');
      expect(list).toHaveAttribute('tabindex');

      fireEvent.pointerDown(list);
      list.focus();

      expect(input).toHaveFocus();
    });

    it('keeps focus on the list when a screen reader moves it there from the input', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost);
      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      const list = screen.getByRole('listbox');

      list.focus();
      expect(list).toHaveFocus();
    });

    it('leaves focus on the list when the input did not have it', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost);
      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      const list = screen.getByRole('listbox');
      input.blur();
      list.focus();
      expect(list).toHaveFocus();
    });

    it('does not highlight an item when a controlled open follows a keyboard open', async () => {
      const user = userEvent.setup();
      const { rerender } = render(SelectFilterHost, {
        scenario: 'controlled-open-reset',
        controlledOpenProp: undefined,
      });
      screen.getByTestId('trigger').focus();
      await user.keyboard('[ArrowDown]');
      const input = await screen.findByRole('searchbox', { name: 'Filter' });
      await waitFor(() => {
        expect(input).toHaveAttribute(
          'aria-activedescendant',
          screen.getByRole('option', { name: 'Australia' }).id,
        );
      });

      await rerender({ scenario: 'controlled-open-reset', controlledOpenProp: false });
      await waitFor(() => {
        expect(screen.queryByRole('searchbox', { name: 'Filter' })).toBe(null);
      });
      await rerender({ scenario: 'controlled-open-reset', controlledOpenProp: true });

      const reopenedInput = await screen.findByRole('searchbox', { name: 'Filter' });
      expect(reopenedInput).not.toHaveAttribute('aria-activedescendant');
    });

    it('does not highlight an item when a controlled open follows an ignored keyboard open', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const { rerender } = render(SelectFilterHost, {
        scenario: 'controlled-open-reset',
        controlledOpenProp: false,
      });
      screen.getByTestId('trigger').focus();
      await user.keyboard('[ArrowDown]');
      expect(screen.queryByRole('dialog')).toBe(null);
      await vi.advanceTimersByTimeAsync(10);

      await rerender({ scenario: 'controlled-open-reset', controlledOpenProp: true });

      const input = await screen.findByRole('searchbox', { name: 'Filter' });
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });
  });

  describe('typing on the closed trigger', () => {
    it('selects the matching item without opening, like a plain select', async () => {
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectFilterHost, { root: { onValueChange } });
      screen.getByTestId('trigger').focus();

      await user.keyboard('j');

      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onValueChange.mock.calls[0]![0]).toBe('jp');
      expect(screen.getByTestId('value')).toHaveTextContent('Japan');
      expect(screen.queryByRole('dialog')).toBe(null);
    });

    it('selects an item the query kept after closing does not match', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, { provider: { value: 'jap' } });
      screen.getByTestId('trigger').focus();

      await user.keyboard('f');

      expect(screen.getByTestId('value')).toHaveTextContent('France');
    });

    it('opens with an empty query afterwards', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost);
      const trigger = screen.getByTestId('trigger');
      trigger.focus();
      await user.keyboard('j');

      await user.click(trigger);

      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      expect(input).toHaveValue('');
      expect(screen.getAllByRole('option')).toHaveLength(4);
    });
  });

  describe('disabled options', () => {
    it('does not select or close on a click', async () => {
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectFilterHost, { scenario: 'disabled-options', root: { onValueChange } });

      await user.click(screen.getByRole('option', { name: 'Apple' }));

      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.getByRole('dialog')).toBeVisible();
    });

    it('does not select or close on Enter while highlighted', async () => {
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectFilterHost, { scenario: 'disabled-options', root: { onValueChange } });
      const input = screen.getByRole('searchbox', { name: 'Filter' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('[ArrowDown]');
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: 'Apple' }).id,
      );

      await user.keyboard('[Enter]');

      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.getByRole('dialog')).toBeVisible();
    });

    it('filters a disabled option like any other', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, { scenario: 'disabled-options' });
      const input = screen.getByRole('searchbox', { name: 'Filter' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.keyboard('app');

      expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Apple']);
    });
  });

  describe('screen reader focus on the list', () => {
    async function focusList(root?: any) {
      const user = userEvent.setup();
      render(SelectFilterHost, { root: { defaultOpen: true, ...root } });
      const input = screen.getByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      const list = screen.getByRole('listbox');
      list.focus();
      expect(list).toHaveFocus();
      return { user, input, list };
    }

    it('moves the highlight in place and points the list at it', async () => {
      const { user, list } = await focusList();
      expect(list).not.toHaveAttribute('aria-activedescendant');

      await user.keyboard('[ArrowDown]');
      expect(list).toHaveFocus();
      expect(list).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: 'Australia' }).id,
      );

      await user.keyboard('[ArrowDown]');
      expect(list).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: 'France' }).id,
      );
    });

    it('selects the highlighted option with Enter', async () => {
      const onValueChange = vi.fn();
      const { user } = await focusList({ onValueChange });

      await user.keyboard('[ArrowDown][ArrowDown][Enter]');

      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onValueChange.mock.calls[0]![0]).toBe('fr');
    });

    it('jumps to the first and last options with Home and End', async () => {
      const { user, list } = await focusList();
      await user.keyboard('[ArrowDown][End]');
      expect(list).toHaveFocus();
      expect(list).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: 'Japan' }).id,
      );

      await user.keyboard('[Home]');
      expect(list).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: 'Australia' }).id,
      );
    });

    it('selects the highlighted option with Space', async () => {
      const onValueChange = vi.fn();
      const { user } = await focusList({ onValueChange });

      await user.keyboard('[ArrowDown][ArrowDown][Space]');

      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onValueChange.mock.calls[0]![0]).toBe('fr');
    });

    it('moves a typed character into the input', async () => {
      const { user, input } = await focusList();

      await user.keyboard('g');

      expect(input).toHaveFocus();
      expect(input).toHaveValue('g');
      expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
        'Germany',
      ]);
    });

    it('moves a character typed on a focused option into the input', async () => {
      const { user, input } = await focusList();
      const option = screen.getByRole('option', { name: 'France' });
      option.focus();
      expect(option).toHaveFocus();

      await user.keyboard('g');

      expect(input).toHaveFocus();
      expect(input).toHaveValue('g');
    });

    it('returns focus to the input when the highlight steps out past the first option', async () => {
      const { user, input, list } = await focusList();
      await user.keyboard('[ArrowDown]');
      expect(list).toHaveAttribute('aria-activedescendant');

      await user.keyboard('[ArrowUp]');

      expect(input).toHaveFocus();
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });
  });

  describe('query lifecycle', () => {
    it('clears the query when the popup closes', async () => {
      const onQueryChange = vi.fn();
      const user = userEvent.setup();
      render(SelectFilterHost, { provider: { onValueChange: onQueryChange } });
      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);

      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('jap');
      onQueryChange.mockClear();

      await user.keyboard('[Escape]');
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).toBe(null);
      });
      expect(onQueryChange).toHaveBeenCalledTimes(1);
      expect(onQueryChange.mock.calls[0]![0]).toBe('');
      expect(onQueryChange.mock.calls[0]![1].reason).toBe('popup-close');

      await user.click(trigger);
      const reopenedInput = await screen.findByRole('searchbox', { name: 'Filter countries' });
      expect(reopenedInput).toHaveValue('');
      expect(screen.getAllByRole('option')).toHaveLength(4);
    });

    it('keeps a controlled query across a close', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, { scenario: 'controlled-query-persist' });
      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);
      await screen.findByRole('searchbox', { name: 'Filter countries' });
      expect(screen.getAllByRole('option')).toHaveLength(1);

      await user.keyboard('[Escape]');
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).toBe(null);
      });

      await user.click(trigger);
      const reopenedInput = await screen.findByRole('searchbox', { name: 'Filter countries' });
      expect(reopenedInput).toHaveValue('jap');
      expect(screen.getAllByRole('option')).toHaveLength(1);
    });
  });

  describe('forms', () => {
    it('serializes the value through itemToStringValue while the selected option is filtered out', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, { scenario: 'forms-serialize' });

      const hiddenInput = screen.getByRole('textbox', { hidden: true });
      expect(hiddenInput).toHaveValue('CA');

      const input = screen.getByRole('searchbox', { name: 'Filter' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('aus');
      expect(screen.queryByRole('option', { name: 'Canada' })).toBe(null);
      expect(hiddenInput).toHaveValue('CA');
      expect(screen.getByTestId('value')).toHaveTextContent('Canada');

      await user.click(screen.getByRole('option', { name: 'Australia' }));
      await waitFor(() => {
        expect(hiddenInput).toHaveValue('AU');
      });
    });

    it('works inside a Field with the label naming the dialog and the list', () => {
      render(SelectFilterHost, { scenario: 'inside-field' });
      expect(screen.getByRole('dialog', { name: 'Region' })).not.toBe(null);
      expect(screen.getByRole('listbox', { name: 'Region' })).not.toBe(null);
    });
  });
});
