import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { REASONS } from '../../internals/reasons.js';
import RootKeyboardAriaHost from './__fixtures__/RootKeyboardAriaHost.svelte';

describe('<Combobox.Root /> — keyboard, aria & autofill', () => {
  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  describe('keyboard interaction', () => {
    it('focuses first item on ArrowDown and last item on ArrowUp', async () => {
      const user = userEvent.setup();
      render(RootKeyboardAriaHost, { mode: 'keyboard-static' });

      const input = screen.getByTestId('input');
      input.focus();

      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        const first = screen.getByRole('option', { name: 'apple' });
        expect(input).toHaveAttribute('aria-activedescendant', first.id);
      });

      await user.keyboard('{Escape}');

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });

      await user.keyboard('{ArrowUp}');

      await waitFor(() => {
        const last = screen.getByRole('option', { name: 'cherry' });
        expect(input).toHaveAttribute('aria-activedescendant', last.id);
      });
    });

    it('opens, navigates with ArrowDown, and Enter selects', async () => {
      const user = userEvent.setup();
      render(RootKeyboardAriaHost, { mode: 'keyboard-items' });

      const input = screen.getByTestId('input');

      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      await user.keyboard('{ArrowDown}');
      await user.keyboard('{Enter}');

      expect(screen.queryByRole('listbox')).toBe(null);
      expect(input).toHaveValue('apple');
    });

    it('Enter selects with manual indices provided to items', async () => {
      const user = userEvent.setup();
      render(RootKeyboardAriaHost, { mode: 'keyboard-manual-indices' });

      const input = screen.getByTestId('input');

      await user.click(input);
      await waitFor(() => {
        expect(screen.getByRole('listbox')).not.toBe(null);
      });

      await user.type(input, 'c');
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{Enter}');

      await waitFor(() => {
        expect(input).toHaveValue('cherry');
      });
    });

    it('clicking on "listbox" keeps the focus on the input', async () => {
      const user = userEvent.setup();
      render(RootKeyboardAriaHost, { mode: 'keyboard-items' });

      const input = screen.getByRole('combobox');

      await user.click(input);
      await waitFor(() => {
        expect(screen.getByRole('listbox')).not.toBe(null);
      });

      const listbox = screen.getByRole('listbox');
      await user.click(listbox);
      expect(input).toHaveFocus();

      await user.keyboard('{ArrowDown}');
      await user.keyboard('{Enter}');

      await waitFor(() => {
        expect(input).toHaveValue('apple');
      });
    });

    it('Escape closes the popup without committing when nothing highlighted', async () => {
      const user = userEvent.setup();
      render(RootKeyboardAriaHost, {
        mode: 'keyboard-items',
        items: ['a', 'b'],
        defaultOpen: true,
      });

      const input = screen.getByTestId('input');
      expect(screen.queryByRole('listbox')).not.toBe(null);

      await user.keyboard('{Escape}');
      expect(screen.queryByRole('listbox')).toBe(null);
      expect(input).toHaveValue('');
    });

    it('bubbles Escape key when rendered inline without Positioner/Popup', async () => {
      const user = userEvent.setup();
      const onOuterKeyDown = vi.fn();
      render(RootKeyboardAriaHost, { mode: 'keyboard-escape-inline', onOuterKeyDown });

      const input = screen.getByTestId('input');
      await user.click(input);

      await waitFor(() => {
        expect(screen.getByRole('listbox')).not.toBe(null);
      });

      await user.keyboard('{Escape}');

      expect(onOuterKeyDown.mock.calls.length).toBe(1);
    });

    it('keeps input value on Enter when inline and no item is highlighted', async () => {
      const user = userEvent.setup();
      render(RootKeyboardAriaHost, { mode: 'keyboard-inline-enter' });

      const input = screen.getByTestId('input');

      await user.click(input);
      await user.type(input, 'Ba');

      expect(input).not.toHaveAttribute('aria-activedescendant');
      expect(input).toHaveValue('Ba');

      await user.keyboard('{Enter}');

      expect(input).toHaveValue('Ba');
    });

    it('bubbles Escape key when list is empty and popup hidden with CSS', async () => {
      const user = userEvent.setup();
      const onOuterKeyDown = vi.fn();
      render(RootKeyboardAriaHost, {
        mode: 'keyboard-escape-empty',
        withEmpty: false,
        onOuterKeyDown,
      });

      const positioner = await screen.findByTestId('positioner');
      positioner.style.display = 'none';

      const input = screen.getByRole('combobox');
      await user.click(input);
      await user.keyboard('{Escape}');

      expect(onOuterKeyDown.mock.calls.length).toBe(1);
    });

    it('does not bubble Escape key when Empty component is present', async () => {
      const user = userEvent.setup();
      const onOuterKeyDown = vi.fn();
      render(RootKeyboardAriaHost, {
        mode: 'keyboard-escape-empty',
        withEmpty: true,
        onOuterKeyDown,
      });

      const positioner = await screen.findByTestId('positioner');
      positioner.style.display = 'none';

      const input = screen.getByRole('combobox');
      await user.click(input);
      await user.keyboard('{Escape}');

      expect(onOuterKeyDown.mock.calls.length).toBe(0);
    });
  });

  describe('aria attributes', () => {
    it('sets all aria attributes on the input when closed', () => {
      render(RootKeyboardAriaHost, { mode: 'aria-closed' });

      const input = screen.getByTestId('input');

      expect(input).toHaveAttribute('role', 'combobox');
      expect(input).toHaveAttribute('aria-expanded', 'false');
      expect(input).toHaveAttribute('aria-autocomplete', 'list');
      expect(input).toHaveAttribute('aria-haspopup', 'listbox');
      expect(input).not.toHaveAttribute('aria-controls');
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });

    it('sets all aria attributes on the input when open', () => {
      render(RootKeyboardAriaHost, { mode: 'aria-open' });

      const input = screen.getByTestId('input');
      const listbox = screen.getByRole('listbox');

      expect(input).toHaveAttribute('role', 'combobox');
      expect(input).toHaveAttribute('aria-expanded', 'true');
      expect(input).toHaveAttribute('aria-autocomplete', 'list');
      expect(input).toHaveAttribute('aria-haspopup', 'listbox');
      expect(input).toHaveAttribute('aria-controls', listbox.id);
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });

    it('sets aria-expanded on the input when rendered inline and open', () => {
      render(RootKeyboardAriaHost, { mode: 'aria-inline', open: true });

      const input = screen.getByTestId('input');
      const listbox = screen.getByRole('listbox');

      expect(input).toHaveAttribute('role', 'combobox');
      expect(input).toHaveAttribute('aria-expanded', 'true');
      expect(input).toHaveAttribute('aria-controls', listbox.id);
    });

    it('sets the popup type on the input when rendered inline as a grid', () => {
      render(RootKeyboardAriaHost, { mode: 'aria-inline', open: true, grid: true });

      const input = screen.getByTestId('input');
      const grid = screen.getByRole('grid');

      expect(input).toHaveAttribute('aria-expanded', 'true');
      expect(input).toHaveAttribute('aria-haspopup', 'grid');
      expect(input).toHaveAttribute('aria-controls', grid.id);
    });

    it('keeps the input expanded when rendered inline without the `open` prop', async () => {
      const user = userEvent.setup();
      render(RootKeyboardAriaHost, { mode: 'aria-inline', items: ['apple', 'banana'] });

      const input = screen.getByTestId('input');
      const listbox = screen.getByRole('listbox');

      expect(input).toHaveAttribute('aria-expanded', 'true');
      expect(input).toHaveAttribute('aria-controls', listbox.id);

      await user.click(input);

      expect(input).toHaveAttribute('aria-expanded', 'true');
      expect(input).toHaveAttribute('aria-controls', listbox.id);
    });

    it('sets correct attributes on the item when highlighted', async () => {
      const user = userEvent.setup();
      render(RootKeyboardAriaHost, { mode: 'aria-item-highlight' });

      const input = screen.getByRole('combobox');

      await user.click(input);
      expect(input).not.toHaveAttribute('aria-activedescendant');

      await user.keyboard('{ArrowDown}');

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('aria-selected', 'false');
      });
      expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('aria-selected', 'false');
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: 'a' }).id,
      );

      await user.keyboard('{Enter}');
      await user.click(input);

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('aria-selected', 'true');
      });
      expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('aria-selected', 'false');
    });

    it('sets aria-controls to the dialog popup on trigger', async () => {
      const user = userEvent.setup();
      render(RootKeyboardAriaHost, { mode: 'aria-trigger-controls' });

      const trigger = screen
        .getAllByRole('combobox')
        .find((element) => element.tagName === 'BUTTON')!;
      const popup = screen.getByRole('dialog');

      expect(popup.id).not.toBe('');
      expect(trigger).toHaveAttribute('aria-controls', popup.id);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');

      await user.click(trigger);

      await waitFor(() => {
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
      });
      expect(trigger).not.toHaveAttribute('aria-controls');
    });

    it('points aria-controls at a custom popup id on the trigger', () => {
      render(RootKeyboardAriaHost, { mode: 'aria-trigger-controls', popupId: 'custom-popup-id' });

      const trigger = screen
        .getAllByRole('combobox')
        .find((element) => element.tagName === 'BUTTON')!;
      const popup = screen.getByRole('dialog');

      expect(popup.id).toBe('custom-popup-id');
      expect(trigger).toHaveAttribute('aria-controls', 'custom-popup-id');
    });

    it('points aria-controls at a popup id supplied through the render prop', () => {
      render(RootKeyboardAriaHost, { mode: 'aria-trigger-render-id' });

      const trigger = screen
        .getAllByRole('combobox')
        .find((element) => element.tagName === 'BUTTON')!;
      const popup = screen.getByRole('dialog');

      expect(popup.id).toBe('custom-render-id');
      expect(trigger).toHaveAttribute('aria-controls', 'custom-render-id');
    });
  });

  describe('browser autofill', () => {
    it('should handle browser autofill', async () => {
      const user = userEvent.setup();
      const onInputValueChange = vi.fn();
      render(RootKeyboardAriaHost, { mode: 'autofill-basic', onInputValueChange });

      const input = screen.getByRole('combobox');

      fireEvent.change(
        screen.getAllByDisplayValue('').find((el) => el.getAttribute('name') === 'test')!,
        { target: { value: 'b' } },
      );
      await waitFor(() => {
        expect(onInputValueChange.mock.lastCall?.[0]).toBe('b');
      });
      expect(onInputValueChange.mock.lastCall?.[1].reason).toBe(REASONS.none);

      await user.click(input);

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('aria-selected', 'true');
      });
    });

    it.each([
      { lockState: 'readOnly', label: 'inside Field', withField: true, expectedError: 'test' },
      { lockState: 'disabled', label: 'inside Field', withField: true, expectedError: 'test' },
      { lockState: 'readOnly', label: 'outside Field', withField: false, expectedError: null },
      { lockState: 'disabled', label: 'outside Field', withField: false, expectedError: null },
    ] as const)(
      'ignores hidden-input autofill when $lockState $label',
      async ({ lockState, withField, expectedError }) => {
        const onValueChange = vi.fn();
        const onInputValueChange = vi.fn();
        render(RootKeyboardAriaHost, {
          mode: 'autofill-locked',
          withField,
          readOnly: lockState === 'readOnly',
          disabled: lockState === 'disabled',
          onValueChange,
          onInputValueChange,
        });

        const visibleInput = screen.getByTestId<HTMLInputElement>('input');
        const hiddenInput = screen
          .getAllByDisplayValue('')
          .find((el) => el.getAttribute('name') === 'test') as HTMLInputElement;
        expect(hiddenInput).not.toBeUndefined();
        expect(screen.queryByTestId('error')?.textContent ?? null).toBe(expectedError);

        fireEvent.change(hiddenInput, { target: { value: 'b' } });
        await Promise.resolve();

        expect(onValueChange).not.toHaveBeenCalled();
        expect(onInputValueChange).not.toHaveBeenCalled();
        expect(visibleInput.value).toBe('');
        expect(hiddenInput.value).toBe('');
        expect(screen.queryByTestId('error')?.textContent ?? null).toBe(expectedError);
      },
    );

    it('shows all items when opening after browser autofill', async () => {
      const user = userEvent.setup();
      render(RootKeyboardAriaHost, { mode: 'autofill-items' });

      const input = screen.getByRole('combobox');

      fireEvent.change(
        screen.getAllByDisplayValue('').find((el) => el.getAttribute('name') === 'test')!,
        { target: { value: 'b' } },
      );
      await Promise.resolve();

      await user.click(input);

      await waitFor(() => {
        expect(screen.getByRole('listbox')).not.toBe(null);
      });
      expect(screen.getByRole('option', { name: 'a' })).not.toBe(null);
      expect(screen.getByRole('option', { name: 'b' })).not.toBe(null);
      expect(screen.getByRole('option', { name: 'c' })).not.toBe(null);
    });

    it('does not open or filter the popup on browser autofill with insertReplacementText', async () => {
      const user = userEvent.setup();
      render(RootKeyboardAriaHost, { mode: 'autofill-items', defaultValue: 'b' });

      const input = screen.getByRole('combobox');

      fireEvent.input(input, { target: { value: 'B' }, inputType: 'insertReplacementText' });
      await Promise.resolve();

      expect(input).toHaveValue('B');
      expect(screen.queryByRole('listbox')).toBe(null);

      await user.click(input);

      await waitFor(() => {
        expect(screen.getByRole('listbox')).not.toBe(null);
      });
      expect(screen.getByRole('option', { name: 'a' })).not.toBe(null);
      expect(screen.getByRole('option', { name: 'b' })).not.toBe(null);
      expect(screen.getByRole('option', { name: 'c' })).not.toBe(null);
    });

    it('should handle browser autofill with object values', async () => {
      render(RootKeyboardAriaHost, { mode: 'autofill-objects' });

      const input = screen.getByRole('combobox');

      fireEvent.change(
        screen.getAllByDisplayValue('').find((el) => el.getAttribute('name') === 'country')!,
        { target: { value: 'CA' } },
      );
      await Promise.resolve();

      fireEvent.click(input);

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Canada' })).toHaveAttribute(
          'aria-selected',
          'true',
        );
      });
    });

    it('should handle browser autofill with object values when autofill uses the label', async () => {
      const onValueChange = vi.fn();
      render(RootKeyboardAriaHost, { mode: 'autofill-objects', onValueChange });

      const input = screen.getByRole('combobox');

      fireEvent.change(
        screen.getAllByDisplayValue('').find((el) => el.getAttribute('name') === 'country')!,
        { target: { value: 'Canada' } },
      );
      await Promise.resolve();

      expect(onValueChange).toHaveBeenCalledWith(
        { country: 'Canada', code: 'CA' },
        expect.objectContaining({ reason: REASONS.none }),
      );

      fireEvent.click(input);

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Canada' })).toHaveAttribute(
          'aria-selected',
          'true',
        );
      });
    });

    it('matches browser autofill against an item rendered label for primitive values regardless of case', async () => {
      const user = userEvent.setup();
      render(RootKeyboardAriaHost, { mode: 'autofill-rendered-label' });

      const input = screen.getByRole('combobox');
      const hiddenInput = screen
        .getAllByDisplayValue('')
        .find((el) => el.getAttribute('name') === 'country') as HTMLInputElement;

      fireEvent.change(hiddenInput, { target: { value: 'canada' } });
      await Promise.resolve();

      await user.click(input);

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Canada' })).toHaveAttribute(
          'aria-selected',
          'true',
        );
      });
    });

    it('matches browser autofill by serialized value before an earlier rendered label', async () => {
      const user = userEvent.setup();
      render(RootKeyboardAriaHost, { mode: 'autofill-serialized-priority' });

      const input = screen.getByRole('combobox');
      const hiddenInput = screen
        .getAllByDisplayValue('')
        .find((el) => el.getAttribute('name') === 'country') as HTMLInputElement;

      fireEvent.change(hiddenInput, { target: { value: 'US' } });
      await Promise.resolve();

      await user.click(input);

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'United States' })).toHaveAttribute(
          'aria-selected',
          'true',
        );
      });
      expect(screen.getByRole('option', { name: 'US' })).toHaveAttribute('aria-selected', 'false');
    });

    it('matches browser autofill when an earlier item has no rendered label', async () => {
      const user = userEvent.setup();
      render(RootKeyboardAriaHost, { mode: 'autofill-empty-earlier' });

      const input = screen.getByRole('combobox');
      const hiddenInput = screen
        .getAllByDisplayValue('')
        .find((el) => el.getAttribute('name') === 'country') as HTMLInputElement;

      fireEvent.change(hiddenInput, { target: { value: 'Canada' } });
      await Promise.resolve();

      await user.click(input);

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Canada' })).toHaveAttribute(
          'aria-selected',
          'true',
        );
      });
    });

    it('matches browser autofill against an item rendered label when using the items prop', async () => {
      const user = userEvent.setup();
      render(RootKeyboardAriaHost, { mode: 'autofill-items-rendered-label' });

      const input = screen.getByRole('combobox');
      const hiddenInput = screen
        .getAllByDisplayValue('')
        .find((el) => el.getAttribute('name') === 'country') as HTMLInputElement;

      fireEvent.change(hiddenInput, { target: { value: 'Canada' } });
      await Promise.resolve();

      await user.click(input);

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Canada' })).toHaveAttribute(
          'aria-selected',
          'true',
        );
      });
    });

    it('does not force-mount the list when autofill matches a serialized value with the items prop', async () => {
      const user = userEvent.setup();
      render(RootKeyboardAriaHost, { mode: 'autofill-items-serialized' });

      const input = screen.getByRole('combobox');
      const hiddenInput = screen
        .getAllByDisplayValue('')
        .find((el) => el.getAttribute('name') === 'country') as HTMLInputElement;

      fireEvent.change(hiddenInput, { target: { value: 'CA' } });
      await Promise.resolve();

      expect(document.querySelector('[role="listbox"]')).toBe(null);

      await user.click(input);

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'CA' })).toHaveAttribute('aria-selected', 'true');
      });
    });

    it('marks the field dirty and validates after successful autofill', async () => {
      const validateSpy = vi.fn((value: unknown) => (value === 'CA' ? null : 'error'));
      render(RootKeyboardAriaHost, { mode: 'autofill-field-dirty', validate: validateSpy });

      const input = screen.getByTestId('input');
      const hiddenInput = screen
        .getAllByDisplayValue('')
        .find((el) => el.getAttribute('name') === 'country') as HTMLInputElement;

      expect(input).not.toHaveAttribute('data-dirty');

      fireEvent.change(hiddenInput, { target: { value: 'CA' } });

      await waitFor(() => {
        expect(validateSpy).toHaveBeenCalled();
      });

      expect(validateSpy.mock.calls[validateSpy.mock.calls.length - 1]![0]).toBe('CA');
      expect(input).toHaveAttribute('data-dirty', '');
    });

    it('does not update field state when autofill is canceled', async () => {
      render(RootKeyboardAriaHost, { mode: 'autofill-canceled-form' });

      const trigger = screen.getByTestId('trigger');
      const hiddenInput = screen
        .getAllByDisplayValue('')
        .find((el) => el.getAttribute('name') === 'country') as HTMLInputElement;

      expect(trigger).not.toHaveAttribute('data-dirty');
      expect(screen.getByTestId('error')).toHaveTextContent('server error');

      fireEvent.change(hiddenInput, { target: { value: 'CA' } });
      await Promise.resolve();

      expect(trigger).not.toHaveAttribute('data-dirty');
      expect(screen.getByTestId('error')).toHaveTextContent('server error');
    });

    it('does not mark the field dirty when input autofill is canceled', async () => {
      render(RootKeyboardAriaHost, { mode: 'autofill-canceled-field' });

      const trigger = screen.getByTestId('trigger');
      const hiddenInput = screen
        .getAllByDisplayValue('')
        .find((el) => el.getAttribute('name') === 'country') as HTMLInputElement;

      expect(trigger).not.toHaveAttribute('data-dirty');

      fireEvent.change(hiddenInput, { target: { value: 'CA' } });
      await Promise.resolve();

      expect(trigger).not.toHaveAttribute('data-dirty');
    });

    it('should pass autoComplete to the hidden input', () => {
      render(RootKeyboardAriaHost, { mode: 'autocomplete-attr' });

      const input = screen.getByRole('combobox');
      const hiddenInput = screen.getByRole('textbox', { hidden: true });

      expect(input).toHaveAttribute('autocomplete', 'off');
      expect(input).not.toHaveAttribute('name');
      expect(hiddenInput).toHaveAttribute('name', 'country');
      expect(hiddenInput).not.toHaveAttribute('id');
      expect(hiddenInput).toHaveAttribute('autocomplete', 'country');
    });
  });
});
