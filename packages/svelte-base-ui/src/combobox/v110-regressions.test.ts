import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { REASONS } from '../internals/reasons.js';
import ComboboxV110Host from './__fixtures__/ComboboxV110Host.svelte';

describe('Combobox / Autocomplete v1.10.0 regressions', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
    cleanup();
  });

  describe('#6001: Autocomplete controlled burst and external updates', () => {
    it('mode="both": pointer highlight does not replace an external controlled update', async () => {
      const user = userEvent.setup();
      render(ComboboxV110Host, { props: { scenario: 'ac-both-pointer-external' } });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      await user.type(input, 'a');
      await user.hover(screen.getByRole('option', { name: 'apple' }));
      expect(screen.getByRole('option', { name: 'apple' })).toHaveAttribute('data-highlighted');
      expect(input.value).toBe('a');

      await fireEvent.click(screen.getByText('update value'));
      expect(input.value).toBe('ba');
    });

    it.each([
      { mode: 'none' as const },
      { mode: 'list' as const },
      { mode: 'inline' as const },
      { mode: 'both' as const },
    ])(
      'delivers a burst of 120 controlled inputs without losing keystrokes (mode="$mode")',
      async ({ mode }) => {
        const onValueChange = vi.fn();
        render(ComboboxV110Host, {
          props: { scenario: 'ac-controlled-burst', mode, onValueChange },
        });

        const input = screen.getByRole<HTMLInputElement>('combobox');
        const expectedValues = Array.from({ length: 120 }, (_, i) => 'x'.repeat(i + 1));

        for (const nextValue of expectedValues) {
          input.value = nextValue;
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }

        await waitFor(() => {
          expect(input).toHaveValue(expectedValues[expectedValues.length - 1]);
        });
        expect(onValueChange).toHaveBeenCalledTimes(120);
      },
    );
  });

  describe('#6008: submit owning form outside Field', () => {
    it('submits the owning form via hidden input when popup input is portaled outside form', async () => {
      const onFormSubmit = vi.fn();
      const user = userEvent.setup();
      render(ComboboxV110Host, {
        props: { scenario: 'ac-submit-outside-field', onFormSubmit },
      });

      await user.click(screen.getByRole('combobox'));
      const option = await screen.findByRole('option', { name: 'apple' });
      await user.click(option);

      expect(onFormSubmit).toHaveBeenCalledTimes(1);
    });
  });

  describe('#6317: keep input labels exposed while popup is open', () => {
    it('does not mark associated or wrapping <label> elements aria-hidden while open', async () => {
      render(ComboboxV110Host, { props: { scenario: 'cb-labels-exposed' } });

      await screen.findByRole('listbox');
      const externalLabel = screen.getByText('External label');
      const wrappingLabel = screen.getByText('Wrapping label');

      expect(externalLabel).not.toHaveAttribute('aria-hidden', 'true');
      expect(wrappingLabel).not.toHaveAttribute('aria-hidden', 'true');
    });
  });

  describe('#6376: preserve keyboard and pointer highlights when results refresh', () => {
    it.each([
      { mode: 'inline' as const, keepHighlight: false },
      { mode: 'both' as const, keepHighlight: false },
      { mode: 'inline' as const, keepHighlight: true },
      { mode: 'both' as const, keepHighlight: true },
    ])(
      'preserves typed input when a hovered item moves in $mode mode (keepHighlight=$keepHighlight)',
      async ({ mode, keepHighlight }) => {
        const onItemHighlighted = vi.fn();
        const user = userEvent.setup();
        const { rerender } = render(ComboboxV110Host, {
          props: {
            scenario: 'ac-refresh-highlight',
            items: ['Apple', 'Apricot', 'Avocado'],
            mode,
            keepHighlight,
            onItemHighlighted,
          },
        });

        const input = screen.getByRole('combobox');
        await user.type(input, 'a');
        const avocado = screen.getByRole('option', { name: 'Avocado' });
        await user.hover(avocado);
        expect(avocado).toHaveAttribute('data-highlighted');
        expect(input).toHaveValue('a');
        onItemHighlighted.mockClear();

        await rerender({
          scenario: 'ac-refresh-highlight',
          items: keepHighlight ? ['Avocado'] : ['Avocado', 'Apple', 'Apricot'],
          mode,
          keepHighlight,
          onItemHighlighted,
        });
        if (keepHighlight) {
          await user.unhover(avocado);
        }

        expect(avocado).toHaveAttribute('data-highlighted');
        expect(input).toHaveValue('a');
        expect(onItemHighlighted.mock.calls).toEqual([
          ['Avocado', expect.objectContaining({ index: 0, reason: REASONS.none })],
        ]);

        await user.keyboard('{Enter}');
        expect(input).toHaveValue('Avocado');
      },
    );

    it.each([{ mode: 'inline' as const }, { mode: 'both' as const }])(
      'updates the $mode keyboard completion when a moved item changes its label',
      async ({ mode }) => {
        const user = userEvent.setup();
        const { rerender } = render(ComboboxV110Host, {
          props: {
            scenario: 'ac-refresh-highlight',
            items: ['Apple', 'Apricot'],
            mode,
          },
        });

        const input = screen.getByRole('combobox');
        await user.type(input, 'a');
        await user.keyboard('{ArrowDown}{ArrowDown}');
        expect(screen.getByRole('option', { name: 'Apricot' })).toHaveAttribute('data-highlighted');
        expect(input).toHaveValue('Apricot');

        await rerender({
          scenario: 'ac-refresh-highlight',
          items: ['Apricot', 'Apple'],
          mode,
          itemToStringValue: (item: string) => (item === 'Apricot' ? 'Ripe apricot' : item),
        });

        expect(screen.getByRole('option', { name: 'Ripe apricot' })).toHaveAttribute(
          'data-highlighted',
        );
        expect(input).toHaveValue('Ripe apricot');
      },
    );

    it.each([
      { name: 'autoHighlight after typing', autoHighlight: true as const, defaultValue: 'a' },
      {
        name: 'autoHighlight="always" on open',
        autoHighlight: 'always' as const,
        defaultValue: 'ap',
      },
    ])('accepts the first async result with $name', async ({ autoHighlight, defaultValue }) => {
      const user = userEvent.setup();
      const { rerender } = render(ComboboxV110Host, {
        props: {
          scenario: 'ac-refresh-highlight',
          defaultValue,
          autoHighlight,
          items: ['Apple'],
        },
      });

      if (autoHighlight === true) {
        const input = screen.getByRole('combobox');
        await user.type(input, 'p');
      }
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Apple' })).toHaveAttribute('data-highlighted');
      });

      await rerender({
        scenario: 'ac-refresh-highlight',
        defaultValue,
        autoHighlight,
        items: ['Apricot', 'Apple'],
      });

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Apricot' })).toHaveAttribute('data-highlighted');
      });
    });

    it.each([{ multiple: false }, { multiple: true }])(
      'preserves keyboard highlight across grouped filteredItems refreshes (multiple=$multiple)',
      async ({ multiple }) => {
        const groups = [
          { name: 'G1', items: [{ name: 'A' }] },
          { name: 'G2', items: [{ name: 'B' }] },
          { name: 'G3', items: [{ name: 'C' }] },
        ];
        const onValueChange = vi.fn();
        const onItemHighlighted = vi.fn();
        const selection = () => (multiple ? [{ name: 'A' }] : { name: 'A' });
        const user = userEvent.setup();

        const { rerender } = render(ComboboxV110Host, {
          props: {
            scenario: 'cb-refresh-grouped',
            filteredItems: groups,
            multiple,
            value: selection(),
            isItemEqualToValue: (a: { name: string }, b: { name: string }) => a.name === b.name,
            itemToStringLabel: (item: { name: string }) => item.name,
            onValueChange,
            onItemHighlighted,
          },
        });

        const input = screen.getByRole('combobox');
        await user.click(input);
        await waitFor(() => {
          expect(screen.getByRole('option', { name: 'A' })).toHaveAttribute('data-highlighted');
        });
        await user.keyboard('{ArrowDown}');
        const b = screen.getByRole('option', { name: 'B' });
        expect(b).toHaveAttribute('data-highlighted');
        onItemHighlighted.mockClear();

        await rerender({
          scenario: 'cb-refresh-grouped',
          filteredItems: [groups[1], groups[2], groups[0]],
          multiple,
          value: selection(),
          isItemEqualToValue: (a: { name: string }, b: { name: string }) => a.name === b.name,
          itemToStringLabel: (item: { name: string }) => item.name,
          onValueChange,
          onItemHighlighted,
        });
        expect(screen.getByRole('option', { name: 'B' })).toHaveAttribute('data-highlighted');

        await rerender({
          scenario: 'cb-refresh-grouped',
          filteredItems: [groups[2], groups[1], groups[0]],
          multiple,
          value: selection(),
          isItemEqualToValue: (a: { name: string }, b: { name: string }) => a.name === b.name,
          itemToStringLabel: (item: { name: string }) => item.name,
          onValueChange,
          onItemHighlighted,
        });
        expect(screen.getByRole('option', { name: 'B' })).toHaveAttribute('data-highlighted');
        expect(
          onItemHighlighted.mock.calls.map(([value, details]) => [value.name, details.index]),
        ).toEqual([
          ['B', 0],
          ['B', 1],
        ]);

        await user.keyboard('{Enter}');
        expect(onValueChange.mock.lastCall?.[0]).toEqual(
          multiple ? [{ name: 'A' }, { name: 'B' }] : { name: 'B' },
        );
      },
    );

    it.each([
      { name: 'another item takes its index', labels: ['Lime', 'Pear', 'Plum'] },
      { name: 'its index is out of range', labels: ['Lime'] },
    ])('selects the highlighted item after a refresh when $name', async ({ labels }) => {
      const fruit = (label: string, rank: number) => ({ label, rank });
      const onValueChange = vi.fn();
      const user = userEvent.setup();

      const { rerender } = render(ComboboxV110Host, {
        props: {
          scenario: 'cb-refresh-equality',
          items: ['Pear', 'Plum', 'Lime'].map(fruit),
          isItemEqualToValue: (a: { rank: number }, b: { rank: number }) => a.rank === b.rank,
          onValueChange,
        },
      });

      await user.click(screen.getByRole('combobox'));
      await screen.findByRole('listbox');
      await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
      expect(screen.getByRole('option', { name: 'Lime' })).toHaveAttribute('data-highlighted');

      const refreshed = labels.map(fruit);
      await rerender({
        scenario: 'cb-refresh-equality',
        items: refreshed,
        isItemEqualToValue: (a: { label: string }, b: { label: string }) => a.label === b.label,
        onValueChange,
      });

      expect(screen.getByRole('option', { name: 'Lime' })).toHaveAttribute('data-highlighted');
      await user.keyboard('{Enter}');
      expect(onValueChange.mock.lastCall?.[0]).toBe(refreshed[0]);
    });
  });

  describe('#5997: Space selects when input is empty and types when non-empty', () => {
    it('handles Space based on input text', async () => {
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      const r1 = render(ComboboxV110Host, { props: { scenario: 'cb-space', onValueChange } });

      const input1 = screen.getByRole<HTMLInputElement>('combobox');
      await user.click(input1);
      // Empty + no highlight -> blocked
      await user.keyboard(' ');
      expect(input1.value).toBe('');
      expect(onValueChange).not.toHaveBeenCalled();

      // Empty + highlight -> selects highlighted item
      await user.keyboard('{ArrowDown} ');
      expect(onValueChange).toHaveBeenCalledWith('Apple', expect.anything());
      r1.unmount();

      // Non-empty + highlight -> types space
      const onValueChange2 = vi.fn();
      render(ComboboxV110Host, { props: { scenario: 'cb-space', onValueChange: onValueChange2 } });
      const input2 = screen.getByRole<HTMLInputElement>('combobox');
      await user.click(input2);
      await user.type(input2, 'Ap');
      await user.keyboard('{ArrowDown} ');
      expect(input2.value).toBe('Ap ');
      expect(onValueChange2).not.toHaveBeenCalled();
    });
  });

  describe('#6117 & #5957: data-instant on Combobox.Popup and Combobox.Positioner', () => {
    it('sets data-instant for keyboard opens/closes and omits on mouse click', async () => {
      const user = userEvent.setup();
      render(ComboboxV110Host, { props: { scenario: 'cb-data-instant' } });

      const input = screen.getByTestId('input');
      const popup = screen.getByTestId('popup');
      const positioner = screen.getByTestId('positioner');

      await user.click(input);
      expect(popup).toHaveAttribute('data-open');
      expect(popup).not.toHaveAttribute('data-instant');
      expect(positioner).not.toHaveAttribute('data-instant');

      await user.keyboard('{Escape}');
      expect(popup).toHaveAttribute('data-closed');
      expect(popup).toHaveAttribute('data-instant', 'dismiss');
      expect(positioner).toHaveAttribute('data-instant', 'dismiss');

      await user.keyboard('{ArrowDown}');
      expect(popup).toHaveAttribute('data-open');
      expect(popup).toHaveAttribute('data-instant', 'click');
      expect(positioner).toHaveAttribute('data-instant', 'click');
    });

    it('clears data-instant when controlled open prop closes or reopens externally', async () => {
      let setOpen!: (next: boolean) => void;
      const user = userEvent.setup();
      render(ComboboxV110Host, {
        props: {
          scenario: 'cb-data-instant-controlled',
          onSetExternalOpen: (fn: (next: boolean) => void) => {
            setOpen = fn;
          },
        },
      });

      const trigger = screen.getByTestId('trigger');
      const popup = screen.getByTestId('popup');

      trigger.focus();
      await user.keyboard('{Enter}');
      expect(popup).toHaveAttribute('data-open');
      expect(popup).toHaveAttribute('data-instant', 'click');

      setOpen(false);
      await tick();
      expect(popup).toHaveAttribute('data-closed');
      expect(popup).not.toHaveAttribute('data-instant');

      trigger.focus();
      await user.keyboard('{Enter}');
      await user.keyboard('{Escape}');
      expect(popup).toHaveAttribute('data-instant', 'dismiss');

      setOpen(true);
      await tick();
      expect(popup).toHaveAttribute('data-open');
      expect(popup).not.toHaveAttribute('data-instant');
    });
  });

  describe('#5999: hidden input type outside forms', () => {
    it('is type="hidden" when outside a form and without form props', () => {
      const { container } = render(ComboboxV110Host, {
        props: { scenario: 'cb-hidden-input-type' },
      });
      expect(container.querySelector('input[aria-hidden]')).toHaveAttribute('type', 'hidden');
    });

    it.each([
      { label: 'name', props: { name: 'field' } },
      { label: 'autoComplete', props: { autoComplete: 'country' } },
      { label: 'required', props: { required: true } },
    ])('is a text input (no type attribute) when $label is set', ({ props }) => {
      render(ComboboxV110Host, {
        props: { scenario: 'cb-hidden-input-type', ...props },
      });
      expect(screen.getByRole('textbox', { hidden: true })).not.toHaveAttribute('type');
    });

    it('is a text input inside Field.Root', () => {
      render(ComboboxV110Host, { props: { scenario: 'cb-hidden-input-field' } });
      expect(screen.getByRole('textbox', { hidden: true })).not.toHaveAttribute('type');
    });
  });

  describe('#6445: show all options on open when selected label has surrounding spaces', () => {
    it.each([
      { name: 'trailing space', selectedLabel: 'Apple ' },
      { name: 'leading space', selectedLabel: ' Apple' },
      { name: 'surrounding spaces', selectedLabel: ' Apple ' },
    ])('shows all options when selected label has $name', async ({ selectedLabel }) => {
      const user = userEvent.setup();
      render(ComboboxV110Host, {
        props: {
          scenario: 'cb-spaces-selected',
          items: [selectedLabel, 'Banana', 'Cherry'],
          defaultValue: selectedLabel,
        },
      });

      const input = screen.getByTestId('input');
      expect(input).toHaveValue(selectedLabel);

      await user.click(input);
      expect(screen.getAllByRole('option')).toHaveLength(3);
    });
  });

  describe('#6447: highlight first enabled item when ArrowDown reopens during exit transition', () => {
    it('highlights first enabled item when ArrowDown reopens during exit animation', async () => {
      globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
      let finishExit!: () => void;
      const exitFinished = new Promise<void>((resolve) => {
        finishExit = resolve;
      });
      const user = userEvent.setup();
      render(ComboboxV110Host, {
        props: { scenario: 'cb-arrow-reopen-exit', disableFirstItem: true },
      });

      const input = screen.getByTestId('input');
      const popup = screen.getByTestId('popup');
      await user.click(input);

      Object.defineProperty(popup, 'getAnimations', {
        value: () => [{ finished: exitFinished }],
        configurable: true,
      });

      await user.keyboard('{Enter}');
      await waitFor(() => expect(popup).toHaveAttribute('data-ending-style'));
      expect(input).not.toHaveAttribute('aria-activedescendant');

      await user.keyboard('{ArrowDown}');
      await waitFor(() => expect(popup).not.toHaveAttribute('data-ending-style'));

      const banana = screen.getByRole('option', { name: 'banana' });
      await waitFor(() => expect(banana).toHaveAttribute('data-highlighted'));
      expect(input).toHaveAttribute('aria-activedescendant', banana.id);

      await user.keyboard('{Enter}');
      await waitFor(() => expect(input).toHaveValue('banana'));
      finishExit();
    });
  });

  describe('#6465: enable input and trigger in commit that re-enables root', () => {
    it('enables input and trigger synchronously when root is re-enabled', async () => {
      const disabledInEffect: Array<{ input: boolean; trigger: boolean }> = [];
      const user = userEvent.setup();
      render(ComboboxV110Host, {
        props: {
          scenario: 'cb-enable-root-sync',
          onEffectDisabledCheck: (state: { input: boolean; trigger: boolean }) =>
            disabledInEffect.push(state),
        },
      });

      const input = screen.getByRole('combobox');
      const trigger = screen.getByRole('button', { name: 'Open' });
      expect(input).toBeDisabled();
      expect(trigger).toBeDisabled();

      await user.click(screen.getByRole('button', { name: 'enable' }));
      expect(disabledInEffect).toEqual([{ input: false, trigger: false }]);
      expect(input).toHaveFocus();
    });
  });

  describe('#6358: Combobox.GroupLabel and Combobox.Label register rendered id', () => {
    it('Combobox.GroupLabel registers custom render id and omits missing id', () => {
      const r1 = render(ComboboxV110Host, {
        props: { scenario: 'cb-group-label-render', omitLabelId: false },
      });
      expect(screen.getByText('Label')).toHaveAttribute('id', 'custom');
      expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby', 'custom');
      r1.unmount();

      render(ComboboxV110Host, {
        props: { scenario: 'cb-group-label-render', omitLabelId: true },
      });
      expect(screen.getByText('Label')).not.toHaveAttribute('id');
      expect(screen.getByRole('group')).not.toHaveAttribute('aria-labelledby');
    });

    it('Combobox.Label registers custom render id and omits missing id', () => {
      const r1 = render(ComboboxV110Host, {
        props: { scenario: 'cb-label-render', omitLabelId: false },
      });
      expect(screen.getByText('Fruit')).toHaveAttribute('id', 'custom');
      expect(screen.getByRole('combobox')).toHaveAttribute('aria-labelledby', 'custom');
      r1.unmount();

      render(ComboboxV110Host, {
        props: { scenario: 'cb-label-render', omitLabelId: true },
      });
      expect(screen.getByText('Fruit')).not.toHaveAttribute('id');
      expect(screen.getByRole('combobox')).not.toHaveAttribute('aria-labelledby');
    });
  });
});
